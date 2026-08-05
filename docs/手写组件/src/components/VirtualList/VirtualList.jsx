import { useRef } from 'react'
const VirtualList = ({ items, itemHeight }) => {
  const containerRef = useRef(null)
  const totalHeight = items.length * itemHeight
  return (
    <div className="container " ref={containerRef} style={{ position: 'relative' }}>
      <div className="holder" style={{ position: 'position', height: totalHeight }}></div>
    </div>
  )
}

export default VirtualList
