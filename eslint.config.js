import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import stylistic from '@stylistic/eslint-plugin'

export default defineConfig( [
  // The docs site is skipped, except the playground, which keeps the root rules. The smoke apps are
  // separate consumer projects with their own tsconfig.
  globalIgnores( ['dist', 'scripts/smoke', 'api-docs', 'coverage', 'docs/*', '!docs/src/', 'docs/src/*', '!docs/src/playground/'] ),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      '@stylistic': stylistic
    },
    rules: {
      '@stylistic/jsx-max-props-per-line': [
        'error',
        {
          maximum: { single: 4, multi: 1 }
        }
      ],

      '@stylistic/jsx-first-prop-new-line': ['error', 'multiline-multiprop'],

      'no-multiple-empty-lines': ['error', { max: 3, maxEOF: 1 }]
    },
  },
  {
    // Fast refresh only matters in the playground; the library exports providers and hooks side by side.
    files: ['docs/src/playground/**/*.{ts,tsx}'],
    extends: [reactRefresh.configs.vite],
  },
  {
    files: [
      'src/shared/**',
      'src/video-player/bindings/**',
      'src/video-player/keyboard/**',
      'src/video-player/events.ts',
      'src/video-player/instance.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'Core-layer file: must stay framework-free.' },
            { name: 'react-dom', message: 'Core-layer file: must stay framework-free.' },
            { name: 'zustand', message: 'Core-layer file: must stay framework-free.' },
          ],
          patterns: [
            {
              group: ['react/*', 'react-dom/*'],
              message: 'Core-layer file: must stay framework-free.',
            },
          ],
        },
      ],
    },
  },
  {
    // The non-React entries: no React, no peers, and nothing from the player's React layers. Type-only
    // imports from `types/` are fine.
    files: ['src/utils/**', 'src/media/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'Non-React entry: must stay framework-free.' },
            { name: 'react-dom', message: 'Non-React entry: must stay framework-free.' },
            { name: 'zustand', message: 'Non-React entry: must stay framework-free.' },
            { name: 'lucide-react', message: 'Non-React entry: must stay framework-free.' },
            { name: 'hls.js', message: 'Non-React entry: regular files only, no hls.js.' },
          ],
          patterns: [
            {
              group: ['react/*', 'react-dom/*', 'zustand/*', 'lucide-react/*'],
              message: 'Non-React entry: must stay framework-free.',
            },
            {
              group: ['**/components', '**/components/**', '**/contexts', '**/contexts/**', '**/store', '**/store/**', '**/core', '**/core/**'],
              message: 'Non-React entry: must not import the player\'s React layers.',
            },
          ],
        },
      ],
    },
  },
] )
