/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        display: ["Fraunces", "Playfair Display", "Georgia", "serif"],
      },
      colors: {
        gold: {
          50: "#fdf8ec",
          100: "#f9ecc9",
          200: "#f2d78f",
          300: "#e9bd5c",
          400: "#e0a537",
          500: "#c8862a",
          600: "#a86c1f",
          700: "#855417",
          800: "#6f4318",
          900: "#5c3817",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.10)",
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 16px 32px -16px rgba(15, 23, 42, 0.14)",
        glow: "0 1px 2px rgba(168, 108, 31, 0.15), 0 8px 24px -8px rgba(200, 134, 42, 0.35)",
        "glow-lg": "0 1px 2px rgba(168, 108, 31, 0.2), 0 20px 40px -12px rgba(200, 134, 42, 0.4)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(-14px, 18px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        "float-slow": "float-slow 12s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
      },
    },
  },
  plugins: [],
};
