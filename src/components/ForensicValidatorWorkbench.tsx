/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  validateIBAN, 
  validateSwissUID, 
  validateMalaysianSSM, 
  validateMalaysianNRIC, 
  validateExecutionDate, 
  checkNameDrift, 
  validateStatutoryCitation,
  checkTrustStructure
} from '../services/forensicValidators';
import { 
  FileCheck2, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Calculator, 
  Calendar, 
  FileText, 
  Fingerprint, 
  HelpCircle,
  ShieldAlert
} from 'lucide-react';

export const ForensicValidatorWorkbench: React.FC = () => {
  // Test Inputs State
  const [ibanInput, setIbanInput] = useState('CH9300767000USD000001');
  const [cheInput, setCheInput] = useState('CHE-108.628.918');
  const [ssmInput, setSsmInput] = useState('201801029384');
  const [nricInput, setNricInput] = useState('891014-14-5231');
  const [dateInput, setDateInput] = useState('2017-10-14');
  const [name1Input, setName1Input] = useState('Kavinath Ganeshan');
  const [name2Input, setName2Input] = useState('Kavinath Ganesam');
  const [statuteCitation, setStatuteCitation] = useState('AMLA Art. 9');
  const [statuteContext, setStatuteContext] = useState('Form A beneficial owner declaration');

  // Compute live validation outputs
  const ibanResult = validateIBAN(ibanInput);
  const cheResult = validateSwissUID(cheInput);
  const ssmResult = validateMalaysianSSM(ssmInput);
  const nricResult = validateMalaysianNRIC(nricInput);
  const dateResult = validateExecutionDate(dateInput);
  const driftResult = checkNameDrift(name1Input, name2Input);
  const statuteResult = validateStatutoryCitation(statuteCitation, statuteContext);
  const trustResult = checkTrustStructure('Kavinath Ganeshan', 'Kavinath Ganeshan', 'Kavinath Ganeshan');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'VALID_FORMAT':
        return (
          <span className="flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            VALID_FORMAT
          </span>
        );
      case 'CHECKSUM_FAIL':
        return (
          <span className="flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
            <XCircle className="w-3 h-3 text-red-400" />
            CHECKSUM_FAIL
          </span>
        );
      case 'SYNTAX_ERROR':
        return (
          <span className="flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
            <XCircle className="w-3 h-3 text-red-400" />
            SYNTAX_ERROR
          </span>
        );
      case 'ANOMALY_FLAGGED':
        return (
          <span className="flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            ANOMALY_FLAGGED
          </span>
        );
      default:
        return <span className="text-xs font-mono text-slate-400">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-emerald-500/10 text-emerald-400">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Deterministic Forensic Validator Gate (Layer 2)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Deterministic rules engine testing ISO 7064 MOD-97-10 IBAN checksums, Swiss UID MOD-11, Malaysian SSM/NRIC syntax, calendar execution dates, and statutory consistency before trusting claims.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Module 1: IBAN ISO 7064 MOD-97-10 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                01. IBAN ISO 7064 MOD-97-10 Engine
              </h3>
            </div>
            {getStatusBadge(ibanResult.status)}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-slate-400 block">
              IBAN Coordinates to Evaluate:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={ibanInput}
                onChange={(e) => setIbanInput(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <button
                onClick={() => setIbanInput('CH9300767000USD000001')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-mono"
              >
                Reset Bad IBAN
              </button>
            </div>
          </div>

          <div className={`p-3 rounded border text-xs font-mono space-y-2 ${
            ibanResult.status === 'VALID_FORMAT'
              ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-200'
              : 'bg-red-950/30 border-red-800/40 text-red-200'
          }`}>
            <div className="font-semibold">{ibanResult.explanation}</div>
            
            {ibanInput.includes('USD') && (
              <div className="text-xs font-sans text-slate-300 border-t border-red-900/40 pt-2 space-y-1">
                <span className="text-amber-400 font-semibold block">Forensic Takeaway:</span>
                <p>
                  The string <code className="text-red-300 font-mono">CH9300767000USD000001</code> claimed in the Form A dossier contains alpha letters ("USD") inside the Swiss 12-digit BBAN account field. SIX Swiss Exchange clearing strictly mandates numeric account tails. Furthermore, rearranged numeric modulo 97 yields remainder <strong>31</strong> (must be 1). This proves mathematical fabrication.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Module 2: Swiss Enterprise Identification Number (UID) MOD-11 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
                02. Swiss UID MOD-11 Checksum (CHE-xxx.xxx.xxx)
              </h3>
            </div>
            {getStatusBadge(cheResult.status)}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-slate-400 block">
              Swiss Federal UID to Evaluate:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={cheInput}
                onChange={(e) => setCheInput(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <button
                onClick={() => setCheInput('CHE-108.628.918')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-mono"
              >
                Arkion SA UID
              </button>
            </div>
          </div>

          <div className={`p-3 rounded border text-xs font-mono space-y-1 ${
            cheResult.status === 'VALID_FORMAT'
              ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-200'
              : 'bg-red-950/30 border-red-800/40 text-red-200'
          }`}>
            <div className="font-semibold">{cheResult.explanation}</div>
            <div className="text-[11px] text-slate-400 font-sans">
              Swiss FSO weights: [5, 4, 3, 2, 7, 6, 5, 4] with Modulo 11 remainder checking.
            </div>
          </div>
        </div>

        {/* Module 3: Malaysian SSM & NRIC Syntax */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-semibold text-white">
                03. Malaysian SSM & NRIC Syntax
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {getStatusBadge(ssmResult.status)}
              {getStatusBadge(nricResult.status)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400">SSM 12-Digit or Legacy:</label>
              <input
                type="text"
                value={ssmInput}
                onChange={(e) => setSsmInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400">NRIC (YYMMDD-PB-###G):</label>
              <input
                type="text"
                value={nricInput}
                onChange={(e) => setNricInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs font-mono space-y-2">
            <div>
              <span className="text-slate-500">SSM Status: </span>
              <span className="text-slate-200">{ssmResult.explanation}</span>
            </div>
            <div>
              <span className="text-slate-500">NRIC Status: </span>
              <span className="text-slate-200">{nricResult.explanation}</span>
            </div>
          </div>
        </div>

        {/* Module 4: Calendar & Weekend Execution Sanity */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-white">
                04. Calendar & Weekend Execution Sanity
              </h3>
            </div>
            {getStatusBadge(dateResult.status)}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-slate-400 block">
              Document Execution Date to Audit:
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <button
                onClick={() => setDateInput('2017-10-14')}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-mono"
              >
                Form A Date (14 Oct 2017)
              </button>
            </div>
          </div>

          <div className={`p-3 rounded border text-xs font-mono space-y-1 ${
            dateResult.status === 'VALID_FORMAT'
              ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-200'
              : 'bg-amber-950/30 border-amber-800/40 text-amber-200'
          }`}>
            <div className="font-semibold">{dateResult.explanation}</div>
          </div>
        </div>

        {/* Module 5: Name Drift & Phonetic Disambiguation */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                05. Name Drift & Phonetic Disambiguation
              </h3>
            </div>
            <span className={`text-xs font-mono px-2 py-0.5 rounded ${
              driftResult.isNearConfusionRisk
                ? 'bg-red-950 text-red-300 border border-red-800'
                : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
            }`}>
              {driftResult.similarityPercentage}% Match
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400">Dossier Claim Spelling:</label>
              <input
                type="text"
                value={name1Input}
                onChange={(e) => setName1Input(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400">Registry Primary Spelling:</label>
              <input
                type="text"
                value={name2Input}
                onChange={(e) => setName2Input(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs font-mono space-y-1 text-slate-300">
            <div>{driftResult.explanation}</div>
            <div className="text-[11px] text-slate-500 font-sans">
              Levenshtein distance: {driftResult.levenshteinDistance} char(s). Phonetic Soundex match: {driftResult.phoneticMatch ? 'YES' : 'NO'}.
            </div>
          </div>
        </div>

        {/* Module 6: Statutory Citation & Trust Collapse Doctrine */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-semibold text-white">
                06. Statutory Citation & Trust Loop Analyzer
              </h3>
            </div>
            {getStatusBadge(statuteResult.status)}
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-mono text-slate-400">Cited Legal Statute:</label>
                <input
                  type="text"
                  value={statuteCitation}
                  onChange={(e) => setStatuteCitation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono text-slate-400">Asserted Context:</label>
                <input
                  type="text"
                  value={statuteContext}
                  onChange={(e) => setStatuteContext(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs space-y-2">
              <div className="text-slate-300 font-mono text-xs">{statuteResult.explanation}</div>
              
              <div className="border-t border-slate-800 pt-2 space-y-1 text-slate-400">
                <span className="font-semibold text-red-400 font-mono text-[11px] block">
                  Self-Settled Alter-Ego Trust Rule:
                </span>
                <p className="text-[11px] leading-relaxed">
                  {trustResult.description}
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
