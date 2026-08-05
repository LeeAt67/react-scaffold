// 定时器版本
const myThrottle = (fn, delay) => {
  let timer = null
  return function (...args) {
    const _this = this
    if (!timer) {
      timer = setTimeout(() => {
        // 需要延迟delay后才执行
        fn.apply(_this, args) // 可以不需要，因为为箭头函数，能直接继承外层的this
        timer = null
      }, delay)
    }
  }
}

// 时间戳版 -- 能第一次立即执行版本
const myThrottle2 = (fn, delay) => {
  let lastTime = 0
  return function (...args) {
    const now = Date.now()
    if (now - lastTime >= delay) {
      lastTime = now
      fn.apply(this, args)
    }
  }
}
