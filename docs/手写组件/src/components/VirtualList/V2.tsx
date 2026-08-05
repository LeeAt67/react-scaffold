import React, { useState, useRef, useEffect, useCallback, type ReactNode } from 'react'

/**
 * V2 版本 — 泛型解耦，数据与渲染分离
 *
 * 改进：
 * - items: T[] 泛型数据源
 * - renderItem 渲染回调，完全由调用方控制 UI
 * - height / className 容器可定制
 * - ResizeObserver 动态跟踪容器高度
 * - 单一 scrollTop state 派生所有区间
 * - ref 模式避免 useCallback 过期闭包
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
   * @param item - 当前数据项
   * @param index - 在 items 中的下标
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
 * <VirtualListV2
 *   items={dataArray}
 *   itemHeight={48}
 *   renderItem={(item, idx) => <MyRow data={item} />}
 * />
 * ```
 */
export const VirtualListV2 = <T,>({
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

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const st = e.currentTarget.scrollTop
    setScrollTop(st)

    // 通过 ref 读取最新值，无过期闭包风险
    const ih = itemHeightRef.current
    const bs = bufferSizeRef.current
    const ch = containerHeightRef.current
    const tc = totalCountRef.current

    const vs = Math.floor(st / ih)
    const vc = Math.ceil(ch / ih)
    const sIdx = Math.max(0, vs - bs)
    const eIdx = Math.min(tc, vs + vc + bs)
    onScrollRef.current?.(sIdx, eIdx)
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
