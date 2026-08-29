<template>
  <div class="not-found">
    <h1 class="nf-title">404</h1>
    <p class="nf-desc">这个页面不存在，或许它从未被写下</p>
    <router-link to="/" class="nf-back">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
      回到首页
    </router-link>
  </div>
</template>

<style scoped>
.not-found {
  max-width: 680px;
  text-align: center;
  padding: 5rem 1rem;
}

.nf-title {
  font-family: var(--font-serif);
  font-size: 4.5rem;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.05em;
}

.nf-desc {
  color: var(--ink-3);
  font-size: 0.9rem;
  margin: 0.75rem 0 2.25rem;
}

.nf-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 1.5rem;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  transition: all 0.25s ease;
}

.nf-back:hover {
  border-color: var(--line-strong);
  color: var(--accent);
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

@media (max-width: 860px) {
  .not-found { max-width: 100%; }
  .nf-title { font-size: 3.5rem; }
}
</style>
