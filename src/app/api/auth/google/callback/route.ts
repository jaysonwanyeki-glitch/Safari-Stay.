import { NextRequest, NextResponse } from "next/server";
import { getModels } from "@/db/models";
import {
  createSessionToken,
  setSessionCookie,
  hashPassword,
} from "@/lib/auth";

/**
 * GET /api/auth/google/callback
 *
 * Handles the OAuth callback from Google:
 * 1. Verifies the CSRF state parameter
 * 2. Exchanges the authorization code for tokens
 * 3. Fetches the user's profile from Google
 * 4. Creates or links the user account
 * 5. Creates a session and redirects to home
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  // Handle errors from Google
  if (error) {
    return NextResponse.redirect(
      new URL(`/auth/signin?error=google_denied`, baseUrl),
    );
  }

  // Validate required params
  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/auth/signin?error=google_invalid", baseUrl),
    );
  }

  // Verify CSRF state
  const storedState = req.cookies.get("google_oauth_state")?.value;
  if (!storedState || storedState !== state) {
    return NextResponse.redirect(
      new URL("/auth/signin?error=google_csrf", baseUrl),
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/auth/signin?error=google_not_configured", baseUrl),
    );
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  try {
    // ---- Exchange authorization code for tokens ----
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenData.access_token) {
      console.error("[google] Token exchange failed:", tokenData);
      return NextResponse.redirect(
        new URL("/auth/signin?error=google_token", baseUrl),
      );
    }

    // ---- Fetch user info from Google ----
    const userRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      },
    );

    const googleUser = await userRes.json();

    if (!googleUser.id || !googleUser.email) {
      console.error("[google] Failed to fetch user info:", googleUser);
      return NextResponse.redirect(
        new URL("/auth/signin?error=google_profile", baseUrl),
      );
    }

    const googleId = String(googleUser.id);
    const email = googleUser.email.toLowerCase().trim();
    const name = googleUser.name || email.split("@")[0];
    const avatar = googleUser.picture || null;

    // ---- Find or create user ----
    // First, check if a user with this Google ID already exists
    const { User } = await getModels();
    const existingByGoogle = await User.findOne({ providerId: googleId }).lean();

    let userId: number;
    let userName: string;
    let userEmail: string;

    if (existingByGoogle) {
      // Returning Google user — update profile photo if changed
      const u = existingByGoogle;
      userId = u.id;
      userName = u.name;
      userEmail = u.email;
      if (avatar && avatar !== u.avatar) {
        await User.updateOne({ id: userId }, { $set: { avatar, updatedAt: new Date() } });
      }
    } else {
      // Check if a user with this email already exists (e.g. signed up with email)
      const existingByEmail = await User.findOne({ email }).lean();

      if (existingByEmail) {
        // Link Google account to existing email account
        const u = existingByEmail;
        userId = u.id;
        userName = u.name;
        userEmail = u.email;
        await User.updateOne(
          { id: userId },
          {
            $set: {
              provider: "google",
              providerId: googleId,
              avatar: avatar || u.avatar,
              emailVerified: true, // Google emails are verified
              updatedAt: new Date(),
            },
          },
        );
      } else {
        // Create new user
        // Password hash is required by the schema, but Google users don't need one.
        // We generate a random hash that will never be used for password login.
        const dummyHash = await hashPassword(crypto.randomUUID());

        const newUser = await User.create({
          name,
          email,
          avatar,
          passwordHash: dummyHash,
          emailVerified: true, // Google emails are verified
          provider: "google",
          providerId: googleId,
        });

        userId = newUser.id;
        userName = newUser.name;
        userEmail = newUser.email;
      }
    }

    // ---- Create session ----
    const token = await createSessionToken({
      userId,
      email: userEmail,
      name: userName,
    });
    await setSessionCookie(token);

    // Clear the state cookie
    const response = NextResponse.redirect(new URL("/", baseUrl));
    response.cookies.set("google_oauth_state", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (err) {
    console.error("[google] Callback error:", err);
    return NextResponse.redirect(
      new URL("/auth/signin?error=google_failed", baseUrl),
    );
  }
}
