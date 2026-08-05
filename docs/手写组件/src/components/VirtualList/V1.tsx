import React, { useState, useRef, useEffect } from 'react'

/**
 * V1 版本 — 耦合的"一次性"组件
 *
 * 问题：
 * - items 只传数量，不传真实数据
 * - 渲染硬编码（"列表项 {index}"）
 * - 容器样式写死（height: 250px, border: 1px solid #ccc）
 * - 零复用性
 */
interface V1Props {
  /** 列表项数量 */
  items: number
  /** 单项高度（px） */
  itemsHeight: number
  /** 缓冲区大小 */
  bufferSize?: number
  /** 滚动回调 */
  onScroll?: (startIndex: number, endIndex: number) => void
}

export const VirtualListV1 = ({ items, itemsHeight, bufferSize = 5, onScroll }: V1Props) => {
  const [startIndex, setStartIndex] = useState(0)
  const [endIndex, setEndIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const totalHeight = items * itemsHeight
  const offsetY = startIndex * itemsHeight

  // 初始化可视区域
  useEffect(() => {
    if (containerRef.current) {
      const containerHeight = containerRef.current.clientHeight
      const initialEnd = Math.ceil(containerHeight / itemsHeight)
      setEndIndex(Math.min(items, initialEnd + bufferSize))
    }
  }, [items, itemsHeight, bufferSize])

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = e.currentTarget.scrollTop
    const containerHeight = e.currentTarget.clientHeight

    const start = Math.floor(scrollTop / itemsHeight)
    const end = Math.ceil((scrollTop + containerHeight) / itemsHeight)
    const bufferStart = Math.max(0, start - bufferSize)
    const bufferEnd = Math.min(items, end + bufferSize)

    setStartIndex(bufferStart)
    setEndIndex(bufferEnd)
    onScroll?.(bufferStart, bufferEnd)
  }

  // 生成可视区索引数组
  const visibleItems: number[] = []
  for (let i = startIndex; i < endIndex; i++) {
    visibleItems.push(i)
  }

  return (
    <div
      ref={containerRef}
      className="virtual-list-container"
      onScroll={handleScroll}
      style={{
        height: '250px',
        overflow: 'auto',
        position: 'relative',
        border: '1px solid #ccc',
      }}
    >
      {/* 占位容器，撑开总高度 */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {/* 可视区内容，使用 transform 定位 */}
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            willChange: 'transform',
          }}
        >
          {visibleItems.map((index) => (
            <div
              key={index}
              className="list-item"
              style={{
                height: itemsHeight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderBottom: '1px solid #eee',
              }}
            >
              列表项 {index}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
