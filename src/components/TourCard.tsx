"use client";

import Link from "next/link";
import type { PublicTour } from "@/lib/safari-tours-data";
import { formatKes } from "@/lib/format";
import { useT } from "@/components/Localized";
import SmartImage from "@/components/SmartImage";
import { StarIcon } from "@/components/icons";

function categoryEmoji(category: string): string {
  const emoji: Record<string, string> = {
    safari: "🦁",
    wildlife: "🐘",
    beach: "🏖️",
    cultural: "🎭",
    hiking: "🥾",
    adventure: "🏎️",
    birding: "🐦",
    wellness: "🧘",
    food: "🍽️",
    cycling: "🚴",
    nightlife: "🌙",
  };
  return emoji[category] ?? "🎯";
}

export default function TourCard({ tour }: { tour: PublicTour }) {
  const t = useT();
  const primaryImage = tour.imageUrls[0] ?? "";
  const price = tour.peakPriceKes > 0 ? tour.peakPriceKes : tour.priceKes;

  return (
    <Link
      href={`/tours/${tour.slug}`}
      className="group block rounded-2xl border border-sand-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-brand hover:shadow-lg"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-sand-100">
        {primaryImage && (
          <SmartImage
            src={primaryImage}
            alt={tour.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold shadow-sm">
            {categoryEmoji(tour.category)} {tour.category}
          </span>
          {tour.difficulty && (
            <span className="rounded-full bg-ink/85 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
              {tour.difficulty}
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3">
          <span className="rounded-full bg-white/95 px-3 py-1 text-sm font-extrabold shadow-sm">
            {formatKes(price)} <span className="font-normal text-sand-600">/ pax</span>
          </span>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-xs font-semibold text-brand capitalize">
          {tour.locationName}, {tour.region}
        </p>
        <h3 className="mt-1 text-lg font-extrabold leading-tight">{tour.title}</h3>
        {tour.tagline && <p className="mt-1 text-sm text-sand-600">{tour.tagline}</p>}
        <p className="mt-2 text-xs text-sand-600">
          {tour.durationHours} hrs · {t("tours.maxGuests")} {tour.maxGuests}
          {tour.minAge > 0 ? ` · ${t("tours.minAge")} ${tour.minAge}` : ""}
        </p>
        <div className="mt-2 flex items-center gap-1">
          <StarIcon className="h-4 w-4 text-ink" />
          <span className="text-sm font-bold text-ink">{tour.rating.toFixed(1)}</span>
          <span className="text-sm text-sand-600">({tour.reviewsCount})</span>
        </div>
      </div>
    </Link>
  );
}
