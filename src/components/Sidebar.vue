<template>
  <div class="sidebar">
    <!-- 高考倒计时 -->
    <div class="countdown-box">
      <div class="countdown-label">
        <span class="dot"></span>
        <span>距 2027 年高考</span>
      </div>
      <div class="countdown-nums">
        <div class="cd-cell">
          <span class="cd-num">{{ countdown.days }}</span>
          <span class="cd-unit">天</span>
        </div>
        <div class="cd-cell">
          <span class="cd-num">{{ pad(countdown.hours) }}</span>
          <span class="cd-unit">时</span>
        </div>
        <div class="cd-cell">
          <span class="cd-num">{{ pad(countdown.minutes) }}</span>
          <span class="cd-unit">分</span>
        </div>
        <div class="cd-cell">
          <span class="cd-num">{{ pad(countdown.seconds) }}</span>
          <span class="cd-unit">秒</span>
        </div>
      </div>
      <p class="countdown-hint">2027 年 6 月 7 日 08:00</p>
    </div>

    <!-- 导航 -->
    <nav class="nav">
      <router-link to="/" class="nav-item" exact-active-class="active">
        <span>首页</span>
        <span class="nav-sub">最近</span>
      </router-link>
      <router-link to="/archive" class="nav-item" active-class="active">
        <span>归档</span>
        <span class="nav-sub">时间轴</span>
      </router-link>
      <router-link to="/friends" class="nav-item" active-class="active">
        <span>友链</span>
        <span class="nav-sub">朋友</span>
      </router-link>
      <router-link to="/about" class="nav-item" active-class="active">
        <span>关于</span>
        <span class="nav-sub">技能与介绍</span>
      </router-link>
      <router-link to="/gaojiang" class="nav-item" active-class="active">
        <span>稿匠</span>
        <span class="nav-sub">AI 写作工作台</span>
      </router-link>
    </nav>

    <!-- 统计 -->
    <div class="stats">
      <div class="stat">
        <span class="stat-num">{{ postCount }}</span>
        <span class="stat-label">篇内容</span>
      </div>
      <div class="stat-sep"></div>
      <div class="stat">
        <span class="stat-num">{{ friendCount }}</span>
        <span class="stat-label">位朋友</span>
      </div>
      <div class="stat-sep"></div>
      <div class="stat">
        <span class="stat-num">{{ uptime.days }}</span>
        <span class="stat-label">天运行</span>
      </div>
    </div>

    <!-- 链接 -->
    <div class="links">
      <a href="mailto:3794825725@qq.com" class="link-item">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
        <span class="link-text">3794825725@qq.com</span>
      </a>
      <router-link to="/rss" class="link-item">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>
        <span class="link-text">订阅</span>
      </router-link>
      <button class="link-item random-btn" @click="goToRandomFriend" :disabled="friendList.length === 0">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
        <span class="link-text">随机友链</span>
      </button>
    </div>

    <!-- 版权与合规 -->
    <div class="legal">
      <p class="lg-head">© {{ year }} c00per</p>
      <p class="lg-row">站内图文采用 <b>CC BY-NC 4.0</b> 许可</p>
      <p class="lg-row">仅供学习交流 · 未经许可请勿商用或转载</p>
      <p class="lg-row">如涉侵权请来信删除：3794825725@qq.com</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { supabase } from '../lib/supabase'

const postCount = ref(0)
const friendCount = ref(0)
const friendList = ref([])
const year = new Date().getFullYear()

// 高考时间：2027-06-07 08:00 本地时间
const GAOKAO_TIME = new Date('2027-06-07T08:00:00+08:00').getTime()
// 上线时间：2026-08-08 10:55:26
const LAUNCH_TIME = new Date('2026-08-08T10:55:26+08:00').getTime()

const countdown = ref({ days: 0, hours: 0, minutes: 0, seconds: 0 })
const uptime = ref({ days: 0 })
let timer = null

const pad = (n) => String(n).padStart(2, '0')

const updateCountdown = () => {
  const now = Date.now()

  // 高考倒计时
  let diff = Math.max(0, GAOKAO_TIME - now)
  const days = Math.floor(diff / 86400000)
  diff -= days * 86400000
  const hours = Math.floor(diff / 3600000)
  diff -= hours * 3600000
  const minutes = Math.floor(diff / 60000)
  diff -= minutes * 60000
  const seconds = Math.floor(diff / 1000)
  countdown.value = { days, hours, minutes, seconds }

  // 运行天数
  const upDays = Math.max(0, Math.floor((now - LAUNCH_TIME) / 86400000))
  uptime.value = { days: upDays }
}

const loadCounts = async () => {
  const { count: pCount } = await supabase
    .from('posts')
    .select('*', { count: 'exact', head: true })
  postCount.value = pCount || 0

  const { data: friends } = await supabase
    .from('friends')
    .select('url')
    .eq('active', true)
  friendList.value = friends || []
  friendCount.value = friendList.value.length
}

const goToRandomFriend = () => {
  if (!friendList.value.length) return
  const idx = Math.floor(Math.random() * friendList.value.length)
  window.open(friendList.value[idx].url, '_blank')
}

onMounted(() => {
  updateCountdown()
  timer = setInterval(updateCountdown, 1000)
  loadCounts()
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* 高考倒计时 */
.countdown-box {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 1rem 1.1rem;
  background: var(--card);
  box-shadow: var(--shadow);
}

.countdown-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--ink-2);
  letter-spacing: 0.02em;
}

.countdown-label .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.countdown-nums {
  display: flex;
  justify-content: space-between;
  margin-top: 0.9rem;
}

.cd-cell {
  text-align: center;
  flex: 1;
}

.cd-num {
  display: block;
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.cd-unit {
  display: block;
  font-size: 0.675rem;
  color: var(--ink-3);
  margin-top: 0.2rem;
}

.countdown-hint {
  font-size: 0.7rem;
  color: var(--ink-3);
  text-align: center;
  margin-top: 0.75rem;
  letter-spacing: 0.02em;
}

/* 导航 */
.nav {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--line);
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 0.25rem;
  font-size: 0.9rem;
  color: var(--ink-2);
  border-bottom: 1px solid var(--line);
  transition: color 0.25s ease, padding 0.25s ease;
}

.nav-item:hover {
  color: var(--ink);
  padding-left: 0.5rem;
}

.nav-item.active {
  color: var(--accent);
  font-weight: 500;
}

.nav-sub {
  font-size: 0.7rem;
  color: var(--ink-3);
  letter-spacing: 0.05em;
}

/* 统计 */
.stats {
  display: flex;
  align-items: center;
  padding: 0.85rem 0.5rem;
  background: var(--bg-soft);
  border-radius: var(--radius);
}

.stat {
  flex: 1;
  text-align: center;
}

.stat-num {
  display: block;
  font-family: var(--font-serif);
  font-size: 1.3rem;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: 0.675rem;
  color: var(--ink-3);
}

.stat-sep {
  width: 1px;
  height: 26px;
  background: var(--line-strong);
}

/* 链接 */
.links {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.link-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--card);
  font-size: 0.8rem;
  color: var(--ink-2);
  text-align: left;
  transition: all 0.25s ease;
  cursor: pointer;
}

.link-item:hover {
  border-color: var(--line-strong);
  color: var(--ink);
  transform: translateY(-1px);
  box-shadow: var(--shadow);
}

.link-item svg {
  color: var(--accent);
  flex-shrink: 0;
}

.link-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 版权与合规 */
.legal {
  padding-top: 1rem;
  border-top: 1px dashed var(--line);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.lg-head {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-2);
  letter-spacing: 0.03em;
}

.lg-row {
  font-size: 0.72rem;
  color: var(--ink-3);
  line-height: 1.6;
}

.lg-row b {
  color: var(--ink-2);
  font-weight: 500;
}

@media (max-width: 860px) {
  /* 抽屉内导航保持纵向，间距更宽松 */
  .nav {
    border-top: none;
  }

  .nav-item {
    padding: 0.9rem 0.25rem;
  }
}
</style>
