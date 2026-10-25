import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTourBySlug, getTourReviews } from "@/lib/safari-tours-data";
import { formatKes, formatMonthYear } from "@/lib/format";
import { T } from "@/components/Localized";
import { getCurrentUser } from "@/lib/auth";
import TourDetailClient from "@/components/TourDetailClient";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) return { title: "Experience not found · SafariStay" };
  return {
    title: `${tour.title} · ${tour.locationName} · SafariStay`,
    description:
      tour.tagline ?? tour.description.slice(0, 155) + " — priced in Kenyan shillings.",
  };
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) notFound();

  const [reviews, user] = await Promise.all([
    getTourReviews(tour.id),
    (tour as never as { userId?: number }).userId != null
      ? null
      : getCurrentUser(),
  ]);

  return (
    <TourDetailClient tour={tour} reviews={reviews} user={user} />
  );
}
