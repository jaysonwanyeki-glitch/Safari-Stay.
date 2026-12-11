/* =======================================================
   FOOTER COMPONENT - REIMAGINED
   Shuka bar, 4-column grid (brand/signature safaris/explorer hub/dispatch),
   email signup, copyright 2026, local node/express creds
   ======================================================= */
'use client';

import Link from 'next/link';
import { REGIONS } from '@/lib/constants';
import { T } from '@/components/Localized';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="no-print bg-ink text-white/80 mt-16 border-t border-white/10 relative overflow-hidden">
      <div className="shuka-bar h-[5px] w-full"></div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-9 mb-10">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-ochre text-white grid place-items-center font-bold">T</div>
              <span className="font-display text-xl font-bold text-white">Tembea Kenya</span>
            </div>
            <p className="text-sm text-white/60 leading-relaxed mb-4">
              Curated Kenyan safari circuits from the Great Migration of Maasai Mara to Diani Swahili sands and Amboseli super-tuskers. Powered by Stripe Checkout & local M-Pesa.
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              <span className="bg-stripeViolet text-white px-2.5 py-1 rounded-md">Stripe PCI-DSS</span>
              <span className="bg-mpesaGreen text-white px-2.5 py-1 rounded-md">M-PESA STK</span>
              <span className="bg-white/10 text-white px-2.5 py-1 rounded-md">KWS Certified</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-savannaGold mb-3">Signature Safaris</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><a href="/tour/maasai-mara-great-migration" className="hover:text-white">Maasai Mara Migration (4D)</a></li>
              <li><a href="/tour/amboseli-elephant-trail" className="hover:text-white">Amboseli Super-Tuskers (3D)</a></li>
              <li><a href="/tour/diani-beach-escape" className="hover:text-white">Diani & Wasini Dhow (5D)</a></li>
              <li><a href="/tour/samburu-special-five" className="hover:text-white">Samburu Northern Frontier (4D)</a></li>
              <li><a href="/tour/mount-kenya-summit-trek" className="hover:text-white">Mount Kenya Pt Lenana (5D)</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-savannaGold mb-3">Explorer Hub</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><a href="/tours" className="hover:text-white">All Kenyan Circuits (Public)</a></li>
              <li><a href="/login" className="hover:text-white">Log In to Book & Review</a></li>
              <li><a href="/signup" className="hover:text-white">Create Traveler Account</a></li>
              <li><a href="/dashboard?tab=bookings" className="hover:text-white">My Confirmed E-Tickets</a></li>
              <li><a href="/dashboard?tab=reviews" className="hover:text-white">Manage My Reviews</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-savannaGold mb-3">Safari Dispatch & Stack</h4>
            <p className="text-sm text-white/60 mb-3">Weekly river crossing updates & early bird departures. Hakuna spam.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                (e.target as HTMLFormElement).reset();
              }}
              className="flex gap-2"
            >
              <input
                type="email"
                required
                placeholder="traveler@safari.co.ke"
                className="bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-ochre flex-1"
              />
              <button type="submit" className="bg-ochre hover:bg-ochreDark text-white text-xs font-bold rounded-xl px-4 py-2 transition">
                Join
              </button>
            </form>
            <button className="mt-4 text-xs text-savannaGold hover:underline flex items-center gap-1">
              <span>Inspect config.env / MongoDB schema</span> &rarr;
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-white/50 gap-3">
          <p>&copy; 2026 Tembea Kenya — Wanderlust Expeditions Ltd. Nairobi, Kenya.</p>
          <p className="font-mono text-[11px] text-white/60">
            Local Node/Express: <span className="text-emerald-400">localhost:8000</span> | DB: <span className="text-emerald-400">tembea-kenya</span>
          </p>
        </div>
      </div>
    </footer>
  );
}