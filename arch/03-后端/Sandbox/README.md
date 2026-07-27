# Sandbox — 代码沙箱模块

> 📂 源码：`apps/server/src/sandbox/` + `sandbox/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 架构

```mermaid
graph TB
    subgraph "NestJS 宿主"
        SAND_MOD["SandboxModule<br/>NestJS 模块封装"]
        SAND_SVC["SandboxService<br/>沙箱调用入口"]
    end

    subgraph "Docker 容器"
        SANDBOX["sandbox/ 服务<br/>Node.js 进程<br/>独立执行环境"]
        FS["workspace/<br/>临时文件系统"]
    end

    subgraph "触发方"
        CHAT["ChatService<br/>工具调用时触发"]
    end

    CHAT --> SAND_SVC
    SAND_SVC --> SANDBOX
    SANDBOX --> FS
```

## 执行流程

```mermaid
sequenceDiagram
    participant CS as ChatService
    participant SS as SandboxService
    participant SB as 沙箱容器

    CS->>SS: executeCode(code, language)
    SS->>SB: POST /execute { code, language }
    SB->>SB: 创建临时文件
    SB->>SB: 执行代码（超时 30s）
    SB-->>SS: { stdout, stderr, exitCode }
    SS-->>CS: 执行结果
```

## 安全约束

| 约束     | 实现方式             |
| -------- | -------------------- |
| 执行超时 | 30s 超时自动 kill    |
| 内存限制 | Docker 容器资源限制  |
| 文件隔离 | 每次执行独立临时目录 |
| 网络隔离 | 容器网络禁用         |

## 关联

- 触发方 → [Chat 模块](../Chat/README.md)
- Docker 编排 → `sandbox/Dockerfile`
