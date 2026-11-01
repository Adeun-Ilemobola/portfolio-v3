import { Elysia, t } from "elysia";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client } from "@/lib/r2";
import { ProjectStoredSchema } from "@/lib/Zod/project";
import { buildObjectKey, getPublicFileUrl, validateImageFile } from "@/lib/r2-helpers";
import { prisma } from "@/lib/server/prisma";
import { addDays, isAfter } from "date-fns";
import { emailSwitcher } from "@/lib/reSend";
import { ContactSchema } from "@/lib/Zod/Contact";

async function requireAuth({
    headers,
    status,
}: {
    headers: Record<string, string | undefined>;
    status: (code: number, body: unknown) => unknown;
}) {
    const authHeader = headers["authorization"] || headers["Authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return status(401, {
            success: false,
            message: "Unauthorized: Missing or invalid Bearer token",
            response: null,
        });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return status(401, {
            success: false,
            message: "Unauthorized: Empty Bearer token",
            response: null,
        });
    }

    const session = await prisma.authSessionSchema.findUnique({
        where: { token },
    });

    if (!session) {
        return status(401, {
            success: false,
            message: "Unauthorized: Invalid session token",
            response: null,
        });
    }

    if (isAfter(new Date(), session.expire)) {
        return status(401, {
            success: false,
            message: "Unauthorized: Session expired",
            response: null,
        });
    }
}

const projectRouter = new Elysia({ prefix: "/project" })
    .get("/:id", async ({ params, status }) => {
        try {
            const project = await prisma.project.findUnique({
                where: { id: params.id },
                include: {
                    files: true,
                    videos: true,
                },
            });

            if (!project) {
                return status(404, {
                    success: false,
                    message: "Project not found",
                    response: null,
                });
            }
            const  formattedProject = ProjectStoredSchema.parse({
                ...project,
                createdAt: project.createdAt,
                updatedAt: project.updatedAt,
                files: project.files.map((file) => ({
                    id: file.id,
                    name: file.name,
                    kind: file.kind,
                    mimeType: file.mimeType,
                    size: file.size,
                    remoteUrl: file.remoteUrl,
                    cloudKey: file.cloudKey,
                    createdAt: file.createdAt,
                    updatedAt: file.updatedAt,
                    uploadStatus: "uploaded" as const,
                    
                })),
                videos: project.videos.map((video) => ({
                    id: video.id,
                    url: video.url,
                    capture: video.capture,
                    createdAt: video.createdAt,
                    updatedAt: video.updatedAt,
                })),
            })

            return {
                success: true,
                message: "Project retrieved successfully",
                response: formattedProject,
            };
        } catch (error) {
            console.error("Get project failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error retrieving project.",
                response: null,
            });
        }

    })
    .get("/ShowCase", async () => {
        const projects = await prisma.project.findMany({
            select: {
                id: true,
                title: true,
            }
        });

        return {
            success: true,
            message: "Projects retrieved successfully",
            response: projects,
        };

    })
    .post("/create", async ({ body, status }) => {
        const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, files, videos, ...project } = body;
        try {
            console.log("[Server] Received project creation request with data:", body)
            const newProject = await prisma.project.create({
                data: {
                    title: project.title,
                    description: project.description,
                    tags: project.tags,
                    url: project.url,
                    githubUrl: project.githubUrl,

                },
            });
            console.log("[Server] Created project with ID:", newProject.id)
            await prisma.file.createMany({
                data: files?.map((file) => ({
                    id: file.id && !file.id.startsWith("local-") ? file.id : crypto.randomUUID(),
                    name: file.name,
                    kind: file.kind,
                    mimeType: file.mimeType,
                    size: file.size,
                    projectId: newProject.id,
                    remoteUrl: file.remoteUrl,
                    cloudKey: file.cloudKey,
                    createdAt: file.createdAt ?? new Date(),
                    updatedAt: file.updatedAt ?? new Date(),
                })) || [],
            });
            console.log("[Server] Created files for project with ID:", newProject.id);
            await prisma.videoLink.createMany({
                data: videos?.map((video) => ({
                    id: video.id && !video.id.startsWith("local-") ? video.id : crypto.randomUUID(),
                    url: video.url,
                    capture: video.capture,
                    projectId: newProject.id,
                })) || [],
            });
            console.log("[Server] Created video links for project with ID:", newProject.id);

            return {
                success: true,
                message: "Project created successfully",
                response: newProject,
            };

        } catch (error) {
            console.error("Create project failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error creating project.",
                response: null,
            });
        }
    },
        {
            body: ProjectStoredSchema,
            beforeHandle: requireAuth,
        }
    )
    .post("/update/:id", async ({ params, body, status }) => {
        const { createdAt: _createdAt, updatedAt: _updatedAt, files, videos, ...project } = body;
        try {
            const updatedProject = await prisma.project.update({
                where: { id: params.id },
                data: {
                    title: project.title,
                    description: project.description,
                    tags: project.tags,
                    url: project.url,
                    githubUrl: project.githubUrl,
                    updatedAt: new Date(),
                },
            });

            const existingFiles = await prisma.file.findMany({
                where: { projectId: params.id },
            });

            const existingFileIdSet = new Set(existingFiles.map((f) => f.id));
            const incomingFiles = files ?? [];
            const retainedFileIdSet = new Set(incomingFiles.map((f) => f.id));

            const filesToDelete = existingFiles.filter((f) => !retainedFileIdSet.has(f.id));
            const filesToCreate = incomingFiles.filter((f) => !existingFileIdSet.has(f.id));

            if (filesToDelete.length > 0) {
                await Promise.all(
                    filesToDelete.map(async (file) => {
                        try {
                            if (file.cloudKey) {
                                await getR2Client().send(
                                    new DeleteObjectCommand({
                                        Bucket: process.env.R2_BUCKET_NAME!,
                                        Key: file.cloudKey,
                                    })
                                );
                            }
                            await prisma.file.delete({
                                where: { id: file.id },
                            });
                        } catch (error) {
                            console.error(`Failed to delete file ${file.id} from R2/Prisma:`, error);
                        }
                    })
                );
            }

            if (filesToCreate.length > 0) {
                await prisma.file.createMany({
                    data: filesToCreate.map((file) => ({
                        id: file.id && !file.id.startsWith("local-") ? file.id : crypto.randomUUID(),
                        name: file.name,
                        kind: file.kind,
                        mimeType: file.mimeType,
                        size: file.size,
                        projectId: params.id,
                        remoteUrl: file.remoteUrl,
                        cloudKey: file.cloudKey,
                        createdAt: file.createdAt ?? new Date(),
                        updatedAt: file.updatedAt ?? new Date(),
                    })),
                });
            }

            const existingVideos = await prisma.videoLink.findMany({
                where: { projectId: params.id },
            });
            const existingVideoIdSet = new Set(existingVideos.map((v) => v.id));
            const incomingVideos = videos ?? [];
            const retainedVideoIdSet = new Set(incomingVideos.map((v) => v.id));

            const videosToDelete = existingVideos.filter((v) => !retainedVideoIdSet.has(v.id));
            const videosToUpdate = incomingVideos.filter((v) => existingVideoIdSet.has(v.id));
            const videosToCreate = incomingVideos.filter((v) => !existingVideoIdSet.has(v.id));

            if (videosToDelete.length > 0) {
                await Promise.all(
                    videosToDelete.map((video) =>
                        prisma.videoLink.delete({
                            where: { id: video.id },
                        })
                    )
                );
            }

            if (videosToUpdate.length > 0) {
                await Promise.all(
                    videosToUpdate.map((video) =>
                        prisma.videoLink.update({
                            where: { id: video.id },
                            data: {
                                url: video.url,
                                capture: video.capture,
                                updatedAt: new Date(),
                            },
                        })
                    )
                );
            }

            if (videosToCreate.length > 0) {
                await prisma.videoLink.createMany({
                    data: videosToCreate.map((video) => ({
                        id: video.id && !video.id.startsWith("local-") ? video.id : crypto.randomUUID(),
                        url: video.url,
                        capture: video.capture,
                        projectId: params.id,
                    })),
                });
            }

            return {
                success: true,
                message: "Project updated successfully",
                response: updatedProject,
            };
        } catch (error) {
            console.error("Update project failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error updating project.",
                response: null,
            });
        }
    },
        {
            body: ProjectStoredSchema,
            beforeHandle: requireAuth,
        })
    .delete("/remove/:id", async ({ params, status }) => {
        try {
            const project = await prisma.project.findUnique({
                where: { id: params.id },
                include: { files: true },
            });

            if (!project) {
                return status(404, {
                    success: false,
                    message: "Project not found",
                });
            }

            await Promise.all(
                project.files.map(async (file) => {
                    try {
                        await prisma.file.delete({
                            where: { id: file.id },
                        });
                        await getR2Client().send(
                            new DeleteObjectCommand({
                                Bucket: process.env.R2_BUCKET_NAME!,
                                Key: file.cloudKey!,
                            })
                        );
                       
                    } catch (error) {
                        console.error(`Failed to delete file ${file.id} from R2:`, error);
                    }
                })
            );
            
            await prisma.videoLink.deleteMany({
                where: { projectId: params.id },
            });
            await prisma.project.delete({
                where: { id: params.id },
            });

            return {
                success: true,
                message: "Project deleted successfully",
            };
        } catch (error) {
            console.error("Delete project failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error deleting project.",
            });
        }

    },
        {
            beforeHandle: requireAuth,
        }
    );

const SessionRouter = new Elysia({ prefix: "/auth" })
    .get("/session", async ({ headers, status }) => {
        try {
            const authHeader = headers["authorization"] || headers["Authorization"];
            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                return status(401, {
                    success: false,
                    message: "Missing or invalid authorization token",
                    response: null,
                });
            }

            const token = authHeader.slice(7).trim();
            if (!token) {
                return status(401, {
                    success: false,
                    message: "Empty authorization token",
                    response: null,
                });
            }

            const getSession = await prisma.authSessionSchema.findUnique({
                where: { token },
            });

            if (!getSession) {
                return status(404, {
                    success: false,
                    message: "No active session found",
                    response: null,
                });
            }

            if (isAfter(new Date(), getSession.expire)) {
                return status(401, {
                    success: false,
                    message: "Session has expired",
                    response: null,
                });
            }

            return {
                success: true,
                message: "Session is valid",
                response: {
                    token: getSession.token,
                    expire: getSession.expire,
                },
            };
        } catch (error) {
            console.error("Session check failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error verifying session.",
                response: null,
            });
        }
    })
    .post("/session/request", async ({ status, request }) => {
        console.log("HIT /api/auth/session/request");
        console.log("method:", request.method);
        try {

            const loginCode = Math.floor(100000 + Math.random() * 900000).toString();
            const expireAt = addDays(new Date(), 1);
            const session = await prisma.authSessionSchema.create({
                data: {
                    token: crypto.randomUUID(),
                    expire: expireAt,
                    loginCode,
                },
            });
            const emailSent = await emailSwitcher("sendCode", { code: loginCode });
            if (!emailSent) {
                await prisma.authSessionSchema.delete({
                    where: { id: session.id },
                });
                return status(500, {
                    success: false,
                    message: "Failed to send login code email.",
                    response: null,
                });
            }

            return {
                success: true,
                response: "Login code sent successfully",
            };
        } catch (error) {
            console.error("Auth request failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error creating session.",
                response: null,
            });
        }
    }
    )
    .post("/session/validate", async ({ body, status }) => {
        const { loginCode } = body;
        try {
            const session = await prisma.authSessionSchema.findFirst({
                where: { loginCode, isCodeUsed: false },
                orderBy: { createdAt: "desc" },
            });

            if (!session) {
                return status(404, {
                    success: false,
                    message: "Invalid login code",
                    response: null,
                });
            }

            if (isAfter(new Date(), session.expire)) {
                return status(500, {
                    success: false,
                    message: "Login code has expired",
                    response: null,
                });
            }
            await prisma.authSessionSchema.update({
                where: { id: session.id },
                data: { isCodeUsed: true },
            });

            return {
                success: true,
                message: "Session validated successfully",
                response: {
                    token: session.token,
                    expire: session.expire,
                },
            };
        } catch (error) {
            console.error("Session validation failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error validating session.",
                response: null,
            });
        }
    },
        {
            body: t.Object({
                loginCode: t.String(),
            }),
        }
    );

export const app = new Elysia({ prefix: "/api" })
    .use(SessionRouter)
    .use(projectRouter)
    .post(
        "/file/upload",
        async ({ body, status }) => {
            const { id, file } = body;

            try {
                const fileName = file.name;
                const contentType = file.type;
                const size = file.size;

                validateImageFile({ fileName, contentType, size });

                const key = buildObjectKey(fileName, id);
                const bucket = process.env.R2_BUCKET_NAME;

                if (!bucket) {
                    return status(500, {
                        success: false,
                        message: "Missing R2_BUCKET_NAME",
                        data: null,
                    });
                }

                const r2 = getR2Client();

                await r2.send(
                    new PutObjectCommand({
                        Bucket: bucket,
                        Key: key,
                        Body: Buffer.from(await file.arrayBuffer()),
                        ContentType: contentType,
                    })
                );

                const fileUrl = getPublicFileUrl(key);

                return {
                    success: true,
                    message: "File uploaded successfully",
                    data: {
                        key,
                        url: fileUrl,
                    },
                };
            } catch (error) {
                console.error("Upload route failed:", error);

                return status(500, {
                    success: false,
                    message:
                        error instanceof Error ? error.message : "Error uploading file.",
                    data: null,
                });
            }
        },
        {
            body: t.Object({
                id: t.String(),
                file: t.File({ format: "image/*" }),
            }),
            beforeHandle: requireAuth,
        }
    )
    .post("/file/delete", async ({ body, status }) => {
        const { key , id } = body;

        try {
            const bucket = process.env.R2_BUCKET_NAME;

            if (!bucket) {
                return status(500, {
                    success: false,
                    message: "Missing R2_BUCKET_NAME",
                });
            }
            const r2 = getR2Client();
            await r2.send(
                new DeleteObjectCommand({
                    Bucket: bucket,
                    Key: key,
                })
            );
            const existingRecord = await prisma.file.findFirst({
                where: { OR: [{ id }, { cloudKey: key }] },
            });
            if (existingRecord) {
                await prisma.file.delete({
                    where: { id: existingRecord.id },
                });
            }

            return {
                success: true,
                message: "File deleted successfully",
            };
        } catch (error) {
            console.error("Delete route failed:", error);

            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error deleting file.",
            });
        }

    },
        {
            body: t.Object({
                key: t.String(),
                id: t.String(),
            }),
            beforeHandle: requireAuth,
        }
    )
    .post("/contact", async ({ body, status }) => {
        const { name, email, message, company, } = body;
        try {
            console.log("Received contact message:", { name, email, message, company });
            const emailSent = await emailSwitcher("contact", {
                name: name,
                email: email,
                text: message,
                company: company || "N/A"
            });
            if (!emailSent) {
                return status(500, {
                    success: false,
                    message: "Failed to send contact message email.",
                });
            }

            return {
                success: true,
                message: "Message received successfully",
            };
        } catch (error) {
            console.error("Contact route failed:", error);
            return status(500, {
                success: false,
                message:
                    error instanceof Error ? error.message : "Error processing contact message.",
            });
        }
    },
        {
            body: ContactSchema
        }
    );
