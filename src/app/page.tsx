import TourCard from "@/components/TourCard";
import { getTours } from "@/lib/safari-tours-data";
import SafariBackground from "@/components/SafariBackground";

export default async function Home() {
  let tours: typeof import("@/lib/safari-tours-data").PublicTour[] = [];
  try {
    tours = await getTours();
  } catch {
    tours = [];
  }

  // renderHomePage determines what appears on the hero + featured section
  const {
    heroTitle,
    heroSubtitle,
    ctaText,
    ctaHref,
    featuredTours,
    showFeatured,
  } = renderHomePage(tours, "/");

  return (
    <>
      <SafariBackground />

      {/* Hero section with tour tease */}
      <section className="relative min-h-[60vh] max-h-[70vh] overflow-hidden flex items-center justify-center px-4 sm:px-6">
        <div className="absolute inset-0">
          <SafariBackground />
        </div>

        <div className="relative z-10 text-center max-w-4xl mx-auto">
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-ink mb-4 leading-tight">
            {heroTitle}
          </h1>
          <p className="text-[18px] text-savannaGold/90 mb-8 max-w-2xl mx-auto">
            {heroSubtitle}
          </p>

          {showFeatured && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          )}

          <div className="mt-8">
            <a href={ctaHref} className="bg-ochre text-white px-6 py-3 rounded-full font-bold text-sm tracking-wider hover:bg-ochreDark transition">
              {ctaText}
            </a>
          </div>
        </div>
      </section>

      {/* Most Loved Kenyan Safaris section */}
      {showFeatured && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16" aria-labelledby="featured-heading">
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
            {featuredTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/* -- Home page hero / featured logic -- */

type PublicTour = {
  id: string;
  title: string;
  slug: string;
  locationName: string;
  cover: string[];
  priceKsh: number;
  originalKsh?: number;
  duration: string;
  difficulty: string;
  rating: number;
  reviewCount: number;
  summary: string;
  description: string;
  itinerary: string[];
  guides: string[];
  availableDates: string[];
  gallery?: string[];
};

function renderHomePage(
  tours: PublicTour[],
  _pathname: string
) {
  // On the home page (always / when this component renders), show the full hero + featured tours
  if (tours.length === 0) {
    return {
      heroTitle: "Wild Awaits",
      heroSubtitle:
        "Discover Kenya's most beloved safari circuits — from the Great Migration to coastal Diani sands.",
      ctaText: "View All Safaris",
      ctaHref: "/tours",
      featuredTours: [],
      showFeatured: true,
    };
  }

  // Sort tours by rating (highest first), then by review count
  const sorted = [...tours].sort(
    (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount
  );

  // Always show exactly 9 tours on the homepage (or fewer if less exist)
  const nineTours = sorted.slice(0, 9);

  // Build a diverse showcase: pick 1–2 from each major region if possible
  const regionMap: Record<string, PublicTour[]> = {};
  nineTours.forEach((t) => {
    const key = t.locationName.split(" ")[0];
    if (!regionMap[key]) regionMap[key] = [];
    regionMap[key].push(t);
  });

  // Priority order for regional representation
  const priorityOrder = [
    "Maasai Mara",
    "Amboseli",
    "Diani",
    "Lamu",
    "Mount Kenya",
    "Samburu",
    "Tsavo",
    "Nakuru",
    "Nairobi",
  ];

  const usedIds = new Set<string>();

  // Pick at most 1 per region in priority order
  for (const region of priorityOrder) {
    const regionTours = (regionMap[region] || []).filter(
      (t) => !usedIds.has(t.id)
    );
    if (regionTours.length > 0) {
      featured.push(regionTours[0]);
      usedIds.add(regionTours[0].id);
    }
    if (featured.length >= 9) break;
  }

  // Fill remaining slots with highest-rated unused tours
  const remaining = nineTours.filter((t) => !usedIds.has(t.id));
  const remainingSorted = remaining.sort(
    (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount
  );
  for (const t of remainingSorted) {
    if (featured.length >= 9) break;
    featured.push(t);
    usedIds.add(t.id);
  }

  return {
    heroTitle: "Wild Awaits",
    heroSubtitle:
      "Discover Kenya's most beloved safari circuits — from the Great Migration to coastal Diani sands.",
    ctaText: "View All Safaris",
    ctaHref: "/tours",
    featuredTours: featured,
    showFeatured: true,
  };
}