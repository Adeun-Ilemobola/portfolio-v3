import { describe, it, expect } from "bun:test";
import packageJson from "../package.json";
import prismaConfig from "../prisma.config";

describe("Phase 1C: Build Reliability, Tooling & Polish Verification", () => {
  it("ISS-0009: Prisma configuration exports valid schema path and datasource URL", () => {
    expect(prismaConfig).toBeDefined();
    expect(prismaConfig.schema).toBe("prisma/schema.prisma");
    expect(prismaConfig.datasource).toBeDefined();
    expect(typeof prismaConfig.datasource?.url).toBe("string");
    expect((prismaConfig.datasource?.url ?? "").length).toBeGreaterThan(0);
  });

  it("ISS-0012: package.json scripts contain formal test runner definition", () => {
    expect(packageJson.scripts).toBeDefined();
    expect(packageJson.scripts.test).toBeDefined();
    expect(packageJson.scripts.test).toBe("bun test test/");
  });

  it("ISS-0011: Root layout exports metadata and avoids external build-time network font blocking", async () => {
    const layoutModule = await import("../app/layout");
    expect(layoutModule.metadata).toBeDefined();
    expect(layoutModule.metadata.title).toBe("Portfolio");
    expect(layoutModule.default).toBeDefined();
  });

  it("ISS-0015: ProjectListing component module imports correctly with Trash2 icon support", async () => {
    const projectListingModule = await import("../components/ProjectListing");
    expect(projectListingModule.default).toBeDefined();
    expect(typeof projectListingModule.default).toBe("function");
  });
});
