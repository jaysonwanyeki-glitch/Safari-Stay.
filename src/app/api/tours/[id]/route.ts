import { NextRequest } from "next/server";
import { getModels } from "@/db/models";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const tourId = Number(id);
  if (!Number.isInteger(tourId) || tourId <= 0) notFound();

  const { Tour, TourReview } = await getModels();

  const tour = await Tour.findOne({ id: tourId }).lean();
  if (!tour || !tour.active) notFound();

  const reviews = await TourReview.find({ tourId }).sort({ createdAt: -1 }).lean();

  return Response.json({ tour, reviews });
}
