import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDict, isLocale } from '@/i18n';
import { listChannels } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
const nf = (l: string) => new Intl.NumberFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en');
const df = (iso: string, l: string) => { const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); };
const sz = (n: number | null, l: string) => { if (n == null) return null; const b = Number(n); const f = nf(l);
  return b >= 1048576 ? `${f.format(Math.round(b / 104857.6) / 10)} ${l === 'ar' ? 'م.ب' : 'MB'}` : `${f.format(Math.max(Math.round(b / 102.4) / 10, 0.1))} ${l === 'ar' ? 'ك.ب' : 'KB'}`; };

// The source titles are English ("NIRVANA channel list"); the Arabic view names the device and the kind.
const channelTitle = (title: string, device: string | null, l: string) =>
  l === 'ar' && /channel list$/i.test(title) ? `${(device ?? title.replace(/\s*channel list$/i, '')).trim()} — ملف قنوات` : title;

export default async function Channels({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ page?: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const sp = await searchParams; const page = Math.max(Number(sp.page) || 1, 1);
  const t = getDict(locale); const f = nf(locale); const data = await listChannels(locale, page);
  return (
    <>
      <div className="sec" style={{ fontSize: 20, marginTop: 4 }}>{t.sections.channels}<span className="count">{f.format(data.total)}</span></div>
      {data.rows.length === 0 ? (<div className="card empty"><b>{t.empty_generic}</b>{t.empty_generic_sub}</div>) : (
        <div className="card flist">{data.rows.map((x) => (
          <div className="fitem" key={x.id}>
            <div className="fi">
              <b>{channelTitle(x.title, x.device, locale)}</b>
              <span>{x.device ?? ''}{x.manufacturer ? ` · ${x.manufacturer}` : ''}</span>
              {x.file_name && <span className="fname2" dir="ltr">{x.file_name}</span>}
            </div>
            <div className="fm">{x.date && <span>{df(x.date, locale)}</span>}{sz(x.size, locale) && <span dir="ltr">{sz(x.size, locale)}</span>}</div>
          </div>))}</div>)}
      {data.pages > 1 && (<div className="pager">
        {page > 1 ? <Link className="btn ghost" href={`/${locale}/channels?page=${page - 1}`}>{t.prev}</Link> : <span />}
        <span className="pnum">{f.format(page)} / {f.format(data.pages)}</span>
        {page < data.pages ? <Link className="btn ghost" href={`/${locale}/channels?page=${page + 1}`}>{t.next}</Link> : <span />}
      </div>)}
    </>
  );
}
