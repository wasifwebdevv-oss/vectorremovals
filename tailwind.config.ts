import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: "#2B0B3F",
          "purple-dark": "#1D062C",
          "purple-light": "#3D1259",
          orange: "#FF6328",
          "orange-hover": "#E85016",
          slate: "#F8FAFC",
          muted: "#F1F5F9",
        },
        whatsapp: {
          DEFAULT: "#22C55E",
          hover: "#16A34A",
          soft: "#F0FDF4",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["var(--font-plus-jakarta)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 24px -4px rgba(43, 11, 63, 0.08)",
        elevated: "0 16px 40px -12px rgba(43, 11, 63, 0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
