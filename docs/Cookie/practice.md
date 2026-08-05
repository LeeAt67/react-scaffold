# Cookie & Storage — 面试追问深挖

> 以下为面试官可能从"简历上写的 Cookie/storage"点深入追问的问题，逐条准备。

---

## 一、Cookie 属性深度追问

### Q1：httpOnly 具体防什么攻击？如果没有它会怎样？

**防 XSS（跨站脚本攻击）**。攻击者通过注入 `<script>` 标签执行 `document.cookie`，如果 cookie 没有 httpOnly 标记，JS 就能读到认证 Token 并发到攻击者服务器。

```
攻击流程（无 httpOnly）：
  用户访问页面 → XSS 注入成功
  → document.cookie 被读取
  → 攻击者拿到 sessionId / token
  → 冒充用户身份

有 httpOnly：
  用户访问页面 → XSS 注入成功
  → document.cookie 拿不到 httpOnly 的 cookie
  → 攻击者无法窃取认证凭据（但可以做其他坏事）
```

> httpOnly **只防窃取，不防 XSS 本身**。XSS 仍然可以在当前页面发请求、改 DOM。

---

### Q2：SameSite 有几种值？分别防什么？

| 值            | 行为                                       | 防什么？                                                  |
| ------------- | ------------------------------------------ | --------------------------------------------------------- |
| `Strict`      | 只有**完全同站**的请求才带 cookie          | 最强防御：从外部链接点进来也不带 cookie（需要重新登录）   |
| `Lax`（默认） | 同站 + 跨站顶级导航（GET a 链接）带 cookie | 平衡：点外部链接进入保留登录态，但 iframe/POST/img 不携带 |
| `None`        | 所有请求都带 cookie                        | 不安全，**必须同时设置 `Secure`**（仅 HTTPS）             |

**防 CSRF（跨站请求伪造）**：攻击者网站 `evil.com` 上发 `POST bank.com/transfer`，如果 SameSite=Strict/Lax，浏览器不携带 bank.com 的 cookie，请求无效。

```
CSRF 攻击（无 SameSite）：
  evil.com → POST bank.com/transfer?to=attacker
  → 浏览器自动携带 bank.com 的认证 cookie
  → 银行以为是用户本人操作 → 转账成功

有 SameSite=Strict/Lax：
  evil.com → POST bank.com/transfer?to=attacker
  → 跨站请求不携带 cookie
  → 银行拒绝（未认证）
```

---

### Q3：SameSite=Strict 有什么副作用？怎么解决？

从搜索引擎点进你的网站 → 用户已登录但跳转后**变成未登录状态**。

**解决方案**：

- 大多数场景用 `SameSite=Lax`（兼容性更好）
- 纯内部管理系统可以 `Strict`
- 配合 Token 兜底：cookie 丢失时页面 JS 检测 → 无痕 refresh

---

### Q4：Secure 属性是干什么的？

**仅 HTTPS 连接才传输这个 cookie**。HTTP 明文请求中不携带。

配合 `httpOnly + Secure + SameSite` 三件套构成生产环境 cookie 最佳实践。

---

### Q5：Cookie 有哪些大小和数量限制？

| 限制                 | 数值                               |
| -------------------- | ---------------------------------- |
| 单个 cookie 大小     | 约 4KB（4096 字节，含 name=value） |
| 单个域名 cookie 数量 | 浏览器不同，通常 50-180 个         |
| 单个请求携带大小     | 不超过 4096 字节 header            |

> 所以大数据（权限列表、多语言包）**绝对不放 cookie**，用 localStorage。

---

## 二、Token 认证深度追问

### Q6：JWT 和传统 Session 的区别，为什么选 JWT？

|          | Session                           | JWT                                  |
| -------- | --------------------------------- | ------------------------------------ |
| 状态存储 | 服务端存 sessionId → 用户映射     | **无状态**，Token 自身携带用户信息   |
| 扩展性   | 多服务器需要共享 session（Redis） | 天然支持分布式，任何服务器都能验证   |
| 注销     | 删服务端 session                  | 无法立即失效（需黑名单或短过期时间） |
| 传输     | cookie（浏览器自动）              | 可 cookie 可 header，跨域友好        |

**demo 项目选 JWT 的原因**：全栈单体应用，JWT 简单无状态，不需要 Redis。

---

### Q7：accessToken + refreshToken 为什么两个？

```
单 Token 方案：
  长期有效 → 泄露后攻击窗口太大
  短期有效 → 用户频繁登录

双 Token 方案：
  accessToken (15min) → 调用 API，即使泄露最大损失 15 分钟
  refreshToken (7d)   → 只用于刷新 accessToken，不参与业务请求
                         → 暴露面小（只调 refresh 接口）
```

**刷新流程**：

```
accessToken 过期 → API 返回 401
  → 前端拦截器自动调 refresh 接口
  → 拿到新的 accessToken + refreshToken
  → 重试原请求
  → 用户完全无感
```

---

### Q8：refreshToken 如果也泄露了怎么办？

1. **refreshToken 使用独立密钥签名**（demo 已实现：`JWT_REFRESH_SECRET` ≠ `JWT_SECRET`），即使 accessToken 密钥泄露也签发不了 refreshToken
2. **refreshToken 每次使用后轮换**（刷新时同时返回新的 refreshToken），旧的立即失效，限制横向移动
3. **设备绑定**：refreshToken 关联 IP/User-Agent，跨设备使用触发告警
4. **服务端维护 token 版本号**：用户改密码 → 版本号 +1 → 所有旧 refreshToken 失效

---

### Q9：Token 放 localStorage 还是 httpOnly Cookie？

|            |   localStorage   |     httpOnly Cookie     |
| ---------- | :--------------: | :---------------------: |
| XSS 防护   |    ❌ JS 可读    |      ✅ JS 不可读       |
| CSRF 防护  |  ✅ 不自动携带   |   ❌ 需 SameSite 配合   |
| 跨域       | ✅ 手动加 Header |       ❌ 同源限制       |
| 实现复杂度 |     ✅ 简单      | 需要服务端 `Set-Cookie` |

**结论**：生产环境优先 httpOnly Cookie + SameSite；开发/跨域场景用 localStorage + Bearer Header。demo 项目当前是开发阶段用 localStorage，文档中规划了生产升级路线。

---

## 三、Storage API 深度追问

### Q10：localStorage 的跨域行为？怎么共享？

localStorage **严格同源**（协议 + 域名 + 端口完全一致）。

```
https://cdn.example.com  ≠  http://cdn.example.com   （协议不同）
cdn.example.com          ≠  staging-cdn.example.com   （子域名不同）
cdn.example.com:8000     ≠  cdn.example.com:3001      （端口不同）
```

**跨子域名共享方案**：不用 localStorage，改用 cookie（设置 `domain=.example.com`）。

**iframe 跨域通信方案**：`postMessage()`。

---

### Q11：localStorage 有容量限制吗？满了怎么办？

| 限制       | 数值                                |
| ---------- | ----------------------------------- |
| 单域名大小 | 通常 5-10MB（各浏览器不同）         |
| 满了       | `setItem()` 抛 `QuotaExceededError` |

**feeds-exp 的防护措施**：

- clear() 只清当前应用前缀的 key，不释放其他应用空间
- 大数据（权限列表）做 JSON.stringify 后检查长度，过大时压缩或分页

---

### Q12：localStorage vs sessionStorage 什么时候用哪个？

|                | localStorage                | sessionStorage                   |
| -------------- | --------------------------- | -------------------------------- |
| 生命周期       | 永久（除非手动删）          | 关闭标签页即销毁                 |
| 多标签页       | 共享                        | 隔离                             |
| 适用场景       | 主题、语言、Token、用户配置 | 临时表单草稿、单次向导、分步提交 |
| feeds-exp 实践 | 语言偏好 + RBAC 权限        | 表单恢复                         |

---

## 四、微前端场景追问

### Q13：同域名多个微前端应用，怎么避免 localStorage key 冲突？

**feeds-exp 的方案**：根据 `window.location.pathname` 添加前缀。

```javascript
const prefix = `${pathname.slice(0, pathname.lastIndexOf('/') + 1)}__`
// /abtest/prod/ → prefix = '/abtest/prod/__'
// /abtest/beta/ → prefix = '/abtest/beta/__'
// 不同路径的应用 key 自动隔离
```

**其他备选方案**：

- `@micro-zoe/micro-app` 等框架自带的沙箱隔离
- 手动命名空间前缀（简单粗暴）
- 用 `sessionStorage` 代替（不跨标签页，天然隔离）

---

### Q14：clear() 怎么做到只清当前应用？

```javascript
clear() {
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key.startsWith(prefix)) keys.push(key)  // 只收集当前应用的
  }
  keys.forEach(k => storage.removeItem(k))     // 逐个删除
}
```

不能用 `storage.clear()`，那会清空整个域名的所有数据（包括其他微前端应用的）。

---

## 五、SSR / 服务端场景追问

### Q15：SSR 场景下为什么不能用 localStorage？

`localStorage` 是**浏览器 API**，Node.js 服务端不存在。

```
SSR 渲染流程：
  服务端渲染 HTML → 返回给浏览器
  → 此时服务端想读"用户语言偏好"
  → localStorage 不存在 → 只能读 cookie 的 lang=zh
```

**解决方案**：SSR 项目把语言/主题放在 cookie 中，服务端 `req.headers.cookie` 解析后直接渲染正确的语言版本。

---

### Q16：Cookie 体积大了有什么后果？

每次 HTTP 请求 **浏览器自动携带同域名下所有 cookie**，即使你请求的是一个 1KB 的图片：

```
请求 /api/avatar.png（1KB 图片）
  → Cookie header 附带 3KB 的 cookie
  → 实际网络开销 = 1KB + 3KB = 4KB
  → 多 300% 的无用开销
```

**feeds-exp 为什么不用 cookie 放权限**：权限列表可能几百 KB，如果放 cookie，每个请求都带，CDN 静态资源请求也带，浪费带宽。

---

## 六、一面高频快问快答

| 问题                                | 一句话回答                                                      |
| ----------------------------------- | --------------------------------------------------------------- |
| Cookie 和 localStorage 本质区别？   | Cookie 自动携带给服务端，localStorage 纯前端 JS 读写            |
| 为什么 Cookie 要 4KB 限制？         | 每次请求都带，大了拖慢所有请求                                  |
| JWT 三个部分是什么？                | Header（算法）、Payload（数据+过期时间）、Signature（签名验证） |
| 怎么让 JWT 立即失效？               | JWT 本身做不到，需要服务端黑名单或 token 版本号                 |
| SameSite 和 CORS 有关系吗？         | 无关。SameSite 管 cookie 携带，CORS 管跨域响应权限              |
| Secure cookie 在 localhost 能用吗？ | 不能，localhost 一般是 HTTP，Secure 只允许 HTTPS                |
| sessionStorage 能在新标签页共享吗？ | 不能，标签页独立。复制标签页可以，因为是同一个会话              |
