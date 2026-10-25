import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { verifyWebhookSignature } from "@/lib/payments";
import { bookingRef } from "@/lib/format";
import { sendPaymentConfirmedEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * IntaSend webhook — fired when the M-Pesa STK push completes. We look the
 * payment up by the api_ref we sent and mark the booking(s) confirmed:
 * - `SS-<id>`          → a single booking
 * - `SS-ITN-<code>`    → a whole trip itinerary (all its pending bookings)
 * Respond fast (200) so IntaSend doesn't retry.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  const signature = req.headers.get("x-intasend-signature");

  if (!verifyWebhookSignature(raw, signature)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const invoice = payload.invoice as Record<string, unknown> | undefined;
  const apiRef = String(payload.api_ref ?? invoice?.api_ref ?? "").toUpperCase();
  const state = String(payload.state ?? invoice?.state ?? "").toUpperCase();

  if (state !== "COMPLETED" && state !== "SUCCESS") {
    return Response.json({ ok: true });
  }

  const { Booking, Listing } = await getModels();
  const itineraryMatch = /^SS-ITN-[A-Z0-9]{6}$/i.exec(apiRef);
  if (itineraryMatch) {
    // Whole trip: confirm every still-pending booking under this itinerary.
    await Booking.updateMany(
      { itineraryRef: apiRef, status: "pending" },
      { $set: { status: "confirmed" } },
    );
    return Response.json({ ok: true });
  }

  const singleMatch = /^SS-(\d+)$/i.exec(apiRef);
  if (singleMatch) {
    const bookingId = Number(singleMatch[1]);
    const booking = await Booking.findOne({ id: bookingId }).lean();
    if (booking && booking.status === "pending") {
      await Booking.updateOne({ id: bookingId }, { $set: { status: "confirmed" } });
      // Send payment-confirmed email
      const listing = await Listing.findOne({ id: booking.listingId })
        .select({ title: 1, locationName: 1 })
        .lean();
      if (listing) {
        sendPaymentConfirmedEmail({
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          ref: bookingRef(bookingId),
          listingTitle: listing.title,
          listingLocation: listing.locationName,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          nights: booking.nights,
          totalKes: booking.totalKes,
        }).catch((err) => console.error("[webhook] Email error:", err));
      }
    }
  }

  return Response.json({ ok: true });
}
