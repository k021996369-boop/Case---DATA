# Archon Forensic Intelligence — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document in `evidenceArchives`, `caseIntakes`, and `checklistItems` must carry an `ownerId` equal to `request.auth.uid` on `create`, immutable on `update`, and verified on `get`, `list`, and `delete`.
2. **Verified Email Gate for Writes**: All `create`, `update`, and `delete` operations require `request.auth.token.email_verified == true`.
3. **Immutable Cryptographic Digest & Terminal Seal**: On `evidenceArchives`, `sha256Digest` must be a valid 64-char lowercase hex string and is immutable after creation. Once `status` becomes `SEALED`, no client `update` or `delete` is permitted.
4. **No Shadow Fields**: Every collection validates exact keys via `hasAll` and `hasOnly` on `create`, and exact allowed mutation subsets via `affectedKeys().hasOnly(...)` on `update`.
5. **Bounded Document Size (Anti-DoW)**: Every string field enforces strict `.size()` limits synced with `firebase-blueprint.json`. `capturedExcerpt` is capped at 20,000 characters to prevent storing raw >1 MiB blobs or base64 PDFs.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on `create` and is immutable on `update`. `updatedAt` must equal `request.time` on both `create` and `update`.
7. **ID Poisoning Guard**: Single-document operations (`get`, `create`, `update`, `delete`) require `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
8. **Zero Blanket Reads / Query Enforcer**: `allow list` explicitly requires `resource.data.ownerId == request.auth.uid`, forcing clients to supply `where('ownerId', '==', uid)` and preventing cross-user scraping.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Identity Spoofing (Create `evidenceArchives`)**: User `alice` tries to write `{ "ownerId": "bob", ... }`.
2. **Shadow Field Injection (Create `evidenceArchives`)**: User `alice` includes extra ghost field `"isVerified": true`.
3. **Unverified Email Write**: User `alice` with `email_verified: false` tries to create a `caseIntakes` doc.
4. **Cross-User PII Read (`get` / `list` on `caseIntakes`)**: User `bob` attempts to read `alice`'s `caseIntakes` document containing NRIC data.
5. **Terminal State Mutation (`evidenceArchives`)**: User `alice` attempts to update `notes` or `status` on an archive whose existing status is `SEALED`.
6. **Sealed Evidence Deletion (`evidenceArchives`)**: User `alice` attempts to `delete` a `SEALED` archive record.
7. **Hash Tampering (`evidenceArchives`)**: User `alice` attempts to alter `sha256Digest` during an `update`.
8. **Client Timestamp Forgery (`caseIntakes`)**: User `alice` sends a backdated `createdAt` / `updatedAt` instead of `serverTimestamp()`.
9. **Value Poisoning / Oversized Excerpt (`evidenceArchives`)**: User `alice` injects a 50,000-character string into `capturedExcerpt` (exceeding 20,000 max).
10. **Path ID Poisoning**: User `alice` creates `/evidenceArchives/<200-char-invalid-id>` or an ID containing spaces/symbols.
11. **Malformed SHA-256 Digest**: User `alice` sends `"sha256Digest": "not-a-hash"`.
12. **Blanket List Query**: User `alice` queries `collection(db, 'caseIntakes')` without `where('ownerId', '==', alice.uid)`.
