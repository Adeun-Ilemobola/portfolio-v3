# Release Notes — Portfolio v3 (v0.1.0-rc.1)

- **Release Version:** `0.1.0-rc.1`
- **Release Date:** 2026-11-01
- **Status:** Release Candidate 1 — Verified & Hardened
- **Base Commit:** `0cb6fe693b2bbd84e891e6a1dddee6c8043a4ee3`

---

## Executive Summary

Release Candidate `0.1.0-rc.1` represents a comprehensive hardening and stabilization of the Portfolio v3 application, executed under the Universal Codebase Audit, Creation & Phased Delivery Framework (v2.0). All 15 substantive audit findings across security, data integrity, storage lifecycle, build reliability, and user experience have been remediated, verified with automated regression tests, and certified for production readiness.

---

## Key Changes & Remediations

### 1. Security & Authentication Hardening (Phase 1A)
- **Protected Administrative Endpoints (`ISS-0001`):** Added strict Bearer token authentication guard (`requireAuth`) to `POST /api/project/create`, `POST /api/project/update/:id`, `DELETE /api/project/remove/:id`, `POST /api/file/upload`, and `POST /api/file/delete`.
- **Session Retrieval Security (`ISS-0002`):** Refactored `GET /api/auth/session` to require a Bearer token and look up only the caller's active session, eliminating the public dump of all database session tokens.
- **Side-Effect Free Module Imports (`ISS-0003`):** Removed dangerous top-level `resend.apiKeys.create()` invocation from `lib/reSend.ts` that generated new API keys on every server module import.
- **Auth Schema Synchronization (`ISS-0014`):** Synchronized `lib/Zod/auth.ts` with Prisma's `authSessionSchema` (`expire: z.date()`), preventing type drift and validation mismatches.
- **Dynamic Token Authorization (`ISS-0001`):** Updated client Eden Treaty configuration in `lib/eden.ts` to automatically inject `Authorization: Bearer <token>` from local storage.

### 2. Data Integrity & Storage Lifecycle (Phase 1B)
- **Credential Sanitization in Storage Errors (`ISS-0004`):** Sanitized error messages in `lib/r2.ts` to static descriptions, preventing exposure of AWS/R2 secret keys and access tokens in server logs.
- **Asynchronous Loop Concurrency (`ISS-0005`):** Replaced unawaited `forEach` async callbacks in `app/api/[[...slugs]]/app.ts` with `await Promise.all(...)` across all file deletions, video deletions, and updates.
- **File ID Lifecycle & Duplicate Prevention (`ISS-0006`):** Sanitized temporary `"local-"` file IDs to clean UUIDs on insert and implemented database set diffing (`!existingFileIdSet.has(file.id)`), eliminating unique constraint violations on update.
- **Orphan File Garbage Collection (`ISS-0007`):** Decoupled R2 storage deletion from database record presence in `/api/file/delete` and updated `ImageForm.tsx` to purge uploaded objects from cloud storage even if unpersisted to a project.
- **Flexible Project Form URLs & Drafts (`ISS-0008`):** Updated `ProjectStoredSchema` in `lib/Zod/project.ts` to accept empty string and null URLs and relaxed file counts to `.min(0).max(18)`, enabling zero-file project drafts. Added controlled input fallbacks in `components/ProjectForm.tsx`.
- **Dynamic Site Origin (`ISS-0013`):** Added `NEXT_PUBLIC_SITE_URL` support with dynamic browser `window.location.origin` fallback in `lib/eden.ts`.

### 3. Build Pipeline, Linting & Polish (Phase 1C)
- **Prisma 7 Configuration (`ISS-0009`):** Loaded `dotenv/config` and supplied safe fallback connection string in `prisma.config.ts`, ensuring deterministic `bunx prisma generate` without external environment dependencies.
- **Static Analysis Compliance (`ISS-0010`):** Added `generated/**` to `eslint.config.mjs` ignores, typed project mappings cleanly in `app/page.tsx` and `app/studio/page.tsx`, escaped JSX quotes in `components/SkillsPanel.tsx`, and replaced synchronous effect state in `components/Starfield.tsx` with React 19 `useSyncExternalStore`.
- **Offline Hermetic Builds (`ISS-0011`):** Decoupled `app/layout.tsx` from remote Google Fonts CDN downloads at build time; leveraged CSS variables in `app/globals.css` with system font stacks. Added static `metadata` export.
- **Next.js App Router Architecture:** Separated Elysia instance into `app/api/[[...slugs]]/app.ts` so `route.ts` strictly exports only HTTP method handlers (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and type `App`, ensuring 100% compliance with Next.js route segment type checking.
- **Automated Test Harness (`ISS-0012`):** Added `"test": "bun test test/"` and `"build": "bunx prisma generate && next build --webpack"` to `package.json`.
- **UI Polish (`ISS-0015`):** Replaced `FileCode2` delete icon with `Trash2` in `components/ProjectListing.tsx`, updated array index keys to stable `project.id`, and cleaned short-circuit expressions.

---

## Verification & Test Results

| Check | Tool / Command | Result |
|---|---|---|
| **Automated Tests** | `bun run test` | **17 passed, 0 failed** across 3 test suites |
| **Type Check** | `bun run typecheck` (`tsc --noEmit`) | **0 errors** |
| **Lint Check** | `bun run lint` (`eslint`) | **0 errors**, 9 warnings (down from 38 problems with 7 errors) |
| **Production Build** | `bun run build` (`bunx prisma generate && next build --webpack`) | **Success (Exit code 0)** — All routes compiled |

---

## Breaking Changes & Migration Notes
- All administrative API mutations under `/api/project/*` and `/api/file/*` now require a valid Bearer token in the `Authorization` header. Unauthenticated calls will receive `401 Unauthorized`.
- Client requests made through `api` in `lib/eden.ts` automatically attach the Bearer token stored in `localStorage` (`auth-token`).
