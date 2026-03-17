/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
    fontFamily: {
            // This sets Barlow as the default sans-serif font
            sans: ['Barlow', 'sans-serif'],
          },
          },
  },
  plugins: [],
}