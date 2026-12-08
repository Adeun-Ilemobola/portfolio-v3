"use client";

import { Badge } from "@/components/ui/badge";
import React, { useEffect, useRef, useState } from "react";
import { Card } from "./ui/card";
import Image from "next/image";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogOverlay } from "./ui/dialog";
import { Field, FieldLabel } from "./ui/field";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  ImagePlus,
  Pencil,
  Star,
  UploadCloud,
  X,
} from "lucide-react";
import {
  ClientFile,
  createClientFile,
  PersistedFile,
  PersistedFileSchema,
  UploadStatus,
} from "@/lib/Zod/file";
import { deleteSingleFile, uploadSingleFile } from "@/lib/r2-helpers";
import { toast } from "sonner";

type Props = {
  onDelete: (id: string) => void;
  onSubmit: (image: PersistedFile) => void;
  images: PersistedFile[];
  changeImageStatus: (id: string, status: UploadStatus) => void;
  onReorder?: (images: PersistedFile[]) => void;
  onUpdateMeta?: (id: string, meta: { alt?: string; caption?: string }) => void;
  isDisabled?: boolean;
};

export function formatMarkdownImageSnippet(image: {
  name: string;
  alt?: string;
  remoteUrl: string;
}): string {
  const altText = (image.alt?.trim() || image.name || "Project image").replace(/[\[\]]/g, "");
  return `![${altText}](${image.remoteUrl})`;
}

function revokeBlobUrl(url: string | undefined) {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

export default function ImageForm({
  onDelete,
  onSubmit,
  images,
  changeImageStatus,
  onReorder,
  onUpdateMeta,
  isDisabled = false,
}: Props) {
  const [mode, setMode] = useState<"view" | "hover">("view");
  const [clientFiles, setClientFiles] = useState<ClientFile[]>([]);
  const [editingImage, setEditingImage] = useState<PersistedFile | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const deletingRef = useRef(new Set<string>());
  const blobUrlsRef = useRef(new Set<string>());

  useEffect(() => {
    const trackedUrls = blobUrlsRef.current;
    return () => {
      for (const url of trackedUrls) {
        revokeBlobUrl(url);
      }
      trackedUrls.clear();
    };
  }, []);

  function updateClientFileStatus(fileId: string, status: UploadStatus) {
    setClientFiles((prev) =>
      prev.map((file) => (file.id === fileId ? { ...file, uploadStatus: status } : file))
    );
  }

  async function handleFile(files: File[]) {
    if (files.length === 0) return;

    const newLocalFiles = files.map((file) => createClientFile(file));
    const noDuplicates = newLocalFiles.filter((nf) => {
      const dupInPersisted = images.some(
        (img) => img.name === nf.localFile?.name && img.size === nf.localFile?.size
      );
      const dupInPending = clientFiles.some(
        (cf) => cf.name === nf.localFile?.name && cf.size === nf.localFile?.size
      );
      if (dupInPersisted || dupInPending) {
        revokeBlobUrl(nf.remoteUrl);
        return false;
      }
      return true;
    });

    for (const file of noDuplicates) {
      if (file.remoteUrl.startsWith("blob:")) {
        blobUrlsRef.current.add(file.remoteUrl);
      }
    }

    setClientFiles((prev) => [...prev, ...noDuplicates]);
    if (noDuplicates.length > 0) {
      void saveFiles(noDuplicates);
    }
  }

  async function saveFiles(files: ClientFile[]) {
    for (const file of files) {
      updateClientFileStatus(file.id, "uploading");
      try {
        const { url, key } = await uploadSingleFile(file.localFile!, file.id);
        const savedFile = PersistedFileSchema.parse({
          ...file,
          remoteUrl: url,
          cloudKey: key,
          sortOrder: images.length,
          uploadStatus: "uploaded",
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        revokeBlobUrl(file.remoteUrl);
        blobUrlsRef.current.delete(file.remoteUrl);

        setClientFiles((prev) => prev.filter((f) => f.id !== file.id));
        onSubmit(savedFile);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : `Failed to upload ${file.name}.`;
        console.error("Failed to upload file:", error);
        updateClientFileStatus(file.id, "failed");
        toast.error(`Upload failed (${file.name}): ${message}`);
      }
    }
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    if (isDisabled) return;
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    void handleFile(files);
    setMode("view");
  }

  async function removeImage(id: string) {
    if (isDisabled) return;
    if (deletingRef.current.has(id)) return;

    const pendingClientFile = clientFiles.find((cf) => cf.id === id);
    if (pendingClientFile) {
      revokeBlobUrl(pendingClientFile.remoteUrl);
      blobUrlsRef.current.delete(pendingClientFile.remoteUrl);
      setClientFiles((prev) => prev.filter((cf) => cf.id !== id));
      return;
    }

    deletingRef.current.add(id);
    changeImageStatus(id, "deleting");

    const img = images.find((i) => i.id === id);
    if (!img) {
      deletingRef.current.delete(id);
      onDelete(id);
      return;
    }

    try {
      if (img.cloudKey) {
        const { success } = await deleteSingleFile(img.cloudKey, id);
        if (!success) {
          changeImageStatus(id, "failed");
          toast.error(`Failed to delete ${img.name} from storage.`);
          deletingRef.current.delete(id);
          return;
        }
      }

      changeImageStatus(id, "deleted");

      setTimeout(() => {
        onDelete(id);
        deletingRef.current.delete(id);
      }, 350);
    } catch (err) {
      console.error(err);
      changeImageStatus(id, "failed");
      toast.error(err instanceof Error ? err.message : `Failed to delete ${img.name}.`);
      deletingRef.current.delete(id);
    }
  }

  function movePersistedImage(index: number, targetIndex: number) {
    if (!onReorder) return;
    if (targetIndex < 0 || targetIndex >= images.length || targetIndex === index) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onReorder(next.map((img, idx) => ({ ...img, sortOrder: idx })));
  }

  async function copyMarkdownSnippet(img: PersistedFile) {
    const snippet = formatMarkdownImageSnippet(img);
    try {
      await navigator.clipboard.writeText(snippet);
      toast.success("Copied Markdown image snippet to clipboard.");
    } catch {
      toast.error("Failed to copy Markdown snippet.");
    }
  }

  function openMetaEditor(img: PersistedFile) {
    setEditingImage(img);
    setEditAlt(img.alt ?? "");
    setEditCaption(img.caption ?? "");
  }

  function saveMetaEditor() {
    if (!editingImage || !onUpdateMeta) {
      setEditingImage(null);
      return;
    }
    onUpdateMeta(editingImage.id, {
      alt: editAlt.trim(),
      caption: editCaption.trim(),
    });
    setEditingImage(null);
    toast.success("Image metadata updated (save project to persist).");
  }

  const totalCount = clientFiles.length + images.length;

  return (
    <>
      <Dialog
        open={editingImage !== null}
        onOpenChange={(open) => {
          if (!open) setEditingImage(null);
        }}
      >
        <DialogOverlay />
        <DialogContent className="rounded-2xl border border-border/40 bg-background/90 p-6 shadow-2xl backdrop-blur-2xl sm:max-w-md">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Edit Image Metadata</h3>
              <p className="truncate text-xs text-muted-foreground">{editingImage?.name}</p>
            </div>

            <Field>
              <FieldLabel htmlFor="img-alt">Alt Text (accessibility & Markdown)</FieldLabel>
              <Input
                id="img-alt"
                placeholder="e.g. ESP32 LiDAR mount assembled on 3D printed chassis"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="img-caption">Caption (optional)</FieldLabel>
              <Input
                id="img-caption"
                placeholder="e.g. Rev 2 wiring harness under load test"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingImage(null)}>
                Cancel
              </Button>
              <Button type="button" onClick={saveMetaEditor}>
                Save Metadata
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Card
        className={`
          relative w-full overflow-hidden rounded-2xl
          border border-border/30 bg-muted/10
          shadow-[0_12px_40px_rgba(0,0,0,0.1)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.24)]
          backdrop-blur-xl transition-colors duration-300
          ${isDisabled ? "pointer-events-none opacity-50" : "cursor-pointer"}
        `}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMode("hover");
        }}
        onDrop={onDrop}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMode("view");
        }}
        onDragEnd={() => {
          setMode("view");
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-foreground/[0.05] to-transparent" />

        {mode === "hover" && !isDisabled && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl border border-primary/25 bg-background/80 backdrop-blur-md">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10">
                <UploadCloud className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Drop images here</p>
                <p className="text-sm text-muted-foreground">
                  Release to add them to your media collection
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="relative z-10 p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Project Images{" "}
                <span className="font-mono text-sm font-normal text-muted-foreground">
                  ({totalCount}/18)
                </span>
              </h2>
              <p className="text-sm text-muted-foreground">
                First image is used as the project cover. Reorder, edit alt/caption, or copy
                Markdown embeds directly into your README.
              </p>
            </div>

            <Button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="border border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
            >
              <ImagePlus className="mr-2 h-4 w-4" />
              Add Images
            </Button>
          </div>

          {totalCount > 0 ? (
            <div className="custom-scrollbar grid max-h-[30rem] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {clientFiles.map((img) => (
                <ImageCard
                  key={img.id}
                  image={{
                    id: img.id,
                    name: img.name,
                    remoteUrl: img.remoteUrl,
                    uploadStatus: img.uploadStatus,
                  }}
                  isCover={false}
                  onDelete={(id) => void removeImage(id)}
                  isDisabled={isDisabled || img.uploadStatus === "uploading"}
                />
              ))}

              {images.map((img, index) => (
                <ImageCard
                  key={img.id}
                  image={{
                    id: img.id,
                    name: img.name,
                    remoteUrl: img.remoteUrl,
                    uploadStatus: img.uploadStatus,
                    alt: img.alt,
                  }}
                  isCover={index === 0}
                  canMoveLeft={Boolean(onReorder) && index > 0}
                  canMoveRight={Boolean(onReorder) && index < images.length - 1}
                  onMoveLeft={() => movePersistedImage(index, index - 1)}
                  onMoveRight={() => movePersistedImage(index, index + 1)}
                  onSetCover={index > 0 && onReorder ? () => movePersistedImage(index, 0) : undefined}
                  onCopyMarkdown={() => void copyMarkdownSnippet(img)}
                  onEditMeta={onUpdateMeta ? () => openMetaEditor(img) : undefined}
                  onDelete={(id) => void removeImage(id)}
                  isDisabled={isDisabled || img.uploadStatus === "deleting"}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed border-border/30 bg-muted/5 px-6 text-center transition-colors">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
                <ImagePlus className="h-8 w-8 text-primary" />
              </div>

              <h3 className="mt-4 text-lg font-semibold text-foreground">
                No images uploaded yet
              </h3>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                Drag and drop your images here, or click below to browse and add files manually.
              </p>

              <Button
                type="button"
                className="mt-5"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Upload Images
              </Button>
            </div>
          )}
        </div>

        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          ref={fileInputRef}
          onChange={(e) => {
            if (isDisabled) return;
            const files = Array.from(e.target.files || []);
            void handleFile(files);
            e.target.value = "";
          }}
        />
      </Card>
    </>
  );
}

function Status({ uploadStatus }: { uploadStatus: UploadStatus }) {
  if (uploadStatus === "uploading") {
    return (
      <Badge className="absolute right-2 bottom-8 z-30 border border-border/30 bg-background/85 text-foreground backdrop-blur-md">
        Uploading...
      </Badge>
    );
  }

  if (uploadStatus === "uploaded") {
    return (
      <Badge className="absolute right-2 bottom-8 z-30 border border-primary/20 bg-primary/20 text-primary backdrop-blur-md">
        Uploaded
      </Badge>
    );
  }

  if (uploadStatus === "failed") {
    return (
      <Badge variant="destructive" className="absolute right-2 bottom-8 z-30 backdrop-blur-md">
        Failed
      </Badge>
    );
  }

  if (uploadStatus === "deleting") {
    return (
      <Badge variant="destructive" className="absolute right-2 bottom-8 z-30 backdrop-blur-md">
        Deleting...
      </Badge>
    );
  }

  if (uploadStatus === "deleted") {
    return (
      <Badge variant="destructive" className="absolute right-2 bottom-8 z-30 backdrop-blur-md">
        Deleted
      </Badge>
    );
  }

  return (
    <Badge className="absolute right-2 bottom-8 z-30 border border-border/30 bg-background/85 text-foreground backdrop-blur-md">
      Idle
    </Badge>
  );
}

function ImageCard({
  image,
  isCover,
  canMoveLeft = false,
  canMoveRight = false,
  onMoveLeft,
  onMoveRight,
  onSetCover,
  onCopyMarkdown,
  onEditMeta,
  onDelete,
  isDisabled = false,
}: {
  image: {
    id: string;
    name: string;
    remoteUrl: string;
    uploadStatus: UploadStatus;
    alt?: string;
  };
  isCover: boolean;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onSetCover?: () => void;
  onCopyMarkdown?: () => void;
  onEditMeta?: () => void;
  onDelete: (id: string) => void;
  isDisabled?: boolean;
}) {
  const isBlob = image.remoteUrl.startsWith("blob:");

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border/30 bg-background/30 shadow-[0_8px_24px_rgba(0,0,0,0.1)]"
    >
      <div className="relative aspect-square overflow-hidden bg-muted/10">
        {isCover && (
          <Badge className="absolute top-2 left-2 z-20 border border-primary/40 bg-primary/85 text-primary-foreground backdrop-blur-md">
            Cover
          </Badge>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${image.name}`}
          className="absolute top-2 right-2 z-20 h-7 w-7 rounded-full bg-background/70 text-foreground backdrop-blur-md transition-all hover:bg-destructive hover:text-destructive-foreground"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(image.id);
          }}
          disabled={isDisabled}
        >
          <X className="h-3.5 w-3.5" />
        </Button>

        <Image
          src={image.remoteUrl || ""}
          alt={image.alt || image.name || "Uploaded image"}
          fill
          unoptimized={isBlob}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background/90 to-transparent" />

        <div className="absolute right-2 bottom-2 left-2 z-10">
          <p className="truncate text-xs font-medium text-foreground">{image.name}</p>
        </div>

        <Status uploadStatus={image.uploadStatus} />
      </div>

      {!isBlob && (
        <div className="flex items-center justify-between gap-1 border-t border-border/20 bg-muted/10 px-2 py-1.5">
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={isDisabled || !canMoveLeft}
              onClick={onMoveLeft}
              title="Move left"
              aria-label="Move image left"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={isDisabled || !canMoveRight}
              onClick={onMoveRight}
              title="Move right"
              aria-label="Move image right"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            {onSetCover && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={isDisabled}
                onClick={onSetCover}
                title="Set as cover image"
                aria-label="Set as cover image"
              >
                <Star className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            {onCopyMarkdown && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={isDisabled}
                onClick={onCopyMarkdown}
                title="Copy Markdown image embed"
                aria-label="Copy Markdown image embed"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            )}
            {onEditMeta && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={isDisabled}
                onClick={onEditMeta}
                title="Edit alt text & caption"
                aria-label="Edit alt text and caption"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
