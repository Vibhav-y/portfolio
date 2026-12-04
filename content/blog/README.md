# Writing a blog post

Posts are MDX files in this directory. Filename = URL slug:
`content/blog/my-post.mdx` → `vibhavy.dev/blog/my-post`. No registration
needed — the index, sitemap, RSS feed (`/blog/rss.xml`) and older/newer links
pick new posts up automatically, sorted newest-first by `date`.

Images live in `public/blog/` and are referenced as `/blog/<file>`. A post
with several images gets its own folder (`public/blog/tcs/…`).

The index lists posts by year: title, date, summary, reading time and the
first three tags. Write the summary as one or two plain sentences — it is what
a reader scans to decide.

## Frontmatter

```yaml
---
title: Post Title                 # required (quote it if it contains a colon)
date: 2026-07-08                  # required — drives ordering + prev/next
summary: Shown on the index card and used as the meta description.
tags: [CRDT, Realtime, Yjs]       # the index shows the first 2, the post all
cover: /blog/cover.webp           # optional — index and post header (shown in dark mode)
coverLight: /blog/cover-light.webp # optional — the cover for light mode
coverPoster: /blog/cover.jpg      # optional — still frame for a video cover
coverPosterLight: /blog/cover-light.jpg  # optional — the same, for light mode
ogImage: /blog/cover.png          # optional — raster share image when the cover is SVG
author: Vibhav Yadav              # optional, this is the default
draft: true                       # optional — post is NOT built at all
---
```

Reading time is computed automatically. Publish a draft by removing
`draft: true` and pushing — Cloudflare rebuilds.

## Markdown features

- **Code blocks** — highlighted, copy button included. Optional title and
  line highlights:

  ````md
  ```js title="collab.js" {6-9}
  const doc = new Y.Doc()
  ```
  ````

- **GFM** — tables, task lists, strikethrough.
- **Footnotes** — `text[^1]` … `[^1]: Source.`
- **Math (KaTeX)** — `$O(n \log n)$` inline, `$$ … $$` for display math.
- **Images** — `![Caption text](/blog/img.png)` renders as a captioned figure.
- **Headings** — start at `##` (title is the h1); anchors are automatic.
  Every `##` is listed under "On this page" beside the post, so keep them
  short and make each one a real section.
- **Quotes** — a `> quote` is set with a rule down its left side.

## Custom components (no imports needed)

```mdx
<Callout type="tip" title="Optional title">   {/* info | tip | warn | note → Aside, Worth knowing, Careful, Note */}
Body text.
</Callout>

<Figure
  src="/blog/diagram.svg"
  alt="Accessible description"
  caption="Shown under the image."
  srcDark="/blog/diagram-dark.svg"  {/* optional: the version shown in dark mode */}
  credit="optional credit"
  wide                              {/* optional: break out of text column */}
/>

<Chart
  type="line"                       {/* line | area | bar | pie */}
  xKey="week"
  series={[{ key: 'p95', name: 'p95 (ms)', tone: 'accent' }]}   {/* accent | ink | stone | sand */}
  data={[{ week: 'W1', p95: 240 }, { week: 'W2', p95: 180 }]}
  caption="Optional caption"
/>
{/* Chart extras: height={300}, stacked, showLegend={false}.
    Pie: data={[{ name: 'CSR', value: 40, tone: 'ink' }]} — no series needed.
    Charts sit on the article's paper ground, so they only take the site's
    tones, never hex colours. */}
```

## Covers and images for both themes

Every image should have a version for each reading theme. A dark image on the
light page looks like a hole in it, and a light one on the dark page glares.

- Covers: `cover` is shown in dark mode and `coverLight` in light mode. With
  only `cover`, it's shown in both.
- Figures: `src` is shown in light mode and `srcDark` in dark mode.
- A cover can move. An animated SVG, GIF or WebP plays as it is. An `.mp4`,
  `.webm` or `.mov` cover plays muted, looped and inline, and is held still
  for readers who have reduced motion turned on (give it a `coverPoster`).
  Inside an SVG, wrap animations in
  `@media (prefers-reduced-motion: no-preference)` or switch them off under
  `reduce`, and keep moving parts invisible in their resting state, so the
  share PNG rendered from the same file has no stray marks.
- Light versions of the diagram covers are drawn on `#f7f5f1` with ink
  `#141312`; dark ones on `#0a0a0a` with ink `#ededed`.

## Markdown copies for language models

Every post is also published as plain Markdown at `/blog/<slug>.md`, listed in
`/llms.txt` and `/blog.md` and collected in `/llms-full.txt`.
`scripts/build-agent-files.mjs` writes them into `public/` before every
`npm run dev` and `npm run build` (or run `npm run agent-files`). Callouts
become blockquotes, figures become images with their caption, and charts
become tables of their data. The home page's copy comes from
`content/home.md`; update it when the home page's text changes.

## Notes

- Covers are shown at 1200×630 (the share-card shape) — make them that ratio.
  Photographs are greyscale WebP, like every photo on the site; diagrams are
  SVG on the night ground (`#0d0c0b`, ink `#eee9e0`, accent `#d9a77a`).
- Readers choose dark or light (the toggle in the nav; it starts on their
  system setting). Photos work on both. A diagram is drawn twice: light
  (`#fbfaf8`, ink `#141312`, accent `#8c3b22`) as `src`, dark (`#121110`, ink
  `#eee9e0`, accent `#d9a77a`) as `srcDark`. Charts and code follow the theme
  on their own.
- Social scrapers don't render SVG covers — use a 1200×630 WebP/JPG for posts
  whose links should unfurl on Twitter/LinkedIn.
- Preview locally: `npm run dev` → localhost:3000/blog/<slug>.
