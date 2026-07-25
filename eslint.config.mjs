import tsparser from '@typescript-eslint/parser'
import tsplugin from '@typescript-eslint/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import react from 'eslint-plugin-react'
import js from '@eslint/js'

// ---------------------------------------------------------------------------
// Browser + Node globals (no-undef whitelist)
// ---------------------------------------------------------------------------

const browserGlobals = {
  // React JSX runtime (React 17+)
  React: 'readonly',
  JSX: 'readonly',
  // common globals (browser + Node)
  console: 'readonly',
  process: 'readonly',
  // browser-only
  alert: 'readonly',
  Image: 'readonly',
  indexedDB: 'readonly',
  getComputedStyle: 'readonly',
  cancelAnimationFrame: 'readonly',
  document: 'readonly',
  window: 'readonly',
  navigator: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  fetch: 'readonly',
  FormData: 'readonly',
  File: 'readonly',
  FileReader: 'readonly',
  URL: 'readonly',
  Blob: 'readonly',
  crypto: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  HTMLDivElement: 'readonly',
  HTMLInputElement: 'readonly',
  HTMLCanvasElement: 'readonly',
  MouseEvent: 'readonly',
  CustomEvent: 'readonly',
  Event: 'readonly',
  MediaStream: 'readonly',
  MediaRecorder: 'readonly',
  Audio: 'readonly',
  history: 'readonly',
  location: 'readonly',
  MutationObserver: 'readonly',
  ResizeObserver: 'readonly',
  AbortController: 'readonly',
  AbortSignal: 'readonly',
  Headers: 'readonly',
  Response: 'readonly',
  WebSocket: 'readonly',
}

// ---------------------------------------------------------------------------
// React Hooks rules
// ---------------------------------------------------------------------------

const hooksRules = {
  'react-hooks/rules-of-hooks': 'error',     // hook after early-return / inside condition
  'react-hooks/exhaustive-deps': 'warn',     // missing useEffect deps
  'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
}

const hooksPlugins = {
  'react-hooks': reactHooks,
  'react-refresh': reactRefresh,
  react,
}

// ---------------------------------------------------------------------------
// Base error-detection rules (all files)
// ---------------------------------------------------------------------------

const baseRules = {
  'no-unreachable': 'error',                 // dead code after return/throw
  'no-self-assign': 'error',                 // a = a
  'no-constant-condition': ['error', { checkLoops: false }],
  'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
  'no-empty': 'off',                         // empty catch blocks are intentional
  'no-unused-vars': 'off',                   // delegated to @typescript-eslint version
}

// ---------------------------------------------------------------------------
// Flat Config
// ---------------------------------------------------------------------------

/** @type {import('eslint').Linter.FlatConfig[]} */
export default [
  // (1) Global ignores
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/public/**',
      '**/generated/**',
      'sandbox/**',
      'docs/**',
      '.agents/**',
      '.claude/**',
      'apps/server/**',
      '**/*.cjs',
      '*.config.js',
      '.prettierrc.js',
      '**/*.config.*',
      // workspace extras (non-project dirs at root)
      'LRU缓存/**',
      '手撕/**',
    ],
  },

  // (2) ESLint recommended (js.configs.recommended)
  js.configs.recommended,

  // (3) TS with tsconfig (apps/web/src/ + packages/) — type-aware rules enabled
  {
    files: ['apps/web/src/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    languageOptions: {
      globals: browserGlobals,
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { ...hooksPlugins, '@typescript-eslint': tsplugin },
    rules: {
      ...hooksRules,
      ...baseRules,
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^React' },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
      // null-safety (require type info — only this block)
      '@typescript-eslint/prefer-optional-chain': 'warn',       // ?. instead of &&
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',   // ?? instead of ||
    },
  },

  // (4) TS without tsconfig (root src/) — base rules + hooks only
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: browserGlobals,
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
        // no projectService — avoids "not found by project service" for files outside tsconfig
      },
    },
    plugins: { ...hooksPlugins, '@typescript-eslint': tsplugin },
    rules: {
      ...hooksRules,
      ...baseRules,
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^React' },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  // (5) Plain JS / JSX
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: { globals: browserGlobals },
    plugins: { 'react-hooks': reactHooks, react },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...baseRules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^React' }],
    },
  },

  // (6) Node scripts (scripts/ — ESM)
  {
    files: ['scripts/**/*.{mjs,cjs,js}'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
      },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
]
