# Upload — 文件上传模块

> 📂 源码：`apps/server/src/upload/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 架构

```mermaid
graph TB
    subgraph "UploadModule"
        CTRL["upload.controller.ts<br/>文件上传接口"]
        SVC["upload.service.ts<br/>文件存储逻辑"]
    end

    subgraph "存储层"
        DISK["public/uploads/<br/>本地磁盘存储"]
        STATIC["静态文件托管<br/>Express static<br/>前缀 /uploads/"]
    end

    CTRL --> SVC
    SVC --> DISK
    STATIC --> DISK
```

## 上传流程

```mermaid
sequenceDiagram
    participant C as 客户端
    participant U as UploadController
    participant S as UploadService
    participant FS as 文件系统

    C->>U: POST /api/upload (multipart/form-data)
    U->>S: save(file)
    S->>S: 生成唯一文件名
    S->>FS: 写入文件
    S-->>U: { filename, url }
    U-->>C: { url: /uploads/xxx.png }
```

## 文件访问

- 上传后通过 `/uploads/filename` 直接访问
- `main.ts` 中 `app.useStaticAssets('public', { prefix: '/' })` 托管
- 无需额外鉴权（公开静态资源）

## 关联

- 前端上传组件 → Chat 前端模块
- 静态文件配置 → 后端入口 `main.ts`
