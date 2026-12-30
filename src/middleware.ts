import { NextResponse, type NextRequest } from 'next/server';

/** Coarse gate: no session cookie → login. Real authorisation happens server-side on every page and API route. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = !!req.cookies.get('cms_admin_session')?.value;
  const isLogin = pathname === '/admin/login';
  if ((pathname.startsWith('/admin') && !isLogin) || pathname === '/checkin' || pathname.startsWith('/checkin/')) {
    if (!hasSession) {
      const url = req.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = pathname === '/admin' ? '' : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
      return NextResponse.redirect(url);
    }
  }
  const res = NextResponse.next();
  if (pathname.startsWith('/admin') || pathname.startsWith('/checkin')) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
export const config = { matcher: ['/admin/:path*', '/checkin', '/checkin/:path*'] };
