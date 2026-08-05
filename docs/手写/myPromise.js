// 手写一个符合 A+ 规范的 Promise
// 难点：
// 1. 规范：
//    - A+ 规范
//    - 边界情况
// 2. 状态管理：
//    - pending、fulfilled、rejected 三态
//    - 状态只能单向，不可逆
// 3. 异步处理：
//    - then 必须异步执行
//       - queueMicrotask是专门用来调度微任务的API
//       - queueMicrotask(() => onFulfilled(this.value))
//    - 要用微任务队列
// 4. 链式调用
//    - 每个then返回新的Promise
//    - 值穿透要处理好
//
// 分四步
// 1. 搭建基础结构：定义pending/fulfilled/rejected 三个状态，和两个回调函数队列onFulfilledCallbacks,onRejectedCallbacks
// 2. 实现状态变更：实现resolve和reject方法，确保状态只能从pending单向流转，并在状态变更后，执行所有缓存的回调
// 3. 实现核心then方法： then方法必须返回一个新的Promise。根据当前的状态，选择的是异步执行回调（使用微任务queueMicrotask），还是将回调存入队列。同时处理好值穿透
// 4. 实现Promise解析过程：编写resolvePromise函数，严格按照A+规范，分类处理then回调返回的各种值，包括循环引用、Promise、thenable对象和普通值。
class MyPromise {
  constructor(executor) {
    this.state = 'pending' // 初始状态
    this.value = undefined // 成功值
    this.reason = undefined // 失败原因
    this.onFulfilledCallbacks = [] // 成功回调队列
    this.onRejectedCallbacks = [] // 失败回调队列

    const resolve = (value) => {
      if (this.state === 'pending') {
        this.state = 'fulfilled'
        this.value = value
        // 执行所有成功的回调
        this.onFulfilledCallbacks.forEach((fn) => fn())
      }
    }

    const reject = (reason) => {
      if (this.state === 'pending') {
        this.state = 'rejected'
        this.reason = reason
        // 执行所有失败的回调
        this.onRejectedCallbacks.forEach((fn) => fn())
      }
    }

    // executor是立即执行的
    try {
      executor(resolve, reject)
    } catch (error) {
      reject(error)
    }
  }

  // then 方法
  then(onFulfilled, onRejected) {
    // 1. 参数校验和值穿透
    onFulfilled = typeof onFulfilled === 'function' ? onFulfilled : (v) => v
    onRejected =
      typeof onRejected === 'function'
        ? onRejected
        : (e) => {
            throw e
          }

    // 2. 返回新 Promise 实现链式调用
    const promise2 = new MyPromise((resolve, reject) => {
      // 处理 fulfilled 状态
      if (this.state === 'fulfilled') {
        // 3. 使用微任务执行回调
        queueMicrotask(() => {
          try {
            const x = onFulfilled(this.value)
            // 4. 处理回调的返回值
            resolvePromise(promise2, x, resolve, reject)
          } catch (e) {
            reject(e)
          }
        })
      }

      // 处理 rejected 状态
      if (this.state === 'rejected') {
        queueMicrotask(() => {
          try {
            const x = onRejected(this.reason)
            resolvePromise(promise2, x, resolve, reject)
          } catch (e) {
            reject(e)
          }
        })
      }

      // 处理 pending 状态
      if (this.state === 'pending') {
        this.onFulfilledCallbacks.push(() => {
          queueMicrotask(() => {
            try {
              const x = onFulfilled(this.value)
              resolvePromise(promise2, x, resolve, reject)
            } catch (error) {
              reject(error)
            }
          })
        })

        this.onRejectedCallbacks.push(() => {
          queueMicrotask(() => {
            try {
              const x = onRejected(this.reason)
              resolvePromise(promise2, x, resolve, reject)
            } catch (error) {
              reject(error)
            }
          })
        })
      }
    })

    // 返回新的 Promise
    return promise2
  }
}

function resolvePromise(promise2, x, resolve, reject) {
  // 1. 解决循环引用问题，抛出TypeError
  if (promise2 === x) {
    return reject(new TypeError('Chaining cycle detected for promise'))
  }

  // 2. 检查 x 是否是 Promise 实例
  if (x instanceof MyPromise) {
    x.then((y) => {
      resolvePromise(promise2, y, resolve, reject)
    }, reject)
  }
  // 3. 处理thenable 对象
  else if (x !== null && (typeof x === 'object' || typeof x === 'function')) {
    let called = false // 防止重复调用
    try {
      const then = x.then
      if (typeof then === 'function') {
        then.call(
          x,
          (y) => {
            // 成功回调
            if (called) return
            called = true
            resolvePromise(promise2, y, resolve, reject)
          },
          (r) => {
            // 失败回调
            if (called) return
            called = true
            reject(r)
          },
        )
      } else {
        // x.then 不是函数，x就是一个普通对象
        if (called) return
        called = true
        resolve(x)
      }
    } catch (error) {
      if (called) return
      called = true
      reject(error)
    }
  }
  // 4. 处理普通值（数字、字符串、布尔等）
  else {
    resolve(x)
  }
}
