/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Network, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  Layers, 
  ArrowRight, 
  Scale, 
  Calculator,
  RefreshCw
} from 'lucide-react';
import { INITIAL_ENTITIES, INITIAL_EDGES } from '../data/caseStudyData';

interface ControlLoopAnalyzerProps {
  onNavigateToGraph?: () => void;
}

export const ControlLoopAnalyzer: React.FC<ControlLoopAnalyzerProps> = ({ onNavigateToGraph }) => {
  const [activeAnalysis, setActiveAnalysis] = useState<'trust_loop' | 'multihop_bods' | 'nominee_cycle'>('multihop_bods');

  // BODS Multi-hop chain calculation
  // Hop 1: Kavinath Ganeshan -> Pacific Horizon Trust (100% control via Settlor/Protector)
  // Hop 2: Pacific Horizon Trust -> Apex Meridian Capital (100% equity)
  // Hop 3: Apex Meridian Capital -> Crestline Ventures (60% FDI equity)
  const hop1 = 100;
  const hop2 = 100;
  const [hop3, setHop3] = useState(60);

  const effectiveIndirectInterest = (hop1 * hop2 * hop3) / 10000;

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-red-500/10 text-red-400">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Control & Trust-Loop Analytical Engine (Layer 5)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Computes effective multi-hop beneficial ownership percentages (BODS v0.4), uncovers nominee cycles, and detects self-settled alter-ego trust collapse.
              </p>
            </div>
          </div>

          {/* Sub-tab Switcher */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setActiveAnalysis('multihop_bods')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeAnalysis === 'multihop_bods'
                  ? 'bg-slate-800 text-amber-300 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Multi-Hop BODS Calculation
            </button>
            <button
              onClick={() => setActiveAnalysis('trust_loop')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeAnalysis === 'trust_loop'
                  ? 'bg-slate-800 text-red-300 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Self-Settled Trust Collapse
            </button>
            <button
              onClick={() => setActiveAnalysis('nominee_cycle')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeAnalysis === 'nominee_cycle'
                  ? 'bg-slate-800 text-blue-300 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Nominee Bare Title
            </button>
          </div>
        </div>
      </div>

      {/* View 1: Multi-Hop BODS Control Calculation */}
      {activeAnalysis === 'multihop_bods' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-amber-400" />
                <span>Multi-Hop Indirect Beneficial Ownership Traversal</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Applying BODS v0.4 compound control multiplication down the cross-border chain (Cayman trust → Cayman operating entity → Malaysian commercial entity).
              </p>
            </div>

            {/* Visual Step-by-Step Chain */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              
              {/* Node 1 */}
              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase block">Natural Person</span>
                <div className="text-xs font-bold text-white">Kavinath Ganeshan</div>
                <div className="text-[11px] font-mono text-amber-400">Settlor / Protector</div>
                <div className="text-[10px] text-slate-400 mt-2 pt-1 border-t border-slate-900">
                  Holds 100% revocable power
                </div>
              </div>

              {/* Hop 1 Edge */}
              <div className="hidden md:flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-mono text-amber-300">100% Control</span>
                <ArrowRight className="w-5 h-5 text-slate-600 my-1" />
                <span className="text-[9px] font-mono text-slate-500">Trustee Mandate</span>
              </div>

              {/* Node 2 */}
              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase block">Cayman Holding</span>
                <div className="text-xs font-bold text-white">Apex Meridian Capital</div>
                <div className="text-[11px] font-mono text-blue-400">100% Trust Owned</div>
                <div className="text-[10px] text-slate-400 mt-2 pt-1 border-t border-slate-900">
                  CR-329841 (CORIS Reg)
                </div>
              </div>

              {/* Hop 2 Edge */}
              <div className="hidden md:flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-mono text-amber-300">{hop3}% Equity</span>
                <ArrowRight className="w-5 h-5 text-slate-600 my-1" />
                <span className="text-[9px] font-mono text-slate-500">Foreign Direct Invest</span>
              </div>

            </div>

            {/* Final Target Result */}
            <div className="bg-slate-950 border border-amber-800/40 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Target Operating Entity: Crestline Ventures Sdn Bhd (Malaysia)
                </span>
                <div className="text-sm font-semibold text-white">
                  Compound Indirect Beneficial Control Formula:
                </div>
                <div className="text-xs font-mono text-amber-300">
                  100% (Trust Power) × 100% (Holding) × {hop3}% (FDI Shares) = <strong className="text-base text-amber-400">{effectiveIndirectInterest.toFixed(1)}% Effective Control</strong>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs font-mono text-slate-500 block">BODS Threshold (≥25%)</span>
                <span className="text-xs font-mono font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                  SUBSTANTIAL BENEFICIAL OWNER
                </span>
              </div>
            </div>

            {/* Interactive Percentage Slider */}
            <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Test Stress-Test FDI Shareholding Percentage:</span>
                <span className="text-amber-400 font-bold">{hop3}%</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={hop3}
                onChange={(e) => setHop3(parseInt(e.target.value, 10))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>5% (Passive minority)</span>
                <span>25% (Swiss/MY Statutory UBO Threshold)</span>
                <span>50% (Legal Controlling Interest)</span>
                <span>100% (Wholly Owned)</span>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* View 2: Self-Settled Trust Collapse Doctrine */}
      {activeAnalysis === 'trust_loop' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <h3 className="text-sm font-semibold text-white">
                  Self-Settled Alter-Ego Trust Collapse (The Pacific Horizon Trust)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Forensic application of common law trust doctrine (*Pugachev* & *Webb v Webb*) and Swiss PILA Art. 149a.
              </p>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded bg-red-950 text-red-300 border border-red-800">
              SHAM / ALTER-EGO FLAG
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="p-4 rounded bg-slate-950 border border-red-800/40 space-y-2">
              <span className="text-xs font-mono text-red-400 font-bold uppercase">Role 1: Settlor</span>
              <div className="text-sm font-semibold text-white">Kavinath Ganeshan</div>
              <p className="text-xs text-slate-400">
                Purportedly transferred assets into trust while retaining absolute revocation powers.
              </p>
            </div>

            <div className="p-4 rounded bg-slate-950 border border-red-800/40 space-y-2">
              <span className="text-xs font-mono text-red-400 font-bold uppercase">Role 2: Protector</span>
              <div className="text-sm font-semibold text-white">Kavinath Ganeshan</div>
              <p className="text-xs text-slate-400">
                Vested with veto power over trustee decisions, power to remove trustee without cause, and power to appoint successor.
              </p>
            </div>

            <div className="p-4 rounded bg-slate-950 border border-red-800/40 space-y-2">
              <span className="text-xs font-mono text-red-400 font-bold uppercase">Role 3: Sole Beneficiary</span>
              <div className="text-sm font-semibold text-white">Kavinath Ganeshan</div>
              <p className="text-xs text-slate-400">
                100% entitled to capital and income distributions at his sole discretion.
              </p>
            </div>

          </div>

          <div className="bg-red-950/20 border border-red-800/40 rounded p-4 text-xs text-slate-300 leading-relaxed space-y-2">
            <span className="font-semibold text-red-300 font-mono block">Judicial Defensibility Finding:</span>
            <p>
              Under the Hague Trust Convention (ratified by Switzerland in SR 0.221.371) and Swiss Federal Supreme Court jurisprudence (ATF 135 III 614), when a settlor retains complete dominion and beneficial enjoyment over trust property, the trust lacks irreducible core fiduciary duties.
            </p>
            <p className="text-amber-300 font-mono">
              Litigation Strategy: Enforcement counsel can apply to pierce the trust veil and treat trust assets as direct personal property of the settlor subject to attachment and execution orders.
            </p>
          </div>
        </div>
      )}

      {/* View 3: Nominee Bare Title Loophole */}
      {activeAnalysis === 'nominee_cycle' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-400" />
              <span>Nominee Bare Legal Title vs. Underlying Beneficial Owner</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Analyzing the 40% equity block held by RHB Nominees (Tempatan) Sdn Bhd in Crestline Ventures.
            </p>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded p-4 text-xs text-slate-300 space-y-3">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Registered Shareholder:</span>
              <span className="font-mono text-white font-semibold">RHB Nominees (Tempatan) Sdn Bhd</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Holding Size:</span>
              <span className="font-mono text-amber-300">1,000,000 Ordinary Shares (40.0%)</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Legal Capacity:</span>
              <span className="font-mono text-blue-300">Bare Legal Custodian (No beneficial ownership)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Statutory Remedy:</span>
              <span className="font-mono text-emerald-400 font-semibold">Companies Act 2016 Section 56 Notice</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            In Malaysia, institutional nominee companies do not own beneficial interests in the securities they register. Section 56(1) of the Companies Act 2016 empowers a company or its liquidator to compel nominee companies to disclose the identity and details of the natural persons for whom they hold the shares within 14 days.
          </p>
        </div>
      )}

    </div>
  );
};
