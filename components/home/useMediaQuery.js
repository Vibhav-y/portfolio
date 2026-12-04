'use client'

import { useEffect, useState } from 'react'

/**
 * Matches a media query on the client only.
 *
 * Starts false so the server and the first client render agree (no hydration
 * mismatch), then flips after mount. Components use this to render a light
 * static version everywhere and upgrade to the interactive one only where it
 * belongs — the server-rendered markup stays the readable, crawlable one.
 */
export default function useMediaQuery(query) {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])

  return matches
}
