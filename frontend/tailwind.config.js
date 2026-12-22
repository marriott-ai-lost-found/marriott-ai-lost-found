/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Marriott.com palette: pure white canvas, near-black ink, hairline gray,
        // Bonvoy coral as decorative accent only (never primary CTA).
        canvas: '#FFFFFF',
        ink: '#1C1C1C',
        hairline: '#C4C4C4',
        muted: '#707070',
        soft: '#EEEEEE',
        coral: '#FF8D6B',
        // "navy" dipertahankan sebagai skala netral gelap agar halaman lama ikut konsisten.
        navy: {
          50: '#F7F7F7',
          100: '#EFEFEF',
          200: '#E3E3E3',
          300: '#C4C4C4',
          400: '#9A9A9A',
          500: '#707070',
          600: '#555555',
          700: '#3D3D3D',
          800: '#2A2A2A',
          900: '#1C1C1C',
          950: '#111111',
        },
        // "gold" dipetakan ke Bonvoy coral (aksen dekoratif, mis. overline, ikon, progress).
        gold: {
          50: '#FFF5F1',
          100: '#FFE8E0',
          200: '#FFD0C2',
          300: '#FFB59F',
          400: '#FF9C80',
          500: '#FF8D6B',
          600: '#F0744F',
          700: '#C95A3A',
          800: '#9C432A',
          900: '#6E2F1E',
        },
        // Slate dibuat netral (tanpa biru) agar teks sekunder & garis sesuai gaya Marriott.
        slate: {
          50: '#FAFAFA',
          100: '#F5F5F5',
          200: '#E5E5E5',
          300: '#D4D4D4',
          400: '#A3A3A3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
          950: '#0A0A0A',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        display: ['Inter', '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: 'none',
        lifted: '0 12px 36px rgba(28,28,28,0.14)',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'slide-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'fade-up': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'slide-in': 'slide-in 0.2s ease-out',
        'fade-up': 'fade-up 0.3s ease-out both',
      },
    },
  },
  plugins: [],
};
