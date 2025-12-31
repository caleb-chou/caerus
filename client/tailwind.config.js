/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'casino-green': '#0e3b2e',
                'casino-green-dark': '#061a14',
                'felt': '#35654d',
                'gold': '#d4af37',
                'card-white': '#fdfdfd',
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
