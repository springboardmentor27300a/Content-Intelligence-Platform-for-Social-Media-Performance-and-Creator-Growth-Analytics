/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#705bd1',
          hover: '#5d49bd',
          soft: '#f0edff',
          tint: '#eeeaff',
        },
        canvas: '#f6f7fb',
        ink: {
          DEFAULT: '#252a41',
          heading: '#292e49',
          body: '#42475c',
          muted: '#70768a',
          subtle: '#85899b',
        },
        line: '#eaecf2',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'Arial', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'card-soft': '0 3px 12px rgba(30, 40, 80, 0.04)',
        'card-hover': '0 10px 28px rgba(40, 45, 80, 0.08)',
        'brand-sm': '0 4px 14px rgba(112, 91, 209, 0.22)',
      },
    },
  },
  plugins: [],
};
