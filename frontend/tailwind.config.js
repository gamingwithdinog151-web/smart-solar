/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        navy: {
          950: "#050B16",
          900: "#080F1E",
          800: "#111C2E",
          700: "#18263D",
          600: "#223452",
        },
        emerald: {
          solar: "#10B981",
        },
        cyan: {
          electric: "#22D3EE",
        },
        solar: {
          yellow: "#FBBF24",
          amber: "#F59E0B",
        },
        violet: {
          accent: "#8B5CF6",
        },
      },
      boxShadow: {
        glowCyan: "0 0 28px -8px rgba(34, 211, 238, 0.45)",
        glowEmerald: "0 0 28px -8px rgba(16, 185, 129, 0.45)",
        glowSolar: "0 0 28px -8px rgba(251, 191, 36, 0.45)",
        glowPurple: "0 0 28px -8px rgba(139, 92, 246, 0.45)",
      },
    },
  },
  plugins: [],
};
