'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Per-project image strip.
 *
 * Built on native CSS scroll-snap rather than a JS carousel: the browser
 * handles the momentum, the snapping and the touch physics on the compositor,
 * so it is smooth on phones for free and costs no animation frames. The script
 * here only mirrors scroll position into a counter and drives the two buttons —
 * with JS off it degrades to a perfectly usable swipeable strip.
 */
export default function Gallery({ items, name }) {
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)

  const sync = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const slide = track.firstElementChild
    if (!slide) return
    const step = slide.getBoundingClientRect().width + 12
    setIndex(Math.round(track.scrollLeft / step))
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(sync)
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      track.removeEventListener('scroll', onScroll)
    }
  }, [sync])

  const go = useCallback((dir) => {
    const track = trackRef.current
    if (!track) return
    const slide = track.firstElementChild
    if (!slide) return
    const step = slide.getBoundingClientRect().width + 12
    track.scrollBy({ left: dir * step, behavior: 'smooth' })
  }, [])

  const count = items.length

  return (
    <div className="v5-gal">
      <div
        className="v5-gal__track"
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label={`${name} screenshots`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
        }}
      >
        {items.map((item, i) => (
          <figure className="v5-gal__slide" key={item.src}>
            <img
              src={item.src}
              alt={item.alt}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable="false"
            />
            {item.placeholder ? (
              <figcaption className="v5-gal__ph">Placeholder</figcaption>
            ) : null}
          </figure>
        ))}
      </div>

      <div className="v5-gal__bar">
        <span className="v5-gal__count">
          {String(Math.min(index + 1, count)).padStart(2, '0')}
          <i> / </i>
          {String(count).padStart(2, '0')}
        </span>
        <span className="v5-gal__btns">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={`Previous ${name} screenshot`}
            disabled={index <= 0}
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={`Next ${name} screenshot`}
            disabled={index >= count - 1}
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  )
}
