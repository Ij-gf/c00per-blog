import { createClient } from '@supabase/supabase-js'

export default async (req, context) => {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  )

  const { data: posts, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    return new Response('Error fetching posts', { status: 500 })
  }

  const siteUrl = process.env.SITE_URL || 'https://c00per.icu'

  const escapeXml = (str) => {
    if (!str) return ''
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  }

  // 取正文首个非空文本行作为标题
  const firstLine = (content) => {
    const lines = (content || '')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && l !== '[img]')
    return lines[0] || ''
  }

  // 生成带图片的 HTML 内容
  const buildHtml = (post) => {
    const images = post.images || []
    const segments = []
    const lines = (post.content || '').split('\n')
    let imgIndex = 0

    for (const line of lines) {
      if (line.trim() === '[img]' && imgIndex < images.length) {
        segments.push(`<p><img src="${escapeXml(images[imgIndex++])}" alt=""/></p>`)
      } else if (line.trim()) {
        segments.push(`<p>${escapeXml(line)}</p>`)
      }
    }

    // 无 [img] 标记时把图片追加到末尾
    if (imgIndex === 0 && images.length > 0) {
      for (const img of images) {
        segments.push(`<p><img src="${escapeXml(img)}" alt=""/></p>`)
      }
    }

    return segments.join('\n')
  }

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>c00per的博客</title>
    <link>${siteUrl}</link>
    <description>c00per的博客 · 一些散落的字句与图像</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
`

  for (const post of posts || []) {
    const pubDate = new Date(post.created_at).toUTCString()
    // 详情页永久 URL：/p/{5 位数字}，无 slug 的旧文章回退到首页
    const link = post.slug ? `${siteUrl}/p/${post.slug}` : `${siteUrl}/`
    const html = buildHtml(post)
    const plainText = firstLine(post.content)
    const title = plainText
      ? (plainText.length > 40 ? plainText.slice(0, 40) + '…' : plainText)
      : `c00per · ${pubDate}`

    xml += `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(post.slug || post.id)}</guid>
      <description><![CDATA[${html}]]></description>
      <content:encoded><![CDATA[${html}]]></content:encoded>
      <pubDate>${pubDate}</pubDate>
    </item>
`
  }

  xml += `  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*'
    }
  })
}
