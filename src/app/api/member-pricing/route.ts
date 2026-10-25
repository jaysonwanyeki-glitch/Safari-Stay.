import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserPointsSummary } from "@/lib/rewards";

export const dynamic = "force-dynamic";

/**
 * Member pricing API — returns the discount percentage for the current user.
 * All logged-in users get 10% off as a baseline member benefit.
 * Higher tiers get additional perks but the discount stays at 10% for simplicity.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();

  if (!session) {
    return Response.json({
      isMember: false,
      discountPct: 0,
      tier: null,
      points: 0,
    });
  }

  const summary = await getUserPointsSummary(session.userId);

  return Response.json({
    isMember: true,
    discountPct: 10, // All members get 10% off
    tier: summary?.tier || "explorer",
    points: summary?.points || 0,
  });
}
