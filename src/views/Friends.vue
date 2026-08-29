<template>
  <div class="friends-page">
    <header class="page-head">
      <h1 class="page-title">友链</h1>
      <p class="page-sub">一些有趣的人和他们的角落</p>
    </header>

    <div v-if="loading" class="loading">
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
      <span class="loading-dot"></span>
    </div>

    <div v-else-if="friends.length > 0" class="friends-grid">
      <a
        v-for="friend in friends"
        :key="friend.id"
        :href="friend.url"
        target="_blank"
        rel="noopener noreferrer"
        class="friend-card"
      >
        <div class="friend-avatar">
          <img v-if="friend.avatar" :src="friend.avatar" :alt="friend.name" loading="lazy" />
          <span v-else class="avatar-fallback">{{ friend.name.charAt(0) }}</span>
        </div>
        <div class="friend-info">
          <h3 class="friend-name">{{ friend.name }}</h3>
          <p v-if="friend.description" class="friend-desc">{{ friend.description }}</p>
        </div>
        <span class="friend-arrow">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>
        </span>
      </a>
    </div>

    <div v-else class="empty">
      <p class="empty-icon">✦</p>
      <p>暂无友链</p>
    </div>

    <div class="apply-box">
      <p class="apply-title">申请友链</p>
      <p class="apply-desc">
        如果你也有自己的站点，欢迎来信交换友链。
        附上你的站点名称、地址、头像和一句话介绍即可。
      </p>
      <a href="mailto:3794825725@qq.com" class="apply-mail">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
        3794825725@qq.com
      </a>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabase'

const friends = ref([])
const loading = ref(true)

onMounted(async () => {
  const { data, error } = await supabase
    .from('friends')
    .select('*')
    .eq('active', true)
    .order('name')
  if (!error) {
    friends.value = data || []
  }
  loading.value = false
})
</script>

<style scoped>
.friends-page { max-width: 860px; }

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

.friends-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 0.9rem;
}

.friend-card {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1.1rem 1.25rem;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  transition: all 0.25s ease;
}

.friend-card:hover {
  border-color: var(--line-strong);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(33, 31, 28, 0.06);
}

.friend-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
}

.friend-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-fallback {
  font-family: var(--font-serif);
  font-size: 1.1rem;
  color: var(--accent);
  font-weight: 600;
}

.friend-info {
  flex: 1;
  min-width: 0;
}

.friend-name {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--ink);
  margin-bottom: 0.15rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.friend-card:hover .friend-name {
  color: var(--accent);
}

.friend-desc {
  font-size: 0.75rem;
  color: var(--ink-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.friend-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--ink-3);
  background: var(--bg-soft);
  flex-shrink: 0;
  transition: all 0.25s ease;
}

.friend-card:hover .friend-arrow {
  color: var(--accent);
  background: var(--accent-soft);
  transform: translate(2px, -2px);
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

/* 申请友链 */
.apply-box {
  margin-top: 2.5rem;
  padding: 1.5rem 1.75rem;
  background: var(--bg-soft);
  border-radius: var(--radius);
  border: 1px solid var(--line);
}

.apply-title {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 0.5rem;
}

.apply-desc {
  font-size: 0.825rem;
  color: var(--ink-2);
  line-height: 1.8;
}

.apply-mail {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.9rem;
  padding: 0.5rem 1rem;
  font-size: 0.8rem;
  color: var(--accent);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  transition: all 0.25s ease;
}

.apply-mail:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

@media (max-width: 860px) {
  .friends-page { max-width: 100%; }
  .page-title { font-size: 1.6rem; }
  .friends-grid { grid-template-columns: 1fr; }
}
</style>
