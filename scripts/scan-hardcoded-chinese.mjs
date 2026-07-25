/**
 * i18n audit — TypeScript Compiler API 版。
 *
 * 递归扫描源码文件，检测：
 * 1. 硬编码中文文案（按语法位置精确分类）
 * 2. 跨 locale 翻译完整性（缺失/多余/重复/未使用 key）
 * 3. 动态 t() 调用（无法静态提取）
 * 4. 默认值硬编码 bug（最高优先级）
 *
 * 关键特性：
 * - TS Compiler API（注释天然排除，无需去注释预处理）
 * - 噪音过滤（Preview/demo/mock 路径，logger/console 调用）
 * - 语法位置分类（param-default 等 6 种真实文案分类）
 * - 默认值 bug 单独高亮
 * - 跨 locale 完整性校验
 * - CI --strict 模式
 *
 * 用法：
 *   node scripts/scan-hardcoded-chinese.mjs            # 打印完整报告
 *   node scripts/scan-hardcoded-chinese.mjs --strict   # CI 模式：有缺失翻译时 exit 1
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve, relative, join, sep } from 'node:path'
import { glob } from 'glob'
import ts from 'typescript'

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const ROOT = resolve(import.meta.dirname, '..')
const SRC_DIRS = [join(ROOT, 'apps', 'web', 'src'), join(ROOT, 'packages')]
const LANG_DIR = join(ROOT, 'apps', 'web', 'src', 'lang')
const LOCALES = ['zh_CN', 'en_US']
const EXTENSIONS = ['.ts', '.tsx']
const EXCLUDE_DIRS = new Set(['node_modules', 'dist', '.git', 'public', 'chunks', 'uploads'])

/** 中文匹配 */
const CHINESE_RE = /[\u4e00-\u9fff]/

/** 孵化/预览/demo/mock 路径 — 视为噪音 */
const NOISE_PATH_RE = /ComponentPreview|previews|demo|mock|__tests__/

/** logger/console 调用 — 日志参数非 UI 文案 */
const LOG_CALLEE_RE = /^(console\.(log|warn|error|info|debug)|logger\.(debug|warn|error|info))$/

/** 当前扫描目录的相关路径前缀 */
const SRC_REL_PREFIXES = SRC_DIRS.map((d) => d + sep)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const hasChinese = (text) => CHINESE_RE.test(text)

const toGlobPath = (p) => p.split(sep).join('/')

const getRelPath = (filePath) => {
  for (const prefix of SRC_REL_PREFIXES) {
    if (filePath.startsWith(prefix)) return filePath.slice(prefix.length)
  }
  return relative(ROOT, filePath)
}

// ---------------------------------------------------------------------------
// Locale loading
// ---------------------------------------------------------------------------

const flatten = (value, prefix = '') => {
  const out = {}
  for (const [key, item] of Object.entries(value)) {
    const nextKey = prefix ? `${prefix}.${key}` : key
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      Object.assign(out, flatten(item, nextKey))
    } else {
      out[nextKey] = item
    }
  }
  return out
}

const loadLocale = (locale) => {
  const localeDir = join(LANG_DIR, locale)
  const perFile = {}
  const merged = {}
  for (const file of readdirSync(localeDir).filter((n) => n.endsWith('.json')).sort()) {
    const namespace = file.replace(/\.json$/, '')
    const flat = flatten(JSON.parse(readFileSync(join(localeDir, file), 'utf-8')))
    perFile[namespace] = flat
    Object.assign(merged, flat)
  }
  return { merged, perFile }
}

// ---------------------------------------------------------------------------
// AST analysis
// ---------------------------------------------------------------------------

const getCalleeText = (expression) => {
  if (ts.isIdentifier(expression)) return expression.text
  if (ts.isPropertyAccessExpression(expression)) {
    const objectText = getCalleeText(expression.expression)
    return objectText ? `${objectText}.${expression.name.text}` : expression.name.text
  }
  return ''
}

const isPlainString = (node) =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)

const isWithinTypeContext = (node) => {
  let current = node.parent
  while (current) {
    if (
      ts.isInterfaceDeclaration(current) ||
      ts.isTypeAliasDeclaration(current) ||
      ts.isTypeLiteralNode(current) ||
      ts.isTypeReferenceNode(current)
    ) {
      return true
    }
    current = current.parent
  }
  return false
}

const getLineCol = (sourceFile, pos) => {
  const { line, character } = ts.getLineAndCharacterOfPosition(sourceFile, pos)
  return { line: line + 1, column: character + 1 }
}

/**
 * 判断字符串字面量的语法位置分类。
 */
const classifyStringContext = (node) => {
  const parent = node.parent

  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) {
    return { hit: false, category: 'module-specifier' }
  }
  if (isWithinTypeContext(node)) {
    return { hit: false, category: 'type-context' }
  }
  if (ts.isJsxAttribute(parent)) {
    return { hit: true, category: 'jsx-attribute' }
  }
  if (ts.isParameter(parent) && parent.initializer === node) {
    return { hit: true, category: 'param-default' }
  }
  if (ts.isBindingElement(parent) && parent.initializer === node) {
    return { hit: true, category: 'binding-default' }
  }
  if (ts.isPropertyAssignment(parent) && parent.initializer === node) {
    return { hit: true, category: 'object-property' }
  }
  if (ts.isCallExpression(parent)) {
    const calleeText = getCalleeText(parent.expression)
    if (LOG_CALLEE_RE.test(calleeText)) {
      return { hit: false, category: 'log-call' }
    }
    return { hit: true, category: 'call-argument' }
  }
  return { hit: true, category: 'other-string' }
}

/**
 * 扫描单个文件。
 */
const scanFile = (filePath, baseKeys, out) => {
  const text = readFileSync(filePath, 'utf-8')
  const rel = getRelPath(filePath)
  const isNoise = NOISE_PATH_RE.test(rel)
  const sourceFile = ts.createSourceFile(
    filePath, text, ts.ScriptTarget.Latest, true,
    filePath.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )

  const pushHC = (pos, rawText, category) => {
    const { line, column } = getLineCol(sourceFile, pos)
    out.hardcoded.push({
      file: rel,
      line,
      column,
      text: rawText.slice(0, 120),
      category,
      isNoise,
    })
  }

  const visit = (node) => {
    // t() / i18next.t() 调用
    if (ts.isCallExpression(node)) {
      const callee = getCalleeText(node.expression)
      if (callee === 't' || callee === 'i18next.t') {
        const firstArg = node.arguments[0]
        if (firstArg) {
          if (isPlainString(firstArg)) {
            out.staticKeys.add(firstArg.text)
          } else {
            const { line, column } = getLineCol(sourceFile, firstArg.getStart(sourceFile))
            out.dynamicCalls.push({
              file: rel,
              line,
              column,
              arg: firstArg.getText(sourceFile).replace(/\s+/g, ' ').slice(0, 120),
            })
          }
        }
      }
    }

    // <Trans i18nKey="..." /> 组件的 key 引用
    if (ts.isJsxAttribute(node) && node.name.getText(sourceFile) === 'i18nKey') {
      const init = node.initializer
      if (init && ts.isStringLiteral(init)) {
        out.staticKeys.add(init.text)
      }
    }

    // 与已知 key 精确匹配的字符串字面量（非 t() 调用形式的 key 引用）
    if (isPlainString(node) && baseKeys.has(node.text)) {
      out.staticKeys.add(node.text)
    }

    // JSX 文本节点
    if (ts.isJsxText(node)) {
      const jsxText = node.text.trim()
      if (jsxText && hasChinese(jsxText)) {
        pushHC(node.getStart(sourceFile), jsxText, 'jsx-text')
      }
    }

    // 字符串字面量 / 无插值模板
    if (isPlainString(node) && hasChinese(node.text)) {
      const { hit, category } = classifyStringContext(node)
      if (hit) pushHC(node.getStart(sourceFile), node.text, category)
    }

    // 带插值模板的静态片段
    if (ts.isTemplateExpression(node)) {
      const segments = [node.head, ...node.templateSpans.map((s) => s.literal)]
      for (const seg of segments) {
        if (hasChinese(seg.text)) {
          const { hit, category } = classifyStringContext(node)
          if (hit) pushHC(seg.getStart(sourceFile), seg.text, category)
        }
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
}

// ---------------------------------------------------------------------------
// File walking
// ---------------------------------------------------------------------------

const walkFiles = (dir, visitor) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDE_DIRS.has(entry.name)) continue
    const filePath = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (filePath === LANG_DIR) continue
      walkFiles(filePath, visitor)
    } else if (EXTENSIONS.includes(filePath.slice(filePath.lastIndexOf('.')))) {
      visitor(filePath)
    }
  }
}

// ---------------------------------------------------------------------------
// Duplicate value detector
// ---------------------------------------------------------------------------

const findDupes = (data) => {
  const groups = new Map()
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== 'string' || !value.trim()) continue
    const n = value.trim()
    if (!groups.has(n)) groups.set(n, [])
    groups.get(n).push(key)
  }
  return [...groups.entries()]
    .filter(([, ks]) => ks.length > 1)
    .map(([value, keys]) => ({ value, keys }))
    .sort((a, b) => b.keys.length - a.keys.length || a.value.localeCompare(b.value))
}

// ---------------------------------------------------------------------------
// Printer
// ---------------------------------------------------------------------------

const printList = (title, items, format, limit = 30) => {
  console.log(`\n## ${title}: ${items.length}`)
  for (const item of items.slice(0, limit)) console.log(format(item))
  if (items.length > limit) console.log(`  ... and ${items.length - limit} more`)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const isStrict = process.argv.includes('--strict')

  // 1. Load all locale data
  console.log('# i18n audit (TS AST)')
  console.log(`base locale: zh_CN\n`)

  const locales = Object.fromEntries(LOCALES.map((l) => [l, loadLocale(l)]))
  const baseKeys = new Set(Object.keys(locales.zh_CN.merged))

  // 2. Scan sources
  const out = { staticKeys: new Set(), dynamicCalls: [], hardcoded: [] }
  for (const dir of SRC_DIRS) {
    walkFiles(dir, (fp) => scanFile(fp, baseKeys, out))
  }

  // 3. Locale stats & cross-locale validation
  for (const [name, data] of Object.entries(locales)) {
    const stats = Object.entries(data.perFile)
      .map(([ns, vals]) => `${ns}:${Object.keys(vals).length}`)
      .join(', ')
    console.log(`## ${name}: ${Object.keys(data.merged).length} keys`)
    console.log(`  ${stats}`)
  }

  for (const name of LOCALES.filter((n) => n !== 'zh_CN')) {
    const keys = new Set(Object.keys(locales[name].merged))
    const missing = [...baseKeys].filter((k) => !keys.has(k)).sort()
    const extra = [...keys].filter((k) => !baseKeys.has(k)).sort()
    printList(`${name} missing keys`, missing, (k) => `  - ${k}`)
    printList(`${name} extra keys`, extra, (k) => `  - ${k}`)
  }

  for (const [name, data] of Object.entries(locales)) {
    const dupes = findDupes(data.merged)
    printList(
      `${name} duplicate values`,
      dupes,
      (d) => `  - "${d.value}" (${d.keys.length} keys): ${d.keys.slice(0, 5).join(', ')}`,
      15,
    )
  }

  // 4. t() key usage
  const extractedKeys = out.staticKeys
  const missingExtracted = [...extractedKeys].filter((k) => !baseKeys.has(k)).sort()
  const maybeUnused = [...baseKeys].filter((k) => !extractedKeys.has(k)).sort()

  console.log(`\n## extracted static t() keys: ${extractedKeys.size}`)
  printList('keys used in code but missing from zh_CN', missingExtracted, (k) => `  - ${k}`)
  printList('possibly unused keys (in zh_CN but not found in code)', maybeUnused, (k) => `  - ${k}`, 40)

  // 5. Dynamic t() calls
  printList(
    'dynamic t() calls (non-literal keys, must be checked manually)',
    out.dynamicCalls,
    (d) => `  - ${d.file}:${d.line}:${d.column}  arg: ${d.arg}`,
    40,
  )

  // 6. Hardcoded Chinese — split by noise
  const real = out.hardcoded.filter((h) => !h.isNoise)
  const noise = out.hardcoded.filter((h) => h.isNoise)

  printList(
    'hardcoded Chinese (production paths)',
    real,
    (h) => `  - [${h.category}] ${h.file}:${h.line}:${h.column}  "${h.text}"`,
    60,
  )

  printList(
    'hardcoded Chinese (Preview/demo paths, informational only)',
    noise,
    (h) => `  - [${h.category}] ${h.file}:${h.line}:${h.column}  "${h.text}"`,
    10,
  )

  // 7. Default-value bugs (highest priority)
  const defaultBugs = real.filter(
    (h) => h.category === 'param-default' || h.category === 'binding-default',
  )
  if (defaultBugs.length > 0) {
    console.log('\n' + '='.repeat(72))
    console.log('[!] DEFAULT-VALUE HARCODED CHINESE (highest priority, likely real bugs)')
    console.log('='.repeat(72))
    for (const h of defaultBugs) {
      console.log(`  [${h.category}] ${h.file}:${h.line}:${h.column}  "${h.text}"`)
    }
    console.log(
      '\n[TIP] These are function parameter / destructuring defaults.',
      '\n      Pure UI components should accept translated labels via props,',
      '\n      not hardcode default Chinese values.',
    )
  }

  // 8. Summary
  console.log('\n' + '='.repeat(72))
  console.log('[SUMMARY]')
  console.log(`  total keys (zh_CN):        ${baseKeys.size}`)
  console.log(`  extracted t() keys:        ${extractedKeys.size}`)
  console.log(`  missing from zh_CN:        ${missingExtracted.length}`)
  console.log(`  possibly unused:           ${maybeUnused.length}`)
  console.log(`  dynamic t() calls:         ${out.dynamicCalls.length}`)
  console.log(`  hardcoded Chinese (real):  ${real.length}`)
  console.log(`  hardcoded Chinese (noise): ${noise.length}`)
  console.log(`  default-value bugs:        ${defaultBugs.length}`)

  // 9. Exit code
  if (isStrict && missingExtracted.length > 0) {
    console.log('\n[STRICT] Keys used in code but missing from zh_CN — failing CI')
    process.exit(1)
  }

  if (isStrict && real.length > 0) {
    console.log('\n[STRICT] Hardcoded Chinese in production paths — failing CI')
    process.exit(1)
  }

  console.log('\n[OK] Audit complete.')
}

main().catch((err) => {
  console.error('[FATAL]', err)
  process.exit(2)
})
