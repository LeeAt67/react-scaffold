// 实现一个LRU缓存，LRU，最近最少使用缓存策略
// 核心思想：当缓存容量已满时，优先淘汰最久未使用的数据
// 应用场景：
// 1. 浏览器缓存管理
// 2. 操作系统页面置换算法
// 3. Redis 内存淘汰策略
// 4. 数据库查询缓存
// 时间复杂度要求：
// get(key)：O(1)
// put(key,value)：O(1)

// Map无法维护顺序
// 双向链表查找复杂度为On
// 使用Map存储key -> 链表节点的映射，实现O1的查找，使用双向链表维护访问顺序，实现O1的移动和删除
//工作流程： D:\practice\LRU.png

// 常见变体与扩展
// 1.LFU缓存：淘汰访问频率最低的数据，需要额外维护访问计数（实现使用两个哈希表和一个双向链表）
// 2.支持过期时间的LRU：给每个节点添加expireTime字段，定期清理过期数据

// 步骤
// 1. 双向链表节点设计

class ListNode {
  key: number // 需要key的原因： 删除尾部节点时，从Map中同步删除对应的键值对
  value: number
  prev: ListNode | null
  next: ListNode | null

  constructor(key: number = 0, value: number = 0) {
    this.key = key
    this.value = value
    this.prev = null
    this.next = null
  }
}

// 2.LRU 缓存类的基本结构
class LRUCache {
  private capacity: number
  private cache: Map<number, ListNode>
  private head: ListNode
  private tail: ListNode

  constructor(capacity: number) {
    this.capacity = capacity
    this.cache = new Map()

    // 使用虚拟头尾节点简化边界处理
    // 虚拟节点的作用：避免处理头尾节点为空的边界情况，简化插入和删除逻辑
    this.head = new ListNode()
    this.tail = new ListNode()
    this.head.next = this.tail
    this.tail.prev = this.head
  }

  // 3. 链表基础操作 - 移除节点
  private removeNode(node: ListNode): void {
    const prevNode = node.prev!
    const nextNode = node.next!

    prevNode.next = nextNode
    nextNode.prev = prevNode
  }

  // 4. 链表基础操作 - 添加到头部
  private addToHead(node: ListNode): void {
    node.prev = this.head
    node.next = this.head.next

    this.head.next!.prev = node
    this.head.next = node
  }

  // 5. 链表基础操作 - 移动到头部
  private moveToHead(node: ListNode): void {
    this.removeNode(node)
    this.addToHead(node)
  }

  // 6. 链表基础操作 - 移除尾部节点
  // 当缓存满的时候，需要插入新数据时，淘汰最久未使用的数据
  // 注意：返回被删除的节点、以便从Map中删除对应的key
  private removeTail(): ListNode {
    const node = this.tail.prev!
    this.removeNode(node)
    return node
  }

  get(key: number): number {
    // 步骤一：检查key是否存在
    if (!this.cache.has(key)) {
      return -1 // 不存在返回 -1
    }
    // 步骤2：获取节点并移动到头部
    const node = this.cache.get(key)!
    this.moveToHead(node)

    //步骤3：返回值
    return node.value
  }

  put(key: number, value: number): void {
    // 情况1：key已存在，，更新值并移动到头部
    if (this.cache.has(key)) {
      const node = this.cache.get(key)!
      node.value = value
      this.moveToHead(node)
      return
    }

    // 情况2：key 不存在，需要新增节点
    const newNode = new ListNode(key, value)
    this.cache.set(key, newNode)
    this.addToHead(newNode)

    // 检查容量是否超限
    if (this.cache.size > this.capacity) {
      const removed = this.removeTail()
      this.cache.delete(removed.key)
    }
  }
}
