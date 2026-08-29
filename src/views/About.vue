<template>
  <div class="about" v-if="loaded">
    <!-- 展示图：自适应角落不含白边裁剪，完整呈现 -->
    <div class="about-photo">
      <img v-if="image" :src="image" alt="头像" class="photo-img" />
      <div v-else class="photo-fallback" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="11" r="5" stroke="currentColor" stroke-width="2"/><path d="M6 27c1.5-6 4.5-9 10-9s8.5 3 10 9" stroke="currentColor" stroke-width="2"/></svg>
      </div>
    </div>

    <header class="about-head">
      <h1 class="about-name">{{ name }}</h1>
      <p v-if="tagline" class="about-tagline">{{ tagline }}</p>
    </header>

    <div class="about-intro">
      <div class="intro-html" v-html="introHtml"></div>
    </div>

    <section class="about-skills" v-if="skills.length">
      <h2 class="skills-title">擅长的东西</h2>
      <div class="skills-grid">
        <span v-for="(s, i) in skills" :key="i" class="skill-chip">{{ s }}</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '../lib/supabase'
import { getCached, setCached } from '../lib/cache'
import { renderMarkdown } from '../lib/rich'

// 默认立即显示，不再等待接口返回，保证进入 2s 内可见
const loaded = ref(true)
const name = ref('c00per')
const tagline = ref('')
const intro = ref('')
const skills = ref([])
const image = ref('')

// 介绍支持 Markdown 渲染（加粗/列表/链接/标题等）
const introHtml = computed(() => renderMarkdown(intro.value))

const applyAbout = (data) => {
  const byKey = {}
  for (const row of data || []) byKey[row.key] = row.value || ''
  if (byKey.name) name.value = byKey.name
  if (byKey.tagline) tagline.value = byKey.tagline
  if (byKey.intro) intro.value = byKey.intro
  if (byKey.skills) {
    skills.value = byKey.skills
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
  }
  if (byKey.image) image.value = byKey.image
}

const loadAbout = async () => {
  // 缓存命中：直接用，秒开且切换页面回来不重复请求
  const cached = getCached('about')
  if (cached) {
    applyAbout(cached)
    return
  }

  const { data } = await supabase
    .from('about')
    .select('key, value')

  if (data) {
    setCached('about', data)
    applyAbout(data)
  }
}

onMounted(loadAbout)
</script>

<style scoped>
.about {
  max-width: 860px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 展示图：圆形头像，宽度自适应，图大不裁边 */
.about-photo {
  width: 100%;
  max-width: 340px;
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--card);
  box-shadow: var(--shadow);
}

.photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.photo-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-3);
  background: var(--bg-soft);
}

.about-head {
  margin-top: 2.25rem;
  text-align: center;
}

.about-name {
  font-family: var(--font-serif);
  font-size: 2rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.04em;
}

.about-tagline {
  margin-top: 0.6rem;
  font-size: 0.875rem;
  color: var(--ink-3);
  letter-spacing: 0.02em;
}

/* 个人介绍（Markdown 渲染） */
.about-intro {
  width: 100%;
  margin-top: 2.25rem;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.intro-html {
  width: 100%;
  font-family: var(--font-serif);
  font-size: 1rem;
  line-height: 2;
  color: var(--ink);
  word-break: break-word;
}

.intro-html p {
  margin-bottom: 1rem;
}
.intro-html p:last-child {
  margin-bottom: 0;
}

.intro-html h1,
.intro-html h2,
.intro-html h3,
.intro-html h4 {
  font-family: var(--font-serif);
  font-weight: 600;
  color: var(--ink);
  line-height: 1.4;
  margin: 1.6rem 0 0.8rem;
}
.intro-html h1 { font-size: 1.35rem; }
.intro-html h2 { font-size: 1.2rem; }
.intro-html h3 { font-size: 1.08rem; }

.intro-html ul,
.intro-html ol {
  margin: 0.75rem 0;
  padding-left: 1.6em;
}
.intro-html li {
  margin: 0.3rem 0;
}

.intro-html blockquote {
  margin: 1rem 0;
  padding: 0.4rem 0 0.4rem 1rem;
  border-left: 3px solid var(--accent);
  color: var(--ink-2);
  background: var(--bg-soft);
}

.intro-html code {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.86em;
  background: var(--bg-soft);
  padding: 0.15em 0.4em;
  border-radius: 4px;
}

.intro-html a {
  color: #1a73e8;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(26, 115, 232, 0.35);
  word-break: break-all;
  transition: text-decoration-color 0.2s ease, color 0.2s ease;
}
.intro-html a:hover {
  color: #1952b8;
  text-decoration-color: currentColor;
}

/* 技能 */
.about-skills {
  width: 100%;
  margin-top: 2.5rem;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.skills-title {
  font-family: var(--font-serif);
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 1.25rem;
}

.skills-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.skill-chip {
  padding: 0.42rem 0.9rem;
  font-size: 0.82rem;
  color: var(--ink-2);
  background: var(--card);
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  transition: all 0.2s ease;
}

.skill-chip:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
  transform: translateY(-1px);
}

@media (max-width: 860px) {
  .about-photo {
    max-width: 240px;
  }

  .about-name {
    font-size: 1.7rem;
  }

  .intro-html {
    font-size: 1.02rem;
  }
}
</style>