/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./client/index.html",
    "./client/src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Kaladhar White-First Studio Palette
        surface: {
          white: '#FFFFFF',
          cream: '#FAF9F6',
          slate: '#F1F5F9',
          ice: '#EBF3FC',
        },
        charcoal: {
          950: '#000000',
          900: '#0F172A',
          800: '#172033',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8',
          300: '#CBD5E1',
          200: '#E2E8F0',
          100: '#EDF2F7',
          50: '#F8FAFC',
        },
        accent: {
          blue: '#2563EB',
          ice: '#C7DBF7',
          sky: '#B4CEF3',
          gold: '#D97706',
          amber: '#F59E0B',
        },
        status: {
          success: '#16A34A',
          'success-bg': '#DCFCE7',
          warning: '#CA8A04',
          'warning-bg': '#FEF3C7',
          error: '#DC2626',
          'error-bg': '#FEF2F2',
          info: '#172033',
          'info-bg': '#EBF3FC',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'card': '0 4px 14px rgba(23, 32, 51, 0.05)',
        'card-hover': '0 12px 32px rgba(23, 32, 51, 0.07)',
        'popover': '0 10px 38px -10px rgba(22, 23, 24, 0.35), 0 10px 20px -15px rgba(22, 23, 24, 0.2)',
        'ring-focus': '0 0 0 3px rgba(199, 219, 247, 0.5)',
      },
      borderRadius: {
        'card': '16px',
        'button': '12px',
        'input': '10px',
      },
      transitionTimingFunction: {
        'apple': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      transitionDuration: {
        'fast': '150ms',
        'interactive': '220ms',
        'smooth': '400ms',
      }
    },
  },
  plugins: [],
};
