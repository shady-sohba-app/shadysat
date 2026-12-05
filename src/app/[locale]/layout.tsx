import { notFound } from 'next/navigation';
import { IBM_Plex_Sans_Arabic as Cairo } from 'next/font/google';
import { getDict, isLocale, dirOf, locales } from '@/i18n';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import AssistantOrb from '@/components/AssistantOrb';
const cairo = Cairo({ subsets: ['arabic', 'latin'], weight: ['300', '400', '500', '600'], variable: '--font', display: 'swap' });
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale); return { title: `${t.brand} | ${t.tagline}`, description: t.tagline };
}
export default async function L({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  return (
    <html lang={locale} dir={dirOf(locale)} className={cairo.variable}>
      <body><div className="shell"><Header locale={locale} t={t} />{children}</div><BottomNav locale={locale} t={t} /><AssistantOrb locale={locale} t={t} /></body>
    </html>
  );
}
