# 数据库 ER 图

> 🏷️ 所属：`05-数据层`
> 最后更新：2026-07-27

## 实体关系全景

```mermaid
erDiagram
    User ||--o{ Conversation : "创建"
    User ||--o{ ChatMessage : "发送"
    Conversation ||--o{ ChatMessage : "包含"

    User {
        int id PK "自增主键"
        string username UK "唯一用户名"
        string passwordHash "bcrypt 哈希"
        datetime createdAt
        datetime updatedAt
    }

    Conversation {
        string id PK "UUID"
        int userId FK "→ User.id"
        string title "对话标题"
        datetime createdAt
        datetime updatedAt
    }

    ChatMessage {
        int id PK "自增主键"
        int userId FK "→ User.id"
        string role "user | assistant"
        string content "消息内容"
        string conversationId FK "→ Conversation.id"
        datetime createdAt
    }
```

## 索引策略

| 表              | 索引                       | 用途                         |
| --------------- | -------------------------- | ---------------------------- |
| `users`         | `username UNIQUE`          | 登录查用户                   |
| `conversations` | `[userId, updatedAt]`      | 获取用户对话列表，按时间排序 |
| `chat_messages` | `[userId, conversationId]` | 获取某个对话的所有消息       |

## 迁移历史

| 迁移                               | 内容                 |
| ---------------------------------- | -------------------- |
| `20260718102841_init`              | 初始：User 表        |
| `20260719055314_add_chat_messages` | 新增 ChatMessage 表  |
| `20260719061716_add_conversations` | 新增 Conversation 表 |

## 扩展建议

- 当前 SQLite，换 PostgreSQL 只需换 Prisma 适配器
- `ChatMessage.content` 当前为纯文本，未来可改为 JSON 支持富文本/多模态
- 如需删除功能，建议软删除（`deletedAt` 字段）

## 关联

- Prisma 封装 → [Prisma 数据层](../03-后端/Prisma/README.md)
- 查询模式 → [ChatHistory 模块](../03-后端/ChatHistory/README.md)
