# c00per的博客

一个安静的小站，收集散落的字句与图像。这里没有喧嚣，只有朴素的内容 —— 用 Markdown 书写，随缘更新。

- 在线预览：<https://c00per.icu>
- RSS 订阅：<https://c00per.icu/rss.xml>

> 本仓库只包含**网页版**源码。站点数据存储在 Supabase，访客统计与 RSS / Sitemap 由 Netlify Functions 生成。

---

## ✨ 功能特性

- **完整 Markdown 写作**：标题、段落、加粗、斜体、删除线、高亮、行内代码、代码块、链接、图片、列表、任务列表、引用、表格、分隔线，以及行内 HTML / 富文本透传，一应俱全。
- **文章详情页**：每篇文章拥有独立 URL（随机 5 位数字），首页只展示部分内容，点击卡片进入详情页完整阅读。
- **无限滚动**：首页使用 `IntersectionObserver` 触底自动加载，每页 10 条，流畅不卡顿。
- **秒开级缓存**：路由级懒加载 + 内存缓存 + `KeepAlive` 组件缓存，页面切换几乎即时；静态资源含指纹强缓存一年。
- **完整 SEO**：动态 `<title>` / description / canonical / Open Graph / JSON-LD 结构化数据、自动 `sitemap.xml`、`robots.txt`，方便被搜索引擎收录。
- **RSS 订阅**：动态生成 RSS 源，内容更新快速可见。
- **访客统计**：自动解析浏览器 / 系统 / 设备 / 屏幕等信息，数据真实写入 Supabase。
- **极简 UI**：黑白为主、居中布局、响应式，阅读页面干净整齐。

## 🗂 页面结构

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 首页 | 无限滚动列表，卡片可进入详情 |
| `/p/:slug` | 文章详情 | 5 位数字 slug，完整 Markdown 渲染 |
| `/archive` | 归档 | 按时间轴展示，节点显示每篇前 50 字 |
| `/friends` | 友链 | 友链墙，支持申请 |
| `/rss` | 订阅 | RSS 订阅引导 |
| `/about` | 关于 | 关于本站与作者（Markdown） |

> 管理后台不在此列。后台路径由环境变量 `VITE_ADMIN_PATH` 控制，未配置则不注册，只有部署方知道入口（见下文「安全」一节）。

## 🛠 技术栈

- **前端**：Vue 3 + Vue Router + Vite
- **Markdown**：[marked](https://github.com/markedjs/marked) + 自研白名单净化 `src/lib/rich.js`
- **数据存储**：Supabase（Postgres）
- **边缘函数**：Netlify Functions（RSS / Sitemap / 访客统计）
- **SEO**：动态 meta + JSON-LD 结构化数据 + sitemap

## 🚀 快速开始

### 环境要求

- Node.js 18+
- npm

### 克隆与安装

```bash
git clone <你的仓库地址>
cd qqq
npm install
```

### 配置环境变量

将 `.env.example` 复制为 `.env` 后按需填写（**该文件已被 `.gitignore` 忽略，真实值不会提交到公开仓库**）：

```bash
# .env
VITE_SUPABASE_URL=你的Supabase项目URL
VITE_SUPABASE_ANON_KEY=你的Supabase匿名公钥
VITE_ADMIN_PATH=/一个难以猜测的后台路径   # 不填则后台不启用，填了才能进入后台
```

对应需要创建的 Supabase 表：`posts`、`friends`、`announcements` 等。

### 本地开发

```bash
npm run dev
```

默认启动在 <http://localhost:3000>。

### 构建生产版本

```bash
npm run build
npm run preview
```

构建产物输出到 `dist/`。

## ☁️ 部署（Netlify）

1. 将本项目推送到 GitHub / GitLab。
2. 在 Netlify 导入仓库：
   - **Build command**：`npm run build`
   - **Publish directory**：`dist`
   - Functions 目录默认 `netlify/functions`（已在 `netlify.toml` 配置）。
3. 配置环境变量（`SUPABASE_URL` / `SUPABASE_ANON_KEY`）。
4. 绑定自定义域名，并在 Supabase 开启 RLS（行级安全）后再公网发布。

该仓库已内置 `netlify.toml`，包含缓存头、安全响应头、RSS / Sitemap 重定向与 SPA 回退。

## ✏️ 自定义前必须修改的位置

> ⚠️ 修改**源码**后需重新 `npm run build`，`dist/` 内产物才会同步更新（当前 `dist/` 是构建出来的旧内容，不是手改对象）。

### 1. 域名（本项目为 `https://c00per.icu`）

| 文件 | 改什么 |
| --- | --- |
| `src/lib/meta.js` | `BASE` 变量（第 4 行），影响全站 canonical / OG / JSON-LD |
| `index.html` | `link rel="canonical"`、`og:url`、`og:image`、`WebSite`/`Organization`/`WebPage` JSON-LD 里的 URL |
| `public/robots.txt` | `Sitemap:` 那一行域名 |
| `public/sitemap.xml` | 所有 `<loc>` 域名（备用静态文件，实际由函数动态生成） |
| `netlify/functions/rss.js` | `siteUrl` 的兜底值（建议直接用环境变量） |
| `netlify/functions/sitemap.js` | 同上 `siteUrl` |

**推荐**：在 Netlify 后台为这两个函数设置环境变量 `SITE_URL=https://你的域名`，这样代码里的兜底值就不用改，改域名只改一处。

### 2. 站点名称与简介（`c00per` / `c00per的博客`）

| 文件 | 改什么 |
| --- | --- |
| `src/lib/meta.js` | `SITE_NAME`、`SITE_BRAND`、`SITE_DESC`，以及 `applyRouteMeta` 默认标题 |
| `index.html` | `<title>`、`description`、JSON-LD 里 `<script>` 的名称与简介 |
| `src/router/index.js` | 每条路由的 `meta.title` / `meta.description` |
| `src/components/Sidebar.vue`、`src/views/Home.vue` 等 | 页面内展示的站名与副标题 |

### 3. 联系邮箱（替换成你自己的公开联系邮箱）

> 本站在友链申请、关于页、侧边栏与 JSON-LD 里都展示了联系邮箱。源码中当前是我的公开邮箱，fork 成你自己的站点时请统一替换。

| 文件 | 改什么 |
| --- | --- |
| `src/views/Friends.vue` | 友链申请 `mailto:` |
| `src/views/About.vue` | 关于页联系方式 |
| `src/components/Sidebar.vue` | 侧边栏联系方式与侵权联系声明 |
| `index.html` | JSON-LD `Organization.sameAs` 邮箱 |

### 4. 后端数据（Supabase）

| 文件 | 改什么 |
| --- | --- |
| `.env` | `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY` |
| 部署平台 | 同步配置 `SUPABASE_URL` / `SUPABASE_ANON_KEY` 到生产环境变量 |

需按业务创建并配置相关表（如 `posts`、`friends`、`announcements`）及字段（Markdown 正文 `content`、图片 `images`、随机 5 位数字 `slug` 等），并开启 RLS 行级安全后再公网发布。

### 5. 管理后台路径（安全相关）

管理后台路径**不写死在源码里**，而是由环境变量 `VITE_ADMIN_PATH` 控制：

| 位置 | 说明 |
| --- | --- |
| `.env` / 部署平台 | 设置 `VITE_ADMIN_PATH=/一个难以猜测的隐蔽路径`（如 `/admin-x7k2f9`） |
| `src/router/index.js` | 读取该变量，未配置则后台路由不注册 |

这样即使仓库公开，外面的人也无法从源码得知后台入口。请务必在自己的 `.env` 或部署平台配置一个复杂路径。

## 🔒 开源安全说明（重要）

公开到 GitHub 前，请确认以下几点都处理好：

1. **环境变量一律不进仓库**：仓库已通过 `.gitignore` 忽略 `.env`，请在本地复制 `.env.example` 为 `.env` 后填写真实值。部署到 Netlify 时改在站点设置里配置环境变量，同样不要写进代码。
2. **后台入口不泄露**：管理路径由 `VITE_ADMIN_PATH` 环境变量决定，未配置则不注册，不会出现在源码或路由里。
3. **数据库开启 RLS**：Supabase 必须开启 Row Level Security，只允许匿名用户读取公开内容，写入/修改/删除（含后台所有操作）只允许登录管理员。否则开源后任何人都能直接改你的数据。
4. **Robots 与 SEO 只面向公开页面**：后台路由不需要也不应该被收录；登录态本身受 Supabase Auth 保护，配合繁琐的后台路径为双保险。
5. **不要提交任何密钥**：`.env.example` 里的占位值仅为模板，提交前检查没有把真实 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` 或其它密钥写进公开文件。

## 📄 目录结构

```
qqq/
├── netlify/
│   └── functions/   # 边缘函数：rss.js / sitemap.js / visit.js
├── public/          # logo、robots.txt、sitemap.xml
├── src/
│   ├── components/  # Sidebar 等通用组件
│   ├── lib/         # supabase / rich(md渲染+净化) / cache / meta(SEO) / track
│   ├── router/      # 路由与 SEO 元数据
│   ├── styles/      # 全局样式
│   └── views/       # 页面组件
├── index.html
├── netlify.toml
├── vite.config.js
└── package.json
```

## 📝 License

MIT

---

## 一句话描述

**一个用 Markdown 记录日常碎碎念的极简个人博客** —— Vue 3 + Supabase + Netlify 驱动，支持完整 Markdown 渲染、独立文章详情页、无限滚动、秒开式缓存与全站 SEO，安静朴素，随缘更新。