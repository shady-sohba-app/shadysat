'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, FileDown, Home, Radio, Heart } from 'lucide-react';
import type { Dict, Locale } from '@/i18n';
export default function BottomNav({ locale, t }: { locale: Locale; t: Dict }) {
  const path = usePathname() || '';
  const items = [
    { slug: 'search', Icon: Search, label: t.nav_search }, { slug: 'firmware', Icon: FileDown, label: t.nav_files },
    { slug: '', Icon: Home, label: t.nav_home }, { slug: 'devices', Icon: Radio, label: t.nav_devices }, { slug: 'favorites', Icon: Heart, label: t.nav_favorites },
  ];
  return (
    <><div className="fade" aria-hidden />
    <nav className="bar" aria-label="Main">
      {items.map(({ slug, Icon, label }) => {
        const href = `/${locale}${slug ? '/' + slug : ''}`;
        const active = slug === '' ? path === href : path.startsWith(href);
        return <Link key={slug} href={href} className={active ? 'act' : ''} aria-label={label} aria-current={active ? 'page' : undefined}><Icon size={slug === '' ? 24 : 22} strokeWidth={1.9} /></Link>;
      })}
    </nav></>
  );
}
