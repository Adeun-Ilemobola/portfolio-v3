# Version Authority and Release Gates

- **Last Updated:** 2026-12-08 (Phase 7 — `0.3.0-rc.1` Certified & Pushed)

## 1. Version Authority
- **Authoritative Source:** `package.json` (`version` field)
- **Current Source Version:** `0.3.0-rc.1`
- **Active Certified Release Candidate:** `release/0.3.0-rc.1/` (Certified 2026-12-08 — Quick-View Video + GitHub Projects Import)
- **Prior Immutable Candidates:** `release/0.1.0-rc.1/` (`21d3340`), `release/0.2.0-rc.1/` (`36ce356`)
- **Target Approved Release:** `0.2.0` (post operator acceptance & commit/deploy authorization)
- **Versioning Policy:** Semantic Versioning (`MAJOR.MINOR.PATCH-rc.N`).

---

## 2. Release Candidate Directory Layout
```text
release/
├── 0.1.0-rc.1/                # Retained immutable baseline RC (2026-11-01, commit 21d3340)
└── 0.2.0-rc.1/                # Certified Studio Upgrade & Hardening RC (2026-12-08)
    ├── RELEASE_NOTES.md
    ├── BUILD_REPORT.md
    ├── TEST_REPORT.md
    ├── SOURCE_REVISION.txt
    └── MANIFEST.sha256
```

---

## 3. Release Candidate Gates for `0.2.0-rc.1` — All 5 Satisfied
1. **Security & Correctness Gate:** All 26 issues (`ISS-0001`–`ISS-0026`: 3 Critical, 11 High, 10 Medium, 2 Low) **Verified** (0 Open).
2. **Build & Static Analysis Gate:** `bun run typecheck` (0 errors), `bun run lint` (0 errors, 3 pre-existing `<img>` warnings), `bun run build` (exit 0).
3. **Automated & Live Verification Gate:** **48/48 automated tests passed** (240 assertions across 6 suites) + **16/16 live E2E checks passed** against local production server, PostgreSQL, Cloudflare R2, Resend email OTP, and GitHub API (`test/logs/phase3c-live-e2e.log`, `test/logs/phase6-rc-0.2.0-rc.1.log`).
4. **Metadata & Manifest Synchronization:** `package.json` (`0.2.0-rc.1`), `SOURCE_REVISION.txt`, and `MANIFEST.sha256` synchronized and verified.
5. **Human Authorization Gate:** User granted standing authorization for Phases 3C–6 and supplied live OTP code `206693`. **Awaiting separate operator authorization before git commit/tag/push or production deployment.**
