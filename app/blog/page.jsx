import Link from 'next/link'
import { getAllPosts, formatDate } from '../../lib/blog'
import BlogChrome from '../../components/blog/BlogChrome'
import CoverMedia from '../../components/blog/CoverMedia'
import ViewToggle from '../../components/blog/ViewToggle'

const DESCRIPTION =
  'Writing by Vibhav Yadav — build logs and notes on real-time collaboration, where to render a web page, and the long road through campus placements.'

export const metadata = {
  title: 'Blog — Vibhav Yadav',
  description: DESCRIPTION,
  alternates: {
    canonical: 'https://vibhavy.dev/blog',
    types: {
      'application/rss+xml': 'https://vibhavy.dev/blog/rss.xml',
      'text/markdown': 'https://vibhavy.dev/blog.md',
    },
  },
  openGraph: {
    type: 'website',
    url: 'https://vibhavy.dev/blog',
    title: 'Blog — Vibhav Yadav',
    description: DESCRIPTION,
  },
}

function Meta({ meta }) {
  return (
    <p className="v5b-card__meta">
      <time dateTime={meta.date}>{formatDate(meta.date)}</time>
      <span aria-hidden="true">&middot;</span>
      <span>{meta.readingTime} min read</span>
    </p>
  )
}

function Tags({ tags }) {
  if (!tags.length) return null
  return (
    <ul className="v5b-tags" aria-label="Topics">
      {tags.slice(0, 3).map((tag) => <li key={tag}>{tag}</li>)}
    </ul>
  )
}

function Cover({ meta, eager = false }) {
  return (
    <span className="v5b-card__cover" aria-hidden="true">
      <CoverMedia
        src={meta.cover}
        srcLight={meta.coverLight}
        poster={meta.coverPoster}
        posterLight={meta.coverPosterLight}
        eager={eager}
      />
    </span>
  )
}

export default function BlogIndex() {
  const posts = getAllPosts()
  const [latest, ...rest] = posts

  return (
    <BlogChrome>
      <main id="blog-main" className="v5b-page">
        <h1 className="visually-hidden">Blog</h1>

        {posts.length === 0 ? (
          <p className="v5b-empty">The first post is still being written.</p>
        ) : null}

        {/* the newest post, always shown large */}
        {latest ? (
          <section className="v5b-feature" aria-label="Latest post">
            <Link href={`/blog/${latest.slug}`} className="v5b-feature__link">
              <Cover meta={latest.meta} eager />
              <div className="v5b-feature__body">
                <Meta meta={latest.meta} />
                <h2 className="v5b-feature__title">{latest.meta.title}</h2>
                {latest.meta.summary ? (
                  <p className="v5b-feature__summary">{latest.meta.summary}</p>
                ) : null}
                <Tags tags={latest.meta.tags} />
              </div>
            </Link>
          </section>
        ) : null}

        {/* the rest, as cards or as rows: both are in the page, and
            <html data-blog-view> shows one */}
        {rest.length ? (
          <section className="v5b-more" aria-labelledby="more-title">
            <div className="v5b-more__head">
              <h2 id="more-title">Earlier posts</h2>
              <span>{rest.length}</span>
              <ViewToggle />
            </div>

            <ul className="v5b-grid v5b-view v5b-view--grid">
              {rest.map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} className="v5b-card">
                    <Cover meta={post.meta} />
                    <Meta meta={post.meta} />
                    <h3 className="v5b-card__title">{post.meta.title}</h3>
                    {post.meta.summary ? (
                      <p className="v5b-card__summary">{post.meta.summary}</p>
                    ) : null}
                    <Tags tags={post.meta.tags} />
                  </Link>
                </li>
              ))}
            </ul>

            <ol className="v5b-list v5b-view v5b-view--list">
              {rest.map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} className="v5b-row">
                    <time className="v5b-row__date" dateTime={post.meta.date}>
                      {formatDate(post.meta.date)}
                    </time>
                    <span className="v5b-row__main">
                      <span className="v5b-row__title">{post.meta.title}</span>
                      {post.meta.summary ? (
                        <span className="v5b-row__summary">{post.meta.summary}</span>
                      ) : null}
                      <span className="v5b-row__meta">
                        {post.meta.readingTime} min read
                        {post.meta.tags.length ? (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            {post.meta.tags.slice(0, 3).join(', ')}
                          </>
                        ) : null}
                      </span>
                    </span>
                    <Cover meta={post.meta} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </main>
    </BlogChrome>
  )
}
