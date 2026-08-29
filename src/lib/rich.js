// 富文本 / Markdown 安全渲染工具。
// - renderRich       ：渲染旧式富文本 HTML（纯显示兼容保留）
// - renderMarkdown   ：把 Markdown 解析为安全 HTML（写作与显示端统一入口）
// - markdownToText   ：从 Markdown 提取纯文本（归档时间轴预览用）
// 图片不在本模块渲染，由各视图的 splitByImages 分离为独立节点，以保留「点击放大」逻辑。
// 渲染结果一律经过白名单净化，防止任意 HTML / 脚本注入。

import { marked } from 'marked'

// 允许保留的白名单标签：行内排版 + Markdown/GFM 块级（标题/段落/引用/代码/表格/图片/任务列表）
const ALLOWED_TAGS = [
  'B', 'STRONG', 'I', 'EM', 'U', 'MARK', 'CODE', 'SPAN', 'FONT', 'BIG', 'SMALL', 'DEL',
  'A', 'BR', 'HR', 'IMG', 'INPUT',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'DIV',
  'UL', 'OL', 'LI',
  'BLOCKQUOTE', 'PRE',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'
]

const isAllowedTag = (tagName) => ALLOWED_TAGS.includes(tagName)

// 每个标签允许保留的属性白名单；其余一律删除，杜绝 onclick/onerror 等
const ATTR_MAP = {
  SPAN: ['style'],
  FONT: ['color', 'size', 'style'],
  A: ['href', 'target', 'rel'],
  CODE: ['class'],
  IMG: ['src', 'alt'], // IMG 不在白名单内，此处预留（当前图片走独立节点）
  INPUT: ['type', 'checked', 'disabled'],
  TH: ['align'],
  TD: ['align']
}

// 只保留安全样式（颜色 + 字号）
function cleanStyle(value) {
  const allowed = []
  const mColor = value.match(/color\s*:\s*[^;]+/i)
  const mSize = value.match(/font-size\s*:\s*[^;]+/i)
  if (mColor) allowed.push(mColor[0].trim())
  if (mSize) allowed.push(mSize[0].trim())
  return allowed.join('; ')
}

// 校验单个元素：保留白名单标签及允许属性；非白名单标签退化为文本
function pruneElement(el) {
  if (!isAllowedTag(el.tagName)) {
    const txt = document.createTextNode(el.textContent)
    el.replaceWith(txt)
    return txt
  }

  const allowedAttrs = ATTR_MAP[el.tagName] || []
  for (const attr of Array.from(el.attributes)) {
    const name = attr.name
    const value = attr.value
    if (!allowedAttrs.includes(name)) {
      el.removeAttribute(name)
      continue
    }
    // style 只保留 color 和 font-size
    if (name === 'style') {
      const cleaned = cleanStyle(value)
      if (cleaned) el.setAttribute('style', cleaned)
      else el.removeAttribute('style')
    }
    // 代码块语言 class（hljs）等仅保留安全值
    if (name === 'class' && /[\s"'<>]/.test(value)) el.removeAttribute(name)
  }

  // 链接强制新窗口打开 + 安全 rel
  if (el.tagName === 'A' && el.getAttribute('href')) {
    el.setAttribute('target', '_blank')
    el.setAttribute('rel', 'noopener noreferrer')
  }

  return el
}

// 递归清理节点树
function walk(root) {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const kept = pruneElement(child)
      if (kept && kept.nodeType === Node.ELEMENT_NODE) walk(kept)
    } else if (child.nodeType !== Node.TEXT_NODE) {
      child.remove()
    }
  }
}

// 把一段可能的 HTML / Markdown 产物净化为安全的 HTML 片段
export function sanitizeRich(html) {
  if (!html) return ''
  const t = document.createElement('template')
  t.innerHTML = String(html)
  walk(t.content)
  return t.innerHTML
}

// 把净化后的 HTML 中的裸网址文本转成可点击链接（基于 DOM，不会误改已是 a 的 href）
function linkifyDom(root) {
  const walker = (node) => {
    const children = Array.from(node.childNodes)
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(https?:\/\/[^\s<]+)/g)
        if (parts.length === 1) continue
        const frag = document.createDocumentFragment()
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i]
          if (/^https?:\/\//.test(p)) {
            const clean = p.replace(/[，。！？、；：""''（）【】《》]+$/, '')
            const trailing = p.slice(clean.length)
            const a = document.createElement('a')
            a.href = clean
            a.target = '_blank'
            a.rel = 'noopener noreferrer'
            a.textContent = clean
            frag.appendChild(a)
            if (trailing) frag.appendChild(document.createTextNode(trailing))
          } else if (p) {
            frag.appendChild(document.createTextNode(p))
          }
        }
        child.replaceWith(frag)
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walker(child)
      }
    }
  }
  walker(root)
}

// 渲染一行旧式富文本：净化 + 裸网址转链接
export function renderRich(html) {
  const t = document.createElement('template')
  t.innerHTML = sanitizeRich(html)
  linkifyDom(t.content)
  return t.innerHTML
}

// 解析 Markdown 为安全 HTML（写作 / 显示端统一入口）
export function renderMarkdown(md) {
  if (!md || !String(md).trim()) return ''
  const html = marked.parse(String(md) || '', { gfm: true, breaks: true })
  return renderRich(html)
}

// 从 Markdown 提取纯文字（归档时间轴预览 / 后台列表摘要用）
export function markdownToText(md) {
  const html = renderMarkdown(md)
  const t = document.createElement('template')
  t.innerHTML = html
  return (t.content.textContent || '').replace(/\s+/g, ' ').trim()
}

// 把正文按 [img] 占位拆分为「文本块（整体 Markdown 渲染）+ 独立图片节点」的序列
// 文本块整体交给 renderMarkdown，块级语法（标题/列表/代码/表格）才能生效；
// 图片独立成节点，保留「点击放大」逻辑。兼容旧数据：无 [img] 标记但带独立 images 时全部附加。
export function splitByImages(content, images = []) {
  const segments = []
  const lines = String(content || '').split('\n')
  const imgs = images || []
  let imgIndex = 0
  let textBuf = []

  const flushText = () => {
    if (textBuf.length) {
      segments.push({ type: 'text', content: renderMarkdown(textBuf.join('\n')) })
      textBuf = []
    }
  }

  for (const line of lines) {
    if (line.trim() === '[img]' && imgIndex < imgs.length) {
      flushText()
      segments.push({ type: 'image', src: imgs[imgIndex] })
      imgIndex++
    } else {
      textBuf.push(line)
    }
  }
  flushText()

  if (imgIndex === 0 && imgs.length > 0 && !String(content || '').includes('[img]')) {
    for (const img of imgs) segments.push({ type: 'image', src: img })
  }

  return segments
}