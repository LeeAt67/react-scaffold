import React, { useState, useRef, useEffect, useCallback, type ReactNode } from 'react'

/**
 * 虚拟列表组件属性。
 *
 * @template T - 列表项数据类型
 */
export interface VirtualListProps<T = unknown> {
  /** 数据源数组 */
  items: T[]
  /** 单项固定高度（px） */
  itemHeight: number
  /** 缓冲区大小（可视区上/下方额外渲染的项数） */
  bufferSize?: number
  /** 容器 CSS 高度（如 '400px'、'100%'，默认 '400px'） */
  height?: string
  /**
   * 单项渲染函数。
   *
   * @param item - 当前数据项
   * @param index - 在 items 中的下标
   * @returns 要渲染的 React 节点
   */
  renderItem: (item: T, index: number) => ReactNode
  /** 滚动回调，参数为当前可视区 [startIndex, endIndex) */
  onScroll?: (startIndex: number, endIndex: number) => void
  /** 容器附加 className */
  className?: string
}

/**
 * 固定高度虚拟列表（泛型 + 渲染回调，完全解耦数据与渲染）。
 *
 * 用法：
 * ```tsx
 * <VirtualList
 *   items={dataArray}
 *   itemHeight={48}
 *   renderItem={(item, idx) => <MyRow data={item} />}
 * />
 * ```
 */
export const VirtualList = <T,>({
  items,
  itemHeight,
  bufferSize = 5,
  height = '400px',
  renderItem,
  onScroll,
  className,
}: VirtualListProps<T>) => {
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerHeight, setContainerHeight] = useState(0)

  // 用 ref 存动态值，避免 handleScroll 的 useCallback deps 频繁变化
  const containerHeightRef = useRef(containerHeight)
  containerHeightRef.current = containerHeight
  const itemHeightRef = useRef(itemHeight)
  itemHeightRef.current = itemHeight
  const bufferSizeRef = useRef(bufferSize)
  bufferSizeRef.current = bufferSize
  const totalCountRef = useRef(items.length)
  totalCountRef.current = items.length
  const onScrollRef = useRef(onScroll)
  onScrollRef.current = onScroll

  // 容器挂载后获取实际高度（支持 CSS 高度、百分比等）
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setContainerHeight(entry.contentRect.height)
    })
    observer.observe(el)
    setContainerHeight(el.clientHeight)
    return () => observer.disconnect()
  }, [])

  const totalCount = items.length
  const totalHeight = totalCount * itemHeight

  // 先算无缓冲区的可视起止索引，再各自加减缓冲区（上下对称，各 bufferSize 项）
  const visibleStart = Math.floor(scrollTop / itemHeight)
  const visibleCount = Math.ceil(containerHeight / itemHeight)
  const visibleEnd = visibleStart + visibleCount

  const startIndex = Math.max(0, visibleStart - bufferSize)
  const endIndex = Math.min(totalCount, visibleEnd + bufferSize)

  // 偏移量
  const offsetY = startIndex * itemHeight

  /**
   * 滚动处理 —— 通过 ref 读取最新值，避免过期闭包。
   * useCallback 依赖为空数组，回调引用永不变化。
   */
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    // ① 取出当前滚动位置（px）
    const st = e.currentTarget.scrollTop
    setScrollTop(st) // 写入 state → 触发 re-render → startIndex/offsetY 重新算

    // ② 从 ref 读最新参数（永不取过期值）
    const ih = itemHeightRef.current // 每项高度
    const bs = bufferSizeRef.current // 缓冲数量
    const ch = containerHeightRef.current // 容器高度
    const tc = totalCountRef.current // 总条数

    // ③ 算区间
    const vs = Math.floor(st / ih) // 此时滚到第几项
    const vc = Math.ceil(ch / ih) // 一屏能显示多少项
    const sIdx = Math.max(0, vs - bs) // 起点 = 可见第一项 - 缓存
    const eIdx = Math.min(tc, vs + vc + bs) // 终点 = 可见最后项 + 缓存
    onScrollRef.current?.(sIdx, eIdx) // 告诉父组件当前区间
  }, [])

  // 按需截取可视项
  const visibleItems = items.slice(startIndex, endIndex)

  return (
    <div
      ref={containerRef}
      className={className}
      onScroll={handleScroll}
      style={{
        height,
        overflow: 'auto',
        position: 'relative',
      }}
    >
      {/* 占位容器 */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {/* 可视区域定位 */}
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            willChange: 'transform',
          }}
        >
          {visibleItems.map((item, i) => {
            const realIndex = startIndex + i
            return (
              <div key={realIndex} style={{ height: itemHeight }}>
                {renderItem(item, realIndex)}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
