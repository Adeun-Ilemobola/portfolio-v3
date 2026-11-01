# Issue Register

This register is the single canonical index for all identified issues in the project. Issues are permanently identified by their ID (`ISS-xxxx`) and categorized by severity directory.

| ID | Title | Current Severity | Status | Confidence | Category | Assigned Phase | Issue File Link |
|---|---|---|---|---|---|---|---|
| ISS-0001 | Unauthenticated Project Mutation and File Management Endpoints | Critical | Resolved | Confirmed | security | Phase 1A | [ISS-0001.md](../issues/critical/ISS-0001.md) |
| ISS-0002 | Insecure Session Retrieval Endpoint Exposes Active Admin Tokens | Critical | Resolved | Confirmed | security | Phase 1A | [ISS-0002.md](../issues/critical/ISS-0002.md) |
| ISS-0003 | Top-Level Resend API Key Creation Side Effect on Module Import | Critical | Resolved | Confirmed | security | Phase 1A | [ISS-0003.md](../issues/critical/ISS-0003.md) |
| ISS-0004 | Potential Credential Disclosure in R2 Client Error Messages | High | Resolved | Confirmed | security | Phase 1B | [ISS-0004.md](../issues/high/ISS-0004.md) |
| ISS-0005 | Unhandled Asynchronous forEach Loops in Project Update Route | High | Resolved | Confirmed | correctness | Phase 1B | [ISS-0005.md](../issues/high/ISS-0005.md) |
| ISS-0006 | Broken File ID Lifecycle and Unique Constraint Violation on Update | High | Resolved | Confirmed | correctness | Phase 1B | [ISS-0006.md](../issues/high/ISS-0006.md) |
| ISS-0007 | ImageForm Client Skips R2 Deletion for Uploaded Files Leaving Orphans | High | Resolved | Confirmed | correctness | Phase 1B | [ISS-0007.md](../issues/high/ISS-0007.md) |
| ISS-0008 | Schema Validation Failure on Empty URLs and Project Form Submission | High | Resolved | Confirmed | correctness | Phase 1B | [ISS-0008.md](../issues/high/ISS-0008.md) |
| ISS-0009 | Build Failure in Prisma Generate Due to Unresolved DATABASE_URL | High | Resolved | Confirmed | build | Phase 1C | [ISS-0009.md](../issues/high/ISS-0009.md) |
| ISS-0010 | ESLint Errors Blocking Static Analysis and CI Builds | Medium | Resolved | Confirmed | build | Phase 1C | [ISS-0010.md](../issues/medium/ISS-0010.md) |
| ISS-0011 | Build-Time Google Fonts Network Dependency Fails in Offline Environments | Medium | Resolved | Confirmed | build | Phase 1C | [ISS-0011.md](../issues/medium/ISS-0011.md) |
| ISS-0012 | Absence of Automated Test Harness and Regression Protection | Medium | Resolved | Confirmed | test | Phase 1C | [ISS-0012.md](../issues/medium/ISS-0012.md) |
| ISS-0013 | Hardcoded Production Domain in Client API Treaty Initialization | Medium | Resolved | Confirmed | architecture | Phase 1B | [ISS-0013.md](../issues/medium/ISS-0013.md) |
| ISS-0014 | Schema and Type Drift Between AuthSession Zod and Prisma Definitions | Medium | Resolved | Confirmed | correctness | Phase 1A | [ISS-0014.md](../issues/medium/ISS-0014.md) |
| ISS-0015 | Inconsistent UI Icons, Array Index React Keys, and Unused Expressions | Low | Resolved | Confirmed | maintainability | Phase 1C | [ISS-0015.md](../issues/low/ISS-0015.md) |

## Summary Counts by Severity and Status

| Severity | Open | In Progress | Blocked | Resolved | Verified | Deferred | Total |
|---|---|---|---|---|---|---|---|
| **Critical** | 0 | 0 | 0 | **3** | 0 | 0 | 3 |
| **High** | 0 | 0 | 0 | **6** | 0 | 0 | 6 |
| **Medium** | 0 | 0 | 0 | **5** | 0 | 0 | 5 |
| **Low** | 0 | 0 | 0 | **1** | 0 | 0 | 1 |
| **Total** | 0 | 0 | 0 | **15** | 0 | 0 | 15 |
