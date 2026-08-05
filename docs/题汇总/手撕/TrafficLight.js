// 实现一个红绿灯转换函数，初始为红灯，1s 后由红灯转黄灯，2s 后由黄灯转绿灯，3s 后由绿灯转红灯，循环亮灯。
async function timer(color, delay, nextColor) {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`当前${color}色，${delay}s后${nextColor}变亮`)
      resolve()
    }, delay)
  })
}
async function light(isOff) {
  if (isOff) return
  await timer('红', 1000, '绿')
  await timer('绿', 1000, '蓝')
  await timer('蓝', 1000, '黄')
  await light()
}
const isOff = false
function turnOff(isOff) {
  isOff = true
}
light(isOff)
