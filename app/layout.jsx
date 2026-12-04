import { Schibsted_Grotesk, Geist_Mono, Caveat } from 'next/font/google'
import './globals.css'
import { THEME_SCRIPT } from '../components/blog/theme'
import { VIEW_SCRIPT } from '../components/blog/view'
import { INTRO_SCRIPT } from '../components/home/introGate'

// Type system: Switzer for headlines, reading and controls, plus a mono
// for labels. Self-hosted by next/font, exposed as CSS variables and mapped
// to --font-* tokens in globals.css.
const uiSans = Schibsted_Grotesk({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--ff-sans',
  display: 'swap',
})
const labelMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--ff-mono',
  display: 'swap',
})
const personalHand = Caveat({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--ff-hand',
  display: 'swap',
})

const SITE_URL = 'https://vibhavy.dev'
const CANONICAL_URL = 'https://vibhavy.dev/'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Vibhav Yadav — Full-Stack Developer',
  description: 'Full-stack developer crafting performant products with stunning UI & real-world impact.',
  keywords: ['Vibhav Yadav', 'Full-Stack Developer', 'Portfolio', 'React', 'Next.js', 'Web Developer'],
  authors: [{ name: 'Vibhav Yadav', url: SITE_URL }],
  creator: 'Vibhav Yadav',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: CANONICAL_URL,
    siteName: 'Vibhav Yadav',
    title: 'Vibhav Yadav — Full-Stack Developer',
    description: 'Full-stack developer crafting performant products with stunning UI & real-world impact.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vibhav Yadav — Full-Stack Developer',
    description: 'Full-stack developer crafting performant products with stunning UI & real-world impact.',
  },
  alternates: {
    canonical: CANONICAL_URL,
    // the same page as plain Markdown, for language models and other tools
    // (scripts/build-agent-files.mjs)
    types: { 'text/markdown': `${SITE_URL}/index.md` },
  },
}

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the scripts in <head> below set attributes on
    // <html> before React hydrates
    <html
      lang="en"
      className={`${uiSans.variable} ${labelMono.variable} ${personalHand.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=switzer@300,400,500,600,700&amp;display=swap" />
        <link rel="icon" href="/favicon.png?v=4" type="image/png" />
        {/* Run on every full page load, before anything paints, and never
            again: the layout's <head> is not re-rendered when moving between
            pages. The blog's reading theme and grid/list view, and whether the
            home page plays its opening (components/home/introGate.js). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        {children}
      </body>
    </html>
  )
}
