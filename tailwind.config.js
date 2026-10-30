/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        poppinsMed: ['PoppinsMedium', 'sans-serif'],
        poppinsBold: ['PoppinsBold', 'sans-serif'],
      },
    },
  },
  plugins: [require('daisyui')],
  daisyui: {
    // Include a broad set of built‑in DaisyUI themes plus our customs
    themes: [
      'light',
      'dark',
      'cupcake',
      'bumblebee',
      'emerald',
      'corporate',
      'synthwave',
      'retro',
      'cyberpunk',
      'valentine',
      'halloween',
      'garden',
      'forest',
      'aqua',
      'lofi',
      'pastel',
      'fantasy',
      'wireframe',
      'black',
      'luxury',
      'dracula',
      'cmyk',
      'autumn',
      'business',
      'acid',
      'lemonade',
      'night',
      'coffee',
      'winter',
      'dim',
      'nord',
      'sunset',
      {
        ikbu: {
          primary: '#514cff',
          secondary: '#59afc9',
          accent: '#e7632b',
          neutral: '#3D4451',
          'base-100': '#ffffff',
          'base-200': '#f3f4f6',
          info: '#308dff',
          success: '#1b987b',
          warning: '#d8c627',
          error: '#fc3f3f',
          '--rounded-box': '1.25rem', // 20px
          '--rounded-btn': '0.75rem', // 12px
          '--rounded-badge': '1rem',
        },
      },
      {
        'ikbu-dark': {
          primary: '#7c83ff',
          secondary: '#59afc9',
          accent: '#ff8a4c',
          neutral: '#1f2937',
          'base-100': '#0f172a',
          'base-200': '#111827',
          info: '#60a5fa',
          success: '#34d399',
          warning: '#f59e0b',
          error: '#f87171',
          '--rounded-box': '1.25rem', // 20px
          '--rounded-btn': '0.75rem', // 12px
          '--rounded-badge': '1rem',
        },
      },
    ],
  },
}
