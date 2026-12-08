import { z } from "zod";
import { PersistedFileSchema } from "./file";

export const ProjectStatusSchema = z.enum(["draft", "published"]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const VideoLinkSchema = z.object({
  id: z.string().default(() => "local-" + crypto.randomUUID()),
  url: z.string().url(),
  capture: z.string().min(1),
  sortOrder: z.number().int().nonnegative().default(0),
  createdAt: z.coerce.date().default(() => new Date()),
  updatedAt: z.coerce.date().default(() => new Date()),
});

export type VideoLink = z.infer<typeof VideoLinkSchema>;

export const ProjectStoredSchema = z.object({
  id: z.string().default(() => crypto.randomUUID()),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  tags: z.array(z.string()).default([]),
  files: z.array(PersistedFileSchema).min(0).max(18).default([]),
  videos: z.array(VideoLinkSchema).min(0).default([]),
  url: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  githubUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  status: ProjectStatusSchema.default("published"),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().default(0),

  createdAt: z.coerce.date().default(() => new Date()),
  updatedAt: z.coerce.date().default(() => new Date()),
});

export type ProjectStored = z.infer<typeof ProjectStoredSchema>;

const randomStr = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).substring(2, 8)}`;

const generateMockVideos = (): VideoLink[] => {
  const count = Math.floor(Math.random() * 5) + 1;

  return Array.from({ length: count }, (_, idx) => ({
    id: `local-${crypto.randomUUID()}`,
    url: `https://demo-video.com/${randomStr("vid")}.mp4`,
    capture: randomStr("capture-image"),
    sortOrder: idx,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));
};

export const generateMockProject = (): ProjectStored => {
  const tagCount = Math.floor(Math.random() * 5) + 1;

  return {
    id: crypto.randomUUID(),
    title: randomStr("Mock-Project"),
    description: "This is an auto-generated project description for testing purposes.",
    tags: Array.from({ length: tagCount }, (_, i) => `Tag-${i + 1}`),
    files: [],
    videos: generateMockVideos(),
    url: `https://example.com/demo/${randomStr("app")}`,
    githubUrl: `https://github.com/user/${randomStr("repo")}`,
    status: "draft",
    featured: false,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};
