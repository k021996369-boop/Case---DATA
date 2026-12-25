/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Scale,
  ExternalLink,
  AlertTriangle,
  Plus,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  Upload,
  Trash2,
  RotateCcw,
  Lock
} from 'lucide-react';
import {
  COURT_PORTAL_LAUNCH_LINKS,
  CourtSearchOutcome,
  CourtSearchRun,
  INITIAL_COURT_SEARCH_RUNS,
  SEPARATE_WEB_INDEX_CHECK
} from '../data/reverseDiscoveryData';

const STORAGE_KEY = 'archon_court_search_evidence_v1';

// Detects 12-digit Malaysian NRIC strings with optional ASCII or Unicode dash/space separators
const FULL_NRIC_REGEX = /\b\d{6}[\s\-\u2010-\u2015\u2212]?\d{2}[\s\-\u2010-\u2015\u2212]?\d{4}\b/g;

function containsFullNric(value: string): boolean {
  FULL_NRIC_REGEX.lastIndex = 0;
  return FULL_NRIC_REGEX.test(value);
}

function redactNric(value: string): string {
  FULL_NRIC_REGEX.lastIndex = 0;
  return value.replace(FULL_NRIC_REGEX, '[REDACTED-NRIC]');
}

async function computeFileSha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function csvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function loadRuns(): CourtSearchRun[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_COURT_SEARCH_RUNS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_COURT_SEARCH_RUNS;
  } catch {
    return INITIAL_COURT_SEARCH_RUNS;
  }
}

const OUTCOME_BADGE: Record<CourtSearchOutcome, { label: string; className: string }> = {
  INACCESSIBLE: {
    label: 'INACCESSIBLE (NOT NO-HIT)',
    className: 'bg-rose-950 text-rose-300 border-rose-700/70'
  },
  BLOCKED_BEFORE_QUERY: {
    label: 'BLOCKED BEFORE QUERY',
    className: 'bg-amber-950 text-amber-300 border-amber-700/70'
  },
  NO_RESULT: {
    label: 'NO RESULT (VERIFIED RUN)',
    className: 'bg-slate-900 text-slate-300 border-slate-700'
  },
  HIT_UNVERIFIED: {
    label: 'HIT — UNVERIFIED',
    className: 'bg-blue-950 text-blue-300 border-blue-700/70'
  },
  HIT_VERIFIED: {
    label: 'HIT — PRIMARY VERIFIED',
    className: 'bg-emerald-950 text-emerald-300 border-emerald-700/70'
  }
};

export const CourtSearchEvidenceView: React.FC = () => {
  const [runs, setRuns] = useState<CourtSearchRun[]>(() => loadRuns());
  const [jurisdiction, setJurisdiction] = useState('Sabah');
  const [stateCode, setStateCode] = useState('12');
  const [query, setQuery] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [outcome, setOutcome] = useState<CourtSearchOutcome>('INACCESSIBLE');
  const [querySubmitted, setQuerySubmitted] = useState(false);
  const [stateFilterApplied, setStateFilterApplied] = useState(false);
  const [observation, setObservation] = useState('');
  const [notes, setNotes] = useState('');
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hashingRunId, setHashingRunId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
    } catch {
      // Ignore storage quota errors
    }
  }, [runs]);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(prev => (prev === msg ? null : prev)), 4000);
  };

  const handleJurisdictionChange = (val: string) => {
    setJurisdiction(val);
    if (val === 'Sabah') setStateCode('12');
    else if (val === 'Sarawak') setStateCode('13');
    else if (val === 'Peninsular Malaysia (High Court)') setStateCode('MY-PM');
    else setStateCode('OTHER');
  };

  const handleAddRun = (e: React.FormEvent) => {
    e.preventDefault();
    setPrivacyError(null);

    if (containsFullNric(query) || containsFullNric(portalUrl)) {
      setPrivacyError(
        'Privacy guardrail blocked submission: full 12-digit Malaysian NRIC strings are not permitted in court search queries or URLs. Use party name or case number only.'
      );
      return;
    }

    const cleanQuery = query.trim();
    if (!cleanQuery) {
      setPrivacyError('Enter a party name or case number query before logging.');
      return;
    }

    const nowIso = new Date().toISOString();
    const safeObservation = redactNric(observation.trim() || 'Manual browser observation recorded.');
    const safeNotes = redactNric(notes.trim());
    const wasRedacted = safeObservation !== observation.trim() || safeNotes !== notes.trim();
    const slug = jurisdiction.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 12);
    const runId = `ARCHON-MY-${slug}-${nowIso.slice(0, 10).replace(/-/g, '')}-${String(runs.length + 1).padStart(3, '0')}`;

    const newRun: CourtSearchRun = {
      runId,
      jurisdiction,
      stateCode,
      query: cleanQuery,
      querySubmitted,
      stateFilterApplied,
      outcome,
      status: outcome === 'BLOCKED_BEFORE_QUERY' || outcome === 'INACCESSIBLE' ? 'BLOCKED_BEFORE_QUERY' : 'COMPLETED_MANUAL',
      recordedAt: nowIso,
      probes: [
        {
          source: `${jurisdiction} manual browser check`,
          url: portalUrl.trim() || 'Manual browser session',
          observation: safeObservation,
          result: querySubmitted
            ? `Manual query submitted (${outcome}).`
            : `Query NOT submitted to portal (${outcome}).`
        }
      ],
      limitations: [
        'Logged locally from manual browser session — verify hits with official certified court copies.',
        ...(querySubmitted ? [] : ['Query was not executed by the court portal; do not infer no-hit.'])
      ],
      nextStep:
        outcome === 'HIT_UNVERIFIED'
          ? 'Request certified copy of docket/order from the relevant High Court registry.'
          : 'Confirm exact party-name spelling variants and retry or consult the court registry.',
      notes: safeNotes || undefined
    };

    setRuns(prev => [newRun, ...prev]);
    setQuery('');
    setPortalUrl('');
    setObservation('');
    setNotes('');
    setQuerySubmitted(false);
    setStateFilterApplied(false);
    showFeedback(
      wasRedacted
        ? `Logged ${runId} (NRIC pattern automatically redacted in captured notes).`
        : `Logged ${runId}.`
    );
  };

  const handleAttachFileHash = async (runId: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setHashingRunId(runId);
    try {
      const sha256 = await computeFileSha256Hex(file);
      const entry = {
        filename: file.name,
        sizeBytes: file.size,
        sha256,
        hashedAt: new Date().toISOString()
      };
      setRuns(prev =>
        prev.map(r =>
          r.runId === runId ? { ...r, attachments: [...(r.attachments ?? []), entry] } : r
        )
      );
      showFeedback(`Hashed original bytes of "${file.name}" (${file.size.toLocaleString()} B).`);
    } catch {
      showFeedback('Could not compute SHA-256 for the selected file.');
    } finally {
      setHashingRunId(null);
    }
  };

  const handleDeleteRun = (runId: string) => {
    setRuns(prev => prev.filter(r => r.runId !== runId));
  };

  const handleReset = () => {
    setRuns(INITIAL_COURT_SEARCH_RUNS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_COURT_SEARCH_RUNS));
    showFeedback('Restored initial Sabah & Sarawak access probe baseline.');
  };

  const handleExportJson = () => {
    const payload = {
      schemaVersion: 1,
      project: 'Archon Court Evidence',
      exportedAt: new Date().toISOString(),
      privacy: 'No full 12-digit NRIC stored in query/URL fields; NRIC patterns redacted in notes.',
      runs,
      separateWebIndexCheck: SEPARATE_WEB_INDEX_CHECK
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archon-court-search-evidence-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('Exported Court Search Evidence JSON.');
  };

  const handleExportCsv = () => {
    const headers = [
      'runId',
      'jurisdiction',
      'stateCode',
      'query',
      'querySubmitted',
      'stateFilterApplied',
      'outcome',
      'status',
      'recordedAt',
      'observation',
      'attachmentSha256',
      'nextStep'
    ];
    const rows = runs.map(r => [
      r.runId,
      r.jurisdiction,
      r.stateCode,
      r.query,
      r.querySubmitted,
      r.stateFilterApplied,
      r.outcome,
      r.status,
      r.recordedAt,
      redactNric(r.probes.map(p => `${p.source}: ${p.observation}`).join(' | ')),
      (r.attachments ?? []).map(a => `${a.filename}:${a.sha256}`).join(' ; '),
      r.nextStep
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map(row => row.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archon-court-search-evidence-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('Exported Court Search Evidence CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/70 font-bold">
                MANUAL COURT-PORTAL EVIDENCE LOG
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-950 text-emerald-300 border border-emerald-800/70 font-bold flex items-center gap-1">
                <Lock className="w-3 h-3" /> NO FULL NRIC IN QUERIES/URLS
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Sabah &amp; Sarawak Court-Portal Access Probes &amp; Search Log</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This log keeps <strong className="text-rose-300">INACCESSIBLE</strong> and{' '}
              <strong className="text-amber-300">BLOCKED_BEFORE_QUERY</strong> access probes strictly separate from{' '}
              <strong>NO_RESULT</strong>. A timed-out or blocked court portal never proves no case exists.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="text-xs font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded">
            {feedback}
          </div>
        )}
      </div>

      {/* Live Browser Launch Links */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Direct Portal Launch Links (Open in Live Browser)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {COURT_PORTAL_LAUNCH_LINKS.map(link => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-lg bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-600/50 transition-colors flex items-start justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 leading-snug">{link.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{link.scope}</div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
      </div>

      {/* Separate Web Index Check Warning */}
      <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-800/50 flex items-start gap-3 text-xs">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-amber-300">
            Separate Web-Index Check: {SEPARATE_WEB_INDEX_CHECK.outcome}
          </div>
          <p className="text-slate-300 leading-relaxed">{SEPARATE_WEB_INDEX_CHECK.meaning}</p>
          <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[10px] text-slate-400">
            {SEPARATE_WEB_INDEX_CHECK.queries.map(q => (
              <code key={q} className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                {q}
              </code>
            ))}
          </div>
        </div>
      </div>

      {/* Log New Manual Search Run */}
      <form onSubmit={handleAddRun} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-white text-sm">
          <Plus className="w-4 h-4 text-sky-400" />
          <span>Log Manual Search Run</span>
        </div>

        {privacyError && (
          <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-700 text-rose-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{privacyError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1">
            <span className="text-slate-400 block">Jurisdiction</span>
            <select
              value={jurisdiction}
              onChange={e => handleJurisdictionChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            >
              <option value="Sabah">Sabah (state_id=12)</option>
              <option value="Sarawak">Sarawak (state_id=13)</option>
              <option value="Peninsular Malaysia (High Court)">Peninsular Malaysia (High Court)</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400 block">Query (Party Name or Case No. — NO NRIC) *</span>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="e.g., Kavinath Ganesan"
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400 block">Outcome</span>
            <select
              value={outcome}
              onChange={e => setOutcome(e.target.value as CourtSearchOutcome)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            >
              <option value="INACCESSIBLE">INACCESSIBLE</option>
              <option value="BLOCKED_BEFORE_QUERY">BLOCKED_BEFORE_QUERY</option>
              <option value="NO_RESULT">NO_RESULT (only if portal executed query)</option>
              <option value="HIT_UNVERIFIED">HIT_UNVERIFIED</option>
              <option value="HIT_VERIFIED">HIT_VERIFIED</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400 block">Portal URL (optional, NO NRIC)</span>
            <input
              value={portalUrl}
              onChange={e => setPortalUrl(e.target.value)}
              placeholder="https://ekss-portal.kehakiman.gov.my/..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-slate-400 block">Observed Result / Error</span>
            <textarea
              rows={2}
              value={observation}
              onChange={e => setObservation(e.target.value)}
              placeholder="Record exact message, HTTP error, timeout, or case docket returned..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400 block">Notes (NRIC patterns auto-redacted)</span>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional browser/session notes..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={querySubmitted}
                onChange={e => setQuerySubmitted(e.target.checked)}
              />
              <span>Query executed by live portal</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={stateFilterApplied}
                onChange={e => setStateFilterApplied(e.target.checked)}
              />
              <span>State filter confirmed applied</span>
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold transition-colors"
          >
            Save Search Run
          </button>
        </div>
      </form>

      {/* Logged Runs List */}
      <div className="space-y-3">
        {runs.map(run => {
          const badge = OUTCOME_BADGE[run.outcome];
          return (
            <div
              key={run.runId}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 text-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="font-bold text-white">{run.runId}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-950 text-sky-300 border border-slate-700 text-[10px]">
                      {run.jurisdiction} (state {run.stateCode})
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Query: <span className="text-slate-200">&ldquo;{run.query}&rdquo;</span> · Submitted:{' '}
                    <span className={run.querySubmitted ? 'text-emerald-400' : 'text-rose-400'}>
                      {String(run.querySubmitted)}
                    </span>{' '}
                    · State Filter Applied:{' '}
                    <span className={run.stateFilterApplied ? 'text-emerald-400' : 'text-rose-400'}>
                      {String(run.stateFilterApplied)}
                    </span>{' '}
                    · {run.recordedAt}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer text-[11px]">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{hashingRunId === run.runId ? 'Hashing...' : 'Hash Artifact'}</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={e => void handleAttachFileHash(run.runId, e.target.files)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDeleteRun(run.runId)}
                    title="Remove run"
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {run.probes.map((probe, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <div className="font-semibold text-slate-200">{probe.source}</div>
                    <p className="text-slate-400 leading-snug">{probe.observation}</p>
                    <p className="text-amber-300/90 text-[11px]">{probe.result}</p>
                    {probe.url.startsWith('http') && (
                      <a
                        href={probe.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-mono text-sky-400 hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>Open endpoint</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      </a>
                    )}
                  </div>
                ))}
              </div>

              {run.attachments && run.attachments.length > 0 && (
                <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-800/50 space-y-1 font-mono text-[11px]">
                  <div className="font-sans font-semibold text-emerald-300">Hashed Original File Bytes (Local SHA-256)</div>
                  {run.attachments.map((att, i) => (
                    <div key={i} className="text-slate-300 break-all">
                      {att.filename} ({att.sizeBytes.toLocaleString()} B): <span className="text-emerald-300">{att.sha256}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] pt-1">
                <div>
                  <span className="font-mono uppercase text-[10px] text-slate-500 block mb-1">Limitations</span>
                  <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                    {run.limitations.map((lim, i) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-mono uppercase text-[10px] text-slate-500 block mb-1">Next Step</span>
                  <p className="text-slate-300 leading-relaxed">{run.nextStep}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
