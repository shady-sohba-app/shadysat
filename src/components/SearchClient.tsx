'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SlidersHorizontal, ShieldCheck, ShieldQuestion, ShieldAlert } from 'lucide-react';
import { ISearch as SearchIcon, IClose as X, IDownload as Download, IClock as Clock, ITrend as TrendingUp } from './icons';
import type { Dict, Locale } from '@/i18n';
import type { Row, SearchResult } from '@/lib/search/engine.mjs';
import { normalize, tokenize, arabicInsensitiveRegex } from '@/lib/search/normalize.mjs';

type Filters = { manufacturer?: string; chipset?: string; deviceType?: string; ext?: string; version?: string; from?: string; to?: string; minSize?: string; maxSize?: string; compat?: string; downloadable?: string };
type Opts = { manufacturers: { id: number; name_ar: string | null; name_en: string }[]; chipsets: { id: number; name: string }[]; deviceTypes: string[]; extensions: string[]; totalDocs: number };
const FKEYS: (keyof Filters)[] = ['manufacturer', 'chipset', 'deviceType', 'ext', 'version', 'from', 'to', 'minSize', 'maxSize', 'compat', 'downloadable'];
const PAGE = 20;

function Mark({ text, re }: { text: string; re: RegExp | null }) {
  if (!re || !text) return <>{text}</>;
  const parts = text.split(re);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}</>;
}
const fmtDate = (iso: string, loc: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat(loc === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
};
const fmtSize = (n: number | string | null, t: Dict, loc: string) => {
  if (n == null) return null; const b = Number(n); const f = new Intl.NumberFormat(loc === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { maximumFractionDigits: 1 });
  return b >= 1048576 ? `${f.format(b / 1048576)} ${t.mb}` : `${f.format(Math.max(b / 1024, 0.1))} ${t.kb}`;
};
// Detail routes land in phase 3. Until then cards carry no link, so nothing 404s.
const DETAILS_READY = false;
function hrefFor(r: Row, loc: string): string | null {
  if (!DETAILS_READY) return null;
  const b = `/${loc}`;
  switch (r.doc_kind) {
    case 'receiver': return r.slug ? `${b}/devices/${r.slug}` : null;
    case 'firmware': case 'channelfile': case 'boot': case 'dump': case 'recovery': case 'tool': return `${b}/files/${r.doc_kind}/${r.entity_id}`;
    case 'tutorial': return r.slug ? `${b}/tutorials/${r.slug}` : null;
    case 'troubleshooting': return r.slug ? `${b}/troubleshooting/${r.slug}` : null;
    case 'satellite': return r.slug ? `${b}/satellites/${r.slug}` : null;
    default: return null;
  }
}

export default function SearchClient({ locale, t, init }: { locale: Locale; t: Dict; init: Record<string, string> }) {
  const reduce = useReducedMotion();
  const [q, setQ] = useState(init.q || '');
  const [kind, setKind] = useState(init.kind || '');
  const [sort, setSort] = useState(init.sort || 'relevance');
  const [filters, setFilters] = useState<Filters>(() => Object.fromEntries(FKEYS.filter((k) => init[k]).map((k) => [k, init[k]])) as Filters);
  const [draft, setDraft] = useState<Filters>(filters);
  const [data, setData] = useState<SearchResult | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const [focus, setFocus] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [opts, setOpts] = useState<Opts | null>(null);
  const [sugg, setSugg] = useState<{ title: string; q: string }[]>([]);
  const [popular, setPopular] = useState<{ q: string }[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const abort = useRef<AbortController | null>(null);
  const reqId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = useMemo(() => !!(q.trim() || kind || Object.keys(filters).length), [q, kind, filters]);

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem('sh') || '[]')); } catch {} fetch('/api/search/filters').then((r) => r.json()).then(setOpts).catch(() => {}); fetch('/api/search/suggest').then((r) => r.json()).then((j) => setPopular(j.popular || [])).catch(() => {}); }, []);

  const params = useCallback((offset: number, log: boolean) => {
    const sp = new URLSearchParams(); if (q.trim()) sp.set('q', q.trim()); if (kind) sp.set('kind', kind); if (sort !== 'relevance') sp.set('sort', sort);
    for (const k of FKEYS) if (filters[k]) sp.set(k, filters[k]!);
    const url = sp.toString(); sp.set('limit', String(PAGE)); if (offset) sp.set('offset', String(offset));
    if (log) { sp.set('log', '1'); let v = localStorage.getItem('vid'); if (!v) { v = Math.random().toString(36).slice(2); localStorage.setItem('vid', v); } sp.set('vid', v); }
    return { api: sp.toString(), url };
  }, [q, kind, sort, filters]);

  const run = useCallback(async (offset = 0, log = false) => {
    if (!active) { setData(null); setRows([]); return; }
    abort.current?.abort(); const ac = new AbortController(); abort.current = ac; const id = ++reqId.current;
    offset ? setMore(true) : setLoading(true); setError(false);
    try {
      const { api } = params(offset, log); const res = await fetch('/api/search?' + api, { signal: ac.signal }); if (!res.ok) throw new Error(String(res.status));
      const j: SearchResult = await res.json(); if (id !== reqId.current) return;
      setData(j); setRows((p) => (offset ? [...p, ...j.results] : j.results));
    } catch (e) { if ((e as Error).name !== 'AbortError' && id === reqId.current) setError(true); }
    finally { if (id === reqId.current) { setLoading(false); setMore(false); } }
  }, [active, params]);

  // instant search: debounce typing, keep URL in sync so back/refresh restores state
  useEffect(() => {
    const { url } = params(0, false); window.history.replaceState(null, '', url ? `?${url}` : window.location.pathname);
    const h = setTimeout(() => run(0, false), q ? 200 : 0); return () => clearTimeout(h);
  }, [q, kind, sort, filters]); // eslint-disable-line react-hooks/exhaustive-deps
  // log + remember a search only once the user pauses
  useEffect(() => {
    if (q.trim().length < 2 || !data || loading) return;
    const h = setTimeout(() => { run(0, true); const nq = q.trim(); setHistory((p) => { const n = [nq, ...p.filter((x) => normalize(x) !== normalize(nq))].slice(0, 8); try { localStorage.setItem('sh', JSON.stringify(n)); } catch {} return n; }); }, 1200);
    return () => clearTimeout(h);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  // autocomplete
  useEffect(() => {
    if (!focus || !q.trim()) { setSugg([]); return; }
    const ac = new AbortController(); const h = setTimeout(() => {
      fetch('/api/search/suggest?q=' + encodeURIComponent(q), { signal: ac.signal }).then((r) => r.json()).then((j) => setSugg((j.suggestions || []).map((s: { title_ar: string | null; title_en: string | null }) => ({ title: (locale === 'ar' ? s.title_ar || s.title_en : s.title_en || s.title_ar) || '', q: (s.title_en || s.title_ar) || '' })))).catch(() => {});
    }, 120); return () => { clearTimeout(h); ac.abort(); };
  }, [q, focus, locale]);

  const re = useMemo(() => arabicInsensitiveRegex([...new Set([...(data?.tokens || tokenize(q)), ...tokenize(q)])]), [data, q]);
  const fcount = Object.keys(filters).length;
  const pick = (s: string) => { setQ(s); setFocus(false); inputRef.current?.blur(); };
  const kinds = data ? Object.entries(data.facets) : [];
  const totalAll = kinds.reduce((a, [, n]) => a + n, 0);
  const noData = opts && opts.totalDocs === 0;
  const fade = reduce ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.16 } };

  return (
    <div className="sx">
      <div className="sec" style={{ fontSize: 20, marginTop: 4 }}>{t.s_title}</div>
      <div className="sbox card">
        <SearchIcon size={19} className="sico" />
        <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Enter') { setFocus(false); inputRef.current?.blur(); run(0, true); } }}
          placeholder={t.search_placeholder} aria-label={t.search_label} enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} dir="auto" />
        {q && <button className="sclr" aria-label={t.s_clear} onClick={() => { setQ(''); inputRef.current?.focus(); }}><X size={16} /></button>}
        <button className={'sflt' + (fcount ? ' on' : '')} aria-label={t.s_filters} onClick={() => { setDraft(filters); setSheet(true); }}><SlidersHorizontal size={17} />{fcount > 0 && <b>{fcount}</b>}</button>
        <AnimatePresence>
          {focus && (
            <motion.div className="spanel" {...fade}>
              {q.trim() ? (sugg.length ? (<><div className="slab">{t.s_suggestions}</div>{sugg.map((s, i) => <button key={i} className="sitem" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s.q)}><SearchIcon size={15} /><span><Mark text={s.title} re={re} /></span></button>)}</>) : null) : (
                <>
                  {history.length > 0 && <><div className="slab">{t.s_recent}<button onMouseDown={(e) => e.preventDefault()} onClick={() => { setHistory([]); localStorage.removeItem('sh'); }}>{t.s_clear_history}</button></div>{history.map((h) => <button key={h} className="sitem" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)}><Clock size={15} /><span>{h}</span></button>)}</>}
                  {popular.length > 0 && <><div className="slab">{t.s_popular}</div>{popular.map((p) => <button key={p.q} className="sitem" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p.q)}><TrendingUp size={15} /><span>{p.q}</span></button>)}</>}
                  {!history.length && !popular.length && <div className="slab" style={{ textTransform: 'none' }}>{t.s_start}</div>}
                </>)}
            </motion.div>)}
        </AnimatePresence>
      </div>

      {data && kinds.length > 0 && (
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={!kind} className={!kind ? 'on' : ''} onClick={() => setKind('')}>{t.s_all}<b>{totalAll}</b></button>
          {kinds.map(([k, n]) => <button role="tab" aria-selected={kind === k} key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(kind === k ? '' : k)}>{t.kind[k as keyof typeof t.kind] ?? k}<b>{n}</b></button>)}
        </div>)}

      {active && (
        <div className="rbar">
          <span>{loading && !rows.length ? t.s_loading : data ? `${new Intl.NumberFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en').format(data.total ?? 0)} ${t.s_results}` : ''}</span>
          <label>{t.s_sort}
            <select value={sort} onChange={(e) => setSort(e.target.value)}>{['relevance', 'newest', 'oldest', 'size_desc', 'size_asc', 'name'].map((s) => <option key={s} value={s}>{t[('sort_' + s) as keyof Dict] as string}</option>)}</select></label>
        </div>)}

      <div className="rlist" aria-live="polite">
        {loading && !rows.length && [0, 1, 2, 3].map((i) => <div key={i} className="card sk"><i /><i /><i /></div>)}
        {error && <div className="card empty"><b>{t.s_error}</b><button className="btn" style={{ marginTop: 12 }} onClick={() => run(0)}>{t.s_retry}</button></div>}
        {!error && !loading && !active && <div className="card empty"><b>{noData ? t.s_no_data : t.s_start}</b>{noData ? t.s_no_data_sub : t.s_start_sub}</div>}
        {!error && !loading && active && data && rows.length === 0 && <div className="card empty"><b>{noData ? t.s_no_data : t.s_no_match}</b>{noData ? t.s_no_data_sub : t.s_no_match_sub}</div>}
        {rows.map((r, i) => {
          const title = (locale === 'ar' ? r.title_ar || r.title_en : r.title_en || r.title_ar) || ''; const href = hrefFor(r, locale);
          const ck = r.compat_status || 'none'; const Ci = ck === 'confirmed' ? ShieldCheck : ck === 'none' || ck === 'unverified' ? ShieldQuestion : ShieldAlert;
          const sz = fmtSize(r.size_bytes, t, locale);
          const showCompat = ['firmware', 'channelfile', 'boot', 'dump', 'recovery', 'tool'].includes(r.doc_kind);
          const devName = r.doc_kind === 'receiver' ? null : (locale === 'ar' ? r.device_ar || r.device_en : r.device_en || r.device_ar);
          return (
            <motion.article key={r.entity_type + r.entity_id} className={'card rc' + (r.image_path ? ' withimg' : '')} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : Math.min(i, 8) * 0.03, duration: 0.2 }}>
              {r.image_path && <div className="rthumb"><img src={r.image_path} alt={title} loading="lazy" decoding="async" /></div>}
              <div className="rcbody">
              <div className="rt"><span className={'kb k-' + r.doc_kind}>{t.kind[r.doc_kind as keyof typeof t.kind] ?? r.doc_kind}</span>{r.version && r.version !== title && <span className="ver">{t.version} {r.version}</span>}</div>
              <h3><Mark text={title} re={re} /></h3>
              {devName && <div className="rdev">{devName}</div>}
              {r.summary && <p><Mark text={r.summary.slice(0, 160)} re={re} /></p>}
              <div className="meta">
                {r.published_at && <span>{t.date}: {fmtDate(r.published_at, locale)}</span>}
                {sz && <span>{t.size}: {sz}</span>}{r.ext && <span dir="ltr">.{r.ext}</span>}
                {showCompat && <span className={'cp c-' + ck}><Ci size={13} />{t.compat[ck as keyof typeof t.compat]}</span>}
              </div>
              {r.file_name && r.file_name !== title && <div className="fname" dir="ltr" title={r.file_name}>{r.file_name}</div>}
              <div className="acts">{href && <Link className="btn ghost" href={href}>{t.details}</Link>}{r.downloadable && r.stored_file_id && <a className="btn" href={`/api/download/${r.stored_file_id}`}><Download size={14} />{t.download}</a>}</div>
              </div>
            </motion.article>);
        })}
        {data && rows.length < (data.total ?? 0) && <button className="btn more" disabled={more} onClick={() => run(rows.length)}>{more ? t.s_loading : t.view_all}</button>}
      </div>

      <AnimatePresence>
        {sheet && (<>
          <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
          <motion.div className="fsheet" role="dialog" aria-label={t.s_filters} initial={reduce ? false : { y: 420 }} animate={{ y: 0 }} exit={{ y: 420 }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}>
            <h3>{t.s_filters}<button className="ib" aria-label={t.close} onClick={() => setSheet(false)}><X size={18} /></button></h3>
            <div className="fgrid">
              <label>{t.f_manufacturer}<select value={draft.manufacturer || ''} onChange={(e) => setDraft({ ...draft, manufacturer: e.target.value || undefined })}><option value="">{t.f_any}</option>{opts?.manufacturers.map((m) => <option key={m.id} value={m.id}>{(locale === 'ar' && m.name_ar) || m.name_en}</option>)}</select></label>
              <label>{t.f_chipset}<select value={draft.chipset || ''} onChange={(e) => setDraft({ ...draft, chipset: e.target.value || undefined })}><option value="">{t.f_any}</option>{opts?.chipsets.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
              <label>{t.f_type}<select value={draft.deviceType || ''} onChange={(e) => setDraft({ ...draft, deviceType: e.target.value || undefined })}><option value="">{t.f_any}</option>{opts?.deviceTypes.map((m) => <option key={m} value={m}>{t.dtype[m as keyof typeof t.dtype] ?? m}</option>)}</select></label>
              <label>{t.f_ext}<select value={draft.ext || ''} onChange={(e) => setDraft({ ...draft, ext: e.target.value || undefined })}><option value="">{t.f_any}</option>{opts?.extensions.map((m) => <option key={m} value={m}>.{m}</option>)}</select></label>
              <label>{t.f_version}<input value={draft.version || ''} dir="ltr" onChange={(e) => setDraft({ ...draft, version: e.target.value || undefined })} /></label>
              <label>{t.f_compat}<select value={draft.compat || ''} onChange={(e) => setDraft({ ...draft, compat: e.target.value || undefined })}><option value="">{t.f_any}</option>{Object.entries(t.compat).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label>{t.f_from}<input type="date" value={draft.from || ''} onChange={(e) => setDraft({ ...draft, from: e.target.value || undefined })} /></label>
              <label>{t.f_to}<input type="date" value={draft.to || ''} onChange={(e) => setDraft({ ...draft, to: e.target.value || undefined })} /></label>
              <label>{t.f_minsize}<input type="number" min="0" step="any" value={draft.minSize || ''} onChange={(e) => setDraft({ ...draft, minSize: e.target.value || undefined })} /></label>
              <label>{t.f_maxsize}<input type="number" min="0" step="any" value={draft.maxSize || ''} onChange={(e) => setDraft({ ...draft, maxSize: e.target.value || undefined })} /></label>
              <label className="chk"><input type="checkbox" checked={draft.downloadable === '1'} onChange={(e) => setDraft({ ...draft, downloadable: e.target.checked ? '1' : undefined })} />{t.f_dl}</label>
            </div>
            <div className="facts"><button className="btn ghost" onClick={() => { setDraft({}); setFilters({}); setSheet(false); }}>{t.f_reset}</button><button className="btn" onClick={() => { setFilters(Object.fromEntries(Object.entries(draft).filter(([, v]) => v)) as Filters); setSheet(false); }}>{t.f_apply}</button></div>
          </motion.div></>)}
      </AnimatePresence>
    </div>
  );
}
