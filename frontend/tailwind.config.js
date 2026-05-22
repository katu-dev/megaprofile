/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        steam: {
          dark: '#1b2838',
          darker: '#171a21',
          blue: '#1a9fff',
          green: '#5c7e10',
          gray: '#2a475e',
          light: '#c7d5e0',
        },
      },
    },
  },
  plugins: [],
}
