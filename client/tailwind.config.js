/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      animation: {
        'music-bar': 'bounce 0.6s infinite ease-in-out alternate',
      },
      keyframes: {
        bounce: {
          '0%, 100%': { height: '4px', opacity: '0.5' },
          '50%': { height: '24px', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}