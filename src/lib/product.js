// 产品「稿匠 · AI 小说创作工作台（本地授权版）」的集中配置。
// 购买链接与下载包地址尚未确定，这里统一留空：页面会自动显示「即将开放」，不会跳转到任何地址。
// 拿到正式地址后，只需在下面的字符串里填入以 http/https 开头的 URL，页面按钮即自动变为可用状态。

export const PRODUCT = {
  name: '稿匠',
  fullName: '稿匠 · AI 小说创作工作台',
  edition: '本地授权版',
  contactEmail: '3794825725@qq.com'
}

// 购买入口：首发特惠 / 个人买断 / 工作室版 / 代跑包
export const PURCHASE_LINKS = {
  launch: '',   // 首发特惠 ¥99（7 天 · 限 50 份）
  personal: '', // 个人买断 ¥149
  studio: '',   // 工作室版 ¥399 / 3 台
  runpack: ''   // 代跑包 ¥50
}

// 下载与启动相关：安装包与一键启动说明
export const DOWNLOAD_LINKS = {
  windows: '',   // Windows 安装包
  macos: '',     // macOS 版本（是否支持待核实）
  quickstart: '' // 一键启动说明 / 启动脚本
}

// 链接是否已经可以对外使用（为空或非 http(s) 一律视为未开放）
export function isLinkReady(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/i.test(url.trim())
}
