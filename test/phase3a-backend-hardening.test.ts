import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import packageJson from "../package.json";
import { app, generateLoginCode, OTP_TTL_MINUTES, SESSION_TTL_DAYS } from "@/app/api/[[...slugs]]/app";
import { emailSwitcher, isResendDeliverySuccess } from "@/lib/reSend";
import { buildObjectKey, sanitizeObjectId, validateImageFile } from "@/lib/r2-helpers";
import { ContactSchema } from "@/lib/Zod/Contact";
import {
  contactIpLimiter,
  getClientIp,
  otpRequestIpLimiter,
  resetAllRateLimiters,
  SlidingWindowRateLimiter,
} from "@/lib/server/rateLimit";

describe("Phase 3A: Backend Security, Auth Hardening, Data Integrity & Manifest Repair", () => {
  beforeEach(() => {
    resetAllRateLimiters();
  });

  afterEach(() => {
    resetAllRateLimiters();
  });

  describe("ISS-0016: Auth OTP & Session Hardening", () => {
    it("generates valid 6-digit numeric login codes", () => {
      for (let i = 0; i < 25; i++) {
        const code = generateLoginCode();
        expect(code).toMatch(/^\d{6}$/);
        const numeric = Number(code);
        expect(numeric).toBeGreaterThanOrEqual(100000);
        expect(numeric).toBeLessThanOrEqual(999999);
      }
      expect(OTP_TTL_MINUTES).toBe(15);
      expect(SESSION_TTL_DAYS).toBe(1);
    });

    it("SlidingWindowRateLimiter enforces cooldowns and sliding window limits", () => {
      const limiter = new SlidingWindowRateLimiter({
        windowMs: 60_000,
        maxRequests: 2,
        cooldownMs: 10_000,
      });

      const t0 = 1_000_000;
      const first = limiter.check("ip-1", t0);
      expect(first.allowed).toBe(true);
      expect(first.remaining).toBe(1);

      const tooFast = limiter.check("ip-1", t0 + 2_000);
      expect(tooFast.allowed).toBe(false);
      expect(tooFast.retryAfterSec).toBeGreaterThanOrEqual(8);

      const second = limiter.check("ip-1", t0 + 11_000);
      expect(second.allowed).toBe(true);
      expect(second.remaining).toBe(0);

      const overLimit = limiter.check("ip-1", t0 + 25_000);
      expect(overLimit.allowed).toBe(false);

      const afterWindow = limiter.check("ip-1", t0 + 61_000);
      expect(afterWindow.allowed).toBe(true);
    });

    it("extracts client IP from proxy headers cleanly", () => {
      expect(getClientIp({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" })).toBe("203.0.113.5");
      expect(getClientIp({ "cf-connecting-ip": "198.51.100.2" })).toBe("198.51.100.2");
      expect(getClientIp({})).toBe("unknown");
    });

    it("rejects malformed non-6-digit OTPs with 400 and throttles brute-force attempts with 429", async () => {
      for (let i = 0; i < 5; i++) {
        const res = await app.handle(
          new Request("http://localhost/api/auth/session/validate", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "198.51.100.42",
            },
            body: JSON.stringify({ loginCode: "abc" }),
          })
        );
        expect(res.status).toBe(400);
      }

      const throttled = await app.handle(
        new Request("http://localhost/api/auth/session/validate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.42",
          },
          body: JSON.stringify({ loginCode: "123456" }),
        })
      );
      expect(throttled.status).toBe(429);
    });

    it("throttles OTP code requests when rate limit is exceeded without sending emails", async () => {
      const testIp = "198.51.100.99";
      // Consume cooldown slot directly to avoid hitting Resend or DB in unit tests
      otpRequestIpLimiter.check(testIp);

      const res = await app.handle(
        new Request("http://localhost/api/auth/session/request", {
          method: "POST",
          headers: { "x-forwarded-for": testIp },
        })
      );
      expect(res.status).toBe(429);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it("rejects unauthenticated POST /api/auth/session/logout with 401", async () => {
      const res = await app.handle(
        new Request("http://localhost/api/auth/session/logout", {
          method: "POST",
        })
      );
      expect(res.status).toBe(401);
    });
  });

  describe("ISS-0020: Resend Error Detection & Contact Form Protection", () => {
    it("isResendDeliverySuccess detects Resend SDK v6 { data, error } failures accurately", () => {
      expect(
        isResendDeliverySuccess({
          data: null,
          error: { name: "validation_error", message: "API key is invalid" },
        })
      ).toBe(false);
      expect(isResendDeliverySuccess({ data: null, error: null })).toBe(false);
      expect(isResendDeliverySuccess({ data: {}, error: null })).toBe(false);
      expect(isResendDeliverySuccess({ data: { id: "re_123456" }, error: null })).toBe(true);
    });

    it("emailSwitcher returns false safely when Resend env vars are missing", async () => {
      const origKey = process.env.ReSEND_API_KEY;
      const origTo = process.env.RE_SEND_FROM_EMAIL;
      try {
        delete process.env.ReSEND_API_KEY;
        delete process.env.RE_SEND_FROM_EMAIL;
        const result = await emailSwitcher("sendCode", { code: "123456" });
        expect(result).toBe(false);
      } finally {
        if (origKey !== undefined) process.env.ReSEND_API_KEY = origKey;
        if (origTo !== undefined) process.env.RE_SEND_FROM_EMAIL = origTo;
      }
    });

    it("ContactSchema enforces field length caps", () => {
      const oversized = ContactSchema.safeParse({
        name: "A".repeat(200),
        email: "user@example.com",
        message: "Hello",
      });
      expect(oversized.success).toBe(false);

      const oversizedMsg = ContactSchema.safeParse({
        name: "Alice",
        email: "user@example.com",
        message: "M".repeat(5001),
      });
      expect(oversizedMsg.success).toBe(false);

      const valid = ContactSchema.safeParse({
        name: "Alice",
        email: "alice@example.com",
        message: "Hi there!",
        company: "Robotics Lab",
      });
      expect(valid.success).toBe(true);
    });

    it("POST /api/contact sinks honeypot bots and enforces rate limiting", async () => {
      const botIp = "198.51.100.77";
      const honeypotRes = await app.handle(
        new Request("http://localhost/api/contact", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": botIp,
          },
          body: JSON.stringify({
            name: "Bot",
            email: "bot@example.com",
            message: "Buy links",
            website: "https://spam.example",
          }),
        })
      );
      expect(honeypotRes.status).toBe(200);

      // Immediate second request hits cooldown
      const throttledRes = await app.handle(
        new Request("http://localhost/api/contact", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": botIp,
          },
          body: JSON.stringify({
            name: "Bot",
            email: "bot@example.com",
            message: "Buy links again",
            website: "https://spam.example",
          }),
        })
      );
      expect(throttledRes.status).toBe(429);
      contactIpLimiter.reset(botIp);
    });
  });

  describe("ISS-0023: Manifest Dependency Integrity", () => {
    it("declares zod and dotenv explicitly and omits removed unused packages", () => {
      const deps = packageJson.dependencies as Record<string, string>;
      expect(deps["zod"]).toBeDefined();
      expect(deps["dotenv"]).toBeDefined();
      expect(deps["shadcn"]).toBeDefined();

      expect(deps["prisma-adapter-bun-sqlite"]).toBeUndefined();
      expect(deps["next-mdx-remote"]).toBeUndefined();
      expect(deps["@mdx-js/react"]).toBeUndefined();
      expect(deps["@aws-sdk/s3-request-presigner"]).toBeUndefined();
      expect(deps["@date-fns/tz"]).toBeUndefined();
      expect(deps["@icons-pack/react-simple-icons"]).toBeUndefined();
    });
  });

  describe("ISS-0024: R2 Key Sanitization & Validation", () => {
    it("rejects path traversal and invalid characters in object IDs", () => {
      expect(() => sanitizeObjectId("../secret")).toThrow();
      expect(() => sanitizeObjectId("foo/bar")).toThrow();
      expect(() => sanitizeObjectId("foo\\bar")).toThrow();
      expect(() => sanitizeObjectId("   ")).toThrow();
      expect(sanitizeObjectId("local-550e8400-e29b")).toBe("local-550e8400-e29b");
    });

    it("derives safe R2 keys using MIME type and rejects unsafe extensions", () => {
      const key = buildObjectKey("My Photo (1).PNG", "img_123", "image/jpeg");
      expect(key).toMatch(/^portfolio\/\d{4}\/img_123\.jpg$/);

      const fallbackKey = buildObjectKey("diagram.webp", "img_456");
      expect(fallbackKey).toMatch(/^portfolio\/\d{4}\/img_456\.webp$/);

      expect(() => buildObjectKey("payload.svg", "img_789")).toThrow();
      expect(() => buildObjectKey("malware.exe", "img_789")).toThrow();
      expect(() =>
        validateImageFile({
          fileName: "test.svg",
          contentType: "image/svg+xml",
          size: 512,
        })
      ).toThrow();
    });
  });
});
