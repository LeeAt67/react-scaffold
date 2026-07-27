# Store 协作

> 🏷️ 所属：`04-聊天系统`
> 最后更新：2026-07-27

## 发送消息时的 Store 协作

```mermaid
flowchart TB
    subgraph "用户操作"
        SEND["用户发送消息"]
        ABORT["用户中止生成"]
        TOOL["LLM 调用工具"]
    end

    subgraph "ClawStore 核心调度"
        CLS["clawStore<br/>状态：isGenerating / currentMsg / abortController"]
    end

    subgraph "协作 Store"
        CNS["conversationStore<br/>messages[] 消息列表"]
        TS["toolStore<br/>toolCalls[] 工具调用状态"]
        MS["mediaStore<br/>uploads[] 已上传文件"]
        GS["globalStore<br/>selectedModel 当前模型"]
    end

    SEND -->|"sendMessage()"| CLS
    ABORT -->|"abortMessage()"| CLS
    TOOL -->|"updateToolCall()"| CLS

    CLS -->|"addMessage(msg)"| CNS
    CLS -->|"appendToken(token)"| CNS
    CLS -->|"addToolCall(call)"| TS
    CLS -->|"updateToolCall(id)"| TS
    CLS -->|"getUploads()"| MS
    CLS -->|"getModel()"| GS

    CNS -->|"消息列表更新"| CLS
    TS -->|"工具执行结果"| CLS
```

## 消息生命周期

```mermaid
stateDiagram-v2
    [*] --> Draft: 用户输入
    Draft --> Sending: sendMessage()
    Sending --> Streaming: SSE 连接建立
    Streaming --> Streaming: 逐 token 追加
    Streaming --> ToolCalling: LLM 决定调用工具
    ToolCalling --> Streaming: 工具返回结果
    Streaming --> Completed: 收到 [DONE]
    Streaming --> Aborted: 用户中止
    Sending --> Error: 网络/服务端错误
    Completed --> [*]
    Aborted --> [*]
    Error --> [*]
```

## Store 实例依赖关系

```mermaid
graph TB
    SS["StorageStore<br/>localStorage 封装"] --> GS["GlobalStore<br/>全局配置/模型选择"]

    GS --> AS["AuthStore<br/>登录状态/Token"]
    GS --> CS["ClawStore<br/>消息发送/流式处理"]
    GS --> CNS["ConversationStore<br/>消息列表"]
    GS --> TS["ToolStore<br/>工具调用"]
    GS --> MS["MediaStore<br/>文件上传"]
    GS --> VS["VoiceStore<br/>语音识别"]
    GS --> SS2["ShareStore<br/>分享状态"]
    GS --> LS["LiveKitStore<br/>实时通话"]

    style SS fill:#f9f,stroke:#333
    style GS fill:#bbf,stroke:#333
```

> 所有实例由 `src/controller/instances.ts` 统一创建导出。依赖注入方向：`StorageStore → GlobalStore → 子 Store`。

## 关联

- Store 源码 → `apps/web/src/controller/stores/`
- 实例管理 → `apps/web/src/controller/instances.ts`
- 依赖注入概览 → [状态管理与数据流](../../02-前端/状态管理与数据流.md)
