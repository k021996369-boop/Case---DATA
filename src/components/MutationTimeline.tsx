/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SHAB_MUTATIONS } from '../data/caseStudyData';
import { 
  Clock, 
  Building, 
  UserCheck, 
  AlertTriangle, 
  FileCode, 
  Calendar, 
  MapPin, 
  ShieldX,
  CheckCircle,
  ChevronRight
} from 'lucide-react';

export const MutationTimeline: React.FC = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeMutation = SHAB_MUTATIONS[selectedIndex];

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-semibold text-white">
                Incorporation-to-Present SHAB / SOGC Mutation Engine
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Reconstructing corporate lifespan through official Swiss Federal Gazette notices (HR01 Inscription, HR02 Modification, HR03 Radiation).
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded border border-slate-800 whitespace-nowrap">
            Entity: Arkion SA (CHE-108.628.918)
          </span>
        </div>
      </div>

      {/* Interactive Step Slider / Stepper Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <span>Point-in-Time State Slider:</span>
          <span>Event {selectedIndex + 1} of {SHAB_MUTATIONS.length}</span>
        </div>

        {/* Stepper Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {SHAB_MUTATIONS.map((mutation, idx) => {
            const isSelected = idx === selectedIndex;
            const isHR03 = mutation.rubric === 'HR03';
            const isAuditorWarning = mutation.statutoryAuditor.includes('AUCUN');

            return (
              <button
                key={mutation.publicationId}
                onClick={() => setSelectedIndex(idx)}
                className={`p-3 rounded border text-left transition-all relative ${
                  isSelected
                    ? 'bg-indigo-950/70 border-indigo-500 shadow-md ring-1 ring-indigo-500/50'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                    isHR03 
                      ? 'bg-red-900/60 text-red-300' 
                      : mutation.rubric === 'HR01'
                      ? 'bg-emerald-900/60 text-emerald-300'
                      : 'bg-blue-900/60 text-blue-300'
                  }`}>
                    {mutation.rubric}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {mutation.date.substring(0, 4)}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-200 truncate">
                  {mutation.rubricLabel.split('(')[1]?.replace(')', '') || mutation.rubricLabel}
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">
                  {mutation.date}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active State Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Legal Status & Corporate Governance at this point in time */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {activeMutation.rubric} · {activeMutation.canton}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Ref: {activeMutation.publicationId}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1.5">
                  {activeMutation.rubricLabel}
                </h3>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono text-slate-400">Gazette Publication Date</div>
                <div className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                  {activeMutation.date}
                </div>
              </div>
            </div>

            {/* Official Summary */}
            <div className="space-y-1">
              <span className="text-xs font-mono text-slate-400 uppercase">
                Official Gazette Notice Summary:
              </span>
              <p className="text-xs sm:text-sm text-slate-200 bg-slate-950 p-3 rounded border border-slate-800 leading-relaxed font-sans">
                {activeMutation.summary}
              </p>
            </div>

            {/* Governance & Signatures Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Authorized Signatories */}
              <div className="bg-slate-950 border border-slate-800 rounded p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400 uppercase">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span>Authorized Signatories:</span>
                </div>
                {activeMutation.signatoryPowers.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {activeMutation.signatoryPowers.map((sig, i) => (
                      <div key={i} className="text-xs border-b border-slate-800/80 pb-2 last:border-0 last:pb-0">
                        <div className="font-semibold text-slate-200">{sig.person}</div>
                        <div className="flex items-center justify-between text-slate-400 font-mono mt-0.5">
                          <span>{sig.role}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                            sig.power === 'signature_individuelle' 
                              ? 'bg-amber-950 text-amber-300 border border-amber-800' 
                              : 'bg-blue-950 text-blue-300 border border-blue-800'
                          }`}>
                            {sig.power.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-red-400/90 py-2 font-mono">
                    Zero active signatories. Entity dissolved or under bankruptcy administration.
                  </div>
                )}
              </div>

              {/* Statutory Auditor & Red Flag */}
              <div className="bg-slate-950 border border-slate-800 rounded p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400 uppercase">
                  <ShieldX className="w-4 h-4 text-indigo-400" />
                  <span>Statutory Auditor Status:</span>
                </div>
                <div className="pt-1 space-y-2">
                  <div className="text-xs font-medium text-slate-200">
                    {activeMutation.statutoryAuditor}
                  </div>
                  {activeMutation.statutoryAuditor.includes('AUCUN') ? (
                    <div className="p-2 rounded bg-red-950/40 border border-red-900/40 text-xs text-red-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>
                        Carence d'organisation: Under Art. 731b of the Swiss Code of Obligations, an AG/SA without a statutory auditor must be dissolved by the court if uncorrected within 30 days.
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Standard statutory compliance during this operational phase.
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Domicile & Share Capital Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
              <div className="p-3 rounded bg-slate-950 border border-slate-800 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 font-mono block">Registered Domicile:</span>
                  <span className="text-slate-200">{activeMutation.domicileAddress}</span>
                  {activeMutation.isVirtualOffice && (
                    <span className="text-[10px] font-mono text-amber-400 block mt-0.5">
                      ⚠ Domiciliation Fiduciary Address (Shared shell locus)
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded bg-slate-950 border border-slate-800 flex items-start gap-2">
                <Building className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 font-mono block">Statutory Capital:</span>
                  <span className="text-slate-200 font-mono">{activeMutation.registeredCapital}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Raw SHAB XML Payload */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <h4 className="text-xs font-mono font-bold text-white uppercase">
                Official SHAB XML Payload:
              </h4>
            </div>
            <p className="text-xs text-slate-400">
              Raw structured XML served by <code className="text-slate-300">shab.ch/api/v1/publications/xml</code>.
            </p>
            <pre className="p-3 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-indigo-200/90 overflow-x-auto leading-relaxed max-h-72">
              {activeMutation.xmlPayloadSnippet}
            </pre>
          </div>

          <div className="border-t border-slate-800 pt-3 text-xs text-slate-400 space-y-1">
            <div className="font-semibold text-slate-300">Investigative Takeaway:</div>
            <p className="text-slate-400 text-xs leading-normal">
              Notice the shift from sole signature (Jean-Marc Delacroix in 1999) to dual collective signature in 2004, followed by the complete loss of an auditor in 2016 which directly precipitated the judicial liquidation under Art. 731b CO in 2019.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};
