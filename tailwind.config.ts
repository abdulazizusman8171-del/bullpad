import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#07080c", 900: "#0d0f16", 800: "#151823", 700: "#1f2331", 600: "#2c3142" },
        lime: { 400: "#b6f34a", 500: "#9be11f" },
        sky: { 400: "#5cc8ff" },
      },
      fontFamily: {
        display: ["ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
