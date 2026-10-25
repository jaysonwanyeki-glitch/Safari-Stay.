import { NextRequest } from "next/server";
import { getModels, type Models } from "@/db/models";
import type { TourDoc } from "@/db/models";
import type { QueryFilter } from "mongoose";

export const dynamic = "force-dynamic";

export type TourFilter = {
  region?: string;
  category?: string;
  maxPrice?: number;
  sort?: "recommended" | "price_asc" | "price_desc" | "rating";
};

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const filter: TourFilter = {
    region: sp.get("region") || undefined,
    category: sp.get("category") || undefined,
    maxPrice: Number(sp.get("maxPrice") ?? 0) || undefined,
    sort: (sp.get("sort") as TourFilter["sort"]) || undefined,
  };

  let models: Models;
  try {
    models = await getModels();
  } catch (err) {
    const e = err as Error & { code?: string };
    if (e.code === "DB_UNAVAILABLE") {
      return Response.json(
        { error: "Tours are not available right now — the database could not be reached." },
        { status: 503 },
      );
    }
    throw err;
  }
  const { Tour } = models;
  const query: QueryFilter<TourDoc> = { active: true };

  if (filter.region && filter.region !== "all") query.region = filter.region;
  if (filter.category && filter.category !== "all") query.category = filter.category;
  if (filter.maxPrice && filter.maxPrice > 0) query.priceKes = { $lte: filter.maxPrice };

  const sortSpec: [string, 1 | -1][] = [];
  switch (filter.sort) {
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
  return Response.json({ tours: rows });
}
