# Material Architectural and Planning Decisions

This document records architectural, planning, and technical decisions made under the Universal Framework.

- **Last Updated:** 2026-12-08 (`2026-12-08-reaudit-studio-upgrade`)

---

## DEC-0001: Execution Mode Selection (Initial Audit)
- **Status:** Implemented (2026-11-01)
- **Date:** 2026-11-01
- **Context:** An existing full-stack Next.js 16 / Elysia / Prisma / React 19 codebase exists at `c:\Dev\Web Dev\portfolio-v3`.
- **Decision:** Operated in **AUDIT MODE — Existing codebase** for the initial audit pass (`0.1.0-rc.1`).
- **Consequences:** All existing code was preserved; baseline findings `ISS-0001`–`ISS-0015` were remediated across Phases 1A–2.

---

## DEC-0002: Three-Folder Workspace Establishment
- **Status:** Implemented (2026-11-01; extended with `audit/history/` on 2026-12-08)
- **Date:** 2026-11-01
- **Context:** Framework mandates `audit/`, `test/`, and `release/` at the repository root; Framework v3.0 adds date-stamped `audit/history/YYYY-MM-DD-<slug>/`.
- **Decision:** Maintained the three root folders and introduced `audit/history/` on 2026-12-08 without altering application source layout.
- **Consequences:** Preserves full historical audit snapshots alongside living docs, isolated test logs, and immutable release candidates.

---

## DEC-0003: Phase 1 Roadmap Decomposition
- **Status:** Implemented (2026-11-01)
- **Date:** 2026-11-01
- **Context:** Initial remediation covered security, data integrity, and build/test setup.
- **Decision:** Structured Phase 1 into `Phase 1A`, `Phase 1B`, and `Phase 1C`, followed by `Phase 2` (`0.1.0-rc.1`).
- **Consequences:** Enabled granular stage approval and verification for `0.1.0-rc.1`.

---

## DEC-0004: API Authentication Guard Architecture
- **Status:** Implemented in `0.1.0-rc.1` (hardening scheduled in Phase 3A for `ISS-0016`)
- **Date:** 2026-11-01 (updated 2026-12-08)
- **Context:** Public exposure of mutating endpoints (`/api/project/*`, `/api/file/*`) required immediate authorization.
- **Decision:** Implemented `requireAuth` `beforeHandle` hook validating `Authorization: Bearer <token>` against `prisma.authSessionSchema`. Phase 3A extends this to enforce `isCodeUsed === true`, CSPRNG OTP generation, short OTP TTL, rate limiting, and server-side logout.
- **Consequences:** Protects mutations without disrupting public read routes; Phase 3A closes OTP flooding and brute-force gaps.

---

## DEC-0005: File Primary Key Lifecycle Architecture
- **Status:** Implemented in `0.1.0-rc.1`
- **Date:** 2026-11-01
- **Context:** Storing `"local-"` prefixed client IDs in PostgreSQL caused unique constraint violations on update.
- **Decision:** Sanitize `"local-"` IDs on DB insert, generate clean UUIDs, and diff against existing DB IDs on update.
- **Consequences:** Eliminated update key collisions; Phase 3A adds Prisma transactions and `alt`/`caption` persistence (`ISS-0024`).

---

## DEC-0006: Automated Test Harness Selection
- **Status:** Implemented in `0.1.0-rc.1`
- **Date:** 2026-11-01
- **Context:** The repository uses Bun (`bun.lock`, `bun run ...`).
- **Decision:** Standardized on Bun's native test runner (`bun test test/`) with logs and fixtures isolated under `test/`.
- **Consequences:** Zero extra test-runner dependencies; Phase 3A–5 expand suites under `test/`.

---

## DEC-0007: Re-Audit & Studio Upgrade Mode Selection (2026-12-08)
- **Status:** Approved (Phase 0 Active)
- **Date:** 2026-12-08
- **Context:** `audit/` and `release/0.1.0-rc.1/` already exist from 2026-11-01, and the user supplied Framework v3.0 plus chat requests to propose helpful Studio features and coordinate live email-OTP code verification.
- **Decision:** Operate in **RE-AUDIT / DELTA-SYNC MODE** combined with **CHANGE / UPGRADE PLANNING MODE**. Continue phase numbering from **Phase 3** (`Phase 3A`, `3B`, `3C`, `Phase 4`, `Phase 5`, `Phase 6`) without renumbering completed Phases 0–2 or reusing `ISS-0001`–`ISS-0015` / `REQ-0001`–`REQ-0007`.
- **Consequences:** Preserves immutable audit history while separating newly uncovered defect repairs (Phase 3) from additive Studio feature delivery (Phases 4–5).

---

## DEC-0008: Accepted Scope Boundaries — Outdated Project Content & Deferred Quick-View Video
- **Status:** Approved (User Chat Input)
- **Date:** 2026-12-08
- **Context:** User stated: *"Yes, some of my projects are outdated, but it is what it is. It requires time to take pictures, videos. I do have video support. That's pretty simple, and I don't currently have video support for quick viewing yet. We can decide to do that later on."*
- **Decision:**
  1. Record outdated portfolio project content as an accepted non-defect (`REQ-0015`) — do not alter live project copy/media.
  2. Prioritize Draft/Published workflow (`REQ-0009`) in Phase 4 so hardware/robotics projects can be updated incrementally while gathering photos/videos.
  3. Record quick-view video playback (`REQ-0014`) as **Deferred / Optional Future Backlog** rather than pulling it into Phases 3–5 unrequested.
- **Consequences:** Focuses Studio upgrades on practical authoring efficiency while respecting the user's stated timeline for video quick-viewing.

---

## DEC-0009: Operator-in-the-Loop Live Email-OTP Verification Protocol
- **Status:** Approved (User Chat Input)
- **Date:** 2026-12-08
- **Context:** User stated: *"Anytime you want to do the actual code verification, tell me so I can pull up my email and give you the code."*
- **Decision:** Never trigger unsolicited live Resend OTP emails during Phase 0 or automated unit tests. Isolate unit tests from live Resend dispatch, and schedule an explicit pause-and-prompt verification step in **Phase 3C** (`REQ-0013`) where the agent alerts the user before requesting a real login code.
- **Consequences:** Prevents unexpected inbox emails while enabling genuine end-to-end verification of Resend + Postgres + Studio auth/CRUD.

---

## DEC-0010: Backward-Compatible Prisma Schema Extensions for Studio Upgrades
- **Status:** Proposed (Scheduled for Phases 4 & 5)
- **Date:** 2026-12-08
- **Context:** Adding Draft/Published status, Featured pinning, and persistent image/video ordering requires new columns on `project`, `file`, and `videoLink`.
- **Decision:** Use strictly additive Prisma migrations with safe production defaults (`project.status = "published"`, `project.featured = false`, `project.sortOrder = 0`, `file.sortOrder = 0`, `videoLink.sortOrder = 0`).
- **Consequences:** Zero downtime and zero data loss for existing published projects; live `/` showcase continues displaying all current projects immediately after migration.
