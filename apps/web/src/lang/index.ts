import i18next from 'i18next'
import ICU from 'i18next-icu'
import { initReactI18next } from 'react-i18next'
import EN_US from './en_US'
import ZH_CN from './zh_CN'

// ---------------------------------------------------------------------------
// 资源注册
// ---------------------------------------------------------------------------

/** 翻译资源映射（i18next 格式） */
export const resources = {
  'zh-CN': { translation: ZH_CN },
  'en-US': { translation: EN_US },
} as const

/** 支持的语言列表 */
export const SUPPORTED_LANGUAGES = ['zh-CN', 'en-US'] as const

/** 支持的语言类型 */
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

/** 默认语言 */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'zh-CN'

/** localStorage 中存储语言偏好的 key */
const STORAGE_KEY = 'yes:i18n:locale'

// ---------------------------------------------------------------------------
// 初始化
// ---------------------------------------------------------------------------

/**
 * 从 localStorage 读取用户语言偏好。
 * 未存储或值非法时回退默认语言。
 */
const loadLocale = (): SupportedLanguage => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && SUPPORTED_LANGUAGES.includes(stored as SupportedLanguage)) {
      return stored as SupportedLanguage
    }
  } catch {
    // localStorage 不可用
  }
  return DEFAULT_LANGUAGE
}

/**
 * 初始化 i18next。
 *
 * 必须在 React 渲染前调用一次。
 * 加载 ICU 插件（支持复数/选择）、React 绑定。
 */
export const initI18n = (): void => {
  const locale = loadLocale()

  i18next
    .use(ICU)
    .use(initReactI18next)
    .init({
      resources: resources as Record<string, { translation: Record<string, string> }>,
      lng: locale,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: {
        escapeValue: false, // React 已处理 XSS
      },
    })

  // 同步 DOM lang 属性（CSS 可通过 :lang() 适配）
  document.documentElement.lang = locale
}

// ---------------------------------------------------------------------------
// 语言切换
// ---------------------------------------------------------------------------

/**
 * 切换当前语言并持久化。
 *
 * @param lang - 目标语言代码
 */
export const setLanguage = (lang: SupportedLanguage): void => {
  i18next.changeLanguage(lang)
  document.documentElement.lang = lang
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // localStorage 不可用
  }
}

// ---------------------------------------------------------------------------
// 非组件环境翻译（服务/工具函数中直接使用）
// ---------------------------------------------------------------------------

/**
 * 在非组件环境中获取翻译文案。
 *
 * 注意：此函数不是响应式的，组件内请使用 `useTranslation()` hook。
 *
 * @param key - 点号分隔的翻译 key，如 `'auth.status.not_logged_in'`
 * @param vars - ICU 变量插值映射
 * @returns 翻译后的文案
 */
export const t = (key: string, vars?: Record<string, string | number>): string => {
  return i18next.t(key, vars)
}
