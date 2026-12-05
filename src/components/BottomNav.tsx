'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { ISearch, IFirmware, IHome, IReceiver, IHeart } from './icons';
import type { Dict, Locale } from '@/i18n';
export default function BottomNav({ locale, t }: { locale: Locale; t: Dict }) {
  const path = usePathname() || ''; const reduce = useReducedMotion();
  const items = [
    { slug: 'search', Icon: ISearch, label: t.nav_search }, { slug: 'firmware', Icon: IFirmware, label: t.nav_files },
    { slug: '', Icon: IHome, label: t.nav_home }, { slug: 'devices', Icon: IReceiver, label: t.nav_devices }, { slug: 'favorites', Icon: IHeart, label: t.nav_favorites },
  ];
  return (
    <><div className="fade" aria-hidden />
    <nav className="bar" aria-label="Main">
      {items.map(({ slug, Icon, label }) => {
        const href = `/${locale}${slug ? '/' + slug : ''}`;
        const active = slug === '' ? path === href : path.startsWith(href);
        const centre = slug === '';
        return (
          <motion.div key={slug || 'home'} className={centre ? 'slot centre' : 'slot'} whileTap={reduce ? undefined : { scale: 0.9 }} transition={{ type: 'spring', stiffness: 500, damping: 26 }}>
            <Link href={href} className={(active ? 'act ' : '') + (centre ? 'ctr' : '')} aria-label={label} aria-current={active ? 'page' : undefined}>
              {active && !centre && <motion.span layoutId="bar-pill" className="pillbg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Icon size={centre ? 24 : 21} filled={active} />
              {!centre && <span className="nl">{label}</span>}
            </Link>
          </motion.div>
        );
      })}
    </nav></>
  );
}
