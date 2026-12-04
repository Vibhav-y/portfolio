'use client'

import { useEffect, useLayoutEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import {
  useBlogTheme,
  initialTheme,
  hasChoice,
  applyTheme,
  chooseTheme,
  systemTheme,
} from './theme'
import { prefersReducedMotion } from '../../lib/motion'

/**
 * Dark or light, for reading. Sits in the nav on every blog page. Both icons
 * are always rendered and the CSS shows the right one from the attribute, so
 * the control is correct from the first paint, before this script runs.
 */
export default function ThemeToggle() {
  const theme = useBlogTheme()

  // A visit that arrives by client-side navigation never runs the inline
  // script, so settle the theme here too, before the first paint.
  useLayoutEffect(() => {
    applyTheme(initialTheme())
  }, [])

  // Until the reader picks one, keep following the system as it changes
  // (an OS that switches at sunset, say).
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!query) return
    const onChange = () => { if (!hasChoice()) applyTheme(systemTheme()) }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    const swap = () => chooseTheme(next)
    // one soft cross-fade of the whole page rather than every surface
    // changing on its own clock
    if (document.startViewTransition && !prefersReducedMotion()) {
      document.documentElement.dataset.themeSwap = ''
      const t = document.startViewTransition(swap)
      t.finished.finally(() => delete document.documentElement.dataset.themeSwap)
    } else {
      swap()
    }
  }

  return (
    <button
      type="button"
      className="v5b-theme"
      onClick={toggle}
      aria-label="Dark mode"
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
    >
      <Sun className="v5b-theme__sun" size={16} strokeWidth={1.6} aria-hidden="true" />
      <Moon className="v5b-theme__moon" size={16} strokeWidth={1.6} aria-hidden="true" />
    </button>
  )
}
