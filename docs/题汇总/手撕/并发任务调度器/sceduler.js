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

const scheduler = new Scheduler()

scheduler.add(
  setTimeout(() => {
    console.log('Task 1 completed')
  }, 10000),
)
scheduler.add(
  setTimeout(() => {
    console.log('Task 2 completed')
  }, 5000),
)
scheduler.add(
  setTimeout(() => {
    console.log('Task 3 completed')
  }, 3000),
)
scheduler.add(
  setTimeout(() => {
    console.log('Task 4 completed')
  }, 4000),
)
scheduler.add(
  setTimeout(() => {
    console.log('Task 5 completed')
  }, 5000),
)
