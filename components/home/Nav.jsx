'use client'

import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { useGSAP } from '@gsap/react'
import { setupGsap, gsap, ScrollTrigger } from '../../lib/motion'

const SECTIONS = ['about', 'projects', 'proof']

// `base` is '' on the home page, where the section links are in-page jumps,
// and '/' anywhere else, where they lead back to those sections. `current`
// names the page the visitor is on, so its link can say so. `tools` are extra
// controls a page puts at the end of the bar, beside the call to action.
function linksFor(base) {
  return [
    { href: `${base}#about`, label: 'About' },
    { href: `${base}#projects`, label: 'Projects' },
    { href: `${base}#proof`, label: 'Proof' },
    { href: '/blog', label: 'Blog', external: true, page: 'blog' },
    { href: '/resume/general%20cv.pdf', label: 'CV', file: true },
  ]
}

export default function Nav({ base = '', current, tools = null } = {}) {
  const LINKS = linksFor(base)
  const onHome = base === ''
  const navRef = useRef(null)
  const sheetRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')

  useGSAP(
    () => {
      setupGsap()
      const nav = navRef.current
      if (!nav || !onHome) return

      // Entrance is CSS (see home.css) so it cannot be stranded by a remount.

      // Scroll-spy. One trigger per section, each only flipping a string —
      // no layout reads, so this stays cheap on a long page.
      const spies = SECTIONS.map((id) => {
        const el = document.getElementById(id)
        if (!el) return null
        return ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => self.isActive && setActive(id),
        })
      })

      return () => spies.forEach((s) => s && s.kill())
    },
    { scope: navRef }
  )

  // Mobile sheet open/close
  useEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return
    const items = sheet.querySelectorAll('a')

    // `inert` is set as a DOM property: React 18 has no inert prop and
    // stringifies it into an attribute, which it then warns about.
    sheet.inert = !open

    if (open) {
      document.body.style.overflow = 'hidden'
      gsap.set(sheet, { visibility: 'visible' })
      gsap.to(sheet, { opacity: 1, duration: 0.28, ease: 'power2.out' })
      gsap.fromTo(
        items,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out', delay: 0.06 }
      )
    } else {
      document.body.style.overflow = ''
      gsap.to(sheet, {
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => gsap.set(sheet, { visibility: 'hidden' }),
      })
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // Escape closes the sheet
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function renderLink(link, onClick) {
    const className = 'v5-nav__link'
    const isActive = active && link.href === `#${active}`
    if (link.external) {
      const here = current && link.page === current
      return (
        <Link
          key={link.href}
          href={link.href}
          className={className}
          data-active={here ? 'true' : undefined}
          aria-current={here ? 'page' : undefined}
          onClick={onClick}
        >
          {link.label}
        </Link>
      )
    }
    if (link.file) {
      return (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className={className}
          onClick={onClick}
        >
          {link.label}
        </a>
      )
    }
    return (
      <a
        key={link.href}
        href={link.href}
        className={className}
        data-active={isActive ? 'true' : undefined}
        onClick={onClick}
      >
        {link.label}
      </a>
    )
  }

  return (
    <>
      <header ref={navRef} className="v5-nav" data-open={open ? 'true' : undefined}>
        {onHome ? (
          <a href="#top" className="v5-nav__brand" aria-label="Vibhav Yadav, back to top">
            <span className="v5-nav__mark" aria-hidden="true" />
          </a>
        ) : (
          <Link href="/" className="v5-nav__brand" aria-label="Vibhav Yadav, home">
            <span className="v5-nav__mark" aria-hidden="true" />
          </Link>
        )}

        <nav className="v5-nav__links" aria-label="Main">
          {LINKS.map((link) => renderLink(link))}
        </nav>

        {tools ? (
          <div className="v5-nav__end">
            {tools}
            <a href={`${base}#contact`} className="v5-nav__cta">Let&rsquo;s talk</a>
          </div>
        ) : (
          <a href={`${base}#contact`} className="v5-nav__cta">Let&rsquo;s talk</a>
        )}

        <button
          type="button"
          className="v5-nav__burger"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <i /><i />
        </button>
      </header>

      <div ref={sheetRef} className="v5-sheet" aria-hidden={!open}>
        {LINKS.map((link) =>
          link.external ? (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ) : link.file ? (
            <a key={link.href} href={link.href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ) : (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          )
        )}
        <a className="v5-sheet__cta" href={`${base}#contact`} onClick={() => setOpen(false)}>
          Let&rsquo;s talk
        </a>
      </div>
    </>
  )
}
