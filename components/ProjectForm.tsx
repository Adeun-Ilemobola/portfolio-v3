"use client";

import { ProjectStatus, ProjectStored, ProjectStoredSchema } from "@/lib/Zod/project";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  InputGroup,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldContent,
} from "@/components/ui/field";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import Tagform from "./Tagform";
import { IconRefresh } from "@tabler/icons-react";
import {
  Bold,
  Code,
  Columns2,
  Download,
  Eye,
  FileText,
  Heading2,
  Italic,
  Link2,
  ListChecks,
  PenLine,
  RotateCcw,
  Star,
  Table,
} from "lucide-react";
import { SiGithub } from "react-icons/si";
import VideoLinkForm from "./videoLink";
import ImageForm from "./ImageForm";
import { ProjectMarkdownViewer } from "./ProjectMDXViewer";
import { toast } from "sonner";
import { api } from "@/lib/eden";
import { useAuthUiStore } from "@/lib/Zustand/auth";

type ProjectFormProps = {
  id: string | null;
  onfinish: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
};

type EditorViewMode = "write" | "preview" | "split";

function createEmptyProject(): ProjectStored {
  return {
    id: "",
    title: "",
    description: "",
    tags: [],
    files: [],
    url: "",
    githubUrl: "",
    status: "published",
    featured: false,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    videos: [],
  };
}

function getDraftStorageKey(id: string | null) {
  return `portfolio-studio-draft:${id ?? "new"}`;
}

function loadLocalDraftBackup(id: string | null): ProjectStored | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(getDraftStorageKey(id));
    if (!raw) return null;
    const parsed = ProjectStoredSchema.safeParse(JSON.parse(raw));
    if (parsed.success && (parsed.data.title.trim() || parsed.data.description.trim())) {
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

function extractApiErrorMessage(error: { status?: number; value?: unknown }): string {
  const value = error.value as { message?: string } | string | undefined;
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  if (
    value &&
    typeof value === "object" &&
    typeof value.message === "string" &&
    value.message.trim()
  ) {
    return value.message;
  }
  if (error.status === 401) {
    return "Your session expired. Please sign in again.";
  }
  if (error.status === 422 || error.status === 400) {
    return "Please check your project fields and try again.";
  }
  return "Request failed. Please try again.";
}

export default function ProjectForm({ id, onfinish, onDirtyChange }: ProjectFormProps) {
  const [formData, setFormData] = useState<ProjectStored>(() => createEmptyProject());
  const [error, setError] = useState<Partial<Record<keyof ProjectStored, string>>>({});
  const mode: "create" | "edit" = id ? "edit" : "create";
  const [loading, setLoading] = useState(false);

  // Markdown editor state
  const [editorView, setEditorView] = useState<EditorViewMode>("split");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // GitHub README importer state (REQ-0016)
  const [githubImportUrl, setGithubImportUrl] = useState("");
  const [isImportingGithub, setIsImportingGithub] = useState(false);

  // Dirty tracking & local draft backup
  const [isDirty, setIsDirty] = useState(false);
  const [recoverableDraft, setRecoverableDraft] = useState<ProjectStored | null>(() =>
    loadLocalDraftBackup(id)
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Warn browser tab close when unsaved edits exist
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Auto-save dirty form state locally
  useEffect(() => {
    if (!isDirty || typeof window === "undefined") return;
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(getDraftStorageKey(id), JSON.stringify(formData));
      } catch {
        // Ignore storage quota errors
      }
    }, 600);
    return () => window.clearTimeout(handle);
  }, [formData, id, isDirty]);

  useEffect(() => {
    let active = true;

    async function fetchProject() {
      if (!id) {
        setFormData(createEmptyProject());
        setError({});
        setIsDirty(false);
        return;
      }

      setLoading(true);
      try {
        const { data, error: fetchError } = await api.project({ id }).get();
        if (!active) return;

        if (fetchError || !data) {
          console.error("Failed to fetch project:", fetchError);
          toast.error("Failed to load project. Please try again later.");
          return;
        }

        setFormData({
          id: data.response.id,
          title: data.response.title,
          description: data.response.description,
          tags: data.response.tags,
          files: data.response.files,
          url: data.response.url ?? "",
          githubUrl: data.response.githubUrl ?? "",
          status: data.response.status ?? "published",
          featured: data.response.featured ?? false,
          sortOrder: data.response.sortOrder ?? 0,
          createdAt: new Date(data.response.createdAt),
          updatedAt: new Date(data.response.updatedAt),
          videos: data.response.videos,
        });
        setError({});
        setIsDirty(false);
      } catch (err) {
        console.error("Failed to fetch project:", err);
        if (active) {
          toast.error("Failed to load project. Please try again later.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchProject();

    return () => {
      active = false;
    };
  }, [id]);

  function updateField<K extends keyof ProjectStored>(key: K, value: ProjectStored[K]) {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  }

  function mutateForm(updater: (prev: ProjectStored) => ProjectStored) {
    setFormData(updater);
    setIsDirty(true);
  }

  function clearDraftBackup() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(getDraftStorageKey(id));
    }
    setRecoverableDraft(null);
  }

  async function handleGitHubImport() {
    const candidate = githubImportUrl.trim() || (formData.githubUrl ?? "").trim();
    if (!candidate) {
      toast.error("Paste a GitHub repository URL or owner/repo first.");
      return;
    }

    setIsImportingGithub(true);
    toast.loading("Importing README & metadata from GitHub...", { id: "gh-import" });
    try {
      const { data, error: apiError } = await api.github.import.post({
        repoUrl: candidate,
      });

      if (apiError || !data?.response) {
        if (apiError && Number(apiError.status) === 401) {
          useAuthUiStore.getState().clearSession();
        }
        toast.error(
          apiError ? extractApiErrorMessage(apiError) : "Failed to import from GitHub.",
          { id: "gh-import" }
        );
        return;
      }

      const imported = data.response;
      mutateForm((prev) => {
        const mergedTags = [...prev.tags];
        for (const tag of imported.tags) {
          if (!mergedTags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
            mergedTags.push(tag);
          }
        }
        return {
          ...prev,
          title: prev.title.trim() ? prev.title : imported.title,
          description: imported.description,
          githubUrl: imported.githubUrl,
          url: prev.url?.trim() ? prev.url : imported.url,
          tags: mergedTags,
        };
      });

      setGithubImportUrl("");
      toast.success(`Imported README from ${imported.title}!`, { id: "gh-import" });
    } catch (err) {
      console.error("GitHub import failed:", err);
      toast.error("Failed to import from GitHub.", { id: "gh-import" });
    } finally {
      setIsImportingGithub(false);
    }
  }

  function insertMarkdown(before: string, after = "", placeholder = "text") {
    const el = textareaRef.current;
    if (!el) {
      updateField("description", `${formData.description}${before}${placeholder}${after}`);
      return;
    }

    const start = el.selectionStart ?? formData.description.length;
    const end = el.selectionEnd ?? formData.description.length;
    const selected = formData.description.slice(start, end) || placeholder;
    const nextValue =
      formData.description.slice(0, start) +
      before +
      selected +
      after +
      formData.description.slice(end);

    updateField("description", nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  const readmeStats = useMemo(() => {
    const text = formData.description.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const chars = formData.description.length;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readMin };
  }, [formData.description]);

  async function Submit(overrideStatus?: ProjectStatus) {
    setLoading(true);
    setError({});

    const candidateData: ProjectStored = overrideStatus
      ? { ...formData, status: overrideStatus }
      : formData;

    toast.loading(mode === "create" ? "Creating project..." : "Saving changes...", {
      id: "project-form",
    });

    const validation = ProjectStoredSchema.safeParse(candidateData);
    if (!validation.success) {
      const zodErrors = validation.error.flatten();
      const fieldErrors: Partial<Record<keyof ProjectStored, string>> = Object.fromEntries(
        Object.entries(zodErrors.fieldErrors).map(
          ([field, errors]) => [field, errors?.join(", ")] as [keyof ProjectStored, string]
        )
      );

      setError(fieldErrors);
      setLoading(false);
      toast.error("Please fix the highlighted validation errors.", { id: "project-form" });
      return;
    }

    const payload = validation.data;
    try {
      if (mode === "create") {
        const { error: apiError } = await api.project.create.post(payload);
        if (apiError) {
          if (Number(apiError.status) === 401) {
            useAuthUiStore.getState().clearSession();
          }
          toast.error(extractApiErrorMessage(apiError), { id: "project-form" });
          return;
        }

        clearDraftBackup();
        setIsDirty(false);
        toast.success(
          payload.status === "draft"
            ? "Project saved as draft!"
            : "Project created and published!",
          { id: "project-form" }
        );
        ClearForm();
        onfinish();
      } else {
        if (!id) {
          toast.error("Project ID is missing for update.", { id: "project-form" });
          return;
        }

        const { error: apiError } = await api.project.update({ id }).post(payload);
        if (apiError) {
          if (Number(apiError.status) === 401) {
            useAuthUiStore.getState().clearSession();
          }
          toast.error(extractApiErrorMessage(apiError), { id: "project-form" });
          return;
        }

        clearDraftBackup();
        setIsDirty(false);
        toast.success("Project updated successfully!", { id: "project-form" });
        onfinish();
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred while saving the project.", {
        id: "project-form",
      });
    } finally {
      setLoading(false);
    }
  }

  function ClearForm() {
    setFormData(createEmptyProject());
    setError({});
    setIsDirty(false);
  }

  function handleResetDescription() {
    if (!formData.description.trim()) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm("Clear the entire README description?")
    ) {
      return;
    }
    updateField("description", "");
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-2 sm:p-4">
      {/* Local Draft Recovery Banner */}
      {recoverableDraft && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm backdrop-blur-md">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-primary" />
            <span>
              Unsaved local backup found for{" "}
              <strong className="text-foreground">
                {recoverableDraft.title || "Untitled draft"}
              </strong>
              .
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="xs"
              onClick={() => {
                setFormData(recoverableDraft);
                setIsDirty(true);
                setRecoverableDraft(null);
                toast.success("Restored unsaved local draft.");
              }}
            >
              Restore Draft
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={clearDraftBackup}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* 1-Click GitHub README Importer (REQ-0016) */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border/30 bg-muted/10 p-4 backdrop-blur-md sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <SiGithub className="h-4 w-4 text-primary" />
          <span className="whitespace-nowrap">Import from GitHub</span>
        </div>
        <Input
          placeholder="https://github.com/Adeun-Ilemobola/pinora_studio or owner/repo"
          value={githubImportUrl}
          onChange={(e) => setGithubImportUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleGitHubImport();
            }
          }}
          disabled={loading || isImportingGithub}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleGitHubImport()}
          disabled={loading || isImportingGithub}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isImportingGithub ? "Importing..." : "Fetch README"}</span>
        </Button>
      </div>

      {/* Publishing & Visibility Controls (REQ-0009) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/30 bg-muted/10 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-border/30 bg-background/40 p-1">
            <Button
              type="button"
              size="xs"
              variant={formData.status === "published" ? "default" : "ghost"}
              onClick={() => updateField("status", "published")}
              disabled={loading}
            >
              Published
            </Button>
            <Button
              type="button"
              size="xs"
              variant={formData.status === "draft" ? "default" : "ghost"}
              onClick={() => updateField("status", "draft")}
              disabled={loading}
            >
              Draft
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            variant={formData.featured ? "default" : "outline"}
            onClick={() => updateField("featured", !formData.featured)}
            disabled={loading}
          >
            <Star className={`h-3.5 w-3.5 ${formData.featured ? "fill-current" : ""}`} />
            <span>{formData.featured ? "Featured" : "Pin as Featured"}</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="project-sort-order"
            className="font-mono text-xs text-muted-foreground"
          >
            Order
          </label>
          <Input
            id="project-sort-order"
            type="number"
            className="h-8 w-20 font-mono text-xs"
            value={formData.sortOrder ?? 0}
            onChange={(e) => updateField("sortOrder", Number.parseInt(e.target.value, 10) || 0)}
            disabled={loading}
          />
          {isDirty && (
            <Badge variant="outline" className="font-mono text-[10px] text-primary">
              Unsaved changes
            </Badge>
          )}
        </div>
      </div>

      {/* Core Metadata */}
      <div className="flex flex-col gap-4 md:flex-row">
        <Field>
          <FieldLabel>Title</FieldLabel>
          <FieldContent>
            <InputGroup>
              <Input
                type="text"
                placeholder="e.g. Pinora Studio"
                value={formData.title}
                onChange={(e) => updateField("title", e.target.value)}
                disabled={loading}
              />
            </InputGroup>
            {error.title && <FieldError>{error.title}</FieldError>}
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel>Live Deploy URL (optional)</FieldLabel>
          <FieldContent>
            <InputGroup>
              <Input
                type="url"
                placeholder="https://example.com"
                value={formData.url ?? ""}
                onChange={(e) => updateField("url", e.target.value)}
                disabled={loading}
              />
            </InputGroup>
            {error.url && <FieldError>{error.url}</FieldError>}
          </FieldContent>
        </Field>
      </div>

      <div className="flex flex-col gap-4 md:flex-row">
        <Field>
          <FieldLabel>GitHub URL (optional)</FieldLabel>
          <FieldContent>
            <InputGroup>
              <Input
                type="url"
                placeholder="https://github.com/username/repo"
                value={formData.githubUrl ?? ""}
                onChange={(e) => updateField("githubUrl", e.target.value)}
                disabled={loading}
              />
            </InputGroup>
            {error.githubUrl && <FieldError>{error.githubUrl}</FieldError>}
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel>Tags</FieldLabel>
          <FieldContent>
            <Tagform
              tags={formData.tags}
              onAddTag={(tag) =>
                mutateForm((prev) => ({ ...prev, tags: [...prev.tags, tag] }))
              }
              onRemoveTag={(tag) =>
                mutateForm((prev) => ({
                  ...prev,
                  tags: prev.tags.filter((t) => t !== tag),
                }))
              }
              isDisabled={loading}
            />
            {error.tags && <FieldError>{error.tags}</FieldError>}
          </FieldContent>
        </Field>
      </div>

      {/* Video Links (REQ-0012) */}
      <Field>
        <FieldLabel>Videos</FieldLabel>
        <FieldContent>
          <VideoLinkForm
            videos={formData.videos}
            AddVideo={(video) => {
              mutateForm((prev) => ({
                ...prev,
                videos: [...prev.videos, { ...video }],
              }));
            }}
            RemoveVideo={(videoId) =>
              mutateForm((prev) => ({
                ...prev,
                videos: prev.videos.filter((v) => v.id !== videoId),
              }))
            }
            UpdateVideo={(updatedVideo) =>
              mutateForm((prev) => ({
                ...prev,
                videos: prev.videos.map((v) =>
                  v.id === updatedVideo.id ? updatedVideo : v
                ),
              }))
            }
            ReorderVideos={(reordered) => updateField("videos", reordered)}
            isDisabled={loading}
          />
          {error.videos && <FieldError>{error.videos}</FieldError>}
        </FieldContent>
      </Field>

      {/* Rich Markdown README Editor with Write / Preview / Split (REQ-0010) */}
      <Field>
        <FieldLabel>Description (Markdown / README.md)</FieldLabel>
        <FieldContent>
          <div className="overflow-hidden rounded-2xl border border-border/30 bg-muted/10 backdrop-blur-xl">
            {/* Editor Header & Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/25 bg-muted/15 px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 font-mono text-xs font-medium text-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  <span>README.md</span>
                </div>

                <div className="hidden h-4 w-px bg-border/40 sm:block" />

                <div className="flex flex-wrap items-center gap-0.5">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Heading"
                    onClick={() => insertMarkdown("\n## ", "\n", "Section Heading")}
                    disabled={loading || editorView === "preview"}
                  >
                    <Heading2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Bold"
                    onClick={() => insertMarkdown("**", "**", "bold text")}
                    disabled={loading || editorView === "preview"}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Italic"
                    onClick={() => insertMarkdown("*", "*", "italic text")}
                    disabled={loading || editorView === "preview"}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Code block"
                    onClick={() => insertMarkdown("\n```ts\n", "\n```\n", "// code")}
                    disabled={loading || editorView === "preview"}
                  >
                    <Code className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Link"
                    onClick={() => insertMarkdown("[", "](https://)", "link label")}
                    disabled={loading || editorView === "preview"}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Checklist"
                    onClick={() => insertMarkdown("\n- [x] ", "\n- [ ] Next step", "Completed task")}
                    disabled={loading || editorView === "preview"}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    title="Table"
                    onClick={() =>
                      insertMarkdown(
                        "\n| Component | Details |\n|---|---|\n| ",
                        " | Value |\n",
                        "MCU"
                      )
                    }
                    disabled={loading || editorView === "preview"}
                  >
                    <Table className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <div className="flex items-center rounded-lg border border-border/30 bg-background/40 p-0.5">
                  <Button
                    type="button"
                    size="xs"
                    variant={editorView === "write" ? "default" : "ghost"}
                    onClick={() => setEditorView("write")}
                  >
                    <PenLine className="h-3 w-3" />
                    Write
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={editorView === "split" ? "default" : "ghost"}
                    onClick={() => setEditorView("split")}
                    className="hidden md:inline-flex"
                  >
                    <Columns2 className="h-3 w-3" />
                    Split
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={editorView === "preview" ? "default" : "ghost"}
                    onClick={() => setEditorView("preview")}
                  >
                    <Eye className="h-3 w-3" />
                    Preview
                  </Button>
                </div>

                <InputGroupButton
                  type="button"
                  title="Clear description"
                  onClick={handleResetDescription}
                  size="icon-xs"
                  disabled={loading || !formData.description}
                >
                  <IconRefresh />
                </InputGroupButton>
              </div>
            </div>

            {/* Editor Panes */}
            <div
              className={
                editorView === "split"
                  ? "grid grid-cols-1 divide-y divide-border/25 md:grid-cols-2 md:divide-x md:divide-y-0"
                  : "grid grid-cols-1"
              }
            >
              {editorView !== "preview" && (
                <InputGroupTextarea
                  ref={textareaRef}
                  id="textarea-project-readme"
                  placeholder="# Project Overview&#10;&#10;Paste your README.md or use 'Fetch README' above..."
                  className="custom-scrollbar min-h-[340px] max-h-[540px] w-full resize-y border-0 bg-transparent p-4 font-mono text-sm leading-6 focus-visible:ring-0"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  disabled={loading}
                />
              )}

              {editorView !== "write" && (
                <div className="custom-scrollbar min-h-[340px] max-h-[540px] overflow-y-auto bg-background/25 p-5">
                  <ProjectMarkdownViewer
                    content={
                      formData.description ||
                      "*Live Markdown preview will appear here as you write.*"
                    }
                  />
                </div>
              )}
            </div>

            {/* Footer telemetry */}
            <div className="flex items-center justify-between border-t border-border/20 bg-muted/10 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
              <span>
                {readmeStats.words} words · {readmeStats.chars} chars · ~{readmeStats.readMin} min
                read
              </span>
              <span>GitHub Flavored Markdown (GFM)</span>
            </div>
          </div>

          {error.description && <FieldError>{error.description}</FieldError>}
        </FieldContent>
      </Field>

      {/* Enhanced Media Manager (REQ-0011) */}
      <Field>
        {error.files && <FieldError>{error.files}</FieldError>}
        <FieldContent>
          <ImageForm
            images={formData.files ?? []}
            onDelete={(fileId) =>
              mutateForm((prev) => ({
                ...prev,
                files: prev.files.filter((f) => f.id !== fileId),
              }))
            }
            onSubmit={(file) =>
              mutateForm((prev) => ({
                ...prev,
                files: [...prev.files, file],
              }))
            }
            changeImageStatus={(fileId, status) =>
              setFormData((prev) => ({
                ...prev,
                files: prev.files.map((f) =>
                  f.id === fileId
                    ? {
                        ...f,
                        uploadStatus: status,
                      }
                    : f
                ),
              }))
            }
            onReorder={(reordered) => updateField("files", reordered)}
            onUpdateMeta={(fileId, meta) =>
              mutateForm((prev) => ({
                ...prev,
                files: prev.files.map((f) =>
                  f.id === fileId
                    ? {
                        ...f,
                        alt: meta.alt,
                        caption: meta.caption,
                      }
                    : f
                ),
              }))
            }
            isDisabled={loading}
          />
        </FieldContent>
      </Field>

      {/* Primary Action Bar */}
      {mode === "edit" ? (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Button type="button" onClick={() => void Submit()} disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </Button>
          {formData.status === "draft" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void Submit("published")}
              disabled={loading}
            >
              Save & Publish
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Button type="button" onClick={() => void Submit()} disabled={loading}>
            {loading
              ? "Creating..."
              : formData.status === "draft"
                ? "Create Draft"
                : "Create & Publish"}
          </Button>
          {formData.status === "published" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void Submit("draft")}
              disabled={loading}
            >
              Save as Draft
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={ClearForm} disabled={loading}>
            Clear Form
          </Button>
        </div>
      )}
    </div>
  );
}
