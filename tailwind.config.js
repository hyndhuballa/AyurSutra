/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'ayurveda-primary': '#8B5A3C',
        'ayurveda-secondary': '#D4A574',
        'ayurveda-dark': '#6B4423',
        'ayurveda-light': '#F5E6D3',
        'ayurveda-gold': '#DAA520',
        'ayurveda-accent': '#F4A261',
        'ayurveda-sage': '#9CAF88',
        'ayurveda-earth': '#8B7355',
        'ayurveda-cream': '#FFF8DC',
        'ayurveda-wellness': {
          50: '#FFF8F0',
          100: '#FFF0E1',
          200: '#FFE1C3',
          300: '#FFD2A5',
          400: '#FFC387',
          500: '#FFB469',
          600: '#E6A25F',
          700: '#CC9055',
          800: '#B37E4B',
          900: '#996C41'
        }
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'serif': ['Georgia', 'serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      },
      boxShadow: {
        'ayurveda': '0 4px 6px -1px rgba(139, 90, 60, 0.1), 0 2px 4px -1px rgba(139, 90, 60, 0.06)',
        'ayurveda-lg': '0 10px 15px -3px rgba(139, 90, 60, 0.1), 0 4px 6px -2px rgba(139, 90, 60, 0.05)',
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}