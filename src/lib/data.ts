import { getModels, type ListingDoc } from "@/db/models";
import { haversineKm, matchesNear, siteCoordsFor } from "@/lib/nearby";
import type { QueryFilter } from "mongoose";

/** A listing with numeric fields parsed for clean client usage. */
export type PublicListing = {
  id: number;
  title: string;
  slug: string;
  description: string;
  propertyType: string;
  roomType: string;
  priceTier: string;
  landmark: string | null;
  hostName: string;
  hostSince: number;
  hostBio: string | null;
  superhost: boolean;
  hostPhone: string | null;
  powerBackup: string;
  waterSource: string;
  wifiType: string;
  monthlyDiscountPct: number;
  groupDiscountPct: number;
  airportTransferKes: number;
  pricePerNight: number;
  peakPricePerNight: number;
  cleaningFee: number;
  checkInTime: string;
  checkOutTime: string;
  website: string | null;
  locationName: string;
  region: string;
  county: string | null;
  latitude: number;
  longitude: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  maxGuests: number;
  amenities: string[];
  highlights: string[] | null;
  imageUrls: string[];
  rating: number;
  reviewsCount: number;
  featured: boolean;
  /** Straight-line distance to the searched place (km) — set by radius search. */
  distanceKm?: number;
};

export type PublicReview = {
  id: number;
  guestName: string;
  avatar: string | null;
  photo: string | null;
  rating: number;
  comment: string;
  stayedOn: string;
};

export type BookedRange = {
  checkIn: string;
  checkOut: string;
};

export type ListingMarker = {
  id: number;
  slug: string;
  title: string;
  pricePerNight: number;
  latitude: number;
  longitude: number;
};

export type ListSort =
  | "recommended"
  | "price_asc"
  | "price_desc"
  | "rating"
  | "reviews";

export type ListFilter = {
  region?: string;
  type?: string;
  tier?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  /** Free-text search — matches titles, places AND nearby conservancies/sites. */
  q?: string;
  /** "Near" filter — matches the listing's nearby conservancies & sites. */
  near?: string;
  sort?: ListSort;
};

type ListingRow = ListingDoc;

function toPublic(row: ListingRow): PublicListing {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    propertyType: row.propertyType,
    roomType: row.roomType,
    priceTier: row.priceTier,
    landmark: row.landmark,
    hostName: row.hostName,
    hostSince: row.hostSince,
    hostBio: row.hostBio,
    superhost: row.superhost,
    hostPhone: row.hostPhone,
    powerBackup: row.powerBackup,
    waterSource: row.waterSource,
    wifiType: row.wifiType,
    monthlyDiscountPct: row.monthlyDiscountPct,
    groupDiscountPct: row.groupDiscountPct,
    airportTransferKes: row.airportTransferKes,
    pricePerNight: row.pricePerNight,
    peakPricePerNight: row.peakPricePerNight,
    cleaningFee: row.cleaningFee,
    checkInTime: row.checkInTime,
    checkOutTime: row.checkOutTime,
    website: row.website,
    locationName: row.locationName,
    region: row.region,
    county: row.county,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    bedrooms: row.bedrooms,
    beds: row.beds,
    bathrooms: Number(row.bathrooms),
    maxGuests: row.maxGuests,
    amenities: row.amenities ?? [],
    highlights: row.highlights ?? null,
    imageUrls: row.imageUrls ?? [],
    rating: Number(row.rating),
    reviewsCount: row.reviewsCount,
    featured: row.featured,
  };
}

export async function getListings(filter: ListFilter = {}): Promise<PublicListing[]> {
  const { Listing } = await getModels();
  const query: QueryFilter<ListingDoc> = {};

  if (filter.region && filter.region !== "all") query.region = filter.region;
  if (filter.type && filter.type !== "all") query.propertyType = filter.type;
  if (filter.tier && filter.tier !== "all") query.priceTier = filter.tier;
  if (filter.guests && filter.guests > 0) {
    query.maxGuests = { $gte: filter.guests };
  }
  const price: Record<string, number> = {};
  if (filter.minPrice && filter.minPrice > 0) price.$gte = filter.minPrice;
  if (filter.maxPrice && filter.maxPrice > 0) price.$lte = filter.maxPrice;
  if (Object.keys(price).length > 0) query.pricePerNight = price;

  const sort = filter.sort ?? "recommended";
  const sortSpec: [string, 1 | -1][] = [];
  switch (sort) {
    case "price_asc":
      sortSpec.push(["pricePerNight", 1]);
      break;
    case "price_desc":
      sortSpec.push(["pricePerNight", -1]);
      break;
    case "rating":
      sortSpec.push(["rating", -1], ["reviewsCount", -1]);
      break;
    case "reviews":
      sortSpec.push(["reviewsCount", -1]);
      break;
    default:
      sortSpec.push(["featured", -1], ["rating", -1], ["reviewsCount", -1]);
  }

  const rows = await Listing.find(query).sort(sortSpec).lean();
  let items = rows.map(toPublic);

  // Text & "near" matching runs in memory against the full row set — the
  // catalogue is small and the nearby sites live in code (src/lib/nearby.ts),
  // not the database. Free-text q also matches conservancy/site names, so
  // "Naboisho" or "Hells Gate" in the search box finds the stays near them.
  const q = filter.q?.trim().toLowerCase();
  if (q) {
    items = items.filter((l) =>
      [l.title, l.locationName, l.region, l.county ?? "", l.landmark ?? "", l.description]
        .some((f) => f.toLowerCase().includes(q)) || matchesNear(l.slug, q),
    );
  }
  // "Near …" radius search. When the place has coordinates, results are the
  // stays whose curated nearby-sites list mentions it (the honest "this stay is
  // beside it" links) PLUS any stay within ~12 km of the place — sorted by
  // distance, so the closest appear first. If nothing is within range, we fall
  // back to the closest stays in the whole catalogue so the search still helps.
  const near = filter.near?.trim().toLowerCase();
  if (near) {
    const coords = siteCoordsFor(near);
    const withDist = items.map((l) => ({
      ...l,
      distanceKm: coords ? haversineKm(coords, { lat: l.latitude, lng: l.longitude }) : undefined,
    }));
    const curated = withDist.filter(
      (l) =>
        matchesNear(l.slug, near) ||
        (l.landmark ?? "").toLowerCase().includes(near) ||
        l.locationName.toLowerCase().includes(near),
    );
    if (coords) {
      const seen = new Set(curated.map((l) => l.id));
      const within = withDist.filter(
        (l) => !seen.has(l.id) && l.distanceKm != null && l.distanceKm <= 12,
      );
      let result = [...curated, ...within];
      if (result.length === 0) {
        // Nothing within ~12 km — suggest the closest stays to the place.
        result = [...withDist]
          .sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
          .slice(0, 5);
      }
      result.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
      items = result;
    } else {
      items = curated;
    }
  }

  return items;
}

export async function getFeaturedListings(limit = 8): Promise<PublicListing[]> {
  const { Listing } = await getModels();
  const rows = await Listing.find({ featured: true }).sort({ rating: -1 }).limit(limit).lean();
  return rows.map(toPublic);
}

/** Cheapest stays first — powers the "Budget" rail. */
export async function getBudgetListings(limit = 8): Promise<PublicListing[]> {
  const { Listing } = await getModels();
  const rows = await Listing.find().sort({ pricePerNight: 1 }).limit(limit).lean();
  return rows.map(toPublic);
}

/** Premium stays — powers the "Luxury" rail. */
export async function getLuxuryListings(limit = 8): Promise<PublicListing[]> {
  const { Listing } = await getModels();
  const rows = await Listing.find({ priceTier: "luxury" })
    .sort({ rating: -1 })
    .limit(limit)
    .lean();
  return rows.map(toPublic);
}

export async function getListingBySlug(slug: string): Promise<PublicListing | null> {
  const { Listing } = await getModels();
  const row = await Listing.findOne({ slug }).lean();
  if (!row) return null;
  return toPublic(row);
}

/** All booking date ranges for a listing — powers the availability strip.
 * Cancelled bookings are excluded: cancelling frees the dates again. */
export async function getBookedRanges(listingId: number): Promise<BookedRange[]> {
  const { Booking } = await getModels();
  const rows = await Booking.find({ listingId, status: { $ne: "cancelled" } })
    .select({ checkIn: 1, checkOut: 1 })
    .lean();
  return rows;
}


export async function getReviewsForListing(listingId: number): Promise<PublicReview[]> {
  const { Review } = await getModels();
  const rows = await Review.find({ listingId }).sort({ id: -1 }).lean();
  return rows.map((r) => ({
    id: r.id,
    guestName: r.guestName,
    avatar: r.avatar,
    photo: r.photo,
    rating: r.rating,
    comment: r.comment,
    stayedOn: r.stayedOn,
  }));
}

export async function getNearbyListings(
  listing: PublicListing,
  limit = 4,
): Promise<PublicListing[]> {
  const { Listing } = await getModels();
  const rows = await Listing.find({ region: listing.region })
    .sort({ rating: -1 })
    .limit(limit + 1)
    .lean();

  const filtered = rows
    .filter((r) => r.id !== listing.id)
    .map(toPublic)
    .slice(0, limit);

  if (filtered.length >= limit) return filtered;

  const extra = await Listing.find().sort({ rating: -1 }).limit(limit * 2).lean();

  const seen = new Set<number>([listing.id, ...filtered.map((f) => f.id)]);
  for (const r of extra) {
    if (filtered.length >= limit) break;
    if (!seen.has(r.id)) {
      filtered.push(toPublic(r));
      seen.add(r.id);
    }
  }
  return filtered;
}

export async function getRegionCounts(): Promise<Record<string, number>> {
  const { Listing } = await getModels();
  const rows = await Listing.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$region", count: { $sum: 1 } } },
  ]);
  const map: Record<string, number> = {};
  for (const r of rows) map[r._id] = r.count;
  return map;
}

export async function getListingStats(): Promise<{ stays: number; regions: number; parks: number }> {
  const { Listing } = await getModels();
  const [stays, regions, parks] = await Promise.all([
    Listing.countDocuments(),
    Listing.distinct("region").then((r) => r.length),
    Listing.distinct("locationName").then((r) => r.length),
  ]);
  return { stays, regions, parks };
}

export function toMarkers(items: PublicListing[]): ListingMarker[] {
  return items.map((l) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    pricePerNight: l.pricePerNight,
    latitude: l.latitude,
    longitude: l.longitude,
  }));
}
