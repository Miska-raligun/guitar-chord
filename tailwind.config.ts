import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // 舞台感深色：带一点蓝紫的墨色中性色
      colors: {
        zinc: {
          50:  '#f7f7fb',
          100: '#ececf4',
          200: '#d6d6e4',
          300: '#b4b4c8',
          400: '#8c8ca6',
          500: '#64647e',
          600: '#46465c',
          700: '#303042',
          800: '#20202e',
          900: '#16161f',
          950: '#0b0b12',
        },
        // 霓虹橙作为主强调色，搭配 fuchsia 做渐变
        amber: {
          50:  '#fff6ed',
          100: '#ffead3',
          200: '#ffd0a5',
          300: '#ffb070',
          400: '#ff8c42',
          500: '#ff6b1f',
          600: '#ea540c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
      },
      boxShadow: {
        glow:      '0 0 0 1px rgba(255,107,31,.35), 0 8px 30px -6px rgba(255,107,31,.55)',
        'glow-sm': '0 0 16px -2px rgba(255,107,31,.55)',
        'glow-fuchsia': '0 8px 30px -6px rgba(217,70,239,.5)',
      },
      keyframes: {
        'ring-out': {
          '0%':   { transform: 'scale(1)', opacity: '0.55' },
          '100%': { transform: 'scale(1.9)', opacity: '0' },
        },
      },
      animation: {
        'ring-out': 'ring-out 1.8s cubic-bezier(0.2,0.6,0.3,1) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
