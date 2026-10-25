import CinematicForestHero from "@/components/CinematicForestHero";
import HomeMarquees from "@/components/HomeMarquees";
import TourCard from "@/components/TourCard";
import { getFeaturedTours } from "@/lib/safari-tours-data";
import type { PublicTour } from "@/lib/safari-tours-data";

export default async function Home() {
  let featured: PublicTour[] = [];
  try {
    featured = await getFeaturedTours(3);
  } catch {
    featured = [];
  }

  return (
    <>
      {/* Full-screen cinematic forest welcome */}
      <CinematicForestHero />
      <HomeMarquees />

      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14" aria-labelledby="featured-heading">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-[11px] font-bold tracking-widest text-brand uppercase">
                Continue the safari
              </span>
              <h2 id="featured-heading" className="font-display text-2xl sm:text-4xl font-extrabold text-ink mt-1">
                Most Loved Kenyan Safaris
              </h2>
            </div>
            <a href="/tours" className="text-sm font-bold text-brand hover:underline">
              View all safaris &rarr;
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
