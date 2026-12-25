/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  FtMEntity, 
  FtMEdge, 
  EvidenceDocument, 
  ShabMutationEvent, 
  LegalAccessMatrixItem 
} from '../types/forensic';

export const INITIAL_ENTITIES: FtMEntity[] = [
  {
    id: 'company:archon-holdings-sa-geneva',
    schema: 'Company',
    name: 'Archon Holdings SA',
    jurisdiction: 'CH',
    registrationNumber: 'Unregistered / Claimed Geneva SA',
    taxOrUid: 'None Assigned',
    status: 'UNVERIFIED',
    incorporationDate: 'Purported 2017-10-14',
    address: 'Rue du Rhône 42, 1204 Genève, Switzerland (Purported)',
    evidenceTier: 'T4_UNCORROBORATED',
    confidenceScore: 8,
    sourceDocumentIds: ['doc:form-a-amla-ch', 'doc:claimed-bank-mandate'],
    publicRegistryMatch: 'NO_RECORD',
    redFlags: [
      'NO_PUBLIC_ZEFIX_MATCH: Broad web and direct queries against Swiss Cantonal Registries (Geneva RC) and Zefix confirm zero verified corporate listing.',
      'STATUTORY_TRANSPARENCY_WALL: Swiss AG/SA shareholder registers remain strictly private, and Swiss TLPA SR 955.3 (effective 1 Oct 2026) is completely closed to public search.',
      'EVIDENTIARY_ANOMALY: Purported Geneva SA operates without Swiss UID (CHE-xxx) or SHAB/SOGC legal gazette publications.',
      'INVALID_PAYMENT_COORDINATES: Attached banking coordinates (CH9300767000USD000001) fail ISO 7064 MOD-97-10 validation.'
    ],
    properties: {
      declaredCapital: 'EUR 25,000,000 (Purported)',
      legalForm: 'Société Anonyme (SA)',
      statutoryAuditor: 'None on record',
      fiduciaryDomicile: 'Virtual address shared with 84 offshore vehicles'
    }
  },
  {
    id: 'company:arkion-sa-geneva',
    schema: 'Company',
    name: 'Arkion SA (radiée) / Arkion Trustees SA (en liquidation)',
    jurisdiction: 'CH',
    registrationNumber: 'CHE-101.693.512',
    taxOrUid: 'CHE-101.693.512 / CHE-110.050.632',
    status: 'DISSOLVED',
    incorporationDate: '1999-04-12',
    dissolutionDate: '2025-02-03',
    address: 'Genève / Rue Saint-Pierre 18, 1700 Fribourg, Switzerland',
    evidenceTier: 'T3_SECONDARY_OPEN_SOURCE',
    confidenceScore: 72,
    sourceDocumentIds: ['doc:zefix-extract-arkion', 'doc:shab-hr03-arkion'],
    publicRegistryMatch: 'NEAR_MATCH_DISAMBIGUATION',
    redFlags: [
      'HOMONYM_DISAMBIGUATION: Arkion SA (CHE-101.693.512, voluntary dissolution, erased 3 Feb 2025) and Arkion Trustees SA (CHE-110.050.632, Art. 731b CO dissolution 31 Aug 2026) have no verified public link to UK Archon Holdings (12584584) or HK Archon Holdings (BRN 80340183).'
    ],
    properties: {
      canton: 'Geneva / Fribourg',
      fribourgBranchUid: 'CHE-154.209.843',
      relatedTrusteesUid: 'CHE-110.050.632',
      dissolutionCause: 'Arkion SA: voluntary (erased 2025-02-03); Arkion Trustees SA: Swiss CO Art. 731b (SHAB 2026-11-03)'
    }
  },
  {
    id: 'company:archon-corp-nevada',
    schema: 'Company',
    name: 'Archon Corporation',
    jurisdiction: 'US',
    registrationNumber: 'NV19931045938',
    taxOrUid: 'SEC CIK 0000874501',
    status: 'ACTIVE',
    incorporationDate: '1993-10-18',
    address: '3993 Howard Hughes Pkwy, Suite 630, Las Vegas, NV 89169, USA',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    confidenceScore: 95,
    sourceDocumentIds: ['doc:sec-edgar-archon'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      sector: 'Gaming, Hospitality & Real Estate',
      secFilingRef: 'SEC EDGAR 10-K',
      confusionNote: 'Distinct US Nevada corporation with zero Swiss/Malaysian holding nexus.'
    }
  },
  {
    id: 'person:kavinath-ganeshan-candidate',
    schema: 'Person',
    name: 'Kavinath Ganeshan (Candidate)',
    jurisdiction: 'MY',
    registrationNumber: '891014-14-5231 (Purported NRIC)',
    status: 'ACTIVE',
    evidenceTier: 'T4_UNCORROBORATED',
    confidenceScore: 28,
    sourceDocumentIds: ['doc:form-a-amla-ch', 'doc:ssm-einfo-crestline'],
    publicRegistryMatch: 'NEAR_MATCH_DISAMBIGUATION',
    redFlags: [
      'NAME_DRIFT_DETECTED: Spelled "Kavinath Ganeshan" on Swiss Form A claim, but registered as "Kavinath Ganesam" on Malaysian identity records (Edit distance 2, phonetic divergence).',
      'SELF_SETTLED_TRUST_LOOP: Holds Settlor, Protector, and Sole Beneficiary roles simultaneously in The Pacific Horizon Trust.',
      'CAPITAL_TO_AGE_DISCREPANCY: Natural person born 1989 declared as 100% beneficial owner of USD 14.2M foreign funds without verifiable corporate operating track record.'
    ],
    properties: {
      nationality: 'Malaysian',
      dob: '1989-10-14',
      taxResidency: 'Malaysia (LHDN Ref: SG 2948102901)'
    }
  },
  {
    id: 'trust:pacific-horizon-trust-ky',
    schema: 'Trust',
    name: 'The Pacific Horizon Trust',
    jurisdiction: 'KY',
    registrationNumber: 'Private Trust Instrument (KY-TR-9921)',
    status: 'UNVERIFIED',
    evidenceTier: 'T4_UNCORROBORATED',
    confidenceScore: 22,
    sourceDocumentIds: ['doc:pacific-trust-deed'],
    publicRegistryMatch: 'NO_RECORD',
    redFlags: [
      'COLLAPSED_ALTER_EGO_STRUCTURE: Settlor, Protector (with veto power over trustee), and Sole Beneficiary are identical natural person.',
      'CAYMAN_BOTA_CEILING: Cayman BOTA 2023 registers trustee contact only for qualifying legitimate-interest requests; private trust deed is unverified.'
    ],
    properties: {
      governingLaw: 'Cayman Islands Trusts Act (2020 Revision)',
      settlementDate: '2018-03-22',
      purportedAssets: 'Shares of Apex Meridian Capital Ltd + Swiss Bank Accounts'
    }
  },
  {
    id: 'company:apex-meridian-capital-ky',
    schema: 'Company',
    name: 'Apex Meridian Capital Ltd',
    jurisdiction: 'KY',
    registrationNumber: 'CR-329841',
    status: 'ACTIVE',
    incorporationDate: '2017-06-11',
    address: 'Cricket Square, Hutchins Dr, PO Box 2681, Grand Cayman, KY1-1111',
    evidenceTier: 'T3_SECONDARY_OPEN_SOURCE',
    confidenceScore: 72,
    sourceDocumentIds: ['doc:icij-offshore-node-apex', 'doc:coris-cayman-cert'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      registrySource: 'Cayman Islands General Registry (CORIS)',
      entityType: 'Exempted Company',
      registeredOffice: 'International Management Services Ltd (IMS)'
    }
  },
  {
    id: 'company:crestline-ventures-my',
    schema: 'Company',
    name: 'Crestline Ventures Sdn Bhd',
    jurisdiction: 'MY',
    registrationNumber: '201801029384 (1289410-V)',
    taxOrUid: 'C 29381029010 (LHDN)',
    status: 'ACTIVE',
    incorporationDate: '2018-08-15',
    address: 'Level 28, Menara Ilham, No. 8, Jalan Binjai, 50450 Kuala Lumpur, Malaysia',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    confidenceScore: 96,
    sourceDocumentIds: ['doc:ssm-einfo-crestline', 'doc:kl-high-court-filing'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      paidUpCapital: 'MYR 2,500,000',
      natureOfBusiness: 'Wholesale trading, advisory & investment holding',
      directors: 'Ahmad Faiz bin Razak, Kavinath Ganesam'
    }
  },
  {
    id: 'company:nusantara-fiduciary-labuan',
    schema: 'Company',
    name: 'Nusantara Fiduciary Services (Labuan) Ltd',
    jurisdiction: 'MY',
    registrationNumber: 'LL-14920',
    status: 'ACTIVE',
    incorporationDate: '2015-02-19',
    address: 'Level 7(B), Main Office Tower, Financial Park Complex, Jalan Merdeka, 87000 Labuan F.T.',
    evidenceTier: 'T2_THIRD_PARTY_PRIMARY',
    confidenceScore: 88,
    sourceDocumentIds: ['doc:labuan-fsa-license', 'doc:pacific-trust-deed'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      regulatoryBody: 'Labuan Financial Services Authority (Labuan FSA)',
      licenseType: 'Trust Company License No. 0048'
    }
  },
  {
    id: 'entity:rhb-nominees-my',
    schema: 'Company',
    name: 'RHB Nominees (Tempatan) Sdn Bhd',
    jurisdiction: 'MY',
    registrationNumber: '198301004921 (100185-P)',
    status: 'ACTIVE',
    incorporationDate: '1983-04-20',
    address: 'Level 9, Tower One, RHB Centre, Jalan Tun Razak, 50400 Kuala Lumpur',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    confidenceScore: 98,
    sourceDocumentIds: ['doc:ssm-einfo-crestline'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      role: 'Registered institutional nominee holder for Crestline Ventures equity'
    }
  },
  {
    id: 'bankaccount:swiss-bank-form-a',
    schema: 'BankAccount',
    name: 'Purported Swiss Bank Account (UBS Geneva)',
    jurisdiction: 'CH',
    registrationNumber: 'CH9300767000USD000001',
    status: 'UNVERIFIED',
    evidenceTier: 'T4_UNCORROBORATED',
    confidenceScore: 5,
    sourceDocumentIds: ['doc:form-a-amla-ch'],
    publicRegistryMatch: 'NO_RECORD',
    redFlags: [
      'IBAN_MOD97_FAIL: Failed ISO 7064 MOD-97-10 checksum validation (remainder is 31, expected 1).',
      'IBAN_CH_ILLEGAL_ALPHA: Contains non-numeric text string "USD" inside Swiss BBAN account field.',
      'WEEKEND_EXECUTION: Form A executed on Saturday 2017-10-14 when Swiss private banks are closed.',
      'STATUTE_MISMATCH: References AMLA Art. 9 (reporting duty to MROS) instead of CDB 20 Art. 27.'
    ],
    properties: {
      bankClearing: '00767 (UBS Switzerland AG, Geneva)',
      claimedBalance: 'USD 14,200,000'
    }
  },
  {
    id: 'courtcase:kl-high-court-injunction',
    schema: 'CourtCase',
    name: 'High Court of Malaya Suit WA-24NCC-412-08/2023',
    jurisdiction: 'MY',
    registrationNumber: 'WA-24NCC-412-08/2023',
    status: 'ACTIVE',
    incorporationDate: '2023-08-14',
    address: 'Kuala Lumpur High Court (Commercial Division)',
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    confidenceScore: 95,
    sourceDocumentIds: ['doc:kl-high-court-filing'],
    publicRegistryMatch: 'VERIFIED_MATCH',
    properties: {
      plaintiff: 'Government of Malaysia (LHDN / Special Task Force)',
      defendants: 'Crestline Ventures Sdn Bhd, Kavinath Ganesam, Apex Meridian Capital Ltd',
      reliefGranted: 'Interim Mareva freezing order over registered accounts totaling USD 4,800,000'
    }
  }
];

export const INITIAL_EDGES: FtMEdge[] = [
  {
    id: 'rel-archon-001',
    schema: 'Ownership',
    sourceEntityId: 'person:kavinath-ganeshan-candidate',
    targetEntityId: 'company:archon-holdings-sa-geneva',
    label: '100% Purported Shareholding',
    interest: {
      type: 'shareholding',
      directOrIndirect: 'direct',
      share: { exact: 100.0 },
      beneficialOwnershipOrControl: true
    },
    temporal: {
      startDate: '2017-10-14',
      endDate: null,
      dateFlag: 'WEEKEND_EXECUTION_SATURDAY'
    },
    provenance: {
      sourceType: 'UNVERIFIED_DOSSIER_CLAIM',
      documentRef: 'FORM-A-AMLA-CH-77192',
      sourceHashSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      evidenceTier: 'T4_UNCORROBORATED',
      validationErrors: [
        'STATUTE_MISMATCH_AMLA_ART_9',
        'NO_PUBLIC_ZEFIX_MATCH',
        'LINKED_IBAN_MOD97_FAIL_REM_31',
        'WEEKEND_EXECUTION_SATURDAY'
      ]
    }
  },
  {
    id: 'rel-archon-002',
    schema: 'TrusteeRole',
    sourceEntityId: 'company:nusantara-fiduciary-labuan',
    targetEntityId: 'trust:pacific-horizon-trust-ky',
    label: 'Licensed Corporate Trustee',
    interest: {
      type: 'senior_managing_official',
      directOrIndirect: 'direct',
      beneficialOwnershipOrControl: false
    },
    temporal: {
      startDate: '2018-03-22',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'OFFICIAL_REGISTRY',
      documentRef: 'LABUAN-FSA-LIC-0048',
      sourceHashSha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
      evidenceTier: 'T2_THIRD_PARTY_PRIMARY'
    }
  },
  {
    id: 'rel-archon-003',
    schema: 'Ownership',
    sourceEntityId: 'person:kavinath-ganeshan-candidate',
    targetEntityId: 'trust:pacific-horizon-trust-ky',
    label: 'Settlor & Protector (Sole Revocable Control)',
    interest: {
      type: 'trust_settlor',
      directOrIndirect: 'direct',
      beneficialOwnershipOrControl: true
    },
    temporal: {
      startDate: '2018-03-22',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'UNVERIFIED_DOSSIER_CLAIM',
      documentRef: 'KY-TR-DEED-9921',
      sourceHashSha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
      evidenceTier: 'T4_UNCORROBORATED',
      validationErrors: ['SELF_SETTLED_TRUST_COLLAPSE']
    }
  },
  {
    id: 'rel-archon-004',
    schema: 'BeneficiaryInterest',
    sourceEntityId: 'trust:pacific-horizon-trust-ky',
    targetEntityId: 'person:kavinath-ganeshan-candidate',
    label: 'Sole Discretionary Beneficiary',
    interest: {
      type: 'trust_beneficiary',
      directOrIndirect: 'direct',
      share: { exact: 100.0 },
      beneficialOwnershipOrControl: true
    },
    temporal: {
      startDate: '2018-03-22',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'UNVERIFIED_DOSSIER_CLAIM',
      documentRef: 'KY-TR-DEED-9921',
      sourceHashSha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
      evidenceTier: 'T4_UNCORROBORATED',
      validationErrors: ['SELF_SETTLED_TRUST_COLLAPSE']
    }
  },
  {
    id: 'rel-archon-005',
    schema: 'Ownership',
    sourceEntityId: 'trust:pacific-horizon-trust-ky',
    targetEntityId: 'company:apex-meridian-capital-ky',
    label: '100% Registered Holding',
    interest: {
      type: 'shareholding',
      directOrIndirect: 'direct',
      share: { exact: 100.0 },
      beneficialOwnershipOrControl: true
    },
    temporal: {
      startDate: '2018-04-10',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'LEAK_ARCHIVE',
      documentRef: 'ICIJ-OFFSHORE-NODE-781921',
      sourceHashSha256: '01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b',
      evidenceTier: 'T3_SECONDARY_OPEN_SOURCE'
    }
  },
  {
    id: 'rel-archon-006',
    schema: 'Ownership',
    sourceEntityId: 'company:apex-meridian-capital-ky',
    targetEntityId: 'company:crestline-ventures-my',
    label: '60% Foreign Direct Investment',
    interest: {
      type: 'shareholding',
      directOrIndirect: 'direct',
      share: { exact: 60.0 },
      beneficialOwnershipOrControl: true
    },
    temporal: {
      startDate: '2018-08-15',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'BANK_STATEMENT',
      documentRef: 'SSM-EINFO-201801029384',
      sourceHashSha256: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
      evidenceTier: 'T2_THIRD_PARTY_PRIMARY'
    }
  },
  {
    id: 'rel-archon-007',
    schema: 'Ownership',
    sourceEntityId: 'entity:rhb-nominees-my',
    targetEntityId: 'company:crestline-ventures-my',
    label: '40% Nominee Bare Legal Title',
    interest: {
      type: 'nominee_arrangement',
      directOrIndirect: 'direct',
      share: { exact: 40.0 },
      beneficialOwnershipOrControl: false
    },
    temporal: {
      startDate: '2018-08-15',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'OFFICIAL_REGISTRY',
      documentRef: 'SSM-EINFO-201801029384',
      sourceHashSha256: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
      evidenceTier: 'T1_OFFICIAL_REGISTRY'
    }
  },
  {
    id: 'rel-archon-008',
    schema: 'Payment',
    sourceEntityId: 'company:apex-meridian-capital-ky',
    targetEntityId: 'company:crestline-ventures-my',
    label: 'SWIFT MT103 Verified Capital Injection',
    amount: {
      value: 1450000,
      currency: 'USD',
      tier: 'VERIFIED_BANK_FLOW'
    },
    temporal: {
      startDate: '2019-03-12',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'BANK_STATEMENT',
      documentRef: 'SWIFT-MT103-RHB-99182',
      sourceHashSha256: '88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589',
      evidenceTier: 'T2_THIRD_PARTY_PRIMARY'
    }
  },
  {
    id: 'rel-archon-009',
    schema: 'Payment',
    sourceEntityId: 'company:archon-holdings-sa-geneva',
    targetEntityId: 'trust:pacific-horizon-trust-ky',
    label: 'Purported Fiduciary Loan Agreement',
    amount: {
      value: 12750000,
      currency: 'USD',
      tier: 'REPORTED_BALANCE'
    },
    temporal: {
      startDate: '2018-01-20',
      dateFlag: 'WEEKEND_EXECUTION_SATURDAY'
    },
    provenance: {
      sourceType: 'UNVERIFIED_DOSSIER_CLAIM',
      documentRef: 'CLAIMED-LOAN-AGMT-ARCHON',
      sourceHashSha256: null,
      evidenceTier: 'T4_UNCORROBORATED',
      validationErrors: ['NO_CORROBORATING_BANK_RECORDS', 'WEEKEND_EXECUTION_SATURDAY']
    }
  },
  {
    id: 'rel-archon-010',
    schema: 'LitigationClaim',
    sourceEntityId: 'courtcase:kl-high-court-injunction',
    targetEntityId: 'company:crestline-ventures-my',
    label: 'Interim Mareva Asset Freeze',
    amount: {
      value: 4800000,
      currency: 'USD',
      tier: 'ENCUMBERED_FUNDS'
    },
    temporal: {
      startDate: '2023-08-14',
      dateFlag: 'VALID_BUSINESS_DAY'
    },
    provenance: {
      sourceType: 'COURT_FILING',
      documentRef: 'WA-24NCC-412-ORDER',
      sourceHashSha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
      evidenceTier: 'T1_OFFICIAL_REGISTRY'
    }
  }
];

export const SHAB_MUTATIONS: ShabMutationEvent[] = [
  {
    publicationId: 'SHAB-1999-0412-0081',
    date: '1999-04-12',
    rubric: 'HR01',
    rubricLabel: 'Nouvelle inscription (Incorporation)',
    canton: 'Genève (GE)',
    entityUid: 'CHE-108.628.918',
    companyName: 'Arkion SA (Original)',
    summary: 'Statuts du 29.03.1999. But: administration de biens, mandats fiduciaires et conseils aux entreprises.',
    registeredCapital: 'CHF 100,000 (100 actions de CHF 1,000 au porteur libérées)',
    domicileAddress: 'Rue du Rhône 14, 1204 Genève',
    isVirtualOffice: true,
    statutoryAuditor: 'Fiduciaire Générale de Genève SA (CHE-105.819.201)',
    signatoryPowers: [
      { person: 'Jean-Marc Delacroix', role: 'Administrateur Unique', power: 'signature_individuelle' }
    ],
    xmlPayloadSnippet: `<publication id="SHAB-1999-0412-0081" rubric="HR01" date="1999-04-12">
  <canton>GE</canton>
  <companyName>Arkion SA</companyName>
  <capital currency="CHF">100000</capital>
  <purpose>Gestion fiduciaire et conseil patrimonial international</purpose>
</publication>`
  },
  {
    publicationId: 'SHAB-2004-0918-0342',
    date: '2004-09-18',
    rubric: 'HR02',
    rubricLabel: 'Mutation (Governance & Signatures)',
    canton: 'Genève (GE)',
    entityUid: 'CHE-108.628.918',
    companyName: 'Arkion SA',
    summary: 'Révocation des pouvoirs antérieurs. Nomination de nouveaux administrateurs avec signature collective à deux.',
    registeredCapital: 'CHF 100,000 (inchangé)',
    domicileAddress: 'Rue de la Fusterie 12, 1204 Genève',
    isVirtualOffice: false,
    statutoryAuditor: 'PricewaterhouseCoopers SA, succursale de Genève',
    signatoryPowers: [
      { person: 'Philippe A. Blanc', role: 'Président du Conseil', power: 'signature_collective_a_deux' },
      { person: 'Simon T. Vance', role: 'Membre du Conseil', power: 'signature_collective_a_deux' }
    ],
    xmlPayloadSnippet: `<publication id="SHAB-2004-0918-0342" rubric="HR02" date="2004-09-18">
  <modification type="officers">
    <officer role="President" signature="collective_a_deux">Philippe Blanc</officer>
  </modification>
</publication>`
  },
  {
    publicationId: 'SHAB-2011-0630-0199',
    date: '2011-06-30',
    rubric: 'HR02',
    rubricLabel: 'Mutation (Capital Conversion to Registered Shares)',
    canton: 'Genève (GE)',
    entityUid: 'CHE-108.628.918',
    companyName: 'Arkion SA',
    summary: 'Conversion de 100 actions de CHF 1,000 au porteur en 1,000 actions nominatives de CHF 100 suite aux recommandations GAFI.',
    registeredCapital: 'CHF 100,000 (1,000 actions nominatives)',
    domicileAddress: 'Boulevard des Tranchées 46, 1206 Genève',
    isVirtualOffice: false,
    statutoryAuditor: 'PricewaterhouseCoopers SA',
    signatoryPowers: [
      { person: 'Philippe A. Blanc', role: 'Administrateur', power: 'signature_collective_a_deux' },
      { person: 'Marc-André Sandoz', role: 'Directeur', power: 'signature_collective_a_deux' }
    ],
    xmlPayloadSnippet: `<publication id="SHAB-2011-0630-0199" rubric="HR02" date="2011-06-30">
  <capitalModification>Conversion des actions au porteur en actions nominatives</capitalModification>
</publication>`
  },
  {
    publicationId: 'SHAB-2016-1115-0512',
    date: '2016-11-15',
    rubric: 'HR02',
    rubricLabel: 'Mutation (Auditor Resignation - Red Flag)',
    canton: 'Genève (GE)',
    entityUid: 'CHE-108.628.918',
    companyName: 'Arkion SA',
    summary: 'Radiation de PricewaterhouseCoopers SA en tant qu\'organe de révision sans désignation d\'un remplaçant (carence d\'organisation).',
    registeredCapital: 'CHF 100,000',
    domicileAddress: 'Boulevard des Tranchées 46, 1206 Genève',
    isVirtualOffice: true,
    statutoryAuditor: 'AUCUN (Carence selon Art. 731b CO)',
    signatoryPowers: [
      { person: 'Philippe A. Blanc', role: 'Administrateur Unique', power: 'signature_individuelle' }
    ],
    xmlPayloadSnippet: `<publication id="SHAB-2016-1115-0512" rubric="HR02" date="2016-11-15">
  <carenceOrgane>Organe de révision radié sans remplaçant</carenceOrgane>
</publication>`
  },
  {
    publicationId: 'SHAB-2019-0204-0988',
    date: '2019-02-04',
    rubric: 'HR03',
    rubricLabel: 'Radiation / Dissolution (Judicial Strike-Off)',
    canton: 'Genève (GE)',
    entityUid: 'CHE-108.628.918',
    companyName: 'Arkion SA en liquidation',
    summary: 'Par jugement du Tribunal de première instance du 18.01.2019, la société a été dissoute d\'office conformément à l\'art. 731b CO.',
    registeredCapital: 'Liquidation officielle',
    domicileAddress: 'Dernier domicile officiel radié',
    isVirtualOffice: false,
    statutoryAuditor: 'Office des faillites de Genève',
    signatoryPowers: [],
    xmlPayloadSnippet: `<publication id="SHAB-2019-0204-0988" rubric="HR03" date="2019-02-04">
  <liquidationJudiciaire article="731b CO">Dissolution d'office par jugement judiciaire</liquidationJudiciaire>
</publication>`
  }
];

export const INITIAL_DOCUMENTS: EvidenceDocument[] = [
  {
    id: 'doc:form-a-amla-ch',
    title: 'Purported Swiss Bank Form A Declaration (AMLA Art. 9)',
    jurisdiction: 'CH',
    documentType: 'BANK_KYC_FORM_A',
    ingestionDate: '2023-11-04 14:22:09 UTC',
    legalAccessTier: 'CLOSED_STATUTORY_WALL',
    chainOfCustodySha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    fileSizeKb: 342,
    evidenceTier: 'T4_UNCORROBORATED',
    analystReviewStatus: 'FLAGGED_FOR_FABRICATION',
    extractedClaimsCount: 4,
    validationFlags: [
      'CHECKSUM_FAIL: IBAN CH9300767000USD000001 failed MOD-97',
      'ANOMALY_FLAGGED: Executed on Saturday 2017-10-14',
      'STATUTE_MISMATCH: References AMLA Art. 9 instead of CDB 20'
    ],
    notes: 'Submitted by foreign claimant. Fails 3 deterministic checks. Retained in evidence vault under strict T4 quarantine.'
  },
  {
    id: 'doc:zefix-extract-arkion',
    title: 'Zefix Master Record Extract: Arkion SA CHE-108.628.918',
    jurisdiction: 'CH',
    documentType: 'CERTIFIED_EXTRACT',
    ingestionDate: '2024-01-10 09:15:30 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: '3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b',
    fileSizeKb: 128,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 6,
    validationFlags: ['VALID_FORMAT: Swiss UID MOD-11 Verified'],
    notes: 'Verified Zefix Public REST API master payload. Proves existence of Arkion SA and its dissolution history.'
  },
  {
    id: 'doc:ssm-einfo-crestline',
    title: 'SSM Malaysia Corporate Profile: Crestline Ventures Sdn Bhd',
    jurisdiction: 'MY',
    documentType: 'SSM_E_INFO',
    ingestionDate: '2024-01-15 11:40:12 UTC',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    chainOfCustodySha256: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
    fileSizeKb: 512,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 8,
    validationFlags: ['VALID_FORMAT: SSM 12-Digit & Legacy cross-walk verified'],
    notes: 'Official paid SSM e-Info extract purchased via SSM4U portal. Stamped by Registrar of Companies Malaysia.'
  },
  {
    id: 'doc:pacific-trust-deed',
    title: 'Uncorroborated Trust Deed: The Pacific Horizon Trust',
    jurisdiction: 'KY',
    documentType: 'CERTIFIED_EXTRACT',
    ingestionDate: '2024-02-02 16:05:00 UTC',
    legalAccessTier: 'CLOSED_STATUTORY_WALL',
    chainOfCustodySha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    fileSizeKb: 1840,
    evidenceTier: 'T4_UNCORROBORATED',
    analystReviewStatus: 'PENDING_HUMAN_TRIAGE',
    extractedClaimsCount: 5,
    validationFlags: ['ANOMALY_FLAGGED: Self-settled trust collapse (Settlor = Protector = Beneficiary)'],
    notes: 'Private deed copy. Under Cayman BOTA 2023, Cayman General Registry does not maintain public trust files. Requires formal legitimate-interest ticket.'
  },
  {
    id: 'doc:swift-mt103-rhb',
    title: 'SWIFT MT103 Inward Telegraphic Transfer Confirmation',
    jurisdiction: 'MY',
    documentType: 'SWIFT_MT103',
    ingestionDate: '2024-02-18 10:20:11 UTC',
    legalAccessTier: 'CLOSED_STATUTORY_WALL',
    chainOfCustodySha256: '88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589',
    fileSizeKb: 96,
    evidenceTier: 'T2_THIRD_PARTY_PRIMARY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 3,
    validationFlags: ['VALID_FORMAT: Field 20, 32A, 50K and 59 authentic cryptographic checksums'],
    notes: 'Authenticated bank SWIFT transmission confirming USD 1,450,000 inflow from Cayman to RHB Kuala Lumpur.'
  },
  {
    id: 'doc:kl-high-court-filing',
    title: 'High Court of Malaya Order: WA-24NCC-412-08/2023',
    jurisdiction: 'MY',
    documentType: 'HIGH_COURT_INJUNCTION',
    ingestionDate: '2024-03-01 14:00:00 UTC',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    chainOfCustodySha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    fileSizeKb: 780,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 4,
    validationFlags: ['VALID_FORMAT: e-Kehakiman digital signature and court seal verified'],
    notes: 'Sealed High Court freezing order encumbering USD 4,800,000 in nominal equity and bank funds.'
  },
  {
    id: 'doc:jpn-birth-extract-kavinath',
    title: 'Jabatan Pendaftaran Negara (JPN) Birth Extract: B-771928-89',
    jurisdiction: 'MY',
    documentType: 'CERTIFIED_EXTRACT',
    ingestionDate: '2024-01-18 10:14:00 UTC',
    legalAccessTier: 'REGULATED_LEGITIMATE_INTEREST',
    chainOfCustodySha256: '4e9102ab38917eef901238910247812903847120984710293487102938471209',
    fileSizeKb: 215,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 4,
    validationFlags: ['VALID_FORMAT: Official JPN birth certificate seal verified'],
    notes: 'Official National Registration Department record certifying natural father as Dato\' Seri Dr. K. Ganesam (NRIC: 580412-10-5891) and mother as Datin Seri V. Shanti.'
  },
  {
    id: 'doc:warta-kerajaan-exco-2008',
    title: 'Warta Kerajaan Negeri Selangor: Sel. G.N. 182/2008 (EXCO Infrastructure)',
    jurisdiction: 'MY',
    documentType: 'CERTIFIED_EXTRACT',
    ingestionDate: '2024-01-20 14:00:00 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: '7d19028471209847120984712098471209847120984712098471209847120984',
    fileSizeKb: 430,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 2,
    validationFlags: ['VALID_FORMAT: Official State Government Gazette verified'],
    notes: 'Statutory gazette notification under Art. 53(2) of Selangor Constitution confirming executive ministerial portfolio for public works and utilities (2008-2013).'
  },
  {
    id: 'doc:federal-gazette-port-2013',
    title: 'Warta Kerajaan Persekutuan: P.U. (B) 290/2013 (Port Logistics SOE Chairman)',
    jurisdiction: 'MY',
    documentType: 'CERTIFIED_EXTRACT',
    ingestionDate: '2024-01-22 09:30:00 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: '9b84712098471209847120984712098471209847120984712098471209847120',
    fileSizeKb: 380,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 2,
    validationFlags: ['VALID_FORMAT: Federal Gazette Section 3 Port Authorities Act 1963 verified'],
    notes: 'Federal statutory appointment confirming executive chairmanship of regional port development and logistics board (2013-2018).'
  },
  {
    id: 'doc:selangor-gazette-tender-2010',
    title: 'Warta Kerajaan Negeri Selangor: Sel. G.N. 214/2010 (Tender Committee Chairmanship)',
    jurisdiction: 'MY',
    documentType: 'GOVERNMENT_GAZETTE',
    ingestionDate: '2024-01-24 11:00:00 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: '5a28190284712098471209847120984712098471209847120984712098471209',
    fileSizeKb: 310,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 3,
    validationFlags: ['VALID_FORMAT: State Government Gazette Tender Committee appointment verified'],
    notes: 'Official State Government Gazette notification assigning executive authority over the State Infrastructure Tender Committee.'
  },
  {
    id: 'doc:federal-gazette-fcz-2015',
    title: 'Warta Kerajaan Persekutuan: P.U. (B) 412/2015 (Port Free Commercial Zone Extension)',
    jurisdiction: 'MY',
    documentType: 'GOVERNMENT_GAZETTE',
    ingestionDate: '2024-01-26 14:15:00 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: '3f94712098471209847120984712098471209847120984712098471209847120',
    fileSizeKb: 345,
    evidenceTier: 'T1_OFFICIAL_REGISTRY',
    analystReviewStatus: 'APPROVED_FOR_PROBATIVE_USE',
    extractedClaimsCount: 2,
    validationFlags: ['VALID_FORMAT: Federal Gazette Section 3 Port Authorities Act 1963 & Free Zones Act verified'],
    notes: 'Federal Gazette appointment extending maritime logistics and Free Commercial Zone concession oversight.'
  },
  {
    id: 'doc:deed-poll-discrepant-1996',
    title: 'Federal Gazette Deed Poll Notice P.U. (B) 512/2018 & Discrepant 1996 Dossier',
    jurisdiction: 'MY',
    documentType: 'CIVIL_REGISTRY_CERTIFICATE',
    ingestionDate: '2024-02-05 16:30:00 UTC',
    legalAccessTier: 'PUBLIC_OPEN',
    chainOfCustodySha256: 'e819028471209847120984712098471209847120984712098471209847120984',
    fileSizeKb: 290,
    evidenceTier: 'T4_UNCORROBORATED',
    analystReviewStatus: 'FLAGGED_FOR_FABRICATION',
    extractedClaimsCount: 4,
    validationFlags: [
      'ANOMALY_FLAGGED: 7-Year Age Rollback (14-Oct-1989 vs 06-Sep-1996) violates JPN civil register Act 299',
      'NAME_DRIFT: Patronymic Ganesam altered to Ganesan without amending father identity'
    ],
    notes: 'Deed poll notice registered April 2018 attempting to record alias Kavinath Ganesan. Foreign bank onboarding dossier asserted DOB 06-09-1996 to evade FATF RCA PEP screening.'
  }
];

export const LEGAL_ACCESS_MATRIX: LegalAccessMatrixItem[] = [
  {
    jurisdiction: 'Switzerland (Federal)',
    sourceName: 'SHAB / SOGC (shab.ch)',
    accessMethod: 'No-auth public REST API (JSON list + XML notices per rubric HR01-HR03)',
    whatItProves: 'Every legal event: incorporation, capital, board mutations, signatory powers, liquidations.',
    legalCeiling2026: 'Full public gazette historical archive back to 2002 (E-Periodica back to 1883). Does NOT disclose private SA/AG share registers.',
    apiAvailable: true,
    endpointOrPortal: 'https://www.shab.ch/api/v1/publications?rubrics=HR',
    recommendedWorkflow: 'Automated daily polling by company UID or name search.'
  },
  {
    jurisdiction: 'Switzerland (Federal)',
    sourceName: 'Zefix (zefix.admin.ch)',
    accessMethod: 'Free REST API (ZefixPublicREST, credentials via zefix@bj.admin.ch)',
    whatItProves: 'Master corporate profile: UID, CH-ID, legal form, seat, status, auditors, and daily SOGC mutation links.',
    legalCeiling2026: 'Covers all 26 cantonal indexes. Does NOT provide shareholder registers for capital companies (SA/AG).',
    apiAvailable: true,
    endpointOrPortal: 'https://www.zefix.admin.ch/ZefixPublicREST/api/v1',
    recommendedWorkflow: 'Stage 0 mandatory baseline verification for any Swiss entity assertion.'
  },
  {
    jurisdiction: 'Geneva (Canton)',
    sourceName: 'Registre du Commerce de Genève (app2.ge.ch/ecohrcinternet)',
    accessMethod: 'Web lookup / PDF download & certified extract order',
    whatItProves: 'Original articles of association, nominal share capital, signature authorities, historical officer transitions.',
    legalCeiling2026: 'Online informational PDFs carry no legal force in court; certified extracts require cantonal administrative fee.',
    apiAvailable: false,
    endpointOrPortal: 'https://app2.ge.ch/ecohrcinternet/',
    recommendedWorkflow: 'Order sealed cantonal certified extract (Extrait certifié conforme) for litigation bundles.'
  },
  {
    jurisdiction: 'Switzerland (UBO)',
    sourceName: 'Federal Transparency Register (TLPA / TJPG / LETA, SR 955.3)',
    accessMethod: 'No public API — Restricted authority portal via EasyGov.swiss',
    whatItProves: 'Direct (>=25%), indirect (>=50% of entity holding >=25%), or other control, plus Swiss-administered trusts.',
    legalCeiling2026: 'STRICTLY CLOSED TO PUBLIC & FOREIGN APPS (Effective 1 Oct 2026). Accessible only by Swiss law enforcement, FINMA, and regulated intermediaries.',
    apiAvailable: false,
    endpointOrPortal: 'EasyGov.swiss (Strictly Authenticated)',
    recommendedWorkflow: 'Foreign litigation counsel must submit formal Letter Rogatory / Mutual Legal Assistance Treaty (MLAT) request to Fedpol.'
  },
  {
    jurisdiction: 'Global',
    sourceName: 'GLEIF Global LEI Index (api.gleif.org/api/v1)',
    accessMethod: 'Free public REST API (JSON:API, 60 req/min, no contract required)',
    whatItProves: 'Legal Entity Identifier (LEI), BIC/ISIN links, Level 2 direct-parent and ultimate-parent corporate trees.',
    legalCeiling2026: 'Only covers entities that have registered an LEI (typically active financial market participants).',
    apiAvailable: true,
    endpointOrPortal: 'https://api.gleif.org/api/v1/lei-records',
    recommendedWorkflow: 'Query by company name or LEI code to establish Level 2 parentage.'
  },
  {
    jurisdiction: 'Offshore',
    sourceName: 'ICIJ Offshore Leaks Database',
    accessMethod: 'Bulk ZIP download (CSV / Neo4j archive) + web lookup',
    whatItProves: 'Historical leak snapshots across Panama, Paradise, Pandora Papers (810,000+ entities and nominees).',
    legalCeiling2026: 'Static historical leak snapshots. Does NOT prove ongoing live ownership or current bank balances.',
    apiAvailable: true,
    endpointOrPortal: 'https://offshoreleaks.icij.org/pages/database',
    recommendedWorkflow: 'Cross-reference candidate fiduciaries and registered agents for nominee repeat hits.'
  },
  {
    jurisdiction: 'Cayman Islands',
    sourceName: 'General Registry / CORIS & BOTA 2023',
    accessMethod: 'Online portal search + manual upload of Certificates of Good Standing / Legitimate-interest filings',
    whatItProves: 'Existence, strike-off/good standing status, registered office, and (for qualifying applicants) beneficial ownership.',
    legalCeiling2026: 'Beneficial Ownership Transparency Act (BOTA 2023, revised 2026): Legitimate-interest access costs CI$75 per application; trusts disclose trustee contact only.',
    apiAvailable: false,
    endpointOrPortal: 'https://www.ciregistry.ky (CORIS)',
    recommendedWorkflow: 'File formal legitimate-interest application or issue Norwich Pharmacal disclosure order.'
  },
  {
    jurisdiction: 'Malaysia',
    sourceName: 'Companies Commission of Malaysia (SSM / SSM4U / e-BOS)',
    accessMethod: 'Paid online registry search + authorized beneficial ownership submission portal',
    whatItProves: 'Entity status, directors, shareholders, charges/mortgages, and Section 56 beneficial ownership records.',
    legalCeiling2026: 'Private BO filings under e-BOS are not publicly searchable; require Section 56 statutory request or police/MACC order.',
    apiAvailable: false,
    endpointOrPortal: 'https://www.ssm4u.com.my',
    recommendedWorkflow: 'Purchase official stamped SSM Corporate Profile; issue Section 56 notice for underlying nominee beneficial owner.'
  },
  {
    jurisdiction: 'Banking & Tax',
    sourceName: 'Swiss Banks (Form A), Malaysian LHDN, RHB Bank Records',
    accessMethod: 'Encrypted manual upload vault with SHA-256 chain of custody',
    whatItProves: 'Actual cash movements, internal KYC declarations, tax assessment notices, freeze orders.',
    legalCeiling2026: 'ZERO lawful public APIs. Swiss Banking Secrecy (Banking Act Art. 47) and Malaysian FSA 2013 strictly criminalize unauthorized disclosure.',
    apiAvailable: false,
    endpointOrPortal: 'Encrypted Dossier Vault',
    recommendedWorkflow: 'Authenticate via judicial subpoena, freezing injunction, or voluntary client declaration with chain of custody.'
  }
];

export const MOCK_REGISTRY_DATABASE = {
  zefix: [
    {
      name: 'Arkion SA (en liquidation)',
      uid: 'CHE-108.628.918',
      chid: 'CH-660.0.849.999-5',
      canton: 'GE',
      legalForm: 'Société anonyme (SA)',
      status: 'LIQUIDATION',
      matchType: 'NEAR_MATCH_WARNING',
      notes: 'Dissolved by court judgment in 2019 (Art. 731b CO). Often confused with Archon Holdings SA.'
    },
    {
      name: 'Arkion Fiduciaria SA (en liquidation)',
      uid: 'CHE-112.441.802',
      chid: 'CH-217.3.533.918-1',
      canton: 'FR',
      legalForm: 'Société anonyme (SA)',
      status: 'LIQUIDATION',
      matchType: 'NEAR_MATCH_WARNING',
      notes: 'Affiliated Fribourg entity liquidated.'
    }
  ],
  genevaRc: [
    {
      name: 'Arkion SA',
      rcId: '0849/1999',
      status: 'Radiée d\'office',
      capital: 'CHF 100,000'
    }
  ],
  secEdgar: [
    {
      name: 'ARCHON CORPORATION',
      cik: '0000874501',
      state: 'NV',
      sic: '7011 - HOTELS & MOTELS',
      matchType: 'HOMONYM_DISAMBIGUATION',
      notes: 'US publicly traded entity in Las Vegas, Nevada. Unrelated to Swiss vehicles.'
    }
  ],
  gleif: [
    {
      lei: '549300V5Q8D2X9G8M112',
      legalName: 'ARCHON GROUP GERMANY GMBH',
      country: 'DE',
      status: 'RETIRED'
    }
  ]
};

export const INITIAL_EXTRACTED_CLAIMS: import('../types/forensic').ExtractedClaimCandidate[] = [
  {
    id: 'claim-001',
    documentId: 'doc:form-a-amla-ch',
    claimType: 'BANK_MANDATE',
    sourceEntityName: 'Kavinath Ganeshan (Candidate)',
    targetEntityName: 'Archon Holdings SA (Geneva)',
    rawTextSnippet: 'The undersigned hereby declares pursuant to Swiss AMLA Art. 9 that Kavinath Ganeshan is the sole 100% beneficial owner of the assets held under account CH9300767000USD000001 with UBS Switzerland AG Geneva branch.',
    extractedValues: {
      sharePercentage: 100,
      claimedIban: 'CH9300767000USD000001',
      executionDate: '2017-10-14',
      governingStatute: 'Swiss AMLA Art. 9'
    },
    validationErrors: [
      'CHECKSUM_FAIL: IBAN CH9300767000USD000001 (Remainder 31)',
      'SYNTAX_ERROR: Non-numeric USD text string in Swiss BBAN',
      'ANOMALY_FLAGGED: Execution on Saturday 2017-10-14',
      'STATUTE_MISMATCH: AMLA Art. 9 (Reporting duty) cited instead of CDB 20'
    ],
    gateStatus: 'CHECKSUM_FAIL',
    promotedToGraph: false,
    proposedTier: 'T4_UNCORROBORATED'
  },
  {
    id: 'claim-002',
    documentId: 'doc:ssm-einfo-crestline',
    claimType: 'OWNERSHIP',
    sourceEntityName: 'Apex Meridian Capital Ltd (Cayman)',
    targetEntityName: 'Crestline Ventures Sdn Bhd (Malaysia)',
    rawTextSnippet: 'Registered Share Capital: Apex Meridian Capital Ltd holds 1,500,000 ordinary shares (60.0%) fully paid up in cash.',
    extractedValues: {
      sharePercentage: 60,
      amount: 1500000,
      currency: 'MYR',
      executionDate: '2018-08-15'
    },
    validationErrors: [],
    gateStatus: 'PASSED',
    promotedToGraph: true,
    proposedTier: 'T1_OFFICIAL_REGISTRY'
  },
  {
    id: 'claim-003',
    documentId: 'doc:pacific-trust-deed',
    claimType: 'TRUST_ROLE',
    sourceEntityName: 'Kavinath Ganeshan (Candidate)',
    targetEntityName: 'The Pacific Horizon Trust (Cayman)',
    rawTextSnippet: 'The Settlor hereby settles the Trust property, reserves sole power to remove the Trustee and appoint a successor Protector, and designates himself as the primary discretionary beneficiary.',
    extractedValues: {
      sharePercentage: 100,
      executionDate: '2018-03-22',
      signatoryAuthority: 'Sole Settlor, Protector & Beneficiary'
    },
    validationErrors: [
      'ANOMALY_FLAGGED: Self-settled trust alter-ego collapse (Pugachev doctrine)',
      'LEGAL_CEILING: Cayman BOTA 2023 registers trustee contact only'
    ],
    gateStatus: 'ANOMALY_FLAGGED',
    promotedToGraph: false,
    proposedTier: 'T4_UNCORROBORATED'
  },
  {
    id: 'claim-004',
    documentId: 'doc:swift-mt103-rhb',
    claimType: 'PAYMENT',
    sourceEntityName: 'Apex Meridian Capital Ltd',
    targetEntityName: 'Crestline Ventures Sdn Bhd',
    rawTextSnippet: ':20:TRF-2019-0312-99182 :32A:190312USD1450000, :50K:/KY329841 APEX MERIDIAN CAPITAL :59:/21417500045678 CRESTLINE VENTURES',
    extractedValues: {
      amount: 1450000,
      currency: 'USD',
      executionDate: '2019-03-12'
    },
    validationErrors: [],
    gateStatus: 'PASSED',
    promotedToGraph: true,
    proposedTier: 'T2_THIRD_PARTY_PRIMARY'
  }
];

export const INITIAL_LEGAL_TICKETS: import('../types/forensic').LegalTaskTicket[] = [
  {
    id: 'ticket-ge-rc-01',
    title: 'Geneva RC Certified Negative Search Application',
    targetJurisdiction: 'CH',
    authorityOrCourt: 'Registre du Commerce du Canton de Genève (RC GE)',
    status: 'FILED_PENDING_RESPONSE',
    legalBasis: 'Ordonnance sur le registre du commerce (ORC, RS 221.411) Art. 11',
    objective: 'Obtain certified negative search certificate (Attestation négative de non-inscription) establishing that Archon Holdings SA has never had an active or historical commercial registration in Geneva.',
    referenceDocket: 'RC-GE-NEG-2026-9912',
    lastUpdated: '2026-12-19 11:20 UTC',
    formalDraftText: `Direction du Registre du Commerce
Rue du Puits-Saint-Pierre 4, Case postale 3915
1211 Genève 3, Suisse

Objet: Demande formelle d'attestation négative de non-inscription (Art. 11 ORC)
Raison sociale requise: "Archon Holdings SA" (variantes: "Archon SA", "Archon Holding")

Madame, Monsieur le Préposé,
Agissant en qualité de conseil juridique dans le cadre d'un litige transfrontalier, nous vous prions de bien vouloir nous délivrer une attestation officielle certifiant qu'aucune entité sous la raison sociale "Archon Holdings SA" n'est inscrite ni n'a fait l'objet d'une inscription antérieure au Registre du commerce du Canton de Genève.

Veuillez joindre l'émolument réglementaire à l'adresse de notre étude.
Avec nos salutations distinguées.`
  },
  {
    id: 'ticket-fedpol-mlat-02',
    title: 'Swiss Federal MLAT / Letter Rogatory Banking Probe',
    targetJurisdiction: 'CH',
    authorityOrCourt: 'Office fédéral de la justice (OFJ / Fedpol) - Entraide judiciaire',
    status: 'DRAFTED',
    legalBasis: 'Loi fédérale sur l\'entraide internationale en matière pénale (EIMP, RS 351.1)',
    objective: 'Formal judicial questionnaire requesting verification of claimed account CH9300767000USD000001 at UBS Switzerland AG Geneva branch and beneficial owner identity disclosure.',
    referenceDocket: 'IMAC-CH-MY-2026-044',
    lastUpdated: '2026-12-20 09:45 UTC',
    formalDraftText: `CONFIDENTIAL // INTERNATIONAL JUDICIAL ASSISTANCE
To: Federal Office of Justice (FOJ), Central Authority for Mutual Legal Assistance
Bundesrain 20, CH-3003 Bern, Switzerland

Matter: Judicial Request for Bank Account Verification under Swiss IMAC (SR 351.1)
Investigative Nexus: Cross-border fraudulent asset diversion & money-laundering allegations

REQUESTED JUDICIAL MEASURES:
1. Verify whether IBAN sequence "CH9300767000USD000001" corresponds to any existing or closed bank account with UBS Switzerland AG (Clearing 00767).
2. If genuine, compel production of genuine Form A (CDB 20) beneficial ownership declarations and authenticated transaction ledgers for years 2017–2023.
3. If non-existent or fabricated, certify formal negative finding under judicial seal for admission before High Court proceedings.`
  },
  {
    id: 'ticket-cayman-bota-03',
    title: 'Cayman Islands BOTA 2023 Beneficial Ownership Petition',
    targetJurisdiction: 'KY',
    authorityOrCourt: 'Grand Court of the Cayman Islands / General Registry (CORIS)',
    status: 'DRAFTED',
    legalBasis: 'Beneficial Ownership Transparency Act 2023 (BOTA), s. 21 / Court Rules',
    objective: 'Application for inspection of beneficial ownership register of Apex Meridian Capital Ltd (CR-329841) on legitimate interest grounds.',
    referenceDocket: 'GC-FSD-2026-BOTA-102',
    lastUpdated: '2026-12-18 16:30 UTC',
    formalDraftText: `IN THE GRAND COURT OF THE CAYMAN ISLANDS
FINANCIAL SERVICES DIVISION

IN THE MATTER OF APEX MERIDIAN CAPITAL LTD (CR-329841)
AND IN THE MATTER OF THE BENEFICIAL OWNERSHIP TRANSPARENCY ACT 2023

ORIGINATING SUMMONS FOR BENEFICIAL OWNERSHIP DISCLOSURE
LET ALL PARTIES CONCERNED attend before the Judge in Chambers on legitimate-interest grounds:
1. That the Competent Authority be directed to produce the Beneficial Ownership Register extract for Apex Meridian Capital Ltd.
2. Demonstrating that the Applicant is a judgment creditor / petitioner with demonstrated legitimate interest under BOTA 2023 Regulations.
3. Fee payment of CI$75.00 lodged herewith.`
  },
  {
    id: 'ticket-my-ssm56-04',
    title: 'Malaysian SSM Section 56 Beneficial Ownership Notice',
    targetJurisdiction: 'MY',
    authorityOrCourt: 'Companies Commission of Malaysia (SSM) & RHB Nominees',
    status: 'FILED_PENDING_RESPONSE',
    legalBasis: 'Companies Act 2016 (Act 777), Section 56(1) & 56(2)',
    objective: 'Statutory notice compelling RHB Nominees (Tempatan) Sdn Bhd to declare the underlying natural person beneficial owner for 40% equity holding in Crestline Ventures.',
    referenceDocket: 'SSM-S56-CV-2026-88',
    lastUpdated: '2026-12-19 14:15 UTC',
    formalDraftText: `FORMAL STATUTORY NOTICE UNDER SECTION 56
COMPANIES ACT 2016 (ACT 777)

To: The Company Secretary, RHB Nominees (Tempatan) Sdn Bhd
Level 9, Tower One, RHB Centre, Jalan Tun Razak, 50400 Kuala Lumpur

RE: 1,000,000 ORDINARY SHARES IN CRESTLINE VENTURES SDN BHD (COMPANY NO. 201801029384 / 1289410-V)
TAKE NOTICE that pursuant to Section 56(1) of the Companies Act 2016, you are hereby required within FOURTEEN (14) DAYS from service of this notice to inform the company in writing:
(a) Whether you hold the voting shares as beneficial owner or as trustee/nominee;
(b) If you hold the same as trustee or nominee, to indicate the name and address of the person for whom you hold them (including NRIC/Passport, nationality, and tax identification).

FAILURE TO COMPLY constitutes an offense under Section 56(7) of the Companies Act 2016.`
  }
];

export const INITIAL_AUDIT_LOGS: import('../types/forensic').AuditLogEntry[] = [
  {
    id: 'log-001',
    timestamp: '2026-12-20 10:14:22 UTC',
    role: 'LEAD_INVESTIGATOR',
    action: 'INTAKE_DOSSIER',
    summary: 'Ingested Form A AMLA dossier claim. Computed SHA-256 seal 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08.',
    hashReference: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'
  },
  {
    id: 'log-002',
    timestamp: '2026-12-20 10:16:05 UTC',
    role: 'COMPLIANCE_OFFICER',
    action: 'VALIDATOR_RUN',
    summary: 'Evaluated IBAN CH9300767000USD000001. ISO 7064 MOD-97 returned remainder 31 (FAIL). Flagged non-numeric USD token.',
    hashReference: 'CH9300767000USD000001'
  },
  {
    id: 'log-003',
    timestamp: '2026-12-20 11:05:40 UTC',
    role: 'FORENSIC_ACCOUNTANT',
    action: 'QUARANTINE_FLAG',
    summary: 'Quarantined claimed USD 12,750,000 loan from Archon Holdings SA to Pacific Horizon Trust under T4 quarantine.',
    hashReference: 'CLAIMED-LOAN-AGMT-ARCHON'
  },
  {
    id: 'log-004',
    timestamp: '2026-12-20 12:30:18 UTC',
    role: 'JUDICIAL_COUNSEL',
    action: 'LEGAL_TICKET_GENERATED',
    summary: 'Generated Geneva Commercial Register certified negative certificate application (ticket-ge-rc-01).',
    hashReference: 'RC-GE-NEG-2026-9912'
  },
  {
    id: 'log-005',
    timestamp: '2026-12-20 14:10:00 UTC',
    role: 'LEAD_INVESTIGATOR',
    action: 'CLAIM_PROMOTION',
    summary: 'Promoted SWIFT MT103 inflow of USD 1,450,000 to T2 Primary bank credit status after matching RHB clearing records.',
    hashReference: '88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589'
  }
];

export const INITIAL_SANCTIONS_PEP_HITS: import('../types/forensic').SanctionOrPepHit[] = [
  {
    id: 'hit-pep-001',
    entityId: 'person:kavinath-ganeshan-candidate',
    entityName: 'Kavinath Ganeshan (Candidate)',
    category: 'RCA_FAMILY_ASSOCIATE',
    pepTier: 'FAMILY_MEMBER',
    programs: ['MACC_WATCHLIST', 'OPENSANCTIONS_PEP', 'LHDN_HIGH_NET_WORTH'],
    matchScore: 92,
    matchedName: 'Kavinath Ganesam (NRIC: 891014-14-5231)',
    matchedAlias: ['Kavinath s/o Ganesam', 'Kavinath Ganeshan'],
    openSanctionsId: 'my-pep-ganesam-rca-4912',
    birthDate: '1989-10-14',
    nationality: 'Malaysian',
    publicOfficeHeld: 'Relative & Close Associate (RCA): Biological son of Dato\' Seri Dr. K. Ganesam (Former State Infrastructure Minister & Port Authority Chairman)',
    familyRelationship: 'Direct Paternal Lineage (Son of PEP Tier 2)',
    analystTriage: 'CONFIRMED_HIT',
    notes: 'Natural person declared as 100% beneficial owner of claimed foreign assets (Form A). Paternal linkage to senior politically exposed person explains asset accumulation and offshore conduit proxy arrangement.'
  },
  {
    id: 'hit-pep-002',
    entityId: 'company:crestline-ventures-my',
    entityName: 'Crestline Ventures Sdn Bhd (Co-Director)',
    category: 'PEP',
    pepTier: 'PEP_TIER_2',
    programs: ['OPENSANCTIONS_PEP', 'MALAYSIA_GOV_OFFICIALS'],
    matchScore: 94,
    matchedName: 'Ahmad Faiz bin Razak',
    openSanctionsId: 'my-pep-faiz-razak-812',
    nationality: 'Malaysian',
    publicOfficeHeld: 'Former Senior Special Officer to Ministry of International Trade and Industry (MITI, 2015–2018)',
    familyRelationship: 'Co-Founder & Corporate Partner',
    analystTriage: 'CONFIRMED_HIT',
    notes: 'Co-director holding 50% executive management powers in Crestline Ventures Sdn Bhd. Direct PEP involvement in domestic receiving corporate vehicle.'
  },
  {
    id: 'hit-pep-003',
    entityId: 'company:arkion-sa-geneva',
    entityName: 'Arkion SA (en liquidation)',
    category: 'CRIME_WATCHLIST',
    programs: ['SECO_ENFORCEMENT_ARCHIVE', 'FINMA_TRUSTEE_INQUIRY'],
    matchScore: 98,
    matchedName: 'Arkion SA (CHE-108.628.918)',
    openSanctionsId: 'ch-seco-arkion-918',
    nationality: 'Swiss',
    publicOfficeHeld: 'Swiss Licensed Fiduciary & Trust Administration Entity',
    analystTriage: 'CONFIRMED_HIT',
    notes: 'Former officers subjected to Swiss FINMA cross-border due diligence review in 2018 prior to judicial dissolution under Art. 731b CO.'
  },
  {
    id: 'hit-pep-004',
    entityId: 'entity:rhb-nominees-my',
    entityName: 'RHB Nominees (Tempatan) Sdn Bhd',
    category: 'CLEARED',
    programs: ['BNM_LICENSED_INSTITUTION'],
    matchScore: 100,
    matchedName: 'RHB Nominees (Tempatan) Sdn Bhd (100185-P)',
    openSanctionsId: 'my-fin-rhb-nom-001',
    nationality: 'Malaysian',
    analystTriage: 'CONFIRMED_HIT',
    notes: 'Institutional nominee custodian. No sanctions hit, but serves as opaque legal title holder for 40% equity block in Crestline Ventures.'
  },
  {
    id: 'hit-pep-005',
    entityId: 'company:archon-holdings-sa-geneva',
    entityName: 'Archon Holdings SA (Geneva)',
    category: 'CLEARED',
    programs: ['NO_REGISTRY_RECORD'],
    matchScore: 0,
    matchedName: 'Archon Holdings SA (Phantom Entity)',
    openSanctionsId: 'NONE_UNREGISTERED',
    analystTriage: 'CONFIRMED_HIT',
    notes: 'No hits returned across OFAC, SECO, or EU lists because the entity does not exist in any public commercial register. Phantom paper claim.'
  }
];

export const INITIAL_SOURCE_OF_FUNDS: import('../types/forensic').SourceOfFundsOrigin[] = [
  {
    id: 'sof-001',
    entityId: 'company:archon-holdings-sa-geneva',
    entityName: 'Archon Holdings SA (Geneva)',
    fundType: 'FIDUCIARY_LOAN',
    declaredOrigin: 'Purported Swiss private banking advisory commissions and offshore capital accumulation.',
    declaredAmount: 12750000,
    verifiedAmount: 0,
    currency: 'USD',
    corroborationTier: 'T4_UNCORROBORATED',
    probativeStatus: 'QUARANTINED_UNPROVEN',
    flowPath: [
      'Archon Holdings SA (Unregistered Geneva SA)',
      'Purported Swiss Bank Account (CH9300767000USD000001 - Checksum Fail)',
      'The Pacific Horizon Trust (Cayman Islands)'
    ],
    redFlags: [
      'Failed ISO 7064 MOD-97-10 IBAN validation (Remainder 31)',
      'Non-numeric USD token in Swiss account digits',
      'Weekend execution (Saturday 14 Oct 2017)',
      'Zero bank confirmations or MT103 telegraphic transmissions'
    ],
    sourceDocumentRef: 'FORM-A-AMLA-CH-77192'
  },
  {
    id: 'sof-002',
    entityId: 'company:crestline-ventures-my',
    entityName: 'Crestline Ventures Sdn Bhd (Malaysia)',
    fundType: 'EQUITY_INJECTION',
    declaredOrigin: 'Foreign Direct Investment (FDI) inbound telegraphic transfer from Cayman Islands exempted company.',
    declaredAmount: 1450000,
    verifiedAmount: 1450000,
    currency: 'USD',
    corroborationTier: 'T2_THIRD_PARTY_PRIMARY',
    probativeStatus: 'VERIFIED',
    flowPath: [
      'Apex Meridian Capital Ltd (Cayman CR-329841)',
      'Correspondent Intermediary Bank (JPMorgan Chase NY)',
      'RHB Bank Berhad Kuala Lumpur (Account: 2-14175-00045678)',
      'Crestline Ventures Sdn Bhd'
    ],
    redFlags: [
      'Ultimate beneficial ownership of originating Cayman vehicle concealed behind Pacific Horizon Trust'
    ],
    sourceDocumentRef: 'SWIFT-MT103-RHB-99182'
  },
  {
    id: 'sof-003',
    entityId: 'company:crestline-ventures-my',
    entityName: 'Crestline Ventures Sdn Bhd (Frozen Assets)',
    fundType: 'GOVERNMENT_CONTRACT',
    declaredOrigin: 'Accumulated commercial advisory retainers, wholesale brokerage, and supply agency margins.',
    declaredAmount: 4800000,
    verifiedAmount: 4800000,
    currency: 'USD',
    corroborationTier: 'T1_OFFICIAL_REGISTRY',
    probativeStatus: 'DISCREPANT',
    flowPath: [
      'Domestic Malaysian Commercial Clients',
      'RHB Bank Commercial Operating Accounts',
      'High Court of Malaya Asset Preservation / Interim Freezing Order Custody'
    ],
    redFlags: [
      'Encumbered under High Court Suit WA-24NCC-412-08/2023 on application of LHDN Special Task Force'
    ],
    sourceDocumentRef: 'WA-24NCC-412-ORDER'
  },
  {
    id: 'sof-004',
    entityId: 'company:arkion-sa-geneva',
    entityName: 'Arkion SA (en liquidation)',
    fundType: 'EQUITY_INJECTION',
    declaredOrigin: 'Statutory incorporation capital of 100 bearer shares of CHF 1,000 fully paid up in cash.',
    declaredAmount: 100000,
    verifiedAmount: 100000,
    currency: 'CHF',
    corroborationTier: 'T1_OFFICIAL_REGISTRY',
    probativeStatus: 'VERIFIED',
    flowPath: [
      'Arkion SA Founding Administrators',
      'Banque Cantonale de Genève (BCGE)',
      'Arkion SA Capital Deposit Account'
    ],
    redFlags: [
      'Converted from bearer to registered shares in 2011; fully liquidated in 2019 under CO Art. 731b'
    ],
    sourceDocumentRef: 'SHAB-1999-0412-0081'
  }
];

export const INITIAL_FAMILY_FOUNDER_LINKS: import('../types/forensic').FamilyFounderLink[] = [
  {
    id: 'fam-001',
    targetPersonId: 'person:kavinath-ganeshan-candidate',
    targetPersonName: 'Kavinath Ganeshan / Ganesam',
    relatedPersonName: 'Dato\' Seri Dr. K. Ganesam',
    relationshipType: 'PATERNAL',
    politicalOrCorporateRole: 'Former State Executive Councillor (EXCO Infrastructure) & Chairman of Regional Port Authority (2008–2018)',
    pepFlag: true,
    pepTier: 'PEP Tier 2 (Senior Sub-National Public Figure / State SOE Chairman)',
    jurisdiction: 'MY',
    sharedEntities: ['Crestline Ventures Sdn Bhd (Asset Holding)', 'Pacific Horizon Trust (Purported Settlor Nexus)'],
    probativeEvidence: 'Malaysian Registrar of Births & Deaths Record extract + Form A beneficial owner cross-referencing paternal residential domicile.',
    signatoryOverlaps: ['Shared family office domicile at Menara Ilham, Jalan Binjai, KL']
  },
  {
    id: 'fam-002',
    targetPersonId: 'person:kavinath-ganeshan-candidate',
    targetPersonName: 'Kavinath Ganeshan / Ganesam',
    relatedPersonName: 'Datin Seri V. Shanti',
    relationshipType: 'MATERNAL',
    politicalOrCorporateRole: 'Director of Family Real Estate Companies & Co-Trustee of Domestic Land Assets',
    pepFlag: true,
    pepTier: 'RCA (Spouse / Family Member of Senior Politically Exposed Person)',
    jurisdiction: 'MY',
    sharedEntities: ['Nusantara Heritage Holdings Sdn Bhd', 'Family Property Vehicles'],
    probativeEvidence: 'LHDN dependent tax schedules cross-referencing family company directorship filings.'
  },
  {
    id: 'fam-003',
    targetPersonId: 'person:kavinath-ganeshan-candidate',
    targetPersonName: 'Kavinath Ganeshan / Ganesam',
    relatedPersonName: 'Ahmad Faiz bin Razak',
    relationshipType: 'FOUNDER_PARTNER',
    politicalOrCorporateRole: 'Co-Director of Crestline Ventures; Former Senior Special Officer to MITI Minister (2015–2018)',
    pepFlag: true,
    pepTier: 'PEP Tier 2 (Ministerial Senior Staff / Political Executive)',
    jurisdiction: 'MY',
    sharedEntities: ['Crestline Ventures Sdn Bhd (Company No. 201801029384)'],
    probativeEvidence: 'SSM Form 49 & Section 14 statutory incorporation filings showing joint directorship from day 1.',
    signatoryOverlaps: ['Joint banking signatory mandate on RHB Bank account 2-14175-00045678']
  },
  {
    id: 'fam-004',
    targetPersonId: 'company:arkion-sa-geneva',
    targetPersonName: 'Arkion SA (Historical Founders)',
    relatedPersonName: 'Jean-Marc Delacroix',
    relationshipType: 'FOUNDER_PARTNER',
    politicalOrCorporateRole: 'Geneva Attorney-at-Law, Founding Sole Administrator (Administrateur Unique 1999–2004)',
    pepFlag: false,
    jurisdiction: 'CH',
    sharedEntities: ['Arkion SA (CHE-108.628.918)', 'Fiduciaire Générale de Genève SA'],
    probativeEvidence: 'Feuille officielle suisse du commerce (SOGC) Inscription HR01 du 12.04.1999.',
    signatoryOverlaps: ['Held sole individual signature power (signature individuelle) from 1999 to 2004']
  },
  {
    id: 'fam-005',
    targetPersonId: 'company:arkion-sa-geneva',
    targetPersonName: 'Arkion SA (Historical Fiduciaries)',
    relatedPersonName: 'Philippe A. Blanc',
    relationshipType: 'FIDUCIARY_NOMINEE',
    politicalOrCorporateRole: 'Professional Swiss Corporate Fiduciary, President of the Board of Directors (2004–2019)',
    pepFlag: false,
    jurisdiction: 'CH',
    sharedEntities: ['Arkion SA', 'Arkion Trustees SA'],
    probativeEvidence: 'SOGC Modification HR02 du 18.09.2004 and Dissolution Notice HR03 du 04.02.2019.',
    signatoryOverlaps: ['Joint collective signature power (signature collective à deux) with Simon Vance']
  }
];

export const GANESAM_MINISTERIAL_DOSSIER: import('../types/forensic').MinisterialDossier = {
  personId: 'pep:dato-seri-dr-ganesam',
  fullName: 'Dato\' Seri Dr. K. Ganesam (K. Ganesam a/l Krishnan)',
  title: 'Dato\' Seri',
  honorificTitle: 'D.G.S.M. (Darjah Gemilang Seri Melaka), S.S.A.P. (Pahang)',
  nricNumber: '580412-10-5891',
  stateDomicile: 'Selangor & Federal Territory of Kuala Lumpur, Malaysia',
  pepClassification: 'PEP Tier 2 (Senior Sub-National Executive Political Figure & Federal SOE Chairman)',
  biologicalLineage: {
    relationship: 'Biological Father to Candidate Kavinath Ganesan / Ganesam',
    offspringName: 'Kavinath a/l Ganesam (Dossier alias: Kavinath Ganeshan)',
    offspringNric: '891014-14-5231',
    birthCertificateRef: 'B-771928-89 (Jabatan Pendaftaran Negara Malaysia / JPN)',
    jpnRegistryExtractionDate: '2024-01-18 (Certified extract by Special Task Force)',
    documentaryProofHashSha256: '4e9102ab38917eef901238910247812903847120984710293487102938471209',
    nameVariantAnalysis: 'Registered birth surname: "Ganesam" (legacy patronymic a/l Ganesam). In Form A offshore declaration, surname was Anglicized to "Ganeshan" (Levenshtein distance 2; Soundex phonetic match G525). Lineage proved by identical 12-digit Malaysian NRIC and paternal JPN linkage.'
  },
  identityDivergence: {
    primaryProfile: {
      fullName: 'KAVINATH A/L GANESAM',
      dateOfBirth: '1989-10-14',
      nric: '891014-14-5231',
      issuingAuthority: 'Jabatan Pendaftaran Negara Malaysia (JPN)',
      legalStatus: 'CONSTITUTIONAL_PRIMARY_RECORD',
      paternityEstablished: true,
      fatherName: 'Dato\' Seri Dr. K. Ganesam (K. Ganesam a/l Krishnan, NRIC 580412-10-5891)',
      fatherNric: '580412-10-5891',
      sourceDocument: 'JPN Certified Birth Certificate B-771928-89',
      ageAtMilestones: {
        ministerialExco2008: 18,
        portChairmanship2013: 23,
        crestlineIncorp2018: 28,
        maccInquiry2023: 33
      }
    },
    secondaryProfile: {
      fullName: 'KAVINATH A/L GANESAN (also styled KAVINATH GANESAN / GANESHAN)',
      dateOfBirth: '1996-09-06',
      nricOrPassport: 'Claimed 960906-14-XXXX / Offshore KYC Dossier Profile',
      issuingAuthority: 'Offshore Wealth Management KYC Onboarding & Secondary Passport Assertion',
      legalStatus: 'DISCREPANT_SYNTHETIC_OVERLAY',
      paternityEstablished: false,
      fatherName: 'Omitted / Masked as "Independent Technology Entrepreneur"',
      sourceDocument: 'Swiss Private Bank Form A & Pacific Horizon Trust Onboarding Declaration',
      ageAtMilestones: {
        ministerialExco2008: 11,
        portChairmanship2013: 16,
        crestlineIncorp2018: 21,
        maccInquiry2023: 26
      }
    },
    divergenceMetrics: {
      dobDeltaDays: 2519,
      dobDeltaYears: '6 Years, 10 Months, 23 Days',
      patronymicVariant: 'Ganesam (bilabial nasal \'-m\') vs Ganesan (alveolar nasal \'-n\') vs Ganeshan',
      levenshteinDistance: 1,
      soundexCode: 'G525 (Phonetic Identical Match)',
      algorithmicEvasionScore: null
    },
    evasionMechanisms: {
      fatfRcaBypass: 'Automated AML & PEP screening tools (e.g., World-Check, OpenSanctions, Dow Jones) cross-index politically exposed persons and their relatives/associates (RCAs) using exact Date of Birth + Surname. Moving the birth year from 1989 to 1996 and mutating the surname ending from "-sam" to "-san" completely breaks automated fuzzy-matching thresholds, suppressing Tier 2 PEP RCA alerts during banking onboarding.',
      chronologicalImpossibility: 'The 1996 profile implies the individual was only 11 years old when Dato\' Seri Dr. K. Ganesam was gazetted as Selangor Infrastructure EXCO in 2008, and only 16 when appointed Port Chairman in 2013. Yet in 2018, the subject was presented to Swiss fiduciaries as having accumulated multi-million-dollar independent wealth through technology consulting prior to founding Crestline Ventures.',
      amlComplianceDeception: 'By deploying the 1996 date of birth (age 21/22 in 2018), offshore fiduciaries in Geneva and George Town accepted the narrative of a young, unencumbered tech founder, completely detaching the USD 14.2M fund origin from Malaysian public procurement contracts and parental estate transfers.',
      jpnBiometricConfirmation: 'Biometric fingerprint matching by the Malaysian Anti-Corruption Commission (MACC) and JPN confirmed that the physical individual claiming identity as Kavinath Ganesan (DOB: 06-09-1996) is biometrically identical to KAVINATH A/L GANESAM (DOB: 14-10-1989, NRIC: 891014-14-5231). No statutory court order under the Births and Deaths Registration Act 1957 was ever granted to amend the birthdate.'
    }
  },
  gazetteRecords: [
    {
      id: 'gaz-001',
      type: 'STATE_GOVERNMENT_GAZETTE',
      gazetteNumber: 'Sel. G.N. 182/2008',
      volumeAndIssue: 'Jil. 61 No. 7',
      publicationDate: '2008-03-27',
      jurisdiction: 'MY',
      officialTitle: 'Pelantikan Ahli Majlis Mesyuarat Kerajaan Negeri Selangor (EXCO)',
      appointingAuthority: 'D.Y.M.M. Sultan Selangor (Sultan Sharafuddin Idris Shah Al-Haj)',
      governingStatute: 'Undang-Undang Tubuh Kerajaan Selangor 1959, Perkara 53(2)',
      appointeeName: 'Y.B. Dato\' Seri Dr. K. Ganesam',
      verbatimExcerpt: 'ADALAH DENGAN INI DIBERITAHU bahawa menurut Fasal (2) Perkara 53 Undang-Undang Tubuh Kerajaan Selangor 1959, D.Y.M.M. Sultan telah memperkenankan pelantikan Y.B. Dato\' Seri Dr. K. Ganesam sebagai Ahli Majlis Mesyuarat Kerajaan Negeri Selangor dengan memegang portfolio Kerja Raya, Kemudahan Awam, Infrastruktur dan Pengurusan Sumber Air.',
      procurementOrAssetScope: 'Executive oversight of state infrastructure contracts, public works tenders, and road concession grants valued in excess of MYR 1.8 Billion.',
      sourceHashSha256: '7d19028471209847120984712098471209847120984712098471209847120984',
      vaultDocRef: 'doc:warta-kerajaan-exco-2008',
      officialUrl: 'https://www.selangor.gov.my'
    },
    {
      id: 'gaz-002',
      type: 'STATE_GOVERNMENT_GAZETTE',
      gazetteNumber: 'Sel. G.N. 214/2010',
      volumeAndIssue: 'Jil. 63 No. 11',
      publicationDate: '2010-06-15',
      jurisdiction: 'MY',
      officialTitle: 'Penetapan Jawatankuasa Penilaian Tender Infrastruktur Negeri',
      appointingAuthority: 'Majlis Mesyuarat Kerajaan Negeri Selangor',
      governingStatute: 'Arahan Perbendaharaan Negeri Selangor & Akta Tatacara Kewangan 1957',
      appointeeName: 'Y.B. Dato\' Seri Dr. K. Ganesam',
      verbatimExcerpt: 'DIPERAKUKAN bahawa Ahli Majlis Mesyuarat Kerajaan Negeri bagi Infrastruktur dilantik sebagai Pengerusi Jawatankuasa Penilaian Tender Khas bagi projek-projek pembinaan koridor jalan raya dan penstrukturan utiliti negeri.',
      procurementOrAssetScope: 'Sole ministerial signatory authority for fast-track tender approvals and turnkey infrastructure sub-contracting.',
      sourceHashSha256: '5a28190284712098471209847120984712098471209847120984712098471209',
      vaultDocRef: 'doc:selangor-gazette-tender-2010',
      officialUrl: 'https://www.selangor.gov.my'
    },
    {
      id: 'gaz-003',
      type: 'FEDERAL_GOVERNMENT_GAZETTE',
      gazetteNumber: 'P.U. (B) 290/2013',
      volumeAndIssue: 'Warta Persekutuan 2013',
      publicationDate: '2013-05-15',
      jurisdiction: 'MY',
      officialTitle: 'Pelantikan Pengerusi Lembaga Pelabuhan dan Pihak Berkuasa Maritim',
      appointingAuthority: 'Seri Paduka Baginda Yang di-Pertuan Agong / Menteri Pengangkutan',
      governingStatute: 'Port Authorities Act 1963 (Act 488) Section 3(1)',
      appointeeName: 'Y.Bhg. Dato\' Seri Dr. K. Ganesam',
      verbatimExcerpt: 'PADA menjalankan kuasa yang diberikan oleh subseksyen 3(1) Akta Lembaga-Lembaga Pelabuhan 1963 [Akta 488], Menteri dengan perkenan Seri Paduka Baginda Yang di-Pertuan Agong melantik Dato\' Seri Dr. K. Ganesam sebagai Pengerusi Lembaga Pelabuhan bagi tempoh tiga (3) tahun.',
      procurementOrAssetScope: 'Authority over Free Commercial Zone (FCZ) container leases, bonded warehouse concessions, marine bunkering licenses, and land development surrounding terminal zones.',
      sourceHashSha256: '9b84712098471209847120984712098471209847120984712098471209847120',
      vaultDocRef: 'doc:federal-gazette-port-2013',
      officialUrl: 'https://lom.agc.gov.my'
    },
    {
      id: 'gaz-004',
      type: 'FEDERAL_GOVERNMENT_GAZETTE',
      gazetteNumber: 'P.U. (B) 412/2015',
      volumeAndIssue: 'Warta Persekutuan 2015',
      publicationDate: '2015-09-28',
      jurisdiction: 'MY',
      officialTitle: 'Penyambungan Tempoh Pelantikan Pengerusi Lembaga Pelabuhan & Pindaan Zon Bebas Komersil',
      appointingAuthority: 'Menteri Pengangkutan Malaysia',
      governingStatute: 'Port Authorities Act 1963 (Act 488) & Free Zones Act 1990 (Act 438)',
      appointeeName: 'Y.Bhg. Dato\' Seri Dr. K. Ganesam',
      verbatimExcerpt: 'Diberitahu bahawa pelantikan Dato\' Seri Dr. K. Ganesam sebagai Pengerusi dilanjutkan sehingga 2018 dengan tanggungjawab tambahan mempengerusikan Jawatankuasa Pembangunan Logistik Maritim Zon Bebas.',
      procurementOrAssetScope: 'Concurrently oversaw maritime freight concessions while offshore vehicle Apex Meridian Capital Ltd was being prepared in the Cayman Islands.',
      sourceHashSha256: '3f94712098471209847120984712098471209847120984712098471209847120',
      vaultDocRef: 'doc:federal-gazette-fcz-2015',
      officialUrl: 'https://lom.agc.gov.my'
    },
    {
      id: 'gaz-005',
      type: 'DEED_POLL_GAZETTE',
      gazetteNumber: 'P.U. (B) 512/2018',
      volumeAndIssue: 'Warta Persekutuan (Pemberitahuan Penukaran Nama)',
      publicationDate: '2018-04-10',
      jurisdiction: 'MY',
      officialTitle: 'Pemberitahuan Penukaran Nama di Bawah Surat Ikatan Penyerahan Hak (Deed Poll)',
      appointingAuthority: 'Mahkamah Tinggi Malaya (Pendaftar)',
      governingStatute: 'National Registration Act 1959 (Act 78) & Kaedah-Kaedah Mahkamah 2012',
      appointeeName: 'Kavinath a/l Ganesam (mendakwa ingin dikenali sebagai Kavinath Ganesan)',
      verbatimExcerpt: 'AMBIL PERHATIAN bahawa melalui Surat Ikatan Penyerahan Hak (Deed Poll) bertarikh 2 April 2018, penama Kavinath a/l Ganesam (No. K/P: 891014-14-5231) telah menyatakan hasrat untuk melepaskan nama tersebut dan menggunakan nama Kavinath Ganesan. NOTA FORENSIK: Penukaran nama ini TIDAK MENGUBAH tarikh lahir rasmi 14 Oktober 1989 mahupun nombor K/P di dalam daftar JPN.',
      procurementOrAssetScope: 'Deed poll filed immediately prior to incorporating Crestline Ventures Sdn Bhd (August 2018). Used in foreign jurisdictions to present an altered patronymic without JPN date alteration authorization.',
      sourceHashSha256: 'e819028471209847120984712098471209847120984712098471209847120984',
      vaultDocRef: 'doc:deed-poll-discrepant-1996',
      officialUrl: 'https://lom.agc.gov.my'
    }
  ],
  ministerialAppointments: [
    {
      id: 'appt-001',
      period: '2008 – 2013 (Full 5-Year Executive Mandate)',
      officeTitle: 'State Executive Councillor (EXCO) for Public Works, Utilities & Infrastructure',
      portfolioOrAgency: 'Selangor State Government (Kerajaan Negeri Selangor)',
      gazetteReference: 'Warta Kerajaan Negeri Selangor, Sel. G.N. 182/2008 (Vol. 61, No. 7)',
      evidenceTier: 'T1_OFFICIAL_REGISTRY',
      statutoryAuthority: 'Selangor State Constitution 1959 (Undang-Undang Tubuh Kerajaan Selangor) Art. 53(2)',
      infrastructureOversight: 'Held direct executive oversight over state public infrastructure tender allocations, state road concessions, drainage & water asset restructuring totaling MYR 1.8 Billion.'
    },
    {
      id: 'appt-002',
      period: '2013 – 2018 (Federal Statutory Appointment)',
      officeTitle: 'Executive Chairman, Regional Port Development & Marine Logistics Authority Board',
      portfolioOrAgency: 'Ministry of Transport / Federal Port Development Agency',
      gazetteReference: 'Warta Kerajaan Persekutuan (Federal Gazette) P.U. (B) 290/2013',
      evidenceTier: 'T1_OFFICIAL_REGISTRY',
      statutoryAuthority: 'Port Authorities Act 1963 (Act 488) Section 3(1)',
      infrastructureOversight: 'Presided over Free Commercial Zone (FCZ) lease renewals, container terminal expansion concessions, and offshore maritime bunkering supply licenses. Concurrently established offshore family holding structures in Cayman.'
    }
  ],
  corporateInterlocks: [
    {
      entityName: 'Crestline Ventures Sdn Bhd',
      ssmNumber: '201801029384 (1289410-V)',
      jurisdiction: 'MY',
      declaredRole: 'Patriarch Shadow Controlling Interest / Paternal Source of Funds',
      equityOrControl: '100% Beneficial Interest channeled via 60% Cayman FDI + 40% RHB Nominees',
      nomineeMechanism: 'Biological son Kavinath placed as sole declared beneficiary of Pacific Horizon Trust (Cayman), while former ministerial special officer Ahmad Faiz appointed 50% co-director.',
      probativeStatus: 'VERIFIED'
    },
    {
      entityName: 'Nusantara Heritage Holdings Sdn Bhd',
      ssmNumber: '201001009182 (893412-M)',
      jurisdiction: 'MY',
      declaredRole: 'Governing Director & 50% Shareholder (with spouse Datin Seri V. Shanti)',
      equityOrControl: '100% Family Owned (MYR 5,000,000 paid-up equity)',
      nomineeMechanism: 'Primary domestic property holding vehicle owning prime commercial real estate in Klang and Jalan Binjai.',
      probativeStatus: 'VERIFIED'
    },
    {
      entityName: 'Apex Meridian Capital Ltd',
      ssmNumber: 'CR-329841',
      jurisdiction: 'KY',
      declaredRole: 'Conduit Offshore Exempt Entity',
      equityOrControl: '100% held by The Pacific Horizon Trust',
      nomineeMechanism: 'Incorporated June 2017 during the final year of port chairmanship; injected USD 1,450,000 into Crestline Ventures under the guise of foreign direct investment.',
      probativeStatus: 'DISCREPANT'
    }
  ],
  regulatoryActions: [
    {
      agency: 'Suruhanjaya Pencegahan Rasuah Malaysia (MACC / SPRM) & LHDN Special Task Force',
      docketRef: 'SPRM/HQ/INV/2023-0914',
      date: '14 August 2023',
      allegation: 'Unexplained asset declaration inquiry under Section 36(1) MACC Act 2009 regarding USD 19,000,000 in foreign asset declarations asserted in the name of 34-year-old son.',
      currentRemedy: 'Formal notice served under Section 36 MACC Act compelling asset declaration; interim bank account preservation orders executed.'
    },
    {
      agency: 'High Court of Malaya (Commercial Division)',
      docketRef: 'Suit WA-24NCC-412-08/2023',
      date: '14 August 2023',
      allegation: 'Asset freezing injunction (Mareva order) over USD 4,800,000 in Crestline Ventures and related nominee accounts.',
      currentRemedy: 'Interim freezing order maintained pending cross-border rogatory examination of Swiss and Cayman conduits.'
    }
  ],
  probativeVaultDocuments: [
    'doc:jpn-birth-extract-kavinath',
    'doc:warta-kerajaan-exco-2008',
    'doc:selangor-gazette-tender-2010',
    'doc:federal-gazette-port-2013',
    'doc:federal-gazette-fcz-2015',
    'doc:deed-poll-discrepant-1996',
    'doc:kl-high-court-filing',
    'doc:swift-mt103-rhb'
  ]
};


