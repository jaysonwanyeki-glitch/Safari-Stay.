import { NextResponse } from "next/server";
import { getModels } from "@/db/models";
import {
  getSession,
  verifyPassword,
  hashPassword,
  isValidPassword,
  clearResetToken,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || typeof currentPassword !== "string") {
      return NextResponse.json(
        { error: "Please enter your current password." },
        { status: 400 },
      );
    }

    if (!newPassword || typeof newPassword !== "string" || !isValidPassword(newPassword)) {
      return NextResponse.json(
        {
          error:
            "New password must be at least 8 characters with a letter and a number.",
        },
        { status: 400 },
      );
    }

    // Fetch the user's current password hash
    const { User } = await getModels();
    const user = await User.findOne({ id: session.userId })
      .select({ passwordHash: 1 })
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // Verify current password
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 },
      );
    }

    // Reject a new password identical to the current one.
    if (await verifyPassword(newPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "Your new password must be different from the current one." },
        { status: 400 },
      );
    }

    // Hash and update
    const newHash = await hashPassword(newPassword);
    await User.updateOne(
      { id: session.userId },
      { $set: { passwordHash: newHash, updatedAt: new Date() } },
    );

    // Any outstanding reset link is now moot.
    await clearResetToken(session.userId);

    return NextResponse.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("[change-password]", err);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
