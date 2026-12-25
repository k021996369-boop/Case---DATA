/**
 * Phase 0 Security TDD Test Specification for firestore.rules.
 * Run with @firebase/rules-unit-testing against the Firebase Local Emulator.
 *
 * NOTE: Reference test suite documenting all 12 Dirty Dozen adversarial payloads
 * and expected PERMISSION_DENIED outcomes.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Identity spoofing on evidenceArchives create',
    collection: 'evidenceArchives',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'bob', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Shadow field injection on evidenceArchives create',
    collection: 'evidenceArchives',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'alice', isVerified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Unverified email write on caseIntakes create',
    collection: 'caseIntakes',
    op: 'create',
    actor: { uid: 'alice', email_verified: false },
    payload: { ownerId: 'alice', nricInput: '960906085839' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Cross-user PII read on caseIntakes get',
    collection: 'caseIntakes',
    op: 'get',
    actor: { uid: 'bob', email_verified: true },
    targetOwner: 'alice',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Update blocked on SEALED evidenceArchives',
    collection: 'evidenceArchives',
    op: 'update',
    actor: { uid: 'alice', email_verified: true },
    existingStatus: 'SEALED',
    payload: { notes: 'Attempting post-seal tamper' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Delete blocked on SEALED evidenceArchives',
    collection: 'evidenceArchives',
    op: 'delete',
    actor: { uid: 'alice', email_verified: true },
    existingStatus: 'SEALED',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'SHA-256 digest modification blocked on update',
    collection: 'evidenceArchives',
    op: 'update',
    actor: { uid: 'alice', email_verified: true },
    payload: { sha256Digest: 'b'.repeat(64) },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Forged client timestamp rejected on create',
    collection: 'caseIntakes',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'alice', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Oversized capturedExcerpt (>20,000 chars) rejected',
    collection: 'evidenceArchives',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'alice', capturedExcerptLength: 50000 },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Path variable ID poisoning rejected',
    collection: 'evidenceArchives',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    docId: 'bad id with spaces!'.repeat(10),
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Malformed SHA-256 digest rejected by regex',
    collection: 'evidenceArchives',
    op: 'create',
    actor: { uid: 'alice', email_verified: true },
    payload: { ownerId: 'alice', sha256Digest: 'not-a-valid-sha256' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Unscoped list query on caseIntakes rejected',
    collection: 'caseIntakes',
    op: 'list',
    actor: { uid: 'alice', email_verified: true },
    whereOwnerIdFilter: null,
    expected: 'PERMISSION_DENIED'
  }
] as const;
