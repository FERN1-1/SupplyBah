/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eefaf2',
          100: '#d7f3e1',
          200: '#b0e7c7',
          300: '#79d4a5',
          400: '#43bb82',
          500: '#1f9f66',
          600: '#148052',
          700: '#106743',
          800: '#0e5237',
          900: '#0b442e',
          950: '#052618',
        },
        accent: {
          50: '#fff5eb',
          100: '#ffe9d1',
          200: '#ffd0a2',
          300: '#ffb069',
          400: '#ff8532',
          500: '#fb6510',
          600: '#ec4b06',
          700: '#c43708',
          800: '#9c2d0e',
          900: '#7e280f',
          950: '#441105',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 16px -2px rgb(15 40 30 / 0.08), 0 4px 24px -4px rgb(15 40 30 / 0.06)',
        lift: '0 12px 32px -8px rgb(15 40 30 / 0.18)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease both',
        'fade-up': 'fadeUp 0.5s ease both',
        'slide-up': 'slideUp 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'pop': 'pop 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        fadeUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(24px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pop: { from: { opacity: '0', transform: 'scale(0.92)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
        pulseSoft: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.55' } },
      },
    },
  },
  plugins: [],
};
