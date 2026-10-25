import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { bookingRef } from "@/lib/format";
import { sendBookingConfirmationEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export type BookingStatus =
  | "upcoming"
  | "active"
  | "completed"
  | "pending"
  | "cancelled";

export type PaymentMethod = "mpesa" | "property";

/** Kenyan phone: +2547XXXXXXXX or 07XXXXXXXX (Safaricom/Airtel/Telkom). */
function validKenyanPhone(phone: string): boolean {
  return /^(\+254|0)7\d{8}$/.test(phone.replace(/[\s-]/g, ""));
}

/** Public display status: stored payment status wins; confirmed stays are date-derived. */
function displayStatus(b: {
  status: string;
  checkIn: string;
  checkOut: string;
}): BookingStatus {
  if (b.status === "cancelled") return "cancelled";
  if (b.status === "pending") return "pending";
  const today = new Date().toISOString().slice(0, 10);
  if (b.checkOut <= today) return "completed";
  if (b.checkIn <= today) return "active";
  return "upcoming";
}

/** Parse a "SS-00012" reference into a booking id (SS-12 and SS-00012 both work). */
function refToId(ref: string): number | null {
  const m = /^SS-(\d+)$/i.exec(ref.trim());
  if (!m) return null;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Trip itinerary references look like "SS-ITN-ABCDEF". */
const ITN_RE = /^SS-ITN-[A-Z0-9]{6}$/i;

/** Look up confirmed bookings by SS reference code and/or the guest email. */
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  const email = (req.nextUrl.searchParams.get("email") ?? "").trim().toLowerCase();

  if (!ref.trim() && !email) {
    return Response.json({ error: "Provide a reference code or email" }, { status: 400 });
  }

  const conditions: Record<string, unknown> = {};
  const itn = ref.trim() ? ITN_RE.test(ref.trim()) : false;
  const id = ref.trim() && !itn ? refToId(ref) : null;
  if (ref.trim() && !itn && id === null) {
    return Response.json({ error: "That reference code looks invalid" }, { status: 400 });
  }
  if (itn) conditions.itineraryRef = ref.trim().toUpperCase();
  if (id !== null) conditions.id = id;
  if (email) conditions.guestEmail = new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

  const { Booking } = await getModels();
  const rows = await Booking.find(conditions).sort({ checkIn: -1 }).lean();

  // Resolve the listing details for each booking (MongoDB has no joins here).
  const { Listing } = await getModels();
  const listingIds = [...new Set(rows.map((r) => r.listingId))];
  const listings = listingIds.length
    ? await Listing.find({ id: { $in: listingIds } }).lean()
    : [];
  const byId = new Map(listings.map((l) => [l.id, l]));

  const bookingsOut = rows
    .map((r) => {
      const l = byId.get(r.listingId);
      return {
        id: r.id,
        listingId: r.listingId,
        guestName: r.guestName,
        guestEmail: r.guestEmail,
        guestPhone: r.guestPhone,
        guestVerified: r.guestVerified,
        paymentMethod: r.paymentMethod,
        status: r.status,
        transferRequested: r.transferRequested,
        transferFee: r.transferFee,
        itineraryRef: r.itineraryRef,
        tripName: r.tripName,
        checkIn: r.checkIn,
        checkOut: r.checkOut,
        guests: r.guests,
        nights: r.nights,
        totalKes: r.totalKes,
        createdAt: r.createdAt,
        listingTitle: l?.title ?? "",
        listingSlug: l?.slug ?? "",
        listingImage: l?.imageUrls?.[1] ?? l?.imageUrls?.[0] ?? "",
        listingLocation: l?.locationName ?? "",
        listingRegion: l?.region ?? "",
        listingHostPhone: l?.hostPhone ?? null,
      };
    })
    .map((r) => ({
      ...r,
      ref: bookingRef(r.id),
      status: displayStatus(r),
    }));

  return Response.json({ bookings: bookingsOut });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const listingId = Number(body.listingId);
  const guestName = String(body.guestName ?? "").trim();
  const guestEmail = String(body.guestEmail ?? "").trim();
  const guestPhone = String(body.guestPhone ?? "").trim();
  const guestVerified = Boolean(body.guestVerified);
  const checkIn = String(body.checkIn ?? "");
  const checkOut = String(body.checkOut ?? "");
  const guests = Number(body.guests);
  const nights = Number(body.nights);
  const totalKes = Number(body.totalKes);
  const paymentMethod = String(body.paymentMethod ?? "property");
  const transferRequested = Boolean(body.transferRequested);
  const transferFee = Number(body.transferFee ?? 0);

  if (
    !Number.isInteger(listingId) ||
    listingId <= 0 ||
    guestName.length < 2 ||
    !/^\S+@\S+\.\S+$/.test(guestEmail) ||
    !checkIn ||
    !checkOut ||
    !Number.isInteger(guests) ||
    guests <= 0 ||
    !Number.isInteger(nights) ||
    nights <= 0
  ) {
    return Response.json({ error: "Missing or invalid fields" }, { status: 422 });
  }

  if (paymentMethod !== "mpesa" && paymentMethod !== "property") {
    return Response.json({ error: "Invalid payment method" }, { status: 422 });
  }
  // Phone is always required now: it verifies the guest and powers M-Pesa refunds.
  if (!validKenyanPhone(guestPhone)) {
    return Response.json(
      { error: "Enter a valid Kenyan phone number (e.g. 07XXXXXXXX)" },
      { status: 422 },
    );
  }

  // Reject if the requested stay overlaps any existing booking (real availability).
  // Cancelled bookings no longer block dates.
  const { Booking, Listing } = await getModels();
  const clash = await Booking.findOne({
    listingId,
    status: { $ne: "cancelled" },
    // String dates compare lexicographically, so plain comparisons work here.
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  })
    .select({ checkIn: 1, checkOut: 1 })
    .lean();
  if (clash) {
    return Response.json({ error: "Those dates are already booked" }, { status: 409 });
  }

  const listing = await Listing.findOne({ id: listingId })
    .select({ id: 1, title: 1, locationName: 1 })
    .lean();
  if (!listing) {
    return Response.json({ error: "Listing not found" }, { status: 404 });
  }

  const row = await Booking.create({
    listingId,
    guestName,
    guestEmail,
    guestPhone: guestPhone || null,
    guestVerified,
    checkIn,
    checkOut,
    guests,
    nights,
    totalKes: Number.isFinite(totalKes) ? Math.round(totalKes) : 0,
    paymentMethod,
    // M-Pesa bookings wait for the STK push PIN; pay-at-property confirms instantly.
    status: paymentMethod === "mpesa" ? "pending" : "confirmed",
    transferRequested,
    transferFee: Number.isFinite(transferFee) ? Math.round(transferFee) : 0,
  });

  const ref = bookingRef(row.id);
  const status = paymentMethod === "mpesa" ? "pending" : "confirmed";

  // Send confirmation email (non-blocking — don't fail the booking if email fails)
  sendBookingConfirmationEmail({
    guestName,
    guestEmail,
    ref,
    listingTitle: listing.title,
    listingLocation: listing.locationName,
    checkIn,
    checkOut,
    nights,
    guests,
    totalKes,
    paymentMethod,
  }).catch((err) => console.error("[bookings] Email error:", err));

  return Response.json(
    { ok: true, id: row.id, status },
    { status: 201 },
  );
}
