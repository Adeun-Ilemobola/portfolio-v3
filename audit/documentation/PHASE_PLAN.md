# Phased Delivery Roadmap

- **Last Updated:** 2026-12-08 (Phase 7 — `0.3.0-rc.1` Certified & Pushed)
- **Completed Baseline:** Phases 0–2 (`0.1.0-rc.1`), Phases 3A–6 (`0.2.0-rc.1`, commit `36ce356`), **Phase 7 (`0.3.0-rc.1` — GitHub Content Import + Quick-View Video System)**
- **Current Stage:** **All Requested Phases Complete — `release/0.3.0-rc.1/` Certified**
- **Authoritative Version:** `0.3.0-rc.1`

---

## Roadmap Overview

```mermaid
flowchart TD
    P0["Phase 0: Initial Audit & Delta Re-Audit Sync (COMPLETED)"]
    P1["Phases 1A-1C: Security, Data Integrity & Build Stabilization (COMPLETED)"]
    P2["Phase 2: Release Candidate 0.1.0-rc.1 Certification (COMPLETED)"]
    P3A["Phase 3A: Backend Security, Auth Hardening & Manifest Repair (COMPLETED)"]
    P3B["Phase 3B: Studio & Public Showcase Bug Remediation (COMPLETED)"]
    P3C["Phase 3C: Expanded Regression Suite & Live Email-OTP Verification (COMPLETED)"]
    P4["Phase 4: Studio Workspace Shell, Search/Filter & Draft/Published Workflow (COMPLETED)"]
    P5["Phase 5: Studio Authoring (Markdown Split Preview, Media/Video & GitHub Import) (COMPLETED)"]
    P6["Phase 6: Release Candidate 0.2.0-rc.1 Certification & Handoff (COMPLETED)"]

    P0 --> P1 --> P2 --> P3A --> P3B --> P3C --> P4 --> P5 --> P6
```

---

## Completed Baseline Phases (2026-11-01)

### Phase 0 (Initial): Deep Software Assessment & Workspace Setup — **Completed**
- Established `audit/`, `test/`, `release/` workspace and logged baseline `ISS-0001`–`ISS-0015`.

### Phase 1A: Critical Security Remediation & Auth Hardening — **Completed**
- Resolved `ISS-0001`, `ISS-0002`, `ISS-0003`, `ISS-0014` (`requireAuth`, secure `GET /api/auth/session`, removed top-level `resend.apiKeys.create`, aligned `authSessionSchema`).

### Phase 1B: Data Integrity, R2 Storage Lifecycle & Form Correctness — **Completed**
- Resolved `ISS-0004`, `ISS-0005`, `ISS-0006`, `ISS-0007`, `ISS-0008`, `ISS-0013` (sanitized R2 errors, `Promise.all` updates, DB ID set diffing, decoupled R2 deletion, flexible URL/draft Zod schema, dynamic Eden origin).

### Phase 1C: Build Reliability, Static Analysis & Automated Testing — **Completed**
- Resolved `ISS-0009`, `ISS-0010`, `ISS-0011`, `ISS-0012`, `ISS-0015` (`prisma.config.ts` dotenv, 0 ESLint errors, offline fonts, Bun test harness with 17 tests, `Trash2` icon).

### Phase 2: Release Candidate `0.1.0-rc.1` Packaging & Handoff — **Completed**
- Packaged immutable `release/0.1.0-rc.1/` with `RELEASE_NOTES.md`, `BUILD_REPORT.md`, `TEST_REPORT.md`, `SOURCE_REVISION.txt`, and `MANIFEST.sha256` (commit `21d3340`).

---

## Active Roadmap — Re-Audit Remediation & Studio Upgrade (2026-12-08)

### Phase 3A: Backend Security, Auth Hardening, Data Integrity & Manifest Repair
- **Status:** **Completed (2026-12-08)**
- **Objective & Outcome:** Repair missing direct dependencies (`zod`, `dotenv`), install `node_modules` cleanly, harden OTP/contact rate limits and Resend error detection, sanitize R2 object keys, wrap DB mutations in transactions, and persist `file.alt`/`file.caption`.
- **Issues Addressed:** `ISS-0016`, `ISS-0020`, `ISS-0023`, `ISS-0024`
- **Requirements Covered:** `REQ-0003`, `REQ-0004`, `REQ-0005`, `REQ-0006`
- **Affected Modules:** `package.json`, `bun.lock`, `app/api/[[...slugs]]/app.ts`, `lib/reSend.ts`, `lib/r2-helpers.ts`, `lib/Zod/Contact.ts`, `lib/server/rateLimit.ts` (new helper), `test/phase3a-backend-hardening.test.ts` (new)
- **Explicit Exclusions:** No Prisma schema migrations yet (deferred to Phase 4/5); no frontend UI changes (Phase 3B); no live Resend email dispatch yet (Phase 3C).
- **Dependencies & Rollback:** Requires `bun install` to populate `node_modules/`. All changes are isolated in Git working tree; rollback via `git checkout -- <files>` without DB schema alteration.
- **Ordered Implementation Tasks:**
  1. Add missing direct dependencies (`zod`, `dotenv`) to `package.json`, remove verified unused dependencies (`ISS-0023`), and run `bun install` + `bunx prisma generate`.
  2. Fix `lib/reSend.ts` `sendEmail()` to inspect Resend v6 `{ data, error }` and verify required env vars before returning `true` (`ISS-0020`).
  3. Add lightweight sliding-window rate limiter (`lib/server/rateLimit.ts`) and apply it to `POST /api/auth/session/request`, `POST /api/auth/session/validate`, and `POST /api/contact`; add max lengths to `ContactSchema` (`ISS-0016`, `ISS-0020`).
  4. Harden `SessionRouter` & `requireAuth` (`app.ts`): switch to `crypto.randomInt(100000, 1000000)`, enforce 15-minute OTP expiry while keeping 24h validated session TTL, invalidate prior unused OTPs on new request, check `session.isCodeUsed === true` in `requireAuth` & `GET /api/auth/session`, return `401` on expired OTP, and add `POST /api/auth/session/logout` (`ISS-0016`).
  5. Sanitize `id` and MIME-derived extension in `lib/r2-helpers.ts` `buildObjectKey()`, wrap multi-entity writes in `prisma.$transaction(...)`, and preserve `alt`/`caption` in `GET /:id`, `POST /create`, and `POST /update/:id` (`ISS-0024`).
  6. Add unit/integration tests under `test/phase3a-backend-hardening.test.ts` covering all Phase 3A fixes.
- **Validation Commands & Acceptance Criteria:**
  - `bun run typecheck` (exit 0)
  - `bun run lint` (0 errors)
  - `bun run test` (all prior 17 tests + new Phase 3A tests pass; log saved to `test/logs/phase3a-backend-hardening.log`)
  - `bun run build` (exit 0)
- **Completion Gate & Next Approval:** All Phase 3A issues (`ISS-0016`, `ISS-0020`, `ISS-0023`, `ISS-0024`) verified via automated tests; living audit docs updated. **Stop and request approval for Phase 3B.**

---

### Phase 3B: Studio & Public Showcase Bug Remediation
- **Status:** **Completed (2026-12-08)**
- **Objective & Outcome:** Fix all confirmed client-side auth, Studio CMS, media upload, video link, and public showcase bugs so existing workflows are 100% reliable and safe from accidental data loss.
- **Issues Addressed:** `ISS-0017`, `ISS-0018`, `ISS-0019`, `ISS-0021`, `ISS-0022`, `ISS-0025`, `ISS-0026`
- **Requirements Covered:** `REQ-0001`, `REQ-0002`, `REQ-0003`, `REQ-0004`, `REQ-0005`
- **Affected Modules:** `lib/Zustand/auth.ts`, `hooks/useAuthGuard.ts`, `app/studio/page.tsx`, `components/ProjectForm.tsx`, `components/ImageForm.tsx`, `components/videoLink.tsx`, `components/Tagform.tsx`, `components/ProjectShowcase.tsx`, `app/page.tsx`, `app/api/[[...slugs]]/app.ts` (logging hygiene), `test/phase3b-client-fixes.test.ts` (new)
- **Explicit Exclusions:** No new DB columns or major Studio features yet (Phases 4–5); no quick-view video player (`REQ-0014` deferred).
- **Dependencies & Rollback:** Depends on Phase 3A's `POST /api/auth/session/logout` and clean `node_modules/`. Purely code-level rollback via Git.
- **Ordered Implementation Tasks:**
  1. Fix `lib/Zustand/auth.ts` & `hooks/useAuthGuard.ts`: replace broken `parseISO(expire.toString())` with safe date normalization, verify hydrated tokens against `/api/auth/session` and return `true` when valid, add `logout()`, and remove console token logs (`ISS-0017`).
  2. Fix `components/ProjectForm.tsx`: remove global `z` key mock-data overwrite listener, handle all HTTP error statuses (incl. `401`), stop dismissing error toasts or calling `ClearForm()` in `finally` on failure, render `error.description`, relabel `Description.js` to `README.md` with guarded clear action (`ISS-0018`, `ISS-0025`).
  3. Fix `app/studio/page.tsx`: replace boolean `startRefreshing` with numeric `refreshKey` triggered on create/update/delete, clear `projectId` on Back/Create, add project delete confirmation dialog, remove placeholder `"Password"` tab, add basic Sign Out button, and fix `AuthPopup` disabled/Enter/Resend/closed-state dead-ends (`ISS-0018`, `ISS-0025`).
  4. Fix `components/videoLink.tsx` to assign unique `"local-" + crypto.randomUUID()` IDs per added video (`ISS-0021`), and deduplicate tags in `components/Tagform.tsx` (`ISS-0025`).
  5. Fix `components/ImageForm.tsx`: mark `"uploading"` *before* awaiting upload, handle upload errors with `"failed"` badge + toast + removable `ClientFiles`, fix off-card `bottom-48` badges to `bottom-8`, and revoke `blob:` URLs via `URL.revokeObjectURL` (`ISS-0022`).
  6. Wire "Live Deploy" and "Source Code" external links in `components/ProjectShowcase.tsx` (`ISS-0019`).
  7. Remove PII `console.log` in `app.ts`, deduplicate `"Raspberry Pi"` in `app/page.tsx`, and wire `ContactPopup` copy button (`ISS-0026`).
  8. Add automated unit tests in `test/phase3b-client-fixes.test.ts`.
- **Validation Commands & Acceptance Criteria:**
  - `bun run typecheck` (exit 0), `bun run lint` (0 errors), `bun run test` (all suites pass; log in `test/logs/phase3b-client-fixes.log`), `bun run build` (exit 0).
- **Completion Gate & Next Approval:** All Phase 3B issues (`ISS-0017`, `ISS-0018`, `ISS-0019`, `ISS-0021`, `ISS-0022`, `ISS-0025`, `ISS-0026`) verified via automated checks; living docs updated. **Stop and request approval for Phase 3C.**

---

### Phase 3C: Full Regression Suite & Operator-in-the-Loop Live Email-OTP Verification
- **Status:** **Completed (2026-12-08)**
- **Objective & Outcome:** Re-verify all 15 prior issues (`ISS-0001`–`ISS-0015`) + all 11 new issues (`ISS-0016`–`ISS-0026`) and perform live end-to-end verification of `/studio` email OTP auth, session persistence, and project/R2 CRUD using the user's real email verification code (`REQ-0013`).
- **Issues / Requirements Covered:** Re-verification of `ISS-0001`–`ISS-0026`, `REQ-0007`, `REQ-0013`
- **Explicit Exclusions:** Any temporary test project created during live verification MUST be cleanly deleted via `/studio` (and its R2 test image purged) before concluding Phase 3C so the user's live portfolio database remains spotless.
- **Ordered Implementation Tasks:**
  1. Run complete automated suite (`bun run typecheck`, `bun run lint`, `bun run test`, `bun run build`) and archive logs under `test/logs/phase3c-regression.log`.
  2. Start local dev/production server and **prompt the user** to pull up their email before requesting the live 6-digit login code on `/studio` (`REQ-0013`).
  3. Enter the user-supplied 6-digit code, verify session creation, reload persistence, expired/invalid rejection, create → edit → delete of a clearly marked temporary `[TEST]` project (including R2 upload + clean purge), and server-side Sign Out.
  4. Promote verified issues from `Resolved` → `Verified` in `ISSUE_REGISTER.md` and per-issue records with timestamped evidence.
- **Completion Gate & Next Approval:** Zero open Critical/High/Medium/Low defects; live OTP verification confirmed; zero leftover test data. **Stop and request approval for Phase 4.**

---

### Phase 4: Studio Workspace Shell, Search/Filtering & Draft/Published Workflow
- **Status:** **Completed (2026-12-08)**
- **Objective & Outcome:** Transform `/studio` into a productive project-management workspace tailored for incremental hardware/robotics documentation—supporting Draft vs. Published status, Featured pinning, ordering, duplicate-as-template, dashboard metrics, and instant search/filter/sort.
- **Requirements Covered:** `REQ-0008`, `REQ-0009`
- **Affected Modules:** `prisma/schema.prisma`, `prisma/migrations/*` (new migration), `lib/Zod/project.ts`, `app/api/[[...slugs]]/app.ts`, `app/studio/page.tsx`, `components/ProjectListing.tsx`, `components/ProjectForm.tsx`, `test/phase4-studio-workflow.test.ts` (new)
- **Explicit Exclusions:** Does not alter existing project text/media content (`REQ-0015`); existing DB rows automatically default to `status = "published"`, `featured = false`, `sortOrder = 0` so the live public portfolio stays 100% backward-compatible.
- **Risk Controls & Rollback:** Additive Prisma migration with safe defaults (no destructive column drops). Verified with `prisma migrate status` / rollback SQL documented before running against production DB.
- **Ordered Implementation Tasks:**
  1. Add `ProjectStatus` enum (`draft`, `published`) and `status` (default `published`), `featured` (default `false`), `sortOrder` (default `0`) to `project` in `prisma/schema.prisma` and create/apply migration.
  2. Update `GET /api/project/ShowCase` (returns only `published` ordered by `featured DESC, sortOrder ASC, updatedAt DESC`) and add authenticated `GET /api/project/studio` (returns all projects with counts of files/videos, tags, status, featured, sortOrder, updatedAt) plus `POST /api/project/duplicate/:id`.
  3. Build Studio Workspace Header (session expiry indicator, Sign Out, "Open Public Portfolio" button) and Dashboard Stats strip (Total, Published, Drafts, Media count).
  4. Upgrade Studio project list with Search bar, Status filter pills (All / Published / Draft), Tag filter, Sort dropdown, metadata badges, one-click Publish/Unpublish toggle, Featured star toggle, and Duplicate action.
  5. Add status/featured/sortOrder controls inside `ProjectForm.tsx` and automated tests in `test/phase4-studio-workflow.test.ts`.
- **Validation Commands & Acceptance Criteria:** `bun run typecheck`, `bun run lint`, `bun run test`, `bun run build`, plus verification that drafts are hidden from `/` and visible in `/studio`.
- **Completion Gate & Next Approval:** `REQ-0008` and `REQ-0009` verified with passing tests and clean build. **Stop and request approval for Phase 5.**

---

### Phase 5: Studio Authoring Experience — Live Markdown Split Preview, Media Manager & Video Editor
- **Status:** **Completed (2026-12-08)**
- **Objective & Outcome:** Make authoring rich project write-ups fast and frictionless with side-by-side Markdown preview, image reordering/cover selection/`alt`+`caption` editing/Markdown embed copy, and inline video link editing.
- **Requirements Covered:** `REQ-0010`, `REQ-0011`, `REQ-0012`, `REQ-0016` (plus prepares 1-click import for `REQ-0017`)
- **Affected Modules:** `prisma/schema.prisma` (`sortOrder` on `file` and `videoLink`), `app/api/[[...slugs]]/app.ts`, `lib/Zod/file.ts`, `lib/Zod/project.ts`, `components/ProjectForm.tsx`, `components/ImageForm.tsx`, `components/videoLink.tsx`, `components/ProjectShowcase.tsx`, `test/phase5-studio-authoring.test.ts` (new)
- **Explicit Exclusions:** Quick-view video player (`REQ-0014`) remains deferred unless separately authorized.
- **Ordered Implementation Tasks:**
  1. Add `sortOrder Int @default(0)` to `file` and `videoLink` in `prisma/schema.prisma` and ensure API queries return files/videos ordered by `sortOrder ASC, createdAt ASC`.
  2. Upgrade `ProjectForm` description editor into `README.md` with **Write / Preview / Split** modes reusing `ProjectMarkdownViewer`, lightweight formatting toolbar, word/character count, unsaved-changes guard, and `localStorage` draft recovery.
  3. Upgrade `ImageForm` with image reordering (move left/right & "Set as Cover"), inline `alt`/`caption` editor popover/drawer, and one-click "Copy Markdown `![alt](url)`" button.
  4. Upgrade `VideoLinkForm` with inline editing of existing video links, reordering controls, provider badge detection (YouTube/Vimeo/Loom/Direct/External), and quick "Open link" test button.
  5. Add automated tests in `test/phase5-studio-authoring.test.ts`.
- **Validation Commands & Acceptance Criteria:** `bun run typecheck`, `bun run lint`, `bun run test`, `bun run build`.
- **Completion Gate & Next Approval:** `REQ-0010`, `REQ-0011`, `REQ-0012` verified; zero regressions. **Stop and request approval for Phase 6.**

---

### Phase 6: Release Candidate `0.2.0-rc.1` Certification & Handoff
- **Status:** **Completed (2026-12-08 — `release/0.2.0-rc.1/` Certified)**
- **Objective & Outcome:** Synchronize version to `0.2.0-rc.1`, run full build/lint/typecheck/test verification, optionally run a final live OTP smoke test with user approval, and package an immutable release candidate under `release/0.2.0-rc.1/`.
- **Deliverables:** `release/0.2.0-rc.1/` (`RELEASE_NOTES.md`, `BUILD_REPORT.md`, `TEST_REPORT.md`, `SOURCE_REVISION.txt`, `MANIFEST.sha256`), synchronized `package.json` (`0.2.0-rc.1`), updated living audit docs and `HANDOFF.md`.
- **Completion Gate:** All RC gates in `VERSION_RELEASE.md` satisfied. Stop for operator release acceptance sign-off.

---

### Phase 7: Portfolio GitHub Import & Quick-View Video System (`REQ-0014`, `REQ-0017`)
- **Status:** **Completed (2026-12-08 — `release/0.3.0-rc.1/` Certified)**
- **Completed Deliverables:**
  - Committed & pushed `0.2.0-rc.1` (`36ce356`) to `origin/main`.
  - Imported 4 new published projects from GitHub READMEs (`Hex Management`, `Pinora Studio`, `Pinora CLI`, `Raspberry Pi 5 CustomTkinter Hardware Template`) while skipping duplicate `Pinora_Templat` (already linked to existing `Pinora`).
  - Built `lib/video-embed.ts` + `components/VideoQuickViewModal.tsx` supporting YouTube (`youtube-nocookie`), Vimeo, Loom, Google Drive, Direct HTML5 videos, and safe external fallback across `/project/[id]`, `/` homepage listing, and `/studio`.
  - Verified with `test/phase7-video-quickview.test.ts` (**52/52 tests passed**, 0 typecheck/lint errors, clean build) and packaged `release/0.3.0-rc.1/`.
