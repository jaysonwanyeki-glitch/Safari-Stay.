import { NextRequest, NextResponse } from "next/server";
import { findUserByUnsubscribeToken, setNewsletterOptIn } from "@/lib/auth";

/**
 * GET /api/auth/unsubscribe?token=...&action=unsubscribe|resubscribe
 *
 * One-click unsubscribe/resubscribe from the newsletter email link.
 * Redirects to a confirmation page.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");
    const action = searchParams.get("action") ?? "unsubscribe";

    if (!token || typeof token !== "string") {
      return NextResponse.redirect(
        new URL("/auth/unsubscribe?status=invalid", req.url),
      );
    }

    const user = await findUserByUnsubscribeToken(token);

    if (!user) {
      return NextResponse.redirect(
        new URL("/auth/unsubscribe?status=invalid", req.url),
      );
    }

    const optedIn = action === "resubscribe";
    await setNewsletterOptIn(user.id, optedIn);

    const status = optedIn ? "resubscribed" : "unsubscribed";
    return NextResponse.redirect(
      new URL(`/auth/unsubscribe?status=${status}`, req.url),
    );
  } catch (err) {
    console.error("[unsubscribe]", err);
    return NextResponse.redirect(
      new URL("/auth/unsubscribe?status=error", req.url),
    );
  }
}
