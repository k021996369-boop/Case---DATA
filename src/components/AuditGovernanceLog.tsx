/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { INITIAL_AUDIT_LOGS } from '../data/caseStudyData';
import { AuditLogEntry, InvestigatorRole } from '../types/forensic';
import { 
  ShieldCheck, 
  Lock, 
  Eye, 
  EyeOff, 
  UserCheck, 
  FileCheck2, 
  History,
  Download,
  Check
} from 'lucide-react';

interface AuditGovernanceLogProps {
  currentRole: InvestigatorRole;
  onRoleChange: (role: InvestigatorRole) => void;
}

export const AuditGovernanceLog: React.FC<AuditGovernanceLogProps> = ({ currentRole, onRoleChange }) => {
  const [logs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [maskPii, setMaskPii] = useState(true);

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-indigo-500/10 text-indigo-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Security, RBAC & Immutable Audit Governance (Layer 6)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Cryptographic append-only chain of custody, field-level PII obfuscation, and statutory compliance (Swiss FADP, Malaysia PDPA, Cayman DPA).
              </p>
            </div>
          </div>

          {/* Active Role Selector */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded border border-slate-800 text-xs font-mono">
            <span className="text-slate-500 px-1">Role:</span>
            {(['LEAD_INVESTIGATOR', 'FORENSIC_ACCOUNTANT', 'COMPLIANCE_OFFICER', 'JUDICIAL_COUNSEL'] as const).map(role => (
              <button
                key={role}
                onClick={() => onRoleChange(role)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  currentRole === role
                    ? 'bg-indigo-950 text-indigo-300 font-bold border border-indigo-800'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {role.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Statutory Privacy & Data Governance Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
        <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="text-slate-400 font-bold flex items-center justify-between">
            <span>SWITZERLAND (FADP / LPD)</span>
            <span className="text-emerald-400">SR 235.1</span>
          </div>
          <p className="text-slate-300 font-sans text-xs">
            Purpose-limitation enforced: Personal corporate records held in evidentiary quarantine pending judicial rogatory execution.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="text-slate-400 font-bold flex items-center justify-between">
            <span>MALAYSIA (PDPA 2010)</span>
            <span className="text-blue-400">Act 709</span>
          </div>
          <p className="text-slate-300 font-sans text-xs">
            Section 45 statutory exemption active for ongoing judicial proceedings and court injunction compliance.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="text-slate-400 font-bold flex items-center justify-between">
            <span>CAYMAN ISLANDS (DPA)</span>
            <span className="text-purple-400">DPA 2017</span>
          </div>
          <p className="text-slate-300 font-sans text-xs">
            Section 19 legal proceedings exemption invoked for BOTA legitimate-interest grand court application.
          </p>
        </div>
      </div>

      {/* PII Masking & Security Sandbox Control */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">
              Field-Level PII Encryption & Redaction Gate
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Mask national ID numbers (NRIC), passport details, and unverified bank coordinates for court disclosure bundles.
          </p>
        </div>

        <button
          onClick={() => setMaskPii(!maskPii)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-mono border transition-colors ${
            maskPii 
              ? 'bg-emerald-950 text-emerald-300 border-emerald-800' 
              : 'bg-amber-950 text-amber-300 border-amber-800'
          }`}
        >
          {maskPii ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{maskPii ? 'PII MASKING: ACTIVE (ENCRYPTED)' : 'PII MASKING: EXPOSED'}</span>
        </button>
      </div>

      {/* Immutable Append-Only Audit Log */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-semibold text-white">
              Immutable Chain-of-Custody Event Log
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Append-Only Provenance
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                <th className="py-2.5 px-3">Timestamp (UTC)</th>
                <th className="py-2.5 px-3">Investigator Role</th>
                <th className="py-2.5 px-3">Action Type</th>
                <th className="py-2.5 px-3">Forensic Event Summary</th>
                <th className="py-2.5 px-3">Cryptographic Digest / Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-3 px-3 font-semibold text-indigo-300">{log.role.replace(/_/g, ' ')}</td>
                  <td className="py-3 px-3">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-sans text-slate-200">{log.summary}</td>
                  <td className="py-3 px-3">
                    <span className="text-[10px] text-slate-500 truncate max-w-[150px] inline-block font-mono select-all">
                      {maskPii && log.hashReference && log.hashReference.length > 20
                        ? log.hashReference.substring(0, 10) + '...' + log.hashReference.substring(log.hashReference.length - 8)
                        : log.hashReference || 'N/A'}
                    </span>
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
