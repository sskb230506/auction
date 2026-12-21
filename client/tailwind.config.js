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
        arena: {
          bg: '#070B14',
          surface: '#0F1629',
          card: '#141D35',
          border: '#1F2B4D',
          gold: '#F59E0B',
          emerald: '#10B981',
          crimson: '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
