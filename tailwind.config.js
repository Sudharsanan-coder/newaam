/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    // Bank color themes - blue
    'bg-blue-600', 'bg-blue-700', 'bg-blue-500', 'bg-blue-50', 'bg-blue-100',
    'text-blue-600', 'text-blue-700', 'text-blue-500', 'text-blue-400',
    'border-blue-600', 'border-blue-200', 'border-blue-100',
    'ring-blue-500', 'ring-blue-300',
    'from-blue-600', 'to-blue-700', 'from-blue-500', 'to-blue-600',
    'hover:bg-blue-700', 'hover:bg-blue-50',
    'focus:ring-blue-500',
    // purple
    'bg-purple-600', 'bg-purple-700', 'bg-purple-500', 'bg-purple-50', 'bg-purple-100',
    'text-purple-600', 'text-purple-700', 'text-purple-500', 'text-purple-400',
    'border-purple-600', 'border-purple-200', 'border-purple-100',
    'from-purple-600', 'to-purple-700', 'from-purple-500', 'to-purple-600',
    'hover:bg-purple-700', 'hover:bg-purple-50',
    // emerald
    'bg-emerald-600', 'bg-emerald-700', 'bg-emerald-500', 'bg-emerald-50', 'bg-emerald-100',
    'text-emerald-600', 'text-emerald-700', 'text-emerald-500', 'text-emerald-400',
    'border-emerald-600', 'border-emerald-200', 'border-emerald-100',
    'from-emerald-600', 'to-emerald-700',
    'hover:bg-emerald-700', 'hover:bg-emerald-50',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        poppins: ['Poppins', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'skeleton': 'skeleton 1.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        skeleton: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 12px 0 rgba(0,0,0,0.08), 0 2px 4px -1px rgba(0,0,0,0.06)',
        'modal': '0 20px 60px -10px rgba(0,0,0,0.18)',
        'sidebar': '1px 0 0 0 rgba(0,0,0,0.06)',
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
}
