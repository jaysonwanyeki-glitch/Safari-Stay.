import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserLoyaltySummary } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const summary = await getUserLoyaltySummary(session.userId);
  if (!summary) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  return Response.json(summary);
}
