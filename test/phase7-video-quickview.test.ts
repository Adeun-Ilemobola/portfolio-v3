import { describe, expect, it } from "bun:test";
import { resolveVideoEmbed } from "@/lib/video-embed";

describe("Phase 7: Quick-View Video Support (REQ-0014)", () => {
  it("resolves YouTube watch, youtu.be, shorts, live, and timestamp URLs to youtube-nocookie embeds", () => {
    const watch = resolveVideoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s");
    expect(watch.kind).toBe("iframe");
    if (watch.kind === "iframe") {
      expect(watch.provider).toBe("YouTube");
      expect(watch.embedUrl).toBe(
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&start=90"
      );
    }

    const shortLink = resolveVideoEmbed("https://youtu.be/dQw4w9WgXcQ?t=45");
    expect(shortLink.kind).toBe("iframe");
    if (shortLink.kind === "iframe") {
      expect(shortLink.embedUrl).toContain("/embed/dQw4w9WgXcQ");
      expect(shortLink.embedUrl).toContain("start=45");
    }

    const shorts = resolveVideoEmbed("https://youtube.com/shorts/dQw4w9WgXcQ");
    expect(shorts.kind).toBe("iframe");

    const live = resolveVideoEmbed("https://www.youtube.com/live/dQw4w9WgXcQ");
    expect(live.kind).toBe("iframe");
  });

  it("resolves Vimeo, Loom, and Google Drive URLs to safe iframe embeds", () => {
    const vimeo = resolveVideoEmbed("https://vimeo.com/123456789/abcdef12");
    expect(vimeo.kind).toBe("iframe");
    if (vimeo.kind === "iframe") {
      expect(vimeo.provider).toBe("Vimeo");
      expect(vimeo.embedUrl).toBe(
        "https://player.vimeo.com/video/123456789?autoplay=1&h=abcdef12"
      );
    }

    const loom = resolveVideoEmbed("https://www.loom.com/share/a1b2c3d4e5f6");
    expect(loom.kind).toBe("iframe");
    if (loom.kind === "iframe") {
      expect(loom.provider).toBe("Loom");
      expect(loom.embedUrl).toBe("https://www.loom.com/embed/a1b2c3d4e5f6?autoplay=1");
    }

    const drive = resolveVideoEmbed(
      "https://drive.google.com/file/d/1xT9-1b2CizeNdhbkg59XFXZjSHCehPea/view?usp=sharing"
    );
    expect(drive.kind).toBe("iframe");
    if (drive.kind === "iframe") {
      expect(drive.provider).toBe("Google Drive");
      expect(drive.embedUrl).toBe(
        "https://drive.google.com/file/d/1xT9-1b2CizeNdhbkg59XFXZjSHCehPea/preview"
      );
    }
  });

  it("resolves direct HTML5 video links (.mp4, .webm, .mov) to native player", () => {
    const mp4 = resolveVideoEmbed("https://cdn.example.com/demos/lidar-scan.mp4");
    expect(mp4.kind).toBe("html5");
    if (mp4.kind === "html5") {
      expect(mp4.provider).toBe("Direct Video");
      expect(mp4.videoUrl).toBe("https://cdn.example.com/demos/lidar-scan.mp4");
    }

    const webm = resolveVideoEmbed("https://cdn.example.com/demos/robot.webm");
    expect(webm.kind).toBe("html5");
  });

  it("falls back safely for unknown hosts and blocks unsafe schemes", () => {
    const unknown = resolveVideoEmbed("https://example.com/videos/demo");
    expect(unknown.kind).toBe("external");
    expect(unknown.safeOriginalUrl).toBe("https://example.com/videos/demo");

    const xss = resolveVideoEmbed("javascript:alert(1)");
    expect(xss.kind).toBe("external");
    expect(xss.safeOriginalUrl).toBeNull();

    const empty = resolveVideoEmbed("   ");
    expect(empty.kind).toBe("external");
    expect(empty.safeOriginalUrl).toBeNull();
  });
});
