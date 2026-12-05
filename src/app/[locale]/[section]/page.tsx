import { notFound } from 'next/navigation';
import { getDict, isLocale, SECTIONS } from '@/i18n';
export default async function Section({ params }: { params: Promise<{ locale: string; section: string }> }) {
  const { locale, section } = await params; if (!isLocale(locale)) notFound();
  const entry = SECTIONS.find((s) => s[1] === section); if (!entry) notFound();
  const t = getDict(locale);
  return (<><div className="sec" style={{ fontSize: 20 }}>{t.sections[entry[0] as keyof typeof t.sections]}</div>
    <div className="card empty"><b>{t.empty_generic}</b>{t.empty_generic_sub}</div></>);
}
