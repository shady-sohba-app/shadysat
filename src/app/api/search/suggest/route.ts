import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { suggest, popular } from '@/lib/search/engine.mjs';
import { limited, ipOf } from '@/lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  if (limited('g:' + ipOf(req), 240)) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  const q = (req.nextUrl.searchParams.get('q') || '').slice(0, 100);
  try { return NextResponse.json(q.trim() ? { suggestions: await suggest(pool, q) } : { popular: await popular(pool) }); }
  catch (e) { console.error(e); return NextResponse.json({ error: 'failed' }, { status: 500 }); }
}
