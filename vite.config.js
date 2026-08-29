import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    open: true
  },
  build: {
    // 把体积较大的依赖（supabase）单独分包，配合缓存头，二次访问几乎秒开
    rollupOptions: {
      output: {
        manualChunks: {
          supabase: ['@supabase/supabase-js'],
          vue: ['vue', 'vue-router']
        }
      }
    },
    chunkSizeWarningLimit: 700,
    target: 'es2018'
  }
})