# 工具调用渲染

> 📂 所属：`02-前端` / Chat 前端模块
> 📂 源码：`apps/web/src/components/ToolRenderer/`、`apps/web/src/controller/stores/tool.ts`

---

## 完整流程

```mermaid
flowchart TB
    subgraph "SSE 事件 → Store"
        TC["event: tool_call"]
        TP["event: tool_progress"]
        TR["event: tool_result"]
    end

    subgraph "toolStore"
        ADD["addCall(name, args)<br/>status: 'running'"]
        PROG["setProgress(name, msg)<br/>更新 progressMessage"]
        DONE["completeCall(idx, result)<br/>status: 'completed'|'error'"]
    end

    subgraph "ChatPage 消息渲染"
        BUBBLE{"消息判断<br/>isLast + hasToolActivity<br/>+ !msg.content"}
    end

    subgraph "ToolRenderer 路由"
        ROUTER["getToolConfig(toolName)<br/>→ TOOL_CONFIGS[name]"]
    end

    subgraph "展示模式"
        HIDDEN["hidden — 不显示"]
        ONELINE["one-line — 单行摘要<br/>图标 + 状态"]
        COLLAPSIBLE["collapsible — 可展开<br/>CollapsibleSection"]
        SEARCH_R["search-results — 搜索结果<br/>SearchResultPanel"]
    end

    TC --> ADD
    TP --> PROG
    TR --> DONE
    ADD --> BUBBLE
    PROG --> BUBBLE
    DONE --> BUBBLE
    BUBBLE -->|匹配| ROUTER
    ROUTER --> HIDDEN
    ROUTER --> ONELINE
    ROUTER --> COLLAPSIBLE
    ROUTER --> SEARCH_R
```

---

## 数据模型

```typescript
interface ToolCallState {
  toolName: string // 工具名
  input: unknown // 调用参数
  status: 'running' | 'completed' | 'error'
  result?: ToolResult // 执行结果
  startedAt: number // 开始时间戳
  progressMessage?: string // 进度描述
}
```

## 生命周期

```mermaid
stateDiagram-v2
    [*] --> Running: addCall(name, args)
    Running --> Running: setProgress(name, msg)
    Running --> Completed: completeCall(idx, { data })
    Running --> Error: completeCall(idx, { error })
    Completed --> [*]
    Error --> [*]
```

---

## 展示模式

| 模式             | 适用场景           | UI 表现                             |
| ---------------- | ------------------ | ----------------------------------- |
| `hidden`         | 内部工具，无需暴露 | **不渲染任何 DOM**                  |
| `one-line`       | 简单查询类工具     | 图标 + 工具名 + 参数摘要 + 状态图标 |
| `collapsible`    | JSON 参数/结果     | 可折叠展开，JSON 截断显示           |
| `search-results` | 搜索结果类         | 按钮触发 `SearchResultPanel` 浮层   |

---

## 工具注册表

| 工具名               | input 模式  |  result 模式   |   图标    |
| -------------------- | :---------: | :------------: | :-------: |
| `web_search`         |  one-line   | search-results | 🔍 search |
| `Default` (未知工具) | collapsible |  collapsible   |    🔧     |

### 添加新工具

```typescript
// 1. 在 TOOL_CONFIGS 注册
TOOL_CONFIGS.myTool = {
  input: { type: 'one-line', icon: 'tool', label: '我的工具', getValue: (input) => input.query },
  result: { type: 'collapsible' },
}

// 2. 后端 SSE 发送 tool_call 事件时使用 name: 'myTool'
```

---

## ToolStore API

| 方法                          | 参数          | 说明                                |
| ----------------------------- | ------------- | ----------------------------------- |
| `addCall(toolName, input)`    | 工具名 + 参数 | `calls.push({ status: 'running' })` |
| `setProgress(name, message)`  | 工具名 + 进度 | 查找最后一个 running 的同名 call    |
| `completeCall(index, result)` | 索引 + 结果   | `status → completed/error`          |
| `reset()`                     | 无            | 清空 `calls[]`（新消息前调用）      |

---

## 关联

- 完整流程 → [完整渲染流水线](../完整渲染流水线.md)
- SSE 管道 → [SSE 流式管道](../SSE流式管道/README.md)
- Store 协作 → [Store 协作](../../../04-聊天系统/Store协作/README.md)
