/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  INITIAL_EDGES,
  INITIAL_ENTITIES
} from '../data/caseStudyData';
import {
  parseMalaysianNricDetails,
  runLocalAssetTraceQuery
} from '../services/forensicValidators';
import {
  AssetTraceQueryResult,
  CimbAccountClosureIntake,
  EvidenceTier,
  ProcessChecklistStep
} from '../types/forensic';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileText,
  GitFork,
  Landmark,
  Lock,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Cloud,
  CheckSquare
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  listChecklistRecords,
  loadCaseIntake,
  saveCaseIntake,
  upsertChecklistCompletion,
  upsertChecklistGoogleTaskLink
} from '../services/evidenceArchiveService';
import { createTask, TasksApiError } from '../services/googleTasksService';

const INTAKE_STORAGE_KEY = 'archon_cimb_intake_v1';
const CHECKLIST_STORAGE_KEY = 'archon_resolution_checklist_v1';

const DEFAULT_INTAKE: CimbAccountClosureIntake = {
  nricInput: '960906085839',
  eventYear: '2017',
  bankName: 'CIMB Bank Berhad',
  accountType: 'Personal Savings Account',
  branchOrCity: '',
  closureDate: '',
  bankCallSummary:
    'Bank called asking for information regarding a large incoming amount that landed in the savings account. Account holder had no prior knowledge of the transfer.',
  closingChequeAmountMyr: '20.00',
  chequeReference: '',
  policeReportRef: '',
  bnmTicketRef: '',
  cimbCaseRef: '',
  statementObtained: false,
  userNotes:
    'Account was closed by the bank in 2017. Bank indicated a closing cheque would be issued for remaining balance held; only MYR 20.00 (typical minimum balance) was received via closing cheque.',
  lastSavedAt: ''
};

const DEFAULT_CHECKLIST: ProcessChecklistStep[] = [
  {
    id: 'step-cimb-statement',
    phase: 'MY_BANK_RECORDS',
    title: 'Request Official 2017 Account Statement & Incoming Transfer Ledger',
    authority: 'CIMB Bank Berhad (Branch / Customer Resolution Unit)',
    legalBasis: 'Account Holder Right to Own Records & FSA 2013 s.133(2)',
    actionDetail:
      'Submit a written request in person (with original MyKad) for archived 2017 statements, the exact date/amount/remitter name of the large incoming credit, whether the funds were reversed/returned/frozen, and the closure notice reason.',
    evidenceToCollect:
      'Stamped acknowledgement copy, archived bank statement PDF/printout, inward remittance / RENTAS / IBG / SWIFT reference (if any), and closure letter.',
    completed: false
  },
  {
    id: 'step-cimb-cheque',
    phase: 'MY_BANK_RECORDS',
    title: 'Reconcile the MYR 20.00 Closing Cheque & Hold/Reversal Entry',
    authority: 'CIMB Bank Berhad (Operations / Cheque Records)',
    legalBasis: 'Banking Record Retention (minimum 7 years under AMLA 2001 s.17)',
    actionDetail:
      'Note that Malaysian banks generally retain transaction records for at least 7 years (for 2017 accounts, request promptly as archival purge windows may apply). Confirm in writing whether the incoming amount was returned to sender, transferred out, or seized prior to issuing the RM 20.00 closing cheque.',
    evidenceToCollect:
      'Copy/photo of RM 20.00 banker’s cheque or clearing advice, final ledger balance sheet before account closure, and written confirmation of account status.',
    completed: false
  },
  {
    id: 'step-pdpa-dsar',
    phase: 'MY_BANK_RECORDS',
    title: 'File Personal Data Access Request (PDPA 2010)',
    authority: 'CIMB Bank Data Protection Officer (DPO)',
    legalBasis: 'Personal Data Protection Act 2010 (Act 709) s.30',
    actionDetail:
      'Request access to personal data processed in connection with the 2017 closure, including date/time logs of the bank inquiry call, correspondence sent to your address, and internal closure classification notes (subject to statutory tip-off exemptions).',
    evidenceToCollect:
      'Written PDPA response letter, call log dates (if disclosed), and any reference numbers tied to your NRIC.',
    completed: false
  },
  {
    id: 'step-pdrm-report',
    phase: 'MY_ESCALATION',
    title: 'Lodge a Protective PDRM Police Report (No-Knowledge Record)',
    authority: 'Polis Diraja Malaysia (PDRM) — Commercial Crime / Local Station',
    legalBasis: 'Evidentiary preservation for unauthorized account activity / identity misuse',
    actionDetail:
      'If you still have no explanation for the large incoming credit or suspect someone used your account/identity, lodge a factual police report documenting the 2017 call, closure, and RM 20.00 cheque without speculating on external parties.',
    evidenceToCollect:
      'Certified true copy of the police report (Repot Polis), investigating officer contact, and report number.',
    completed: false
  },
  {
    id: 'step-bnm-link',
    phase: 'MY_ESCALATION',
    title: 'Escalate Unresolved Record Requests to BNMTELELINK & Ombudsman',
    authority: 'Bank Negara Malaysia (BNMTELELINK) / Financial Markets Ombudsman Service',
    legalBasis: 'BNM Financial Consumer Protection & Complaint Handling Framework',
    actionDetail:
      'After obtaining CIMB’s formal written response (or if no response arrives within the complaint window), submit an inquiry via BNM’s eLINK portal attaching your CIMB complaint reference, MyKad verification, and RM 20.00 cheque details.',
    evidenceToCollect:
      'BNM eLINK ticket number, CIMB final reply letter, and Ombudsman eligibility confirmation (noting statutory time limits may apply for 2017 events).',
    completed: false
  },
  {
    id: 'step-ssm-self-check',
    phase: 'MY_IDENTITY_CHECK',
    title: 'Check Your Own NRIC Against SSM, Courts & Insolvency',
    authority: 'SSM e-Info / e-Kehakiman / Jabatan Insolvensi Malaysia (MdI)',
    legalBasis: 'Self-audit of public corporate & litigation registries',
    actionDetail:
      'Run an official direct search using your own exact NRIC (960906-08-5839) on SSM e-Info (to confirm no unexpected directorships or companies exist), e-Kehakiman (civil cases), and MdI (bankruptcy check). Keep receipts and PDFs inside your local Evidence Vault.',
    evidenceToCollect:
      'Official SSM personal profile PDF (or negative result screenshot), MdI status slip, and e-Kehakiman search printout.',
    completed: false
  },
  {
    id: 'step-nric-disambig',
    phase: 'MY_IDENTITY_CHECK',
    title: 'Verify State Code & Prevent False-Positive NRIC Merging',
    authority: 'Local Case Record / JPN (if needed)',
    legalBasis: 'National Registration Act 1959 (Act 78) — NRIC structure YYMMDD-PB-###G',
    actionDetail:
      'Confirm the deterministic distinction between your NRIC (960906-08-5839, state code 08 = Perak) and the unrelated/separate demo fixture ID in this workspace (891014-14-5231, state code 14 = W.P. Kuala Lumpur). Do not merge profiles in external complaints without certified documentary proof.',
    evidenceToCollect:
      'Copy of own MyKad (front/back watermarked for official submission only) and separate evidence folder per distinct NRIC.',
    completed: false
  },
  {
    id: 'step-ch-neg-cert',
    phase: 'CROSS_BORDER_LEGAL',
    title: 'Understand Swiss Registry Ceiling & Optional Negative Certificate',
    authority: 'Registre du Commerce du Canton de Genève (RC GE)',
    legalBasis: 'Swiss ORC Art. 11 & Swiss TLPA / TJPG (SR 955.3, closed to public)',
    actionDetail:
      'Only if a real-world document explicitly cites a Geneva SA entity: verify existence first via Zefix/SHAB or order a certified negative search certificate. No app or individual can directly query private Swiss SA shareholder registers or Swiss bank accounts; bank tracing requires formal MLAT (IMAC SR 351.1) initiated by state authorities.',
    evidenceToCollect:
      'Official Zefix lookup PDF, or certified RC Genève negative certificate if commissioned via Swiss counsel.',
    completed: false
  },
  {
    id: 'step-ky-bota',
    phase: 'CROSS_BORDER_LEGAL',
    title: 'Understand Cayman Islands BOTA 2023 Access Ceiling',
    authority: 'Cayman Islands General Registry (CORIS) / Grand Court',
    legalBasis: 'Beneficial Ownership Transparency Act 2023 (BOTA)',
    actionDetail:
      'Cayman private trust deeds are not publicly searchable. If a verified remittance (MT103) from CIMB actually points to a specific Cayman company number, consult qualified counsel on whether a legitimate-interest request or court discovery applies.',
    evidenceToCollect:
      'Verified SWIFT MT103 / bank wire advice naming an actual Cayman entity (never rely on uncorroborated spreadsheets or AI summaries).',
    completed: false
  }
];

const TIER_STYLE: Record<EvidenceTier, { badge: string; label: string }> = {
  T1_OFFICIAL_REGISTRY: {
    badge: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    label: 'T1 Official'
  },
  T2_THIRD_PARTY_PRIMARY: {
    badge: 'bg-blue-950 text-blue-300 border-blue-800',
    label: 'T2 Primary'
  },
  T3_SECONDARY_OPEN_SOURCE: {
    badge: 'bg-amber-950 text-amber-300 border-amber-800',
    label: 'T3 Open Source'
  },
  T4_UNCORROBORATED: {
    badge: 'bg-red-950 text-red-300 border-red-800',
    label: 'T4 Uncorroborated'
  }
};

const PHASE_META: Record<
  ProcessChecklistStep['phase'],
  { label: string; color: string }
> = {
  MY_BANK_RECORDS: {
    label: 'Phase 1 · Malaysia Bank Records & Reconciliation',
    color: 'text-amber-300'
  },
  MY_ESCALATION: {
    label: 'Phase 2 · Police, BNMTELELINK & Ombudsman',
    color: 'text-red-300'
  },
  MY_IDENTITY_CHECK: {
    label: 'Phase 3 · Personal Registry & NRIC Anti-Collision Audit',
    color: 'text-emerald-300'
  },
  CROSS_BORDER_LEGAL: {
    label: 'Phase 4 · Cross-Border Legal Walls (CH / KY)',
    color: 'text-blue-300'
  }
};

export const CrossBorderTraceView: React.FC = () => {
  const [subTab, setSubTab] = useState<'trace' | 'cimb' | 'process' | 'letters'>('trace');

  // Graph trace selector state
  const [sourceId, setSourceId] = useState<string>('company:archon-holdings-sa-geneva');
  const [targetId, setTargetId] = useState<string>('company:apex-meridian-capital-ky');
  const [traceResult, setTraceResult] = useState<AssetTraceQueryResult>(() =>
    runLocalAssetTraceQuery(
      INITIAL_ENTITIES,
      INITIAL_EDGES,
      'company:archon-holdings-sa-geneva',
      'company:apex-meridian-capital-ky'
    )
  );

  // User-supplied 2017 CIMB intake state (persisted in localStorage)
  const [intake, setIntake] = useState<CimbAccountClosureIntake>(() => {
    try {
      const saved = localStorage.getItem(INTAKE_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CimbAccountClosureIntake) : DEFAULT_INTAKE;
    } catch {
      return DEFAULT_INTAKE;
    }
  });
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Interactive process checklist (persisted in localStorage)
  const [checklist, setChecklist] = useState<ProcessChecklistStep[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ProcessChecklistStep[]) : DEFAULT_CHECKLIST;
    } catch {
      return DEFAULT_CHECKLIST;
    }
  });

  const { user, accessToken, authReady, invalidateAccessToken } = useAuth();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [linkedTaskIds, setLinkedTaskIds] = useState<Record<string, string>>({});
  const [pushingStepId, setPushingStepId] = useState<string | null>(null);

  // Sync checklist changes locally
  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checklist));
    } catch {
      // Ignore storage quota errors
    }
  }, [checklist]);

  // Load saved cloud intake & checklist when authenticated
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    let cancelled = false;
    (async () => {
      try {
        const [cloudIntake, cloudSteps] = await Promise.all([
          loadCaseIntake(user.uid),
          listChecklistRecords(user.uid)
        ]);
        if (cancelled) return;
        if (cloudIntake) {
          setIntake(cloudIntake);
        }
        if (cloudSteps.length > 0) {
          const doneMap = new Map(cloudSteps.map(s => [s.stepKey, s.completed]));
          const taskMap: Record<string, string> = {};
          cloudSteps.forEach(s => {
            if (s.googleTaskId) taskMap[s.stepKey] = s.googleTaskId;
          });
          setLinkedTaskIds(taskMap);
          setChecklist(prev =>
            prev.map(step =>
              doneMap.has(step.id) ? { ...step, completed: doneMap.get(step.id)! } : step
            )
          );
        }
      } catch (err) {
        console.error('Failed to sync cloud case records:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  const userNricParsed = useMemo(
    () => parseMalaysianNricDetails(intake.nricInput),
    [intake.nricInput]
  );

  const demoNricParsed = useMemo(
    () => parseMalaysianNricDetails('891014-14-5231'),
    []
  );

  const handleRunTrace = () => {
    const result = runLocalAssetTraceQuery(INITIAL_ENTITIES, INITIAL_EDGES, sourceId, targetId);
    setTraceResult(result);
  };

  const handlePresetTrace = (src: string, tgt: string) => {
    setSourceId(src);
    setTargetId(tgt);
    setTraceResult(runLocalAssetTraceQuery(INITIAL_ENTITIES, INITIAL_EDGES, src, tgt));
  };

  const handleSaveIntake = async () => {
    const updated: CimbAccountClosureIntake = {
      ...intake,
      lastSavedAt: new Date().toISOString()
    };
    setIntake(updated);
    try {
      localStorage.setItem(INTAKE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }

    if (user?.uid) {
      setIsSyncingCloud(true);
      try {
        await saveCaseIntake(user.uid, updated);
        setSaveNotice('Saved locally and synced to cloud.');
      } catch (err) {
        setSaveNotice(
          err instanceof Error ? 'Saved locally (cloud sync failed).' : 'Cloud sync error.'
        );
      } finally {
        setIsSyncingCloud(false);
      }
    } else {
      setSaveNotice('Saved locally in browser storage.');
    }
    setTimeout(() => setSaveNotice(null), 3000);
  };

  const handleToggleStep = (id: string) => {
    const target = checklist.find(s => s.id === id);
    const nextCompleted = target ? !target.completed : false;
    setChecklist(prev => prev.map(s => (s.id === id ? { ...s, completed: nextCompleted } : s)));
    if (user?.uid && target) {
      void upsertChecklistCompletion(user.uid, target, nextCompleted).catch(err =>
        console.error('Cloud checklist update failed:', err)
      );
    }
  };

  const handlePushStepToGoogleTasks = async (step: ProcessChecklistStep) => {
    if (!accessToken || !user?.uid) return;
    setPushingStepId(step.id);
    try {
      const created = await createTask(accessToken, '@default', {
        title: step.title,
        notes: `${step.authority} — ${step.legalBasis}\n\n${step.actionDetail}\n\nEvidence: ${step.evidenceToCollect}`
      });
      setLinkedTaskIds(prev => ({ ...prev, [step.id]: created.id }));
      await upsertChecklistGoogleTaskLink(user.uid, step, created.id);
      setSaveNotice(`Added "${step.title}" to Google Tasks.`);
      setTimeout(() => setSaveNotice(null), 3000);
    } catch (err) {
      if (err instanceof TasksApiError && err.status === 401) {
        invalidateAccessToken();
      }
      setSaveNotice(err instanceof Error ? err.message : 'Could not create Google Task.');
      setTimeout(() => setSaveNotice(null), 3500);
    } finally {
      setPushingStepId(null);
    }
  };

  const handleResetChecklist = () => {
    setChecklist(DEFAULT_CHECKLIST);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleExportLocalCaseBundle = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      environmentNote:
        'Local case-management export only. No live connections to banks, courts, or registries.',
      userSuppliedIntake: intake,
      nricFormatValidation: userNricParsed,
      resolutionChecklist: checklist,
      lastLocalGraphTrace: traceResult
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `case-trace-cimb-intake-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedCount = checklist.filter(s => s.completed).length;
  const progressPct = Math.round((completedCount / checklist.length) * 100);

  const swissEntities = INITIAL_ENTITIES.filter(e => e.jurisdiction === 'CH');
  const targetEntities = INITIAL_ENTITIES.filter(
    e => e.jurisdiction === 'KY' || e.jurisdiction === 'MY'
  );

  // Draft letters built dynamically from user-supplied intake fields
  const letterTemplates = useMemo(() => {
    const nricDisplay = userNricParsed.formatted || intake.nricInput;
    const today = new Date().toISOString().split('T')[0];

    return [
      {
        id: 'letter-cimb',
        title: 'CIMB Bank — Written Request for Closed 2017 Account Records & Remittance Details',
        recipient: 'Customer Resolution Unit / Home Branch — CIMB Bank Berhad',
        body: `Date: ${today}
To: Customer Resolution Unit / Branch Manager
CIMB Bank Berhad
Branch / City: ${intake.branchOrCity || '[Insert Branch Name / City]'}

Subject: Formal Request for Archived Account Statement, Closure Basis & Incoming Transfer Details (${intake.eventYear} Savings Account)

Account Holder NRIC: ${nricDisplay}
Account Type: ${intake.accountType}
Approximate Closure Date: ${intake.closureDate || '[Insert Date if Known / 2017]'}
Closing Cheque Received: MYR ${intake.closingChequeAmountMyr || '20.00'}${intake.chequeReference ? ` (Cheque Ref: ${intake.chequeReference})` : ''}

Dear Sir / Madam,

I am writing as the former account holder of the above savings account, which was closed by the bank in ${intake.eventYear} following a telephone inquiry regarding a large incoming credit that I had no prior knowledge of. Although I was informed a closing cheque would be issued for the remaining balance held, I received only MYR ${intake.closingChequeAmountMyr || '20.00'}.

Please provide in writing, subject to your record-retention policy and applicable law:
1. Confirmation of the account opening date, exact closure date, and stated reason for closure.
2. Archived account statements for ${intake.eventYear} up to the closure date (including any hold, reversal, debit, or return-to-sender entries).
3. Details of the incoming transaction referenced during the ${intake.eventYear} call (value date, amount, currency, and remitting bank/source reference, if legally disclosable to me as account holder).
4. Reconciliation showing how the final MYR ${intake.closingChequeAmountMyr || '20.00'} closing cheque balance was calculated.

Please reply in writing to my registered contact details with a formal complaint/reference number.

Yours faithfully,
[Your Full Legal Name]
NRIC: ${nricDisplay}
Phone / Email: [Insert Contact Details]`
      },
      {
        id: 'letter-bnm',
        title: 'Bank Negara Malaysia (BNMTELELINK) — Escalation Summary Template',
        recipient: 'BNMTELELINK / eLINK Portal (Bank Negara Malaysia)',
        body: `Subject: Escalation Request — Unresolved Closed ${intake.eventYear} CIMB Savings Account Record & Closing Balance Inquiry

Complainant NRIC: ${nricDisplay}
Financial Institution: ${intake.bankName}
Bank Complaint Ref: ${intake.cimbCaseRef || '[Insert CIMB Reference Number]'}
Police Report Ref (if filed): ${intake.policeReportRef || '[Insert PDRM Report Number / N/A]'}

Summary of Events:
- In ${intake.eventYear}, my ${intake.accountType} with ${intake.bankName} was closed by the bank after a phone inquiry regarding a large incoming amount that I did not authorize or have prior knowledge of.
- I received a closing cheque of MYR ${intake.closingChequeAmountMyr || '20.00'} only${intake.chequeReference ? ` (Ref: ${intake.chequeReference})` : ''}.
- I am requesting assistance to obtain a formal written explanation and archived statement reconciliation showing what happened to any incoming credit referenced during the closure call and confirming whether any record or liability remains associated with my NRIC (${nricDisplay}).

Attachments Checklist:
[ ] Copy of MyKad (watermarked "For BNM eLINK use only")
[ ] Copy of MYR ${intake.closingChequeAmountMyr || '20.00'} closing cheque / bank slip (if available)
[ ] Copy of written request sent to CIMB & CIMB reply (if any)
[ ] Police report copy (if filed)`
      },
      {
        id: 'letter-pdpa',
        title: 'PDPA 2010 — Data Access Request (Account Closure Metadata)',
        recipient: 'Data Protection Officer — CIMB Bank Berhad',
        body: `Date: ${today}
To: Data Protection Officer
CIMB Bank Berhad

Subject: Data Access Request under Section 30, Personal Data Protection Act 2010 (Act 709)

Requester NRIC: ${nricDisplay}
Former Account: ${intake.accountType} (Closed approx. ${intake.eventYear})

Dear Data Protection Officer,

Pursuant to Section 30 of the Personal Data Protection Act 2010, I formally request access to copies of personal data you still hold regarding my closed ${intake.eventYear} savings account, specifically:
1. Written notices, closure letters, and address/phone contact logs associated with the ${intake.eventYear} account closure.
2. Date and time metadata of customer inquiry calls logged against my profile during ${intake.eventYear}.
3. Any record corrections or dispute entries noted under NRIC ${nricDisplay}.

Please advise if any statutory fee, identity verification form, or partial exemption applies to this request, and provide a reference number.

Sincerely,
[Your Full Legal Name]
NRIC: ${nricDisplay}
Contact: [Insert Email / Mailing Address]`
      }
    ];
  }, [intake, userNricParsed.formatted]);

  return (
    <div className="space-y-6">
      {/* Header Banner + Honest Local Simulation Boundary */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                LOCAL CASE-MANAGEMENT MODE
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                No Live Bank / Registry APIs
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Saved Locally (localStorage)
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-white">
              Cross-Border Asset Trace &amp; 2017 CIMB Account Closure Process
            </h1>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Run multi-hop ownership &amp; payment queries over the local FollowTheMoney / BODS v0.4 fixture graph, record your own user-supplied 2017 CIMB closure notes for NRIC <span className="font-mono text-amber-300">{userNricParsed.formatted}</span>, and follow the step-by-step Malaysia–Switzerland–Cayman verification checklist. All demo graph entities are local fixture data; this tool cannot access real bank accounts, Swiss registries, or Cayman trust files.
            </p>
          </div>

          <button
            onClick={handleExportLocalCaseBundle}
            className="flex items-center gap-2 px-3 py-2 text-xs font-mono font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Export Local JSON</span>
          </button>
        </div>

        {/* Sub-tab bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3 text-xs font-mono">
          <button
            onClick={() => setSubTab('trace')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors ${
              subTab === 'trace'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <GitFork className="w-3.5 h-3.5 text-amber-400" />
            <span>01. Local Graph Trace (CH ↔ KY)</span>
          </button>

          <button
            onClick={() => setSubTab('cimb')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors ${
              subTab === 'cimb'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Landmark className="w-3.5 h-3.5 text-emerald-400" />
            <span>02. 2017 CIMB Intake (960906-08-5839)</span>
          </button>

          <button
            onClick={() => setSubTab('process')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors ${
              subTab === 'process'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 text-blue-400" />
            <span>
              03. Full Resolution Process ({completedCount}/{checklist.length})
            </span>
          </button>

          <button
            onClick={() => setSubTab('letters')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors ${
              subTab === 'letters'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-purple-400" />
            <span>04. Formal Request Templates</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: LOCAL CROSS-BORDER GRAPH TRACE QUERY
         ===================================================================== */}
      {subTab === 'trace' && (
        <div className="space-y-6">
          {/* Query Controls */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <GitFork className="w-4 h-4 text-amber-400" />
                <span>Multi-Hop Path Query (Local Fixture Graph)</span>
              </h2>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <button
                  onClick={() =>
                    handlePresetTrace(
                      'company:archon-holdings-sa-geneva',
                      'company:apex-meridian-capital-ky'
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-700 transition-colors"
                >
                  Archon SA → Apex Meridian (KY)
                </button>
                <button
                  onClick={() =>
                    handlePresetTrace(
                      'company:archon-holdings-sa-geneva',
                      'trust:pacific-horizon-trust-ky'
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-700 transition-colors"
                >
                  Archon SA → Pacific Horizon Trust (KY)
                </button>
                <button
                  onClick={() =>
                    handlePresetTrace(
                      'company:arkion-sa-geneva',
                      'company:apex-meridian-capital-ky'
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-700 transition-colors"
                >
                  Arkion SA (GE) → Apex Meridian (KY)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-end">
              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Origin Entity (Swiss / Geneva)
                </label>
                <select
                  value={sourceId}
                  onChange={e => setSourceId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs text-slate-100 font-mono"
                >
                  {swissEntities.map(e => (
                    <option key={e.id} value={e.id}>
                      [{e.jurisdiction}] {e.name} ({e.evidenceTier.split('_')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Target Entity (Cayman / Malaysia)
                </label>
                <select
                  value={targetId}
                  onChange={e => setTargetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs text-slate-100 font-mono"
                >
                  {targetEntities.map(e => (
                    <option key={e.id} value={e.id}>
                      [{e.jurisdiction}] {e.name} ({e.evidenceTier.split('_')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1">
                <button
                  onClick={handleRunTrace}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Trace</span>
                </button>
              </div>
            </div>

            <div className="p-3 rounded bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-mono text-amber-300 font-bold">Simulation Summary: </span>
                {traceResult.summary}
              </div>
            </div>
          </div>

          {/* Trace Results */}
          {traceResult.pathsFound.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">No Connected Path in Local Graph</h3>
              <p className="text-xs text-slate-400 max-w-xl mx-auto">
                No relationship edge links these two entities in the local fixture dataset (up to 5 hops). For example, the real historical Geneva entity <strong>Arkion SA (en liquidation)</strong> has no edges linking it to Cayman or Malaysia structures.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {traceResult.pathsFound.map((path, pathIdx) => (
                <div
                  key={path.id}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-white">
                        PATH #{pathIdx + 1} ({path.hops.length} hops)
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${TIER_STYLE[path.weakestTier].badge}`}
                      >
                        Weakest Link: {TIER_STYLE[path.weakestTier].label}
                      </span>
                      {path.totalErrors > 0 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 font-bold">
                          {path.totalErrors} Validation Error(s)
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                      {path.uboVerdict.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Hops */}
                  <div className="space-y-2.5">
                    {path.hops.map(hop => (
                      <div
                        key={`${path.id}-${hop.edgeId}`}
                        className="p-3 rounded bg-slate-950 border border-slate-800 text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 font-mono">
                            <span className="text-slate-500">Hop {hop.step}:</span>
                            <span className="text-white font-semibold">{hop.fromName}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                            <span className="text-white font-semibold">{hop.toName}</span>
                          </div>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded border ${TIER_STYLE[hop.evidenceTier].badge}`}
                          >
                            {TIER_STYLE[hop.evidenceTier].label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400">
                          <span>Schema: <strong className="text-slate-200">{hop.schema}</strong></span>
                          <span>Edge: <strong className="text-slate-200">{hop.label}</strong></span>
                          <span>Doc: <strong className="text-slate-300">{hop.documentRef}</strong></span>
                          {hop.date && <span>Date: <strong className="text-slate-300">{hop.date}</strong></span>}
                          {hop.amount && (
                            <span className="text-amber-300">
                              {hop.amount.currency} {hop.amount.value.toLocaleString()} ({hop.amount.tier})
                            </span>
                          )}
                          <span className={hop.hasSha256 ? 'text-emerald-400' : 'text-red-400'}>
                            {hop.hasSha256 ? 'SHA-256 Recorded' : 'No Hash'}
                          </span>
                        </div>

                        {hop.validationErrors.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {hop.validationErrors.map(err => (
                              <span
                                key={err}
                                className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/70 text-red-300 border border-red-900"
                              >
                                {err}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Statutory Blockers */}
                  {path.legalBlockers.length > 0 && (
                    <div className="p-3.5 rounded bg-red-950/20 border border-red-900/50 space-y-1.5">
                      <div className="text-[11px] font-mono font-bold text-red-300 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Statutory Walls &amp; Evidentiary Blockers</span>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                        {path.legalBlockers.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Candidate UBO Nodes Encountered */}
          {traceResult.candidateUbos.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                Candidate Person / Trust Nodes in Local Path (Fixture Only — Not Verified Real-World UBOs)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {traceResult.candidateUbos.map(u => (
                  <div
                    key={u.entityId}
                    className="p-3.5 rounded bg-slate-950 border border-slate-800 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{u.name}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border ${TIER_STYLE[u.evidenceTier].badge}`}
                      >
                        {TIER_STYLE[u.evidenceTier].label}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      Jurisdiction: {u.jurisdiction} · Local Confidence: {u.confidenceScore}/100
                    </div>
                    <p className="text-slate-300 text-[11px]">{u.statusNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: 2017 CIMB ACCOUNT CLOSURE INTAKE (USER-SUPPLIED NOTES)
         ===================================================================== */}
      {subTab === 'cimb' && (
        <div className="space-y-6">
          {/* Anti-Collision NRIC Comparison Banner */}
          <div className="bg-slate-900 border border-emerald-800/50 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
              <UserCheck className="w-5 h-5 text-emerald-400" />
              <span>Deterministic NRIC Check &amp; Anti-Collision Safeguard</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This compares the NRIC format you entered against the separate demo fixture record in the sample case graph. Two different Malaysian state-of-birth codes (<strong className="text-emerald-300">08 Perak</strong> vs <strong className="text-amber-300">14 W.P. Kuala Lumpur</strong>) and two different birth dates confirm these are <strong>distinct identifier strings</strong> that should not be auto-merged by software.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded bg-slate-950 border border-emerald-900/60 space-y-1.5">
                <span className="text-[10px] uppercase text-emerald-400 font-bold block">
                  User-Supplied Intake Record
                </span>
                <div className="text-base font-bold text-white">{userNricParsed.formatted}</div>
                <div className="text-slate-300">DOB: {userNricParsed.dobIso || 'Invalid'}</div>
                <div className="text-emerald-300">
                  State Code {userNricParsed.stateCode}: {userNricParsed.stateName}
                </div>
                <div className="text-slate-400">
                  Gender Parity: {userNricParsed.gender || 'Unknown'}
                </div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Source: Directly entered by user (2017 CIMB savings closure note)
                </div>
              </div>

              <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-1.5">
                <span className="text-[10px] uppercase text-slate-400 font-bold block">
                  Demo Fixture Node (Sample Case Graph)
                </span>
                <div className="text-base font-bold text-slate-200">{demoNricParsed.formatted}</div>
                <div className="text-slate-400">DOB: {demoNricParsed.dobIso}</div>
                <div className="text-amber-300">
                  State Code {demoNricParsed.stateCode}: {demoNricParsed.stateName}
                </div>
                <div className="text-slate-500">Gender Parity: {demoNricParsed.gender}</div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Status: Hardcoded T4 demo fixture — NOT linked to your CIMB account
                </div>
              </div>
            </div>
          </div>

          {/* Editable Intake Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  <span>2017 CIMB Savings Account Closure — Personal Case Log</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Stored only in this browser’s <span className="font-mono">localStorage</span>. Fill in official reference numbers as you collect them from CIMB, PDRM, or BNM.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {saveNotice && (
                  <span className="text-xs font-mono text-emerald-400">{saveNotice}</span>
                )}
                <button
                  onClick={() => void handleSaveIntake()}
                  disabled={isSyncingCloud}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-bold transition-colors"
                >
                  {user ? <Cloud className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                  <span>
                    {isSyncingCloud ? 'Saving...' : user ? 'Save & Sync' : 'Save Locally'}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  NRIC (12 Digits)
                </label>
                <input
                  type="text"
                  value={intake.nricInput}
                  onChange={e => setIntake(prev => ({ ...prev, nricInput: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={intake.bankName}
                  onChange={e => setIntake(prev => ({ ...prev, bankName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Account Type
                </label>
                <input
                  type="text"
                  value={intake.accountType}
                  onChange={e => setIntake(prev => ({ ...prev, accountType: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Event Year / Closure Date
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2017-08-XX"
                  value={intake.closureDate}
                  onChange={e => setIntake(prev => ({ ...prev, closureDate: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Branch / City
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ipoh / KL"
                  value={intake.branchOrCity}
                  onChange={e => setIntake(prev => ({ ...prev, branchOrCity: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Closing Cheque Amount (MYR)
                </label>
                <input
                  type="text"
                  value={intake.closingChequeAmountMyr}
                  onChange={e =>
                    setIntake(prev => ({ ...prev, closingChequeAmountMyr: e.target.value }))
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-amber-300"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  Closing Cheque Ref No.
                </label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={intake.chequeReference}
                  onChange={e => setIntake(prev => ({ ...prev, chequeReference: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  CIMB Complaint Ref No.
                </label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={intake.cimbCaseRef}
                  onChange={e => setIntake(prev => ({ ...prev, cimbCaseRef: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-400 uppercase block">
                  PDRM Police Report / BNM eLINK Ref
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="PDRM Ref"
                    value={intake.policeReportRef}
                    onChange={e =>
                      setIntake(prev => ({ ...prev, policeReportRef: e.target.value }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
                  />
                  <input
                    type="text"
                    placeholder="BNM eLINK"
                    value={intake.bnmTicketRef}
                    onChange={e => setIntake(prev => ({ ...prev, bnmTicketRef: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <label className="text-[11px] font-mono text-slate-400 uppercase block">
                Summary of 2017 Bank Call (User Statement)
              </label>
              <textarea
                rows={2}
                value={intake.bankCallSummary}
                onChange={e => setIntake(prev => ({ ...prev, bankCallSummary: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100 leading-relaxed"
              />
            </div>

            <div className="space-y-1 text-xs">
              <label className="text-[11px] font-mono text-slate-400 uppercase block">
                Additional Notes &amp; Evidence Status
              </label>
              <textarea
                rows={3}
                value={intake.userNotes}
                onChange={e => setIntake(prev => ({ ...prev, userNotes: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100 leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={intake.statementObtained}
                  onChange={e =>
                    setIntake(prev => ({ ...prev, statementObtained: e.target.checked }))
                  }
                  className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                />
                <span>Official 2017 archived CIMB statement obtained</span>
              </label>

              {intake.lastSavedAt && (
                <span className="font-mono text-[11px] text-slate-500">
                  Last saved: {new Date(intake.lastSavedAt).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Why RM 20 closing check note */}
          <div className="bg-amber-950/25 border border-amber-800/40 rounded-lg p-4 text-xs text-slate-300 leading-relaxed space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <AlertTriangle className="w-4 h-4" />
              <span>Important Factual Note on RM 20.00 Minimum Balance Closing Cheques</span>
            </div>
            <p>
              In Malaysian retail savings accounts, RM 20.00 is commonly the minimum maintained balance. Receiving only a RM 20.00 closing cheque means the bank’s final ledger at closure showed RM 20.00 remaining — it does <strong>not</strong> by itself tell you whether an incoming credit was reversed to the sender, held separately, transferred out, or never settled. Only an official archived CIMB statement and written closure reconciliation can establish what happened on the ledger.
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: END-TO-END RESOLUTION PROCESS CHECKLIST
         ===================================================================== */}
      {subTab === 'process' && (
        <div className="space-y-5">
          {/* Progress Bar Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Full Verification &amp; Escalation Workflow (Malaysia → Switzerland → Cayman)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Start with your own primary bank records first before treating any offshore or Swiss claim as connected.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {completedCount} / {checklist.length} Done ({progressPct}%)
                </span>
                <button
                  onClick={handleResetChecklist}
                  className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-950 border border-slate-800"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
            <div className="w-full h-2 bg-slate-950 rounded overflow-hidden border border-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Phase-grouped checklist */}
          {(['MY_BANK_RECORDS', 'MY_ESCALATION', 'MY_IDENTITY_CHECK', 'CROSS_BORDER_LEGAL'] as const).map(
            phase => {
              const items = checklist.filter(s => s.phase === phase);
              return (
                <div
                  key={phase}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3"
                >
                  <h3 className={`text-xs font-mono font-bold uppercase tracking-wide ${PHASE_META[phase].color}`}>
                    {PHASE_META[phase].label}
                  </h3>
                  <div className="space-y-3">
                    {items.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleToggleStep(item.id)}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors space-y-2 ${
                          item.completed
                            ? 'bg-emerald-950/20 border-emerald-800/50'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                item.completed
                                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                  : 'border-slate-600 bg-slate-900'
                              }`}
                            >
                              {item.completed && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <div className="space-y-0.5">
                              <div
                                className={`text-sm font-bold ${
                                  item.completed ? 'text-emerald-300 line-through' : 'text-white'
                                }`}
                              >
                                {item.title}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {item.authority} · <span className="text-amber-300/90">{item.legalBasis}</span>
                              </div>
                            </div>
                          </div>
                          {item.completed && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed pl-6">
                          {item.actionDetail}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pl-6">
                          <div>
                            <span className="text-slate-500">Evidence to collect: </span>
                            {item.evidenceToCollect}
                          </div>
                          {accessToken && user && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                void handlePushStepToGoogleTasks(item);
                              }}
                              disabled={pushingStepId === item.id || Boolean(linkedTaskIds[item.id])}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-950/60 hover:bg-blue-900/60 disabled:opacity-60 border border-blue-800/70 text-blue-300 text-[10px] font-mono shrink-0"
                            >
                              <CheckSquare className="w-3 h-3" />
                              <span>
                                {linkedTaskIds[item.id]
                                  ? 'Synced to Google Tasks'
                                  : pushingStepId === item.id
                                  ? 'Sending...'
                                  : 'Add to Google Tasks'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: COPY-READY FORMAL REQUEST TEMPLATES
         ===================================================================== */}
      {subTab === 'letters' && (
        <div className="space-y-5">
          {letterTemplates.map(tpl => (
            <div
              key={tpl.id}
              className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">{tpl.title}</h3>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    To: {tpl.recipient}
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(tpl.body, tpl.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono text-amber-300 border border-slate-700 transition-colors"
                >
                  {copiedKey === tpl.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Draft</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {tpl.body}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
