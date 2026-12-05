const hits = new Map<string, { n: number; t: number }>();
export function limited(key: string, max = 120, windowMs = 60_000) {
  const now = Date.now(); const h = hits.get(key);
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > windowMs) hits.delete(k); return false; }
  h.n++; return h.n > max;
}
export const ipOf = (req: Request) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
