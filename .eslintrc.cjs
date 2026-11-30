module.exports = {
  root: true,
  env: { browser: true, es2023: true },
  extends: ["eslint:recommended", "plugin:react/recommended", "plugin:react/jsx-runtime", "plugin:react-hooks/recommended"],
  ignorePatterns: ["dist", ".ssr", "node_modules"],
  parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  settings: { react: { version: "18.3" } },
  rules: { "react/prop-types": "off", "react/no-unescaped-entities": "off" },
  overrides: [
    { files: ["api/**/*.js", "scripts/**/*.mjs", "tests/**/*.mjs", "shared/**/*.js", "*.config.js"], env: { node: true, browser: false } },
  ],
};
