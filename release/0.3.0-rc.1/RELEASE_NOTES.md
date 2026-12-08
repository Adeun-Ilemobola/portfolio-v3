# Release Notes — `portfolio-v3` `0.3.0-rc.1`

- **Release Candidate Version:** `0.3.0-rc.1`
- **Build Date:** 2026-12-08
- **Previous Immutable Candidates:** `release/0.1.0-rc.1/` (`21d3340`), `release/0.2.0-rc.1/` (`36ce356`)
- **Status:** **Certified Release Candidate**

---

## Highlights

### 1. Quick-View Video System (`REQ-0014` — Phase 7)
- **Safe Embed Resolver ([lib/video-embed.ts](../../lib/video-embed.ts)):**
  - Supports **YouTube** (`watch`, `youtu.be`, `shorts`, `live`, `embed` + start timestamps) via privacy-enhanced `youtube-nocookie.com` embeds.
  - Supports **Vimeo** (including unlisted hashes), **Loom**, **Google Drive** (`/file/d/<id>/preview`), and **Direct HTML5 Videos** (`.mp4`, `.webm`, `.mov`, `.m4v`, `.ogg`).
  - Blocks unsafe schemes (`javascript:`, `data:`) and provides a clean fallback card for non-embeddable external hosts.
- **Reusable Glassmorphic Quick-View Modal ([components/VideoQuickViewModal.tsx](../../components/VideoQuickViewModal.tsx)):**
  - 16:9 responsive player stage with provider badge, clip counter, "Open Original" external link, multi-clip playlist switcher, and `ArrowLeft`/`ArrowRight` keyboard navigation.
- **Integrated Across All 3 Surfaces:**
  - **Public Project Showcase (`/project/[id]`):** Top toolbar **Quick Watch** button + clickable `video_logs` rows opening the modal directly at the selected clip, with external link icons preserved.
  - **Homepage Directory (`/`):** Lightweight `videos` returned in `GET /api/project/ShowCase` with a subtle **Watch** pill on project rows that have demo clips.
  - **Studio CMS (`/studio`):** **Quick preview** button on every video link card to verify embeds right inside the editor.

### 2. Portfolio Content Imported (`REQ-0017`)
- Imported 4 new published projects from GitHub READMEs into PostgreSQL (preserving existing `Pinora` linked to `Pinora_Templat` and `2D LiDAR Prototype` without duplication):
  1. **Hex Management** (`https://hex-management.vercel.app/` · 17,899-char README)
  2. **Pinora Studio** (6,269-char README)
  3. **Pinora CLI** (3,796-char README)
  4. **Raspberry Pi 5 CustomTkinter Hardware Template** (9,230-char README)

---

## Verification Summary
- `bun run typecheck`: **0 errors**
- `bun run lint`: **0 errors** (3 pre-existing `<img>` warnings)
- `bun run test`: **52/52 tests passed** (267 assertions across 7 suites)
- `bun run build`: **Exit 0** (Next.js 16.1.7 webpack + Prisma 7.10.1)
