import type { Config } from 'tailwindcss';

/**
 * OPTIMUS '27 design system — derived from the official butterfly logo palette:
 * Gold #FDCD0D -> Amber #FB9513 -> Orange #FD6535 -> Pink #FC2C9C ->
 * Violet #9946FD -> Electric Blue #218EFD -> Sky Cyan #02B7FD over obsidian plum #0D0417.
 * Legacy token names (midnight / royal / cyan / gold / slate) are remapped so
 * every existing component automatically adopts the theme.
 * Slate is inverted (50 = darkest surface, 900 = lightest ink) for dark glass UI.
 */
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: { DEFAULT: '#0D0417', 800: '#1A0826', 700: '#240B33', 600: '#2F1042' },
        plum: '#1E0322',
        royal: {
          DEFAULT: '#9946FD', 600: '#9946FD', 500: '#AC25F1',
          100: 'rgba(153,70,253,0.24)', 50: 'rgba(153,70,253,0.14)',
        },
        cyan: { DEFAULT: '#02B7FD', 600: '#3DCBFF', 100: 'rgba(2,183,253,0.16)' },
        gold: {
          DEFAULT: '#FB9513', 600: '#FDCD0D',
          100: 'rgba(251,149,19,0.22)', 50: 'rgba(253,205,13,0.12)',
        },
        neon: {
          gold: '#FDCD0D', amber: '#FB9513', orange: '#FD6535', pink: '#FC2C9C',
          magenta: '#AC25F1', violet: '#9946FD', blue: '#218EFD', cyan: '#02B7FD',
        },
        neutral: { bg: 'rgba(255,255,255,0.025)' },
        slate: {
          50: '#0D0A24', 100: '#171238', 200: '#261E52', 300: '#3B2E73',
          400: '#7CBCE0', 500: '#A6DCF7', 600: '#CEF0FF', 700: '#E5F7FF',
          800: '#F2FBFF', 900: '#FFFFFF',
        },
        emerald: {
          50: 'rgba(16,185,129,0.12)', 100: 'rgba(16,185,129,0.18)', 200: 'rgba(52,211,153,0.32)',
          300: '#6EE7B7', 400: '#34D399', 500: '#10B981', 600: '#34D399', 700: '#6EE7B7',
          800: '#A7F3D0', 900: '#D1FAE5',
        },
        amber: {
          50: 'rgba(251,149,19,0.14)', 100: 'rgba(251,149,19,0.22)', 200: 'rgba(253,205,13,0.34)',
          300: '#FDE047', 400: '#FDCD0D', 500: '#FB9513', 600: '#FDCD0D', 700: '#FDE047',
          800: '#FEF08A', 900: '#FEF9C3',
        },
        rose: {
          50: 'rgba(252,44,156,0.12)', 100: 'rgba(252,44,156,0.2)', 200: 'rgba(252,44,156,0.34)',
          300: '#FF9BD1', 400: '#FC2C9C', 500: '#F43F5E', 600: '#FC2C9C', 700: '#FF9BD1',
          800: '#FFC7E5', 900: '#FFE4F2',
        },
        violet: {
          50: 'rgba(153,70,253,0.14)', 100: 'rgba(153,70,253,0.24)', 200: 'rgba(172,37,241,0.34)',
          300: '#C99AFF', 400: '#AC25F1', 500: '#9946FD', 600: '#AC25F1', 700: '#C99AFF',
          800: '#E2C9FF', 900: '#F1E6FF',
        },
        blue: {
          50: 'rgba(33,142,253,0.12)', 100: 'rgba(33,142,253,0.2)', 200: 'rgba(33,142,253,0.34)',
          300: '#85C4FF', 400: '#218EFD', 500: '#3965F9', 600: '#218EFD', 700: '#85C4FF',
          800: '#BDE0FF', 900: '#DDEFFF',
        },
      },
      fontFamily: {
        sans: ['"Chakra Petch"', '"Orbitron"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Orbitron"', '"Chakra Petch"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: 'none',
        lift: 'none',
        glow: 'none',
        cyan: 'none',
      },
      borderRadius: { xl2: '1.125rem' },
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        drift: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(4%, -5%, 0) scale(1.08)' },
        },
        driftAlt: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1.04)' },
          '50%': { transform: 'translate3d(-6%, 4%, 0) scale(0.96)' },
        },
        pulseGlow: {
          '0%,100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 50%' },
          '100%': { backgroundPosition: '-200% 50%' },
        },
      },
      animation: {
        drift: 'drift 22s ease-in-out infinite',
        'drift-alt': 'driftAlt 26s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 5s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
