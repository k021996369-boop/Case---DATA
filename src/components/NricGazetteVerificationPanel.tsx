/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileDown,
  FileSearch,
  Fingerprint,
  Globe,
  HardDrive,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle
} from 'lucide-react';
import { GANESAM_MINISTERIAL_DOSSIER } from '../data/caseStudyData';
import { CASE_REFERENCE_WEBPAGES } from '../data/referenceWebpages';
import {
  parseMalaysianNricDetails,
  validateIdentityDivergence
} from '../services/forensicValidators';
import {
  createEvidenceArchive,
  EvidenceArchiveRecord,
  listEvidenceArchives
} from '../services/evidenceArchiveService';
import {
  exportNricGazetteVerificationPdf,
  NricGazettePdfRecord,
  NricGazettePdfWebFinding
} from '../services/pdfExporter';
import { useAuth } from '../contexts/AuthContext';

type PanelSubTab = 'nric_audit' | 'gazette_xref' | 'doc_scanner' | 'web_offices';

interface HealthStatus {
  geminiConfigured: boolean;
  textModel: string;
  embeddingModel: string;
  tierMode: string;
}

interface SemanticRankResult {
  id: string;
  score: number;
}

interface WebSource {
  url: string;
  title?: string;
}

interface MapsPlace {
  name?: string;
  url: string;
  reviewSnippets?: unknown[];
}

interface CacheEntry<T> {
  key: string;
  kind: 'web_check' | 'maps_offices';
  query: string;
  savedAt: string;
  expiresAt: number;
  data: T;
}

interface WebCheckData {
  answer: string;
  sources: WebSource[];
}

interface MapsOfficeData {
  answer: string;
  places: MapsPlace[];
}

const DEFAULT_NRIC_A = '891014-14-5231';
const DEFAULT_NAME_A = 'KAVINATH A/L GANESAM';
const DEFAULT_NRIC_B = '960906-08-5839';
const DEFAULT_NAME_B = 'KAVINATH GANESAN';

const CACHE_STORAGE_KEY = 'archon_free_tier_gazette_cache_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHE_ENTRIES = 30;

const QUICK_FILTER_CHIPS = [
  { label: 'All', value: '' },
  { label: '891014-14-5231', value: '891014-14-5231' },
  { label: '960906-08-5839', value: '960906-08-5839' },
  { label: 'Kavinath', value: 'Kavinath' },
  { label: 'Ganesam', value: 'Ganesam' },
  { label: 'Faiz Razak', value: 'Faiz Razak' },
  { label: 'Crestline', value: 'Crestline' },
  { label: 'P.U. (B)', value: 'P.U. (B)' },
  { label: 'Sel. G.N.', value: 'Sel. G.N.' }
];

const OFFICIAL_OFFICE_PRESETS = [
  {
    label: 'JPN Headquarters (Putrajaya)',
    query: 'Official Jabatan Pendaftaran Negara Malaysia (JPN) headquarters office address and contact details in Putrajaya'
  },
  {
    label: 'JPN Perak (Ipoh)',
    query: 'Official Jabatan Pendaftaran Negara Negeri Perak (JPN Perak) office in Ipoh, Malaysia'
  },
  {
    label: 'AGC / Federal Gazette (Putrajaya)',
    query: "Attorney General's Chambers of Malaysia (Jabatan Peguam Negara / Federal Gazette) headquarters in Putrajaya"
  },
  {
    label: 'SSM Menara (Kuala Lumpur)',
    query: 'Companies Commission of Malaysia (Suruhanjaya Syarikat Malaysia / SSM) headquarters Menara SSM KL Sentral'
  },
  {
    label: 'High Court of Malaya (KL)',
    query: 'Kuala Lumpur Court Complex (Kompleks Mahkamah Kuala Lumpur, Jalan Tuanku Abdul Halim)'
  }
];

const WEB_QUERY_PRESETS = [
  'site:lom.agc.gov.my "P.U. (B) 512/2018"',
  'site:lom.agc.gov.my "P.U. (B) 290/2013"',
  'site:lom.agc.gov.my "Ahmad Faiz bin Razak" OR "Faiz Razak" OR "Crestline Ventures"',
  '"Crestline Ventures Sdn Bhd" OR "201801029384" OR "1289410-V" Malaysia SSM',
  'Malaysia JPN Births and Deaths Registration Act 1957 court order amend birthdate procedure',
  'Malaysia Deed Poll name change effect on MyKad NRIC birthdate JPN'
];

function stripDigits(input: string): string {
  return input.replace(/\D/g, '');
}

function getAgeAtYear(dobIso: string | null, year: number): string {
  if (!dobIso) return 'N/A';
  const birthYear = parseInt(dobIso.slice(0, 4), 10);
  if (!Number.isFinite(birthYear)) return 'N/A';
  return `${year - birthYear}`;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = haystack.match(new RegExp(escaped, 'gi'));
  return matches ? matches.length : 0;
}

function extractSafeReviewText(snippet: unknown): string | null {
  if (typeof snippet === 'string') return snippet;
  if (snippet && typeof snippet === 'object') {
    const rec = snippet as Record<string, unknown>;
    if (typeof rec.text === 'string') return rec.text;
    if (typeof rec.content === 'string') return rec.content;
  }
  return null;
}

function normalizeCacheKey(kind: 'web_check' | 'maps_offices', query: string): string {
  return `${kind}::${query.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

function readGazetteCache(): Record<string, CacheEntry<WebCheckData | MapsOfficeData>> {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CacheEntry<WebCheckData | MapsOfficeData>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const now = Date.now();
    const fresh: Record<string, CacheEntry<WebCheckData | MapsOfficeData>> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && typeof v.expiresAt === 'number' && v.expiresAt > now) {
        fresh[k] = v;
      }
    }
    return fresh;
  } catch {
    return {};
  }
}

function writeGazetteCache(map: Record<string, CacheEntry<WebCheckData | MapsOfficeData>>): void {
  try {
    const entries = Object.values(map)
      .sort((a, b) => b.expiresAt - a.expiresAt)
      .slice(0, MAX_CACHE_ENTRIES);
    const trimmed: Record<string, CacheEntry<WebCheckData | MapsOfficeData>> = {};
    for (const e of entries) trimmed[e.key] = e;
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function formatAgeLabel(isoTimestamp: string): string {
  const ms = Date.now() - new Date(isoTimestamp).getTime();
  if (!Number.isFinite(ms) || ms < 60_000) return 'just now';
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

function matchBadgeForRecord(text: string, nricA: string, nricB: string) {
  const cleanA = stripDigits(nricA);
  const cleanB = stripDigits(nricB);
  const digitsOnlyText = text.replace(/[-\s]/g, '');

  const prefixA = cleanA.slice(0, 6);
  const prefixB = cleanB.slice(0, 6);

  const exactA =
    (cleanA.length === 12 && digitsOnlyText.includes(cleanA)) ||
    (nricA.trim().length >= 8 && text.toLowerCase().includes(nricA.trim().toLowerCase()));
  const exactB =
    (cleanB.length === 12 && digitsOnlyText.includes(cleanB)) ||
    (nricB.trim().length >= 8 && text.toLowerCase().includes(nricB.trim().toLowerCase()));
  const partialA = !exactA && prefixA.length === 6 && text.includes(prefixA);
  const partialB = !exactB && prefixB.length === 6 && text.includes(prefixB);

  return { exactA, exactB, partialA, partialB };
}

function matchesQuickFilter(text: string, rawFilter: string): boolean {
  const q = rawFilter.trim().toLowerCase();
  if (!q) return true;
  if (text.toLowerCase().includes(q)) return true;
  const qDigits = q.replace(/[-\s]/g, '');
  if (qDigits.length >= 6 && /^\d+$/.test(qDigits)) {
    return text.replace(/[-\s]/g, '').includes(qDigits);
  }
  return false;
}

export const NricGazetteVerificationPanel: React.FC = () => {
  const { user } = useAuth();

  const [subTab, setSubTab] = useState<PanelSubTab>('nric_audit');
  const [nricA, setNricA] = useState(DEFAULT_NRIC_A);
  const [nameA, setNameA] = useState(DEFAULT_NAME_A);
  const [nricB, setNricB] = useState(DEFAULT_NRIC_B);
  const [nameB, setNameB] = useState(DEFAULT_NAME_B);

  // Global quick-filter search bar (NRIC or subject name)
  const [quickFilter, setQuickFilter] = useState('');

  // Server health
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Firestore Cloud Vault scan
  const [vaultRecords, setVaultRecords] = useState<EvidenceArchiveRecord[]>([]);
  const [loadingVault, setLoadingVault] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  // LocalStorage cache state for free-tier crawling / web & maps lookups
  const [cacheMap, setCacheMap] = useState<Record<string, CacheEntry<WebCheckData | MapsOfficeData>>>(() =>
    readGazetteCache()
  );

  // Embeddings
  const [semanticQuery, setSemanticQuery] = useState('Deed Poll name change 891014 960906 birthdate NRIC gazette');
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticScores, setSemanticScores] = useState<Record<string, number>>({});

  // Document & text scanner
  const [scanText, setScanText] = useState('');
  const [docQuestion, setDocQuestion] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    size: number;
    base64: string;
  } | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docAnalysis, setDocAnalysis] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Web check & official offices
  const [webQuery, setWebQuery] = useState(WEB_QUERY_PRESETS[0]);
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webAnswer, setWebAnswer] = useState<string | null>(null);
  const [webSources, setWebSources] = useState<WebSource[]>([]);
  const [webCacheMeta, setWebCacheMeta] = useState<{ hit: boolean; savedAt: string } | null>(null);

  const [officeQuery, setOfficeQuery] = useState(OFFICIAL_OFFICE_PRESETS[0].query);
  const [officeLoading, setOfficeLoading] = useState(false);
  const [officeError, setOfficeError] = useState<string | null>(null);
  const [officeAnswer, setOfficeAnswer] = useState<string | null>(null);
  const [officePlaces, setOfficePlaces] = useState<MapsPlace[]>([]);
  const [officeCacheMeta, setOfficeCacheMeta] = useState<{ hit: boolean; savedAt: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/verify/health')
      .then(res => (res.ok ? res.json() : null))
      .then((data: HealthStatus | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => {
        // Local-only mode
      });
    return () => {
      active = false;
    };
  }, []);

  const loadVault = useCallback(async () => {
    if (!user) {
      setVaultRecords([]);
      return;
    }
    setLoadingVault(true);
    setVaultError(null);
    try {
      const records = await listEvidenceArchives(user.uid);
      setVaultRecords(records);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Unable to load Cloud Vault records.');
    } finally {
      setLoadingVault(false);
    }
  }, [user]);

  useEffect(() => {
    void loadVault();
  }, [loadVault]);

  const parsedA = useMemo(() => parseMalaysianNricDetails(nricA), [nricA]);
  const parsedB = useMemo(() => parseMalaysianNricDetails(nricB), [nricB]);

  const divergence = useMemo(() => {
    if (!parsedA.dobIso || !parsedB.dobIso) return null;
    return validateIdentityDivergence(
      { name: nameA, dob: parsedA.dobIso, nric: nricA },
      { name: nameB, dob: parsedB.dobIso, nricOrRef: nricB }
    );
  }, [nameA, nameB, nricA, nricB, parsedA.dobIso, parsedB.dobIso]);

  const stateCodeMismatch =
    Boolean(parsedA.stateCode && parsedB.stateCode) && parsedA.stateCode !== parsedB.stateCode;
  const exactSameNric =
    stripDigits(nricA).length === 12 && stripDigits(nricA) === stripDigits(nricB);

  const fixtureGazetteMatches = useMemo(() => {
    return GANESAM_MINISTERIAL_DOSSIER.gazetteRecords
      .map(rec => {
        const combined = [
          rec.gazetteNumber,
          rec.volumeAndIssue,
          rec.publicationDate,
          rec.officialTitle,
          rec.appointingAuthority,
          rec.governingStatute,
          rec.appointeeName,
          rec.verbatimExcerpt,
          rec.procurementOrAssetScope
        ].join(' ');
        const match = matchBadgeForRecord(combined, nricA, nricB);
        const semanticScore = semanticScores[rec.id];
        return { rec, combined, match, semanticScore };
      })
      .filter(item => matchesQuickFilter(item.combined, quickFilter))
      .sort((a, b) => {
        if (semanticScores[a.rec.id] !== undefined || semanticScores[b.rec.id] !== undefined) {
          return (semanticScores[b.rec.id] ?? -1) - (semanticScores[a.rec.id] ?? -1);
        }
        return 0;
      });
  }, [quickFilter, nricA, nricB, semanticScores]);

  const vaultGazetteMatches = useMemo(() => {
    return vaultRecords
      .map(rec => {
        const combined = [
          rec.title,
          rec.documentType,
          rec.jurisdiction,
          rec.sourceUrl,
          rec.capturedExcerpt,
          rec.notes
        ].join(' ');
        const match = matchBadgeForRecord(combined, nricA, nricB);
        const semanticScore = semanticScores[rec.id];
        return { rec, combined, match, semanticScore };
      })
      .filter(item => matchesQuickFilter(item.combined, quickFilter))
      .sort((a, b) => {
        if (semanticScores[a.rec.id] !== undefined || semanticScores[b.rec.id] !== undefined) {
          return (semanticScores[b.rec.id] ?? -1) - (semanticScores[a.rec.id] ?? -1);
        }
        return 0;
      });
  }, [vaultRecords, quickFilter, nricA, nricB, semanticScores]);

  const fixtureHitsA = fixtureGazetteMatches.filter(i => i.match.exactA).length;
  const fixtureHitsB = fixtureGazetteMatches.filter(i => i.match.exactB).length;
  const vaultHitsA = vaultGazetteMatches.filter(i => i.match.exactA).length;
  const vaultHitsB = vaultGazetteMatches.filter(i => i.match.exactB).length;
  const cachedWebEntries = useMemo(
    () =>
      Object.values(cacheMap)
        .filter((e): e is CacheEntry<WebCheckData> => e.kind === 'web_check')
        .sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    [cacheMap]
  );
  const totalCacheCount = Object.keys(cacheMap).length;

  const localScanStats = useMemo(() => {
    if (!scanText.trim()) return [];
    const prefixA = stripDigits(nricA).slice(0, 6);
    const prefixB = stripDigits(nricB).slice(0, 6);
    const terms = [
      { label: `NRIC A (${nricA})`, token: nricA.trim() },
      { label: `NRIC B (${nricB})`, token: nricB.trim() },
      { label: `DOB Prefix A (${prefixA})`, token: prefixA },
      { label: `DOB Prefix B (${prefixB})`, token: prefixB },
      { label: '1989', token: '1989' },
      { label: '1996', token: '1996' },
      { label: 'Deed Poll', token: 'Deed Poll' },
      { label: 'P.U. (B)', token: 'P.U. (B)' },
      { label: 'Sel. G.N.', token: 'Sel. G.N.' },
      { label: 'JPN', token: 'JPN' },
      { label: 'MACC', token: 'MACC' },
      { label: 'UBO', token: 'UBO' }
    ].filter(t => t.token.length >= 3);

    return terms.map(t => ({
      ...t,
      count: countOccurrences(scanText, t.token)
    }));
  }, [scanText, nricA, nricB]);

  const handleClearCache = () => {
    localStorage.removeItem(CACHE_STORAGE_KEY);
    setCacheMap({});
    setWebCacheMeta(null);
    setOfficeCacheMeta(null);
    setSnapshotNotice('Cleared cached free-tier gazette search and office results from local storage.');
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setSnapshotNotice(null);
    try {
      const gazetteRecords: NricGazettePdfRecord[] = [
        ...fixtureGazetteMatches.map(({ rec, match }) => ({
          gazetteNumber: rec.gazetteNumber,
          publicationDate: rec.publicationDate,
          type: rec.type.replace(/_/g, ' '),
          officialTitle: rec.officialTitle,
          appointeeName: rec.appointeeName,
          excerpt: rec.verbatimExcerpt,
          sourceLabel: 'LOCAL_FIXTURE' as const,
          matchA: match.exactA ? 'EXACT' : match.partialA ? 'PREFIX' : 'NO',
          matchB: match.exactB ? 'EXACT' : match.partialB ? 'PREFIX' : 'NO'
        })),
        ...vaultGazetteMatches.map(({ rec, match }) => ({
          gazetteNumber: rec.documentType.replace(/_/g, ' '),
          publicationDate: rec.jurisdiction,
          type: rec.documentType.replace(/_/g, ' '),
          officialTitle: rec.title,
          appointeeName: `SHA-256: ${rec.sha256Digest.slice(0, 12)}…`,
          excerpt: rec.capturedExcerpt || rec.notes,
          sourceLabel: 'CLOUD_VAULT' as const,
          matchA: match.exactA ? 'EXACT' : match.partialA ? 'PREFIX' : 'NO',
          matchB: match.exactB ? 'EXACT' : match.partialB ? 'PREFIX' : 'NO'
        }))
      ];

      const webFindings: NricGazettePdfWebFinding[] = cachedWebEntries.map(entry => ({
        query: entry.query,
        answer: entry.data.answer,
        savedAt: entry.savedAt,
        cached: true,
        sources: entry.data.sources
      }));

      const result = await exportNricGazetteVerificationPdf({
        filterQuery: quickFilter.trim() || undefined,
        profileA: {
          name: nameA,
          nric: nricA,
          sourceTag: nricA.trim() === DEFAULT_NRIC_A ? 'DEMO FIXTURE' : 'CUSTOM',
          validFormat: parsedA.validFormat,
          dobIso: parsedA.dobIso,
          stateCode: parsedA.stateCode,
          stateName: parsedA.stateName,
          gender: parsedA.gender
        },
        profileB: {
          name: nameB,
          nric: nricB,
          sourceTag: nricB.trim() === DEFAULT_NRIC_B ? 'USER-SUPPLIED' : 'CUSTOM',
          validFormat: parsedB.validFormat,
          dobIso: parsedB.dobIso,
          stateCode: parsedB.stateCode,
          stateName: parsedB.stateName,
          gender: parsedB.gender
        },
        dobDeltaDays: divergence?.deltaDays ?? null,
        dobDeltaYears: divergence?.deltaYearsString ?? null,
        stateCodeMismatch,
        levenshteinDist: divergence?.levenshteinDist ?? null,
        isPhoneticMatch: divergence?.isPhoneticMatch ?? null,
        jpnFixtureStatement:
          GANESAM_MINISTERIAL_DOSSIER.identityDivergence.evasionMechanisms.jpnBiometricConfirmation,
        gazetteRecords,
        webFindings
      });

      setSnapshotNotice(
        `Exported ${result.filename} (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}, SHA-256: ${result.sha256.slice(0, 12)}…).`
      );
    } catch (err) {
      setSnapshotNotice(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExportingPdf(false);
    }
  };

  const buildSnapshotPayload = () => ({
    generatedAt: new Date().toISOString(),
    mode: 'LOCAL_DETERMINISTIC_AUDIT_NO_LIVE_JPN_API',
    biometricStatus: 'REQUIRES_OFFICIAL_JPN_COURT_VERIFICATION',
    filterQuery: quickFilter.trim() || null,
    profileA: {
      name: nameA,
      nric: nricA,
      sourceTag: nricA.trim() === DEFAULT_NRIC_A ? 'DEMO_FIXTURE' : 'USER_INPUT',
      parsed: parsedA
    },
    profileB: {
      name: nameB,
      nric: nricB,
      sourceTag: nricB.trim() === DEFAULT_NRIC_B ? 'USER_SUPPLIED' : 'USER_INPUT',
      parsed: parsedB
    },
    stateCodeMismatch,
    exactSameNric,
    divergence,
    fixtureGazetteHits: {
      totalMatched: fixtureGazetteMatches.length,
      exactMatchesNricA: fixtureHitsA,
      exactMatchesNricB: fixtureHitsB
    },
    cloudVaultHits: {
      totalMatched: vaultGazetteMatches.length,
      exactMatchesNricA: vaultHitsA,
      exactMatchesNricB: vaultHitsB
    },
    cachedWebFindingsCount: cachedWebEntries.length,
    note: 'No live connection to JPN, MACC, Malaysian courts, or biometric fingerprint registries exists in this app.'
  });

  const handleDownloadSnapshot = () => {
    const payload = buildSnapshotPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nric-gazette-verification-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSnapshotNotice('Downloaded local verification snapshot JSON.');
  };

  const handleSaveSnapshotToVault = async () => {
    if (!user) {
      setSnapshotNotice('Sign in first to save a SHA-256 snapshot into your Firestore Cloud Vault, or export PDF/JSON.');
      return;
    }
    setSavingSnapshot(true);
    setSnapshotNotice(null);
    try {
      const payload = buildSnapshotPayload();
      const created = await createEvidenceArchive(user.uid, {
        title: `NRIC & Gazette Verification Audit: ${parsedA.formatted} vs ${parsedB.formatted}`,
        sourceUrl: 'https://lom.agc.gov.my',
        jurisdiction: 'MY',
        documentType: 'CIVIL_REGISTRY_CERTIFICATE',
        evidenceTier: 'T4_UNCORROBORATED',
        legalAccessTier: 'CLOSED_STATUTORY_WALL',
        archiveFormat: 'WEBPAGE_SNAPSHOT',
        capturedExcerpt: JSON.stringify(payload, null, 2),
        pdfFilename: `nric-audit-${stripDigits(nricA).slice(0, 6)}-${stripDigits(nricB).slice(0, 6)}.json`,
        notes: 'Requires official JPN / court verification. Saved from NRIC & Gazette Verification Panel.',
        status: 'FLAGGED'
      });
      setSnapshotNotice(`Saved snapshot ${created.id} (SHA-256: ${created.sha256Digest.slice(0, 12)}…) to Cloud Vault.`);
      await loadVault();
    } catch (err) {
      setSnapshotNotice(err instanceof Error ? err.message : 'Failed to save snapshot to Cloud Vault.');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleSemanticRank = async () => {
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const candidates = [
        ...GANESAM_MINISTERIAL_DOSSIER.gazetteRecords.map(r => ({
          id: r.id,
          text: `${r.gazetteNumber} ${r.officialTitle} ${r.appointeeName} ${r.verbatimExcerpt}`
        })),
        ...vaultRecords.slice(0, 30).map(r => ({
          id: r.id,
          text: `${r.title} ${r.documentType} ${r.capturedExcerpt} ${r.notes}`.slice(0, 3500)
        }))
      ];
      if (candidates.length === 0) {
        setSemanticError('No gazette or Cloud Vault records available to rank.');
        return;
      }

      const res = await fetch('/api/verify/semantic-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: semanticQuery, candidates })
      });
      const data = (await res.json()) as { ranked?: SemanticRankResult[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Semantic match failed (HTTP ${res.status})`);
      }
      const nextMap: Record<string, number> = {};
      for (const item of data.ranked ?? []) nextMap[item.id] = item.score;
      setSemanticScores(nextMap);
    } catch (err) {
      setSemanticError(err instanceof Error ? err.message : 'Semantic match request failed.');
    } finally {
      setSemanticLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setDocError('File exceeds the 10 MB upload limit.');
      return;
    }
    setDocError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
      const inferredMime =
        file.type ||
        (file.name.endsWith('.pdf')
          ? 'application/pdf'
          : file.name.endsWith('.csv')
          ? 'text/csv'
          : file.name.endsWith('.json')
          ? 'application/json'
          : file.name.endsWith('.md')
          ? 'text/markdown'
          : 'text/plain');

      setUploadedFile({ name: file.name, mimeType: inferredMime, size: file.size, base64 });

      if (
        inferredMime.startsWith('text/') ||
        inferredMime === 'application/json' ||
        file.name.match(/\.(txt|csv|md|json)$/i)
      ) {
        const textReader = new FileReader();
        textReader.onload = () => setScanText(String(textReader.result || '').slice(0, 60000));
        textReader.readAsText(file);
      }
    };
    reader.onerror = () => setDocError('Could not read the selected file.');
    reader.readAsDataURL(file);
  };

  const handleAnalyzeDoc = async () => {
    setDocLoading(true);
    setDocError(null);
    setDocAnalysis(null);
    try {
      const res = await fetch('/api/verify/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: scanText || undefined,
          question: docQuestion || undefined,
          nricA,
          nricB,
          fileBase64: uploadedFile?.base64,
          mimeType: uploadedFile?.mimeType,
          fileName: uploadedFile?.name
        })
      });
      const data = (await res.json()) as { analysis?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Document analysis failed (HTTP ${res.status})`);
      }
      setDocAnalysis(data.analysis || 'No text returned by the model.');
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Document analysis failed.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleWebCheck = async (overrideQuery?: string, forceLive = false) => {
    const q = (overrideQuery ?? webQuery).trim();
    if (!q) return;
    setWebQuery(q);
    setWebError(null);

    const key = normalizeCacheKey('web_check', q);
    if (!forceLive) {
      const freshCache = readGazetteCache();
      const cached = freshCache[key] as CacheEntry<WebCheckData> | undefined;
      if (cached) {
        setCacheMap(freshCache);
        setWebAnswer(cached.data.answer);
        setWebSources(cached.data.sources);
        setWebCacheMeta({ hit: true, savedAt: cached.savedAt });
        return;
      }
    }

    setWebLoading(true);
    setWebAnswer(null);
    setWebSources([]);
    setWebCacheMeta(null);
    try {
      const res = await fetch('/api/verify/web-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const data = (await res.json()) as { answer?: string; sources?: WebSource[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Web check failed (HTTP ${res.status})`);
      }
      const savedAt = new Date().toISOString();
      const resultData: WebCheckData = {
        answer: data.answer || 'No answer returned.',
        sources: data.sources ?? []
      };
      const nextCache = {
        ...readGazetteCache(),
        [key]: {
          key,
          kind: 'web_check' as const,
          query: q,
          savedAt,
          expiresAt: Date.now() + CACHE_TTL_MS,
          data: resultData
        }
      };
      writeGazetteCache(nextCache);
      setCacheMap(nextCache);
      setWebAnswer(resultData.answer);
      setWebSources(resultData.sources);
      setWebCacheMeta({ hit: false, savedAt });
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'Web check failed.');
    } finally {
      setWebLoading(false);
    }
  };

  const handleOfficeSearch = async (overrideQuery?: string, forceLive = false) => {
    const q = (overrideQuery ?? officeQuery).trim();
    if (!q) return;
    setOfficeQuery(q);
    setOfficeError(null);

    const key = normalizeCacheKey('maps_offices', q);
    if (!forceLive) {
      const freshCache = readGazetteCache();
      const cached = freshCache[key] as CacheEntry<MapsOfficeData> | undefined;
      if (cached) {
        setCacheMap(freshCache);
        setOfficeAnswer(cached.data.answer);
        setOfficePlaces(cached.data.places);
        setOfficeCacheMeta({ hit: true, savedAt: cached.savedAt });
        return;
      }
    }

    setOfficeLoading(true);
    setOfficeAnswer(null);
    setOfficePlaces([]);
    setOfficeCacheMeta(null);
    try {
      const res = await fetch('/api/verify/maps-offices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const data = (await res.json()) as { answer?: string; places?: MapsPlace[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Office lookup failed (HTTP ${res.status})`);
      }
      const savedAt = new Date().toISOString();
      const resultData: MapsOfficeData = {
        answer: data.answer || 'No office summary returned.',
        places: data.places ?? []
      };
      const nextCache = {
        ...readGazetteCache(),
        [key]: {
          key,
          kind: 'maps_offices' as const,
          query: q,
          savedAt,
          expiresAt: Date.now() + CACHE_TTL_MS,
          data: resultData
        }
      };
      writeGazetteCache(nextCache);
      setCacheMap(nextCache);
      setOfficeAnswer(resultData.answer);
      setOfficePlaces(resultData.places);
      setOfficeCacheMeta({ hit: false, savedAt });
    } catch (err) {
      setOfficeError(err instanceof Error ? err.message : 'Office lookup failed.');
    } finally {
      setOfficeLoading(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* Top Header & Actions */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Fingerprint className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-white">
                Malaysian NRIC &amp; Public Gazette (Warkah) Verification
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Free-Tier Mode
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              Side-by-side audit for <span className="font-mono text-amber-300">891014-14-5231</span>{' '}
              (demo fixture) and <span className="font-mono text-sky-300">960906-08-5839</span>{' '}
              (user-supplied), checking MyKad fields, JPN biometric alert statements, Malaysian gazettes (<em>warkah</em>),
              Cloud Vault archives, and cached free-tier web lookups.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={exportingPdf}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-rose-500 hover:bg-rose-400 text-white transition-colors disabled:opacity-60"
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
              <span>Export Forensic PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSnapshot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSaveSnapshotToVault()}
              disabled={savingSnapshot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors disabled:opacity-60"
            >
              {savingSnapshot ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save to Vault</span>
            </button>
          </div>
        </div>

        {/* Always-Visible Quick-Filter Search Bar (NRIC or Subject Name) */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickFilter}
                onChange={e => {
                  setQuickFilter(e.target.value);
                  if (e.target.value.trim() && subTab !== 'gazette_xref') {
                    setSubTab('gazette_xref');
                  }
                }}
                placeholder="Quick filter gazettes (warkah) by NRIC or subject name (e.g. 891014, 960906, Kavinath, Faiz Razak)..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              {quickFilter && (
                <button
                  type="button"
                  onClick={() => setQuickFilter('')}
                  aria-label="Clear quick filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-2 text-[11px] font-mono text-slate-400 shrink-0">
              <span>
                Matches: <strong className="text-amber-300">{fixtureGazetteMatches.length}</strong> fixture ·{' '}
                <strong className="text-purple-300">{vaultGazetteMatches.length}</strong> vault
              </span>
              {totalCacheCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearCache}
                  title="Clear localStorage cache of free-tier gazette web searches"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-red-300 hover:border-red-800 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Cache ({totalCacheCount})</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_FILTER_CHIPS.map(chip => {
              const active = quickFilter.trim().toLowerCase() === chip.value.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setQuickFilter(chip.value);
                    if (chip.value) setSubTab('gazette_xref');
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Explicit Biometric & Data Provenance Disclaimer */}
        <div className="rounded-lg border border-red-800/80 bg-red-950/40 p-3.5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1 leading-relaxed min-w-0">
            <div className="font-mono font-bold text-red-300 uppercase tracking-wide">
              Status: Requires Official JPN / Court Verification — No Live Biometric API
            </div>
            <p className="text-red-100/90">
              This app has <strong>no live connection</strong> to Jabatan Pendaftaran Negara (JPN), MACC, SSM,
              Malaysian courts, or fingerprint databases. Any biometric match statement in the demo dataset is
              unverified fixture text — never live JPN confirmation.
            </p>
          </div>
        </div>

        {snapshotNotice && (
          <div className="text-xs font-mono text-amber-200 bg-amber-950/50 border border-amber-800/70 rounded px-3 py-2 break-words">
            {snapshotNotice}
          </div>
        )}

        {/* Quick Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-500 text-[10px] uppercase">State Code Check</div>
            <div className={`mt-1 font-bold break-words ${stateCodeMismatch ? 'text-amber-300' : 'text-emerald-300'}`}>
              {stateCodeMismatch
                ? `${parsedA.stateCode} (KL) vs ${parsedB.stateCode} (Perak)`
                : `${parsedA.stateCode || '--'} vs ${parsedB.stateCode || '--'}`}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-500 text-[10px] uppercase">DOB Delta</div>
            <div className="mt-1 font-bold text-white">
              {divergence ? `${divergence.deltaDays.toLocaleString()} days` : 'Enter valid NRICs'}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-500 text-[10px] uppercase">Gazette Hits</div>
            <div className="mt-1 font-bold text-slate-200">
              A: <span className="text-amber-300">{fixtureHitsA}</span> · B:{' '}
              <span className="text-sky-300">{fixtureHitsB}</span> / {fixtureGazetteMatches.length}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-500 text-[10px] uppercase">Local Web Cache</div>
            <div className="mt-1 font-bold text-emerald-300 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 shrink-0" />
              <span>{totalCacheCount} saved (24h TTL)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Panel Sub-Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'nric_audit', label: '1. NRIC & Biometric Alert', icon: Fingerprint },
            { id: 'gazette_xref', label: '2. Gazette (Warkah) Records', icon: BookOpen },
            { id: 'doc_scanner', label: '3. Doc & Text Scanner', icon: FileSearch },
            { id: 'web_offices', label: '4. Cached Web & Offices', icon: Globe }
          ] as { id: PanelSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map(tab => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: NRIC & BIOMETRIC ALERT AUDIT */}
      {subTab === 'nric_audit' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Side-by-Side MyKad Structural Comparison</h3>
            <button
              type="button"
              onClick={() => {
                setNricA(DEFAULT_NRIC_A);
                setNameA(DEFAULT_NAME_A);
                setNricB(DEFAULT_NRIC_B);
                setNameB(DEFAULT_NAME_B);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-slate-400 hover:text-white bg-slate-900 border border-slate-800 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Profile A */}
            <div className="bg-slate-900 border border-amber-800/50 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-amber-300 uppercase">Profile A</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-800">
                  {nricA.trim() === DEFAULT_NRIC_A ? 'DEMO FIXTURE (CASE STUDY)' : 'CUSTOM INPUT'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="text-[11px] text-slate-400 space-y-1">
                  <span>NRIC Number</span>
                  <input
                    value={nricA}
                    onChange={e => setNricA(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                    placeholder="YYMMDD-PB-###G"
                  />
                </label>
                <label className="text-[11px] text-slate-400 space-y-1">
                  <span>Declared Name</span>
                  <input
                    value={nameA}
                    onChange={e => setNameA(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Format Valid:</span>
                  <span className={parsedA.validFormat ? 'text-emerald-400' : 'text-red-400'}>
                    {parsedA.validFormat ? 'YES (syntax only)' : 'INVALID'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Decoded DOB:</span>
                  <span className="text-white">{parsedA.dobIso ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">State Code:</span>
                  <span className="text-amber-300 text-right">
                    {parsedA.stateCode || '--'} — {parsedA.stateName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Gender Parity:</span>
                  <span className="text-slate-200">{parsedA.gender ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-800 pt-1.5 mt-1.5">
                  <span className="text-slate-500">Age (08/13/17/18):</span>
                  <span className="text-slate-200">
                    {getAgeAtYear(parsedA.dobIso, 2008)} / {getAgeAtYear(parsedA.dobIso, 2013)} /{' '}
                    {getAgeAtYear(parsedA.dobIso, 2017)} / {getAgeAtYear(parsedA.dobIso, 2018)}
                  </span>
                </div>
              </div>
            </div>

            {/* Profile B */}
            <div className="bg-slate-900 border border-sky-800/50 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-sky-300 uppercase">Profile B</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950 text-sky-300 border border-sky-800">
                  {nricB.trim() === DEFAULT_NRIC_B ? 'USER-SUPPLIED (2017 INTAKE)' : 'CUSTOM INPUT'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="text-[11px] text-slate-400 space-y-1">
                  <span>NRIC Number</span>
                  <input
                    value={nricB}
                    onChange={e => setNricB(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                    placeholder="YYMMDD-PB-###G"
                  />
                </label>
                <label className="text-[11px] text-slate-400 space-y-1">
                  <span>Declared Name</span>
                  <input
                    value={nameB}
                    onChange={e => setNameB(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Format Valid:</span>
                  <span className={parsedB.validFormat ? 'text-emerald-400' : 'text-red-400'}>
                    {parsedB.validFormat ? 'YES (syntax only)' : 'INVALID'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Decoded DOB:</span>
                  <span className="text-white">{parsedB.dobIso ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">State Code:</span>
                  <span className="text-sky-300 text-right">
                    {parsedB.stateCode || '--'} — {parsedB.stateName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Gender Parity:</span>
                  <span className="text-slate-200">{parsedB.gender ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-800 pt-1.5 mt-1.5">
                  <span className="text-slate-500">Age (08/13/17/18):</span>
                  <span className="text-slate-200">
                    {getAgeAtYear(parsedB.dobIso, 2008)} / {getAgeAtYear(parsedB.dobIso, 2013)} /{' '}
                    {getAgeAtYear(parsedB.dobIso, 2017)} / {getAgeAtYear(parsedB.dobIso, 2018)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {divergence && stateCodeMismatch && (
            <div className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/60 rounded-lg p-3 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Different birth-state codes detected:</strong>{' '}
                <span className="font-mono">{parsedA.stateCode}</span> ({parsedA.stateName}) vs{' '}
                <span className="font-mono">{parsedB.stateCode}</span> ({parsedB.stateName}), DOB gap{' '}
                <span className="font-mono">{divergence.deltaYearsString}</span> ({divergence.deltaDays.toLocaleString()} days).
              </span>
            </div>
          )}

          {/* JPN Biometric Alert Inspection */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-red-400" />
                <h4 className="text-sm font-semibold text-white">
                  JPN Biometric Identity Mismatch Alert Inspection
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950 text-red-300 border border-red-800">
                UNVERIFIED — LOCAL FIXTURE TEXT
              </span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs space-y-2">
              <div className="text-[10px] font-mono text-slate-500 uppercase">
                Verbatim existing text in src/data/caseStudyData.ts (line 1444) — NOT live JPN/MACC output:
              </div>
              <blockquote className="text-slate-300 italic border-l-2 border-red-700 pl-3 leading-relaxed">
                {GANESAM_MINISTERIAL_DOSSIER.identityDivergence.evasionMechanisms.jpnBiometricConfirmation}
              </blockquote>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: PUBLIC GAZETTE (WARKAH) CROSS-REFERENCE */}
      {subTab === 'gazette_xref' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
              <div className="text-xs text-slate-400">
                Showing gazette (<em>warkah</em>) records filtered by{' '}
                <span className="font-mono text-amber-300">
                  {quickFilter.trim() ? `"${quickFilter.trim()}"` : 'ALL records'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={semanticQuery}
                  onChange={e => setSemanticQuery(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 w-full sm:w-56 focus:outline-none focus:border-indigo-400"
                  placeholder="Semantic rank query..."
                />
                <button
                  type="button"
                  onClick={() => void handleSemanticRank()}
                  disabled={semanticLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {semanticLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Semantic Rank</span>
                </button>
              </div>
            </div>
            {semanticError && (
              <div className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-800/70 rounded px-3 py-2">
                {semanticError}
              </div>
            )}

            <div className="bg-amber-950/20 border border-amber-800/40 rounded-lg p-3 text-xs text-amber-200/90 leading-relaxed space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Official Gazette Statement & Evidential Status:</span>
              </div>
              <p>
                Per AGC Federal Legislation Portal (lom.agc.gov.my) guidelines, subsidiary-legislation online coverage begins 26 April 2011, and portal printouts are reference copies—not Government Printer copies for proving law under section 61 of the Interpretation Acts (printed copies can be purchased from PNMB). All listed gazette fixture notices (Sel. G.N. 182/2008, 214/2010, P.U. (B) 290/2013, 412/2015, 512/2018) are unverified case study fixtures and report assertions that must be independently verified against official gazette issues.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  Local Gazette (Warkah) Fixtures ({fixtureGazetteMatches.length})
                </h3>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                Verify on lom.agc.gov.my
              </span>
            </div>

            {fixtureGazetteMatches.length === 0 ? (
              <div className="p-5 text-xs text-slate-400">
                No local fixture gazettes matched &ldquo;{quickFilter}&rdquo;. Try checking the cached public web results in Tab 4 or clear the filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Gazette Ref &amp; Date</th>
                      <th className="px-4 py-2.5">Title &amp; Subject</th>
                      <th className="px-4 py-2.5">Profile A</th>
                      <th className="px-4 py-2.5">Profile B</th>
                      <th className="px-4 py-2.5">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {fixtureGazetteMatches.map(({ rec, match, semanticScore }) => (
                      <tr key={rec.id} className="hover:bg-slate-800/40 align-top">
                        <td className="px-4 py-3 font-mono whitespace-nowrap">
                          <div className="text-amber-300 font-semibold">{rec.gazetteNumber}</div>
                          <div className="text-[11px] text-slate-500">{rec.publicationDate}</div>
                          <a
                            href={rec.officialUrl || (rec.type?.includes('FEDERAL') || rec.gazetteNumber.includes('P.U.') ? 'https://lom.agc.gov.my' : 'https://www.selangor.gov.my')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 mt-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{rec.officialUrl?.includes('agc.gov.my') ? 'lom.agc.gov.my' : 'selangor.gov.my'}</span>
                          </a>
                        </td>
                        <td className="px-4 py-3 max-w-md space-y-1">
                          <div className="font-medium text-white">{rec.officialTitle}</div>
                          <div className="text-[11px] text-slate-400">{rec.appointeeName}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-2">{rec.verbatimExcerpt}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {match.exactA ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-700">
                              <CheckCircle2 className="w-3 h-3" /> Exact
                            </span>
                          ) : match.partialA ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-amber-200">
                              Prefix
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                              <XCircle className="w-3 h-3" /> No
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {match.exactB ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950 text-sky-300 border border-sky-700">
                              <CheckCircle2 className="w-3 h-3" /> Exact
                            </span>
                          ) : match.partialB ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-sky-200">
                              Prefix
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                              <XCircle className="w-3 h-3" /> No
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-indigo-300 whitespace-nowrap">
                          {semanticScore !== undefined ? `${(semanticScore * 100).toFixed(1)}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Firestore Cloud Vault Cross-Reference */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">
                  Cloud Vault Matches ({vaultGazetteMatches.length})
                </h3>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => void loadVault()}
                  disabled={loadingVault}
                  className="text-xs text-slate-400 hover:text-white font-mono"
                >
                  {loadingVault ? 'Refreshing…' : 'Refresh'}
                </button>
              )}
            </div>

            {!user ? (
              <div className="p-4 text-xs text-slate-400">
                Sign in to cross-reference your saved Cloud Vault gazettes and snapshots.
              </div>
            ) : vaultError ? (
              <div className="p-4 text-xs text-red-300 font-mono">{vaultError}</div>
            ) : vaultGazetteMatches.length === 0 ? (
              <div className="p-4 text-xs text-slate-400">No matching Cloud Vault records found.</div>
            ) : (
              <div className="divide-y divide-slate-800">
                {vaultGazetteMatches.map(({ rec, match }) => (
                  <div key={rec.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium text-white truncate">{rec.title}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {rec.jurisdiction} · {rec.documentType.replace(/_/g, ' ')} · {rec.sha256Digest.slice(0, 10)}…
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          match.exactA
                            ? 'bg-amber-950 text-amber-300 border-amber-700'
                            : 'bg-slate-950 text-slate-500 border-slate-800'
                        }`}
                      >
                        A: {match.exactA ? 'MATCH' : match.partialA ? 'PREFIX' : 'NO'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          match.exactB
                            ? 'bg-sky-950 text-sky-300 border-sky-700'
                            : 'bg-slate-950 text-slate-500 border-slate-800'
                        }`}
                      >
                        B: {match.exactB ? 'MATCH' : match.partialB ? 'PREFIX' : 'NO'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Official Portal Links */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase text-slate-300">
              Official Public Registry &amp; Gazette Portals
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {CASE_REFERENCE_WEBPAGES.map(ref => (
                <a
                  key={ref.key}
                  href={ref.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-950 border border-slate-800 hover:border-amber-600/60 rounded-lg p-3 flex items-start justify-between gap-2 transition-colors min-w-0"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-medium text-white truncate">{ref.title}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">{ref.sourceUrl}</div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: UPLOAD / PASTE DOCUMENT SCANNER */}
      {subTab === 'doc_scanner' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">Local Gazette / Document Scanner</h3>
              <p className="text-xs text-slate-400">
                Instant offline token scan plus optional free-tier Gemini Flash document analysis.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.csv,.md,.json,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File (max 10 MB)</span>
              </button>
            </div>
          </div>

          {uploadedFile && (
            <div className="flex items-center justify-between gap-2 bg-slate-950 border border-emerald-800/60 rounded-lg px-3 py-2 text-xs font-mono">
              <span className="text-emerald-300 truncate">
                {uploadedFile.name} ({Math.round(uploadedFile.size / 1024)} KB)
              </span>
              <button
                type="button"
                onClick={() => {
                  setUploadedFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="text-slate-400 hover:text-white shrink-0"
              >
                Remove
              </button>
            </div>
          )}

          <textarea
            value={scanText}
            onChange={e => setScanText(e.target.value)}
            rows={7}
            placeholder="Paste official e-Federal Gazette text, Deed Poll notice, or bank notes here..."
            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
          />

          {localScanStats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs font-mono">
              {localScanStats.map(stat => (
                <div
                  key={stat.label}
                  className={`rounded border px-2.5 py-2 flex items-center justify-between gap-2 ${
                    stat.count > 0
                      ? 'bg-amber-950/40 border-amber-700/70 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="truncate">{stat.label}</span>
                  <span className="font-bold tabular-nums">{stat.count}</span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={docQuestion}
                onChange={e => setDocQuestion(e.target.value)}
                placeholder="Optional question about the uploaded file or pasted text..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                onClick={() => void handleAnalyzeDoc()}
                disabled={docLoading || (!scanText.trim() && !uploadedFile)}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {docLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Analyze (Free Tier)</span>
              </button>
            </div>
            {health && !health.geminiConfigured && (
              <div className="text-[11px] font-mono text-slate-400">
                Server Gemini key not configured — offline token scan still works.
              </div>
            )}
            {docError && (
              <div className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-800/70 rounded-lg p-3">
                {docError}
              </div>
            )}
            {docAnalysis && (
              <div className="bg-slate-950 border border-indigo-800/60 rounded-lg p-4 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                {docAnalysis}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CACHED FREE-TIER WEB CHECK & OFFICIAL OFFICES */}
      {subTab === 'web_offices' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Web Search Grounding with localStorage cache */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-400" />
                  <h3 className="text-sm font-semibold text-white">Public Gazette Web Check</h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/70 px-2 py-0.5 rounded">
                  Cached 24h in Browser
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {WEB_QUERY_PRESETS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => void handleWebCheck(preset)}
                    className="text-[10px] font-mono px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:border-sky-600/60 hover:text-sky-200 text-left break-all"
                  >
                    {preset.length > 50 ? `${preset.slice(0, 50)}…` : preset}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={webQuery}
                  onChange={e => setWebQuery(e.target.value)}
                  placeholder="Search public gazette citation or subject..."
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleWebCheck(undefined, false)}
                    disabled={webLoading || !webQuery.trim()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
                  >
                    {webLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    <span>Check</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleWebCheck(undefined, true)}
                    disabled={webLoading || !webQuery.trim()}
                    title="Bypass cache and fetch fresh result"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {webCacheMeta && (
                <div className="text-[10px] font-mono text-slate-400 flex items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded border ${
                      webCacheMeta.hit
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-sky-950 text-sky-300 border-sky-800'
                    }`}
                  >
                    {webCacheMeta.hit ? 'CACHE HIT — NO API CALL' : 'FRESH LIVE RESULT CACHED'}
                  </span>
                  <span>{formatAgeLabel(webCacheMeta.savedAt)}</span>
                </div>
              )}

              {webError && (
                <div className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-800/70 rounded p-2.5 break-words">
                  {webError}
                </div>
              )}

              {webAnswer && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-3">
                  <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                    {webAnswer}
                  </div>
                  {webSources.length > 0 && (
                    <div className="border-t border-slate-800 pt-2 space-y-1.5">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Sources</div>
                      {webSources.map(src => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[11px] text-sky-300 hover:text-sky-200 truncate"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{src.title || src.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Official Verification Offices (Maps Grounding + Cache) */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">Official Verification Offices</h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/70 px-2 py-0.5 rounded">
                  Cached 24h in Browser
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {OFFICIAL_OFFICE_PRESETS.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => void handleOfficeSearch(preset.query)}
                    className="text-[10px] font-mono px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:border-emerald-600/60 hover:text-emerald-200"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={officeQuery}
                  onChange={e => setOfficeQuery(e.target.value)}
                  placeholder="Search official JPN, SSM, AGC, or court office..."
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleOfficeSearch(undefined, false)}
                    disabled={officeLoading || !officeQuery.trim()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
                  >
                    {officeLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                    <span>Find</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleOfficeSearch(undefined, true)}
                    disabled={officeLoading || !officeQuery.trim()}
                    title="Bypass cache and fetch fresh result"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {officeCacheMeta && (
                <div className="text-[10px] font-mono text-slate-400 flex items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded border ${
                      officeCacheMeta.hit
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-sky-950 text-sky-300 border-sky-800'
                    }`}
                  >
                    {officeCacheMeta.hit ? 'CACHE HIT — NO API CALL' : 'FRESH LIVE RESULT CACHED'}
                  </span>
                  <span>{formatAgeLabel(officeCacheMeta.savedAt)}</span>
                </div>
              )}

              {officeError && (
                <div className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-800/70 rounded p-2.5 break-words">
                  {officeError}
                </div>
              )}

              {officeAnswer && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-3">
                  <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed break-words">
                    {officeAnswer}
                  </div>
                  {officePlaces.length > 0 && (
                    <div className="border-t border-slate-800 pt-2 space-y-2">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Google Maps Links</div>
                      {officePlaces.map(place => (
                        <div key={place.url} className="space-y-1">
                          <a
                            href={place.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 hover:text-emerald-200 break-all"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>{place.name || place.url}</span>
                          </a>
                          {place.reviewSnippets && place.reviewSnippets.length > 0 && (
                            <div className="text-[10px] text-slate-500 pl-4 space-y-0.5">
                              {place.reviewSnippets.slice(0, 2).map((snip, idx) => {
                                const txt = extractSafeReviewText(snip);
                                return txt ? <div key={idx}>&ldquo;{txt}&rdquo;</div> : null;
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Saved Cache History Table */}
          {cachedWebEntries.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono font-bold uppercase text-slate-300">
                  Cached Free-Tier Web Checks ({cachedWebEntries.length}) — Included in PDF Export
                </div>
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-red-300 hover:text-red-200"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear All Cache</span>
                </button>
              </div>
              <div className="divide-y divide-slate-800">
                {cachedWebEntries.map(entry => (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => {
                      setWebQuery(entry.query);
                      setWebAnswer(entry.data.answer);
                      setWebSources(entry.data.sources);
                      setWebCacheMeta({ hit: true, savedAt: entry.savedAt });
                    }}
                    className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 px-2 rounded transition-colors text-xs"
                  >
                    <span className="font-mono text-sky-300 truncate">{entry.query}</span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {formatAgeLabel(entry.savedAt)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
