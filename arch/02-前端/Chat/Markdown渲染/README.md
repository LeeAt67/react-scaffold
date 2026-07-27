# Markdown 渲染管线

> 📂 所属：`02-前端` / Chat 前端模块
> 📂 源码：`apps/web/src/pages/Chat/components/Markdown/`

---

## 完整管线

```mermaid
flowchart TB
    ENTRY["原始 content 字符串"]

    subgraph "preprocessContent 预处理"
        THINK["提取 &lt;think&gt;...&lt;/think&gt; 块<br/>→ ThinkBlock[]"]
        DELIM["标准化 LaTeX 分隔符<br/>\\( → $,  \\[ → $$"]
        TRIM["截断未闭合的 $/$$<br/>流式场景防渲染错误"]
    end

    subgraph "blockMode 分块"
        SPLIT{"blockMode?"}
        SPLIT -->|true| SPLIT_FN["splitMarkdownIntoBlocks()<br/>在安全空行处切分"]
        SPLIT -->|false| WHOLE["整段渲染"]
    end

    subgraph "逐块渲染"
        BLOCK["forEach block"]
        FROZEN{"是否为尾巴 block?"}
        FROZEN -->|否| MEMO["MarkdownCore<br/>isTyping=false<br/>key=block-{i}-frozen<br/>永不重渲染"]
        FROZEN -->|是| TAIL["MarkdownCore<br/>isTyping={isTyping}<br/>唯一参与流式更新"]
    end

    subgraph "MarkdownCore 核心"
        RM["<ReactMarkdown<br/>remarkPlugins: [gfm, math, html]<br/>rehypePlugins: [raw, katex]>"]
    end

    subgraph "组件覆盖"
        CODE["code → CodeComponent"]
        PRE["pre → passthrough"]
    end

    ENTRY --> THINK --> DELIM --> TRIM --> SPLIT
    SPLIT_FN --> BLOCK
    WHOLE --> BLOCK
    BLOCK --> FROZEN
    MEMO --> RM
    TAIL --> RM
    RM --> CODE
    RM --> PRE
```

---

## 文件职责

| 文件                     | 路径                   | 职责                         |
| ------------------------ | ---------------------- | ---------------------------- |
| `Markdown/index.tsx`     | `components/Markdown/` | 主入口，编排预处理→分块→渲染 |
| `Markdown/CodeBlock.tsx` | 同上                   | 代码块渲染，Shiki 懒加载     |
| `utils/katex.ts`         | 同上                   | LaTeX 预处理、think 块提取   |
| `utils/rehypeRaw.ts`     | 同上                   | 原始 HTML 解析 + XSS 防护    |
| `utils/splitBlocks.ts`   | 同上                   | blockMode 智能分块           |

---

## 预处理 (preprocessContent)

### 1. 标准化 LaTeX 分隔符

| 输入               | 输出      | 说明     |
| ------------------ | --------- | -------- |
| `\(x^2\)`          | `$x^2$`   | 行内公式 |
| `\[x^2\]`          | `$$x^2$$` | 块级公式 |
| `\begin{equation}` | `$$`      | 方程环境 |

### 2. think 块提取

```
<think>...hidden content...</think>
              ↓
被提取到 ThinkBlock[]，不参与正文渲染
```

### 3. 未闭合分隔符处理

流式场景中可能出现 `$x^2`（未闭合），导致整个后续内容被当成数学公式。预处理会自动补闭合 `$` 或截断。

---

## blockMode 优化

### 为什么需要 blockMode？

```
传统 O(N²)：
  每个新 token → 整条消息重新 Markdown 解析 → 全部重新渲染

blockMode O(N)：
  已完成的 block → memo 冻结，永不重渲染
  只有最后一个 block (tail) → 跟随流式更新
```

### 可视化示例

```
消息内容：
┌──────────────────┐
│ block 0: "你好"    │ ← frozen，不重渲染
│                   │ ← 空行 = 切分边界
│ block 1: "我会..." │ ← frozen
│                   │
│ block 2: "正在生..."│ ← TAIL，唯一更新
└──────────────────┘
```

### 切分规则

| 规则                                     | 行为               |
| ---------------------------------------- | ------------------ |
| 空行 `\n\n`                              | 切分边界           |
| 代码围栏内 ` ```...``` `                 | 跳过，不在此处切分 |
| 数学围栏内 `$$...$$`                     | 跳过               |
| HTML details 块 `<details>...</details>` | 跳过               |
| 相邻列表项 / 引用块                      | 合并为一个 block   |

---

## 安全策略

### HTML XSS 防护 (rehypeRaw.ts)

**阻止的标签**：`script`, `style`, `iframe`, `object`, `embed`, `head`, `html`, `body`, `meta`, `link`, `base`, `title`, `noscript`, `template`

**阻止的属性**：`style`, `onclick`, `onerror`, 所有 `on*` 事件

**阻止的协议**：`javascript:`, `data:`, `vbscript:`

---

## 关联

- 完整流程 → [完整渲染流水线](../完整渲染流水线.md)
- 代码块渲染 → [代码高亮 (Shiki)](../代码高亮/README.md)
