import type { Config } from "tailwindcss";

// Palette tirée du logo (#07553F) et de l'affiche (vert prairie)
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EBF6EF",
          100: "#D0EBDA",
          200: "#A3D6B7",
          300: "#6EBB8F",
          400: "#3FA06A",
          500: "#1E8A4F",
          600: "#127442",
          700: "#0B6247",
          800: "#07553F",
          900: "#053F2F",
          950: "#032A20",
        },
        cream: "#F5F3EC",
      },
      fontFamily: {
        display: ["Anton", "Impact", "sans-serif"],
        sans: ["Raleway", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
