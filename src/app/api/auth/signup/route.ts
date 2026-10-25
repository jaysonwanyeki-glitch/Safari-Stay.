import { NextResponse } from "next/server";
import { getModels } from "@/db/models";
import {
  hashPassword,
  isValidEmail,
  isValidPassword,
  sanitizeName,
  sanitizePhone,
  createSessionToken,
  setSessionCookie,
  generateVerificationToken,
  storeVerificationToken,
} from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";

// Simple in-memory rate limiter (resets on server restart)
const signupAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const RATE_WINDOW = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = signupAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    signupAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW });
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

    // Rate limit check
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please try again in 15 minutes." },
        { status: 429 },
      );
    }

    const body = await req.json();
    const { name, email, phone, password } = body;

    // ---- Input validation ----
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name (at least 2 characters)." },
        { status: 400 },
      );
    }

    if (!email || typeof email !== "string" || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    if (!password || typeof password !== "string" || !isValidPassword(password)) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters with at least one letter and one number.",
        },
        { status: 400 },
      );
    }

    // Sanitize inputs
    const cleanName = sanitizeName(name);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone ? sanitizePhone(phone) : null;

    // Check if email already exists
    const { User } = await getModels();
    const existing = await User.findOne({ email: cleanEmail }).select({ id: 1 }).lean();

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in instead." },
        { status: 409 },
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Insert user
    const newUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
    });

    // Generate and store verification token
    const verifyToken = generateVerificationToken();
    await storeVerificationToken(newUser.id, verifyToken);

    // Send verification email (non-blocking — don't fail sign-up if email fails)
    sendVerificationEmail({
      name: newUser.name,
      email: newUser.email,
      token: verifyToken,
    }).catch((err) => console.error("[signup] Verification email error:", err));

    // Create session
    const token = await createSessionToken({
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        message: "Account created successfully",
        user: { id: newUser.id, name: newUser.name },
        verificationEmailSent: true,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[signup]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
