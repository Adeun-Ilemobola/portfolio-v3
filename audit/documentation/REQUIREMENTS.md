# Product Requirements and Capabilities

This document tracks functional, non-functional, and chat-supplied requirements for the `portfolio-v3` project. Permanent IDs (`REQ-xxxx`) are never reused or renumbered.

- **Last Updated:** 2026-12-08 (`2026-12-08-reaudit-studio-upgrade`)

| ID | Title | Status | Category | Target Phase | Scope / Target | Associated Issues |
|---|---|---|---|---|---|---|
| REQ-0001 | Public Portfolio Presentation | Active | Functional | Baseline / Phase 3B | `app/page.tsx`, `app/project/[id]/page.tsx`, `components/*` | ISS-0013, ISS-0015, ISS-0019, ISS-0026 |
| REQ-0002 | Project CMS Management | Active | Functional | Baseline / Phase 3B | `app/studio/page.tsx`, `components/ProjectForm.tsx`, `app/api/[[...slugs]]/app.ts` | ISS-0005, ISS-0006, ISS-0008, ISS-0018, ISS-0021, ISS-0024, ISS-0025 |
| REQ-0003 | Admin Authentication & Guard | Active | Security | Baseline / Phase 3A–3B | `app/studio/page.tsx`, `hooks/useAuthGuard.ts`, `lib/Zustand/auth.ts`, `app/api/[[...slugs]]/app.ts` | ISS-0001, ISS-0002, ISS-0014, ISS-0016, ISS-0017 |
| REQ-0004 | Cloudflare R2 Media Management | Active | Storage | Baseline / Phase 3A–3B | `lib/r2.ts`, `lib/r2-helpers.ts`, `components/ImageForm.tsx`, `app/api/[[...slugs]]/app.ts` | ISS-0001, ISS-0004, ISS-0007, ISS-0022, ISS-0024 |
| REQ-0005 | Email Notifications & Auth Dispatch | Active | Integration | Baseline / Phase 3A | `lib/reSend.ts`, `app/api/[[...slugs]]/app.ts`, `lib/Zod/Contact.ts` | ISS-0003, ISS-0020, ISS-0026 |
| REQ-0006 | Build & Static Analysis Integrity | Active | Quality | Baseline / Phase 3A | `package.json`, `prisma.config.ts`, `eslint.config.mjs`, `app/layout.tsx` | ISS-0009, ISS-0010, ISS-0011, ISS-0023 |
| REQ-0007 | Automated Testing & Regression Guard | Active | Quality | Phase 1C / Phase 3C | `test/`, `package.json` | ISS-0012 |
| REQ-0008 | Studio Workspace Shell, Session Controls & Project Search/Filter | Verified | Studio Enhancement (Chat) | Phase 4 | `app/studio/page.tsx`, `app/api/[[...slugs]]/app.ts`, `lib/studio-helpers.ts` | ISS-0017, ISS-0018, ISS-0025 |
| REQ-0009 | Project Publishing Controls (Draft/Published, Featured Pinning, Ordering & Duplicate) | Verified | Studio Enhancement (Chat) | Phase 4 | `prisma/schema.prisma`, `app/api/[[...slugs]]/app.ts`, `app/studio/page.tsx`, `components/ProjectForm.tsx` | — |
| REQ-0010 | Rich Markdown Authoring (`README.md` Live Split Preview, Toolbar & Unsaved-Changes Guard) | Verified | Studio Enhancement (Chat) | Phase 5 | `components/ProjectForm.tsx`, `components/ProjectMDXViewer.tsx` | ISS-0025 |
| REQ-0011 | Enhanced Studio Media Manager (Reordering, Cover Image, Alt/Caption & Markdown Embed Copy) | Verified | Studio Enhancement (Chat) | Phase 5 | `prisma/schema.prisma`, `components/ImageForm.tsx`, `app/api/[[...slugs]]/app.ts` | ISS-0022, ISS-0024 |
| REQ-0012 | Enhanced Studio Video Link Authoring (Inline Edit, Reordering & Provider Badges) | Verified | Studio Enhancement (Chat) | Phase 5 | `components/videoLink.tsx`, `components/ProjectForm.tsx` | ISS-0021 |
| REQ-0013 | Live End-to-End Email OTP & Studio CRUD Verification Gate | Verified | Verification (Chat) | Phase 3C | `/studio`, `/api/auth/session/*`, `/api/project/*`, `/api/file/*` | ISS-0016, ISS-0017, ISS-0020 |
| REQ-0014 | Quick-View Video Playback Support (Inline/Modal Video Preview) | Verified | Future Enhancement (Chat) | Phase 7 (`0.3.0-rc.1`) | `lib/video-embed.ts`, `components/VideoQuickViewModal.tsx`, `ProjectShowcase.tsx`, `ProjectListing.tsx`, `app/page.tsx`, `videoLink.tsx` | — |
| REQ-0015 | Existing Outdated Portfolio Content (Acknowledged Non-Defect) | Accepted Boundary | Content / Scope (Chat) | N/A | Portfolio database content | — |
| REQ-0016 | One-Click "Import from GitHub" in Studio (Auto-Fill README, Title, Links & Tags) | Verified | Studio Enhancement (Chat) | Phase 5 | `lib/server/githubImport.ts`, `app/api/[[...slugs]]/app.ts`, `components/ProjectForm.tsx` | — |
| REQ-0017 | Populate 5 User-Provided GitHub Projects into Portfolio (via READMEs) | Verified | Content Population (Chat) | Completed (`2026-12-08`) | PostgreSQL DB (6 published projects: 4 imported + existing `Pinora` & `2D LiDAR Prototype`) | — |

---

## Detailed Requirements

### Core Baseline Requirements (`REQ-0001`–`REQ-0007`)

#### REQ-0001: Public Portfolio Presentation
- Homepage (`/`) displays profile info, embedded/robotics focus, resume/GitHub links, `SkillsPanel` JSON view, Contact modal, and live published project listings.
- Project showcase (`/project/[id]`) renders media gallery, metadata telemetry, working external "Live Deploy" and "Source Code" links (`ISS-0019`), external video demonstration links, and Markdown README (`ProjectMarkdownViewer`).
- Responsive layout supporting dark/light mode toggle (`d` hotkey).

#### REQ-0002: Project CMS Management
- `/studio` allows authenticated administrators to list, create, edit, and safely delete projects (with confirmation dialog, `ISS-0025`).
- Forms validate titles, Markdown descriptions, deduplicated tags, image lists, video links with unique IDs (`ISS-0021`), and optional live/GitHub URLs without wiping user work on errors (`ISS-0018`).

#### REQ-0003: Admin Authentication & Guard
- Administrative UI and mutating endpoints (`/api/project/*`, `/api/file/*`, `/api/auth/session/logout`) enforce valid, unexpired, verified Bearer tokens (`isCodeUsed === true`).
- Email OTP flow uses CSPRNG 6-digit codes, short OTP expiry (10–15 minutes), prior-code invalidation, request cooldown/rate-limiting, and validation brute-force lockout (`ISS-0016`).
- Client session hydration properly validates dates and checks server validity without console token leaks (`ISS-0017`).

#### REQ-0004: Cloudflare R2 Media Management
- Project images upload to Cloudflare R2 with validated MIME types (JPEG, PNG, WebP, GIF, AVIF), 10MB max size, and strictly sanitized object keys (`ISS-0024`).
- Deletion cleanly removes R2 objects and DB records without leaving orphans or zombie UI cards (`ISS-0007`, `ISS-0022`).

#### REQ-0005: Email Notifications & Auth Dispatch
- Resend email dispatch inspects `{ data, error }` responses so API errors are accurately detected (`ISS-0020`).
- Contact form enforces payload size limits and per-IP rate limiting (`ISS-0020`) and avoids logging visitor PII (`ISS-0026`).

#### REQ-0006: Build & Static Analysis Integrity
- `package.json` explicitly declares all direct imports (`zod`, `dotenv`) and omits dead unused dependencies (`ISS-0023`).
- `bun run typecheck`, `bun run lint`, and `bun run build` succeed cleanly with zero errors.

#### REQ-0007: Automated Testing & Regression Guard
- Bun automated test suite under `test/` verifies auth guards, rate limits, Zod schemas, R2 key helpers, session logic, and regression fixes with isolated logs under `test/logs/`.

---

### Chat-Supplied & Studio Upgrade Requirements (`REQ-0008`–`REQ-0015`)

#### REQ-0008: Studio Workspace Shell, Session Controls & Project Search/Filter *(Phase 4)*
- Replace placeholder `"Password"` tab with a cohesive Studio workspace header and navigation (Projects overview, quick link to public site, session expiry badge, and **Sign Out** button calling server revocation).
- Add Studio overview stats (total projects, published vs. draft count, total images, total videos).
- Add instant client-side search (by title/tag), status filter (All / Published / Draft), and sort controls (Recently Updated, Newest, Title A–Z, Manual Order), displaying rich metadata badges (image count, video count, tags, last updated) on each Studio row.

#### REQ-0009: Project Publishing Controls — Draft/Published, Featured Pinning, Ordering & Duplicate *(Phase 4)*
- Extend Prisma `project` model with backward-compatible fields: `status` (`published` | `draft`, defaulting to `published` for existing projects), `featured` (`Boolean`, default `false`), and `sortOrder` (`Int`, default `0`).
- Public `GET /api/project/ShowCase` returns only `published` projects ordered by `featured DESC, sortOrder ASC, updatedAt DESC`; authenticated Studio endpoint (`GET /api/project/studio`) returns all projects (drafts + published) with counts and metadata.
- Allow one-click Publish/Unpublish toggle, Featured star toggle, and "Duplicate Project" action in Studio so hardware/robotics write-ups can be drafted incrementally while gathering photos and videos.

#### REQ-0010: Rich Markdown Authoring (`README.md` Live Split Preview, Toolbar & Unsaved-Changes Guard) *(Phase 5)*
- Upgrade `ProjectForm` description editor into a `README.md` authoring panel with **Write / Preview / Split** tabs powered by `ProjectMarkdownViewer`.
- Provide lightweight Markdown toolbar actions (Heading, Bold, Italic, Code Block, Link, Checklist, Table), live word/character counter, and an unsaved-changes confirmation guard + `localStorage` draft auto-backup so long write-ups are never lost.

#### REQ-0011: Enhanced Studio Media Manager *(Phase 5)*
- Add `sortOrder` (`Int`, default `0`) on Prisma `file` model so image ordering persists from Studio to `/project/[id]`, with the first image clearly labeled **Cover**.
- Allow reordering images (move left/right or set as cover), editing `alt` text and `caption` inline per image (persisted via `ISS-0024`), and one-click **"Copy Markdown"** (`![alt](remoteUrl)`) to drop uploaded photos straight into the README.

#### REQ-0012: Enhanced Studio Video Link Authoring *(Phase 5)*
- Allow inline editing of existing video links (URL + capture label), reordering, clickable "Test Link" external preview, and automatic provider detection badge (YouTube, Vimeo, Loom, Direct Video, External Link).

#### REQ-0013: Live End-to-End Email OTP & Studio CRUD Verification Gate *(Phase 3C — Chat Input)*
- User explicitly requested: *"Anytime you want to do the actual code verification, tell me so I can pull up my email and give you the code."*
- During Phase 3C (after Phase 3A/3B fixes and automated tests pass), pause and notify the user before triggering a live login code email, accept the user-provided 6-digit code, and verify real login, reload persistence, Studio create/edit/delete, R2 upload/delete, and sign-out end-to-end.

#### REQ-0014: Quick-View Video Playback Support *(Deferred — Chat Input)*
- User explicitly stated: *"I do have video support. That's pretty simple, and I don't currently have video support for quick viewing yet. We can decide to do that later on."*
- Tracked as **Deferred / Optional Future Phase** (e.g., modal/inline embedded player for YouTube/Vimeo/MP4 video links in `ProjectShowcase` and optional quick-view trigger on cards). Will not be implemented unless/until the user elects to schedule it.

#### REQ-0015: Existing Outdated Portfolio Content *(Accepted Scope Boundary — Chat Input)*
- User acknowledged that some existing portfolio projects are outdated because capturing photos and videos takes time. Explicitly recorded as an accepted non-defect (`DEC-0008`), reinforcing the value of `REQ-0009` (Draft/Published workflow) for incremental updates.

#### REQ-0016: One-Click "Import from GitHub" in Studio *(Phase 5 — Inspired by Chat Workflow)*
- User noted that project documentation already lives in each GitHub repository's `README.md`, making it fast to copy/paste.
- Add an authenticated Studio endpoint (`POST /api/github/import`) and button in `ProjectForm`: paste any public GitHub repository URL (`https://github.com/<owner>/<repo>`) to automatically pull its `README.md`, repository name/title, homepage deploy URL, GitHub URL, and topics/primary languages as suggested tags!

#### REQ-0017: Populate 5 User-Provided GitHub Projects *(Queued for Later Authorized Content Pass)*
User uploaded screenshots of 5 public repositories to fill in later using their `README.md` documentation:
1. `https://github.com/Adeun-Ilemobola/Hex-management` (Live deploy: `https://hex-management.vercel.app`) — Next.js 16 + Bun + Prisma + TypeScript
2. `https://github.com/Adeun-Ilemobola/pinora_studio` — Pinora Studio (Tauri, Rust, React, TypeScript desktop workspace for Rust-based ESP32 projects)
3. `https://github.com/Adeun-Ilemobola/pinora_cli` — Pinora CLI (Rust CLI managing firmware, shared Rust protocol, and desktop projects)
4. `https://github.com/Adeun-Ilemobola/Pinora_Templat` — PINORA v0.8.0-alpha (Maintainer-developed ESP32 control workspace; Rust, TypeScript, ESP-IDF, Tauri)
5. `https://github.com/Adeun-Ilemobola/pi5-project-template` — Raspberry Pi 5 CustomTkinter Hardware Template (Python desktop + embedded hardware-control template)
