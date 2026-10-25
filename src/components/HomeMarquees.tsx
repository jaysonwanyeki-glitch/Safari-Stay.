/* =======================================================
   HOME MARQUEE SLIDERS
   Two pure-CSS infinite marquee strips under the hero:
   1. Kenyan destinations -> search listings on click
   2. Guest testimonials (fictional editorial quotes)
   No client JS: the loop is a CSS keyframe translateX.
   ======================================================= */

import Link from "next/link";
import { REGIONS } from "@/lib/constants";

type Testimonial = { name: string; place: string; quote: string };

/** Curated editorial testimonials (fictional traveler voices). */
const TESTIMONIALS: Testimonial[] = [
  {
    name: "Wanjiru",
    place: "Nairobi",
    quote:
      "Booked a bush home near Naboisho on a Tuesday — the host's WhatsApp beat any hotel concierge, and we watched elephants from the veranda.",
  },
  {
    name: "Achieng'",
    place: "Kisumu",
    quote:
      "The Stima & Maji honesty cards told the truth about power and water up front. The first booking site that doesn't hide it.",
  },
  {
    name: "Brian & Doreen",
    place: "Nakuru",
    quote:
      "Our Naivasha weekend cost less than a night out in town — and came with hippos at dusk.",
  },
  {
    name: "Kiptoo",
    place: "Eldoret",
    quote:
      "Diani for KES 3,800 a night. I've paid more in Mombasa for worse sand!",
  },
  {
    name: "Halima",
    place: "Mombasa",
    quote:
      "From Lamu Old Town's alleys to a Watamu reef trip — the whole coast planned from one page.",
  },
  {
    name: "Njeri",
    place: "Thika",
    quote:
      "No fake prices, no hidden fees — the KES number is the KES number. Asante, SafariStay.",
  },
  {
    name: "Otieno",
    place: "Homa Bay",
    quote:
      "The Mt Kenya lodge even wrote ahead to remind us to pack warm socks for the summit drive.",
  },
  {
    name: "Sifa",
    place: "Machakos",
    quote:
      "A Machakos staycation under KES 2,000 — found it in two taps on a Tuesday evening.",
  },
];

/** One half of the seamless loop — rendered twice by the track. */
function DestinationList() {
  return (
    <ul className="flex items-center list-none m-0 p-0">
      {REGIONS.map((region) => (
        <li key={region.name} className="flex items-center shrink-0">
          <Link
            href={`/listings?q=${encodeURIComponent(region.name)}`}
            className="marquee-link font-sans text-[13px] md:text-sm font-bold uppercase tracking-[0.18em] text-sand-50/90 hover:text-gold-400 transition-colors"
            aria-label={`Search stays near ${region.name}`}
          >
            {region.name}
          </Link>
          <span className="marquee-star mx-6 md:mx-9 text-gold-400 text-xs shrink-0" aria-hidden="true">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
}

function TestimonialList() {
  return (
    <ul className="flex items-center list-none gap-0 m-0 p-0">
      {TESTIMONIALS.map((t) => (
        <li
          key={t.name + t.place}
          className="flex-none w-[300px] md:w-[400px] mx-3 md:mx-5 py-1"
        >
          <blockquote className="m-0">
            <p className="marquee-quote font-display italic font-medium text-white/95 text-[13px] leading-snug md:text-base md:leading-snug">
              “{t.quote}”
            </p>
            <cite className="not-italic font-sans text-[10px] md:text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200">
              {t.name} · {t.place}
            </cite>
          </blockquote>
        </li>
      ))}
    </ul>
  );
}

export default function HomeMarquees() {
  return (
    <section
      aria-label="Kenya destinations and traveler voices"
      className="relative z-10 -mt-px shadow-[0_10px_40px_rgba(19,14,6,0.35)]"
    >
      {/* Strip 1 — destinations ribbon */}
      <div className="marquee bg-night border-b border-white/10 py-4 md:py-5">
        <div className="marquee-track" style={{ animationDuration: "44s" }}>
          {/* Two identical halves + duplicated invisible name for the seamless wrap */}
          <div className="flex flex-none shrink-0 items-center">
            <DestinationList />
          </div>
          <div className="flex flex-none shrink-0 items-center" aria-hidden="true">
            <DestinationList />
          </div>
        </div>
      </div>

      {/* Strip 2 — testimonials ribbon, drifts the other way */}
      <div className="marquee bg-brand py-5 md:py-6">
        <div className="marquee-track marquee-reverse" style={{ animationDuration: "64s" }}>
          <div className="flex flex-none shrink-0 items-center">
            <TestimonialList />
          </div>
          <div className="flex flex-none shrink-0 items-center" aria-hidden="true">
            <TestimonialList />
          </div>
        </div>
      </div>
    </section>
  );
}
