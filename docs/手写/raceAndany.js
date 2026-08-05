// Promise.race
//  - 第一个完成的（无论成功失败）
//  - 可能返回成功，也可能返回失败
//  - 就像赛跑，谁先到终点算谁
// Promise.any
//  - 第一个成功的
//  - 忽略所有成功，知道有成功
//  - 全部失败才抛出 AggregateError

//Promise.race
Promise.myRace = function (promises) {
  return new Promise((resolve, reject) => {
    // 遍历所有Promise
    for (const p of promises) {
      // 转换为 Promise 并等待
      Promise.resolve(p).then(
        (value) => resolve(value), // 第一个成功就resolve
        (reason) => reject(reason), // 第一个失败就reject
      )
    }
  })
}

//Promise.any
Promise.myAny = function (promises) {
  return new Promise((resolve, reject) => {
    const errors = []
    let rejectedCount = 0

    // 遍历所有Promise
    for (let i = 0; i < promises.length; i++) {
      Promise.resolve(promises[i]).then(
        (value) => resolve(value),
        (reason) => {
          errors[i] = reason
          rejectedCount++
          // 关键：所有都失败才 reject
          if (rejectedCount === promises.length) {
            reject(new AggregateError(errors, 'All promises were rejected'))
          }
        },
      )
    }
  })
}
