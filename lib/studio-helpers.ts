import type { ProjectStatus } from "@/lib/Zod/project";

export type StudioProjectRow = {
  id: string;
  title: string;
  status: ProjectStatus;
  featured: boolean;
  sortOrder: number;
  tags: string[];
  url: string | null;
  githubUrl: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  fileCount: number;
  videoCount: number;
  coverImageUrl: string | null;
};

export type StatusFilter = "all" | "published" | "draft";
export type SortMode = "featured" | "updated" | "title";

export function filterAndSortStudioProjects(
  projects: StudioProjectRow[],
  options: {
    query: string;
    statusFilter: StatusFilter;
    tagFilter: string;
    sortMode: SortMode;
  }
): StudioProjectRow[] {
  const q = options.query.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (options.statusFilter !== "all" && project.status !== options.statusFilter) {
      return false;
    }
    if (
      options.tagFilter &&
      !project.tags.some((t) => t.toLowerCase() === options.tagFilter.toLowerCase())
    ) {
      return false;
    }
    if (q) {
      const inTitle = project.title.toLowerCase().includes(q);
      const inTags = project.tags.some((t) => t.toLowerCase().includes(q));
      if (!inTitle && !inTags) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortMode === "title") {
      return a.title.localeCompare(b.title);
    }
    if (options.sortMode === "updated") {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}
