/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { INITIAL_LEGAL_TICKETS } from '../data/caseStudyData';
import { LegalTaskTicket, JurisdictionCode } from '../types/forensic';
import { 
  FileCheck2, 
  Scale, 
  Copy, 
  Check, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Plus,
  Send
} from 'lucide-react';

export const LegalTaskTicketsView: React.FC = () => {
  const [tickets, setTickets] = useState<LegalTaskTicket[]>(INITIAL_LEGAL_TICKETS);
  const [selectedTicket, setSelectedTicket] = useState<LegalTaskTicket>(INITIAL_LEGAL_TICKETS[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterJur, setFilterJur] = useState<'ALL' | JurisdictionCode>('ALL');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStatusChange = (id: string, newStatus: LegalTaskTicket['status']) => {
    setTickets(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
    if (selectedTicket.id === id) {
      setSelectedTicket(prev => ({ ...prev, status: newStatus }));
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (filterJur !== 'ALL' && t.targetJurisdiction !== filterJur) return false;
    return true;
  });

  const getStatusBadge = (status: LegalTaskTicket['status']) => {
    switch (status) {
      case 'FILED_PENDING_RESPONSE':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
            <Clock className="w-3 h-3 text-amber-400" />
            FILED (PENDING)
          </span>
        );
      case 'DRAFTED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
            <FileText className="w-3 h-3 text-slate-400" />
            DRAFTED
          </span>
        );
      case 'CERTIFICATE_ISSUED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            ISSUED
          </span>
        );
      case 'DISMISSED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
            DISMISSED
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
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Formal Legal Verification Task Tickets (Layer 7 Defense)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Standard operating tickets for legally gated corporate data (Swiss cantonal certified extracts, Federal MLAT questionnaires, Cayman BOTA petitions, Malaysian s.56 notices).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-xs font-mono">
            {(['ALL', 'CH', 'KY', 'MY'] as const).map(j => (
              <button
                key={j}
                onClick={() => setFilterJur(j)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  filterJur === j ? 'bg-slate-800 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {j}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Tickets List & Formal Letter Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Tickets Queue */}
        <div className="lg:col-span-1 space-y-3">
          <div className="text-xs font-mono text-slate-400 uppercase tracking-wider px-1">
            Active Legal Verification Requests ({filteredTickets.length}):
          </div>

          <div className="space-y-2">
            {filteredTickets.map(ticket => {
              const isSelected = selectedTicket.id === ticket.id;

              return (
                <div
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-slate-800/80 border-amber-500/50 shadow-md ring-1 ring-amber-500/20' 
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-bold">
                      {ticket.targetJurisdiction}
                    </span>
                    {getStatusBadge(ticket.status)}
                  </div>

                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {ticket.title}
                  </h4>

                  <div className="text-[10px] font-mono text-slate-400 mt-2 truncate">
                    Docket: {ticket.referenceDocket}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Formal Draft Inspector & Actions */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300">
                  {selectedTicket.targetJurisdiction} · {selectedTicket.referenceDocket}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Updated: {selectedTicket.lastUpdated}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1.5">
                {selectedTicket.title}
              </h3>
            </div>

            {/* Change Status Dropdown / Controls */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-500">Status:</span>
              <select
                value={selectedTicket.status}
                onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value as LegalTaskTicket['status'])}
                className="bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
              >
                <option value="DRAFTED">DRAFTED</option>
                <option value="FILED_PENDING_RESPONSE">FILED (PENDING)</option>
                <option value="CERTIFICATE_ISSUED">CERTIFICATE ISSUED</option>
                <option value="DISMISSED">DISMISSED</option>
              </select>
            </div>
          </div>

          {/* Legal Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-950 p-4 rounded border border-slate-800">
            <div>
              <span className="text-slate-500 font-mono block">Addressed Authority:</span>
              <span className="text-slate-200 font-medium">{selectedTicket.authorityOrCourt}</span>
            </div>
            <div>
              <span className="text-slate-500 font-mono block">Governing Statutory Basis:</span>
              <span className="text-amber-300 font-mono">{selectedTicket.legalBasis}</span>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-slate-900">
              <span className="text-slate-500 font-mono block">Evidentiary Objective:</span>
              <span className="text-slate-300">{selectedTicket.objective}</span>
            </div>
          </div>

          {/* Formal Draft Letter Body */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase font-semibold">
                Formal Statutory Filing Draft Text:
              </span>
              <button
                onClick={() => copyToClipboard(selectedTicket.formalDraftText, selectedTicket.id)}
                className="flex items-center gap-1.5 text-xs font-mono text-amber-400 hover:text-amber-300 transition-colors"
              >
                {copiedId === selectedTicket.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === selectedTicket.id ? 'Copied' : 'Copy Draft'}</span>
              </button>
            </div>

            <pre className="p-4 bg-slate-950 border border-slate-800 rounded text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
              {selectedTicket.formalDraftText}
            </pre>
          </div>

        </div>

      </div>

    </div>
  );
};
