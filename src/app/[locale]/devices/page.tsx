import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDict, isLocale } from '@/i18n';
import { listDevices, listManufacturers, PAGE_SIZE } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
const nf = (l: string) => new Intl.NumberFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en');

export default async function Devices({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ page?: string; mfr?: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const sp = await searchParams; const page = Math.max(Number(sp.page) || 1, 1); const mfr = sp.mfr;
  const t = getDict(locale); const f = nf(locale);
  const [data, mfrs] = await Promise.all([listDevices(locale, page, mfr), listManufacturers(locale)]);
  const qs = (p: number, m?: string) => { const s = new URLSearchParams(); if (p > 1) s.set('page', String(p)); if (m) s.set('mfr', m); const q = s.toString(); return `/${locale}/devices${q ? '?' + q : ''}`; };
  return (
    <>
      <div className="sec" style={{ fontSize: 20, marginTop: 4 }}>{t.nav_devices}<span className="count">{f.format(data.total)}</span></div>
      <div className="chips">
        <Link href={qs(1)} className={'chip-a' + (!mfr ? ' on' : '')}>{t.f_any}</Link>
        {mfrs.map((m) => <Link key={m.id} href={qs(1, m.slug)} className={'chip-a' + (mfr === m.slug ? ' on' : '')}>{m.name}<b>{f.format(m.n)}</b></Link>)}
      </div>
      {data.rows.length === 0 ? (
        <div className="card empty"><b>{t.empty_generic}</b>{t.empty_generic_sub}</div>
      ) : (
        <div className="dgrid">
          {data.rows.map((d) => (
            <Link key={d.id} href={`/${locale}/devices/${d.slug}`} className="card dcard">
              <div className="dthumb">{d.image_path ? <img src={d.image_path} alt={d.name} loading="lazy" decoding="async" /> : <span className="noimg" aria-hidden />}</div>
              <div className="dmeta"><b>{d.name}</b><span>{d.manufacturer}{d.device_type ? ` · ${t.dtype[d.device_type as keyof typeof t.dtype] ?? d.device_type}` : ''}</span></div>
            </Link>
          ))}
        </div>
      )}
      {data.pages > 1 && (
        <div className="pager">
          {page > 1 ? <Link className="btn ghost" href={qs(page - 1, mfr)}>{t.prev}</Link> : <span />}
          <span className="pnum">{f.format(page)} / {f.format(data.pages)}</span>
          {page < data.pages ? <Link className="btn ghost" href={qs(page + 1, mfr)}>{t.next}</Link> : <span />}
        </div>
      )}
    </>
  );
}
