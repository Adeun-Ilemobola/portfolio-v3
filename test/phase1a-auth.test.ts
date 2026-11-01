import { describe, expect, it } from "bun:test";
import { app } from "@/app/api/[[...slugs]]/app";
import { authSessionSchema } from "@/lib/Zod/auth";

const validProjectPayload = {
  id: "test-id-1",
  title: "Test Project",
  description: "Test description",
  tags: ["embedded", "esp32"],
  files: [
    {
      id: "file-1",
      name: "image.png",
      kind: "image",
      mimeType: "image/png",
      size: 1024,
      remoteUrl: "https://example.com/image.png",
      cloudKey: "portfolio/2026/file-1.png",
      createdAt: new Date(),
      updatedAt: new Date(),
      uploadStatus: "uploaded",
      projectId: "test-id-1",
    },
  ],
  videos: [],
};

describe("Phase 1A: Security & Auth Hardening Verification", () => {
  it("ISS-0001: Unauthenticated POST /api/project/create is rejected with 401", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/project/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validProjectPayload),
      })
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toContain("Unauthorized");
  });

  it("ISS-0001: Unauthenticated POST /api/project/update/:id is rejected with 401", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/project/update/test-id-1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validProjectPayload),
      })
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toContain("Unauthorized");
  });

  it("ISS-0001: Unauthenticated DELETE /api/project/remove/:id is rejected with 401", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/project/remove/mock-id", {
        method: "DELETE",
      })
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toContain("Unauthorized");
  });

  it("ISS-0001: Unauthenticated POST /api/file/delete is rejected with 401", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/file/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "test-key",
          id: "test-file-id",
        }),
      })
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toContain("Unauthorized");
  });

  it("ISS-0002: Unauthenticated GET /api/auth/session is rejected with 401 and does not leak database tokens", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/auth/session", {
        method: "GET",
      })
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.response).toBeNull();
  });

  it("ISS-0003: reSend.ts module can be imported without running apiKeys.create side effect", async () => {
    const reSendModule = await import("@/lib/reSend");
    expect(typeof reSendModule.emailSwitcher).toBe("function");
  });

  it("ISS-0014: authSessionSchema correctly validates session models matching Prisma schema", () => {
    const now = new Date();
    const sessionData = {
      id: "session-uuid-1",
      token: "secret-token-123",
      expire: now,
      loginCode: "847291",
      isCodeUsed: false,
      createdAt: now,
    };
    const parsed = authSessionSchema.parse(sessionData);
    expect(parsed.id).toBe("session-uuid-1");
    expect(parsed.token).toBe("secret-token-123");
    expect(parsed.loginCode).toBe("847291");
    expect(parsed.isCodeUsed).toBe(false);
    expect(parsed.expire).toBeInstanceOf(Date);
  });
});
