import tsparser from '@typescript-eslint/parser'
import tsplugin from '@typescript-eslint/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import react from 'eslint-plugin-react'
import js from '@eslint/js'

// ---------------------------------------------------------------------------
// 前端浏览器环境全局变量
// ---------------------------------------------------------------------------

const browserGlobals = {
  // React JSX 运行�?
  React: 'readonly',
  JSX: 'readonly',
  console: 'readonly',
  process: 'readonly',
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
// 共享�?React Hooks 规则
// ---------------------------------------------------------------------------

const hooksRules = {
  // �?禁止：if �?hook 前、hook �?if/循环/条件�?
  'react-hooks/rules-of-hooks': 'error',
  // ⚠️ 警告：useEffect 缺少依赖�?
  'react-hooks/exhaustive-deps': 'warn',
  // ⚠️ Fast Refresh 导出检�?
  'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
}

const hooksPlugins = {
  'react-hooks': reactHooks,
  'react-refresh': reactRefresh,
  react,
}

// ---------------------------------------------------------------------------
// 所有文件通用的基础错误检测规�?
// ---------------------------------------------------------------------------

const baseRules = {
  // 禁止�?return 之后�?unreachable code
  'no-unreachable': 'error',
  // 禁止自我赋值（a = a�?
  'no-self-assign': 'error',
  // 禁止常量条件，循环条件除�?
  'no-constant-condition': ['error', { checkLoops: false }],
  // 禁止无意义表达式，允许短路求值和三元
  'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
  // 空语句块允许（空 catch 容错等）
  'no-empty': 'off',
  // 禁用 JS 原生 no-unused-vars，由 @typescript-eslint 版本接管（支�?varsIgnorePattern�?
  'no-unused-vars': 'off',
}

// ---------------------------------------------------------------------------
// Flat Config
// ---------------------------------------------------------------------------

/** @type {import('eslint').Linter.FlatConfig[]} */
export default [
  // �?全局忽略
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/public/**',
      '**/generated/**',
      '手撕/**',
      'sandbox/**',
      'docs/**',
      '.agents/**',
      '.claude/**',
      'apps/server/**',
      '**/*.cjs',
      '*.config.js',
      '.prettierrc.js',
      '**/*.config.*',
    ],
  },

  // �?ESLint 内置推荐
  js.configs.recommended,

  // �?TS 文件（有 tsconfig �?�?apps/web/src/ / packages/�?
  //    启用类型感知规则�?. / ?? 检测）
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
      '@typescript-eslint/no-unused-vars': ['warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^React', // React / ReactNode �?React 17+ JSX 下不必须导入
        },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
      // 空值安全（需要类型信息，仅此 block 启用�?
      '@typescript-eslint/prefer-optional-chain': 'warn',
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
    },
  },

  // �?TS 文件（无 tsconfig �?�?src/）�?仅基础规则 + hooks 检�?
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: browserGlobals,
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
        // 不启�?projectService，避�?"not found by the project service" 报错
      },
    },
    plugins: { ...hooksPlugins, '@typescript-eslint': tsplugin },
    rules: {
      ...hooksRules,
      ...baseRules,
      '@typescript-eslint/no-unused-vars': ['warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^React',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  // �?�?JS / JSX 文件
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

  // �?Node 脚本（scripts/ �?ESM�?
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
