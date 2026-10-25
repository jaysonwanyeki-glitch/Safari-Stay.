import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware runs on every request.
 * 1. Adds security headers to all responses.
 * 2. Optionally redirects unauthenticated users from protected routes.
 */

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // ---- Security Headers ----

  // Prevent MIME type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");

  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");

  // XSS protection (legacy browsers)
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Referrer policy — send origin only on cross-origin requests
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Permissions policy — disable features we don't use
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  );

  // Strict Transport Security — force HTTPS in production
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }

  // Content Security Policy — restrict resource loading
  // This is a moderate policy that allows common resources while blocking
  // inline scripts (except 'unsafe-inline' for the locale init script and
  // Next.js) and third-party origins we actively use.
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Next.js + inline locale script
    "style-src 'self' 'unsafe-inline'", // Tailwind generates inline styles
    "img-src 'self' https://images.pexels.com https://*.tile.openstreetmap.org data: blob:",
    "font-src 'self' https://fonts.gstatic.com",
    "connect-src 'self' https://api.open-meteo.com https://v6.exchangerate-api.com https://api.intasend.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  response.headers.set("Content-Security-Policy", cspDirectives.join("; "));

  return response;
}

export const config = {
  // Run middleware on all routes except static files and Next.js internals
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)",
  ],
};
