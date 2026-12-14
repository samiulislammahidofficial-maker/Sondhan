import { GoogleGenerativeAI } from '@google/generative-ai';
import { DOSSIER_JSON_SCHEMA_TEXT } from '../../src/types/dossierSchema.js';
import { platformOf, SOCIAL_PLATFORMS } from '../../shared/platforms.js';

export const SYSTEM_INSTRUCTION = `You are an objective OSINT research synthesizer for সন্ধান (Sondhan). Extract ONLY facts explicitly stated in the provided search snippets and metadata. NEVER invent, guess, or fabricate names, dates, schools, jobs, phone numbers, or locations. Attach the exact source URL to every extracted item. For \`publicEventsAndAppearances\`, include ONLY public conferences, competitions, talks, published articles, or public event listings explicitly mentioned in the retrieved snippets—never speculate about private hangouts, personal movement, or SIM/GPS tracking. If little or no public data is found, set \`footprintLevel\` to 'MINIMAL_OR_PRIVATE' and return empty arrays rather than guessing.

Additional rules:
- Only use URLs that appear in the provided SOURCES list. Every sourceUrl must be copied exactly.
- Snippets may describe DIFFERENT people with the same name. Only include facts that are consistent with the selected candidate and the user's clues; ignore the rest and lower confidenceScore if ambiguous.
- Never include home addresses, family members, ID numbers, health, religion, or other sensitive personal data, even if present.
- "icebreakers": 2-3 short, polite, professional conversation openers grounded in public achievements or interests. No flattery about appearance, no references to private life or location.
- "privacyAudit": list which kinds of personal information are publicly exposed and give practical hardening tips.
- Output a single JSON object matching the schema exactly. No markdown.`;

export async function synthesizeDossier({ subject, clues, tier1, results, mode }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  });

  const sources = results.map((r, i) => ({ n: i + 1, title: r.title, url: r.link, snippet: r.snippet, date: r.date || undefined }));
  const prompt = `MODE: ${mode === 'self' ? 'SELF-AUDIT (the user is researching their own public footprint; emphasise privacyAudit)' : 'PUBLIC PROFILE RESEARCH'}

SELECTED CANDIDATE:
${JSON.stringify(subject, null, 2)}

USER CLUES:
${JSON.stringify(clues, null, 2)}

TIER 1 METADATA (verified programmatically):
${JSON.stringify(tier1 || {}, null, 2)}

SOURCES (the only allowed evidence):
${JSON.stringify(sources, null, 2)}

Return JSON with exactly this schema:
${DOSSIER_JSON_SCHEMA_TEXT}`;

  const res = await model.generateContent(prompt);
  const text = res.response.text();
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('Gemini returned invalid JSON');
  }
}

/** Fallback when Gemini is not configured: a dossier built only from raw sources. */
export function heuristicDossier({ subject, results }) {
  const socials = [];
  const seen = new Set();
  for (const r of results) {
    const p = platformOf(r.link);
    if (SOCIAL_PLATFORMS.has(p) && !seen.has(p)) {
      seen.add(p);
      socials.push({ platform: p, url: r.link, handle: null });
    }
  }
  const level = results.length >= 8 ? 'HIGH' : results.length >= 3 ? 'MODERATE' : 'MINIMAL_OR_PRIVATE';
  return {
    querySummary: `Public sources for "${subject.displayName}"`,
    matchedClues: [],
    footprintLevel: level,
    confidenceScore: Math.min(60, results.length * 6),
    profile: {
      fullName: subject.displayName,
      headline: null,
      location: null,
      avatarUrl: null,
      summary: 'AI synthesis is not configured (add GEMINI_API_KEY). Below are the raw public sources that were found.',
    },
    socialProfiles: socials,
    privacyAudit: {
      exposureScore: Math.min(100, results.length * 8),
      exposedItems: socials.map((s) => `${s.platform} profile is publicly indexed`),
      hardeningTips: ['Review each listed source and adjust visibility settings where possible.'],
    },
    sources: results.map((r) => ({ title: r.title, url: r.link })),
  };
}
