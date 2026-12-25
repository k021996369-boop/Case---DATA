/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DiscoveryStage =
  | 'ANCHOR'
  | 'ASSET_CONTROL'
  | 'POSSIBLE_ESTATE'
  | 'LINEAGE'
  | 'ENTITLEMENT';

export type DiscoveryWorkstreamId =
  | 'ANCHOR_INTELLIGENCE'
  | 'ASSET_DISCOVERY'
  | 'OWNERSHIP_RECONSTRUCTION'
  | 'ESTATE_DISCOVERY'
  | 'LINEAGE_RECONSTRUCTION'
  | 'ENTITLEMENT_ASSESSMENT';

export type LegalDeterminationDomain =
  | 'DISCOVERY_LEAD'
  | 'OWNERSHIP_CONTROL'
  | 'SUCCESSION_EVENT'
  | 'KINSHIP_LINEAGE'
  | 'INHERITANCE_ENTITLEMENT';

export type DatePrecision = 'EXACT' | 'YEAR' | 'APPROXIMATE' | 'UNKNOWN';

export type DiscoveryLinkStatus =
  | 'CANDIDATE_ONLY'
  | 'NEEDS_PRIMARY_RECORD'
  | 'UNDER_REVIEW'
  | 'PRIMARY_VERIFIED';

export type EvidenceClass =
  | 'user_allegation'
  | 'report_assertion'
  | 'primary_record'
  | 'public_source_verified';

export interface HistoricalAlias {
  name: string;
  validFrom?: string;
  validTo?: string;
  sourceRef?: string;
}

export interface DiscoveryNode {
  id: string;
  stage: DiscoveryStage;
  workstream: DiscoveryWorkstreamId;
  title: string;
  subtitle: string;
  roleOrType: string;
  status: DiscoveryLinkStatus;
  evidenceClass: EvidenceClass;
  sourceRef: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  aliases?: HistoricalAlias[];
  notes: string;
  missingDetails: string[];
  createdAt: string;
  isCoreAnchor?: boolean;
}

export interface DiscoveryEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  workstream: DiscoveryWorkstreamId;
  legalDomain: LegalDeterminationDomain;
  relationLabel: string;
  status: DiscoveryLinkStatus;
  sourceRef: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  datePrecision?: DatePrecision;
  supportingRefs?: string[];
  contradictingRefs?: string[];
  notes: string;
  createdAt: string;
}

export interface ResearchTask {
  id: string;
  title: string;
  stage: DiscoveryStage;
  workstream?: DiscoveryWorkstreamId;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetNodeId?: string;
  sourceIds: string[];
  lawfulRoute: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'OBTAINED' | 'BLOCKED';
  rationale: string;
  createdAt: string;
}

export interface ReverseDiscoveryMap {
  schemaVersion: number;
  updatedAt: string;
  matterLabel: string;
  nodes: DiscoveryNode[];
  edges: DiscoveryEdge[];
  tasks: ResearchTask[];
}

export interface SafeguardCheckItem {
  id: 'TEMPORAL' | 'SOURCE_TRACE' | 'CONTRADICTION' | 'UNCERTAINTY' | 'LEGAL_SEPARATION';
  label: string;
  status: 'OK' | 'ATTENTION' | 'WARNING';
  flaggedCount: number;
  summary: string;
  details: string[];
}

export interface OfficialSourceRecord {
  id: string;
  title: string;
  agency: string;
  url: string;
  verification: 'VERIFIED_RETRIEVAL' | 'TIMEOUT_LEAD';
  format: 'HTML' | 'PDF' | 'PORTAL_LEAD';
  locator: string;
  accessedDate: string;
  archivePrefix: string;
  summary: string;
  legalLimits: string;
}

export interface PlaceholderHashFinding {
  exhibit: string;
  sampleBytesLabel: string;
  seededSha256: string;
}

export interface PdfDigestMismatch {
  filename: string;
  sizeBytes: number;
  actualPdfBytesSha256: string;
  printedDigestSha256: string;
  note: string;
}

export interface AuditClaimEntry {
  id: string;
  claim: string;
  classification: EvidenceClass;
  assessment: string;
  primaryRecordsNeeded: string;
  flags: string[];
}

export interface CourtSearchProbe {
  source: string;
  url: string;
  observation: string;
  result: string;
}

export type CourtSearchOutcome =
  | 'INACCESSIBLE'
  | 'BLOCKED_BEFORE_QUERY'
  | 'NO_RESULT'
  | 'HIT_UNVERIFIED'
  | 'HIT_VERIFIED';

export interface CourtSearchRun {
  runId: string;
  jurisdiction: string;
  stateCode: string;
  query: string;
  querySubmitted: boolean;
  stateFilterApplied: boolean;
  outcome: CourtSearchOutcome;
  status: 'BLOCKED_BEFORE_QUERY' | 'COMPLETED_MANUAL' | 'PENDING_RETRY';
  recordedAt: string;
  probes: CourtSearchProbe[];
  limitations: string[];
  nextStep: string;
  attachments?: {
    filename: string;
    sizeBytes: number;
    sha256: string;
    hashedAt: string;
  }[];
  notes?: string;
}

export const DISCOVERY_WORKSTREAMS: {
  id: DiscoveryWorkstreamId;
  step: number;
  label: string;
  shortLabel: string;
  defaultStage: DiscoveryStage;
  defaultLegalDomain: LegalDeterminationDomain;
  description: string;
  badgeClass: string;
}[] = [
  {
    id: 'ANCHOR_INTELLIGENCE',
    step: 1,
    label: 'Anchor Intelligence',
    shortLabel: '1. Anchor',
    defaultStage: 'ANCHOR',
    defaultLegalDomain: 'DISCOVERY_LEAD',
    description: 'Known names, historical spellings, companies, reg numbers, addresses, court refs, and dated docs.',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60'
  },
  {
    id: 'ASSET_DISCOVERY',
    step: 2,
    label: 'Asset Discovery',
    shortLabel: '2. Assets',
    defaultStage: 'ASSET_CONTROL',
    defaultLegalDomain: 'DISCOVERY_LEAD',
    description: 'Corporate registries, land records, gazettes, court filings, insolvency notices, and transaction disclosures.',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-700/60'
  },
  {
    id: 'OWNERSHIP_RECONSTRUCTION',
    step: 3,
    label: 'Ownership Reconstruction',
    shortLabel: '3. Ownership',
    defaultStage: 'ASSET_CONTROL',
    defaultLegalDomain: 'OWNERSHIP_CONTROL',
    description: 'Dated shareholder, director, trustee, nominee, and candidate BO relationships with source links.',
    badgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-700/60'
  },
  {
    id: 'ESTATE_DISCOVERY',
    step: 4,
    label: 'Estate Discovery',
    shortLabel: '4. Estates',
    defaultStage: 'POSSIBLE_ESTATE',
    defaultLegalDomain: 'SUCCESSION_EVENT',
    description: 'Possible succession triggers: death notices, probate apps, grants, estate accounts, and ownership transitions.',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60'
  },
  {
    id: 'LINEAGE_RECONSTRUCTION',
    step: 5,
    label: 'Lineage Reconstruction',
    shortLabel: '5. Lineage',
    defaultStage: 'LINEAGE',
    defaultLegalDomain: 'KINSHIP_LINEAGE',
    description: 'Potential family relationships from civil, probate, and historical records requiring corroboration.',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-700/60'
  },
  {
    id: 'ENTITLEMENT_ASSESSMENT',
    step: 6,
    label: 'Entitlement Assessment',
    shortLabel: '6. Entitlement',
    defaultStage: 'ENTITLEMENT',
    defaultLegalDomain: 'INHERITANCE_ENTITLEMENT',
    description: 'Compare verified links against wills, grants, trust deeds, court orders, and applicable succession law.',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
  }
];

export const LEGAL_DOMAIN_META: Record<
  LegalDeterminationDomain,
  { label: string; shortLabel: string; className: string }
> = {
  DISCOVERY_LEAD: {
    label: 'Discovery Lead (Not Proof)',
    shortLabel: 'Lead',
    className: 'bg-slate-900 text-slate-300 border-slate-700'
  },
  OWNERSHIP_CONTROL: {
    label: 'Ownership / Control Determination',
    shortLabel: 'Ownership',
    className: 'bg-indigo-950/80 text-indigo-300 border-indigo-700/70'
  },
  SUCCESSION_EVENT: {
    label: 'Estate / Succession Trigger',
    shortLabel: 'Succession',
    className: 'bg-amber-950/80 text-amber-300 border-amber-700/70'
  },
  KINSHIP_LINEAGE: {
    label: 'Kinship / Lineage Determination',
    shortLabel: 'Kinship',
    className: 'bg-purple-950/80 text-purple-300 border-purple-700/70'
  },
  INHERITANCE_ENTITLEMENT: {
    label: 'Inheritance Entitlement Determination',
    shortLabel: 'Entitlement',
    className: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
  }
};

export const DISCOVERY_STAGES: {
  id: DiscoveryStage;
  step: number;
  label: string;
  shortLabel: string;
  description: string;
  accentClass: string;
  badgeClass: string;
}[] = [
  {
    id: 'ANCHOR',
    step: 1,
    label: 'Known Anchors',
    shortLabel: '1. Anchors',
    description: 'Start from documented names, historical spellings, companies, addresses, and dated intake leads.',
    accentClass: 'border-sky-500/40 bg-sky-950/20',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60'
  },
  {
    id: 'ASSET_CONTROL',
    step: 2,
    label: 'Assets & Control',
    shortLabel: '2. Assets',
    description: 'Dated corporate, land, nominee, trustee, and candidate beneficial-ownership relationships.',
    accentClass: 'border-indigo-500/40 bg-indigo-950/20',
    badgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-700/60'
  },
  {
    id: 'POSSIBLE_ESTATE',
    step: 3,
    label: 'Possible Estates',
    shortLabel: '3. Estates',
    description: 'Succession triggers: deceased owners, probate/JKPTG filings, trust changes, and transitions.',
    accentClass: 'border-amber-500/40 bg-amber-950/20',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60'
  },
  {
    id: 'LINEAGE',
    step: 4,
    label: 'Lineage & Kinship',
    shortLabel: '4. Lineage',
    description: 'Documentary links between deceased owners and potential heirs (never assumed).',
    accentClass: 'border-purple-500/40 bg-purple-950/20',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-700/60'
  },
  {
    id: 'ENTITLEMENT',
    step: 5,
    label: 'Potential Entitlement',
    shortLabel: '5. Entitlement',
    description: 'Separate legal determination requiring wills, grants, trust deeds, orders, and governing law.',
    accentClass: 'border-emerald-500/40 bg-emerald-950/20',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
  }
];

export const DISCOVERY_STATUS_META: Record<
  DiscoveryLinkStatus,
  { label: string; className: string; warning?: string }
> = {
  CANDIDATE_ONLY: {
    label: 'CANDIDATE ONLY',
    className: 'bg-amber-950/80 text-amber-300 border-amber-700/70',
    warning: 'Unverified hypothesis — does not establish ownership, kinship, or entitlement.'
  },
  NEEDS_PRIMARY_RECORD: {
    label: 'NEEDS PRIMARY RECORD',
    className: 'bg-rose-950/80 text-rose-300 border-rose-700/70'
  },
  UNDER_REVIEW: {
    label: 'UNDER REVIEW',
    className: 'bg-blue-950/80 text-blue-300 border-blue-700/70'
  },
  PRIMARY_VERIFIED: {
    label: 'PRIMARY VERIFIED',
    className: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
  }
};

export const EVIDENCE_CLASS_META: Record<
  EvidenceClass,
  { label: string; className: string }
> = {
  user_allegation: {
    label: 'User allegation',
    className: 'bg-slate-900 text-slate-300 border-slate-700'
  },
  report_assertion: {
    label: 'Report assertion',
    className: 'bg-amber-950/60 text-amber-300 border-amber-800/60'
  },
  primary_record: {
    label: 'Primary record',
    className: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
  },
  public_source_verified: {
    label: 'Public-source verified',
    className: 'bg-sky-950/60 text-sky-300 border-sky-800/60'
  }
};

export const INITIAL_DISCOVERY_MAP: ReverseDiscoveryMap = {
  schemaVersion: 2,
  updatedAt: '2026-12-23T12:00:00Z',
  matterLabel: 'Archon Reverse Discovery Engine — Time-Aware Unknown Estate Workspace',
  nodes: [
    {
      id: 'node-anchor-kavinath',
      stage: 'ANCHOR',
      workstream: 'ANCHOR_INTELLIGENCE',
      title: 'Kavinath Ganesan',
      subtitle: 'Starting research anchor (do not auto-merge similarly named profiles)',
      roleOrType: 'Person Anchor',
      status: 'UNDER_REVIEW',
      evidenceClass: 'user_allegation',
      sourceRef: 'Intake brief; Audit E08 (keep state code 08 separate from fixture 14)',
      effectiveFrom: '1996-09-06',
      aliases: [
        {
          name: 'Kavinath Ganesan (intake code 08 / Perak)',
          validFrom: '1996-09-06',
          sourceRef: 'User-attributed intake reference (original intake not yet reproduced)'
        },
        {
          name: 'KAVINATH A/L GANESAM (fixture code 14 / KL — UNMERGED)',
          validFrom: '1989-10-14',
          sourceRef: 'Demo fixture only — DO NOT merge with intake anchor without JPN records'
        }
      ],
      notes:
        'Primary starting anchor for backward and forward temporal tracing. Name similarity never merges records belonging to distinct state codes or unverified DOBs.',
      missingDetails: [
        'Authorized JPN identity/birth record (obtained privately)',
        'Original signed intake statement linking subject to specific assets or dates'
      ],
      createdAt: '2026-12-23T12:00:00Z',
      isCoreAnchor: true
    },
    {
      id: 'node-anchor-cimb-2017',
      stage: 'ANCHOR',
      workstream: 'ANCHOR_INTELLIGENCE',
      title: '2017 CIMB Account Closure Lead',
      subtitle: 'Unverified historical bank lead (no statement or cheque supplied)',
      roleOrType: 'Dated Transaction Lead',
      status: 'NEEDS_PRIMARY_RECORD',
      evidenceClass: 'report_assertion',
      sourceRef: 'Audit E20 (D21/D22 p.4)',
      effectiveFrom: '2017',
      effectiveTo: '2017',
      notes:
        'Reports recommend obtaining a 2017 CIMB savings closure dossier. No closing cheque amount, opening mandate, account number, or bank reply has been supplied.',
      missingDetails: [
        'Certified CIMB opening/closure forms and signature mandate',
        'Closing cheque copy and clearing trail',
        'Bank correspondence confirming whether an estate or trustee was involved'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'node-asset-crestline',
      stage: 'ASSET_CONTROL',
      workstream: 'OWNERSHIP_RECONSTRUCTION',
      title: 'Crestline Ventures Sdn Bhd (Unverified)',
      subtitle: 'Fixture corporate record; 201801029384 requires SSM re-check',
      roleOrType: 'Registered Company (Candidate)',
      status: 'CANDIDATE_ONLY',
      evidenceClass: 'report_assertion',
      sourceRef: 'Audit E17 & E18; Sources S4–S5 (SSM)',
      effectiveFrom: '2018',
      aliases: [
        {
          name: 'Reg. 201801029384 / 1289410-V (CONTESTED — external search linked 201801029384 to YLI Marketing Sdn. Bhd.)',
          validFrom: '2018',
          sourceRef: 'Earlier web search mismatch — requires direct SSM verification'
        }
      ],
      notes:
        'Seeded SSM hash matches trivial placeholder string ("password"). Confirm exact company name, historical name changes, and registration number before ordering filings.',
      missingDetails: [
        'Confirmed SSM registration number & historical name-change record',
        'Dated SSM Company Profile & statutory document images (S4)',
        'Historical share register / director timeline / nominee or trust mandate'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'node-asset-property-unknown',
      stage: 'ASSET_CONTROL',
      workstream: 'ASSET_DISCOVERY',
      title: 'Unidentified Land / Property Titles',
      subtitle: 'No title, lot, mukim, district, or state identifiers supplied yet',
      roleOrType: 'Immovable Asset (Target)',
      status: 'NEEDS_PRIMARY_RECORD',
      evidenceClass: 'user_allegation',
      sourceRef: 'Source S6 (Selangor PTG official vs private search)',
      notes:
        'No nationwide name- or ID-based land search is established. Identify state, district, mukim, and title/lot number before requesting a registrar-signed official search (carian rasmi) and underlying instruments.',
      missingDetails: [
        'State, district, mukim, and title/lot number',
        'Official title search (carian rasmi) and historical entries',
        'Certified registered instrument / transmission order'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'node-estate-target',
      stage: 'POSSIBLE_ESTATE',
      workstream: 'ESTATE_DISCOVERY',
      title: 'Unknown / Unidentified Decedent Estate',
      subtitle: 'Discovery target — estate is NOT required to be known at start',
      roleOrType: 'Estate Discovery Target',
      status: 'NEEDS_PRIMARY_RECORD',
      evidenceClass: 'report_assertion',
      sourceRef: 'Audit E21; Sources S1–S3 (JKPTG, Act 98, Act 97)',
      notes:
        'No death certificate, decedent name/date, will/intestacy status, probate grant, or JKPTG distribution order has been supplied. Missing estate details generate research tasks rather than blocking tracing.',
      missingDetails: [
        'Decedent identity, date of death, and domicile/jurisdiction',
        'Will/codicils vs intestacy determination',
        'Sealed Grant of Probate / Letters of Administration (Act 97) or JKPTG order (Act 98)',
        'Filed asset schedule, valuation date, and administration accounts'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'node-lineage-candidate',
      stage: 'LINEAGE',
      workstream: 'LINEAGE_RECONSTRUCTION',
      title: 'Candidate Paternal / Family Link',
      subtitle: 'Seeded fixture narrative only — unauthenticated relationship',
      roleOrType: 'Candidate Kinship Link',
      status: 'CANDIDATE_ONLY',
      evidenceClass: 'report_assertion',
      sourceRef: 'Audit E06, E07, E10 (no birth extract reproduced)',
      notes:
        'Fixture text mentions Dato\' Seri Dr. K. Ganesam and Datin Seri V. Shanti, with no reproduced JPN birth extract or certified deed poll. Treat strictly as a candidate hypothesis requiring civil-registry proof.',
      missingDetails: [
        'Authorized JPN birth / parentage extract',
        'Executed deed poll (if any name amendment applies)',
        'Independent corroboration separating fixture persona from real persons'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'node-entitlement-candidate',
      stage: 'ENTITLEMENT',
      workstream: 'ENTITLEMENT_ASSESSMENT',
      title: 'Potential Inheritance Entitlement (Unestablished)',
      subtitle: 'Separate legal determination — never inferred from ownership alone',
      roleOrType: 'Candidate Entitlement',
      status: 'CANDIDATE_ONLY',
      evidenceClass: 'report_assertion',
      sourceRef: 'Audit E21; Distribution Act 1958 / Faraid (via S1)',
      notes:
        'Ownership, corporate control, kinship, and inheritance entitlement are three separate legal determinations. Entitlement requires wills, grants/orders, trust instruments, court orders, and governing law review.',
      missingDetails: [
        'Estate distribution order or sealed grant identifying entitled heirs',
        'Applicable personal law check (Distribution Act 1958 vs Faraid / foreign law)',
        'Independent legal counsel review of standing and timelines (e.g. Act 98 s.29 30-day appeal)'
      ],
      createdAt: '2026-12-23T12:00:00Z'
    }
  ],
  edges: [
    {
      id: 'edge-1',
      fromNodeId: 'node-anchor-kavinath',
      toNodeId: 'node-asset-crestline',
      workstream: 'OWNERSHIP_RECONSTRUCTION',
      legalDomain: 'OWNERSHIP_CONTROL',
      relationLabel: 'Possible / claimed control link (unverified)',
      status: 'CANDIDATE_ONLY',
      sourceRef: 'Audit E17 (unverified seed ownership)',
      effectiveFrom: '2018',
      datePrecision: 'YEAR',
      supportingRefs: ['Seed report narrative cites 2018 Crestline incorporation'],
      contradictingRefs: [
        'Seeded SSM hash matches placeholder string "password" (Audit E18)',
        'Registration 201801029384 linked externally to YLI Marketing Sdn. Bhd., not Crestline Ventures'
      ],
      notes: 'Seeded ownership percentages (60/40, 100%) are model assertions only, not shareholder or BO filings.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'edge-2',
      fromNodeId: 'node-anchor-cimb-2017',
      toNodeId: 'node-estate-target',
      workstream: 'ESTATE_DISCOVERY',
      legalDomain: 'SUCCESSION_EVENT',
      relationLabel: 'Trace whether 2017 closing proceeds relate to any estate',
      status: 'CANDIDATE_ONLY',
      sourceRef: 'Audit E20 & E21 (D21/D22 p.4)',
      effectiveFrom: '2017',
      effectiveTo: '2017',
      datePrecision: 'YEAR',
      supportingRefs: ['Report recommends obtaining 2017 CIMB savings closure dossier'],
      contradictingRefs: ['No cheque copy, account number, or estate reference supplied'],
      notes: 'No cheque copy or account trail links the 2017 closure lead to any estate.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'edge-3',
      fromNodeId: 'node-asset-crestline',
      toNodeId: 'node-estate-target',
      workstream: 'ESTATE_DISCOVERY',
      legalDomain: 'SUCCESSION_EVENT',
      relationLabel: 'Check historical share transitions for succession trigger',
      status: 'CANDIDATE_ONLY',
      sourceRef: 'Sources S4 & S5 (SSM statutory filings)',
      effectiveFrom: '2018',
      datePrecision: 'YEAR',
      supportingRefs: [],
      contradictingRefs: ['Company assets are not automatically shareholders\' personal estate assets'],
      notes: 'Trace dated director/shareholder changes both before and after any candidate death event.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'edge-4',
      fromNodeId: 'node-asset-property-unknown',
      toNodeId: 'node-estate-target',
      workstream: 'ASSET_DISCOVERY',
      legalDomain: 'SUCCESSION_EVENT',
      relationLabel: 'Check transmission / estate order behind title changes',
      status: 'NEEDS_PRIMARY_RECORD',
      sourceRef: 'Source S6 (PTG Selangor)',
      effectiveFrom: '',
      datePrecision: 'UNKNOWN',
      supportingRefs: [],
      contradictingRefs: ['Title/lot identifiers and transfer dates not yet supplied'],
      notes: 'Intentionally undated until actual title search (carian rasmi) supplies instrument registration dates.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'edge-5',
      fromNodeId: 'node-estate-target',
      toNodeId: 'node-lineage-candidate',
      workstream: 'LINEAGE_RECONSTRUCTION',
      legalDomain: 'KINSHIP_LINEAGE',
      relationLabel: 'Candidate family/decedent link (requires civil proof)',
      status: 'CANDIDATE_ONLY',
      sourceRef: 'Audit E10 & E21 (fixture narrative only)',
      effectiveFrom: '',
      datePrecision: 'UNKNOWN',
      supportingRefs: ['Fixture dossier cites paternal linkage narrative'],
      contradictingRefs: [
        'No JPN birth extract reproduced',
        'Intake state code 08 (Perak) differs from fixture state code 14 (KL) (Audit E08)'
      ],
      notes: 'Do not assume decedent identity or kinship from fixture narrative or name similarity.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'edge-6',
      fromNodeId: 'node-lineage-candidate',
      toNodeId: 'node-entitlement-candidate',
      workstream: 'ENTITLEMENT_ASSESSMENT',
      legalDomain: 'INHERITANCE_ENTITLEMENT',
      relationLabel: 'Potential heirship — requires grant/order & law check',
      status: 'CANDIDATE_ONLY',
      sourceRef: 'Sources S1–S3 (Act 98 / Act 97)',
      effectiveFrom: '',
      datePrecision: 'UNKNOWN',
      supportingRefs: [],
      contradictingRefs: ['Ownership or kinship alone does not determine legal entitlement without will/grant/law check'],
      notes: 'Separate legal determination: check wills, intestacy, nominations, trusts, and deadlines.',
      createdAt: '2026-12-23T12:00:00Z'
    }
  ],
  tasks: [
    {
      id: 'task-init-1',
      title: 'Check court dockets for probate / administration files (live browser)',
      stage: 'POSSIBLE_ESTATE',
      workstream: 'ESTATE_DISCOVERY',
      priority: 'HIGH',
      targetNodeId: 'node-estate-target',
      sourceIds: ['S3', 'S10'],
      lawfulRoute: 'Live public browser on e-Kehakiman Sabah/Sarawak (state 12/13) and High Court registry inquiry (no full NRIC in search log).',
      status: 'BLOCKED',
      rationale: 'Sabah & Sarawak automated probes on 2026-12-23 were BLOCKED_BEFORE_QUERY (AJAX error / timeout). S10 ticket page also timed out.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'task-init-2',
      title: 'Confirm exact company name, historical names & reg. number before ordering SSM filings',
      stage: 'ASSET_CONTROL',
      workstream: 'OWNERSHIP_RECONSTRUCTION',
      priority: 'HIGH',
      targetNodeId: 'node-asset-crestline',
      sourceIds: ['S4', 'S5'],
      lawfulRoute: 'SSM Company Information (public profile & dated CTC statutory images). Note: BO information (S5) is a restricted product.',
      status: 'OPEN',
      rationale: 'Seeded hash for Crestline is placeholder ("password") and 201801029384 conflicts with YLI Marketing Sdn. Bhd.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'task-init-3',
      title: 'Obtain certified 2017 CIMB opening/closure forms, mandate & closing cheque',
      stage: 'ANCHOR',
      workstream: 'ANCHOR_INTELLIGENCE',
      priority: 'HIGH',
      targetNodeId: 'node-anchor-cimb-2017',
      sourceIds: [],
      lawfulRoute: 'Authorized account holder / estate representative request directly to CIMB.',
      status: 'OPEN',
      rationale: 'No bank statement, closure confirmation, or cheque amount has been supplied (Audit E20).',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'task-init-4',
      title: 'Determine applicable estate route (JKPTG Form A/P vs High Court Act 97)',
      stage: 'POSSIBLE_ESTATE',
      workstream: 'ENTITLEMENT_ASSESSMENT',
      priority: 'MEDIUM',
      targetNodeId: 'node-estate-target',
      sourceIds: ['S1', 'S2', 'S3'],
      lawfulRoute: 'JKPTG MyLAND / Estate Distribution Office (small estate ≤ RM5M at filing, no will) or High Court Probate Registry.',
      status: 'OPEN',
      rationale: 'Estate value, will status, personal law, and domicile remain unverified.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'task-init-5',
      title: 'Identify specific land title/lot details for official registry search (carian rasmi)',
      stage: 'ASSET_CONTROL',
      workstream: 'ASSET_DISCOVERY',
      priority: 'MEDIUM',
      targetNodeId: 'node-asset-property-unknown',
      sourceIds: ['S6'],
      lawfulRoute: 'Relevant state Land Office / PTG (e.g. Selangor PTG for Selangor titles).',
      status: 'OPEN',
      rationale: 'A title change alone does not prove unlawful transfer; obtain underlying registered instruments.',
      createdAt: '2026-12-23T12:00:00Z'
    },
    {
      id: 'task-init-6',
      title: 'Verify specific gazette citations with PNMB / issuing state office',
      stage: 'LINEAGE',
      workstream: 'LINEAGE_RECONSTRUCTION',
      priority: 'LOW',
      targetNodeId: 'node-lineage-candidate',
      sourceIds: ['S7', 'S8', 'S9'],
      lawfulRoute: 'AGC lom.agc.gov.my (post-26 Apr 2011 federal coverage) / PNMB printed copies / Selangor FOI (RM12 upfront, s.13/14/16 limits).',
      status: 'OPEN',
      rationale: 'Portal printouts are not Government Printer copies under s.61 Interpretation Acts; historical/state notices require exact citation.',
      createdAt: '2026-12-23T12:00:00Z'
    }
  ]
};

function defaultWorkstreamForStage(stage: DiscoveryStage): DiscoveryWorkstreamId {
  switch (stage) {
    case 'ANCHOR': return 'ANCHOR_INTELLIGENCE';
    case 'ASSET_CONTROL': return 'OWNERSHIP_RECONSTRUCTION';
    case 'POSSIBLE_ESTATE': return 'ESTATE_DISCOVERY';
    case 'LINEAGE': return 'LINEAGE_RECONSTRUCTION';
    case 'ENTITLEMENT': return 'ENTITLEMENT_ASSESSMENT';
  }
}

function defaultLegalDomainForWorkstream(ws: DiscoveryWorkstreamId): LegalDeterminationDomain {
  const found = DISCOVERY_WORKSTREAMS.find(w => w.id === ws);
  return found?.defaultLegalDomain ?? 'DISCOVERY_LEAD';
}

export function normalizeDiscoveryMap(raw: Partial<ReverseDiscoveryMap>): ReverseDiscoveryMap {
  const nodes: DiscoveryNode[] = (Array.isArray(raw.nodes) ? raw.nodes : INITIAL_DISCOVERY_MAP.nodes).map(n => ({
    ...n,
    workstream: n.workstream ?? defaultWorkstreamForStage(n.stage),
    aliases: Array.isArray(n.aliases) ? n.aliases : []
  }));
  const edges: DiscoveryEdge[] = (Array.isArray(raw.edges) ? raw.edges : INITIAL_DISCOVERY_MAP.edges).map(e => {
    const ws = e.workstream ?? 'OWNERSHIP_RECONSTRUCTION';
    return {
      ...e,
      workstream: ws,
      legalDomain: e.legalDomain ?? defaultLegalDomainForWorkstream(ws),
      effectiveFrom: e.effectiveFrom ?? '',
      effectiveTo: e.effectiveTo ?? '',
      datePrecision: e.datePrecision ?? (e.effectiveFrom ? (e.effectiveFrom.length === 4 ? 'YEAR' : 'EXACT') : 'UNKNOWN'),
      supportingRefs: Array.isArray(e.supportingRefs) ? e.supportingRefs : [],
      contradictingRefs: Array.isArray(e.contradictingRefs) ? e.contradictingRefs : []
    };
  });
  const tasks: ResearchTask[] = (Array.isArray(raw.tasks) ? raw.tasks : INITIAL_DISCOVERY_MAP.tasks).map(t => ({
    ...t,
    workstream: t.workstream ?? defaultWorkstreamForStage(t.stage)
  }));
  return {
    schemaVersion: 2,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    matterLabel: raw.matterLabel || INITIAL_DISCOVERY_MAP.matterLabel,
    nodes,
    edges,
    tasks
  };
}

export function extractYear(dateStr?: string): number | null {
  if (!dateStr) return null;
  const m = dateStr.trim().match(/^(\d{4})/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  return Number.isFinite(y) ? y : null;
}

export function isActiveInYear(
  effectiveFrom: string | undefined,
  effectiveTo: string | undefined,
  targetYear: number | null
): boolean {
  if (targetYear === null) return true;
  const start = extractYear(effectiveFrom);
  const end = extractYear(effectiveTo);
  if (start === null && end === null) return false; // Undated records are NOT silently shown as active in a specific year
  if (start !== null && targetYear < start) return false;
  if (end !== null && targetYear > end) return false;
  return true;
}

function isPlaceholderSource(src?: string): boolean {
  if (!src) return true;
  const lower = src.trim().toLowerCase();
  return (
    !lower ||
    lower.includes('unreferenced') ||
    lower.includes('source required') ||
    lower === 'tbd' ||
    lower === 'none'
  );
}

/**
 * Computes live status across the 5 mandatory Archon Reverse Discovery safeguards.
 */
export function computeSafeguardReport(map: ReverseDiscoveryMap): SafeguardCheckItem[] {
  const undatedEdges: string[] = [];
  const invertedEdges: string[] = [];
  const unsourcedItems: string[] = [];
  const contradictionFlagged: string[] = [];
  const unverifiedEdges: string[] = [];
  const uncorroboratedEntitlement: string[] = [];

  const nodeTitle = (id: string) => map.nodes.find(n => n.id === id)?.title ?? id;

  for (const node of map.nodes) {
    if (isPlaceholderSource(node.sourceRef)) {
      unsourcedItems.push(`Node "${node.title}" lacks a concrete source reference.`);
    }
  }

  for (const edge of map.edges) {
    const startY = extractYear(edge.effectiveFrom);
    const endY = extractYear(edge.effectiveTo);
    const pairLabel = `${nodeTitle(edge.fromNodeId)} → ${nodeTitle(edge.toNodeId)}`;

    if (startY === null && endY === null) {
      undatedEdges.push(`Undated link: ${pairLabel}`);
    } else if (startY !== null && endY !== null && endY < startY) {
      invertedEdges.push(`Inverted date range (${edge.effectiveFrom} to ${edge.effectiveTo}): ${pairLabel}`);
    }

    if (isPlaceholderSource(edge.sourceRef)) {
      unsourcedItems.push(`Edge "${edge.relationLabel}" (${pairLabel}) lacks a source reference.`);
    }

    if ((edge.contradictingRefs?.length ?? 0) > 0) {
      contradictionFlagged.push(`${pairLabel}: ${edge.contradictingRefs!.length} counter-evidence note(s)`);
    }

    if (edge.status !== 'PRIMARY_VERIFIED') {
      unverifiedEdges.push(`${pairLabel} [${DISCOVERY_STATUS_META[edge.status].label}]`);
    }

    if (edge.legalDomain === 'INHERITANCE_ENTITLEMENT' && edge.status !== 'PRIMARY_VERIFIED') {
      const fromNode = map.nodes.find(n => n.id === edge.fromNodeId);
      if (fromNode && (fromNode.workstream === 'OWNERSHIP_RECONSTRUCTION' || fromNode.stage === 'ASSET_CONTROL')) {
        uncorroboratedEntitlement.push(`Cross-domain jump flagged: ownership node "${fromNode.title}" links directly to Entitlement.`);
      }
    }
  }

  const temporalCount = undatedEdges.length + invertedEdges.length;
  const ownershipCount = map.edges.filter(e => e.legalDomain === 'OWNERSHIP_CONTROL').length;
  const kinshipCount = map.edges.filter(e => e.legalDomain === 'KINSHIP_LINEAGE').length;
  const entitlementCount = map.edges.filter(e => e.legalDomain === 'INHERITANCE_ENTITLEMENT').length;

  return [
    {
      id: 'TEMPORAL',
      label: 'Temporal Accuracy',
      status: invertedEdges.length > 0 ? 'WARNING' : undatedEdges.length > 0 ? 'ATTENTION' : 'OK',
      flaggedCount: temporalCount,
      summary:
        invertedEdges.length > 0
          ? `${invertedEdges.length} inverted date range(s), ${undatedEdges.length} undated edge(s)`
          : undatedEdges.length > 0
          ? `${undatedEdges.length} edge(s) still need effective dates`
          : 'All edges carry valid dates or ranges',
      details: [...invertedEdges, ...undatedEdges]
    },
    {
      id: 'SOURCE_TRACE',
      label: 'Source Traceability',
      status: unsourcedItems.length > 0 ? 'WARNING' : 'OK',
      flaggedCount: unsourcedItems.length,
      summary:
        unsourcedItems.length > 0
          ? `${unsourcedItems.length} node/edge item(s) missing source links`
          : 'Every node and edge carries a source reference',
      details: unsourcedItems
    },
    {
      id: 'CONTRADICTION',
      label: 'Contradiction Detection',
      status: contradictionFlagged.length > 0 ? 'ATTENTION' : 'OK',
      flaggedCount: contradictionFlagged.length,
      summary:
        contradictionFlagged.length > 0
          ? `${contradictionFlagged.length} edge(s) have active counter-evidence recorded`
          : 'No contradictions recorded yet — continue testing hypotheses',
      details: contradictionFlagged
    },
    {
      id: 'UNCERTAINTY',
      label: 'Uncertainty Guard',
      status: unverifiedEdges.length > 0 ? 'ATTENTION' : 'OK',
      flaggedCount: unverifiedEdges.length,
      summary: `${unverifiedEdges.length} edge(s) quarantined as non-verified (never auto-promoted)`,
      details: unverifiedEdges
    },
    {
      id: 'LEGAL_SEPARATION',
      label: 'Legal Separation',
      status: uncorroboratedEntitlement.length > 0 ? 'WARNING' : 'OK',
      flaggedCount: uncorroboratedEntitlement.length,
      summary: `${ownershipCount} ownership · ${kinshipCount} kinship · ${entitlementCount} entitlement (separated)`,
      details:
        uncorroboratedEntitlement.length > 0
          ? uncorroboratedEntitlement
          : ['Ownership, kinship, and inheritance entitlement are tracked as separate legal determinations.']
    }
  ];
}

export const MALAYSIAN_OFFICIAL_SOURCES: OfficialSourceRecord[] = [
  {
    id: 'S1',
    title: 'JKPTG FAQ (Small Estate Distribution / Pusaka)',
    agency: 'Jabatan Ketua Pengarah Tanah dan Galian Persekutuan',
    url: 'https://www.jkptg.gov.my/ms/faq',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Pusaka questions on definition, Form A/P applications, hearing, division & registration',
    accessedDate: '2026-12-23',
    archivePrefix: 'jkptg-faq',
    summary:
      'Small estate = movable/immovable property ≤ RM5M at application (non-Muslim with no will). Form A / s.8 for first application; Form P / s.17 for subsequent matters (omitted property, trustee changes, sale permission) via MyLAND. Absent heirs provide Form DDA consent.',
    legalLimits: 'Process guidance only; not a calculation of anyone\'s share or proof of an existing estate.'
  },
  {
    id: 'S2',
    title: 'Small Estates (Distribution) Act 1955 — Act 98 (Online 2025)',
    agency: 'Attorney General\'s Chambers (AGC)',
    url: 'https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/2545243_BI/Act%2098%20(Online%202025).pdf',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'PDF',
    locator: 'Text as at 15 July 2024 — ss. 3, 17, 29; cover authenticity warning',
    accessedDate: '2026-12-23',
    archivePrefix: 'small-act-2025',
    summary:
      'Section 3 confirms RM5M filing-date valuation threshold without deducting debts. Section 17 governs subsequent applications, notice, hearings, and administration accounts. Section 29 sets a 30-day appeal period (subject to exceptions).',
    legalLimits: 'Downloaded updated text expressly states it is NOT an authentic text until formally reprinted.'
  },
  {
    id: 'S3',
    title: 'Probate and Administration Act 1959 — Act 97 (Reprint 2006)',
    agency: 'Attorney General\'s Chambers (AGC)',
    url: 'https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/1727310_BI/ACT%2097%20-%20REPRINT%202006.pdf',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'PDF',
    locator: 'Amendments to 1 January 2006 — ss. 2, 3, 30, 34, 62',
    accessedDate: '2026-12-23',
    archivePrefix: 'probate-act-2006',
    summary:
      'High Court representation route: defines probate as sealed grant to named executor (s.3), administration (s.30), revocation/amendment for sufficient cause (s.34), and inventories/accounts when lawfully required (s.62).',
    legalLimits: 'Baseline reprint incorporating amendments only to 1 January 2006; verify subsequent amendments before legal reliance.'
  },
  {
    id: 'S4',
    title: 'SSM Company Information Products',
    agency: 'Suruhanjaya Syarikat Malaysia (SSM)',
    url: 'https://www.ssm.com.my/Pages/Product/Company-Information.aspx',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Company Profile, Copy of Company Statutory Document Image, digital CTC products',
    accessedDate: '2026-12-23',
    archivePrefix: 'ssm-company',
    summary:
      'Provides current company profile (ID/status, addresses, capital, directors/officers, shareholders, charges, financials), statutory document images, and digital certified true copies through SSM-listed providers.',
    legalLimits: 'Start with a confirmed company name and registration number. A current profile is not a complete historical ownership timeline.'
  },
  {
    id: 'S5',
    title: 'SSM Beneficial Ownership Information (Restricted)',
    agency: 'Suruhanjaya Syarikat Malaysia (SSM)',
    url: 'https://www.ssm.com.my/Pages/Product/Beneficial-Ownership-Information.aspx',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Access & Procedure for Supplying sections',
    accessedDate: '2026-12-23',
    archivePrefix: 'ssm-bo',
    summary:
      'Beneficial ownership information is a restricted product, not an unrestricted public search. Lists eligible classes, written authority/consent requirements, and company-registration-number searches.',
    legalLimits: 'Ordinary company profile ≠ conclusive UBO proof. Family relationship or research interest alone does not establish access eligibility.'
  },
  {
    id: 'S6',
    title: 'Selangor PTG Registration FAQ (Title Searches & CTC)',
    agency: 'Pejabat Tanah dan Galian Negeri Selangor',
    url: 'https://ptg.selangor.gov.my/index.php/pages/view/826',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Official/private search & Salinan Diakui sah / CTC questions',
    accessedDate: '2026-12-23',
    archivePrefix: 'land-826',
    summary:
      'Distinguishes official search (carian rasmi, signed by registrar) from private search (carian persendirian). Certified true copies cover instruments, titles, and plans. Request official search first, then underlying registered instrument.',
    legalLimits: 'Selangor-specific guidance; confirm state, district, title/lot identifiers first. Do not assume nationwide name-based land searches or identical Sabah/Sarawak rules.'
  },
  {
    id: 'S7',
    title: 'AGC Federal Legislation Portal FAQ',
    agency: 'Attorney General\'s Chambers (AGC)',
    url: 'https://lom.agc.gov.my/faq.php',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Questions 1–4 on coverage, access, and legal/evidential status',
    accessedDate: '2026-12-23',
    archivePrefix: 'gazette-faq',
    summary:
      'Federal subsidiary-legislation online coverage begins 26 April 2011. Allows reference downloads, while noting printed official gazette copies can be purchased from PNMB.',
    legalLimits: 'Portal printouts are NOT Government Printer copies for proving law under s.61 Interpretation Acts; not a complete archive of historical/state gazettes.'
  },
  {
    id: 'S8',
    title: 'Selangor Government FOI Guidance',
    agency: 'Kerajaan Negeri Selangor',
    url: 'https://www.selangor.gov.my/index.php/pages/view/44?mid=48',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'HTML',
    locator: 'Enakmen Kebebasan Maklumat — steps i–v',
    accessedDate: '2026-12-23',
    archivePrefix: 'selangor-foi',
    summary:
      'Application to relevant Selangor department Information Officer: prescribed form, hand delivery, RM12 upfront (RM2 fee + RM10 deposit), standard response in 30 days of acknowledgement, appeal within 21 days of refusal.',
    legalLimits: 'Selangor state mechanism only — not a general right to federal court, bank, or restricted SSM records.'
  },
  {
    id: 'S9',
    title: 'Selangor FOI Enactment 2011 (Gazetted PDF)',
    agency: 'Selangor State Gazette (hosted by MBPJ)',
    url: 'https://www.mbpj.gov.my/sites/default/files/enakmen_kebebasan_maklumat_negeri_selangor_2011.pdf',
    verification: 'VERIFIED_RETRIEVAL',
    format: 'PDF',
    locator: 'Enactment 8, gazetted 25 August 2011 — ss. 13, 14, 16',
    accessedDate: '2026-12-23',
    archivePrefix: 'mbpj-foi-act',
    summary:
      'Third-party personal-information safeguards (s.13, with exceptions including consent, legal guardianship, next of kin, or administration of a deceased third party), exemptions (s.14), and partial redacted disclosure (s.16).',
    legalLimits: 'Applicant must evidence qualifying exception; other statutory restrictions may still apply.'
  },
  {
    id: 'S10',
    title: 'Judiciary Online File-Search Tickets (eCourtServices)',
    agency: 'Office of the Chief Registrar, Federal Court of Malaysia',
    url: 'https://ecourtservices.kehakiman.gov.my/Ticket/Document',
    verification: 'TIMEOUT_LEAD',
    format: 'PORTAL_LEAD',
    locator: 'CLI-discovered title/access lead only — NOT fetch-verified',
    accessedDate: '2026-12-23',
    archivePrefix: 'court-ticket',
    summary:
      'Discovery lead for online court file-search ticket requests. Direct fetch timed out during the 2026-12-23 research pass.',
    legalLimits: 'Eligibility, fees, probate-file coverage, and permissions were NOT verified. Check via live browser, High Court registry, or authorised Malaysian counsel.'
  }
];

export const PLACEHOLDER_HASH_FINDINGS: PlaceholderHashFinding[] = [
  { exhibit: 'Form A', sampleBytesLabel: 'test', seededSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08' },
  { exhibit: 'Zefix Arkion', sampleBytesLabel: 'apple', seededSha256: '3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b' },
  { exhibit: 'SSM Crestline', sampleBytesLabel: 'password', seededSha256: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8' },
  { exhibit: 'Trust deed', sampleBytesLabel: '5', seededSha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d' },
  { exhibit: 'SWIFT MT103', sampleBytesLabel: 'abcd', seededSha256: '88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589' },
  { exhibit: 'High Court', sampleBytesLabel: 'foo', seededSha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae' },
  { exhibit: 'Labuan trustee edge', sampleBytesLabel: '4', seededSha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a' },
  { exhibit: 'ICIJ ownership edge', sampleBytesLabel: '\\n (newline byte)', seededSha256: '01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b' }
];

export const PDF_DIGEST_MISMATCHES: PdfDigestMismatch[] = [
  {
    filename: 'archon-forensic-dossier-2026-12-21 2.pdf',
    sizeBytes: 95653,
    actualPdfBytesSha256: '948d4e9fbf15969a7f49a8ea93c006d96c23094798a68f4ac3009887ba2bfd1e',
    printedDigestSha256: 'a985faafd8a0104af78e87e5b7b13b1b3c55ef3bb8a1aa5abaff91b21ba5db2f',
    note: 'Printed digest hashed the JSON payload, not raw PDF bytes. Exporters now label this explicitly as Payload SHA-256 Digest.'
  },
  {
    filename: 'archon-forensic-dossier-2026-12-22.pdf',
    sizeBytes: 95628,
    actualPdfBytesSha256: 'ce1f6c61ecb33788c72c3b8ece6f586cae76af0b3095f539a365e59bc26d6421',
    printedDigestSha256: 'feb8ca19350353bb9ca1683af0071b0d993ece1f476d078b41545d36ae2fa7c0',
    note: 'Same substantive text as D21; differs in timestamp, digest, and preparer label. Not independent confirmation.'
  }
];

export const EVIDENCE_AUDIT_SUMMARY = {
  auditDateUtc: '2026-12-23',
  counts: {
    reportAssertions: 24,
    primaryRecords: 0,
    publicSourceVerified: 0,
    directUserAllegationRecords: 0
  },
  swissUidConflationWarning:
    'Audit E04 flags conflation of three distinct Swiss records: Arkion SA CHE-101.693.512 (voluntary erasure 3 Feb 2025), fixture CHE-108.628.918 (judicial dissolution 2019), and Arkion Trustees SA CHE-110.050.632 (merged in seed label). Keep all three entities separate.',
  primaryRecordPriorities: [
    {
      step: 1,
      title: 'Establish estate / entitlement',
      items: [
        'Death certificate identifying deceased, date, and jurisdiction',
        'Will/codicils and probate grant, or intestacy / letters of administration & estate docket',
        'Executor authority and verified beneficiary identity / kinship records'
      ]
    },
    {
      step: 2,
      title: 'Trace assets / distributions',
      items: [
        'Estate inventory / valuations, executor accounts, and distribution receipts',
        'Complete bank statements, authenticated transfers, and cheques tracing specific assets',
        'Land / share / trust titles and underlying ownership-change instruments'
      ]
    },
    {
      step: 3,
      title: 'Resolve closure / identity separately',
      items: [
        'Certified CIMB opening/closure forms, mandates, statements, cheque trail, and bank reply',
        'Authorized JPN identity/birth/amendment records, executed deed poll, and court orders'
      ]
    },
    {
      step: 4,
      title: 'Authenticate cross-border assertions',
      items: [
        'Separate official exact-ID registry & gazette originals',
        'Executed trust deed / amendments and trustee asset/distribution records',
        'Bank-authenticated Form A / IBAN / SWIFT / balances and certified court/agency records'
      ]
    }
  ],
  keyClaims: [
    { id: 'E01', claim: 'Draft reports are not independent confirmation', classification: 'report_assertion', assessment: 'Both PDFs share the same substantive narrative and disclaim certified-exhibit status.', primaryRecordsNeeded: 'Actual originals, authenticated inventory, signed attestation.', flags: ['generated_draft'] },
    { id: 'E04', claim: 'Corporate UID/history contradiction & conflation', classification: 'report_assertion', assessment: 'CHE-101.693.512 (2025 voluntary), CHE-108.628.918 (2019 judicial fixture), and CHE-110.050.632 must stay separate.', primaryRecordsNeeded: 'Separate official exact-UID extracts and SHAB notices.', flags: ['contradiction', 'entity_conflation'] },
    { id: 'E05', claim: 'Ten gazette schedule entries are fixtures', classification: 'report_assertion', assessment: 'All 5 MY and 5 CH schedule entries are Case Fixture — not independently verified gazettes.', primaryRecordsNeeded: 'Official printed/certified issues matching page & entity.', flags: ['explicit_fixture'] },
    { id: 'E08', claim: 'Intake NRIC (code 08) ≠ fixture identity (code 14)', classification: 'report_assertion', assessment: 'Never merge 960906-08-5839 (Perak) with demo fixtures (KL). Name similarity proves no identity or wrongdoing.', primaryRecordsNeeded: 'Original intake & authorized JPN records.', flags: ['do_not_merge'] },
    { id: 'E09', claim: 'DOB/name math & 2023 age error fixed', classification: 'report_assertion', assessment: 'Interval is 2,519 days (6y10m23d). Ages on 2023-08-14 are 33 & 26 (fixed from seeded 34 & 27).', primaryRecordsNeeded: 'Authenticated DOB/identity and exact event dates.', flags: ['math_fixed'] },
    { id: 'E10', claim: 'Parentage & MACC/JPN biometric claims', classification: 'report_assertion', assessment: 'Seeded statements are not agency records. No birth extract or biometric report supplied.', primaryRecordsNeeded: 'Authorized JPN birth/parentage records & agency reports.', flags: ['unsupported_agency_confirmation'] },
    { id: 'E11', claim: 'IBAN, Saturday & citation checks', classification: 'report_assertion', assessment: 'MOD-97 remainder 31 (expected 1) confirmed mathematically; does not prove forgery. Alpha-tail no longer skips MOD-97.', primaryRecordsNeeded: 'Bank-issued Form A / account records & 2017-applicable rules.', flags: ['math_only'] },
    { id: 'E12', claim: 'Trust-role overlap ≠ automatic collapse', classification: 'report_assertion', assessment: 'Matching role names requires executed deed powers, governing law, and judicial determination.', primaryRecordsNeeded: 'Original trust deed, amendments, and trustee records.', flags: ['legal_caution_updated'] },
    { id: 'E18', claim: '8 seeded SHA-256 hashes match sample strings', classification: 'report_assertion', assessment: 'Hashes match "test", "apple", "password", "5", "abcd", "foo", "4", and "\\n". Swiss shab-SHAB- strings are not hex hashes.', primaryRecordsNeeded: 'Real original files & fresh byte SHA-256 hashes.', flags: ['synthetic_hash_provenance'] },
    { id: 'E19', claim: 'Printed vs measured PDF byte digests', classification: 'report_assertion', assessment: 'Exporters hashed JSON payloads, not raw PDF bytes. Labels updated to Payload SHA-256 Digest.', primaryRecordsNeeded: 'Signed manifest distinguishing payload vs raw PDF bytes.', flags: ['label_updated'] },
    { id: 'E20', claim: '2017 CIMB closure & missing amount', classification: 'report_assertion', assessment: 'Closure recommended in report; no statement, cheque, or amount supplied.', primaryRecordsNeeded: 'Certified CIMB forms, mandates, statements, cheque trail.', flags: ['amount_not_supplied'] },
    { id: 'E21', claim: 'Inheritance / parental estate transfers', classification: 'report_assertion', assessment: 'No death certificate, will, probate grant, inventory, or distribution supplied. Unsubstantiated, not disproved.', primaryRecordsNeeded: 'Death cert, will/intestacy, grant, kinship proof, accounts.', flags: ['inheritance_unsubstantiated'] },
    { id: 'E23', claim: 'Validator calibration & calendar checks fixed', classification: 'report_assertion', assessment: 'Removed hardcoded 98.4% evasion score (now null / NOT ASSESSED), fixed 30-day borrowing & NRIC calendar validation.', primaryRecordsNeeded: 'Authenticated originals & independent legal review.', flags: ['validator_fixed'] }
  ] as AuditClaimEntry[]
};

export const INITIAL_COURT_SEARCH_RUNS: CourtSearchRun[] = [
  {
    runId: 'ARCHON-MY-SABAH-20261223-001',
    jurisdiction: 'Sabah',
    stateCode: '12',
    query: 'Kavinath Ganesan',
    querySubmitted: false,
    stateFilterApplied: false,
    outcome: 'INACCESSIBLE',
    status: 'BLOCKED_BEFORE_QUERY',
    recordedAt: '2026-12-23T19:45:06+08:00',
    probes: [
      {
        source: 'Sabah & Sarawak e-Kehakiman case search',
        url: 'https://ekss-portal.kehakiman.gov.my/portals/web/home/list_search_case?case_no=&ic_no=&name=Kavinath+Ganesan&state_id=12',
        observation: 'The direct URL could not be retrieved by the available page-fetch tool.',
        result: 'No case result observed; the query was not executed by the portal.'
      },
      {
        source: 'CMS-A case search',
        url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/search_cases/list',
        observation: 'Page text exposed case-number, I.C.-number and name fields, but displayed an AJAX error and a session-timeout/login message.',
        result: 'Search form backend unavailable in this check; no query submitted.'
      },
      {
        source: 'CMS-A judgments',
        url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/judgments/list/',
        observation: 'Direct page retrieval failed.',
        result: 'No judgment search executed.'
      }
    ],
    limitations: [
      'Sabah state filter was not applied in a live portal session.',
      'No case-number or party-name query was submitted to a court database.',
      'No-result cannot be inferred from inaccessible pages.',
      'Coverage of historical or subordinate-court records remains unverified.'
    ],
    nextStep: 'Retry through a live public browser session; confirm Sabah selection in the portal, submit the exact party-name query, and save the displayed result or error.'
  },
  {
    runId: 'ARCHON-MY-SARAWAK-20261223-001',
    jurisdiction: 'Sarawak',
    stateCode: '13',
    query: 'Kavinath Ganesan',
    querySubmitted: false,
    stateFilterApplied: false,
    outcome: 'INACCESSIBLE',
    status: 'BLOCKED_BEFORE_QUERY',
    recordedAt: '2026-12-23T19:45:06+08:00',
    probes: [
      {
        source: 'Sabah & Sarawak e-Kehakiman case search',
        url: 'https://ekss-portal.kehakiman.gov.my/portals/web/home/list_search_case?case_no=&ic_no=&name=Kavinath+Ganesan&state_id=13',
        observation: 'The direct URL could not be retrieved by the available page-fetch tool.',
        result: 'No case result observed; the query was not executed by the portal.'
      },
      {
        source: 'CMS-A case search',
        url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/search_cases/list',
        observation: 'Page text exposed case-number, I.C.-number and name fields, but displayed an AJAX error and a session-timeout/login message.',
        result: 'Search form backend unavailable in this check; no query submitted.'
      },
      {
        source: 'CMS-A judgments',
        url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/judgments/list/',
        observation: 'Direct page retrieval failed.',
        result: 'No judgment search executed.'
      }
    ],
    limitations: [
      'Sarawak state filter was not applied in a live portal session.',
      'No case-number or party-name query was submitted to a court database.',
      'No-result cannot be inferred from inaccessible pages.',
      'Coverage of historical or subordinate-court records remains unverified.'
    ],
    nextStep: 'Retry through a live public browser session; confirm Sarawak selection in the portal, submit the exact party-name query, and save the displayed result or error.'
  }
];

export const SEPARATE_WEB_INDEX_CHECK = {
  recordedAt: '2026-12-23T19:45:06+08:00',
  queries: [
    '"Kavinath Ganesan" site:kehakiman.gov.my',
    '"Kavinath Ganesan" site:ekss-portal.kehakiman.gov.my',
    '"Kavinath Ganesan" site:ekss-cmsa.kehakiman.gov.my'
  ],
  outcome: 'NO_RESULTS_RETURNED_BY_INDEX',
  meaning:
    'The search engine returned no results for these exact site-limited queries at the time checked. This is NOT an official court-portal no-hit and does NOT establish that no case exists.'
};

export const COURT_PORTAL_LAUNCH_LINKS = [
  {
    label: 'e-Kehakiman Sabah (state_id=12)',
    url: 'https://ekss-portal.kehakiman.gov.my/portals/web/home/list_search_case?case_no=&ic_no=&name=&state_id=12',
    scope: 'Sabah — open in live browser without full NRIC in URL'
  },
  {
    label: 'e-Kehakiman Sarawak (state_id=13)',
    url: 'https://ekss-portal.kehakiman.gov.my/portals/web/home/list_search_case?case_no=&ic_no=&name=&state_id=13',
    scope: 'Sarawak — open in live browser without full NRIC in URL'
  },
  {
    label: 'CMS-A Case Search',
    url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/search_cases/list',
    scope: 'Sabah & Sarawak case list portal'
  },
  {
    label: 'CMS-A Judgments',
    url: 'https://ekss-cmsa.kehakiman.gov.my/apps/ekss/cap/judgments/list/',
    scope: 'Sabah & Sarawak judgments list'
  },
  {
    label: 'eCourtServices File-Search Tickets (S10)',
    url: 'https://ecourtservices.kehakiman.gov.my/Ticket/Document',
    scope: 'Timed out on 2026-12-23 — retry directly in browser'
  }
];
