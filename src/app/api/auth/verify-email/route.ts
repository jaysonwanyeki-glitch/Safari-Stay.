import { NextResponse } from "next/server";
import { verifyEmailToken, markEmailVerified } from "@/lib/auth";

/** GET /api/auth/verify-email?token=... — verifies the email and redirects. */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token || typeof token !== "string") {
      return NextResponse.redirect(
        new URL("/auth/verify-email?status=invalid", req.url),
      );
    }

    const result = await verifyEmailToken(token);

    if (!result) {
      // Token invalid or expired
      return NextResponse.redirect(
        new URL("/auth/verify-email?status=expired", req.url),
      );
    }

    // Mark email as verified
    await markEmailVerified(result.userId);

    return NextResponse.redirect(
      new URL("/auth/verify-email?status=success", req.url),
    );
  } catch (err) {
    console.error("[verify-email]", err);
    return NextResponse.redirect(
      new URL("/auth/verify-email?status=error", req.url),
    );
  }
}
