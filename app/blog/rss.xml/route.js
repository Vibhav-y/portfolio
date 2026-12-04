// The blog's RSS feed, written once at build time (static export emits
// out/blog/rss.xml).
import { getAllPosts } from '../../../lib/blog'

const SITE_URL = 'https://vibhavy.dev'

export const dynamic = 'force-static'

const escape = (text = '') =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function GET() {
  const posts = getAllPosts()
  const items = posts
    .map(({ slug, meta }) => {
      const url = `${SITE_URL}/blog/${slug}`
      return `    <item>
      <title>${escape(meta.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(meta.date).toUTCString()}</pubDate>
      <description>${escape(meta.summary)}</description>
${meta.tags.map((tag) => `      <category>${escape(tag)}</category>`).join('\n')}
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Vibhav Yadav — Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Build logs and notes from the projects.</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${new Date(posts[0].meta.date).toUTCString()}</lastBuildDate>\n` : ''}${items}
  </channel>
</rss>
`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
