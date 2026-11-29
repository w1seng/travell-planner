/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        // Two accents only: brand (indigo) and mint (best value / positive).
        brand: {
          50: '#eef0ff', 100: '#e0e3ff', 200: '#c6cbff', 300: '#a3a8fd', 400: '#7f80f8',
          500: '#6461f1', 600: '#5446e5', 700: '#4738ca', 800: '#3a31a3', 900: '#332f81',
        },
        mint: {
          50: '#ecfdf6', 100: '#d1faea', 200: '#a7f3d6', 300: '#6ee7bd', 400: '#34d39f',
          500: '#10b985', 600: '#05966c', 700: '#04785a', 800: '#065f49', 900: '#064e3d',
        },
        surface: 'rgb(var(--surface) / <alpha-value>)',
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
      },
      borderRadius: { xl: '16px', '2xl': '20px', '3xl': '24px' },
      boxShadow: {
        soft: '0 1px 2px rgb(16 24 40 / 0.04), 0 4px 16px rgb(16 24 40 / 0.06)',
        lift: '0 2px 4px rgb(16 24 40 / 0.04), 0 16px 40px rgb(16 24 40 / 0.10)',
        glow: '0 0 0 4px rgb(100 97 241 / 0.18)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        drift: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(4%, -3%, 0) scale(1.08)' },
        },
      },
      animation: { shimmer: 'shimmer 1.6s infinite', drift: 'drift 18s ease-in-out infinite' },
    },
  },
  plugins: [],
};
