'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sectionIcon, IMenu as Menu, IBell as Bell, IClose as X } from './icons';
import { SECTIONS, type Locale } from '@/i18n';
import type { Dict } from '@/i18n';

export default function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const [open, setOpen] = useState(false);
  const path = usePathname() || `/${locale}`;
  const other: Locale = locale === 'ar' ? 'en' : 'ar';
  const switchHref = path.replace(/^\/(ar|en)/, `/${other}`);
  const reduce = useReducedMotion();
  const fromX = locale === 'ar' ? 360 : -360;
  return (
    <>
      <header className="hdr">
        <button className="ib menu-btn" aria-label={t.menu} onClick={() => setOpen(true)}><Menu size={19} /></button>
        <div className="hello">{t.greeting}<span className="sub">{t.tagline}</span></div>
        <div className="grp">
          <Link className="ib txt" href={switchHref} hrefLang={other} prefetch={false} aria-label="Language">{t.language}</Link>
          <button className="ib" aria-label={t.notifications}><Bell size={18} /></button>
        </div>
      </header>
      <nav className="topnav" aria-label="Main">
        {SECTIONS.filter(([k]) => ['home', 'devices', 'firmware', 'channels', 'boot', 'tools', 'satellites', 'tutorials', 'troubleshooting'].includes(k)).map(([k, slug]) => {
          const href = `/${locale}${slug ? '/' + slug : ''}`;
          const cur = slug === '' ? path === href : path.startsWith(href);
          return <Link key={k} href={href} className={cur ? 'cur' : ''}>{cur && <motion.span layoutId="top-pill" className="tpill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="tl">{t.short[k as keyof typeof t.short]}</span></Link>;
        })}
        <button onClick={() => setOpen(true)}>{t.more}</button>
      </nav>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="drawer" role="dialog" aria-label={t.menu}
              initial={reduce ? false : { x: fromX }} animate={{ x: 0 }} exit={{ x: fromX }} transition={{ type: 'spring', stiffness: 420, damping: 38 }}>
              <h3>{t.brand}<button className="ib" aria-label={t.close} onClick={() => setOpen(false)}><X size={18} /></button></h3>
              {SECTIONS.map(([key, slug]) => {
                const Icon = sectionIcon[key];
                const href = `/${locale}${slug ? '/' + slug : ''}`;
                return <Link key={key} href={href} className={path === href ? 'cur' : ''} onClick={() => setOpen(false)}><Icon size={19} />{t.sections[key as keyof typeof t.sections]}</Link>;
              })}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
