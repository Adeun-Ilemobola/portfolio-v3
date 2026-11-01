# Product Requirements and Capabilities

This document tracks functional and non-functional requirements for the `portfolio-v3` project.

| ID | Title | Status | Category | Scope / Target | Associated Issues |
|---|---|---|---|---|---|
| REQ-0001 | Public Portfolio Presentation | Active | Functional | `app/page.tsx`, `app/project/[id]/page.tsx`, `components/*` | ISS-0013, ISS-0015 |
| REQ-0002 | Project CMS Management | Active | Functional | `app/studio/page.tsx`, `components/ProjectForm.tsx`, `app/api/[[...slugs]]/route.ts` | ISS-0005, ISS-0006, ISS-0008 |
| REQ-0003 | Admin Authentication & Guard | Active | Security | `app/studio/page.tsx`, `hooks/useAuthGuard.ts`, `lib/Zustand/auth.ts`, `app/api` | ISS-0001, ISS-0002, ISS-0014 |
| REQ-0004 | Cloudflare R2 Media Management | Active | Storage | `lib/r2.ts`, `lib/r2-helpers.ts`, `components/ImageForm.tsx`, `app/api` | ISS-0001, ISS-0004, ISS-0007 |
| REQ-0005 | Email Notifications & Auth Dispatch | Active | Integration | `lib/reSend.ts`, `app/api/[[...slugs]]/route.ts` | ISS-0003 |
| REQ-0006 | Build & Static Analysis Integrity | Active | Quality | `prisma.config.ts`, `eslint.config.mjs`, `app/layout.tsx` | ISS-0009, ISS-0010, ISS-0011 |
| REQ-0007 | Automated Testing & Regression Guard | Planned | Quality | `test/`, `package.json` | ISS-0012 |

## Detailed Requirements

### REQ-0001: Public Portfolio Presentation
- The homepage (`/`) must display personal profile information, embedded and robotics focus, resume links, skills categorized in JSON format metaphor (`SkillsPanel`), and live project listings.
- Individual project detail pages (`/project/[id]`) must render project media galleries, metadata, video demonstration links, and detailed Markdown descriptions using `react-markdown` and `remark-gfm`.
- Responsive layout supporting dark/light mode toggle via hotkey (`d`) and theme provider.

### REQ-0002: Project CMS Management
- The studio interface (`/studio`) must allow authenticated administrators to view existing projects, create new projects, edit existing projects, and delete projects.
- Forms must validate titles, markdown descriptions, tag arrays, image lists, and optional repository/demo links.
- Updating existing projects must preserve existing media and accurately reflect additions, edits, and deletions without database constraint errors.

### REQ-0003: Admin Authentication & Guard
- Access to administrative capabilities in `/studio` and mutating backend endpoints (`/api/project/*`, `/api/file/*`) must require authentication.
- Auth flow sends a single-use 6-digit verification code to the administrator's authorized email address (`RE_SEND_FROM_EMAIL`).
- Code validation creates a time-limited session token persisted in `authSessionSchema`.
- Mutation endpoints must require a valid session token supplied via `Authorization: Bearer <token>` or secure cookie.

### REQ-0004: Cloudflare R2 Media Management
- Project images must be uploaded to Cloudflare R2 storage via S3-compatible API.
- Files must be validated for allowed MIME types (JPEG, PNG, WebP, GIF, AVIF) and size limits (max 10MB).
- Deletion of project files must cleanly purge the corresponding object in Cloudflare R2 and database record without leaving orphan objects or crashing.

### REQ-0005: Email Notifications & Auth Dispatch
- Contact messages submitted via the public contact dialog must trigger formatted HTML emails via Resend to the administrator.
- Admin login codes must trigger secure HTML emails containing the single-use 6-digit code.
- Module imports must never execute control plane operations (such as API key creation) at evaluation time.

### REQ-0006: Build & Static Analysis Integrity
- `bun run build` and `bun run typecheck` must succeed cleanly with zero errors.
- `bun run lint` must pass with zero errors.
- Code generation tools (`prisma generate`, `prismabox`) must execute deterministically with environment variables safely resolved.

### REQ-0007: Automated Testing & Regression Guard
- Establish an automated test suite verifying Zod schemas, Elysia endpoints, and storage helper logic.
- Disposable test runs must execute with isolation and outputs written under `test/`.
