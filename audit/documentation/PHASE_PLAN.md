# Phased Delivery Roadmap

- **Current Stage:** Phase 1C Complete — **Phase 2: Release Candidate Preparation & Delivery**
- **Authoritative Version:** `0.1.0-rc.1`

---

## Roadmap Overview

```mermaid
flowchart TD
    P0["Phase 0: Deep Software Assessment (COMPLETED)"]
    P1A["Phase 1A: Critical Security & Auth Hardening (COMPLETED)"]
    P1B["Phase 1B: Data Integrity, R2 Lifecycle & Form Correctness (COMPLETED)"]
    P1C["Phase 1C: Build Pipeline, Lint Integrity & Automated Testing (COMPLETED)"]
    P2["Phase 2: Full Verification, Release Candidate & Handoff (COMPLETED)"]

    P0 --> P1A
    P1A --> P1B
    P1B --> P1C
    P1C --> P2
```

---

## Phase 0: Deep Software Assessment & Workspace Setup
- **Status:** **Completed**
- **Objective:** Establish the three-folder framework workspace, audit codebase architecture, static analysis, build pipeline, and security boundaries; inventory issues with stable IDs.
- **Completed Deliverables:** All 15 substantive issues classified with permanent IDs; baseline reports and master documentation generated.

---

## Phase 1A: Critical Security Remediation & Auth Hardening
- **Status:** **Completed**
- **Objective:** Eliminate unauthorized access to project mutations and R2 storage, secure session retrieval, remove dangerous module evaluation side-effects, and harmonize auth schemas.
- **Issues Addressed & Resolved:** `ISS-0001`, `ISS-0002`, `ISS-0003`, `ISS-0014`
- **Completed Deliverables:** `requireAuth` guard on all mutation routes, secure `GET /api/auth/session`, clean `lib/reSend.ts` import, aligned `lib/Zod/auth.ts`, dynamic client token injection in `lib/eden.ts`. Validated via `test/phase1a-auth.test.ts` (7/7 passed).

---

## Phase 1B: Data Integrity, R2 Storage Lifecycle & Form Correctness
- **Status:** **Completed**
- **Objective:** Prevent data loss and crashes during project updates, clean up orphan R2 storage, and allow flexible form submissions.
- **Issues Addressed & Resolved:** `ISS-0004`, `ISS-0005`, `ISS-0006`, `ISS-0007`, `ISS-0008`, `ISS-0013`
- **Requirements Covered:** `REQ-0001`, `REQ-0002`, `REQ-0004`
- **Completed Deliverables:**
  - Sanitized R2 error messages in `lib/r2.ts` to prevent credential disclosure.
  - Wrapped all asynchronous file and video operations in `await Promise.all(...)` during project updates.
  - Replaced `"local-"` prefix checking with database ID set diffing, generating clean UUIDs on insertion.
  - Decoupled R2 object deletion from Prisma record presence in `/api/file/delete`, enabling `ImageForm.tsx` to purge uploaded files before project saving.
  - Allowed empty string and null URLs and zero-file drafts in `lib/Zod/project.ts` and `components/ProjectForm.tsx`.
  - Added dynamic origin and `NEXT_PUBLIC_SITE_URL` support in `lib/eden.ts`.
- **Validation Evidence:** `test/phase1b-data-integrity.test.ts` (6/6 passed), full test suite (13/13 passed), `bun run typecheck` (0 errors).

---

## Phase 1C: Build Reliability, Static Analysis & Automated Testing
- **Status:** **Completed**
- **Objective:** Restore clean build and lint execution, handle offline fonts, eliminate UI code warnings, and establish formal test scripts.
- **Issues Addressed & Resolved:** `ISS-0009`, `ISS-0010`, `ISS-0011`, `ISS-0012`, `ISS-0015`
- **Requirements Covered:** `REQ-0006`, `REQ-0007`
- **Completed Deliverables:**
  - Fixed Prisma 7 environment loading in `prisma.config.ts`.
  - Resolved all 7 ESLint errors (typed mappings, escaped JSX quotes in `SkillsPanel.tsx`, `useSyncExternalStore` in `Starfield.tsx`, ignored `generated/**`).
  - Decoupled build from external Google Fonts fetches in `app/layout.tsx`.
  - Decoupled Elysia instance into `app/api/[[...slugs]]/app.ts` so `route.ts` strictly satisfies Next.js route segment constraints.
  - Added `"test": "bun test test/"` and `"build": "bunx prisma generate && next build --webpack"` to `package.json`.
  - Replaced `FileCode2` delete icon with `Trash2` in `ProjectListing.tsx`, used stable `key={project.id}`, and cleaned expressions.
- **Validation Evidence:** `bun run test` (17/17 passed across 3 suites), `bun run lint` (0 errors), `bun run typecheck` (0 errors), `bun run build` (success, code 0).

---

## Phase 2: Full Verification, Release Candidate & Handoff
- **Status:** **In Progress / Ready for Final Packaging**
- **Objective:** Package the release candidate, verify reproducibility, compile final manifest and release notes, and prepare operator handoff.
  3. Add `"generated/**"` to `globalIgnores` in `eslint.config.mjs` (ISS-0010).
  4. Implement offline-safe font loading or system font fallbacks in `app/layout.tsx` to eliminate build failures in network-isolated environments (ISS-0011).
  5. Replace mismatched `FileCode2` delete icon with `Trash2`, replace array index keys with stable IDs, and clean unused expressions in `components/ProjectListing.tsx` (ISS-0015).
  6. Add formal `"test": "bun test test/"` script to `package.json` (ISS-0012).
- **Verification Strategy:**
  - `bun run lint`: 0 errors.
  - `bun run typecheck`: 0 errors.
  - `bun run test`: all tests pass.
  - `bun run build`: successful production build.
- **Completion Gate:**
  - Static analysis, compilation, and automated test suite all pass with zero errors.

---

## Phase 2: Release Candidate Preparation & Release Gates
- **Status:** **Planned (Prerequisite: Phase 1C)**
- **Objective:** Assemble an immutable, versioned release candidate under `release/0.1.0-rc.1/` with checksums, test reports, and verification evidence.
