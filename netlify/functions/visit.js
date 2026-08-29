import { createClient } from '@supabase/supabase-js'

// 从 UA 解析浏览器/操作系统/设备类型（纯正则，极简无依赖）
function parseUA(ua) {
  if (!ua) return { browser: '', os: '', device: '' }
  ua = ua.toLowerCase()
  const res = { browser: '', os: '', device: '' }

  // 设备类型：先判移动端
  const isMobile = /mobile|iphone|ipad|android|phone/i.test(ua)
  const isTablet = /ipad|tablet/i.test(ua) && !/mobile/i.test(ua) && /ipad/i.test(ua)
  if (isTablet) res.device = '平板'
  else if (isMobile) res.device = '手机'
  else res.device = '桌面'

  // 操作系统
  if (/windows nt 10/i.test(ua)) res.os = 'Windows 10/11'
  else if (/windows nt 6\.3/i.test(ua)) res.os = 'Windows 8.1'
  else if (/windows nt 6\.1/i.test(ua)) res.os = 'Windows 7'
  else if (/windows/i.test(ua)) res.os = 'Windows'
  else if (/iphone/.test(ua) || /ipad/.test(ua)) res.os = 'iOS'
  else if (/mac os x/i.test(ua)) res.os = 'macOS'
  else if (/android/i.test(ua)) res.os = 'Android'
  else if (/linux/i.test(ua)) res.os = 'Linux'
  else if (/ubuntu|debian|fedora/i.test(ua)) res.os = 'Linux'

  // 浏览器（注意顺序：先 Edge/Opera，再 Chrome/Safari/Firefox）
  if (/edg(e|a|ios)?\//.test(ua)) res.browser = 'Edge'
  else if (/opr\/|opera/.test(ua)) res.browser = 'Opera'
  else if (/vivaldi\//.test(ua)) res.browser = 'Vivaldi'
  else if (/chrome\/|crios\//.test(ua)) res.browser = 'Chrome'
  else if (/firefox\/|fxios\//.test(ua)) res.browser = 'Firefox'
  else if (/safari\//.test(ua) && !/chrome/i.test(ua)) res.browser = 'Safari'
  else if (/micromessenger/.test(ua)) res.browser = '微信内置'
  else if (/qqbrowser/.test(ua)) res.browser = 'QQ 浏览器'
  else res.browser = '未知'

  return res
}

// 规范化 IP：Netlify 优先用 x-nf-client-connection-ip；IPv4-mapped 去 ::ffff: 前缀
function extractIP(req) {
  let raw =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for') ||
    ''
  let ip = raw.split(',')[0].trim()
  if (ip.startsWith('::ffff:')) ip = ip.slice(7)
  return ip
}

// 深度信息白名单清洗：只保留已知字段并限制长度，防止被塞入异常数据
function cleanDeep(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out = {}
  const textKeys = ['platform', 'osName', 'brand', 'model', 'deviceModel', 'screenSize', 'brands', 'arch', 'bitness', 'platformVersion', 'uaFullVersion', 'fullVersionList', 'orientation', 'pointer', 'colorScheme', 'netType', 'effectiveType', 'dnt', 'glVersion', 'gpu', 'gpuVendor', 'notifications', 'visitorId', 'client']
  const boolKeys = ['mobile', 'touch', 'reducedMotion', 'saveData', 'forcedColors', 'webgl', 'webgl2', 'batteryCharging']
  const numKeys = ['colorDepth', 'pixelDepth', 'orientationAngle', 'maxTouchPoints', 'downlink', 'downlinkMax', 'rtt', 'plugins', 'batteryLevel', 'storageQuota', 'storageUsage', 'loadTs']
  for (const k of textKeys) if (typeof raw[k] === 'string') out[k] = raw[k].slice(0, 200)
  for (const k of boolKeys) if (typeof raw[k] === 'boolean') out[k] = raw[k]
  for (const k of numKeys) { const v = raw[k]; if (typeof v === 'number' && isFinite(v)) out[k] = v }
  return Object.keys(out).length ? out : null
}

export default async (req, context) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
    )

    const userAgent = req.headers.get('user-agent') || ''
    const parsed = parseUA(userAgent)
    const ip = extractIP(req)

    // 解析请求体（浏览器端信息）
    let path = '/'
    let language = ''
    let screen = ''
    let viewport = ''
    let timezone = ''
    let referrer = req.headers.get('referer') || ''
    let pageTitle = ''
    let dpr = null
    let cores = null
    let memory = null
    let connection = ''
    let online = null
    let deep = null
    let visitor_id = null
    let client = ''
    try {
      const body = await req.json()
      if (body) {
        if (typeof body.path === 'string' && body.path.length < 200) path = body.path
        if (typeof body.language === 'string') language = body.language.slice(0, 32)
        if (typeof body.screen === 'string') screen = body.screen.slice(0, 32)
        if (typeof body.viewport === 'string') viewport = body.viewport.slice(0, 32)
        if (typeof body.timezone === 'string') timezone = body.timezone.slice(0, 64)
        if (typeof body.referrer === 'string' && body.referrer) referrer = body.referrer
        if (typeof body.title === 'string') pageTitle = body.title.slice(0, 120)
        if (typeof body.dpr === 'number' && isFinite(body.dpr)) dpr = body.dpr
        if (typeof body.cores === 'number' && isFinite(body.cores)) cores = body.cores
        if (typeof body.memory === 'number' && isFinite(body.memory)) memory = body.memory
        if (typeof body.connection === 'string') connection = body.connection.slice(0, 32)
        if (typeof body.online === 'boolean') online = body.online
        if (typeof body.visitor_id === 'string') visitor_id = body.visitor_id.slice(0, 96)
        if (typeof body.client === 'string') client = body.client.slice(0, 16)
        deep = cleanDeep(body.deep)
      }
    } catch (e) { /* 无 body 时忽略 */ }

    // 截断原始 UA，避免超长
    const deviceRaw = userAgent.slice(0, 250)

    const baseRow = {
      ip,
      path,
      device: deviceRaw, // 原始 UA 保留
      browser: parsed.browser, // 解析后的浏览器
      os: parsed.os, // 操作系统
      device_type: parsed.device, // 手机/平板/桌面
      language,
      screen,
      viewport,
      dpr,
      cores,
      memory_gb: memory,
      connection,
      online,
      timezone,
      referrer: referrer.slice(0, 250),
      page_title: pageTitle,
      visited_at: new Date().toISOString()
    }
    if (visitor_id) baseRow.visitor_id = visitor_id
    if (client) baseRow.client = client

    // 渐进插入：带完整 extra → 缺 extra 列 → 又缺 visitor_id/client 列，逐步退回兜底，
    // 保证不同表结构都能写入，绝不因某列缺失而整条失败。
    const rowWithDeep = deep ? { ...baseRow, extra: deep } : baseRow
    const isMissingCol = (msg) => {
      const m = (msg || '').toLowerCase()
      return m.includes('column') || m.includes('extra') || m.includes('visitor') || m.includes('does not exist')
    }

    let error = null
    const r1 = await supabase.from('visits').insert(rowWithDeep)
    if (!r1.error) return okResponse(200, corsHeaders)
    error = r1.error

    if (isMissingCol(error.message)) {
      const r2 = await supabase.from('visits').insert(baseRow)
      if (!r2.error) return okResponse(200, corsHeaders)
      error = r2.error

      if (isMissingCol(error.message) && (baseRow.visitor_id !== undefined || baseRow.client !== undefined)) {
        const fallback = { ...baseRow }
        delete fallback.visitor_id
        delete fallback.client
        const r3 = await supabase.from('visits').insert(fallback)
        if (!r3.error) return okResponse(200, corsHeaders)
        error = r3.error
      }
    }

    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}

// 成功响应
function okResponse(status, corsHeaders) {
  return new Response(JSON.stringify({ ok: true }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}