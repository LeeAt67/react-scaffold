// 实现一个并发控制调度器
// 核心思路：
// 1. 维护一个执行池: 用数组记录正在执行的任务，控制数量不超过上限
// 2. 设计等待队列：超出并发数的任务进入队列，等待空位
// 3. 任务完成时自动调度：每完成一个任务，立即从队列取出下一个执行

class Scheduler {
  constructor(max) {
    this.max = max
    this.running = []
    this.queue = []
  }

  add(task) {
    return new Promise((resolve) => {
      this.queue.push({ task, resolve })
      this.run()
    })
  }

  run() {
    while (this.running.length < this.max && this.queue.length) {
      const { task, resolve } = this.queue.shift()

      const promise = task().then((result) => {
        resolve(result)
        return result
      })

      this.running.push(promise)

      // 任务完成时在finally中自动触发下一个任务
      promise.finally(() => {
        this.running.splice(this.running.indexOf(promise), 1)
        this.run() // 递归调度下一个任务
      })
    }
  }
}

class Scheduler {
  constructor(max) {
    this.max = max
    this.running = []
    this.queue = []
  }
  add(task) {
    return new Promise((resolve) => {
      this.queue.push({ task, resolve })
      this.run()
    })
  }

  run() {
    while (this.queue.length && this.running.length < max) {
      const { task, resolve } = this.queue.shift()

      const promise = task.then((result) => {
        resolve(result)
        return result
      })

      this.running.push(promise)

      promise.finally(() => {
        this.running.splice(this.running.indexOf(promise, 1))
        this.run()
      })
    }
  }
}
