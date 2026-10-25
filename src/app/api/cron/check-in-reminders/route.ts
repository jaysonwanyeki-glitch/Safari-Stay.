import { NextRequest, NextResponse } from "next/server";
import { getModels } from "@/db/models";
import { bookingRef } from "@/lib/format";
import { sendCheckInReminderEmail } from "@/lib/email";
import { hasEmailPrefByEmail } from "@/lib/email-prefs";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/check-in-reminders
 *
 * Runs daily (via Vercel cron) and sends reminder emails to guests checking
 * in tomorrow. Protected by CRON_SECRET so external calls are rejected.
 *
 * Vercel cron config (vercel.json):
 *   { "crons": [{ "path": "/api/cron/check-in-reminders", "schedule": "0 7 * * *" }] }
 *
 * This runs at 07:00 UTC daily — early morning in Kenya (EAT = UTC+3).
 */
export async function GET(req: NextRequest) {
  // ---- Auth: only Vercel cron or requests with the secret can call this ----
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ---- Find bookings checking in tomorrow ----
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfterTomorrow = new Date(now);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const dayAfterStr = dayAfterTomorrow.toISOString().slice(0, 10);

  const { Booking, Listing } = await getModels();

  const bookings = await Booking.find({
    status: "confirmed",
    checkIn: { $gte: tomorrowStr, $lt: dayAfterStr },
  })
    .select("id guestName guestEmail checkIn checkOut nights guests listingId")
    .lean();

  if (bookings.length === 0) {
    return NextResponse.json({
      message: "No check-in reminders to send",
      sent: 0,
      date: tomorrowStr,
    });
  }

  // Resolve the listing for each booking in one batched query so the email
  // body still carries the full listing details (title, amenities, host info).
  const listingIds = bookings.map((b) => b.listingId) as number[];
  const listingRows = await Listing.find({ id: { $in: listingIds } })
    .select(
      "id title locationName region hostName hostPhone checkInTime checkOutTime powerBackup waterSource wifiType",
    )
    .lean();
  const listingById = new Map<number, Record<string, unknown>>(
    listingRows.map((l) => [l.id as number, l]),
  );

  const rows = bookings.map((b) => ({
    ...b,
    listingTitle: listingById.get(b.listingId as number)?.title as string | undefined,
    listingLocation: listingById.get(b.listingId as number)?.locationName as string | undefined,
    listingRegion: listingById.get(b.listingId as number)?.region as string | undefined,
    hostName: listingById.get(b.listingId as number)?.hostName as string | undefined,
    hostPhone: listingById.get(b.listingId as number)?.hostPhone as string | undefined,
    checkInTime: listingById.get(b.listingId as number)?.checkInTime as string | undefined,
    checkOutTime: listingById.get(b.listingId as number)?.checkOutTime as string | undefined,
    powerBackup: listingById.get(b.listingId as number)?.powerBackup as string | undefined,
    waterSource: listingById.get(b.listingId as number)?.waterSource as string | undefined,
    wifiType: listingById.get(b.listingId as number)?.wifiType as string | undefined,
  }));

  // ---- Send reminders (non-blocking, with error tracking) ----
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of rows) {
    const prefOk = await hasEmailPrefByEmail(
      row.guestEmail.toLowerCase().trim(),
      "checkin_reminder",
    );
    if (prefOk?.optedIn === false) {
      skipped++;
      continue;
    }

    const result = await sendCheckInReminderEmail({
      guestName: row.guestName,
      guestEmail: row.guestEmail,
      ref: bookingRef(row.id),
      listingTitle: row.listingTitle ?? "",
      listingLocation: row.listingLocation ?? "",
      listingRegion: row.listingRegion ?? "",
      checkIn: row.checkIn,
      checkOut: row.checkOut,
      nights: row.nights,
      guests: row.guests,
      hostName: row.hostName ?? "",
      hostPhone: row.hostPhone ?? null,
      checkInTime: row.checkInTime ?? "2:00 PM",
      checkOutTime: row.checkOutTime ?? "10:00 AM",
      powerBackup: row.powerBackup ?? "grid",
      waterSource: row.waterSource ?? "municipal",
      wifiType: row.wifiType ?? "none",
    });

    if (result.ok) {
      sent++;
    } else {
      failed++;
      console.error(
        `[cron] Failed to send reminder for booking ${row.id}:`,
        result.error,
      );
    }
  }

  console.log(
    `[cron] Check-in reminders for ${tomorrowStr}: ${sent} sent, ${failed} failed, ${skipped} skipped, ${rows.length} total`,
  );

  return NextResponse.json({
    message: `Sent ${sent} check-in reminder${sent !== 1 ? "s" : ""}`,
    sent,
    failed,
    skipped,
    total: rows.length,
    date: tomorrowStr,
  });
}
