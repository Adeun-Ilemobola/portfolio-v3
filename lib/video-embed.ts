export type VideoQuickViewItem = {
  id: string;
  url: string;
  capture: string;
};

export type VideoEmbedProvider =
  | "YouTube"
  | "Vimeo"
  | "Loom"
  | "Google Drive"
  | "Direct Video"
  | "External";

export type ResolvedVideoEmbed =
  | {
      kind: "iframe";
      provider: "YouTube" | "Vimeo" | "Loom" | "Google Drive";
      embedUrl: string;
      safeOriginalUrl: string;
    }
  | {
      kind: "html5";
      provider: "Direct Video";
      videoUrl: string;
      safeOriginalUrl: string;
    }
  | {
      kind: "external";
      provider: VideoEmbedProvider;
      safeOriginalUrl: string | null;
    };

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d+$/;
const ALPHANUM_ID_RE = /^[A-Za-z0-9_-]{6,64}$/;
const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)$/i;

function parseYouTubeStartSeconds(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    const secs = Number.parseInt(trimmed, 10);
    return secs > 0 ? secs : null;
  }
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return null;
  const hours = Number.parseInt(match[1] ?? "0", 10);
  const mins = Number.parseInt(match[2] ?? "0", 10);
  const secs = Number.parseInt(match[3] ?? "0", 10);
  const total = hours * 3600 + mins * 60 + secs;
  return total > 0 ? total : null;
}

export function resolveVideoEmbed(rawUrl: string): ResolvedVideoEmbed {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { kind: "external", provider: "External", safeOriginalUrl: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: "external", provider: "External", safeOriginalUrl: null };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { kind: "external", provider: "External", safeOriginalUrl: null };
  }

  const safeOriginalUrl = parsed.toString();
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);

  // 1. YouTube (youtube.com, m.youtube.com, music.youtube.com, youtu.be)
  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host.endsWith(".youtube.com") ||
    host === "youtube-nocookie.com" ||
    host.endsWith(".youtube-nocookie.com")
  ) {
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = segments[0] ?? null;
    } else if (segments[0] === "watch") {
      videoId = parsed.searchParams.get("v");
    } else if (
      segments[0] === "embed" ||
      segments[0] === "shorts" ||
      segments[0] === "live"
    ) {
      videoId = segments[1] ?? null;
    }

    if (videoId && YOUTUBE_ID_RE.test(videoId)) {
      const start = parseYouTubeStartSeconds(
        parsed.searchParams.get("t") ?? parsed.searchParams.get("start")
      );
      const startParam = start ? `&start=${start}` : "";
      return {
        kind: "iframe",
        provider: "YouTube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0${startParam}`,
        safeOriginalUrl,
      };
    }

    return {
      kind: "external",
      provider: "YouTube",
      safeOriginalUrl,
    };
  }

  // 2. Vimeo (vimeo.com/<id>, vimeo.com/<id>/<hash>, player.vimeo.com/video/<id>)
  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    let videoId: string | null = null;
    let unlistedHash: string | null = parsed.searchParams.get("h");

    if (host === "player.vimeo.com" && segments[0] === "video") {
      videoId = segments[1] ?? null;
    } else if (segments[0] && VIMEO_ID_RE.test(segments[0])) {
      videoId = segments[0];
      if (segments[1] && /^[A-Za-z0-9]+$/.test(segments[1])) {
        unlistedHash = segments[1];
      }
    }

    if (videoId && VIMEO_ID_RE.test(videoId)) {
      const hashParam = unlistedHash ? `&h=${encodeURIComponent(unlistedHash)}` : "";
      return {
        kind: "iframe",
        provider: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1${hashParam}`,
        safeOriginalUrl,
      };
    }

    return {
      kind: "external",
      provider: "Vimeo",
      safeOriginalUrl,
    };
  }

  // 3. Loom (loom.com/share/<id>, loom.com/embed/<id>)
  if (host === "loom.com" || host === "www.loom.com") {
    if ((segments[0] === "share" || segments[0] === "embed") && segments[1]) {
      const loomId = segments[1];
      if (ALPHANUM_ID_RE.test(loomId)) {
        return {
          kind: "iframe",
          provider: "Loom",
          embedUrl: `https://www.loom.com/embed/${loomId}?autoplay=1`,
          safeOriginalUrl,
        };
      }
    }

    return {
      kind: "external",
      provider: "Loom",
      safeOriginalUrl,
    };
  }

  // 4. Google Drive (drive.google.com/file/d/<id>/view)
  if (host === "drive.google.com") {
    if (segments[0] === "file" && segments[1] === "d" && segments[2]) {
      const fileId = segments[2];
      if (ALPHANUM_ID_RE.test(fileId)) {
        return {
          kind: "iframe",
          provider: "Google Drive",
          embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
          safeOriginalUrl,
        };
      }
    }
  }

  // 5. Direct HTML5 video files (.mp4, .webm, .mov, .m4v, .ogg)
  if (DIRECT_VIDEO_EXT_RE.test(parsed.pathname)) {
    return {
      kind: "html5",
      provider: "Direct Video",
      videoUrl: safeOriginalUrl,
      safeOriginalUrl,
    };
  }

  return {
    kind: "external",
    provider: "External",
    safeOriginalUrl,
  };
}
