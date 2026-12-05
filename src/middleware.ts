import { NextRequest, NextResponse } from 'next/server';
const locales = ['ar', 'en'];
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split('/')[1];
  if (locales.includes(first)) {
    const res = NextResponse.next();
    if (req.cookies.get('lang')?.value !== first) res.cookies.set('lang', first, { path: '/', maxAge: 31536000, sameSite: 'lax' });
    return res;
  }
  const saved = req.cookies.get('lang')?.value;
  const loc = saved && locales.includes(saved) ? saved : 'ar';
  const url = req.nextUrl.clone();
  url.pathname = `/${loc}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
