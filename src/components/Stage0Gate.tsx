/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Search, 
  CheckCircle2, 
  XCircle, 
  FileSearch, 
  ArrowRight,
  ShieldAlert,
  HelpCircle
} from 'lucide-react';
import { MOCK_REGISTRY_DATABASE } from '../data/caseStudyData';

interface Stage0GateProps {
  onNavigateToGraph: () => void;
  onNavigateToValidator: () => void;
}

export const Stage0Gate: React.FC<Stage0GateProps> = ({ onNavigateToGraph, onNavigateToValidator }) => {
  const [searchQuery, setSearchQuery] = useState('Archon Holdings SA');
  const [activeSource, setActiveSource] = useState<'all' | 'zefix' | 'geneva' | 'sec' | 'gleif'>('all');

  const runQuery = (q: string) => {
    setSearchQuery(q);
  };

  const isArchonTarget =
    searchQuery.toLowerCase().includes('archon holdings sa') ||
    searchQuery.toLowerCase() === 'archon sa';
  const isArkionTarget = searchQuery.toLowerCase().includes('arkion');
  const isArchonUkTarget =
    searchQuery.toLowerCase().includes('12584584') ||
    searchQuery.toLowerCase().includes('uk');
  const isArchonHkTarget =
    searchQuery.toLowerCase().includes('80340183') ||
    searchQuery.toLowerCase().includes('hong kong') ||
    searchQuery.toLowerCase().includes('hk');
  const isArchonCorp = searchQuery.toLowerCase().includes('archon corp') || searchQuery.toLowerCase().includes('corporation');

  return (
    <div className="space-y-6">
      
      {/* Ground Truth Anchor Banner */}
      <div className="bg-amber-950/40 border border-amber-600/40 rounded-lg p-5">
        <div className="flex items-start gap-4">
          <div className="p-2 rounded bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-amber-200">
                Stage 0 Mandate: Entity Existence Verification Before Tracing
              </h2>
              <span className="text-xs font-mono text-amber-400/80 px-2 py-0.5 bg-amber-500/10 rounded">
                Mandatory Protocol
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Broad multi-jurisdiction checks against Swiss Cantonal Registries (Geneva RC) and federal Zefix database surfaced <strong className="text-amber-300 font-medium">zero verified listing for Archon Holdings SA</strong>. Tracing money flows or beneficial ownership for an unverified entity creates phantom legal exposure. Stage 0 separates verifiable public corporate facts from uncorroborated dossier assertions.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs text-slate-400 font-mono">
              <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded border border-slate-800">
                <span className="text-red-400">●</span>
                <span>Swiss TLPA (SR 955.3, 1 Oct 2026): Central Register closed to public/foreign queries</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded border border-slate-800">
                <span className="text-amber-400">●</span>
                <span>Geneva RC rule: Certified extract required for court; online PDFs lack legal force</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Registry Query Workbench */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-6 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-white">
            01. Multi-Registry Existence & Homonym Disambiguation Probe
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Simulate real-time queries against Swiss Federal Zefix, Geneva Cantonal RC, US SEC EDGAR, and GLEIF LEI indexes.
          </p>
        </div>

        {/* Search Input Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search entity name, UID (CHE-xxx.xxx.xxx), or CIK..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 font-mono focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => runQuery('Archon Holdings SA')}
              className="px-3 py-2 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
            >
              Archon SA (CH)
            </button>
            <button
              onClick={() => runQuery('Arkion SA')}
              className="px-3 py-2 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
            >
              Arkion SA / Trustees (CH)
            </button>
            <button
              onClick={() => runQuery('UK 12584584')}
              className="px-3 py-2 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
            >
              Archon Ltd (UK 12584584)
            </button>
            <button
              onClick={() => runQuery('HK 80340183')}
              className="px-3 py-2 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
            >
              Archon Ltd (HK 80340183)
            </button>
            <button
              onClick={() => runQuery('Archon Corporation')}
              className="px-3 py-2 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
            >
              Archon Corp (US)
            </button>
          </div>
        </div>

        {/* Filter Source Tabs */}
        <div className="flex items-center gap-2 text-xs border-b border-slate-800 pb-2">
          <span className="text-slate-500 font-mono">Registry Filter:</span>
          {(['all', 'zefix', 'geneva', 'sec', 'gleif'] as const).map((src) => (
            <button
              key={src}
              onClick={() => setActiveSource(src)}
              className={`px-2.5 py-1 rounded capitalize font-medium transition-colors ${
                activeSource === src 
                  ? 'bg-slate-800 text-amber-300 border border-slate-700' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {src === 'all' ? 'All Registries' : src.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Live Query Results Output */}
        <div className="space-y-3">
          {isArchonTarget ? (
            <div className="bg-red-950/30 border border-red-800/40 rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">Target: "{searchQuery}"</span>
                      <span className="text-xs font-mono bg-red-900/60 text-red-200 border border-red-700/50 px-2 py-0.5 rounded">
                        NOT_FOUND_IN_PUBLIC_REGISTRY
                      </span>
                    </div>
                    <p className="text-xs text-red-300/90 mt-1 leading-relaxed">
                      Zero verified matches in Swiss Federal Zefix (Index central des raisons de commerce) or Registre du Commerce de Genève (app2.ge.ch/ecohrcinternet).
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono text-slate-400">Confidence Score</div>
                  <div className="text-lg font-bold font-mono text-red-400">08 / 100</div>
                </div>
              </div>

              <div className="border-t border-red-900/40 pt-3 text-xs text-slate-300 space-y-2">
                <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Forensic Discrepancy Findings:
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                  <li>
                    <strong className="text-slate-300">No Swiss Enterprise Identification Number (UID):</strong> No record of format <code className="text-amber-300">CHE-xxx.xxx.xxx</code>.
                  </li>
                  <li>
                    <strong className="text-slate-300">No SHAB / SOGC Publications:</strong> Zero HR01 (incorporation), HR02 (mutation), or HR03 (liquidation) gazette notices published in Swiss Official Gazette of Commerce.
                  </li>
                  <li>
                    <strong className="text-slate-300">Homonym Risk:</strong> Multiple distinct entities share similar names across Switzerland (<span className="text-amber-300">Arkion SA, CHE-101.693.512</span> / <span className="text-amber-300">Arkion Trustees SA, CHE-110.050.632</span>), the UK (<span className="text-amber-300">12584584</span>), Hong Kong (<span className="text-amber-300">BRN 80340183</span>), and the US (<span className="text-amber-300">Archon Corporation</span>). Do not auto-merge without certified filings.
                  </li>
                </ul>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={onNavigateToValidator}
                  className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors font-medium"
                >
                  <span>Test Attached Form A IBAN & Mod-97 Checksum</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono text-slate-500">Tier: T4_UNCORROBORATED</span>
              </div>
            </div>
          ) : isArkionTarget ? (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white text-sm">Arkion SA &amp; Arkion Trustees SA (Switzerland)</span>
                      <span className="text-xs font-mono bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded">
                        PUBLIC_SUMMARY
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-1">
                      Arkion SA (GE): CHE-101.693.512 · Fribourg Branch: CHE-154.209.843 · Arkion Trustees SA (FR): CHE-110.050.632
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-amber-900/40 text-amber-300 border border-amber-800 shrink-0">
                  ERASED / LIQUIDATION
                </span>
              </div>

              <div className="bg-slate-900/80 p-3 rounded text-xs space-y-1.5 text-slate-300">
                <p>
                  <strong>Arkion SA (Geneva head office, CHE-101.693.512):</strong> Voluntary dissolution; deleted from the commercial register on <strong>3 Feb 2025</strong> (Fribourg branch CHE-154.209.843).
                </p>
                <p>
                  <strong>Arkion Trustees SA (Fribourg, Rue Saint-Pierre 18, CHE-110.050.632):</strong> Dissolved on <strong>31 Aug 2026</strong> by the Civil Tribunal of La Sarine under Swiss CO <strong>Art. 731b</strong> (organizational deficiencies) and placed into bankruptcy liquidation (SHAB notice published <strong>3 Nov 2026</strong>). Historical SHAB filings list officers including Eric Halff, Pierre Jean Gritti, Estelle Claire Bernhardt, Florent Albert Veya, Nicolas Raymond Raphaël Ducommun-dit-Verron, and Marcel Eric Stettler (all marked struck off / <em>radiée</em>).
                </p>
                <p className="text-amber-400/90 font-mono pt-1">
                  Disambiguation Note: No public SHAB/Zefix filing links these Swiss entities to UK Archon Holdings Limited (12584584) or Hong Kong Archon Holdings Limited (BRN 80340183).
                </p>
              </div>
            </div>
          ) : isArchonUkTarget ? (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white text-sm">Archon Holdings Limited (United Kingdom)</span>
                      <span className="text-xs font-mono bg-indigo-950 text-indigo-300 border border-indigo-800 px-2 py-0.5 rounded">
                        COMPANIES_HOUSE
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-1">
                      Company No: 12584584 · Procedure: Members' Voluntary Liquidation (MVL)
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                  DISSOLVED
                </span>
              </div>
              <div className="bg-slate-900/80 p-3 rounded text-xs space-y-1.5 text-slate-300">
                <p>
                  <strong>Directors Listed (3 — not 13):</strong> Jason Belcher (appt. 4 May 2020, resigned 1 May 2022), Jeff Raymond DeYoung (appt. 1 May 2022, resigned 15 Sep 2022), and Catherine Mary Rawlin (appt. 15 Sep 2022).
                </p>
                <p>
                  <strong>Liquidation Type:</strong> Public Companies House records show a <em>Members' Voluntary Liquidation</em> prior to dissolution — not a court-ordered compulsory winding-up. If you are referencing a different UK "Archon" company, supply its exact 8-digit Companies House number and verify directly on GOV.UK / The Gazette.
                </p>
              </div>
            </div>
          ) : isArchonHkTarget ? (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white text-sm">Archon Holdings Limited (Hong Kong)</span>
                      <span className="text-xs font-mono bg-cyan-950 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded">
                        HK_CR_INDEX
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-1">
                      BRN: 80340183 · Private Company Limited by Shares · Incorporated: 7 May 2026
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
                  INCORPORATED 2026
                </span>
              </div>
              <div className="bg-slate-900/80 p-3 rounded text-xs space-y-1.5 text-slate-300">
                <p>
                  <strong>Evidence Ceiling:</strong> Public index summaries confirm only basic incorporation and BRN metadata. Proving directors, shareholders, or any link to UK/Swiss/Cayman entities requires purchasing official Incorporation Form (NNC1) / Annual Return (NAR1) filings from the Hong Kong Companies Registry e-Services portal.
                </p>
                <p className="text-amber-300/90 font-mono">
                  Trust Note: Hong Kong private trust deeds are not publicly searchable and cannot be verified through web lookups.
                </p>
              </div>
            </div>
          ) : isArchonCorp ? (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">Archon Corporation (Nevada, USA)</span>
                      <span className="text-xs font-mono bg-blue-950 text-blue-300 border border-blue-800 px-2 py-0.5 rounded">
                        T1_OFFICIAL_REGISTRY
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-1">
                      SEC CIK: 0000874501 · Jurisdiction: Nevada, USA · SIC: 7011
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                  ACTIVE
                </span>
              </div>
              <div className="text-xs text-slate-400 bg-slate-900/60 p-3 rounded">
                US public SEC filer operating in hospitality and gaming in Las Vegas, Nevada. Zero Swiss shareholding, zero Geneva corporate seat.
              </div>
            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 text-center text-slate-400 text-xs">
              Custom query '{searchQuery}' returned 0 exact registry matches in this local workspace. Try 'Archon Holdings SA', 'Arkion SA', 'UK 12584584', or 'HK 80340183'.
            </div>
          )}
        </div>
      </div>

      {/* Tripartite Entity Disambiguation Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              02. Tripartite Disambiguation Matrix (Anti-Auto-Merge Guardrail)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Strictly decoupling similar-sounding entities to protect investigative chain of custody.
            </p>
          </div>
          <button
            onClick={onNavigateToGraph}
            className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors font-medium"
          >
            <span>Explore in Entity Graph</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Archon Holdings SA */}
          <div className="bg-slate-950 border border-red-800/40 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-red-400 font-semibold">TARGET (CH)</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">T4</span>
              </div>
              <h4 className="text-sm font-bold text-white">Archon Holdings SA</h4>
              <div className="text-xs font-mono text-slate-400 mt-1">Canton de Genève (Purported)</div>
              
              <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Registry:</span>
                  <span className="text-red-400 font-mono font-medium">Not Listed</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Swiss UID:</span>
                  <span className="text-slate-400 font-mono">None</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Public Link:</span>
                  <span className="text-red-400 font-mono">None Verified</span>
                </div>
              </div>
            </div>

            <div className="text-xs bg-red-950/40 text-red-300 p-2 rounded border border-red-900/40">
              No verified Geneva SA registration under this exact name.
            </div>
          </div>

          {/* Card 2: Arkion SA & Arkion Trustees SA */}
          <div className="bg-slate-950 border border-amber-800/40 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-amber-400 font-semibold">SWISS (CH)</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">T3</span>
              </div>
              <h4 className="text-sm font-bold text-white">Arkion SA / Trustees SA</h4>
              <div className="text-xs font-mono text-slate-400 mt-1">Genève / Fribourg</div>
              
              <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Arkion SA:</span>
                  <span className="text-emerald-400 font-mono">CHE-101.693.512</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Deleted:</span>
                  <span className="font-mono text-amber-300">3 Feb 2025</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Trustees SA:</span>
                  <span className="text-slate-300 font-mono">CHE-110.050.632</span>
                </div>
              </div>
            </div>

            <div className="text-xs bg-amber-950/40 text-amber-300 p-2 rounded border border-amber-900/40">
              Trustees SA dissolved 31 Aug 2026 under Art. 731b CO (SHAB 3 Nov 2026).
            </div>
          </div>

          {/* Card 3: UK Archon Holdings Limited */}
          <div className="bg-slate-950 border border-indigo-800/40 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-indigo-400 font-semibold">UK ENTITY (GB)</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">T3</span>
              </div>
              <h4 className="text-sm font-bold text-white">Archon Holdings Limited</h4>
              <div className="text-xs font-mono text-slate-400 mt-1">UK Companies House</div>
              
              <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Company No:</span>
                  <span className="text-indigo-300 font-mono">12584584</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-mono text-slate-300">Dissolved (MVL)</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Directors:</span>
                  <span className="text-slate-300 font-mono">3 Listed</span>
                </div>
              </div>
            </div>

            <div className="text-xs bg-indigo-950/40 text-indigo-300 p-2 rounded border border-indigo-900/40">
              Voluntary liquidation (not court-ordered). Distinct from Arkion SA.
            </div>
          </div>

          {/* Card 4: Hong Kong Archon Holdings Limited */}
          <div className="bg-slate-950 border border-cyan-800/40 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-cyan-400 font-semibold">HONG KONG (HK)</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">T3</span>
              </div>
              <h4 className="text-sm font-bold text-white">Archon Holdings Limited</h4>
              <div className="text-xs font-mono text-slate-400 mt-1">HK Companies Registry</div>
              
              <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">BRN:</span>
                  <span className="text-cyan-300 font-mono">80340183</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-500">Incorporated:</span>
                  <span className="font-mono text-slate-300">7 May 2026</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Trust Link:</span>
                  <span className="text-red-400 font-mono">Not Public</span>
                </div>
              </div>
            </div>

            <div className="text-xs bg-cyan-950/40 text-cyan-300 p-2 rounded border border-cyan-900/40">
              Requires paid HK CR NNC1/NAR1 filings to check shareholders/directors.
            </div>
          </div>

        </div>
      </div>

      {/* Cross-Jurisdiction Claim Check Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white">
            03. Cross-Jurisdiction Hypothesis Check (Public Record vs. Unverified Claims)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Each working hypothesis is tracked separately so similar names across CH, UK, HK, and KY are never merged without certified documents.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                <th className="py-2.5 pr-4">Working Hypothesis</th>
                <th className="py-2.5 pr-4">Public Check Status</th>
                <th className="py-2.5 pr-4">What Public Records Show</th>
                <th className="py-2.5">Evidence Needed to Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-3 pr-4 font-medium text-white">
                  "Archon Holdings SA" = Arkion SA (CH)
                </td>
                <td className="py-3 pr-4 font-mono">
                  <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                    UNPROVEN_HOMONYM
                  </span>
                </td>
                <td className="py-3 pr-4">
                  Arkion SA (CHE-101.693.512) voluntarily dissolved &amp; erased 3 Feb 2025; Arkion Trustees SA (CHE-110.050.632) placed into Art. 731b CO liquidation 31 Aug 2026. No Swiss filing names "Archon Holdings SA".
                </td>
                <td className="py-3 font-mono text-[11px] text-slate-400">
                  Certified RC Genève / FR extract &amp; SHAB PDF uploaded to Cloud Webpage Archive
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-white">
                  UK Archon Holdings court-dissolved w/ ~13 directors
                </td>
                <td className="py-3 pr-4 font-mono">
                  <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                    MISMATCH_ON_12584584
                  </span>
                </td>
                <td className="py-3 pr-4">
                  UK Archon Holdings Limited (12584584) shows 3 listed directors (Jason Belcher, Jeff Raymond DeYoung, Catherine Mary Rawlin) and Members' Voluntary Liquidation — not a court-ordered winding up.
                </td>
                <td className="py-3 font-mono text-[11px] text-slate-400">
                  Exact 8-digit Companies House number &amp; UK Gazette winding-up notice
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-white">
                  HK Archon Holdings Ltd succeeded UK entity
                </td>
                <td className="py-3 pr-4 font-mono">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    NO_PUBLIC_LINK
                  </span>
                </td>
                <td className="py-3 pr-4">
                  HK Archon Holdings Limited (BRN 80340183) was incorporated 7 May 2026 as a private company limited by shares. Same name alone does not prove common ownership or directors.
                </td>
                <td className="py-3 font-mono text-[11px] text-slate-400">
                  Paid HK Companies Registry NNC1 / NAR1 filings (compare director/shareholder names)
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-white">
                  Cayman trust relocated into Hong Kong
                </td>
                <td className="py-3 pr-4 font-mono">
                  <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                    CLOSED_WALL
                  </span>
                </td>
                <td className="py-3 pr-4">
                  Private trust deeds and beneficiary registers in both Cayman Islands (BOTA 2023) and Hong Kong are non-public. Zero public record links a Cayman trust to BRN 80340183 or Arkion Trustees SA.
                </td>
                <td className="py-3 font-mono text-[11px] text-slate-400">
                  Court-ordered discovery, trustee letter, or verified deed of retirement/appointment
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
