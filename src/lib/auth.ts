import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { getModels } from "@/db/models";

// ---------- Config ----------
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "safaristay-dev-secret-change-in-production-2025"
);
const SESSION_COOKIE = "safaristay_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface SessionPayload extends JWTPayload {
  userId: number;
  email: string;
  name: string;
}

// ---------- Password hashing ----------

const SALT_ROUNDS = 12;

/** Hash a plaintext password with bcrypt. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/** Verify a plaintext password against a bcrypt hash. */
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---------- JWT helpers ----------

/** Create a signed JWT for the user session. */
export async function createSessionToken(payload: {
  userId: number;
  email: string;
  name: string;
}): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(JWT_SECRET);
}

/** Verify and decode a session JWT. Returns null if invalid/expired. */
export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

// ---------- Session cookie management ----------

/** Set the session cookie (HttpOnly, Secure, SameSite=Lax). */
export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Clear the session cookie. */
export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Read the current session from the cookie. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/** Get the current user row from the database. Returns null if not logged in. */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const { User } = await getModels();
  const u = await User.findOne({ id: session.userId }).lean();
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    avatar: u.avatar,
    emailVerified: u.emailVerified,
    newsletterOptIn: u.newsletterOptIn,
    prefBookingEmails: u.prefBookingEmails,
    prefCheckInReminders: u.prefCheckInReminders,
    prefReviewReminders: u.prefReviewReminders,
    provider: u.provider,
    loyaltyTier: u.loyaltyTier,
    loyaltyPoints: u.loyaltyPoints,
    memberSince: u.memberSince,
    createdAt: u.createdAt,
  };
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/**
 * Require a signed-in user. Throws a 401-shaped error when there is no session,
 * so protected route handlers can fail fast with a consistent message.
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthRequiredError();
  return user;
}

/** Thrown by `requireUser` when a request has no valid session. */
export class AuthRequiredError extends Error {
  constructor() {
    super("You must be signed in to do that.");
    this.name = "AuthRequiredError";
  }
}

// ---------- Input validation ----------

/** Validate email format. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Validate password strength (min 8 chars, at least one letter and one number). */
export function isValidPassword(password: string): boolean {
  return password.length >= 8 && /[a-zA-Z]/.test(password) && /\d/.test(password);
}

/** Sanitize user name — strip control chars, trim, limit length. */
export function sanitizeName(name: string): string {
  return name.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 100);
}

/** Sanitize phone number — keep only digits and +. */
export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "").slice(0, 20);
}

// ---------- Email verification tokens ----------

const TOKEN_LENGTH = 32; // bytes → 64 hex chars
const TOKEN_EXPIRY_HOURS = 24;

/** Generate a cryptographically secure verification token. */
export function generateVerificationToken(): string {
  return randomBytes(TOKEN_LENGTH).toString("hex");
}

/** Store a verification token on the user row (with 24h expiry). */
export async function storeVerificationToken(
  userId: number,
  token: string,
): Promise<void> {
  const { User } = await getModels();
  const expires = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
  await User.updateOne(
    { id: userId },
    { $set: { verificationToken: token, verificationExpires: expires, updatedAt: new Date() } },
  );
}

/** Verify a token: returns the user ID if valid, null otherwise. */
export async function verifyEmailToken(
  token: string,
): Promise<{ userId: number } | null> {
  const { User } = await getModels();
  const user = await User.findOne({ verificationToken: token }).lean();
  if (!user) return null;
  if (!user.verificationToken || !user.verificationExpires) return null;
  if (new Date() > user.verificationExpires) return null; // expired

  return { userId: user.id };
}

/** Mark a user's email as verified and clear the token. */
export async function markEmailVerified(userId: number): Promise<void> {
  const { User } = await getModels();
  await User.updateOne(
    { id: userId },
    {
      $set: {
        emailVerified: true,
        verificationToken: null,
        verificationExpires: null,
        updatedAt: new Date(),
      },
    },
  );
}

// ---------- Password reset tokens ----------

const RESET_TOKEN_EXPIRY_HOURS = 1; // 1 hour — tighter than email verification

/** Generate and store a password-reset token for a user. */
export async function createResetToken(userId: number): Promise<string> {
  const { User } = await getModels();
  const token = randomBytes(TOKEN_LENGTH).toString("hex");
  const expires = new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
  await User.updateOne(
    { id: userId },
    { $set: { resetToken: token, resetExpires: expires, updatedAt: new Date() } },
  );
  return token;
}

/** Validate a reset token: returns the user ID if valid and not expired. */
export async function verifyResetToken(
  token: string,
): Promise<{ userId: number } | null> {
  const { User } = await getModels();
  const user = await User.findOne({ resetToken: token }).lean();
  if (!user) return null;
  if (!user.resetToken || !user.resetExpires) return null;
  if (new Date() > user.resetExpires) return null; // expired

  return { userId: user.id };
}

/** Clear the reset token after successful password change. */
export async function clearResetToken(userId: number): Promise<void> {
  const { User } = await getModels();
  await User.updateOne(
    { id: userId },
    { $set: { resetToken: null, resetExpires: null, updatedAt: new Date() } },
  );
}

/** Look up a user by email (returns id, name, email only). */
export async function findUserByEmail(email: string) {
  const { User } = await getModels();
  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select({ id: 1, name: 1, email: 1, passwordHash: 1 })
    .lean();
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, passwordHash: user.passwordHash };
}

// ---------- Newsletter unsubscribe ----------

/** Generate (or return existing) unsubscribe token for a user. */
export async function getOrCreateUnsubscribeToken(userId: number): Promise<string> {
  const { User } = await getModels();
  const existing = await User.findOne({ id: userId }).select({ unsubscribeToken: 1 }).lean();
  if (existing?.unsubscribeToken) return existing.unsubscribeToken;

  const token = randomBytes(16).toString("hex");
  await User.updateOne({ id: userId }, { $set: { unsubscribeToken: token, updatedAt: new Date() } });
  return token;
}

/** Set newsletter opt-in preference for a user. */
export async function setNewsletterOptIn(
  userId: number,
  optedIn: boolean,
): Promise<void> {
  const { User } = await getModels();
  await User.updateOne({ id: userId }, { $set: { newsletterOptIn: optedIn, updatedAt: new Date() } });
}

/** Find a user by their unsubscribe token. */
export async function findUserByUnsubscribeToken(token: string) {
  const { User } = await getModels();
  const user = await User.findOne({ unsubscribeToken: token })
    .select({ id: 1, name: 1, email: 1, newsletterOptIn: 1 })
    .lean();
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    newsletterOptIn: user.newsletterOptIn,
  };
}
