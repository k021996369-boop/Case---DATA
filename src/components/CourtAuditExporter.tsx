/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  Copy,
  Check,
  ArrowLeft,
  Landmark,
  Loader2,
  ShieldCheck,
  BookOpen,
  AlertTriangle
} from 'lucide-react';
import {
  INITIAL_ENTITIES,
  INITIAL_EDGES,
  INITIAL_DOCUMENTS,
  INITIAL_SANCTIONS_PEP_HITS,
  SHAB_MUTATIONS,
  GANESAM_MINISTERIAL_DOSSIER
} from '../data/caseStudyData';
import { useAuth } from '../contexts/AuthContext';
import { EvidenceArchiveRecord, listEvidenceArchives } from '../services/evidenceArchiveService';
import {
  exportComprehensiveForensicReportPdf,
  GazetteEntryForPdf
} from '../services/pdfExporter';

interface CourtAuditExporterProps {
  onBack: () => void;
  onOpenWalkthrough?: () => void;
  onOpenVault?: () => void;
}

export const CourtAuditExporter: React.FC<CourtAuditExporterProps> = ({
  onBack,
  onOpenWalkthrough,
  onOpenVault
}) => {
  const { user } = useAuth();

  const [caseReference, setCaseReference] = useState('FORENSIC-CH-KY-MY-2026-891');
  const [preparedBy, setPreparedBy] = useState(
    user?.displayName || user?.email || 'Archon Forensic Workspace Analyst'
  );
  const [includeGazettes, setIncludeGazettes] = useState(true);
  const [includeShabMutations, setIncludeShabMutations] = useState(true);
  const [includeDualIdentity, setIncludeDualIdentity] = useState(true);
  const [includeSanctions, setIncludeSanctions] = useState(true);
  const [includeCloudArchives, setIncludeCloudArchives] = useState(true);

  const [cloudArchives, setCloudArchives] = useState<EvidenceArchiveRecord[]>([]);
  const [loadingArchives, setLoadingArchives] = useState(false);

  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportResult, setExportResult] = useState<{
    filename: string;
    pageCount: number;
    sha256: string;
    gazetteCount: number;
    archiveCount: number;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedDigest, setCopiedDigest] = useState(false);

  useEffect(() => {
    if (user?.displayName || user?.email) {
      setPreparedBy(user.displayName || user.email || 'Archon Forensic Workspace Analyst');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user?.uid) {
      setCloudArchives([]);
      return;
    }
    setLoadingArchives(true);
    listEvidenceArchives(user.uid)
      .then(records => {
        if (active) setCloudArchives(records);
      })
      .catch(() => {
        if (active) setCloudArchives([]);
      })
      .finally(() => {
        if (active) setLoadingArchives(false);
      });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  const combinedGazettes = useMemo<GazetteEntryForPdf[]>(() => {
    const myGazettes: GazetteEntryForPdf[] = GANESAM_MINISTERIAL_DOSSIER.gazetteRecords.map(g => ({
      gazetteNumber: g.gazetteNumber,
      jurisdiction: g.jurisdiction,
      type: g.type,
      publicationDate: g.publicationDate,
      title: g.officialTitle,
      authority: g.appointingAuthority,
      statute: g.governingStatute,
      excerpt: g.verbatimExcerpt,
      sha256: g.sourceHashSha256,
      sourceLabel: 'Case Fixture'
    }));

    const shabGazettes: GazetteEntryForPdf[] = includeShabMutations
      ? SHAB_MUTATIONS.map(m => ({
          gazetteNumber: m.publicationId,
          jurisdiction: 'CH',
          type: `SHAB_${m.rubric}`,
          publicationDate: m.date,
          title: `${m.companyName} — ${m.rubricLabel}`,
          authority: `Swiss SHAB / SOGC (${m.canton})`,
          statute: `UID ${m.entityUid}`,
          excerpt: m.summary,
          sha256: `shab-${m.publicationId}`,
          sourceLabel: 'Case Fixture'
        }))
      : [];

    const cloudGazettes: GazetteEntryForPdf[] = cloudArchives
      .filter(a => a.documentType === 'GOVERNMENT_GAZETTE' || a.documentType === 'SHAB_XML')
      .map(a => ({
        gazetteNumber: a.id.slice(0, 18),
        jurisdiction: a.jurisdiction,
        type: a.documentType,
        publicationDate:
          a.createdAt && typeof a.createdAt.toDate === 'function'
            ? a.createdAt.toDate().toISOString().split('T')[0]
            : 'Archived',
        title: a.title,
        authority: a.sourceUrl || 'User Cloud Archive',
        statute: a.evidenceTier,
        excerpt: a.capturedExcerpt || a.notes || 'Archived gazette metadata record.',
        sha256: a.sha256Digest,
        sourceLabel: 'Cloud Archive'
      }));

    return [...myGazettes, ...shabGazettes, ...cloudGazettes];
  }, [cloudArchives, includeShabMutations]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setExportError(null);
    setExportResult(null);
    try {
      const result = await exportComprehensiveForensicReportPdf({
        caseReference: caseReference.trim() || 'FORENSIC-CH-KY-MY-2026-891',
        preparedBy: preparedBy.trim() || 'Archon Forensic Workspace Analyst',
        includeGazettes,
        includeShabMutations,
        includeDualIdentity,
        includeSanctions,
        includeCloudArchives,
        entities: INITIAL_ENTITIES,
        documents: INITIAL_DOCUMENTS,
        gazettes: combinedGazettes,
        sanctionsHits: INITIAL_SANCTIONS_PEP_HITS,
        dossier: GANESAM_MINISTERIAL_DOSSIER,
        cloudArchives
      });
      setExportResult(result);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to generate forensic PDF dossier.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopyDigest = async (digest: string) => {
    await navigator.clipboard.writeText(digest);
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2000);
  };

  const handleDownloadJson = () => {
    const reportData = {
      investigationCase: 'Archon Holdings SA / Arkion SA Cross-Border Forensic Dossier',
      caseId: caseReference,
      generatedDate: new Date().toISOString(),
      preparedBy,
      evidentiaryNotice:
        'Draft dossier compiled from local workspace records and user-archived items. Attach certified originals prior to formal submission.',
      disambiguationSummary: {
        archonGeneva: 'NO_PUBLIC_ZEFIX_RECORD (T4 uncorroborated)',
        arkionSa: 'CHE-101.693.512 (voluntary liquidation, erased 3 Feb 2025; Fribourg branch CHE-154.209.843)',
        arkionTrusteesSa: 'CHE-110.050.632 (Art. 731b CO dissolution 31 Aug 2026, SHAB 3 Nov 2026)',
        archonHoldingsUk: '12584584 (Members Voluntary Liquidation, 3 directors — not 13 court-ordered)',
        archonHoldingsHk: 'BRN 80340183 (incorporated 7 May 2026; no public nexus established)'
      },
      gazettes: combinedGazettes,
      entities: INITIAL_ENTITIES,
      relationships: INITIAL_EDGES,
      evidenceVault: INITIAL_DOCUMENTS,
      cloudArchivesCount: cloudArchives.length
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archon-forensic-audit-dossier-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-lg p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Workspace</span>
          </button>
          {onOpenWalkthrough && (
            <button
              onClick={onOpenWalkthrough}
              className="flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>How We Got Here</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono border border-slate-700 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print View</span>
          </button>

          <button
            onClick={() => void handleExportPdf()}
            disabled={exportingPdf}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold rounded text-xs transition-colors shadow-sm disabled:opacity-60"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>{exportingPdf ? 'Generating PDF...' : 'Export Forensic PDF'}</span>
          </button>
        </div>
      </div>

      {/* PDF Bundle Builder Configuration Panel */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Comprehensive Forensic PDF Bundle Builder</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compiles methodology, entity disambiguation, official gazettes, dual-identity metrics, screening alerts, evidence hashes, and counsel sign-off lines into a single SHA-256 stamped PDF.
            </p>
          </div>
          {loadingArchives ? (
            <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <Loader2 className="w-3 h-3 animate-spin" />
              Loading cloud archives...
            </span>
          ) : (
            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded whitespace-nowrap">
              {user ? `${cloudArchives.length} cloud archive(s) ready` : 'Sign in to bundle cloud archives'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
          <div>
            <label className="text-slate-400 block text-[10px] uppercase mb-1">Case Reference</label>
            <input
              type="text"
              value={caseReference}
              onChange={e => setCaseReference(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded px-3 py-1.5 text-slate-100 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-slate-400 block text-[10px] uppercase mb-1">Prepared By (Sign-Off Line)</label>
            <input
              type="text"
              value={preparedBy}
              onChange={e => setPreparedBy(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded px-3 py-1.5 text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeGazettes}
              onChange={e => setIncludeGazettes(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Official MY Gazettes ({GANESAM_MINISTERIAL_DOSSIER.gazetteRecords.length})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeShabMutations}
              onChange={e => setIncludeShabMutations(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Swiss SHAB / SOGC ({SHAB_MUTATIONS.length})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDualIdentity}
              onChange={e => setIncludeDualIdentity(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Dual-Identity Analysis (1989 vs 1996)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSanctions}
              onChange={e => setIncludeSanctions(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Flagged Screening Alerts</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCloudArchives}
              onChange={e => setIncludeCloudArchives(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Cloud Webpage Archives ({cloudArchives.length})</span>
          </label>
        </div>

        {exportError && (
          <div className="p-3 rounded bg-red-950/50 border border-red-800 text-xs text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{exportError}</span>
          </div>
        )}

        {exportResult && (
          <div className="p-3 rounded bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono">
            <div>
              <strong>Exported:</strong> {exportResult.filename} ({exportResult.pageCount} pages,{' '}
              {exportResult.gazetteCount} gazettes, {exportResult.archiveCount} cloud archives)
            </div>
            <button
              onClick={() => void handleCopyDigest(exportResult.sha256)}
              className="flex items-center gap-1 text-emerald-300 hover:text-white shrink-0"
            >
              {copiedDigest ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedDigest ? 'SHA-256 Copied' : `Copy Digest (${exportResult.sha256.slice(0, 10)}...)`}</span>
            </button>
          </div>
        )}
      </div>

      {/* Formal Printable Audit Report Body */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg p-8 sm:p-12 space-y-8 print:border-none print:p-0 print:bg-white print:text-black">
        {/* Document Header */}
        <div className="border-b border-slate-800 print:border-neutral-300 pb-6 space-y-3">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-amber-400 print:text-amber-800">
                COUNSEL-READY DRAFT FORENSIC DOSSIER
              </div>
              <h1 className="text-2xl font-extrabold text-white print:text-black mt-1">
                Investigation Audit Report &amp; Gazette Schedule
              </h1>
              <div className="text-xs text-slate-400 print:text-neutral-600 mt-1">
                Cross-Border Entity Verification &amp; Evidence-First Tracing (CH / UK / HK / KY / MY)
              </div>
            </div>
            <div className="text-left sm:text-right text-xs font-mono text-slate-400 print:text-neutral-600">
              <div>Ref: {caseReference}</div>
              <div>Prepared: {preparedBy}</div>
              <div>Status: DRAFT — ATTACH CERTIFIED ORIGINALS</div>
            </div>
          </div>
        </div>

        {/* Admissibility Notice */}
        <div className="bg-amber-950/30 print:bg-neutral-50 border border-amber-700/50 print:border-neutral-300 rounded p-4 text-xs text-amber-200/90 print:text-black leading-relaxed">
          <strong>Evidentiary &amp; Admissibility Notice:</strong> This report compiles local case-study fixtures, deterministic validation results, and any records you have archived in the Cloud Vault. It is designed to help prepare a counsel-ready review bundle, <strong>not</strong> to replace certified registry extracts, notarized court exhibits, or official government gazettes required for court admissibility.
        </div>

        {/* Section 1: Executive Findings & Disambiguation */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wide text-slate-200 print:text-black border-b border-slate-800 print:border-neutral-300 pb-1">
            01. Executive Summary &amp; Cross-Jurisdiction Disambiguation
          </h2>
          <div className="bg-slate-900/70 print:bg-neutral-50 border border-slate-800 print:border-neutral-300 rounded p-4 text-xs text-slate-300 print:text-black leading-relaxed space-y-2">
            <p>
              <strong>Finding 1.1 (No Verified Geneva SA):</strong> Checks for &quot;Archon Holdings SA&quot; in Geneva return zero verified public registry matches in Zefix or the Geneva Cantonal Commercial Register. Under Swiss TLPA (SR 955.3, effective 1 Oct 2026), beneficial ownership records remain closed to the general public.
            </p>
            <p>
              <strong>Finding 1.2 (Swiss Arkion Entities):</strong> <strong>Arkion SA</strong> (<span className="font-mono">CHE-101.693.512</span>, Fribourg branch <span className="font-mono">CHE-154.209.843</span>) entered voluntary dissolution and was erased on <strong>3 Feb 2025</strong>. <strong>Arkion Trustees SA</strong> (<span className="font-mono">CHE-110.050.632</span>, Rue Saint-Pierre 18, Fribourg) was dissolved on <strong>31 Aug 2026</strong> under Swiss CO Art. 731b (SHAB 3 Nov 2026).
            </p>
            <p>
              <strong>Finding 1.3 (UK &amp; Hong Kong Separate Companies):</strong> UK <strong>Archon Holdings Limited</strong> (<span className="font-mono">12584584</span>) lists <strong>3 directors</strong> (Jason Belcher, Jeff Raymond DeYoung, Catherine Mary Rawlin) in Members&apos; Voluntary Liquidation (not court-ordered winding up or 13 directors). Hong Kong <strong>Archon Holdings Limited</strong> (<span className="font-mono">BRN 80340183</span>, incorporated <strong>7 May 2026</strong>) is a private company limited by shares with no public registry link to the UK, Swiss, or Cayman entities.
            </p>
          </div>
        </div>

        {/* Section 2: Official Gazettes Schedule */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 print:border-neutral-300 pb-1">
            <h2 className="text-sm font-bold font-mono uppercase tracking-wide text-slate-200 print:text-black flex items-center gap-2">
              <Landmark className="w-4 h-4 text-purple-400 print:text-purple-800" />
              <span>02. Official Gazettes Schedule (MY Warta Kerajaan, CH SHAB &amp; Cloud Archives)</span>
            </h2>
            {onOpenVault && (
              <button
                onClick={onOpenVault}
                className="text-[11px] font-mono text-amber-400 hover:text-amber-300 print:hidden"
              >
                + Archive another certified gazette in Cloud Vault
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-800 print:border-neutral-300 text-slate-400 print:text-neutral-600 bg-slate-900/60 print:bg-neutral-100">
                  <th className="py-2 px-3">Gazette Ref</th>
                  <th className="py-2 px-3">Juris.</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Title &amp; Statute</th>
                  <th className="py-2 px-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-neutral-200 text-slate-300 print:text-black">
                {combinedGazettes.map((g, i) => (
                  <tr key={`${g.gazetteNumber}-${i}`}>
                    <td className="py-2.5 px-3 font-bold text-purple-300 print:text-purple-900 whitespace-nowrap">
                      {g.gazetteNumber}
                    </td>
                    <td className="py-2.5 px-3">{g.jurisdiction}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">{g.publicationDate}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-semibold text-white print:text-black">{g.title}</div>
                      <div className="text-[11px] text-slate-400 print:text-neutral-600">{g.statute}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] border ${
                          g.sourceLabel === 'Cloud Archive'
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {g.sourceLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Deterministic Forensic Violations */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wide text-slate-200 print:text-black border-b border-slate-800 print:border-neutral-300 pb-1">
            03. Deterministic Forensic Gate Checks
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-800 print:border-neutral-300 text-slate-400 print:text-neutral-600 bg-slate-900/60 print:bg-neutral-100">
                  <th className="py-2 px-3">Rule ID</th>
                  <th className="py-2 px-3">Evaluated Input</th>
                  <th className="py-2 px-3">Result</th>
                  <th className="py-2 px-3">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-neutral-200 text-slate-300 print:text-black">
                <tr>
                  <td className="py-2.5 px-3 font-bold text-red-400">IBAN_MOD97_FAIL</td>
                  <td className="py-2.5 px-3">CH9300767000USD000001</td>
                  <td className="py-2.5 px-3 text-red-400">CHECKSUM_FAIL</td>
                  <td className="py-2.5 px-3 font-sans">
                    Contains non-numeric &quot;USD&quot; token in Swiss BBAN. ISO 7064 MOD-97 returns remainder 31 (expected 1).
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-amber-400">WEEKEND_EXECUTION</td>
                  <td className="py-2.5 px-3">2017-10-14</td>
                  <td className="py-2.5 px-3 text-amber-400">ANOMALY_FLAGGED</td>
                  <td className="py-2.5 px-3 font-sans">
                    Saturday date; Swiss private banks and notaries are closed.
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-red-400">STATUTE_MISMATCH</td>
                  <td className="py-2.5 px-3">AMLA Art. 9</td>
                  <td className="py-2.5 px-3 text-red-400">STATUTORY_MISMATCH</td>
                  <td className="py-2.5 px-3 font-sans">
                    AMLA Art. 9 covers MROS reporting duty rather than CDB 20 Art. 27 KYC declarations.
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-amber-400">IDENTITY_DOB_DELTA</td>
                  <td className="py-2.5 px-3">1989-10-14 vs 1996-09-06</td>
                  <td className="py-2.5 px-3 text-amber-400">2,519 DAYS</td>
                  <td className="py-2.5 px-3 font-sans">
                    Patronymic variant Ganesam vs Ganesan (edit distance 1, Soundex G525). Requires certified JPN / court records to verify legal status.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Sign-off Block */}
        <div className="border-t border-slate-800 print:border-neutral-300 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-slate-500 font-mono">
          <div>Archon Forensic Intelligence Platform · Draft Review Bundle</div>
          <div>Use &quot;Export Forensic PDF&quot; for full multi-page SHA-256 report</div>
        </div>
      </div>
    </div>
  );
};
