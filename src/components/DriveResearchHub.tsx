/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  ExternalLink,
  FileSearch,
  FolderPlus,
  HardDrive,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  ShieldCheck,
  Table2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  classifyDriveFile,
  createDriveFolder,
  DriveApiError,
  DriveFileItem,
  extractDeterministicIdentifiers,
  getDriveFileTextPreview,
  getMimeLabel,
  moveDriveFileToFolder,
  renameDriveFile,
  RESEARCH_BUCKET_META,
  ResearchBucket,
  searchDriveFiles
} from '../services/googleDriveService';
import { openGooglePicker } from '../services/googlePickerService';
import {
  createPresentationDeck,
  fetchPresentationSummary,
  fetchSpreadsheetMetadata,
  fetchSpreadsheetTabValues,
  PresentationSummary,
  SpreadsheetMetadataSummary
} from '../services/googleSlidesSheetsService';
import {
  parseMalaysianNricDetails,
  validateIBAN,
  validateSwissUID
} from '../services/forensicValidators';
import { createEvidenceArchive } from '../services/evidenceArchiveService';

interface PendingDriveMutation {
  type: 'rename' | 'move_bucket';
  file: DriveFileItem;
  newName?: string;
  targetBucket?: ResearchBucket;
}

const MIME_FILTERS = [
  { label: 'All Files', value: 'ALL' },
  { label: 'PDFs', value: 'application/pdf' },
  { label: 'Google Docs', value: 'application/vnd.google-apps.document' },
  { label: 'Google Sheets', value: 'application/vnd.google-apps.spreadsheet' },
  { label: 'Google Slides', value: 'application/vnd.google-apps.presentation' },
  { label: 'Folders', value: 'application/vnd.google-apps.folder' }
] as const;

export const DriveResearchHub: React.FC = () => {
  const {
    user,
    accessToken,
    authReady,
    isConnectingWorkspace,
    authNotice,
    connectWorkspace,
    invalidateAccessToken
  } = useAuth();

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Search / filter / sort
  const [searchInput, setSearchInput] = useState('');
  const [mimeFilter, setMimeFilter] = useState<string>('ALL');
  const [bucketFilter, setBucketFilter] = useState<ResearchBucket | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'modified_desc' | 'modified_asc' | 'name_asc'>('modified_desc');

  // Inspector state
  const [previewText, setPreviewText] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [slidesSummary, setSlidesSummary] = useState<PresentationSummary | null>(null);
  const [sheetMeta, setSheetMeta] = useState<SpreadsheetMetadataSummary | null>(null);
  const [selectedSheetTab, setSelectedSheetTab] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);

  // Slides deck creation
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [isCreatingDeck, setIsCreatingDeck] = useState(false);

  // Rename input
  const [renameDraft, setRenameDraft] = useState('');
  const [pendingMutation, setPendingMutation] = useState<PendingDriveMutation | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof DriveApiError && err.status === 401) {
        invalidateAccessToken();
        setErrorMsg('Google Drive session expired. Please sign in again.');
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Google Workspace request failed.');
    },
    [invalidateAccessToken]
  );

  const loadFiles = useCallback(
    async (queryText = searchInput, mime = mimeFilter) => {
      if (!accessToken) return;
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const result = await searchDriveFiles(accessToken, {
          queryText,
          mimeFilter: mime,
          pageSize: 100
        });
        setFiles(result);
        setSelectedFile(prev =>
          prev ? result.find(f => f.id === prev.id) ?? result[0] ?? null : result[0] ?? null
        );
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [accessToken, searchInput, mimeFilter, handleApiError]
  );

  useEffect(() => {
    if (accessToken) {
      void loadFiles('', 'ALL');
    } else {
      setFiles([]);
      setSelectedFile(null);
    }
  }, [accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load preview, Slides, or Sheets metadata whenever the selected file changes
  useEffect(() => {
    if (!accessToken || !selectedFile) {
      setPreviewText('');
      setSlidesSummary(null);
      setSheetMeta(null);
      setSheetRows([]);
      return;
    }

    let cancelled = false;
    setRenameDraft(selectedFile.name);
    setPreviewText('');
    setSlidesSummary(null);
    setSheetMeta(null);
    setSelectedSheetTab('');
    setSheetRows([]);
    setIsLoadingPreview(true);

    (async () => {
      try {
        const text = await getDriveFileTextPreview(accessToken, selectedFile);
        if (!cancelled) setPreviewText(text);

        if (selectedFile.mimeType === 'application/vnd.google-apps.presentation') {
          const deck = await fetchPresentationSummary(accessToken, selectedFile.id);
          if (!cancelled) setSlidesSummary(deck);
        }

        if (selectedFile.mimeType === 'application/vnd.google-apps.spreadsheet') {
          const meta = await fetchSpreadsheetMetadata(accessToken, selectedFile.id);
          if (!cancelled) {
            setSheetMeta(meta);
            const firstTab = meta.sheetTitles[0] ?? '';
            setSelectedSheetTab(firstTab);
            if (firstTab) {
              const rows = await fetchSpreadsheetTabValues(accessToken, selectedFile.id, firstTab);
              if (!cancelled) setSheetRows(rows);
            }
          }
        }
      } catch (err) {
        if (!cancelled) handleApiError(err);
      } finally {
        if (!cancelled) setIsLoadingPreview(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accessToken, selectedFile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSheetTab = async (tabName: string) => {
    if (!accessToken || !selectedFile) return;
    setSelectedSheetTab(tabName);
    setIsLoadingPreview(true);
    try {
      const rows = await fetchSpreadsheetTabValues(accessToken, selectedFile.id, tabName);
      setSheetRows(rows);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleOpenPicker = async () => {
    if (!accessToken) return;
    setErrorMsg(null);
    try {
      await openGooglePicker(accessToken, docs => {
        if (docs.length === 0) return;
        const picked = docs[0];
        const mapped: DriveFileItem = {
          id: picked.id,
          name: picked.name,
          mimeType: picked.mimeType,
          webViewLink: picked.url
        };
        setFiles(prev => (prev.some(f => f.id === mapped.id) ? prev : [mapped, ...prev]));
        setSelectedFile(mapped);
        setNotice(`Picked "${picked.name}" from Google Drive.`);
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open Google Picker.');
    }
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newDeckTitle.trim()) return;
    setIsCreatingDeck(true);
    setErrorMsg(null);
    try {
      const created = await createPresentationDeck(accessToken, newDeckTitle.trim());
      setNewDeckTitle('');
      setNotice(`Created Google Slides deck "${created.title}".`);
      await loadFiles(searchInput, mimeFilter);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsCreatingDeck(false);
    }
  };

  const handleArchiveSelected = async () => {
    if (!user?.uid || !selectedFile) return;
    setIsArchiving(true);
    setErrorMsg(null);
    try {
      const bucket = classifyDriveFile(selectedFile);
      const jurisdictionMap: Record<ResearchBucket, 'CH' | 'GB' | 'MY' | 'KY' | 'GLOBAL'> = {
        SWITZERLAND: 'CH',
        UK: 'GB',
        HONG_KONG: 'GLOBAL',
        CAYMAN: 'KY',
        MALAYSIA_BANK_SSM: 'MY',
        TRUST_SWIFT: 'GLOBAL',
        UNSORTED: 'GLOBAL'
      };
      const saved = await createEvidenceArchive(user.uid, {
        title: selectedFile.name.slice(0, 200),
        sourceUrl: selectedFile.webViewLink ?? '',
        jurisdiction: jurisdictionMap[bucket],
        documentType: 'WEBPAGE_ARCHIVE',
        evidenceTier: 'T3_SECONDARY_OPEN_SOURCE',
        legalAccessTier: 'PUBLIC_OPEN',
        archiveFormat: 'BOTH',
        capturedExcerpt: previewText || `Google Drive file ID: ${selectedFile.id} (${selectedFile.mimeType})`,
        pdfFilename: `drive-${selectedFile.id}.pdf`,
        notes: `Imported from Google Drive bucket: ${RESEARCH_BUCKET_META[bucket].label}.`,
        status: 'ACTIVE'
      });
      setNotice(`Archived "${saved.title}" to Cloud Webpage Archive (SHA-256 ${saved.sha256Digest.slice(0, 12)}...).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not archive file.');
    } finally {
      setIsArchiving(false);
    }
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !accessToken) return;
    const mutation = pendingMutation;
    setPendingMutation(null);
    setErrorMsg(null);
    try {
      if (mutation.type === 'rename' && mutation.newName) {
        const updated = await renameDriveFile(accessToken, mutation.file.id, mutation.newName);
        setFiles(prev => prev.map(f => (f.id === updated.id ? { ...f, name: updated.name } : f)));
        setSelectedFile(prev => (prev && prev.id === updated.id ? { ...prev, name: updated.name } : prev));
        setNotice(`Renamed file to "${updated.name}".`);
      } else if (mutation.type === 'move_bucket' && mutation.targetBucket) {
        const folderName = `[Case Research] ${RESEARCH_BUCKET_META[mutation.targetBucket].label}`;
        const existingFolder = files.find(
          f =>
            f.mimeType === 'application/vnd.google-apps.folder' &&
            f.name === folderName
        );
        const folder = existingFolder ?? (await createDriveFolder(accessToken, folderName));
        await moveDriveFileToFolder(accessToken, mutation.file, folder.id);
        setNotice(`Moved "${mutation.file.name}" into folder "${folder.name}".`);
        await loadFiles(searchInput, mimeFilter);
      }
    } catch (err) {
      handleApiError(err);
    }
  };

  const bucketCounts = useMemo(() => {
    const counts: Record<ResearchBucket, number> = {
      SWITZERLAND: 0,
      UK: 0,
      HONG_KONG: 0,
      CAYMAN: 0,
      MALAYSIA_BANK_SSM: 0,
      TRUST_SWIFT: 0,
      UNSORTED: 0
    };
    files.forEach(f => {
      counts[classifyDriveFile(f)] += 1;
    });
    return counts;
  }, [files]);

  const visibleFiles = useMemo(() => {
    const filtered =
      bucketFilter === 'ALL'
        ? files
        : files.filter(f => classifyDriveFile(f) === bucketFilter);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      const at = a.modifiedTime ? new Date(a.modifiedTime).getTime() : 0;
      const bt = b.modifiedTime ? new Date(b.modifiedTime).getTime() : 0;
      return sortBy === 'modified_asc' ? at - bt : bt - at;
    });
  }, [files, bucketFilter, sortBy]);

  const detectedIds = useMemo(() => {
    if (!previewText) return { ibans: [], swissUids: [], malaysianNrics: [] };
    return extractDeterministicIdentifiers(previewText);
  }, [previewText]);

  if (!authReady) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-12 text-center text-xs font-mono text-slate-400">
        Checking Google Drive connection...
      </div>
    );
  }

  if (!user || !accessToken) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-10 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
          <HardDrive className="w-6 h-6 text-amber-400" />
        </div>
        <div className="space-y-2 max-w-lg mx-auto">
          <h2 className="text-lg font-bold text-white">Connect Google Drive, Picker &amp; Slides</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Sign in with Google to smart-search, auto-sort, pick files with Google Picker, inspect Google Slides and Google Sheets, run format checks on IBANs/Swiss UIDs/NRICs found in your docs, and archive proofs into your cloud vault. Any rename or folder move always asks for confirmation first.
          </p>
        </div>
        {authNotice && (
          <div className="max-w-lg mx-auto p-3 rounded bg-amber-950/40 border border-amber-800/60 text-xs font-mono text-amber-300 leading-relaxed">
            {authNotice}
          </div>
        )}
        <div className="max-w-lg mx-auto p-3 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
          Using <strong className="text-slate-200">Google Advanced Protection</strong>? Google blocks unverified apps from requesting Drive, Slides, or Sheets scopes (<span className="font-mono text-amber-300">Error 400: policy_enforced</span>). The rest of the app (Cloud Vault, PDF export, Case Walkthrough, and Entity Graph) works without connecting Drive, or you can connect using a Google account without Advanced Protection.
        </div>
        <GoogleSignInButton
          onClick={connectWorkspace}
          disabled={isConnectingWorkspace}
          label={isConnectingWorkspace ? 'Connecting...' : 'Connect Google Drive & Slides'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-amber-400" />
              <span>Google Drive Research Organizer, Picker &amp; Slides</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Smart search and group files in <span className="font-mono text-slate-200">{user.email}</span>’s Drive, validate identifiers inside documents, and inspect Slides &amp; Sheets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleOpenPicker()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              <FileSearch className="w-3.5 h-3.5" />
              <span>Open Google Picker</span>
            </button>
            <button
              type="button"
              onClick={() => void loadFiles(searchInput, mimeFilter)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Search + MIME + Sort */}
        <form
          onSubmit={e => {
            e.preventDefault();
            void loadFiles(searchInput, mimeFilter);
          }}
          className="grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs"
        >
          <div className="md:col-span-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search Drive filenames & full text (e.g. Arkion, CIMB, 12584584, Cayman)..."
              className="w-full bg-slate-950 border border-slate-700 rounded pl-9 pr-3 py-2 text-slate-100"
            />
          </div>
          <select
            value={mimeFilter}
            onChange={e => {
              const next = e.target.value;
              setMimeFilter(next);
              void loadFiles(searchInput, next);
            }}
            className="bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-200"
          >
            {MIME_FILTERS.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-200"
          >
            <option value="modified_desc">Newest First</option>
            <option value="modified_asc">Oldest First</option>
            <option value="name_asc">Name A → Z</option>
          </select>
          <button
            type="submit"
            className="px-3 py-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold"
          >
            Search
          </button>
        </form>

        {/* Auto-category filter pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800 text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setBucketFilter('ALL')}
            className={`px-2.5 py-1 rounded border ${
              bucketFilter === 'ALL'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            All ({files.length})
          </button>
          {(Object.keys(RESEARCH_BUCKET_META) as ResearchBucket[]).map(bucket => (
            <button
              key={bucket}
              type="button"
              onClick={() => setBucketFilter(bucket)}
              className={`px-2.5 py-1 rounded border ${
                bucketFilter === bucket
                  ? `${RESEARCH_BUCKET_META[bucket].colorClass} font-bold`
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {RESEARCH_BUCKET_META[bucket].label.split(' (')[0]} ({bucketCounts[bucket]})
            </button>
          ))}
        </div>

        {/* Quick Create Google Slides Deck */}
        <form
          onSubmit={e => void handleCreateDeck(e)}
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800 text-xs"
        >
          <Presentation className="w-4 h-4 text-orange-400 shrink-0" />
          <input
            type="text"
            value={newDeckTitle}
            onChange={e => setNewDeckTitle(e.target.value)}
            placeholder="New Google Slides deck title (e.g. Case Summary Briefing)..."
            className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-slate-100"
          />
          <button
            type="submit"
            disabled={isCreatingDeck || !newDeckTitle.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isCreatingDeck ? 'Creating...' : 'Create Slides Deck'}</span>
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded bg-red-950/40 border border-red-800/60 text-xs font-mono text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="break-words">{errorMsg}</span>
        </div>
      )}

      {notice && (
        <div className="p-3 rounded bg-emerald-950/40 border border-emerald-800/60 text-xs font-mono text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Split View: Sorted File List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Matching Files ({visibleFiles.length})</span>
            <span className="font-mono text-slate-500">Auto-sorted by filename keywords</span>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-2.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-14 rounded bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : visibleFiles.length === 0 ? (
            <div className="p-10 text-center space-y-1.5 text-xs text-slate-400">
              <HardDrive className="w-7 h-7 text-slate-600 mx-auto" />
              <div className="font-semibold text-slate-300">No Drive files match this filter</div>
              <p>Try clearing the search query or clicking Open Google Picker.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80 max-h-[640px] overflow-y-auto">
              {visibleFiles.map(file => {
                const bucket = classifyDriveFile(file);
                const isSelected = selectedFile?.id === file.id;
                return (
                  <div
                    key={file.id}
                    onClick={() => setSelectedFile(file)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-medium text-white truncate">{file.name}</div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
                          <span>{getMimeLabel(file.mimeType)}</span>
                          {file.modifiedTime && (
                            <span>· {new Date(file.modifiedTime).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 ${RESEARCH_BUCKET_META[bucket].colorClass}`}
                      >
                        {RESEARCH_BUCKET_META[bucket].label.split(' (')[0]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Inspector */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
          {selectedFile ? (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  {getMimeLabel(selectedFile.mimeType)} · Inspector
                </div>
                <h3 className="text-sm font-bold text-white break-words">{selectedFile.name}</h3>
                {selectedFile.webViewLink && (
                  <a
                    href={selectedFile.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400 hover:underline"
                  >
                    <span>Open in Google Drive</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Archive & Organize actions */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => void handleArchiveSelected()}
                  disabled={isArchiving}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-xs font-bold"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{isArchiving ? 'Archiving...' : 'Archive Proof to Cloud Vault'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPendingMutation({
                      type: 'move_bucket',
                      file: selectedFile,
                      targetBucket: classifyDriveFile(selectedFile)
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Move to Research Folder</span>
                </button>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={renameDraft}
                    onChange={e => setRenameDraft(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!renameDraft.trim() || renameDraft.trim() === selectedFile.name) return;
                      setPendingMutation({
                        type: 'rename',
                        file: selectedFile,
                        newName: renameDraft.trim()
                      });
                    }}
                    className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-200"
                  >
                    Rename
                  </button>
                </div>
              </div>

              {/* Slides Deck Viewer */}
              {slidesSummary && (
                <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="font-mono text-orange-300 font-bold flex items-center gap-1.5">
                    <Presentation className="w-3.5 h-3.5" />
                    <span>Slides ({slidesSummary.slideCount})</span>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1.5">
                    {slidesSummary.slides.map(s => (
                      <div key={s.objectId} className="p-2 rounded bg-slate-900 border border-slate-800">
                        <div className="text-[10px] font-mono text-slate-400">Slide {s.index}</div>
                        <div className="text-[11px] text-slate-200">
                          {s.textSnippets[0] || '(No text content)'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Google Sheets Dynamic Tab Viewer */}
              {sheetMeta && (
                <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="font-mono text-emerald-300 font-bold flex items-center gap-1.5">
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Sheet Tabs ({sheetMeta.sheetTitles.length})</span>
                  </div>
                  {sheetMeta.sheetTitles.length > 0 && (
                    <select
                      value={selectedSheetTab}
                      onChange={e => void handleSelectSheetTab(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-100"
                    >
                      {sheetMeta.sheetTitles.map(tab => (
                        <option key={tab} value={tab}>{tab}</option>
                      ))}
                    </select>
                  )}
                  <div className="max-h-36 overflow-auto text-[10px] font-mono text-slate-300">
                    {sheetRows.slice(0, 8).map((row, idx) => (
                      <div key={idx} className="truncate py-0.5 border-b border-slate-800/70">
                        {row.join(' | ')}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deterministic Identifier Scanner */}
              {(detectedIds.ibans.length > 0 ||
                detectedIds.swissUids.length > 0 ||
                detectedIds.malaysianNrics.length > 0) && (
                <div className="p-3 rounded bg-slate-950 border border-emerald-900/60 space-y-2 text-[11px] font-mono">
                  <div className="text-emerald-300 font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Deterministic Format Checks</span>
                  </div>
                  {detectedIds.ibans.map(iban => {
                    const res = validateIBAN(iban);
                    return (
                      <div key={iban} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-300">{iban}</span>
                        <span className={res.status === 'VALID_FORMAT' ? 'text-emerald-400' : 'text-red-400'}>
                          {res.status}
                        </span>
                      </div>
                    );
                  })}
                  {detectedIds.swissUids.map(uid => {
                    const res = validateSwissUID(uid);
                    return (
                      <div key={uid} className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">{uid}</span>
                        <span className={res.status === 'VALID_FORMAT' ? 'text-emerald-400' : 'text-red-400'}>
                          {res.status}
                        </span>
                      </div>
                    );
                  })}
                  {detectedIds.malaysianNrics.map(nric => {
                    const parsed = parseMalaysianNricDetails(nric);
                    return (
                      <div key={nric} className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">{parsed.formatted}</span>
                        <span className="text-amber-300">{parsed.stateName}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Text Preview */}
              {isLoadingPreview ? (
                <div className="h-24 rounded bg-slate-800/50 animate-pulse" />
              ) : previewText ? (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Extracted Text Excerpt</div>
                  <pre className="p-3 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {previewText.slice(0, 2500)}
                  </pre>
                </div>
              ) : (
                <div className="text-[11px] font-mono text-slate-500">
                  No plain-text preview available for this file type. Open it in Drive or archive its metadata.
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-xs font-mono text-slate-500">
              Select or pick a file to inspect, verify identifiers, or archive its proof.
            </div>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal for Rename / Move */}
      {pendingMutation && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-lg p-5 space-y-4">
            <h4 className="text-sm font-bold text-white">
              {pendingMutation.type === 'rename'
                ? 'Rename Google Drive file?'
                : 'Move Google Drive file into folder?'}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {pendingMutation.type === 'rename'
                ? `Rename "${pendingMutation.file.name}" to "${pendingMutation.newName}" in your Google Drive?`
                : `Move "${pendingMutation.file.name}" into folder "[Case Research] ${
                    RESEARCH_BUCKET_META[pendingMutation.targetBucket ?? 'UNSORTED'].label
                  }"? (Creates the folder if it does not exist yet.)`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMutation(null)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedMutation()}
                className="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
              >
                Confirm Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
