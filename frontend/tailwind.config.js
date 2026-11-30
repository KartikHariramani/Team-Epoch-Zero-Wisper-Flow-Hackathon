/** @type {import('tailwindcss').Config} */
// Design tokens derived from the reference frame (cream canvas, near-black frame,
// warm orange accent). Semantic status colours follow the Voice Orb spec in
// WORK_DISTRIBUTION.md (sky = idle, crimson = listening, amber = processing, emerald = speaking/called).
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#1c1c1e', soft: '#2a2a2d', line: '#3a3a3e' },
        cream: { DEFAULT: '#f7f3ec', paper: '#fbf9f5', deep: '#efe8db', line: '#e4dccd' },
        muted: '#66666b',
        accent: { DEFAULT: '#f58a2e', deep: '#d96f14', soft: '#fde8d3' },
        lime: '#d9d400',
        status: {
          sky: '#2b8fd9',
          crimson: '#d6293a',
          amber: '#e59a0f',
          emerald: '#0f9f68'
        }
      },
      fontFamily: {
        sans: ['"Hanken Grotesk"', '"Noto Sans Devanagari"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif']
      },
      borderRadius: { frame: '48px', panel: '36px', card: '24px' },
      boxShadow: {
        card: '0 1px 0 rgba(28,28,30,0.04), 0 12px 32px -16px rgba(28,28,30,0.18)',
        orb: '0 24px 48px -16px rgba(28,28,30,0.35)'
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'ping-soft': { '0%': { transform: 'scale(1)', opacity: '0.55' }, '100%': { transform: 'scale(1.9)', opacity: '0' } },
        wave: { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        'pulse-ring': { '0%,100%': { boxShadow: '0 0 0 0 rgba(15,159,104,0.45)' }, '50%': { boxShadow: '0 0 0 14px rgba(15,159,104,0)' } }
      },
      animation: {
        'fade-up': 'fade-up .35s ease-out both',
        'ping-soft': 'ping-soft 1.6s cubic-bezier(0,0,.2,1) infinite',
        wave: 'wave 0.9s ease-in-out infinite',
        shimmer: 'shimmer 1.4s infinite',
        float: 'float 6s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.8s ease-out infinite'
      }
    }
  },
  plugins: []
};
