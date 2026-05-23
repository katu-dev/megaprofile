/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Steam palette (kept for legacy usage)
        steam: {
          dark: '#1b2838',
          darker: '#171a21',
          blue: '#1a9fff',
          green: '#5c7e10',
          gray: '#2a475e',
          light: '#c7d5e0',
        },
        // Theme-aware semantic tokens (backed by CSS variables)
        bg: {
          base:    'rgb(var(--color-bg-base) / <alpha-value>)',
          surface: 'rgb(var(--color-bg-surface) / <alpha-value>)',
          elevated:'rgb(var(--color-bg-elevated) / <alpha-value>)',
          card:    'rgb(var(--color-bg-card) / <alpha-value>)',
        },
        border: {
          subtle:  'rgb(var(--color-border-subtle) / <alpha-value>)',
          DEFAULT: 'rgb(var(--color-border) / <alpha-value>)',
          strong:  'rgb(var(--color-border-strong) / <alpha-value>)',
        },
        text: {
          primary:   'rgb(var(--color-text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          muted:     'rgb(var(--color-text-muted) / <alpha-value>)',
          disabled:  'rgb(var(--color-text-disabled) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--color-accent) / <alpha-value>)',
          muted:   'rgb(var(--color-accent-muted) / <alpha-value>)',
        },
      },
      backdropBlur: {
        card: '12px',
      },
    },
  },
  plugins: [],
}
