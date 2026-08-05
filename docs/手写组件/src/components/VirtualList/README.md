# VirtualList 版本归档

## V1 — 初始耦合版 (`V1.tsx`)

```tsx
<VirtualListV1 items={10000} itemsHeight={48} />
```

| 特点     | 说明                                         |
| -------- | -------------------------------------------- |
| 接口     | `items: number`（只传数量）                  |
| 渲染     | 硬编码 `列表项 {index}`                      |
| 容器样式 | 写死 `height: 250px, border: 1px solid #ccc` |
| 尺寸感知 | 仅挂载时读一次 `clientHeight`                |
| 复用性   | ❌ 换场景必须改源码                          |

## V2 — 泛型解耦版 (`V2.tsx`)

```tsx
<VirtualListV2<ListItem>
  items={data}
  itemHeight={48}
  renderItem={(item, idx) => <MyRow data={item} />}
/>
```

| 特点     | 说明                                  |
| -------- | ------------------------------------- |
| 接口     | `items: T[]` 泛型 + `renderItem` 回调 |
| 渲染     | 完全由调用方控制                      |
| 容器样式 | `height` / `className` 可定制         |
| 尺寸感知 | `ResizeObserver` 动态跟踪             |
| 闭包     | ref 模式避免 `useCallback` 过期闭包   |

## JS 旧版 (`VirtualListJs.js`)

早期 JS 版本，`useState`/`useRef` 未从 React 导入，仅供归档参考。
