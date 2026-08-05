// reduce递归实现
function _flat(arr, depth = 1) {
  if (!Array.isArray(arr) || depth < 0) {
    return arr
  }

  return arr.reduce((acc, cur) => {
    if (Array.isArray(cur) && depth > 0) {
      // 如果当前元素是数组，并且还有深度可以展开
      // 则递归调用_flat，并将深度 - 1
      return acc.concat(_flat(cur, depth - 1))
    } else {
      // 如果当前元素不是数组，直接添加到累加器
      return acc.concat(acc)
    }
  }, [])
}

// 挂载到原型链
// Object.defineProperty(对象, '属性名', {
//  value: 属性值,
//  writable: 是否可修改,
//  enumerable: 是否可枚举（for...in、Object.keys 能否看到）,
//  configurable: 是否可删除/重新配置
//});
// Array.prototype 会污染全局的原型，甚至会覆盖掉别人的实现，为了避免覆盖原生方法，使用不同的名称
Object.defineProperty(Array.prototype, 'myFlat', {
  value: function (depth = 1) {
    function _flat(arr, depth = 1) {
      if (!Array.isArray(arr) || depth < 0) {
        return arr
      }

      return arr.reduce((acc, cur) => {
        if (Array.isArray(cur) && depth > 0) {
          return acc.concat(_flat(cur, depth - 1))
        } else {
          return acc.concat(cur)
        }
      }, [])
    }
    return _flat(this, depth)
  },
  enumerable: false, // 设置为不可枚举，符合原生行为
  configurable: true,
  writable: true,
})
