import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDict, isLocale } from '@/i18n';
import { getDevice } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
const nf = (l: string) => new Intl.NumberFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en');
const df = (iso: string, l: string) => { const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); };
const sz = (n: number | null, l: string) => { if (n == null) return null; const b = Number(n); const f = nf(l);
  return b >= 1048576 ? `${f.format(Math.round(b / 104857.6) / 10)} ${l === 'ar' ? 'م.ب' : 'MB'}` : `${f.format(Math.max(Math.round(b / 102.4) / 10, 0.1))} ${l === 'ar' ? 'ك.ب' : 'KB'}`; };

export default async function Device({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; if (!isLocale(locale)) notFound();
  const d = await getDevice(locale, slug); if (!d) notFound();
  const t = getDict(locale); const f = nf(locale);
  const SPEC_LABELS: Record<string, string> = {
    sku: locale === 'ar' ? 'كود الجهاز' : 'Model code', board: locale === 'ar' ? 'البوردة' : 'Board',
    flash: locale === 'ar' ? 'الفلاشة' : 'Flash', tuner: locale === 'ar' ? 'التيونر' : 'Tuner',
    cpu: locale === 'ar' ? 'المعالج' : 'CPU', ram: 'RAM', wifi: 'Wi-Fi',
  };
  const specs = Object.entries(d.specs ?? {})
    .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
    .map(([k, v]) => [SPEC_LABELS[k] ?? k, v] as [string, unknown]);
  const empty = d.firmware.length + d.channels.length === 0;
  return (
    <>
      <Link href={`/${locale}/devices`} className="back">‹ {t.nav_devices}</Link>
      <div className="card dhead">
        <div className="dhero">{d.image_path ? <img src={d.image_path} alt={d.name} /> : <span className="noimg" aria-hidden />}</div>
        <div>
          <small>{d.manufacturer}</small>
          <h1>{d.name}</h1>
          {d.device_type && <span className="kb">{t.dtype[d.device_type as keyof typeof t.dtype] ?? d.device_type}</span>}
        </div>
      </div>
      {specs.length > 0 && (<><div className="sec">{t.specs}</div>
        <div className="card specs">{specs.map(([k, v]) => <div className="kv" key={k}><span>{k}</span><b dir="auto">{String(v)}</b></div>)}</div></>)}
      {empty && <div className="card empty" style={{ marginTop: 14 }}><b>{t.no_files}</b></div>}
      {d.firmware.length > 0 && (<>
        <div className="sec">{t.firmware_versions}<span className="count">{f.format(d.firmware.length)}</span></div>
        <div className="card flist">{d.firmware.map((x) => (
          <div className="fitem" key={x.id}>
            <div className="fi"><b dir="ltr">{x.version ?? x.file_name ?? ''}</b><span dir="ltr">{x.file_name ?? ''}</span></div>
            <div className="fm">{x.date && <span>{df(x.date, locale)}</span>}{sz(x.size, locale) && <span dir="ltr">{sz(x.size, locale)}</span>}</div>
          </div>))}</div>
      </>)}
      {d.channels.length > 0 && (<>
        <div className="sec">{t.channel_lists}<span className="count">{f.format(d.channels.length)}</span></div>
        <div className="card flist">{d.channels.map((x) => (
          <div className="fitem" key={x.id}>
            <div className="fi"><b>{x.title}</b><span dir="ltr">{x.file_name ?? ''}</span></div>
            <div className="fm">{x.date && <span>{df(x.date, locale)}</span>}{sz(x.size, locale) && <span dir="ltr">{sz(x.size, locale)}</span>}</div>
          </div>))}</div>
      </>)}
    </>
  );
}
