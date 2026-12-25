/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Search,
  Building2,
  Landmark,
  Fingerprint,
  ShieldCheck,
  AlertTriangle,
  FileText,
  ArrowRight,
  Scale,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { GANESAM_MINISTERIAL_DOSSIER, SHAB_MUTATIONS } from '../data/caseStudyData';

interface InvestigationWalkthroughViewProps {
  onOpenReport: () => void;
  onOpenStage0: () => void;
  onOpenLineage: () => void;
  onOpenVault: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Starting Premise: Checking "Archon Holdings SA" in Geneva',
    badge: 'Stage 0 Existence Gate',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-800',
    icon: Search,
    whatWasClaimed:
      'The initial case file referenced a Geneva entity called "Archon Holdings SA" alongside purported Swiss bank coordinates and trust links.',
    howItWasChecked:
      'Instead of assuming the entity existed, Stage 0 ran exact-name and statutory checks against Swiss Zefix, the Geneva Cantonal Commercial Register, and Swiss legal access rules (TLPA / SR 955.3 effective 1 Oct 2026).',
    outcome:
      'Zero verified public listing for "Archon Holdings SA" was found in Geneva. The workspace quarantined it as T4 uncorroborated until a certified negative search certificate (Attestation négative) is obtained.'
  },
  {
    number: '02',
    title: 'Disambiguating Arkion SA, UK Archon Holdings & Hong Kong Archon Holdings',
    badge: 'Registry ID Matching',
    badgeClass: 'bg-blue-950 text-blue-300 border-blue-800',
    icon: Building2,
    whatWasClaimed:
      'The working theory suggested "Archon SA" was actually Swiss "Arkion SA", linked to a UK Archon Holdings company with ~13 directors court-ordered dissolved, then re-established in Hong Kong and connected to a Cayman trust.',
    howItWasChecked:
      'Each jurisdiction was checked separately by exact registration number (Swiss UID, UK Companies House number, HK Business Registration Number) rather than matching similar company names.',
    outcome:
      'The records separated cleanly into distinct entities: Swiss Arkion SA (CHE-101.693.512, voluntary dissolution, erased 3 Feb 2025), Arkion Trustees SA (CHE-110.050.632, Art. 731b CO dissolution 31 Aug 2026, SHAB 3 Nov 2026), UK Archon Holdings Limited (12584584, 3 directors in Members\' Voluntary Liquidation — not court-ordered or 13 directors), and HK Archon Holdings Limited (BRN 80340183, incorporated 7 May 2026). No public filing links them together or to a Cayman trust.'
  },
  {
    number: '03',
    title: 'Structuring the Malaysian Ministerial & Gazette Hypothesis',
    badge: 'Source Separation',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-800',
    icon: Landmark,
    whatWasClaimed:
      'The case notes proposed a connection between the offshore structures and a Malaysian politically exposed lineage (Dato\' Seri Dr. K. Ganesam), citing State, Federal, and Deed Poll gazette notifications.',
    howItWasChecked:
      'Every gazette citation in the local workspace (Sel. G.N. 182/2008, Sel. G.N. 214/2010, P.U. (B) 290/2013, P.U. (B) 412/2015, and P.U. (B) 512/2018) was indexed alongside its governing statute and hash slot inside the Ministerial Lineage view and PDF report.',
    outcome:
      'The workspace deliberately labels these entries as structured case-study fixtures unless you upload and seal certified official copies in the Cloud Vault. No real-world political or corruption allegation is asserted as independently proven by this local app.'
  },
  {
    number: '04',
    title: 'Analyzing the Name & Age Change (14 Oct 1989 vs 6 Sep 1996)',
    badge: 'Deterministic Math',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    icon: Fingerprint,
    whatWasClaimed:
      'Two profiles appeared in the notes: "KAVINATH A/L GANESAM" (14 Oct 1989) and "KAVINATH A/L GANESAN" (6 Sep 1996), plus your separate 2017 CIMB savings account closure intake bearing NRIC 960906-08-5839.',
    howItWasChecked:
      'The validator runs pure deterministic calculations: exact calendar delta, Levenshtein character edit distance, Soundex phonetic matching, and Malaysian NRIC state-code parsing — with zero guesswork.',
    outcome:
      'The gap between 14 Oct 1989 and 6 Sep 1996 is exactly 2,519 days (6 years, 10 months, 23 days). "Ganesam" vs "Ganesan" has edit distance 1 and identical Soundex (G525). Separately, state code 08 in 960906-08-5839 denotes Perak, while demo fixture code 14 denotes W.P. Kuala Lumpur. Resolving identity legally requires certified JPN birth/deed-poll/court extracts and CIMB closure records.'
  },
  {
    number: '05',
    title: 'Deterministic Validation, Cloud Archiving & Counsel-Ready PDF Export',
    badge: 'Audit Trail',
    badgeClass: 'bg-slate-800 text-slate-200 border-slate-700',
    icon: ShieldCheck,
    whatWasClaimed:
      'All findings, Drive research, screening alerts, and gazette records needed to be preserved with tamper-evident digests for legal review.',
    howItWasChecked:
      'Every purported banking detail passes automated rules (ISO 7064 MOD-97 IBAN checksum, weekend execution check, statute mismatch check), while saved webpage snapshots and Drive extracts are hashed with SHA-256 in Firestore.',
    outcome:
      'Claimed IBAN CH9300767000USD000001 fails MOD-97 (remainder 31) and 2017-10-14 falls on a Saturday. The Audit Report tab bundles all sections, gazettes, and SHA-256 digests into a draft counsel-ready PDF with blank signature blocks for formal certification.'
  }
];

const PRINCIPLES = [
  {
    title: 'Verify existence before ownership',
    detail: 'Do not trace bank accounts or UBO chains for an entity until its legal registry ID is confirmed.'
  },
  {
    title: 'Match exact legal identifiers',
    detail: 'Similar names like "Archon" and "Arkion" are common homonyms; rely on UID, CRN, BRN, and NRIC state codes.'
  },
  {
    title: 'Record negative & contradicting findings',
    detail: 'When records contradict a theory (e.g., 3 directors in MVL vs 13 court-ordered), surface the contradiction clearly instead of forcing a fit.'
  },
  {
    title: 'Separate fixtures from certified proof',
    detail: 'Local case notes and demo fixtures organize hypotheses; certified extracts and sealed gazettes establish legal proof.'
  },
  {
    title: 'Hash and archive every source',
    detail: 'Attach SHA-256 digests, timestamps, and original URLs so another reviewer or lawyer can reproduce the exact record.'
  }
];

export const InvestigationWalkthroughView: React.FC<InvestigationWalkthroughViewProps> = ({
  onOpenReport,
  onOpenStage0,
  onOpenLineage,
  onOpenVault
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                TRANSPARENT METHODOLOGY
              </span>
              <span className="text-slate-400">
                {GANESAM_MINISTERIAL_DOSSIER.gazetteRecords.length} MY Gazette Entries · {SHAB_MUTATIONS.length} CH SHAB Entries
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
              <BookOpen className="w-6 h-6 text-amber-400 shrink-0" />
              <span>How the Investigation Unfolded</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              A plain-language, step-by-step account of how this workspace tested each claim — from the initial Geneva &quot;Archon Holdings SA&quot; question and Swiss/UK/HK disambiguation, to Malaysian gazette references and the 1989 vs 1996 date-of-birth comparison.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={onOpenReport}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold rounded text-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open PDF Report</span>
            </button>
          </div>
        </div>

        {/* Boundary Note */}
        <div className="p-3.5 rounded bg-slate-950 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Scope &amp; Evidence Note:</strong> This page summarizes the structured analytical steps and public registry checks recorded in this case workspace (not private system reasoning). It clearly separates what was checked against official registry identifiers from what remains a local fixture or user-supplied hypothesis pending certified documents.
          </p>
        </div>
      </div>

      {/* Step-by-Step Walkthrough Timeline */}
      <div className="space-y-4">
        {STEPS.map(step => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="bg-slate-900/80 border border-slate-800 rounded-lg p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4.5 h-4.5 text-amber-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                      Step {step.number}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-white">{step.title}</h2>
                  </div>
                </div>
                <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded border w-fit ${step.badgeClass}`}>
                  {step.badge}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed">
                <div className="p-3.5 rounded bg-slate-950 border border-slate-800/80 space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-400 font-bold block">
                    1. What Was Asked / Claimed
                  </span>
                  <p className="text-slate-300">{step.whatWasClaimed}</p>
                </div>
                <div className="p-3.5 rounded bg-slate-950 border border-slate-800/80 space-y-1">
                  <span className="font-mono text-[10px] uppercase text-blue-400 font-bold block">
                    2. How We Checked It
                  </span>
                  <p className="text-slate-300">{step.howItWasChecked}</p>
                </div>
                <div className="p-3.5 rounded bg-slate-950 border border-slate-800/80 space-y-1">
                  <span className="font-mono text-[10px] uppercase text-emerald-400 font-bold block">
                    3. What the Evidence Supports
                  </span>
                  <p className="text-slate-200">{step.outcome}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Fact-Check Card: Hypothesis vs Registry Record */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Scale className="w-4 h-4 text-purple-400" />
          <span>Initial Working Theory vs. Verified Registry Distinctions</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono bg-slate-950/60">
                <th className="py-2 px-3">Topic</th>
                <th className="py-2 px-3">Initial Hypothesis</th>
                <th className="py-2 px-3">Registry / Deterministic Result</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-white">Archon Holdings SA (Geneva)</td>
                <td className="py-2.5 px-3">Active Geneva SA holding funds</td>
                <td className="py-2.5 px-3">No Zefix / Geneva RC record located; TLPA BO register closed</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-red-400 font-mono text-[11px]">
                    <XCircle className="w-3.5 h-3.5" /> Unverified
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-white">Arkion SA / Trustees (CH)</td>
                <td className="py-2.5 px-3">Same group as Archon Holdings SA</td>
                <td className="py-2.5 px-3">CHE-101.693.512 erased 3 Feb 2025; Trustees CHE-110.050.632 Art. 731b CO dissolution 31 Aug 2026</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-amber-300 font-mono text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5" /> Disambiguated
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-white">Archon Holdings Ltd (UK)</td>
                <td className="py-2.5 px-3">~13 directors, court-ordered dissolution</td>
                <td className="py-2.5 px-3">Company 12584584: 3 directors, Members&apos; Voluntary Liquidation (MVL)</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-amber-300 font-mono text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5" /> Contradicted
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-white">Archon Holdings Ltd (HK)</td>
                <td className="py-2.5 px-3">Successor holding UK/Cayman trust</td>
                <td className="py-2.5 px-3">BRN 80340183 (inc. 7 May 2026); no public filing link established</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-red-400 font-mono text-[11px]">
                    <XCircle className="w-3.5 h-3.5" /> No Link Proven
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-white">DOB Delta (1989 vs 1996)</td>
                <td className="py-2.5 px-3">Identity / age discrepancy</td>
                <td className="py-2.5 px-3">Exact 2,519-day delta; state code 08 (Perak) vs fixture 14 (KL)</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Needs JPN Proof
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* High-Level Analytical Principles */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">
          Core Analytical Principles Used in This Workspace
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRINCIPLES.map((item, i) => (
            <div key={item.title} className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-[11px] font-mono text-amber-400 font-bold">0{i + 1}</div>
              <div className="text-xs font-bold text-white">{item.title}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800 text-xs font-mono">
          <button
            onClick={onOpenStage0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <span>Stage 0 Gate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenLineage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <span>Ministerial Lineage &amp; Gazettes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenVault}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <span>Cloud Evidence Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold transition-colors"
          >
            <span>Export Forensic PDF</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
