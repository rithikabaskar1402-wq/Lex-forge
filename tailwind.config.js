/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f6fb',
          100: '#e6ebf5',
          200: '#c8d4ea',
          300: '#9db3d6',
          400: '#6b8abc',
          500: '#4a6ba5',
          600: '#3a5488',
          700: '#2f4370',
          800: '#263559',
          900: '#1a2740',
          950: '#0d1526',
        },
        royal: {
          50: '#f3f0ff',
          100: '#e9e2ff',
          200: '#d4c7fc',
          300: '#b6a1f8',
          400: '#9678f2',
          500: '#7c55ea',
          600: '#6a3fdb',
          700: '#5a30bd',
          800: '#4a2a99',
          900: '#3d267c',
        },
        success: '#34d399',
        warning: '#fbbf24',
        danger: '#f87171',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 40px rgba(124, 85, 234, 0.25)',
      },
    },
  },
  plugins: [],
};
