"use client";

import { VideoLink, VideoLinkSchema } from "@/lib/Zod/project";
import React, { useState } from "react";
import { Field, FieldError, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { ArrowDown, ArrowUp, Check, ExternalLink, Pencil, Play, X } from "lucide-react";

type VideoLinkFormProps = {
  videos: VideoLink[];
  AddVideo: (video: VideoLink) => void;
  RemoveVideo: (id: string) => void;
  UpdateVideo?: (video: VideoLink) => void;
  ReorderVideos?: (videos: VideoLink[]) => void;
  isDisabled?: boolean;
};

export type VideoProvider = "YouTube" | "Vimeo" | "Loom" | "Direct Video" | "External";

export function detectVideoProvider(rawUrl: string): VideoProvider {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      return "YouTube";
    }
    if (host.includes("vimeo.com")) {
      return "Vimeo";
    }
    if (host.includes("loom.com")) {
      return "Loom";
    }
    if (/\.(mp4|webm|mov|m4v|ogg)$/.test(path)) {
      return "Direct Video";
    }
    return "External";
  } catch {
    return "External";
  }
}

export function createVideoLinkEntry(input: { url: string; capture: string; sortOrder?: number }) {
  return VideoLinkSchema.safeParse({
    id: `local-${crypto.randomUUID()}`,
    url: input.url.trim(),
    capture: input.capture.trim(),
    sortOrder: input.sortOrder ?? 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export default function VideoLinkForm({
  videos,
  AddVideo,
  RemoveVideo,
  UpdateVideo,
  ReorderVideos,
  isDisabled = false,
}: VideoLinkFormProps) {
  const [url, setUrl] = useState("");
  const [capture, setCapture] = useState("");
  const [error, setError] = useState<Partial<Record<"url" | "capture", string>>>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editCapture, setEditCapture] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  function handleSubmit() {
    const validated = createVideoLinkEntry({ url, capture, sortOrder: videos.length });
    if (validated.success) {
      AddVideo(validated.data);
      setUrl("");
      setCapture("");
      setError({});
    } else {
      const errors = validated.error.flatten().fieldErrors;
      setError({
        url: errors.url?.[0],
        capture: errors.capture?.[0],
      });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  }

  function startEdit(video: VideoLink) {
    setEditingId(video.id);
    setEditUrl(video.url);
    setEditCapture(video.capture);
    setEditError(null);
  }

  function saveEdit(original: VideoLink) {
    if (!UpdateVideo) {
      setEditingId(null);
      return;
    }

    const parsed = VideoLinkSchema.safeParse({
      ...original,
      url: editUrl.trim(),
      capture: editCapture.trim(),
      updatedAt: new Date(),
    });

    if (!parsed.success) {
      setEditError("Please provide a valid URL and caption.");
      return;
    }

    UpdateVideo(parsed.data);
    setEditingId(null);
    setEditError(null);
  }

  function moveVideo(index: number, delta: -1 | 1) {
    if (!ReorderVideos) return;
    const target = index + delta;
    if (target < 0 || target >= videos.length) return;
    const copy = [...videos];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    ReorderVideos(copy.map((v, idx) => ({ ...v, sortOrder: idx })));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_auto] md:items-start">
        <Field>
          <FieldLabel htmlFor="video-url">URL</FieldLabel>
          <Input
            id="video-url"
            placeholder="https://youtu.be/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isDisabled}
          />
          {error.url && <FieldError>{error.url}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="video-capture">Caption / Title</FieldLabel>
          <Input
            id="video-capture"
            placeholder="e.g. Hardware Demo Walkthrough"
            value={capture}
            onChange={(e) => setCapture(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isDisabled}
          />
          {error.capture && <FieldError>{error.capture}</FieldError>}
        </Field>

        <div className="flex md:pt-6">
          <Button
            type="button"
            onClick={handleSubmit}
            className="w-full md:w-auto"
            disabled={isDisabled}
          >
            Add Video
          </Button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto pr-1 custom-scrollbar">
        {videos.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {videos.map((video, index) => {
              const isEditing = editingId === video.id;
              const provider = detectVideoProvider(video.url);

              return (
                <Card key={video.id} className="relative min-w-0 border-border/30 bg-muted/10">
                  <CardContent className="space-y-2 p-3">
                    {isEditing ? (
                      <div className="space-y-2">
                        <Input
                          value={editCapture}
                          onChange={(e) => setEditCapture(e.target.value)}
                          placeholder="Video caption"
                          disabled={isDisabled}
                        />
                        <Input
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          placeholder="https://..."
                          disabled={isDisabled}
                        />
                        {editError && <p className="text-xs text-destructive">{editError}</p>}
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => saveEdit(video)}
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Play className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <p className="truncate text-sm font-medium text-foreground">
                              {video.capture}
                            </p>
                          </div>

                          <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                            {provider}
                          </Badge>
                        </div>

                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {video.url}
                        </p>

                        <div className="flex items-center justify-between gap-1 pt-1">
                          <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Test link
                          </a>

                          <div className="flex items-center gap-1">
                            {ReorderVideos && (
                              <>
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost"
                                  onClick={() => moveVideo(index, -1)}
                                  disabled={isDisabled || index === 0}
                                  title="Move up"
                                  aria-label={`Move ${video.capture} up`}
                                >
                                  <ArrowUp className="size-3" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost"
                                  onClick={() => moveVideo(index, 1)}
                                  disabled={isDisabled || index === videos.length - 1}
                                  title="Move down"
                                  aria-label={`Move ${video.capture} down`}
                                >
                                  <ArrowDown className="size-3" />
                                </Button>
                              </>
                            )}
                            {UpdateVideo && (
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                onClick={() => startEdit(video)}
                                disabled={isDisabled}
                                title="Edit video"
                                aria-label={`Edit ${video.capture}`}
                              >
                                <Pencil className="size-3" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="icon-xs"
                              variant="ghost"
                              className="hover:text-destructive"
                              onClick={() => RemoveVideo(video.id)}
                              disabled={isDisabled}
                              title="Remove video"
                              aria-label={`Remove video ${video.capture}`}
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No videos added yet.</p>
        )}
      </div>
    </div>
  );
}
