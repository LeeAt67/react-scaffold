// 手写 map
Object.defineProperty(Array.prototype, 'myMap', {
  value: function (callback, thisArg) {
    if (this == null) throw new TypeError('this is null or undefined')
    if (typeof callback !== 'function') throw new TypeError('callback must be a function')

    const O = Object(this)
    const len = O.length >>> 0

    const A = new Array(len)

    for (let k = 0; k < len; k++) {
      if (k in O) {
        A[k] = callback.call(thisArg, O[k], k, O)
      }
    }
    return A
  },
  enumerable: false,
  writable: true,
  configurable: true,
})

// 手写 filter
Object.defineProperty(Array.prototype, 'myFilter', {
  value: function (callback, thisArg) {
    if (this == null) throw new TypeError('this is null or undefined')
    if (typeof callback !== 'function') throw new TypeError('callback must be a function')

    const O = Object(this)
    const len = O.length >>> 0

    const A = []

    for (let k = 0; k < len; k++) {
      if (k in O) {
        const value = O[k]
        if (callback.call(thisArg, value, k, O)) {
          A.push(value)
        }
      }
    }
    return A
  },
  enumerable: false,
  writable: true,
  configurable: true,
})

// 手写 reduce
Object.defineProperty(Array.prototype, 'myReduce', {
  value: function (callback, initialValue) {
    if (this == null) throw new TypeError('this is null or undefined')
    if (typeof callback !== 'function') throw new TypeError('callback must be a function')

    const O = Object(this)
    const len = O.length >>> 0

    if (len === 0 && arguments.length < 2) {
      throw new TypeError('Reduce of empty array with no initial value')
    }

    let k = 0
    let accumulator

    // 如果提供了初始值
    if (arguments.length >= 2) {
      accumulator = initialValue
    } else {
      // 找到第一个存在的元素作为初始值
      let kPresent = false
      while (k < len && !kPresent) {
        kPresent = k in O
        if (kPresent) {
          accumulator = O[k]
        }
        k++
      }
      if (!kPresent) {
        throw new TypeError('Reduce of empty array with no initial value')
      }
    }

    // 从 k 开始遍历
    while (k < len) {
      if (k in O) {
        accumulator = callback(accumulator, O[k], k, O)
      }
      k++
    }

    return accumulator
  },
  enumerable: false,
  writable: true,
  configurable: true,
})
