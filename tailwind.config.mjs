import { type Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/app/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Safari lodge brand - terracotta & ember (from existing CSS variables)
        brand: "var(--color-brand)",
        "brand-dark": "var(--color-brand-dark)",
        "brand-700": "var(--color-brand-700)",

        // Warm ink (replaces slate-black for a warmer feel)
        ink: "var(--color-ink)",

        // Fog / warm off-white
        fog: "var(--color-fog)",

        // Savanna sand scale
        sand: {
          50: "var(--color-sand-50)",
          100: "var(--color-sand-100)",
          200: "var(--color-sand-200)",
          300: "var(--color-sand-300)",
          400: "var(--color-sand-400)",
          500: "var(--color-sand-500)",
          600: "var(--color-sand-600)",
          700: "var(--color-sand-700)",
          800: "var(--color-sand-800)",
        },

        // Ember tints
        ember: {
          50: "var(--color-ember-50)",
          100: "var(--color-ember-100)",
          500: "var(--color-ember-500)",
          600: "var(--color-ember-600)",
        },

        // Sunset gold
        gold: {
          100: "var(--color-gold-100)",
          200: "var(--color-gold-200)",
          300: "var(--color-gold-300)",
          400: "var(--color-gold-400)",
        },

        // Khaki
        khaki: {
          500: "var(--color-khaki-500)",
        },

        // Dark lodge brown (footer / overlays)
        night: "var(--color-night)",

        // Legacy aliases for backwards compatibility
        terracotta: "var(--color-brand)",
        emberTint: "var(--color-ember-500)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;