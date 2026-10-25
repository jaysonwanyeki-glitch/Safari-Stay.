import { getDb, mongoConfigured } from "@/db";
import { getModels } from "@/db/models";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — liveness + database connectivity check.
 *
 * Touches a real collection (not just the connection state) so a broken
 * database or missing seed data shows up here rather than on a user-facing page.
 */
export async function GET() {
  try {
    await getDb();
    const { Tour, Listing } = await getModels();
    const [tours, listings] = await Promise.all([
      Tour.countDocuments(),
      Listing.countDocuments(),
    ]);
    return Response.json({
      ok: true,
      database: "connected",
      // false means the in-memory dev fallback is in use.
      persistent: mongoConfigured(),
      counts: { tours, listings },
    });
  } catch (err) {
    console.error("[health]", err);
    return Response.json(
      { ok: false, database: "unreachable", error: "Could not reach MongoDB" },
      { status: 500 },
    );
  }
}
