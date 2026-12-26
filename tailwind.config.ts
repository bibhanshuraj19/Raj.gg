import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Zen Kaku Gothic New'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["'Zen Kaku Gothic New'", "sans-serif"],
        label: ["'Zen Kaku Gothic New'", "sans-serif"],
        mono: ["'JetBrains Mono Variable'", "Menlo", "monospace"],
      },
      colors: {
        surface: {
          DEFAULT: "#161a19",
          container: "#1d2221",
          "container-low": "#161a19",
          "container-high": "#1d2221",
          "container-highest": "#2c3331",
        },
        "on-surface": { DEFAULT: "#e4e6de", variant: "#929990" },
        "outline-variant": "#56605b",
        emerald: { DEFAULT: "#a6bb7b", dim: "rgba(166,187,123,0.15)" },
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
