<template>
  <div class="rss-page">
    <header class="page-head">
      <h1 class="page-title">订阅本站</h1>
      <p class="page-sub">不错过每一次更新 · 内容会悄悄来到你的阅读器里</p>
    </header>

    <!-- 第一步：复制地址 -->
    <section class="step">
      <div class="step-head">
        <span class="step-num">1</span>
        <h2 class="step-title">复制订阅地址</h2>
      </div>
      <p class="step-desc">点击下面的「复制」按钮，这一串地址就是你的“信箱”。</p>

      <div class="copy-box">
        <input
          :value="feedUrl"
          class="copy-input"
          readonly
          @focus="$event.target.select()"
        />
        <button class="copy-btn" :class="{ copied }" @click="copyFeed">
          {{ copied ? '已复制 ✓' : '复制' }}
          <svg v-if="!copied" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
      </div>
    </section>

    <!-- 第二步：选一种方式 -->
    <section class="step">
      <div class="step-head">
        <span class="step-num">2</span>
        <h2 class="step-title">选一种方式带回家</h2>
      </div>
      <p class="step-desc">完全不用明白 RSS 是什么，下面三招任选一招就能订阅。</p>

      <div class="ways">
        <!-- 方式 A：一键订阅（网页阅读器） -->
        <div class="way-card">
          <span class="way-tag">推荐 · 免安装</span>
          <h3 class="way-title">在线订阅器（不用装软件）</h3>
          <p class="way-text">点一下就到网上阅读器里，浏览器打开即可看，手机电脑都能用。</p>
          <div class="way-actions">
            <a
              class="way-btn primary"
              :href="`https://feedly.com/i/subscription/feed/${encodeURIComponent(feedUrl)}`"
              target="_blank"
              rel="noopener noreferrer"
            >用 Feedly 订阅</a>
            <a
              class="way-btn"
              :href="`https://www.inoreader.com/add_feed?feedUrl=${encodeURIComponent(feedUrl)}`"
              target="_blank"
              rel="noopener noreferrer"
            >用 Inoreader 订阅</a>
          </div>
        </div>

        <!-- 方式 B：粘贴到手机/电脑阅读器 -->
        <div class="way-card">
          <span class="way-tag">已有阅读器</span>
          <h3 class="way-title">在阅读器里添加本站</h3>
          <p class="way-text">
            如果你在用 <b>Folo、Reeder、RSSHub、小宇宙</b> 之类的阅读器，
            在里面新建一个订阅，然后粘贴第 1 步复制的地址即可。
          </p>
          <div class="how-tip">
            <span class="how-badge">怎么做</span>
            <span class="how-text">通常点「添加订阅」→ 粘贴地址 → 确认，完成。</span>
          </div>
        </div>

        <!-- 方式 C：直接订阅到邮箱 -->
        <div class="way-card">
          <span class="way-tag">最傻瓜</span>
          <h3 class="way-title">用邮箱接收提醒</h3>
          <p class="way-text">把地址发给邮箱订阅服务，每次更新都会推到你邮箱，和收信一样简单。</p>
          <div class="how-tip">
            <span class="how-badge">比如</span>
            <span class="how-text">Follow · Feedrabbit · Blogtrottr，注册后粘贴地址即可。</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 第三招：直达源文件 -->
    <section class="step">
      <div class="step-head">
        <span class="step-num">3</span>
        <h2 class="step-title">想直接看源？也可以</h2>
      </div>
      <p class="step-desc">
        好奇 RSS 长什么样的话，可以点开下面的链接看原始内容，浏览器可能显示成 XML（那很正常）。
      </p>
      <div class="raw-box">
        <a href="/rss.xml" target="_blank" rel="noopener" class="raw-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>
          打开订阅源 /rss.xml
        </a>
      </div>
    </section>

    <p class="foot-note">
      RSS 是一种很老但没被淘汰的标准：你把“信信箱”交给阅读器，它替你守着，
      一有新内容就自动收进你的订阅列表，不用每次亲自来逛。就这么简单。
    </p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

// 站点地址：部署后自动取当前域名；本地开发回退到官方地址
const feedUrl = computed(() => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return `${window.location.origin}/rss.xml`
  }
  return 'https://c00per.icu/rss.xml'
})

const copied = ref(false)
let copyTimer = null

const copyFeed = async () => {
  try {
    await navigator.clipboard.writeText(feedUrl.value)
  } catch (e) {
    // 剪贴板被禁时退化为选中文本
    const input = document.querySelector('.copy-input')
    if (input) {
      input.select()
      input.setSelectionRange(0, 99999)
    }
  }
  copied.value = true
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copied.value = false }, 2000)
}

onMounted(() => {})
</script>

<style scoped>
.rss-page {
  max-width: 860px;
}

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

/* 步骤 */
.step {
  margin-bottom: 2.4rem;
}

.step-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.6rem;
}

.step-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  flex-shrink: 0;
}

.step-title {
  font-family: var(--font-serif);
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--ink);
}

.step-desc {
  font-size: 0.85rem;
  color: var(--ink-2);
  line-height: 1.7;
  margin-bottom: 0.9rem;
}

/* 复制框 */
.copy-box {
  display: flex;
  gap: 0.6rem;
  align-items: stretch;
}

.copy-input {
  flex: 1;
  min-width: 0;
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--card);
  color: var(--ink);
  font-size: 0.82rem;
  font-family: var(--font-mono, ui-monospace, monospace);
  color-scheme: light dark;
}

.copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0 1rem;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #fff;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.25s ease;
}

.copy-btn:hover {
  filter: brightness(1.05);
}

.copy-btn.copied {
  background: #2e7d32;
  border-color: #2e7d32;
}

/* 订阅方式 */
.ways {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.9rem;
}

.way-card {
  padding: 1.25rem 1.3rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow);
  transition: all 0.25s ease;
}

.way-card:hover {
  border-color: var(--line-strong);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(33, 31, 28, 0.06);
}

.way-tag {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  margin-bottom: 0.6rem;
}

.way-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 0.4rem;
}

.way-text {
  font-size: 0.8rem;
  color: var(--ink-2);
  line-height: 1.7;
  margin-bottom: 0.9rem;
}

.way-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.way-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.9rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  font-size: 0.78rem;
  color: var(--ink-2);
  transition: all 0.25s ease;
}

.way-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.way-btn.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.way-btn.primary:hover {
  filter: brightness(1.05);
}

.how-tip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.7rem;
  background: var(--bg-soft);
  border-radius: var(--radius-sm);
}

.how-badge {
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--accent);
  flex-shrink: 0;
}

.how-text {
  font-size: 0.75rem;
  color: var(--ink-2);
  line-height: 1.5;
}

/* 源文件 */
.raw-box {
  padding: 0.9rem 1.1rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--bg-soft);
}

.raw-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
  color: var(--accent);
  transition: opacity 0.25s ease;
}

.raw-link:hover {
  opacity: 0.8;
}

.foot-note {
  margin-top: 0.5rem;
  padding: 1rem 1.2rem;
  font-size: 0.78rem;
  color: var(--ink-3);
  line-height: 1.8;
  border-left: 3px solid var(--accent);
  background: var(--bg-soft);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

@media (max-width: 860px) {
  .rss-page { max-width: 100%; }
  .page-title { font-size: 1.6rem; }
  .ways { grid-template-columns: 1fr; }
  .copy-box { flex-direction: column; gap: 0.5rem; }
  .copy-btn { justify-content: center; padding: 0.7rem; }
}
</style>