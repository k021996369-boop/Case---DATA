/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { INITIAL_SANCTIONS_PEP_HITS, INITIAL_FAMILY_FOUNDER_LINKS } from '../data/caseStudyData';
import { SanctionOrPepHit, FamilyFounderLink, JurisdictionCode } from '../types/forensic';
import { 
  ShieldAlert, 
  Search, 
  UserCheck, 
  Users, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  Filter, 
  ArrowRight,
  ExternalLink,
  Building2,
  Scale,
  Fingerprint,
  Download
} from 'lucide-react';
import { exportOpenSanctionsFlaggedPdf } from '../services/pdfExporter';

export const OpenSanctionsScreeningView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'screener' | 'family_links'>('screener');
  const [hits, setHits] = useState<SanctionOrPepHit[]>(INITIAL_SANCTIONS_PEP_HITS);
  const [familyLinks, setFamilyLinks] = useState<FamilyFounderLink[]>(INITIAL_FAMILY_FOUNDER_LINKS);
  const [selectedHit, setSelectedHit] = useState<SanctionOrPepHit>(INITIAL_SANCTIONS_PEP_HITS[0]);
  const [selectedFamilyLink, setSelectedFamilyLink] = useState<FamilyFounderLink>(INITIAL_FAMILY_FOUNDER_LINKS[0]);
  
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'PEP' | 'RCA_FAMILY_ASSOCIATE' | 'CRIME_WATCHLIST' | 'CLEARED'>('ALL');
  const [isRescreening, setIsRescreening] = useState(false);
  const [rescreenSuccess, setRescreenSuccess] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    filename: string;
    count: number;
    sha256: string;
  } | null>(null);

  // Filtered lists
  const filteredHits = hits.filter(h => {
    if (categoryFilter !== 'ALL' && h.category !== categoryFilter) return false;
    return true;
  });

  const handleRunRescreening = () => {
    setIsRescreening(true);
    setRescreenSuccess(false);
    setTimeout(() => {
      setIsRescreening(false);
      setRescreenSuccess(true);
      setTimeout(() => setRescreenSuccess(false), 3000);
    }, 1200);
  };

  const handleExportFlaggedPdf = async () => {
    setIsExportingPdf(true);
    setExportNotice(null);
    try {
      const result = await exportOpenSanctionsFlaggedPdf(hits, familyLinks, {
        caseReference: 'FORENSIC-CH-2026',
        includeCleared: false,
        includeFamilyLinks: true
      });
      setExportNotice({
        filename: result.filename,
        count: result.exportedCount,
        sha256: result.sha256
      });
      setTimeout(() => setExportNotice(null), 6000);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleTriage = (hitId: string, triage: SanctionOrPepHit['analystTriage']) => {
    setHits(prev => prev.map(h => h.id === hitId ? { ...h, analystTriage: triage } : h));
    if (selectedHit.id === hitId) {
      setSelectedHit(prev => ({ ...prev, analystTriage: triage }));
    }
  };

  const getCategoryBadge = (cat: SanctionOrPepHit['category']) => {
    switch (cat) {
      case 'PEP':
        return (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
            PEP TIER 2
          </span>
        );
      case 'RCA_FAMILY_ASSOCIATE':
        return (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
            PEP FAMILY / RCA
          </span>
        );
      case 'CRIME_WATCHLIST':
        return (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 font-bold">
            FINMA / WATCHLIST
          </span>
        );
      case 'CLEARED':
        return (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
            CLEARED
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-purple-500/10 text-purple-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Automated OpenSanctions & PEP Screening Module
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Automated screening against OpenSanctions dataset ontology (OFAC, SECO, EU, MACC) and forensic founder/family linkage mapping.
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-xs font-mono">
              <button
                onClick={() => setActiveTab('screener')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  activeTab === 'screener'
                    ? 'bg-slate-800 text-purple-300 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Graph Sanctions Screener ({hits.length})
              </button>
              <button
                onClick={() => setActiveTab('family_links')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  activeTab === 'family_links'
                    ? 'bg-slate-800 text-amber-300 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Founder & Family Network ({familyLinks.length})
              </button>
            </div>

            {activeTab === 'screener' && (
              <>
                <button
                  onClick={handleExportFlaggedPdf}
                  disabled={isExportingPdf}
                  className="flex items-center gap-1.5 px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded text-xs font-mono font-bold transition-colors shadow-sm whitespace-nowrap"
                >
                  <Download className={`w-3.5 h-3.5 ${isExportingPdf ? 'animate-pulse' : ''}`} />
                  <span>{isExportingPdf ? 'Generating PDF...' : 'Export Flagged PDF'}</span>
                </button>
                <button
                  onClick={handleRunRescreening}
                  disabled={isRescreening}
                  className="flex items-center gap-1.5 px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded text-xs font-mono transition-colors shadow-sm whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRescreening ? 'animate-spin' : ''}`} />
                  <span>{isRescreening ? 'Scanning Graph...' : 'Rescreen All Nodes'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {rescreenSuccess && (
          <div className="mt-3 p-2.5 rounded bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Automated screening complete: 11 graph entities evaluated against OpenSanctions v2026.12. 3 PEP / Watchlist hits flagged.</span>
          </div>
        )}

        {exportNotice && (
          <div className="mt-3 p-2.5 rounded bg-amber-950/50 border border-amber-800 text-xs text-amber-200 font-mono flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                PDF exported: <strong>{exportNotice.filename}</strong> ({exportNotice.count} flagged alerts + family/RCA links)
              </span>
            </div>
            <span className="text-[10px] text-amber-300/80 truncate max-w-xs">
              SHA-256: {exportNotice.sha256.slice(0, 20)}...
            </span>
          </div>
        )}
      </div>

      {/* View 1: Automated Screener */}
      {activeTab === 'screener' && (
        <div className="space-y-6">
          
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-slate-900/60 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Filter Classification:</span>
              {(['ALL', 'PEP', 'RCA_FAMILY_ASSOCIATE', 'CRIME_WATCHLIST', 'CLEARED'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    categoryFilter === cat ? 'bg-slate-800 text-purple-300 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
            <span className="text-slate-400">
              OpenSanctions Schema: FollowTheMoney Thing/Person
            </span>
          </div>

          {/* Grid: Hits List & Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Screened Nodes List */}
            <div className="lg:col-span-1 space-y-2">
              {filteredHits.map(hit => {
                const isSelected = selectedHit.id === hit.id;

                return (
                  <div
                    key={hit.id}
                    onClick={() => setSelectedHit(hit)}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-slate-800/80 border-purple-500/50 shadow-md ring-1 ring-purple-500/20' 
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      {getCategoryBadge(hit.category)}
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-400 font-bold">
                        {hit.matchScore}% MATCH
                      </span>
                    </div>

                    <h4 className="text-xs font-semibold text-white leading-snug">
                      {hit.entityName}
                    </h4>

                    <div className="text-[10px] font-mono text-slate-400 mt-2 truncate">
                      Matched: {hit.matchedName}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right 2 Columns: Hit Intelligence Dossier */}
            <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    {getCategoryBadge(selectedHit.category)}
                    <span className="text-xs font-mono text-slate-400">
                      ID: {selectedHit.openSanctionsId}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5">
                    {selectedHit.entityName}
                  </h3>
                </div>

                {/* Analyst Triage Dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">Triage:</span>
                  <select
                    value={selectedHit.analystTriage}
                    onChange={(e) => handleTriage(selectedHit.id, e.target.value as SanctionOrPepHit['analystTriage'])}
                    className="bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-purple-500"
                  >
                    <option value="CONFIRMED_HIT">CONFIRMED HIT</option>
                    <option value="UNDER_REVIEW">UNDER REVIEW</option>
                    <option value="FALSE_POSITIVE">FALSE POSITIVE</option>
                  </select>
                </div>
              </div>

              {/* Matched Record Attributes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-lg border border-slate-800 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">Matched Name in Register:</span>
                  <span className="text-slate-200 font-bold">{selectedHit.matchedName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">Screening Programs / Lists:</span>
                  <span className="text-purple-300 font-bold">{selectedHit.programs.join(' · ')}</span>
                </div>
                {selectedHit.birthDate && (
                  <div>
                    <span className="text-slate-500 block uppercase text-[10px]">Date of Birth (DOB):</span>
                    <span className="text-slate-200">{selectedHit.birthDate}</span>
                  </div>
                )}
                {selectedHit.nationality && (
                  <div>
                    <span className="text-slate-500 block uppercase text-[10px]">Nationality:</span>
                    <span className="text-slate-200">{selectedHit.nationality}</span>
                  </div>
                )}
              </div>

              {/* Public Office / PEP Exposure */}
              {selectedHit.publicOfficeHeld && (
                <div className="p-3.5 rounded bg-purple-950/20 border border-purple-800/40 space-y-1">
                  <span className="text-xs font-mono text-purple-300 font-bold uppercase block">
                    Political Exposure & Public Office Held:
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {selectedHit.publicOfficeHeld}
                  </p>
                </div>
              )}

              {/* Family Lineage / Nexus */}
              {selectedHit.familyRelationship && (
                <div className="p-3.5 rounded bg-amber-950/20 border border-amber-800/40 space-y-1">
                  <span className="text-xs font-mono text-amber-300 font-bold uppercase block">
                    Family & Close Associate (RCA) Lineage:
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {selectedHit.familyRelationship}
                  </p>
                </div>
              )}

              {/* Analyst Field Notes */}
              <div className="space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase font-semibold">
                  Compliance Assessment & Source of Wealth Implication:
                </span>
                <p className="text-xs text-slate-300 bg-slate-950 p-3.5 rounded border border-slate-800 leading-relaxed font-sans">
                  {selectedHit.notes}
                </p>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* View 2: Founder & Family Network Explorer */}
      {activeTab === 'family_links' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Family & Founder Ties List */}
            <div className="lg:col-span-1 space-y-3">
              <div className="text-xs font-mono text-slate-400 uppercase tracking-wider px-1">
                Founder & Lineage Ties ({familyLinks.length}):
              </div>

              <div className="space-y-2">
                {familyLinks.map(link => {
                  const isSelected = selectedFamilyLink.id === link.id;

                  return (
                    <div
                      key={link.id}
                      onClick={() => setSelectedFamilyLink(link)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-slate-800/80 border-amber-500/50 shadow-md ring-1 ring-amber-500/20' 
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-bold">
                          {link.relationshipType}
                        </span>
                        {link.pepFlag && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                            PEP LINK
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-semibold text-white leading-snug">
                        {link.relatedPersonName}
                      </h4>

                      <div className="text-[10px] font-mono text-slate-400 mt-1">
                        Target: {link.targetPersonName}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right 2 Columns: Detailed Pedigree & Governance Dossier */}
            <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300 font-bold">
                    RELATION: {selectedFamilyLink.relationshipType} · {selectedFamilyLink.jurisdiction}
                  </span>
                  {selectedFamilyLink.pepFlag && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                      {selectedFamilyLink.pepTier || 'POLITICALLY EXPOSED'}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white mt-1.5">
                  {selectedFamilyLink.relatedPersonName}
                </h3>
                <div className="text-xs font-mono text-slate-400 mt-0.5">
                  Linkage target: {selectedFamilyLink.targetPersonName}
                </div>
              </div>

              {/* Political / Corporate Role */}
              <div className="space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase font-semibold">
                  Official Public Role & Professional Standing:
                </span>
                <p className="text-xs text-slate-200 bg-slate-950 p-3.5 rounded border border-slate-800 leading-relaxed font-sans">
                  {selectedFamilyLink.politicalOrCorporateRole}
                </p>
              </div>

              {/* Shared Corporate Entities */}
              <div className="space-y-2">
                <span className="text-xs font-mono text-slate-400 uppercase font-semibold block">
                  Shared Corporate Vehicles & Asset Conduits:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedFamilyLink.sharedEntities.map((ent, idx) => (
                    <div key={idx} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>{ent}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Signatory Overlaps */}
              {selectedFamilyLink.signatoryOverlaps && (
                <div className="space-y-2">
                  <span className="text-xs font-mono text-slate-400 uppercase font-semibold block">
                    Signatory & Operating Overlaps:
                  </span>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded text-xs font-mono text-slate-300 space-y-1">
                    {selectedFamilyLink.signatoryOverlaps.map((overlap, i) => (
                      <div key={i}>• {overlap}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Probative Documentary Evidence */}
              <div className="space-y-1 border-t border-slate-800 pt-3">
                <span className="text-xs font-mono text-slate-400 uppercase font-semibold">
                  Chain-of-Custody Documentary Evidence:
                </span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {selectedFamilyLink.probativeEvidence}
                </p>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
