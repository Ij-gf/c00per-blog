// 路由级 SEO：按页面动态写 <title> / description / canonical / Open Graph / JSON-LD
// 幂等更新：同名标签不存在则创建，存在则替换，避免重复堆积。

const BASE = 'https://c00per.icu'
const SITE_NAME = 'c00per'
const SITE_BRAND = 'c00per的博客'
const SITE_DESC = 'c00per的博客：一个安静的小站，收集散落的字句与图像。'

function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute('name', name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setProperty(prop, content) {
  let el = document.head.querySelector(`meta[property="${prop}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute('property', prop)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function setJsonLd(id, obj) {
  let el = document.getElementById(id)
  if (!el) {
    el = document.createElement('script')
    el.type = 'application/ld+json'
    el.id = id
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(obj)
}

export function applyRouteMeta(meta = {}) {
  const path = meta.path || '/'
  const url = BASE + path

  const title = meta.title
    ? (meta.title === SITE_BRAND ? meta.title : `${meta.title} · ${SITE_NAME}`)
    : SITE_BRAND
  const desc = meta.description || SITE_DESC
  const noindex = !!meta.noindex
  const article = meta.article || null

  document.title = title
  setMeta('description', desc)
  setMeta('robots', noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large')
  setLink('canonical', url)

  setProperty('og:site_name', SITE_NAME)
  setProperty('og:type', article ? 'article' : (meta.ogType || 'website'))
  setProperty('og:title', title)
  setProperty('og:description', desc)
  setProperty('og:url', url)
  setProperty('og:image', meta.image || `${BASE}/logo.svg`)
  if (article && article.datePublished) setProperty('og:article:published_time', article.datePublished)

  const ld = {
    '@context': 'https://schema.org',
    '@type': meta.ldType || (article ? 'BlogPosting' : 'WebPage'),
    name: title,
    headline: title,
    description: desc,
    url,
    inLanguage: 'zh-CN',
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: BASE }
  }
  if (article) {
    if (article.datePublished) ld.datePublished = article.datePublished
    if (article.dateModified) ld.dateModified = article.dateModified
    ld.author = { '@type': 'Person', name: article.author || SITE_NAME }
    ld.image = meta.image || `${BASE}/logo.svg`
    ld.mainEntityOfPage = url
  }
  // 页面可追加结构化数据字段（如产品页的 brand / offers）
  if (meta.ld && typeof meta.ld === 'object') Object.assign(ld, meta.ld)
  setJsonLd('page-jsonld', ld)
}