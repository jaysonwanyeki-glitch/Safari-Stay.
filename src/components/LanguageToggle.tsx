/* =======================================================
   LANGUAGE TOGGLE — EN / SW badge + switch
   Uses the existing site i18n infra: useLocale/setLocale from
   src/lib/locale and translate() from src/lib/i18n.
   ======================================================= */

"use client";

import { useEffect, useState } from "react";
import { useLocale, setLocale } from "@/lib/locale";
import { T } from "@/components/Localized";

export default function LanguageToggle() {
  const locale = useLocale();
  const [showDropdown, setShowDropdown] = useState(false);

  // Keep the html lang attr in sync if it ever drifts.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dataset.locale = locale;
  }, [locale]);

  const toggle = () => setShowDropdown((v) => !v);

  return (
    <div
      onClick={toggle}
      className="relative flex items-center gap-2 cursor-pointer"
      aria-label="Change language"
    >
      {/* Current locale badge */}
      <button
        aria-pressed={false}
        className="rounded-full bg-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-gold-300 transition-colors"
      >
        {locale === "en" ? "EN" : "SW"}
      </button>

      {/* Dropdown that appears below the badge */}
      {showDropdown && (
        <div
          role="menu"
          aria-label="Select language"
          className="absolute right-0 mt-2 w-32 rounded-xl bg-night border border-white/10 px-3 py-2 shadow-lg z-50"
          style={{ minWidth: "120px" }}
        >
          <button
            role="menuitem"
            onClick={() => {
              setLocale("en");
              setShowDropdown(false);
            }}
            className="w-full text-left text-sm text-white/80 hover:text-gold-400 py-1.5 rounded-md transition-colors mb-1"
          >
            English
          </button>
          <button
            role="menuitem"
            onClick={() => {
              setLocale("sw");
              setShowDropdown(false);
            }}
            className="w-full text-left text-sm text-white/80 hover:text-gold-400 py-1.5 rounded-md transition-colors mb-0"
          >
            Kiswahili
          </button>
        </div>
      )}
    </div>
  );
}