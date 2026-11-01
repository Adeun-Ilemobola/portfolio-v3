# Material Architectural and Planning Decisions

This document records architectural, planning, and technical decisions made under the Universal Framework.

---

## DEC-0001: Execution Mode Selection
- **Status:** Approved
- **Date:** 2026-11-01
- **Context:** An existing full-stack Next.js 16 / Elysia / Prisma / React 19 codebase exists at `C:\Dev\Web Dev\portfolio-v3`.
- **Decision:** Operate in **AUDIT MODE — Existing codebase**. Perform non-destructive diagnostics and static assessment in Phase 0 without modifying production code.
- **Consequences:** All existing code is preserved; findings and planned repairs are recorded under `audit/` with stable IDs before any implementation commences.

---

## DEC-0002: Three-Folder Workspace Establishment
- **Status:** Approved
- **Date:** 2026-11-01
- **Context:** Framework Section 2 mandates establishing `audit/`, `test/`, and `release/` at the repository root.
- **Decision:** Created `audit/` (with severity subdirectories and central documentation), `test/` (with `fixtures/`, `runs/`, `build/`, `coverage/`, and `logs/`), and `release/`.
- **Consequences:** Provides strict isolation for audit documentation, temporary test artifacts, and release candidates without polluting application source code.

---

## DEC-0003: Phase Roadmap Decomposition
- **Status:** Approved
- **Date:** 2026-11-01
- **Context:** The codebase requires security fixes, data integrity repairs, build fixes, and automated test setup. Framework Section 6 specifies that complex phases with 3 or more meaningful, separately verifiable work packages should use sub-phases (`Phase 1A`, `Phase 1B`, `Phase 1C`).
- **Decision:** Structured Phase 1 into three distinct sub-phases:
  - **Phase 1A:** Critical Security Remediation & Auth Hardening (ISS-0001, ISS-0002, ISS-0003, ISS-0014)
  - **Phase 1B:** Data Integrity, R2 Lifecycle & Form Correctness (ISS-0004, ISS-0005, ISS-0006, ISS-0007, ISS-0008, ISS-0013)
  - **Phase 1C:** Build Reliability, Static Analysis & Test Suite Setup (ISS-0009, ISS-0010, ISS-0011, ISS-0012, ISS-0015)
- **Consequences:** Allows granular authorization and verification of high-risk security changes before data logic and build pipeline adjustments.

---

## DEC-0004: API Authentication Guard Architecture
- **Status:** Proposed (Scheduled for Phase 1A)
- **Context:** Public exposure of mutating endpoints (`/api/project/*`, `/api/file/*`) requires immediate authorization.
- **Decision:** Implement an Elysia middleware plugin (`authGuard`) using `onBeforeHandle` to validate the `Authorization: Bearer <token>` header against `prisma.authSessionSchema` (`where: { token, expire: { gt: new Date() } }`).
- **Consequences:** Guarantees protection for all project creation, editing, deletion, and file management endpoints without disrupting public read routes (`GET /api/project/:id`, `GET /api/project/ShowCase`).

---

## DEC-0005: File Primary Key Lifecycle Architecture
- **Status:** Proposed (Scheduled for Phase 1B)
- **Context:** The client creates files with `"local-"` IDs. Storing this prefix in PostgreSQL causes collision on subsequent project updates due to prefix-based new file detection.
- **Decision:** Remove the `"local-"` prefix upon database insertion, generate clean database UUIDs, and detect new vs existing files during updates by querying existing database file IDs rather than checking string prefixes.
- **Consequences:** Eliminates unique constraint violation crashes on project edits and restores full CMS update functionality.

---

## DEC-0006: Automated Test Harness Selection
- **Status:** Proposed (Scheduled for Phase 1C)
- **Context:** The project uses Bun as its package manager and runtime (`bun.lock`, `bun run ...`).
- **Decision:** Utilize Bun's native test runner (`bun test`) to provide fast, zero-dependency unit and integration testing without introducing complex extra testing dependencies. Direct all test outputs, logs, and fixtures to `test/`.
- **Consequences:** Enables rapid regression verification with zero configuration overhead and contained test artifacts.
