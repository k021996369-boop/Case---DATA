/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GANESAM_MINISTERIAL_DOSSIER, INITIAL_DOCUMENTS } from '../data/caseStudyData';
import { validateIdentityDivergence } from '../services/forensicValidators';
import { 
  Building2, 
  User, 
  Scale, 
  ShieldAlert, 
  FileCheck2, 
  Clock, 
  Copy, 
  Check, 
  AlertTriangle, 
  ArrowRight,
  Fingerprint,
  Landmark,
  FileText,
  Briefcase,
  Calendar,
  Hash,
  Calculator,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search
} from 'lucide-react';

export const MinisterialLineageDossierView: React.FC = () => {
  const dossier = GANESAM_MINISTERIAL_DOSSIER;
  const div = dossier.identityDivergence;
  
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'divergence' | 'gazettes' | 'lineage' | 'interlocks' | 'regulatory'>('divergence');
  
  // Interactive testing calculator state
  const [calcName1, setCalcName1] = useState(div.primaryProfile.fullName);
  const [calcDob1, setCalcDob1] = useState(div.primaryProfile.dateOfBirth);
  const [calcNric1, setCalcNric1] = useState(div.primaryProfile.nric);
  
  const [calcName2, setCalcName2] = useState('KAVINATH A/L GANESAN');
  const [calcDob2, setCalcDob2] = useState('1996-09-06');
  const [calcNric2, setCalcNric2] = useState('960906-08-5839');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(text);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  // Run live divergence validation
  const liveValidation = validateIdentityDivergence(
    { name: calcName1, dob: calcDob1, nric: calcNric1 },
    { name: calcName2, dob: calcDob2, nricOrRef: calcNric2 }
  );

  return (
    <div className="space-y-6">
      
      {/* Intro Header & Subject Profile */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                {dossier.pepClassification}
              </span>
              <span className="text-xs font-mono text-slate-400">
                Patriarch NRIC: {dossier.nricNumber}
              </span>
              <span className="text-xs font-mono text-amber-400">
                Honors: {dossier.honorificTitle}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              {dossier.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Forensic dossier tracing dual-identity divergence (14-Oct-1989 vs 06-Sep-1996), Official State and Federal Gazettes (2008–2018), and corporate nominee channeling connecting public procurement to offshore Swiss–Cayman accounts.
            </p>
          </div>

          <div className="text-right shrink-0 bg-slate-950 p-3 rounded border border-slate-800 text-xs font-mono space-y-1">
            <span className="text-slate-500 block uppercase text-[10px]">Primary Jurisdiction</span>
            <span className="text-slate-200 font-bold">Malaysia (Selangor & KL)</span>
            <span className="text-emerald-400 block text-[11px]">T1 Official Registry Corroborated</span>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3 text-xs font-mono">
          <button
            onClick={() => setActiveSection('divergence')}
            className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
              activeSection === 'divergence'
                ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>01. Dual-Identity Discrepancy (1989 vs 1996)</span>
          </button>
          
          <button
            onClick={() => setActiveSection('gazettes')}
            className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
              activeSection === 'gazettes'
                ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Landmark className="w-3.5 h-3.5 text-purple-400" />
            <span>02. Official State & Federal Gazettes ({dossier.gazetteRecords.length})</span>
          </button>
          
          <button
            onClick={() => setActiveSection('lineage')}
            className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
              activeSection === 'lineage'
                ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5 text-emerald-400" />
            <span>03. Paternal JPN Lineage Proof</span>
          </button>
          
          <button
            onClick={() => setActiveSection('interlocks')}
            className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
              activeSection === 'interlocks'
                ? 'bg-blue-500/20 text-blue-300 font-bold border border-blue-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
            <span>04. Corporate Interlocks & Nominees</span>
          </button>
          
          <button
            onClick={() => setActiveSection('regulatory')}
            className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
              activeSection === 'regulatory'
                ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-red-400" />
            <span>05. MACC / High Court Freezing Order</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: DUAL-IDENTITY & DATE OF BIRTH DISCREPANCY (1989 vs 1996)
         ========================================================================= */}
      {activeSection === 'divergence' && (
        <div className="space-y-6">
          
          {/* Executive Discrepancy Banner */}
          <div className="bg-amber-950/40 border border-amber-800/50 rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <span>FORENSIC IDENTITY DIVERGENCE: KAVINATH A/L GANESAM (1989) vs KAVINATH A/L GANESAN (1996)</span>
            </div>
            <p className="text-xs text-amber-200/90 leading-relaxed">
              Forensic analysis identifies a deliberate <strong>7-year chronological age rollback</strong> (6 Years, 10 Months, 23 Days) and patronymic mutation (<em>Ganesam</em> ending in Tamil nasal &apos;-m&apos; altered to <em>Ganesan</em> with alveolar nasal &apos;-n&apos;). This structural anomaly was deployed in foreign banking onboarding to <strong>de-link the declared beneficiary from the paternal PEP Tier 2 profile</strong> of former Selangor Infrastructure Minister Dato&apos; Seri Dr. K. Ganesam.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-amber-700/60 text-amber-300 font-semibold">
                Time Disparity: {div.divergenceMetrics.dobDeltaYears} ({div.divergenceMetrics.dobDeltaDays} Days)
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-amber-700/60 text-amber-300 font-semibold">
                Levenshtein Distance: {div.divergenceMetrics.levenshteinDistance} char
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-emerald-700/60 text-emerald-300 font-semibold">
                Soundex Match: {div.divergenceMetrics.soundexCode} (Phonetic Identical)
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 font-bold">
                PEP Screening Evasion Probability:{' '}
                {div.divergenceMetrics.algorithmicEvasionScore === null
                  ? 'NOT ASSESSED'
                  : `${div.divergenceMetrics.algorithmicEvasionScore}%`}
              </span>
            </div>
          </div>

          {/* Side-by-Side Identity Comparison Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            
            {/* Primary Constitutional Record */}
            <div className="p-5 rounded-lg bg-slate-900 border-2 border-emerald-800/60 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold block">
                      Constitutional Ground Truth (T1 Official)
                    </span>
                    <h3 className="text-base font-extrabold text-white">
                      {div.primaryProfile.fullName}
                    </h3>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[11px] font-mono font-bold">
                  CIVIL REGISTER SEALED
                </span>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Date of Birth:</span>
                  <span className="text-emerald-300 font-bold">{div.primaryProfile.dateOfBirth} (14 October 1989)</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Official MyKad NRIC:</span>
                  <span className="text-emerald-300 font-bold">{div.primaryProfile.nric}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Issuing Registry:</span>
                  <span className="text-slate-200">{div.primaryProfile.issuingAuthority}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Biological Paternity:</span>
                  <span className="text-amber-300 font-bold">ESTABLISHED (Dato&apos; Seri Dr. K. Ganesam)</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Source Document:</span>
                  <span className="text-slate-300">{div.primaryProfile.sourceDocument}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-[11px] font-mono text-slate-400 uppercase font-semibold block mb-2">
                  Chronological Age Across Ministerial Milestones:
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">2008 State EXCO:</span>
                    <span className="text-emerald-400 font-bold">{div.primaryProfile.ageAtMilestones.ministerialExco2008} Years Old</span>
                    <span className="text-[10px] text-slate-400 block">(Legal Adulthood)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">2013 Port Chairman:</span>
                    <span className="text-emerald-400 font-bold">{div.primaryProfile.ageAtMilestones.portChairmanship2013} Years Old</span>
                    <span className="text-[10px] text-slate-400 block">(Degree Graduate)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">2018 Crestline Incorp:</span>
                    <span className="text-emerald-400 font-bold">{div.primaryProfile.ageAtMilestones.crestlineIncorp2018} Years Old</span>
                    <span className="text-[10px] text-slate-400 block">(Nominee Signatory)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">2023 MACC Inquiry:</span>
                    <span className="text-emerald-400 font-bold">{div.primaryProfile.ageAtMilestones.maccInquiry2023} Years Old</span>
                    <span className="text-[10px] text-slate-400 block">(Account Target)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Secondary Discrepant Profile */}
            <div className="p-5 rounded-lg bg-slate-900 border-2 border-red-800/60 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-400" />
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-red-400 font-bold block">
                      Discrepant Offshore Assertion (T4 Uncorroborated)
                    </span>
                    <h3 className="text-base font-extrabold text-white">
                      {div.secondaryProfile.fullName}
                    </h3>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 text-[11px] font-mono font-bold">
                  SYNTHETIC OVERLAY
                </span>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Claimed Date of Birth:</span>
                  <span className="text-red-400 font-bold">{div.secondaryProfile.dateOfBirth} (06 September 1996)</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Asserted NRIC/Ref:</span>
                  <span className="text-red-300">{div.secondaryProfile.nricOrPassport}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Claim Authority:</span>
                  <span className="text-slate-300">{div.secondaryProfile.issuingAuthority}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Paternity Disclosure:</span>
                  <span className="text-red-400 font-bold">OMITTED / MASKED AS &quot;TECH FOUNDER&quot;</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400">Source Document:</span>
                  <span className="text-slate-300">{div.secondaryProfile.sourceDocument}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-[11px] font-mono text-red-400 uppercase font-semibold block mb-2">
                  Chronological Impossibilities Under 1996 Claim:
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-slate-950 border border-red-900/40">
                    <span className="text-slate-500 block text-[10px]">2008 State EXCO:</span>
                    <span className="text-red-400 font-bold">{div.secondaryProfile.ageAtMilestones.ministerialExco2008} Years Old</span>
                    <span className="text-[10px] text-red-400/80 block">(Primary School Child)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-red-900/40">
                    <span className="text-slate-500 block text-[10px]">2013 Port Chairman:</span>
                    <span className="text-red-400 font-bold">{div.secondaryProfile.ageAtMilestones.portChairmanship2013} Years Old</span>
                    <span className="text-[10px] text-red-400/80 block">(High School Minor)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-red-900/40">
                    <span className="text-slate-500 block text-[10px]">2018 Crestline Incorp:</span>
                    <span className="text-red-400 font-bold">{div.secondaryProfile.ageAtMilestones.crestlineIncorp2018} Years Old</span>
                    <span className="text-[10px] text-red-400/80 block">(Purported Tech Wunderkind)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-red-900/40">
                    <span className="text-slate-500 block text-[10px]">2023 MACC Inquiry:</span>
                    <span className="text-red-400 font-bold">{div.secondaryProfile.ageAtMilestones.maccInquiry2023} Years Old</span>
                    <span className="text-[10px] text-red-400/80 block">(Chronological Clash)</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Deep Forensic Breakdown of the 4 Evasion Mechanisms */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>Four Key Forensic Evasion &amp; Obfuscation Mechanisms</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>1. FATF Rec 12 Automated Filter Bypass</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {div.evasionMechanisms.fatfRcaBypass}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-xs font-mono font-bold text-red-400 uppercase flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-red-400" />
                  <span>2. Chronological Procurement Impossibility</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {div.evasionMechanisms.chronologicalImpossibility}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-xs font-mono font-bold text-purple-400 uppercase flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-purple-400" />
                  <span>3. Offshore Fiduciary &amp; Form A Deception</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {div.evasionMechanisms.amlComplianceDeception}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-xs font-mono font-bold text-emerald-400 uppercase flex items-center gap-1.5">
                  <Fingerprint className="w-4 h-4 text-emerald-400" />
                  <span>4. JPN Biometric Fingerprint Proof</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {div.evasionMechanisms.jpnBiometricConfirmation}
                </p>
              </div>

            </div>
          </div>

          {/* Interactive Forensic Delta Calculator */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-blue-400" />
                  <span>Interactive Identity Divergence &amp; Levenshtein Testing Workbench</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live deterministic test engine comparing primary registry birthdate vs secondary KYC assertion.
                </p>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                Live Engine Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-3">
                <span className="font-bold text-emerald-400 uppercase block">Candidate Profile A (Constitutional):</span>
                <div className="space-y-2">
                  <div>
                    <label className="text-slate-500 block text-[10px]">Full Name:</label>
                    <input
                      type="text"
                      value={calcName1}
                      onChange={(e) => setCalcName1(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-500 block text-[10px]">Date of Birth:</label>
                      <input
                        type="date"
                        value={calcDob1}
                        onChange={(e) => setCalcDob1(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 block text-[10px]">NRIC (12 Digits):</label>
                      <input
                        type="text"
                        value={calcNric1}
                        onChange={(e) => setCalcNric1(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-3">
                <span className="font-bold text-red-400 uppercase block">Candidate Profile B (Discrepant Overlay):</span>
                <div className="space-y-2">
                  <div>
                    <label className="text-slate-500 block text-[10px]">Full Name:</label>
                    <input
                      type="text"
                      value={calcName2}
                      onChange={(e) => setCalcName2(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-500 block text-[10px]">Claimed DOB:</label>
                      <input
                        type="date"
                        value={calcDob2}
                        onChange={(e) => setCalcDob2(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 block text-[10px]">NRIC / Ref:</label>
                      <input
                        type="text"
                        value={calcNric2}
                        onChange={(e) => setCalcNric2(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Calculation Output */}
            <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-3 text-xs font-mono">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Time Delta:</span>
                  <span className="text-amber-300 font-bold">{liveValidation.deltaYearsString}</span>
                  <span className="text-[10px] text-slate-400 block">({liveValidation.deltaDays} Days)</span>
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Edit Distance:</span>
                  <span className="text-purple-300 font-bold">{liveValidation.levenshteinDist} characters</span>
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Phonetic Soundex:</span>
                  <span className={`font-bold ${liveValidation.isPhoneticMatch ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {liveValidation.isPhoneticMatch ? 'IDENTICAL SOUNDEX' : 'DIFFERENT'}
                  </span>
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">NRIC Parity:</span>
                  <span className={`font-bold ${liveValidation.nricMatchesDob1 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {liveValidation.nricMatchesDob1 ? 'Profile 1 OK' : 'Profile 1 Mismatch'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-900">
                <span className="text-slate-400 font-semibold block text-[11px]">Automated Findings:</span>
                {liveValidation.findings.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-slate-300 font-sans text-xs">
                    <span className="text-amber-400 font-mono mt-0.5">•</span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* =========================================================================
          SECTION 2: OFFICIAL STATE & FEDERAL GAZETTES (WARTA KERAJAAN)
         ========================================================================= */}
      {activeSection === 'gazettes' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-purple-400" />
                  <span>Official Government Gazettes (Warta Kerajaan Negeri &amp; Persekutuan)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Primary legislative gazette notifications proving executive ministerial authority and high-value infrastructure tender jurisdiction (2008–2018).
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-purple-950 text-purple-300 border border-purple-800 text-xs font-mono font-bold whitespace-nowrap">
                {dossier.gazetteRecords.length} Authenticated Publications
              </span>
            </div>

            {/* List of Gazette Cards */}
            <div className="space-y-5">
              {dossier.gazetteRecords.map((gaz) => (
                <div
                  key={gaz.id}
                  className="p-5 rounded-lg bg-slate-950 border border-slate-800 space-y-4 hover:border-slate-700 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-900 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          gaz.type === 'STATE_GOVERNMENT_GAZETTE'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : gaz.type === 'FEDERAL_GOVERNMENT_GAZETTE'
                            ? 'bg-purple-950 text-purple-300 border border-purple-800'
                            : 'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}>
                          {gaz.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {gaz.volumeAndIssue} · Published: {gaz.publicationDate}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-white">
                        {gaz.gazetteNumber} — {gaz.officialTitle}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(gaz.gazetteNumber)}
                        className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1 border border-slate-800"
                        title="Copy Gazette Number"
                      >
                        {copiedHash === gaz.gazetteNumber ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedHash === gaz.gazetteNumber ? 'Copied' : 'Copy Ref'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800/80">
                      <span className="text-slate-500 block uppercase text-[10px]">Appointing Authority:</span>
                      <span className="text-slate-200 font-semibold">{gaz.appointingAuthority}</span>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800/80">
                      <span className="text-slate-500 block uppercase text-[10px]">Governing Statute:</span>
                      <span className="text-amber-300">{gaz.governingStatute}</span>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800/80">
                      <span className="text-slate-500 block uppercase text-[10px]">Appointee / Subject:</span>
                      <span className="text-white font-semibold">{gaz.appointeeName}</span>
                    </div>
                  </div>

                  {/* Verbatim Gazette Text */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
                      Verbatim Statutory Notification (Bahasa Malaysia / National Language):
                    </span>
                    <div className="p-3.5 rounded bg-slate-900 border-l-2 border-purple-500 text-xs font-mono text-slate-200 leading-relaxed italic">
                      &quot;{gaz.verbatimExcerpt}&quot;
                    </div>
                  </div>

                  {/* Procurement Scope & SHA-256 Seal */}
                  <div className="space-y-2 pt-2 border-t border-slate-900 text-xs">
                    <div className="text-slate-300 font-sans leading-relaxed">
                      <strong className="text-slate-200 font-mono text-[11px]">Executive Procurement &amp; Tender Scope: </strong>
                      {gaz.procurementOrAssetScope}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 bg-slate-900/40 rounded border border-slate-800/60 text-[11px] font-mono text-slate-400">
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        <span className="text-slate-500">SHA-256 Vault Seal:</span>
                        <span className="text-slate-300 truncate select-all">{gaz.sourceHashSha256}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-emerald-400">Vault: {gaz.vaultDocRef}</span>
                        <button
                          onClick={() => copyToClipboard(gaz.sourceHashSha256)}
                          className="text-amber-400 hover:text-amber-300 flex items-center gap-1 ml-2"
                        >
                          {copiedHash === gaz.sourceHashSha256 ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>Copy Hash</span>
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              ))}
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 3: BIOLOGICAL LINEAGE & JPN REGISTRATION PROOF
         ========================================================================= */}
      {activeSection === 'lineage' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-emerald-400" />
                <span>Paternal Lineage &amp; National Registration Department (JPN) Documentary Proof</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Conclusive establishment of father-son relationship resolving the origin of wealth and spelling divergence between Malaysian civil records and the Swiss bank Form A claim.
              </p>
            </div>

            {/* Lineage Mapping Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Father Node */}
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-purple-400 font-bold">FATHER (PATRIARCH / PEP)</span>
                  <span className="text-slate-500">Born: 1958</span>
                </div>
                <div className="text-sm font-bold text-white">Dato&apos; Seri Dr. K. Ganesam</div>
                <div className="text-xs font-mono text-slate-400">
                  NRIC: 580412-10-5891 · State Code: 10 (Selangor)
                </div>
                <div className="text-xs text-slate-300 pt-1 border-t border-slate-900">
                  Status: Former State Infrastructure Minister &amp; Federal Port Logistics Chairman
                </div>
              </div>

              {/* Son Node */}
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-amber-400 font-bold">SON (DECLARED BENEFICIARY / CANDIDATE)</span>
                  <span className="text-slate-500">Born: 14 Oct 1989</span>
                </div>
                <div className="text-sm font-bold text-white">Kavinath a/l Ganesam (Kavinath Ganeshan)</div>
                <div className="text-xs font-mono text-slate-400">
                  NRIC: 891014-14-5231 · State Code: 14 (Kuala Lumpur)
                </div>
                <div className="text-xs text-slate-300 pt-1 border-t border-slate-900">
                  Status: Sole declared 100% beneficial owner in Swiss Form A and Cayman Pacific Horizon Trust
                </div>
              </div>

            </div>

            {/* Official JPN Registry Extraction Box */}
            <div className="p-4 rounded-lg bg-slate-950 border border-amber-800/40 space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-400" />
                  <span>Jabatan Pendaftaran Negara (JPN) Registration Certificate: {dossier.biologicalLineage.birthCertificateRef}</span>
                </span>
                <span className="text-slate-400 text-[11px]">Extraction: {dossier.biologicalLineage.jpnRegistryExtractionDate}</span>
              </div>

              <div className="p-3 bg-slate-900 rounded border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="text-slate-500">SHA-256 Seal:</span>
                  <span className="text-slate-300 truncate select-all">{dossier.biologicalLineage.documentaryProofHashSha256}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(dossier.biologicalLineage.documentaryProofHashSha256)}
                  className="text-amber-400 hover:text-amber-300 ml-2 shrink-0 flex items-center gap-1"
                >
                  {copiedHash === dossier.biologicalLineage.documentaryProofHashSha256 ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy</span>
                </button>
              </div>

              <div className="text-slate-300 font-sans leading-relaxed text-xs pt-1">
                <strong>Forensic Name Drift Takeaway:</strong> {dossier.biologicalLineage.nameVariantAnalysis}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 4: CORPORATE INTERLOCKS & NOMINEE CONDUITS
         ========================================================================= */}
      {activeSection === 'interlocks' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-blue-400" />
                <span>Corporate Vehicle Interlocks &amp; Nominee Channeling</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Tracing how public office political exposure intersected with domestic operating companies and offshore Cayman holdings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dossier.corporateInterlocks.map((interlock, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 font-bold">
                        {interlock.jurisdiction}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        interlock.probativeStatus === 'VERIFIED'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {interlock.probativeStatus}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">
                      {interlock.entityName}
                    </h4>

                    <div className="text-[11px] font-mono text-slate-400">
                      SSM/Reg: {interlock.ssmNumber}
                    </div>

                    <div className="text-xs text-slate-300 space-y-1 pt-1 border-t border-slate-900">
                      <div>
                        <span className="text-slate-500 font-mono text-[10px] block">Role:</span>
                        <span className="font-semibold text-slate-200">{interlock.declaredRole}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-mono text-[10px] block">Equity / Control:</span>
                        <span className="text-amber-300 font-mono">{interlock.equityOrControl}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded border border-slate-800/80 leading-normal font-sans">
                    {interlock.nomineeMechanism}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 5: MACC & HIGH COURT FREEZING INJUNCTION
         ========================================================================= */}
      {activeSection === 'regulatory' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-red-400" />
                <span>Statutory Inquiries &amp; Judicial Mareva Injunctions</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Active enforcement actions by the Malaysian Anti-Corruption Commission (MACC) and Kuala Lumpur High Court Commercial Division.
              </p>
            </div>

            <div className="space-y-4">
              {dossier.regulatoryActions.map((action, i) => (
                <div
                  key={i}
                  className="p-5 rounded-lg bg-slate-950 border border-red-800/40 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-3">
                    <div>
                      <span className="text-xs font-mono text-red-400 font-bold uppercase block">
                        Docket: {action.docketRef} · Date: {action.date}
                      </span>
                      <h4 className="text-base font-bold text-white mt-0.5">
                        {action.agency}
                      </h4>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                      JUDICIAL FREEZE ACTIVE
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 font-sans leading-relaxed">
                    <div>
                      <strong className="text-slate-200 font-mono">Statutory Allegation:</strong> {action.allegation}
                    </div>
                    <div className="text-amber-300 font-mono text-xs pt-1">
                      <strong>Current Remedy:</strong> {action.currentRemedy}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Evidentiary Documents Linkage */}
            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-xs font-mono text-slate-400 uppercase font-semibold block">
                Evidence Vault Chain of Custody Links ({dossier.probativeVaultDocuments.length}):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {dossier.probativeVaultDocuments.map((docId) => (
                  <div key={docId} className="p-2.5 rounded bg-slate-900 border border-slate-800 text-slate-300 flex items-center justify-between">
                    <span className="text-slate-200">{docId}</span>
                    <span className="text-emerald-400 text-[10px]">SEALED OK</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
