import { NextResponse } from "next/server";
import { getModels } from "@/db/models";
import {
  getSession,
  sanitizeName,
  sanitizePhone,
  isValidEmail,
  generateVerificationToken,
  storeVerificationToken,
  createSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";

/** Max avatar URL length — guards against someone pasting a 2 MB data URI. */
const MAX_AVATAR_LEN = 1000;

/** Accept only http(s) image URLs (or a bare /uploads path) as an avatar. */
function validAvatar(avatar: unknown): avatar is string {
  if (typeof avatar !== "string") return false;
  const trimmed = avatar.trim();
  if (trimmed.length === 0) return true; // empty string clears the photo
  if (trimmed.length > MAX_AVATAR_LEN) return false;
  if (trimmed.startsWith("/")) return true; // local path served by the app
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * PATCH /api/auth/update
 *
 * Updates the signed-in user's profile. Every field is optional and applied
 * independently, so the account page can send one "Save changes" for name,
 * email, phone and profile photo together.
 *
 * Changing the email resets verification and sends a fresh confirmation link
 * to the new address, so an account can never be verified on an address the
 * user does not control.
 */
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    const { User } = await getModels();

    const existing = await User.findOne({ id: session.userId }).lean();
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const set: Record<string, unknown> = { updatedAt: new Date() };
    let emailChanged = false;
    let newEmail: string | null = null;

    // ---- Name ----
    if (typeof body.name === "string") {
      if (body.name.trim().length < 2) {
        return NextResponse.json(
          { error: "Please enter a valid name (at least 2 characters)." },
          { status: 400 },
        );
      }
      set.name = sanitizeName(body.name);
    }

    // ---- Phone ----
    if (body.phone !== undefined) {
      set.phone = body.phone ? sanitizePhone(String(body.phone)) : null;
    }

    // ---- Profile photo ----
    if (body.avatar !== undefined) {
      if (!validAvatar(body.avatar)) {
        return NextResponse.json(
          { error: "Profile photo must be an http(s) image link." },
          { status: 400 },
        );
      }
      set.avatar = body.avatar.trim() || null;
    }

    // ---- Email ----
    if (typeof body.email === "string" && body.email.trim().toLowerCase() !== existing.email) {
      const cleanEmail = body.email.trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 },
        );
      }
      const taken = await User.findOne({ email: cleanEmail }).select({ id: 1 }).lean();
      if (taken && taken.id !== session.userId) {
        return NextResponse.json(
          { error: "That email is already used by another account." },
          { status: 409 },
        );
      }
      set.email = cleanEmail;
      set.emailVerified = false;
      emailChanged = true;
      newEmail = cleanEmail;
    }

    await User.updateOne({ id: session.userId }, { $set: set });

    // Re-verify the new address and send a fresh link (non-blocking).
    if (emailChanged && newEmail) {
      const verifyToken = generateVerificationToken();
      await storeVerificationToken(session.userId, verifyToken);
      sendVerificationEmail({
        name: String(set.name ?? existing.name),
        email: newEmail,
        token: verifyToken,
      }).catch((err) => console.error("[update-profile] Verification email error:", err));
    }

    const nextName = String(set.name ?? existing.name);
    const nextEmail = newEmail ?? existing.email;

    // The session JWT embeds name/email, so re-issue it — otherwise the header
    // and any server-side session check would keep showing the old details.
    if (nextName !== session.name || nextEmail !== session.email) {
      const token = await createSessionToken({
        userId: session.userId,
        email: nextEmail,
        name: nextName,
      });
      await setSessionCookie(token);
    }

    return NextResponse.json({
      message: "Profile updated",
      user: {
        name: nextName,
        email: nextEmail,
        phone: (set.phone ?? existing.phone) as string | null,
        avatar: (set.avatar ?? existing.avatar) as string | null,
      },
      emailChanged,
    });
  } catch (err) {
    console.error("[update-profile]", err);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
