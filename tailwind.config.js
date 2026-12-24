/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060B16',
          900: '#0A1122',
          850: '#0E172D',
          800: '#13203B',
          700: '#1D2F54',
          600: '#2A4170',
        },
        ice: {
          400: '#38BDF8',
          500: '#0EA5E9',
        },
        cobalt: {
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
        },
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.35)',
        'elevated': '0 10px 30px -10px rgba(2, 6, 23, 0.65)',
        'accent-glow': '0 0 0 1px rgba(56, 189, 248, 0.28), 0 8px 24px -6px rgba(14, 165, 233, 0.22)',
      },
    },
  },
  plugins: [],
};
