import { getModels, type Models, type TourDoc, type TourReviewDoc } from "@/db/models";

export type PublicTour = {
  id: number;
  title: string;
  slug: string;
  tagline: string | null;
  description: string;
  category: string;
  difficulty: string;
  locationName: string;
  region: string;
  county: string | null;
  latitude: number | null;
  longitude: number | null;
  durationHours: number;
  priceKes: number;
  peakPriceKes: number;
  included: string[];
  excluded: string[];
  itinerary: { title: string; detail: string }[];
  highlights: string[];
  imageUrls: string[];
  maxGuests: number;
  minAge: number;
  schedule: string[];
  departures: { date: string; capacity: number; booked: number }[];
  guideName: string | null;
  guideBio: string | null;
  guideLanguages: string[];
  meetingPoint: string | null;
  paymentOptions: string[];
  priceTier: string;
  rating: number;
  reviewsCount: number;
  featured: boolean;
  active: boolean;
  createdAt: Date;
};

export type PublicTourReview = {
  id: number;
  tourId: number;
  authorName: string;
  authorAvatar: string | null;
  rating: number;
  title: string | null;
  comment: string;
  verifiedBooking: boolean;
  bookingId: number | null;
  helpfulCount: number;
  createdAt: Date;
};

function toPublic(row: TourDoc): PublicTour {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    difficulty: row.difficulty,
    locationName: row.locationName,
    region: row.region,
    county: row.county,
    latitude: row.latitude,
    longitude: row.longitude,
    durationHours: row.durationHours,
    priceKes: row.priceKes,
    peakPriceKes: row.peakPriceKes,
    included: row.included ?? [],
    excluded: row.excluded ?? [],
    itinerary: row.itinerary ?? [],
    highlights: row.highlights ?? [],
    imageUrls: row.imageUrls ?? [],
    maxGuests: row.maxGuests,
    minAge: row.minAge,
    schedule: row.schedule ?? [],
    departures: row.departures ?? [],
    guideName: row.guideName,
    guideBio: row.guideBio,
    guideLanguages: row.guideLanguages ?? [],
    meetingPoint: row.meetingPoint,
    paymentOptions: row.paymentOptions ?? [],
    priceTier: row.priceTier,
    rating: Number(row.rating),
    reviewsCount: row.reviewsCount,
    featured: row.featured,
    active: row.active,
    createdAt: row.createdAt,
  };
}

export async function getTours({
  region,
  category,
  maxPrice,
  sort = "recommended",
}: {
  region?: string;
  category?: string;
  maxPrice?: number;
  sort?: "recommended" | "price_asc" | "price_desc" | "rating";
} = {}): Promise<PublicTour[]> {
  let models: Models;
  try {
    models = await getModels();
  } catch (err) {
    const e = err as Error & { code?: string };
    if (e.code === "DB_UNAVAILABLE") {
      throw new Error("MongoDB is not available");
    }
    throw err;
  }
  const { Tour } = models;
  const query: Record<string, unknown> = { active: true };

  if (region && region !== "all") query.region = region;
  if (category && category !== "all") query.category = category;
  if (maxPrice && maxPrice > 0) query.priceKes = { $lte: maxPrice };

  const sortSpec: [string, 1 | -1][] = [];
  switch (sort) {
    case "price_asc":
      sortSpec.push(["priceKes", 1]);
      break;
    case "price_desc":
      sortSpec.push(["priceKes", -1]);
      break;
    case "rating":
      sortSpec.push(["rating", -1], ["reviewsCount", -1]);
      break;
    default:
      sortSpec.push(["featured", -1], ["rating", -1]);
  }

  const rows = await Tour.find(query).sort(sortSpec).lean();
  return rows.map(toPublic);
}

export async function getTourBySlug(slug: string): Promise<PublicTour | null> {
  const { Tour } = await getModels();
  const row = await Tour.findOne({ slug }).lean();
  if (!row) return null;
  return toPublic(row);
}

export async function getTourById(id: number): Promise<PublicTour | null> {
  const { Tour } = await getModels();
  const row = await Tour.findOne({ id }).lean();
  if (!row) return null;
  return toPublic(row);
}

export async function getTourReviews(tourId: number): Promise<PublicTourReview[]> {
  const { TourReview } = await getModels();
  const rows = await TourReview.find({ tourId }).sort({ createdAt: -1 }).lean();
  return rows.map((r) => ({
    id: r.id,
    tourId: r.tourId,
    authorName: r.authorName,
    authorAvatar: r.authorAvatar,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    verifiedBooking: r.verifiedBooking,
    bookingId: r.bookingId,
    helpfulCount: r.helpfulCount,
    createdAt: r.createdAt,
  }));
}

export async function getFeaturedTours(limit = 6): Promise<PublicTour[]> {
  const { Tour } = await getModels();
  const rows = await Tour.find({ active: true, featured: true })
    .sort({ rating: -1 })
    .limit(limit)
    .lean();
  return rows.map(toPublic);
}
