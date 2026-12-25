/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  createdTime?: string;
  size?: string;
  parents?: string[];
  webViewLink?: string;
  description?: string;
}

export class DriveApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

export type ResearchBucket =
  | 'SWITZERLAND'
  | 'UK'
  | 'HONG_KONG'
  | 'CAYMAN'
  | 'MALAYSIA_BANK_SSM'
  | 'TRUST_SWIFT'
  | 'UNSORTED';

export const RESEARCH_BUCKET_META: Record<
  ResearchBucket,
  { label: string; colorClass: string }
> = {
  SWITZERLAND: {
    label: 'Switzerland (Zefix / SHAB / Arkion)',
    colorClass: 'bg-amber-950/60 text-amber-300 border-amber-800/70'
  },
  UK: {
    label: 'UK (Companies House)',
    colorClass: 'bg-indigo-950/60 text-indigo-300 border-indigo-800/70'
  },
  HONG_KONG: {
    label: 'Hong Kong',
    colorClass: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/70'
  },
  CAYMAN: {
    label: 'Cayman Islands',
    colorClass: 'bg-purple-950/60 text-purple-300 border-purple-800/70'
  },
  MALAYSIA_BANK_SSM: {
    label: 'Malaysia (CIMB / SSM / Gazette / NRIC)',
    colorClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70'
  },
  TRUST_SWIFT: {
    label: 'Trusts / SWIFT / IBAN / Bank',
    colorClass: 'bg-rose-950/60 text-rose-300 border-rose-800/70'
  },
  UNSORTED: {
    label: 'Other / Unsorted',
    colorClass: 'bg-slate-800 text-slate-300 border-slate-700'
  }
};

export function classifyDriveFile(file: DriveFileItem): ResearchBucket {
  const hay = `${file.name} ${file.description ?? ''}`.toLowerCase();
  if (/arkion|zefix|shab|sogc|genev|fribourg|swiss|tlpa|che-/.test(hay)) {
    return 'SWITZERLAND';
  }
  if (/companies house|\buk\b|12584584|gazette\.co\.uk|england|london/.test(hay)) {
    return 'UK';
  }
  if (/hong kong|\bhk\b|80340183|nar1|nnc1/.test(hay)) {
    return 'HONG_KONG';
  }
  if (/cayman|bota|coris|offshore/.test(hay)) {
    return 'CAYMAN';
  }
  if (/cimb|malaysia|\bssm\b|bnm|pdrm|ganes|kavinath|960906|891014|mykad|nric|lhdn|selangor|perak/.test(hay)) {
    return 'MALAYSIA_BANK_SSM';
  }
  if (/trust|swift|mt103|iban|form a|beneficiar|kyc|wire|remit|statement/.test(hay)) {
    return 'TRUST_SWIFT';
  }
  return 'UNSORTED';
}

export async function driveFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let msg = `Drive API request failed (${res.status}).`;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) msg = errBody.error.message;
    } catch {
      // Keep generic message
    }
    throw new DriveApiError(msg, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function searchDriveFiles(
  accessToken: string,
  options: {
    queryText?: string;
    mimeFilter?: string;
    pageSize?: number;
  } = {}
): Promise<DriveFileItem[]> {
  const clauses: string[] = ['trashed = false'];
  if (options.queryText?.trim()) {
    const escaped = options.queryText.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    clauses.push(`(name contains '${escaped}' or fullText contains '${escaped}')`);
  }
  if (options.mimeFilter && options.mimeFilter !== 'ALL') {
    clauses.push(`mimeType = '${options.mimeFilter}'`);
  }
  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(options.pageSize ?? 100),
    fields: 'files(id,name,mimeType,modifiedTime,createdTime,size,parents,webViewLink,description)',
    orderBy: 'modifiedTime desc'
  });
  const data = await driveFetch<{ files?: DriveFileItem[] }>(
    `${DRIVE_API_BASE}/files?${params.toString()}`,
    accessToken
  );
  return data.files ?? [];
}

export async function getDriveFileTextPreview(
  accessToken: string,
  file: DriveFileItem
): Promise<string> {
  const headers = { Authorization: `Bearer ${accessToken}` };

  // Export Google Docs directly as plain text
  if (file.mimeType === 'application/vnd.google-apps.document') {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`,
      { headers }
    );
    if (!res.ok) {
      throw new DriveApiError(`Unable to export Google Doc text (${res.status}).`, res.status);
    }
    const text = await res.text();
    return text.slice(0, 20000);
  }

  // Export Google Slides directly as plain text
  if (file.mimeType === 'application/vnd.google-apps.presentation') {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`,
      { headers }
    );
    if (!res.ok) {
      throw new DriveApiError(`Unable to export Slides text (${res.status}).`, res.status);
    }
    return (await res.text()).slice(0, 20000);
  }

  // Export Google Sheets as CSV summary
  if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`,
      { headers }
    );
    if (!res.ok) {
      throw new DriveApiError(`Unable to export Sheet CSV (${res.status}).`, res.status);
    }
    return (await res.text()).slice(0, 20000);
  }

  // Read plain text / CSV / JSON / markdown / XML files directly
  if (
    file.mimeType.startsWith('text/') ||
    file.mimeType === 'application/json' ||
    file.mimeType === 'application/xml'
  ) {
    const res = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`,
      { headers }
    );
    if (!res.ok) {
      throw new DriveApiError(`Unable to download text file (${res.status}).`, res.status);
    }
    return (await res.text()).slice(0, 20000);
  }

  return '';
}

export async function createDriveFolder(
  accessToken: string,
  folderName: string
): Promise<DriveFileItem> {
  return driveFetch<DriveFileItem>(`${DRIVE_API_BASE}/files`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  return driveFetch<DriveFileItem>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ name: newName })
    }
  );
}

export async function moveDriveFileToFolder(
  accessToken: string,
  file: DriveFileItem,
  targetFolderId: string
): Promise<DriveFileItem> {
  const previousParents = file.parents?.join(',') ?? '';
  const params = new URLSearchParams({ addParents: targetFolderId });
  if (previousParents) params.set('removeParents', previousParents);
  return driveFetch<DriveFileItem>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?${params.toString()}`,
    accessToken,
    { method: 'PATCH' }
  );
}

export function getMimeLabel(mimeType: string): string {
  switch (mimeType) {
    case 'application/vnd.google-apps.document':
      return 'Google Doc';
    case 'application/vnd.google-apps.spreadsheet':
      return 'Google Sheet';
    case 'application/vnd.google-apps.presentation':
      return 'Google Slides';
    case 'application/vnd.google-apps.folder':
      return 'Folder';
    case 'application/pdf':
      return 'PDF';
    default:
      if (mimeType.startsWith('image/')) return 'Image';
      if (mimeType.startsWith('text/')) return 'Text';
      return mimeType.split('/').pop() || 'File';
  }
}

export function extractDeterministicIdentifiers(text: string): {
  ibans: string[];
  swissUids: string[];
  malaysianNrics: string[];
} {
  const ibanRegex = /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g;
  const uidRegex = /\bCHE-\d{3}\.\d{3}\.\d{3}\b/g;
  const nricRegex = /\b\d{6}-?\d{2}-?\d{4}\b/g;

  const unique = (arr: string[] | null) => Array.from(new Set(arr ?? [])).slice(0, 20);
  return {
    ibans: unique(text.match(ibanRegex)),
    swissUids: unique(text.match(uidRegex)),
    malaysianNrics: unique(text.match(nricRegex))
  };
}
