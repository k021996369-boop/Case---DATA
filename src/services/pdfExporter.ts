/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  EvidenceDocument,
  FamilyFounderLink,
  SanctionOrPepHit
} from '../types/forensic';

interface AutoTableDoc extends jsPDF {
  lastAutoTable?: { finalY: number };
}

async function sha256Hex(text: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return 'SHA256_UNAVAILABLE_IN_CONTEXT';
  }
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface OpenSanctionsPdfOptions {
  caseReference?: string;
  includeCleared?: boolean;
  includeFamilyLinks?: boolean;
}

/**
 * Generates and downloads a structured PDF report of flagged OpenSanctions / PEP alerts.
 * All data reflects the local case-management workspace (no live sanctions API call).
 */
export async function exportOpenSanctionsFlaggedPdf(
  hits: SanctionOrPepHit[],
  familyLinks: FamilyFounderLink[],
  options: OpenSanctionsPdfOptions = {}
): Promise<{ filename: string; exportedCount: number; sha256: string }> {
  const {
    caseReference = 'FORENSIC-CH-2026',
    includeCleared = false,
    includeFamilyLinks = true
  } = options;

  const flaggedHits = includeCleared
    ? hits
    : hits.filter(h => h.category !== 'CLEARED');

  const generatedAt = new Date().toISOString();
  const payloadForHash = JSON.stringify({
    caseReference,
    generatedAt,
    flaggedHits,
    familyLinks: includeFamilyLinks ? familyLinks : []
  });
  const reportHash = await sha256Hex(payloadForHash);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4'
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 84, 'F');

  doc.setTextColor(245, 158, 11); // amber-500
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ARCHON FORENSIC CASE INTELLIGENCE  ·  AUTOMATED SCREENING EXPORT', 36, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('OpenSanctions & PEP Flagged Entities Report', 36, 50);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Case Ref: ${caseReference}   |   Generated: ${generatedAt}   |   Flagged Alerts: ${flaggedHits.length} of ${hits.length}`,
    36,
    68
  );

  // Disclaimer Strip
  doc.setFillColor(254, 243, 199); // amber-100
  doc.rect(36, 98, pageWidth - 72, 26, 'F');
  doc.setDrawColor(217, 119, 6);
  doc.rect(36, 98, pageWidth - 72, 26, 'S');
  doc.setTextColor(120, 53, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    'LOCAL WORKSPACE NOTICE: Exported from local case-management data. Verify any alert directly against official OpenSanctions, OFAC, SECO, EU, or national registries before reliance.',
    44,
    114
  );

  // Summary KPI Boxes
  const pepCount = flaggedHits.filter(h => h.category === 'PEP').length;
  const rcaCount = flaggedHits.filter(h => h.category === 'RCA_FAMILY_ASSOCIATE').length;
  const watchlistCount = flaggedHits.filter(
    h => h.category === 'CRIME_WATCHLIST' || h.category === 'SANCTIONS'
  ).length;
  const confirmedCount = flaggedHits.filter(h => h.analystTriage === 'CONFIRMED_HIT').length;

  const kpis = [
    { label: 'TOTAL FLAGGED', value: String(flaggedHits.length) },
    { label: 'PEP HITS', value: String(pepCount) },
    { label: 'FAMILY / RCA', value: String(rcaCount) },
    { label: 'WATCHLIST / SANCTIONS', value: String(watchlistCount) },
    { label: 'ANALYST CONFIRMED', value: String(confirmedCount) }
  ];

  const boxWidth = (pageWidth - 72 - 12 * 4) / 5;
  kpis.forEach((kpi, idx) => {
    const x = 36 + idx * (boxWidth + 12);
    doc.setFillColor(248, 250, 252);
    doc.rect(x, 136, boxWidth, 42, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(x, 136, boxWidth, 42, 'S');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(kpi.label, x + 10, 151);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.text(kpi.value, x + 10, 170);
  });

  // Table 1: Flagged Entities
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Flagged Entities & Watchlist Screening Hits', 36, 200);

  autoTable(doc, {
    startY: 208,
    margin: { left: 36, right: 36 },
    head: [[
      'Entity Name',
      'Category',
      'Score',
      'OpenSanctions ID',
      'Matched Name',
      'Programs / Lists',
      'Triage Status',
      'Assessment Notes'
    ]],
    body: flaggedHits.map(hit => [
      hit.entityName,
      hit.category.replace(/_/g, ' '),
      `${hit.matchScore}%`,
      hit.openSanctionsId,
      hit.matchedName,
      hit.programs.join(', '),
      hit.analystTriage.replace(/_/g, ' '),
      hit.notes
    ]),
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold'
    },
    bodyStyles: {
      fontSize: 7.2,
      textColor: [30, 41, 59],
      cellPadding: 4
    },
    columnStyles: {
      0: { cellWidth: 110, fontStyle: 'bold' },
      1: { cellWidth: 80 },
      2: { cellWidth: 36, halign: 'center' },
      3: { cellWidth: 74 },
      4: { cellWidth: 96 },
      5: { cellWidth: 100 },
      6: { cellWidth: 70 },
      7: { cellWidth: 'auto' }
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  // Table 2: Optional Family / Founder Links
  if (includeFamilyLinks && familyLinks.length > 0) {
    const startY = (doc.lastAutoTable?.finalY ?? 260) + 22;
    const ensureY = startY > pageHeight - 130 ? (doc.addPage(), 46) : startY;

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Related Founder, Family & Fiduciary Links (RCA Mapping)', 36, ensureY);

    autoTable(doc, {
      startY: ensureY + 8,
      margin: { left: 36, right: 36 },
      head: [[
        'Related Person',
        'Relation',
        'Jurisdiction',
        'PEP Flag',
        'Target Entity / Subject',
        'Role & Shared Vehicles',
        'Document Basis'
      ]],
      body: familyLinks.map(link => [
        link.relatedPersonName,
        link.relationshipType.replace(/_/g, ' '),
        link.jurisdiction,
        link.pepFlag ? (link.pepTier || 'PEP LINK') : 'No',
        link.targetPersonName,
        `${link.politicalOrCorporateRole} | ${link.sharedEntities.join('; ')}`,
        link.probativeEvidence
      ]),
      headStyles: {
        fillColor: [55, 48, 163],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7.2,
        textColor: [30, 41, 59],
        cellPadding: 4
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      }
    });
  }

  // Footer with SHA-256 Digest & Page Numbers on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(36, pageHeight - 30, pageWidth - 36, pageHeight - 30);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`SHA-256 Digest: ${reportHash}`, 36, pageHeight - 17);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 88, pageHeight - 17);
  }

  const dateStamp = generatedAt.split('T')[0];
  const filename = `opensanctions-flagged-alerts-${dateStamp}.pdf`;
  doc.save(filename);

  return { filename, exportedCount: flaggedHits.length, sha256: reportHash };
}

/**
 * Generates and downloads a single Evidence Document / Webpage Archive PDF snapshot
 * with cryptographic SHA-256 metadata seal.
 */
export async function exportEvidenceArchivePdf(
  docRecord: EvidenceDocument,
  sourceUrl?: string
): Promise<{ filename: string; sha256: string }> {
  const capturedAt = new Date().toISOString();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ARCHON EVIDENCE ARCHIVE  ·  SAVED WEBPAGE / RECORD SNAPSHOT', 36, 28);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(docRecord.title, pageWidth - 72);
  doc.text(titleLines, 36, 50);

  autoTable(doc, {
    startY: 112,
    margin: { left: 36, right: 36 },
    head: [['Archive Field', 'Recorded Value']],
    body: [
      ['Document ID', docRecord.id],
      ['Source URL', sourceUrl || 'Local workspace record (no external URL captured)'],
      ['Jurisdiction', docRecord.jurisdiction],
      ['Document Type', docRecord.documentType],
      ['Evidence Tier', docRecord.evidenceTier],
      ['Legal Access Tier', docRecord.legalAccessTier],
      ['Analyst Review Status', docRecord.analystReviewStatus],
      ['Original Ingestion Date', docRecord.ingestionDate],
      ['PDF Snapshot Generated', capturedAt],
      ['Chain-of-Custody SHA-256', docRecord.chainOfCustodySha256],
      ['Validation Flags', docRecord.validationFlags.join('; ') || 'None'],
      ['Notes', docRecord.notes]
    ],
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8.5
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 6
    },
    columnStyles: {
      0: { cellWidth: 155, fontStyle: 'bold' },
      1: { cellWidth: 'auto' }
    }
  });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Snapshot Seal: ${docRecord.chainOfCustodySha256}`, 36, pageHeight - 24);

  const safeId = docRecord.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `evidence-archive-${safeId}.pdf`;
  doc.save(filename);

  return { filename, sha256: docRecord.chainOfCustodySha256 };
}

export interface WebpageArchivePdfInput {
  id: string;
  title: string;
  sourceUrl: string;
  jurisdiction: string;
  documentType: string;
  evidenceTier: string;
  legalAccessTier: string;
  archiveFormat: string;
  capturedExcerpt: string;
  sha256Digest: string;
  notes: string;
  status: string;
}

/**
 * Generates and downloads a structured PDF snapshot for a cloud-persisted webpage archive record.
 */
export function exportWebpageArchiveRecordPdf(record: WebpageArchivePdfInput): string {
  const generatedAt = new Date().toISOString();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ARCHON CLOUD EVIDENCE ARCHIVE  ·  WEBPAGE & PDF SNAPSHOT', 36, 28);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(record.title, pageWidth - 72);
  doc.text(titleLines, 36, 50);

  autoTable(doc, {
    startY: 108,
    margin: { left: 36, right: 36 },
    head: [['Archive Field', 'Recorded Value']],
    body: [
      ['Archive ID', record.id],
      ['Status', record.status],
      ['Source URL', record.sourceUrl || 'Offline / manual text capture'],
      ['Jurisdiction', record.jurisdiction],
      ['Document Type', record.documentType],
      ['Evidence Tier', record.evidenceTier],
      ['Legal Access Tier', record.legalAccessTier],
      ['Archive Format', record.archiveFormat],
      ['PDF Generated At', generatedAt],
      ['SHA-256 Digest', record.sha256Digest],
      ['Analyst Notes', record.notes || 'None']
    ],
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8.5
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
      cellPadding: 5
    },
    columnStyles: {
      0: { cellWidth: 140, fontStyle: 'bold' },
      1: { cellWidth: 'auto' }
    }
  });

  if (record.capturedExcerpt.trim()) {
    const startY = (doc.lastAutoTable?.finalY ?? 300) + 18;
    const y = startY > pageHeight - 120 ? (doc.addPage(), 46) : startY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Captured Webpage / Document Text Excerpt', 36, y);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(record.capturedExcerpt, pageWidth - 72);
    let cursorY = y + 16;
    for (const line of wrapped) {
      if (cursorY > pageHeight - 40) {
        doc.addPage();
        cursorY = 44;
      }
      doc.text(line, 36, cursorY);
      cursorY += 10.5;
    }
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`SHA-256 Seal: ${record.sha256Digest}`, 36, pageHeight - 20);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 84, pageHeight - 20);
  }

  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `webpage-archive-${safeId}.pdf`;
  doc.save(filename);
  return filename;
}

export interface GazetteEntryForPdf {
  gazetteNumber: string;
  jurisdiction: string;
  type: string;
  publicationDate: string;
  title: string;
  authority: string;
  statute: string;
  excerpt: string;
  sha256: string;
  sourceLabel: string;
}

export interface ComprehensiveReportOptions {
  caseReference?: string;
  preparedBy?: string;
  includeGazettes?: boolean;
  includeShabMutations?: boolean;
  includeSanctions?: boolean;
  includeDualIdentity?: boolean;
  includeCloudArchives?: boolean;
  entities: import('../types/forensic').FtMEntity[];
  documents: EvidenceDocument[];
  gazettes: GazetteEntryForPdf[];
  sanctionsHits: SanctionOrPepHit[];
  dossier: import('../types/forensic').MinisterialDossier;
  cloudArchives?: import('./evidenceArchiveService').EvidenceArchiveRecord[];
}

/**
 * Generates and downloads a comprehensive, counsel-ready forensic investigation dossier PDF.
 * Clearly separates verified public registry records, local workspace fixtures, and uncorroborated claims.
 */
export async function exportComprehensiveForensicReportPdf(
  options: ComprehensiveReportOptions
): Promise<{ filename: string; pageCount: number; sha256: string; gazetteCount: number; archiveCount: number }> {
  const {
    caseReference = 'FORENSIC-CH-KY-MY-2026-891',
    preparedBy = 'Archon Forensic Workspace Analyst',
    includeGazettes = true,
    includeShabMutations = true,
    includeSanctions = true,
    includeDualIdentity = true,
    includeCloudArchives = true,
    entities,
    documents,
    gazettes,
    sanctionsHits,
    dossier,
    cloudArchives = []
  } = options;

  const generatedAt = new Date().toISOString();
  const includedGazettes = includeGazettes ? gazettes : [];
  const includedArchives = includeCloudArchives ? cloudArchives : [];

  const digestPayload = JSON.stringify({
    caseReference,
    generatedAt,
    preparedBy,
    entityCount: entities.length,
    gazetteRefs: includedGazettes.map(g => g.gazetteNumber),
    docHashes: documents.map(d => d.chainOfCustodySha256),
    archiveHashes: includedArchives.map(a => a.sha256Digest),
    sanctionsIds: includeSanctions ? sanctionsHits.map(s => s.id) : []
  });
  const reportHash = await sha256Hex(digestPayload);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;

  const ensureSpace = (cursorY: number, needed: number): number => {
    if (cursorY + needed > pageHeight - 48) {
      doc.addPage();
      return 48;
    }
    return cursorY;
  };

  const drawSectionHeading = (num: string, title: string, y: number): number => {
    const safeY = ensureSpace(y, 44);
    doc.setFillColor(15, 23, 42);
    doc.rect(marginX, safeY, contentWidth, 22, 'F');
    doc.setTextColor(245, 158, 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`${num}  ${title}`, marginX + 10, safeY + 14.5);
    return safeY + 30;
  };

  // --- COVER / EXECUTIVE PAGE ---
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 168, 'F');

  doc.setFillColor(217, 119, 6);
  doc.rect(0, 164, pageWidth, 4, 'F');

  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ARCHON FORENSIC CASE INTELLIGENCE  ·  COUNSEL-READY DRAFT DOSSIER', marginX, 38);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('Comprehensive Forensic Investigation', marginX, 72);
  doc.text('& Official Gazette Audit Report', marginX, 98);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    'Cross-Border Corporate Disambiguation (CH / UK / HK / KY / MY) · Identity & Gazette Review',
    marginX,
    122
  );
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.2);
  doc.text(`Case Ref: ${caseReference}   |   Generated: ${generatedAt}`, marginX, 144);

  // Evidentiary boundary notice box
  let y = 186;
  doc.setFillColor(254, 243, 199);
  doc.rect(marginX, y, contentWidth, 56, 'F');
  doc.setDrawColor(217, 119, 6);
  doc.rect(marginX, y, contentWidth, 56, 'S');
  doc.setTextColor(120, 53, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('EVIDENTIARY & ADMISSIBILITY NOTICE', marginX + 10, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const noticeLines = doc.splitTextToSize(
    'This PDF is a structured draft forensic dossier generated from local workspace records, deterministic checks, and user-archived items. It is NOT itself a certified court exhibit or government filing. Before submission to any court, regulator, or counsel, attach certified original registry extracts (e.g. Geneva RC attestation, UK Companies House filings, HK BR/CR extracts, Malaysian SSM e-Info, JPN certificates, and official Warta Kerajaan / SHAB gazettes) and execute the sign-off block on the final page.',
    contentWidth - 20
  );
  doc.text(noticeLines, marginX + 10, y + 28);

  y += 72;

  // KPI strip
  const t1Count = entities.filter(e => e.evidenceTier === 'T1_OFFICIAL_REGISTRY').length;
  const t4Count = entities.filter(e => e.evidenceTier === 'T4_UNCORROBORATED').length;
  const flaggedHitsCount = sanctionsHits.filter(h => h.category !== 'CLEARED').length;
  const kpis = [
    { label: 'ENTITIES REVIEWED', value: String(entities.length) },
    { label: 'T1 OFFICIAL', value: String(t1Count) },
    { label: 'T4 QUARANTINED', value: String(t4Count) },
    { label: 'GAZETTES BUNDLED', value: String(includedGazettes.length) },
    { label: 'CLOUD ARCHIVES', value: String(includedArchives.length) },
    { label: 'FLAGGED ALERTS', value: String(flaggedHitsCount) }
  ];
  const kpiGap = 6;
  const kpiW = (contentWidth - kpiGap * (kpis.length - 1)) / kpis.length;
  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(248, 250, 252);
    doc.rect(x, y, kpiW, 44, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(x, y, kpiW, 44, 'S');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.1);
    doc.text(kpi.label, x + 6, y + 15);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(15);
    doc.text(kpi.value, x + 6, y + 35);
  });

  y += 62;

  // Section 1: Investigation Walkthrough & Methodology
  y = drawSectionHeading('SECTION 01', 'INVESTIGATION WALKTHROUGH & ANALYTICAL METHODOLOGY', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Stage', 'Investigation Step', 'Method Used', 'Key Finding / Status']],
    body: [
      [
        'Stage 0',
        'Geneva SA Existence Check',
        'Zefix / Geneva RC lookup & legal ceiling review (TLPA SR 955.3).',
        'Zero verified listing for "Archon Holdings SA" in Geneva. Quarantined as T4 uncorroborated.'
      ],
      [
        'Stage 1',
        'Arkion SA, UK & HK Disambiguation',
        'Exact UID / CRN / BRN matching across CH, UK, HK, and US filings.',
        'Arkion SA (CHE-101.693.512) erased Feb 2025; Arkion Trustees SA (CHE-110.050.632) Art. 731b CO dissolution Aug 2026; UK Archon Holdings (12584584) has 3 directors & MVL (not 13 court-ordered); HK (BRN 80340183, May 2026) has no public link.'
      ],
      [
        'Stage 2',
        'Malaysian Gazette & Ministerial Mapping',
        'Structured indexing of State, Federal & Deed Poll gazette references in dossier.',
        '5 Malaysian Warta Kerajaan entries and 5 Swiss SHAB entries compiled in Section 03 (clearly tagged fixture vs user-archived).'
      ],
      [
        'Stage 3',
        'Dual-Identity & DOB Delta Check',
        'Deterministic calendar delta, Levenshtein edit distance, Soundex & NRIC state-code parsing.',
        '1989-10-14 vs 1996-09-06 = 2,519 days (6y 10m 23d). Patronymic edit distance 1; Soundex G525. Official JPN/court records required for legal proof.'
      ],
      [
        'Stage 4',
        'Deterministic Checks & Cashflow Gap',
        'ISO 7064 MOD-97 IBAN test, business-day calendar, trust-loop & MT103 comparison.',
        'Claimed IBAN CH9300767000USD000001 fails MOD-97 (rem. 31); 2017-10-14 is Saturday; USD 12.75M gap lacks primary SWIFT records.'
      ],
      [
        'Stage 5',
        'Evidence Archiving & Sign-Off',
        'SHA-256 hashing of archived records, Drive files, and PDF snapshot metadata.',
        `${documents.length} workspace docs + ${includedArchives.length} cloud webpage archives cataloged with SHA-256 digests.`
      ]
    ],
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7.5 },
    bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59], cellPadding: 4.5 },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 108, fontStyle: 'bold' },
      2: { cellWidth: 150 },
      3: { cellWidth: 'auto' }
    },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 180) + 18;

  // Section 2: Cross-Jurisdiction Disambiguation
  y = drawSectionHeading('SECTION 02', 'CROSS-JURISDICTION ENTITY DISAMBIGUATION MATRIX', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Entity Name', 'Jurisdiction', 'Registry ID / UID', 'Recorded Status', 'Verified Relationship Note']],
    body: [
      [
        'Archon Holdings SA (Claimed)',
        'CH (Geneva)',
        'None Found',
        'UNVERIFIED (T4)',
        'No Zefix or Geneva RC record located; Swiss TLPA (SR 955.3) central BO register is closed to the public.'
      ],
      [
        'Arkion SA',
        'CH (GE / FR)',
        'CHE-101.693.512',
        'ERASED (3 Feb 2025)',
        'Voluntary liquidation (branch CHE-154.209.843). No public registry link verified to UK, HK, or Cayman.'
      ],
      [
        'Arkion Trustees SA',
        'CH (Fribourg)',
        'CHE-110.050.632',
        'DISSOLVED (31 Aug 2026)',
        'Rue Saint-Pierre 18, Fribourg. Swiss CO Art. 731b dissolution (SHAB 3 Nov 2026).'
      ],
      [
        'Archon Holdings Limited',
        'UK (Companies House)',
        '12584584',
        'MVL (3 Directors)',
        'Members\' Voluntary Liquidation — NOT court-ordered winding up or 13 directors. Directors: Belcher, DeYoung, Rawlin.'
      ],
      [
        'Archon Holdings Limited',
        'Hong Kong',
        'BRN 80340183',
        'ACTIVE (Inc. 7 May 2026)',
        'Private company limited by shares. Zero public filing links it to UK, CH, or Cayman trust.'
      ],
      [
        'Archon Corporation',
        'US (Nevada)',
        'SEC CIK 0000874501',
        'ACTIVE (T1)',
        'Distinct US gaming/hospitality company; unrelated homonym.'
      ]
    ],
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7.3 },
    bodyStyles: { fontSize: 7, textColor: [30, 41, 59], cellPadding: 4 },
    columnStyles: {
      0: { cellWidth: 112, fontStyle: 'bold' },
      1: { cellWidth: 68 },
      2: { cellWidth: 78 },
      3: { cellWidth: 82 },
      4: { cellWidth: 'auto' }
    },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 150) + 18;

  // Section 3: Official Gazettes (Malaysian Warta Kerajaan + Swiss SHAB/SOGC + User-Archived Gazettes)
  if (includeGazettes && includedGazettes.length > 0) {
    y = drawSectionHeading(
      'SECTION 03',
      `OFFICIAL GAZETTES SCHEDULE (${includeShabMutations ? 'MY WARTA + CH SHAB' : 'MY WARTA'} + ARCHIVED)`,
      y
    );

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Gazette Ref', 'Juris.', 'Date', 'Type', 'Title / Authority', 'Source Tag', 'SHA-256 (Prefix)']],
      body: includedGazettes.map(g => [
        g.gazetteNumber,
        g.jurisdiction,
        g.publicationDate,
        g.type.replace(/_/g, ' '),
        `${g.title}\n(${g.authority})`,
        g.sourceLabel,
        `${g.sha256.slice(0, 16)}...`
      ]),
      headStyles: { fillColor: [88, 28, 135], textColor: [255, 255, 255], fontSize: 7 },
      bodyStyles: { fontSize: 6.7, textColor: [30, 41, 59], cellPadding: 3.5 },
      columnStyles: {
        0: { cellWidth: 74, fontStyle: 'bold' },
        1: { cellWidth: 30 },
        2: { cellWidth: 50 },
        3: { cellWidth: 70 },
        4: { cellWidth: 'auto' },
        5: { cellWidth: 64 },
        6: { cellWidth: 68 }
      },
      alternateRowStyles: { fillColor: [250, 245, 255] }
    });

    y = (doc.lastAutoTable?.finalY ?? y + 120) + 14;

    // Verbatim excerpts block for gazettes
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    y = ensureSpace(y, 32);
    doc.text('Gazette Verbatim Excerpts & Governing Statutes:', marginX, y);
    y += 12;

    for (const g of includedGazettes) {
      const wrapped = doc.splitTextToSize(`"${g.excerpt}"`, contentWidth - 16);
      const boxHeight = Math.max(36, 20 + wrapped.length * 9.5);
      y = ensureSpace(y, boxHeight + 6);
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentWidth, boxHeight, 'F');
      doc.setDrawColor(126, 34, 206);
      doc.rect(marginX, y, 3, boxHeight, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(88, 28, 135);
      doc.text(`${g.gazetteNumber} (${g.publicationDate}) · ${g.statute} [${g.sourceLabel}]`, marginX + 8, y + 11);
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(51, 65, 85);
      doc.text(wrapped, marginX + 8, y + 22);
      y += boxHeight + 6;
    }

    y += 10;
  }

  // Section 4: Dual-Identity & Age-Change Review
  if (includeDualIdentity) {
    y = drawSectionHeading('SECTION 04', 'DUAL-IDENTITY & AGE-CHANGE ANALYSIS (1989 vs 1996)', y);
    const div = dossier.identityDivergence;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Attribute', 'Primary Record Profile (1989)', 'Discrepant Overlay Profile (1996)']],
      body: [
        ['Full Name', div.primaryProfile.fullName, div.secondaryProfile.fullName],
        ['Date of Birth', div.primaryProfile.dateOfBirth, div.secondaryProfile.dateOfBirth],
        ['NRIC / Reference', div.primaryProfile.nric, div.secondaryProfile.nricOrPassport],
        ['Issuing Authority', div.primaryProfile.issuingAuthority, div.secondaryProfile.issuingAuthority],
        ['Source Basis', div.primaryProfile.sourceDocument, div.secondaryProfile.sourceDocument],
        [
          'Chronological Delta',
          'Baseline (0 days)',
          `${div.divergenceMetrics.dobDeltaYears} (${div.divergenceMetrics.dobDeltaDays} days)`
        ],
        [
          'Phonetic / Edit Match',
          'Patronymic: Ganesam',
          `Edit distance ${div.divergenceMetrics.levenshteinDistance} | Soundex ${div.divergenceMetrics.soundexCode}`
        ],
        [
          'Age at 2008 / 2013 / 2018',
          `${div.primaryProfile.ageAtMilestones.ministerialExco2008} / ${div.primaryProfile.ageAtMilestones.portChairmanship2013} / ${div.primaryProfile.ageAtMilestones.crestlineIncorp2018} yrs`,
          `${div.secondaryProfile.ageAtMilestones.ministerialExco2008} / ${div.secondaryProfile.ageAtMilestones.portChairmanship2013} / ${div.secondaryProfile.ageAtMilestones.crestlineIncorp2018} yrs`
        ]
      ],
      headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.1, textColor: [30, 41, 59], cellPadding: 4 },
      columnStyles: {
        0: { cellWidth: 112, fontStyle: 'bold' },
        1: { cellWidth: 204 },
        2: { cellWidth: 'auto' }
      },
      alternateRowStyles: { fillColor: [255, 251, 235] }
    });

    y = (doc.lastAutoTable?.finalY ?? y + 120) + 12;
    y = ensureSpace(y, 34);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const idNote = doc.splitTextToSize(
      'Note: Separate user-supplied intake NRIC 960906-08-5839 carries Malaysian state code 08 (Perak), distinct from demo fixture code 14 (W.P. Kuala Lumpur). Certified JPN extracts, deed poll orders, and bank account closure records are required before drawing legal conclusions.',
      contentWidth
    );
    doc.text(idNote, marginX, y);
    y += idNote.length * 9 + 12;
  }

  // Section 5: Deterministic Violations & Sanctions Screening
  y = drawSectionHeading('SECTION 05', 'DETERMINISTIC CHECKS, SOURCE OF FUNDS & SCREENING ALERTS', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Check Rule', 'Evaluated Input', 'Result', 'Forensic Finding']],
    body: [
      [
        'IBAN_MOD97_FAIL',
        'CH9300767000USD000001',
        'FAIL (Rem. 31)',
        'Non-numeric "USD" token inside Swiss BBAN; fails ISO 7064 MOD-97-10.'
      ],
      [
        'WEEKEND_EXECUTION',
        '2017-10-14',
        'ANOMALY',
        'Saturday execution date; Swiss private banks and notaries are closed.'
      ],
      [
        'STATUTE_MISMATCH',
        'AMLA Art. 9',
        'MISMATCH',
        'AMLA Art. 9 governs MROS reporting duty, not Form A KYC declaration (CDB 20 Art. 27).'
      ],
      [
        'SELF_SETTLED_LOOP',
        'Pacific Horizon Trust',
        'FLAGGED',
        'Same party named as Settlor, Protector, and Sole Beneficiary.'
      ],
      [
        'CASHFLOW_GAP',
        'USD 14.20M vs 1.45M',
        'GAP: $12.75M',
        'Only USD 1,450,000 has a fixture MT103 entry; USD 12,750,000 lacks corroborating statements.'
      ]
    ],
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7.3 },
    bodyStyles: { fontSize: 7, textColor: [30, 41, 59], cellPadding: 3.8 },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 100) + 14;

  if (includeSanctions && sanctionsHits.length > 0) {
    const flaggedOnly = sanctionsHits.filter(h => h.category !== 'CLEARED');
    if (flaggedOnly.length > 0) {
      autoTable(doc, {
        startY: ensureSpace(y, 80),
        margin: { left: marginX, right: marginX },
        head: [['Flagged Entity / Subject', 'Category', 'Score', 'Reference ID', 'Triage Status', 'Summary Note']],
        body: flaggedOnly.map(h => [
          h.entityName,
          h.category.replace(/_/g, ' '),
          `${h.matchScore}%`,
          h.openSanctionsId,
          h.analystTriage.replace(/_/g, ' '),
          h.notes
        ]),
        headStyles: { fillColor: [127, 29, 29], textColor: [255, 255, 255], fontSize: 7 },
        bodyStyles: { fontSize: 6.7, textColor: [30, 41, 59], cellPadding: 3.5 },
        alternateRowStyles: { fillColor: [254, 242, 242] }
      });
      y = (doc.lastAutoTable?.finalY ?? y + 80) + 16;
    }
  }

  // Section 6: Chain-of-Custody Evidence Register & Cloud Archives
  y = drawSectionHeading('SECTION 06', 'EVIDENCE REGISTER & CLOUD WEBPAGE ARCHIVES', y);

  const registerRows: string[][] = documents.map(d => [
    d.title,
    d.jurisdiction,
    d.documentType,
    d.evidenceTier.split('_')[0],
    d.analystReviewStatus.replace(/_/g, ' '),
    `${d.chainOfCustodySha256.slice(0, 16)}...`
  ]);

  if (includeCloudArchives && includedArchives.length > 0) {
    includedArchives.forEach(a => {
      registerRows.push([
        `[CLOUD] ${a.title}`,
        a.jurisdiction,
        a.documentType,
        a.evidenceTier.split('_')[0],
        a.status,
        `${a.sha256Digest.slice(0, 16)}...`
      ]);
    });
  }

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Document / Archive Title', 'Juris.', 'Type', 'Tier', 'Status', 'SHA-256 Digest']],
    body: registerRows,
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7 },
    bodyStyles: { fontSize: 6.6, textColor: [30, 41, 59], cellPadding: 3.3 },
    columnStyles: {
      0: { cellWidth: 'auto', fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 92 },
      3: { cellWidth: 26, halign: 'center' },
      4: { cellWidth: 74 },
      5: { cellWidth: 72 }
    },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 120) + 18;

  // Section 7: Recommended Legal Filings & Certification Block
  y = drawSectionHeading('SECTION 07', 'RECOMMENDED STATUTORY ACTIONS & CERTIFICATION BLOCK', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Action', 'Jurisdiction', 'Legal Basis', 'Objective']],
    body: [
      [
        'Negative Certificate (Attestation négative)',
        'Geneva, CH',
        'ORC Art. 11 (RS 221.411)',
        'Official certification confirming non-existence of Archon Holdings SA in Geneva RC.'
      ],
      [
        'Mutual Legal Assistance / Letter Rogatory',
        'Bern, CH',
        'Swiss IMAC / EIMP (SR 351.1)',
        'Judicial verification of purported bank coordinates and authenticated Form A records.'
      ],
      [
        'BOTA 2023 Legitimate-Interest Petition',
        'Cayman Islands',
        'BOTA 2023 s.21',
        'Beneficial ownership filing for Apex Meridian Capital Ltd (CR-329841).'
      ],
      [
        'Section 56 Statutory BO Notice & Bank Request',
        'Malaysia',
        'Companies Act 2016 s.56 / BNM / FSA',
        'Confirm nominee BO disclosure and obtain certified 2017 CIMB savings closure dossier.'
      ]
    ],
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.2 },
    bodyStyles: { fontSize: 7, textColor: [30, 41, 59], cellPadding: 3.8 },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 110) + 18;
  y = ensureSpace(y, 112);

  // Formal sign-off block for counsel/commissioner
  doc.setFillColor(248, 250, 252);
  doc.rect(marginX, y, contentWidth, 102, 'F');
  doc.setDrawColor(100, 116, 139);
  doc.rect(marginX, y, contentWidth, 102, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('ANALYST / COUNSEL CERTIFICATION & EXHIBIT ATTESTATION (FOR EXECUTION WITH ORIGINALS)', marginX + 10, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(51, 65, 85);
  doc.text(`Prepared By: ${preparedBy}`, marginX + 10, y + 32);
  doc.text(`Payload SHA-256 Digest (not raw PDF bytes): ${reportHash}`, marginX + 10, y + 44);

  const lineY = y + 76;
  doc.setDrawColor(148, 163, 184);
  doc.line(marginX + 10, lineY, marginX + 180, lineY);
  doc.line(marginX + 205, lineY, marginX + 375, lineY);
  doc.line(marginX + 400, lineY, marginX + contentWidth - 10, lineY);

  doc.setFontSize(6.8);
  doc.text('Investigator / Analyst Signature & Date', marginX + 10, lineY + 11);
  doc.text('Advocate / Legal Counsel Review', marginX + 205, lineY + 11);
  doc.text('Commissioner for Oaths / Notary Seal', marginX + 400, lineY + 11);

  // Footers across all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 30, pageWidth - marginX, pageHeight - 30);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(100, 116, 139);
    doc.text(`DRAFT DOSSIER · VERIFY AGAINST ORIGINALS · Payload SHA-256: ${reportHash.slice(0, 22)}...`, marginX, pageHeight - 17);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - marginX - 48, pageHeight - 17);
  }

  const dateStamp = generatedAt.split('T')[0];
  const filename = `archon-forensic-dossier-${dateStamp}.pdf`;
  doc.save(filename);

  return {
    filename,
    pageCount,
    sha256: reportHash,
    gazetteCount: includedGazettes.length,
    archiveCount: includedArchives.length
  };
}

export interface NricGazettePdfRecord {
  gazetteNumber: string;
  publicationDate: string;
  type: string;
  officialTitle: string;
  appointeeName: string;
  excerpt: string;
  sourceLabel: 'LOCAL_FIXTURE' | 'CLOUD_VAULT';
  matchA: string;
  matchB: string;
}

export interface NricGazettePdfWebFinding {
  query: string;
  answer: string;
  savedAt: string;
  cached: boolean;
  sources: { url: string; title?: string }[];
}

export interface NricGazettePdfPayload {
  caseReference?: string;
  filterQuery?: string;
  profileA: {
    name: string;
    nric: string;
    sourceTag: string;
    validFormat: boolean;
    dobIso: string | null;
    stateCode: string;
    stateName: string;
    gender: string | null;
  };
  profileB: {
    name: string;
    nric: string;
    sourceTag: string;
    validFormat: boolean;
    dobIso: string | null;
    stateCode: string;
    stateName: string;
    gender: string | null;
  };
  dobDeltaDays: number | null;
  dobDeltaYears: string | null;
  stateCodeMismatch: boolean;
  levenshteinDist: number | null;
  isPhoneticMatch: boolean | null;
  jpnFixtureStatement: string;
  gazetteRecords: NricGazettePdfRecord[];
  webFindings: NricGazettePdfWebFinding[];
}

/**
 * Generates and downloads a formatted forensic PDF report covering Malaysian NRIC
 * comparison, JPN identity mismatch alert audit, collected public gazette (warkah/warta)
 * records, and any cached free-tier public web verification findings.
 */
export async function exportNricGazetteVerificationPdf(
  payload: NricGazettePdfPayload
): Promise<{ filename: string; pageCount: number; sha256: string }> {
  const generatedAt = new Date().toISOString();
  const caseRef = payload.caseReference ?? 'FORENSIC-CH-2026';
  const reportHash = await sha256Hex(JSON.stringify({ generatedAt, caseRef, ...payload }));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;

  const ensureSpace = (currentY: number, needed: number): number => {
    if (currentY + needed > pageHeight - 48) {
      doc.addPage();
      return 48;
    }
    return currentY;
  };

  // Top Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ARCHON FORENSIC PLATFORM  ·  MALAYSIAN NRIC, JPN ALERT & WARKAH / GAZETTE AUDIT', marginX, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Gazette (Warkah) & Identity Mismatch Forensic Report', marginX, 50);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Case Ref: ${caseRef}  |  Generated: ${generatedAt}  |  Records: ${payload.gazetteRecords.length}` +
      (payload.filterQuery ? `  |  Filter: "${payload.filterQuery}"` : ''),
    marginX,
    70
  );

  // Critical Honest Boundary Banner
  let y = 102;
  doc.setFillColor(254, 226, 226);
  doc.setDrawColor(185, 28, 28);
  doc.rect(marginX, y, contentWidth, 42, 'FD');
  doc.setTextColor(127, 29, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('MANDATORY EVIDENTIARY BOUNDARY — NO LIVE JPN / MACC BIOMETRIC API', marginX + 10, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  const disclaimerLines = doc.splitTextToSize(
    'This report is generated strictly from local workspace data, user-supplied inputs, and cached public web searches. It has zero live connection to Jabatan Pendaftaran Negara (JPN), MACC, SSM, courts, or biometric fingerprint registries. All fixture statements require certified official extracts.',
    contentWidth - 20
  );
  doc.text(disclaimerLines, marginX + 10, y + 26);
  y += 58;

  // Section 1: Side-by-Side NRIC Comparison
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Side-by-Side Malaysian NRIC Structural Comparison', marginX, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Field', `Profile A (${payload.profileA.sourceTag})`, `Profile B (${payload.profileB.sourceTag})`]],
    body: [
      ['NRIC Number', payload.profileA.nric, payload.profileB.nric],
      ['Declared Name', payload.profileA.name, payload.profileB.name],
      ['Syntax Valid', payload.profileA.validFormat ? 'YES (syntax only)' : 'INVALID', payload.profileB.validFormat ? 'YES (syntax only)' : 'INVALID'],
      ['Decoded DOB (ISO)', payload.profileA.dobIso ?? 'N/A', payload.profileB.dobIso ?? 'N/A'],
      ['Birth-State Code (PB)', `${payload.profileA.stateCode || '--'} (${payload.profileA.stateName})`, `${payload.profileB.stateCode || '--'} (${payload.profileB.stateName})`],
      ['Gender Parity', payload.profileA.gender ?? 'N/A', payload.profileB.gender ?? 'N/A']
    ],
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.6 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59], cellPadding: 4 },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 110) + 14;

  // Divergence metrics strip
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['DOB Calendar Delta', 'State-Code Divergence', 'Name Edit Distance', 'Phonetic Match']],
    body: [[
      payload.dobDeltaDays !== null ? `${payload.dobDeltaDays.toLocaleString()} days (${payload.dobDeltaYears ?? ''})` : 'N/A',
      payload.stateCodeMismatch ? `YES (${payload.profileA.stateCode} vs ${payload.profileB.stateCode})` : 'NO',
      payload.levenshteinDist !== null ? `${payload.levenshteinDist} chars` : 'N/A',
      payload.isPhoneticMatch === null ? 'N/A' : payload.isPhoneticMatch ? 'YES (Soundex)' : 'NO'
    ]],
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 7.2 },
    bodyStyles: { fontSize: 7.3, textColor: [15, 23, 42], fontStyle: 'bold', cellPadding: 4 }
  });

  y = (doc.lastAutoTable?.finalY ?? y + 40) + 18;
  y = ensureSpace(y, 120);

  // Section 2: JPN Biometric Mismatch Alert Audit
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. JPN Biometric Identity Mismatch Alert Audit', marginX, y);
  y += 10;

  const statementLines = doc.splitTextToSize(payload.jpnFixtureStatement, contentWidth - 20);
  const boxH = Math.max(54, statementLines.length * 10 + 36);
  y = ensureSpace(y, boxH + 10);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(185, 28, 28);
  doc.rect(marginX, y, contentWidth, boxH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(153, 27, 27);
  doc.text('STATUS: REQUIRES OFFICIAL JPN / COURT VERIFICATION  [LOCAL DEMO FIXTURE TEXT]', marginX + 10, y + 14);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.3);
  doc.setTextColor(51, 65, 85);
  doc.text(statementLines, marginX + 10, y + 27);
  y += boxH + 16;

  // Section 3: Collected Gazette (Warkah / Warta Kerajaan) Records
  y = ensureSpace(y, 80);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`3. Collected Malaysian Public Gazette (Warkah / Warta) Records (${payload.gazetteRecords.length})`, marginX, y);
  y += 8;

  if (payload.gazetteRecords.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No gazette records matched the active filter.', marginX, y + 12);
    y += 28;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Ref / Date', 'Source', 'Title & Appointee', 'Match A', 'Match B', 'Excerpt Summary']],
      body: payload.gazetteRecords.map(r => [
        `${r.gazetteNumber}\n${r.publicationDate}`,
        r.sourceLabel === 'LOCAL_FIXTURE' ? 'Fixture' : 'Cloud Vault',
        `${r.officialTitle}\n(${r.appointeeName})`,
        r.matchA,
        r.matchB,
        r.excerpt.slice(0, 260)
      ]),
      columnStyles: {
        0: { cellWidth: 74 },
        1: { cellWidth: 50 },
        2: { cellWidth: 112 },
        3: { cellWidth: 46 },
        4: { cellWidth: 46 },
        5: { cellWidth: contentWidth - 328 }
      },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 6.9 },
      bodyStyles: { fontSize: 6.6, textColor: [30, 41, 59], cellPadding: 3.5, valign: 'top' },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });
    y = (doc.lastAutoTable?.finalY ?? y + 100) + 18;
  }

  // Section 4: Cached / Live Public Web Verification Findings
  if (payload.webFindings.length > 0) {
    y = ensureSpace(y, 80);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`4. Public Web Check Findings (${payload.webFindings.length})`, marginX, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Query', 'Retrieved / Cached', 'Summary & Citations']],
      body: payload.webFindings.map(f => [
        f.query,
        `${f.cached ? 'CACHED' : 'LIVE'}\n${f.savedAt.slice(0, 19).replace('T', ' ')}`,
        `${f.answer.slice(0, 650)}${
          f.sources.length > 0 ? `\n\nSources:\n${f.sources.slice(0, 5).map(s => `- ${s.title ? `${s.title}: ` : ''}${s.url}`).join('\n')}` : ''
        }`
      ]),
      columnStyles: {
        0: { cellWidth: 120 },
        1: { cellWidth: 78 },
        2: { cellWidth: contentWidth - 198 }
      },
      headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 7 },
      bodyStyles: { fontSize: 6.6, textColor: [30, 41, 59], cellPadding: 3.5, valign: 'top' },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });
    y = (doc.lastAutoTable?.finalY ?? y + 80) + 18;
  }

  // Certification & Sign-off Block
  y = ensureSpace(y, 92);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(100, 116, 139);
  doc.rect(marginX, y, contentWidth, 82, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('VERIFICATION CERTIFICATION & CHAIN-OF-CUSTODY HASH', marginX + 10, y + 15);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(51, 65, 85);
  doc.text(`Payload SHA-256 Digest (not raw PDF bytes): ${reportHash}`, marginX + 10, y + 29);

  const lineY = y + 58;
  doc.setDrawColor(148, 163, 184);
  doc.line(marginX + 10, lineY, marginX + 220, lineY);
  doc.line(marginX + 270, lineY, marginX + contentWidth - 10, lineY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('Investigator Signature & Date', marginX + 10, lineY + 11);
  doc.text('Legal Counsel / Commissioner Review', marginX + 270, lineY + 11);

  // Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 30, pageWidth - marginX, pageHeight - 30);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`UNVERIFIED LOCAL AUDIT · CONFIRM WITH JPN & lom.agc.gov.my · Payload: ${reportHash.slice(0, 16)}…`, marginX, pageHeight - 17);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - marginX - 48, pageHeight - 17);
  }

  const filename = `archon-nric-gazette-warkah-${generatedAt.slice(0, 10)}.pdf`;
  doc.save(filename);

  return { filename, pageCount, sha256: reportHash };
}

