import { NextResponse } from "next/server";
import {
  findUserByEmail,
  createResetToken,
} from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";

// Rate limiter: max 3 requests per 10 minutes per email
const resetAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 3;
const RATE_WINDOW = 10 * 60 * 1000; // 10 minutes

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = resetAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    resetAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count++;
  return true;
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    const body = await req.json();
    const { email } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Please enter your email address." },
        { status: 400 },
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Rate limit per IP + email
    const rateKey = `${ip}:${cleanEmail}`;
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a few minutes before trying again." },
        { status: 429 },
      );
    }

    // Always return success to prevent email enumeration
    const user = await findUserByEmail(cleanEmail);

    if (!user) {
      // Don't reveal whether the email exists
      return NextResponse.json({
        message: "If an account exists with that email, a reset link has been sent.",
      });
    }

    // Generate reset token
    const token = await createResetToken(user.id);

    // Send reset email (non-blocking)
    sendPasswordResetEmail({
      name: user.name,
      email: user.email,
      token,
    }).catch((err) => console.error("[forgot-password] Email error:", err));

    return NextResponse.json({
      message: "If an account exists with that email, a reset link has been sent.",
    });
  } catch (err) {
    console.error("[forgot-password]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
