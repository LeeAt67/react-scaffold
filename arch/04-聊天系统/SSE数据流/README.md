# SSE 数据流

> 🏷️ 所属：`04-聊天系统`
> 最后更新：2026-07-27

## 端到端时序

```mermaid
sequenceDiagram
    participant U as 用户
    participant CP as ClawPage
    participant CS as ClawStore
    participant SVC as ChatService
    participant API as NestJS /api/chat
    participant LLM as LLM API
    participant HS as ChatHistoryService
    participant DB as SQLite

    U->>CP: 输入消息，点击发送
    CP->>CS: sendMessage(content)
    CS->>CS: 生成 msgId
    CS->>CP: observer 更新（用户气泡）

    CS->>SVC: streamChat(payload, signal)
    SVC->>API: POST /api/chat (SSE)
    API->>API: Zod 校验

    opt 联网搜索开启
        API->>API: webSearchService.search(query)
        API-->>SVC: event: doc → 开始检索
        API-->>SVC: event: web_search → 搜索结果
    end

    API->>LLM: fetch(stream: true)
    LLM-->>API: data: {"choices":[{"delta":{"content":"你"}}]}
    API-->>SVC: event: token → { content: "你" }
    SVC->>CS: runInAction 追加 token
    CS-->>CP: observer 增量渲染

    loop 每个 token
        LLM-->>API: data: ...delta...
        API-->>SVC: event: token
        SVC->>CS: 追加
        CS-->>CP: 渲染
    end

    LLM-->>API: data: [DONE]
    API-->>SVC: event: done
    SVC->>CS: runInAction 标记完成
    CS-->>CP: 最终消息

    API->>HS: saveMessage(userId, msg)
    HS->>DB: INSERT chat_messages
    DB-->>HS: OK
```

## SSE 事件协议

```mermaid
flowchart LR
    CLIENT["前端 fetch<br/>ReadableStream"]

    subgraph "SSE 事件流"
        TOKEN["event: token<br/>data: { content }"]
        DOC["event: doc<br/>data: { content }"]
        WEB["event: web_search<br/>data: [...]"]
        DONE["event: done<br/>data: {}"]
        ERR["event: error<br/>data: { message }"]
    end

    CLIENT --> TOKEN
    CLIENT --> DOC
    CLIENT --> WEB
    CLIENT --> DONE
    CLIENT --> ERR
```

## AbortController 取消机制

```mermaid
sequenceDiagram
    participant CP as ClawPage
    participant CS as ClawStore
    participant SVC as ChatService
    participant API as NestJS

    CP->>CS: sendMessage(content)
    CS->>CS: new AbortController()
    CS->>SVC: streamChat(payload, signal)

    Note over CP: 用户点击停止

    CP->>CS: abortMessage()
    CS->>CS: controller.abort()
    CS->>SVC: signal 触发 AbortError
    SVC-->>API: 断开 SSE 连接
    API-->>API: 停止 LLM 调用
```

## 关联

- 后端实现 → [后端 Chat 模块](../../03-后端/Chat/README.md)
- Store 协作 → [Store 协作](../Store协作/README.md)
- 前端组件 → [Chat 前端模块](../../02-前端/Chat/README.md)
