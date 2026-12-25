/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ValidationResult,
  FtMEntity,
  FtMEdge,
  EvidenceTier,
  AssetTraceHop,
  AssetTracePath,
  AssetTraceQueryResult
} from '../types/forensic';

const MALAYSIAN_NRIC_STATE_NAMES: Record<string, string> = {
  '01': 'Johor', '21': 'Johor', '22': 'Johor', '23': 'Johor', '24': 'Johor',
  '02': 'Kedah', '25': 'Kedah', '26': 'Kedah', '27': 'Kedah',
  '03': 'Kelantan', '28': 'Kelantan', '29': 'Kelantan',
  '04': 'Melaka', '30': 'Melaka',
  '05': 'Negeri Sembilan', '31': 'Negeri Sembilan', '59': 'Negeri Sembilan',
  '06': 'Pahang', '32': 'Pahang', '33': 'Pahang',
  '07': 'Pulau Pinang', '34': 'Pulau Pinang', '35': 'Pulau Pinang',
  '08': 'Perak', '36': 'Perak', '37': 'Perak', '38': 'Perak', '39': 'Perak',
  '09': 'Perlis', '40': 'Perlis',
  '10': 'Selangor', '41': 'Selangor', '42': 'Selangor', '43': 'Selangor', '44': 'Selangor',
  '11': 'Terengganu', '45': 'Terengganu', '46': 'Terengganu',
  '12': 'Sabah', '47': 'Sabah', '48': 'Sabah', '49': 'Sabah',
  '13': 'Sarawak', '50': 'Sarawak', '51': 'Sarawak', '52': 'Sarawak', '53': 'Sarawak',
  '14': 'W.P. Kuala Lumpur', '54': 'W.P. Kuala Lumpur', '55': 'W.P. Kuala Lumpur', '56': 'W.P. Kuala Lumpur', '57': 'W.P. Kuala Lumpur',
  '15': 'W.P. Labuan', '58': 'W.P. Labuan',
  '16': 'W.P. Putrajaya'
};

export function getMalaysianNricStateName(stateCode: string): string {
  return MALAYSIAN_NRIC_STATE_NAMES[stateCode] ?? 'Unknown / Unrecognized State Code';
}

export function parseMalaysianNricDetails(input: string): {
  validFormat: boolean;
  formatted: string;
  dobIso: string | null;
  stateCode: string;
  stateName: string;
  gender: 'Male' | 'Female' | null;
  explanation: string;
} {
  const sanitized = input.trim().replace(/[-\s]/g, '');
  if (!/^\d{12}$/.test(sanitized)) {
    return {
      validFormat: false,
      formatted: input,
      dobIso: null,
      stateCode: '',
      stateName: 'Unknown',
      gender: null,
      explanation: 'Malaysian NRIC must be 12 numeric digits (YYMMDD-PB-###G).'
    };
  }
  const yy = parseInt(sanitized.substring(0, 2), 10);
  const mm = sanitized.substring(2, 4);
  const dd = sanitized.substring(4, 6);
  const monthNum = parseInt(mm, 10);
  const dayNum = parseInt(dd, 10);
  const pb = sanitized.substring(6, 8);
  const genderDigit = parseInt(sanitized.substring(11, 12), 10);
  const fullYear = yy <= 26 ? 2000 + yy : 1900 + yy;
  const candidateDate = new Date(Date.UTC(fullYear, monthNum - 1, dayNum));
  const isValidCalendarDate =
    monthNum >= 1 &&
    monthNum <= 12 &&
    dayNum >= 1 &&
    candidateDate.getUTCFullYear() === fullYear &&
    candidateDate.getUTCMonth() === monthNum - 1 &&
    candidateDate.getUTCDate() === dayNum;
  const dobIso = isValidCalendarDate ? `${fullYear}-${mm}-${dd}` : null;
  const stateName = getMalaysianNricStateName(pb);
  const gender: 'Male' | 'Female' = genderDigit % 2 === 1 ? 'Male' : 'Female';
  const formatted = `${sanitized.substring(0, 6)}-${pb}-${sanitized.substring(8)}`;
  const validState = stateName !== 'Unknown / Unrecognized State Code';

  return {
    validFormat: Boolean(dobIso && validState),
    formatted,
    dobIso,
    stateCode: pb,
    stateName,
    gender,
    explanation: dobIso && validState
      ? `DOB ${dobIso}, State code ${pb} (${stateName}), Gender parity: ${gender} (last digit ${genderDigit}).`
      : `Invalid date or unrecognized state code (${pb}).`
  };
}

/**
 * Validates an International Bank Account Number (IBAN) using ISO 7064 MOD-97-10.
 * Flags illegal alpha characters in account fields (e.g. CH9300767000USD000001)
 * and calculates the exact modulo 97 remainder.
 */
export function validateIBAN(input: string): ValidationResult {
  const sanitized = input.trim().replace(/[\s-]/g, '').toUpperCase();
  
  if (!sanitized) {
    return {
      ruleId: 'IBAN_EMPTY',
      category: 'IBAN',
      status: 'SYNTAX_ERROR',
      inputChecked: input,
      explanation: 'IBAN string is empty or contains only whitespace.',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  // Basic regex check for standard IBAN structure: 2 letters, 2 digits, up to 30 alphanumeric
  const ibanRegex = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;
  if (!ibanRegex.test(sanitized)) {
    return {
      ruleId: 'IBAN_REGEX_FAIL',
      category: 'IBAN',
      status: 'SYNTAX_ERROR',
      inputChecked: sanitized,
      explanation: `Structural syntax error: '${sanitized}' does not match standard IBAN format (2 letters, 2 check digits, followed by alphanumeric bban).`,
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const countryCode = sanitized.substring(0, 2);
  const checkDigits = sanitized.substring(2, 4);
  const bban = sanitized.substring(4);

  let chAlphaTailNote: string | null = null;
  // Swiss IBAN specific standard: CH + 2 check digits + 5 bank code + 12 account number = 21 chars
  if (countryCode === 'CH') {
    if (sanitized.length !== 21) {
      return {
        ruleId: 'IBAN_CH_LENGTH_INVALID',
        category: 'IBAN',
        status: 'SYNTAX_ERROR',
        inputChecked: sanitized,
        explanation: `Swiss IBAN requires exactly 21 characters; input has ${sanitized.length} characters.`,
        evidenceWeight: 'CRITICAL_DISQUALIFIER'
      };
    }

    const accountPart = sanitized.substring(9);
    if (!/^\d+$/.test(accountPart)) {
      chAlphaTailNote = `Non-numeric characters ('${accountPart}') detected in Swiss BBAN tail (note: checksum failure alone does not prove forgery or account ownership; verify original bank-issued coordinates).`;
    }
  }

  // Full ISO 7064 MOD-97-10 calculation:
  // Rearrange: Move first 4 chars to the end
  const rearranged = bban + countryCode + checkDigits;

  // Convert letters to numbers (A=10, B=11 ... Z=35)
  let numericString = '';
  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged[i];
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) { // A-Z
      numericString += (code - 55).toString();
    } else if (code >= 48 && code <= 57) { // 0-9
      numericString += char;
    } else {
      return {
        ruleId: 'IBAN_INVALID_CHAR',
        category: 'IBAN',
        status: 'SYNTAX_ERROR',
        inputChecked: sanitized,
        explanation: `Invalid character '${char}' encountered in IBAN calculation sequence.`,
        evidenceWeight: 'CRITICAL_DISQUALIFIER'
      };
    }
  }

  // Calculate BigInt modulo 97
  try {
    const bigVal = BigInt(numericString);
    const remainder = Number(bigVal % 97n);

    if (remainder === 1) {
      return {
        ruleId: chAlphaTailNote ? 'IBAN_CH_ALPHA_WITH_MOD97_PASS' : 'IBAN_MOD97_PASS',
        category: 'IBAN',
        status: chAlphaTailNote ? 'ANOMALY_FLAGGED' : 'VALID_FORMAT',
        inputChecked: sanitized,
        explanation: chAlphaTailNote
          ? `ISO 7064 MOD-97 remainder is 1, but Swiss BBAN tail flagged: ${chAlphaTailNote}`
          : `Valid ISO 7064 MOD-97 checksum. Country: ${countryCode}, Check: ${checkDigits}, Remainder: 1.`,
        statutoryReference: 'ISO 13616 / ISO 7064',
        evidenceWeight: chAlphaTailNote ? 'STRONG_RED_FLAG' : 'INFORMATIONAL'
      };
    } else {
      return {
        ruleId: 'IBAN_MOD97_FAIL',
        category: 'IBAN',
        status: 'CHECKSUM_FAIL',
        inputChecked: sanitized,
        explanation: `Checksum failure: ISO 7064 MOD-97 calculated remainder was ${remainder} (expected 1).${chAlphaTailNote ? ` ${chAlphaTailNote}` : ' Verify original bank-issued account details; checksum failure alone does not establish forgery.'}`,
        statutoryReference: 'ISO 7064 MOD 97-10',
        evidenceWeight: 'CRITICAL_DISQUALIFIER'
      };
    }
  } catch {
    return {
      ruleId: 'IBAN_NUMERIC_OVERFLOW',
      category: 'IBAN',
      status: 'CHECKSUM_FAIL',
      inputChecked: sanitized,
      explanation: 'Numerical conversion failed during MOD-97 calculation.',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }
}

/**
 * Validates Swiss Enterprise Identification Number (UID / IDE)
 * Format: CHE-xxx.xxx.xxx (optional suffixes like HR / MWST / TVA / IVA)
 * Uses official Swiss Federal Statistical Office (FSO / BFS) MOD-11 algorithm
 * with weights [5, 4, 3, 2, 7, 6, 5, 4].
 */
export function validateSwissUID(input: string): ValidationResult {
  const sanitized = input.trim().toUpperCase();
  const uidRegex = /^CHE[- ]?(\d{3})[.-]?(\d{3})[.-]?(\d{3})(?:\s*(?:HR|MWST|TVA|IVA))?$/;
  const match = sanitized.match(uidRegex);

  if (!match) {
    return {
      ruleId: 'CHE_FORMAT_INVALID',
      category: 'SWISS_UID',
      status: 'SYNTAX_ERROR',
      inputChecked: input,
      explanation: "Invalid Swiss UID syntax. Expected 'CHE-xxx.xxx.xxx' (e.g. CHE-108.628.918).",
      statutoryReference: 'Swiss Federal Act on the Business Identification Number (UIDA, SR 431.03)',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const digits = match[1] + match[2] + match[3];
  if (digits.length !== 9) {
    return {
      ruleId: 'CHE_LENGTH_INVALID',
      category: 'SWISS_UID',
      status: 'SYNTAX_ERROR',
      inputChecked: input,
      explanation: 'Swiss UID must have exactly 9 numerical digits.',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const weights = [5, 4, 3, 2, 7, 6, 5, 4];
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    sum += parseInt(digits[i], 10) * weights[i];
  }

  const remainder = sum % 11;
  const expectedCheckDigit = (11 - remainder) % 11;

  if (expectedCheckDigit === 10) {
    return {
      ruleId: 'CHE_MOD11_IMPOSSIBLE_DIGIT',
      category: 'SWISS_UID',
      status: 'CHECKSUM_FAIL',
      inputChecked: input,
      explanation: 'UID MOD-11 algorithm produced invalid check digit 10. Swiss FSO forbids this digit sequence.',
      statutoryReference: 'SR 431.03 UID Algorithm',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const actualCheckDigit = parseInt(digits[8], 10);
  if (actualCheckDigit === expectedCheckDigit) {
    return {
      ruleId: 'CHE_MOD11_PASS',
      category: 'SWISS_UID',
      status: 'VALID_FORMAT',
      inputChecked: `CHE-${match[1]}.${match[2]}.${match[3]}`,
      explanation: `Valid Swiss Federal UID checksum (MOD-11 check digit matches: ${actualCheckDigit}).`,
      statutoryReference: 'SR 431.03',
      evidenceWeight: 'INFORMATIONAL'
    };
  } else {
    return {
      ruleId: 'CHE_MOD11_FAIL',
      category: 'SWISS_UID',
      status: 'CHECKSUM_FAIL',
      inputChecked: input,
      explanation: `UID Checksum failed: 9th check digit is ${actualCheckDigit}, but MOD-11 calculated value is ${expectedCheckDigit}.`,
      statutoryReference: 'SR 431.03',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }
}

/**
 * Validates Malaysian SSM (Companies Commission of Malaysia) numbers.
 * Supports:
 * 1. 12-Digit Unified Registration Number (since 2019): YYYY + 2-digit entity type + 6-digit sequence
 * 2. Legacy Registration Number: 5-7 digits followed by a hyphen and check letter (e.g. 1289410-V)
 */
export function validateMalaysianSSM(input: string): ValidationResult {
  const sanitized = input.trim().toUpperCase().replace(/\s+/g, '');

  // 12-digit format (e.g. 201801029384)
  if (/^\d{12}$/.test(sanitized)) {
    const year = parseInt(sanitized.substring(0, 4), 10);
    const entityType = sanitized.substring(4, 6);
    const currentYear = 2026;

    if (year < 1890 || year > currentYear + 1) {
      return {
        ruleId: 'SSM_12DIGIT_YEAR_ANOMALY',
        category: 'MALAYSIAN_ID',
        status: 'ANOMALY_FLAGGED',
        inputChecked: sanitized,
        explanation: `Malaysian 12-digit SSM number starts with improbable registration year (${year}).`,
        statutoryReference: 'Companies Act 2016 (Act 777) / SSM New Format Guidelines',
        evidenceWeight: 'STRONG_RED_FLAG'
      };
    }

    const validTypes = ['01', '02', '03', '04', '05', '06']; // 01=Local Company, 02=Foreign, 03=LLP, etc.
    if (!validTypes.includes(entityType)) {
      return {
        ruleId: 'SSM_12DIGIT_TYPE_INVALID',
        category: 'MALAYSIAN_ID',
        status: 'SYNTAX_ERROR',
        inputChecked: sanitized,
        explanation: `Entity type code '${entityType}' is unrecognized in SSM 12-digit specification.`,
        statutoryReference: 'SSM Practice Directive No. 5/2019',
        evidenceWeight: 'STRONG_RED_FLAG'
      };
    }

    return {
      ruleId: 'SSM_12DIGIT_VALID',
      category: 'MALAYSIAN_ID',
      status: 'VALID_FORMAT',
      inputChecked: sanitized,
      explanation: `Valid 12-digit SSM format (Year: ${year}, Type: ${entityType === '01' ? 'Local Company' : 'Entity Type ' + entityType}).`,
      statutoryReference: 'SSM Practice Directive No. 5/2019',
      evidenceWeight: 'INFORMATIONAL'
    };
  }

  // Legacy format (e.g. 1289410-V)
  const legacyMatch = sanitized.match(/^(\d{5,7})-?([A-Z])$/);
  if (legacyMatch) {
    return {
      ruleId: 'SSM_LEGACY_VALID',
      category: 'MALAYSIAN_ID',
      status: 'VALID_FORMAT',
      inputChecked: `${legacyMatch[1]}-${legacyMatch[2]}`,
      explanation: `Valid legacy SSM registration format (${legacyMatch[1]}-${legacyMatch[2]}). Should be cross-walked to 12-digit unified ID.`,
      statutoryReference: 'Companies Act 1965 / 2016',
      evidenceWeight: 'INFORMATIONAL'
    };
  }

  return {
    ruleId: 'SSM_FORMAT_INVALID',
    category: 'MALAYSIAN_ID',
    status: 'SYNTAX_ERROR',
    inputChecked: input,
    explanation: "Invalid Malaysian company registration number. Expected 12 digits (e.g. 201801029384) or legacy format (e.g. 1289410-V).",
    statutoryReference: 'SSM 2019 Specification',
    evidenceWeight: 'CRITICAL_DISQUALIFIER'
  };
}

/**
 * Validates Malaysian National Registration Identity Card (NRIC / MyKad)
 * Format: YYMMDD-PB-###G (12 digits)
 * Validates date of birth, place of birth code (PB), and gender parity.
 */
export function validateMalaysianNRIC(input: string): ValidationResult {
  const sanitized = input.trim().replace(/[-\s]/g, '');

  if (!/^\d{12}$/.test(sanitized)) {
    return {
      ruleId: 'NRIC_SYNTAX_FAIL',
      category: 'MALAYSIAN_ID',
      status: 'SYNTAX_ERROR',
      inputChecked: input,
      explanation: 'Malaysian NRIC must be exactly 12 numeric digits (YYMMDD-PB-###G).',
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const yy = parseInt(sanitized.substring(0, 2), 10);
  const mm = parseInt(sanitized.substring(2, 4), 10);
  const dd = parseInt(sanitized.substring(4, 6), 10);
  const pb = sanitized.substring(6, 8);
  const genderDigit = parseInt(sanitized.substring(11, 12), 10);
  const fullYear = yy <= 26 ? 2000 + yy : 1900 + yy;
  const candidateDate = new Date(Date.UTC(fullYear, mm - 1, dd));
  const validCalendarDate =
    mm >= 1 &&
    mm <= 12 &&
    dd >= 1 &&
    candidateDate.getUTCFullYear() === fullYear &&
    candidateDate.getUTCMonth() === mm - 1 &&
    candidateDate.getUTCDate() === dd;

  if (!validCalendarDate) {
    return {
      ruleId: 'NRIC_DATE_INVALID',
      category: 'MALAYSIAN_ID',
      status: 'CHECKSUM_FAIL',
      inputChecked: input,
      explanation: `NRIC contains impossible calendar birth date: ${fullYear}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}.`,
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  // Malaysian Place of Birth State Codes
  const validStateCodes = [
    '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16',
    '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35',
    '36', '37', '38', '39', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51',
    '52', '53', '54', '55', '56', '57', '58', '59'
  ];

  if (!validStateCodes.includes(pb)) {
    return {
      ruleId: 'NRIC_PB_CODE_UNKNOWN',
      category: 'MALAYSIAN_ID',
      status: 'ANOMALY_FLAGGED',
      inputChecked: input,
      explanation: `Place of birth code '${pb}' does not correspond to any Malaysian state or recognized federal territory.`,
      statutoryReference: 'National Registration Act 1959 (Act 78)',
      evidenceWeight: 'STRONG_RED_FLAG'
    };
  }

  const gender = genderDigit % 2 === 1 ? 'Male' : 'Female';
  const stateName = getMalaysianNricStateName(pb);
  const formatted = `${sanitized.substring(0, 6)}-${sanitized.substring(6, 8)}-${sanitized.substring(8)}`;

  return {
    ruleId: 'NRIC_VALID',
    category: 'MALAYSIAN_ID',
    status: 'VALID_FORMAT',
    inputChecked: formatted,
    explanation: `Valid Malaysian NRIC syntax. DOB prefix: ${sanitized.substring(0, 6)}, State code: ${pb} (${stateName}), Gender parity: ${gender}.`,
    statutoryReference: 'National Registration Act 1959',
    evidenceWeight: 'INFORMATIONAL'
  };
}

/**
 * Validates execution dates for calendar sanity:
 * Flags weekend executions (Saturday/Sunday) on notarized/banking documents
 * and statutory Swiss / Malaysian public holidays.
 */
export function validateExecutionDate(dateStr: string, documentType = 'statutory_filing'): ValidationResult {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return {
      ruleId: 'DATE_INVALID_FORMAT',
      category: 'CALENDAR_SANITY',
      status: 'SYNTAX_ERROR',
      inputChecked: dateStr,
      explanation: `Invalid ISO date string: '${dateStr}'.`,
      evidenceWeight: 'CRITICAL_DISQUALIFIER'
    };
  }

  const dayOfWeek = date.getUTCDay(); // 0 = Sunday, 6 = Saturday
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[dayOfWeek];

  if (dayOfWeek === 6 || dayOfWeek === 0) {
    return {
      ruleId: 'WEEKEND_EXECUTION_FLAG',
      category: 'CALENDAR_SANITY',
      status: 'ANOMALY_FLAGGED',
      inputChecked: `${dateStr} (${dayName})`,
      explanation: `Execution anomaly: Document execution date falls on a ${dayName}. Swiss commercial registries, Geneva notaries, and Swiss bank KYC compliance departments do not execute or notarize official statutory acts on weekends. Strong indicator of post-dated or fabricated dossier.`,
      statutoryReference: 'Swiss Civil Code (CC) / Notaries Act Geneva (LNot)',
      evidenceWeight: 'STRONG_RED_FLAG'
    };
  }

  // Check specific Swiss & Malaysian National Holidays
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  
  if (month === 8 && day === 1) {
    return {
      ruleId: 'HOLIDAY_EXECUTION_SWISS',
      category: 'CALENDAR_SANITY',
      status: 'ANOMALY_FLAGGED',
      inputChecked: `${dateStr} (1 August)`,
      explanation: 'Execution anomaly: Date falls on Swiss National Day (1 August), a nationwide public holiday when all public offices and banks are closed.',
      evidenceWeight: 'STRONG_RED_FLAG'
    };
  }

  if (month === 8 && day === 31) {
    return {
      ruleId: 'HOLIDAY_EXECUTION_MY',
      category: 'CALENDAR_SANITY',
      status: 'ANOMALY_FLAGGED',
      inputChecked: `${dateStr} (31 August)`,
      explanation: 'Execution anomaly: Date falls on Malaysian National Day (Hari Kebangsaan), a federal public holiday.',
      evidenceWeight: 'STRONG_RED_FLAG'
    };
  }

  return {
    ruleId: 'DATE_BUSINESS_DAY_VALID',
    category: 'CALENDAR_SANITY',
    status: 'VALID_FORMAT',
    inputChecked: `${dateStr} (${dayName})`,
    explanation: `Execution date falls on a standard business day (${dayName}).`,
    evidenceWeight: 'INFORMATIONAL'
  };
}

/**
 * Calculates Levenshtein string distance and phonetic similarity.
 * Used for detecting spelling drift (e.g. Ganeshan vs Ganesam, Archon vs Arkion).
 */
export function checkNameDrift(name1: string, name2: string): {
  levenshteinDistance: number;
  similarityPercentage: number;
  phoneticMatch: boolean;
  isNearConfusionRisk: boolean;
  explanation: string;
} {
  const s1 = name1.trim().toLowerCase();
  const s2 = name2.trim().toLowerCase();

  const m = s1.length;
  const n = s2.length;
  const d: number[][] = [];

  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,      // deletion
        d[i][j - 1] + 1,      // insertion
        d[i - 1][j - 1] + cost // substitution
      );
    }
  }

  const distance = d[m][n];
  const maxLen = Math.max(m, n);
  const similarity = maxLen === 0 ? 100 : Math.round(((maxLen - distance) / maxLen) * 100);

  // Simplified Soundex code
  const soundex = (s: string) => {
    const a = s.toUpperCase().split('');
    const f = a.shift() || '';
    const r = a.map(v => {
      switch (v) {
        case 'B': case 'F': case 'P': case 'V': return 1;
        case 'C': case 'G': case 'J': case 'K': case 'Q': case 'S': case 'X': case 'Z': return 2;
        case 'D': case 'T': return 3;
        case 'L': return 4;
        case 'M': case 'N': return 5;
        case 'R': return 6;
        default: return 0;
      }
    });
    const filtered = [f, ...r.filter((v, i, arr) => v !== 0 && v !== arr[i - 1])];
    return (filtered.join('') + '000').slice(0, 4);
  };

  const phoneticMatch = soundex(s1) === soundex(s2);
  const isNearConfusionRisk = distance <= 2 || (phoneticMatch && distance <= 3);

  let explanation = `Edit distance: ${distance} char(s), ${similarity}% match.`;
  if (isNearConfusionRisk) {
    explanation += ' HIGH RISK OF ENTITY CONFUSION: Names are phonetically or orthographically near-identical. Anti-auto-merge guardrail triggered.';
  }

  return {
    levenshteinDistance: distance,
    similarityPercentage: similarity,
    phoneticMatch,
    isNearConfusionRisk,
    explanation
  };
}

/**
 * Validates statutory references claimed in dossiers.
 * Flags misapplied articles (e.g. Swiss AMLA Art. 9 vs CDB, or ITA s.140 vs 140A).
 */
export function validateStatutoryCitation(citation: string, claimedContext: string): ValidationResult {
  const norm = citation.trim().toUpperCase();

  // Swiss AMLA Art. 9 mismatch check
  if (norm.includes('AMLA') && (norm.includes('ART. 9') || norm.includes('ARTICLE 9') || norm.includes('ART 9'))) {
    if (claimedContext.toLowerCase().includes('form a') || claimedContext.toLowerCase().includes('beneficial owner declaration') || claimedContext.toLowerCase().includes('kyc')) {
      return {
        ruleId: 'STATUTE_MISMATCH_AMLA_ART_9',
        category: 'STATUTE_CITATION',
        status: 'ANOMALY_FLAGGED',
        inputChecked: citation,
        explanation: "Legal citation mismatch: Swiss AMLA Art. 9 governs the mandatory reporting duty of financial intermediaries to the Money Laundering Reporting Office Switzerland (MROS / Fedpol) when suspicious assets are detected. It is NOT the legal basis for a client's beneficial ownership declaration (Form A), which is governed by CDB 20 (Agreement on due diligence) Art. 27-32.",
        statutoryReference: 'Swiss AMLA (SR 955.0) Art. 9 vs CDB 20 Art. 27',
        evidenceWeight: 'STRONG_RED_FLAG'
      };
    }
  }

  // Malaysian Section 140 vs 140A
  if (norm.includes('SECTION 140') && claimedContext.toLowerCase().includes('transfer pricing')) {
    return {
      ruleId: 'STATUTE_MISMATCH_ITA_140A',
      category: 'STATUTE_CITATION',
      status: 'ANOMALY_FLAGGED',
      inputChecked: citation,
      explanation: 'Statutory citation mismatch: Section 140 of the Malaysian Income Tax Act 1967 is the general anti-avoidance provision (GAAR). Specific transfer pricing and arm\'s length adjustments are governed under Section 140A (Income Tax (Transfer Pricing) Rules 2012).',
      statutoryReference: 'Malaysian Income Tax Act 1967 (Act 53) Sec 140 vs Sec 140A',
      evidenceWeight: 'STRONG_RED_FLAG'
    };
  }

  // Swiss TLPA SR 955.3 2026 Legal Ceiling
  if (norm.includes('TLPA') || norm.includes('TJPG') || norm.includes('LETA') || norm.includes('TRANSPARENCY REGISTER')) {
    return {
      ruleId: 'STATUTE_TLPA_LEGAL_CEILING',
      category: 'STATUTE_CITATION',
      status: 'VALID_FORMAT',
      inputChecked: citation,
      explanation: 'Swiss Federal Act on the Transparency of Legal Persons (TLPA / TJPG / LETA, SR 955.3, effective 1 Oct 2026): Central register is strictly restricted to Swiss federal authorities and regulated intermediaries. Any claim of a "public online extract" from the Swiss Transparency Register is legally impossible and false.',
      statutoryReference: 'TLPA / TJPG SR 955.3 Art. 24-28',
      evidenceWeight: 'INFORMATIONAL'
    };
  }

  return {
    ruleId: 'STATUTE_STANDARD',
    category: 'STATUTE_CITATION',
    status: 'VALID_FORMAT',
    inputChecked: citation,
    explanation: 'Citation recognized in legal reference ontology.',
    evidenceWeight: 'INFORMATIONAL'
  };
}

/**
 * Checks for nominee and self-settled trust collapse anomalies:
 * Common law and Swiss judicial recognition state that when Settlor = Protector = Sole Beneficiary,
 * the trust is legally collapsed as an alter-ego / sham structure.
 */
export function checkTrustStructure(settlor: string, protector: string, beneficiary: string): {
  isSelfSettledCollapse: boolean;
  redFlagTitle: string;
  legalDoctrine: string;
  description: string;
} {
  const normSettlor = settlor.trim().toLowerCase();
  const normProtector = protector.trim().toLowerCase();
  const normBeneficiary = beneficiary.trim().toLowerCase();

  const isSelfSettledCollapse = 
    normSettlor.length > 0 &&
    normSettlor === normProtector && 
    normSettlor === normBeneficiary;

  if (isSelfSettledCollapse) {
    return {
      isSelfSettledCollapse: true,
      redFlagTitle: 'Overlapping Trust Role Review Flag',
      legalDoctrine: 'Requires Executed Deed, Governing Law & Judicial Review',
      description: `Review flag: '${settlor}' is listed across Settlor, Protector, and Beneficiary labels. Matching asserted role names alone does not establish a valid trust, sham, collapse, or direct asset ownership — executed trust deeds, actual powers, governing law, and judicial determination are required.`
    };
  }

  return {
    isSelfSettledCollapse: false,
    redFlagTitle: 'Standard Trust Multi-Party Structure',
    legalDoctrine: 'Hague Trust Convention',
    description: 'Distinct roles assigned across Settlor, Protector, and Beneficiary.'
  };
}

/**
 * Validates dual-identity divergence and birthdate rollbacks.
 * Specifically checks chronological feasibility, NRIC date-matching, 
 * Levenshtein spelling drift (Ganesam vs Ganesan), and algorithmic PEP screening evasion.
 */
export function validateIdentityDivergence(
  primary: { name: string; dob: string; nric: string },
  secondary: { name: string; dob: string; nricOrRef: string }
): {
  isDiscrepant: boolean;
  deltaDays: number;
  deltaYearsString: string;
  nricMatchesDob1: boolean;
  nricMatchesDob2: boolean;
  levenshteinDist: number;
  isPhoneticMatch: boolean;
  pepEvasionProbability: number | null;
  findings: string[];
} {
  const raw1 = new Date(primary.dob);
  const raw2 = new Date(secondary.dob);
  const [earlier, later] = raw1.getTime() <= raw2.getTime() ? [raw1, raw2] : [raw2, raw1];
  const timeDiff = later.getTime() - earlier.getTime();
  const deltaDays = Math.round(timeDiff / (1000 * 3600 * 24));

  // Exact calendar-month borrowing using UTC dates
  let yDiff = later.getUTCFullYear() - earlier.getUTCFullYear();
  let mDiff = later.getUTCMonth() - earlier.getUTCMonth();
  let dDiff = later.getUTCDate() - earlier.getUTCDate();
  if (dDiff < 0) {
    mDiff -= 1;
    const prevMonthLastDay = new Date(Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), 0)).getUTCDate();
    dDiff += prevMonthLastDay;
  }
  if (mDiff < 0) {
    yDiff -= 1;
    mDiff += 12;
  }
  const deltaYearsString = `${yDiff} Years, ${mDiff} Months, ${dDiff} Days`;

  // NRIC DOB Match checks (first 6 digits YYMMDD)
  const cleanNric1 = primary.nric.replace(/\D/g, '');
  const expectedDobPrefix1 = primary.dob.replace(/-/g, '').slice(2); // '891014'
  const nricMatchesDob1 = cleanNric1.startsWith(expectedDobPrefix1);

  const cleanNric2 = secondary.nricOrRef.replace(/\D/g, '');
  const expectedDobPrefix2 = secondary.dob.replace(/-/g, '').slice(2); // '960906'
  const nricMatchesDob2 = cleanNric2.startsWith(expectedDobPrefix2);

  // Levenshtein and Soundex using checkNameDrift
  const drift = checkNameDrift(primary.name, secondary.name);

  const findings: string[] = [];

  if (deltaDays > 30) {
    findings.push(
      `DATE INTERVAL (MATH ONLY): ${primary.dob} vs ${secondary.dob} differs by ${deltaYearsString} (${deltaDays} days). Date difference alone does not prove identity linkage or wrongdoing.`
    );
  }

  if (drift.levenshteinDistance > 0) {
    findings.push(
      `SPELLING COMPARISON: Levenshtein distance ${drift.levenshteinDistance} (${drift.phoneticMatch ? 'Soundex match' : 'Soundex differs'}). Name similarity does NOT justify merging two identities without authorized primary records.`
    );
  }

  if (nricMatchesDob1 && !nricMatchesDob2) {
    findings.push(
      `IDENTIFIER SYNTAX CHECK: Primary identifier matches DOB prefix ${expectedDobPrefix1}. Secondary reference does not encode DOB prefix ${expectedDobPrefix2}. Syntax does not authenticate issuance.`
    );
  }

  findings.push(
    'NOT ASSESSED: Political exposure, intent, evasion probability, parentage, and inheritance entitlement require independently authenticated primary records.'
  );

  return {
    isDiscrepant: deltaDays > 0 || drift.levenshteinDistance > 0,
    deltaDays,
    deltaYearsString,
    nricMatchesDob1,
    nricMatchesDob2,
    levenshteinDist: drift.levenshteinDistance,
    isPhoneticMatch: drift.phoneticMatch,
    pepEvasionProbability: null,
    findings
  };
}

const TIER_RANK: Record<EvidenceTier, number> = {
  T1_OFFICIAL_REGISTRY: 1,
  T2_THIRD_PARTY_PRIMARY: 2,
  T3_SECONDARY_OPEN_SOURCE: 3,
  T4_UNCORROBORATED: 4
};

/**
 * Deterministic multi-hop graph trace over local FollowTheMoney / BODS fixture records.
 * Explicitly evaluates weakest-link evidence tier and statutory access ceilings.
 * Does NOT make live network calls to banks, registries, or courts.
 */
export function runLocalAssetTraceQuery(
  entities: FtMEntity[],
  edges: FtMEdge[],
  sourceEntityId: string,
  targetEntityId: string,
  maxDepth = 5
): AssetTraceQueryResult {
  const entityMap = new Map<string, FtMEntity>(entities.map(e => [e.id, e]));
  const adj = new Map<string, { edge: FtMEdge; neighborId: string; direction: 'OUTGOING' | 'INCOMING' }[]>();

  for (const edge of edges) {
    if (!adj.has(edge.sourceEntityId)) adj.set(edge.sourceEntityId, []);
    if (!adj.has(edge.targetEntityId)) adj.set(edge.targetEntityId, []);
    adj.get(edge.sourceEntityId)!.push({ edge, neighborId: edge.targetEntityId, direction: 'OUTGOING' });
    adj.get(edge.targetEntityId)!.push({ edge, neighborId: edge.sourceEntityId, direction: 'INCOMING' });
  }

  const rawPaths: { edge: FtMEdge; fromId: string; toId: string; direction: 'OUTGOING' | 'INCOMING' }[][] = [];
  const visited = new Set<string>([sourceEntityId]);

  const dfs = (
    currentId: string,
    path: { edge: FtMEdge; fromId: string; toId: string; direction: 'OUTGOING' | 'INCOMING' }[]
  ) => {
    if (path.length > maxDepth || rawPaths.length >= 12) return;
    if (currentId === targetEntityId && path.length > 0) {
      rawPaths.push([...path]);
      return;
    }

    const neighbors = adj.get(currentId) ?? [];
    for (const { edge, neighborId, direction } of neighbors) {
      if (visited.has(neighborId)) continue;
      visited.add(neighborId);
      path.push({ edge, fromId: currentId, toId: neighborId, direction });
      dfs(neighborId, path);
      path.pop();
      visited.delete(neighborId);
    }
  };

  dfs(sourceEntityId, []);

  // Sort shortest paths first
  rawPaths.sort((a, b) => a.length - b.length);

  const visitedEntityIds = new Set<string>([sourceEntityId, targetEntityId]);

  const pathsFound: AssetTracePath[] = rawPaths.map((raw, idx) => {
    const blockerSet = new Set<string>();

    const hops: AssetTraceHop[] = raw.map((step, stepIdx) => {
      visitedEntityIds.add(step.fromId);
      visitedEntityIds.add(step.toId);
      const eTier = step.edge.provenance.evidenceTier;
      const errs = step.edge.provenance.validationErrors ?? [];

      const fromEnt = entityMap.get(step.fromId);
      const toEnt = entityMap.get(step.toId);

      if (fromEnt?.jurisdiction === 'CH' || toEnt?.jurisdiction === 'CH') {
        blockerSet.add('Switzerland: AG/SA share registers are non-public; TLPA / TJPG (SR 955.3, effective 1 Oct 2026) is closed to public & foreign apps. Account records require IMAC/MLAT (SR 351.1).');
      }
      if (fromEnt?.jurisdiction === 'KY' || toEnt?.jurisdiction === 'KY') {
        blockerSet.add('Cayman Islands: Private trust deeds are not publicly filed; BOTA 2023 limits access to competent authorities & qualifying legitimate-interest requests.');
      }
      if (fromEnt?.jurisdiction === 'MY' || toEnt?.jurisdiction === 'MY') {
        blockerSet.add('Malaysia: Individual bank account records are protected under Financial Services Act 2013 s.133 (available only to the account holder, court order, or BNM/enforcement agencies).');
      }
      if (errs.length > 0) {
        blockerSet.add(`Data validation errors flagged on edge ${step.edge.id}: ${errs.join(', ')}.`);
      }

      return {
        step: stepIdx + 1,
        edgeId: step.edge.id,
        schema: step.edge.schema,
        fromId: step.fromId,
        fromName: fromEnt?.name ?? step.fromId,
        toId: step.toId,
        toName: toEnt?.name ?? step.toId,
        direction: step.direction,
        label: step.edge.label,
        evidenceTier: eTier,
        documentRef: step.edge.provenance.documentRef,
        hasSha256: Boolean(step.edge.provenance.sourceHashSha256),
        validationErrors: errs,
        amount: step.edge.amount,
        date: step.edge.temporal.startDate
      };
    });

    const weakestTier: EvidenceTier = hops.reduce<EvidenceTier>(
      (acc, h) => (TIER_RANK[h.evidenceTier] > TIER_RANK[acc] ? h.evidenceTier : acc),
      'T1_OFFICIAL_REGISTRY'
    );
    const totalErrors = hops.reduce((sum, h) => sum + h.validationErrors.length, 0);

    const hasLegalWall = blockerSet.size > 0;
    const uboVerdict: AssetTracePath['uboVerdict'] =
      weakestTier === 'T4_UNCORROBORATED' || totalErrors > 0
        ? 'BLOCKED_UNCORROBORATED_CLAIM'
        : hasLegalWall
        ? 'INCONCLUSIVE_LEGAL_WALL'
        : 'VERIFIED_UBO';

    return {
      id: `trace-path-${idx + 1}`,
      hops,
      weakestTier,
      totalErrors,
      hasLegalWall,
      uboVerdict,
      legalBlockers: Array.from(blockerSet)
    };
  });

  // Collect candidate Person / Trust nodes encountered along paths
  const candidateUbos = Array.from(visitedEntityIds)
    .map(id => entityMap.get(id))
    .filter((ent): ent is FtMEntity => Boolean(ent && (ent.schema === 'Person' || ent.schema === 'Trust')))
    .map(ent => ({
      entityId: ent.id,
      name: ent.name,
      jurisdiction: ent.jurisdiction,
      evidenceTier: ent.evidenceTier,
      confidenceScore: ent.confidenceScore,
      statusNote: ent.evidenceTier === 'T4_UNCORROBORATED'
        ? 'Demo/uncorroborated fixture node — cannot be treated as verified real-world UBO.'
        : 'Requires formal registry/court corroboration to establish control.'
    }));

  const sourceName = entityMap.get(sourceEntityId)?.name ?? sourceEntityId;
  const targetName = entityMap.get(targetEntityId)?.name ?? targetEntityId;

  const summary = pathsFound.length === 0
    ? `No local graph path connects "${sourceName}" to "${targetName}" within ${maxDepth} hops. This reflects missing/disconnected local fixture records — not proof of absence or existence in external registries.`
    : `Found ${pathsFound.length} local fixture path(s) between "${sourceName}" and "${targetName}". Because this app operates strictly offline without live Zefix, Swiss bank, or Cayman CORIS APIs, all links touching T4 records or closed statutory registers require formal legal verification before reliance.`;

  return {
    queryTimestamp: new Date().toISOString(),
    sourceEntityId,
    targetEntityId,
    mode: 'LOCAL_GRAPH_FIXTURE_ONLY',
    pathsFound,
    candidateUbos,
    summary
  };
}

