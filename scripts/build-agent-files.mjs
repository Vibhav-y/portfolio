// Plain-Markdown copies of the site, for language models, search tools and
// anything else that reads text rather than renders pages. Follows the
// llms.txt convention (https://llmstxt.org):
//
//   /llms.txt            what the site is, with a link to every page below
//   /llms-full.txt       all of it in one file
//   /index.md            the home page        (from content/home.md)
//   /blog.md             every post, newest first
//   /blog/<slug>.md      each post            (from content/blog/<slug>.mdx)
//
// Runs before `next dev` and `next build` (package.json), writing into public/
// so the files ship with the static export as they are. The generated files
// are committed too, so a deploy that skips this step still has them.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

const SITE = 'https://vibhavy.dev'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BLOG_DIR = path.join(ROOT, 'content', 'blog')
const PUBLIC = path.join(ROOT, 'public')

const CALLOUT_LABELS = { info: 'Aside', tip: 'Worth knowing', warn: 'Careful', note: 'Note' }

// ── posts ───────────────────────────────────────────────────────────────────

function readingTime(body) {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

function isoDay(date) {
  return new Date(date).toISOString().slice(0, 10)
}

function longDate(date) {
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function readPosts() {
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const slug = file.replace(/\.mdx$/, '')
      const { data, content } = matter(fs.readFileSync(path.join(BLOG_DIR, file), 'utf8'))
      return { slug, data, content }
    })
    .filter((post) => !post.data.draft)
    .sort((a, b) => new Date(b.data.date) - new Date(a.data.date))
}

// ── MDX to plain Markdown ───────────────────────────────────────────────────

// JSX attributes: name="text" and name={expression}, braces balanced.
function parseAttrs(source) {
  const attrs = {}
  let i = 0
  while (i < source.length) {
    const match = /^\s*([A-Za-z][\w-]*)/.exec(source.slice(i))
    if (!match) break
    const name = match[1]
    i += match[0].length
    if (source[i] !== '=') { attrs[name] = true; continue }
    i += 1
    if (source[i] === '"') {
      const end = source.indexOf('"', i + 1)
      attrs[name] = source.slice(i + 1, end)
      i = end + 1
    } else if (source[i] === '{') {
      let depth = 0
      let j = i
      for (; j < source.length; j++) {
        if (source[j] === '{') depth++
        else if (source[j] === '}' && --depth === 0) break
      }
      // the post's own data, written by its author: evaluating it is no
      // different from the MDX compiler doing so at build time
      attrs[name] = new Function(`return (${source.slice(i + 1, j)})`)()
      i = j + 1
    } else {
      break
    }
  }
  return attrs
}

const absolute = (url) => (url && url.startsWith('/') ? `${SITE}${url}` : url)

function table(head, rows) {
  const line = (cells) => `| ${cells.map((c) => String(c ?? '').replace(/\|/g, '\\|')).join(' | ')} |`
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n')
}

function chart(attrs) {
  const data = attrs.data ?? []
  let body
  if (attrs.type === 'pie') {
    body = table(['Name', 'Value'], data.map((d) => [d.name, d.value]))
  } else {
    const series = attrs.series ?? []
    body = table(
      [attrs.xKey, ...series.map((s) => s.name ?? s.key)],
      data.map((d) => [d[attrs.xKey], ...series.map((s) => d[s.key])]),
    )
  }
  return `${attrs.caption ? `*Chart: ${attrs.caption}*\n\n` : ''}${body}`
}

function prose(text) {
  return text
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<Callout([^>]*)>([\s\S]*?)<\/Callout>/g, (_, rawAttrs, inner) => {
      const attrs = parseAttrs(rawAttrs)
      const label = CALLOUT_LABELS[attrs.type] ?? CALLOUT_LABELS.info
      const head = attrs.title ? `**${label}: ${attrs.title}**` : `**${label}**`
      const lines = [head, '', ...inner.trim().split('\n')]
      return lines.map((line) => (line ? `> ${line}` : '>')).join('\n')
    })
    .replace(/<Figure([\s\S]*?)\/>/g, (_, rawAttrs) => {
      const attrs = parseAttrs(rawAttrs)
      const alt = attrs.alt || attrs.caption || ''
      const caption = attrs.caption ? `\n\n*${attrs.caption}*` : ''
      return `![${alt}](${absolute(attrs.src)})${caption}`
    })
    .replace(/<Chart([\s\S]*?)\/>/g, (_, rawAttrs) => chart(parseAttrs(rawAttrs)))
    .replace(/\]\((\/[^)\s]*)\)/g, (_, url) => `](${absolute(url)})`)
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
}

// Code blocks pass through untouched, except that a ```lang title="file"
// header becomes the file name on its own line (plain Markdown has no titles).
function toMarkdown(body) {
  const parts = body.split(/^(```[\s\S]*?^```)/m)
  return parts
    .map((part, i) => {
      if (i % 2 === 0) return prose(part)
      const [first, ...rest] = part.split('\n')
      const lang = /^```(\S*)/.exec(first)[1]
      const title = /title="([^"]+)"/.exec(first)?.[1]
      return `${title ? `\`${title}\`\n\n` : ''}\`\`\`${lang}\n${rest.join('\n')}`
    })
    .join('')
    .trim()
}

function postMarkdown(post) {
  const { data, slug } = post
  return [
    `# ${data.title}`,
    '',
    data.summary ? `> ${data.summary}\n` : null,
    `- Author: ${data.author ?? 'Vibhav Yadav'}`,
    `- Published: ${isoDay(data.date)}`,
    `- Reading time: ${readingTime(post.content)} min`,
    data.tags?.length ? `- Tags: ${data.tags.join(', ')}` : null,
    `- Web page: ${SITE}/blog/${slug}`,
    '',
    toMarkdown(post.content),
    '',
  ]
    .filter((line) => line !== null)
    .join('\n')
}

// ── home ────────────────────────────────────────────────────────────────────

async function readProjects() {
  // a plain data module; imported from source so this script needs no build
  const source = fs.readFileSync(path.join(ROOT, 'lib', 'projects.js'), 'utf8')
  const mod = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  return mod.FEATURED_PROJECTS ?? mod.ALL_PROJECTS ?? []
}

function projectMarkdown(p) {
  const years = String(p.year ?? '').replace(/\s*—\s*/, ' to ')
  const lines = [
    `### ${p.name}`,
    '',
    p.summary,
    '',
    `- Status: ${p.status}${years ? ` (${years})` : ''}`,
    p.tags?.length ? `- Stack: ${p.tags.join(', ')}` : null,
    p.domain ? `- Area: ${p.domain}` : null,
    p.github ? `- Source: ${p.github}` : null,
    p.link ? `- Live: ${p.link}` : null,
    '',
    p.description,
    '',
    p.hard ? `The hard part: ${p.hard}` : null,
    p.hard ? '' : null,
    p.features?.length ? 'Features:\n' + p.features.map((f) => `- ${f}`).join('\n') : null,
    p.features?.length ? '' : null,
    p.highlights?.length ? 'Under the hood:\n' + p.highlights.map((h) => `- ${h}`).join('\n') : null,
  ]
  return lines.filter((line) => line !== null).join('\n').trim()
}

const postLine = (post) =>
  `- [${post.data.title}](${SITE}/blog/${post.slug}.md) (${longDate(post.data.date)}): ${post.data.summary ?? ''}`.trim()

// ── write ───────────────────────────────────────────────────────────────────

function write(relative, text) {
  const file = path.join(PUBLIC, relative)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const next = text.endsWith('\n') ? text : `${text}\n`
  // leave the file alone when nothing changed, so the dev server doesn't reload
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === next) return
  fs.writeFileSync(file, next)
}

const posts = readPosts()
const projects = await readProjects()

const home = fs
  .readFileSync(path.join(ROOT, 'content', 'home.md'), 'utf8')
  .replace(/<!--[\s\S]*?-->\s*/, '')
  .replace('{{projects}}', projects.map(projectMarkdown).join('\n\n'))
  .replace('{{posts}}', posts.slice(0, 5).map(postLine).join('\n'))
  .trim()

const blogIndex = [
  '# Blog: Vibhav Yadav',
  '',
  `Notes on what I build and what I learn along the way. ${posts.length} posts, newest first. Each link is the plain-Markdown version; the web page is the same address without \`.md\`.`,
  '',
  posts.map(postLine).join('\n'),
  '',
  `RSS: ${SITE}/blog/rss.xml`,
].join('\n')

const llms = [
  '# Vibhav Yadav',
  '',
  '> Full-stack developer and final-year Computer Science student at Lovely Professional University, building AI agents, desktop software and real-time systems. This site is his portfolio and blog.',
  '',
  'Every page below is plain Markdown. The same pages as HTML are at the same address without `.md`.',
  '',
  '## Pages',
  '',
  `- [Home](${SITE}/index.md): about, projects (AudienceOS, GitTool, Jottr), how he works, tools, certificates and contact`,
  `- [Blog](${SITE}/blog.md): every post, newest first`,
  '',
  '## Blog posts',
  '',
  posts.map(postLine).join('\n'),
  '',
  '## Optional',
  '',
  `- [Everything in one file](${SITE}/llms-full.txt)`,
  `- [Résumé (PDF)](${SITE}/resume/general%20cv.pdf)`,
  `- [RSS feed](${SITE}/blog/rss.xml)`,
  `- [GitHub](https://github.com/Vibhav-y)`,
].join('\n')

const full = [home, ...posts.map(postMarkdown)].join('\n\n---\n\n')

write('index.md', home)
write('blog.md', blogIndex)
for (const post of posts) write(`blog/${post.slug}.md`, postMarkdown(post))
write('llms.txt', llms)
write('llms-full.txt', full)

// posts that were removed or renamed leave no stale copies behind
const live = new Set(posts.map((p) => `${p.slug}.md`))
for (const file of fs.readdirSync(path.join(PUBLIC, 'blog'))) {
  if (file.endsWith('.md') && !live.has(file)) fs.rmSync(path.join(PUBLIC, 'blog', file))
}

console.log(`agent files: index.md, blog.md, llms.txt, llms-full.txt and ${posts.length} posts`)
