import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { search, logSearch } from '@/lib/search/engine.mjs';
import { limited, ipOf } from '@/lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  if (limited('s:' + ipOf(req))) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  const sp = req.nextUrl.searchParams; const p: Record<string, unknown> = {};
  for (const k of ['q', 'kind', 'manufacturer', 'chipset', 'receiver', 'deviceType', 'ext', 'version', 'from', 'to', 'minSize', 'maxSize', 'compat', 'downloadable', 'sort', 'limit', 'offset']) { const v = sp.get(k); if (v) p[k] = k === 'q' ? v.slice(0, 200) : v; }
  if (p.minSize) p.minSize = Number(p.minSize) * 1048576; if (p.maxSize) p.maxSize = Number(p.maxSize) * 1048576;
  for (const k of ['from', 'to']) if (p[k] && !/^\d{4}-\d{2}-\d{2}$/.test(String(p[k]))) delete p[k];
  try {
    const r = await search(pool, p);
    if (sp.get('log') === '1' && r.q.trim().length >= 2 && !limited('l:' + ipOf(req), 30)) await logSearch(pool, { q: r.q, visitorId: sp.get('vid')?.slice(0, 40), resultCount: r.total ?? 0, filters: { kind: p.kind } });
    return NextResponse.json(r);
  } catch (e) { console.error('search failed', e); return NextResponse.json({ error: 'search_failed' }, { status: 500 }); }
}
