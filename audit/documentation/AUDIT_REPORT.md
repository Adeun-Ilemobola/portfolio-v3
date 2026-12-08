# Codebase Audit Report

- **Initial Audit Date:** 2026-11-01 (`21d3340`, `0.1.0-rc.1`)
- **Latest Re-Audit / Delta-Sync Date:** 2026-12-08 ([`audit/history/2026-12-08-reaudit-studio-upgrade/`](../history/2026-12-08-reaudit-studio-upgrade/SNAPSHOT_SUMMARY.md))
- **Mode:** **RE-AUDIT / DELTA-SYNC MODE** + **CHANGE / UPGRADE PLANNING MODE**
- **Target Repository:** `portfolio-v3` (`c:\Dev\Web Dev\portfolio-v3`)
- **Framework Version:** Universal Codebase Audit, Creation, Re-Audit & Phased Delivery Framework v3.0

---

## 1. Executive Summary

This report consolidates the initial deep audit (`2026-11-01`, `0.1.0-rc.1`) and the **2026-12-08 delta re-audit & Studio upgrade planning pass**.

- **Prior Remediation Check (`ISS-0001`–`ISS-0015`):** Zero new commits have landed since commit `21d3340`. All 15 prior security, data-integrity, and build fixes remain intact in source. However, because `node_modules/` is currently absent from the workspace and live email-OTP verification has not yet been executed, those 15 items remain honestly recorded as `Resolved` pending fresh re-verification in **Phase 3C**.
- **Newly Discovered Defects (`ISS-0016`–`ISS-0026`):** A complete line-by-line review of every source file uncovered **11 additional confirmed defects** (**0 Critical, 5 High, 5 Medium, 1 Low**):
  - **Auth & Email Security (`ISS-0016`, `ISS-0020`):** Unthrottled OTP request & validation endpoints, non-CSPRNG `Math.random()` login codes, 24-hour OTP validity, missing `isCodeUsed === true` check in `requireAuth`, no logout revocation, Resend v6 `{ data, error }` silent-failure bug, and unprotected `/api/contact`.
  - **Client Session & Studio State Loss (`ISS-0017`, `ISS-0018`, `ISS-0025`):** `parseISO(expire.toString())` produces `Invalid Date` (disabling expiry & refresh), hydration returns `false` on reload, a global `z` key listener in `ProjectForm.tsx` wipes real project forms with random mock data (even on `Ctrl+Z`), failed creates wipe form inputs, Studio `projectId` leaks from Edit into Create, list refresh stops after first delete, delete lacks confirmation, and a dead `"Password"` tab remains.
  - **Public Showcase & Media/Video Bugs (`ISS-0019`, `ISS-0021`, `ISS-0022`, `ISS-0024`):** "Live Deploy" and "Source Code" buttons on `/project/[id]` do nothing; `VideoLinkForm` gives all new videos `id: ""` so deleting one deletes all; `ImageForm` flips upload status *after* upload finishes, traps failed uploads, hides badges off-card (`bottom-48`), and leaks `blob:` URLs; R2 object keys aren't sanitized, DB writes lack transactions, and `file.alt`/`caption` are dropped.
  - **Manifest & Hygiene (`ISS-0023`, `ISS-0026`):** Direct imports `zod` and `dotenv` are missing from `package.json` while 7 unused packages remain; PII is logged on `/api/contact`, `"Raspberry Pi"` is duplicated in `SkillsPanel`, and the contact copy button has no handler.
- **Studio Upgrade Roadmap (`REQ-0008`–`REQ-0015`):** Captured user chat inputs into a structured, non-overengineered Studio roadmap: bug remediation & live OTP verification (**Phase 3A–3C**), Studio workspace shell + Draft/Published/Featured workflow (**Phase 4**), live Markdown split preview + enhanced media/video authoring (**Phase 5**), and `0.2.0-rc.1` certification (**Phase 6**). Quick-view video playback (`REQ-0014`) is explicitly deferred per user request.

---

## 2. Coverage & Environment Diagnostics (2026-12-08)

### Source Coverage
- **100% Full Inspection:** `app/**` (all pages & API routes), `components/*.tsx` (all 10 application components + `ui/button.tsx`), `lib/**` (all 11 client/server/Zod/Zustand modules), `hooks/useAuthGuard.ts`, `prisma/schema.prisma`, `prisma.config.ts`, `package.json`, `next.config.mjs`, `eslint.config.mjs`, `.gitignore`, `test/*.test.ts`.
- **Sampled / Out of Scope:** Generic `components/ui/*` primitives, `generated/` (Prisma/Prismabox generated code), `.next/`, live database rows, live R2 objects, and live Resend email sends (held for Phase 3C per `REQ-0013`).

### Diagnostic Baselines (2026-12-08)
- `bun --version`: `1.4.5`
- `bun run typecheck`, `bun run lint`, `bun run test`: Failed with exit code `1` solely because **`node_modules/` is not currently installed** in `c:\Dev\Web Dev\portfolio-v3` (environment prerequisite, not a code regression; Phase 0 does not run `bun install` without authorization).
- Manifest cross-check independently confirmed **`zod`** and **`dotenv`** are missing from `package.json` (`ISS-0023`).
- Full log preserved at [`test/logs/2026-12-08-reaudit-baseline.log`](../../test/logs/2026-12-08-reaudit-baseline.log).

---

## 3. Active Open Findings Summary (`ISS-0016`–`ISS-0026`)

| ID | Severity | Category | Title | Location | Assigned Phase |
|---|---|---|---|---|---|
| **ISS-0016** | High | Security | Unbounded OTP Request Flooding, Missing Brute-Force Rate Limiting, Weak RNG & 24h OTP TTL | `app/api/[[...slugs]]/app.ts` | Phase 3A |
| **ISS-0017** | High | Correctness | Client Session Expiry Check Broken (`parseISO(Date.toString())`) & Hydration False-Negative | `lib/Zustand/auth.ts`, `hooks/useAuthGuard.ts` | Phase 3B |
| **ISS-0018** | High | Correctness | Broken Studio State Lifecycle (`z` Mock-Data Wipe, Silent Errors, Stale List & `projectId` Leak) | `components/ProjectForm.tsx`, `app/studio/page.tsx` | Phase 3B |
| **ISS-0019** | High | Correctness | Broken Public Project Action Buttons ("Live Deploy" & "Source Code" Non-Functional) | `components/ProjectShowcase.tsx` | Phase 3B |
| **ISS-0020** | High | Reliability | Silent Resend Email Failure Detection Bug & Unprotected Contact Form Endpoint | `lib/reSend.ts`, `app/api/[[...slugs]]/app.ts` | Phase 3A |
| **ISS-0021** | Medium | Correctness | VideoLinkForm Generates Empty IDs (`""`), Breaking Multi-Video Deletion & Keys | `components/videoLink.tsx` | Phase 3B |
| **ISS-0022** | Medium | Correctness | ImageForm Upload Status Ordering, Stuck Failed Cards, Off-Card Badges & Blob Leaks | `components/ImageForm.tsx`, `lib/Zod/file.ts` | Phase 3B |
| **ISS-0023** | Medium | Build | Undeclared Direct Dependencies (`zod`, `dotenv`) & Unused Dependencies | `package.json`, `prisma.config.ts` | Phase 3A |
| **ISS-0024** | Medium | Security | Unsanitized R2 Object Key, Non-Transactional Writes & Dropped `alt`/`caption` | `lib/r2-helpers.ts`, `app/api/[[...slugs]]/app.ts` | Phase 3A |
| **ISS-0025** | Medium | Usability | Missing Delete Confirmation, Dead "Password" Tab, AuthPopup Dead-Ends & Hidden Errors | `app/studio/page.tsx`, `ProjectForm.tsx`, `Tagform.tsx` | Phase 3B |
| **ISS-0026** | Low | Maintainability | Verbose PII Server Logging, Duplicate Skill Entry & Dead Contact Copy Button | `app/api/[[...slugs]]/app.ts`, `app/page.tsx` | Phase 3B |

For complete prior baseline findings (`ISS-0001`–`ISS-0015`, all `Resolved` in `0.1.0-rc.1`), see [`ISSUE_REGISTER.md`](ISSUE_REGISTER.md) and [`REPAIR_EVIDENCE.md`](REPAIR_EVIDENCE.md).

---

## 4. Highest Risks & Recommended Sequence

1. **Immediate Risk — Auth & Email Abuse (`ISS-0016`, `ISS-0020`):** Unthrottled OTP/contact endpoints and silent Resend error handling should be fixed first (**Phase 3A**), alongside `package.json` dependency repair (`ISS-0023`) and R2 key/transaction safety (`ISS-0024`).
2. **Immediate Risk — Authoring Data Loss & Broken Public Links (`ISS-0017`, `ISS-0018`, `ISS-0019`):** The accidental `z` key form wipe, failed-submit `ClearForm()`, stuck `projectId`, broken session expiry check, and dead Live Deploy/Source Code buttons should be repaired next (**Phase 3B**).
3. **Verification Risk — Unverified Live Auth Flow (`REQ-0013`):** Automated unit tests plus operator-in-the-loop live email OTP verification (**Phase 3C**) must confirm the entire stack before building new Studio features (**Phases 4–5**).
