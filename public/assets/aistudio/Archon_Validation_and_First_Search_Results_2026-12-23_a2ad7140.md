# Validation and release boundary

Date: 23 December 2026. This is a working private research application, not a production security certification or an authenticated inheritance finding.

## Executed checks

- TypeScript check: `npm run lint` passes.
- Automated regression suite: **33 tests, 33 passed, zero failed/skipped**. Coverage includes API shape/error/offline behavior, invalid provider responses using injected mocks, local file hashing, metadata validation, Unicode identifier masking, strict allowlisting, duplicate and over-cap merges, mask/read/export round trips, impossible NRIC dates, non-inference of identity/evasion, and seeded provenance invariants.
- Production build: passes. Main bundle is approximately 670 kB before compression, with a remaining size warning. Legacy tabs are lazy-loaded; no build warning is suppressed.
- Dependency audit of the final lockfile: zero reported vulnerabilities. This is a point-in-time package scan, not proof of application security.
- Browser checks: all **20 navigation tabs** render in development and production without the app error boundary. Mobile case view at 390 px has no horizontal document overflow.
- Browser evidence flow: a synthetic `abc` file produced the known SHA-256 digest; a Unicode-separated identifier was masked; metadata survived reload; masked JSON downloaded; restoring the same backup skipped one duplicate without adding a record. Test metadata was removed afterward.
- The three embedded research resources return HTTP 200 from the production build. Browser console checks show no errors on the checked case view.
- Delegated PDF-export checks exercised all four existing export paths and verified working-report warnings. The report audit separately records exact supplied-file hashes and distinguishes embedded payload digests from actual PDF hashes.
- Public-source red-team review verified three major process claims against archived official content, including 19 archive-hash matches and 7 source-origin metadata checks.

## Limits and residual risks

- Rendering navigation is not exhaustive testing of every control. Cloud vault, Firebase rules/emulator, Google sign-in/Drive/Tasks, live AI provider access, billing and live Maps were not verified. Do not describe those integrations as operational. They are disabled or unavailable by default.
- External AI endpoints have no user-authenticated gateway when explicitly enabled. Keep them disabled in untrusted/public deployments until server authorization, consent and per-user quotas are implemented.
- Browser local storage is unencrypted, origin-wide and locally mutable. Digests and timestamps imported from backups remain assertions; SHA-256 proves byte equality only when compared with actual source bytes.
- Pattern masking is not comprehensive anonymization. Original PDFs and legacy fixture literals in the private package retain personal identifiers. Do not publish the full package.
- Official-source retrieval supports record-access guidance, not this subject's entitlement or a finding that inheritance was stolen. Nine selected sources were retrieved; the tenth is a timed-out discovery lead. Current-law/authentic-copy qualifications remain in the research report.
- The two supplied PDFs are derivative working reports, not independent primary evidence. Their repeated narrative, fixture excerpts, synthetic hashes and unreconciled amounts must not be promoted to certified facts.

## Release decision

Suitable for a private, evidence-first research preview and controlled development. **Not approved for public production, court filing as certified evidence, or adverse conclusions about any person.** The next milestone is obtaining and validating primary estate and asset records, not expanding speculative connections.

## Court Search Evidence integration delta

- Added a first-party React workspace tab and desktop/mobile navigation entry.
- Added manual portal launch and reproducible search metadata capture, run grouping, JSON/CSV export, local original-byte SHA-256 hashing, and scoped outcome labels.
- Added a guard against full national-ID strings in the exact query and result URL, plus pattern redaction across captured text fields.
- Static source review completed. A fresh dependency install and TypeScript/build/test run could not be completed in this environment: `npm ci` timed out twice while resolving dependencies (the package requires Node.js >=22.12; this environment is Node 22.16, with transitive packages warning for >=22.18). Therefore the new integration is **not build-verified here**. Run `npm ci`, `npm run lint`, `npm test`, and `npm run build` in a supported Node environment before deployment.
- No live court portal search, automated court API, authenticated session, or live portal behavior was tested. This module is a manual search log, not an automated search engine.

## Independent follow-up verification — 23 December 2026, 19:45 MYT

- The integrated source ZIP passed Python `zipfile.testzip()`; 210 entries were present. The React court-search component, case-evidence service and test file are present.
- Corrected the test-only TypeScript import so the `CaseEvidence` interface is imported with `import type`, avoiding a runtime named-export failure under Node's native type stripping.
- Ran the court-evidence service test file directly with `node --experimental-strip-types --test`: **11 tests passed, 0 failed**. This is a focused service test, not the full project suite.
- Ran a standalone TypeScript check on `src/services/caseEvidence.ts`: passed. Full-project `tsc --noEmit` remains blocked because dependencies are not installed (`vite/client` type definitions missing).
- Extracted the standalone utility's inline JavaScript and ran `node --check`: passed.
- `npm ci --ignore-scripts --no-audit --no-fund` timed out after 120 seconds. No complete dependency installation was achieved; full React build, lint, and project-wide test suite remain unverified in this environment.
- Created separate Sabah and Sarawak access-probe records. The intended party-name query was not submitted; direct EKSS URLs could not be retrieved, and the CMS-A page displayed an AJAX error/session timeout. These are `INACCESSIBLE` / `BLOCKED_BEFORE_QUERY`, not `NO_RESULT`.
- A separate exact-phrase, site-limited web-index query returned no indexed results. This is not an official portal search and does not establish absence of a case.
