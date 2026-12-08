"use client";

import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Play,
} from "lucide-react";
import { resolveVideoEmbed, type VideoQuickViewItem } from "@/lib/video-embed";

type VideoQuickViewModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videos: VideoQuickViewItem[];
  initialIndex?: number;
  projectTitle?: string;
};

export default function VideoQuickViewModal({
  open,
  onOpenChange,
  videos,
  initialIndex = 0,
  projectTitle,
}: VideoQuickViewModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [prevKey, setPrevKey] = useState(`${open}-${initialIndex}-${videos.length}`);

  const currentKey = `${open}-${initialIndex}-${videos.length}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    const bounded = Math.max(0, Math.min(initialIndex, Math.max(0, videos.length - 1)));
    setActiveIndex(bounded);
  }

  const safeIndex = Math.max(0, Math.min(activeIndex, Math.max(0, videos.length - 1)));
  const activeVideo = videos[safeIndex] ?? null;
  const resolved = activeVideo ? resolveVideoEmbed(activeVideo.url) : null;

  useEffect(() => {
    if (!open || videos.length <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : videos.length - 1));
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev < videos.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, videos.length]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogOverlay />
      <DialogContent className="overflow-hidden rounded-2xl border border-border/40 bg-background/90 p-0 text-foreground shadow-2xl backdrop-blur-2xl sm:max-w-4xl">
        {activeVideo && resolved ? (
          <div className="flex flex-col">
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/30 bg-muted/10 px-5 py-3.5 pr-12">
              <div className="min-w-0 flex-1 space-y-0.5">
                {projectTitle && (
                  <p className="truncate font-mono text-[11px] uppercase tracking-[0.18em] text-primary/80">
                    {projectTitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
                    {activeVideo.capture}
                  </h2>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {resolved.provider}
                  </Badge>
                  {videos.length > 1 && (
                    <span className="font-mono text-xs text-muted-foreground">
                      {safeIndex + 1} / {videos.length}
                    </span>
                  )}
                </div>
              </div>

              {resolved.safeOriginalUrl && (
                <a
                  href={resolved.safeOriginalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Original</span>
                </a>
              )}
            </div>

            {/* 16:9 Player Stage */}
            <div className="p-4 sm:p-5">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/40 bg-black shadow-inner">
                {resolved.kind === "iframe" && (
                  <iframe
                    key={activeVideo.id}
                    src={resolved.embedUrl}
                    title={activeVideo.capture}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )}

                {resolved.kind === "html5" && (
                  <video
                    key={activeVideo.id}
                    src={resolved.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full bg-black object-contain"
                  />
                )}

                {resolved.kind === "external" && (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border/40 bg-muted/10">
                      <Film className="h-6 w-6 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        Inline preview isn&apos;t available for this host
                      </p>
                      <p className="max-w-md text-xs text-muted-foreground">
                        Open the original video link in a new tab to watch it directly.
                      </p>
                    </div>
                    {resolved.safeOriginalUrl && (
                      <a
                        href={resolved.safeOriginalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({ size: "sm", variant: "default" })}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Watch on Source Site</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Multi-Clip Switcher */}
              {videos.length > 1 && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="custom-scrollbar flex flex-1 items-center gap-2 overflow-x-auto pb-1">
                    {videos.map((clip, idx) => {
                      const isCurrent = idx === safeIndex;
                      return (
                        <button
                          key={clip.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                            isCurrent
                              ? "border-primary/50 bg-primary/15 text-primary"
                              : "border-border/30 bg-muted/10 text-muted-foreground hover:border-border/60 hover:text-foreground"
                          }`}
                        >
                          <Play className="h-3 w-3" />
                          <span className="max-w-[180px] truncate">{clip.capture}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      onClick={() =>
                        setActiveIndex((prev) => (prev > 0 ? prev - 1 : videos.length - 1))
                      }
                      aria-label="Previous video"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      onClick={() =>
                        setActiveIndex((prev) => (prev < videos.length - 1 ? prev + 1 : 0))
                      }
                      aria-label="Next video"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
