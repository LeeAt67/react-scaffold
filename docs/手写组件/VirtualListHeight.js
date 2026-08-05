const VirtualListHeight = ({ items, itemsHeight, bufferSize = 5, onScroll, renderItems }) => {
  const [offsetY, setOffsetY] = useState(0)
  const [startIndex, setStartIndex] = useState(0)
  const [endIndex, setEndIndex] = useState(0)
  const containerRef = useRef(null)
  const totalHeight = items.length * itemsHeight

  return /* 可视区高度 */
  ;<div
    ref={containerRef}
    className="virtualList"
    onScroll={handleScroll}
    style={{ position: 'relative', height: '250px', overflow: 'auto', border: '1px solid #red' }}
  >
    {/* 占位容器，撑开总高度*/}
    <div className="virtualList_placeholder" style={{ height: totalHeight, position: 'relative' }}>
      {/* 可视区内容,使用transform定位 */}
      <div className="virtualList_content" style={{ transform: `translateY(${offsetY}px)` }}>
        {items.map((item, index) => {
          return (
            <div
              key={index}
              className="virtualList_item"
              style={{
                height: itemsHeight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderBottom: '1px solid #ccc',
              }}
            >
              index: {item}
            </div>
          )
        })}
      </div>
    </div>
  </div>
}
export default VirtualListHeight
