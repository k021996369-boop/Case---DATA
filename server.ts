/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Free-tier-compatible models only (no paid-only models like deep-research-preview-04-2026)
const TEXT_MODEL = 'gemini-helium';
const EMBEDDING_MODEL = 'gemini-embedding-2';

const ALLOWED_INLINE_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'image/png',
  'image/jpeg',
  'image/webp'
]);

const MAX_CANDIDATES = 40;
const MAX_TEXT_LENGTH = 60_000;
const MAX_BASE64_LENGTH = 14_000_000; // ~10 MB decoded

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
  }
  return cachedAi;
}

function getApiErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number' && record.status >= 400 && record.status < 600) {
      return record.status;
    }
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit')) {
    return 429;
  }
  if (msg.includes('401') || msg.toLowerCase().includes('api key')) {
    return 401;
  }
  return 502;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message.slice(0, 500);
  return String(err).slice(0, 500);
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

interface CitationLink {
  url: string;
  title?: string;
}

interface MapsPlaceLink {
  name?: string;
  url: string;
  reviewSnippets?: unknown[];
}

function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const rec = interaction as Record<string, unknown>;
  if (typeof rec.output_text === 'string' && rec.output_text.trim()) {
    return rec.output_text.trim();
  }
  const parts: string[] = [];
  const steps = Array.isArray(rec.steps) ? rec.steps : [];
  for (const step of steps) {
    if (step && typeof step === 'object' && (step as Record<string, unknown>).type === 'model_output') {
      const content = Array.isArray((step as Record<string, unknown>).content)
        ? ((step as Record<string, unknown>).content as unknown[])
        : [];
      for (const block of content) {
        if (block && typeof block === 'object') {
          const b = block as Record<string, unknown>;
          if (b.type === 'text' && typeof b.text === 'string') {
            parts.push(b.text);
          }
        }
      }
    }
  }
  return parts.join('\n').trim();
}

function extractCitations(interaction: unknown): CitationLink[] {
  const seen = new Set<string>();
  const links: CitationLink[] = [];
  if (!interaction || typeof interaction !== 'object') return links;
  const steps = Array.isArray((interaction as Record<string, unknown>).steps)
    ? ((interaction as Record<string, unknown>).steps as unknown[])
    : [];
  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type !== 'model_output') continue;
    const content = Array.isArray(s.content) ? s.content : [];
    for (const block of content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as Record<string, unknown>;
      if (b.type !== 'text') continue;
      const anns = Array.isArray(b.annotations) ? b.annotations : [];
      for (const ann of anns) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as Record<string, unknown>;
        if (a.type === 'url_citation' && typeof a.url === 'string' && /^https?:\/\//i.test(a.url)) {
          if (!seen.has(a.url)) {
            seen.add(a.url);
            links.push({ url: a.url, title: typeof a.title === 'string' ? a.title : undefined });
          }
        }
      }
    }
  }
  return links;
}

function extractMapsPlaces(interaction: unknown): MapsPlaceLink[] {
  const placesByUrl = new Map<string, MapsPlaceLink>();
  if (!interaction || typeof interaction !== 'object') return [];
  const steps = Array.isArray((interaction as Record<string, unknown>).steps)
    ? ((interaction as Record<string, unknown>).steps as unknown[])
    : [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type === 'google_maps_result') {
      const results = Array.isArray(s.result) ? s.result : [];
      for (const res of results) {
        if (!res || typeof res !== 'object') continue;
        const places = Array.isArray((res as Record<string, unknown>).places)
          ? ((res as Record<string, unknown>).places as unknown[])
          : [];
        for (const place of places) {
          if (!place || typeof place !== 'object') continue;
          const p = place as Record<string, unknown>;
          if (typeof p.url === 'string' && /^https?:\/\//i.test(p.url)) {
            placesByUrl.set(p.url, {
              name: typeof p.name === 'string' ? p.name : undefined,
              url: p.url,
              reviewSnippets: Array.isArray(p.review_snippets) ? p.review_snippets : undefined
            });
          }
        }
      }
    } else if (s.type === 'model_output') {
      const content = Array.isArray(s.content) ? s.content : [];
      for (const block of content) {
        if (!block || typeof block !== 'object') continue;
        const b = block as Record<string, unknown>;
        if (b.type !== 'text') continue;
        const anns = Array.isArray(b.annotations) ? b.annotations : [];
        for (const ann of anns) {
          if (!ann || typeof ann !== 'object') continue;
          const a = ann as Record<string, unknown>;
          if (
            a.type === 'place_citation' &&
            typeof a.url === 'string' &&
            /^https?:\/\//i.test(a.url) &&
            !placesByUrl.has(a.url)
          ) {
            placesByUrl.set(a.url, {
              name: typeof a.name === 'string' ? a.name : undefined,
              url: a.url,
              reviewSnippets: Array.isArray(a.review_snippets) ? a.review_snippets : undefined
            });
          } else if (
            a.type === 'url_citation' &&
            typeof a.url === 'string' &&
            /^https?:\/\//i.test(a.url) &&
            !placesByUrl.has(a.url)
          ) {
            placesByUrl.set(a.url, {
              name: typeof a.title === 'string' ? a.title : undefined,
              url: a.url
            });
          }
        }
      }
    }
  }
  return Array.from(placesByUrl.values());
}

const VERIFICATION_SYSTEM_INSTRUCTION = [
  'You are assisting inside a local forensic case-organization app.',
  'STRICT HONESTY RULES:',
  '1. You have NO access to Malaysian JPN biometric fingerprint databases, MACC records, sealed court files, or private banking KYC records.',
  '2. Never claim or confirm that two NRIC numbers belong to the same physical individual.',
  '3. Distinguish clearly between user-supplied text/uploads, unverified demo fixtures, and publicly indexed official references.',
  '4. For any claim about birthdate amendments or Deed Poll notices, remind that under Malaysian law a Deed Poll changes a name only and does not alter birth dates or NRIC numbers without formal JPN/statutory procedures.',
  '5. Answer concisely in clear Markdown with zero fabrication.'
].join('\n');

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/verify/health', (_req: Request, res: Response) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.API_KEY?.trim()),
      textModel: TEXT_MODEL,
      embeddingModel: EMBEDDING_MODEL,
      tierMode: 'free-tier-compatible'
    });
  });

  app.post('/api/verify/semantic-match', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Local exact matching remains available offline.'
      });
      return;
    }

    const { query, candidates } = req.body as {
      query?: unknown;
      candidates?: unknown;
    };

    if (typeof query !== 'string' || !query.trim() || query.length > 2000) {
      res.status(400).json({ error: 'A non-empty query string (max 2000 chars) is required.' });
      return;
    }
    if (!Array.isArray(candidates) || candidates.length === 0 || candidates.length > MAX_CANDIDATES) {
      res.status(400).json({ error: `Candidates must be an array of 1 to ${MAX_CANDIDATES} items.` });
      return;
    }

    const cleanCandidates: { id: string; text: string }[] = [];
    for (const item of candidates) {
      if (!item || typeof item !== 'object') {
        res.status(400).json({ error: 'Each candidate must be an object with id and text.' });
        return;
      }
      const c = item as Record<string, unknown>;
      if (typeof c.id !== 'string' || typeof c.text !== 'string' || !c.id.trim() || !c.text.trim()) {
        res.status(400).json({ error: 'Each candidate requires non-empty string id and text.' });
        return;
      }
      cleanCandidates.push({ id: c.id.slice(0, 128), text: c.text.slice(0, 4000) });
    }

    try {
      const response = await ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: [query.trim(), ...cleanCandidates.map(c => c.text)]
      });

      const embeddings = response.embeddings ?? [];
      const queryValues = embeddings[0]?.values ?? [];
      if (!Array.isArray(queryValues) || queryValues.length === 0) {
        res.status(502).json({ error: 'Embedding service returned no query vector.' });
        return;
      }

      const ranked = cleanCandidates
        .map((c, idx) => {
          const vec = embeddings[idx + 1]?.values ?? [];
          return {
            id: c.id,
            score: Number(cosineSimilarity(queryValues, vec).toFixed(4))
          };
        })
        .sort((a, b) => b.score - a.score);

      res.json({ model: EMBEDDING_MODEL, ranked });
    } catch (err) {
      res.status(getApiErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/verify/analyze-doc', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Use the instant local text scanner instead.'
      });
      return;
    }

    const { text, question, nricA, nricB, fileBase64, mimeType, fileName } = req.body as {
      text?: unknown;
      question?: unknown;
      nricA?: unknown;
      nricB?: unknown;
      fileBase64?: unknown;
      mimeType?: unknown;
      fileName?: unknown;
    };

    const safeNricA = typeof nricA === 'string' ? nricA.trim().slice(0, 32) : '891014-14-5231';
    const safeNricB = typeof nricB === 'string' ? nricB.trim().slice(0, 32) : '960906-08-5839';
    const safeQuestion =
      typeof question === 'string' && question.trim()
        ? question.trim().slice(0, 1500)
        : `Cross-reference this document strictly for references to Malaysian NRIC ${safeNricA}, ${safeNricB}, dates of birth (1989 / 1996), state codes (14 vs 08), Deed Poll notices, gazette citation numbers, and any stated UBO or identity discrepancies. Clearly flag what is explicitly in the document versus what is missing.`;

    const hasFile = typeof fileBase64 === 'string' && fileBase64.length > 0;
    const hasText = typeof text === 'string' && text.trim().length > 0;

    if (!hasFile && !hasText) {
      res.status(400).json({ error: 'Provide either document text or a supported file upload.' });
      return;
    }

    if (hasText && (text as string).length > MAX_TEXT_LENGTH) {
      res.status(400).json({ error: `Text exceeds maximum allowed length (${MAX_TEXT_LENGTH} characters).` });
      return;
    }

    if (hasFile) {
      if ((fileBase64 as string).length > MAX_BASE64_LENGTH) {
        res.status(400).json({ error: 'Uploaded file exceeds the 10 MB server limit.' });
        return;
      }
      if (typeof mimeType !== 'string' || !ALLOWED_INLINE_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported file type. Upload PDF, PNG, JPG, WEBP, TXT, CSV, MD, or JSON.' });
        return;
      }
    }

    try {
      const contentParts: Array<Record<string, unknown>> = [];
      if (hasFile) {
        const cleanName = typeof fileName === 'string' ? fileName.slice(0, 160) : 'uploaded-document';
        contentParts.push({
          type: 'text',
          text: `Uploaded file: ${cleanName}\nTask: ${safeQuestion}`
        });
        contentParts.push({
          type: mimeType === 'application/pdf' ? 'document' : (mimeType as string).startsWith('image/') ? 'image' : 'text',
          ...(mimeType === 'application/pdf' || (mimeType as string).startsWith('image/')
            ? { data: fileBase64 as string, mime_type: mimeType as string }
            : { text: Buffer.from(fileBase64 as string, 'base64').toString('utf8').slice(0, MAX_TEXT_LENGTH) })
        });
      }
      if (hasText) {
        contentParts.push({
          type: 'text',
          text: `${hasFile ? 'Additional pasted notes:\n' : `Task: ${safeQuestion}\n\nDocument text:\n`}${(text as string).trim()}`
        });
      }

      const interaction = await ai.interactions.create({
        model: TEXT_MODEL,
        system_instruction: VERIFICATION_SYSTEM_INSTRUCTION,
        input: [{ type: 'user_input', content: contentParts as never }],
        store: false
      });

      res.json({
        model: TEXT_MODEL,
        analysis: extractInteractionText(interaction)
      });
    } catch (err) {
      res.status(getApiErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/verify/web-check', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Open the official portal links directly to verify.'
      });
      return;
    }

    const { query } = req.body as { query?: unknown };
    if (typeof query !== 'string' || !query.trim() || query.length > 800) {
      res.status(400).json({ error: 'Provide a search query between 1 and 800 characters.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: TEXT_MODEL,
        system_instruction: VERIFICATION_SYSTEM_INSTRUCTION,
        input: query.trim(),
        tools: [{ type: 'google_search' }],
        store: false
      });

      res.json({
        model: TEXT_MODEL,
        answer: extractInteractionText(interaction),
        sources: extractCitations(interaction)
      });
    } catch (err) {
      res.status(getApiErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/verify/maps-offices', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.'
      });
      return;
    }

    const { query, latitude, longitude } = req.body as {
      query?: unknown;
      latitude?: unknown;
      longitude?: unknown;
    };

    if (typeof query !== 'string' || !query.trim() || query.length > 500) {
      res.status(400).json({ error: 'Provide an office search query between 1 and 500 characters.' });
      return;
    }

    const mapsTool: { type: 'google_maps'; latitude?: number; longitude?: number } = {
      type: 'google_maps'
    };
    if (
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude) &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      mapsTool.latitude = latitude;
      mapsTool.longitude = longitude;
    }

    try {
      const interaction = await ai.interactions.create({
        model: TEXT_MODEL,
        input: query.trim(),
        tools: [mapsTool],
        store: false
      });

      res.json({
        model: TEXT_MODEL,
        answer: extractInteractionText(interaction),
        places: extractMapsPlaces(interaction)
      });
    } catch (err) {
      res.status(getApiErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Archon Forensic server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
