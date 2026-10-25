import { NextRequest } from "next/server";
import { getModels } from "@/db/models";

export const dynamic = "force-dynamic";

/**
 * Demo-mode "I've entered my PIN" for a whole trip: confirms every pending
 * M-Pesa booking under the itinerary at once. With live IntaSend keys the
 * webhook (POST /api/payments/webhook) does this automatically instead.
 */
export async function POST(req: NextRequest) {
  let body: { itineraryRef?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const itineraryRef = String(body.itineraryRef ?? "").trim().toUpperCase();
  if (!/^SS-ITN-[A-Z0-9]{6}$/.test(itineraryRef)) {
    return Response.json({ error: "Invalid itinerary ref" }, { status: 400 });
  }

  const { Booking } = await getModels();
  const result = await Booking.updateMany(
    { itineraryRef, status: "pending" },
    { $set: { status: "confirmed" } },
  );

  if (result.modifiedCount === 0) {
    return Response.json(
      { error: "No pending bookings found for this trip" },
      { status: 404 },
    );
  }

  return Response.json({ ok: true, confirmed: result.modifiedCount });
}
