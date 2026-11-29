import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import stylistic from '@stylistic/eslint-plugin'

export default defineConfig( [
  globalIgnores( ['dist'] ),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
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
] )
