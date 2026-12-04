'use client'

// ── Shared GSAP setup ──────────────────────────────────────────────────────
// One registration point for the whole site. Plugins are imported individually
// so the bundle only carries what is actually used; nothing here pulls in the
// full gsap/all barrel.
//
// Performance contract for every animation built on this module:
//   · transform and opacity only — never width/height/top/left/filter on scroll
//   · no pinning below `TABLET`; phones get the static composition instead
//   · every ScrollTrigger is killed on unmount (useGSAP's scope handles this)
//   · prefers-reduced-motion means the final state, rendered immediately

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

let registered = false

export function setupGsap() {
  if (registered || typeof window === 'undefined') return gsap
  gsap.registerPlugin(ScrollTrigger)

  // Mobile browsers resize the viewport when the address bar hides/shows.
  // Without this, every such resize refreshes all triggers mid-scroll, which
  // is the single biggest cause of stutter on phones. A real resize (a window
  // dragged, full screen toggled) still refreshes: every trigger's position
  // depends on the screen's height, and stale ones fire in the wrong places.
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load,resize',
  })

  // Keep the ticker from trying to "catch up" after a long frame (tab wake,
  // heavy image decode), which otherwise lands as a visible jump.
  gsap.ticker.lagSmoothing(500, 33)

  registered = true
  if (process.env.NODE_ENV !== 'production') window.__gsap = gsap
  return gsap
}

// ── Viewport helpers ───────────────────────────────────────────────────────
export const MOBILE = '(max-width: 639px)'
export const TABLET = '(max-width: 1023px)'
export const DESKTOP = '(min-width: 1024px)'

export function matches(query) {
  if (typeof window === 'undefined') return false
  return window.matchMedia(query).matches
}

export function prefersReducedMotion() {
  return matches('(prefers-reduced-motion: reduce)')
}

/** True when expensive scroll work (pinning, scrubbed timelines) should be skipped. */
export function skipHeavyMotion() {
  return prefersReducedMotion() || matches(TABLET)
}

// ── will-change discipline ─────────────────────────────────────────────────
// Promoting a layer costs memory, and a layer left promoted costs it forever.
// Promote for the duration of a tween, then drop back.
export function promote(targets) {
  gsap.set(targets, { willChange: 'transform, opacity' })
}
export function demote(targets) {
  gsap.set(targets, { willChange: 'auto' })
}

/**
 * Reveal elements as they enter the viewport.
 *
 * Deliberately IntersectionObserver + CSS rather than GSAP:
 *   · no tween per element, so a long page carries no animation bookkeeping
 *   · the browser runs the transition on the compositor, independent of rAF —
 *     a throttled or busy main thread cannot strand an element half-revealed
 *   · it FAILS VISIBLE. The hidden start state is gated behind an attribute
 *     this function sets, so if the script never runs the content is simply
 *     there. For a portfolio, invisible-on-error is the one unacceptable bug.
 *
 * @param {Element} root  container whose [data-reveal] descendants animate
 * @param {object} [opts]
 * @returns {() => void} cleanup
 */
export function observeReveals(root, opts = {}) {
  // The top of the root is pushed far above the screen, so an item that is
  // already above it counts as seen. A fast flick or an anchor jump can carry
  // an item from below the screen to above it between two frames; without
  // this it would never be "on screen" and would stay hidden for good.
  const { stagger = 70, rootMargin = '100000px 0px -12% 0px', threshold = 0.1 } = opts
  if (!root) return () => {}

  const items = Array.from(root.querySelectorAll('[data-reveal]'))
  if (!items.length) return () => {}

  // Everything is visible until we know we can animate it.
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    return () => {}
  }

  root.setAttribute('data-reveal-ready', 'true')

  const observer = new IntersectionObserver(
    (entries) => {
      // Stagger within the group that crossed together, in document order.
      const entering = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)

      entering.forEach((entry, i) => {
        entry.target.style.transitionDelay = `${i * stagger}ms`
        entry.target.setAttribute('data-in', 'true')
        observer.unobserve(entry.target)
      })

      // Anything earlier in the group than an item now showing has been
      // passed, so it shows too: the page never has a hole above what is in.
      const last = entering.reduce((max, e) => Math.max(max, items.indexOf(e.target)), -1)
      for (let i = 0; i < last; i++) {
        if (items[i].getAttribute('data-in') !== 'true') {
          items[i].setAttribute('data-in', 'true')
          observer.unobserve(items[i])
        }
      }
    },
    { rootMargin, threshold }
  )

  items.forEach((item) => observer.observe(item))

  return () => observer.disconnect()
}

export { gsap, ScrollTrigger }
