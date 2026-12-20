/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Deep madder red, the base of block-print textiles
        primary: {
          DEFAULT: '#4B1416',
          50: '#FBF1E4',
          100: '#F3E1C8',
          200: '#E5C79E',
          300: '#D3A673',
          400: '#B98545',
          500: '#9A6428',
          600: '#7E4A1B',
          700: '#653514',
          800: '#4B1416',
          900: '#38100F',
          950: '#250A08',
        },
        // Saffron / turmeric
        secondary: { DEFAULT: '#B4691F', light: '#D08A3E', dark: '#8E4E14' },
        // Brass and zari gold
        gold: { DEFAULT: '#C9A227', light: '#E8CE86', dark: '#96751A' },
        // Handmade-paper creams
        cream: { DEFAULT: '#FBF5E9', deep: '#F4E8D3', card: '#FFFBF3' },
        // Warm ink instead of blue-black
        ink: { DEFAULT: '#2B1A14', soft: '#5A4436' },
      },
      fontFamily: {
        sans: ['Karla', 'system-ui', 'sans-serif'],
        display: ['Marcellus', 'Georgia', 'serif'],
      },
      boxShadow: {
        temple: '0 10px 30px -18px rgba(75, 20, 22, 0.55)',
      },
    },
  },
  plugins: [],
};
