# Test & Verification Report — `portfolio-v3` `0.2.0-rc.1`

- **Version:** `0.2.0-rc.1`
- **Date:** 2026-12-08

## 1. Automated Test Suite (`bun run test`)
- **Result:** **48/48 PASSED** (240 assertions across 6 suites, exit code 0)
  1. `test/phase1a-auth.test.ts` — 7 passed
  2. `test/phase1b-data-integrity.test.ts` — 6 passed
  3. `test/phase1c-verification.test.ts` — 4 passed
  4. `test/phase3a-backend-hardening.test.ts` — 13 passed
  5. `test/phase3b-client-fixes.test.ts` — 10 passed
  6. `test/phase4-5-studio-upgrades.test.ts` — 8 passed

## 2. Static Analysis & Compilation
- `bun run typecheck` (`tsc --noEmit`): **PASSED** (0 errors)
- `bun run lint` (`eslint`): **PASSED** (0 errors, 3 pre-existing `<img>` warnings)
- `bun run build`: **PASSED** (exit code 0)

## 3. Live End-to-End Verification (`test/logs/phase3c-live-e2e.log`)
- **Result:** **16/16 PASSED** against live `next start` + PostgreSQL + Cloudflare R2 + Resend Email OTP + GitHub API:
  - Live email OTP dispatch (`POST /api/auth/session/request`) & validation (`200`) + single-use replay rejection (`401`)
  - Live session check (`GET /api/auth/session`, `200`) & authenticated Studio listing (`GET /api/project/studio`, `200`; unauth `401`)
  - Path traversal upload rejection (`400`) & live R2 PNG upload (`200`)
  - Draft project creation (`200`) + public Draft isolation (`ShowCase` hides draft; unauth `/project/:id` returns `404`; admin returns `200` with clean DB UUID & persisted `alt`/`caption`)
  - Project update (`200`), metadata patch (`200`), duplicate as draft (`200`), live GitHub README import (`Pinora Studio`, 6,269 chars, `200`)
  - Clean deletion of both temporary test projects + R2 purge (DB restored cleanly to initial 2 projects)
  - Live server-side logout (`POST /api/auth/session/logout`, `200`) + immediate `401` on revoked Bearer token
