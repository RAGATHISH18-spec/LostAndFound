/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14243b",
        muted: "#728198",
        line: "#e8edf4",
        brand: "#2463eb",
        navy: "#12233f",
      },
      boxShadow: {
        soft: "0 10px 35px rgba(27, 55, 96, .07)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
