# LiveKit — 实时通话模块

> 📂 源码：`apps/server/src/livekit/`
> 🏷️ 所属：`03-后端` / NestJS 业务模块
> 最后更新：2026-07-27

## 架构

```mermaid
graph TB
    subgraph "前端 apps/web"
        LK_STORE["livekitStore<br/>通话状态管理"]
        CALL_PAGE["CallPage<br/>全屏通话页 /call"]
        LK_CLIENT["@livekit/components-react<br/>音视频组件"]
    end

    subgraph "后端 apps/server"
        LK_MOD["LiveKitModule<br/>Token 签发"]
        LK_SVC["livekit.service.ts<br/>生成 AccessToken"]
    end

    subgraph "外部服务"
        LK_SERVER["LiveKit Server<br/>SFU 媒体服务器"]
    end

    LK_STORE --> LK_CLIENT
    CALL_PAGE --> LK_CLIENT
    LK_CLIENT --> LK_SERVER
    LK_SVC --> LK_SERVER
```

## Token 签发流程

```mermaid
sequenceDiagram
    participant FP as CallPage
    participant LKS as LiveKitStore
    participant API as /api/livekit/token
    participant LK as LiveKit Server

    FP->>LKS: joinRoom(roomName)
    LKS->>API: GET /api/livekit/token?room=xxx
    API->>API: JWT 鉴权
    API->>LK: 签发 AccessToken
    LK-->>API: token
    API-->>LKS: { token }
    LKS->>LK: connect(token)
    LK-->>LKS: 连接成功
    LKS-->>FP: 通话已建立
```

## 前端 Store 状态

| 状态          | 说明                |
| ------------- | ------------------- |
| `roomName`    | 当前房间名          |
| `token`       | LiveKit AccessToken |
| `isConnected` | 是否已连接          |
| `isMuted`     | 麦克风静音          |
| `isVideoOff`  | 摄像头关闭          |

## 关联

- 前端路由 → [路由与组件树](../../02-前端/路由与组件树.md)
- Store 依赖 → [状态管理](../../02-前端/状态管理与数据流.md)
- LiveKit 配置 → `livekit.yaml`
