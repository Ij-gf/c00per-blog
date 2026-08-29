<template>
  <div class="post-detail">
    <header v-if="post" class="detail-head">
      <time class="detail-date">{{ formatDate(post.created_at) }}</time>
      <h1 v-if="heading" class="detail-title">{{ heading }}</h1>
      <p class="detail-nav">
        <a class="back-link" href="/" @click.prevent="goHome">← 返回首页</a>
      </p>
    </header>

    <div v-if="notFound" class="empty">
      <p class="empty-icon">✦</p>
      <p>这篇文章不存在或已删除</p>
      <a class="back-link empty-back" href="/" @click.prevent="goHome">回到首页</a>
    </div>

    <div v-else-if="!post" class="loading">
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
    </div>

    <div v-else class="detail-body">
      <template v-for="(segment, si) in segments" :key="si">
        <div v-if="segment.type === 'text'" class="detail-text" v-html="segment.content"></div>
        <div v-else class="detail-image" @click="openImage(segment.src)">
          <img :src="segment.src" alt="图片" />
        </div>
      </template>
      <p v-if="segments.length === 0" class="detail-empty">（仅图片）</p>
    </div>

    <!-- 图片预览弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="previewImage" class="image-modal" @click="closeImage">
          <div class="modal-content" @click.stop>
            <img :src="previewImage" alt="预览" class="modal-img" />
            <button class="modal-close" @click="closeImage" aria-label="关闭">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { splitByImages, markdownToText } from '../lib/rich'
import { applyRouteMeta } from '../lib/meta'

const route = useRoute()
const router = useRouter()

const post = ref(null)
const notFound = ref(false)
const heading = ref('')
const segments = ref([])
const previewImage = ref(null)

// 会话级缓存：同一篇文章重复进入秒开，不重复请求
const postCache = new Map()

const BASE_DESC = 'c00per的博客：一个安静的小站，收集散落的字句与图像。'

const pad = (n) => String(n).padStart(2, '0')

const formatDate = (dateStr) => {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
      + ` ${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch { return '' }
}

// 若首行是 Markdown 标题（# ...），作为页面 H1 并从正文剔除，避免重复；否则无标题直接正文
const buildPost = (p) => {
  const lines = (p.content || '').split('\n')
  const headMatch = /^#{1,6}\s+(.+)$/.exec(lines[0] || '')
  let h = ''
  let body = p.content || ''
  if (headMatch) {
    h = headMatch[1].trim()
    body = lines.slice(1).join('\n')
  }
  return { heading: h, segments: splitByImages(body, p.images || []) }
}

const applySeo = (p, h) => {
  const text = markdownToText(String(p.content || '').replace(/\[img\]/g, ' '))
  const title = (h || text).slice(0, 45)
  const desc = (text.slice(0, 120) || BASE_DESC)
  applyRouteMeta({
    path: `/p/${p.slug}`,
    title: title || '一只碎片',
    description: desc,
    ogType: 'article',
    ldType: 'BlogPosting',
    article: { datePublished: p.created_at, dateModified: p.created_at, author: 'c00per' }
  })
}

const loadPost = async (slug) => {
  post.value = null
  notFound.value = false
  if (!slug) { notFound.value = true; return }

  // 会话缓存命中直接渲染，秒开
  let data = postCache.get(slug)
  if (!data) {
    const { data: d, error } = await supabase
      .from('posts')
      .select('id, slug, created_at, content, images')
      .eq('slug', slug)
      .single()
    if (error || !d) {
      notFound.value = true
      applyRouteMeta({ path: `/p/${slug}`, title: '文章不存在', description: BASE_DESC, noindex: true })
      return
    }
    data = d
    postCache.set(slug, data)
  }

  const { heading: h, segments: segs } = buildPost(data)
  post.value = data
  heading.value = h
  segments.value = segs
  applySeo(data, h)
}

const openImage = (src) => { previewImage.value = src }
const closeImage = () => { previewImage.value = null }
const goHome = () => { router.push('/') }

const handleKeydown = (e) => {
  if (e.key === 'Escape' && previewImage.value) closeImage()
}

onMounted(() => {
  loadPost(route.params.slug)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

watch(() => route.params.slug, (slug) => { if (slug) loadPost(slug) })
</script>

<style scoped>
.post-detail { max-width: 860px; }

.detail-head {
  margin-bottom: 2.25rem;
}

.detail-date {
  font-size: 0.8rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
}

.detail-title {
  font-family: var(--font-serif);
  font-size: 1.7rem;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.45;
  margin: 0.65rem 0 1.1rem;
}

.detail-nav {
  margin-top: 1.1rem;
}

.back-link {
  font-size: 0.85rem;
  color: var(--ink-3);
  transition: color 0.2s ease;
}
.back-link:hover { color: var(--accent); }

.detail-body {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 2rem 2rem 2.25rem;
  box-shadow: var(--shadow);
}

.detail-empty {
  color: var(--ink-3);
  font-size: 0.85rem;
}

.loading {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  padding: 4rem 0;
}
.loading-dot {
  width: 8px; height: 8px;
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

.empty { text-align: center; padding: 4rem 0; color: var(--ink-3); }
.empty-icon { font-size: 1.75rem; color: var(--accent); margin-bottom: 0.75rem; }
.empty-back { display: inline-block; margin-top: 1rem; }

/* 正文排版（Markdown 渲染结果） */
.detail-text {
  font-family: var(--font-serif);
  font-size: 1.05rem;
  line-height: 2;
  color: var(--ink);
  word-break: break-word;
}
.detail-text p { margin: 0.9rem 0; }
.detail-text h1,
.detail-text h2,
.detail-text h3,
.detail-text h4,
.detail-text h5,
.detail-text h6 {
  font-family: var(--font-serif);
  font-weight: 600;
  color: var(--ink);
  line-height: 1.4;
  margin: 1.7rem 0 0.8rem;
}
.detail-text h1 { font-size: 1.5rem; }
.detail-text h2 { font-size: 1.32rem; }
.detail-text h3 { font-size: 1.16rem; }
.detail-text h4 { font-size: 1.05rem; }
.detail-text ul,
.detail-text ol { margin: 0.75rem 0; padding-left: 1.6em; }
.detail-text li { margin: 0.3rem 0; }
.detail-text blockquote {
  margin: 1rem 0;
  padding: 0.4rem 0 0.4rem 1rem;
  border-left: 3px solid var(--accent);
  color: var(--ink-2);
  background: var(--bg-soft);
}
.detail-text code {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.86em;
  background: var(--bg-soft);
  padding: 0.15em 0.4em;
  border-radius: 4px;
}
.detail-text pre {
  margin: 1rem 0;
  padding: 0.9rem 1rem;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow-x: auto;
  line-height: 1.6;
}
.detail-text pre code { background: none; padding: 0; }
.detail-text hr { margin: 1.6rem 0; border: none; border-top: 1px solid var(--line); }
.detail-text table { border-collapse: collapse; width: 100%; margin: 1rem 0; font-size: 0.92em; }
.detail-text th,
.detail-text td { border: 1px solid var(--line); padding: 0.45rem 0.7rem; text-align: left; }
.detail-text th { background: var(--bg-soft); font-weight: 600; }
.detail-text img {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius);
  margin: 0.75rem 0;
  display: block;
  cursor: pointer;
}
.detail-text input[type='checkbox'] {
  vertical-align: -2px;
  margin-right: 0.35em;
  accent-color: var(--accent);
}
.detail-text a {
  color: #1a73e8;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(26, 115, 232, 0.35);
  word-break: break-all;
  transition: text-decoration-color 0.2s ease, color 0.2s ease;
}
.detail-text a:hover { color: #1952b8; text-decoration-color: currentColor; }

.detail-image {
  margin: 1.1rem 0;
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  background: var(--bg-soft);
}
.detail-image img { width: 100%; height: auto; display: block; }

/* 图片预览弹窗 */
.image-modal {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  padding: 2rem; background: rgba(25, 23, 21, 0.88);
  cursor: pointer;
}
.modal-content { position: relative; max-width: 92vw; max-height: 90vh; cursor: default; }
.modal-img {
  max-width: 92vw; max-height: 86vh; object-fit: contain;
  border-radius: var(--radius); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
  animation: modalIn 0.3s ease;
}
@keyframes modalIn {
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: scale(1); }
}
.modal-close {
  position: absolute; top: -46px; right: 0;
  width: 38px; height: 38px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.12); color: #fff;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.25s ease;
}
.modal-close:hover { background: rgba(255, 255, 255, 0.25); }
.modal-enter-active,
.modal-leave-active { transition: opacity 0.25s ease; }
.modal-enter-from,
.modal-leave-to { opacity: 0; }

@media (max-width: 860px) {
  .post-detail { max-width: 100%; }
  .detail-title { font-size: 1.45rem; }
  .detail-body { padding: 1.5rem 1.3rem 1.8rem; }
  .detail-text { font-size: 1rem; }
}
</style>