import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#030712',    // Ultra dark background
          panel: '#111827',   // Panel background
          border: '#1f2937',  // Subtle borders
          accent: '#06b6d4',  // Cyan glowing accents
        }
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;