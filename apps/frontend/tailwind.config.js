/** @type {import('tailwindcss').Config} */
// 设计 Token 对齐 UIUX §4.1（主色 #2563eb / 强调 #06b6d4），禁止硬编码色值。
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eef4ff', 100: '#dbe6ff', 500: '#2563eb', 600: '#1d4ed8', 700: '#1e40af' },
        glow: { 400: '#22d3ee', 500: '#06b6d4' },
        ink: '#0f172a',
        sub: '#475569',
        ok: '#16a34a',
        warn: '#d97706',
        danger: '#dc2626',
        surface: '#ffffff',
        bg: '#f8fafc',
        border: '#e2e8f0',
      },
      fontFamily: {
        sans: ['Inter', 'Sora', 'PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
      },
      borderRadius: { lg: '8px', xl: '12px', '2xl': '16px' },
      boxShadow: {
        nav: '0 1px 2px rgba(15,23,42,.04), 0 8px 24px rgba(15,23,42,.06)',
        card: '0 1px 3px rgba(15,23,42,.08), 0 8px 20px rgba(15,23,42,.05)',
      },
      maxWidth: { '7xl': '1280px' },
    },
  },
  plugins: [],
}
