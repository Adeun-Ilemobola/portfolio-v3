# System Architecture

- **Last Updated:** 2026-12-08 (`2026-12-08-reaudit-studio-upgrade`)

## Overview
`portfolio-v3` is a full-stack developer portfolio and project CMS built on Next.js 16 (App Router), React 19, Tailwind CSS v4, Elysia (`@elysiajs/eden`), Prisma 7 (PostgreSQL via `@prisma/adapter-pg`), Cloudflare R2 (`@aws-sdk/client-s3`), and Resend.

```mermaid
graph TD
    Client["Client Browser (Next.js 16 App Router)"]
    subgraph Frontend["Frontend Layer (React 19 / Tailwind v4)"]
        Home["/ (Portfolio, Skills JSON, Contact Modal)"]
        Showcase["/project/[id] (Project Showcase & README Viewer)"]
        Studio["/studio (Admin CMS & Email-OTP Auth Dialog)"]
        AuthStore["Zustand Auth Store (lib/Zustand/auth.ts)"]
        EdenClient["Eden Treaty Client (lib/eden.ts + Bearer Header)"]
    end

    subgraph Backend["Backend API (app/api/[[...slugs]]/app.ts)"]
        CatchAll["Next.js Route Handler (route.ts -> app.handle)"]
        AuthGuard["requireAuth Middleware (Bearer + Expiry)"]
        AuthRouter["Auth Router (/api/auth/session/*)"]
        ProjectRouter["Project Router (/api/project/*)"]
        FileRouter["File Router (/api/file/*)"]
        ContactRouter["Contact Endpoint (/api/contact)"]
    end

    subgraph Storage["Data & Cloud Services"]
        Postgres[("PostgreSQL Database (Prisma 7)")]
        R2[("Cloudflare R2 (S3-Compatible Storage)")]
        Resend["Resend Email API"]
    end

    Client --> Home
    Client --> Showcase
    Client --> Studio
    Studio --> AuthStore
    Home --> EdenClient
    Showcase --> EdenClient
    Studio --> EdenClient
    EdenClient --> CatchAll
    CatchAll --> AuthRouter
    CatchAll --> AuthGuard
    AuthGuard --> ProjectRouter
    AuthGuard --> FileRouter
    CatchAll --> ContactRouter
    AuthRouter --> Postgres
    AuthRouter --> Resend
    ProjectRouter --> Postgres
    ProjectRouter --> R2
    FileRouter --> Postgres
    FileRouter --> R2
    ContactRouter --> Resend
```

---

## Module Responsibilities

### 1. Presentation Layer (`app/`, `components/`)
- `app/layout.tsx`: Root HTML layout, offline-safe system font stack, `ThemeProvider` (`d` hotkey), `Toaster` (`sonner`), and `StarfieldBackground`.
- `app/page.tsx`: Public landing page (embedded/robotics bio, resume/GitHub links, `SkillsPanel`, `ProjectListing`, `ContactPopup`).
- `app/project/[id]/page.tsx` & `components/ProjectShowcase.tsx`: Project detail showcase with image gallery viewport, telemetry card, external video link list, and `ProjectMarkdownViewer` (`react-markdown` + `remark-gfm`). *(Note: `ISS-0019` tracks currently unwired Live Deploy / Source Code buttons.)*
- `app/studio/page.tsx`: Authenticated CMS panel (`useAuthGuard`, `AuthPopup`, `ProjectListing` in edit mode, `ProjectForm`).
- `components/ProjectForm.tsx`, `ImageForm.tsx`, `videoLink.tsx`, `Tagform.tsx`: Authoring sub-forms for metadata, R2 image upload/removal, external video links, and tags.

### 2. Client State & API Client (`lib/`, `hooks/`)
- `lib/eden.ts`: Dynamic-origin Eden Treaty client attaching `Authorization: Bearer <token>` from `localStorage("auth")`.
- `lib/Zustand/auth.ts` & `hooks/useAuthGuard.ts`: Client auth session cache, OTP request/validate actions, and Studio popup guard. *(Note: `ISS-0017` tracks broken `parseISO(Date.toString())` expiry and hydration bug.)*
- `lib/r2-helpers.ts`: Image MIME/size validation, R2 object key construction, and Eden upload/delete helpers.
- `lib/Zod/*.ts`: Runtime Zod schemas (`project.ts`, `file.ts`, `auth.ts`, `Contact.ts`).

### 3. Backend API & Cloud Clients (`app/api/[[...slugs]]/`, `lib/server/`)
- `app/api/[[...slugs]]/app.ts` & `route.ts`: Decoupled Elysia app exported to Next.js GET/POST/PUT/PATCH/DELETE handlers.
  - Public routes: `GET /api/project/ShowCase`, `GET /api/project/:id`, `POST /api/contact`, `POST /api/auth/session/request`, `POST /api/auth/session/validate`.
  - Authenticated (`requireAuth`) routes: `POST /api/project/create`, `POST /api/project/update/:id`, `DELETE /api/project/remove/:id`, `POST /api/file/upload`, `POST /api/file/delete`, `GET /api/auth/session`.
- `lib/server/prisma.ts`: Prisma 7 singleton with `@prisma/adapter-pg`.
- `lib/r2.ts`: Lazy S3Client factory for Cloudflare R2 with sanitized env-var errors.
- `lib/reSend.ts`: Resend HTML email dispatcher for `contact` and `sendCode`.

### 4. Data Models (`prisma/schema.prisma`)
- `project`: `id`, `title`, `description`, `url?`, `githubUrl?`, `tags[]`, `files[]`, `videos[]`, timestamps. *(Planned Phase 4 additive fields: `status`, `featured`, `sortOrder`.)*
- `file`: `id`, `name`, `kind`, `mimeType`, `size`, `remoteUrl`, `cloudKey`, `alt?`, `caption?`, `projectId`, timestamps. *(Planned Phase 5 additive field: `sortOrder`.)*
- `videoLink`: `id`, `url`, `capture`, `projectId`, timestamps. *(Planned Phase 5 additive field: `sortOrder`.)*
- `authSessionSchema`: `id`, `token` (`@unique`), `expire`, `loginCode`, `isCodeUsed`, `createdAt`.
- `skill`: Existing unused table (`SkillsPanel` currently reads static `skillGroups` in `app/page.tsx`).

---

## Trust Boundaries & Current vs. Target Security Posture (2026-12-08)

### Current Observed Posture (`0.1.0-rc.1`)
- Mutation endpoints and `GET /api/auth/session` require a valid Bearer token (`ISS-0001`, `ISS-0002` resolved).
- **Remaining Gaps:**
  - `ISS-0016`: Unthrottled OTP request/validate, `Math.random()` code generation, 24h OTP TTL, `requireAuth` does not verify `isCodeUsed === true`, no server logout revocation.
  - `ISS-0020`: Resend SDK v6 `{ data, error }` ignored on send; `/api/contact` unthrottled.
  - `ISS-0024`: Unsanitized `id`/extension in R2 object key; non-transactional multi-entity DB writes.

### Target Posture (Post Phase 3A–5)
- CSPRNG 6-digit OTPs with 15-minute TTL, prior-code invalidation, sliding-window rate limits on `/auth/session/*` and `/contact`, verified `isCodeUsed === true` enforcement, and `POST /api/auth/session/logout`.
- Strict Resend error inspection, sanitized R2 keys, Prisma interactive transactions, and `alt`/`caption`/`sortOrder` persistence.
- Backward-compatible Studio CMS extensions (`draft`/`published` visibility isolation so drafts never leak on public `GET /api/project/ShowCase`).
