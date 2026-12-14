import { withTimeout } from './http.js';

/** Runs one Google search via Serper.dev. Returns [{title, link, snippet, position}] */
export async function serperSearch(q, { num = 10 } = {}) {
  const key = process.env.SERPER_API_KEY;
  if (!key) throw new Error('SERPER_API_KEY missing');
  const r = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, num, gl: 'bd', hl: 'en' }),
    signal: withTimeout(8000),
  });
  if (!r.ok) throw new Error(`Serper error ${r.status}`);
  const data = await r.json();
  return (data.organic || []).map((o, i) => ({
    title: o.title || '',
    link: o.link,
    snippet: o.snippet || '',
    date: o.date || null,
    position: o.position ?? i + 1,
  }));
}

/** Runs several queries in parallel; failed queries return []. */
export async function serperMulti(queries) {
  const results = await Promise.all(
    queries.map((q) =>
      serperSearch(q).catch((e) => {
        console.warn('Serper query failed:', q, e.message);
        return [];
      }),
    ),
  );
  return results;
}
