import { createClient } from '@supabase/supabase-js'

// 动态 Sitemap：站点静态页 + 每篇文章唯一详情 URL（/p/{5 位数字}），保证搜索引擎收录每一篇
export default async () => {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  )

  const { data: posts, error } = await supabase
    .from('posts')
    .select('slug, created_at')
    .order('created_at', { ascending: false })
    .limit(1000)

  const siteUrl = process.env.SITE_URL || 'https://c00per.icu'

  const esc = (str) => (str ? String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : '')

  const iso = (d) => (d ? new Date(d).toISOString() : '')

  const staticUrls = [
    { loc: '/', freq: 'daily', pri: 1.0 },
    { loc: '/archive', freq: 'daily', pri: 0.9 },
    { loc: '/about', freq: 'monthly', pri: 0.7 },
    { loc: '/gaojiang', freq: 'weekly', pri: 0.8 },
    { loc: '/friends', freq: 'monthly', pri: 0.5 },
    { loc: '/rss', freq: 'monthly', pri: 0.3 }
  ]

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`

  for (const u of staticUrls) {
    xml += `  <url>
    <loc>${esc(siteUrl + u.loc)}</loc>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.pri}</priority>
  </url>\n`
  }

  for (const post of posts || []) {
    if (!post.slug) continue
    const lastmod = iso(post.created_at)
    xml += `  <url>
    <loc>${esc(siteUrl + '/p/' + post.slug)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`
  }

  xml += `</urlset>\n`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-cache, max-age=600',
      'Access-Control-Allow-Origin': '*'
    }
  })
}