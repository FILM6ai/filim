/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // FILM6 V2 (Dec 2026): dark, framed, modern - benchmark filmsai.com.
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-inter)', 'sans-serif'],
        body: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#07080C',
        panel: '#0E1015',
        line: '#22252C',
        mist: '#A8ADBD',
        ice: '#69BDE9', // midway between the first #46C2FF and the logo-soft #8CB8D4 (Francois, 1 Dec)
        heading: '#2D4A68',
        paragaraph: "#333333",
        buttonColor: '#228FFF',
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      screen: {
        "listing": {max: '1130px'},
      },
        
    },
  },
  plugins: [],
};
