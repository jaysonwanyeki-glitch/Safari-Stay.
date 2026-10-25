/* =======================================================
   CINEMATIC FOREST HERO
   Full-screen environmental campaign hero for the home page.
   Dark atmospheric forest, giant thin lowercase title,
   animated glass nav/search/menu, slow cinematic motion.
   ======================================================= */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/* Background sources — primary + graceful fallbacks */
const BG_IMAGES = [
  'https://images.pexels.com/photos/13717464/pexels-photo-13717464.jpeg?auto=compress&cs=tinysrgb&w=2400',
  'https://images.pexels.com/photos/1671325/pexels-photo-1671325.jpeg?auto=compress&cs=tinysrgb&w=2400',
  'https://images.pexels.com/photos/15286/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=2400',
  'https://images.pexels.com/photos/4827/nature-forest-trees-fog.jpeg?auto=compress&cs=tinysrgb&w=2400',
];

const TITLE = 'untamed.';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Discover', href: '/tours' },
  { label: 'Our Mission', href: '/about' },
];

/* Floating dust specks: left %, top %, size px, delay s, duration s, opacity */
const DUST = [
  { left: 8, top: 68, size: 3, delay: 0, dur: 16, op: 0.5 },
  { left: 14, top: 55, size: 2, delay: 2.5, dur: 20, op: 0.35 },
  { left: 23, top: 72, size: 4, delay: 5, dur: 18, op: 0.45 },
  { left: 31, top: 60, size: 2, delay: 1.2, dur: 22, op: 0.3 },
  { left: 42, top: 78, size: 3, delay: 7.5, dur: 17, op: 0.4 },
  { left: 48, top: 66, size: 2, delay: 3.8, dur: 21, op: 0.3 },
  { left: 57, top: 84, size: 4, delay: 9, dur: 19, op: 0.45 },
  { left: 64, top: 70, size: 2, delay: 0.8, dur: 23, op: 0.3 },
  { left: 72, top: 76, size: 3, delay: 6.2, dur: 16, op: 0.4 },
  { left: 80, top: 62, size: 2, delay: 4.6, dur: 22, op: 0.32 },
  { left: 88, top: 74, size: 3, delay: 2, dur: 18, op: 0.4 },
  { left: 93, top: 58, size: 2, delay: 10.5, dur: 20, op: 0.3 },
];

export default function CinematicForestHero() {
  const router = useRouter();
  const rootRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [mounted, setMounted] = useState(false);
  const [bgIndex, setBgIndex] = useState(0);
  const [activeNav, setActiveNav] = useState('Our Mission');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  /* Page-load reveal (one frame in, so transitions always fire) */
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  /* Focus the search field when the glass bar opens */
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  /* Smooth cursor parallax + light glow via CSS vars, rAF-interpolated */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = 0.5, targetY = 0.5, curX = 0.5, curY = 0.5, raf = 0;
    const onMove = (e: PointerEvent) => {
      targetX = e.clientX / window.innerWidth;
      targetY = e.clientY / window.innerHeight;
    };
    const loop = () => {
      curX += (targetX - curX) * 0.05;
      curY += (targetY - curY) * 0.05;
      root.style.setProperty('--px', (curX - 0.5).toFixed(4));
      root.style.setProperty('--py', (curY - 0.5).toFixed(4));
      root.style.setProperty('--gx', `${(curX * 100).toFixed(2)}%`);
      root.style.setProperty('--gy', `${(curY * 100).toFixed(2)}%`);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  function submitSearch() {
    router.push('/listings');
    setSearchOpen(false);
  }

  return (
    <section
      ref={rootRef}
      aria-label="Tembea Kenya — untamed Kenya welcome"
      className={`relative w-full h-[100svh] min-h-[580px] overflow-hidden bg-[#050b07] text-white ${
        mounted ? 'hero-mounted' : ''
      }`}
      style={{ ['--px' as string]: '0', ['--py' as string]: '0', ['--gx' as string]: '50%', ['--gy' as string]: '50%' }}
    >
      {/* ================= BACKGROUND + PARALLAX LAYERS ================= */}
      <div className="absolute inset-0 will-change-transform" style={{ transform: 'translate3d(calc(var(--px) * -14px), calc(var(--py) * -10px), 0)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BG_IMAGES[bgIndex]}
          onError={() => setBgIndex((i) => Math.min(i + 1, BG_IMAGES.length - 1))}
          alt=""
          aria-hidden="true"
          className="hero-zoom absolute inset-0 h-full w-full object-cover object-[center_62%] sm:object-center"
        />
      </div>

      {/* Warm light spilling through the forest opening */}
      <div className="absolute inset-0 pointer-events-none" style={{ transform: 'translate3d(calc(var(--px) * 10px), calc(var(--py) * 8px), 0)' }}>
        <div className="hero-rays absolute top-[-10%] left-[34%] h-[75%] w-[9%] bg-gradient-to-b from-[rgba(227,169,79,0.35)] via-[rgba(196,87,46,0.12)] to-transparent blur-2xl" />
        <div className="hero-rays absolute top-[-14%] left-[48%] h-[85%] w-[14%] bg-gradient-to-b from-[rgba(227,169,79,0.22)] via-[rgba(227,169,79,0.07)] to-transparent blur-3xl [animation-delay:5s]" />
      </div>

      {/* Dark overlays: side shadows, readability gradients, vignette */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#040b06]/85 via-transparent to-[#040b06]/70 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/35 pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 65% 55% at 46% 42%, rgba(227,169,79,0.10), transparent 60%)' }} />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, rgba(2,6,4,0.55) 100%)' }} />

      {/* Cursor-following warm atmospheric glow (hidden on touch / small screens) */}
      <div
        aria-hidden="true"
        className="hero-glow absolute inset-0 hidden md:block pointer-events-none mix-blend-screen"
        style={{ background: 'radial-gradient(560px circle at var(--gx) var(--gy), rgba(227,169,79,0.14), rgba(196,87,46,0.05) 55%, transparent 75%)' }}
      />

      {/* Light film grain */}
      <svg aria-hidden="true" className="hero-grain absolute -inset-[5%] h-[110%] w-[110%] opacity-[0.055] pointer-events-none">
        <filter id="hero-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#hero-noise)" />
      </svg>

      {/* Floating dust */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        {DUST.map((d, i) => (
          <i
            key={i}
            className="animate-float-dust absolute rounded-full bg-[rgba(255,240,200,0.55)] blur-[1px]"
            style={{
              left: `${d.left}%`,
              top: `${d.top}%`,
              width: d.size,
              height: d.size,
              opacity: d.op,
              animationDelay: `${d.delay}s`,
              animationDuration: `${d.dur}s`,
            }}
          />
        ))}
      </div>

      {/* Three distant bird silhouettes */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <svg className="animate-fly-bird-1 absolute top-[16%] left-0 h-4 w-6 opacity-45 [animation-delay:2s]" viewBox="0 0 24 10" fill="none">
          <path d="M2 8c3-5 7-5 10-2 3-3 7-3 10 2" stroke="rgba(8,16,10,0.6)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <svg className="animate-fly-bird-2 absolute top-[24%] left-0 h-3 w-5 opacity-35 [animation-delay:9s]" viewBox="0 0 24 10" fill="none">
          <path d="M2 8c3-5 7-5 10-2 3-3 7-3 10 2" stroke="rgba(8,16,10,0.6)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <svg className="animate-fly-bird-3 absolute top-[20%] left-0 h-3.5 w-4 opacity-30 [animation-delay:14s]" viewBox="0 0 24 10" fill="none">
          <path d="M2 8c3-5 7-5 10-2 3-3 7-3 10 2" stroke="rgba(8,16,10,0.6)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>

      {/* ================= NAVIGATION ================= */}
      <header className="hero-reveal absolute inset-x-0 top-0 z-30 px-5 sm:px-10 pt-6 [animation-delay:0.15s]">
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => { setMenuOpen((v) => !v); setSearchOpen(false); }}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="group p-1.5 sm:p-2 rounded-full transition hover:bg-white/10"
            >
              <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="transition group-hover:opacity-70">
                <path d="M1 1h18M1 7h13M1 13h18" />
              </svg>
            </button>
            <Link href="/" className="font-display text-lg sm:text-xl tracking-tight text-white/95 hover:text-white transition">
              Tembea Kenya
            </Link>
          </div>

          <nav className="flex items-center gap-5 sm:gap-8 text-[13px] font-semibold tracking-wide" aria-label="Primary">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                data-active={l.label === activeNav}
                onClick={() => setActiveNav(l.label)}
                className={`hero-nav-link relative py-2 transition ${
                  l.label === activeNav || l.label === 'Home' ? 'inline-block' : 'hidden lg:inline-block'
                } text-white/80 hover:text-white ${l.label === activeNav ? 'text-white' : ''}`}
              >
                {l.label}
                <span aria-hidden="true" className="hero-nav-underline absolute bottom-0 left-0 h-px w-full bg-white/90" />
              </Link>
            ))}

            <button
              type="button"
              onClick={() => { setSearchOpen((v) => !v); setMenuOpen(false); }}
              aria-label={searchOpen ? 'Close search' : 'Open search'}
              aria-expanded={searchOpen}
              className="p-2 rounded-full transition hover:bg-white/10"
            >
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="9" cy="9" r="6.5" />
                <path d="M14 14l4.5 4.5" />
              </svg>
            </button>
          </nav>

          {/* Glass menu dropdown (numbered links) */}
          {menuOpen && (
            <nav
              aria-label="Menu"
              className="absolute left-0 top-[calc(100%+10px)] w-72 rounded-2xl border border-white/15 bg-black/55 backdrop-blur-xl p-3 shadow-2xl"
            >
              {NAV_LINKS.map((l, i) => (
                <Link
                  key={l.label}
                  href={l.href}
                  onClick={() => { setActiveNav(l.label); setMenuOpen(false); }}
                  className="flex items-baseline gap-3 rounded-xl px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="text-[10px] font-bold tabular-nums text-white/45">0{i + 1}</span>
                  <span>{l.label}</span>
                </Link>
              ))}
            </nav>
          )}
        </div>

        {/* Glass search bar */}
        {searchOpen && (
          <form
            onSubmit={(e) => { e.preventDefault(); submitSearch(); }}
            className="absolute inset-x-0 top-full mx-auto mt-2 max-w-md px-5 sm:px-0"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-black/55 backdrop-blur-xl px-4 py-3 shadow-2xl">
              <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" className="shrink-0">
                <circle cx="9" cy="9" r="6.5" />
                <path d="M14 14l4.5 4.5" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitSearch(); }}
                placeholder="Search Mara, Amboseli, Diani, Lamu…"
                aria-label="Search stays and safaris"
                className="w-full bg-transparent text-sm text-white placeholder-white/50 outline-none"
              />
              <span className="hidden sm:block shrink-0 text-[10px] uppercase tracking-widest text-white/45">Press enter</span>
            </div>
          </form>
        )}
      </header>

      {/* ================= TITLE ================= */}
      <div className="absolute inset-x-0 z-20 px-5 sm:px-10 bottom-[92px] sm:bottom-[76px]">
        <h1
          className="font-sans font-[200] lowercase tracking-tight leading-[0.9] text-white text-[clamp(72px,14.5vw,208px)] [text-shadow:0_2px_40px_rgba(0,0,0,0.45)]"
          aria-label="untamed."
        >
          {/* Visually hidden full word for a11y */}
          <span className="sr-only">untamed.</span>
          {TITLE.split('').map((ch, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="hero-letter"
              style={{ animationDelay: `${0.45 + i * 0.08}s` }}
            >
              {ch}
            </span>
          ))}
        </h1>
      </div>

      {/* ================= BOTTOM BAR: DESCRIPTION + ACTIONS ================= */}
      <footer className="hero-reveal absolute inset-x-0 bottom-0 z-30 px-5 sm:px-10 pb-6 [animation-delay:0.85s]">
        <div className="flex flex-col-reverse sm:flex-row items-start sm:items-end justify-between gap-5 sm:gap-8">
          {/* Bottom-left description */}
          <p className="max-w-[300px] text-[12.5px] leading-relaxed text-white/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
            Tembea Kenya turns small safari moments into daily rituals that restore attention, curiosity and calm.
          </p>

          {/* Bottom-right environmental actions */}
          <ul className="flex items-center gap-5 sm:gap-7">
            <li>
              <a href="/about" className="hero-action group flex items-center gap-2.5 text-white/90 transition hover:text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.55)]">
                <span className="hero-action-icon relative flex items-center gap-1.5">
                  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3">
                    <circle cx="10" cy="10" r="8" />
                    <path d="M2 10h16M10 2c2.5 2.7 2.5 12.3 0 16M10 2c-2.5 2.7-2.5 12.3 0 16" />
                  </svg>
                  <span className="text-[9px] font-bold">KE</span>
                </span>
                <span className="relative flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em]">Living Canopy</span>
                  <span aria-hidden="true" className="hero-action-underline absolute -bottom-1 left-0 h-px w-full bg-white/80" />
                </span>
              </a>
            </li>
            <li>
              <a href="/travel" className="hero-action group flex items-center gap-2.5 text-white/90 transition hover:text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.55)]">
                <span className="hero-action-icon">
                  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3">
                    <path d="M10 19V9M10 9 4 3l3-1c1.6-.4 5.4-.4 7 1l-4 6M10 9l4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="relative flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em]">Restore Habitat</span>
                  <span aria-hidden="true" className="hero-action-underline absolute -bottom-1 left-0 h-px w-full bg-white/80" />
                </span>
              </a>
            </li>
            <li>
              <a href="/rewards" className="hero-action group flex items-center gap-2.5 text-white/90 transition hover:text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.55)]">
                <span className="hero-action-icon">
                  <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3">
                    <path d="M16 4c-6 0-11 3-11 9 0 2 .7 3.5 2 5 0-2 .5-3.6 2-5M16 4c0 6-3 11-9 11-2 0-3.7-.6-5-2 2 0 4-.4 5-2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="relative flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em]">Grow Wilder</span>
                  <span aria-hidden="true" className="hero-action-underline absolute -bottom-1 left-0 h-px w-full bg-white/80" />
                </span>
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </section>
  );
}
