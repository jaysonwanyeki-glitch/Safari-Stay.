import { NextResponse } from "next/server";
import { getModels } from "@/db/models";
import {
  generateVerificationToken,
  storeVerificationToken,
} from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";

// Rate limiter: max 3 resends per 10 minutes per email
const resendAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_RESENDS = 3;
const RATE_WINDOW = 10 * 60 * 1000; // 10 minutes

function checkRateLimit(email: string): boolean {
  const now = Date.now();
  const entry = resendAttempts.get(email);
  if (!entry || now > entry.resetAt) {
    resendAttempts.set(email, { count: 1, resetAt: now + RATE_WINDOW });
    return true;
  }
  if (entry.count >= MAX_RESENDS) return false;
  entry.count++;
  return true;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let { email } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Please enter your email address." },
        { status: 400 },
      );
    }

    email = email.trim().toLowerCase();

    // Rate limit
    if (!checkRateLimit(email)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a few minutes before trying again." },
        { status: 429 },
      );
    }

    // Look up the user
    const { User } = await getModels();
    const user = await User.findOne({ email })
      .select({ id: 1, name: 1, email: 1, emailVerified: 1 })
      .lean();

    if (!user) {
      // Don't reveal whether the email exists — return success anyway
      return NextResponse.json({
        message: "If an account exists with that email, a verification link has been sent.",
      });
    }

    // Already verified?
    if (user.emailVerified) {
      return NextResponse.json({
        message: "This email is already verified. You can sign in.",
      });
    }

    // Generate new token
    const token = generateVerificationToken();
    await storeVerificationToken(user.id, token);

    // Send email
    const result = await sendVerificationEmail({
      name: user.name,
      email: user.email,
      token,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: "Failed to send email. Please try again later." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      message: "Verification email sent! Check your inbox.",
    });
  } catch (err) {
    console.error("[resend-verification]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
