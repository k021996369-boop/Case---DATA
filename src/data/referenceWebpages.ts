/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ArchiveDocumentType,
  ArchiveEvidenceTier,
  ArchiveJurisdiction,
  ArchiveLegalAccessTier
} from '../services/evidenceArchiveService';

export interface ReferenceWebpageTemplate {
  key: string;
  title: string;
  sourceUrl: string;
  jurisdiction: ArchiveJurisdiction;
  documentType: ArchiveDocumentType;
  evidenceTier: ArchiveEvidenceTier;
  legalAccessTier: ArchiveLegalAccessTier;
  capturedExcerpt: string;
  notes: string;
}

/**
 * Curated official public registry & gazette portal references tracked in this case workspace.
 * These are local reference records (not live-scraped webpages). Users can verify directly online.
 */
export const CASE_REFERENCE_WEBPAGES: ReferenceWebpageTemplate[] = [
  {
    key: 'zefix-arkion-ch',
    title: 'Swiss Zefix — Arkion SA (CHE-101.693.512) & Arkion Trustees SA (CHE-110.050.632)',
    sourceUrl: 'https://www.zefix.admin.ch/en/search/entity/list',
    jurisdiction: 'CH',
    documentType: 'WEBPAGE_ARCHIVE',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'PUBLIC_OPEN',
    capturedExcerpt:
      'Reference summary: No verified listing for "Archon Holdings SA" in Geneva. Verify entity filings directly on zefix.admin.ch.',
    notes: 'Official Swiss Federal Commercial Register portal reference.'
  },
  {
    key: 'shab-sogc-ch',
    title: 'Swiss Official Gazette of Commerce (SHAB / SOGC) — HR01 to HR03 Notices',
    sourceUrl: 'https://www.shab.ch',
    jurisdiction: 'CH',
    documentType: 'SHAB_XML',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'PUBLIC_OPEN',
    capturedExcerpt:
      'Reference summary: Public Swiss gazette covering incorporations (HR01), mutations (HR02), and liquidations/deletions (HR03). Verify publication IDs directly on shab.ch.',
    notes: 'Primary Swiss legal gazette archive.'
  },
  {
    key: 'geneva-rc-negative',
    title: 'Geneva Commercial Register (RC GE) — Negative Certificate Request Portal',
    sourceUrl: 'https://app2.ge.ch/ecohrcinternet/',
    jurisdiction: 'CH',
    documentType: 'CERTIFIED_EXTRACT',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'PUBLIC_OPEN',
    capturedExcerpt:
      'Reference summary: Registre du Commerce de Genève portal for ordering a certified negative certificate confirming non-existence of "Archon Holdings SA".',
    notes: 'Use to request stamped cantonal confirmation.'
  },
  {
    key: 'uk-ch-12584584',
    title: 'UK Companies House — Archon Holdings Limited (Company No. 12584584)',
    sourceUrl: 'https://find-and-update.company-information.service.gov.uk/company/12584584',
    jurisdiction: 'UK',
    documentType: 'WEBPAGE_ARCHIVE',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'PUBLIC_OPEN',
    capturedExcerpt:
      'Reference summary: Official UK Companies House filing link for Archon Holdings Limited (12584584).',
    notes: 'Public UK filing lookup.'
  },
  {
    key: 'hk-cr-80340183',
    title: 'Hong Kong Companies Registry — Archon Holdings Limited (BRN 80340183)',
    sourceUrl: 'https://www.cr.gov.hk',
    jurisdiction: 'GLOBAL',
    documentType: 'WEBPAGE_ARCHIVE',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    capturedExcerpt:
      'Reference summary: Hong Kong Companies Registry portal. Paid CR/ICRIS search required for director/member particulars.',
    notes: 'Official HK Companies Registry portal.'
  },
  {
    key: 'my-federal-gazette',
    title: 'Malaysia e-Federal Gazette (Warta Kerajaan) — P.U. (B) Citations',
    sourceUrl: 'https://lom.agc.gov.my',
    jurisdiction: 'MY',
    documentType: 'GOVERNMENT_GAZETTE',
    evidenceTier: 'T3_SECONDARY_OPEN_SOURCE',
    legalAccessTier: 'PUBLIC_OPEN',
    capturedExcerpt:
      'Official Attorney General\'s Chambers Federal Gazette portal (lom.agc.gov.my). Verify fixture citations P.U. (B) 290/2013, 412/2015, and 512/2018 directly on lom.agc.gov.my.',
    notes: 'Fixture citations MUST be independently verified against downloaded official PDFs.'
  },
  {
    key: 'ky-coris-bota',
    title: 'Cayman Islands General Registry (CORIS) & BOTA 2023 Portal',
    sourceUrl: 'https://www.ciregistry.ky',
    jurisdiction: 'KY',
    documentType: 'CAYMAN_CERT_OF_GOOD_STANDING',
    evidenceTier: 'T2_THIRD_PARTY_PRIMARY',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    capturedExcerpt:
      'Cayman Islands General Registry portal for corporate status and BOTA 2023 legitimate-interest requests.',
    notes: 'Use for official Certificates of Good Standing.'
  },
  {
    key: 'my-ssm4u-portal',
    title: 'Malaysia SSM4U / SSM e-Info Portal — Corporate Profile & s.56 BO',
    sourceUrl: 'https://www.ssm4u.com.my',
    jurisdiction: 'MY',
    documentType: 'SSM_E_INFO',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    capturedExcerpt:
      'Official Companies Commission of Malaysia (SSM) portal for ordering stamped e-Info corporate profiles.',
    notes: 'Private e-BOS beneficial owner filings are not publicly searchable.'
  }
];
