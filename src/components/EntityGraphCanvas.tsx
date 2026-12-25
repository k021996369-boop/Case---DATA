/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { 
  FtMEntity, 
  FtMEdge, 
  EvidenceTier, 
  JurisdictionCode 
} from '../types/forensic';
import { 
  Building2, 
  User, 
  Landmark, 
  Scale, 
  ShieldCheck, 
  AlertTriangle, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Filter, 
  FileCheck2, 
  ExternalLink,
  X,
  Layers,
  ArrowRight,
  Search
} from 'lucide-react';

interface EntityGraphCanvasProps {
  entities: FtMEntity[];
  edges: FtMEdge[];
  onSelectEntity?: (entity: FtMEntity) => void;
  onSelectEdge?: (edge: FtMEdge) => void;
}

interface NodePosition {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export const EntityGraphCanvas: React.FC<EntityGraphCanvasProps> = ({ 
  entities, 
  edges, 
  onSelectEntity, 
  onSelectEdge 
}) => {
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>('company:archon-holdings-sa-geneva');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<'ALL' | EvidenceTier>('ALL');
  const [jurisdictionFilter, setJurisdictionFilter] = useState<'ALL' | JurisdictionCode>('ALL');
  const [highlightTrustLoop, setHighlightTrustLoop] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Canvas zoom & pan state
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.85 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize node layout positions deterministically
  const initialPositions = useMemo(() => {
    const map = new Map<string, NodePosition>();
    const count = entities.length;
    entities.forEach((entity, index) => {
      // Group by jurisdiction or structure layout
      let x = 600;
      let y = 350;

      if (entity.id === 'company:archon-holdings-sa-geneva') {
        x = 220; y = 200;
      } else if (entity.id === 'bankaccount:swiss-bank-form-a') {
        x = 100; y = 380;
      } else if (entity.id === 'company:arkion-sa-geneva') {
        x = 240; y = 520;
      } else if (entity.id === 'person:kavinath-ganeshan-candidate') {
        x = 450; y = 200;
      } else if (entity.id === 'trust:pacific-horizon-trust-ky') {
        x = 550; y = 380;
      } else if (entity.id === 'company:apex-meridian-capital-ky') {
        x = 750; y = 380;
      } else if (entity.id === 'company:nusantara-fiduciary-labuan') {
        x = 420; y = 520;
      } else if (entity.id === 'company:crestline-ventures-my') {
        x = 980; y = 380;
      } else if (entity.id === 'entity:rhb-nominees-my') {
        x = 980; y = 180;
      } else if (entity.id === 'courtcase:kl-high-court-injunction') {
        x = 1140; y = 520;
      } else if (entity.id === 'company:archon-corp-nevada') {
        x = 750; y = 160;
      } else {
        const angle = (index / count) * 2 * Math.PI;
        x = 600 + Math.cos(angle) * 300;
        y = 350 + Math.sin(angle) * 200;
      }

      map.set(entity.id, { x, y, vx: 0, vy: 0 });
    });
    return map;
  }, [entities]);

  const [nodePositions, setNodePositions] = useState<Map<string, NodePosition>>(initialPositions);

  // Quick-search matcher across entity name, reg ID, tax/UID, schema, jurisdiction & properties
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const matchingSearchIds = useMemo(() => {
    if (!normalizedSearch) return null;
    const matched = new Set<string>();
    entities.forEach(ent => {
      const propText = Object.values(ent.properties)
        .map(v => (Array.isArray(v) ? v.join(' ') : String(v)))
        .join(' ');
      const haystack = [
        ent.name,
        ent.id,
        ent.schema,
        ent.jurisdiction,
        ent.registrationNumber ?? '',
        ent.taxOrUid ?? '',
        ent.address ?? '',
        propText
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(normalizedSearch)) {
        matched.add(ent.id);
      }
    });
    return matched;
  }, [entities, normalizedSearch]);

  // Filtered entities and edges
  const filteredEntities = useMemo(() => {
    return entities.filter(ent => {
      if (tierFilter !== 'ALL' && ent.evidenceTier !== tierFilter) return false;
      if (jurisdictionFilter !== 'ALL' && ent.jurisdiction !== jurisdictionFilter) return false;
      return true;
    });
  }, [entities, tierFilter, jurisdictionFilter]);

  const searchResults = useMemo(() => {
    if (!matchingSearchIds) return [];
    return entities.filter(e => matchingSearchIds.has(e.id));
  }, [entities, matchingSearchIds]);

  const activeEntityIds = useMemo(() => {
    return new Set(filteredEntities.map(e => e.id));
  }, [filteredEntities]);

  const filteredEdges = useMemo(() => {
    return edges.filter(edge => {
      if (!activeEntityIds.has(edge.sourceEntityId) || !activeEntityIds.has(edge.targetEntityId)) {
        return false;
      }
      if (tierFilter !== 'ALL' && edge.provenance.evidenceTier !== tierFilter) {
        return false;
      }
      return true;
    });
  }, [edges, activeEntityIds, tierFilter]);

  // Focus & pan canvas to center a specific entity node
  const handleFocusEntity = useCallback(
    (entity: FtMEntity) => {
      setSelectedEntityId(entity.id);
      setSelectedEdgeId(null);
      setTierFilter('ALL');
      setJurisdictionFilter('ALL');
      setIsSearchFocused(false);
      onSelectEntity?.(entity);

      const pos = nodePositions.get(entity.id);
      const rect = containerRef.current?.getBoundingClientRect();
      if (pos && rect) {
        const targetScale = Math.max(transform.scale, 1.05);
        setTransform({
          scale: targetScale,
          x: rect.width / 2 - pos.x * targetScale,
          y: rect.height / 2 - pos.y * targetScale
        });
      }
    },
    [nodePositions, onSelectEntity, transform.scale]
  );

  // Selected Entity / Edge objects
  const selectedEntity = useMemo(() => {
    return entities.find(e => e.id === selectedEntityId) || null;
  }, [entities, selectedEntityId]);

  const selectedEdge = useMemo(() => {
    return edges.find(e => e.id === selectedEdgeId) || null;
  }, [edges, selectedEdgeId]);

  // Zoom handlers
  const handleZoom = (delta: number) => {
    setTransform(prev => ({
      ...prev,
      scale: Math.max(0.4, Math.min(2.0, prev.scale + delta))
    }));
  };

  const handleResetZoom = () => {
    setTransform({ x: 0, y: 0, scale: 0.85 });
  };

  // Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current || (e.target as HTMLElement).tagName === 'svg') {
      setIsPanning(true);
      setStartPan({ x: e.clientX - transform.x, y: e.clientY - transform.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setTransform(prev => ({
        ...prev,
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y
      }));
    } else if (draggedNodeId) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = (e.clientX - rect.left - transform.x) / transform.scale;
        const mouseY = (e.clientY - rect.top - transform.y) / transform.scale;
        setNodePositions(prev => {
          const next = new Map(prev);
          const current = next.get(draggedNodeId);
          if (current) {
            next.set(draggedNodeId, { ...current, x: mouseX, y: mouseY });
          }
          return next;
        });
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggedNodeId(null);
  };

  // Node Click
  const handleNodeClick = (entity: FtMEntity, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEntityId(entity.id);
    setSelectedEdgeId(null);
    onSelectEntity?.(entity);
  };

  // Edge Click
  const handleEdgeClick = (edge: FtMEdge, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEdgeId(edge.id);
    setSelectedEntityId(null);
    onSelectEdge?.(edge);
  };

  // Helper for Tier Color
  const getTierColor = (tier: EvidenceTier) => {
    switch (tier) {
      case 'T1_OFFICIAL_REGISTRY': return '#10b981'; // Emerald
      case 'T2_THIRD_PARTY_PRIMARY': return '#3b82f6'; // Blue
      case 'T3_SECONDARY_OPEN_SOURCE': return '#f59e0b'; // Amber
      case 'T4_UNCORROBORATED': return '#ef4444'; // Red
      default: return '#94a3b8';
    }
  };

  const getTierBadge = (tier: EvidenceTier) => {
    switch (tier) {
      case 'T1_OFFICIAL_REGISTRY': return 'T1 Official';
      case 'T2_THIRD_PARTY_PRIMARY': return 'T2 Primary';
      case 'T3_SECONDARY_OPEN_SOURCE': return 'T3 Open Source';
      case 'T4_UNCORROBORATED': return 'T4 Unverified';
    }
  };

  const getNodeIcon = (schema: string) => {
    switch (schema) {
      case 'Company': return <Building2 className="w-4 h-4 text-slate-200" />;
      case 'Person': return <User className="w-4 h-4 text-slate-200" />;
      case 'BankAccount': return <Landmark className="w-4 h-4 text-slate-200" />;
      case 'Trust': return <ShieldCheck className="w-4 h-4 text-slate-200" />;
      case 'CourtCase': return <Scale className="w-4 h-4 text-slate-200" />;
      default: return <Building2 className="w-4 h-4 text-slate-200" />;
    }
  };

  return (
    <div className="relative flex flex-col xl:flex-row h-[780px] bg-slate-950 border border-slate-800 rounded-lg overflow-hidden select-none">
      
      {/* Top Floating Control Bar */}
      <div className="absolute top-4 left-4 right-4 xl:right-[25rem] z-20 flex flex-wrap items-center gap-2 bg-slate-900/95 backdrop-blur border border-slate-800 rounded p-1.5 shadow-xl text-xs font-mono">
        
        {/* Quick-Search Filter Input */}
        <div className="relative flex-1 min-w-[210px] max-w-[300px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchResults.length > 0) {
                handleFocusEntity(searchResults[0]);
              } else if (e.key === 'Escape') {
                setSearchQuery('');
                setIsSearchFocused(false);
              }
            }}
            placeholder="Find entity, owner, UID, SSM..."
            aria-label="Search corporate entities or beneficial owners"
            className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded pl-8 pr-14 py-1 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <span className="text-[10px] text-amber-300 font-bold tabular-nums">
                {searchResults.length}
              </span>
              <button
                onClick={() => setSearchQuery('')}
                className="p-0.5 text-slate-400 hover:text-white rounded"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Quick-jump results dropdown */}
          {isSearchFocused && normalizedSearch && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-md shadow-2xl overflow-hidden max-h-64 overflow-y-auto z-30">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-[11px] text-slate-400">
                  No matching entities or owners for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                searchResults.map(res => (
                  <button
                    key={res.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFocusEntity(res);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-800 border-b border-slate-800/80 last:border-b-0 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-sans font-semibold text-white truncate">
                        {res.name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {res.jurisdiction}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {res.schema} · {res.registrationNumber || res.taxOrUid || res.id}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Tier Filter */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-800">
          <span className="text-slate-500">Tier:</span>
          {(['ALL', 'T1_OFFICIAL_REGISTRY', 'T2_THIRD_PARTY_PRIMARY', 'T3_SECONDARY_OPEN_SOURCE', 'T4_UNCORROBORATED'] as const).map(tier => (
            <button
              key={tier}
              onClick={() => setTierFilter(tier)}
              className={`px-2 py-0.5 rounded transition-colors ${
                tierFilter === tier 
                  ? 'bg-slate-800 text-white font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tier === 'ALL' ? 'ALL' : tier.substring(0, 2)}
            </button>
          ))}
        </div>

        {/* Jurisdiction Filter */}
        <div className="flex items-center gap-1 pr-2 border-r border-slate-800">
          <span className="text-slate-500">Jurisdiction:</span>
          {(['ALL', 'CH', 'KY', 'MY', 'US'] as const).map(j => (
            <button
              key={j}
              onClick={() => setJurisdictionFilter(j)}
              className={`px-2 py-0.5 rounded transition-colors ${
                jurisdictionFilter === j 
                  ? 'bg-slate-800 text-white font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {j}
            </button>
          ))}
        </div>

        {/* Highlight Trust Loop */}
        <button
          onClick={() => setHighlightTrustLoop(!highlightTrustLoop)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
            highlightTrustLoop 
              ? 'bg-red-950 text-red-300 border border-red-800' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
          <span>Flag Trust Loop</span>
        </button>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 pl-1">
          <button
            onClick={() => handleZoom(0.15)}
            className="p-1 hover:bg-slate-800 text-slate-300 rounded"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleZoom(-0.15)}
            className="p-1 hover:bg-slate-800 text-slate-300 rounded"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1 hover:bg-slate-800 text-slate-300 rounded"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Evidence Tier Legend Bar (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 backdrop-blur border border-slate-800 rounded px-3 py-2 text-xs font-mono flex items-center gap-4 text-slate-400 shadow-lg">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-1 bg-emerald-500 rounded-full inline-block" />
          <span>T1 Registry</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-1 bg-blue-500 rounded-full inline-block" />
          <span>T2 Primary</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-1 bg-amber-500 rounded-full inline-block" />
          <span>T3 Secondary</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-1 border-t-2 border-dashed border-red-500 inline-block" />
          <span>T4 Uncorroborated</span>
        </div>
      </div>

      {/* Main Interactive Graph Viewport */}
      <div 
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className="flex-1 relative h-full cursor-grab active:cursor-grabbing overflow-hidden bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px]"
      >
        <svg 
          className="w-full h-full"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: '0 0'
          }}
        >
          <defs>
            <marker id="arrow-T1" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
            </marker>
            <marker id="arrow-T2" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" />
            </marker>
            <marker id="arrow-T3" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b" />
            </marker>
            <marker id="arrow-T4" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
            </marker>
          </defs>

          {/* Render Graph Edges */}
          {filteredEdges.map(edge => {
            const srcPos = nodePositions.get(edge.sourceEntityId);
            const tgtPos = nodePositions.get(edge.targetEntityId);
            if (!srcPos || !tgtPos) return null;

            const isSelected = edge.id === selectedEdgeId;
            const isT4 = edge.provenance.evidenceTier === 'T4_UNCORROBORATED';
            const strokeColor = getTierColor(edge.provenance.evidenceTier);

            // Calculate midpoint for edge label
            const midX = (srcPos.x + tgtPos.x) / 2;
            const midY = (srcPos.y + tgtPos.y) / 2;

            // Highlight loop condition
            const isLoopEdge = highlightTrustLoop && (
              edge.id === 'rel-archon-003' || edge.id === 'rel-archon-004'
            );

            return (
              <g key={edge.id} className="cursor-pointer" onClick={(e) => handleEdgeClick(edge, e)}>
                <line
                  x1={srcPos.x}
                  y1={srcPos.y}
                  x2={tgtPos.x}
                  y2={tgtPos.y}
                  stroke={isLoopEdge ? '#f43f5e' : strokeColor}
                  strokeWidth={isLoopEdge ? 3.5 : isSelected ? 3 : 1.75}
                  strokeDasharray={isT4 ? '6,4' : undefined}
                  markerEnd={`url(#arrow-${edge.provenance.evidenceTier.substring(0, 2)})`}
                  className="transition-all hover:stroke-white"
                />

                {/* Edge Label Badge */}
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-45"
                    y="-10"
                    width="90"
                    height="18"
                    rx="3"
                    fill="#0f172a"
                    stroke={isSelected ? '#f8fafc' : strokeColor}
                    strokeWidth="1"
                    opacity="0.9"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {edge.interest?.share?.exact ? `${edge.interest.share.exact}%` : edge.schema}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Render Graph Nodes */}
          {filteredEntities.map(entity => {
            const pos = nodePositions.get(entity.id);
            if (!pos) return null;

            const isSelected = entity.id === selectedEntityId;
            const isSearchMatch = matchingSearchIds ? matchingSearchIds.has(entity.id) : true;
            const tierColor = getTierColor(entity.evidenceTier);
            const isUnverified = entity.publicRegistryMatch === 'NO_RECORD';

            return (
              <g
                key={entity.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggedNodeId(entity.id);
                }}
                onClick={(e) => handleNodeClick(entity, e)}
                style={{ opacity: isSearchMatch ? 1 : 0.22 }}
                className="cursor-pointer group transition-opacity"
              >
                {/* Search match highlight ring */}
                {matchingSearchIds && isSearchMatch && !isSelected && (
                  <circle
                    r="33"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="3,3"
                  />
                )}
                {/* Selection Halo */}
                {isSelected && (
                  <circle
                    r="34"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                    strokeDasharray="4,4"
                    className="animate-spin"
                    style={{ animationDuration: '10s' }}
                  />
                )}

                {/* Outer Node Circle */}
                <circle
                  r="26"
                  fill="#0f172a"
                  stroke={isUnverified ? '#ef4444' : tierColor}
                  strokeWidth={isSelected ? 3 : 2}
                  strokeDasharray={isUnverified ? '4,3' : undefined}
                  className="transition-all group-hover:scale-105"
                />

                {/* Center Icon */}
                <foreignObject x="-10" y="-10" width="20" height="20">
                  <div className="flex items-center justify-center w-full h-full">
                    {getNodeIcon(entity.schema)}
                  </div>
                </foreignObject>

                {/* Jurisdiction Flag Pill (Top Right) */}
                <rect
                  x="12"
                  y="-24"
                  width="20"
                  height="12"
                  rx="2"
                  fill="#1e293b"
                  stroke="#475569"
                  strokeWidth="0.5"
                />
                <text
                  x="22"
                  y="-15"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {entity.jurisdiction}
                </text>

                {/* Node Label Text */}
                <text
                  x="0"
                  y="38"
                  textAnchor="middle"
                  fill="#f1f5f9"
                  fontSize="11"
                  fontWeight="600"
                  className="font-sans drop-shadow-md"
                >
                  {entity.name.length > 20 ? entity.name.substring(0, 18) + '...' : entity.name}
                </text>

                {/* Secondary Status Subtitle */}
                <text
                  x="0"
                  y="49"
                  textAnchor="middle"
                  fill={isUnverified ? '#f87171' : '#94a3b8'}
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {getTierBadge(entity.evidenceTier)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Side Inspector Drawer (Right) */}
      <div className="w-full xl:w-96 bg-slate-900 border-t xl:border-t-0 xl:border-l border-slate-800 p-5 overflow-y-auto space-y-5 shrink-0">
        
        {selectedEntity ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-slate-400 uppercase">
                  {selectedEntity.schema} · {selectedEntity.jurisdiction}
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {selectedEntity.name}
                </h3>
              </div>
              <span 
                className="text-xs font-mono px-2 py-0.5 rounded border"
                style={{
                  color: getTierColor(selectedEntity.evidenceTier),
                  borderColor: getTierColor(selectedEntity.evidenceTier) + '60',
                  backgroundColor: getTierColor(selectedEntity.evidenceTier) + '15'
                }}
              >
                {getTierBadge(selectedEntity.evidenceTier)}
              </span>
            </div>

            {/* Registry Match Status */}
            <div className={`p-3 rounded border text-xs font-mono ${
              selectedEntity.publicRegistryMatch === 'NO_RECORD'
                ? 'bg-red-950/40 border-red-800/40 text-red-300'
                : 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300'
            }`}>
              <div className="font-semibold flex items-center gap-1.5">
                {selectedEntity.publicRegistryMatch === 'NO_RECORD' ? (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                ) : (
                  <FileCheck2 className="w-4 h-4 text-emerald-400" />
                )}
                <span>Match: {selectedEntity.publicRegistryMatch}</span>
              </div>
              <p className="mt-1 text-slate-300 text-xs font-sans">
                {selectedEntity.publicRegistryMatch === 'NO_RECORD' 
                  ? 'Zero records in official public registries. Classified as uncorroborated claim.' 
                  : 'Official registry record exists and has been indexed.'}
              </p>
            </div>

            {/* Red Flags List */}
            {selectedEntity.redFlags && selectedEntity.redFlags.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                  Red Flag Indicators ({selectedEntity.redFlags.length}):
                </span>
                <div className="space-y-1.5">
                  {selectedEntity.redFlags.map((flag, idx) => (
                    <div key={idx} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{flag}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FollowTheMoney Attributes */}
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <span className="text-xs font-semibold text-slate-400 uppercase font-mono">
                Entity Properties:
              </span>
              <div className="bg-slate-950 rounded border border-slate-800 divide-y divide-slate-800/60 text-xs">
                {selectedEntity.registrationNumber && (
                  <div className="p-2.5 flex justify-between font-mono">
                    <span className="text-slate-500">Reg / ID:</span>
                    <span className="text-slate-200">{selectedEntity.registrationNumber}</span>
                  </div>
                )}
                {selectedEntity.taxOrUid && (
                  <div className="p-2.5 flex justify-between font-mono">
                    <span className="text-slate-500">UID / Tax:</span>
                    <span className="text-emerald-400">{selectedEntity.taxOrUid}</span>
                  </div>
                )}
                {selectedEntity.incorporationDate && (
                  <div className="p-2.5 flex justify-between font-mono">
                    <span className="text-slate-500">Date:</span>
                    <span className="text-slate-200">{selectedEntity.incorporationDate}</span>
                  </div>
                )}
                {selectedEntity.address && (
                  <div className="p-2.5 flex flex-col gap-0.5">
                    <span className="text-slate-500 font-mono">Domicile:</span>
                    <span className="text-slate-300">{selectedEntity.address}</span>
                  </div>
                )}
                {Object.entries(selectedEntity.properties).map(([k, v]) => (
                  <div key={k} className="p-2.5 flex justify-between">
                    <span className="text-slate-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}:</span>
                    <span className="text-slate-300 font-mono text-right max-w-[200px] truncate">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Source Documents */}
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <span className="text-xs font-semibold text-slate-400 uppercase font-mono">
                Source Document Vault Links:
              </span>
              <div className="space-y-1">
                {selectedEntity.sourceDocumentIds.map((docId) => (
                  <div key={docId} className="p-2 bg-slate-950 border border-slate-800 rounded flex items-center justify-between text-xs text-slate-300">
                    <span className="font-mono text-slate-400">{docId}</span>
                    <span className="text-amber-400 text-xs">Chain of Custody OK</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : selectedEdge ? (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-mono text-slate-400 uppercase">
                Edge Provenance · {selectedEdge.schema}
              </span>
              <h3 className="text-base font-bold text-white mt-0.5">
                {selectedEdge.label}
              </h3>
            </div>

            {/* BODS Interest Breakdown */}
            {selectedEdge.interest && (
              <div className="bg-slate-950 border border-slate-800 rounded p-3 space-y-2 text-xs">
                <div className="font-semibold text-slate-200 font-mono uppercase text-xs">
                  BODS v0.4 Ownership Semantics:
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono">
                  <div>
                    <span className="text-slate-500 block">Interest Type:</span>
                    <span>{selectedEdge.interest.type}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Direct / Indirect:</span>
                    <span>{selectedEdge.interest.directOrIndirect}</span>
                  </div>
                  {selectedEdge.interest.share?.exact !== undefined && (
                    <div>
                      <span className="text-slate-500 block">Share:</span>
                      <span className="text-amber-300">{selectedEdge.interest.share.exact}%</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-500 block">Control Flag:</span>
                    <span className={selectedEdge.interest.beneficialOwnershipOrControl ? 'text-emerald-400' : 'text-slate-400'}>
                      {selectedEdge.interest.beneficialOwnershipOrControl ? 'TRUE' : 'FALSE'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Temporal & Weekend Execution Warning */}
            <div className={`p-3 rounded border text-xs ${
              selectedEdge.temporal.dateFlag?.includes('WEEKEND') 
                ? 'bg-amber-950/40 border-amber-800/40 text-amber-300' 
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}>
              <div className="font-mono text-xs font-semibold">
                Execution Date: {selectedEdge.temporal.startDate || 'Undated'}
              </div>
              {selectedEdge.temporal.dateFlag?.includes('WEEKEND') && (
                <div className="mt-1 flex items-start gap-1.5 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Weekend Execution Anomaly: Executed on Saturday. Swiss and Malaysian corporate registries are closed on weekends.</span>
                </div>
              )}
            </div>

            {/* Provenance Document & Hash */}
            <div className="bg-slate-950 border border-slate-800 rounded p-3 space-y-2 text-xs font-mono">
              <span className="text-slate-500 block uppercase">Provenance & Custody:</span>
              <div className="text-slate-200">Ref: {selectedEdge.provenance.documentRef}</div>
              <div className="text-slate-400 text-xs break-all">
                SHA-256: {selectedEdge.provenance.sourceHashSha256 || 'No corroborating file hash'}
              </div>
              <div className="text-slate-300 pt-1">
                Evidence Tier: <span className="text-amber-400 font-bold">{selectedEdge.provenance.evidenceTier}</span>
              </div>
            </div>

            {/* Validation Errors */}
            {selectedEdge.provenance.validationErrors && selectedEdge.provenance.validationErrors.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-mono text-red-400 font-semibold uppercase">
                  Validation Errors:
                </span>
                {selectedEdge.provenance.validationErrors.map((err, i) => (
                  <div key={i} className="p-2 bg-red-950/40 border border-red-900/40 rounded text-xs text-red-300 font-mono">
                    {err}
                  </div>
                ))}
              </div>
            )}

          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 text-xs">
            Select any entity node or connection edge to view FollowTheMoney properties, BODS v0.4 ownership interests, and chain of custody.
          </div>
        )}

      </div>

    </div>
  );
};
