/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LEGAL_ACCESS_MATRIX } from '../data/caseStudyData';
import { 
  Scale, 
  ExternalLink, 
  Copy, 
  Check, 
  Terminal, 
  Lock, 
  Globe2, 
  ShieldAlert,
  AlertCircle
} from 'lucide-react';

export const LegalAccessMatrixView: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const curlExample = `# 1. Fetch Swiss Commercial Register (HR) publications for date window
curl "https://www.shab.ch/api/v1/publications?publicationStates=PUBLISHED&rubrics=HR&publicationDate.start=2026-12-18&publicationDate.end=2026-12-18&pageRequest.page=0&pageRequest.size=100"

# 2. Fetch structured XML for a single notice ID (e.g. incorporation/amendment)
curl "https://www.shab.ch/api/v1/publications/{publication_id}/xml"`;

  const copyCode = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-cyan-500/10 text-cyan-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Data Sources & Legal Access Matrix (Public APIs vs. Legal Walls)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Defines evidentiary access tiers so investigators never confuse scraped open-source leads with verified statutory registry proof.
            </p>
          </div>
        </div>
      </div>

      {/* Warning Callout on Swiss TLPA & Banking Secrecy */}
      <div className="bg-amber-950/30 border border-amber-600/40 rounded-lg p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-amber-200">
              Swiss Federal Legal Ceilings & Closed Registers (SR 955.3)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              As of late 2026, Swiss AG/SA shareholder registers remain private by federal statute. Switzerland’s new central Transparency Register under the Federal Act on the Transparency of Legal Persons (TLPA/TJPG/LETA, SR 955.3, effective 1 October 2026) is strictly closed to the general public, private investigators, and foreign apps. Any assertion that an online tool can "query the Swiss beneficial ownership register" is legally false.
            </p>
          </div>
        </div>
      </div>

      {/* Operational Quick-Start: SHAB Daily Feed */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Operational Quick-Start: SHAB / SOGC Daily Feed API
            </h3>
          </div>
          <button
            onClick={() => copyCode(curlExample, 999)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
          >
            {copiedIndex === 999 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy cURL</span>
          </button>
        </div>

        <p className="text-xs text-slate-400">
          The Swiss Official Gazette of Commerce (SHAB) REST API allows querying commercial mutations (HR01-HR03) directly without API keys.
        </p>

        <pre className="p-3 bg-slate-950 border border-slate-800 rounded text-xs font-mono text-emerald-300/90 overflow-x-auto leading-relaxed">
          {curlExample}
        </pre>
      </div>

      {/* Full Access Matrix Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-white">
          Jurisdictional Registry Matrix
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LEGAL_ACCESS_MATRIX.map((item, idx) => (
            <div 
              key={idx}
              className="bg-slate-900/90 border border-slate-800 rounded-lg p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                    {item.jurisdiction}
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                    item.apiAvailable 
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' 
                      : 'bg-red-950 text-red-300 border border-red-800'
                  }`}>
                    {item.apiAvailable ? 'PUBLIC API' : 'MANUAL / CLOSED'}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white">
                  {item.sourceName}
                </h4>

                <div className="text-xs text-slate-300 space-y-2 pt-1">
                  <div>
                    <span className="text-slate-500 font-mono text-[11px] block">Access Method:</span>
                    <span className="font-sans text-slate-300 text-xs">{item.accessMethod}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 font-mono text-[11px] block">What It Proves:</span>
                    <span className="font-sans text-slate-300 text-xs">{item.whatItProves}</span>
                  </div>

                  <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80">
                    <span className="text-amber-400 font-mono text-[10px] block font-semibold">Legal Ceiling & 2026 Reality:</span>
                    <span className="text-slate-400 text-[11px]">{item.legalCeiling2026}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-2 text-[11px] font-mono text-slate-400">
                <span className="text-slate-500 block">Recommended Action:</span>
                <span className="text-slate-300">{item.recommendedWorkflow}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
