/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        sans: ["Source Sans 3", "sans-serif"]
      },
      colors: {
        slate: {
          950: "#07111c"
        }
      },
      boxShadow: {
        glow: "0 24px 60px rgba(14, 165, 233, 0.18)"
      }
    }
  },
  plugins: []
};

