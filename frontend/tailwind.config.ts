import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        charcoal: {
          DEFAULT: "#171A18",
          deep: "#222722",
        },
        brand: {
          green: "#B8E986",
          "green-hover": "#A6DB6F",
          "green-soft": "#EEF8E3",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F4F6F2",
        },
        ink: {
          DEFAULT: "#171A18",
          muted: "#7B827C",
        },
        border: {
          DEFAULT: "#E5E9E3",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
