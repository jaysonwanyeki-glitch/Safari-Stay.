import { NextRequest, NextResponse } from "next/server";
import { getModels } from "@/db/models";
import { bookingRef } from "@/lib/format";
import { sendReviewReminderEmail } from "@/lib/email";
import { hasEmailPrefByEmail } from "@/lib/email-prefs";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/review-reminders
 *
 * Runs daily and sends review-reminder emails to guests who checked out
 * 2 days ago. Protected by CRON_SECRET.
 *
 * Vercel cron: "0 8 * * *" — runs at 08:00 UTC daily (11:00 AM EAT).
 */
export async function GET(req: NextRequest) {
  // ---- Auth ----
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ---- Find bookings that checked out 2 days ago ----
  const now = new Date();
  const twoDaysAgo = new Date(now);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  const threeDaysAgo = new Date(now);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const twoDaysAgoStr = twoDaysAgo.toISOString().slice(0, 10);
  const threeDaysAgoStr = threeDaysAgo.toISOString().slice(0, 10);

  // We want confirmed bookings whose checkOut == 2 days ago.
  // Exclude cancelled bookings (no point reviewing a cancelled stay).
  const { Booking, Listing } = await getModels();

  const bookings = await Booking.find({
    status: "confirmed",
    checkOut: { $gte: twoDaysAgoStr, $lt: threeDaysAgoStr },
  })
    .select(
      "id guestName guestEmail checkOut nights listingId",
    )
    .lean();

  if (bookings.length === 0) {
    return NextResponse.json({
      message: "No review reminders to send",
      sent: 0,
      date: twoDaysAgoStr,
    });
  }

  // Resolve the listing for each booking in one batched query.
  const listingRows = await Listing.find({
    id: { $in: bookings.map((b) => b.listingId as number) },
  })
    .select("id title locationName slug")
    .lean();
  const listingById = new Map<number, Record<string, unknown>>(
    listingRows.map((l) => [l.id as number, l]),
  );

  const rows = bookings.map((b) => ({
    ...b,
    listingTitle: listingById.get(b.listingId as number)?.title as string | undefined,
    listingLocation: listingById.get(b.listingId as number)?.locationName as string | undefined,
    listingSlug: listingById.get(b.listingId as number)?.slug as string | undefined,
  }));

  // ---- Send reminders ----
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of rows) {
    const prefOk = await hasEmailPrefByEmail(
      row.guestEmail.toLowerCase().trim(),
      "review_reminder",
    );
    if (prefOk?.optedIn === false) {
      skipped++;
      continue;
    }

    const result = await sendReviewReminderEmail({
      guestName: row.guestName,
      guestEmail: row.guestEmail,
      ref: bookingRef(row.id),
      listingTitle: row.listingTitle ?? "",
      listingLocation: row.listingLocation ?? "",
      listingSlug: row.listingSlug ?? "",
      checkOut: row.checkOut,
      nights: row.nights,
    });

    if (result.ok) {
      sent++;
    } else {
      failed++;
      console.error(
        `[cron] Failed to send review reminder for booking ${row.id}:`,
        result.error,
      );
    }
  }

  console.log(
    `[cron] Review reminders for ${twoDaysAgoStr}: ${sent} sent, ${failed} failed, ${skipped} skipped, ${rows.length} total`,
  );

  return NextResponse.json({
    message: `Sent ${sent} review reminder${sent !== 1 ? "s" : ""}`,
    sent,
    failed,
    skipped,
    total: rows.length,
    date: twoDaysAgoStr,
  });
}
