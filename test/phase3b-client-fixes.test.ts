import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSessionExpiry, useAuthUiStore } from "@/lib/Zustand/auth";
import { createVideoLinkEntry } from "@/components/videoLink";
import { normalizeUniqueTag } from "@/components/Tagform";
import { getSafeExternalUrl } from "@/components/ProjectShowcase";

const ROOT = process.cwd();

describe("Phase 3B: Studio & Public Showcase Bug Remediation", () => {
  describe("ISS-0017: Client Session Expiry & Hydration", () => {
    it("parseSessionExpiry handles Date objects, ISO strings, and invalid values safely", () => {
      const now = new Date("2026-12-08T18:00:00.000Z");
      expect(parseSessionExpiry(now)?.toISOString()).toBe("2026-12-08T18:00:00.000Z");
      expect(parseSessionExpiry("2026-12-08T18:00:00.000Z")?.toISOString()).toBe(
        "2026-12-08T18:00:00.000Z"
      );
      expect(parseSessionExpiry("not-a-date")).toBeNull();
      expect(parseSessionExpiry(null)).toBeNull();
      expect(parseSessionExpiry(undefined)).toBeNull();
    });

    it("setSession normalizes ISO strings and checkSession rejects expired in-memory sessions", async () => {
      const store = useAuthUiStore.getState();
      const pastIso = new Date(Date.now() - 60_000).toISOString();
      store.setSession("test-token-expired", pastIso);
      expect(useAuthUiStore.getState().expire).toBeInstanceOf(Date);

      const isValidNow = await useAuthUiStore.getState().checkSession();
      expect(isValidNow).toBe(false);
      expect(useAuthUiStore.getState().isAuthenticated).toBe(false);
      expect(useAuthUiStore.getState().token).toBeNull();
    });

    it("checkSession keeps valid non-expiring in-memory session authenticated", async () => {
      const futureIso = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
      useAuthUiStore.getState().setSession("test-token-valid", futureIso);

      const isValidNow = await useAuthUiStore.getState().checkSession();
      expect(isValidNow).toBe(true);
      expect(useAuthUiStore.getState().isAuthenticated).toBe(true);

      useAuthUiStore.getState().clearSession();
    });
  });

  describe("ISS-0018 & ISS-0025: Studio State Safety & Form UX", () => {
    it("ProjectForm removes global z mock-wipe listener and renders description errors", () => {
      const source = readFileSync(join(ROOT, "components/ProjectForm.tsx"), "utf8");
      expect(source).not.toContain("generateMockProject");
      expect(source).not.toContain("Description.js");
      expect(source).toContain("README.md");
      expect(source).toContain("error.description");
    });

    it("Studio page removes dead Password tab and includes delete confirmation & sign out", () => {
      const source = readFileSync(join(ROOT, "app/studio/page.tsx"), "utf8");
      expect(source).not.toContain("Change your password here.");
      expect(source).toContain("DeleteConfirmDialog");
      expect(source).toContain("Sign Out");
      expect(source).toContain("refreshKey");
    });

    it("Tagform deduplicates tags case-insensitively", () => {
      expect(normalizeUniqueTag(["Rust", "ESP32"], "  rust  ")).toBeNull();
      expect(normalizeUniqueTag(["Rust", "ESP32"], "   ")).toBeNull();
      expect(normalizeUniqueTag(["Rust", "ESP32"], "  Tauri  ")).toBe("Tauri");
    });
  });

  describe("ISS-0019: Public Showcase External Links", () => {
    it("getSafeExternalUrl accepts http/https URLs and blocks unsafe protocols", () => {
      expect(getSafeExternalUrl("https://hex-management.vercel.app")).toBe(
        "https://hex-management.vercel.app/"
      );
      expect(getSafeExternalUrl("http://localhost:3000")).toBe("http://localhost:3000/");
      expect(getSafeExternalUrl("javascript:alert(1)")).toBeNull();
      expect(getSafeExternalUrl("data:text/html,hi")).toBeNull();
      expect(getSafeExternalUrl("")).toBeNull();
      expect(getSafeExternalUrl(null)).toBeNull();
    });
  });

  describe("ISS-0021: VideoLinkForm Unique IDs", () => {
    it("generates unique non-empty IDs so removing one video does not remove others", () => {
      const first = createVideoLinkEntry({
        url: "https://youtu.be/demo1",
        capture: "Demo 1",
      });
      const second = createVideoLinkEntry({
        url: "https://youtu.be/demo2",
        capture: "Demo 2",
      });

      expect(first.success).toBe(true);
      expect(second.success).toBe(true);
      if (!first.success || !second.success) return;

      expect(first.data.id.length).toBeGreaterThan(6);
      expect(second.data.id.length).toBeGreaterThan(6);
      expect(first.data.id).not.toBe(second.data.id);

      const remaining = [first.data, second.data].filter((v) => v.id !== first.data.id);
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe(second.data.id);
    });
  });

  describe("ISS-0022: ImageForm Badge Positioning, Status Ordering & Blob Revocation", () => {
    it("removes off-card bottom-48 badges and revokes blob URLs", () => {
      const source = readFileSync(join(ROOT, "components/ImageForm.tsx"), "utf8");
      expect(source).not.toContain("bottom-48");
      expect(source).toContain("URL.revokeObjectURL");
      const uploadingIdx = source.indexOf('updateClientFileStatus(file.id, "uploading")');
      const uploadCallIdx = source.indexOf("await uploadSingleFile(");
      expect(uploadingIdx).toBeGreaterThan(-1);
      expect(uploadCallIdx).toBeGreaterThan(uploadingIdx);
    });
  });

  describe("ISS-0026: Homepage Hygiene", () => {
    it("removes duplicate Raspberry Pi skill entry and wires contact copy button", () => {
      const source = readFileSync(join(ROOT, "app/page.tsx"), "utf8");
      const piMatches = source.match(/"Raspberry Pi"/g) ?? [];
      expect(piMatches).toHaveLength(1);
      expect(source).toContain("navigator.clipboard.writeText");
    });
  });
});
