// 步骤：
// 一、重试时机：
// 1. 网络错误
// 2. 5xx 服务器错误，重试
// 3. 429 限流，重试
// 二、实现递增延迟策略(指数退避)，减轻服务器压力
async function fetchWithRetry(url, options = {}, maxRetries = 3) {
  for (let i = 0; i <= maxRetries; i++) {
    try {
      const response = await fetch(url, options)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      if (i === maxRetries || !shouldRetry(error)) throw error

      // 递增延迟
      const delay = Math.pow(2, 1) * 1000
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
}
// 三、加入随机抖动:避免多个客户端大量请求同时重试
function getRetryDelay(attempt, baseDelay = 1000) {
  // 递增延迟
  const exponentialDelay = Math.pow(2, attempt) * baseDelay

  // 加入随机抖动（例如 +- 30%）
  const jitter = exponentialDelay * 0.6 * (Math.random() - 0.5)

  return exponentialDelay + jitter
}

// 完整实现
async function request(url, options = {}, config = { maxRetries: 3, baseDelay: 1000 }) {
  const { maxRetries, baseDelay } = config
  for (let i = 0; i <= maxRetries; i++) {
    try {
      const res = await fetch(url, options)
      if (!res.ok) throw new Error(`HTTP ${response.status}`)
      return res
    } catch (error) {
      const isLastAttempt = i === maxRetries
      if (isLastAttempt || !shouldRetry(error)) throw error

      // 递增延迟
      const delay = getRetryDelay(i, baseDelay)
      // 假设 sleep 是一个Promise版的setTimeout
      await sleep(delay)
    }
  }
}
