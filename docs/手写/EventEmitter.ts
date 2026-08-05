// 手写一个EventEmitter
// 核心点：
// 一、API设计
//  1. 订阅事件(on)
//  2. 触发事件(emit)
//  3. 取消订阅()
//  4. 只触发一次
// 二、边界处理
//  1. 同一个事件多个监听器
//  2. 参数传递问题
//  3. this指向问题
//  4. 内存泄漏问题

// 步骤
// 一、
// 用Map存储事件Map<eventName,Set<callback>>
// 用Set自动去重，避免重复订阅
// 用Map实现O1查找效率

// 进阶优化点:
// 1. 链式调用：让 of/off 返回this
// 2. 错误处理：用try-catch 包裹回调执行
// 3. 内存优化：当Set为空时删除Map键
class EventEmitter {
  private events: Map<string, Set<Function>>
  constructor() {
    this.events = new Map()
  }
  // 订阅事件
  on(event: string, callback: Function) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set())
    }
    this.events.get(event)!.add(callback)
  }

  // 触发事件
  emit(event: string, ...args: any[]) {
    if (!this.events.has(event)) return
    this.events.get(event)!.forEach((callback) => callback(...args))
  }

  // 取消订阅
  off(event: string, callback?: Function) {
    if (!this.events.has(event)) return

    if (callback) {
      this.events.get(event)!.delete(callback)
    } else {
      this.events.delete(event)
    }
  }

  // 只触发一次
  once(event: string, callback: Function) {
    const wrapper = (...args: any[]) => {
      callback(...args)
      this.off(event, wrapper)
    }
    this.on(event, wrapper)
  }
}
