import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', 'tmp/**'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,cts,mts}'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-useless-assignment': 'warn',
      'no-control-regex': 'warn',
      'preserve-caught-error': 'warn'
    }
  },
  {
    files: ['**/*.{js,mjs,cjs}', 'src/backend/**/*.ts', 'src/desktop/**/*.{ts,cts}', 'tests/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.node }
  },
  {
    files: ['src/frontend/src/**/*.{ts,tsx}', 'tests/frontend/**/*.{ts,tsx}', 'tests/desktop/browser-smoke.mjs'],
    languageOptions: { globals: globals.browser }
  },
  {
    files: ['src/frontend/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }]
    }
  },
  prettier
)
