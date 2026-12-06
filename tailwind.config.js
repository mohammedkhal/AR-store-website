/** @type {import('tailwindcss').Config} */
const role = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

export default {
  content: ['./src/**/*.{ts,tsx}'],
  // Hover styles apply only on devices that can hover, so taps never leave a stuck state.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: role('bg'), deep: role('bg-deep') },
        surface: role('surface'),
        ink: { DEFAULT: role('text'), muted: role('text-muted') },
        primary: { DEFAULT: role('primary'), deep: role('primary-deep'), on: role('on-primary') },
        action: { DEFAULT: role('action'), deep: role('action-deep'), on: role('on-action') },
        line: role('border'),
        danger: role('danger'),
      },
      fontFamily: {
        display: ['"Readex Pro Variable"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['var(--text-display)', { lineHeight: '1.08', letterSpacing: '-0.01em' }],
        title: ['var(--text-title)', { lineHeight: '1.2' }],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
        sheet: 'var(--shadow-sheet)',
      },
      maxWidth: { page: 'var(--page-max)' },
      spacing: { gutter: 'var(--page-gutter)', header: 'var(--header-height)' },
      zIndex: {
        header: 'var(--z-header)',
        sticky: 'var(--z-sticky-bar)',
        sheet: 'var(--z-sheet)',
        toast: 'var(--z-toast)',
      },
      transitionTimingFunction: { out: 'var(--ease-out)' },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
      },
      keyframes: {
        enter: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'none' },
        },
        'sheet-in': { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '60%': { opacity: '1', transform: 'scale(1.03)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        enter: 'enter 520ms var(--ease-out) both',
        'sheet-in': 'sheet-in var(--duration-slow) var(--ease-out) both',
        'fade-in': 'fade-in var(--duration-base) ease-out both',
        pop: 'pop 420ms var(--ease-out) both',
      },
    },
  },
  plugins: [],
};
