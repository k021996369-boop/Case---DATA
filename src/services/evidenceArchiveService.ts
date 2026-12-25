/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CimbAccountClosureIntake, ProcessChecklistStep } from '../types/forensic';

export type ArchiveJurisdiction =
  | 'CH'
  | 'KY'
  | 'MY'
  | 'MY-SBH'
  | 'MY-SWK'
  | 'MY-LBN'
  | 'SG'
  | 'UK'
  | 'US'
  | 'US-NY'
  | 'GB'
  | 'GLOBAL';

export type ArchiveDocumentType =
  | 'WEBPAGE_ARCHIVE'
  | 'CERTIFIED_EXTRACT'
  | 'SHAB_XML'
  | 'BANK_KYC_FORM_A'
  | 'SSM_E_INFO'
  | 'CAYMAN_CERT_OF_GOOD_STANDING'
  | 'SWIFT_MT103'
  | 'HIGH_COURT_INJUNCTION'
  | 'LHDN_TAX_ASSESSMENT'
  | 'GOVERNMENT_GAZETTE'
  | 'CIVIL_REGISTRY_CERTIFICATE'
  | 'SAVED_PDF_METADATA';

export type ArchiveEvidenceTier =
  | 'T1_OFFICIAL_REGISTRY'
  | 'T2_THIRD_PARTY_PRIMARY'
  | 'T3_SECONDARY_OPEN_SOURCE'
  | 'T4_UNCORROBORATED';

export type ArchiveLegalAccessTier =
  | 'PUBLIC_OPEN'
  | 'BULK_LEAK_ARCHIVE'
  | 'REGULATED_LEGITIMATE_INTEREST'
  | 'CLOSED_STATUTORY_WALL';

export type ArchiveFormat = 'WEBPAGE_SNAPSHOT' | 'PDF_METADATA' | 'BOTH';
export type ArchiveStatus = 'ACTIVE' | 'SEALED' | 'FLAGGED';

export interface EvidenceArchiveRecord {
  id: string;
  ownerId: string;
  title: string;
  sourceUrl: string;
  jurisdiction: ArchiveJurisdiction;
  documentType: ArchiveDocumentType;
  evidenceTier: ArchiveEvidenceTier;
  legalAccessTier: ArchiveLegalAccessTier;
  archiveFormat: ArchiveFormat;
  capturedExcerpt: string;
  sha256Digest: string;
  pdfFilename: string;
  notes: string;
  status: ArchiveStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CreateEvidenceArchiveInput {
  title: string;
  sourceUrl: string;
  jurisdiction: ArchiveJurisdiction;
  documentType: ArchiveDocumentType;
  evidenceTier: ArchiveEvidenceTier;
  legalAccessTier: ArchiveLegalAccessTier;
  archiveFormat: ArchiveFormat;
  capturedExcerpt: string;
  pdfFilename: string;
  notes: string;
  status?: 'ACTIVE' | 'FLAGGED';
}

export interface SyncedChecklistRecord {
  id: string;
  ownerId: string;
  stepKey: string;
  title: string;
  phase: ProcessChecklistStep['phase'];
  completed: boolean;
  googleTaskId: string;
}

// Blueprint constants mirrored verbatim from firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  TITLE_MAX: 200,
  URL_MAX: 2000,
  EXCERPT_MAX: 20000,
  FILENAME_MAX: 200,
  NOTES_MAX: 4000,
  NRIC_MAX: 32,
  URL_PATTERN: /^(https?:\/\/.*|)$/,
  NRIC_PATTERN: /^[0-9\-\s]*$/,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  SHA256_PATTERN: /^[a-f0-9]{64}$/
} as const;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export function clampText(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function computeSha256Hex(payload: string): Promise<string> {
  const bytes = new TextEncoder().encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function listEvidenceArchives(uid: string): Promise<EvidenceArchiveRecord[]> {
  const path = 'evidenceArchives';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({
        id: d.id,
        ...(d.data() as Omit<EvidenceArchiveRecord, 'id'>)
      }))
      .sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvidenceArchive(
  uid: string,
  input: CreateEvidenceArchiveInput
): Promise<EvidenceArchiveRecord> {
  const title = clampText(input.title, BLUEPRINT_LIMITS.TITLE_MAX);
  if (!title) {
    throw new Error('Archive title is required.');
  }
  const sourceUrl = clampText(input.sourceUrl, BLUEPRINT_LIMITS.URL_MAX);
  if (!BLUEPRINT_LIMITS.URL_PATTERN.test(sourceUrl)) {
    throw new Error('Source URL must start with http:// or https://, or be left empty.');
  }
  const capturedExcerpt = clampText(input.capturedExcerpt, BLUEPRINT_LIMITS.EXCERPT_MAX);
  const pdfFilename = clampText(input.pdfFilename, BLUEPRINT_LIMITS.FILENAME_MAX);
  const notes = clampText(input.notes, BLUEPRINT_LIMITS.NOTES_MAX);
  const digestMaterial = JSON.stringify({
    title,
    sourceUrl,
    jurisdiction: input.jurisdiction,
    documentType: input.documentType,
    capturedExcerpt
  });
  const sha256Digest = await computeSha256Hex(digestMaterial);
  const archiveId = sanitizeId(`arch_${Date.now()}_${sha256Digest.slice(0, 8)}`);
  const status: 'ACTIVE' | 'FLAGGED' = input.status === 'FLAGGED' ? 'FLAGGED' : 'ACTIVE';

  const docData = {
    ownerId: uid,
    title,
    sourceUrl,
    jurisdiction: input.jurisdiction,
    documentType: input.documentType,
    evidenceTier: input.evidenceTier,
    legalAccessTier: input.legalAccessTier,
    archiveFormat: input.archiveFormat,
    capturedExcerpt,
    sha256Digest,
    pdfFilename,
    notes,
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const path = `evidenceArchives/${archiveId}`;
  try {
    await setDoc(doc(db, 'evidenceArchives', archiveId), docData);
    return {
      id: archiveId,
      ownerId: uid,
      title,
      sourceUrl,
      jurisdiction: input.jurisdiction,
      documentType: input.documentType,
      evidenceTier: input.evidenceTier,
      legalAccessTier: input.legalAccessTier,
      archiveFormat: input.archiveFormat,
      capturedExcerpt,
      sha256Digest,
      pdfFilename,
      notes,
      status,
      createdAt: null,
      updatedAt: null
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEvidenceArchiveStatus(
  archiveId: string,
  status: ArchiveStatus,
  notes: string
): Promise<void> {
  const path = `evidenceArchives/${archiveId}`;
  try {
    await updateDoc(doc(db, 'evidenceArchives', archiveId), {
      status,
      notes: clampText(notes, BLUEPRINT_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEvidenceArchive(archiveId: string): Promise<void> {
  const path = `evidenceArchives/${archiveId}`;
  try {
    await deleteDoc(doc(db, 'evidenceArchives', archiveId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCaseIntake(uid: string): Promise<CimbAccountClosureIntake | null> {
  const intakeId = sanitizeId(`cimb_${uid}`);
  const path = `caseIntakes/${intakeId}`;
  try {
    const snap = await getDoc(doc(db, 'caseIntakes', intakeId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      nricInput: String(data.nricInput ?? ''),
      eventYear: String(data.eventYear ?? '2017'),
      bankName: String(data.bankName ?? 'CIMB Bank Berhad'),
      accountType: String(data.accountType ?? 'Personal Savings Account'),
      branchOrCity: String(data.branchOrCity ?? ''),
      closureDate: String(data.closureDate ?? ''),
      bankCallSummary: String(data.bankCallSummary ?? ''),
      closingChequeAmountMyr: String(data.closingChequeAmountMyr ?? '20.00'),
      chequeReference: String(data.chequeReference ?? ''),
      policeReportRef: String(data.policeReportRef ?? ''),
      bnmTicketRef: String(data.bnmTicketRef ?? ''),
      cimbCaseRef: String(data.cimbCaseRef ?? ''),
      statementObtained: Boolean(data.statementObtained),
      userNotes: String(data.userNotes ?? ''),
      lastSavedAt:
        data.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? (data.updatedAt as Timestamp).toDate().toISOString()
          : new Date().toISOString()
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCaseIntake(uid: string, intake: CimbAccountClosureIntake): Promise<void> {
  const intakeId = sanitizeId(`cimb_${uid}`);
  const path = `caseIntakes/${intakeId}`;
  const cleanedNric = intake.nricInput.replace(/[^0-9\-\s]/g, '').slice(0, BLUEPRINT_LIMITS.NRIC_MAX);

  const payload = {
    nricInput: cleanedNric,
    eventYear: clampText(intake.eventYear, 10),
    bankName: clampText(intake.bankName, 120),
    accountType: clampText(intake.accountType, 120),
    branchOrCity: clampText(intake.branchOrCity, 160),
    closureDate: clampText(intake.closureDate, 40),
    bankCallSummary: clampText(intake.bankCallSummary, 2000),
    closingChequeAmountMyr: clampText(intake.closingChequeAmountMyr, 32),
    chequeReference: clampText(intake.chequeReference, 80),
    policeReportRef: clampText(intake.policeReportRef, 80),
    bnmTicketRef: clampText(intake.bnmTicketRef, 80),
    cimbCaseRef: clampText(intake.cimbCaseRef, 80),
    statementObtained: Boolean(intake.statementObtained),
    userNotes: clampText(intake.userNotes, 4000)
  };

  try {
    const ref = doc(db, 'caseIntakes', intakeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listChecklistRecords(uid: string): Promise<SyncedChecklistRecord[]> {
  const path = 'checklistItems';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...(d.data() as Omit<SyncedChecklistRecord, 'id'>)
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertChecklistGoogleTaskLink(
  uid: string,
  step: ProcessChecklistStep,
  googleTaskId: string
): Promise<void> {
  const itemId = sanitizeId(`${uid}_${step.id}`);
  const path = `checklistItems/${itemId}`;
  const cleanTaskId = clampText(googleTaskId, 200);
  try {
    const ref = doc(db, 'checklistItems', itemId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        googleTaskId: cleanTaskId,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        stepKey: sanitizeId(step.id).slice(0, 80),
        title: clampText(step.title, 200),
        phase: step.phase,
        completed: Boolean(step.completed),
        googleTaskId: cleanTaskId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertChecklistCompletion(
  uid: string,
  step: ProcessChecklistStep,
  completed: boolean
): Promise<void> {
  const itemId = sanitizeId(`${uid}_${step.id}`);
  const path = `checklistItems/${itemId}`;
  try {
    const ref = doc(db, 'checklistItems', itemId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        completed: Boolean(completed),
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        stepKey: sanitizeId(step.id).slice(0, 80),
        title: clampText(step.title, 200),
        phase: step.phase,
        completed: Boolean(completed),
        googleTaskId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
