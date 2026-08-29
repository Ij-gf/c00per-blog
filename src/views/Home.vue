<template>
  <div class="home">
    <header class="page-head">
      <!-- 视觉隐藏的 H1，兼顾语义与 SEO -->
      <h1 class="sr-only">c00per的博客</h1>
    </header>

    <div class="posts">
      <article
        v-for="post in posts"
        :key="post.id"
        class="post"
        role="link"
        tabindex="0"
        :aria-label="'阅读全文'"
        @click="onArticleClick($event, post)"
        @keydown.enter="onArticleKey($event, post)"
      >
        <div class="post-head">
          <time class="post-date">{{ formatDate(post.created_at) }}</time>
        </div>

        <div
          class="post-body"
          :class="{ folded: isFolded(post.id) && postOverflow[post.id] }"
          :ref="el => setBodyRef(el, post.id)"
        >
          <template v-for="(segment, si) in getSegments(post)" :key="si">
            <div v-if="segment.type === 'text'" class="post-text" v-html="segment.content"></div>
            <div v-else class="post-image" @click="openImage(segment.src)">
              <img :src="segment.src" alt="图片" loading="lazy" decoding="async" />
            </div>
          </template>
        </div>

        <div v-if="postOverflow[post.id]" class="post-more">
          <span class="post-more-text">阅读全文 →</span>
        </div>
      </article>
    </div>

    <div v-if="loading" class="loading">
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
    </div>

    <div v-if="!loading && posts.length === 0" class="empty">
      <p class="empty-icon">✦</p>
      <p>还没有内容</p>
      <p class="empty-hint">去写点什么吧</p>
    </div>

    <!-- 触底加载哨兵：IntersectionObserver 观察，替代高频 scroll 监听 -->
    <div ref="sentinelRef" class="infinite-sentinel"></div>

    <!-- 触底加载指示 / 到底提示 -->
    <div v-if="loadingMore" class="loading-more">
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
    </div>
    <div v-else-if="posts.length > 0 && !hasMore" class="end-hint">· 已经到底啦 ·</div>

    <!-- 图片预览 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="previewImage" class="image-modal" @click="closeImage">
          <div class="modal-content" @click.stop>
            <img :src="previewImage" alt="预览" class="modal-img" />
            <button class="modal-close" @click="closeImage">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { getCached, setCached } from '../lib/cache'
import { renderMarkdown } from '../lib/rich'

// 供路由 <keep-alive :include> 匹配，保证从详情页返回时首页被缓存、可秒开
defineOptions({ name: 'Home' })

const router = useRouter()
const posts = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const totalCount = ref(0)
const pageSize = 10
const previewImage = ref(null)
const foldedPosts = ref({})
const postOverflow = ref({})
const bodyRefs = ref({})
const resizeObservers = {}
const imgListeners = {}
const sentinelRef = ref(null)
let sentinelObserver = null

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (hours < 24) return `${hours} 小时前`
  if (days < 7) return `${days} 天前`
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

const getSegments = (post) => {
  const segments = []
  const lines = (post.content || '').split('\n')
  const images = post.images || []
  let imgIndex = 0
  // 连续文本行累积成一块，整体交给 Markdown 渲染，块级语法（标题/列表/代码/表格）才能生效
  let textBuf = []

  const flushText = () => {
    if (textBuf.length) {
      segments.push({ type: 'text', content: renderMarkdown(textBuf.join('\n')) })
      textBuf = []
    }
  }

  for (const line of lines) {
    // 图片占位行独立成节点，保持原有「点击放大 + base64 数组」逻辑不变
    if (line.trim() === '[img]' && imgIndex < images.length) {
      flushText()
      segments.push({ type: 'image', src: images[imgIndex] })
      imgIndex++
    } else {
      textBuf.push(line)
    }
  }
  flushText()

  // 兼容旧数据：正文没有 [img] 标记，但存有独立 images 数组时，全部附加为图片
  if (imgIndex === 0 && images.length > 0 && !(post.content || '').includes('[img]')) {
    for (const img of images) {
      segments.push({ type: 'image', src: img })
    }
  }

  return segments
}

const FOLD_MAX_HEIGHT = 280

const checkOverflow = (el, postId) => {
  if (!el) return
  const overflow = el.scrollHeight > FOLD_MAX_HEIGHT + 10
  postOverflow.value[postId] = overflow
  if (overflow && !(postId in foldedPosts.value)) {
    foldedPosts.value[postId] = true
  }
}

const setBodyRef = (el, postId) => {
  if (!el) {
    if (resizeObservers[postId]) {
      resizeObservers[postId].disconnect()
      delete resizeObservers[postId]
    }
    delete imgListeners[postId]
    delete bodyRefs.value[postId]
    return
  }

  bodyRefs.value[postId] = el
  nextTick(() => checkOverflow(el, postId))

  const observer = new ResizeObserver(() => checkOverflow(el, postId))
  observer.observe(el)
  resizeObservers[postId] = observer

  const onImgLoad = () => checkOverflow(el, postId)
  imgListeners[postId] = onImgLoad
  el.addEventListener('load', onImgLoad, true)
}

const isFolded = (postId) => foldedPosts.value[postId] !== false

const RESTORE_TTL = 10 * 60 * 1000 // 本地持久缓存有效时长：10 分钟内秒开

const readLocalPosts = (page) => {
  try {
    const raw = localStorage.getItem(`blog_home_p${page}`)
    if (!raw) return null
    const item = JSON.parse(raw)
    if (Date.now() - item.ts > RESTORE_TTL) return null
    return { data: item.data, count: item.count }
  } catch (e) {
    return null
  }
}

const writeLocalPosts = (page, data, count) => {
  try {
    localStorage.setItem(`blog_home_p${page}`, JSON.stringify({ data, count, ts: Date.now() }))
  } catch (e) { /* 忽略存储失败 */ }
}

const loadPage = async (page, initial) => {
  if (initial) {
    loading.value = true
    foldedPosts.value = {}
    postOverflow.value = {}
    bodyRefs.value = {}
  } else {
    loadingMore.value = true
  }

  const cacheKey = `home_page_${page}`

  // 第 1 层：会话内存缓存（页面切换/滚动复用，秒开）
  const cached = getCached(cacheKey)
  let pageData = null
  let count = 0
  if (cached) {
    pageData = cached.data
    count = cached.count
  } else {
    // 第 2 层：本地持久缓存（刷新页面 / 冷启动也能秒开）
    const local = readLocalPosts(page)
    if (local) {
      pageData = local.data
      count = local.count
      setCached(cacheKey, { data: local.data, count: local.count })
    } else {
      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      const r = await supabase
        .from('posts')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to)
      if (!r.error && r.data) {
        pageData = r.data
        count = r.count || 0
        setCached(cacheKey, { data: r.data, count: count })
        writeLocalPosts(page, r.data, count)
      }
    }
  }

  if (initial) loading.value = false
  else loadingMore.value = false

  if (pageData && pageData.length) {
    // 追加并去重，避免缓存与网络数据重复
    posts.value = dedupe(posts.value.concat(pageData))
  }
  if (count) totalCount.value = count
  // 加载完成后推进到下一页位置；滚动到末端前无需向下取整
  currentPage.value = Math.floor(posts.value.length / pageSize) + 1
  hasMore.value = posts.value.length < (count || posts.value.length)

  // 首屏后若页面仍不足一屏，继续补页直到可滚动
  if (initial) nextTick(ensureScrollable)
}

// 按 id 去重
const dedupe = (arr) => {
  const seen = new Set()
  return arr.filter(p => {
    if (!p || seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })
}

// 触底加载下一页（并发保护）
const loadMore = () => {
  if (loading.value || loadingMore.value || !hasMore.value) return
  loadPage(currentPage.value, false)
}

// 内容不足一屏时自动补页
const ensureScrollable = () => {
  if (hasMore.value && !loading.value && !loadingMore.value &&
      document.documentElement.scrollHeight <= window.innerHeight) {
    loadPage(currentPage.value, false)
  }
}

// 用 IntersectionObserver 观察底部哨兵，接近底时自动加载下一页（比高频 scroll 监听更高效）
const setupSentinel = () => {
  sentinelObserver = new IntersectionObserver((entries) => {
    if (entries[0] && entries[0].isIntersecting) loadMore()
  }, { rootMargin: '0px 0px 500px 0px' })
  if (sentinelRef.value) sentinelObserver.observe(sentinelRef.value)
}

const openImage = (img) => { previewImage.value = img }
const closeImage = () => { previewImage.value = null }

// 进入详情前记录当前滚动位置，供返回首页时定位到阅读的卡片
const goDetail = (post) => {
  if (!post || !post.slug) return
  try { sessionStorage.setItem('home_scroll', String(window.scrollY || 0)) } catch (e) { /* 忽略 */ }
  router.push(`/p/${post.slug}`)
}

// 点击卡片：点图片则放大预览，点其余任意处进入对应文章详情页完整阅读
const onArticleClick = (e, post) => {
  const t = e.target
  if (t && t.tagName === 'IMG' && t.src) {
    openImage(t.src)
    return
  }
  goDetail(post)
}

// 保证焦点/键盘可访问：回车进入详情页
const onArticleKey = (e, post) => {
  if (e.key === 'Enter') goDetail(post)
}

// 从详情页返回首页（组件被 keep-alive 重新激活）时：数据仍在内存，秒开 + 恢复滚动位置到原卡片
onActivated(() => {
  let y = 0
  try { y = parseInt(sessionStorage.getItem('home_scroll') || '0', 10) || 0 } catch (e) { /* 忽略 */ }
  if (y > 0) {
    sessionStorage.removeItem('home_scroll')
    nextTick(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.scrollTo(0, y)
      }))
    })
  }
})

const handleKeydown = (e) => {
  if (e.key === 'Escape' && previewImage.value) closeImage()
}

onMounted(() => {
  loadPage(1, true)
  // 等首屏 DOM 就绪后建立哨兵观察；首屏不足一屏时同步补页
  nextTick(() => {
    setupSentinel()
    ensureScrollable()
  })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (sentinelObserver) sentinelObserver.disconnect()
  window.removeEventListener('keydown', handleKeydown)
  Object.values(resizeObservers).forEach(o => o.disconnect())
})
</script>

<style scoped>
.home { max-width: 860px; }

.page-head {
  margin-bottom: 0.5rem;
}

.page-title {
  font-family: var(--font-serif);
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.page-sub {
  color: var(--ink-3);
  font-size: 0.875rem;
  margin-top: 0.4rem;
}

.posts {
  display: flex;
  flex-direction: column;
}

.post {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 1.75rem 1.75rem 1.5rem;
  margin-bottom: 1.25rem;
  box-shadow: var(--shadow);
  position: relative;
  cursor: pointer;
  transition: border-color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
}

.post:hover {
  border-color: var(--line-strong);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(33, 31, 28, 0.06);
}

.post-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.post-date {
  font-size: 0.8rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.post-body {
  font-family: var(--font-serif);
  font-size: 1.02rem;
  line-height: 2;
  color: var(--ink);
  word-break: break-word;
  overflow: hidden;
}

.post-body.folded {
  max-height: 280px;
  position: relative;
}

.post-body.folded::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 80px;
  background: linear-gradient(to bottom, transparent, var(--card));
  pointer-events: none;
}

/* 正文（Markdown 渲染结果）排版 */
.post-text {
  margin: 0;
  line-height: 1.9;
}

.post-text:empty {
  display: none;
}

.post-text p {
  margin: 0.9rem 0;
}

.post-text h1,
.post-text h2,
.post-text h3,
.post-text h4,
.post-text h5,
.post-text h6 {
  font-family: var(--font-serif);
  font-weight: 600;
  color: var(--ink);
  line-height: 1.4;
  margin: 1.6rem 0 0.8rem;
}

.post-text h1 { font-size: 1.45rem; }
.post-text h2 { font-size: 1.3rem; }
.post-text h3 { font-size: 1.15rem; }
.post-text h4 { font-size: 1.05rem; }

/* 正文里的列表 */
.post-text ul,
.post-text ol {
  margin: 0.75rem 0;
  padding-left: 1.6em;
}

/* 正文里 Markdown 语法图片（![]()）自适应显示 + 任务列表勾选框 */
.post-text img {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius);
  margin: 0.75rem 0;
  display: block;
  cursor: pointer;
}

.post-text input[type='checkbox'] {
  vertical-align: -2px;
  margin-right: 0.35em;
  accent-color: var(--accent);
}

.post-text li {
  margin: 0.3rem 0;
}

/* 引用、代码、分隔线、表格 */
.post-text blockquote {
  margin: 1rem 0;
  padding: 0.4rem 0 0.4rem 1rem;
  border-left: 3px solid var(--accent);
  color: var(--ink-2);
  background: var(--bg-soft);
}

.post-text code {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.86em;
  background: var(--bg-soft);
  padding: 0.15em 0.4em;
  border-radius: 4px;
}

.post-text pre {
  margin: 1rem 0;
  padding: 0.9rem 1rem;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow-x: auto;
  line-height: 1.6;
}

.post-text pre code {
  background: none;
  padding: 0;
}

.post-text hr {
  margin: 1.6rem 0;
  border: none;
  border-top: 1px solid var(--line);
}

.post-text table {
  border-collapse: collapse;
  width: 100%;
  margin: 1rem 0;
  font-size: 0.92em;
}

.post-text th,
.post-text td {
  border: 1px solid var(--line);
  padding: 0.45rem 0.7rem;
  text-align: left;
}

.post-text th {
  background: var(--bg-soft);
  font-weight: 600;
}

.post-text a {
  color: #1a73e8;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(26, 115, 232, 0.35);
  word-break: break-all;
  transition: text-decoration-color 0.2s ease, color 0.2s ease;
}

.post-text a:hover {
  color: #1952b8;
  text-decoration-color: currentColor;
}

.post-image {
  margin: 1rem 0;
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  background: var(--bg-soft);
}

.post-image img {
  width: 100%;
  height: auto;
  display: block;
}

.post-more {
  margin-top: 0.85rem;
  padding-top: 0.85rem;
  border-top: 1px dashed var(--line);
}

.post-more-text {
  font-size: 0.825rem;
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  transition: letter-spacing 0.2s ease, color 0.2s ease;
}

.post:hover .post-more-text {
  color: var(--accent);
  letter-spacing: 0.03em;
}

.loading {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  padding: 3rem 0;
}

.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  animation: bounce 1.4s ease-in-out infinite;
}

.loading-dot:nth-child(2) { animation-delay: 0.2s; }
.loading-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

.empty {
  text-align: center;
  padding: 4rem 0;
  color: var(--ink-3);
}

.empty-icon {
  font-size: 1.75rem;
  color: var(--accent);
  margin-bottom: 0.75rem;
}

.empty-hint {
  font-size: 0.825rem;
  margin-top: 0.4rem;
  opacity: 0.7;
}

/* 触底加载哨兵：零高度锚点 */
.infinite-sentinel {
  height: 1px;
  width: 100%;
  pointer-events: none;
}

/* 触底加载指示 / 到底提示 */
.loading-more {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  padding: 2.25rem 0 0.5rem;
}

.end-hint {
  text-align: center;
  color: var(--ink-3);
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  padding: 2.25rem 0 0.5rem;
}

/* 图片弹窗 */
.image-modal {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: rgba(25, 23, 21, 0.88);
  cursor: pointer;
}

.modal-content {
  position: relative;
  max-width: 92vw;
  max-height: 90vh;
  cursor: default;
}

.modal-img {
  max-width: 92vw;
  max-height: 86vh;
  object-fit: contain;
  border-radius: var(--radius);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
  animation: modalIn 0.3s ease;
}

@keyframes modalIn {
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: scale(1); }
}

.modal-close {
  position: absolute;
  top: -46px;
  right: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
}

.modal-close:hover {
  background: rgba(255, 255, 255, 0.25);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 860px) {
  .home { max-width: 100%; }
  .page-title { font-size: 1.6rem; }
  .page-head { margin-bottom: 0.5rem; }
  .post {
    padding: 1.5rem 1.35rem;
    margin-bottom: 1.5rem;
  }
  .post-date { font-size: 0.85rem; }
  .post-body { font-size: 1.05rem; line-height: 2.05; }
  .post-image img { max-height: 420px; }
}
</style>
