# Release Notes — `portfolio-v3` `0.2.0-rc.1`

- **Release Candidate Version:** `0.2.0-rc.1`
- **Build Date:** 2026-12-08
- **Previous Immutable Candidate:** `release/0.1.0-rc.1/` (2026-11-01, commit `21d3340`)
- **Status:** **Certified Release Candidate** (Awaiting operator promotion/deployment approval)

---

## Highlights

### 1. Security, Auth & Data Integrity Hardening (Phase 3A)
- **OTP & Session Hardening (`ISS-0016`):** Replaced `Math.random()` with CSPRNG `crypto.randomInt(100000, 1000000)`, enforced 15-minute OTP TTL promoted to 24-hour validated sessions, invalidated prior unused codes on new request, added per-IP + global sliding-window rate limits on `/api/auth/session/request` and `/validate`, enforced `isCodeUsed === true` in `requireAuth` and `GET /api/auth/session`, returned `401` on expired OTPs, and added authenticated `POST /api/auth/session/logout`.
- **Resend v6 & Contact Protection (`ISS-0020`):** Fixed `lib/reSend.ts` to inspect `{ data, error }` delivery results and validate env vars; added rate limiting, length bounds, and honeypot protection to `POST /api/contact`.
- **R2 Storage & Prisma Atomicity (`ISS-0024`):** Sanitized R2 object IDs (blocking `..`, `/`, `\`) and derived extensions from validated MIME types, wrapped project create/update/remove DB writes in `prisma.$transaction(...)`, and persisted `file.alt` and `file.caption`.
- **Dependency Hygiene (`ISS-0023`):** Explicitly declared `zod` (`^3.25.76`) and `dotenv` (`^17.4.2`) in `package.json`, removed 6 unused dependencies, and updated Prisma 7.x (`7.7.0` → `7.10.1`).

### 2. Studio & Public Showcase Bug Remediation (Phase 3B)
- **Client Auth Store (`ISS-0017`):** Fixed broken `parseISO(Date.toString())` expiry checks, verified hydrated `localStorage` tokens against `/api/auth/session`, wired `logout()`, removed raw token console logs, and eliminated the `useAuthGuard` React hook warning.
- **Studio State & Safety (`ISS-0018`, `ISS-0025`):** Removed the accidental global `z` mock-data overwrite hotkey and failed-submit form clear, fixed list refresh (`refreshKey`) & `projectId` reset, added `DeleteConfirmDialog`, removed the dead `"Password"` tab, hardened `AuthPopup`, displayed `error.description`, and deduplicated tags.
- **Media, Video & Public Links (`ISS-0019`, `ISS-0021`, `ISS-0022`, `ISS-0026`):** Wired non-functional "Live Deploy" & "Source Code" links on `/project/[id]`, generated unique `local-` UUIDs per added video link, fixed `ImageForm` upload status ordering/failure handling/badge positioning/`blob:` URL revocation, deduplicated `"Raspberry Pi"` in `SkillsPanel`, and wired the Contact copy button.

### 3. Studio CMS Upgrades (Phases 4 & 5)
- **Additive Schema Migration (`20261208122500_studio_workflow_and_ordering`):** Added `project.status` (`draft` | `published`, existing rows defaulted to `published`), `project.featured`, `project.sortOrder`, `file.sortOrder`, and `videoLink.sortOrder`.
- **Studio Workspace Shell & Publishing Controls (`REQ-0008`, `REQ-0009`):** Session expiry indicator, Sign Out, overview stats, search/status/tag/sort toolbar, cover thumbnails, media counts, one-click Publish/Unpublish, Featured pin, Duplicate as Draft, and public Draft visibility isolation.
- **Rich Authoring Experience (`REQ-0010`, `REQ-0011`, `REQ-0012`, `REQ-0016`):** `README.md` Write/Split/Preview live Markdown editor with formatting toolbar, word/read-time stats, unsaved-changes guard + local draft recovery, image reordering/Cover selection/alt+caption editing/Copy Markdown embed, inline video link editing & provider badges, and **1-click "Import from GitHub" (`POST /api/github/import`)**.

---

## Verification Summary
- **Static & Build:** `bun run typecheck` (0 errors), `bun run lint` (0 errors, 3 pre-existing `<img>` warnings), `bun run build` (exit 0).
- **Automated Tests:** **48/48 tests passed** (240 assertions across 6 test suites).
- **Live End-to-End Verification (`REQ-0013`):** **16/16 live checks passed** against local production server + PostgreSQL + Cloudflare R2 + Resend email OTP + GitHub REST API, with zero leftover test data.
- **Deferred / Future Items:** `REQ-0014` (quick-view video playback) remains intentionally deferred per user request; `REQ-0017` (populating the 5 user-provided GitHub repos) is ready whenever the operator chooses to import them.
