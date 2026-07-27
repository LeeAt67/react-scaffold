# ChatHistory — 消息历史模块

> 📂 源码：`apps/server/src/chat-history/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 模块结构

```mermaid
graph TB
    subgraph "ChatHistoryModule"
        MSG_CTRL["chat-history.controller.ts<br/>消息 CRUD"]
        CONV_CTRL["conversation.controller.ts<br/>对话管理"]
        SVC["chat-history.service.ts<br/>Prisma 查询封装"]
    end

    subgraph "数据层"
        PRISMA["PrismaService"]
        DB[(SQLite)]
    end

    MSG_CTRL --> SVC
    CONV_CTRL --> SVC
    SVC --> PRISMA --> DB
```

## 数据模型关系

```mermaid
erDiagram
    User ||--o{ Conversation : "创建"
    User ||--o{ ChatMessage : "发送"
    Conversation ||--o{ ChatMessage : "包含"

    User {
        int id PK
        string username UK
        string passwordHash
    }

    Conversation {
        string id PK "UUID"
        int userId FK
        string title
        datetime createdAt
        datetime updatedAt
    }

    ChatMessage {
        int id PK
        int userId FK
        string role "user|assistant"
        string content
        string conversationId FK
        datetime createdAt
    }
```

## 查询模式

| 场景         | 查询                                                                     | 说明                   |
| ------------ | ------------------------------------------------------------------------ | ---------------------- |
| 获取对话列表 | `findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } })`        | 按最后更新倒序         |
| 获取对话消息 | `findMany({ where: { conversationId }, orderBy: { createdAt: 'asc' } })` | 按时间正序还原         |
| 创建新对话   | `create({ id: uuid(), userId, title })`                                  | 首次发送消息时自动创建 |
| 更新对话标题 | `update({ where: { id }, data: { title } })`                             | 取首条用户消息         |

## 关联

- Chat 模块写历史 → [Chat 模块](../Chat/README.md)
- 数据库设计 → [Prisma 数据层](../Prisma/README.md)
