# 清理日志：删除冗余与未完备代码

- 分支：`chore-delete-lxw`（自 `main` 创建）
- 日期：2026-09-03
- 范围：`cli/` 实验目录、`sandbox/` 目录、Claw 占位功能、`web_search` 占位 handler、ChatInput 语音 SDK 占位、LiveKit 语音/视频通话功能

---

## 一、删除内容

### 1. 冗余 — `cli/` 实验目录（整目录删除）

- **判定依据**：LangChain 调用实验代码（`hello.mjs`、`tools.mjs`、`1.html`、`.env`、`package.json`、`pnpm-lock.yaml`），不属于 monorepo workspaces（`apps/*`、`packages/*`），仓库内无任何代码引用。
- **遗留风险**：`cli/.env` 可能包含 `DEEPSEEK_API_KEY`，已随目录一并删除。
- **处理方式**：`Remove-Item -Recurse` 整目录删除。

### 2. 冗余 — sandbox 代码执行沙箱（整功能删除）

- **判定依据**：独立沙箱实验 + 无前端调用的 `/api/sandbox` 接口，依赖外部 sandbox 服务。
- **删除目录/文件**：
  - `sandbox/`（顶层：Dockerfile + package.json + server.js）
  - `apps/server/src/sandbox/`（SandboxModule + SandboxController）
- **清理引用**：
  - `apps/server/src/app.module.ts` — 移除 `SandboxModule`
  - `docker-compose.yml` — 移除 sandbox 服务与 `sandbox_data` 卷

### 3. 功能未完备 — Claw 占位功能

- **判定依据**：`ClawPage` 注释明确标注「占位页面，后续开发」，仅有空壳 UI 与无业务逻辑的空 `ClawStore`。
- **删除文件**：
  - `apps/web/src/pages/Claw/index.tsx`
  - `apps/web/src/controller/stores/claw.ts`
- **清理引用**：
  - `apps/web/src/route/index.tsx` — 移除 `ClawPage` import 与 `/claw` 路由
  - `apps/web/src/controller/index.ts` — 移除 `ClawStore` / `clawStore` 导出
  - `apps/web/src/controller/instances.ts` — 移除 `ClawStore` import 与 `clawStore` 实例
  - `packages/ui/src/SidebarNav.tsx` — 移除 `/claw` 导航项及 `MessageSquare` 图标
  - `apps/web/src/lang/en_US/settings.json` — 移除 `claw.placeholder`
  - `apps/web/src/lang/zh_CN/settings.json` — 移除 `claw.placeholder`

### 4. 功能未完备 — `web_search` 工具占位 handler

- **判定依据**：`builtin.ts` 中注册的 `web_search` handler 标注「前端 handler 为占位」，且该 handler 从未被调用（实际搜索由服务端 `ChatService` 执行，前端经 SSE 结果渲染）。
- **删除文件**：`apps/web/src/service/tools/builtin.ts`
- **清理引用**：
  - `apps/web/src/service/tools/index.ts` — 移除 `registerBuiltinTools` 导出
  - `apps/web/src/controller/effects/index.ts` — 移除 `registerBuiltinTools` 调用与 import
- **说明**：服务端搜索服务、`TOOL_CONFIGS.web_search` 显示配置、`ToolRenderer` 与 `SearchResultPanel` 渲染保留（属正常架构）。

### 5. 功能未完备 — ChatInput 语音 SDK 占位

- **判定依据**：`handleVoiceToggle` 中的 TODO「接入语音 SDK（Web Speech API / LiveKit）」，`onVoiceToggle` 由父组件默认空实现，属未接入的占位。
- **删除文件**：`apps/web/src/pages/Chat/components/VoiceButton.tsx`
- **清理引用**：
  - `apps/web/src/pages/Chat/components/ChatInput.tsx` — 移除 `onVoiceToggle` / `recording` 与 `handleVoiceToggle`
  - `apps/web/src/pages/Chat/components/InputToolbar.tsx` — 移除 `VoiceButton`、录音 props、「音频可用」占位按钮与 `AudioLines`
  - `apps/web/src/lang/en_US/voice.json`、`apps/web/src/lang/zh_CN/voice.json` — 删除（voice 命名空间整体失效）
  - `apps/web/src/lang/en_US/index.ts`、`apps/web/src/lang/zh_CN/index.ts` — 移除 voice 导入与合并

### 6. 语音/视频通话 — LiveKit 功能（整功能删除）

- **判定依据**：经用户确认整体下掉；依赖外部 LiveKit Server（`docker-compose` livekit 服务 + 根 `livekit.yaml` + 环境变量 `LIVEKIT_*`）。
- **删除目录/文件**：
  - `apps/server/src/livekit/`（module / service / controller / tts）
  - `apps/web/src/pages/Call/`（通话页及 AudioWaveform / CallControls / CallStatusBar / TranscriptionPanel / VideoGrid）
  - `apps/web/src/service/livekit.ts`
  - `apps/web/src/controller/stores/livekit.ts`
  - `apps/web/src/components/PhoneCallButton.tsx`
  - `livekit.yaml`（根目录）
- **清理引用**：
  - `apps/server/src/app.module.ts` — 移除 `LiveKitModule`
  - `apps/web/src/controller/instances.ts` — 移除 `LiveKitStore` / `livekitStore`
  - `apps/web/src/route/index.tsx` — 移除 `/call` 路由与 `CallPage`
  - `apps/web/src/components/Layout.tsx` — 移除 Header 电话按钮
  - `apps/web/src/lang/en_US/settings.json`、`apps/web/src/lang/zh_CN/settings.json` — 移除 `call.voice_call`
  - `docker-compose.yml` — 移除 livekit 服务与 `LIVEKIT_WS_URL`
  - `apps/server/package.json` — 移除 `livekit-server-sdk`
  - `apps/web/package.json` — 移除 `@livekit/components-react`、`livekit-client`

---

## 二、保留项（未删除及原因）

| 项目                                                           | 原因                                           |
| -------------------------------------------------------------- | ---------------------------------------------- |
| `ComponentPreview` 组件预览页                                  | 调试用，经用户确认保留                         |
| `messageNormalizer.ts` 中的「Claw 原生」                       | 指 OpenClaw 消息格式，与已删除的 Claw 页面无关 |
| 注释中的品牌名缺字（如「与 的区别」「 的 TOOL_CONFIGS 模式」） | 属注释问题，本次仅针对冗余/未完备代码，未触碰  |

---

## 三、验证

- `npm run typecheck -w apps/web`：通过，无类型错误。
- `npx tsc --noEmit -p apps/server`：通过，无类型错误。
- 引用检查：无 `clawStore` / `ClawStore` / `ClawPage` / `registerBuiltinTools` / `VoiceButton` / `livekit` / `CallPage` / `PhoneCallButton` / `voice_call` 残留引用。
