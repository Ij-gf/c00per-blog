<template>
  <div class="app-wrapper" :class="{ 'menu-open': menuOpen }">
    <!-- 移动端菜单按钮 -->
    <button v-if="!isConsole" class="menu-btn" aria-label="打开菜单" @click="menuOpen = true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
    </button>

    <!-- 移动端抽屉遮罩 -->
    <Transition name="mask">
      <div v-if="menuOpen && !isConsole" class="drawer-mask" @click="menuOpen = false"></div>
    </Transition>

    <div class="app-container" :class="{ 'console-mode': isConsole }">
      <!-- 桌面侧边栏：控制台页面隐藏 -->
      <aside v-if="!isConsole" class="desktop-sidebar">
        <Sidebar />
      </aside>

      <!-- 移动端抽屉 -->
      <div v-if="!isConsole" class="drawer-panel" :class="{ open: menuOpen }">
        <button class="drawer-close" aria-label="关闭菜单" @click="menuOpen = false">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/></svg>
        </button>
        <Sidebar />
      </div>

      <main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <!-- 缓存首页组件：从文章详情返回时可秒开并恢复阅读位置 -->
            <keep-alive :include="['Home']">
              <component :is="Component" />
            </keep-alive>
          </transition>
        </router-view>
      </main>
    </div>
    <footer class="app-footer">
      <p>© {{ year }} · c00per</p>
    </footer>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './components/Sidebar.vue'

const year = new Date().getFullYear()
const menuOpen = ref(false)
const route = useRoute()

// 控制台页面：隐藏侧边栏、让内容占满更宽。
// 后台路径由环境变量 VITE_ADMIN_PATH 控制（与 router 中注册的一致），不硬编码。
const adminPath = (import.meta.env.VITE_ADMIN_PATH || '').trim()
const isConsole = computed(() => !!adminPath && route.path === (adminPath.startsWith('/') ? adminPath : `/${adminPath}`))

// 路由变化（侧边栏导航点击）后自动关闭移动端抽屉
watch(() => route.fullPath, () => {
  menuOpen.value = false
})
</script>

<style scoped>
.app-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-container {
  display: flex;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  padding: 4rem 2rem 2rem;
  gap: 3rem;
  flex: 1;
  align-items: flex-start;
}

/* 桌面侧边栏容器 */
.desktop-sidebar {
  position: sticky;
  top: 4rem;
  width: 280px;
  flex-shrink: 0;
}

.main-content {
  flex: 1;
  min-width: 0;
}

/* 控制台模式：隐藏侧边栏、内容占满更宽 */
.app-container.console-mode {
  max-width: 1240px;
  gap: 0;
}

.app-container.console-mode .main-content {
  width: 100%;
  max-width: 1240px;
}

.app-footer {
  text-align: center;
  padding: 2rem;
  font-size: 0.8rem;
  color: var(--ink-3);
  letter-spacing: 0.04em;
}

/* 移动端控件，桌面默认隐藏 */
.menu-btn,
.drawer-mask,
.drawer-panel,
.drawer-close {
  display: none;
}

/* 页面切换 */
.page-enter-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}

.page-leave-active {
  transition: opacity 0.15s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
}

@media (max-width: 860px) {
  .app-container {
    flex-direction: column;
    padding: 4.5rem 1rem 1.5rem;
    gap: 1.5rem;
  }

  /* 桌面侧边栏在移动端隐藏 */
  .desktop-sidebar {
    display: none;
  }

  /* 菜单按钮：固定左上角 */
  .menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    position: fixed;
    top: 0.75rem;
    left: 0.9rem;
    z-index: 900;
    width: 40px;
    height: 40px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: var(--card);
    color: var(--ink);
    box-shadow: var(--shadow);
  }

  /* 抽屉面板：独立于 Sidebar 组件的定位容器 */
  .drawer-panel {
    display: block;
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 1100;
    width: 300px;
    max-width: 84vw;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 4rem 1.5rem 2rem;
    background: #f7f6f3;
    border-right: 1px solid var(--line);
    transform: translateX(-100%);
    transition: transform 0.28s ease;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.08);
  }

  .drawer-panel.open {
    transform: translateX(0);
  }

  .drawer-close {
    display: flex;
    align-items: center;
    justify-content: center;
    position: absolute;
    top: 0.75rem;
    right: 0.9rem;
    width: 36px;
    height: 36px;
    border-radius: var(--radius-sm);
    color: var(--ink-2);
    transition: background 0.2s ease, color 0.2s ease;
  }

  .drawer-close:hover {
    background: var(--bg-soft);
    color: var(--ink);
  }

  .drawer-mask {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(25, 23, 21, 0.45);
  }

  .mask-enter-active,
  .mask-leave-active {
    transition: opacity 0.25s ease;
  }
  .mask-enter-from,
  .mask-leave-to {
    opacity: 0;
  }

  /* 打开抽屉时锁定背景滚动 */
  .menu-open {
    overflow: hidden;
  }
}
</style>