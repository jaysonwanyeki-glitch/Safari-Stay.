import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { getSession } from "@/lib/auth";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const email = (sp.get("email") ?? "").trim().toLowerCase();
  const ref = sp.get("ref") ?? "";
  const tourId = sp.get("tourId");

  if (!email && !ref && !tourId) {
    return Response.json({ error: "Provide email, ref, or tourId" }, { status: 400 });
  }

  const { TourBooking } = await getModels();
  const query: Record<string, unknown> = {};

  if (email) query.guestEmail = email;
  if (ref) {
    const match = ref.match(/^TT-(\d+)$/i);
    if (match) query.id = Number(match[1]);
    else query.ref = { $regex: new RegExp(ref, "i") };
  }
  if (tourId) {
    const tourNum = Number(tourId);
    if (Number.isInteger(tourNum) && tourNum > 0) query.tourId = tourNum;
  }

  const rows = await TourBooking.find(query).sort({ createdAt: -1 }).lean();
  return Response.json({ bookings: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const isGuest = !session;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tourId = Number(body.tourId);
  const guestName = String(body.guestName ?? "").trim();
  const guestEmail = String(body.guestEmail ?? "").trim().toLowerCase();
  const guestPhone = String(body.guestPhone ?? "").trim();
  const travelDate = String(body.travelDate ?? "").trim();
  const guests = Number(body.guests ?? 1);
  const specialRequests = typeof body.specialRequests === "string"
    ? body.specialRequests.trim()
    : null;

  if (!Number.isInteger(tourId) || tourId <= 0) {
    return Response.json({ error: "Invalid tour" }, { status: 422 });
  }
  if (!guestName || guestName.length < 2) {
    return Response.json({ error: "Enter your name" }, { status: 422 });
  }
  if (!/^\S+@\S+\.\S+$/.test(guestEmail)) {
    return Response.json({ error: "Enter a valid email" }, { status: 422 });
  }
  if (!/^(?:254|\+254|0)\d{8}$/.test(guestPhone.replace(/\s/g, ""))) {
    return Response.json({ error: "Enter a valid Kenyan phone (e.g. 07XXXXXXXX)" }, { status: 422 });
  }
  if (!travelDate || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return Response.json({ error: "Enter travel date (YYYY-MM-DD)" }, { status: 422 });
  }
  if (!Number.isInteger(guests) || guests < 1) {
    return Response.json({ error: "At least 1 guest" }, { status: 422 });
  }

  const { Tour, TourBooking } = await getModels();
  const tour = await Tour.findOne({ id: tourId }).lean();
  if (!tour) return Response.json({ error: "Tour not found" }, { status: 404 });
  if (!tour.active) return Response.json({ error: "Tour not available" }, { status: 409 });

  const existing = await TourBooking.findOne({ tourId, travelDate, status: { $ne: "cancelled" } }).select({ id: 1 }).lean();
  if (existing) {
    return Response.json({ error: "That departure is already fully booked" }, { status: 409 });
  }

  const price = tour.peakPriceKes > 0 ? tour.peakPriceKes : tour.priceKes;
  const subtotal = Math.round(guests * price);
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  const userId = session?.userId ?? null;

  const newBooking = await TourBooking.create({
    tourId,
    userId,
    guestName,
    guestEmail,
    guestPhone,
    travelDate,
    guests,
    subtotalKes: subtotal,
    serviceFeeKes: serviceFee,
    totalKes: total,
    paymentMethod: "mpesa",
    status: "pending",
    specialRequests,
  });

  const ref = "TT-" + String(newBooking.id).padStart(5, "0");
  await TourBooking.updateOne({ _id: newBooking._id }, { $set: { ref } });

  return Response.json(
    {
      ok: true,
      id: newBooking.id,
      ref,
      status: "pending",
      totalKes: total,
    },
    { status: 201 }
  );
}
