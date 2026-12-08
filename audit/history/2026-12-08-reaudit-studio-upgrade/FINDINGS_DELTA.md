# Findings & Requirements Delta — 2026-12-08 (`reaudit-studio-upgrade`)

Comparison baseline: **2026-11-01** (`21d3340`, `0.1.0-rc.1`) → **2026-12-08** (`21d3340`, Phase 0 Delta Re-Audit & Studio Upgrade Planning).

---

## 1. Issue Delta Summary

| Metric | Prior (2026-11-01) | Current (2026-12-08) | Delta |
|---|---:|---:|---:|
| Open — Critical | 0 | 0 | 0 |
| Open — High | 0 | 5 | +5 |
| Open — Medium | 0 | 5 | +5 |
| Open — Low | 0 | 1 | +1 |
| Resolved (Prior Fixes Intact, Awaiting Fresh Re-Verification) | 15 | 15 | 0 |
| Verified / Closed | 0 | 0 | 0 |
| **Total Tracked Issues** | **15** | **26** | **+11** |

---

## 2. Newly Identified Issues (`ISS-0016`–`ISS-0026`)

| ID | Severity | Category | Title | Assigned Phase |
|---|---|---|---|---|
| **ISS-0016** | High | security | Unbounded OTP Request Flooding, Missing Brute-Force Rate Limiting, Weak RNG, and 24-Hour OTP Lifetime | Phase 3A |
| **ISS-0017** | High | correctness | Client Session Expiry Check Broken (`parseISO(Date.toString())`) and Hydration False-Negative | Phase 3B |
| **ISS-0018** | High | correctness | Broken Studio State Lifecycle (Accidental `z` Mock-Data Wipe, Silent Error Handling, Stale List & `projectId` Leak) | Phase 3B |
| **ISS-0019** | High | correctness | Broken Public Project Action Buttons ("Live Deploy" and "Source Code" Non-Functional) | Phase 3B |
| **ISS-0020** | High | reliability | Silent Resend Email Failure Detection Bug and Unprotected Contact Form Endpoint | Phase 3A |
| **ISS-0021** | Medium | correctness | VideoLinkForm Generates Empty IDs (`""`), Breaking Multi-Video Deletion and React Keys | Phase 3B |
| **ISS-0022** | Medium | correctness | ImageForm Upload Status Ordering, Stuck Failed Cards, Off-Card Badges, and Object URL Leaks | Phase 3B |
| **ISS-0023** | Medium | build | Undeclared Direct Dependencies (`zod`, `dotenv`) and Unused Production Dependencies in `package.json` | Phase 3A |
| **ISS-0024** | Medium | security | Unsanitized R2 Object Key Path Component, Non-Transactional Multi-Entity Writes, and Dropped File Metadata (`alt`/`caption`) | Phase 3A |
| **ISS-0025** | Medium | usability | Studio Missing Delete Confirmation, Dead "Password" Tab, AuthPopup UX Dead-Ends, and Hidden Description Validation Error | Phase 3B |
| **ISS-0026** | Low | maintainability | Verbose PII Server Logging, Duplicate Skill Entry, and Non-Functional Contact Copy Button | Phase 3B |

---

## 3. Prior Issues Reconciled (`ISS-0001`–`ISS-0015`)

- **Unchanged (15 issues):** `ISS-0001` through `ISS-0015` remain `Resolved` in HEAD (`21d3340`) with code fixes intact.
- **Verification Note:** Automated test/lint/build re-execution was blocked today solely by missing `node_modules/` in the working directory; all 15 fixes will be re-verified alongside new regression tests in **Phase 3C** (including live email-OTP end-to-end verification for `ISS-0001`, `ISS-0002`, `ISS-0003`, `ISS-0014`, `ISS-0016`, `ISS-0017`, `ISS-0020`).

---

## 4. Newly Captured Requirements & Chat Inputs (`REQ-0008`–`REQ-0015`)

| ID | Source | Status | Summary | Target Phase |
|---|---|---|---|---|
| **REQ-0008** | Chat ("helpful studio features") | Planned | Studio workspace shell, session status/Sign Out, dashboard stats, search/filter/sort | Phase 4 |
| **REQ-0009** | Chat (studio + time needed for media) | Planned | Project Draft/Published workflow, Featured pinning, custom sortOrder, duplicate project | Phase 4 |
| **REQ-0010** | Chat ("helpful studio features") | Planned | Live Markdown Write/Preview/Split editor (`README.md`), toolbar, unsaved-changes guard & local draft recovery | Phase 5 |
| **REQ-0011** | Chat ("helpful studio features") | Planned | Enhanced Media Manager: image reordering, cover selection, `alt`/`caption` editing, one-click Markdown embed copy | Phase 5 |
| **REQ-0012** | Chat ("simple video support" + studio) | Planned | Inline video link editing, ordering, and provider badges in Studio | Phase 5 |
| **REQ-0013** | Chat ("tell me so I can pull up my email and give you the code") | Planned | Operator-in-the-loop live email OTP & Studio CRUD end-to-end verification gate | Phase 3C |
| **REQ-0014** | Chat ("don't have video support for quick viewing yet; decide later") | Deferred | Quick-view video player/modal in Showcase & listings (explicitly deferred pending future user decision) | Future / Unscheduled |
| **REQ-0015** | Chat ("some of my projects are outdated, it is what it is") | Accepted Boundary | Outdated portfolio project content acknowledged as non-defect (informs Draft workflow in `REQ-0009`) | N/A |

---

## 5. Living Documentation Drift Fixed During Sync
- Fixed corrupted/duplicated `## Phase 2` section in `audit/documentation/PHASE_PLAN.md`.
- Updated `DEC-0004`, `DEC-0005`, `DEC-0006` in `DECISIONS.md` from `Proposed` to `Implemented (0.1.0-rc.1)` and added `DEC-0007` through `DEC-0010`.
- Updated `REQ-0007` status in `REQUIREMENTS.md` from `Planned` to `Active (Implemented in 0.1.0-rc.1; expanding in Phase 3C)`.
- Added missing `audit/history/` directory required by Framework v3.0.
