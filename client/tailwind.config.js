/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "#212A31",
        surface: "#2E3944",
        primary: "#124E66",
        accent: "#748D92",
        muted: "#D3D9D4"
      },
      boxShadow: {
        soft: "0 10px 25px rgba(0,0,0,0.25)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Ubuntu", "Cantarell", "Noto Sans", "sans-serif"],
      }
    },
  },
  plugins: [],
};

