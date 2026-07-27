# Chat 前端模块

> 📂 所属：`02-前端` / 页面模块
> 最后更新：2026-07-27

---

## 目录

| 文件                                          | 内容                                               |
| --------------------------------------------- | -------------------------------------------------- |
| [组件树](./组件树.md)                         | 整体架构图 + 组件树 + 消息类型对照                 |
| [完整渲染流水线](./完整渲染流水线.md)         | 从用户按键到像素的 6 阶段时序图                    |
| [SSE 流式管道](./SSE流式管道/README.md)       | Byte→Text→Event 管道 + RAF 节流 + 生产者消费者     |
| [Markdown 渲染管线](./Markdown渲染/README.md) | preprocess → blockMode 分块 → react-markdown 核心  |
| [代码高亮 (Shiki)](./代码高亮/README.md)      | 三层降级 + IntersectionObserver 懒加载             |
| [工具调用渲染](./工具调用/README.md)          | SSE 事件 → toolStore → ToolRenderer → 4 种展示模式 |

## 关联

- 路由定义 → [路由与组件树](../路由与组件树.md)
- Store 协作 → [Store 协作](../../04-聊天系统/Store协作/README.md)
- SSE 后端实现 → [后端 Chat 模块](../../03-后端/Chat/README.md)
- SSE 端到端时序 → [SSE 数据流](../../04-聊天系统/SSE数据流/README.md)
