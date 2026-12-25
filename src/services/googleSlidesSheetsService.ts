/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SlideSummary {
  objectId: string;
  index: number;
  textSnippets: string[];
}

export interface PresentationSummary {
  presentationId: string;
  title: string;
  slideCount: number;
  slides: SlideSummary[];
}

export interface SpreadsheetMetadataSummary {
  spreadsheetId: string;
  title: string;
  sheetTitles: string[];
}

export async function fetchPresentationSummary(
  accessToken: string,
  presentationId: string
): Promise<PresentationSummary> {
  const res = await fetch(
    `https://slides.googleapis.com/v1/presentations/${encodeURIComponent(presentationId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error(`Google Slides request failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    presentationId: string;
    title: string;
    slides?: Array<{
      objectId: string;
      pageElements?: Array<{
        shape?: {
          text?: {
            textElements?: Array<{
              textRun?: { content?: string };
            }>;
          };
        };
      }>;
    }>;
  };

  const slides: SlideSummary[] = (data.slides ?? []).map((slide, idx) => {
    const snippets: string[] = [];
    for (const el of slide.pageElements ?? []) {
      const content = (el.shape?.text?.textElements ?? [])
        .map(te => te.textRun?.content ?? '')
        .join('')
        .trim();
      if (content) snippets.push(content);
    }
    return {
      objectId: slide.objectId,
      index: idx + 1,
      textSnippets: snippets
    };
  });

  return {
    presentationId: data.presentationId,
    title: data.title,
    slideCount: slides.length,
    slides
  };
}

export async function createPresentationDeck(
  accessToken: string,
  title: string
): Promise<{ presentationId: string; title: string; url: string }> {
  const res = await fetch('https://slides.googleapis.com/v1/presentations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ title })
  });
  if (!res.ok) {
    throw new Error(`Could not create Google Slides presentation (${res.status}).`);
  }
  const data = (await res.json()) as { presentationId: string; title: string };
  return {
    presentationId: data.presentationId,
    title: data.title,
    url: `https://docs.google.com/presentation/d/${data.presentationId}/edit`
  };
}

/**
 * Fetches spreadsheet metadata first so the actual sheet tab names are never hardcoded.
 */
export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadataSummary> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,properties.title,sheets.properties.title`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error(`Google Sheets metadata request failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title ?? 'Untitled Spreadsheet',
    sheetTitles: (data.sheets ?? [])
      .map(s => s.properties?.title ?? '')
      .filter(Boolean)
  };
}

export async function fetchSpreadsheetTabValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  range = 'A1:H40'
): Promise<string[][]> {
  const fullRange = `'${sheetTitle.replace(/'/g, "''")}'!${range}`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(fullRange)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error(`Google Sheets values request failed (${res.status}).`);
  }
  const data = (await res.json()) as { values?: string[][] };
  return data.values ?? [];
}
