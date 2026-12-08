"use client";

import useAuthGuard from "@/hooks/useAuthGuard";
import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import ProjectForm from "@/components/ProjectForm";
import { api } from "@/lib/eden";
import {
  ArrowLeft,
  Clock,
  CopyPlus,
  ExternalLink,
  Eye,
  FileCode2,
  Film,
  Globe,
  Image as ImageIcon,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useAuthUiStore } from "@/lib/Zustand/auth";
import type { ProjectStatus } from "@/lib/Zod/project";
import {
  filterAndSortStudioProjects,
  type SortMode,
  type StatusFilter,
  type StudioProjectRow,
} from "@/lib/studio-helpers";

function formatExpiryRemaining(expire: Date | null): string {
  if (!expire) return "Active";
  const diffMs = expire.getTime() - Date.now();
  if (diffMs <= 0) return "Expired";
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

export default function Page() {
  const [showAuthPopup, setShowAuthPopup] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [projects, setProjects] = useState<StudioProjectRow[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [mode, setMode] = useState<"create" | "update" | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<StudioProjectRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditorDirty, setIsEditorDirty] = useState(false);

  // Dashboard filters (REQ-0008)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [tagFilter, setTagFilter] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("featured");

  const expire = useAuthUiStore((s) => s.expire);

  const { isAuthenticated, isChecking, sendAuthRequest, createSession, logout } = useAuthGuard({
    ShowAuthPopup: setShowAuthPopup,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;

    async function fetchStudioProjects() {
      setIsLoading(true);
      try {
        const { data, error } = await api.project.studio.get();
        if (!active) return;

        if (error || !data) {
          if (error && Number(error.status) === 401) {
            useAuthUiStore.getState().clearSession();
            return;
          }
          console.error("Failed to fetch studio projects:", error);
          toast.error("Failed to load projects. Please try again later.");
          return;
        }

        setProjects(data.response as StudioProjectRow[]);
      } catch (error) {
        console.error("Failed to fetch studio projects:", error);
        if (active) {
          toast.error("Failed to load projects. Please try again later.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchStudioProjects();

    return () => {
      active = false;
    };
  }, [isAuthenticated, refreshKey]);

  const activeProjects = useMemo(
    () => (isAuthenticated ? projects : []),
    [isAuthenticated, projects]
  );

  const allTags = useMemo(() => {
    const tagMap = new Map<string, string>();
    for (const p of activeProjects) {
      for (const t of p.tags) {
        const key = t.toLowerCase();
        if (!tagMap.has(key)) tagMap.set(key, t);
      }
    }
    return Array.from(tagMap.values()).sort((a, b) => a.localeCompare(b));
  }, [activeProjects]);

  const visibleProjects = useMemo(
    () =>
      filterAndSortStudioProjects(activeProjects, {
        query: searchQuery,
        statusFilter,
        tagFilter,
        sortMode,
      }),
    [activeProjects, searchQuery, statusFilter, tagFilter, sortMode]
  );

  const stats = useMemo(() => {
    const published = activeProjects.filter((p) => p.status === "published").length;
    const drafts = activeProjects.length - published;
    const images = activeProjects.reduce((sum, p) => sum + p.fileCount, 0);
    const videos = activeProjects.reduce((sum, p) => sum + p.videoCount, 0);
    return { total: activeProjects.length, published, drafts, images, videos };
  }, [activeProjects]);

  function openCreateMode() {
    setProjectId(null);
    setIsEditorDirty(false);
    setMode("create");
  }

  function openEditMode(id: string) {
    setProjectId(id);
    setIsEditorDirty(false);
    setMode("update");
  }

  function backToList(force = false) {
    if (
      !force &&
      isEditorDirty &&
      typeof window !== "undefined" &&
      !window.confirm("You have unsaved changes. Return to the project list anyway?")
    ) {
      return;
    }
    setMode(null);
    setProjectId(null);
    setIsEditorDirty(false);
  }

  async function toggleStatus(project: StudioProjectRow) {
    const nextStatus: ProjectStatus = project.status === "published" ? "draft" : "published";
    const { error } = await api.project.meta({ id: project.id }).patch({
      status: nextStatus,
    });
    if (error) {
      if (Number(error.status) === 401) {
        useAuthUiStore.getState().clearSession();
      }
      toast.error("Failed to update project status.");
      return;
    }
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
    );
    toast.success(
      nextStatus === "published"
        ? `"${project.title}" is now published.`
        : `"${project.title}" moved to drafts.`
    );
  }

  async function toggleFeatured(project: StudioProjectRow) {
    const nextFeatured = !project.featured;
    const { error } = await api.project.meta({ id: project.id }).patch({
      featured: nextFeatured,
    });
    if (error) {
      if (Number(error.status) === 401) {
        useAuthUiStore.getState().clearSession();
      }
      toast.error("Failed to update featured flag.");
      return;
    }
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, featured: nextFeatured } : p))
    );
    toast.success(
      nextFeatured
        ? `Pinned "${project.title}" as featured.`
        : `Unpinned "${project.title}".`
    );
  }

  async function duplicateProject(project: StudioProjectRow) {
    toast.loading(`Duplicating "${project.title}"...`, { id: "duplicate-project" });
    const { error } = await api.project.duplicate({ id: project.id }).post();
    if (error) {
      if (Number(error.status) === 401) {
        useAuthUiStore.getState().clearSession();
      }
      toast.error("Failed to duplicate project.", { id: "duplicate-project" });
      return;
    }
    setRefreshKey((k) => k + 1);
    toast.success(`Created draft copy of "${project.title}".`, { id: "duplicate-project" });
  }

  async function confirmDeleteProject() {
    if (!pendingDelete || isDeleting) return;

    const target = pendingDelete;
    setIsDeleting(true);
    toast.loading(`Deleting "${target.title}"...`, { id: "delete-project" });

    try {
      const response = await api.project.remove({ id: target.id }).delete();

      if (response.error) {
        if (Number(response.error.status) === 401) {
          useAuthUiStore.getState().clearSession();
          toast.error("Your session expired. Please sign in again.", { id: "delete-project" });
        } else {
          toast.error("Failed to delete project. Please try again later.", {
            id: "delete-project",
          });
        }
        return;
      }

      setPendingDelete(null);
      setRefreshKey((prev) => prev + 1);
      toast.success(`Deleted "${target.title}".`, { id: "delete-project" });
    } catch (error) {
      console.error("Failed to delete project:", error);
      toast.error("Failed to delete project. Please try again later.", { id: "delete-project" });
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleSignOut() {
    await logout();
    setProjects([]);
    setMode(null);
    setProjectId(null);
    setIsEditorDirty(false);
    setShowAuthPopup(true);
    toast.success("Signed out of Studio.");
  }

  return (
    <div className="flex min-h-dvh w-dvw bg-background/5 text-foreground backdrop-blur-xs">
      <AuthPopup
        ShowAuthPopup={setShowAuthPopup}
        show={showAuthPopup}
        onClick={sendAuthRequest}
        onSendCode={createSession}
      />

      <DeleteConfirmDialog
        project={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setPendingDelete(null);
        }}
        onConfirm={confirmDeleteProject}
      />

      {isAuthenticated ? (
        <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
          {/* Studio Header */}
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/30 bg-muted/10 px-4 py-3 backdrop-blur-md">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary/80">
                Portfolio CMS
              </p>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">Studio</h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 font-mono text-[11px]">
                <Clock className="h-3 w-3 text-primary" />
                {formatExpiryRemaining(expire)}
              </Badge>

              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Portfolio</span>
              </Link>

              <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
            </div>
          </header>

          {mode === null ? (
            <div className="flex flex-col gap-5">
              {/* Overview Stats Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card className="border-border/30 bg-muted/10 p-4 backdrop-blur-md">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Projects
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                    {stats.total}
                  </p>
                </Card>
                <Card className="border-border/30 bg-muted/10 p-4 backdrop-blur-md">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Published
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-primary">
                    {stats.published}
                  </p>
                </Card>
                <Card className="border-border/30 bg-muted/10 p-4 backdrop-blur-md">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Drafts
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                    {stats.drafts}
                  </p>
                </Card>
                <Card className="border-border/30 bg-muted/10 p-4 backdrop-blur-md">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Media Assets
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                    {stats.images} <span className="text-xs text-muted-foreground">img</span> ·{" "}
                    {stats.videos} <span className="text-xs text-muted-foreground">vid</span>
                  </p>
                </Card>
              </div>

              {/* Filter & Action Toolbar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border/30 bg-muted/10 p-3 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search projects or tags..."
                      className="pl-9"
                    />
                  </div>

                  <div className="flex items-center rounded-lg border border-border/30 bg-background/40 p-0.5">
                    {(["all", "published", "draft"] as StatusFilter[]).map((st) => (
                      <Button
                        key={st}
                        type="button"
                        size="xs"
                        variant={statusFilter === st ? "default" : "ghost"}
                        onClick={() => setStatusFilter(st)}
                        className="capitalize"
                      >
                        {st}
                      </Button>
                    ))}
                  </div>

                  {allTags.length > 0 && (
                    <select
                      aria-label="Filter by tag"
                      value={tagFilter}
                      onChange={(e) => setTagFilter(e.target.value)}
                      className="h-8 rounded-lg border border-border/40 bg-background/60 px-2.5 text-xs text-foreground outline-none"
                    >
                      <option value="">All tags</option>
                      {allTags.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Sort projects"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="h-8 rounded-lg border border-border/40 bg-background/60 px-2.5 text-xs text-foreground outline-none"
                  >
                    <option value="featured">Sort: Featured / Order</option>
                    <option value="updated">Sort: Recently Updated</option>
                    <option value="title">Sort: Title A–Z</option>
                  </select>
                </div>

                <Button type="button" onClick={openCreateMode} className="shrink-0">
                  <Plus className="h-4 w-4" />
                  <span>Create New Project</span>
                </Button>
              </div>

              {/* Project Directory */}
              <div className="flex flex-col gap-3">
                {isLoading && (
                  <Card className="border-border/30 bg-muted/10 p-6 text-sm text-muted-foreground backdrop-blur-md">
                    Loading Studio directory...
                  </Card>
                )}

                {!isLoading && visibleProjects.length === 0 && (
                  <Card className="border-dashed border-border/40 bg-muted/5 p-8 text-center text-sm text-muted-foreground backdrop-blur-md">
                    {projects.length === 0
                      ? "No projects yet. Click 'Create New Project' to add your first entry."
                      : "No projects match your current search or filters."}
                  </Card>
                )}

                {!isLoading &&
                  visibleProjects.map((project) => (
                    <Card
                      key={project.id}
                      className="flex flex-col gap-4 border-border/30 bg-muted/10 p-4 backdrop-blur-md transition-colors hover:border-primary/35 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/40 bg-background/40">
                          {project.coverImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={project.coverImageUrl}
                              alt={project.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <FileCode2 className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate font-mono text-base font-semibold text-foreground">
                              {project.title}
                            </h2>

                            <Badge
                              variant={project.status === "published" ? "default" : "secondary"}
                              className="font-mono text-[10px] uppercase"
                            >
                              {project.status}
                            </Badge>

                            {project.featured && (
                              <Badge
                                variant="outline"
                                className="gap-1 border-primary/40 font-mono text-[10px] text-primary"
                              >
                                <Star className="h-2.5 w-2.5 fill-current" />
                                Featured
                              </Badge>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="h-3 w-3" />
                              {project.fileCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Film className="h-3 w-3" />
                              {project.videoCount}
                            </span>
                            <span>
                              Updated {new Date(project.updatedAt).toISOString().split("T")[0]}
                            </span>
                          </div>

                          {project.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {project.tags.slice(0, 5).map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="outline"
                                  className="font-mono text-[10px]"
                                >
                                  {tag}
                                </Badge>
                              ))}
                              {project.tags.length > 5 && (
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  +{project.tags.length - 5}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void toggleStatus(project)}
                          title={
                            project.status === "published"
                              ? "Move to Draft"
                              : "Publish to Portfolio"
                          }
                        >
                          <Globe className="h-3.5 w-3.5" />
                          <span>{project.status === "published" ? "Unpublish" : "Publish"}</span>
                        </Button>

                        <Button
                          type="button"
                          size="icon"
                          variant={project.featured ? "default" : "ghost"}
                          onClick={() => void toggleFeatured(project)}
                          title={project.featured ? "Unpin featured" : "Pin as featured"}
                          aria-label={`Toggle featured for ${project.title}`}
                        >
                          <Star className={`h-3.5 w-3.5 ${project.featured ? "fill-current" : ""}`} />
                        </Button>

                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => void duplicateProject(project)}
                          title="Duplicate as draft"
                          aria-label={`Duplicate ${project.title}`}
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            window.open(`/project/${project.id}`, "_blank", "noopener,noreferrer")
                          }
                          title="Preview project page"
                          aria-label={`View ${project.title}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          onClick={() => openEditMode(project.id)}
                          title="Edit project"
                          aria-label={`Edit ${project.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          onClick={() => setPendingDelete(project)}
                          title="Delete project"
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <Button type="button" variant="ghost" onClick={() => backToList(false)}>
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to project list</span>
                </Button>
              </div>

              <ProjectForm
                key={projectId ?? "new"}
                id={projectId}
                onDirtyChange={setIsEditorDirty}
                onfinish={() => {
                  backToList(true);
                  setRefreshKey((prev) => prev + 1);
                }}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-col items-center justify-center p-6 text-center">
          <div className="w-full space-y-4 rounded-2xl border border-border/40 bg-background/40 p-8 shadow-xl backdrop-blur-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/10">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {isChecking ? "Checking session..." : "Studio Access Required"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isChecking
                  ? "Verifying your active admin session."
                  : "Sign in with a one-time email verification code to manage projects."}
              </p>
            </div>
            {!isChecking && (
              <div className="flex flex-col gap-2 pt-2">
                <Button type="button" size="lg" onClick={() => setShowAuthPopup(true)}>
                  Sign in to Studio
                </Button>
                <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Return to Portfolio
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DeleteConfirmDialog({
  project,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  project: StudioProjectRow | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Dialog
      open={project !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogOverlay />
      <DialogContent className="overflow-hidden rounded-2xl border border-destructive/30 bg-background/85 p-6 text-foreground shadow-2xl backdrop-blur-2xl sm:max-w-md">
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/15 text-destructive">
              <Trash2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground">Delete project?</h2>
              <p className="text-sm text-muted-foreground">
                This will permanently remove{" "}
                <span className="font-medium text-foreground">{project?.title}</span>, its video
                links, and all uploaded R2 images. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void onConfirm()}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Permanently"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type AuthPopupProps = {
  ShowAuthPopup: React.Dispatch<React.SetStateAction<boolean>>;
  show: boolean;
  onClick: () => Promise<boolean>;
  onSendCode: (code: string) => Promise<boolean>;
};

function AuthPopup({ ShowAuthPopup, show, onClick, onSendCode }: AuthPopupProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [inputCode, setInputCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isRequestingCode, setIsRequestingCode] = useState(false);

  async function handleRequestCode() {
    if (isRequestingCode) return;
    setIsRequestingCode(true);
    toast.loading("Requesting login code...", { id: "auth" });
    const result = await onClick();
    if (!result) {
      const latestMsg =
        useAuthUiStore.getState().msg.content ??
        "Failed to request login code. Please try again.";
      toast.error(latestMsg, { id: "auth" });
      setIsRequestingCode(false);
      return;
    }
    setIsProcessing(true);
    setIsRequestingCode(false);
    toast.success("Login code sent! Please check your email.", { id: "auth" });
  }

  async function handleSend() {
    if (isSendingCode) return;
    const trimmed = inputCode.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      toast.error("Please enter the 6-digit verification code.", { id: "auth" });
      return;
    }

    setIsSendingCode(true);
    const result = await onSendCode(trimmed);

    if (!result) {
      const latestMsg =
        useAuthUiStore.getState().msg.content ??
        "Failed to verify code. Please check the code and try again.";
      toast.error(latestMsg, { id: "auth" });
      setIsSendingCode(false);
      return;
    }

    setInputCode("");
    setIsProcessing(false);
    setIsSendingCode(false);
    toast.success("Signed in to Studio!", { id: "auth" });
  }

  return (
    <Dialog open={show} onOpenChange={ShowAuthPopup}>
      <DialogOverlay />

      <DialogContent
        className="
          overflow-hidden rounded-2xl border border-border/40
          bg-background/50 p-0 text-foreground
          shadow-2xl backdrop-blur-2xl sm:max-w-md
        "
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/[0.05] to-transparent" />
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-64 w-64 rounded-full bg-secondary/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 p-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.22em] text-primary/80">Admin Access</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Sign in to continue
            </h2>
            <p className="text-sm text-muted-foreground">
              {isProcessing
                ? "Enter the 6-digit code sent to your admin email (valid for 15 minutes)."
                : "Request a one-time 6-digit login code sent to your admin email."}
            </p>
          </div>

          {!isProcessing ? (
            <Button
              type="button"
              onClick={handleRequestCode}
              disabled={isRequestingCode}
              size="lg"
              className="w-full"
            >
              {isRequestingCode ? "Requesting..." : "Request Login Code"}
            </Button>
          ) : (
            <div className="space-y-4">
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="Enter 6-digit code"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                disabled={isSendingCode}
              />

              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  onClick={handleSend}
                  disabled={isSendingCode}
                  size="lg"
                  className="w-full"
                >
                  {isSendingCode ? "Verifying..." : "Verify & Sign In"}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isRequestingCode || isSendingCode}
                  onClick={handleRequestCode}
                >
                  {isRequestingCode ? "Sending new code..." : "Resend code"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
