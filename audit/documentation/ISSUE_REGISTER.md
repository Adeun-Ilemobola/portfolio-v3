# Issue Register

This register is the single canonical index for all identified issues in the project. Issues are permanently identified by their ID (`ISS-xxxx`) and categorized by severity directory.

- **Last Updated:** 2026-12-08 (Phase 6 — `0.2.0-rc.1` Certified)

| ID | Title | Current Severity | Status | Confidence | Category | Assigned Phase | Issue File Link |
|---|---|---|---|---|---|---|---|
| ISS-0001 | Unauthenticated Project Mutation and File Management Endpoints | Critical | Verified | Confirmed | security | Phase 1A / 3C | [ISS-0001.md](../issues/critical/ISS-0001.md) |
| ISS-0002 | Insecure Session Retrieval Endpoint Exposes Active Admin Tokens | Critical | Verified | Confirmed | security | Phase 1A / 3C | [ISS-0002.md](../issues/critical/ISS-0002.md) |
| ISS-0003 | Top-Level Resend API Key Creation Side Effect on Module Import | Critical | Verified | Confirmed | security | Phase 1A / 3C | [ISS-0003.md](../issues/critical/ISS-0003.md) |
| ISS-0004 | Potential Credential Disclosure in R2 Client Error Messages | High | Verified | Confirmed | security | Phase 1B / 3C | [ISS-0004.md](../issues/high/ISS-0004.md) |
| ISS-0005 | Unhandled Asynchronous forEach Loops in Project Update Route | High | Verified | Confirmed | correctness | Phase 1B / 3C | [ISS-0005.md](../issues/high/ISS-0005.md) |
| ISS-0006 | Broken File ID Lifecycle and Unique Constraint Violation on Update | High | Verified | Confirmed | correctness | Phase 1B / 3C | [ISS-0006.md](../issues/high/ISS-0006.md) |
| ISS-0007 | ImageForm Client Skips R2 Deletion for Uploaded Files Leaving Orphans | High | Verified | Confirmed | correctness | Phase 1B / 3C | [ISS-0007.md](../issues/high/ISS-0007.md) |
| ISS-0008 | Schema Validation Failure on Empty URLs and Project Form Submission | High | Verified | Confirmed | correctness | Phase 1B / 3C | [ISS-0008.md](../issues/high/ISS-0008.md) |
| ISS-0009 | Build Failure in Prisma Generate Due to Unresolved DATABASE_URL | High | Verified | Confirmed | build | Phase 1C / 3C | [ISS-0009.md](../issues/high/ISS-0009.md) |
| ISS-0010 | ESLint Errors Blocking Static Analysis and CI Builds | Medium | Verified | Confirmed | build | Phase 1C / 3C | [ISS-0010.md](../issues/medium/ISS-0010.md) |
| ISS-0011 | Build-Time Google Fonts Network Dependency Fails in Offline Environments | Medium | Verified | Confirmed | build | Phase 1C / 3C | [ISS-0011.md](../issues/medium/ISS-0011.md) |
| ISS-0012 | Absence of Automated Test Harness and Regression Protection | Medium | Verified | Confirmed | test | Phase 1C / 3C | [ISS-0012.md](../issues/medium/ISS-0012.md) |
| ISS-0013 | Hardcoded Production Domain in Client API Treaty Initialization | Medium | Verified | Confirmed | architecture | Phase 1B / 3C | [ISS-0013.md](../issues/medium/ISS-0013.md) |
| ISS-0014 | Schema and Type Drift Between AuthSession Zod and Prisma Definitions | Medium | Verified | Confirmed | correctness | Phase 1A / 3C | [ISS-0014.md](../issues/medium/ISS-0014.md) |
| ISS-0015 | Inconsistent UI Icons, Array Index React Keys, and Unused Expressions | Low | Verified | Confirmed | maintainability | Phase 1C / 3C | [ISS-0015.md](../issues/low/ISS-0015.md) |
| ISS-0016 | Unbounded OTP Request Flooding, Missing Brute-Force Rate Limiting, Weak RNG, and 24-Hour OTP Lifetime | High | Verified | Confirmed | security | Phase 3A / 3C | [ISS-0016.md](../issues/high/ISS-0016.md) |
| ISS-0017 | Client Session Expiry Check Broken (`parseISO(Date.toString())`) and Hydration False-Negative | High | Verified | Confirmed | correctness | Phase 3B / 3C | [ISS-0017.md](../issues/high/ISS-0017.md) |
| ISS-0018 | Broken Studio State Lifecycle (Accidental `z` Mock-Data Wipe, Silent Error Handling, Stale List & `projectId` Leak) | High | Verified | Confirmed | correctness | Phase 3B / 3C | [ISS-0018.md](../issues/high/ISS-0018.md) |
| ISS-0019 | Broken Public Project Action Buttons ("Live Deploy" and "Source Code" Non-Functional) | High | Verified | Confirmed | correctness | Phase 3B | [ISS-0019.md](../issues/high/ISS-0019.md) |
| ISS-0020 | Silent Resend Email Failure Detection Bug and Unprotected Contact Form Endpoint | High | Verified | Confirmed | reliability | Phase 3A / 3C | [ISS-0020.md](../issues/high/ISS-0020.md) |
| ISS-0021 | VideoLinkForm Generates Empty IDs (`""`), Breaking Multi-Video Deletion and React Keys | Medium | Verified | Confirmed | correctness | Phase 3B | [ISS-0021.md](../issues/medium/ISS-0021.md) |
| ISS-0022 | ImageForm Upload Status Ordering, Stuck Failed Cards, Off-Card Badges, and Object URL Leaks | Medium | Verified | Confirmed | correctness | Phase 3B / 3C | [ISS-0022.md](../issues/medium/ISS-0022.md) |
| ISS-0023 | Undeclared Direct Dependencies (`zod`, `dotenv`) and Unused Production Dependencies in `package.json` | Medium | Verified | Confirmed | build | Phase 3A | [ISS-0023.md](../issues/medium/ISS-0023.md) |
| ISS-0024 | Unsanitized R2 Object Key Path Component, Non-Transactional Multi-Entity Writes, and Dropped File Metadata (`alt`/`caption`) | Medium | Verified | Confirmed | security | Phase 3A / 3C | [ISS-0024.md](../issues/medium/ISS-0024.md) |
| ISS-0025 | Studio Missing Delete Confirmation, Dead "Password" Tab, AuthPopup UX Dead-Ends, and Hidden Description Validation Error | Medium | Verified | Confirmed | usability | Phase 3B / 3C | [ISS-0025.md](../issues/medium/ISS-0025.md) |
| ISS-0026 | Verbose PII Server Logging, Duplicate Skill Entry, and Non-Functional Contact Copy Button | Low | Verified | Confirmed | maintainability | Phase 3B | [ISS-0026.md](../issues/low/ISS-0026.md) |

## Summary Counts by Severity and Status

| Severity | Open | In Progress | Blocked | Resolved | Verified | Deferred | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Critical** | **0** | 0 | 0 | 0 | **3** | 0 | **3** |
| **High** | **0** | 0 | 0 | 0 | **11** | 0 | **11** |
| **Medium** | **0** | 0 | 0 | 0 | **10** | 0 | **10** |
| **Low** | **0** | 0 | 0 | 0 | **2** | 0 | **2** |
| **Total** | **0** | **0** | **0** | **0** | **26** | **0** | **26** |
