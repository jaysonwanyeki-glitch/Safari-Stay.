import Link from "next/link";
import type { Metadata } from "next";
import { getTours } from "@/lib/safari-tours-data";
import { T } from "@/components/Localized";
import TourCard from "@/components/TourCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kenya tours & safaris · SafariStay adventures",
  description:
    "Book day tours, safaris, hikes and cultural experiences across Kenya — from Maasai Mara game drives to Diani quad biking, all priced in Kenyan shillings.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const pick = (k: string) =>
    typeof sp[k] === "string" ? sp[k] : undefined;

  const filter = {
    region: pick("region"),
    category: pick("category"),
    maxPrice: pick("maxPrice"),
    sort: pick("sort") as "recommended" | "price_asc" | "price_desc" | "rating" | undefined,
  };

  let tours: Awaited<ReturnType<typeof getTours>> = [];
  let dbOk = true;
  try {
    tours = await getTours({
      region: filter.region,
      category: filter.category,
      maxPrice: filter.maxPrice ? Number(filter.maxPrice) : undefined,
      sort: filter.sort,
    });
  } catch (err) {
    const e = err as Error & { code?: string };
    if (e.code === "DB_UNAVAILABLE" || e.message === "MongoDB is not available") {
      dbOk = false;
      tours = [];
    } else {
      throw err;
    }
  }

  const heading =
    filter.region && filter.region !== "all"
      ? `${filter.region} tours`
      : filter.category && filter.category !== "all"
      ? `${filter.category} experiences`
      : "Kenya tours & experiences";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6">
      <div className="mb-8">
        {!dbOk ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            ⚠️ Tours are temporarily unavailable — the booking database could not be reached. Please try again in a moment.
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              <T k="tours.title" />
            </h1>
            <p className="mt-2 max-w-2xl text-sand-700">
              <T k="tours.sub" />
            </p>
          </>
        )}
      </div>

      {tours.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-sand-400 py-20 text-center">
          <p className="text-5xl">🦁</p>
          <h2 className="mt-3 text-xl font-bold">No tours match those filters</h2>
          <p className="mt-1 text-sand-600"><T k="tours.noToursSub" /></p>
          <Link
            href="/tours"
            className="mt-4 brand-bg rounded-full px-6 py-2.5 text-sm font-bold text-white"
          >
            <T k="tours.clearFilters" />
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-2">
            <Link
              href="/tours"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.all" />
            </Link>
            <Link
              href="/tours?category=safari"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.safari" />
            </Link>
            <Link
              href="/tours?category=wildlife"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.wildlife" />
            </Link>
            <Link
              href="/tours?category=beach"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.beach" />
            </Link>
            <Link
              href="/tours?category=cultural"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.cultural" />
            </Link>
            <Link
              href="/tours?category=hiking"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.hiking" />
            </Link>
            <Link
              href="/tours?category=adventure"
              className="rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:border-brand"
            >
              <T k="tours.cat.adventure" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
