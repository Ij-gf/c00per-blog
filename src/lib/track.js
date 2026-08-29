// 访客上报：静默失败，绝不影响页面。
// 尽可能“深度、强力”地采集访客硬件/网络/环境信息，交由 visit 函数落库。
// 所有采集都带 try/catch，且拿不到的东西就跳过，绝不抛错。

const str = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '')

// 稳定访客 ID：跨页面/跨设备登录态不佳时，仍可用它估算唯一访客（存 localStorage）
// 若不可用（隐私/无存储）则用随机值，尽力而为。
function getVisitorId() {
  try {
    let id = localStorage.getItem('visitor_id')
    if (!id) {
      id = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      localStorage.setItem('visitor_id', id)
    }
    return id
  } catch (e) {
    return 'v-' + Math.random().toString(36).slice(2, 10)
  }
}
const VISITOR_ID = getVisitorId()

// 深度信息（client 端才能读取的部分）
const gatherDeep = async () => {
  const d = {}
  try {
    // ---- UA Client Hints（现代浏览器的精确平台/版本/架构/机型）----
    const uaData = navigator.userAgentData
    if (uaData) {
      d.platform = str(uaData.platform, 32)
      d.mobile = !!uaData.mobile
      d.brands = str((uaData.brands || []).map(b => `${b.brand} ${b.version}`).join(', '), 160)
      try {
        const h = await uaData.getHighEntropyValues(
          ['architecture', 'bitness', 'model', 'platformVersion', 'uaFullVersion', 'fullVersionList']
        )
        d.arch = str(h.architecture, 32)            // 如 x86 / arm
        d.bitness = str(h.bitness, 16)              // 如 64
        d.deviceModel = str(h.model, 64)            // 手机/平板机型
        d.platformVersion = str(h.platformVersion, 32)
        d.uaFullVersion = str(h.uaFullVersion, 64)
        d.fullVersionList = str((h.fullVersionList || []).map(b => `${b.brand} ${b.version}`).join(', '), 200)
      } catch (e) {}
    }
  } catch (e) {}

  try {
    // ---- 屏幕与方向 ----
    d.colorDepth = screen.colorDepth || 0
    d.pixelDepth = screen.pixelDepth || 0
    d.orientation = (screen.orientation && screen.orientation.type) || navigator.orientation || ''
    d.orientationAngle = (screen.orientation && screen.orientation.angle) ?? ''
  } catch (e) {}

  try {
    // ---- 触控与指针 ----
    d.maxTouchPoints = navigator.maxTouchPoints ?? 0
    d.touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    d.pointer = window.matchMedia('(pointer: coarse)').matches
      ? 'coarse'
      : window.matchMedia('(pointer: fine)').matches ? 'fine' : 'none'
  } catch (e) {}

  try {
    // ---- 系统偏好 ----
    d.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    d.colorScheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    d.forcedColors = window.matchMedia('(forced-colors: active)').matches
  } catch (e) {}

  try {
    // ---- 网络细节（除 effectiveType 外，还尽力拿下行速率/RTT/链类型）----
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection
    if (c) {
      d.netType = str(c.type, 24)          // wifi / cellular / ethernet / bluetooth ...
      d.effectiveType = str(c.effectiveType, 16)
      d.downlink = c.downlink != null ? c.downlink : ''
      d.downlinkMax = c.downlinkMax != null ? c.downlinkMax : ''
      d.rtt = c.rtt != null ? c.rtt : ''   // ms
      d.saveData = !!c.saveData
    }
  } catch (e) {}

  try {
    // ---- 隐私开关 / 插件 ----
    d.dnt = str(navigator.doNotTrack || navigator.msDoNotTrack || '', 16)
    d.plugins = navigator.plugins ? navigator.plugins.length : 0
  } catch (e) {}

  try {
    // ---- 图形能力（WebGL 厂商/渲染器/版本）----
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (gl) {
      d.webgl = true
      d.glVersion = str(gl.getParameter(gl.VERSION), 60)
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      if (dbg) {
        d.gpuVendor = str(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL), 80)
        d.gpu = str(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), 200)
      }
    } else {
      d.webgl = false
    }
    try { const gl2 = canvas.getContext('webgl2'); d.webgl2 = !!gl2 } catch (e) {}
  } catch (e) {}

  // ---- 异步补充：电池 / 存储 ----
  const jobs = []
  try {
    jobs.push(
      navigator.getBattery?.().then(b => {
        d.batteryLevel = Math.round((b.level ?? 0) * 100)
        d.batteryCharging = !!b.charging
      }).catch(() => {})
    )
  } catch (e) {}
  try {
    jobs.push(
      navigator.storage?.estimate?.().then(s => {
        d.storageQuota = s.quota || 0
        d.storageUsage = s.usage || 0
      }).catch(() => {})
    )
  } catch (e) {}
  try {
    jobs.push(
      navigator.permissions?.query?.({ name: 'notifications' })
        .then(p => { d.notifications = p.state || '' })
        .catch(() => {})
    )
  } catch (e) {}

  await Promise.allSettled(jobs)
  return d
}

const trackVisit = (path) => {
  try {
    let connection = ''
    let saveData = false
    if (navigator.connection) {
      connection = navigator.connection.effectiveType || ''
      saveData = !!navigator.connection.saveData
    }

    const payload = {
      path,
      visitor_id: VISITOR_ID,
      client: 'web',
      // UA 由服务端从请求头读取，这里补齐浏览器端才能拿到的信息
      language: navigator.language || navigator.userLanguage || '',
      screen: `${screen.width}x${screen.height}`, // 物理分辨率
      viewport: `${window.innerWidth}x${window.innerHeight}`, // 可视窗口
      dpr: window.devicePixelRatio || 1, // 屏幕缩放比
      cores: navigator.hardwareConcurrency || '', // CPU 逻辑核心数
      memory: navigator.deviceMemory || '', // 设备内存(GB)
      connection: connection ? (saveData ? `${connection}+省流` : connection) : '', // 网络类型
      online: navigator.onLine,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      referrer: document.referrer || '',
      title: document.title || ''
    }

    // 深度数据异步补齐后再上报（升级版：带上访客 ID / 端标识，进度条不阻塞渲染）
    gatherDeep().then(deep => {
      const full = {
        ...payload,
        deep: {
          ...deep,
          visitorId: VISITOR_ID,
          client: 'web',
          // 记录采样耗时与页面停留（毫秒，页面卸载前推送）
          loadTs: performance.now ? performance.now() : 0
        }
      }
      fire(full)
    }).catch(() => {
      // deep 采集失败时仍上报基础信息
      fire(payload)
    })
  } catch (e) {
    // 忽略上报失败
  }
}

// 统一上报：静默失败；keepalive 保证页面关闭前也能送达
function fire(body) {
  try {
    fetch('/.netlify/functions/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true
    }).catch(() => {})
  } catch (e) {
    /* 忽略 */
  }
}

export default trackVisit