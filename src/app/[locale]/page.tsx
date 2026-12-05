import Link from 'next/link';
import { IReceiver as Radio, IFirmware as FileDown, IDownload as Download, IClock as Clock, ISearch as Search, sectionIcon } from '@/components/icons';
import CountUp from '@/components/CountUp';
import { getDict, isLocale, SECTIONS } from '@/i18n';
import { getHomeData } from '@/lib/home';
import { Rise } from '@/components/Motion';
export const dynamic = 'force-dynamic';
const nf = (l: string) => new Intl.NumberFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en');
const df = (iso: string, l: string) => { const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); };
const sz = (n: number | string | null, l: string) => { if (n == null) return null; const b = Number(n);
  return b >= 1048576 ? `${nf(l).format(Math.round(b / 104857.6) / 10)} ${l === 'ar' ? 'م.ب' : 'MB'}` : `${nf(l).format(Math.max(Math.round(b / 102.4) / 10, 0.1))} ${l === 'ar' ? 'ك.ب' : 'KB'}`; };
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) return null;
  const t = getDict(locale); const d = await getHomeData(locale); const f = nf(locale);
  const tiles = [
    { Icon: Radio, label: t.stat_devices, n: d.devices, cap: d.devices ? t.cap_devices : t.cap_devices_empty },
    { Icon: FileDown, label: t.stat_files, n: d.files, cap: d.files ? t.cap_files : t.cap_files_empty },
    { Icon: Download, label: t.stat_downloads, n: d.downloads, cap: d.downloads ? t.cap_downloads : t.cap_downloads_empty },
    { Icon: Clock, label: t.stat_pending, n: d.pending, cap: d.pending ? t.cap_pending : t.cap_pending_empty },
  ];
  const quick = ['devices', 'firmware', 'channels', 'boot', 'tools', 'satellites', 'services', 'tutorials', 'troubleshooting'] as const;
  return (
    <>
      <Rise><Link href={`/${locale}/search`} className="card search"><Search size={18} />{t.search_placeholder}</Link></Rise>
      <div className="sec">{t.overview}</div>
      <div className="grid4">
        {tiles.map(({ Icon, label, n, cap }, i) => (
          <Rise key={label} i={i}><div className="card tile"><div className="lab"><i><Icon size={15} /></i>{label}</div>
            <div className="num"><CountUp n={n} locale={locale} /></div><div className="pill"><b className={n ? 'g' : ''}>{f.format(n)}</b>{cap}</div></div></Rise>
        ))}
      </div>
      <div className="sec">{t.quick_sections}</div>
      <Rise i={2}><div className="card" style={{ padding: '14px 10px' }}><div className="quick">
        {quick.map((k) => { const Icon = sectionIcon[k]; const slug = SECTIONS.find((s) => s[0] === k)![1];
          return <Link key={k} href={`/${locale}/${slug}`} className="q"><i><Icon size={22} /></i><span>{t.short[k]}</span></Link>; })}
      </div></div></Rise>
      <div className="cols">
        <div>
          <div className="sec">{t.featured}</div>
          <Rise i={3}><div className="hero">
            <div className="heroimg">{d.featured?.image_path
              ? <img src={d.featured.image_path} alt={d.featured.name} />
              : <span className="noimg hero-noimg" />}</div>
            <div className="glass"><div>
              {d.featured ? (<><small>{d.featured.manufacturer}</small><strong>{d.featured.name}</strong><small>{d.featured.chipset ?? ''}</small></>)
                : (<><small>{t.example}</small><strong>{t.empty_featured_title}</strong><small>{t.empty_featured_sub}</small></>)}
            </div>{d.featured && <Link className="btn" href={`/${locale}/devices/${d.featured.slug}`}>{t.open_device}</Link>}</div></div></Rise>
        </div>
        <div>
          <div className="sec">{t.latest_firmware}<Link href={`/${locale}/firmware`}><span>{t.view_all}</span></Link></div>
          <Rise i={4}>{d.latest.length ? (
            <div className="card flist">{d.latest.map((x) => (
              <div className="fitem" key={x.id}>
                <div className="fi"><b dir="ltr">{x.version ?? ''}</b><span>{x.device}{x.manufacturer ? ` · ${x.manufacturer}` : ''}</span></div>
                <div className="fm">{x.date && <span>{df(x.date, locale)}</span>}{sz(x.size_bytes, locale) && <span dir="ltr">{sz(x.size_bytes, locale)}</span>}</div>
              </div>))}</div>
          ) : (<div className="card empty"><b>{t.empty_generic}</b>{t.empty_generic_sub}</div>)}</Rise>
        </div>
      </div>
    </>
  );
}
