// 深拷贝
// 当需要复制一个嵌套对象层级很深的对象，同时又不希望副本的修改影响到源对象
// JSON.parse(JSON.stringify(obj)) 虽然简单，但有很多限制：1.忽略undefined、Symbol 2.无法处理函数、正则表达式、无法应对循环引用
// 使用WeakMap记录已拷贝对象，weakmap是弱引用，能被垃圾回收机制进行回收，避免内存泄漏
function deepclone(target, map = new WeakMap()) {
  // 原始类型直接返回
  if (target === null || typeof target !== 'object') {
    return target
  }

  // 检查是否已经拷贝过
  if (map.has(target)) {
    return map.get(target)
  }

  // 根据目标类型，创建初始容器（数组或对象）
  let cloneTarget = Array.isArray(target) ? [] : {}

  // 记录下当前对象及其拷贝
  map.set(target, cloneTarget)

  // 遍历目标对象的属性
  for (const key in target) {
    // 使用hasOwnProperty确保只复制实例自身的属性
    if (Object.prototype.hasOwnProperty.call(target, key)) {
      cloneTarget[key] = deepclone(target[key], map) // 递归时传递 map
    }
  }
  return cloneTarget
}

// 支持更多类型
// 辅助函数
// ```md
// "[object Array]"
//       ↑     ↑
//    索引8   -1（倒数第1个，即 ]）
// "[object Array]".slice(8, -1)  // "Array"

// 不用typeof：typeof无法区分数组，null，，Date，RegExp，Map，都会输出object
// 不用instance ： 跨iframe或realm时会失效
function getType(target) {
  return Object.prototype.toString.call(target).slice(8, -1)
}

function deepclone(target, map = new WeakMap()) {
  const type = getType(target)

  // 循环引用检查
  if (map.has(target)) {
    return map.get(target)
  }

  let cloneTarget
  switch (type) {
    case 'Object':
    case 'Array':
      cloneTarget = type === 'Array' ? [] : {}
      break
    case 'Date':
      return new Date(target)
    case 'RegExp':
      return new RegExp(target.source, target.flags)
    case 'Set':
      cloneTarget = new Set()
      break
    case 'Map':
      cloneTarget = new Map()
      break
    default:
      return target
  }

  // 记录下当前对象及其拷贝
  map.set(target, cloneTarget)

  // 处理 Map
  if (type === 'Map') {
    target.forEach((value, key) => {
      cloneTarget.set(deepclone(key, map), deepclone(value, map))
    })
    return cloneTarget
  }

  // 处理 Set
  if (type === 'Set') {
    target.forEach((value) => {
      cloneTarget.add(deepclone(value, map))
    })
    return cloneTarget
  }

  // 处理Array 和 Object（包括symbol键）
  const allKeys = Object.keys(target).concat(Object.getOwnPropertySymbols(target))

  for (const key of allKeys) {
    cloneTarget[key] = deepclone(target[key], map)
  }

  return cloneTarget
}
