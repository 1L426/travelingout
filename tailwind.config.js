/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        monet: {
          sage: '#8FBC8F',
          'sage-light': '#A8D5A8',
          'sage-dark': '#6B8E6B',
          sky: '#87CEEB',
          'sky-light': '#B0E0E6',
          'sky-dark': '#5F9EA0',
          plum: '#DDA0DD',
          'plum-light': '#E6C4E6',
          wheat: '#F5DEB3',
          'wheat-light': '#FFF8DC',
          peach: '#FFDAB9',
          lavender: '#E6E6FA',
          rose: '#FFE4E1',
          honeydew: '#F0FFF0',
          cream: '#FAF9F6',
          beige: '#F5F5DC',
          charcoal: '#4A4A4A',
          dark: '#2C3E50',
        },
        // 编辑式设计系统色板
        surface: {
          DEFAULT: '#FBFAF7',
          2: '#F5F3EE',
          3: '#EDEAE2',
          elevated: '#FFFFFF',
        },
        ink: {
          DEFAULT: '#1C2A30',
          2: '#3C4D54',
          3: '#6B7B82',
          4: '#9CA8AE',
        },
        rule: '#E6E2D8',
        sage: {
          DEFAULT: '#7A9F87',
          deep: '#4D6E5A',
        },
        clay: '#C97C5D',
        skyink: '#5C7896',
      },
      fontFamily: {
        display: ['Italiana', '"Noto Serif SC"', 'Georgia', 'serif'],
        serif: ['"Noto Serif SC"', 'Georgia', 'Cambria', 'serif'],
        sans: ['Asap', '"PingFang SC"', '"Microsoft YaHei"', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        body: ['Asap', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      fontSize: {
        // 编辑式大标题尺度 (基于 1.333 比例 ratio)
        'eyebrow': ['11px', { lineHeight: '14px', letterSpacing: '0.16em' }],
        'caption': ['12px', { lineHeight: '18px' }],
        'body-sm': ['13px', { lineHeight: '20px' }],
        'body': ['15px', { lineHeight: '24px' }],
        'lead': ['18px', { lineHeight: '28px' }],
        'h3': ['24px', { lineHeight: '30px', letterSpacing: '-0.01em' }],
        'h2': ['32px', { lineHeight: '38px', letterSpacing: '-0.012em' }],
        'h1': ['44px', { lineHeight: '48px', letterSpacing: '-0.014em' }],
        'display-sm': ['60px', { lineHeight: '60px', letterSpacing: '-0.018em' }],
        'display': ['96px', { lineHeight: '92px', letterSpacing: '-0.02em' }],
        'display-lg': ['140px', { lineHeight: '128px', letterSpacing: '-0.025em' }],
      },
      letterSpacing: {
        'eyebrow': '0.18em',
      },
      maxWidth: {
        'reading': '70ch',
      },
      transitionTimingFunction: {
        'editorial': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
