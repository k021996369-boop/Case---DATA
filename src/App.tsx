/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Header, ActiveTab } from './components/Header';
import { Stage0Gate } from './components/Stage0Gate';
import { EntityGraphCanvas } from './components/EntityGraphCanvas';
import { MutationTimeline } from './components/MutationTimeline';
import { ForensicValidatorWorkbench } from './components/ForensicValidatorWorkbench';
import { CashflowReconciliation } from './components/CashflowReconciliation';
import { DocumentVault } from './components/DocumentVault';
import { LegalAccessMatrixView } from './components/LegalAccessMatrixView';
import { CourtAuditExporter } from './components/CourtAuditExporter';
import { ControlLoopAnalyzer } from './components/ControlLoopAnalyzer';
import { LegalTaskTicketsView } from './components/LegalTaskTicketsView';
import { AuditGovernanceLog } from './components/AuditGovernanceLog';
import { SourceOfFundsTracingView } from './components/SourceOfFundsTracingView';
import { OpenSanctionsScreeningView } from './components/OpenSanctionsScreeningView';
import { MinisterialLineageDossierView } from './components/MinisterialLineageDossierView';
import { CrossBorderTraceView } from './components/CrossBorderTraceView';
import { GoogleTasksSyncView } from './components/GoogleTasksSyncView';
import { DriveResearchHub } from './components/DriveResearchHub';
import { InvestigationWalkthroughView } from './components/InvestigationWalkthroughView';
import { NricGazetteVerificationPanel } from './components/NricGazetteVerificationPanel';
import { ReverseDiscoveryView } from './components/ReverseDiscoveryView';
import { CourtSearchEvidenceView } from './components/CourtSearchEvidenceView';
import { INITIAL_ENTITIES, INITIAL_EDGES } from './data/caseStudyData';
import { InvestigatorRole } from './types/forensic';
import { 
  ShieldAlert, 
  Search, 
  Network, 
  Coins, 
  FileCheck2, 
  FolderLock, 
  Scale, 
  Clock,
  ArrowRight,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('discovery');
  const [currentRole, setCurrentRole] = useState<InvestigatorRole>('LEAD_INVESTIGATOR');
  const [entities] = useState(INITIAL_ENTITIES);
  const [edges] = useState(INITIAL_EDGES);

  // Computed summary metrics
  const unverifiedCount = entities.filter(e => e.evidenceTier === 'T4_UNCORROBORATED').length;
  const verifiedCount = entities.filter(e => e.evidenceTier === 'T1_OFFICIAL_REGISTRY').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-x-hidden">
      
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReport={() => setActiveTab('report')}
      />

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 min-w-0">
        
        {/* Executive Case Summary Ribbon (Always visible unless in Print/Report mode) */}
        {activeTab !== 'report' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-slate-500 uppercase tracking-wider text-[10px]">Matter:</span>
              <span className="font-semibold text-white break-words">Archon Holdings SA (Geneva) — Case #FORENSIC-CH-2026</span>
              <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 font-bold text-[10px] sm:text-xs">
                STAGE 0: UNVERIFIED GENEVA SA
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-bold tabular-nums">{verifiedCount}</span>
                <span>T1 Official</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-red-400 font-bold tabular-nums">{unverifiedCount}</span>
                <span>T4 Uncorroborated</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-amber-400 font-bold tabular-nums">$12.75M</span>
                <span>Asset Gap</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-indigo-300">
                <span className="text-slate-600">|</span>
                <span>Role: {currentRole.replace(/_/g, ' ')}</span>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Tab Views */}
        {activeTab === 'discovery' && (
          <ReverseDiscoveryView
            onOpenCourtSearch={() => setActiveTab('court_search')}
            onOpenNricVerify={() => setActiveTab('nric_verify')}
            onOpenVault={() => setActiveTab('vault')}
          />
        )}

        {activeTab === 'court_search' && (
          <CourtSearchEvidenceView />
        )}

        {activeTab === 'stage0' && (
          <Stage0Gate
            onNavigateToGraph={() => setActiveTab('graph')}
            onNavigateToValidator={() => setActiveTab('validator')}
          />
        )}

        {activeTab === 'nric_verify' && (
          <NricGazetteVerificationPanel />
        )}

        {activeTab === 'graph' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Multi-Hop Cross-Border Ownership & Money Graph (Layer 4 & 5)
                </h2>
                <p className="text-xs text-slate-400">
                  FollowTheMoney & BODS v0.4 ownership edges color-coded by Evidence Tier (T1 Green, T2 Blue, T3 Amber, T4 Red).
                </p>
              </div>
            </div>
            <EntityGraphCanvas
              entities={entities}
              edges={edges}
            />
          </div>
        )}

        {activeTab === 'trace' && (
          <CrossBorderTraceView />
        )}

        {activeTab === 'control' && (
          <ControlLoopAnalyzer
            onNavigateToGraph={() => setActiveTab('graph')}
          />
        )}

        {activeTab === 'sof' && (
          <SourceOfFundsTracingView />
        )}

        {activeTab === 'sanctions' && (
          <OpenSanctionsScreeningView />
        )}

        {activeTab === 'lineage' && (
          <MinisterialLineageDossierView />
        )}

        {activeTab === 'timeline' && (
          <MutationTimeline />
        )}

        {activeTab === 'validator' && (
          <ForensicValidatorWorkbench />
        )}

        {activeTab === 'reconciliation' && (
          <CashflowReconciliation />
        )}

        {activeTab === 'vault' && (
          <DocumentVault />
        )}

        {activeTab === 'tickets' && (
          <LegalTaskTicketsView />
        )}

        {activeTab === 'tasks' && (
          <GoogleTasksSyncView />
        )}

        {activeTab === 'drive' && (
          <DriveResearchHub />
        )}

        {activeTab === 'matrix' && (
          <LegalAccessMatrixView />
        )}

        {activeTab === 'governance' && (
          <AuditGovernanceLog
            currentRole={currentRole}
            onRoleChange={setCurrentRole}
          />
        )}

        {activeTab === 'walkthrough' && (
          <InvestigationWalkthroughView
            onOpenReport={() => setActiveTab('report')}
            onOpenStage0={() => setActiveTab('stage0')}
            onOpenLineage={() => setActiveTab('lineage')}
            onOpenVault={() => setActiveTab('vault')}
          />
        )}

        {activeTab === 'report' && (
          <CourtAuditExporter
            onBack={() => setActiveTab('stage0')}
            onOpenWalkthrough={() => setActiveTab('walkthrough')}
            onOpenVault={() => setActiveTab('vault')}
          />
        )}

      </main>

      {/* Institutional Legal Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            Archon Forensic Intelligence Platform · Grounded in Swiss Federal Law (SR 955.3 TLPA & SR 431.03 UIDA)
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Deterministic Validators Active</span>
            <span>·</span>
            <span>Chain of Custody SHA-256</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
