/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type EvidenceTier = 
  | 'T1_OFFICIAL_REGISTRY'     // Signed/XML from Zefix, SHAB, GLEIF, certified cantonal extract, court order
  | 'T2_THIRD_PARTY_PRIMARY'   // Independent bank confirmation, audited financials, SWIFT MT103/MT940, stamped filing
  | 'T3_SECONDARY_OPEN_SOURCE' // ICIJ Offshore Leaks, press report, OpenSanctions hit
  | 'T4_UNCORROBORATED';       // Forwarded PDF, spreadsheet, AI summary, asserted uncorroborated claim

export type EntitySchema = 
  | 'Company' 
  | 'Person' 
  | 'BankAccount' 
  | 'CourtCase' 
  | 'Document' 
  | 'Trust' 
  | 'RealEstate';

export type JurisdictionCode = 'CH' | 'KY' | 'MY' | 'SG' | 'US' | 'GB' | 'GLOBAL';

export interface FtMEntity {
  id: string;
  schema: EntitySchema;
  name: string;
  jurisdiction: JurisdictionCode;
  registrationNumber?: string;
  taxOrUid?: string;
  status: 'ACTIVE' | 'LIQUIDATION' | 'DISSOLVED' | 'UNVERIFIED' | 'STRIKE_OFF' | 'SANCTIONED';
  incorporationDate?: string;
  dissolutionDate?: string;
  address?: string;
  evidenceTier: EvidenceTier;
  confidenceScore: number; // 0-100
  sourceDocumentIds: string[];
  properties: Record<string, string | number | boolean | string[]>;
  redFlags?: string[];
  publicRegistryMatch: 'VERIFIED_MATCH' | 'NO_RECORD' | 'NEAR_MATCH_DISAMBIGUATION';
}

export interface BodsInterest {
  type: 'shareholding' | 'voting_rights' | 'senior_managing_official' | 'trust_settlor' | 'trust_protector' | 'trust_beneficiary' | 'nominee_arrangement' | 'signatory_authority';
  directOrIndirect: 'direct' | 'indirect' | 'unknown';
  share?: {
    exact?: number;
    min?: number;
    max?: number;
  };
  beneficialOwnershipOrControl: boolean;
}

export interface FtMEdge {
  id: string;
  schema: 'Ownership' | 'Directorship' | 'SignatoryAuthority' | 'Payment' | 'TrusteeRole' | 'BeneficiaryInterest' | 'LitigationClaim';
  sourceEntityId: string;
  targetEntityId: string;
  label: string;
  interest?: BodsInterest;
  amount?: {
    value: number;
    currency: 'CHF' | 'USD' | 'EUR' | 'MYR';
    tier: 'DECLARED_CAPITAL' | 'REPORTED_BALANCE' | 'VERIFIED_BANK_FLOW' | 'ENCUMBERED_FUNDS';
  };
  temporal: {
    startDate?: string;
    endDate?: string | null;
    dateFlag?: 'VALID_BUSINESS_DAY' | 'WEEKEND_EXECUTION_SATURDAY' | 'WEEKEND_EXECUTION_SUNDAY' | 'PUBLIC_HOLIDAY' | 'UNDATED';
  };
  provenance: {
    sourceType: 'OFFICIAL_REGISTRY' | 'BANK_STATEMENT' | 'UNVERIFIED_DOSSIER_CLAIM' | 'LEAK_ARCHIVE' | 'COURT_FILING';
    documentRef: string;
    sourceHashSha256: string | null;
    evidenceTier: EvidenceTier;
    validationErrors?: string[];
  };
}

export interface ValidationResult {
  ruleId: string;
  category: 'IBAN' | 'SWISS_UID' | 'MALAYSIAN_ID' | 'CALENDAR_SANITY' | 'STATUTE_CITATION' | 'NAME_DRIFT' | 'TRUST_STRUCTURE';
  status: 'VALID_FORMAT' | 'CHECKSUM_FAIL' | 'SYNTAX_ERROR' | 'ANOMALY_FLAGGED' | 'MANUAL_REVIEW';
  inputChecked: string;
  explanation: string;
  statutoryReference?: string;
  evidenceWeight: 'CRITICAL_DISQUALIFIER' | 'STRONG_RED_FLAG' | 'INFORMATIONAL';
}

export interface EvidenceDocument {
  id: string;
  title: string;
  jurisdiction: JurisdictionCode;
  documentType: 'CERTIFIED_EXTRACT' | 'SHAB_XML' | 'BANK_KYC_FORM_A' | 'SSM_E_INFO' | 'CAYMAN_CERT_OF_GOOD_STANDING' | 'SWIFT_MT103' | 'HIGH_COURT_INJUNCTION' | 'LHDN_TAX_ASSESSMENT' | 'GOVERNMENT_GAZETTE' | 'CIVIL_REGISTRY_CERTIFICATE';
  ingestionDate: string;
  legalAccessTier: 'PUBLIC_OPEN' | 'BULK_LEAK_ARCHIVE' | 'REGULATED_LEGITIMATE_INTEREST' | 'CLOSED_STATUTORY_WALL';
  chainOfCustodySha256: string;
  fileSizeKb: number;
  evidenceTier: EvidenceTier;
  analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE' | 'PENDING_HUMAN_TRIAGE' | 'FLAGGED_FOR_FABRICATION';
  extractedClaimsCount: number;
  validationFlags: string[];
  notes: string;
}

export interface ShabMutationEvent {
  publicationId: string;
  date: string;
  rubric: 'HR01' | 'HR02' | 'HR03'; // HR01: Incorp, HR02: Mutation, HR03: Deletion
  rubricLabel: string;
  canton: string;
  entityUid: string;
  companyName: string;
  summary: string;
  xmlPayloadSnippet: string;
  signatoryPowers: {
    person: string;
    role: string;
    power: 'signature_individuelle' | 'signature_collective_a_deux' | 'sans_signature';
  }[];
  statutoryAuditor: string;
  registeredCapital: string;
  domicileAddress: string;
  isVirtualOffice: boolean;
}

export interface LegalAccessMatrixItem {
  jurisdiction: string;
  sourceName: string;
  accessMethod: string;
  whatItProves: string;
  legalCeiling2026: string;
  apiAvailable: boolean;
  endpointOrPortal: string;
  recommendedWorkflow: string;
}

export interface ExtractedClaimCandidate {
  id: string;
  documentId: string;
  claimType: 'OWNERSHIP' | 'DIRECTORSHIP' | 'BANK_MANDATE' | 'PAYMENT' | 'TRUST_ROLE';
  sourceEntityName: string;
  targetEntityName: string;
  rawTextSnippet: string;
  extractedValues: {
    sharePercentage?: number;
    amount?: number;
    currency?: string;
    claimedIban?: string;
    claimedUid?: string;
    executionDate?: string;
    signatoryAuthority?: string;
    governingStatute?: string;
  };
  validationErrors: string[];
  gateStatus: 'PASSED' | 'CHECKSUM_FAIL' | 'ANOMALY_FLAGGED' | 'PENDING_REVIEW';
  promotedToGraph: boolean;
  proposedTier: EvidenceTier;
}

export interface LegalTaskTicket {
  id: string;
  title: string;
  targetJurisdiction: JurisdictionCode;
  authorityOrCourt: string;
  status: 'DRAFTED' | 'FILED_PENDING_RESPONSE' | 'CERTIFICATE_ISSUED' | 'DISMISSED';
  legalBasis: string;
  objective: string;
  referenceDocket: string;
  lastUpdated: string;
  formalDraftText: string;
}

export type InvestigatorRole = 'LEAD_INVESTIGATOR' | 'FORENSIC_ACCOUNTANT' | 'COMPLIANCE_OFFICER' | 'JUDICIAL_COUNSEL';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  role: InvestigatorRole;
  action: 'INTAKE_DOSSIER' | 'VALIDATOR_RUN' | 'CLAIM_PROMOTION' | 'QUARANTINE_FLAG' | 'LEGAL_TICKET_GENERATED' | 'AUDIT_EXPORT';
  summary: string;
  hashReference?: string;
}

export interface SanctionOrPepHit {
  id: string;
  entityId: string;
  entityName: string;
  category: 'SANCTIONS' | 'PEP' | 'RCA_FAMILY_ASSOCIATE' | 'CRIME_WATCHLIST' | 'CLEARED';
  pepTier?: 'PEP_TIER_1' | 'PEP_TIER_2' | 'PEP_TIER_3' | 'FAMILY_MEMBER' | 'CLOSE_ASSOCIATE';
  programs: string[];
  matchScore: number; // 0-100
  matchedName: string;
  matchedAlias?: string[];
  officialListingUrl?: string;
  openSanctionsId: string;
  birthDate?: string;
  nationality?: string;
  publicOfficeHeld?: string;
  familyRelationship?: string;
  analystTriage: 'CONFIRMED_HIT' | 'FALSE_POSITIVE' | 'UNDER_REVIEW';
  notes: string;
}

export interface SourceOfFundsOrigin {
  id: string;
  entityId: string;
  entityName: string;
  fundType: 'COMMERCIAL_REVENUE' | 'FIDUCIARY_LOAN' | 'EQUITY_INJECTION' | 'FAMILY_INHERITANCE' | 'GOVERNMENT_CONTRACT' | 'UNKNOWN_DECLARED';
  declaredOrigin: string;
  corroborationTier: EvidenceTier;
  declaredAmount: number;
  verifiedAmount: number;
  currency: 'USD' | 'CHF' | 'MYR' | 'EUR';
  flowPath: string[];
  redFlags: string[];
  probativeStatus: 'VERIFIED' | 'DISCREPANT' | 'QUARANTINED_UNPROVEN';
  sourceDocumentRef: string;
}

export interface FamilyFounderLink {
  id: string;
  targetPersonId: string;
  targetPersonName: string;
  relatedPersonName: string;
  relationshipType: 'PATERNAL' | 'MATERNAL' | 'SPOUSAL' | 'SIBLING' | 'FOUNDER_PARTNER' | 'FIDUCIARY_NOMINEE';
  politicalOrCorporateRole: string;
  pepFlag: boolean;
  pepTier?: string;
  jurisdiction: JurisdictionCode;
  sharedEntities: string[];
  probativeEvidence: string;
  signatoryOverlaps?: string[];
}

export interface IdentityDivergenceProfile {
  primaryProfile: {
    fullName: string;
    dateOfBirth: string; // '1989-10-14'
    nric: string; // '891014-14-5231'
    issuingAuthority: string;
    legalStatus: 'CONSTITUTIONAL_PRIMARY_RECORD';
    paternityEstablished: boolean;
    fatherName: string;
    fatherNric: string;
    sourceDocument: string;
    ageAtMilestones: {
      ministerialExco2008: number;
      portChairmanship2013: number;
      crestlineIncorp2018: number;
      maccInquiry2023: number;
    };
  };
  secondaryProfile: {
    fullName: string;
    dateOfBirth: string; // '1996-09-06'
    nricOrPassport: string;
    issuingAuthority: string;
    legalStatus: 'DISCREPANT_SYNTHETIC_OVERLAY';
    paternityEstablished: boolean;
    fatherName: string;
    sourceDocument: string;
    ageAtMilestones: {
      ministerialExco2008: number;
      portChairmanship2013: number;
      crestlineIncorp2018: number;
      maccInquiry2023: number;
    };
  };
  divergenceMetrics: {
    dobDeltaDays: number;
    dobDeltaYears: string;
    patronymicVariant: string;
    levenshteinDistance: number;
    soundexCode: string;
    algorithmicEvasionScore: number | null; // null when not assessed
  };
  evasionMechanisms: {
    fatfRcaBypass: string;
    chronologicalImpossibility: string;
    amlComplianceDeception: string;
    jpnBiometricConfirmation: string;
  };
}

export interface GazetteDocumentRecord {
  id: string;
  type: 'STATE_GOVERNMENT_GAZETTE' | 'FEDERAL_GOVERNMENT_GAZETTE' | 'DEED_POLL_GAZETTE' | 'JUDICIAL_GAZETTE';
  gazetteNumber: string;
  volumeAndIssue: string;
  publicationDate: string;
  jurisdiction: JurisdictionCode;
  officialTitle: string;
  appointingAuthority: string;
  governingStatute: string;
  appointeeName: string;
  verbatimExcerpt: string;
  procurementOrAssetScope: string;
  sourceHashSha256: string;
  vaultDocRef: string;
  officialUrl?: string;
}

export interface MinisterialDossier {
  personId: string;
  fullName: string;
  title: string;
  honorificTitle: string;
  nricNumber: string;
  stateDomicile: string;
  pepClassification: string;
  biologicalLineage: {
    relationship: string;
    offspringName: string;
    offspringNric: string;
    birthCertificateRef: string;
    jpnRegistryExtractionDate: string;
    documentaryProofHashSha256: string;
    nameVariantAnalysis: string;
  };
  identityDivergence: IdentityDivergenceProfile;
  gazetteRecords: GazetteDocumentRecord[];
  ministerialAppointments: {
    id: string;
    period: string;
    officeTitle: string;
    portfolioOrAgency: string;
    gazetteReference: string;
    evidenceTier: EvidenceTier;
    statutoryAuthority: string;
    infrastructureOversight: string;
  }[];
  corporateInterlocks: {
    entityName: string;
    ssmNumber: string;
    jurisdiction: JurisdictionCode;
    declaredRole: string;
    equityOrControl: string;
    nomineeMechanism: string;
    probativeStatus: 'VERIFIED' | 'DISCREPANT' | 'QUARANTINED';
  }[];
  regulatoryActions: {
    agency: string;
    docketRef: string;
    date: string;
    allegation: string;
    currentRemedy: string;
  }[];
  probativeVaultDocuments: string[];
}

export interface AssetTraceHop {
  step: number;
  edgeId: string;
  schema: FtMEdge['schema'];
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  direction: 'OUTGOING' | 'INCOMING';
  label: string;
  evidenceTier: EvidenceTier;
  documentRef: string;
  hasSha256: boolean;
  validationErrors: string[];
  amount?: FtMEdge['amount'];
  date?: string;
}

export interface AssetTracePath {
  id: string;
  hops: AssetTraceHop[];
  weakestTier: EvidenceTier;
  totalErrors: number;
  hasLegalWall: boolean;
  uboVerdict: 'VERIFIED_UBO' | 'INCONCLUSIVE_LEGAL_WALL' | 'BLOCKED_UNCORROBORATED_CLAIM';
  legalBlockers: string[];
}

export interface AssetTraceQueryResult {
  queryTimestamp: string;
  sourceEntityId: string;
  targetEntityId: string;
  mode: 'LOCAL_GRAPH_FIXTURE_ONLY';
  pathsFound: AssetTracePath[];
  candidateUbos: {
    entityId: string;
    name: string;
    jurisdiction: JurisdictionCode;
    evidenceTier: EvidenceTier;
    confidenceScore: number;
    statusNote: string;
  }[];
  summary: string;
}

export interface CimbAccountClosureIntake {
  nricInput: string;
  eventYear: string;
  bankName: string;
  accountType: string;
  branchOrCity: string;
  closureDate: string;
  bankCallSummary: string;
  closingChequeAmountMyr: string;
  chequeReference: string;
  policeReportRef: string;
  bnmTicketRef: string;
  cimbCaseRef: string;
  statementObtained: boolean;
  userNotes: string;
  lastSavedAt: string;
}

export interface ProcessChecklistStep {
  id: string;
  phase: 'MY_BANK_RECORDS' | 'MY_ESCALATION' | 'MY_IDENTITY_CHECK' | 'CROSS_BORDER_LEGAL';
  title: string;
  authority: string;
  legalBasis: string;
  actionDetail: string;
  evidenceToCollect: string;
  completed: boolean;
}


