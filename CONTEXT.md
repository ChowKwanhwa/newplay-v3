# NewPlay v2 Website — 开发上下文（给接手机器的 Claude / 开发者）

> 这是给接手这台代码库继续开发的人/agent 的交接说明。写完时间：2026-12-01。
> 线上地址：https://newplay.game（Cloudflare Worker `newplay-v2`），预览站 https://beta.newplay.game（Worker `newplay-v2-beta`）。

## 1. 项目是什么

NewPlay 官网 + 可玩游戏平台。单仓库，前后端一体部署在 Cloudflare Workers + Assets 上：

- **前端**：Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + `motion`（Framer Motion 包名）+ Lenis 平滑滚动。中英双语（`src/i18n/`）。
- **后端**：Cloudflare Worker（`worker/index.ts`），业务在 `worker/game/`，用 D1 数据库 `newplay-accounts`（账号/积分/排行榜）和 `newplay-account-deletions`（注销标记）。
- 四条原创小游戏（2048 / 跳一跳 / 叠塔 / 贪吃蛇）以**同源 iframe** 形式嵌在 `public/play/*.html` 里（独立的小工程，非 React），通过 postMessage 与父页面通信，登录 UI 在父页面弹窗里。

## 2. 技术栈与目录

```
src/            React 前端（SPA）
├── pages/      路由页面（AccountPage / ArcadeGamePage / LeaderboardPage / PrivacyPage …）
├── account/    账号系统前端：api.ts（同源 API 客户端）、AccountContext、AccountModal、PasswordForms、ProfileEditor
├── components/arcade/  GameFrame（iframe 容器）、TopBoard（实时榜）
├── data/arcadeGames.ts  四个游戏的路由/文案/积分配置
└── motion/     动效组件（RevealText、VelocityMarquee 等）
public/play/    四个游戏的独立 HTML/JS（同源部署在 /play/ 下，被 iframe 引入）
worker/
├── index.ts    入口：路由分发、origin 校验、限流、Service Binding 转发 legacy 路由到 newplay-website Worker
└── game/
    ├── src/    通用：auth.ts（会话 cookie + HMAC）、password.ts（PBKDF2）、email.ts、service.ts（API）、http.ts
    ├── rank/   排行榜/成绩校验引擎（2048、jump 有回放校验）
    ├── stack/  叠塔服务端校验
    └── snake/  贪吃蛇权威模式（authority）
migrations/     D1 迁移：accounts/（0001 init、0002 改名、0003 password 表）、deletions/
scripts/        Python 生成脚本（只用于生成 public/ 里的静态资源，运行时不依赖）
```

## 3. 账号系统（重要）

两种账号并存，登录弹窗默认「密码登录」，可切「邮箱验证码」：

- **邮箱验证码账号**：`/auth/email/start` 发码 → `/auth/email/verify` 登录；可预约创世节点提醒（`/nodes/reminder`，邮件发送）。
- **昵称 + 密码账号**（2026-12 新增）：`/auth/password/signup` / `/auth/password/login`。
  - 密码 PBKDF2-SHA256 10 万次，存储格式 `pbkdf2-sha256$100000$salt$hash`，新表 `password_credential`（迁移 0003）；`user.email` 存 `pw:<uid>` 占位。
  - 不绑邮箱：**忘记密码无法找回**；改昵称即改登录名；不能预约节点提醒（`email_required`）；注销时输入当前密码（`/account/delete/start` 返回 `{method:'password'}`）。
  - 昵称规则：3–24 位小写字母/数字/下划线，登录不区分大小写；昵称会显示在排行榜上。
  - 限流：注册 5 次/IP/小时；登录 10 次失败/昵称/15 分钟（`login_locked`）；另有通用 `limited()` 每路径限流（service.ts）。
- 新账号送 10 游戏积分；积分不可兑换、不可转让（隐私说明和页脚都有此声明，改功能时注意口径一致）。
- 未知昵称登录走 dummy hash 比较，防用户名枚举。

## 4. 本地开发

```bash
npm install
# 前端 dev（纯静态，没有账号 API）：
npm run dev

# 带后端的 dev（先构建再 wrangler dev，beta env + 本地 D1 + 邮箱 echo）：
npm run dev:worker        # 起在 8787 端口
# 注意：本地 wrangler dev 必须用 8787 端口，并且 --local-upstream / --var GAME_ORIGIN 要指向 8787，
# 否则会拿到 wrong_origin（wrangler 会把请求 URL 重写成 beta 域名，GAME_ORIGIN 必须匹配）。
# 本地数据库迁移：
npm run db:migrate:local
# .dev.vars 需要一个键：GAME_RATE_SECRET（生产里是 Cloudflare 远端 secret，本地 .dev.vars 自定 64 位 hex）
```

邮箱在本地以 `GAME_EMAIL_DEV_ECHO=true` 回显（devCode 直接返回）。

## 5. 部署

- 生产：`npx wrangler deploy --env=""`（**必须带 `--env=""`**，顶层就是生产；裸 `wrangler deploy` 行为不同）。
- 预览：`npm run deploy:beta` → `beta.newplay.game`，用独立的 D1 库。
- 上线新 D1 schema 时先 `npx wrangler d1 migrations apply newplay-accounts --remote --env=""`（会短暂不可用，需确认）。
- 依赖的 Cloudflare 侧资源（**另一台机器要能部署/联调的话必须已有这些**）：
  - Worker `newplay-v2`（本仓库）、Service Binding 目标 `newplay-website`（旧站，legacy 路由 /fortune 等）
  - D1：`newplay-accounts`（prod `6f5b6dc0-…`，beta 另一组）、`newplay-account-deletions`
  - 自定义域 `newplay.game / www / v2-preview / beta`、`send_email`（`EMAIL` binding，no-reply@newplay.game）
  - 远端 secret：`GAME_RATE_SECRET`

## 6. 代码约定

- 不可变数据风格：更新用 `{...obj, field}`，不原地 mutate。
- 前端 API 客户端是 `src/account/api.ts`，统一 12s 超时、JSON、credentials: 'include'；错误码 → 用户文案映射在 `errorText()`，加新错误码要中英文都补。
- 游戏 iframe 与父页面通信用 `postMessage`，账号相关消息只有 `{np:'account', type:'open'}` 一类（见 `public/play/account-component.js`），登录表单本体在 `src/account/AccountModal.tsx`。
- 四个游戏的文案在 `src/data/arcadeGames.ts`（中英两套），改文案先查这里。
- 用「脑力竞技」不要写「棋牌」。
- 对外页面/文案不要承诺积分可兑换或收益；游戏积分只是账号内的记录。

## 7. 已知状态（截至 2026-12-01）

- 密码账号功能已上线生产（Worker 版本 5ad98ac0，迁移 0003 已 apply 到 prod 库）。
- 隐私说明页（`src/pages/PrivacyPage.tsx`）更新于 2026-12-01，涵盖密码散列、注销分支。
- 子页面动效升级（除首屏外）之前明确**暂缓**，别顺手做。
- 没有修改密码功能；没有 Google/Apple/钱包登录（账号只记录游戏数据，后续再加）。
