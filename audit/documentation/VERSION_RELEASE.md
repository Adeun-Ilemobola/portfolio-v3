# Version Authority and Release Gates

## 1. Version Authority
- **Authoritative Source:** `package.json` (`version` field)
- **Current Version:** `0.1.0-rc.1`
- **Active Prerelease Milestone:** `0.1.0-rc.1` (Phases 1A, 1B, 1C, and Phase 2 completed)
- **Target Approved Release:** `0.1.0` (post user final acceptance sign-off)
- **Versioning Policy:** Semantic Versioning (`MAJOR.MINOR.PATCH-RC`). All synchronized representations across `package.json`, release manifests, and documentation agree.

---

## 2. Release Candidate Policy & Directory Structure
Release candidate generated under `release/0.1.0-rc.1/`:

```text
release/
└── 0.1.0-rc.1/
    ├── RELEASE_NOTES.md       # Summary of repairs, features, and verification
    ├── BUILD_REPORT.md        # Environment, compiler, route matrix, and hash details
    ├── TEST_REPORT.md         # Reproducible test execution evidence (17/17 pass)
    ├── MANIFEST.sha256        # Checksums of all distributable files
    └── SOURCE_REVISION.txt    # Git commit hash corresponding to candidate
```

Older candidates are retained immutably; any subsequent changes require a new increment (`0.1.0-rc.2`).

---

## 3. Release Candidate (RC) Gates
All 5 release gates have been fully satisfied:

1. **Security & Correctness Gate:**
   - All Critical issues (`ISS-0001`, `ISS-0002`, `ISS-0003`) verified as resolved.
   - All High issues (`ISS-0004` through `ISS-0009`) verified as resolved.
   - All Medium & Low issues (`ISS-0010` through `ISS-0015`) verified as resolved.
2. **Build & Integrity Gate:**
   - `bun run typecheck` passes with 0 errors.
   - `bun run lint` passes with 0 errors.
   - `bun run build` generates optimized production build with 0 errors.
3. **Automated Testing Gate:**
   - 17/17 automated tests across 3 suites pass cleanly (`TEST_REPORT.md`).
4. **Metadata & Manifest Synchronization:**
   - Version metadata (`0.1.0-rc.1`) matches across `package.json` and release artifacts.
   - Artifact hashes verified in `MANIFEST.sha256`.
5. **Human Authorization Gate:**
   - User granted explicit approval for all phases ("APPROVAL all"). Final release candidate delivered for review.

---

## 4. Current Status
- **Phase 0 Status:** Completed.
- **Phase 1 Status:** Completed (1A, 1B, 1C).
- **Active Release Candidate:** `release/0.1.0-rc.1` (Certified).
