import { describe, expect, it } from "bun:test";
import { app } from "@/app/api/[[...slugs]]/app";
import { ProjectStoredSchema } from "@/lib/Zod/project";
import {
  extractTitleFromMarkdown,
  parseGitHubRepoUrl,
} from "@/lib/server/githubImport";
import {
  filterAndSortStudioProjects,
  type StudioProjectRow,
} from "@/lib/studio-helpers";
import { formatMarkdownImageSnippet } from "@/components/ImageForm";
import { detectVideoProvider } from "@/components/videoLink";

const sampleProjects: StudioProjectRow[] = [
  {
    id: "p1",
    title: "Pinora Studio",
    status: "published",
    featured: true,
    sortOrder: 1,
    tags: ["Rust", "Tauri", "ESP32"],
    url: null,
    githubUrl: "https://github.com/Adeun-Ilemobola/pinora_studio",
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
    fileCount: 3,
    videoCount: 1,
    coverImageUrl: null,
  },
  {
    id: "p2",
    title: "Hex Management",
    status: "published",
    featured: false,
    sortOrder: 0,
    tags: ["Next.js", "TypeScript", "Prisma"],
    url: "https://hex-management.vercel.app",
    githubUrl: "https://github.com/Adeun-Ilemobola/Hex-management",
    createdAt: "2026-05-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    fileCount: 2,
    videoCount: 0,
    coverImageUrl: null,
  },
  {
    id: "p3",
    title: "Pi 5 Hardware Template",
    status: "draft",
    featured: false,
    sortOrder: 2,
    tags: ["Python", "Raspberry Pi"],
    url: null,
    githubUrl: "https://github.com/Adeun-Ilemobola/pi5-project-template",
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    fileCount: 0,
    videoCount: 0,
    coverImageUrl: null,
  },
];

describe("Phases 4 & 5: Studio Workspace, Publishing Workflow, Media/Video & GitHub Import", () => {
  describe("REQ-0008 & REQ-0009: Studio Filtering, Sorting & Auth-Gated Endpoints", () => {
    it("filters by status, tag, and search query cleanly", () => {
      const draftsOnly = filterAndSortStudioProjects(sampleProjects, {
        query: "",
        statusFilter: "draft",
        tagFilter: "",
        sortMode: "featured",
      });
      expect(draftsOnly.map((p) => p.id)).toEqual(["p3"]);

      const rustTag = filterAndSortStudioProjects(sampleProjects, {
        query: "",
        statusFilter: "all",
        tagFilter: "rust",
        sortMode: "featured",
      });
      expect(rustTag.map((p) => p.id)).toEqual(["p1"]);

      const queryMatch = filterAndSortStudioProjects(sampleProjects, {
        query: "prisma",
        statusFilter: "all",
        tagFilter: "",
        sortMode: "featured",
      });
      expect(queryMatch.map((p) => p.id)).toEqual(["p2"]);
    });

    it("sorts featured first, then sortOrder, or by updated / title", () => {
      const byFeatured = filterAndSortStudioProjects(sampleProjects, {
        query: "",
        statusFilter: "all",
        tagFilter: "",
        sortMode: "featured",
      });
      expect(byFeatured.map((p) => p.id)).toEqual(["p1", "p2", "p3"]);

      const byUpdated = filterAndSortStudioProjects(sampleProjects, {
        query: "",
        statusFilter: "all",
        tagFilter: "",
        sortMode: "updated",
      });
      expect(byUpdated.map((p) => p.id)).toEqual(["p3", "p2", "p1"]);

      const byTitle = filterAndSortStudioProjects(sampleProjects, {
        query: "",
        statusFilter: "all",
        tagFilter: "",
        sortMode: "title",
      });
      expect(byTitle.map((p) => p.id)).toEqual(["p2", "p3", "p1"]);
    });

    it("ProjectStoredSchema defaults status to published, featured to false, sortOrder to 0", () => {
      const parsed = ProjectStoredSchema.parse({
        title: "New Hardware Rig",
        description: "# Details",
      });
      expect(parsed.status).toBe("published");
      expect(parsed.featured).toBe(false);
      expect(parsed.sortOrder).toBe(0);
    });

    it("guards GET /api/project/studio, PATCH /api/project/meta/:id, POST /api/project/duplicate/:id, and POST /api/github/import with 401", async () => {
      const studioRes = await app.handle(new Request("http://localhost/api/project/studio"));
      expect(studioRes.status).toBe(401);

      const metaRes = await app.handle(
        new Request("http://localhost/api/project/meta/p1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "draft" }),
        })
      );
      expect(metaRes.status).toBe(401);

      const dupRes = await app.handle(
        new Request("http://localhost/api/project/duplicate/p1", {
          method: "POST",
        })
      );
      expect(dupRes.status).toBe(401);

      const ghRes = await app.handle(
        new Request("http://localhost/api/github/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ repoUrl: "Adeun-Ilemobola/pinora_studio" }),
        })
      );
      expect(ghRes.status).toBe(401);
    });
  });

  describe("REQ-0011 & REQ-0012: Media Markdown Embed & Video Provider Detection", () => {
    it("formats clean Markdown image embeds escaping bracket characters", () => {
      expect(
        formatMarkdownImageSnippet({
          name: "pcb.png",
          alt: "Main [Rev2] PCB",
          remoteUrl: "https://cdn.example.com/pcb.png",
        })
      ).toBe("![Main Rev2 PCB](https://cdn.example.com/pcb.png)");
    });

    it("detects YouTube, Vimeo, Loom, direct MP4/WebM, and external links", () => {
      expect(detectVideoProvider("https://youtu.be/dQw4w9WgXcQ")).toBe("YouTube");
      expect(detectVideoProvider("https://www.youtube.com/watch?v=abc")).toBe("YouTube");
      expect(detectVideoProvider("https://vimeo.com/123456")).toBe("Vimeo");
      expect(detectVideoProvider("https://www.loom.com/share/xyz")).toBe("Loom");
      expect(detectVideoProvider("https://cdn.example.com/demo.mp4")).toBe("Direct Video");
      expect(detectVideoProvider("https://example.com/watch")).toBe("External");
    });
  });

  describe("REQ-0016: GitHub Repository URL Parser & Title Extractor", () => {
    it("parses full GitHub URLs and owner/repo shorthand while rejecting non-GitHub hosts or traversal", () => {
      expect(parseGitHubRepoUrl("https://github.com/Adeun-Ilemobola/Hex-management")).toEqual({
        owner: "Adeun-Ilemobola",
        repo: "Hex-management",
      });
      expect(parseGitHubRepoUrl("https://github.com/Adeun-Ilemobola/pinora_cli.git")).toEqual({
        owner: "Adeun-Ilemobola",
        repo: "pinora_cli",
      });
      expect(parseGitHubRepoUrl("Adeun-Ilemobola/pi5-project-template")).toEqual({
        owner: "Adeun-Ilemobola",
        repo: "pi5-project-template",
      });
      expect(parseGitHubRepoUrl("https://evil.example.com/owner/repo")).toBeNull();
      expect(parseGitHubRepoUrl("https://github.com/../etc/passwd")).toBeNull();
      expect(parseGitHubRepoUrl("")).toBeNull();
    });

    it("extracts readable titles from README headings with clean fallback", () => {
      expect(
        extractTitleFromMarkdown("# PINORA v0.8.0-alpha\n\nSome text", "Pinora_Templat")
      ).toBe("PINORA v0.8.0-alpha");
      expect(extractTitleFromMarkdown("No heading here", "pinora_studio")).toBe("Pinora Studio");
    });
  });
});
