/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F4F6FA',
          100: '#E5EAF2',
          200: '#C8D2E1',
          300: '#9DB0C9',
          400: '#6C86A8',
          500: '#47638A',
          600: '#30496C',
          700: '#223755',
          800: '#1A2E49',
          900: '#14263D',
          950: '#0C1828',
        },
        gold: {
          50: '#FAF7F0',
          100: '#F3ECDC',
          200: '#E6D5B3',
          300: '#D5BB85',
          400: '#C4A56C',
          500: '#B9975B',
          600: '#9E7C45',
          700: '#7E6136',
          800: '#5F4A2A',
          900: '#3F311C',
        },
        canvas: '#F2F4F7',
        ink: '#1F2937',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 4px 16px -4px rgba(16,24,40,0.08)',
        lifted: '0 12px 32px -8px rgba(20,38,61,0.25)',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0', transform: 'translateY(4px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'slide-in': { '0%': { opacity: '0', transform: 'translateX(16px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
        'slide-in': 'slide-in 0.25s ease-out',
      },
    },
  },
  plugins: [],
};
