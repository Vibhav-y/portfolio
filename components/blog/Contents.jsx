'use client'

import { useEffect, useState } from 'react'

// A heading counts as the one being read once its top has passed this far
// down the screen.
const LINE = 0.28

/**
 * The post's sections. On wide screens it rides in the margin and marks the
 * section being read, with how much of the note is left; on narrow ones it
 * folds up above the text.
 */
export default function Contents({ headings, minutes = 0 }) {
  const [active, setActive] = useState(null)
  const [left, setLeft] = useState(minutes)

  useEffect(() => {
    const targets = headings
      .map((h) => document.getElementById(h.id))
      .filter(Boolean)
    const prose = document.querySelector('.v5b-prose')
    if (!targets.length) return

    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * LINE
      if (prose) {
        const box = prose.getBoundingClientRect()
        const read = Math.min(Math.max((line - box.top) / box.height, 0), 1)
        setLeft(Math.ceil(minutes * (1 - read)))
      }
      let current = null
      for (const el of targets) {
        if (el.getBoundingClientRect().top <= line) current = el.id
        else break
      }
      setActive(current)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure) }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [headings, minutes])

  if (headings.length < 2) return null

  const list = (
    <ol className="v5b-toc__list">
      {headings.map((h) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            data-active={active === h.id ? 'true' : undefined}
            aria-current={active === h.id ? 'location' : undefined}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <>
      <nav className="v5b-toc" aria-label="Contents">
        <p className="v5b-toc__label">On this page</p>
        {list}
        <p className="v5b-toc__foot">
          <span aria-live="off">{left > 0 ? `${left} min left` : 'Finished'}</span>
          <a href="#top">Back to top</a>
        </p>
      </nav>

      <details className="v5b-toc-fold">
        <summary>
          <span className="v5b-toc__label">On this page</span>
          <span className="v5b-toc-fold__count">{headings.length} sections</span>
        </summary>
        <nav aria-label="Contents">{list}</nav>
      </details>
    </>
  )
}
