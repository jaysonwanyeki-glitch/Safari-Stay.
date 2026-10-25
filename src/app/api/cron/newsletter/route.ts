import { NextRequest, NextResponse } from "next/server";
import { getModels } from "@/db/models";
import { sendNewsletterEmail, getBaseUrl } from "@/lib/email";
import { getOrCreateUnsubscribeToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/newsletter
 *
 * Monthly newsletter — sends new listings, deals, and editor's picks to all
 * verified users. Runs on the 1st of every month at 09:00 UTC (12:00 PM EAT).
 *
 * Protected by CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  // ---- Auth ----
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const month = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

  const { Listing, User } = await getModels();

  // ---- Find new listings (created in the last 30 days) ----
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const newListings = await Listing.find({ createdAt: { $gte: thirtyDaysAgo } })
    .sort({ createdAt: -1 })
    .limit(4)
    .lean();

  // ---- Find deals (listings with active discounts) ----
  const deals = await Listing.find({ $or: [{ monthlyDiscountPct: { $gt: 0 } }, { groupDiscountPct: { $gt: 0 } }] })
    .sort({ rating: -1 })
    .limit(4)
    .lean();

  // ---- Find featured / top-rated ----
  const featured = await Listing.find({ featured: true })
    .sort({ rating: -1 })
    .limit(4)
    .lean();

  // ---- Stats ----
  const totalListings = await Listing.countDocuments();
  const totalRegions = (await Listing.distinct("region").lean()) as unknown as number;
  const totalRegionsCount = Array.isArray(totalRegions) ? totalRegions.length : 0;

  // Nothing to newsletter about?
  if (newListings.length === 0 && deals.length === 0 && featured.length === 0) {
    return NextResponse.json({
      message: "No new content for newsletter this month",
      sent: 0,
      month,
    });
  }

  // ---- Get all verified users who are opted in to newsletters ----
  const allUsers = await User.find({ emailVerified: true, newsletterOptIn: true })
    .select("id email name")
    .lean();

  if (allUsers.length === 0) {
    return NextResponse.json({
      message: "No verified users to send newsletter to",
      sent: 0,
      month,
    });
  }

  // ---- Build newsletter data (same for all recipients) ----
  const mapListing = (l: (typeof newListings)[number]) => ({
    title: l.title,
    slug: l.slug,
    locationName: l.locationName,
    region: l.region,
    pricePerNight: l.pricePerNight,
    rating: Number(l.rating),
    reviewsCount: l.reviewsCount,
    imageUrl: ((l.imageUrls?.[0] ?? "").replace(/w=\d+/, "w=500").replace(/h=\d+/, "h=300")),
  });

  const newsletterData = {
    month,
    newListings: newListings.map(mapListing),
    deals: deals.map((d) => ({
      ...mapListing(d),
      discount: d.monthlyDiscountPct > 0
        ? `${d.monthlyDiscountPct}% off monthly stays`
        : d.groupDiscountPct > 0
          ? `${d.groupDiscountPct}% off group bookings`
          : undefined,
    })),
    featured: featured.map(mapListing),
    totalListings,
    totalRegions: totalRegionsCount,
  };

  // ---- Send to all opted-in users ----
  const baseUrl = getBaseUrl();
  let sent = 0;
  let failed = 0;

  for (const user of allUsers) {
    // Generate a per-user unsubscribe URL
    const unsubToken = await getOrCreateUnsubscribeToken(user.id);
    const unsubscribeUrl = `${baseUrl}/api/auth/unsubscribe?token=${unsubToken}&action=unsubscribe`;

    const result = await sendNewsletterEmail(user.email, {
      ...newsletterData,
      unsubscribeUrl,
    });
    if (result.ok) {
      sent++;
    } else {
      failed++;
      console.error(`[cron] Newsletter failed for ${user.email}:`, result.error);
    }
  }

  console.log(
    `[cron] Newsletter ${month}: ${sent} sent, ${failed} failed, ${allUsers.length} total users`,
  );

  return NextResponse.json({
    message: `Sent newsletter to ${sent} user${sent !== 1 ? "s" : ""}`,
    sent,
    failed,
    total: allUsers.length,
    newListings: newListings.length,
    deals: deals.length,
    featured: featured.length,
    month,
  });
}
