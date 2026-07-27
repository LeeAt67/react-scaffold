# YES — Claude Code 项目指引

## 测试用的账号密码

账号：11
密码：11

## 读代码前先看 AGENTS.md

处理任何模块文件夹（组件、hook、工具函数、服务、store）时，**先检查是否存在 AGENTS.md**，再读源文件。

优先级：AGENTS.md → 源文件。

AGENTS.md 位置规律：

```
apps/server/src/auth/AGENTS.md
apps/server/src/chat/AGENTS.md
apps/server/src/prisma/AGENTS.md
apps/web/src/controller/stores/AGENTS.md
packages/shared/src/AGENTS.md
packages/ui/src/AGENTS.md
```

**修改模块逻辑后，若该模块存在 AGENTS.md，必须同步更新文档。**

---

## 架构图库 — arch/

处理跨模块设计、新人上手、架构评审时，**先查阅 `arch/README.md` 获取图库索引**，再按需读具体架构图。

优先级：`arch/README.md`（索引） → 具体架构图 → 模块 AGENTS.md → 源文件。

**修改了架构图覆盖范围内的代码 → 必须同步检查对应架构图是否需要更新。**

| 文件                                   | 覆盖范围                |
| -------------------------------------- | ----------------------- |
| `arch/01-项目全景/整体架构.md`         | Monorepo 全景           |
| `arch/02-前端/路由与组件树.md`         | 前端路由 + 组件树       |
| `arch/02-前端/状态管理与数据流.md`     | Store 依赖链 + 数据流向 |
| `arch/02-前端/Chat/README.md`          | Chat 页面组件架构       |
| `arch/03-后端/Auth/README.md`          | 鉴权模块                |
| `arch/03-后端/Chat/README.md`          | 聊天模块 + SSE          |
| `arch/03-后端/ChatHistory/README.md`   | 消息历史模块            |
| `arch/03-后端/Prisma/README.md`        | 数据访问层              |
| `arch/04-聊天系统/SSE数据流/README.md` | SSE 端到端时序          |
| `arch/04-聊天系统/Store协作/README.md` | Store 协作 + 消息状态机 |
| `arch/05-数据层/数据库ER图.md`         | 数据模型 ER 图          |
| `arch/06-基础设施/部署架构.md`         | Docker 部署拓扑         |

---

## Figma 设计稿

收到任何 Figma 链接时，先读 `.agents/skills/figma-to-code/SKILL.md`，再生成代码。

- 严禁使用 px，只能用 rem
- Figma MCP 返回的原始色值不可直接用于代码，必须映射为项目 Design Token

---

## 架构概览

Demo 是 React + TypeScript + MobX + Tailwind CSS 的 monorepo 应用。

```
demo/
├── src/                     ← 前端应用（路由、页面、store、service）
├── apps/
│   └── server/              ← 后端服务（NestJS + Prisma + JWT，SSE 流式 API）
├── packages/
│   ├── shared/              ← 通用工具：cn()、createLogger、tokens
│   └── ui/                  ← 通用 UI 组件：Button、Sidebar、SidebarNav...
├── package.json             ← workspaces: ["apps/*", "packages/*"]
└── rspack.config.mjs
```

| 层级     | 路径                                                                          |
| -------- | ----------------------------------------------------------------------------- |
| 前端应用 | `src/` — 路由、页面、store、service                                           |
| 通用工具 | `packages/shared/src/` — `@yes/shared`（cn、logger、tokens）                  |
| 通用组件 | `packages/ui/src/` — `@yes/ui`（Button、Sidebar 等）                          |
| 状态管理 | `src/controller/stores/`（global、conversation、claw、share、storage、voice） |
| 副作用   | `src/controller/effects/`                                                     |
| 服务层   | `src/service/`（用 Zod 做运行时类型校验）                                     |
| 页面     | `src/pages/`（`/` → Home，`/claw` → Claw，`/components` → 组件预览）          |
| 路由     | `src/route/index.tsx`，HashRouter                                             |

### 导入规范

```typescript
// 通用工具 → @yes/shared
import { cn } from '@yes/shared'
import { createLogger } from '@yes/shared'

// 通用 UI 组件 → @yes/ui
import { Button } from '@yes/ui'
import { Sidebar } from '@yes/ui'

// 应用内模块 → @/xxx
import { globalStore } from '@/controller/instances'
import Layout from '@/components/Layout'
```

### 关键文件

- `apps/web/src/App.tsx` — 根组件
- `apps/web/src/controller/instances.ts` — Store 单例管理（依赖注入链）
- `apps/web/src/route/index.tsx` — 路由定义与导航守卫
- `apps/web/src/pages/Home/` — 首页（`/`）
- `apps/web/src/pages/Claw/` — Claw 对话页（`/claw`）

---

## 组件规范

### 目录结构

每个组件一个独立文件夹，入口始终为 `index.tsx`：

```
ComponentName/
├── index.tsx
├── style.module.less
├── components/        # 仅本组件使用的子组件
├── hooks/             # 组件专属 Hook（可选）
├── utils/             # 组件专属工具函数（可选）
└── assets/            # 组件专属资源（可选）
```

全局可复用组件 → `packages/ui/src/`；页面专属组件 → `src/pages/PageName/components/`。布局壳组件（如 Layout）留在 `src/components/`。

### 公共组件必须满足

```tsx
import { forwardRef } from 'react'
import { cn } from '@yes/shared'

interface MyComponentClassNames {
  root?: string
  title?: string
}

export interface MyComponentProps {
  title: string
  className?: string
  classNames?: MyComponentClassNames
}

const MyComponent = forwardRef<HTMLDivElement, MyComponentProps>(
  ({ title, className, classNames }, ref) => (
    <div ref={ref} className={cn('flex items-center', classNames?.root, className)}>
      <span className={cn('text-base font-medium', classNames?.title)}>{title}</span>
    </div>
  ),
)

MyComponent.displayName = 'MyComponent'
export default MyComponent
```

要点：`forwardRef`、`classNames` prop（细粒度定制）、`className` prop（整体覆盖）、始终用 `cn` 合并类名。

### SVG 图标

```tsx
import XxxIcon from '@/assets/svg/xxx.svg'
// 或 packages/ui/src/assets/ 下的 SVG
import SidebarToggleIcon from './assets/sidebar-toggle.svg'
;<XxxIcon className="text- -icon-n1 h-4 w-4" />
```

SVG 组件只接受 `className`，不接受 `classNames`。颜色用 `text-*` 控制（需 SVG 内部 `fill="currentColor"`）。

### MobX 集成

- 响应式组件用 `observer` 包裹（`mobx-react-lite`）
- Store 构造函数调用 `makeAutoObservable(this)`
- 批量状态修改用 `runInAction()`

---

## 设计原则

**多使用设计模式，追求易维护、易扩展、低耦合的代码。避免重复造轮子、写出烂代码。**

### 核心准则

| 原则                             | 说明                                                           |
| -------------------------------- | -------------------------------------------------------------- |
| **第一性原理**                   | 将问题拆解到最本质的基本事实，从零推理，而非依赖类比或既有方案 |
| **Unix 哲学**                    | 做好一件事、可组合、小模块、文本流作为通用接口                 |
| **DRY（Don't Repeat Yourself）** | 相同逻辑不写第二遍，抽取为共享函数/Hook/组件                   |
| **单一职责**                     | 一个模块/类/函数只做一件事，职责边界清晰                       |
| **开闭原则**                     | 对扩展开放，对修改关闭——新增功能优先通过扩展而非修改现有代码   |
| **依赖倒置**                     | 依赖抽象（接口/类型）而非具体实现，便于替换和测试              |
| **组合优于继承**                 | 优先用组合（composition）复用逻辑，避免深层继承链              |

### 实践要点

- **第一性原理思考**：遇到问题时先追问"本质是什么"，不被现有实现束缚；理解根本约束后再设计方案，而非直接照搬他人做法
- **小而专注的模块**：每个模块/函数只做一件事并做到极致，通过组合而非膨胀来构建复杂系统——输出可作为输入的模块，而非一头巨兽
- **优先复用已有轮子**：写代码前先检查 `packages/shared`、`packages/ui`、项目内是否已有现成方案，不要重复实现
- **关注点分离**：数据获取（service）、状态管理（store）、UI 渲染（component）各司其职，禁止在组件中直接写 API 调用
- **面向接口编程**：模块间通过明确的 TypeScript 接口/类型通信，不依赖对方的内部实现细节
- **依赖注入**：Store 之间通过构造函数注入依赖（参考 `instances.ts`），避免模块内部 hard-code 依赖
- **策略模式**：当出现大量 `if/else` 或 `switch` 分支判断同类行为时，考虑用策略模式替代
- **写易测试的代码**：纯函数优先、副作用隔离到 `effects/`、Store 不直接操作 DOM

---

## 代码规范

### 注释与文档

- 所有注释和文档一律用**中文**
- 所有方法必须写 **TSDoc** 格式文档注释
- 方法统一用**箭头函数**
- 方法内复杂逻辑补充中文行内注释（说明意图，不重复字面意思）

```typescript
/**
 * 发送聊天消息并处理流式响应。
 *
 * @param content - 消息内容
 * @param options - 可选配置项
 * @returns 返回本次消息对应的 AbortController，用于取消请求
 */
export const sendMessage = (content: string, options?: SendOptions): AbortController => {
  const payload = buildPayload(content, options)
  const controller = new AbortController()
  streamChat(payload, controller.signal)
  return controller
}
```

### 环境变量

**严禁使用 `??` 兜底默认值。** 所有配置从环境变量读取，缺失时启动即报错，不允许静默降级。

```typescript
// ✅ 正确 — 无默认值，启动即报错
const secret = process.env.JWT_SECRET!
const apiUrl = process.env.LLM_API_URL!

// ❌ 禁止 — 隐藏配置缺失问题
const secret = process.env.JWT_SECRET ?? 'fallback-secret'
```

### 日志规范

**禁止直接使用 `console.log/warn/error`**，必须用 `createLogger`：

```typescript
import { createLogger } from '@yes/shared'
const logger = createLogger('claw:resource')

// 服务端接口失败 → warn
logger.warn('Failed to get chat history:', error)

// 本地程序错误 → error
logger.error('Failed to enable microphone:', error)

// 调试日志 → debug（生产不打印）
logger.debug('retract_message RPC called:', payload)
```

模块命名约定：`大模块:子模块`，如 `claw:resource`、`conversation:message`、`voice:config`。

### 国际化

- 翻译文件：`src/lang/`（en-US、zh-CN），12 个按模块划分的 JSON 文件
- Key 规范：`模块.分类.条目`，如 `t('auth.status.not_logged_in')`
- 变量插值用**单花括号**：`{variable}`（不是双花括号）

```
✅ "Demo only processed the first {ratio}%"
❌ "Demo only processed the first {{ratio}}%"
```

---

## 每次编码完成后必须执行

**按顺序执行，修复所有问题后再结束任务：**

```bash
# 第一步：TypeScript 类型检查
npx tsgo --noEmit

# 第二步：ESLint 检查（针对改动文件）
npx eslint <file-path> --format=compact
npx eslint <file-path> --fix   # 自动修复
```

---

## 开发命令

```bash
npm run dev           # 前端开发服务器（热重载，端口 8000）
npm run dev:server    # 后端服务（watch 模式，端口 3001）
npm run build         # 前端生产构建
npm run typecheck     # TypeScript 类型检查
```

## 组件开发流程

### 公共组件开发（开发完后进 `packages/ui/src/`）

工作区：`apps/web/src/pages/ComponentPreview/components/`
预览路由：`#/components`

开发完时：移至 `packages/ui/src/`，更新 import，导出到 `packages/ui/src/index.ts`，删除开发目录。

### 页面私有组件开发（永远留在页面内）

工作区：`apps/web/src/pages/PageName/components/`
预览路由：`#/page-route`（如 `#/claw`）
