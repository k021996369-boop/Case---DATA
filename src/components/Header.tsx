/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  Network,
  Clock,
  FileCheck2,
  Coins,
  FolderLock,
  FileText,
  Scale,
  Search,
  User,
  GitFork,
  CheckSquare,
  LogOut,
  HardDrive,
  BookOpen,
  Fingerprint,
  Menu,
  X,
  Compass
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type ActiveTab =
  | 'discovery'
  | 'court_search'
  | 'stage0'
  | 'nric_verify'
  | 'graph'
  | 'trace'
  | 'control'
  | 'sof'
  | 'sanctions'
  | 'lineage'
  | 'timeline'
  | 'validator'
  | 'reconciliation'
  | 'vault'
  | 'tickets'
  | 'tasks'
  | 'drive'
  | 'matrix'
  | 'governance'
  | 'walkthrough'
  | 'report';

interface NavItem {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'discovery', label: 'Reverse Discovery', shortLabel: 'Discovery', icon: Compass, iconColor: 'text-sky-400' },
  { id: 'court_search', label: 'Court Search Log', shortLabel: 'Court Log', icon: Scale, iconColor: 'text-amber-400' },
  { id: 'nric_verify', label: 'NRIC & Gazette Verify', shortLabel: 'NRIC & Gazette', icon: Fingerprint, iconColor: 'text-rose-400' },
  { id: 'stage0', label: 'Stage 0 Gate', shortLabel: 'Stage 0', icon: Search, iconColor: 'text-amber-400' },
  { id: 'vault', label: 'Cloud Vault & OCR', shortLabel: 'Cloud Vault', icon: FolderLock, iconColor: 'text-purple-400' },
  { id: 'lineage', label: 'Ministerial Lineage', shortLabel: 'Gazettes & Lineage', icon: User, iconColor: 'text-rose-400' },
  { id: 'walkthrough', label: 'Case Walkthrough', shortLabel: 'Walkthrough', icon: BookOpen, iconColor: 'text-amber-400' },
  { id: 'graph', label: 'Entity Graph', shortLabel: 'Entity Graph', icon: Network, iconColor: 'text-blue-400' },
  { id: 'trace', label: 'Asset Trace & CIMB', shortLabel: 'Asset Trace', icon: GitFork, iconColor: 'text-emerald-400' },
  { id: 'control', label: 'Control & Loops', shortLabel: 'Control', icon: ShieldAlert, iconColor: 'text-red-400' },
  { id: 'sof', label: 'Source of Funds', shortLabel: 'Source of Funds', icon: Coins, iconColor: 'text-amber-400' },
  { id: 'sanctions', label: 'OpenSanctions & PEPs', shortLabel: 'OpenSanctions', icon: ShieldAlert, iconColor: 'text-purple-400' },
  { id: 'timeline', label: 'Mutation Timeline', shortLabel: 'Timeline', icon: Clock, iconColor: 'text-indigo-400' },
  { id: 'validator', label: 'Forensic Gate', shortLabel: 'Forensic Gate', icon: FileCheck2, iconColor: 'text-emerald-400' },
  { id: 'reconciliation', label: 'Money Reconciliation', shortLabel: 'Reconciliation', icon: Coins, iconColor: 'text-yellow-400' },
  { id: 'tickets', label: 'Legal Tickets', shortLabel: 'Legal Tickets', icon: Scale, iconColor: 'text-orange-400' },
  { id: 'tasks', label: 'Google Tasks', shortLabel: 'Tasks', icon: CheckSquare, iconColor: 'text-blue-400' },
  { id: 'drive', label: 'Drive & Slides', shortLabel: 'Drive & Slides', icon: HardDrive, iconColor: 'text-amber-400' },
  { id: 'matrix', label: 'Access Matrix', shortLabel: 'Access Matrix', icon: Scale, iconColor: 'text-cyan-400' },
  { id: 'governance', label: 'Governance & RBAC', shortLabel: 'Governance', icon: ShieldAlert, iconColor: 'text-teal-400' }
];

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenReport: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, onOpenReport }) => {
  const { user, signIn, signOut, isSigningIn } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Row — carefully sized so 320px+ phones never clip buttons */}
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4 min-w-0">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-inner shrink-0">
              <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
            </div>
            <span className="font-extrabold tracking-tight text-sm sm:text-base xl:text-lg text-white font-sans whitespace-nowrap">
              <span className="sm:hidden">ARCHON</span>
              <span className="hidden sm:inline">ARCHON FORENSIC</span>
            </span>
          </div>

          {/* Desktop Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto py-2 text-xs font-medium min-w-0 flex-1 mx-2">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${item.iconColor}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                title={`Signed in as ${user.email || 'user'} — click to sign out`}
                className="flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2 text-xs font-mono text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded transition-colors whitespace-nowrap"
              >
                <span className="max-w-[72px] truncate hidden sm:inline">
                  {user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Account'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signIn()}
                disabled={isSigningIn}
                className="flex items-center px-2 py-1.5 sm:px-2.5 sm:py-2 text-[11px] sm:text-xs font-medium text-[#1f1f1f] bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <span>{isSigningIn ? '...' : 'Sign in'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenReport();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded transition-colors shadow-sm whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Report</span>
              <span className="hidden sm:inline">Audit Report</span>
            </button>

            {/* Mobile / Tablet All-Sections Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label="Toggle all workspace sections"
              aria-expanded={mobileMenuOpen}
              className="flex lg:hidden items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded transition-colors whitespace-nowrap"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 text-amber-400" /> : <Menu className="w-4 h-4 text-amber-400" />}
              <span className="hidden sm:inline">Sections</span>
            </button>
          </div>
        </div>

        {/* Always-Visible Mobile / Tablet Horizontal Section Strip */}
        <nav
          aria-label="Mobile workspace navigation"
          className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-2.5 pt-1 text-xs font-medium border-t border-slate-800/80"
        >
          {NAV_ITEMS.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`px-2.5 py-1.5 rounded whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                }`}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Expandable Full Grid Menu on Mobile / Tablet */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 py-3 max-h-[65vh] overflow-y-auto">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
              All Workspace Sections ({NAV_ITEMS.length + 1})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs border transition-colors min-w-0 ${
                      isActive
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-semibold'
                        : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconColor}`} />
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onOpenReport();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-semibold bg-amber-400 text-slate-950 border border-amber-300"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Audit Report</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
