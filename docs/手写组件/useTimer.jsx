import { useState, useRef, useCallback, useEffect } from 'react'

const useTimer = (initialTime = 0) => {
  const [remaining, setRemaining] = useState(initialTime)
  const timerRef = useRef(null)
  const initRef = useRef(initialTime)

  const start = useCallback(() => {
    if (timerRef.current || remaining <= 0) return
    timerRef.current = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1000
        if (next <= 0) {
          clearInterval(timerRef.current)
          timerRef.current = null
          return 0
        }
        return next
      })
    }, 1000)
  }, [remaining])

  const end = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setRemaining(initRef.current)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  return { time: remaining, start, end }
}

export default useTimer
