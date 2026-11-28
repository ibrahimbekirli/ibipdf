import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FAFAFA",
        surface: "#FFFFFF",
        ink: "#111111",
        accent: { DEFAULT: "#FF4F00", dark: "#D94300", soft: "#FFF1EA" },
        ok: { DEFAULT: "#059669", soft: "#ECFDF5" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: { DEFAULT: "2px", md: "4px" },
      letterSpacing: { tightest: "-0.03em" },
    },
  },
  plugins: [],
};
export default config;
