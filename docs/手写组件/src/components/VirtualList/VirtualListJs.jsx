import { useRef, useState, useCallback, useEffect } from 'react'

const VirtualListJs = ({ items, height, itemHeight, renderItem, onScroll, bufferSize = 3 }) => {
  const containerRef = useRef(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [containerHeight, setContainerHeight] = useState(0)

  // 挂载后读取容器实际像素高度（height prop 是 CSS 字符串如 '400px'，不能直接做数学运算）
  useEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight)
    }
  }, [height])

  // 计算总高度
  const totalHeight = items.length * itemHeight

  // 计算可见区域的起始和结束索引（用 containerHeight 数值，不用 height 字符串）
  const startIndex = Math.floor(scrollTop / itemHeight)
  const endIndex = Math.min(startIndex + Math.ceil(containerHeight / itemHeight), items.length - 1)

  // 考虑缓冲区的实际渲染范围
  const visibleStartIndex = Math.max(0, startIndex - bufferSize)
  const visibleEndIndex = Math.min(items.length - 1, endIndex + bufferSize)

  // 可见项目数组
  const visibleItems = []
  for (let i = visibleStartIndex; i <= visibleEndIndex; i++) {
    visibleItems.push({ index: i, data: items[i] })
  }

  // 滚动事件处理（不能用 onScroll 命名，会遮蔽外部 prop）
  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const st = containerRef.current.scrollTop
      setScrollTop(st)

      // 通知外部
      const sIdx = Math.max(0, Math.floor(st / itemHeight) - bufferSize)
      const eIdx = Math.min(
        items.length - 1,
        Math.ceil((st + containerHeight) / itemHeight) + bufferSize,
      )
      onScroll?.(sIdx, eIdx)
    }
  }, [itemHeight, bufferSize, containerHeight, items.length, onScroll])

  // 可见区域的偏移量
  const offsetY = visibleStartIndex * itemHeight

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{
        height,
        overflowY: 'auto',
        position: 'relative',
        // 性能优化：提示浏览器该元素会变换
        // willChange: "transform",
      }}
    >
      {/* 总容器，撑开滚动条 */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {/* 可见项目容器 */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {/* 渲染可见项目 */}
          {visibleItems.map(({ index, data: item }) => (
            <div
              key={index}
              style={{
                height: itemHeight,
                overflow: 'hidden',
              }}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export { VirtualListJs }
export default VirtualListJs
