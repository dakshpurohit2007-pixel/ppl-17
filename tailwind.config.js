/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080B14',
        slatecard: '#111827',
        gold: {
          DEFAULT: '#D4AF37',
          light: '#F3D778',
          dark: '#A6861E',
        },
        live: '#22C55E',
      },
      fontFamily: {
        display: ['"Teko"', '"Rajdhani"', 'system-ui', 'sans-serif'],
        heading: ['"Rajdhani"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 25px -5px rgba(212, 175, 55, 0.35)',
        live: '0 0 25px -5px rgba(34, 197, 94, 0.4)',
      },
    },
  },
  plugins: [],
};
