import { NextResponse } from 'next/server';

export function middleware(request) {
  const url = request.nextUrl;
  
  // If accessing from localhost in production environment
  // This shouldn't normally happen, but helps catch backend redirect issues
  if (url.hostname === 'localhost' && process.env.NODE_ENV === 'production') {
    // Get the production URL from environment variable or use a default
    const productionUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://your-production-domain.com';
    
    // Redirect to the same path but on production domain
    return NextResponse.redirect(new URL(url.pathname + url.search, productionUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
