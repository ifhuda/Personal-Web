/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./admin/index.html", "./src/**/*.{js,jsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        abyss: v("abyss"), // page background
        panel: v("panel"), // raised surfaces
        line: v("line"), // borders & rules
        mist: v("mist"), // primary text
        fog: v("fog"), // secondary text
        signal: v("signal"), // accent
        warn: v("warn"),
        ok: v("ok"),
      },
      fontFamily: {
        sans: ['"Archivo Variable"', "system-ui", "sans-serif"],
      },
      fontSize: {
        // Modular scale (~1.25) from a 17px base
        xs: ["0.8125rem", { lineHeight: "1.4" }],
        sm: ["0.9375rem", { lineHeight: "1.55" }],
        base: ["1.0625rem", { lineHeight: "1.65" }],
        lg: ["1.25rem", { lineHeight: "1.5" }],
        xl: ["1.5625rem", { lineHeight: "1.3" }],
        "2xl": ["1.953rem", { lineHeight: "1.2" }],
        "3xl": ["2.441rem", { lineHeight: "1.1" }],
      },
      maxWidth: { page: "72rem", prose: "66ch" },
      borderRadius: { DEFAULT: "6px", lg: "10px" },
    },
  },
  plugins: [],
};
