// ── Blog content layer ─────────────────────────────────────────────────────
// Posts live as MDX files in /content/blog/<slug>.mdx. Each file has YAML
// frontmatter (title, date, summary, tags, cover, author, draft) followed by
// MDX body. These helpers run at BUILD TIME only (static export), so plain
// Node fs access is safe — nothing here ships to the browser.

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import GithubSlugger from 'github-slugger'

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog')

// Rough reading-time estimate at ~200 wpm from the raw MDX body.
function readingTime(body) {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

// The article's own section headings, for the contents rail. Ids are made
// with the same slugger rehype-slug uses, from the same plain text, so every
// entry lands on the heading it names. Fenced code is skipped: a `## ` inside
// a code sample is not a section.
function readHeadings(body) {
  const slugger = new GithubSlugger()
  const headings = []
  let fenced = false
  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    if (fenced) continue
    const match = /^(##|###)\s+(.+?)\s*#*\s*$/.exec(line)
    if (!match) continue
    const text = match[2]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [text](url) -> text
      .replace(/[*_`~]/g, '')
      .trim()
    headings.push({ depth: match[1].length, text, id: slugger.slug(text) })
  }
  return headings
}

function parseFile(slug) {
  const full = path.join(BLOG_DIR, `${slug}.mdx`)
  const raw = fs.readFileSync(full, 'utf8')
  const { data, content } = matter(raw)
  return {
    slug,
    content,
    meta: {
      title: data.title ?? slug,
      date: data.date ? new Date(data.date).toISOString() : null,
      summary: data.summary ?? '',
      tags: data.tags ?? [],
      // the cover for the dark theme, and optionally one for the light theme;
      // either can be an image (animated SVG, GIF or WebP play as they are)
      // or a short MP4/WebM loop, with an optional still poster for video
      cover: data.cover ?? null,
      coverLight: data.coverLight ?? null,
      coverPoster: data.coverPoster ?? null,
      coverPosterLight: data.coverPosterLight ?? null,
      // the image link previews use: an explicit raster one, else the cover
      // when it is a raster itself (scrapers render neither SVG nor video)
      ogImage: data.ogImage ?? (data.cover && /\.(png|jpe?g|webp|gif)$/i.test(data.cover) ? data.cover : null),
      author: data.author ?? 'Vibhav Yadav',
      draft: Boolean(data.draft),
      readingTime: readingTime(content),
    },
    headings: readHeadings(content),
  }
}

/** Every slug that has a matching .mdx file (drafts included). */
export function getAllSlugs() {
  if (!fs.existsSync(BLOG_DIR)) return []
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => f.replace(/\.mdx$/, ''))
}

/** One post by slug, with its number in the series — throws if the file is
 *  missing. */
export function getPostBySlug(slug) {
  const listed = getAllPosts().find((p) => p.slug === slug)
  return listed ?? { ...parseFile(slug), number: null }
}

/** All published posts, newest first. Drafts are excluded in production.
 *  Each carries its number in the series: the first post written is No. 1,
 *  so a post keeps its number however many come after it. */
export function getAllPosts({ includeDrafts = false } = {}) {
  const posts = getAllSlugs()
    .map(parseFile)
    .filter((p) => includeDrafts || !p.meta.draft)
    .sort((a, b) => new Date(b.meta.date) - new Date(a.meta.date))
  return posts.map((post, i) => ({ ...post, number: posts.length - i }))
}

/** A post's number as it is printed: always two digits. */
export function formatNumber(n) {
  return String(n).padStart(2, '0')
}

/** Previous / next post relative to a slug, for footer navigation. */
export function getAdjacentPosts(slug) {
  const posts = getAllPosts()
  const i = posts.findIndex((p) => p.slug === slug)
  return {
    prev: i > 0 ? posts[i - 1] : null,
    next: i >= 0 && i < posts.length - 1 ? posts[i + 1] : null,
  }
}

/** Human-friendly date, e.g. "Jul 10, 2026". */
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
