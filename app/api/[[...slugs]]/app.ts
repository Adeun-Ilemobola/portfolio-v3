import { randomInt } from "node:crypto";
import { Elysia, t } from "elysia";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client } from "@/lib/r2";
import { ProjectStoredSchema } from "@/lib/Zod/project";
import { buildObjectKey, getPublicFileUrl, validateImageFile } from "@/lib/r2-helpers";
import { prisma } from "@/lib/server/prisma";
import { addDays, addMinutes, isAfter } from "date-fns";
import { emailSwitcher } from "@/lib/reSend";
import { ContactSchema } from "@/lib/Zod/Contact";
import { importGitHubRepository } from "@/lib/server/githubImport";
import {
    contactIpLimiter,
    getClientIp,
    otpRequestGlobalLimiter,
    otpRequestIpLimiter,
    otpValidateGlobalLimiter,
    otpValidateIpLimiter,
} from "@/lib/server/rateLimit";

export const OTP_TTL_MINUTES = 15;
export const SESSION_TTL_DAYS = 1;

function extractBearerToken(headers: Record<string, string | undefined>): string | null {
    const authHeader = headers["authorization"] || headers["Authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return null;
    }
    const token = authHeader.slice(7).trim();
    return token || null;
}

export function generateLoginCode(): string {
    return randomInt(100000, 1000000).toString();
}

async function hasValidAdminSession(
    headers: Record<string, string | undefined>
): Promise<boolean> {
    const token = extractBearerToken(headers);
    if (!token) return false;
    const session = await prisma.authSessionSchema.findUnique({
        where: { token },
    });
    if (!session || !session.isCodeUsed) return false;
    return !isAfter(new Date(), session.expire);
}

async function requireAuth({
    headers,
    status,
}: {
    headers: Record<string, string | undefined>;
    status: (code: number, body: unknown) => unknown;
}) {
    const token = extractBearerToken(headers);
    if (!token) {
        return status(401, {
            success: false,
            message: "Unauthorized: Missing or invalid Bearer token",
            response: null,
        });
    }

    const session = await prisma.authSessionSchema.findUnique({
        where: { token },
    });

    if (!session || !session.isCodeUsed) {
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
    .get("/ShowCase", async () => {
        const projects = await prisma.project.findMany({
            where: { status: "published" },
            orderBy: [
                { featured: "desc" },
                { sortOrder: "asc" },
                { updatedAt: "desc" },
            ],
            select: {
                id: true,
                title: true,
                featured: true,
                tags: true,
                videos: {
                    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                    select: {
                        id: true,
                        url: true,
                        capture: true,
                    },
                },
            },
        });

        return {
            success: true,
            message: "Projects retrieved successfully",
            response: projects,
        };
    })
    .get(
        "/studio",
        async () => {
            const projects = await prisma.project.findMany({
                orderBy: [
                    { featured: "desc" },
                    { sortOrder: "asc" },
                    { updatedAt: "desc" },
                ],
                include: {
                    files: {
                        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                        select: { id: true, remoteUrl: true },
                    },
                    _count: {
                        select: { files: true, videos: true },
                    },
                },
            });

            return {
                success: true,
                message: "Studio projects retrieved successfully",
                response: projects.map((p) => ({
                    id: p.id,
                    title: p.title,
                    status: p.status,
                    featured: p.featured,
                    sortOrder: p.sortOrder,
                    tags: p.tags,
                    url: p.url,
                    githubUrl: p.githubUrl,
                    createdAt: p.createdAt,
                    updatedAt: p.updatedAt,
                    fileCount: p._count.files,
                    videoCount: p._count.videos,
                    coverImageUrl: p.files[0]?.remoteUrl ?? null,
                })),
            };
        },
        {
            beforeHandle: requireAuth,
        }
    )
    .get("/:id", async ({ params, headers, status }) => {
        try {
            const project = await prisma.project.findUnique({
                where: { id: params.id },
                include: {
                    files: {
                        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                    },
                    videos: {
                        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                    },
                },
            });

            if (!project) {
                return status(404, {
                    success: false,
                    message: "Project not found",
                    response: null,
                });
            }

            if (project.status === "draft") {
                const isAdmin = await hasValidAdminSession(headers);
                if (!isAdmin) {
                    return status(404, {
                        success: false,
                        message: "Project not found",
                        response: null,
                    });
                }
            }

            const formattedProject = ProjectStoredSchema.parse({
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
                    alt: file.alt ?? undefined,
                    caption: file.caption ?? undefined,
                    sortOrder: file.sortOrder,
                    projectId: file.projectId,
                    createdAt: file.createdAt,
                    updatedAt: file.updatedAt,
                    uploadStatus: "uploaded" as const,
                })),
                videos: project.videos.map((video) => ({
                    id: video.id,
                    url: video.url,
                    capture: video.capture,
                    sortOrder: video.sortOrder,
                    createdAt: video.createdAt,
                    updatedAt: video.updatedAt,
                })),
            });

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
    .post(
        "/create",
        async ({ body, status }) => {
            const {
                id: _id,
                createdAt: _createdAt,
                updatedAt: _updatedAt,
                files,
                videos,
                ...project
            } = body;
            void _id;
            void _createdAt;
            void _updatedAt;

            try {
                const newProject = await prisma.$transaction(async (tx) => {
                    const created = await tx.project.create({
                        data: {
                            title: project.title,
                            description: project.description,
                            tags: project.tags,
                            url: project.url || null,
                            githubUrl: project.githubUrl || null,
                            status: project.status,
                            featured: project.featured,
                            sortOrder: project.sortOrder,
                        },
                    });

                    if (files && files.length > 0) {
                        await tx.file.createMany({
                            data: files.map((file, idx) => ({
                                id:
                                    file.id && !file.id.startsWith("local-")
                                        ? file.id
                                        : crypto.randomUUID(),
                                name: file.name,
                                kind: file.kind,
                                mimeType: file.mimeType,
                                size: file.size,
                                alt: file.alt?.trim() ? file.alt.trim() : null,
                                caption: file.caption?.trim() ? file.caption.trim() : null,
                                sortOrder: idx,
                                projectId: created.id,
                                remoteUrl: file.remoteUrl,
                                cloudKey: file.cloudKey,
                                createdAt: file.createdAt ?? new Date(),
                                updatedAt: file.updatedAt ?? new Date(),
                            })),
                        });
                    }

                    if (videos && videos.length > 0) {
                        await tx.videoLink.createMany({
                            data: videos.map((video, idx) => ({
                                id:
                                    video.id && !video.id.startsWith("local-")
                                        ? video.id
                                        : crypto.randomUUID(),
                                url: video.url,
                                capture: video.capture,
                                sortOrder: idx,
                                projectId: created.id,
                            })),
                        });
                    }

                    return created;
                });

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
    .post(
        "/update/:id",
        async ({ params, body, status }) => {
            const {
                id: _id,
                createdAt: _createdAt,
                updatedAt: _updatedAt,
                files,
                videos,
                ...project
            } = body;
            void _id;
            void _createdAt;
            void _updatedAt;

            try {
                const { updatedProject, deletedFileKeys } = await prisma.$transaction(async (tx) => {
                    const updated = await tx.project.update({
                        where: { id: params.id },
                        data: {
                            title: project.title,
                            description: project.description,
                            tags: project.tags,
                            url: project.url || null,
                            githubUrl: project.githubUrl || null,
                            status: project.status,
                            featured: project.featured,
                            sortOrder: project.sortOrder,
                            updatedAt: new Date(),
                        },
                    });

                    const existingFiles = await tx.file.findMany({
                        where: { projectId: params.id },
                    });

                    const existingFileIdSet = new Set(existingFiles.map((f) => f.id));
                    const incomingFiles = (files ?? []).map((f, idx) => ({
                        ...f,
                        sortOrder: idx,
                    }));
                    const retainedFileIdSet = new Set(incomingFiles.map((f) => f.id));

                    const filesToDelete = existingFiles.filter((f) => !retainedFileIdSet.has(f.id));
                    const filesToUpdate = incomingFiles.filter((f) => existingFileIdSet.has(f.id));
                    const filesToCreate = incomingFiles.filter((f) => !existingFileIdSet.has(f.id));

                    if (filesToDelete.length > 0) {
                        await tx.file.deleteMany({
                            where: {
                                id: { in: filesToDelete.map((f) => f.id) },
                                projectId: params.id,
                            },
                        });
                    }

                    if (filesToUpdate.length > 0) {
                        await Promise.all(
                            filesToUpdate.map((file) =>
                                tx.file.update({
                                    where: { id: file.id },
                                    data: {
                                        name: file.name,
                                        alt: file.alt?.trim() ? file.alt.trim() : null,
                                        caption: file.caption?.trim() ? file.caption.trim() : null,
                                        sortOrder: file.sortOrder,
                                        updatedAt: new Date(),
                                    },
                                })
                            )
                        );
                    }

                    if (filesToCreate.length > 0) {
                        await tx.file.createMany({
                            data: filesToCreate.map((file) => ({
                                id:
                                    file.id && !file.id.startsWith("local-")
                                        ? file.id
                                        : crypto.randomUUID(),
                                name: file.name,
                                kind: file.kind,
                                mimeType: file.mimeType,
                                size: file.size,
                                alt: file.alt?.trim() ? file.alt.trim() : null,
                                caption: file.caption?.trim() ? file.caption.trim() : null,
                                sortOrder: file.sortOrder,
                                projectId: params.id,
                                remoteUrl: file.remoteUrl,
                                cloudKey: file.cloudKey,
                                createdAt: file.createdAt ?? new Date(),
                                updatedAt: file.updatedAt ?? new Date(),
                            })),
                        });
                    }

                    const existingVideos = await tx.videoLink.findMany({
                        where: { projectId: params.id },
                    });
                    const existingVideoIdSet = new Set(existingVideos.map((v) => v.id));
                    const incomingVideos = (videos ?? []).map((v, idx) => ({
                        ...v,
                        sortOrder: idx,
                    }));
                    const retainedVideoIdSet = new Set(incomingVideos.map((v) => v.id));

                    const videosToDelete = existingVideos.filter(
                        (v) => !retainedVideoIdSet.has(v.id)
                    );
                    const videosToUpdate = incomingVideos.filter((v) =>
                        existingVideoIdSet.has(v.id)
                    );
                    const videosToCreate = incomingVideos.filter(
                        (v) => !existingVideoIdSet.has(v.id)
                    );

                    if (videosToDelete.length > 0) {
                        await tx.videoLink.deleteMany({
                            where: {
                                id: { in: videosToDelete.map((v) => v.id) },
                                projectId: params.id,
                            },
                        });
                    }

                    if (videosToUpdate.length > 0) {
                        await Promise.all(
                            videosToUpdate.map((video) =>
                                tx.videoLink.update({
                                    where: { id: video.id },
                                    data: {
                                        url: video.url,
                                        capture: video.capture,
                                        sortOrder: video.sortOrder,
                                        updatedAt: new Date(),
                                    },
                                })
                            )
                        );
                    }

                    if (videosToCreate.length > 0) {
                        await tx.videoLink.createMany({
                            data: videosToCreate.map((video) => ({
                                id:
                                    video.id && !video.id.startsWith("local-")
                                        ? video.id
                                        : crypto.randomUUID(),
                                url: video.url,
                                capture: video.capture,
                                sortOrder: video.sortOrder,
                                projectId: params.id,
                            })),
                        });
                    }

                    return {
                        updatedProject: updated,
                        deletedFileKeys: filesToDelete
                            .map((f) => f.cloudKey)
                            .filter((key): key is string => Boolean(key)),
                    };
                });

                if (deletedFileKeys.length > 0 && process.env.R2_BUCKET_NAME) {
                    const r2 = getR2Client();
                    const results = await Promise.allSettled(
                        deletedFileKeys.map((key) =>
                            r2.send(
                                new DeleteObjectCommand({
                                    Bucket: process.env.R2_BUCKET_NAME!,
                                    Key: key,
                                })
                            )
                        )
                    );
                    for (const result of results) {
                        if (result.status === "rejected") {
                            console.error("Failed to purge deleted file from R2:", result.reason);
                        }
                    }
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
        }
    )
    .patch(
        "/meta/:id",
        async ({ params, body, status }) => {
            try {
                const updated = await prisma.project.update({
                    where: { id: params.id },
                    data: {
                        ...(body.status !== undefined ? { status: body.status } : {}),
                        ...(body.featured !== undefined ? { featured: body.featured } : {}),
                        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
                        updatedAt: new Date(),
                    },
                });

                return {
                    success: true,
                    message: "Project settings updated",
                    response: updated,
                };
            } catch (error) {
                console.error("Update project meta failed:", error);
                return status(500, {
                    success: false,
                    message:
                        error instanceof Error ? error.message : "Error updating project metadata.",
                    response: null,
                });
            }
        },
        {
            body: t.Object({
                status: t.Optional(t.Union([t.Literal("draft"), t.Literal("published")])),
                featured: t.Optional(t.Boolean()),
                sortOrder: t.Optional(t.Number()),
            }),
            beforeHandle: requireAuth,
        }
    )
    .post(
        "/duplicate/:id",
        async ({ params, status }) => {
            try {
                const source = await prisma.project.findUnique({
                    where: { id: params.id },
                    include: {
                        videos: {
                            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                        },
                    },
                });

                if (!source) {
                    return status(404, {
                        success: false,
                        message: "Project not found",
                        response: null,
                    });
                }

                const duplicated = await prisma.$transaction(async (tx) => {
                    const created = await tx.project.create({
                        data: {
                            title: `${source.title} (Copy)`,
                            description: source.description,
                            tags: source.tags,
                            url: source.url,
                            githubUrl: source.githubUrl,
                            status: "draft",
                            featured: false,
                            sortOrder: source.sortOrder,
                        },
                    });

                    if (source.videos.length > 0) {
                        await tx.videoLink.createMany({
                            data: source.videos.map((v, idx) => ({
                                id: crypto.randomUUID(),
                                url: v.url,
                                capture: v.capture,
                                sortOrder: idx,
                                projectId: created.id,
                            })),
                        });
                    }

                    return created;
                });

                return {
                    success: true,
                    message: "Project duplicated as draft",
                    response: duplicated,
                };
            } catch (error) {
                console.error("Duplicate project failed:", error);
                return status(500, {
                    success: false,
                    message:
                        error instanceof Error ? error.message : "Error duplicating project.",
                    response: null,
                });
            }
        },
        {
            beforeHandle: requireAuth,
        }
    )
    .delete(
        "/remove/:id",
        async ({ params, status }) => {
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

                const cloudKeys = project.files
                    .map((file) => file.cloudKey)
                    .filter((key): key is string => Boolean(key));

                await prisma.$transaction(async (tx) => {
                    await tx.file.deleteMany({
                        where: { projectId: params.id },
                    });
                    await tx.videoLink.deleteMany({
                        where: { projectId: params.id },
                    });
                    await tx.project.delete({
                        where: { id: params.id },
                    });
                });

                if (cloudKeys.length > 0 && process.env.R2_BUCKET_NAME) {
                    const r2 = getR2Client();
                    const results = await Promise.allSettled(
                        cloudKeys.map((key) =>
                            r2.send(
                                new DeleteObjectCommand({
                                    Bucket: process.env.R2_BUCKET_NAME!,
                                    Key: key,
                                })
                            )
                        )
                    );
                    for (const result of results) {
                        if (result.status === "rejected") {
                            console.error("Failed to delete project file from R2:", result.reason);
                        }
                    }
                }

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
            const token = extractBearerToken(headers);
            if (!token) {
                return status(401, {
                    success: false,
                    message: "Missing or invalid authorization token",
                    response: null,
                });
            }

            const getSession = await prisma.authSessionSchema.findUnique({
                where: { token },
            });

            if (!getSession || !getSession.isCodeUsed) {
                return status(401, {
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
    .post("/session/request", async ({ headers, status }) => {
        const ip = getClientIp(headers);
        const ipCheck = otpRequestIpLimiter.check(ip);
        if (!ipCheck.allowed) {
            return status(429, {
                success: false,
                message: `Too many code requests. Please wait ${ipCheck.retryAfterSec}s before trying again.`,
                response: null,
            });
        }

        const globalCheck = otpRequestGlobalLimiter.check("global");
        if (!globalCheck.allowed) {
            return status(429, {
                success: false,
                message: `Code requests are temporarily throttled. Please wait ${globalCheck.retryAfterSec}s.`,
                response: null,
            });
        }

        try {
            const loginCode = generateLoginCode();
            const otpExpireAt = addMinutes(new Date(), OTP_TTL_MINUTES);

            const session = await prisma.$transaction(async (tx) => {
                await tx.authSessionSchema.deleteMany({
                    where: { isCodeUsed: false },
                });

                return tx.authSessionSchema.create({
                    data: {
                        token: crypto.randomUUID(),
                        expire: otpExpireAt,
                        loginCode,
                        isCodeUsed: false,
                    },
                });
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
    })
    .post(
        "/session/validate",
        async ({ body, headers, status }) => {
            const ip = getClientIp(headers);
            const ipCheck = otpValidateIpLimiter.check(ip);
            if (!ipCheck.allowed) {
                return status(429, {
                    success: false,
                    message: `Too many verification attempts. Try again in ${ipCheck.retryAfterSec}s.`,
                    response: null,
                });
            }

            const globalCheck = otpValidateGlobalLimiter.check("global");
            if (!globalCheck.allowed) {
                return status(429, {
                    success: false,
                    message: `Verification is temporarily rate-limited. Try again in ${globalCheck.retryAfterSec}s.`,
                    response: null,
                });
            }

            const loginCode = body.loginCode.trim();
            if (!/^\d{6}$/.test(loginCode)) {
                return status(400, {
                    success: false,
                    message: "Login code must be a 6-digit number",
                    response: null,
                });
            }

            try {
                const session = await prisma.authSessionSchema.findFirst({
                    where: { loginCode, isCodeUsed: false },
                    orderBy: { createdAt: "desc" },
                });

                if (!session) {
                    return status(401, {
                        success: false,
                        message: "Invalid login code",
                        response: null,
                    });
                }

                if (isAfter(new Date(), session.expire)) {
                    await prisma.authSessionSchema.delete({
                        where: { id: session.id },
                    });
                    return status(401, {
                        success: false,
                        message: "Login code has expired",
                        response: null,
                    });
                }

                const sessionExpire = addDays(new Date(), SESSION_TTL_DAYS);
                await prisma.authSessionSchema.update({
                    where: { id: session.id },
                    data: {
                        isCodeUsed: true,
                        expire: sessionExpire,
                    },
                });

                otpValidateIpLimiter.reset(ip);

                return {
                    success: true,
                    message: "Session validated successfully",
                    response: {
                        token: session.token,
                        expire: sessionExpire,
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
    )
    .post(
        "/session/logout",
        async ({ headers, status }) => {
            try {
                const token = extractBearerToken(headers);
                if (token) {
                    await prisma.authSessionSchema.deleteMany({
                        where: { token },
                    });
                }

                return {
                    success: true,
                    message: "Session revoked successfully",
                };
            } catch (error) {
                console.error("Logout failed:", error);
                return status(500, {
                    success: false,
                    message:
                        error instanceof Error ? error.message : "Error revoking session.",
                });
            }
        },
        {
            beforeHandle: requireAuth,
        }
    );

export const app = new Elysia({ prefix: "/api" })
    .use(SessionRouter)
    .use(projectRouter)
    .post(
        "/github/import",
        async ({ body, status }) => {
            try {
                const imported = await importGitHubRepository(body.repoUrl);
                return {
                    success: true,
                    message: "Repository imported successfully",
                    response: imported,
                };
            } catch (error) {
                return status(400, {
                    success: false,
                    message:
                        error instanceof Error
                            ? error.message
                            : "Unable to import GitHub repository.",
                    response: null,
                });
            }
        },
        {
            body: t.Object({
                repoUrl: t.String(),
            }),
            beforeHandle: requireAuth,
        }
    )
    .post(
        "/file/upload",
        async ({ body, status }) => {
            const { id, file } = body;

            let key: string;
            try {
                const fileName = file.name;
                const contentType = file.type;
                const size = file.size;

                const safeName = validateImageFile({ fileName, contentType, size });
                key = buildObjectKey(safeName, id, contentType);
            } catch (error) {
                return status(400, {
                    success: false,
                    message:
                        error instanceof Error ? error.message : "Invalid file upload parameters.",
                    data: null,
                });
            }

            try {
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
                        ContentType: file.type,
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
    .post(
        "/file/delete",
        async ({ body, status }) => {
            const { key, id } = body;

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
    .post(
        "/contact",
        async ({ body, headers, status }) => {
            const ip = getClientIp(headers);
            const rateCheck = contactIpLimiter.check(ip);
            if (!rateCheck.allowed) {
                return status(429, {
                    success: false,
                    message: `Too many messages sent. Please wait ${rateCheck.retryAfterSec}s before trying again.`,
                });
            }

            const { name, email, message, company, website } = body;

            if (website && website.trim().length > 0) {
                return {
                    success: true,
                    message: "Message received successfully",
                };
            }

            try {
                const emailSent = await emailSwitcher("contact", {
                    name,
                    email,
                    text: message,
                    company: company || "N/A",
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
                        error instanceof Error
                            ? error.message
                            : "Error processing contact message.",
                });
            }
        },
        {
            body: ContactSchema,
        }
    );
