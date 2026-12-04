'use client'

import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../lib/motion'

const VIDEO = /\.(mp4|webm|mov)$/i

/**
 * A post's cover: an image (an animated SVG, GIF or WebP plays as it is) or a
 * short looping video. A post can give one cover for each reading theme; both
 * are rendered and the CSS shows the one that matches the page, so the right
 * one is there from the first paint (blog.css, .v5b-media).
 */
export default function CoverMedia({ src, srcLight, poster, posterLight, eager = false }) {
  if (!src) return null
  if (!srcLight) return <Media src={src} poster={poster} eager={eager} />
  return (
    <>
      <Media src={src} poster={poster} eager={eager} theme="dark" />
      <Media src={srcLight} poster={posterLight ?? poster} eager={eager} theme="light" />
    </>
  )
}

function Media({ src, poster, eager, theme }) {
  if (VIDEO.test(src)) return <Video src={src} poster={poster} theme={theme} />
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="v5b-media"
      data-theme={theme}
      src={src}
      alt=""
      decoding="async"
      {...(eager ? { fetchPriority: 'high' } : { loading: 'lazy' })}
    />
  )
}

// Muted, looping and inline, so it can autoplay everywhere; held on its
// first frame (or the poster) for readers who ask for less motion.
function Video({ src, poster, theme }) {
  const ref = useRef(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (prefersReducedMotion()) {
      video.pause()
      video.removeAttribute('autoplay')
    }
  }, [])

  return (
    <video
      ref={ref}
      className="v5b-media"
      data-theme={theme}
      src={src}
      poster={poster ?? undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
    />
  )
}
