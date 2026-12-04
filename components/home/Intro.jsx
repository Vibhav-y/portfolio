'use client'

import { useLayoutEffect, useState } from 'react'
import { STROKES, SIGNATURE_VIEWBOX } from './signature'
import { INTRO_ATTR } from './introGate'

// The intro writes the signature at 0.6x its original cadence, so the whole
// opening clears in under two seconds.
const SPEED = 0.6

/**
 * The opening: the signature writes itself, draws back, and the ground lifts
 * off the page underneath.
 *
 * Once it plays, all of it is CSS (home.css, "the opening"), so it starts on
 * the first paint and finishes on its own clock whether or not hydration ever
 * happens; it cannot strand a black screen. The hero's entrance is timed off
 * the same clock (`--intro`), so the two hand over without a gap.
 *
 * Whether it plays at all is decided before the first paint, by the inline
 * script in the root layout (introGate.js): only on a hard refresh or a visitor's
 * first load, never for crawlers or reduced motion. Script here only takes it
 * away: when that decision says skip, when Skip is pressed, and when the
 * visitor comes back to the home page from inside the site.
 */

// Set once the opening has run or been skipped in this page load, so coming
// back to the home page from the blog inside the app finds it spent. A flag
// set only by the opening itself, never by the effect, because React runs
// effects twice in development.
let spent = false

export default function Intro({ onSkip }) {
  const [shown, setShown] = useState(true)

  useLayoutEffect(() => {
    const play = document.documentElement.getAttribute(INTRO_ATTR) === 'play'
    if (!play || spent) {
      setShown(false)
      onSkip?.()
    }
  }, [onSkip])

  function skip() {
    spent = true
    setShown(false)
    onSkip?.()
  }

  if (!shown) return null

  return (
    <div
      className="v5-intro"
      role="presentation"
      // the last animation on the overlay is its own exit; once it has run,
      // take the node out so nothing is left sitting over the page
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) {
          spent = true
          setShown(false)
        }
      }}
    >
      <div className="v5-intro__bg" />

      <svg
        className="v5-intro__sig"
        viewBox={SIGNATURE_VIEWBOX}
        role="img"
        aria-label="Vibhav Yadav"
      >
        {STROKES.map((stroke, i) => (
          <path
            key={i}
            d={stroke.d}
            pathLength="1"
            style={{
              '--d': `${stroke.duration * SPEED}s`,
              '--t': `${stroke.delay * SPEED}s`,
            }}
          />
        ))}
      </svg>

      <button type="button" className="v5-intro__skip" onClick={skip}>Skip</button>
    </div>
  )
}
