<template>
  <div class="archive-page">
    <header class="page-head">
      <h1 class="page-title">归档</h1>
      <p class="page-sub">按时间排列 · 共 {{ totalCount }} 条</p>
    </header>

    <div v-if="loading" class="loading">
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
    </div>

    <div v-else-if="years.length > 0" class="timeline">
      <section v-for="year in years" :key="year.label" class="year-section">
        <div class="year-row">
          <h2 class="year-label">{{ year.label }}</h2>
          <span class="year-count">{{ year.count }} 条</span>
        </div>

        <div v-for="month in year.months" :key="month.label" class="month-group">
          <h3 class="month-label">{{ month.label }}</h3>

          <div v-for="day in month.days" :key="day.label" class="day-group">
            <div class="day-row">
              <span class="day-dot"></span>
              <span class="day-label">{{ day.label }}</span>
            </div>

            <div
              v-for="item in day.items"
              :key="item.id"
              class="time-item"
              role="button"
              tabindex="0"
              @click="openPostDetail(item.id)"
              @keydown.enter="openPostDetail(item.id)"
            >
              <div class="time-top">
                <span class="time-mark">{{ item.time }}</span>
                <span class="time-hint">{{ item.words }} 字</span>
              </div>
              <p v-if="item.hasText" class="time-preview">{{ item.preview }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="empty">
      <p class="empty-icon">✦</p>
      <p>还没有归档记录</p>
    </div>

    <!-- 完整文章弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="activePost" class="post-modal" @click="closePostDetail">
          <div class="post-modal-content" @click.stop>
            <div class="modal-header">
              <time class="modal-date">{{ formatFullDate(activePost.created_at) }}</time>
              <button class="modal-close" @click="closePostDetail" aria-label="关闭">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div class="modal-body" @click="onModalBodyClick">
              <template v-for="(segment, si) in getPostSegments(activePost)" :key="si">
                <div v-if="segment.type === 'text'" class="modal-text" v-html="segment.content"></div>
                <div v-else class="modal-image" @click="openImage(segment.src)">
                  <img :src="segment.src" alt="图片" />
                </div>
              </template>
              <div v-if="isImageOnly(activePost)" class="modal-text image-only">（仅图片）</div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 图片预览弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="previewImage" class="image-modal" @click="closeImage">
          <div class="image-modal-content" @click.stop>
            <img :src="previewImage" alt="预览" class="image-modal-img" />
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { supabase } from '../lib/supabase'
import { getCached, setCached } from '../lib/cache'
import { renderMarkdown, markdownToText } from '../lib/rich'

const entries = ref([])
const loading = ref(true)
const activePost = ref(null)
const postLoading = ref(false)
const previewImage = ref(null)

// 已拉取的完整文章缓存：二次打开直接秒开，不重复请求
const postFullCache = new Map()

const pad = (n) => String(n).padStart(2, '0')

// 按 年 > 月 > 日 分组
const years = computed(() => {
  const yearMap = new Map()

  for (const entry of entries.value) {
    const d = new Date(entry.created_at)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    const day = d.getDate()

    if (!yearMap.has(y)) yearMap.set(y, { label: y, count: 0, monthMap: new Map() })
    const yearObj = yearMap.get(y)
    yearObj.count++

    if (!yearObj.monthMap.has(m)) yearObj.monthMap.set(m, { label: `${m} 月`, dayMap: new Map() })
    const monthObj = yearObj.monthMap.get(m)

    if (!monthObj.dayMap.has(day)) monthObj.dayMap.set(day, [])
    // 只取纯文字做预览：先剔除图片占位标记，再用 markdownToText 从 Markdown 提取纯文字
    const text = markdownToText(String(entry.content || '').replace(/\[img\]/g, ' '))
    const hasText = text.length > 0
    // 前 50 字预览；纯图片（无文字）时为空，节点只显示时间
    const preview = hasText ? (text.length > 50 ? text.slice(0, 50) + '…' : text) : ''
    monthObj.dayMap.get(day).push({
      id: entry.id,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      words: text.length,
      hasText,
      preview
    })
  }

  const result = []
  for (const [, yearObj] of [...yearMap.entries()].sort((a, b) => b[0] - a[0])) {
    const months = []
    for (const [, monthObj] of [...yearObj.monthMap.entries()].sort((a, b) => b[0] - a[0])) {
      const days = []
      for (const [dayLabel, items] of [...monthObj.dayMap.entries()].sort((a, b) => b[0] - a[0])) {
        days.push({ label: `${dayLabel} 日`, items })
      }
      months.push({ label: monthObj.label, days })
    }
    result.push({ label: yearObj.label, count: yearObj.count, months })
  }
  return result
})

const totalCount = computed(() => entries.value.length)

// 按段落切分文本与图片，用于弹窗内完整渲染；post 为点击后按需拉取的完整文章
const getPostSegments = (post) => {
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

const isImageOnly = (post) => {
  const segments = getPostSegments(post)
  return segments.length === 0 || segments.every(s => s.type === 'image')
}

const formatFullDate = (dateStr) => {
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) +
    ` ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const openPostDetail = async (id) => {
  // 已缓存则直接秒开
  if (postFullCache.has(id)) {
    activePost.value = postFullCache.get(id)
    return
  }
  postLoading.value = true
  const { data, error } = await supabase
    .from('posts')
    .select('id, created_at, content, images')
    .eq('id', id)
    .single()
  postLoading.value = false
  if (!error && data) {
    postFullCache.set(id, data)
    activePost.value = data
  }
}

const closePostDetail = () => { activePost.value = null }
const openImage = (src) => { previewImage.value = src }
const closeImage = () => { previewImage.value = null }

// 弹窗内 Markdown 语法图片（![]()）也支持点击放大预览
const onModalBodyClick = (e) => {
  const t = e.target
  if (t && t.tagName === 'IMG' && t.src) openImage(t.src)
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') {
    if (previewImage.value) closeImage()
    else if (activePost.value) closePostDetail()
  }
}

const loadEntries = async () => {
  loading.value = true
  // 时间轴只拉文字，不携带 base64 大图，大幅降低归档页首屏体积；点开某篇时再按需取图
  const cached = getCached('archive_timeline_v3')
  if (cached) {
    entries.value = cached
    loading.value = false
    return
  }
  const { data, error } = await supabase
    .from('posts')
    .select('id, created_at, content')
    .order('created_at', { ascending: false })
  if (!error) {
    entries.value = data || []
    setCached('archive_timeline_v3', data || [])
  }
  loading.value = false
}

onMounted(() => {
  loadEntries()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.archive-page { max-width: 860px; }

.page-head {
  margin-bottom: 2.5rem;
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

.loading {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  padding: 4rem 0;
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

/* 时间轴 */
.year-section {
  margin-bottom: 3rem;
}

.year-row {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.year-label {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.year-count {
  font-size: 0.75rem;
  color: var(--ink-3);
  letter-spacing: 0.03em;
}

.month-group {
  margin-left: 0.5rem;
  margin-bottom: 1.5rem;
}

.month-label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink-2);
  margin-bottom: 0.75rem;
}

.day-group {
  position: relative;
  margin-left: 0.35rem;
  padding-left: 1.5rem;
  padding-bottom: 0.5rem;
}

/* 竖线 */
.day-group::before {
  content: '';
  position: absolute;
  left: 3px;
  top: 6px;
  bottom: -6px;
  width: 1px;
  background: var(--line);
}

.day-group:last-child::before {
  bottom: 6px;
}

.day-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
}

.day-dot {
  position: absolute;
  left: 0;
  top: 5px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
}

.day-label {
  font-size: 0.825rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.time-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 0.5rem 0.85rem;
  margin-bottom: 0.3rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.25s ease;
}
.time-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.time-item:hover {
  background: var(--card);
  border-color: var(--line);
  box-shadow: var(--shadow);
}

.time-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.time-mark {
  font-size: 0.9rem;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
}

.time-item:hover .time-mark {
  color: var(--accent);
}

.time-hint {
  font-size: 0.725rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

/* 节点上展示前 50 字预览，最多两行省略 */
.time-preview {
  margin: 0;
  font-size: 0.82rem;
  color: var(--ink-2);
  line-height: 1.6;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.time-item:hover .time-preview {
  color: var(--ink);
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

/* 完整文章弹窗 */
.post-modal,
.image-modal {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: rgba(25, 23, 21, 0.86);
  cursor: pointer;
  overflow-y: auto;
}

.post-modal-content,
.image-modal-content {
  position: relative;
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
  cursor: default;
  width: 100%;
  max-width: 620px;
  max-height: 86vh;
  overflow-y: auto;
  animation: modalIn 0.28s ease;
}

.post-modal-content {
  padding: 1.75rem 1.75rem 2rem;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--line);
}

.modal-date {
  font-size: 0.825rem;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-2);
  transition: all 0.25s ease;
  flex-shrink: 0;
}

.modal-close:hover {
  background: var(--bg-soft);
  color: var(--ink);
}

.modal-body {
  font-family: var(--font-serif);
  font-size: 1.02rem;
  line-height: 2;
  color: var(--ink);
  word-break: break-word;
}

.modal-text {
  margin: 0;
  line-height: 1.9;
}

.modal-text p { margin: 0.9rem 0; }

.modal-text h1,
.modal-text h2,
.modal-text h3,
.modal-text h4,
.modal-text h5,
.modal-text h6 {
  font-family: var(--font-serif);
  font-weight: 600;
  color: var(--ink);
  line-height: 1.4;
  margin: 1.6rem 0 0.8rem;
}
.modal-text h1 { font-size: 1.45rem; }
.modal-text h2 { font-size: 1.3rem; }
.modal-text h3 { font-size: 1.15rem; }
.modal-text h4 { font-size: 1.05rem; }

/* 弹窗正文里的列表 */
.modal-text ul,
.modal-text ol {
  margin: 0.75rem 0;
  padding-left: 1.6em;
}

.modal-text li {
  margin: 0.3rem 0;
}

/* 弹窗内 Markdown 语法图片（![]()）+ 任务列表勾选框 */
.modal-text img {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius);
  margin: 0.75rem 0;
  display: block;
  cursor: pointer;
}

.modal-text input[type='checkbox'] {
  vertical-align: -2px;
  margin-right: 0.35em;
  accent-color: var(--accent);
}

.modal-text blockquote {
  margin: 1rem 0;
  padding: 0.4rem 0 0.4rem 1rem;
  border-left: 3px solid var(--accent);
  color: var(--ink-2);
  background: var(--bg-soft);
}

.modal-text code {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.86em;
  background: var(--bg-soft);
  padding: 0.15em 0.4em;
  border-radius: 4px;
}

.modal-text pre {
  margin: 1rem 0;
  padding: 0.9rem 1rem;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow-x: auto;
  line-height: 1.6;
}

.modal-text pre code {
  background: none;
  padding: 0;
}

.modal-text hr {
  margin: 1.6rem 0;
  border: none;
  border-top: 1px solid var(--line);
}

.modal-text table {
  border-collapse: collapse;
  width: 100%;
  margin: 1rem 0;
  font-size: 0.92em;
}

.modal-text th,
.modal-text td {
  border: 1px solid var(--line);
  padding: 0.45rem 0.7rem;
  text-align: left;
}

.modal-text th {
  background: var(--bg-soft);
  font-weight: 600;
}

.modal-text a {
  color: #1a73e8;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(26, 115, 232, 0.35);
  word-break: break-all;
  transition: text-decoration-color 0.2s ease, color 0.2s ease;
}

.modal-text a:hover {
  color: #1952b8;
  text-decoration-color: currentColor;
}

.modal-text.image-only {
  color: var(--ink-3);
  font-family: var(--font-sans);
  font-size: 0.85rem;
}

.modal-image {
  margin: 1rem 0;
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  background: var(--bg-soft);
}

.modal-image img {
  width: 100%;
  height: auto;
  display: block;
}

/* 图片预览弹窗 */
.image-modal-content {
  background: none;
  box-shadow: none;
  max-width: 92vw;
  width: auto;
  overflow: visible;
}
.image-modal-content .image-modal-img {
  max-width: 92vw;
  max-height: 86vh;
  object-fit: contain;
  border-radius: var(--radius);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
}
.image-modal-content .modal-close {
  position: absolute;
  top: -46px;
  right: 0;
  width: 38px;
  height: 38px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}
.image-modal-content .modal-close:hover {
  background: rgba(255, 255, 255, 0.26);
  color: #fff;
}

@keyframes modalIn {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.22s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 860px) {
  .archive-page { max-width: 100%; }
  .page-title { font-size: 1.6rem; }
  .post-modal,
  .image-modal { padding: 1rem; }
  .post-modal-content { max-width: 100%; padding: 1.25rem 1.1rem 1.5rem; }
  .modal-body { font-size: 0.975rem; }
}
</style>
