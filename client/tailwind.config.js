/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0f7f3',
          100: '#dceee3',
          200: '#b8ddc7',
          300: '#89c4a3',
          400: '#56a37b',
          500: '#35845d',
          600: '#2d6a4f',
          700: '#1b4332',
          800: '#163529',
          900: '#0f241c',
        },
        cream: {
          50: '#fdfcf9',
          100: '#faf9f5',
          200: '#f2f0e8',
          300: '#e7e4d8',
        },
        amberwarm: {
          50: '#fffbeb',
          100: '#fef3c7',
          600: '#d97706',
          700: '#b45309',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(27, 67, 50, 0.04), 0 8px 24px -12px rgba(27, 67, 50, 0.08)',
        lift: '0 14px 36px -14px rgba(27, 67, 50, 0.16)',
      },
    },
  },
  plugins: [],
};
