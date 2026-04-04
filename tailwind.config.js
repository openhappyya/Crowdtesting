/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        stage: {
          dark: '#1a1a2e',
          theater: '#2d1b4e',
          rehearsal: '#f5f5f5',
        }
      }
    },
  },
  plugins: [],
}
