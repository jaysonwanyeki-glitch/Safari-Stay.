import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export type CreateReviewInput = {
  tourId: number;
  rating: number;
  title?: string;
  comment: string;
};

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const tourIdRaw = sp.get("tourId");

  if (!tourIdRaw || !/^[1-9]\d*$/.test(tourIdRaw)) {
    return Response.json({ error: "tourId required" }, { status: 400 });
  }

  const tourId = Number(tourIdRaw);
  const { TourReview } = await getModels();
  const rows = await TourReview.find({ tourId }).sort({ createdAt: -1 }).lean();
  return Response.json({ reviews: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Signed in only" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tourId = Number(body.tourId);
  if (!Number.isInteger(tourId) || tourId <= 0) {
    return Response.json({ error: "Invalid tour" }, { status: 422 });
  }
  const rating = Number(body.rating);
  const title = typeof body.title === "string" ? body.title.trim() : undefined;
  const comment = String(body.comment ?? "").trim();

  if (!Number.isInteger(tourId) || tourId <= 0) {
    return Response.json({ error: "Invalid tour" }, { status: 422 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ error: "Rating 1-5" }, { status: 422 });
  }
  if (!comment || comment.length < 10) {
    return Response.json({ error: "Comment at least 10 chars" }, { status: 422 });
  }

  const { Tour, TourBooking, TourReview, User } = await getModels();

  const tour = await Tour.findOne({ id: tourId }).lean();
  if (!tour) return Response.json({ error: "Tour not found" }, { status: 404 });

  const userId = session.userId;

  const existing = await TourReview.findOne({ tourId, userId }).select({ id: 1 }).lean();
  if (existing) return Response.json({ error: "You already reviewed this tour" }, { status: 409 });

  const user = await User.findOne({ id: userId }).select({ name: 1, avatar: 1 }).lean();
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  const newReview = await TourReview.create({
    tourId,
    userId,
    authorName: user.name,
    authorAvatar: user.avatar ?? null,
    rating,
    title: title ?? null,
    comment,
    verifiedBooking: false,
    bookingId: null,
    helpfulCount: 0,
  });

  await Tour.updateOne({ id: tourId }, { $inc: { reviewsCount: 1 } });

  return Response.json({ ok: true, review: newReview }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Signed in only" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const reviewId = Number(body.reviewId);
  const rating = body.rating !== undefined ? Number(body.rating) : undefined;
  const title = body.title !== undefined ? String(body.title ?? "").trim() : undefined;
  const comment = body.comment !== undefined ? String(body.comment ?? "").trim() : undefined;

  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return Response.json({ error: "Invalid review" }, { status: 422 });
  }
  if (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return Response.json({ error: "Rating 1-5" }, { status: 422 });
  }
  if (comment !== undefined && (comment.length < 10)) {
    return Response.json({ error: "Comment at least 10 chars" }, { status: 422 });
  }

  const { TourReview } = await getModels();
  const review = await TourReview.findOne({ id: reviewId }).lean();
  if (!review) return Response.json({ error: "Review not found" }, { status: 404 });

  if (review.userId !== session.userId) return Response.json({ error: "Forbidden" }, { status: 403 });

  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (rating !== undefined) set.rating = rating;
  if (title !== undefined) set.title = title || null;
  if (comment !== undefined) set.comment = comment;

  await TourReview.updateOne({ id: reviewId }, { $set: set });

  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Signed in only" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const reviewId = Number(body.reviewId);
  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return Response.json({ error: "Invalid review" }, { status: 422 });
  }

  const { TourReview, Tour } = await getModels();
  const review = await TourReview.findOne({ id: reviewId }).lean();
  if (!review) return Response.json({ error: "Review not found" }, { status: 404 });

  if (review.userId !== session.userId) return Response.json({ error: "Forbidden" }, { status: 403 });

  await TourReview.deleteOne({ id: reviewId });
  await Tour.updateOne({ id: review.tourId }, { $inc: { reviewsCount: -1, rating: -review.rating } });

  return Response.json({ ok: true });
}
