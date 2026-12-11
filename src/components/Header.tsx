/* =======================================================
   HEADER COMPONENT - REIMAGINED
   Brand: Tembea Kenya
   Nav: Home, All Safaris (9), Top Rated
   Auth: dynamic login/logout / My Bookings
   Stage mode: Sunset / Dawn / Night
   Mobile menu with full links
   ======================================================= */
'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearch } from 'next/navigation';
import { useState as useReactState } from 'react';

import { readLocale } from '@/lib/locale';
import LanguageToggle from '@/components/LanguageToggle';

export default function Header() {
  const pathname = usePathname();
  const search = useSearch();

  // --- Stage mode state (Sunset / Dawn / Night) ---
  const [stage, setStage] = useReactState<'sunset' | 'dawn' | 'night'>('sunset');

  useEffect(() => {
    // Persist stage in localStorage across reloads
    const stored = localStorage.getItem('safari:stage');
    if (stored === 'sunset' || stored === 'dawn' || stored === 'night') {
      setStage(stored as any);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('safari:stage', stage);
  }, [stage]);

  // --- Auth area ---
  const [mobileMenuOpen, setMobileMenuOpen] = useReactState(false);

  // Dynamically determine auth buttons based on pathname & login status
  const isLoginPage = pathname === '/login' || pathname === '/signup';
  const isDashboard = pathname.startsWith('/dashboard');

  function toggleMobileMenu() {
    setMobileMenuOpen((v) => !v);
  }

  // Determine whether to show "Welcome" or "My Bookings / Logout"
  const userIsLoggedIn = typeof window !== 'undefined' &&
    localStorage.getItem('safari:userId') !== null;

  function getAuthButtons() {
    // If on home page, hide auth (hero has its own nav)
    if (pathname === '/') {
      return null;
    }

    // If on login/signup, show minimal nav only
    if (isLoginPage) {
      return (
        <div className="flex items-center gap-2">
          <LanguageToggle />
        </div>
      );
    }

    // Dashboard or other pages — show user-aware area
    if (userIsLoggedIn) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold tracking-[0.1em] text-savannaGold">
            Welcome back
          </span>
          <a href="/dashboard?tab=bookings" className="text-sm hover:text-ochre transition">
            My Bookings
          </a>
          <a href="/logout" className="ml-3 text-sm hover:text-ochre transition">
            Logout
          </a>
          <LanguageToggle />
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <a href="/login" className="text-sm hover:text-ochre transition">Log In</a>
        <a href="/signup" className="ml-3 text-sm hover:text-ochre transition">Sign Up</a>
        <LanguageToggle />
      </div>
    );
  }

  // --- Mobile menu ---
  if (pathname === '/') {
    // On home, still render the mobile-friendly header with stage buttons
    // but hide the full nav
  }

  return (
    <>
      <header className="no-print sticky top-0 z-50 glass-light border-b border-black/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 group">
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

          {/* Desktop nav: visible on lg+ and non-home pages */}
          <nav className="hidden lg:flex items-center gap-7 text-[14px] font-semibold text-ink/80">
            <a href="/" data-nav="/" className="nav-item hover:text-ochre transition">Home</a>
            <a href="/tours" data-nav="/tours" className="nav-item hover:text-ochre transition flex items-center gap-1">
              <span>All Safaris</span>
              <span className="text-[10px] bg-sand2 text-ink px-1.5 py-0.5 rounded-full font-bold">9</span>
            </a>
            <a href="/tours?sort=rating" data-nav="/top" className="nav-item hover:text-ochre transition">Top Rated</a>
            <a href="/dashboard?tab=bookings" data-nav="/bookings" className="nav-item hover:text-ochre transition flex items-center gap-1.5">
              <span>My Bookings</span>
              <span id="navBookingBadge" className="hidden text-[11px] bg-ochre text-white px-2 py-0.2 rounded-full font-bold">0</span>
            </a>
            <a href="/dashboard?tab=settings" data-nav="/account" className="nav-item hover:text-ochre transition">My Account</a>
          </nav>

          {/* Auth area: dynamic login/logout / My Bookings */}
          <div id="navAuthArea" className="flex items-center gap-2">
            {getAuthButtons()}
          </div>

          <LanguageToggle />

          <button onClick={toggleMobileMenu} aria-label="Toggle menu" className="lg:hidden w-10 h-10 rounded-xl bg-sand2 border border-black/10 grid place-items-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>

        {/* Mobile menu overlay */}
        <div id="mobileMenu" className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:hidden border-t border-black/10 bg-white/98 backdrop-blur p-4 space-y-2 text-sm font-bold`}>
          <a href="/" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Home • Nyumbani</a>
          <a href="/tours" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">All Safaris (9 Tours)</a>
          {userIsLoggedIn ? (
            <a href="/dashboard?tab=bookings" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">My Bookings &amp; Tickets</a>
          ) : (
            <a href="/login" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Log In</a>
          )}
          <a href="/dashboard?tab=reviews" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">My Reviews</a>
          {userIsLoggedIn ? (
            <a href="/dashboard?tab=settings" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Account Profile &amp; Password</a>
          ) : (
            <a href="/signup" className="block px-3 py-2.5 rounded-xl hover:bg-sand2">Sign Up</a>
          )}
        </div>
      </header>

      {/* Stage mode buttons */}
      <div className="staging">
        <div className="staging-bar max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-center gap-2">
          <button
            id="btn-sunset"
            className={`sky-btn px-2.5 py-1 rounded-full ${
              stage === 'sunset' ? 'bg-ochre text-white' : 'text-ochre bg-white/10 transition'
            }`}
            onClick={() => setStage('sunset')}
          >
            Sunset
          </button>
          <button
            id="btn-dawn"
            className={`sky-btn px-2.5 py-1 rounded-full ${
              stage === 'dawn' ? 'bg-ochre text-white' : 'text-ink hover:text-ochre transition'
            }`}
            onClick={() => setStage('dawn')}
          >
            Dawn
          </button>
          <button
            id="btn-night"
            className={`sky-btn px-2.5 py-1 rounded-full ${
              stage === 'night' ? 'bg-ochre text-white' : 'text-ink hover:text-ochre transition'
            }`}
            onClick={() => setStage('night')}
          >
            Night
          </button>
        </div>
      </div>
    </>
  );
}