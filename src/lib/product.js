// 产品「稿匠 · AI 小说创作工作台（本地授权版）」的集中配置。
//
// 页面上的套餐、价格、支付二维码、领授权表单、客服联系方式与下载入口全部从这里读取。
// 上线购买通道只需要改这个文件，不需要动 Gaojiang.vue。
//
// 配置为空时的规则（页面会自动降级，不会出现空图或假链接）：
// - 支付二维码为空 → 购买流程停留在「购买通道准备中」，不渲染二维码；
// - 表单链接为空 → 「提交机器码」按钮禁用；
// - 下载链接为空 → 下载按钮显示「准备中」并禁用；
// - 客服联系方式全空 → 兜底提示「客服联系方式待填写」，不显示空行。

export const PRODUCT = {
  // 页面首屏主标题
  name: '稿匠',
  // 完整产品名，用于页面标题与结构化数据
  fullName: '稿匠 · AI 小说创作工作台',
  // 首屏版本标签；留空会显示一个空标签，不建议
  edition: '本地授权版'
}

// 客服联系方式：购买通道未配置时，页面把它当作唯一可用的兜底出口展示（可复制）。
// 至少填一项；留空的项不会在页面上出现。
export const CONTACT = {
  // 客服邮箱。留空则页面不显示邮箱，也不显示「邮件咨询」按钮。
  email: '3794825725@qq.com',
  // 客服微信号。留空则不显示微信；填写后页面提供一键复制，方便用户加好友。
  wechat: '',
  // 兜底说明，展示在联系方式下方；留空则整段不显示。不要写承诺收益、保证过审之类的话。
  note: '购买通道开放前，可以先来信登记，开放后按顺序通知。'
}

// 套餐与价格。
// 页面套餐卡、下单金额、SEO 结构化数据（JSON-LD）都由这里生成，改价只改这一处。
// 字段说明：
// - id：套餐唯一标识，不要重复；
// - name：套餐名；
// - kind：'license' 授权套餐 / 'addon' 附加服务（代跑包），决定卡片排在主区还是附加区；
// - price：现价（整数，人民币元），同时用于页面和 JSON-LD；
// - originalPrice：划线原价，没有就删掉这一行，不会渲染划线；
// - badge：卡片角标，没有就留空字符串；
// - desc：一句话说明，展示在价格下方；
// - features：卡片内的要点列表，建议 3 条以内；
// - featured：是否高亮（描边 + 首发色），只给一个套餐设 true；
// - default：是否默认选中，只给一个套餐设 true；全部为 false 时默认选第一个；
// - hidden：改为 true 即同时从页面与 JSON-LD 下架（首发结束/售罄时用）。
export const PLANS = [
  {
    id: 'launch',
    name: '首发特惠',
    kind: 'license',
    price: 99,
    originalPrice: 149,
    badge: '首发 7 天 · 限 50 份',
    desc: '前 50 份售完或 7 天结束，恢复标准价 ¥149。',
    features: [
      '1 台设备授权',
      '全部功能，买断使用',
      '首发用户小版本更新（期限待核实）'
    ],
    featured: true,
    default: true,
    hidden: false
  },
  {
    id: 'personal',
    name: '个人买断',
    kind: 'license',
    price: 149,
    badge: '',
    desc: '首发结束后的标准价，一台设备，长期使用。',
    features: [
      '1 台设备授权',
      '全部功能，买断使用',
      '大版本升级政策待核实'
    ],
    featured: false,
    default: false,
    hidden: false
  },
  {
    id: 'studio',
    name: '工作室版',
    kind: 'license',
    price: 399,
    badge: '',
    desc: '3 台设备，适合两三个人一起写的小组。',
    features: [
      '3 台设备授权',
      '共享设定圣经（协作细节待核实）',
      '优先答疑（待核实）'
    ],
    featured: false,
    default: false,
    hidden: false
  },
  {
    id: 'runpack',
    name: '代跑包',
    kind: 'addon',
    price: 50,
    badge: '',
    desc: '不想自己配环境：由作者远程协助安装配置，并用你的 Key 代跑指定章节。单包包含的章节数与交付周期待核实。',
    features: [
      '远程协助安装配置',
      '用你的 Key 代跑指定章节',
      '单包额度与售后范围待核实'
    ],
    featured: false,
    default: false,
    hidden: false
  }
]

// 支付二维码。
// qrImage 填 public/ 下的站内路径（以 / 开头，例如 '/gaojiang/pay-wechat.png'），
// 或完整的 https 图片地址；文件请放在 public/gaojiang/ 下，构建后会原样发布。
// 留空 → 第二步显示「二维码准备中」，不渲染任何二维码，也不会让用户转账。
export const PAYMENT = {
  qrImage: '',
  // 二维码图片的 alt 文案，方便无障碍与图片加载失败时识别。
  qrAlt: '稿匠购买支付二维码',
  // 付款说明。写清备注要求即可，不要写「保证收益」「包过审」等承诺。
  note: '付款时请在备注里留一个能联系到你的方式（邮箱或微信号），方便核对订单。'
}

// 领取授权用的外部表单（问卷/收集表）。
// 必须填完整 http(s) 地址；留空 → 第三步「提交机器码」按钮禁用，并显示「通道准备中」。
// 建议表单收集：机器码、所选套餐、付款凭证、联系方式；表单说明里写清发放时限。
export const FORM_LINKS = {
  license: ''
}

// 下载与启动相关。
// windows：Windows 安装包地址；可以是 public/ 下的站内路径（'/gaojiang/xxx.zip'），也可以是完整 http(s)。
//          留空 → 下载按钮禁用，安装步骤显示「准备中」。
// quickstart：一键启动说明/脚本地址，规则同上；留空 → 安装步骤只显示文字占位。
export const DOWNLOAD_LINKS = {
  windows: '',
  quickstart: ''
}

// 完整 http(s) 链接才视为可用（用于必须外跳的表单等地址）。
export function isLinkReady(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/i.test(url.trim())
}

// 站内 public 路径（/ 开头）或完整 http(s) 链接都视为可用。
// 用于二维码、安装包等静态资源：文件放 public/ 下时用 '/xxx' 形式，构建后原样发布。
export function isAssetReady(path) {
  if (typeof path !== 'string') return false
  const value = path.trim()
  return /^https?:\/\/\S+$/i.test(value) || /^\/[^\s]+$/.test(value)
}

// 支付二维码与安装包同一套规则。
export function isImageReady(path) {
  return isAssetReady(path)
}

// 未隐藏的套餐，页面与 JSON-LD 共用。
export function visiblePlans() {
  return PLANS.filter((plan) => !plan.hidden)
}

// 购买通道是否完整可用：二维码与领授权表单都配置好才算开放。
export function isPurchaseReady() {
  return isImageReady(PAYMENT.qrImage) && isLinkReady(FORM_LINKS.license)
}
