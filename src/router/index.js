import { createRouter, createWebHistory } from 'vue-router'
import trackVisit from '../lib/track'
import { applyRouteMeta } from '../lib/meta'

// 路由级懒加载：把每个页面拆成独立 chunk，首屏只加载必要代码，加载更快
const Home = () => import('../views/Home.vue')
const Post = () => import('../views/Post.vue')
const Archive = () => import('../views/Archive.vue')
const Friends = () => import('../views/Friends.vue')
const RssGuide = () => import('../views/RssGuide.vue')
const About = () => import('../views/About.vue')
const Gaojiang = () => import('../views/Gaojiang.vue')
const Admin = () => import('../views/Admin.vue')
const NotFound = () => import('../views/NotFound.vue')

// 管理后台路径由环境变量 VITE_ADMIN_PATH 控制，未配置则不注册，避免开源时泄露后台入口。
// 在本机或部署平台设置一个难以猜测的路径即可，例如：VITE_ADMIN_PATH=/admin-x7k2f9
const adminPath = (import.meta.env.VITE_ADMIN_PATH || '').trim()

const routes = [
  { path: '/', name: 'Home', component: Home, meta: { title: 'c00per的博客', description: 'c00per的博客：一个安静的小站，收集散落的字句与图像。' } },
  // 文章详情页：/p/{5位数字}，组件内按首个标题动态覆盖 title / description / canonical 等 SEO 元数据
  { path: '/p/:slug(\\d{5})', name: 'Post', component: Post },
  { path: '/archive', name: 'Archive', component: Archive, meta: { title: '归档', description: '按时间排列的全部内容，浏览每一篇字句与图像。' } },
  { path: '/friends', name: 'Friends', component: Friends, meta: { title: '友链', description: '一些有趣的人和他们的网站角落。' } },
  { path: '/rss', name: 'RssGuide', component: RssGuide, meta: { title: '订阅', description: '通过 RSS 订阅本站，不必再错过每一句话。' } },
  { path: '/about', name: 'About', component: About, meta: { title: '关于', description: '关于这个站，以及我擅长和热爱的事。' } },
  // 产品落地页：稿匠 · AI 小说创作工作台（本地授权版）
  {
    path: '/gaojiang',
    name: 'Gaojiang',
    component: Gaojiang,
    meta: {
      title: '稿匠 · AI 小说创作工作台',
      description: '稿匠是面向网文作者的本地 AI 小说创作工作台：设定圣经、章节审查、单章改写、断点续跑与合规 AI 标识导出。¥149 买断，首发 7 天 ¥99 限 50 份，自带 DeepSeek Key。',
      ogType: 'product',
      ldType: 'Product',
      ld: {
        name: '稿匠 · AI 小说创作工作台',
        brand: { '@type': 'Brand', name: '稿匠' },
        category: '写作软件',
        // 购买与下载通道尚未开放，先按预售状态标注，避免给出失效链接
        offers: [
          { '@type': 'Offer', name: '首发特惠（7 天 · 限 50 份）', price: '99', priceCurrency: 'CNY', availability: 'https://schema.org/PreOrder' },
          { '@type': 'Offer', name: '个人买断', price: '149', priceCurrency: 'CNY', availability: 'https://schema.org/PreOrder' },
          { '@type': 'Offer', name: '工作室版（3 台）', price: '399', priceCurrency: 'CNY', availability: 'https://schema.org/PreOrder' }
        ]
      }
    }
  }
]

// 仅在配置了 VITE_ADMIN_PATH 时才注册管理后台路由（此环境变量不会提交到公开仓库）
if (adminPath) {
  routes.push({
    path: adminPath.startsWith('/') ? adminPath : `/${adminPath}`,
    name: 'Admin',
    component: Admin,
    meta: { title: '控制台', description: '站点管理控制台。', noindex: true }
  })
}

routes.push({ path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound, meta: { title: '页面不存在', description: '这个页面不存在。', noindex: true } })

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 浏览器前进/后退则还原位置；其余即时置顶（首页内部的阅读位置由 Home 组件自行恢复）
    if (savedPosition) return savedPosition
    return { top: 0 }
  }
})

// 路由切换时更新 SEO 元数据并上报访客
router.afterEach((to) => {
  applyRouteMeta({ ...to.meta, path: to.path })
  trackVisit(to.fullPath)
})

export default router