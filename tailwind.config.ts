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
          DEFAULT: "#e4e5de",
          container: "#ecede7",
          "container-low": "#e4e5de",
          "container-high": "#ecede7",
          "container-highest": "#ced0c6",
        },
        "on-surface": { DEFAULT: "#1f231f", variant: "#5f665e" },
        "outline-variant": "#a9ada2",
        emerald: { DEFAULT: "#4d6135", dim: "rgba(77,97,53,0.15)" },
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
