import { normalize, tokenize, squash } from './normalize.mjs';
import { reindexAll } from './indexer.mjs';
import { KIND_BY_WORD, STOP_WORDS } from './lexicon.mjs';
export { reindexAll };

// ---- aliases: symmetric groups, cached briefly ----
let cache = { at: 0, map: new Map(), db: null };
async function aliasMap(db) {
  if (cache.db === db && Date.now() - cache.at < 30000) return cache.map;
  const { rows } = await db.query('SELECT term, alias FROM search_aliases');
  const adj = new Map();
  const add = (a, b) => { if (!a || !b || a === b) return; if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const r of rows) { const t = normalize(r.term), a = normalize(r.alias); add(t, a); add(a, t); }
  // transitive closure within a group
  const map = new Map();
  for (const k of adj.keys()) { const seen = new Set([k]); const st = [k]; while (st.length) { for (const n of adj.get(st.pop()) || []) if (!seen.has(n)) { seen.add(n); st.push(n); } } seen.delete(k); map.set(k, [...seen]); }
  cache = { at: Date.now(), map, db };
  return map;
}
export function clearAliasCache() { cache.at = 0; }

// Splits the query into content tokens (alternatives with aliases) and kind words (steer ranking or pick the kind).
export async function expand(db, q) {
  const all = tokenize(q); const map = await aliasMap(db); const phrase = normalize(q);
  const kinds = new Set(); const toks = [];
  for (const t of all) { if (KIND_BY_WORD.has(t)) KIND_BY_WORD.get(t).forEach((k) => kinds.add(k)); else if (!STOP_WORDS.has(t)) toks.push(t); }
  const cphrase = toks.join(' ');
  const whole = map.get(cphrase);
  const groups = whole && toks.length > 1 ? [[cphrase, ...whole]] : toks.map((t) => [...new Set([t, ...(map.get(t) || [])])]);
  return { toks, groups, phrase: cphrase, kinds: [...kinds], empty: all.length === 0 };
}

const SORTS = {
  relevance: 'score DESC, published_at DESC NULLS LAST, title_norm',
  newest: 'published_at DESC NULLS LAST, score DESC', oldest: 'published_at ASC NULLS LAST, score DESC',
  size_desc: 'size_bytes DESC NULLS LAST, score DESC', size_asc: 'size_bytes ASC NULLS LAST, score DESC', name: 'title_norm ASC',
};
const COMPAT = ['confirmed', 'reported_working', 'unverified', 'reported_failing', 'incompatible', 'none'];

export function buildFilters(p, args) {
  const w = []; const push = (v) => { args.push(v); return `$${args.length}`; };
  const arr = (x) => (x == null || x === '' ? [] : Array.isArray(x) ? x : String(x).split(',')).filter(Boolean);
  if (arr(p.kind).length) w.push(`d.doc_kind = ANY(${push(arr(p.kind))})`);
  if (p.manufacturer) w.push(`d.manufacturer_id = ${push(Number(p.manufacturer))}`);
  if (p.chipset) w.push(`d.chipset_id = ${push(Number(p.chipset))}`);
  if (p.receiver) w.push(`d.receiver_id = ${push(Number(p.receiver))}`);
  if (p.deviceType) w.push(`d.device_type = ${push(String(p.deviceType))}`);
  if (p.ext) w.push(`d.ext = ${push(String(p.ext).replace(/^\./, '').toLowerCase())}`);
  if (p.version) w.push(`d.version ILIKE ${push('%' + String(p.version).replace(/[%_\\]/g, '\\$&') + '%')}`);
  if (p.from) w.push(`d.published_at >= ${push(p.from)}`);
  if (p.to) w.push(`d.published_at <= ${push(p.to)}`);
  if (p.minSize) w.push(`d.size_bytes >= ${push(Number(p.minSize))}`);
  if (p.maxSize) w.push(`d.size_bytes <= ${push(Number(p.maxSize))}`);
  if (p.compat && COMPAT.includes(p.compat)) w.push(p.compat === 'none' ? 'd.compat_status IS NULL' : `d.compat_status = ${push(p.compat)}`);
  if (p.downloadable === true || p.downloadable === '1' || p.downloadable === 'true') w.push('d.downloadable');
  return w;
}

export async function search(db, p = {}) {
  const limit = Math.min(Math.max(parseInt(p.limit) || 20, 1), 50); const offset = Math.max(parseInt(p.offset) || 0, 0);
  const sort = SORTS[p.sort] ? p.sort : 'relevance';
  const { toks, groups, phrase, kinds } = await expand(db, p.q || '');
  const args = []; const push = (v) => { args.push(v); return `$${args.length}`; };
  const filters = buildFilters(p, args);
  if (!toks.length && kinds.length && !p.kind) filters.push(`d.doc_kind = ANY(${push(kinds)})`);
  let match = 'TRUE', score = '0::float';
  if (toks.length) {
    const g = push(JSON.stringify(groups)); const qn = push(phrase); const qs = push(squash(phrase));
    match = `NOT EXISTS (SELECT 1 FROM jsonb_array_elements(${g}::jsonb) grp WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(grp) alt WHERE d.search_text LIKE '%' || alt || '%'
        OR (word_similarity(alt, d.search_text) >= (CASE WHEN length(alt) >= 5 THEN 0.5 WHEN length(alt) = 4 THEN 0.6 ELSE 2 END))))`;
    const one = (c) => `(CASE WHEN ${c} = ${qn} THEN 4 WHEN ${c} LIKE ${qn} || '%' THEN 3 WHEN ${c} LIKE '%' || ${qn} || '%' THEN 2 WHEN replace(${c},' ','') LIKE '%' || ${qs} || '%' THEN 1.8 ELSE 0 END)`;
    score = `(GREATEST(${one('d.title_en_norm')}, ${one('d.title_ar_norm')})
      + GREATEST(word_similarity(${qn}, d.title_en_norm), word_similarity(${qn}, d.title_ar_norm)) + 0.5 * word_similarity(${qn}, d.search_text) + (CASE WHEN d.downloadable THEN 0.15 ELSE 0 END)${kinds.length ? ` + (CASE WHEN d.doc_kind = ANY(${push(kinds)}) THEN 1.5 ELSE 0 END)` : ''})::float`;
  }
  const where = [match, ...filters].join(' AND ');
  const sql = `SELECT d.entity_type, d.entity_id, d.doc_kind, d.title_ar, d.title_en, d.version, d.summary, to_char(d.published_at,'YYYY-MM-DD') AS published_at, d.size_bytes, d.ext, d.compat_status, d.downloadable, d.slug, d.stored_file_id, d.receiver_id,
      d.image_path, d.file_name, d.device_ar, d.device_en,
      ${score} AS score, d.title_norm, count(*) OVER ()::int AS total FROM search_documents d WHERE ${where} ORDER BY ${SORTS[sort].replace(/\b(score|published_at|title_norm|size_bytes)\b/g, (m) => (m === 'score' ? 'score' : 'd.' + m))} LIMIT ${limit} OFFSET ${offset}`;
  const { rows } = await db.query(sql, args);
  // facets: counts per kind with the same match + non-kind filters
  const fargs = []; const fp = { ...p, kind: undefined };
  const ffilters = buildFilters(fp, fargs);
  let fmatch = 'TRUE';
  if (toks.length) { fargs.push(JSON.stringify(groups)); fmatch = `NOT EXISTS (SELECT 1 FROM jsonb_array_elements($${fargs.length}::jsonb) grp WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(grp) alt WHERE d.search_text LIKE '%' || alt || '%' OR (word_similarity(alt, d.search_text) >= (CASE WHEN length(alt) >= 5 THEN 0.5 WHEN length(alt) = 4 THEN 0.6 ELSE 2 END))))`; }
  if (!toks.length && kinds.length) { fargs.push(kinds); ffilters.push(`d.doc_kind = ANY($${fargs.length})`); }
  const fac = await db.query(`SELECT d.doc_kind, count(*)::int AS n FROM search_documents d WHERE ${[fmatch, ...ffilters].join(' AND ')} GROUP BY 1 ORDER BY 2 DESC`, fargs);
  return { q: p.q || '', total: rows[0]?.total ?? (offset ? undefined : 0), sort, limit, offset, tokens: [...new Set(groups.flat().flatMap((x) => x.split(' ')))], kinds, facets: Object.fromEntries(fac.rows.map((r) => [r.doc_kind, r.n])),
    results: rows.map(({ total, title_norm, ...r }) => ({ ...r, score: Number(r.score.toFixed(3)) })) };
}

export async function suggest(db, q, limit = 6) {
  const s = await search(db, { q, limit: limit * 4 });
  const seen = new Set(); const out = [];
  for (const r of s.results) { const k = normalize(r.title_ar) + '|' + normalize(r.title_en); if (seen.has(k)) continue; seen.add(k); out.push({ kind: r.doc_kind, id: r.entity_id, title_ar: r.title_ar, title_en: r.title_en, entity_type: r.entity_type, slug: r.slug }); if (out.length >= limit) break; }
  return out;
}
export async function popular(db, limit = 8) {
  const { rows } = await db.query(`SELECT normalized_query AS q, count(*)::int AS n FROM search_logs WHERE result_count > 0 AND created_at > now() - interval '30 days' AND length(normalized_query) >= 2 GROUP BY 1 ORDER BY 2 DESC, max(created_at) DESC LIMIT $1`, [limit]);
  return rows;
}
export async function logSearch(db, { q, visitorId, resultCount, filters }) {
  const n = normalize(q); if (n.length < 2) return;
  await db.query('INSERT INTO search_logs(visitor_id, query, normalized_query, result_count, filters) VALUES($1,$2,$3,$4,$5)', [visitorId ?? null, String(q).slice(0, 200), n.slice(0, 200), resultCount, JSON.stringify(filters ?? {})]);
}
