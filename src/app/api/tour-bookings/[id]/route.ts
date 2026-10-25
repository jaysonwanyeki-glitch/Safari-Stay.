import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { bookingRef } from "@/lib/format";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return Response.json({ error: "Invalid booking" }, { status: 400 });
  }

  const { TourBooking, Tour } = await getModels();
  const booking = await TourBooking.findOne({ id: bookingId }).lean();
  if (!booking) return Response.json({ error: "Booking not found" }, { status: 404 });

  const tour = await Tour.findOne({ id: booking.tourId }).select({ title: 1, slug: 1, locationName: 1 }).lean();

  return Response.json({
    booking: {
      ...booking,
      tourTitle: tour?.title ?? "",
      tourSlug: tour?.slug ?? "",
      tourLocation: tour?.locationName ?? "",
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Signed in only" }, { status: 401 });

  const { id } = await params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return Response.json({ error: "Invalid booking" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { TourBooking } = await getModels();
  const booking = await TourBooking.findOne({ id: bookingId }).lean();
  if (!booking) return Response.json({ error: "Booking not found" }, { status: 404 });

  const isOwner = booking.userId === session.userId || booking.guestEmail === session.email;
  if (!isOwner) return Response.json({ error: "Forbidden" }, { status: 403 });

  const action = String(body.action ?? "").trim();

  if (action === "cancel") {
    if (booking.status === "cancelled" || booking.status === "completed") {
      return Response.json({ error: "Cannot cancel" }, { status: 409 });
    }
    await TourBooking.updateOne({ id: bookingId }, { $set: { status: "cancelled", cancelledAt: new Date() } });
    return Response.json({ ok: true, status: "cancelled" });
  }

  if (action === "update-details") {
    const guestName = String(body.guestName ?? "").trim();
    const guestPhone = String(body.guestPhone ?? "").trim();
    if (!guestName || guestName.length < 2) return Response.json({ error: "Name required" }, { status: 422 });
    if (!/^(?:254|\+254|0)\d{8}$/.test(guestPhone.replace(/\s/g, ""))) {
      return Response.json({ error: "Valid Kenyan phone required" }, { status: 422 });
    }
    await TourBooking.updateOne({ id: bookingId }, { $set: { guestName, guestPhone } });
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
}
