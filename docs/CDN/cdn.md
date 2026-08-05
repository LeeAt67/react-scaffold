# CDN — 简历条目

---

## 技能栏（一行）

```
- 前端性能优化：熟悉 CDN 加速原理与落地实践（静态资源分发、publicPath/contenthash 长效缓存、
  共享依赖 external 化、多环境自动适配），理解两种 publicPath 策略（构建时注入 vs 运行时推导）
  的适用场景与取舍
```

---

## 项目经历版（嵌入 feeds-exp / -chat 项目描述中）

### 版本 A：简洁版（2-3 行，适合项目条目多、空间紧张）

> **CDN 加速与构建优化**：设计两层 CDN 分发策略，通过 Rspack `output.publicPath` + contenthash 实现静态资源长效缓存，多环境（prod/beta/staging）自动切换 CDN 路径；通过 `RemoteModulePlugin` 将 react/antd/mobx 等公共依赖 external 化部署到 CDN，多微前端应用共享同一份，跨应用切换时浏览器缓存命中，零额外下载。同时探索了 `publicPath: 'auto'` 运行时推导方案，实现一套构建产物适配多 CDN 域名的灵活部署。

### 版本 B：详细版（4-5 行，适合主项目重点展开）

> **CDN 加速与前端工程化**：
>
> - 设计两层 CDN 分发架构：应用静态资源 + 共享依赖 external 化
> - 静态资源通过 Rspack `output.publicPath` 注入 CDN 地址，配合 contenthash 实现一年强缓存，发版自动失效；`index.html` 不走 CDN 确保发版即时生效
> - 通过 `RemoteModulePlugin` 将 react/antd/mobx 等公共库（单体积 200KB+）从业务 bundle 剥离，部署到 CDN 独立文件；多微前端应用共享同一份依赖，跨应用切换浏览器缓存直接命中，单应用体积减少约 60%
> - 实现 `publicPath: 'auto'` 运行时推导方案（`document.currentScript.src` 自主适配部署路径），一套构建产物可部署到任意 CDN 域名或子路径，无需多环境重复构建
> - 支持 `runtimePublicPath` 动态切换，保障 CDN 故障时无缝回源

---

## 面试话术（30 秒版）

> "我做过两种 CDN 落地方案。一种是构建时注入：通过环境变量写死 CDN 域名，每个环境单独构建，多应用共享依赖通过 external + RemoteModulePlugin 实现，跨应用切换时公共库直接命中缓存。另一种是运行时推导：用 `publicPath: 'auto'`，从当前 `<script>` 标签的 `src` 自动推导路径，一套产物可以部署到任意 CDN 域名，不需要重新构建。"

---

## 加分追问点（面试官大概率会问的）

| 面试官问                          | 答                                                                      |
| --------------------------------- | ----------------------------------------------------------------------- |
| 共享依赖怎么更新版本？            | 按版本号分 CDN 路径（`shared-libs-react-17` vs `18`），应用逐个升级声明 |
| CDN 故障怎么办？                  | `runtimePublicPath` 运行时切回源站                                      |
| index.html 走 CDN 吗？            | 不走，否则发版不生效                                                    |
| `publicPath: 'auto'` 怎么做到的？ | 运行时读 `document.currentScript.src`，反向推导部署路径                 |

---

## -chat 一句话总结

> "Rspack `publicPath: 'auto'` 让 CDN 路径在运行时通过 `document.currentScript.src` 自推导，一套构建产物无需多环境重复构建，部署到任意域名、子路径或反向代理后自动适配。"

**展开 30 秒版**：

> " -chat 的 Rspack 配置里没写死 CDN 域名，而是用了 `output.publicPath: 'auto'`。它的入口是一个独立的 `runtime-main` chunk（`boot.js`），内部只有一行 `import('@')` 动态加载业务代码。为什么要单独一个文件？因为 `publicPath: 'auto'` 的原理是读 `document.currentScript.src` 来反向推导 CDN 路径——如果入口内联到 HTML 里就没有 `src` 属性，推导直接报错。所以必须保持入口为一个外部 `<script src="...">` 标签。同时 `output` 里还配了 `crossOriginLoading: 'anonymous'`，保障 CDN 跨域场景下能正确拿到 JS 错误堆栈。构建产物带 `contenthash`，文件名不变就永久缓存。连开发模式的 lazy compilation 也是基于 `__webpack_public_path__` 动态拼接触发 URL，反向代理场景下自动适配路径前缀。"

**Rspack 配置要点**：

```javascript
// rspack.config.js —     -chat CDN 相关配置
module.exports = {
  output: {
    publicPath: 'auto', // 运行时自推导，不写死
    filename: '[name].[contenthash].js', // 带 hash → 永久缓存
    chunkFilename: '[name].[contenthash].chunk.js',
    crossOriginLoading: 'anonymous', // CDN 跨域场景保留错误堆栈
  },
  entry: {
    // 独立的入口 chunk，保持外部 <script> 标签
    // 因为 publicPath: 'auto' 依赖 document.currentScript.src
    'runtime-main': './internal/client/boot.js',
  },
  // 开发模式 lazy compilation 也基于运行时 publicPath
  lazyCompilation: {
    client: require.resolve('./internal/client/LazyCompilationClient.js'),
  },
}
```

---

## 避坑建议

- ❌ 只写"使用过 CDN"或"配置了 publicPath" — 太弱，没有差异化
- ❌ 提 CDN 但说不清 contenthash 怎么缓存 — 会被追问穿帮
- ✅ 强调"共享依赖 external"这个差异化点
- ✅ 能对比两种 publicPath 策略的取舍
- ✅ 准备好 `runtimePublicPath` 兜底方案的问答
