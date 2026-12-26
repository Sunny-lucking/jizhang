# 小账本 · 记账 Web 应用设计文档

> 版本 v0.4（2026-12-25）· 状态：待确认 · 工作目录 `D:\study\记账app`
> v0.4 变更：**去掉「热门」排序**。广场只保留按 `public_at` 倒序的一条时间流，取消「最新 / 热门」切换与热度排序（点赞 + 回应 × 2）、`offset` 分页与 50 条上限；`/feed` 只支持游标分页，单条动态的赞 / 回应数只影响它自己卡片上的计数，不参与排序。数据模型不变。
> v0.3 变更：**取消排行榜**（不做任何名次与金额攀比），首页广场只保留中性的「今日 N 笔公开记录」提示；底部导航改为 3 Tab + 凸起「＋」；移除 `bk_user_settings` 表与 `/me/settings` 接口（共 7 张 `bk_*` 表）；「我的」页的隐私设置改为只读的隐私说明。线框图见 `docs/wireframes.html`。
> v0.2 变更：首页改为全站公开的「记账动态」广场；记一笔新增「公开到广场」选项（可隐藏金额）；新增点赞 / 快捷回应 / 举报。

## 1. 定位与目标

**一句话**：一个手机优先的个人记账 Web 应用——打开能看到大家的记账动态，随手记下自己的每一笔；登录直接复用培歌行（lvyouxianmu）统一 SSO，数据按账号云端同步。

**目标用户**：需要随手记录日常收支、想知道钱花在哪的个人用户（主要是培歌行体系内已登录用户）。轻社交只来自**可选的公开动态**：看别人记了什么、点个赞或回应一下，不设任何排名。

**v1 范围（已确认）**

- **首页 · 广场**：全站公开的记账动态流（按公开时间倒序）+ 今日公开记录数，游客可浏览，登录后可点赞、快捷回应、举报
- 记一笔：支出 / 收入、分类、账户、日期、备注、图片（可选，最多 1 张，≤ 20MB，JPG/PNG/WebP/GIF）、可选「公开到广场」（可隐藏金额）
- 账本：明细（按月、按日分组、编辑删除）、统计图表（月度 / 年度 KPI、趋势柱状图、分类环形占比）、预算（总预算 + 分类预算、预警与超支）
- 搜索与筛选：关键词、类型、分类、账户、金额区间、日期范围
- 账户管理、分类管理、我的（含隐私说明：公开按条设置、不做排行榜）
- 举报与简易管理页（口令进入，下架 / 忽略）
- 全响应式，手机优先（375px 起），桌面端可用

**明确不做（v1）**：排行榜 / 任何名次比较、多账本 / 家庭共享、账户间转账、多币种、账单导入导出 CSV、周期自动记账、附件拍照、评论、关注 / 粉丝、暗色模式、PWA。见 §13。

## 2. 设计原则

1. **首页有内容，记账要最快**：游客打开首页就能刷到真实动态；登录用户从任意页打开「＋」→ 输金额 → 点分类 → 保存，两步点击加一次输入即可完成。
2. **公开是选择，不是默认**：每条记录默认私密，公开必须手动打开；隐藏金额时由服务端直接不返回金额，而不是前端遮挡。
3. **不做排名，不做攀比**：不设排行榜、不做「谁花得多 / 谁记得勤」的名次，也不展示他人汇总金额。社交只体现在可选的公开动态与轻量互动；首页只用一个中性的聚合数字（「今天已有 N 笔公开记录」）传达「不是只有你在记」，这个数字不指向任何具体的人。
4. **手机优先，桌面增强**：手机底部 3 Tab + 凸起「＋」；≥960px 切左侧导航 + 多列内容。
5. **金额绝不出错**：金额一律整数「分」；时区固定 `Asia/Shanghai`；服务端全量校验兜底。
6. **视觉克制**：沿用培歌行珊瑚红品牌；按国内习惯**支出绿色、收入红色**（红色与品牌珊瑚红区分），超支红色，品牌色只用于主操作与选中态。

## 3. 技术架构

### 3.1 选型

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Vue 3.5 + Vite 6 + TypeScript 5.7 + Pinia + Vue Router 4 | 与 fitness 等兄弟项目一致；手写设计系统，不引 UI 库 |
| 图表 | 自研 SVG 组件（`DonutChart`、`BarChart`） | 只有环形图与柱状图两种，手写约 200 行 |
| 图标 | 分类 emoji + 少量内联 SVG | 分类图标即 emoji 字符串落库，零依赖 |
| 后端 | Node 18+ / Express 4（ESM）+ mysql2 + dotenv | 端口 `8793` |
| 登录 | `@peigexing/auth-kit`（`D:\study\shared-auth`） | 共享 `p_session` Cookie + 主站内网验票，不自建账号体系 |
| 数据库 | MySQL，共用主站 `peigexing` 库 | 只建 `bk_*` 前缀的 7 张表；动态展示用的昵称、头像**只读 JOIN 主站 `users` 表**（`u.name / u.avatar / u.avatar_color`，与 fitness 相同），不冗余存储 |
| 部署 | 同域子路径 `https://<主站域名>/jz/` | Express 托管 `web/dist`，Nginx 整段反代 `/jz/` → `127.0.0.1:8793` |

### 3.2 登录（SSO，与 fitness 同款）

- 主站（lvyouxianmu，`:8787`）签发 `p_session` HttpOnly Cookie（`Path=/`），本项目**没有**用户表、密码、验证码逻辑。
- **前端**：`main.ts` 里 `configureAuthKit({ baseUrl: '', toast })`，先 `auth.refresh()`（`GET /api/auth/me`）再挂载路由；`App.vue` 放 `<LoginSheet />`；顶栏右侧 / 侧栏底部放 `HeaderActions`：**任意门（`ExploreMenu`）** + 头像（已登录为头像色块/图片，点击进「我的」；游客显示「登录」文字链 + 默认用户图标，点击登录链弹 `LoginSheet`），不显示昵称与退出按钮（退出登录收在「我的」页用户卡）。任意门与主站 lvyouxianmu 同款，宫格列出各应用并整页跳转。
- **后端**：`attachUser` 对 `/jz/api/*` 调用 `verifySharedUser(req, { verifyUrl, internalSecret })`，把 `SharedUser` 挂到 `req.user`（失败按游客）；`requireLogin` 对需登录接口返回 `401 { error: '请先登录', code: 'UNAUTHORIZED' }`。
- **游客可读接口**：`/feed` 走 `attachUser` 但不 `requireLogin`——游客能浏览公开动态；点赞、回应、举报、记账等一律要求登录。
- **前端 401 处理**：`api/client.ts` 的 `setUnauthorizedHandler` 只在用户主动写操作（记一笔、点赞、回应、举报、上传图片、增删改账户 / 分类 / 预算等）返回 401 时自动 `auth.openLogin()`；只读拉取接口带 `silent401` 标记，未登录时不弹登录框。登录成功后当前页 `watch(auth.user)` 自动重新加载；游客点「记一笔」后登录成功会自动接着打开记账面板。
- **游客可访问全部页面（只读）**：账本 / 统计 / 预算 / 我的 / 账户管理 / 分类管理不再重定向或自动弹登录，也不请求私有数据接口。账本三个子页（明细 / 统计 / 预算）对游客按 0 值空态展示（汇总卡 ¥0.00、笔数 0、统计 KPI 0、预算未设置），与未记过账的新用户一致；我的 / 账户 / 分类仍显示「登录 / 注册」引导卡片。点「记一笔」、设置预算、新增 / 编辑 / 删除等操作时才弹 LoginSheet 提醒登录。后端接口仍按 `requireLogin` 校验，数据隔离不变。
- **线上**：`/api/auth` 归主站，`/jz/` 归本项目，同域 Cookie 自动共享。

### 3.3 数据流

```
浏览器 (Vue SPA :5176 dev / /jz/ prod)
   │  /jz/api/*  与  /api/auth/*（同源）
   ▼
Nginx :443 ── /jz/ ───────────────► 记账后端 Express :8793
           └─ /api/auth, /uploads ─► 主站 培歌行 :8787
                                         ▲
记账后端 :8793 ── verifySharedUser ──────┘  (内网 /api/auth/verify)
   │  mysql2 连接池
   ▼
MySQL peigexing 库：bk_* 7 张表（用户昵称/头像只读 JOIN users）
```

### 3.4 本地开发与部署

- 前置：MySQL 运行中且 `peigexing` 库存在（含主站 `users` 表）；主站后端运行在 `http://127.0.0.1:8787`；`D:\study\shared-auth` 的 `dist/` 已构建。
- 端口：后端 `8793`；Vite 开发 `5176`。
- Vite 代理：`/api/auth`、`/uploads` → `127.0.0.1:8787`；`/jz/api` → `127.0.0.1:8793`。
- `.env` 键：`PORT`、`AUTH_VERIFY_URL`、`AUTH_INTERNAL_SECRET`（可选）、`MYSQL_HOST/PORT/USER/PASSWORD/DATABASE/POOL_LIMIT`、`JZ_ADMIN_TOKEN`（管理页口令）、`VITE_PORT`、`VITE_AUTH_TARGET`、`VITE_API_TARGET`、`VITE_BASE`。
- 线上：`/opt/jizhang`（与 `shared-auth` 同级），systemd 服务 `jizhang.service`，Nginx 主站 443 server 块追加 `/jz/` 反代到 `127.0.0.1:8793`。
- 构建（Git Bash 必须加 `MSYS_NO_PATHCONV=1`）：`MSYS_NO_PATHCONV=1 VITE_BASE=/jz/ npm run build`
- `scripts/deploy.py` 参照 fitness：打包上传、复用 `/opt/peigexing/.env` 的 MySQL 配置生成 `/opt/jizhang/.env`、装生产依赖、写并启动 systemd、备份后插入 Nginx 片段并 reload。

## 4. 信息架构与页面设计

### 4.0 导航结构

| 位置 | 手机（< 960px） | 桌面（≥ 960px） |
| --- | --- | --- |
| 一级导航 | 底部 3 Tab：**首页（广场）**、**账本**、**我的**；凸起圆形「＋」记一笔位于「账本」与「我的」之间 | 左侧 220px 侧栏：品牌、首页、账本、我的、分隔线、账户管理、分类管理；底部通栏「＋ 记一笔」+ 任意门入口与头像 |
| 账本内部 | 页顶分段控件「明细 / 统计 / 预算」（默认明细），三个子页共用 | 同左 |
| 记一笔 | 全局底部弹层（任意页可打开；游客点击先弹登录） | 居中对话框（同组件，宽 480px） |
| 二级页 | 我的 → 账户管理 / 分类管理；举报弹层 | 同左，账户 / 分类管理直接作为侧栏一项 |

路由（history 模式，`base = import.meta.env.BASE_URL`，线上为 `/jz/`）：

| 路径 | 页面 | 游客可访问 | 备注 |
| --- | --- | --- | --- |
| `/` | 首页 · 广场（记账动态） | 可（只读） | 只按公开时间倒序，无排序参数 |
| `/ledger` | 账本 · 明细 | 可（只读，0 值空态） | `?m=YYYY-MM`，默认本月；游客不请求私有数据，显示 ¥0.00 与空态 |
| `/stats` | 账本 · 统计 | 可（只读，0 值空态） | `?period=month\|year&m=&y=`；游客 KPI 全为 0 |
| `/budgets` | 账本 · 预算 | 可（只读，0 值空态） | `?m=YYYY-MM`；游客显示未设置预算 |
| `/me` | 我的 | 可（只读引导） | 未登录显示登录卡与只读说明 |
| `/accounts`、`/categories` | 账户管理 / 分类管理 | 可（只读引导） | 操作时提醒登录 |
| `/jz/admin`（服务端页面） | 举报管理（口令） | — | 独立 HTML，不走 SPA |
| `/:pathMatch(.*)*` | 重定向 `/` | — | |

### 4.1 首页 · 广场 `/`（记账动态）

**定位**：全站公开的记账动态流，类似「朋友圈 + 账本」，是游客进入产品的第一屏，也是登录用户的默认首页。这里只有内容流，没有排名。

- **顶部**：手机端左侧品牌标识「小账本」+ 副标「大家的记账动态」，右侧与 lvyouxianmu 一致：**任意门**（四宫格图标，点击展开应用宫格面板，手机端为底部抽屉）+ **头像**（已登录显示 SSO 头像，游客显示登录文字链 + 默认用户图标）；不显示昵称和退出按钮。桌面端相应入口在侧栏底部。
- **首页小伙伴**（头部下方、游客提示条之前，奶油渐变横条）：纯 SVG + CSS 的卡通形象，共 8 个可选——小金（小金币精灵）、阿满（存钱罐小猪）、本本（账本小怪兽）、元宝（招财猫）、票票（小票卷）、阿算（计算器）、兜兜（零钱包小恐龙）、绵绵（云朵储蓄罐），另有「不显示」选项。左侧显示名字、角色、气泡台词与「换一个小伙伴」按钮，右侧是放大到 164px（桌面 198px）的可点击形象：不受卡片裁切，双脚探出卡片下沿、站在带柔和投影的卡片边缘，卡片下方额外留出间距避免遮挡内容。页面滑动离开顶部时，小金直接固定在视口中的原始位置跟随（不做跑回动画，层级低于顶栏、底部 Tab 与弹层），滑回顶部时回到卡片边原位；切换其他页面时自动解除固定。
  - **13 个动作状态**：待机（呼吸 + 眨眼）、开心、难过、被戳、蹦跶巡游、打瞌睡（Zzz + 鼻涕泡）、达成升级（皇冠 + 星星眼 + 彩带）、金币翻转（3D rotateY）、挥手打招呼、吃金币、星星眼夸夸、摇摆跳舞（♪♫）、探头张望。8 个形象共用扩展动作与装饰层，并按各自眼睛位置对齐覆盖表情。动作时长已整体拉长（开心 4.2s、难过 4.8s、打瞌睡/探头 5.4s/4.8s、升级/吃金币/跳舞 4.6s、其余 3.2~3.8s，被戳 1.2s），台词停留同步延长至 3.0~5.0s；开心、被戳的身体与粒子特效改为循环播放，避免跳一次就定格。
  - **视线跟随**：瞳孔/眼球跟随指针微动、身体轻微转向；可在选择面板开关，偏好保存在 `localStorage['jz_mascot_gaze']`；`prefers-reduced-motion` 下自动停用。
  - **真实触发**：首次进入挥手打招呼；记账成功按连续笔数轮换开心 / 吃金币 / 升级 / 星星眼 / 跳舞 / 翻转 / 巡游（本月预算 ≥100% 时追加难过）；点击形象果冻回弹 + 专属台词；下拉刷新探头张望；有新动态/切回首页蹦跶巡游；闲置 20s 打瞌睡；登录成功挥手。
  - **选择面板**：8 选 1 + 「不显示」+ 视线跟随开关 + 带预览舞台的 13 态动作点播；选择保存在 `localStorage['jz_mascot_id']`，「我的 → 我的小伙伴」也可随时更换；`prefers-reduced-motion` 下停用循环动画。
- **游客提示条**（未登录时显示在头部下方，可关闭）：一行文案「登录后可以点赞、回应，也能记下自己的每一笔」+ 「登录」小按钮 → 打开共享 LoginSheet。
- **一条时间流，不排序**：没有「最新 / 热门」切换。列表按公开时间 `public_at` 倒序、同时间按 `id` 倒序，游标分页每页 20 条；新公开的记录自然排在最前，取消公开立刻消失。单条动态的点赞 / 回应数只在它自己卡片上显示，不参与排序、不产生「热门」入口。
- **今日聚合提示**：列表上方一行浅灰小字「今天已有 12 笔公开记录 · 按公开时间倒序」（`/feed` 返回的 `todayCount`，按 `public_at` 落在今天北京时间计数，全站合计）。它只说明「广场是活的」，不指向具体的人、不显示任何名次或金额；0 条时不显示。
- **动态卡片**（白底卡片，圆角 16px，卡片间距 12px）：
  1. **卡头**：头像（主站头像或首字母色块，36px）+ 昵称（加粗）+ 「记了一笔」浅灰 + 相对时间（`5 分钟前` / `昨天 21:10`）+ 右侧「我」小徽标（自己的动态）或「···」菜单（自己：「取消公开」；他人：「举报」）。
  2. **主体**：分类图标片（emoji，圆角 12px）+ 分类名 + 金额：
     - 支出 `-¥28.00`（绿色加粗，大号）；收入 `+¥8,500.00`（红色，带正号）。
     - `hideAmount=1` 时金额位置显示灰色胶囊「金额已隐藏」。
     - 备注（最多 4 行省略，保留换行）；记账日期不是今天时，底部小字「记账日期 12月24日」（帮助理解「今天记了昨天的账」）。
  3. **互动栏**：左侧点赞按钮 `♡ 12`（已赞 `♥` 高亮 + 计数）；右侧 / 下方 4 个快捷回应胶囊（预设固定，显示计数，自己的回应高亮）：`👏 太会省了`、`🙋 同款消费`、`😮 这也可以`、`🥲 心疼钱包`。点击 = 新选 / 换选 / 再点取消；自己的动态不显示可点状态（不能给自己点赞、回应，提示「不能给自己点赞哦」）。
  4. 游客点击互动 → 弹出共享 LoginSheet，登录成功后自动重试刚才的动作（记在 `pendingAction`）。
- **分页**：滚动到底部自动加载（哨兵元素 + 骨架卡片），到底显示「没有更多了」。
- **空态**：广场无公开动态 → 「广场还很安静」+ 说明「记一笔时打开『公开到广场』，就会出现在这里」+ 主按钮「记一笔」（游客为「登录 / 注册」）。
- **下拉刷新**：重新拉第一页并回到顶部（移动端手势 + 桌面刷新按钮）；手势仅监听首页内容区，不拦截底部 Tab / 弹层 / 按钮点击（图片加载占位同样不接收指针事件）。
- **桌面布局**：主列最大宽 600px 居中；≥1200px 时右侧 280px 固定栏：**今日广场卡**（「今天已有 42 笔公开记录」+ 最近一条公开时间）+ 「记账小贴士」卡（文案示例：「先记下来，再想怎么省。」）。

### 4.2 账本 · 明细 `/ledger`

- 页顶分段控件「明细 | 统计 | 预算」，下方内容与 v0.1 一致；**游客**也能看到页面，数据按 0 值空态展示（汇总卡 ¥0.00、收入 +¥0.00、结余 ¥0.00、笔数 0 笔，并显示「这个月还没有记账」空态），不请求私有接口，点「记一笔」才提醒登录。
- **月份切换器**「2026年12月 ▾」（点击弹月份选择）；**汇总卡**（本月支出大号绿色、收入红色、结余）；**预算迷你进度条**（点击跳预算页）。
- **流水列表**：按 `occurred_on` 倒序分组；吸顶日期头 `12月25日 周五` + 右侧 `支 ¥85.00 · 收 ¥0.00`。
  - 条目行：分类 emoji 底片 + 分类名 + 副标题（备注优先，否则账户名）+ 右侧金额（支出 `-¥85.00` 绿色，收入 `+¥5,000.00` 红色）；有图片时在金额左侧显示小缩略图。
  - **公开标记**：公开过的记录在副标题前加小徽标 `公开`；隐藏金额的加 `公开 · 隐藏金额`；被管理员下架的加灰色 `已下架`（仅自己可见，仍可编辑）。
  - 点击行 → 编辑弹层；移动端左滑「公开设置 / 编辑 / 删除」；桌面 hover「···」菜单；删除走确认弹窗。
- 分页「加载更早的记录」（cursor，每页 50）；空态 + 引导按钮；骨架屏 / 错误重试。
- 桌面：主列 760px，≥1200px 右侧 280px 放预算卡 + 本月 Top3 分类。

### 4.3 记一笔 / 编辑弹层 `RecordSheet`

手机底部全屏弹层（上圆角 20px + 安全区），桌面居中对话框 480px；编辑复用并预填。

1. **头部**：关闭 ×；分段「支出 | 收入」；编辑时标题「编辑记录」。
2. **金额区**：大号等宽 `¥ 0.00`，`inputmode="decimal"`，实时格式化（两位小数、上限 9,999,999.99）。
3. **分类宫格**：4 列（手机）/ 6 列（桌面），emoji + 名称；默认选中该类型「最近一次使用」的分类。
4. **账户 chips**：横滑，默认上次使用账户；单账户自动选中。
5. **日期与备注**：日期默认今天（可补记过去，不可晚于今天，不设今天/昨天快捷按钮）；备注 ≤ 100 字。
6. **公开设置区**（备注下方独立一行卡片）：
   - 主开关 **「公开到广场」**（默认关；编辑时保持原值）。一行说明：「公开后，所有人可在首页看到你的分类、备注和金额」。
   - 打开主开关后出现副开关 **「隐藏金额」**（默认关）：开启后别人只看到分类和备注，金额显示「金额已隐藏」。
   - 主开关关闭 = 仅自己可见；从编辑弹层关闭即取消公开（立即从广场消失）。
7. **底部主按钮**「保存」通栏吸底；保存成功 → 关闭弹层 → toast（公开时追加「已公开到广场」）→ 刷新当前页（广场在回到页面时刷新）。提交中 loading 防重复提交。
8. **编辑模式**：预填全部字段含公开状态；主按钮「保存修改」；底部弱化文字按钮「删除这笔」→ 确认弹窗。

### 4.4 统计 `/stats`（账本子页）

期间控制「月 | 年」+ 期间切换；KPI 行（支出、收入、结余 + 较上期变化）；趋势卡（月视图按日支出柱状图，年视图 12 个月支出 / 收入双柱）；分类占比卡（环形图 + 图例列表：emoji、名称、金额、占比、笔数；前 7 名 + 「其他」合并；右上角切支出 / 收入占比；点图例高亮扇区）。图表全部自研 SVG。**游客态**：KPI 均为 ¥0.00，下方显示「还没有记账」空态与「记一笔」按钮（点击弹登录），期间切换仍可操作，不请求私有接口。

### 4.5 预算 `/budgets`（账本子页）

月份切换；**总预算卡**：已用 / 预算、进度条、剩余、当月未超支时显示「日均可用」；状态色 `< 70%` 正常（品牌珊瑚）、`70%–99%` 琥珀「接近预算」、`≥ 100%` 红色「预算已用完 / 已超支 ¥xx」；未设置时给输入 + 「沿用上月预算（¥3,000）」一键设置。**分类预算列表**：仅支出分类，每项 emoji + 名称 + 进度条 + 已用 / 预算；「＋ 添加分类预算」。金额输入统一用 `AmountInputDialog`。**游客态**：按未设置预算的空态展示（总预算、分类预算均为 0），点「设置总预算 / 添加分类预算 / 沿用上月预算」等操作时弹登录，不请求私有接口。

### 4.6 我的 `/me`

- **游客态**：不强制登录，显示「还没有登录」引导卡 + 「登录 / 注册」按钮；隐私说明、口径说明与各入口仍可只读查看。
- **用户卡**：昵称 + 邮箱 + 色点头像（SSO 只读，提示「账号资料由培歌行统一管理」）；退出登录。
- **资产卡**：总资产（未归档账户余额之和）+「账户管理（N）›」。
- **隐私说明**（只读分组，没有开关）：
  - **公开到广场**：「每条记录在记一笔时单独选择，默认不公开；隐藏金额后别人只看到分类和备注。」
  - **不做排行榜**：「这里不设排行榜，也不比较金额。你记了多少、花了多少，只有你自己看得到。」
- 入口：分类管理、预算管理、统计口径说明（金额 / 统计规则）。
- 版本号。

### 4.7 账户管理 `/accounts`

列表（类型图标、名称、类型标签、当前余额，负数红色）；归档账户折叠分组「已归档」；新增 / 编辑弹层（名称 ≤ 20 字、类型 5 选 1、初始余额可负、归档开关、删除）。`当前余额 = 初始余额 + 收入合计 − 支出合计`（服务端聚合）。

### 4.8 分类管理 `/categories`

分段「支出 | 收入」；宫格（emoji + 名称），归档置灰排末；新增 / 编辑弹层（预置 ~40 个 emoji 选板、名称 ≤ 12 字）；有流水只能归档（409 `IN_USE`），无流水可删并连带删除该分类预算。

### 4.9 举报弹层与管理页

- **举报弹层**（他人公开动态的「···」→ 举报）：原因单选 `垃圾广告` / `人身攻击` / `泄露隐私` / `其他`；「其他」时显示补充说明（≤ 100 字）；提交后 toast「已收到举报，我们会尽快处理」，同一用户对同一动态重复提交视为更新。
- **管理页 `/jz/admin`**（不做导航入口，口令 `JZ_ADMIN_TOKEN`，同 fitness 模式）：口令输入 → 举报列表（时间、动态内容快照：作者、分类、金额是否隐藏、备注、被举报人补充）+ 操作「下架动态 / 忽略举报 / 恢复显示」。下架 = `admin_hidden=1`（帖子从广场消失，作者自己的明细仍保留并标记「已下架」，不可再被点赞 / 回应 / 举报）；忽略 = 举报标记 `dismissed`。

### 4.10 通用组件

`AppShell`（侧栏 / 顶栏 / 底部 Tab）、`FeedCard`、`ReactionPills`、`RecordSheet`、`ReportSheet`、`AmountInputDialog`、`MonthSwitcher`、`MonthPickerSheet`、`FilterSheet`、`BudgetBar`、`DonutChart`、`BarChart`、`ConfirmDialog`、`EmptyState`、`ToastStack`、`CategoryIcon`、`MoneyText`。

## 5. 关键流程与规则

### 5.1 首次登录初始化

首次以某个 `user_id` 调用业务接口时，在事务里（幂等）：无分类 → 写入 17 个支出 + 5 个收入预设分类；无账户 → 写入「现金」账户（初始余额 0）。

### 5.2 记一笔（默认路径）

公开路径：`点＋ → 输金额 → 点分类 → 保存`；想公开时多点一下「公开到广场」开关（需要隐藏金额再点一下）。账户、日期、备注都有默认值可不动。

### 5.3 公开与隐私规则（核心）

1. **默认私密**：`is_public` 默认 0；只有用户在记一笔 / 编辑时主动打开才公开。
2. **公开内容**：昵称、头像、分类 emoji 与名称、金额（未隐藏时）、备注、记账日期、公开时间；**不暴露** 邮箱、账户名、账户余额、预算、其他记录。
3. **隐藏金额**：`is_public=1 AND hide_amount=1` 时，`/feed` 返回的 `amountCents` 为 `null`（服务端不返回真实金额，前端只显示「金额已隐藏」）；作者本人在账本 / 编辑里仍看到金额。
4. **公开 / 撤回的生效**：私密 → 公开时 `public_at = 当前时间`；公开 → 私密时 `public_at = NULL`、`admin_hidden` 清零。取消公开立即从广场消失。重新公开会刷新 `public_at`（按新动态排到最前）。
5. **公开字段仅作者可改**：`isPublic` / `hideAmount` 只随本人的 `POST/PUT /transactions` 修改；`PUT` 省略这两个字段时保持原值。
6. **被下架**：`admin_hidden=1` 的动态不出现在 `/feed`，点赞 / 回应 / 举报接口返回 `404`；作者明细里标「已下架」。
7. **删除自己的记录**：若该记录已公开且有互动，直接删除后动态、点赞、回应一并移除（应用层事务清理）。
8. **点赞 / 回应规则**：仅登录用户、仅公开且未下架、不能对自己的动态操作（`400 CANNOT_SELF`）；点赞幂等（`on: true/false`）；一条动态每人只能保留一种回应，换选即覆盖，再点同一种即取消；回应 code 固定四个：`save`（太会省了）、`same`（同款消费）、`wow`（这也可以）、`ouch`（心疼钱包）。
9. **不提供**匿名发布；公开即展示 SSO 昵称与头像。
10. **不做用户维度排名，也不做内容热度排序**：任何接口都不返回按用户排序的统计；广场的展示顺序只由 `public_at` 决定（同时间按 `id` 倒序），点赞 / 回应数不参与排序。

### 5.4 搜索与筛选

- 明细页搜索框输入即查（300ms 防抖，`q` 匹配备注与分类名）；结果仍按日期分组，顶部显示「找到 N 笔 · 支出 ¥x 收入 ¥y」。
- 筛选弹层：类型（全部 / 支出 / 收入）、分类（多选）、账户（单选）、金额区间（元）、日期范围（起止）。使用日期范围时忽略 `month`。已生效条件以可删除 chip 展示，「重置」清空。

### 5.5 预算规则

- 预算按月存、每月单独维护、不自动结转；「沿用上月预算」只补目标月缺失项。
- 只统计支出（`kind='expense'`），按 `occurred_on` 归月；分类预算与总预算独立计算（分类合计可超过总预算）。
- `remainingCents = budgetCents − spentCents`（可为负）；`percent = ceil(spentCents / budgetCents × 100)`；`dailyAvailableCents = floor(remaining / 剩余天数)`（仅当月未超支时，剩余天数含今天）。

### 5.6 账户与分类的删除 / 归档

| 对象 | 无引用流水 | 有引用流水 |
| --- | --- | --- |
| 分类 | 直接删除，并删该分类的预算项 | 拒绝 `409 IN_USE`，只能归档 |
| 账户 | 直接删除；若是最后一个未归档账户 → `409 LAST_ACCOUNT` | 拒绝 `409 IN_USE`，只能归档 |

归档分类 / 账户的历史流水照常展示、可改金额日期备注，但不能再被新记录选中（更新时 `category_id` / `account_id` 未变则允许保留原值）。

### 5.7 校验规则（服务端强制）

- `amountCents` 正整数 `1 ~ 999999999`；`occurredOn` 为真实日期且 `2000-01-01 ≤ 日期 ≤ 今天（Asia/Shanghai）`；`note` trim 后 ≤ 100 字符。
- 分类属于当前用户、类型与 `kind` 一致；账户属于当前用户。
- 分类名 1–12 字、账户名 1–20 字，同用户同类型下不重名（忽略首尾空格）。
- 举报 `reason ∈ {spam, abuse, privacy, other}`，`detail` ≤ 100 字。
- 所有查询强制带 `user_id = req.user.id`；访问他人资源（非公开接口）一律 404。

### 5.8 时间口径

「今天 / 本月 / 本周 / 本年」统一按 `Asia/Shanghai`（Node 用 `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })`）；流水只有自然日 `occurred_on`，同日按自增 `id` 排序；`todayCount` 按 `public_at` 落在今天北京时间计数。

## 6. 数据模型

MySQL 5.7+ / 8.x，`utf8mb4`。**共用 `peigexing` 库，只建 `bk_` 前缀表；不建外键**。金额一律 `_cents` 整数；`user_id` 对应 `SharedUser.id`（`VARCHAR(64)`）。展示用昵称 / 头像不落库，读取时 `JOIN users u ON u.id = t.user_id`（主站表只读）。

```
bk_accounts
  id / user_id / name VARCHAR(30) / type ENUM('cash','bank','ewallet','credit','other')
  initial_balance_cents BIGINT DEFAULT 0（可负） / sort INT / archived TINYINT(1)
  created_at / updated_at
  KEY idx_bk_acc_user (user_id, archived, sort)

bk_categories
  id / user_id / kind ENUM('expense','income') / name VARCHAR(20) / icon VARCHAR(16)（emoji）
  sort INT / archived TINYINT(1) / created_at / updated_at
  KEY idx_bk_cat_user (user_id, kind, archived, sort)

bk_transactions
  id / user_id / kind ENUM('expense','income') / amount_cents BIGINT（正整数）
  category_id / account_id / occurred_on DATE / note VARCHAR(200)
  is_public TINYINT(1) NOT NULL DEFAULT 0          -- 是否公开到广场
  hide_amount TINYINT(1) NOT NULL DEFAULT 0        -- 公开时是否隐藏金额
  public_at DATETIME NULL                          -- 公开时间（私密为 NULL）
  admin_hidden TINYINT(1) NOT NULL DEFAULT 0       -- 管理员下架
  created_at / updated_at
  KEY idx_bk_tx_user_date   (user_id, occurred_on, id)
  KEY idx_bk_tx_user_cat    (user_id, category_id, occurred_on)
  KEY idx_bk_tx_user_acc    (user_id, account_id, occurred_on)
  KEY idx_bk_tx_public_at   (is_public, admin_hidden, public_at, id)   -- 广场最新流
  KEY idx_bk_tx_public_time (public_at)                                -- 今日公开记录数

bk_budgets
  id / user_id / month CHAR(7) / category_id BIGINT DEFAULT 0（0 = 总预算） / amount_cents BIGINT
  created_at / updated_at
  UNIQUE uk_bk_budget (user_id, month, category_id)

bk_feed_likes                                    -- 点赞
  transaction_id BIGINT UNSIGNED / user_id VARCHAR(64) / created_at DATETIME
  PRIMARY KEY (transaction_id, user_id)
  KEY idx_bk_like_user (user_id, created_at)

bk_feed_reactions                                -- 快捷回应（每人每条最多一种）
  transaction_id BIGINT UNSIGNED / user_id VARCHAR(64)
  code ENUM('save','same','wow','ouch') NOT NULL / created_at DATETIME
  PRIMARY KEY (transaction_id, user_id)
  KEY idx_bk_reaction_code (transaction_id, code)

bk_feed_reports                                  -- 举报
  id BIGINT UNSIGNED PK AUTO_INCREMENT
  transaction_id / reporter_id VARCHAR(64)
  reason ENUM('spam','abuse','privacy','other') NOT NULL / detail VARCHAR(200) NOT NULL DEFAULT ''
  status ENUM('pending','hidden','dismissed') NOT NULL DEFAULT 'pending'
  created_at / handled_at DATETIME NULL
  UNIQUE uk_bk_report (transaction_id, reporter_id)      -- 同一人重复举报视为更新
  KEY idx_bk_report_status (status, created_at)
```

- 启动时 `ensureSchema()` 用 `CREATE TABLE IF NOT EXISTS` 建 7 张表；老库升级用轻量迁移（`ALTER TABLE ... ADD COLUMN` 前先查 `information_schema`）。
- 余额、预算已用额、统计全部实时聚合，不落冗余字段。
- 删除交易时同步 `DELETE` 其在 `bk_feed_likes / bk_feed_reactions / bk_feed_reports` 的记录（应用层事务）。
- 没有保存用户偏好的表：取消排行榜后已无任何用户级开关，隐私内容都是按条记录的字段。

## 7. API 设计

前缀 `/jz/api`，JSON；错误 `{ error, code? }`。`attachUser` 全局挂载；下表「登录」列 ✓ 的走 `requireLogin`，其余游客可调。

| 方法 | 路径 | 登录 | 说明 |
| --- | --- | --- | --- |
| GET | `/health` | — | `{ ok, time, database, authVerifyUrl }` |
| GET | `/bootstrap` | 否 | 游客 `{ user: null }`；已登录 `{ user, accounts, categories }`（首次调用自动初始化种子） |
| GET | `/feed` | 否 | 广场动态。`cursor`、`limit`（默认 20，最大 50）。固定按 `public_at` 倒序、同时间按 `id` 倒序。返回 `{ items: FeedItem[], nextCursor, todayCount }`，`nextCursor=null` 表示到底 |
| POST | `/feed/:id/like` | ✓ | `{ on: boolean }` → `{ likeCount, likedByMe }`；自己的动态 `400 CANNOT_SELF`；非公开 / 已下架 `404` |
| POST | `/feed/:id/reaction` | ✓ | `{ code: 'save'\|'same'\|'wow'\|'ouch'\|null }` → `{ reactions: [{ code, count, mine }] }`；`null` 取消，换 code 即切换 |
| POST | `/feed/:id/report` | ✓ | `{ reason, detail? }` → `{ ok: true }`；重复提交更新原因并重置为 `pending` |
| GET | `/transactions` | ✓ | 参数 `month` 或 `from/to`、`kind`、`categoryIds`、`accountId`、`q`、`minCents`/`maxCents`、`cursor`、`limit`（默认 50，最大 200）。返回 `{ items, nextCursor, summary: { expenseCents, incomeCents, netCents, count } }`；item 含 `category`、`account`、`isPublic`、`hideAmount`、`adminHidden` |
| POST | `/transactions` | ✓ | `{ kind, amountCents, categoryId, accountId, occurredOn, note?, isPublic?, hideAmount? }` → `{ transaction }` |
| PUT | `/transactions/:id` | ✓ | 同上字段（`isPublic`/`hideAmount` 省略则保持原值）→ `{ transaction }` |
| DELETE | `/transactions/:id` | ✓ | → `{ ok: true }`（连带清理公开互动数据） |
| GET / POST / PUT / DELETE | `/categories…` | ✓ | `GET /categories`、`POST`、`PUT /:id { name?, icon?, archived?, sort? }`、`PUT /order`、`DELETE /:id`（409 `IN_USE`） |
| GET / POST / PUT / DELETE | `/accounts…` | ✓ | 含实时 `balanceCents`；`DELETE` 可能 `409 IN_USE` / `409 LAST_ACCOUNT` |
| GET / PUT / DELETE | `/budgets…` | ✓ | `GET ?month=`、`PUT`、`DELETE ?month=&categoryId=`、`POST /budgets/copy { fromMonth, toMonth }` |
| GET | `/stats` | ✓ | `period=month\|year`、`kind`，返回 `kpi / byCategory / series` |
| GET | `/admin/reports?status=pending\|all` | 口令 | 请求头 `x-admin-token`；返回举报列表与 `counts` |
| POST | `/admin/reports/:id/action` | 口令 | `{ action: 'hide' \| 'dismiss' \| 'restore' }`：`hide` → 动态 `admin_hidden=1`、相关举报 `hidden`；`restore` → `admin_hidden=0`、举报 `dismissed` |

**`/feed` 响应**：

```json
{
  "items": [
    {
      "id": 108,
      "kind": "expense",
      "amountCents": 2800,
      "hideAmount": false,
      "category": { "id": 3, "name": "餐饮", "icon": "🍜" },
      "note": "牛肉面，加了个蛋",
      "occurredOn": "2026-12-25",
      "publicAt": "2026-12-25T14:05:00.000Z",
      "author": { "id": "u_abc", "name": "林小满", "avatar": null, "avatarColor": "#4d9de0" },
      "isMine": false,
      "likedByMe": false,
      "likeCount": 12,
      "reactions": [
        { "code": "save", "count": 3, "mine": false },
        { "code": "same", "count": 5, "mine": true },
        { "code": "wow", "count": 2, "mine": false },
        { "code": "ouch", "count": 1, "mine": false }
      ]
    }
  ],
  "nextCursor": "1766670000000_108",
  "todayCount": 42
}
```

`hideAmount=true` 时 `amountCents` 为 `null`。`isMine=true` 时 `likedByMe=false`、`reactions[].mine=false`（自己不可互动）。`todayCount` 为全站今日公开记录数（只给总数，不返回任何用户维度数据）；`cursor` 约定：`"<public_at 毫秒>_<id>"`（游标分页，无 `offset`）。

## 8. 统计 / 预算口径

- 支出 = `kind='expense'` 的 `amount_cents` 之和；收入同理；结余 = 收入 − 支出（可为负）。统计与预算按 `occurred_on` 归期，今天按 `Asia/Shanghai`。
- 分类占比分母 = 所选期间与 `kind` 下的总额；扇区角度按原始金额算，前端合并「其他」后重算占比，避免四舍五入不等于 100%。
- 月视图 `series` 覆盖当月每一天；年视图覆盖 1–12 月；环比对比上一整月合计，首月或上期为 0 不显示。

## 9. 视觉与响应式规范

**设计令牌**（`web/src/styles/global.css`，沿用培歌行家族色）：

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--brand` / `--brand-dark` / `--brand-soft` | `#ff2b4e` / `#e01f3f` / `#fff1f3` | 主按钮、选中态、进度条正常态 |
| `--ink` / `--ink-2` / `--ink-3` | `#1b1b1f` / `#4b4b53` / `#7a7a84` | 正文 / 次要 / 弱化（支出金额用 `--ink`） |
| `--line` / `--line-2` | `#eeeef2` / `#e3e3ea` | 分隔线、描边 |
| `--bg` / `--bg-2` / `--bg-3` | `#ffffff` / `#fafafb` / `#f4f4f7` | 页面、卡片底、次级底 |
| `--expense` | `#0e9f6e` | 支出金额（绿色） |
| `--income` | `#e02424` | 收入金额（红色） |
| `--warn` | `#d97706` | 预算接近上限 |
| `--danger` | `#dc2626` | 超支、破坏性操作、负数余额 |

**字体**：`-apple-system, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif`；金额、KPI 全部 `font-variant-numeric: tabular-nums`。层级：金额大号 30px/500、页面标题 20px/500、卡片标题 15px/500、正文 14px、辅助 12px。

**形状**：卡片圆角 16px、`1px solid var(--line)` + 极轻阴影；按钮圆角 12px；胶囊 999px；头像 36px 圆形 / 分类图标片 40px 圆角 12px。

**断点**：`≤640px` 手机（底部 Tab + `env(safe-area-inset-bottom)`，弹层最高 `100dvh`）；`641–959px` 平板；`≥960px` 桌面（220px 侧栏）；`≥1200px` 首页出现 280px 右侧栏。

**状态规范**：骨架屏 / 空态 + 引导按钮 / 错误 + 重试；写操作成功 toast 2 秒；按钮提交中禁用 + loading；列表底部「没有更多了」。
**动效与可访问性**：弹层 200ms 上滑淡入，`prefers-reduced-motion` 关闭；可点击元素最小 44×44px；焦点可见；图标按钮带 `aria-label`；对比度 ≥ 4.5:1；点赞 / 回应状态同时用图形（实心 / 描边）和计数表达。

## 10. 预设内容

**预设分类**（每个新用户复制一份，可改名 / 换图标 / 排序 / 隐藏 / 删除）：

| 类型 | 分类（图标 名称） |
| --- | --- |
| 支出（17） | 🍜 餐饮、🥬 买菜、🍪 零食、🚌 交通、🛍️ 购物、🧻 日用、🏠 住房、💡 水电燃气、📱 通讯、🎮 娱乐、💊 医疗、📚 学习、🎁 人情、✈️ 旅行、🐾 宠物、🏃 运动、📦 其他 |
| 收入（5） | 💰 工资、🏆 奖金、💼 兼职、📈 理财、🧧 其他 |

**快捷回应**（固定 4 个，不可自定义）：`save` 👏 太会省了 · `same` 🙋 同款消费 · `wow` 😮 这也可以 · `ouch` 🥲 心疼钱包。

**举报原因**：`spam` 垃圾广告 · `abuse` 人身攻击 · `privacy` 泄露隐私 · `other` 其他。

## 11. 工程结构（规划）

```
记账app/
├─ docs/DESIGN.md、docs/wireframes.html
├─ package.json（workspaces: server, web）、.env / .env.example
├─ scripts/deploy.py
├─ server/src/
│  ├─ index.js        # /jz/api 路由、/jz/ 静态托管、/jz/admin 页面
│  ├─ config.js、mysql.js（7 张表 + 轻量迁移）
│  ├─ lib/            # auth.js、http-error.js、date.js、validate.js、seed.js、users.js（JOIN users 取作者资料）
│  └─ routes/         # bootstrap、feed、transactions、categories、accounts、budgets、stats、admin
└─ web/src/
   ├─ main.ts / App.vue / types.ts / router/index.ts
   ├─ api/client.ts、stores/{meta,record-sheet,feed,toast}.ts
   ├─ components/     # AppShell、FeedCard、ReactionPills、RecordSheet、ReportSheet、charts/*
   ├─ views/          # FeedView、LedgerView、StatsView、BudgetsView、MeView、AccountsView、CategoriesView
   ├─ lib/（money.ts、date.ts）、styles/global.css
```

## 12. 里程碑与验收

| 阶段 | 内容 | 验收标准 |
| --- | --- | --- |
| M1 骨架 + SSO + 首页壳 | workspaces、7 张表建表、`attachUser/requireLogin`、`/health`、`/bootstrap`（含种子）、前端壳（路由、底部 3 Tab / 侧栏、共享 LoginSheet / AuthButton）、Vite 代理 | 登录后 `/jz/api/bootstrap` 返回 user、22 个预设分类、「现金」账户；游客可打开 `/`（广场空态）；访问 `/ledger` 未登录被带回 `/` 并弹登录 |
| M2 账本闭环 | transactions 4 接口（含 `isPublic/hideAmount`）、`RecordSheet`（含公开设置区）、`/ledger` 明细（月份、汇总、按日分组、公开徽标、加载更多、三态） | 记一笔后列表 / 日合计 / 月汇总一致；公开但隐藏金额的记录在明细显示徽标；0 / 超上限 / 未来日期被拒 |
| M3 统计 + 预算 | `/stats`、`/budgets*`、统计页、预算页、明细页预算条 | 手工数据核对 KPI、占比、预算状态色；复制上月预算不覆盖已有项 |
| M4 账户 / 分类管理 + 搜索筛选 + 我的 | accounts / categories CRUD 与排序、`FilterSheet`、搜索、我的页 | 删除 / 归档返回预期 409；筛选组合结果正确 |
| M5 广场动态 | feed / like / reaction / report 接口、`FeedCard` / `ReactionPills`、首页时间流（按公开时间倒序）、今日公开记录数、无限滚动、游客提示条与点击互动弹登录、举报弹层、`/jz/admin` 举报管理 | 隐藏金额的动态在接口响应里 `amountCents=null`；取消公开后动态立刻消失；新公开的排在最前、翻页不重不漏；自己不能点赞自己；同一人重复举报只保留一条；下架后广场不可见、作者明细标「已下架」；`todayCount` 与当日公开条数一致 |
| M6 打磨 + 部署 | 375 / 768 / 1280 走查、空态 / 错误 / 加载三态、可访问性与键盘焦点、`deploy.py`、线上 `/jz/` | 线上自动识别登录态，`/jz/api/health` 正常；游客可浏览首页广场；手机端无横向滚动；底部 Tab 与「＋」不遮挡内容 |

## 13. 后续迭代（P1+）

评论与回复、关注 / 只看关注的人、匿名公开、个人成就徽章（仅自己可见，不做排行榜）、转账、月度账单导出 CSV、周期记账、预算达 80% 首页提醒、多账本与家庭共享、暗色模式、PWA 离线壳、年度报告页。

> 关于「热门 / 精选」：v0.4 已去掉。若日后公开动态量大到时间流被淹没，再考虑加一个**可选筛选**（如「只看有回应的」）而不是热度排序——排序会让同一条动态在不同时间落到不同位置、翻页易重复或漏条，也会把少数人的内容反复推到前面。

## 14. 待确认

1. 公开动态的**默认值**：默认私密、公开需手动打开（本文档采用）；另一种做法是每笔默认公开，你更想要哪种？
2. 互动范围：v1 只做「点赞 + 4 个快捷回应 + 举报」，不做评论和关注，可以吗？
3. 之前的问题仍待确认：产品名「小账本」/ 子路径 `/jz/` / 端口 8793；v1 是否带转账；是否需要 CSV 导出。
4. 排行榜已确认去掉；若以后想要成就感，建议做**只对自己可见**的连续记账徽章（如连续 7 / 30 天），不再引入任何多人排名。
