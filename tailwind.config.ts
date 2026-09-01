import type { Config } from "tailwindcss";

/**
 * Design direction: a precision instrument, not a hacker terminal.
 *
 * The accent is brass rather than the usual cyan for one concrete reason —
 * in a financial UI, green and red are load-bearing semantics (up / down).
 * An accent anywhere near them competes for the same meaning. Brass sits far
 * from both on the wheel, so "this is emphasised" never reads as "this is up".
 */
const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0A0D11",   // page ground
          900: "#0E1318",
          800: "#12171D",       // panel
          700: "#1A2129",       // raised panel
          600: "#232C36",       // border
          500: "#33404D",       // lit border
        },
        chalk: {
          DEFAULT: "#E9E7E3",   // warm off-white, not #fff
          soft: "#9CA6B2",
          faint: "#66727F",
          dim: "#48525D",
        },
        brass: {
          DEFAULT: "#E0A548",
          bright: "#F2BC66",
          dim: "#8A6427",
          wash: "rgba(224,165,72,0.10)",
        },
        up: { DEFAULT: "#3FB98C", wash: "rgba(63,185,140,0.12)" },
        down: { DEFAULT: "#E5604D", wash: "rgba(229,96,77,0.12)" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { xl: "14px", "2xl": "18px" },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: ".45", transform: "scale(.82)" },
        },
        "slide-down": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "bar-grow": { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
      },
      animation: {
        "fade-up": "fade-up .5s cubic-bezier(.22,.61,.36,1) both",
        "fade-in": "fade-in .4s ease both",
        "pulse-dot": "pulse-dot 2s ease-in-out infinite",
        "slide-down": "slide-down .22s cubic-bezier(.22,.61,.36,1) both",
        "bar-grow": "bar-grow .7s cubic-bezier(.22,.61,.36,1) both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
