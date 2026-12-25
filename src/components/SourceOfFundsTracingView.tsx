/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { INITIAL_SOURCE_OF_FUNDS } from '../data/caseStudyData';
import { SourceOfFundsOrigin, EvidenceTier } from '../types/forensic';
import { 
  Coins, 
  ArrowRight, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  ShieldAlert, 
  HelpCircle, 
  Landmark,
  FileCheck2,
  DollarSign
} from 'lucide-react';

export const SourceOfFundsTracingView: React.FC = () => {
  const [sources, setSources] = useState<SourceOfFundsOrigin[]>(INITIAL_SOURCE_OF_FUNDS);
  const [selectedSource, setSelectedSource] = useState<SourceOfFundsOrigin>(INITIAL_SOURCE_OF_FUNDS[0]);
  const [tierFilter, setTierFilter] = useState<'ALL' | EvidenceTier>('ALL');

  const filteredSources = sources.filter(s => {
    if (tierFilter !== 'ALL' && s.corroborationTier !== tierFilter) return false;
    return true;
  });

  const totalDeclaredUsd = 12750000 + 1450000 + 4800000;
  const totalVerifiedUsd = 1450000;
  const totalDiscrepantGap = totalDeclaredUsd - totalVerifiedUsd;

  const getStatusBadge = (status: SourceOfFundsOrigin['probativeStatus']) => {
    switch (status) {
      case 'VERIFIED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            VERIFIED FLOW
          </span>
        );
      case 'DISCREPANT':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            ENCUMBERED / LITIGATION
          </span>
        );
      case 'QUARANTINED_UNPROVEN':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 font-bold">
            <XCircle className="w-3 h-3 text-red-400" />
            UNPROVEN PHANTOM CLAIM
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
            <div className="p-2 rounded bg-amber-500/10 text-amber-400">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Source of Funds (SOF) & Origin of Wealth Forensic Tracing
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Reconstructs the cross-border chain of custody from claimed Geneva fiduciary origins to Cayman holding conduits and Malaysian recipient entities.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-xs font-mono">
            {(['ALL', 'T1_OFFICIAL_REGISTRY', 'T2_THIRD_PARTY_PRIMARY', 'T4_UNCORROBORATED'] as const).map(tier => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  tierFilter === tier ? 'bg-slate-800 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tier === 'ALL' ? 'ALL' : tier.substring(0, 2)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* High-Level SOF Ledger KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="p-4 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
          <span className="text-[11px] text-slate-400 uppercase block">Total Asserted SOF (Dossiers)</span>
          <div className="text-xl font-bold text-white tabular-nums">
            $19,000,000 USD
          </div>
          <span className="text-[10px] text-slate-500 font-sans block">
            Includes uncorroborated Form A claims + Malaysian commercial accounts.
          </span>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/90 border border-blue-800/40 space-y-1">
          <span className="text-[11px] text-blue-400 uppercase block">Corroborated Bank Inflow (T2)</span>
          <div className="text-xl font-bold text-blue-300 tabular-nums">
            $1,450,000 USD
          </div>
          <span className="text-[10px] text-slate-500 font-sans block">
            Authenticated via SWIFT MT103 from Cayman to RHB Bank Malaysia.
          </span>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/90 border border-red-800/40 space-y-1">
          <span className="text-[11px] text-red-400 uppercase block">Unsubstantiated Phantom Gap</span>
          <div className="text-xl font-bold text-red-400 tabular-nums">
            $12,750,000 USD
          </div>
          <span className="text-[10px] text-slate-500 font-sans block">
            Claimed Swiss fiduciary loan lacking bank statements or valid IBAN.
          </span>
        </div>
      </div>

      {/* Grid: SOF List & Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: SOF Entries */}
        <div className="lg:col-span-1 space-y-3">
          <div className="text-xs font-mono text-slate-400 uppercase tracking-wider px-1">
            Audited Source of Funds Traces ({filteredSources.length}):
          </div>

          <div className="space-y-2">
            {filteredSources.map(sof => {
              const isSelected = selectedSource.id === sof.id;

              return (
                <div
                  key={sof.id}
                  onClick={() => setSelectedSource(sof)}
                  className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-slate-800/80 border-amber-500/50 shadow-md ring-1 ring-amber-500/20' 
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-bold">
                      {sof.fundType}
                    </span>
                    {getStatusBadge(sof.probativeStatus)}
                  </div>

                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {sof.entityName}
                  </h4>

                  <div className="flex items-center justify-between text-xs font-mono mt-2 pt-1 border-t border-slate-800/60">
                    <span className="text-slate-400">Claimed:</span>
                    <span className="text-amber-300 font-bold tabular-nums">
                      {sof.currency} {sof.declaredAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Selected SOF Flow Path & Red Flag Audit */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                  Ref: {selectedSource.sourceDocumentRef}
                </span>
                <span className="text-xs font-mono text-amber-400">
                  Tier: {selectedSource.corroborationTier}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1.5">
                {selectedSource.entityName} — {selectedSource.fundType}
              </h3>
            </div>
            {getStatusBadge(selectedSource.probativeStatus)}
          </div>

          {/* Amount Comparison Matrix */}
          <div className="grid grid-cols-2 gap-4 bg-slate-950 p-4 rounded-lg border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-slate-500 block uppercase text-[10px]">Asserted Nominal Amount:</span>
              <span className="text-base font-bold text-white tabular-nums">
                {selectedSource.currency} {selectedSource.declaredAmount.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase text-[10px]">Verified Bank Settlement:</span>
              <span className={`text-base font-bold tabular-nums ${
                selectedSource.verifiedAmount > 0 ? 'text-blue-400' : 'text-red-400'
              }`}>
                {selectedSource.currency} {selectedSource.verifiedAmount.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Declared Origin Narrative */}
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase font-semibold">
              Declared Origin of Wealth Narrative:
            </span>
            <p className="text-xs text-slate-300 bg-slate-950 p-3.5 rounded border border-slate-800 leading-relaxed font-sans">
              "{selectedSource.declaredOrigin}"
            </p>
          </div>

          {/* Multi-Hop Cashflow Propagation Path */}
          <div className="space-y-2">
            <span className="text-xs font-mono text-slate-400 uppercase font-semibold block">
              Documented Money-Flow Transmission Path:
            </span>
            <div className="space-y-2 bg-slate-950 p-4 rounded border border-slate-800">
              {selectedSource.flowPath.map((step, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs font-mono">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-slate-200">{step}</span>
                  {idx < selectedSource.flowPath.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600 shrink-0 ml-auto" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Forensic Red Flags */}
          <div className="space-y-2">
            <span className="text-xs font-mono text-red-400 uppercase font-semibold block">
              Forensic Source-of-Funds Red Flags ({selectedSource.redFlags.length}):
            </span>
            <div className="space-y-1.5">
              {selectedSource.redFlags.map((flag, i) => (
                <div key={i} className="p-2.5 rounded bg-red-950/20 border border-red-900/40 text-xs text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
