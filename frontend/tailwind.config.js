/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#1db954', dark: '#169c46' },
        base: '#121212',
        surface: { DEFAULT: '#181818', raised: '#242424', hover: '#2a2a2a' },
        muted: '#b3b3b3',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
