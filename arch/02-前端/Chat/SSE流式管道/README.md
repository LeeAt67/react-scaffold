# SSE 流式管道

> 📂 所属：`02-前端` / Chat 前端模块
> 📂 源码：`apps/web/src/service/chat/index.ts`

---

## 管道架构

```mermaid
flowchart LR
    subgraph "输入"
        QUERY["用户 query<br/>+ history<br/>+ modelConfig<br/>+ multiMedias"]
    end

    subgraph "管道层"
        FETCH["fetch LLM API<br/>stream: true"]
        BYTE["ByteStream<br/>response.body"]
        TEXT["TextDecoderStream<br/>字节 → 文本"]
        PARSE["EventSourceParserStream<br/>SSE 事件解析"]
    end

    subgraph "消费者循环"
        QUEUE["事件队列 queue[]"]
        DISPATCH{"事件类型分发"}
    end

    subgraph "输出回调"
        RAF["RAF flush<br/>requestAnimationFrame 节流"]
        TKCB["onToken(token)<br/>→ appendToken()"]
        TCCB["onToolCall(name, args)<br/>→ addCall()"]
        TPCB["onToolProgress(name, msg)<br/>→ setProgress()"]
        TRCB["onToolResult(name, result)<br/>→ completeCall()"]
    end

    QUERY --> FETCH --> BYTE --> TEXT --> PARSE --> QUEUE --> DISPATCH
    DISPATCH -->|message token| RAF --> TKCB
    DISPATCH -->|tool_call| TCCB
    DISPATCH -->|tool_progress| TPCB
    DISPATCH -->|tool_result| TRCB
    DISPATCH -->|finish| DONE["返回完整消息对"]
    DISPATCH -->|error| ERR["返回错误信息"]
```

---

## RAF 节流原理

SSE token 到达速度远快于浏览器渲染帧率。如果每个 token 都触发 React 重渲染，会导致严重性能问题。

```
SSE token 到达极快（每几毫秒一个）
         ↓
不是每个 token 都触发 React 渲染
         ↓
先累积到 cachedContent
         ↓
requestAnimationFrame 时一次性 flush
         ↓
调用 appendToken(累积文本) → MobX observer 触发单次重渲染
```

> **节流策略**：同一帧内无论收到多少 token，只触发一次 `appendToken` + 一次 React 渲染。

### RAF 积累过程示意

```
帧 1: 收到 "你" → 不触发
      收到 "好" → 不触发
      收到 "！" → 不触发
      ── requestAnimationFrame 回调 ──
      appendToken("你好！") → 触发 1 次重渲染

帧 2: 收到 "我" → 不触发
      收到 "叫" → 不触发
      ── requestAnimationFrame 回调 ──
      appendToken("我叫") → 触发 1 次重渲染
```

---

## 生产者-消费者模式

```mermaid
sequenceDiagram
    participant P as ReadLoop (生产者)
    participant Q as 事件队列
    participant C as Consumer (消费者)

    P->>Q: push token → 通知消费者
    C->>Q: shift() 取出
    alt token 类型
        Q-->>C: { type: 'token', content }
        C->>C: RAF flush → onToken()
    else tool_call 类型
        Q-->>C: { type: 'tool_call', ... }
        C->>C: onToolCall()
    end
    Note over C: 队列为空 → await Promise (阻塞等待)
    P->>Q: push 新事件 → resolve 唤醒消费者
```

> 为什么用队列 + 消费者模式？SSE 事件可能在任何时间到达，而回调需要按顺序处理。队列作为缓冲区，消费者按序取走事件。

---

## SSE 事件类型 & 处理

| event           | data                | 处理函数                                     | 触发的 UI 变化   |
| --------------- | ------------------- | -------------------------------------------- | ---------------- |
| `message`       | `{ content }`       | `scheduleRafFlush()` → `appendToken()`       | 逐字渲染 AI 回复 |
| `tool_call`     | `{ name, args }`    | `options.onToolCall()` → `addCall()`         | 显示工具调用卡片 |
| `tool_progress` | `{ name, message }` | `options.onToolProgress()` → `setProgress()` | 更新进度文本     |
| `tool_result`   | `{ name, result }`  | `options.onToolResult()` → `completeCall()`  | 显示工具执行结果 |
| `finish`        | `{}`                | 消费者停止 → 返回结果                        | streaming=false  |
| `error`         | `{ message }`       | 消费者返回错误                               | 显示错误提示     |
| `usage`         | `{ tokens }`        | 日志记录                                     | 无 UI 变化       |

---

## 关联

- 完整流程 → [完整渲染流水线](../完整渲染流水线.md)
- 后端实现 → [后端 Chat 模块](../../../03-后端/Chat/README.md)
