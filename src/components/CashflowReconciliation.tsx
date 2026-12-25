/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Coins, 
  ArrowUpRight, 
  AlertTriangle, 
  ShieldCheck, 
  FileText, 
  Scale, 
  HelpCircle,
  ExternalLink
} from 'lucide-react';

export const CashflowReconciliation: React.FC = () => {
  const [currencyFilter, setCurrencyFilter] = useState<'USD' | 'ALL'>('ALL');

  // Ledger items
  const ledgerItems = [
    {
      id: 'tx-001',
      date: '2019-03-12',
      from: 'Apex Meridian Capital Ltd (Cayman)',
      to: 'Crestline Ventures Sdn Bhd (Malaysia)',
      amount: 1450000,
      currency: 'USD',
      tier: 'T2_THIRD_PARTY_PRIMARY',
      category: 'VERIFIED_BANK_FLOW',
      refDoc: 'SWIFT-MT103-RHB-99182',
      sha256: '88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589',
      notes: 'Direct telegraphic transfer into RHB Bank Islamic account. Field 20/32A authenticated.'
    },
    {
      id: 'tx-002',
      date: '2018-01-20',
      from: 'Archon Holdings SA (Geneva - Unverified)',
      to: 'The Pacific Horizon Trust (Cayman)',
      amount: 12750000,
      currency: 'USD',
      tier: 'T4_UNCORROBORATED',
      category: 'REPORTED_BALANCE',
      refDoc: 'CLAIMED-LOAN-AGMT-ARCHON',
      sha256: 'None (Uncorroborated forward)',
      notes: 'Purported loan agreement executed on Saturday. Zero corresponding Swiss or Cayman bank statements.'
    },
    {
      id: 'tx-003',
      date: '2023-08-14',
      from: 'Crestline Ventures Sdn Bhd (Malaysia)',
      to: 'High Court Preservation Custody',
      amount: 4800000,
      currency: 'USD',
      tier: 'T1_OFFICIAL_REGISTRY',
      category: 'ENCUMBERED_FUNDS',
      refDoc: 'WA-24NCC-412-ORDER',
      sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
      notes: 'Interim Mareva freezing order granted by Kuala Lumpur Commercial High Court.'
    },
    {
      id: 'tx-004',
      date: '1999-04-12',
      from: 'Arkion SA Founders',
      to: 'Arkion SA Share Capital Account',
      amount: 100000,
      currency: 'CHF',
      tier: 'T1_OFFICIAL_REGISTRY',
      category: 'DECLARED_CAPITAL',
      refDoc: 'SHAB-1999-0412-0081',
      sha256: '3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b',
      notes: 'Genuine statutory paid-in capital per Swiss Commercial Register incorporation gazette.'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-amber-500/10 text-amber-400">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Money-Structure & Cashflow Reconciliation Matrix (Layer 5)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Separating Declared Statutory Capital, Unverified Reported Balances, Authenticated Bank Flows, and Encumbered Funds to prevent asset double-counting.
            </p>
          </div>
        </div>
      </div>

      {/* 4-Tier Asset Separation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Declared Capital */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>DECLARED CAPITAL</span>
            <span className="text-emerald-400 font-bold">T1 Registry</span>
          </div>
          <div className="text-xl font-bold font-mono text-white tabular-nums">
            CHF 100,000
          </div>
          <p className="text-[11px] text-slate-400">
            Statutory capital of Arkion SA verified in Swiss commercial gazette. (Uncorroborated EUR 25M Archon claim rejected).
          </p>
        </div>

        {/* Card 2: Reported Balance (Unverified) */}
        <div className="bg-slate-900/90 border border-red-800/40 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-red-400">
            <span>REPORTED BALANCE</span>
            <span className="text-red-400 font-bold">T4 Unverified</span>
          </div>
          <div className="text-xl font-bold font-mono text-red-300 tabular-nums">
            USD 14,200,000
          </div>
          <p className="text-[11px] text-slate-400">
            Asserted in forwarded Form A dossier with invalid IBAN coordinates. Zero bank confirmation.
          </p>
        </div>

        {/* Card 3: Verified Bank Flow */}
        <div className="bg-slate-900/90 border border-blue-800/40 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-blue-400">
            <span>VERIFIED BANK FLOW</span>
            <span className="text-blue-400 font-bold">T2 Primary</span>
          </div>
          <div className="text-xl font-bold font-mono text-blue-200 tabular-nums">
            USD 1,450,000
          </div>
          <p className="text-[11px] text-slate-400">
            Authenticated via SWIFT MT103 confirmation from Apex Meridian to Crestline Ventures (RHB Bank).
          </p>
        </div>

        {/* Card 4: Encumbered Funds */}
        <div className="bg-slate-900/90 border border-amber-800/40 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-amber-400">
            <span>ENCUMBERED / FROZEN</span>
            <span className="text-amber-400 font-bold">T1 Injunction</span>
          </div>
          <div className="text-xl font-bold font-mono text-amber-300 tabular-nums">
            USD 4,800,000
          </div>
          <p className="text-[11px] text-slate-400">
            Subject to interim freezing injunction by Kuala Lumpur High Court in Suit WA-24NCC-412-08/2023.
          </p>
        </div>

      </div>

      {/* Discrepancy & Uncorroborated Asset Gap Banner */}
      <div className="bg-red-950/30 border border-red-800/50 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-semibold text-white">
                Reconciliation Gap: Unaccounted Phantom Dossier Claim
              </h3>
            </div>
            <p className="text-xs text-slate-300">
              Difference between Unverified Reported Balance ($14.2M) and Verified SWIFT Bank Inflow ($1.45M):
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs font-mono text-slate-400">Uncorroborated Gap</div>
            <div className="text-2xl font-bold font-mono text-red-400 tabular-nums">
              $12,750,000 USD
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Transaction & Flow Ledger */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Forensic Cashflow & Claims Ledger
          </h3>
          <span className="text-xs font-mono text-slate-400">
            {ledgerItems.length} Records Tracked
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Origin Entity</th>
                <th className="py-2.5 px-3">Destination Entity</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Evidence Tier</th>
                <th className="py-2.5 px-3">Source Ref / Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {ledgerItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 text-slate-400 whitespace-nowrap">{item.date}</td>
                  <td className="py-3 px-3 font-sans font-medium text-slate-200">{item.from}</td>
                  <td className="py-3 px-3 font-sans text-slate-300">{item.to}</td>
                  <td className="py-3 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                    {item.currency} {item.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      item.tier === 'T1_OFFICIAL_REGISTRY'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : item.tier === 'T2_THIRD_PARTY_PRIMARY'
                        ? 'bg-blue-950 text-blue-300 border border-blue-800'
                        : 'bg-red-950 text-red-300 border border-red-800'
                    }`}>
                      {item.tier.substring(0, 2)}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-[11px] text-slate-200">{item.refDoc}</div>
                    <div className="text-[9px] text-slate-500 truncate max-w-[140px]" title={item.sha256}>
                      {item.sha256}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
