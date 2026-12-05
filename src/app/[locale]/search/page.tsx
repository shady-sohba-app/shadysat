import { notFound } from 'next/navigation';
import { getDict, isLocale } from '@/i18n';
import SearchClient from '@/components/SearchClient';
export const dynamic = 'force-dynamic';
export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const sp = await searchParams; const init: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === 'string') init[k] = v;
  return <SearchClient locale={locale} t={getDict(locale)} init={init} />;
}
