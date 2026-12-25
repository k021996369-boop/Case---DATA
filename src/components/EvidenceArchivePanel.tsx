/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  ArchiveDocumentType,
  ArchiveEvidenceTier,
  ArchiveFormat,
  ArchiveJurisdiction,
  ArchiveLegalAccessTier,
  BLUEPRINT_LIMITS,
  createEvidenceArchive,
  deleteEvidenceArchive,
  EvidenceArchiveRecord,
  listEvidenceArchives,
  updateEvidenceArchiveStatus
} from '../services/evidenceArchiveService';
import { exportWebpageArchiveRecordPdf } from '../services/pdfExporter';

const JURISDICTION_OPTIONS: ArchiveJurisdiction[] = [
  'MY',
  'MY-SBH',
  'MY-SWK',
  'MY-LBN',
  'CH',
  'KY',
  'SG',
  'UK',
  'US-NY',
  'US',
  'GB',
  'GLOBAL'
];

const DOC_TYPE_OPTIONS: ArchiveDocumentType[] = [
  'WEBPAGE_ARCHIVE',
  'SAVED_PDF_METADATA',
  'GOVERNMENT_GAZETTE',
  'CERTIFIED_EXTRACT',
  'SSM_E_INFO',
  'SHAB_XML',
  'CAYMAN_CERT_OF_GOOD_STANDING',
  'BANK_KYC_FORM_A',
  'SWIFT_MT103',
  'HIGH_COURT_INJUNCTION',
  'LHDN_TAX_ASSESSMENT',
  'CIVIL_REGISTRY_CERTIFICATE'
];

export const EvidenceArchivePanel: React.FC = () => {
  const { user, authReady, isSigningIn, authNotice, signIn } = useAuth();
  const [archives, setArchives] = useState<EvidenceArchiveRecord[]>([]);
  const [selectedArchive, setSelectedArchive] = useState<EvidenceArchiveRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Confirm modal state for destructive delete / immutable seal
  const [confirmAction, setConfirmAction] = useState<{
    type: 'seal' | 'delete';
    record: EvidenceArchiveRecord;
  } | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [jurisdiction, setJurisdiction] = useState<ArchiveJurisdiction>('MY');
  const [documentType, setDocumentType] = useState<ArchiveDocumentType>('WEBPAGE_ARCHIVE');
  const [evidenceTier, setEvidenceTier] = useState<ArchiveEvidenceTier>('T3_SECONDARY_OPEN_SOURCE');
  const [legalAccessTier, setLegalAccessTier] = useState<ArchiveLegalAccessTier>('PUBLIC_OPEN');
  const [archiveFormat, setArchiveFormat] = useState<ArchiveFormat>('BOTH');
  const [capturedExcerpt, setCapturedExcerpt] = useState('');
  const [notes, setNotes] = useState('');
  const [statusOnCreate, setStatusOnCreate] = useState<'ACTIVE' | 'FLAGGED'>('ACTIVE');

  const fetchArchives = useCallback(async () => {
    if (!user?.uid) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const items = await listEvidenceArchives(user.uid);
      setArchives(items);
      setSelectedArchive(prev => (prev ? items.find(i => i.id === prev.id) ?? items[0] ?? null : items[0] ?? null));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load archived proofs.');
    } finally {
      setIsLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    if (authReady && user?.uid) {
      void fetchArchives();
    } else if (authReady && !user) {
      setArchives([]);
      setSelectedArchive(null);
    }
  }, [authReady, user?.uid, fetchArchives]);

  const handleSaveArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setErrorMsg(null);
    setFeedback(null);

    if (!title.trim()) {
      setErrorMsg('Please enter a title for this archive snapshot.');
      return;
    }
    if (sourceUrl.trim() && !BLUEPRINT_LIMITS.URL_PATTERN.test(sourceUrl.trim())) {
      setErrorMsg('Source URL must begin with http:// or https:// (or be left blank).');
      return;
    }

    setIsSaving(true);
    try {
      const pdfFilename = `webpage-archive-${Date.now()}.pdf`;
      const created = await createEvidenceArchive(user.uid, {
        title,
        sourceUrl,
        jurisdiction,
        documentType,
        evidenceTier,
        legalAccessTier,
        archiveFormat,
        capturedExcerpt,
        pdfFilename,
        notes,
        status: statusOnCreate
      });
      setTitle('');
      setSourceUrl('');
      setCapturedExcerpt('');
      setNotes('');
      setFeedback(`Saved "${created.title}" to cloud archive with SHA-256 ${created.sha256Digest.slice(0, 12)}...`);
      await fetchArchives();
      setSelectedArchive(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save archive.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, record } = confirmAction;
    setConfirmAction(null);
    setErrorMsg(null);
    try {
      if (type === 'seal') {
        await updateEvidenceArchiveStatus(record.id, 'SEALED', record.notes);
        setFeedback(`"${record.title}" is now permanently SEALED (immutable).`);
      } else {
        await deleteEvidenceArchive(record.id);
        setFeedback(`Deleted unsealed archive "${record.title}".`);
      }
      await fetchArchives();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const handleDownloadPdf = (record: EvidenceArchiveRecord) => {
    const filename = exportWebpageArchiveRecordPdf(record);
    setFeedback(`Downloaded PDF snapshot: ${filename}`);
  };

  const copyHash = (hash: string) => {
    void navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  if (!authReady) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 text-center text-xs font-mono text-slate-400">
        Checking account session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mx-auto">
          <Archive className="w-6 h-6 text-purple-400" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h3 className="text-base font-bold text-white">Sign in to Save Webpage Archives</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Store webpage excerpts, source URLs, SHA-256 digests, and saved-PDF snapshots privately in your personal cloud database. Every record stays strictly bound to your account and can be sealed immutably.
          </p>
        </div>
        {authNotice && (
          <div className="text-xs font-mono text-amber-300 bg-amber-950/30 border border-amber-800/50 rounded p-2.5 max-w-md mx-auto">
            {authNotice}
          </div>
        )}
        <div>
          <GoogleSignInButton onClick={signIn} disabled={isSigningIn} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Capture Form */}
      <form
        onSubmit={handleSaveArchive}
        className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Archive className="w-4 h-4 text-purple-400" />
              <span>Capture Webpage Proof or Saved-PDF Metadata</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Text snapshots are SHA-256 hashed in-browser and saved privately to your account (max 20,000 chars per excerpt; PDFs are generated client-side).
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Account: {user.email}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded bg-red-950/40 border border-red-800/60 text-xs font-mono text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="break-words">{errorMsg}</span>
          </div>
        )}

        {feedback && (
          <div className="p-3 rounded bg-emerald-950/40 border border-emerald-800/60 text-xs font-mono text-emerald-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase block">
              Archive Title *
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Zefix Negative Search Result — Archon Holdings SA"
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase block">
              Source Webpage URL (http/https)
            </label>
            <input
              type="url"
              maxLength={BLUEPRINT_LIMITS.URL_MAX}
              value={sourceUrl}
              onChange={e => setSourceUrl(e.target.value)}
              placeholder="https://www.zefix.ch/..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">Jurisdiction</label>
            <select
              value={jurisdiction}
              onChange={e => setJurisdiction(e.target.value as ArchiveJurisdiction)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              {JURISDICTION_OPTIONS.map(j => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">Doc Type</label>
            <select
              value={documentType}
              onChange={e => setDocumentType(e.target.value as ArchiveDocumentType)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              {DOC_TYPE_OPTIONS.map(t => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">Evidence Tier</label>
            <select
              value={evidenceTier}
              onChange={e => setEvidenceTier(e.target.value as ArchiveEvidenceTier)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              <option value="T1_OFFICIAL_REGISTRY">T1 Official</option>
              <option value="T2_THIRD_PARTY_PRIMARY">T2 Primary</option>
              <option value="T3_SECONDARY_OPEN_SOURCE">T3 Open Source</option>
              <option value="T4_UNCORROBORATED">T4 Uncorroborated</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">Access Tier</label>
            <select
              value={legalAccessTier}
              onChange={e => setLegalAccessTier(e.target.value as ArchiveLegalAccessTier)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              <option value="PUBLIC_OPEN">Public Open</option>
              <option value="BULK_LEAK_ARCHIVE">Leak Archive</option>
              <option value="REGULATED_LEGITIMATE_INTEREST">Legit. Interest</option>
              <option value="CLOSED_STATUTORY_WALL">Closed Wall</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">Format / Status</label>
            <select
              value={archiveFormat}
              onChange={e => setArchiveFormat(e.target.value as ArchiveFormat)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              <option value="BOTH">Webpage + PDF</option>
              <option value="WEBPAGE_SNAPSHOT">Webpage Only</option>
              <option value="PDF_METADATA">PDF Metadata</option>
            </select>
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-mono text-slate-400 uppercase">
              Captured Webpage Text / Record Excerpt
            </label>
            <span className="text-[10px] font-mono text-slate-500">
              {capturedExcerpt.length} / {BLUEPRINT_LIMITS.EXCERPT_MAX}
            </span>
          </div>
          <textarea
            rows={4}
            maxLength={BLUEPRINT_LIMITS.EXCERPT_MAX}
            value={capturedExcerpt}
            onChange={e => setCapturedExcerpt(e.target.value)}
            placeholder="Paste the exact webpage text, registry extract, gazette excerpt, or saved-PDF summary you want hashed and archived..."
            className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs items-end">
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase block">Analyst Notes</label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Context, limitations, or follow-up filing required..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase block">Initial Flag</label>
            <select
              value={statusOnCreate}
              onChange={e => setStatusOnCreate(e.target.value as 'ACTIVE' | 'FLAGGED')}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="FLAGGED">FLAGGED</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isSaving ? 'Hashing & Saving...' : 'Save Proof'}</span>
          </button>
        </div>
      </form>

      {/* Archive List + Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Saved Cloud Webpage Archives ({archives.length})
            </h3>
            <button
              type="button"
              onClick={() => void fetchArchives()}
              className="flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-slate-800/50 rounded animate-pulse" />
              ))}
            </div>
          ) : archives.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-xs text-slate-400">
              <Archive className="w-7 h-7 text-slate-600 mx-auto" />
              <div className="font-semibold text-slate-300">No cloud archives saved yet</div>
              <p>Use the form above to archive a webpage excerpt or saved-PDF metadata record.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {archives.map(item => (
                <div
                  key={item.id}
                  onClick={() => setSelectedArchive(item)}
                  className={`p-4 cursor-pointer transition-colors ${
                    selectedArchive?.id === item.id ? 'bg-slate-800/60' : 'hover:bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">
                          {item.jurisdiction}
                        </span>
                        <span className="text-sm font-semibold text-white truncate">
                          {item.title}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        {item.sourceUrl || 'Offline text archive'}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold shrink-0 ${
                        item.status === 'SEALED'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : item.status === 'FLAGGED'
                          ? 'bg-red-950 text-red-300 border-red-800'
                          : 'bg-blue-950 text-blue-300 border-blue-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-2 text-[10px] font-mono text-slate-500 truncate">
                    SHA-256: {item.sha256Digest}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Inspector */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          {selectedArchive ? (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Archive Inspector · {selectedArchive.status}
                </div>
                <h4 className="text-sm font-bold text-white break-words">
                  {selectedArchive.title}
                </h4>
                {selectedArchive.sourceUrl && (
                  <a
                    href={selectedArchive.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-purple-300 hover:underline break-all"
                  >
                    <span>Open Source URL</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedArchive)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-mono font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Saved PDF Snapshot</span>
              </button>

              <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500">SHA-256 Seal</span>
                  <button
                    type="button"
                    onClick={() => copyHash(selectedArchive.sha256Digest)}
                    className="text-[10px] font-mono text-amber-400 flex items-center gap-1"
                  >
                    {copiedHash === selectedArchive.sha256Digest ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copy</span>
                  </button>
                </div>
                <div className="text-[10px] font-mono text-slate-300 break-all">
                  {selectedArchive.sha256Digest}
                </div>
              </div>

              {selectedArchive.capturedExcerpt && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase">Excerpt</span>
                  <pre className="p-3 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {selectedArchive.capturedExcerpt}
                  </pre>
                </div>
              )}

              {selectedArchive.notes && (
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase">Notes</span>
                  <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded border border-slate-800">
                    {selectedArchive.notes}
                  </p>
                </div>
              )}

              {selectedArchive.status !== 'SEALED' ? (
                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'seal', record: selectedArchive })}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 text-xs font-mono"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Seal Immutable</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'delete', record: selectedArchive })}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-red-950/60 hover:bg-red-900/60 border border-red-800 text-red-300 text-xs font-mono"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded bg-emerald-950/30 border border-emerald-800/60 text-[11px] font-mono text-emerald-300 flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Sealed record — edits and deletions are blocked.</span>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-xs font-mono text-slate-500">
              Select a saved archive to inspect details or download its PDF snapshot.
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-lg p-5 space-y-4">
            <h4 className="text-sm font-bold text-white">
              {confirmAction.type === 'seal'
                ? 'Permanently seal this archive record?'
                : 'Delete this archive record?'}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmAction.type === 'seal'
                ? `Sealing "${confirmAction.record.title}" locks it permanently. Once sealed, it cannot be edited or deleted.`
                : `Are you sure you want to delete "${confirmAction.record.title}" from your cloud archive? This cannot be undone.`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmAction()}
                className={`px-3 py-1.5 rounded text-xs font-bold ${
                  confirmAction.type === 'seal'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-red-500 hover:bg-red-400 text-white'
                }`}
              >
                {confirmAction.type === 'seal' ? 'Confirm Seal' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
