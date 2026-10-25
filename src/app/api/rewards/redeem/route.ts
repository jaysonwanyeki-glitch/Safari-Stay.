import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { redeemReward, getRewardsCatalog } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const catalog = await getRewardsCatalog();
  return Response.json(catalog);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await req.json();
  const { rewardId } = body;

  if (!rewardId || typeof rewardId !== "number") {
    return Response.json({ error: "Invalid reward ID" }, { status: 400 });
  }

  const result = await redeemReward(session.userId, rewardId);
  if (!result.success) {
    return Response.json({ error: result.message }, { status: 400 });
  }

  return Response.json({ ok: true, message: result.message });
}
