# System Architecture

## Overview
`portfolio-v3` is a modern full-stack developer portfolio and project management system. It combines a public-facing showcase with an integrated CMS ("Studio") for authoring projects, managing media assets, and receiving visitor contact inquiries.

```mermaid
graph TD
    Client["Client Browser (Next.js 16 App Router)"]
    subgraph Frontend["Frontend Layer (React 19 / Tailwind v4)"]
        Home["/ (Portfolio & About Me)"]
        Showcase["/project/[id] (Project Showcase)"]
        Studio["/studio (CMS Management & Auth Dialog)"]
        EdenClient["Eden Treaty Client (@elysiajs/eden)"]
    end
    
    subgraph Backend["Backend API (Next.js Route Handler)"]
        CatchAll["/api/[[...slugs]] (Elysia App)"]
        AuthRouter["Auth Router (/api/auth)"]
        ProjectRouter["Project Router (/api/project)"]
        FileRouter["File Router (/api/file)"]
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
    Home --> EdenClient
    Showcase --> EdenClient
    Studio --> EdenClient
    EdenClient --> CatchAll
    CatchAll --> AuthRouter
    CatchAll --> ProjectRouter
    CatchAll --> FileRouter
    CatchAll --> ContactRouter
    AuthRouter --> Postgres
    AuthRouter --> Resend
    ProjectRouter --> Postgres
    ProjectRouter --> R2
    FileRouter --> Postgres
    FileRouter --> R2
    ContactRouter --> Resend
```

## Module Responsibilities

### 1. Presentation Layer (`app/`, `components/`)
- `app/layout.tsx`: Root HTML layout, font definitions, global theme provider (`next-themes`), toaster (`sonner`), and ambient particle background (`StarfieldBackground`).
- `app/page.tsx`: Public landing page featuring personal profile, hardware/embedded systems background, `SkillsPanel` (rendered as structured JSON metaphor), and `ProjectListing`.
- `app/project/[id]/page.tsx` & `components/ProjectShowcase.tsx`: Deep project inspector featuring media viewports, thumbnail docks, runtime telemetry cards, video logs, and a full-canvas Markdown README renderer (`components/ProjectMDXViewer.tsx`).
- `app/studio/page.tsx`: CMS administration panel protected by `useAuthGuard`. Handles project creation, updates, and deletion.
- `components/ui/*`: Primitive UI design system elements built on `@base-ui/react`, Tailwind CSS v4, and Lucide/Tabler icons.

### 2. Client State & Communication (`lib/`, `hooks/`)
- `lib/eden.ts`: Instantiates the Eden Treaty client to communicate with the Elysia API.
- `lib/Zustand/auth.ts`: Zustand store managing auth session tokens, expiration timestamps, local storage caching, and status notifications.
- `hooks/useAuthGuard.ts`: React hook that verifies active credentials and toggles the `AuthPopup` dialog when unauthenticated.
- `lib/r2-helpers.ts`: Client/shared utilities for client-side file creation, image validation, key generation, and single file upload/delete triggers.

### 3. Backend & API Services (`app/api/[[...slugs]]/`, `lib/server/`)
- `app/api/[[...slugs]]/route.ts`: Core Elysia application mounted as Next.js GET, POST, PUT, PATCH, DELETE route handlers.
  - `/api/auth`: Handles login code generation, email dispatch via Resend, and verification.
  - `/api/project`: Provides endpoints for project querying (`/:id`, `/ShowCase`), creation (`/create`), editing (`/update/:id`), and removal (`/remove/:id`).
  - `/api/file`: Direct file upload and deletion endpoints interfacing with Cloudflare R2.
  - `/api/contact`: Form submission handling with email notifications.
- `lib/server/prisma.ts`: Prisma Client singleton initialized with `@prisma/adapter-pg` connecting to PostgreSQL via `DATABASE_URL`.
- `lib/r2.ts`: Factory for `@aws-sdk/client-s3` configured for Cloudflare R2 endpoints.
- `lib/reSend.ts`: Resend client wrapper and HTML email templates for contact forms and login codes.

### 4. Data Models (`prisma/schema.prisma`)
- `project`: Project title, description (Markdown), tags (`String[]`), demo URL, GitHub URL, timestamps.
- `file`: Media attachment metadata including `name`, `kind` (`image`, `video`, `audio`, `document`, `other`), `mimeType`, `size`, `remoteUrl`, `cloudKey`, `alt`, `caption`, and foreign key `projectId`.
- `videoLink`: External video demonstration URLs, capture titles, and `projectId`.
- `authSessionSchema`: UUID `token`, `expire` (`DateTime`), `loginCode` (`String`), `isCodeUsed` (`Boolean`).
- `skill`: Modular skill records with optional descriptions.

## Trust Boundaries & Security Architecture (Observed vs Target)

### Observed Architecture (Current Phase 0 State)
- **Vulnerability:** Elysia project mutation routes (`/create`, `/update/:id`, `/remove/:id`, `/file/upload`, `/file/delete`) are unauthenticated.
- **Vulnerability:** `GET /api/auth/session` returns the newest database session token to any caller without credential verification.
- **Vulnerability:** Synchronous Resend API key creation occurs at module import time in `lib/reSend.ts`.

### Target Architecture (Post-Remediation)
- **Auth Guard Middleware:** Elysia plugin intercepting all `/api/project/*` (mutations) and `/api/file/*` requests, requiring a valid Bearer token matching an unexpired `authSessionSchema` entry.
- **Secure Token Verification:** Replace unauthenticated `GET /api/auth/session` with a token-validated session check endpoint.
- **Transaction Safety:** Wrap multi-entity mutations (project, files, video links) in Prisma interactive transactions with awaited asynchronous R2 deletions.
