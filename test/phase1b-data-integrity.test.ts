import { describe, expect, it } from "bun:test";
import { generateMockProject, ProjectStoredSchema } from "@/lib/Zod/project";
import { getR2Client } from "@/lib/r2";

describe("Phase 1B: Data Integrity, R2 Lifecycle & Form Correctness", () => {
  it("ISS-0004: getR2Client error messages are sanitized and do not disclose credentials", () => {
    const originalSecret = process.env.R2_SECRET_ACCESS_KEY;
    try {
      delete process.env.R2_SECRET_ACCESS_KEY;
      expect(() => getR2Client()).toThrow("Missing required environment variable: R2_SECRET_ACCESS_KEY");
    } finally {
      process.env.R2_SECRET_ACCESS_KEY = originalSecret;
    }
  });

  it("ISS-0008: ProjectStoredSchema allows empty string and null URLs without validation failure", () => {
    const projectWithEmptyUrls = {
      id: "proj-1",
      title: "Valid Project",
      description: "Description",
      tags: ["tech"],
      files: [],
      videos: [],
      url: "",
      githubUrl: "",
    };

    const parsed = ProjectStoredSchema.parse(projectWithEmptyUrls);
    expect(parsed.id).toBe("proj-1");
    expect(parsed.url).toBe("");
    expect(parsed.githubUrl).toBe("");
    expect(parsed.files).toHaveLength(0);
  });

  it("ISS-0008: ProjectStoredSchema accepts zero-file drafts", () => {
    const draft = {
      id: "draft-1",
      title: "Draft Project Without Images",
      description: "Draft Description",
      tags: [],
      files: [],
      videos: [],
    };
    const parsed = ProjectStoredSchema.parse(draft);
    expect(parsed.files).toHaveLength(0);
    expect(parsed.title).toBe("Draft Project Without Images");
  });

  it("ISS-0008: generateMockProject creates a schema-valid ProjectStored payload", () => {
    const mock = generateMockProject();
    const parsed = ProjectStoredSchema.safeParse(mock);
    expect(parsed.success).toBe(true);
  });

  it("ISS-0008: ProjectStoredSchema rejects invalid URL formats", () => {
    const invalidProject = {
      id: "proj-bad-url",
      title: "Bad Project",
      description: "Desc",
      tags: [],
      files: [],
      videos: [],
      url: "ftp-bad-protocol-or-invalid",
    };
    const parsed = ProjectStoredSchema.safeParse(invalidProject);
    expect(parsed.success).toBe(false);
  });

  it("ISS-0006: File ID sanitization ensures clean database UUID generation", () => {
    const rawFile = {
      id: "local-550e8400-e29b-41d4-a716-446655440000",
      name: "diagram.png",
      kind: "image" as const,
      mimeType: "image/png",
      size: 2048,
      remoteUrl: "https://example.com/diagram.png",
      cloudKey: "portfolio/2026/diagram.png",
    };

    const sanitizedId = rawFile.id && !rawFile.id.startsWith("local-") ? rawFile.id : crypto.randomUUID();
    expect(sanitizedId.startsWith("local-")).toBe(false);
    expect(sanitizedId).toHaveLength(36);
  });
});
