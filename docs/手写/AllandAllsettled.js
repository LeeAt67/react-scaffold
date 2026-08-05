// 实现Promise.all 和 Promise.allSettled
// Promise.all
//    - 并发控制：多个Promise同时执行，但结果要按原始顺序返回
// Promise.allSettled
//    - 完成时机：必须等所有Promise都完成才能resolve最终结果，返回格式{status,value/reason}

// Promise.all
Promise.myAll = function (promises) {
  return new Promise((resolve, reject) => {
    const results = []
    let completedCount = 0

    // 处理边界情况：空数组
    if (promises.length === 0) {
      resolve([])
    }

    promises.forEach((promise, index) => {
      // 用Promise.resolve() 包裹 promise 来兼容不是promise的值
      Promise.resolve(promise).then(
        (value) => {
          results[index] = value // 用索引，不用push来维护原始顺序
          completedCount++
          if (completedCount === promises.length) {
            resolve(results)
          }
        },
        (reason) => reject(reason), // 任何一个失败就reject
      )
    })
  })
}

// Promise.allSettled
Promise.myAllSettled = function (promises) {
  return new Promise((resolve) => {
    const results = [] // 结果格式：{status,value/reason}
    let completedCount = 0

    promises.forEach((promise, index) => {
      Promise.resolve(promise).then(
        (value) => {
          // 成功回调
          results[index] = {
            status: 'fulfilled',
            value,
          }
          completedCount++
          if (completedCount === promises.length) resolve(results)
        },

        (reason) => {
          // 失败回调
          results[index] = {
            status: 'rejected',
            reason,
          }
          completedCount++
          if (completedCount === promises.length) resolve(results)
        },
      )
    })
  })
}
