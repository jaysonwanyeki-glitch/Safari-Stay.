import { NextResponse } from "next/server";

/**
 * GET /api/auth/google
 *
 * Redirects the user to Google's OAuth consent screen.
 * After approval, Google redirects to /api/auth/google/callback.
 */
export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!clientId) {
    return NextResponse.redirect(
      new URL("/auth/signin?error=google_not_configured", baseUrl),
    );
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;
  const scope = "openid email profile";
  const state = crypto.randomUUID(); // CSRF protection

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope,
    state,
    access_type: "offline",
    prompt: "consent",
  });

  // Store state in a cookie for CSRF verification
  const response = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  );
  response.cookies.set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600, // 10 minutes
  });

  return response;
}
