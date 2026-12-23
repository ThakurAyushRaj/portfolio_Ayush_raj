/* ESLint 8 config for `npm run lint` (TypeScript + React hooks). */
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', 'node_modules', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  plugins: ['react-refresh'],
  rules: {
    // Keeps Vite's fast refresh working: component files should only export components.
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    // A leading underscore marks a value that is unused on purpose.
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
    ],
  },
  overrides: [
    {
      // Vercel functions and build config run on Node, not in the browser.
      files: ['api/**/*.ts', 'vite.config.ts'],
      env: { browser: false, node: true },
    },
    {
      // Ported WebGL fluid simulation, kept untyped under @ts-nocheck.
      files: ['src/components/ui/SplashCursor.tsx'],
      rules: {
        '@typescript-eslint/ban-ts-comment': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
      },
    },
  ],
};
