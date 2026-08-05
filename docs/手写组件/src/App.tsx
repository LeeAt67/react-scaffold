import { useState, useMemo } from 'react'
import { VirtualListJs } from './components/VirtualList'

/** 示例数据类型 */
interface ListItem {
  id: number
  label: string
  description: string
}

/**
 * 生成 10000 条示例数据。
 */
const generateData = (count: number): ListItem[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i,
    label: `第 ${i + 1} 项`,
    description: `这是虚拟列表中第 ${i + 1} 行数据的描述文案。`,
  }))

export const App = () => {
  const [range, setRange] = useState<[number, number]>([0, 0])

  // 数据在组件外生成，VirtualList 只负责渲染
  const data = useMemo(() => generateData(10000), [])

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Local component lab</p>
        <div className="hero-grid">
          <div>
            <h1>手写组件本地预览服务器</h1>
            <p className="intro">
              使用 Vite 启动独立本地页面，快速验证当前目录里的手写 React 组件。
            </p>
          </div>
          <div className="metric" aria-label="当前渲染区间">
            <span>{range[0]}</span>
            <small>当前起始索引</small>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">VirtualList</p>
            <h2>固定高度虚拟列表</h2>
          </div>
          <p className="range">
            渲染区间：{range[0]} - {range[1]}
          </p>
        </div>

        <VirtualListJs
          items={data}
          itemHeight={48}
          bufferSize={8}
          height="400px"
          renderItem={(item: ListItem, index: number) => (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 16px',
                height: '100%',
                borderBottom: '1px solid #eee',
              }}
            >
              <span style={{ fontWeight: 500 }}>{item.label}</span>
              <span style={{ color: '#999', fontSize: 12 }}>{item.description}</span>
            </div>
          )}
          onScroll={(startIndex: number, endIndex: number) => setRange([startIndex, endIndex])}
        />
      </section>
    </main>
  )
}
