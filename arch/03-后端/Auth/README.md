# Auth — 鉴权模块

> 📂 源码：`apps/server/src/auth/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 模块结构

```mermaid
graph TB
    subgraph "AuthModule"
        CTRL["auth.controller.ts<br/>login / register / refresh"]
        SVC["auth.service.ts<br/>bcrypt 验密 / JWT 签发"]
        GUARD["jwt-auth.guard.ts<br/>@UseGuards 路由保护"]
        STRATEGY["jwt.strategy.ts<br/>Bearer Token 解析 → req.user"]
    end

    subgraph "依赖"
        PRISMA["PrismaService<br/>user 表查询"]
        BCRYPT["bcrypt<br/>密码哈希对比"]
        JWT["@nestjs/jwt<br/>双 Token 签发"]
    end

    CTRL --> SVC
    SVC --> PRISMA
    SVC --> BCRYPT
    SVC --> JWT
    GUARD --> STRATEGY
```

## Token 设计

```mermaid
flowchart LR
    LOGIN["POST /api/auth/login"]
    ACCESS["accessToken<br/>有效期 15min<br/>Bearer 传递<br/>JWT_SECRET 签名"]
    REFRESH["refreshToken<br/>有效期 7d<br/>JWT_REFRESH_SECRET 签名"]

    LOGIN --> ACCESS
    LOGIN --> REFRESH

    ACCESS -->|过期| REFRESH_API["POST /api/auth/refresh"]
    REFRESH_API --> ACCESS
    REFRESH_API --> REFRESH
```

> **双密钥设计**：accessToken 和 refreshToken 用不同密钥签名，即使一方泄露，攻击者无法横向移动。

## 数据流

```mermaid
sequenceDiagram
    participant C as 客户端
    participant A as AuthController
    participant S as AuthService
    participant P as PrismaService
    participant B as bcrypt

    C->>A: POST /api/auth/login { username, password }
    A->>A: Zod 校验 (loginSchema)
    A->>S: login(dto)
    S->>P: findUnique({ username })
    P-->>S: User | null
    S->>B: compare(password, user.passwordHash)
    B-->>S: true/false
    alt 密码错误
        S-->>A: throw UnauthorizedException
        A-->>C: 401
    else 密码正确
        S->>S: sign accessToken + refreshToken
        S-->>A: { accessToken, refreshToken, user }
        A-->>C: 200 + body
    end
```

## 路由表

| 方法 | 路径                 | 鉴权 | 说明                       |
| ---- | -------------------- | :--: | -------------------------- |
| POST | `/api/auth/login`    |  ❌  | 用户名 + 密码 → Token 对   |
| POST | `/api/auth/refresh`  |  ❌  | refreshToken → 新 Token 对 |
| POST | `/api/auth/register` |  ❌  | 创建新用户（用户名唯一）   |

## 关联

- 数据库模型 → [Prisma 数据层](../Prisma/README.md)
- NestJS 模块全景 → 后端总览（待建）
