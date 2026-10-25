/* =======================================================
   HEADER COMPONENT
   (Legacy vanilla-JS hash-router/auth code removed — this is
   a Next.js client component; routing lives in the app router)
   ======================================================= */
'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { readLocale } from '@/lib/locale';
import LanguageToggle from '@/components/LanguageToggle';

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keep <html lang> in sync with the saved locale on first paint.
  useEffect(() => {
    document.documentElement.lang = readLocale();
  }, []);

  // The home page uses the full-screen cinematic hero with its own
  // navigation, so the global site header is hidden there.
  // (Early return sits AFTER all hooks — rules of hooks.)
  if (pathname === '/') {
    return null;
  }

  function toggleMobileMenu() {
    setMobileMenuOpen((v) => !v);
  }

  return (
    <header className="no-print sticky top-0 z-50 glass-light border-b border-black/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between">
        <a href="#/" className="flex items-center gap-3 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-ochre to-ink text-white grid place-items-center shadow group-hover:rotate-6 transition duration-300">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F49E17" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 3v3m0 12v3M4.2 6.2l2.1 2.1m11.4 11.4 2.1 2.1M2 14h20M5 14c1.5-4 4-6 7-6s5.5 2 7 6"/>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xl font-extrabold tracking-tight text-ink">Tembea Kenya</span>
              <span className="bg-ochreLight text-ochre text-[10px] font-bold px-2 py-0.5 rounded-full border border-ochre/20">SAFARIS</span>
            </div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#785E48] uppercase">Wanderlust African Expeditions</p>
          </div>
        </a>

        <nav className="hidden lg:flex items-center gap-7 text-[14px] font-semibold text-ink/80">
          <a href="#/" data-nav="/" className="nav-item hover:text-ochre transition">Home</a>
          <a href="#/tours" data-nav="/tours" className="nav-item hover:text-ochre transition flex items-center gap-1">
            <span>All Safaris</span>
            <span className="text-[10px] bg-sand2 text-ink px-1.5 py-0.5 rounded-full font-bold">9</span>
          </a>
          <a href="#/tours?sort=rating" data-nav="/top" className="nav-item hover:text-ochre transition">Top Rated</a>
          <a href="#/dashboard?tab=bookings" data-nav="/bookings" className="nav-item hover:text-ochre transition flex items-center gap-1.5">
            <span>My Bookings</span>
            <span id="navBookingBadge" className="hidden text-[11px] bg-ochre text-white px-2 py-0.2 rounded-full font-bold">0</span>
          </a>
          <a href="#/dashboard?tab=settings" data-nav="/account" className="nav-item hover:text-ochre transition">My Account</a>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center bg-sand2/80 rounded-full p-1 border border-black/5 text-[11px] font-bold">
            <button id="btn-sunset" className="sky-btn px-2.5 py-1 rounded-full bg-ochre text-white transition">Sunset</button>
            <button id="btn-dawn" className="sky-btn px-2.5 py-1 rounded-full text-ink hover:text-ochre transition">Dawn</button>
            <button id="btn-night" className="sky-btn px-2.5 py-1 rounded-full text-ink hover:text-ochre transition">Night</button>
          </div>

          <div id="navAuthArea" className="flex items-center gap-2"></div>

        <LanguageToggle />

          <button onClick={toggleMobileMenu} aria-label="Toggle menu" className="lg:hidden w-10 h-10 rounded-xl bg-sand2 border border-black/10 grid place-items-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>
      </div>

      <div id="mobileMenu" className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:hidden border-t border-black/10 bg-white/98 backdrop-blur p-4 space-y-2 text-sm font-bold`}>
        <a href="#/" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Home • Nyumbani</a>
        <a href="#/tours" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">All Safaris (9 Tours)</a>
        <a href="#/dashboard?tab=bookings" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">My Bookings &amp; Tickets</a>
        <a href="#/dashboard?tab=reviews" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">My Reviews</a>
        <a href="#/dashboard?tab=settings" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Account Profile &amp; Password</a>
      </div>
    </header>
  );
}
