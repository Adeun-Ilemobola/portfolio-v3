# Codebase Audit Report

- **Date:** 2026-11-01
- **Mode:** AUDIT MODE — Existing codebase
- **Target Repository:** `portfolio-v3` (`c:\Dev\Web Dev\portfolio-v3`)
- **Auditor:** Antigravity Universal Audit Framework (v2.0)

---

## 1. Executive Summary

A comprehensive, deep static and diagnostic assessment was performed on the `portfolio-v3` repository. The application is a Next.js 16 (App Router) full-stack portfolio and CMS backed by Elysia, Prisma 7 (PostgreSQL), Cloudflare R2, and Resend.

While the frontend presentation layer is modern and visually polished, the audit revealed **three Critical security vulnerabilities**, **six High severity correctness/build defects**, **five Medium severity issues**, and **one Low severity maintainability item**.

Most critically, administrative project mutation routes and file management endpoints in Elysia have **no authentication or session checks**, the auth session endpoint **exposes active administrative tokens to the public**, and module evaluation of `lib/reSend.ts` **synchronously requests new production API keys from Resend**. Furthermore, `bun run build` and `bun run lint` currently fail due to missing environment variable resolution in `prisma.config.ts`, offline font dependencies, and React 19 / JSX lint violations.

---

## 2. Audit Scope and Methodology

### Scope
- **Root directory:** `c:\Dev\Web Dev\portfolio-v3`
- **Source directories inspected:** `app/`, `components/`, `lib/`, `hooks/`, `prisma/`
- **Configuration & build manifests:** `package.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.mjs`, `prisma.config.ts`, `.gitignore`, `components.json`
- **Exclusions:** `node_modules/`, `.git/`, disposable build output in `.next/`

### Diagnostics & Baselines Executed
1. **Source discovery & layout analysis:** Complete inspection of route handlers, components, stores, schemas, and database migrations.
2. **TypeScript Compilation (`bun run typecheck`):**
   - Result: **Passed** (0 errors).
3. **Static Analysis & Linting (`bun run lint`):**
   - Result: **Failed** with exit code 1.
   - 37 total problems: **7 errors**, **30 warnings**.
   - Violations: `@typescript-eslint/no-explicit-any` in `app/page.tsx` and `app/studio/page.tsx`, `react/no-unescaped-entities` in `components/SkillsPanel.tsx`, `react-hooks/set-state-in-effect` in `components/Starfield.tsx`, and unignored generator code in `generated/`.
4. **Build Pipeline (`bun run build`):**
   - Result: **Failed** with exit code 1.
   - Failure step: `bunx prisma generate` failed with `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL`.
   - Secondary failure step: `next build` failed Turbopack compilation due to offline Google Fonts fetch failure (`next/font/google`).
5. **Automated Testing Suite (`bun test` / test search):**
   - Result: **Zero tests found**. No testing harness, configuration, or test scripts exist in the repository.

---

## 3. Findings Matrix

| Issue ID | Severity | Category | Title | Location | Status |
|---|---|---|---|---|---|
| **ISS-0001** | Critical | Security | Unauthenticated Project Mutation & File Management Endpoints | `app/api/[[...slugs]]/route.ts` | Open |
| **ISS-0002** | Critical | Security | Insecure Session Retrieval Exposes Active Admin Tokens | `app/api/[[...slugs]]/route.ts` | Open |
| **ISS-0003** | Critical | Security | Top-Level Resend API Key Creation Side Effect | `lib/reSend.ts:5` | Open |
| **ISS-0004** | High | Security | Potential Credential Disclosure in R2 Error Messages | `lib/r2.ts:11,15,19` | Open |
| **ISS-0005** | High | Correctness | Unhandled Asynchronous forEach Loops in Project Update | `app/api/[[...slugs]]/route.ts` | Open |
| **ISS-0006** | High | Correctness | Broken File ID Lifecycle & Unique Constraint Violation on Update | `app/api/[[...slugs]]/route.ts`, `lib/Zod/file.ts` | Open |
| **ISS-0007** | High | Correctness | ImageForm Skips R2 Deletion for Uploaded Files (Orphans) | `components/ImageForm.tsx`, `route.ts` | Open |
| **ISS-0008** | High | Correctness | Schema Validation Failure on Empty URLs & Project Form Submission | `lib/Zod/project.ts`, `ProjectForm.tsx` | Open |
| **ISS-0009** | High | Build | Build Failure in Prisma Generate Due to DATABASE_URL Resolution | `prisma.config.ts`, `package.json` | Open |
| **ISS-0010** | Medium | Build | ESLint Errors Blocking Static Analysis & CI Builds | Multiple files | Open |
| **ISS-0011** | Medium | Build | Build-Time Google Fonts Dependency Fails in Offline/Sandbox | `app/layout.tsx` | Open |
| **ISS-0012** | Medium | Test | Total Absence of Automated Test Harness | Root / `package.json` | Open |
| **ISS-0013** | Medium | Architecture | Hardcoded Production Domain in Client API Treaty Initialization | `lib/eden.ts` | Open |
| **ISS-0014** | Medium | Correctness | Schema and Type Drift Between AuthSession Zod and Prisma | `lib/Zod/auth.ts`, `schema.prisma` | Open |
| **ISS-0015** | Low | Polish | Inconsistent UI Icons, Array Index Keys, Unused Expressions | `components/ProjectListing.tsx` | Open |

---

## 4. Deep Finding Analysis by Domain

### 4.1 Security & Access Control
- **Open Mutation Surface (ISS-0001):** The portfolio's administrative functionality (creating, updating, and deleting projects, as well as uploading and deleting raw R2 objects) is exposed over HTTP with no bearer token validation, authorization cookies, or API key checks. The `/studio` UI guards itself with `useAuthGuard`, but the backend route handlers do not enforce authorization. Anyone sending HTTP POST/DELETE requests directly to `/api/project/*` or `/api/file/*` can modify or delete data.
- **Session Token Harvesting (ISS-0002):** The `GET /api/auth/session` endpoint was designed to check whether an active session exists, but it queries the latest record from the database and returns the full `token` string to the caller. This enables session theft by unauthorized parties.
- **Top-Level Side Effects (ISS-0003):** Executing `resend.apiKeys.create({ name: 'Production' })` at the top level of `lib/reSend.ts` creates uncontrolled API key creation cycles on every server reload.

### 4.2 Data Integrity & Storage Management
- **Asynchronous Execution Flaws (ISS-0005):** In `POST /api/project/update/:id`, deletions and updates to files and video links use `deleteFileIds.forEach(async (file) => ...)` and `getVideosToUpdate.forEach(...)`. Because `forEach` ignores promises, responses return before operations complete, creating race conditions.
- **Primary Key Collisions (ISS-0006):** In `lib/Zod/file.ts`, files are assigned `id: "local-" + crypto.randomUUID()`. Upon first save, this is stored in the database. During subsequent edits, the backend classifies any file whose ID starts with `"local-"` as a new file and calls `prisma.file.createMany`. This causes Postgres unique constraint violations, crashing project edits with 500 errors.
- **Orphan Cloud Storage (ISS-0007):** In `ImageForm.tsx`, when images are selected, they are immediately uploaded to R2. If the user removes an image before saving the project, the client explicitly bypasses R2 deletion for `"local-"` IDs, leaving permanent orphan files in R2.

### 4.3 Build, Tooling & Verification
- **Prisma 7 Configuration (ISS-0009):** `prisma.config.ts` relies on `env("DATABASE_URL")`, which fails to load `.env` during `bun run build`.
- **ESLint Violations (ISS-0010):** 7 lint errors prevent lint passing. React 19 hook rules flag synchronous `setState` in `Starfield.tsx`.
- **Test Gap (ISS-0012):** Zero tests exist. Establishing a test suite under `test/` is necessary to verify all planned repairs.

---

## 5. Next Steps and Roadmap Proposal
Work must be sequenced by safety, dependency, and risk:
- **Phase 1A: Critical Security Remediation & Auth Hardening** (ISS-0001, ISS-0002, ISS-0003, ISS-0014)
- **Phase 1B: Data Integrity, R2 Lifecycle & Form Correctness** (ISS-0004, ISS-0005, ISS-0006, ISS-0007, ISS-0008, ISS-0013)
- **Phase 1C: Build Reliability, Lint Integrity & Test Suite Establishment** (ISS-0009, ISS-0010, ISS-0011, ISS-0012, ISS-0015)
