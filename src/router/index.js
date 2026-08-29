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
const Admin = () => import('../views/Admin.vue')
const NotFound = () => import('../views/NotFound.vue')

const routes = [
  { path: '/', name: 'Home', component: Home, meta: { title: 'c00per的博客', description: 'c00per的博客：一个安静的小站，收集散落的字句与图像。' } },
  // 文章详情页：/p/{5位数字}，组件内按首个标题动态覆盖 title / description / canonical 等 SEO 元数据
  { path: '/p/:slug(\\d{5})', name: 'Post', component: Post },
  { path: '/archive', name: 'Archive', component: Archive, meta: { title: '归档', description: '按时间排列的全部内容，浏览每一篇字句与图像。' } },
  { path: '/friends', name: 'Friends', component: Friends, meta: { title: '友链', description: '一些有趣的人和他们的网站角落。' } },
  { path: '/rss', name: 'RssGuide', component: RssGuide, meta: { title: '订阅', description: '通过 RSS 订阅本站，不必再错过每一句话。' } },
  { path: '/about', name: 'About', component: About, meta: { title: '关于', description: '关于这个站，以及我擅长和热爱的事。' } },
  { path: '/cooper', name: 'Admin', component: Admin, meta: { title: '控制台', description: '站点管理控制台。', noindex: true } },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound, meta: { title: '页面不存在', description: '这个页面不存在。', noindex: true } }
]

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