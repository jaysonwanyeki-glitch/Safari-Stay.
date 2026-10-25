import { NextResponse } from "next/server";
import {
  verifyResetToken,
  clearResetToken,
  hashPassword,
  isValidPassword,
} from "@/lib/auth";
import { getModels } from "@/db/models";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { token, newPassword } = body;

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { error: "Invalid reset link." },
        { status: 400 },
      );
    }

    if (!newPassword || typeof newPassword !== "string" || !isValidPassword(newPassword)) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters with a letter and a number.",
        },
        { status: 400 },
      );
    }

    // Verify the token
    const result = await verifyResetToken(token);

    if (!result) {
      return NextResponse.json(
        { error: "This reset link has expired or is invalid. Please request a new one." },
        { status: 400 },
      );
    }

    // Hash the new password
    const passwordHash = await hashPassword(newPassword);

    // Update the password and clear the reset token
    const { User } = await getModels();
    await User.updateOne(
      { id: result.userId },
      {
        $set: {
          passwordHash,
          resetToken: null,
          resetExpires: null,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("[reset-password]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
