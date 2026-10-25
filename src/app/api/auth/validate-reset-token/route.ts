import { NextResponse } from "next/server";
import { verifyResetToken } from "@/lib/auth";

/** GET /api/auth/validate-reset-token?token=... — checks if the token is valid. */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token || typeof token !== "string") {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    const result = await verifyResetToken(token);

    if (!result) {
      return NextResponse.json(
        { error: "Token expired or invalid" },
        { status: 400 },
      );
    }

    return NextResponse.json({ valid: true });
  } catch (err) {
    console.error("[validate-reset-token]", err);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
