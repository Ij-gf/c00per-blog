// 会话级数据缓存：跨页面共享，避免每次切换路由都重新请求 Supabase。
// 同一会话内多次访问同一数据源，5 分钟内直接读缓存，实现页面切换秒开。

const cache = new Map()

const DEFAULT_TTL = 5 * 60 * 1000 // 5 分钟

export function getCached(key, ttl = DEFAULT_TTL) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > ttl) {
    cache.delete(key)
    return null
  }
  return entry.data
}

export function setCached(key, data) {
  cache.set(key, { data, ts: Date.now() })
}

export function clearCache() {
  cache.clear()
}