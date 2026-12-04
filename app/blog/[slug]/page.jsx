import 'katex/dist/katex.min.css'

import Link from 'next/link'
import {
  getAllPosts,
  getPostBySlug,
  getAdjacentPosts,
  formatDate,
} from '../../../lib/blog'
import BlogChrome from '../../../components/blog/BlogChrome'
import Contents from '../../../components/blog/Contents'
import CoverMedia from '../../../components/blog/CoverMedia'

export const dynamicParams = false

// Drafts are excluded here too — with dynamicParams=false that makes a
// draft's URL 404 instead of quietly shipping an unlisted page.
export function generateStaticParams() {
  return getAllPosts().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const { meta } = getPostBySlug(slug)
  const url = `https://vibhavy.dev/blog/${slug}`
  return {
    title: `${meta.title} — Vibhav Yadav`,
    description: meta.summary,
    alternates: {
      canonical: url,
      types: {
        'application/rss+xml': 'https://vibhavy.dev/blog/rss.xml',
        // the post as plain Markdown (scripts/build-agent-files.mjs)
        'text/markdown': `${url}.md`,
      },
    },
    openGraph: {
      type: 'article',
      url,
      title: meta.title,
      description: meta.summary,
      publishedTime: meta.date,
      authors: [meta.author],
      tags: meta.tags,
      ...(meta.ogImage ? { images: [{ url: meta.ogImage, width: 1200, height: 630 }] } : {}),
    },
    twitter: {
      card: meta.ogImage ? 'summary_large_image' : 'summary',
      title: meta.title,
      description: meta.summary,
    },
  }
}

export default async function PostPage({ params }) {
  const { slug } = await params
  const { meta, headings } = getPostBySlug(slug)
  const sections = headings.filter((h) => h.depth === 2)
  const { prev: newer, next: older } = getAdjacentPosts(slug)
  // Turbopack compiles every content/blog/*.mdx into a module at build time;
  // the dynamic specifier resolves to the one matching this slug.
  const { default: PostBody } = await import(`../../../content/blog/${slug}.mdx`)

  return (
    <BlogChrome>
      {/* how far through the text the reader is: a hairline along the top
          edge, driven by the article's own scroll timeline (blog.css) */}
      <div className="v5b-progress" aria-hidden="true" />

      <main id="blog-main" className="v5b-post">
        <article className="v5b-post__grid">
          {/* the way back to the list, in the left margin on wide screens;
              narrower ones have "/ Blog" in the nav for the same job */}
          <nav className="v5b-post__back" aria-label="Blog">
            <Link href="/blog" className="v5b-back">
              <span aria-hidden="true">&larr;</span> All posts
            </Link>
          </nav>

          <header className="v5b-head" id="top">
            <h1 className="v5b-head__title">{meta.title}</h1>
            {meta.summary ? <p className="v5b-head__summary">{meta.summary}</p> : null}
            <div className="v5b-byline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/profile-denim-240.webp" alt="" width="36" height="36" />
              <span>
                <span className="v5b-byline__name">{meta.author}</span>
                {meta.tags.length ? (
                  <span className="v5b-byline__tags">{meta.tags.join(' · ')}</span>
                ) : null}
              </span>
              <p className="v5b-head__meta">
                <time dateTime={meta.date}>{formatDate(meta.date)}</time>
                <span aria-hidden="true">&middot;</span>
                <span>{meta.readingTime} min read</span>
              </p>
            </div>
          </header>

          {sections.length > 1 ? (
            <aside className="v5b-post__side">
              <Contents headings={sections} minutes={meta.readingTime} />
            </aside>
          ) : null}

          <div className="v5b-prose">
            {meta.cover ? (
              <figure className="v5b-cover">
                <CoverMedia
                  src={meta.cover}
                  srcLight={meta.coverLight}
                  poster={meta.coverPoster}
                  posterLight={meta.coverPosterLight}
                  eager
                />
              </figure>
            ) : null}
            <PostBody />
          </div>

          <footer className="v5b-end">
            <p className="v5b-end__note">
              Thanks for reading. If something here is wrong, or you&rsquo;d
              have done it differently,{' '}
              <a href={`mailto:vibhavydm@gmail.com?subject=${encodeURIComponent(`Re: ${meta.title}`)}`}>
                write to me
              </a>
              .
            </p>

            {newer || older ? (
              <nav className="v5b-pager" aria-label="More posts">
                {older ? (
                  <Link href={`/blog/${older.slug}`} className="v5b-pager__link">
                    <span className="v5b-pager__dir">&larr; Older</span>
                    <span className="v5b-pager__title">{older.meta.title}</span>
                  </Link>
                ) : <span />}
                {newer ? (
                  <Link href={`/blog/${newer.slug}`} className="v5b-pager__link v5b-pager__link--next">
                    <span className="v5b-pager__dir">Newer &rarr;</span>
                    <span className="v5b-pager__title">{newer.meta.title}</span>
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </footer>
        </article>
      </main>
    </BlogChrome>
  )
}
