// Next.js 16: middleware.ts renamed to proxy.ts (Node.js runtime only)
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';

export async function proxy(req: Request) {
  const res = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.headers.get('cookie')?.split(';').map(c => {
            const [key, ...valueParts] = c.trim().split('=');
            return { name: key.trim(), value: valueParts.join('=').trim() };
          }) || [];
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.headers.append('set-cookie', `${name}=${value}; ${options}`);
          });
        },
      },
    }
  );

  const { data: { session } } = await supabase.getSession();

  // Protect all routes except /login and API routes
  const isLoginRoute = req.nextUrl.pathname.startsWith('/login');
  const isApiRoute = req.nextUrl.pathname.startsWith('/api');

  if (!isLoginRoute && !isApiRoute && !session) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect_url', req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If logged in and trying to access /login, redirect to dashboard
  if (isLoginRoute && session) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
};
