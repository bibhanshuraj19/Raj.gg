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
        mono: ["'JetBrains Mono'", "Menlo", "monospace"],
      },
      // The same values as the variables in globals.css.
      colors: {
        surface: { DEFAULT: "#090909", "container-high": "#171717" },
        "on-surface": { DEFAULT: "#f4f4f1", variant: "#9a9a96" },
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
