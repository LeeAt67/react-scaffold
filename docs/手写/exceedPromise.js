// 给Promise增加超时功能
// 情景：Promise本身没有超时机制，迟迟等待没有响应

// 核心难点：
// 1. Promise一旦创建就无法取消：即使超时了，原请求还在跑
// 2. 竞态条件处理：超时和正常完成都可能同时发生
// 3. 错误信息的清晰度：用户需要知道是超时还是其他错误

// 步骤：
// 1. 创建一个超时Promise
function timeoutPromise(ms) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`操作超时: ${ms}ms`)))
  })
}
// 2. 用Promise.race竞速
function withTimeout(promise, ms) {
  return Promise.race([promise, timeoutPromise(ms)])
}

// 3. 真实场景
// 给fetch 加上 5 秒超时
const fetchWithTimeout = withTimeout(fetch('https://api.example.com/data'), 5000)
fetchWithTimeout
  .then((res = res.json()))
  .then((data) => {
    console.log(data)
  })
  .catch((err) => {
    if (err.message.includes('超时')) {
      console.log('请求超时，请稍后重试')
    }
  })

// 4. 进阶：支持AbortController
function withTimeout(promise, ms, signal) {
  const timeoutPromise = new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error(`超时${ms}ms`)), ms)

    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new Error('操作已取消'))
    })
  })

  return Promise.race([promise, timeoutPromise])
}

// 使用示例
// 创建AbortController
const controller = new AbortController()
// 模拟网络请求
const fetchTask = fetch('https://api.example.com/data', {
  signal: controller.abort, // 传递 signal
})
// 设置5秒超时
withTimeout(fetchTask, 5000, controller.abort)
  .then((res) => res.json())
  .then((data) => console.log(data))
  .catch((e) => {
    if (e.message.includes('超时')) {
      console.log('超时')
    } else if (e.message.includes('取消')) {
      console.log('取消')
    } else {
      console.log('其他错误')
    }
  })
// 用户点击取消按钮时
document.getElementById('cancelBtn').onClick = () => {
  controller.abort() // 同时取消fetch 和 超时定时器
}
