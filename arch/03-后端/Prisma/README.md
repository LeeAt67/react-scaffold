# Prisma — 数据库访问层

> 📂 源码：`apps/server/src/prisma/` + `apps/server/prisma/`
> 🏷️ 所属：`03-后端` / 基础设施模块
> 最后更新：2026-07-27

## 架构

```mermaid
graph TB
    subgraph "应用层"
        AUTH["AuthService"]
        CHAT["ChatService"]
        HIST["ChatHistoryService"]
    end

    subgraph "PrismaModule @Global()"
        PS["PrismaService<br/>extends PrismaClient<br/>libSQL 适配器"]
    end

    subgraph "数据"
        SCHEMA["prisma/schema.prisma<br/>数据模型定义"]
        MIGRATIONS["prisma/migrations/<br/>迁移历史"]
        DB[(SQLite 数据库)]
    end

    AUTH --> PS
    CHAT --> PS
    HIST --> PS
    PS --> DB
    SCHEMA -.->|"prisma migrate"| MIGRATIONS
    MIGRATIONS -.->|"应用"| DB
```

## 数据模型

```mermaid
erDiagram
    User ||--o{ Conversation : "拥有"
    User ||--o{ ChatMessage : "发送"
    Conversation ||--o{ ChatMessage : "包含"

    User {
        int id PK "自增"
        string username UK "唯一"
        string passwordHash "bcrypt 加密"
        datetime createdAt
        datetime updatedAt
    }

    Conversation {
        string id PK "UUID"
        int userId FK
        string title "会话标题"
        datetime createdAt
        datetime updatedAt
    }

    ChatMessage {
        int id PK "自增"
        int userId FK
        string role "user|assistant"
        string content "消息内容"
        string conversationId FK
        datetime createdAt
    }
```

## 技术选型

| 决策     | 选择            | 原因                                 |
| -------- | --------------- | ------------------------------------ |
| 数据库   | SQLite (libSQL) | 开发期零配置，迁移到 PG 只需换适配器 |
| ORM 版本 | Prisma v7       | 适配器模式，运行时注入连接           |
| 全局模块 | `@Global()`     | 任何 Service 直接注入 PrismaService  |

## 迁移命令

```bash
npx prisma migrate dev --name xxx   # 生成迁移
npx prisma migrate deploy            # 部署迁移
npx prisma db seed                   # 填充种子数据
```

## 关联

- Auth 使用 → [Auth 模块](../Auth/README.md)
- Chat 使用 → [Chat 模块](../Chat/README.md)
- ChatHistory 使用 → [ChatHistory 模块](../ChatHistory/README.md)
