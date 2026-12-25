/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { INITIAL_DOCUMENTS, INITIAL_EXTRACTED_CLAIMS } from '../data/caseStudyData';
import { EvidenceDocument, EvidenceTier, ExtractedClaimCandidate } from '../types/forensic';
import { 
  FolderLock, 
  Upload, 
  FileCheck2, 
  AlertTriangle, 
  Copy, 
  Check, 
  ShieldAlert, 
  Lock, 
  FileText,
  Search,
  ScanLine,
  ArrowRight,
  ShieldCheck,
  XCircle,
  PlusCircle,
  CheckCircle2,
  Download
} from 'lucide-react';
import { exportEvidenceArchivePdf } from '../services/pdfExporter';
import { EvidenceArchivePanel } from './EvidenceArchivePanel';

export const DocumentVault: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'vault' | 'cloud_archive' | 'ocr_pipeline'>('vault');
  const [documents, setDocuments] = useState<EvidenceDocument[]>(INITIAL_DOCUMENTS);
  const [selectedDoc, setSelectedDoc] = useState<EvidenceDocument | null>(INITIAL_DOCUMENTS[0]);
  const [claims, setClaims] = useState<ExtractedClaimCandidate[]>(INITIAL_EXTRACTED_CLAIMS);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Live text hasher state
  const [inputTextToHash, setInputTextToHash] = useState('');
  const [computedHash, setComputedHash] = useState<string | null>(null);
  const [isHashing, setIsHashing] = useState(false);

  // Compute live SHA-256 using browser crypto.subtle
  const handleComputeHash = async () => {
    if (!inputTextToHash.trim()) return;
    setIsHashing(true);
    try {
      const msgUint8 = new TextEncoder().encode(inputTextToHash);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setComputedHash(hashHex);
    } catch {
      setComputedHash('Hashing error');
    } finally {
      setIsHashing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(text);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const getTierColor = (tier: EvidenceTier) => {
    switch (tier) {
      case 'T1_OFFICIAL_REGISTRY': return '#10b981';
      case 'T2_THIRD_PARTY_PRIMARY': return '#3b82f6';
      case 'T3_SECONDARY_OPEN_SOURCE': return '#f59e0b';
      case 'T4_UNCORROBORATED': return '#ef4444';
    }
  };

  const handlePromoteClaim = (claimId: string) => {
    setClaims(prev => prev.map(c => c.id === claimId ? { ...c, promotedToGraph: true } : c));
  };

  const handleQuarantineClaim = (claimId: string) => {
    setClaims(prev => prev.map(c => c.id === claimId ? { ...c, promotedToGraph: false, gateStatus: 'CHECKSUM_FAIL' } : c));
  };

  // Simulate OCR intake of a new document
  const handleSimulateOcr = (template: 'geneva_rc' | 'bank_form_a') => {
    if (template === 'geneva_rc') {
      const newClaim: ExtractedClaimCandidate = {
        id: `claim-${Date.now()}`,
        documentId: 'doc:geneva-certified-pdf',
        claimType: 'OWNERSHIP',
        sourceEntityName: 'Registre du Commerce de Genève',
        targetEntityName: 'Archon Holdings SA',
        rawTextSnippet: 'Attestation négative: Aucune inscription au nom de Archon Holdings SA n\'a été enregistrée au registre cantonal.',
        extractedValues: {
          executionDate: '2026-12-20',
          governingStatute: 'Swiss ORC Art. 11'
        },
        validationErrors: [],
        gateStatus: 'PASSED',
        promotedToGraph: true,
        proposedTier: 'T1_OFFICIAL_REGISTRY'
      };
      setClaims(prev => [newClaim, ...prev]);
    } else {
      const newClaim: ExtractedClaimCandidate = {
        id: `claim-${Date.now()}`,
        documentId: 'doc:unverified-email-pdf',
        claimType: 'PAYMENT',
        sourceEntityName: 'Archon Holdings SA',
        targetEntityName: 'Kavinath Ganeshan',
        rawTextSnippet: 'Purported advisory commission disbursement of EUR 3,500,000 without corresponding MT103 confirmation.',
        extractedValues: {
          amount: 3500000,
          currency: 'EUR',
          executionDate: '2019-06-15'
        },
        validationErrors: ['CHECKSUM_FAIL: Missing SWIFT field 20 transaction reference'],
        gateStatus: 'CHECKSUM_FAIL',
        promotedToGraph: false,
        proposedTier: 'T4_UNCORROBORATED'
      };
      setClaims(prev => [newClaim, ...prev]);
    }
    setActiveSubTab('ocr_pipeline');
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-purple-500/10 text-purple-400">
              <FolderLock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Evidence Vault & OCR Extraction Pipeline (Layer 1 & 4)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Immutable evidentiary repository with SHA-256 cryptographic hashing and human-in-the-loop claim promotion gates.
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setActiveSubTab('vault')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeSubTab === 'vault'
                  ? 'bg-slate-800 text-purple-300 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sealed Dossier Vault ({documents.length})
            </button>
            <button
              onClick={() => setActiveSubTab('cloud_archive')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeSubTab === 'cloud_archive'
                  ? 'bg-slate-800 text-emerald-300 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cloud Webpage Archive
            </button>
            <button
              onClick={() => setActiveSubTab('ocr_pipeline')}
              className={`px-3 py-1.5 rounded transition-colors ${
                activeSubTab === 'ocr_pipeline'
                  ? 'bg-slate-800 text-amber-300 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              OCR Claim Promotion Queue ({claims.length})
            </button>
          </div>
        </div>
      </div>

      {/* Sub-View 1: Sealed Dossier Vault */}
      {activeSubTab === 'vault' && (
        <div className="space-y-6">
          {/* Live In-Browser SHA-256 Chain-of-Custody Hasher */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  Deterministic In-Browser SHA-256 Hasher
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">Web Crypto API</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={inputTextToHash}
                onChange={(e) => setInputTextToHash(e.target.value)}
                placeholder="Paste raw text, SWIFT MT103 snippet, or contract excerpt to seal with SHA-256..."
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded px-3.5 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <button
                onClick={handleComputeHash}
                disabled={isHashing}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-medium border border-slate-700 transition-colors whitespace-nowrap"
              >
                {isHashing ? 'Computing...' : 'Generate SHA-256 Digest'}
              </button>
            </div>

            {computedHash && (
              <div className="p-3 bg-slate-950 rounded border border-slate-800 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="text-slate-500">Digest:</span>
                  <span className="text-amber-300 truncate select-all">{computedHash}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(computedHash)}
                  className="text-slate-400 hover:text-white ml-2 shrink-0"
                  title="Copy Hash"
                >
                  {copiedHash === computedHash ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>

          {/* Documents Grid & Inspector Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Cols: Ingested Dossier Table */}
            <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Ingested Evidence Dossiers
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  Chain of Custody Active
                </span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {documents.map((doc) => {
                  const isSelected = selectedDoc?.id === doc.id;
                  const isFlagged = doc.analystReviewStatus === 'FLAGGED_FOR_FABRICATION';

                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc)}
                      className={`p-4 cursor-pointer transition-colors ${
                        isSelected ? 'bg-slate-800/60' : 'hover:bg-slate-800/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                              {doc.jurisdiction}
                            </span>
                            <h4 className="text-sm font-semibold text-white">
                              {doc.title}
                            </h4>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                            <span>Type: {doc.documentType}</span>
                            <span>·</span>
                            <span>Ingested: {doc.ingestionDate.split(' ')[0]}</span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span 
                            className="text-[10px] font-mono px-2 py-0.5 rounded border font-semibold"
                            style={{
                              color: getTierColor(doc.evidenceTier),
                              borderColor: getTierColor(doc.evidenceTier) + '50',
                              backgroundColor: getTierColor(doc.evidenceTier) + '15'
                            }}
                          >
                            {doc.evidenceTier.substring(0, 2)}
                          </span>
                          <span className={`text-[10px] font-mono ${
                            isFlagged ? 'text-red-400' : 'text-emerald-400'
                          }`}>
                            {isFlagged ? 'FLAGGED FABRICATION' : 'APPROVED'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs font-mono text-slate-500 pt-1 border-t border-slate-800/40">
                        <span className="truncate max-w-[320px]">
                          SHA-256: {doc.chainOfCustodySha256}
                        </span>
                        <span className="text-slate-400">
                          {doc.extractedClaimsCount} Claims
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Col: Active Document Detail Inspector */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
              {selectedDoc ? (
                <div className="space-y-4">
                  <div>
                    <span className="text-xs font-mono text-slate-400 uppercase">
                      Dossier Inspector · {selectedDoc.jurisdiction}
                    </span>
                    <h3 className="text-sm font-bold text-white mt-1">
                      {selectedDoc.title}
                    </h3>
                    <button
                      onClick={() => exportEvidenceArchivePdf(selectedDoc)}
                      className="mt-2.5 w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-mono font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save Evidence Snapshot as PDF</span>
                    </button>
                  </div>

                  {/* Legal Access Ceiling Tag */}
                  <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-1 text-xs">
                    <span className="text-slate-500 font-mono block">Legal Access Classification:</span>
                    <span className={`font-mono font-semibold ${
                      selectedDoc.legalAccessTier === 'CLOSED_STATUTORY_WALL' 
                        ? 'text-red-400' 
                        : selectedDoc.legalAccessTier === 'REGULATED_LEGITIMATE_INTEREST'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}>
                      {selectedDoc.legalAccessTier}
                    </span>
                  </div>

                  {/* SHA-256 Hash Display */}
                  <div className="p-3 rounded bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-slate-500">Immutable SHA-256:</span>
                      <button
                        onClick={() => copyToClipboard(selectedDoc.chainOfCustodySha256)}
                        className="text-xs text-amber-400 hover:text-amber-300 font-mono flex items-center gap-1"
                      >
                        {copiedHash === selectedDoc.chainOfCustodySha256 ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>Copy</span>
                      </button>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 break-all bg-slate-900 p-2 rounded border border-slate-800">
                      {selectedDoc.chainOfCustodySha256}
                    </div>
                  </div>

                  {/* Validation Flags */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-mono text-slate-400 font-semibold uppercase">
                      Validation Engine Flags:
                    </span>
                    <div className="space-y-1">
                      {selectedDoc.validationFlags.map((flag, idx) => (
                        <div key={idx} className="p-2 bg-slate-950 border border-slate-800 rounded text-xs text-slate-300 font-mono">
                          {flag}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Analyst Field Notes */}
                  <div className="space-y-1">
                    <span className="text-xs font-mono text-slate-400 font-semibold uppercase">
                      Analyst Assessment:
                    </span>
                    <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded border border-slate-800 leading-relaxed font-sans">
                      {selectedDoc.notes}
                    </p>
                  </div>

                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 text-xs font-mono">
                  Select an evidence file from the ledger to view provenance metadata.
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Sub-View 2: Persistent Cloud Webpage Archive & PDF Metadata */}
      {activeSubTab === 'cloud_archive' && (
        <EvidenceArchivePanel />
      )}

      {/* Sub-View 3: Structured OCR & Claim Promotion Queue */}
      {activeSubTab === 'ocr_pipeline' && (
        <div className="space-y-5">
          {/* Action Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-amber-400" />
                <span>Structured OCR Extraction & Promotion Gate</span>
              </h3>
              <p className="text-xs text-slate-400">
                Extracted claims must pass the Deterministic Validator Gate and human analyst sign-off before promotion to graph edges.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleSimulateOcr('geneva_rc')}
                className="px-3 py-1.5 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition-colors whitespace-nowrap"
              >
                + OCR Geneva RC Extract
              </button>
              <button
                onClick={() => handleSimulateOcr('bank_form_a')}
                className="px-3 py-1.5 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition-colors whitespace-nowrap"
              >
                + OCR Uncorroborated Claim
              </button>
            </div>
          </div>

          {/* Claims Queue Cards */}
          <div className="space-y-3">
            {claims.map((claim) => {
              const isPassed = claim.gateStatus === 'PASSED';
              const isPromoted = claim.promotedToGraph;

              return (
                <div
                  key={claim.id}
                  className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-bold">
                          {claim.claimType}
                        </span>
                        <h4 className="text-sm font-semibold text-white">
                          {claim.sourceEntityName} → {claim.targetEntityName}
                        </h4>
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        Document Source: {claim.documentId}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-mono px-2 py-0.5 rounded font-bold ${
                        isPassed
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-red-950 text-red-300 border border-red-800'
                      }`}>
                        GATE: {claim.gateStatus}
                      </span>
                      <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                        isPromoted
                          ? 'bg-blue-950 text-blue-300 border border-blue-800'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}>
                        {isPromoted ? 'PROMOTED TO GRAPH' : 'QUARANTINED (T4)'}
                      </span>
                    </div>
                  </div>

                  {/* Raw OCR Snippet */}
                  <div className="p-3 rounded bg-slate-950 border border-slate-800 text-xs text-slate-300 font-mono leading-relaxed">
                    <span className="text-slate-500 block text-[10px] uppercase font-sans mb-1">Raw Document OCR Snippet:</span>
                    "{claim.rawTextSnippet}"
                  </div>

                  {/* Extracted Values & Validation Flags */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5 bg-slate-950/60 p-3 rounded border border-slate-800/80 font-mono">
                      <span className="text-slate-500 text-[10px] uppercase font-sans block">Parsed Fields:</span>
                      {claim.extractedValues.sharePercentage !== undefined && (
                        <div>Share: <span className="text-amber-300">{claim.extractedValues.sharePercentage}%</span></div>
                      )}
                      {claim.extractedValues.amount !== undefined && (
                        <div>Amount: <span className="text-white">{claim.extractedValues.currency} {claim.extractedValues.amount.toLocaleString()}</span></div>
                      )}
                      {claim.extractedValues.claimedIban && (
                        <div>IBAN: <span className="text-red-400">{claim.extractedValues.claimedIban}</span></div>
                      )}
                      {claim.extractedValues.executionDate && (
                        <div>Execution Date: <span className="text-slate-300">{claim.extractedValues.executionDate}</span></div>
                      )}
                    </div>

                    <div className="space-y-1.5 bg-slate-950/60 p-3 rounded border border-slate-800/80 font-mono">
                      <span className="text-slate-500 text-[10px] uppercase font-sans block">Validation Gate Diagnosis:</span>
                      {claim.validationErrors.length > 0 ? (
                        <div className="space-y-1 text-red-300">
                          {claim.validationErrors.map((err, i) => (
                            <div key={i}>• {err}</div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>All deterministic checksums and syntax rules passed.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Analyst Promotion Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                    <button
                      onClick={() => handleQuarantineClaim(claim.id)}
                      className="px-3 py-1.5 text-xs font-mono text-red-400 hover:bg-red-950/40 rounded border border-red-800/50 transition-colors"
                    >
                      Quarantine as Fabricated
                    </button>
                    <button
                      onClick={() => handlePromoteClaim(claim.id)}
                      className={`px-3 py-1.5 text-xs font-mono rounded transition-colors ${
                        claim.promotedToGraph
                          ? 'bg-slate-800 text-slate-400 cursor-default'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm'
                      }`}
                      disabled={claim.promotedToGraph}
                    >
                      {claim.promotedToGraph ? 'Promoted to Active Graph' : 'Promote Claim to Graph'}
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
