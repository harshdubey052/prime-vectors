/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        solar: {
          bg: '#F4F6F4',
          sidebar: '#080809',
          card: '#FEFEFE',
          secondary: '#EDF1EE',
          amber: '#BC9C54',
          blue: '#5BA898',
          forest: '#32554F',
          sage: '#B0C0B5',
          terracotta: '#B34518',
          success: '#32554F',
          warning: '#BC9C54',
          danger: '#B34518',
          text: '#080809',
          muted: '#57635D',
          border: 'rgba(176, 192, 181, 0.55)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 6px 24px -8px rgba(8, 8, 9, 0.08), 0 1px 3px rgba(8, 8, 9, 0.04)',
        glow: '0 8px 24px -6px rgba(91, 168, 152, 0.28)',
      },
    },
  },
  plugins: [],
}
