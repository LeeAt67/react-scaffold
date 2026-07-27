# Chat — 聊天模块

> 📂 源码：`apps/server/src/chat/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 模块结构

```mermaid
graph TB
    subgraph "ChatModule"
        CTRL["chat.controller.ts<br/>POST /api/chat<br/>SSE 流式响应"]
        SVC["chat.service.ts<br/>AsyncGenerator 流抽象<br/>LLM API 调用"]
        WEB_SEARCH["web-search.service.ts<br/>联网搜索<br/>Tavily 兼容"]
    end

    subgraph "外部依赖"
        LLM["LLM API 服务"]
        SEARCH["搜索引擎 API<br/>SEARCH_API_URL"]
    end

    CTRL --> SVC
    SVC --> WEB_SEARCH
    SVC --> LLM
    WEB_SEARCH --> SEARCH
```

## SSE 流式架构

```mermaid
sequenceDiagram
    participant CTRL as ChatController
    participant SVC as ChatService
    participant LLM as LLM API

    CTRL->>CTRL: Zod 校验请求体
    CTRL->>CTRL: 设置 SSE 响应头

    alt 开启联网搜索
        SVC->>WEB: search(query)
        WEB-->>CTRL: SSE event: web_search
    end

    CTRL->>SVC: streamChat(payload)
    SVC->>LLM: fetch(stream: true)

    loop for await (AsyncGenerator)
        LLM-->>SVC: yield { type: 'text', content }
        SVC-->>CTRL: token chunk
        CTRL->>CTRL: res.write(data)
    end

    LLM-->>SVC: yield { type: 'done' }
    SVC-->>CTRL: 流结束
    CTRL->>CTRL: res.end()
```

## 文件职责

| 文件                    | 职责                                                       |
| ----------------------- | ---------------------------------------------------------- |
| `chat.module.ts`        | 注册 Controller + Service + WebSearchService               |
| `chat.controller.ts`    | Zod 校验 → SSE 响应头 → `for await` 消费流 → `res.write()` |
| `chat.service.ts`       | `fetch` LLM API → 管道解析 → `yield { text/done/error }`   |
| `web-search.service.ts` | 搜索引擎封装，环境变量未配时自动降级                       |

## SSE 事件类型

| event        | data 内容                  | 说明           |
| ------------ | -------------------------- | -------------- |
| `token`      | `{ content: string }`      | 普通文本 token |
| `doc`        | `{ content: 'webSearch' }` | 开始联网检索   |
| `web_search` | `[WebSearchResult, ...]`   | 搜索结果列表   |
| `done`       | `{}`                       | 流结束         |

## 关联

- 鉴权保护 → [Auth 模块](../Auth/README.md)
- 数据持久化 → [ChatHistory 模块](../ChatHistory/README.md)
- 前端消费 → [SSE 数据流](../../04-聊天系统/SSE数据流/README.md)
