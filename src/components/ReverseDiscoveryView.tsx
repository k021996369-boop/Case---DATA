/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Plus,
  Link2,
  Trash2,
  Download,
  RotateCcw,
  CheckSquare,
  ShieldAlert,
  ShieldCheck,
  BookOpen,
  ExternalLink,
  AlertTriangle,
  ArrowRight,
  FileWarning,
  ClipboardCheck,
  Sparkles,
  Scale,
  FolderLock,
  Fingerprint,
  X,
  Clock,
  ChevronLeft,
  ChevronRight,
  Package,
  History,
  ThumbsDown,
  ThumbsUp
} from 'lucide-react';
import {
  DISCOVERY_STAGES,
  DISCOVERY_STATUS_META,
  DISCOVERY_WORKSTREAMS,
  EVIDENCE_CLASS_META,
  EVIDENCE_AUDIT_SUMMARY,
  INITIAL_DISCOVERY_MAP,
  LEGAL_DOMAIN_META,
  MALAYSIAN_OFFICIAL_SOURCES,
  PDF_DIGEST_MISMATCHES,
  PLACEHOLDER_HASH_FINDINGS,
  computeSafeguardReport,
  isActiveInYear,
  normalizeDiscoveryMap,
  DatePrecision,
  DiscoveryEdge,
  DiscoveryLinkStatus,
  DiscoveryNode,
  DiscoveryStage,
  DiscoveryWorkstreamId,
  EvidenceClass,
  LegalDeterminationDomain,
  ResearchTask,
  ReverseDiscoveryMap
} from '../data/reverseDiscoveryData';

const STORAGE_KEY = 'archon_reverse_discovery_map_v1';

type SubTab = 'map' | 'audit' | 'sources';

interface ReverseDiscoveryViewProps {
  onOpenCourtSearch: () => void;
  onOpenNricVerify: () => void;
  onOpenVault: () => void;
}

function loadSavedMap(): ReverseDiscoveryMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DISCOVERY_MAP;
    const parsed = JSON.parse(raw) as Partial<ReverseDiscoveryMap>;
    return normalizeDiscoveryMap(parsed);
  } catch {
    return INITIAL_DISCOVERY_MAP;
  }
}

function isPlaceholderSource(src?: string): boolean {
  if (!src) return true;
  const lower = src.trim().toLowerCase();
  return (
    !lower ||
    lower.includes('unreferenced') ||
    lower.includes('source required') ||
    lower === 'tbd' ||
    lower === 'none'
  );
}

function inferSourceIdsForStage(stage: DiscoveryStage, text: string): { ids: string[]; route: string } {
  const lower = text.toLowerCase();
  if (lower.includes('court') || lower.includes('probate') || lower.includes('docket') || lower.includes('sabah') || lower.includes('sarawak')) {
    return { ids: ['S3', 'S10'], route: 'Live public browser on e-Kehakiman / High Court probate registry inquiry.' };
  }
  if (lower.includes('ssm') || lower.includes('company') || lower.includes('share') || lower.includes('bo ')) {
    return { ids: ['S4', 'S5'], route: 'SSM Company Profile & CTC images (note: BO product S5 is restricted).' };
  }
  if (lower.includes('land') || lower.includes('title') || lower.includes('lot') || lower.includes('carian')) {
    return { ids: ['S6'], route: 'State Land Office / PTG official title search (carian rasmi) & registered instruments.' };
  }
  if (lower.includes('gazette') || lower.includes('warkah') || lower.includes('foi') || lower.includes('selangor')) {
    return { ids: ['S7', 'S8', 'S9'], route: 'AGC portal (post-26 Apr 2011), PNMB printed gazette, or Selangor FOI (RM12 upfront).' };
  }
  if (stage === 'POSSIBLE_ESTATE' || stage === 'ENTITLEMENT') {
    return { ids: ['S1', 'S2', 'S3'], route: 'JKPTG MyLAND (Form A/P, Act 98) or High Court Probate Registry (Act 97).' };
  }
  if (stage === 'ASSET_CONTROL') {
    return { ids: ['S4', 'S6'], route: 'Confirm exact company number (SSM) or state/lot title (PTG) before requesting filings.' };
  }
  return { ids: [], route: 'Obtain authorized primary record through bank, JPN, or legal counsel.' };
}

function formatDateRange(from?: string, to?: string): string {
  if (!from && !to) return 'UNDATED';
  if (from && to && from === to) return from;
  if (from && to) return `${from} → ${to}`;
  if (from) return `${from} → open`;
  return `until ${to}`;
}

export const ReverseDiscoveryView: React.FC<ReverseDiscoveryViewProps> = ({
  onOpenCourtSearch,
  onOpenNricVerify,
  onOpenVault
}) => {
  const [subTab, setSubTab] = useState<SubTab>('map');
  const [map, setMap] = useState<ReverseDiscoveryMap>(() => loadSavedMap());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [guardWarning, setGuardWarning] = useState<string | null>(null);

  // Workstream filter
  const [selectedWorkstream, setSelectedWorkstream] = useState<DiscoveryWorkstreamId | 'ALL'>('ALL');

  // Temporal / Time-Travel Scrubber
  const [timeFilterActive, setTimeFilterActive] = useState(false);
  const [asOfYear, setAsOfYear] = useState<number>(2023);

  // Expandable 5 Safeguards details
  const [expandedSafeguard, setExpandedSafeguard] = useState<string | null>(null);

  // Add Node form state
  const [showAddNode, setShowAddNode] = useState(false);
  const [newNodeWorkstream, setNewNodeWorkstream] = useState<DiscoveryWorkstreamId>('ASSET_DISCOVERY');
  const [newNodeStage, setNewNodeStage] = useState<DiscoveryStage>('ASSET_CONTROL');
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeSubtitle, setNewNodeSubtitle] = useState('');
  const [newNodeRole, setNewNodeRole] = useState('');
  const [newNodeFrom, setNewNodeFrom] = useState('');
  const [newNodeTo, setNewNodeTo] = useState('');
  const [newNodeStatus, setNewNodeStatus] = useState<DiscoveryLinkStatus>('CANDIDATE_ONLY');
  const [newNodeClass, setNewNodeClass] = useState<EvidenceClass>('user_allegation');
  const [newNodeSource, setNewNodeSource] = useState('');
  const [newNodeMissing, setNewNodeMissing] = useState('');

  // Add Connection form state
  const [showAddEdge, setShowAddEdge] = useState(false);
  const [edgeFromId, setEdgeFromId] = useState(map.nodes[0]?.id ?? '');
  const [edgeToId, setEdgeToId] = useState(map.nodes[1]?.id ?? '');
  const [edgeWorkstream, setEdgeWorkstream] = useState<DiscoveryWorkstreamId>('OWNERSHIP_RECONSTRUCTION');
  const [edgeLegalDomain, setEdgeLegalDomain] = useState<LegalDeterminationDomain>('OWNERSHIP_CONTROL');
  const [edgeLabel, setEdgeLabel] = useState('');
  const [edgeFromDate, setEdgeFromDate] = useState('');
  const [edgeToDate, setEdgeToDate] = useState('');
  const [edgeDatePrecision, setEdgeDatePrecision] = useState<DatePrecision>('YEAR');
  const [edgeStatus, setEdgeStatus] = useState<DiscoveryLinkStatus>('CANDIDATE_ONLY');
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeCounter, setEdgeCounter] = useState('');

  // Inline source / alias / counter-evidence editors
  const [editingSourceNodeId, setEditingSourceNodeId] = useState<string | null>(null);
  const [sourceDraft, setSourceDraft] = useState('');
  const [editingAliasNodeId, setEditingAliasNodeId] = useState<string | null>(null);
  const [aliasDraft, setAliasDraft] = useState('');
  const [aliasYearDraft, setAliasYearDraft] = useState('');
  const [editingEdgeNote, setEditingEdgeNote] = useState<{ edgeId: string; mode: 'support' | 'contradict' } | null>(null);
  const [edgeNoteDraft, setEdgeNoteDraft] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore quota errors silently in constrained environments
    }
  }, [map]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setGuardWarning(null);
    window.setTimeout(() => setStatusMessage(prev => (prev === msg ? null : prev)), 4000);
  };

  const safeguardReport = useMemo(() => computeSafeguardReport(map), [map]);

  const counts = useMemo(() => {
    const candidateOnly = map.nodes.filter(n => n.status === 'CANDIDATE_ONLY').length;
    const needsPrimary = map.nodes.filter(n => n.status === 'NEEDS_PRIMARY_RECORD').length;
    const openTasks = map.tasks.filter(t => t.status === 'OPEN' || t.status === 'BLOCKED').length;
    const datedEdges = map.edges.filter(e => Boolean(e.effectiveFrom || e.effectiveTo)).length;
    return { candidateOnly, needsPrimary, openTasks, datedEdges };
  }, [map]);

  const nodeTitleMap = useMemo(() => {
    return new Map<string, string>(map.nodes.map(n => [n.id, n.title]));
  }, [map.nodes]);

  const filteredEdges = useMemo(() => {
    return map.edges.filter(edge => {
      if (selectedWorkstream !== 'ALL' && edge.workstream !== selectedWorkstream) return false;
      if (timeFilterActive && !isActiveInYear(edge.effectiveFrom, edge.effectiveTo, asOfYear)) return false;
      return true;
    });
  }, [map.edges, selectedWorkstream, timeFilterActive, asOfYear]);

  const handleWorkstreamSelectForNode = (wsId: DiscoveryWorkstreamId) => {
    setNewNodeWorkstream(wsId);
    const meta = DISCOVERY_WORKSTREAMS.find(w => w.id === wsId);
    if (meta) setNewNodeStage(meta.defaultStage);
  };

  const handleWorkstreamSelectForEdge = (wsId: DiscoveryWorkstreamId) => {
    setEdgeWorkstream(wsId);
    const meta = DISCOVERY_WORKSTREAMS.find(w => w.id === wsId);
    if (meta) setEdgeLegalDomain(meta.defaultLegalDomain);
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newNodeTitle.trim();
    if (!title) return;

    if (newNodeStatus === 'PRIMARY_VERIFIED' && isPlaceholderSource(newNodeSource)) {
      setGuardWarning('Uncertainty guard: attach a concrete primary source reference before marking a node PRIMARY VERIFIED.');
      return;
    }

    const now = new Date().toISOString();
    const missingDetails = newNodeMissing
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const created: DiscoveryNode = {
      id: `node-${Date.now()}`,
      stage: newNodeStage,
      workstream: newNodeWorkstream,
      title,
      subtitle: newNodeSubtitle.trim() || 'Added locally in Reverse Discovery Engine',
      roleOrType: newNodeRole.trim() || 'Candidate Entry',
      status: newNodeStatus,
      evidenceClass: newNodeClass,
      sourceRef: newNodeSource.trim() || 'Unreferenced — attach source before relying',
      effectiveFrom: newNodeFrom.trim() || undefined,
      effectiveTo: newNodeTo.trim() || undefined,
      aliases: [],
      notes: '',
      missingDetails: missingDetails.length > 0 ? missingDetails : [`Primary record corroborating "${title}"`],
      createdAt: now
    };

    setMap(prev => ({
      ...prev,
      updatedAt: now,
      nodes: [...prev.nodes, created]
    }));
    setNewNodeTitle('');
    setNewNodeSubtitle('');
    setNewNodeRole('');
    setNewNodeFrom('');
    setNewNodeTo('');
    setNewNodeSource('');
    setNewNodeMissing('');
    setNewNodeStatus('CANDIDATE_ONLY');
    setShowAddNode(false);
    showToast(`Added "${created.title}" as ${DISCOVERY_STATUS_META[created.status].label}.`);
  };

  const handleDeleteNode = (nodeId: string) => {
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      nodes: prev.nodes.filter(n => n.id !== nodeId),
      edges: prev.edges.filter(edge => edge.fromNodeId !== nodeId && edge.toNodeId !== nodeId),
      tasks: prev.tasks.filter(t => t.targetNodeId !== nodeId)
    }));
    showToast('Removed node and linked edges.');
  };

  const handleUpdateNodeStatus = (nodeId: string, status: DiscoveryLinkStatus) => {
    const target = map.nodes.find(n => n.id === nodeId);
    if (status === 'PRIMARY_VERIFIED' && target && isPlaceholderSource(target.sourceRef)) {
      setGuardWarning(`Uncertainty guard blocked promotion of "${target.title}": attach a concrete primary source first.`);
      return;
    }
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      nodes: prev.nodes.map(n => (n.id === nodeId ? { ...n, status } : n))
    }));
  };

  const handleAttachSource = (nodeId: string) => {
    const trimmed = sourceDraft.trim();
    if (!trimmed) return;
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      nodes: prev.nodes.map(n =>
        n.id === nodeId
          ? {
              ...n,
              sourceRef: isPlaceholderSource(n.sourceRef) ? trimmed : `${n.sourceRef}; ${trimmed}`
            }
          : n
      )
    }));
    setEditingSourceNodeId(null);
    setSourceDraft('');
    showToast('Attached source reference to node.');
  };

  const handleAttachAlias = (nodeId: string) => {
    const name = aliasDraft.trim();
    if (!name) return;
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      nodes: prev.nodes.map(n =>
        n.id === nodeId
          ? {
              ...n,
              aliases: [
                ...(n.aliases ?? []),
                { name, validFrom: aliasYearDraft.trim() || undefined, sourceRef: 'Added locally — unverified historical spelling/alias' }
              ]
            }
          : n
      )
    }));
    setEditingAliasNodeId(null);
    setAliasDraft('');
    setAliasYearDraft('');
    showToast('Recorded historical spelling / alias (kept unmerged).');
  };

  const handleAddEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!edgeFromId || !edgeToId || edgeFromId === edgeToId || !edgeLabel.trim()) return;
    if (edgeStatus === 'PRIMARY_VERIFIED' && isPlaceholderSource(edgeSource)) {
      setGuardWarning('Uncertainty guard: attach a concrete primary source reference before marking a connection PRIMARY VERIFIED.');
      return;
    }
    const now = new Date().toISOString();
    const edge: DiscoveryEdge = {
      id: `edge-${Date.now()}`,
      fromNodeId: edgeFromId,
      toNodeId: edgeToId,
      workstream: edgeWorkstream,
      legalDomain: edgeLegalDomain,
      relationLabel: edgeLabel.trim(),
      status: edgeStatus,
      sourceRef: edgeSource.trim() || 'Candidate link — source required',
      effectiveFrom: edgeFromDate.trim(),
      effectiveTo: edgeToDate.trim(),
      datePrecision: edgeFromDate.trim() || edgeToDate.trim() ? edgeDatePrecision : 'UNKNOWN',
      supportingRefs: [],
      contradictingRefs: edgeCounter.trim() ? [edgeCounter.trim()] : [],
      notes: 'Manually added dated connection. Never auto-promoted to verified fact.',
      createdAt: now
    };
    setMap(prev => ({
      ...prev,
      updatedAt: now,
      edges: [...prev.edges, edge]
    }));
    setEdgeLabel('');
    setEdgeFromDate('');
    setEdgeToDate('');
    setEdgeSource('');
    setEdgeCounter('');
    setEdgeStatus('CANDIDATE_ONLY');
    setShowAddEdge(false);
    showToast(`Added dated connection (${DISCOVERY_STATUS_META[edge.status].label}).`);
  };

  const handleAddEdgeNote = (edgeId: string, mode: 'support' | 'contradict') => {
    const trimmed = edgeNoteDraft.trim();
    if (!trimmed) return;
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      edges: prev.edges.map(edge => {
        if (edge.id !== edgeId) return edge;
        return mode === 'support'
          ? { ...edge, supportingRefs: [...(edge.supportingRefs ?? []), trimmed] }
          : { ...edge, contradictingRefs: [...(edge.contradictingRefs ?? []), trimmed] };
      })
    }));
    setEditingEdgeNote(null);
    setEdgeNoteDraft('');
    showToast(mode === 'contradict' ? 'Recorded counter-evidence for contradiction tracking.' : 'Recorded supporting reference.');
  };

  const handleUpdateEdgeStatus = (edgeId: string, status: DiscoveryLinkStatus) => {
    const target = map.edges.find(e => e.id === edgeId);
    if (status === 'PRIMARY_VERIFIED' && target && isPlaceholderSource(target.sourceRef)) {
      setGuardWarning('Uncertainty guard blocked promotion: edge must have a concrete primary source reference first.');
      return;
    }
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      edges: prev.edges.map(e => (e.id === edgeId ? { ...e, status } : e))
    }));
  };

  const handleDeleteEdge = (edgeId: string) => {
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      edges: prev.edges.filter(edge => edge.id !== edgeId)
    }));
  };

  const handleGenerateTasks = () => {
    const existingTitles = new Set(map.tasks.map(t => t.title.toLowerCase()));
    const now = new Date().toISOString();
    const added: ResearchTask[] = [];

    for (const node of map.nodes) {
      if (node.status === 'PRIMARY_VERIFIED') continue;
      for (const missing of node.missingDetails) {
        const candidateTitle = `Obtain: ${missing}`;
        if (existingTitles.has(candidateTitle.toLowerCase())) continue;
        const { ids, route } = inferSourceIdsForStage(node.stage, missing);
        added.push({
          id: `task-${Date.now()}-${added.length}`,
          title: candidateTitle,
          stage: node.stage,
          workstream: node.workstream,
          priority: node.stage === 'POSSIBLE_ESTATE' || node.stage === 'ANCHOR' ? 'HIGH' : 'MEDIUM',
          targetNodeId: node.id,
          sourceIds: ids,
          lawfulRoute: route,
          status: 'OPEN',
          rationale: `Derived from missing detail on "${node.title}" (${DISCOVERY_STATUS_META[node.status].label}).`,
          createdAt: now
        });
        existingTitles.add(candidateTitle.toLowerCase());
      }
    }

    // Also generate date-verification tasks for undated edges
    for (const edge of map.edges) {
      if (!edge.effectiveFrom && !edge.effectiveTo) {
        const title = `Establish effective date range: ${edge.relationLabel}`;
        if (existingTitles.has(title.toLowerCase())) continue;
        added.push({
          id: `task-date-${Date.now()}-${added.length}`,
          title,
          stage: 'ASSET_CONTROL',
          workstream: edge.workstream,
          priority: 'MEDIUM',
          sourceIds: ['S4', 'S6'],
          lawfulRoute: 'Retrieve dated filing, title instrument, or court order establishing start/end dates.',
          status: 'OPEN',
          rationale: 'Temporal accuracy safeguard flagged an undated relationship edge.',
          createdAt: now
        });
        existingTitles.add(title.toLowerCase());
      }
    }

    if (added.length === 0) {
      showToast('All missing details and undated edges already have tasks in the queue.');
      return;
    }

    setMap(prev => ({
      ...prev,
      updatedAt: now,
      tasks: [...added, ...prev.tasks]
    }));
    showToast(`Generated ${added.length} traceable research task(s).`);
  };

  const handleUpdateTaskStatus = (taskId: string, status: ResearchTask['status']) => {
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      tasks: prev.tasks.map(t => (t.id === taskId ? { ...t, status } : t))
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setMap(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      tasks: prev.tasks.filter(t => t.id !== taskId)
    }));
  };

  const triggerDownload = (payload: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    triggerDownload(
      {
        exportType: 'ARCHON_REVERSE_DISCOVERY_MAP',
        schemaVersion: 2,
        disclaimer:
          'Separate from the Evidence Register. Proposed UBO, family, estate, and entitlement links are candidate hypotheses only unless supported by authenticated primary records.',
        exportedAt: new Date().toISOString(),
        safeguards: safeguardReport,
        map
      },
      `archon-reverse-discovery-map-${new Date().toISOString().slice(0, 10)}.json`
    );
    showToast('Exported Discovery Map JSON (separate from Evidence Register).');
  };

  const handleExportChangePackage = () => {
    const seedNodeIds = new Set(INITIAL_DISCOVERY_MAP.nodes.map(n => n.id));
    const seedEdgeIds = new Set(INITIAL_DISCOVERY_MAP.edges.map(e => e.id));
    const seedTaskIds = new Set(INITIAL_DISCOVERY_MAP.tasks.map(t => t.id));
    triggerDownload(
      {
        exportType: 'ARCHON_REVERSE_DISCOVERY_CHANGE_MANIFEST',
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        moduleBoundary: 'Reverse Discovery Engine (existing evidence records & Sabah/Sarawak court-search logs untouched)',
        workstreamsActive: DISCOVERY_WORKSTREAMS.map(w => w.id),
        safeguardReport,
        delta: {
          addedNodes: map.nodes.filter(n => !seedNodeIds.has(n.id)),
          addedEdges: map.edges.filter(e => !seedEdgeIds.has(e.id)),
          addedTasks: map.tasks.filter(t => !seedTaskIds.has(t.id)),
          totalNodes: map.nodes.length,
          totalEdges: map.edges.length,
          totalTasks: map.tasks.length,
          activeCounterEvidenceCount: map.edges.reduce((acc, e) => acc + (e.contradictingRefs?.length ?? 0), 0)
        }
      },
      `archon-change-manifest-${new Date().toISOString().slice(0, 10)}.json`
    );
    showToast('Exported incremental Change Manifest JSON (Option 3 delta).');
  };

  const handleReset = () => {
    const fresh: ReverseDiscoveryMap = {
      ...INITIAL_DISCOVERY_MAP,
      updatedAt: new Date().toISOString()
    };
    setMap(fresh);
    setSelectedWorkstream('ALL');
    setTimeFilterActive(false);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToast('Reset Reverse Discovery Engine to initial anchor seed.');
  };

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/30 border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700/60 font-semibold">
                REVERSE DISCOVERY ENGINE v2
              </span>
              <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/60 font-semibold">
                TIME-AWARE DATED GRAPH
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/60 font-semibold">
                LOCAL ONLY · NO PAID CREDITS
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-sky-400 shrink-0" />
              <span>Dated Relationship Graph — Discover Unknown Estates Across Time</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Begin from <strong className="text-white">Kavinath Ganesan</strong> or any dated record. Travel{' '}
              <strong>backwards and forwards through time</strong> across six connected workstreams to discover
              ownership transitions, possible estates, lineage, and legal entitlement — keeping all three
              determinations strictly separate.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCourtSearch}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <Scale className="w-3.5 h-3.5 text-amber-400" />
              <span>Court Search Log</span>
            </button>
            <button
              type="button"
              onClick={onOpenNricVerify}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <Fingerprint className="w-3.5 h-3.5 text-rose-400" />
              <span>NRIC &amp; Gazette</span>
            </button>
            <button
              type="button"
              onClick={onOpenVault}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <FolderLock className="w-3.5 h-3.5 text-purple-400" />
              <span>Cloud Vault</span>
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-500">Audit Baseline</div>
            <div className="text-amber-300 font-bold text-sm mt-0.5">
              {EVIDENCE_AUDIT_SUMMARY.counts.reportAssertions} assertions · 0 primary
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-500">Dated Edges</div>
            <div className="text-indigo-300 font-bold text-sm mt-0.5">
              {counts.datedEdges} / {map.edges.length} dated
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-500">Candidate Only</div>
            <div className="text-amber-300 font-bold text-sm mt-0.5">{counts.candidateOnly} node(s)</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-500">Open / Blocked Tasks</div>
            <div className="text-sky-300 font-bold text-sm mt-0.5">{counts.openTasks} task(s)</div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubTab('map')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                subTab === 'map'
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Engine &amp; Dated Graph</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('audit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                subTab === 'audit'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Evidence Audit &amp; Gaps (24)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('sources')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                subTab === 'sources'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Official Sources S1–S10</span>
            </button>
          </div>

          {statusMessage && (
            <div className="text-xs font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded">
              {statusMessage}
            </div>
          )}
        </div>

        {guardWarning && (
          <div className="flex items-start justify-between gap-2 p-3 rounded-lg bg-rose-950/50 border border-rose-700/70 text-xs text-rose-200">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{guardWarning}</span>
            </div>
            <button type="button" onClick={() => setGuardWarning(null)} className="text-rose-300 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* === SUB-TAB 1: ENGINE & DATED GRAPH === */}
      {subTab === 'map' && (
        <div className="space-y-5">
          {/* 5 Mandatory Safeguards Strip */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>5 Mandatory Safeguards (Live Audit — click any pill to inspect)</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {safeguardReport.map(item => {
                const isExpanded = expandedSafeguard === item.id;
                const badgeColors =
                  item.status === 'WARNING'
                    ? 'border-rose-700/70 bg-rose-950/30 text-rose-300'
                    : item.status === 'ATTENTION'
                    ? 'border-amber-700/70 bg-amber-950/25 text-amber-300'
                    : 'border-emerald-800/60 bg-emerald-950/20 text-emerald-300';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setExpandedSafeguard(isExpanded ? null : item.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${badgeColors} ${
                      isExpanded ? 'ring-1 ring-white/40' : 'hover:brightness-110'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-bold uppercase">
                      <span className="truncate">{item.label}</span>
                      <span className="shrink-0">{item.flaggedCount}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1 leading-snug">{item.summary}</div>
                  </button>
                );
              })}
            </div>
            {expandedSafeguard && (() => {
              const active = safeguardReport.find(s => s.id === expandedSafeguard);
              if (!active) return null;
              return (
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{active.label} — Detailed Findings</span>
                    <button type="button" onClick={() => setExpandedSafeguard(null)} className="text-slate-400 hover:text-white">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {active.details.length === 0 ? (
                    <p className="text-slate-400">No issues flagged under this safeguard.</p>
                  ) : (
                    <ul className="list-disc list-inside text-slate-300 space-y-0.5 text-[11px]">
                      {active.details.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}
          </div>

          {/* 6 Connected Workstreams Filter Strip */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                6 Connected Workstreams
              </span>
              {selectedWorkstream !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedWorkstream('ALL')}
                  className="text-[11px] font-mono text-sky-400 hover:text-sky-300"
                >
                  Show all workstreams
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {DISCOVERY_WORKSTREAMS.map(ws => {
                const wsNodes = map.nodes.filter(n => n.workstream === ws.id).length;
                const wsEdges = map.edges.filter(e => e.workstream === ws.id).length;
                const isSelected = selectedWorkstream === ws.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => setSelectedWorkstream(isSelected ? 'ALL' : ws.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-sky-500/20 border-sky-400/70 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${ws.badgeClass}`}>
                        {ws.shortLabel}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {wsNodes}n·{wsEdges}e
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-white mt-1.5 leading-snug">{ws.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Temporal Time-Travel Scrubber */}
          <div className="bg-slate-900 border border-indigo-800/50 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Time-Travel Scrubber:{' '}
                  <span className="font-mono text-indigo-300">
                    {timeFilterActive ? `As of ${asOfYear}` : 'All Dates (Full History)'}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setTimeFilterActive(prev => !prev)}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    timeFilterActive
                      ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/60 font-bold'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {timeFilterActive ? 'Clear As-Of Filter' : 'Filter By Year'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimeFilterActive(true);
                    setAsOfYear(y => Math.max(1985, y - 1));
                  }}
                  className="p-1 rounded bg-slate-950 border border-slate-700 text-slate-200 hover:bg-slate-800"
                  title="Step backward 1 year"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimeFilterActive(true);
                    setAsOfYear(y => Math.min(2026, y + 1));
                  }}
                  className="p-1 rounded bg-slate-950 border border-slate-700 text-slate-200 hover:bg-slate-800"
                  title="Step forward 1 year"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-slate-500 shrink-0">1985</span>
              <input
                type="range"
                min={1985}
                max={2026}
                value={asOfYear}
                onChange={e => {
                  setTimeFilterActive(true);
                  setAsOfYear(Number(e.target.value));
                }}
                aria-label="As-of investigation year"
                className="flex-1 accent-indigo-400"
              />
              <span className="text-[10px] font-mono text-slate-500 shrink-0">2026</span>
            </div>
            {timeFilterActive && (
              <p className="text-[11px] text-indigo-200/90">
                Showing <strong>{filteredEdges.length}</strong> of {map.edges.length} relationship edge(s) active in{' '}
                <strong>{asOfYear}</strong>. Undated edges are intentionally excluded from specific-year views until
                their effective dates are documented.
              </p>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddNode(prev => !prev);
                setShowAddEdge(false);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Node</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddEdge(prev => !prev);
                setShowAddNode(false);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <Link2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Add Dated Connection</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateTasks}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Research Tasks</span>
            </button>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleExportChangePackage}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-200 border border-indigo-700/60 transition-colors"
                title="Incremental delta export (Option 3)"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Change Manifest</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Map JSON</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Add Node Drawer */}
          {showAddNode && (
            <form
              onSubmit={handleAddNode}
              className="bg-slate-900 border border-sky-700/50 rounded-xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">Add Discovery Node</h3>
                <button type="button" onClick={() => setShowAddNode(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Workstream</span>
                  <select
                    value={newNodeWorkstream}
                    onChange={e => handleWorkstreamSelectForNode(e.target.value as DiscoveryWorkstreamId)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {DISCOVERY_WORKSTREAMS.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.step}. {w.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Stage</span>
                  <select
                    value={newNodeStage}
                    onChange={e => setNewNodeStage(e.target.value as DiscoveryStage)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {DISCOVERY_STAGES.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.step}. {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Title *</span>
                  <input
                    required
                    value={newNodeTitle}
                    onChange={e => setNewNodeTitle(e.target.value)}
                    placeholder="e.g., Title Geran 12345 / Historical company"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Role / Type</span>
                  <input
                    value={newNodeRole}
                    onChange={e => setNewNodeRole(e.target.value)}
                    placeholder="e.g., Registered Owner / Nominee / Probate File"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Effective From (YYYY or YYYY-MM-DD)</span>
                  <input
                    value={newNodeFrom}
                    onChange={e => setNewNodeFrom(e.target.value)}
                    placeholder="e.g., 2012-05-01"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Effective To (optional)</span>
                  <input
                    value={newNodeTo}
                    onChange={e => setNewNodeTo(e.target.value)}
                    placeholder="Leave blank if ongoing/unknown"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Status (defaults Candidate Only)</span>
                  <select
                    value={newNodeStatus}
                    onChange={e => setNewNodeStatus(e.target.value as DiscoveryLinkStatus)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {Object.entries(DISCOVERY_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Evidence Classification</span>
                  <select
                    value={newNodeClass}
                    onChange={e => setNewNodeClass(e.target.value as EvidenceClass)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {Object.entries(EVIDENCE_CLASS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Source Reference</span>
                  <input
                    value={newNodeSource}
                    onChange={e => setNewNodeSource(e.target.value)}
                    placeholder="e.g., SSM Filing / Docket No. / URL"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Short Summary</span>
                  <input
                    value={newNodeSubtitle}
                    onChange={e => setNewNodeSubtitle(e.target.value)}
                    placeholder="What is claimed or observed so far?"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Missing Details (one per line → task generator)</span>
                  <textarea
                    rows={2}
                    value={newNodeMissing}
                    onChange={e => setNewNodeMissing(e.target.value)}
                    placeholder="e.g., Certified SSM profile&#10;Historical name-change resolution"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddNode(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button type="submit" className="px-3 py-1.5 rounded bg-sky-500 text-slate-950 font-semibold">
                  Save Node
                </button>
              </div>
            </form>
          )}

          {/* Add Dated Connection Drawer */}
          {showAddEdge && (
            <form
              onSubmit={handleAddEdge}
              className="bg-slate-900 border border-amber-700/50 rounded-xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">Add Dated Relationship Edge</h3>
                <button type="button" onClick={() => setShowAddEdge(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 block">From Node</span>
                  <select
                    value={edgeFromId}
                    onChange={e => setEdgeFromId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {map.nodes.map(n => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">To Node</span>
                  <select
                    value={edgeToId}
                    onChange={e => setEdgeToId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {map.nodes.map(n => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Workstream</span>
                  <select
                    value={edgeWorkstream}
                    onChange={e => handleWorkstreamSelectForEdge(e.target.value as DiscoveryWorkstreamId)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {DISCOVERY_WORKSTREAMS.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.step}. {w.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Legal Determination Domain</span>
                  <select
                    value={edgeLegalDomain}
                    onChange={e => setEdgeLegalDomain(e.target.value as LegalDeterminationDomain)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {Object.entries(LEGAL_DOMAIN_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Effective From (YYYY or YYYY-MM-DD)</span>
                  <input
                    value={edgeFromDate}
                    onChange={e => setEdgeFromDate(e.target.value)}
                    placeholder="e.g., 2015-03-10"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Effective To (optional)</span>
                  <input
                    value={edgeToDate}
                    onChange={e => setEdgeToDate(e.target.value)}
                    placeholder="e.g., 2021-11-30"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Date Precision</span>
                  <select
                    value={edgeDatePrecision}
                    onChange={e => setEdgeDatePrecision(e.target.value as DatePrecision)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    <option value="EXACT">Exact date</option>
                    <option value="YEAR">Year only</option>
                    <option value="APPROXIMATE">Approximate</option>
                    <option value="UNKNOWN">Unknown</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Status</span>
                  <select
                    value={edgeStatus}
                    onChange={e => setEdgeStatus(e.target.value as DiscoveryLinkStatus)}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  >
                    {Object.entries(DISCOVERY_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Source Reference</span>
                  <input
                    value={edgeSource}
                    onChange={e => setEdgeSource(e.target.value)}
                    placeholder="e.g., S4 SSM Form 49 / Title Instrument"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Relationship Hypothesis *</span>
                  <input
                    required
                    value={edgeLabel}
                    onChange={e => setEdgeLabel(e.target.value)}
                    placeholder="e.g., Shareholder transition / candidate nominee link"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Initial Counter-Evidence / Disconfirming Note (optional)</span>
                  <input
                    value={edgeCounter}
                    onChange={e => setEdgeCounter(e.target.value)}
                    placeholder="Record evidence against this link..."
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEdge(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button type="submit" className="px-3 py-1.5 rounded bg-amber-400 text-slate-950 font-semibold">
                  Save Dated Edge
                </button>
              </div>
            </form>
          )}

          {/* 5-Stage Reverse Discovery Pipeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {DISCOVERY_STAGES.map(stage => {
              const stageNodes = map.nodes.filter(n => {
                if (n.stage !== stage.id) return false;
                if (selectedWorkstream !== 'ALL' && n.workstream !== selectedWorkstream) return false;
                return true;
              });
              return (
                <div
                  key={stage.id}
                  className={`rounded-xl border p-3 flex flex-col gap-2.5 min-w-0 ${stage.accentClass}`}
                >
                  <div className="space-y-1 border-b border-slate-800/80 pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${stage.badgeClass}`}>
                        {stage.shortLabel}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{stageNodes.length}</span>
                    </div>
                    <h2 className="text-xs font-bold text-white">{stage.label}</h2>
                    <p className="text-[11px] text-slate-400 leading-snug">{stage.description}</p>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {stageNodes.length === 0 ? (
                      <div className="text-[11px] text-slate-500 italic p-2 rounded border border-dashed border-slate-800">
                        No matching nodes in this view.
                      </div>
                    ) : (
                      stageNodes.map(node => {
                        const statusMeta = DISCOVERY_STATUS_META[node.status];
                        const classMeta = EVIDENCE_CLASS_META[node.evidenceClass];
                        const wsMeta = DISCOVERY_WORKSTREAMS.find(w => w.id === node.workstream);
                        const nodeActiveInYear = !timeFilterActive || isActiveInYear(node.effectiveFrom, node.effectiveTo, asOfYear);
                        return (
                          <div
                            key={node.id}
                            className={`rounded-lg bg-slate-950/90 border border-slate-800 p-2.5 space-y-2 text-[11px] transition-opacity ${
                              nodeActiveInYear ? 'opacity-100' : 'opacity-45'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="min-w-0">
                                <div className="font-semibold text-white leading-snug break-words">{node.title}</div>
                                <div className="text-[10px] text-slate-400 mt-0.5">{node.roleOrType}</div>
                              </div>
                              {!node.isCoreAnchor && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNode(node.id)}
                                  title="Delete node"
                                  className="text-slate-500 hover:text-rose-400 shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1 font-mono text-[9px]">
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-indigo-300">
                                {formatDateRange(node.effectiveFrom, node.effectiveTo)}
                              </span>
                              {wsMeta && (
                                <span className={`px-1.5 py-0.5 rounded border ${wsMeta.badgeClass}`}>
                                  {wsMeta.shortLabel}
                                </span>
                              )}
                            </div>

                            <p className="text-slate-400 leading-snug">{node.subtitle}</p>

                            <div className="flex flex-wrap gap-1">
                              <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${statusMeta.className}`}>
                                {statusMeta.label}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono ${classMeta.className}`}>
                                {classMeta.label}
                              </span>
                            </div>

                            {/* Historical Aliases / Name Changes */}
                            {(node.aliases?.length ?? 0) > 0 && (
                              <div className="p-1.5 rounded bg-slate-900/80 border border-slate-800 space-y-1">
                                <div className="text-[9px] font-mono uppercase text-slate-500 flex items-center gap-1">
                                  <History className="w-2.5 h-2.5" /> Historical / Unmerged Names
                                </div>
                                {node.aliases!.map((al, i) => (
                                  <div key={i} className="text-[10px] text-slate-300 leading-snug break-words">
                                    • {al.name}
                                    {al.validFrom ? <span className="text-slate-500 font-mono"> ({al.validFrom})</span> : null}
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                              <div className="text-[10px] text-slate-400 break-words">
                                <span className="text-slate-500 font-mono">Src:</span> {node.sourceRef}
                              </div>

                              {editingSourceNodeId === node.id && (
                                <div className="flex gap-1">
                                  <input
                                    value={sourceDraft}
                                    onChange={e => setSourceDraft(e.target.value)}
                                    placeholder="Add source ref..."
                                    className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] text-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleAttachSource(node.id)}
                                    className="px-2 py-1 rounded bg-sky-500 text-slate-950 font-semibold text-[10px]"
                                  >
                                    Add
                                  </button>
                                </div>
                              )}

                              {editingAliasNodeId === node.id && (
                                <div className="space-y-1">
                                  <input
                                    value={aliasDraft}
                                    onChange={e => setAliasDraft(e.target.value)}
                                    placeholder="Historical spelling / former name..."
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] text-white"
                                  />
                                  <div className="flex gap-1">
                                    <input
                                      value={aliasYearDraft}
                                      onChange={e => setAliasYearDraft(e.target.value)}
                                      placeholder="Year (opt)"
                                      className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] text-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAttachAlias(node.id)}
                                      className="px-2 py-1 rounded bg-indigo-500 text-white font-semibold text-[10px]"
                                    >
                                      Save
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <select
                                  aria-label={`Status for ${node.title}`}
                                  value={node.status}
                                  onChange={e => handleUpdateNodeStatus(node.id, e.target.value as DiscoveryLinkStatus)}
                                  className="bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-200 max-w-[120px]"
                                >
                                  {Object.entries(DISCOVERY_STATUS_META).map(([k, v]) => (
                                    <option key={k} value={k}>
                                      {v.label}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex items-center gap-2 text-[10px] font-mono">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAliasNodeId(editingAliasNodeId === node.id ? null : node.id);
                                      setEditingSourceNodeId(null);
                                      setAliasDraft('');
                                      setAliasYearDraft('');
                                    }}
                                    className="text-indigo-400 hover:text-indigo-300"
                                  >
                                    + Alias
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSourceNodeId(editingSourceNodeId === node.id ? null : node.id);
                                      setEditingAliasNodeId(null);
                                      setSourceDraft('');
                                    }}
                                    className="text-sky-400 hover:text-sky-300"
                                  >
                                    + Source
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dated Relationship Graph Table (with Supporting vs Contradicting Evidence) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-amber-400" />
                <span>
                  Dated Relationship Edges ({filteredEdges.length}
                  {timeFilterActive || selectedWorkstream !== 'ALL' ? ` of ${map.edges.length}` : ''})
                </span>
              </h3>
              <span className="text-[11px] font-mono text-amber-300">
                Ownership, kinship &amp; entitlement are separate determinations
              </span>
            </div>

            {filteredEdges.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-950 border border-dashed border-slate-800 text-xs text-slate-400 text-center">
                No relationship edges match the current workstream or as-of year ({asOfYear}). Undated links stay
                hidden in year-specific views until effective dates are recorded.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEdges.map(edge => {
                  const domainMeta = LEGAL_DOMAIN_META[edge.legalDomain];
                  const isEditingThis = editingEdgeNote?.edgeId === edge.id;
                  return (
                    <div key={edge.id} className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 font-medium text-white">
                            <span>{nodeTitleMap.get(edge.fromNodeId) ?? edge.fromNodeId}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span>{nodeTitleMap.get(edge.toNodeId) ?? edge.toNodeId}</span>
                          </div>
                          <div className="text-slate-300">{edge.relationLabel}</div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0 font-mono text-[10px]">
                          <span
                            className={`px-2 py-0.5 rounded border font-bold ${
                              edge.effectiveFrom || edge.effectiveTo
                                ? 'bg-indigo-950/70 text-indigo-300 border-indigo-700/60'
                                : 'bg-rose-950/60 text-rose-300 border-rose-800/70'
                            }`}
                          >
                            {formatDateRange(edge.effectiveFrom, edge.effectiveTo)}
                          </span>
                          <span className={`px-2 py-0.5 rounded border ${domainMeta.className}`}>
                            {domainMeta.shortLabel}
                          </span>
                          <select
                            aria-label={`Status for ${edge.relationLabel}`}
                            value={edge.status}
                            onChange={e => handleUpdateEdgeStatus(edge.id, e.target.value as DiscoveryLinkStatus)}
                            className={`px-1.5 py-0.5 rounded border font-bold ${DISCOVERY_STATUS_META[edge.status].className}`}
                          >
                            {Object.entries(DISCOVERY_STATUS_META).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteEdge(edge.id)}
                            className="p-1 text-slate-500 hover:text-rose-400"
                            title="Delete connection"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 font-mono">
                        Source: <span className="text-slate-300">{edge.sourceRef}</span>
                      </div>

                      {/* Supporting vs Contradicting Evidence Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                        <div className="p-2 rounded bg-emerald-950/15 border border-emerald-900/40 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-mono text-emerald-300 font-bold">
                            <span className="flex items-center gap-1">
                              <ThumbsUp className="w-3 h-3" /> SUPPORTING ({edge.supportingRefs?.length ?? 0})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEdgeNote({ edgeId: edge.id, mode: 'support' });
                                setEdgeNoteDraft('');
                              }}
                              className="text-emerald-400 hover:underline"
                            >
                              + Add
                            </button>
                          </div>
                          {(edge.supportingRefs?.length ?? 0) === 0 ? (
                            <div className="text-[10px] text-slate-500 italic">No supporting primary evidence yet.</div>
                          ) : (
                            <ul className="text-[11px] text-slate-300 space-y-0.5 list-disc list-inside">
                              {edge.supportingRefs!.map((ref, idx) => (
                                <li key={idx}>{ref}</li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="p-2 rounded bg-rose-950/20 border border-rose-900/50 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-mono text-rose-300 font-bold">
                            <span className="flex items-center gap-1">
                              <ThumbsDown className="w-3 h-3" /> CONTRADICTING ({edge.contradictingRefs?.length ?? 0})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEdgeNote({ edgeId: edge.id, mode: 'contradict' });
                                setEdgeNoteDraft('');
                              }}
                              className="text-rose-400 hover:underline"
                            >
                              + Flag
                            </button>
                          </div>
                          {(edge.contradictingRefs?.length ?? 0) === 0 ? (
                            <div className="text-[10px] text-slate-500 italic">None logged yet — test against counter-evidence.</div>
                          ) : (
                            <ul className="text-[11px] text-rose-200/90 space-y-0.5 list-disc list-inside">
                              {edge.contradictingRefs!.map((ref, idx) => (
                                <li key={idx}>{ref}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      {isEditingThis && (
                        <div className="flex gap-2 pt-1">
                          <input
                            value={edgeNoteDraft}
                            onChange={e => setEdgeNoteDraft(e.target.value)}
                            placeholder={
                              editingEdgeNote.mode === 'contradict'
                                ? 'Describe contradicting / disconfirming evidence...'
                                : 'Describe supporting source reference...'
                            }
                            className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddEdgeNote(edge.id, editingEdgeNote.mode)}
                            className={`px-3 py-1.5 rounded text-xs font-semibold ${
                              editingEdgeNote.mode === 'contradict'
                                ? 'bg-rose-500 text-white'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEdgeNote(null)}
                            className="px-2 py-1.5 rounded bg-slate-800 text-slate-300 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Research Tasks Queue */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-sky-400" />
                <span>Generated Research Task Queue ({map.tasks.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                Missing estate, date, ownership &amp; lineage facts convert into traceable next steps
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              {map.tasks.map(task => (
                <div
                  key={task.id}
                  className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-white leading-snug">{task.title}</div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-slate-500 hover:text-rose-400 shrink-0"
                      title="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    <strong className="text-slate-300">Route:</strong> {task.lawfulRoute}
                  </div>
                  <div className="text-[11px] text-slate-500 leading-snug">{task.rationale}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 rounded border font-bold ${
                          task.priority === 'HIGH'
                            ? 'bg-rose-950 text-rose-300 border-rose-800'
                            : task.priority === 'MEDIUM'
                            ? 'bg-amber-950 text-amber-300 border-amber-800'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {task.priority}
                      </span>
                      {task.sourceIds.map(sid => (
                        <span key={sid} className="px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                          {sid}
                        </span>
                      ))}
                    </div>
                    <select
                      aria-label={`Task status for ${task.title}`}
                      value={task.status}
                      onChange={e => handleUpdateTaskStatus(task.id, e.target.value as ResearchTask['status'])}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-[10px] font-mono text-slate-200"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="BLOCKED">BLOCKED</option>
                      <option value="OBTAINED">OBTAINED</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === SUB-TAB 2: EVIDENCE AUDIT & GAP REGISTER === */}
      {subTab === 'audit' && (
        <div className="space-y-5">
          <div className="p-4 sm:p-5 rounded-xl bg-amber-950/25 border border-amber-700/50 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Own-Evidence Audit Baseline ({EVIDENCE_AUDIT_SUMMARY.auditDateUtc})</span>
            </div>
            <p className="text-slate-200 leading-relaxed">
              No supplied primary record genuinely substantiates the inheritance allegation yet. Both exported PDFs
              (D21 &amp; D22) contain the same substantive narrative and disclaim certified-exhibit status — missing
              substantiation is <strong>not disproof</strong>.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                {EVIDENCE_AUDIT_SUMMARY.counts.reportAssertions} Report assertions
              </span>
              <span className="px-2.5 py-1 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                {EVIDENCE_AUDIT_SUMMARY.counts.primaryRecords} Primary records
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-900 text-slate-300 border border-slate-700 font-bold">
                {EVIDENCE_AUDIT_SUMMARY.counts.publicSourceVerified} Public-source verified
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-800/60 flex items-start gap-3 text-xs">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-rose-300">Swiss UID Conflation Warning (Audit E04)</div>
              <p className="text-slate-300 leading-relaxed">{EVIDENCE_AUDIT_SUMMARY.swissUidConflationWarning}</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-semibold text-white">
                8 Seeded SHA-256 Hashes Matching Trivial Sample Strings (Audit E18)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3">Claimed Exhibit / Edge</th>
                    <th className="py-2 pr-3">Matched Sample Bytes</th>
                    <th className="py-2">Seeded SHA-256</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {PLACEHOLDER_HASH_FINDINGS.map(row => (
                    <tr key={row.exhibit}>
                      <td className="py-2 pr-3 text-slate-200 font-sans font-medium">{row.exhibit}</td>
                      <td className="py-2 pr-3 text-rose-300">{row.sampleBytesLabel}</td>
                      <td className="py-2 text-slate-400 text-[11px] break-all">{row.seededSha256}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              PDF Printed vs Measured Byte SHA-256 Digests (Audit E19)
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              {PDF_DIGEST_MISMATCHES.map(item => (
                <div key={item.filename} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5 font-mono">
                  <div className="font-sans font-semibold text-white">
                    {item.filename}{' '}
                    <span className="text-slate-500 font-mono font-normal">({item.sizeBytes.toLocaleString()} bytes)</span>
                  </div>
                  <div className="text-[11px] break-all">
                    <span className="text-emerald-400">Actual PDF bytes:</span>{' '}
                    <span className="text-slate-300">{item.actualPdfBytesSha256}</span>
                  </div>
                  <div className="text-[11px] break-all">
                    <span className="text-amber-400">Printed p.4 digest:</span>{' '}
                    <span className="text-slate-300">{item.printedDigestSha256}</span>
                  </div>
                  <p className="font-sans text-slate-400 text-[11px] pt-1">{item.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Key Register Highlights (E01–E24 Subset)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Claim</th>
                    <th className="py-2 pr-3">Assessment</th>
                    <th className="py-2">Primary Record Needed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {EVIDENCE_AUDIT_SUMMARY.keyClaims.map(c => (
                    <tr key={c.id} className="align-top">
                      <td className="py-2.5 pr-3 font-mono font-bold text-amber-300 whitespace-nowrap">{c.id}</td>
                      <td className="py-2.5 pr-3 font-medium text-white min-w-[160px]">{c.claim}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{c.assessment}</td>
                      <td className="py-2.5 text-slate-400">{c.primaryRecordsNeeded}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">4 Primary-Record Acquisition Priorities</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {EVIDENCE_AUDIT_SUMMARY.primaryRecordPriorities.map(p => (
                <div key={p.step} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="font-semibold text-emerald-300 font-mono">
                    {p.step}. {p.title}
                  </div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {p.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === SUB-TAB 3: OFFICIAL SOURCES S1–S10 === */}
      {subTab === 'sources' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 leading-relaxed">
            <strong className="text-white">Accessed 23 December 2026:</strong> 9 of 10 official Malaysian public sources
            were directly fetched and reviewed for process guidance (<strong>S1–S9</strong>).{' '}
            <strong className="text-amber-300">S10</strong> (Judiciary file-search tickets) timed out and is an{' '}
            <strong>access lead only</strong>. These sources describe lawful routes for records — they do not establish
            any inheritance entitlement, asset ownership, or wrongdoing.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {MALAYSIAN_OFFICIAL_SOURCES.map(src => (
              <div
                key={src.id}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono font-bold text-white text-[10px]">
                        {src.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border font-mono font-bold text-[10px] ${
                          src.verification === 'VERIFIED_RETRIEVAL'
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : 'bg-amber-950 text-amber-300 border-amber-800'
                        }`}
                      >
                        {src.verification === 'VERIFIED_RETRIEVAL' ? 'FETCH-VERIFIED' : 'TIMEOUT LEAD (ACCESS ONLY)'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{src.format}</span>
                    </div>
                    <h3 className="font-semibold text-white text-sm leading-snug">{src.title}</h3>
                    <div className="text-[11px] text-slate-400">{src.agency}</div>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sky-400 shrink-0"
                    title={`Open ${src.id}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <p className="text-slate-300 leading-relaxed">{src.summary}</p>
                <div className="text-[11px] text-slate-400">
                  <strong className="text-slate-300">Locator:</strong> {src.locator}
                </div>
                <div className="text-[11px] text-amber-300/90 bg-amber-950/20 border border-amber-900/40 rounded px-2.5 py-1.5 mt-auto">
                  <strong>Limit:</strong> {src.legalLimits}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
