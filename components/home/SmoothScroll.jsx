'use client'

import { useEffect } from 'react'
import { setupGsap, gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'

/**
 * Desktop-only scroll smoothing.
 *
 * Three guards, all deliberate:
 *   1. `syncTouch` stays off (the default) and we skip Lenis entirely on
 *      coarse pointers — hijacking touch means fighting the OS's own momentum
 *      and rubber-band physics, which is what makes smooth-scroll libraries
 *      feel laggy on phones. Touch devices get native scroll, which the
 *      compositor already runs off the main thread.
 *   2. `prefers-reduced-motion` disables it outright.
 *   3. Lenis is driven from gsap.ticker rather than its own requestAnimationFrame,
 *      so Lenis and ScrollTrigger share a single rAF loop instead of running two
 *      that can interleave badly.
 *
 * Renders nothing.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches
    if (coarse || prefersReducedMotion()) return

    setupGsap()

    let lenis
    let tick
    let cancelled = false
    const html = document.documentElement
    const previousScrollBehavior = html.style.scrollBehavior

    // globals.css sets `html { scroll-behavior: smooth }`, which would fight
    // Lenis for control of every anchor jump.
    html.style.scrollBehavior = 'auto'

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return

      lenis = new Lenis({
        duration: 1.05,
        // slightly flattened expo-out: quick to respond, long to settle
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        touchMultiplier: 1.6,
      })

      lenis.on('scroll', ScrollTrigger.update)

      tick = (time) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(500, 33)

      // In-page anchors go through Lenis so the nav glides instead of jumping.
      const onClick = (event) => {
        const anchor = event.target.closest?.('a[href^="#"]')
        if (!anchor) return
        const id = anchor.getAttribute('href')
        if (!id || id === '#') {
          event.preventDefault()
          lenis.scrollTo(0)
          return
        }
        const target = document.querySelector(id)
        if (!target) return
        event.preventDefault()
        lenis.scrollTo(target, { offset: -70 })
      }
      document.addEventListener('click', onClick)
      lenis.__onClick = onClick
    })

    return () => {
      cancelled = true
      if (tick) gsap.ticker.remove(tick)
      if (lenis) {
        if (lenis.__onClick) document.removeEventListener('click', lenis.__onClick)
        lenis.destroy()
      }
      html.style.scrollBehavior = previousScrollBehavior
    }
  }, [])

  return null
}
