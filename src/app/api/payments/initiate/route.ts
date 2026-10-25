import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { initiateStkPush } from "@/lib/payments";
import { bookingRef } from "@/lib/format";

export const dynamic = "force-dynamic";

const ITN_RE = /^SS-ITN-[A-Z0-9]{6}$/i;

/**
 * Start the M-Pesa STK push for a pending booking — or for a whole trip
 * itinerary (all its bookings in one push). The guest's phone receives the
 * payment prompt; the webhook route confirms on completion. With no IntaSend
 * credentials configured this returns a simulated success so the demo flow
 * keeps working.
 */
export async function POST(req: NextRequest) {
  let body: { bookingId?: number; itineraryRef?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const bookingId = Number(body.bookingId);
  const itineraryRef = String(body.itineraryRef ?? "").trim().toUpperCase();

  if (!(Number.isInteger(bookingId) && bookingId > 0) && !ITN_RE.test(itineraryRef)) {
    return Response.json({ error: "Provide a valid booking id or itinerary ref" }, { status: 400 });
  }

  const { Booking, Listing } = await getModels();

  // ---- Whole-trip itinerary: one STK push for the combined total ----
  if (ITN_RE.test(itineraryRef)) {
    const rows = await Booking.find({
      itineraryRef,
      status: "pending",
      paymentMethod: "mpesa",
    }).lean();

    if (rows.length === 0) {
      return Response.json(
        { error: "No pending M-Pesa bookings found for this trip" },
        { status: 404 },
      );
    }
    const phone = rows[0].guestPhone;
    if (!phone) {
      return Response.json({ error: "Trip has no guest phone number" }, { status: 422 });
    }
    const totalKes = rows.reduce((s, r) => s + r.totalKes, 0);
    const tripName = rows[0].tripName?.trim();
    const narrative = tripName
      ? `${tripName} · ${rows.length} stays · ${itineraryRef}`
      : `${rows.length} stays · ${itineraryRef}`;

    const result = await initiateStkPush({
      apiRef: itineraryRef,
      phone,
      amountKes: totalKes,
      email: rows[0].guestEmail ?? undefined,
      narrative,
    });

    if (!result.ok) {
      return Response.json({ error: result.error }, { status: 502 });
    }

    return Response.json({
      ok: true,
      simulated: result.simulated,
      invoiceId: result.invoiceId,
      state: result.simulated ? "PENDING" : result.state,
      count: rows.length,
      totalKes,
    });
  }

  // ---- Single booking (existing flow) ----
  const b = await Booking.findOne({ id: bookingId }).lean();

  if (!b) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }
  const listing = await Listing.findOne({ id: b.listingId })
    .select({ title: 1 })
    .lean();
  const listingTitle = listing?.title ?? "Safari stay";

  if (b.status !== "pending") {
    return Response.json({ error: "Only pending M-Pesa bookings can be paid" }, { status: 409 });
  }
  if (b.paymentMethod !== "mpesa") {
    return Response.json({ error: "This booking is pay-at-property" }, { status: 409 });
  }
  if (!b.guestPhone) {
    return Response.json({ error: "Booking has no guest phone number" }, { status: 422 });
  }

  const result = await initiateStkPush({
    apiRef: `SS-${b.id}`,
    phone: b.guestPhone,
    amountKes: b.totalKes,
    email: b.guestEmail ?? undefined,
    narrative: `${listingTitle} · ${bookingRef(b.id)}`,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 502 });
  }

  return Response.json({
    ok: true,
    simulated: result.simulated,
    invoiceId: result.invoiceId,
    state: result.simulated ? "PENDING" : result.state,
  });
}
