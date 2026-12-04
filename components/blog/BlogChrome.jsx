'use client'

import { useEffect } from 'react'
import '../home/home.css'
import './blog.css'
import Link from 'next/link'
import ThemeToggle from './ThemeToggle'

/**
 * The blog's frame: the home page's nav shape on top, a plain line at the
 * bottom, and the page between them. It shares the home page's type and
 * colours but none of its staging — no smooth scroll, no reveals — so the
 * writing is the only thing that moves. The reader picks dark or light from
 * the toggle in the nav (theme.js).
 */
export default function BlogChrome({ children }) {
  // Paint the ground on <html> and <body> too, so the light theme in
  // globals.css never shows through on overscroll or under the scrollbar.
  useEffect(() => {
    const html = document.documentElement
    html.dataset.v5 = '1'
    document.body.dataset.v5 = '1'
    return () => {
      delete html.dataset.v5
      delete document.body.dataset.v5
    }
  }, [])

  return (
    <div className="v5 v5b">
      <a className="v5-skip" href="#blog-main">Skip to content</a>

      {/* the home page's nav, cut down to what a reader needs here: the way
          home, where they are, the theme, and the way to get in touch */}
      <header className="v5-nav v5b-nav">
        <p className="v5b-nav__where">
          <Link href="/" className="v5-nav__brand" aria-label="Vibhav Yadav, home">
            <span className="v5-nav__mark" aria-hidden="true" />
          </Link>
          <span className="v5b-nav__slash" aria-hidden="true">/</span>
          <Link href="/blog" className="v5b-nav__blog">Blog</Link>
        </p>
        <div className="v5-nav__end">
          <ThemeToggle />
          <a href="/#contact" className="v5-nav__cta">Let&rsquo;s talk</a>
        </div>
      </header>

      {children}

      <footer className="v5b-foot">
        <div className="v5b-foot__inner">
          <p>&copy; {new Date().getFullYear()} Vibhav Yadav</p>
          <nav className="v5b-foot__links" aria-label="Elsewhere">
            <a href="https://github.com/Vibhav-y" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://www.linkedin.com/in/vibhav-yadav/" target="_blank" rel="noreferrer">LinkedIn</a>
            <a href="mailto:vibhavydm@gmail.com">Email</a>
            <a href="/blog/rss.xml">RSS</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
