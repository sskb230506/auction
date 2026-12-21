/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Rajdhani', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        club: {
          bg: '#142D24',
          surface: '#1B372B',
          card: '#244536',
          border: '#325A48',
          accent: '#C8A96B',
          cream: '#F2EFE5',
          muted: '#A5B3A7',
        },
      },
    },
  },
  plugins: [],
};
