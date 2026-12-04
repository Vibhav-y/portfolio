// /sitemap.xml, generated at build time (the static export writes
// out/sitemap.xml) from the same posts the blog shows, so a new post is in it
// as soon as it's published. robots.txt points crawlers here.
import { getAllPosts } from '../lib/blog'

const SITE_URL = 'https://vibhavy.dev'

export const dynamic = 'force-static'

// a post's share image (always a raster), else its cover when that's raster
// too; crawlers don't index SVG or video as images
function imageOf(meta) {
  const src = meta.ogImage ?? (/\.(png|jpe?g|webp|gif)$/i.test(meta.cover ?? '') ? meta.cover : null)
  return src ? [`${SITE_URL}${src}`] : undefined
}

export default function sitemap() {
  const posts = getAllPosts()
  const newest = posts[0] ? new Date(posts[0].meta.date) : new Date()

  return [
    {
      // the home page lists the latest posts, so it changes when they do
      url: `${SITE_URL}/`,
      lastModified: newest,
      changeFrequency: 'monthly',
      priority: 1,
      images: [`${SITE_URL}/profile-denim-1086.webp`],
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: newest,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.meta.date),
      changeFrequency: 'yearly',
      priority: 0.6,
      images: imageOf(post.meta),
    })),
  ]
}
