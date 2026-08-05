- Cookie
  - cookie是服务器通过`set-cookie`下发的、浏览器存在本地，后续同域名请求自动携带的小型文本数据（大约4KB）
  - 用途
    - 身份识别（最核心）
      用来区分不同访问用户/设备（怎么下发？每次都下发吗？还是根据MAC地址来？） A：第一次干净访问才生成唯一字符串下发，正常情况下不会反复下发，http环境安全绝对拿不到MAC地址
      - 所以可以用来反爬虫
    - 状态保存（弥补HTTP无状态特性）
      HTTP协议本身无记忆，Cokkie用来记住上一次操作（记住语言选择、深色模式、是否弹窗、购物车临时商品，这些不是放在LocalStorage的吗？）
      A: cookie是每次接口请求浏览器自动会把cookie放在请求头带给服务端的，localStorage仅前端JS可以读写，永远不会上传给后端。
      - 1）语言选择/深色模式下，放cookie的场景比如：需求：后端页面渲染时就要生效（SSR服务端渲染），访问网站首页，后端直接根据cookie`lang=zh`，直接返回中文页面，不用先输出英文再由前端JS切换，放localstorage的场景就是纯前端SPA项目，页面由JS渲染，页面加载完后JS读取本地存储，切换主题，不再需要后端参与
      - 2）是否弹窗（同意隐私协议、活动弹窗）：大多数放localStorage，只前端判断，不传给后端，少数网站放在cookie中为了SSR首次页面就阻止弹窗。
    - 行为统计与数据分析
      记录访问事件、首次进入时间、访问轨迹
    - 业务标记、路由与兼容控制
      存放临时开关、环境标识，服务端根据Cookie执行不同逻辑（）

- 项目实践

  **一、AB 实验平台** ：

  ```
  核心设计：带路径前缀的 localStorage/SessionStorage 封装
  ```

  ```javascript
  // storage.js — 防止同域名下多个微前端应用 key 冲突
  const pathname = window.location.pathname.replaceAll(/\/+/g, '/')
  const prefix = `${pathname.slice(0, pathname.lastIndexOf('/') + 1)}__`

  const makeStorage = (storage) => ({
    getItem(key) {
      return storage.getItem(prefix + key)
    },
    setItem(key, value) {
      storage.setItem(prefix + key, value)
    },
    removeItem(key) {
      storage.removeItem(prefix + key)
    },
    clear() {
      /* 只清当前应用前缀的 key */
    },
  })

  export const LocalStorage = makeStorage(localStorage)
  export const SessionStorage = makeStorage(sessionStorage)
  ```

  | 存储内容                    | 位置             | 用途                             |
  | --------------------------- | ---------------- | -------------------------------- |
  | 用户语言偏好 (`locale`)     | `LocalStorage`   | 中英切换，antd + react-intl 联动 |
  | RBAC 权限列表 (`authority`) | `LocalStorage`   | 前端路由守卫 + 按钮权限 v-if     |
  | 临时表单草稿                | `SessionStorage` | 刷新页面恢复未提交的表单         |

  为什么不用 Cookie：feeds-exp 是 SPA，不需要 SSR 首屏拿到语言/主题，前端 JS 渲染时读 localStorage 即可。

  ***

  **二、visualai-dev（可视化 AI 开发平台）**：

  | 存储内容              | Key                          | 位置           | 为什么放这里                                                                 |
  | --------------------- | ---------------------------- | -------------- | ---------------------------------------------------------------------------- |
  | GitLab Token          | `visualai_gitlab_token`      | `localStorage` | 前端直接调 GitLab API，JWT 不适合暴露给第三方                                |
  | Figma Token           | `visualai_figma_token`       | `localStorage` | 同上，第三方 API 调用                                                        |
  | 主题模式 (dark/light) | `visualai_theme`             | `localStorage` | SPA 纯前端切换，`document.documentElement.dataset.theme = mode` + MobX store |
  | 用户名                | `visualai_username`          | `localStorage` | 页面刷新后恢复用户身份显示                                                   |
  | 已提交仓库列表        | `visualai_committed_repos_*` | `localStorage` | 持久化用户操作历史，跨页面共享                                               |

  主题 store 的初始化逻辑 (`themeStore.ts`)：

  ```typescript
  function readInitial(): ThemeMode {
    const saved = localStorage.getItem('visualai_theme')
    if (saved === 'light' || saved === 'dark') return saved
    // 无存储 → 跟随系统偏好
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
    return 'light'
  }
  ```

  降级链：localStorage → 系统偏好 → `light` 兜底，三层保证。

  ***

  **三、demo（全栈聊天应用）**：

  | 存储内容                   | 位置                                        | 选型理由                                                 |
  | -------------------------- | ------------------------------------------- | -------------------------------------------------------- |
  | `accessToken` (JWT, 15min) | `localStorage`                              | SPA，每次请求手动加到 `Authorization: Bearer` 头         |
  | `refreshToken` (JWT, 7d)   | `localStorage`                              | 静默刷新 accessToken，用户无感                           |
  | 当前活跃会话 ID            | `localStorage` (`chat-active-conversation`) | 刷新后恢复到上次对话                                     |
  | 语言偏好                   | `localStorage` (`yes:i18n:locale`)          | i18next 持久化                                           |
  | 输入框草稿                 | `localStorage` (`DRAFT_KEY`)                | **灾备**：发送途中 401 → 清空登录态 → 重新登录后恢复草稿 |

  为什么 Token 没放 httpOnly Cookie？

  > 当前是开发阶段 SPA 单体应用，为了简单选了 localStorage + 手动 `Bearer` 头。
  > **生产环境应该升级**：accessToken → `httpOnly` Cookie（防 XSS 窃取），refreshToken → `httpOnly + Secure + SameSite=Strict` Cookie（仅同站请求携带）。这样即使被 XSS 注入，JS 也读不到 token。

  ```mermaid
  flowchart LR
      subgraph "当前(开发阶段)"
          LS["localStorage<br/>accessToken<br/>refreshToken"]
          LS -->|"JS 读取<br/>手动加 Authorization 头"| API["后端 API"]
      end

      subgraph "生产升级方案"
          HC["httpOnly Cookie<br/>accessToken"]
          RC["httpOnly + Secure + SameSite<br/>refreshToken"]
          HC -->|"浏览器自动携带"| API2["后端 API"]
          RC -->|"仅 refresh 接口"| API2
      end
  ```

  ***

  **四、Cookie vs localStorage vs sessionStorage — 项目选型总结**

  | 场景                   | 用什么                       | 项目实例                      |
  | ---------------------- | ---------------------------- | ----------------------------- |
  | 前后端同域认证 Token   | **httpOnly Cookie**（生产）  | demo 待升级                   |
  | SPA 临时 Token         | **localStorage**（开发便利） | demo 当前方案                 |
  | 纯前端主题/语言/配置   | **localStorage**             | visualai-dev、feeds-exp       |
  | 单标签页临时状态       | **sessionStorage**           | feeds-exp 表单草稿            |
  | 服务端需要读取的标识   | **Cookie**                   | 反爬虫、AB 分组（服务端分流） |
  | SSR 首次渲染需要的状态 | **Cookie**                   | 语言/主题首屏直出             |
