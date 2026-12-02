import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lime: 'var(--color-lime)',
        ink: 'var(--color-ink)',
        'ink-fill': 'var(--color-ink-fill)',
        'on-accent': 'var(--color-on-accent)',
        canvas: 'var(--color-canvas)',
        white: 'var(--color-white)',
        surface: 'var(--color-surface)',
        green: 'var(--color-green)',
        blue: 'var(--color-blue)',
        muted: 'var(--color-muted)',
        'muted-dark': 'var(--color-muted-on-dark)',
        line: 'var(--color-border)',
        danger: 'var(--color-danger)',
        warning: 'var(--color-warning)',
        'success-text': 'var(--color-success-text)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
      },
      fontSize: {
        hero: ['var(--text-hero)', { lineHeight: '1.16', fontWeight: '300' }],
        amount: ['var(--text-amount)', { lineHeight: '1.25', fontWeight: '400' }],
        title: ['var(--text-title)', { lineHeight: '1.33', fontWeight: '600' }],
        heading: ['var(--text-heading)', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['var(--text-body)', { lineHeight: '1.55', fontWeight: '400' }],
        label: ['var(--text-label)', { lineHeight: '1.5', fontWeight: '500' }],
        caption: ['var(--text-caption)', { lineHeight: '1.43', fontWeight: '400' }],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        sheet: 'var(--radius-sheet)',
        tile: 'var(--radius-tile)',
        input: 'var(--radius-input)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        float: 'var(--shadow-float)',
      },
      spacing: {
        screen: '20px',
      },
    },
  },
  plugins: [],
};

export default config;
