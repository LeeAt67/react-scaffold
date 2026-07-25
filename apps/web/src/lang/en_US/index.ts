import common from './common.json'
import auth from './auth.json'
import chat from './chat.json'
import login from './login.json'
import register from './register.json'
import voice from './voice.json'
import file from './file.json'
import layout from './layout.json'
import settings from './settings.json'

/** 英文扁平翻译资源：对象展开合并为一个平面对象 */
const EN_US = {
  ...common,
  ...auth,
  ...chat,
  ...login,
  ...register,
  ...voice,
  ...file,
  ...layout,
  ...settings,
}

export default EN_US
