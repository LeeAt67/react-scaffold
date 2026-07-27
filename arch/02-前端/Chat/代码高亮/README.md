# 代码高亮 (Shiki)

> 📂 所属：`02-前端` / Chat 前端模块
> 📂 源码：`apps/web/src/pages/Chat/components/Markdown/CodeBlock.tsx`

---

## 渲染流程

```mermaid
flowchart TB
    CODE["<CodeBlock language code isTyping />"]

    STREAMING{"isTyping?"}
    STREAMING -->|true| PLAIN["<PlainLines code />"]

    STREAMING -->|false| CHECK_LOOK{"浏览器支持<br/>RegExp lookbehind?"}
    CHECK_LOOK -->|否| PLAIN
    CHECK_LOOK -->|是| VIEWPORT["IntersectionObserver<br/>useInViewOnce<br/>300px rootMargin"]

    VIEWPORT --> IN_VIEW{"进入视口?"}
    IN_VIEW -->|否| HIDDEN["占位高度<br/>不加载 Shiki"]
    IN_VIEW -->|是| LAZY["const { codeToHtml } =<br/>await import('react-shiki')"]

    LAZY --> SHIKI_ERROR{"Shiki 加载成功?"}
    SHIKI_ERROR -->|否| PLAIN
    SHIKI_ERROR -->|是| HIGHLIGHT["codeToHtml(code, lang, theme)<br/>→ HTML 字符串"]

    HIGHLIGHT --> RENDER_ERROR{"渲染异常?"}
    RENDER_ERROR -->|是| PLAIN
    RENDER_ERROR -->|否| RENDER["<ShikiErrorBoundary><br/>  <div dangerouslySetInnerHTML /><br/></ShikiErrorBoundary>"]

    subgraph "工具栏功能"
        LANG["语言标签<br/>sticky header"]
        COPY["复制按钮<br/>navigator.clipboard"]
        PREVIEW["HTML 预览切换<br/>DOMPurify 净化"]
    end

    RENDER --> LANG
    RENDER --> COPY
    RENDER --> PREVIEW
```

---

## 三层降级策略

| 层级 | 条件                                           | 退化到       | 影响               |
| :--: | ---------------------------------------------- | ------------ | ------------------ |
|  1   | 浏览器不支持 RegExp lookbehind (Safari < 16.4) | `PlainLines` | 无高亮，有行号     |
|  2   | `import('react-shiki')` 动态加载失败           | `PlainLines` | 无高亮，有行号     |
|  3   | `ShikiErrorBoundary` 捕获渲染异常              | `PlainLines` | Shiki crash 不白屏 |

> `PlainLines`：用 `<code>` + `<span>` 逐行展示，带 CSS 计数器行号。始终可用。

---

## 视口懒加载

```mermaid
sequenceDiagram
    participant CB as CodeBlock
    participant IO as IntersectionObserver
    participant SH as react-shiki

    CB->>IO: observe(元素, { rootMargin: 300px })
    Note over CB,IO: 代码块距离视口 300px 内才触发

    IO-->>CB: isIntersecting = true
    CB->>SH: import('react-shiki')
    SH-->>CB: { codeToHtml }
    CB->>SH: codeToHtml(code, lang, theme)
    SH-->>CB: HTML 字符串
    CB->>CB: 渲染高亮代码
```

> 视口预加载：`rootMargin: 300px` 意味着代码块在进入视口前 300px 就开始加载 Shiki，用户无感知延迟。

---

## 流式场景处理

流式生成期间 (`isTyping=true`)：直接使用 `PlainLines` 纯文本，**不加载 Shiki**。

```
原因：
1. 流式期间代码不完整，高亮无意义
2. 避免反复加载/卸载 Shiki
3. 完成后自动切换为高亮模式
```

---

## 工具栏功能

| 功能      | 实现                                               | 说明                        |
| --------- | -------------------------------------------------- | --------------------------- |
| 语言标签  | CSS sticky header                                  | 显示语言名称，滚动时固定    |
| 复制按钮  | `navigator.clipboard.writeText()`                  | 复制后按钮文字切换 ✓        |
| HTML 预览 | `DOMPurify.sanitize()` + `dangerouslySetInnerHTML` | 仅对 html/markdown 语言可用 |

---

## 关联

- Markdown 渲染 → [Markdown 渲染管线](../Markdown渲染/README.md)
- 完整流程 → [完整渲染流水线](../完整渲染流水线.md)
