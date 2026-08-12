/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#0a0a12",
          900: "#0f0f1a",
          850: "#141425",
          800: "#191932",
          700: "#26264a",
          600: "#35355f",
        },
        accent: {
          400: "#9b8bff",
          500: "#7c5cff",
          600: "#6440f5",
        },
        cyan: {
          400: "#22d3ee",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(124,92,255,0.25), 0 8px 30px rgba(124,92,255,0.15)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(circle at 20% 0%, rgba(124,92,255,0.16), transparent 40%), radial-gradient(circle at 80% 0%, rgba(34,211,238,0.12), transparent 40%)",
      },
    },
  },
  plugins: [],
};
