'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type { Dict, Locale } from '@/i18n';

type Row = { doc_kind: string; title_ar: string | null; title_en: string | null; device_ar?: string | null; device_en?: string | null; version?: string | null; file_name?: string | null; slug?: string | null };

export default function AssistantOrb({ locale, t }: { locale: Locale; t: Dict }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const id = setTimeout(() => input.current?.focus(), 120);
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(id); };
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRows(null); setBusy(false); return; }
    const ac = new AbortController(); setBusy(true);
    const id = setTimeout(() => {
      fetch('/api/search?limit=6&q=' + encodeURIComponent(term), { signal: ac.signal })
        .then((r) => r.json())
        .then((j) => { if (!ac.signal.aborted) setRows((j.results || []) as Row[]); })
        .catch(() => {})
        .finally(() => { if (!ac.signal.aborted) setBusy(false); });
    }, 220);
    return () => { clearTimeout(id); ac.abort(); };
  }, [q]);

  const title = (r: Row) => (locale === 'ar' ? r.title_ar || r.title_en : r.title_en || r.title_ar) || '';
  const device = (r: Row) => (locale === 'ar' ? r.device_ar || r.device_en : r.device_en || r.device_ar) || '';
  const href = (r: Row) => (r.doc_kind === 'receiver' && r.slug ? `/${locale}/devices/${r.slug}` : `/${locale}/search?q=${encodeURIComponent(title(r))}`);

  return (
    <>
      <button className={open ? 'orb orb-hidden' : 'orb'} onClick={() => setOpen((v) => !v)} aria-label={t.assistant_open} aria-expanded={open}>
        {reduce
          ? <img src="/mascot/orb-still.png" alt="" width={60} height={60} />
          : <video src="/mascot/orb.webm" poster="/mascot/orb-still.png" autoPlay loop muted playsInline preload="metadata" aria-hidden />}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="asst-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.section
              className="asst" role="dialog" aria-modal="true" aria-label={t.assistant_title}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            >
              <header className="asst-h">
                <img className="asst-av" src="/mascot/orb-still.png" alt="" width={34} height={34} />
                <div><b>{t.assistant_title}</b><span>{t.assistant_hint}</span></div>
                <button className="asst-x" onClick={() => setOpen(false)} aria-label={t.close}>✕</button>
              </header>
              <p className="asst-intro">{t.assistant_intro}</p>
              <input ref={input} className="asst-in" value={q} onChange={(e) => setQ(e.target.value.slice(0, 120))} placeholder={t.assistant_ph} aria-label={t.assistant_ph} />
              <div className="asst-res">
                {busy && <div className="asst-m">{t.loading}</div>}
                {!busy && rows && rows.length === 0 && <div className="asst-m">{t.assistant_empty}</div>}
                {!busy && rows && rows.map((r, i) => (
                  <Link key={i} className="arow" href={href(r)} onClick={() => setOpen(false)}>
                    <b>{title(r)}</b>
                    <span>{device(r)}{r.version ? ` · ${t.version} ${r.version}` : ''}{r.file_name ? ` · ${r.file_name}` : ''}</span>
                  </Link>
                ))}
              </div>
              <p className="asst-note">{t.assistant_note}</p>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
