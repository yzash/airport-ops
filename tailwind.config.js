/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0A0A0A',
        'ink-2': '#1A1A1A',
        muted: '#5C6066',
        'muted-2': '#8A8F96',
        rule: '#E5E5E5',
        'rule-2': '#F0F0F0',
        paper: '#FFFFFF',
        'paper-2': '#FAFAF8',
        'paper-3': '#F4F4F1',
        accent: '#1E6FFF',
        'accent-soft': '#E8F0FF',
        warn: '#C0392B',
        ok: '#0A7C53',
      },
      fontFamily: {
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        none: '0',
      },
      boxShadow: {
        card: '0 1px 2px rgba(10,10,10,0.04), 0 1px 1px rgba(10,10,10,0.03)',
        page: '0 1px 3px rgba(10,10,10,0.06)',
      },
    },
  },
  plugins: [],
}
