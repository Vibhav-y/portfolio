'use client'

import { useEffect } from 'react'
import { setupGsap, gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'

// Ground tokens ramp slowly between moods; ink tokens step quickly at the
// ramp's midpoint, so text is never a mid-tone on a mid-tone for long.
const GROUND = ['--bg', '--bg-raise', '--bg-sink', '--line', '--line-hi']
const INK = ['--fg', '--mute', '--dim', '--accent', '--on-accent']

// The ground takes this long to travel from one mood to the next …
const RAMP = 0.5
// … and the ink changes over this short window centred on its midpoint.
const STEP = 0.2

/** Reads an act's mood out of the CSS (its --m-* tokens), so home.css is the
 *  only place a colour is ever written down. */
function readMood(section) {
  const cs = getComputedStyle(section)
  const mood = {}
  GROUND.concat(INK).forEach((k) => {
    mood[k] = cs.getPropertyValue(`--m-${k.slice(2)}`).trim()
  })
  return mood
}

function pick(mood, keys) {
  const out = {}
  keys.forEach((k) => { out[k] = mood[k] })
  return out
}

/**
 * Hands the page from one act's ground to the next — an enhancement on top
 * of the CSS, never a requirement for it.
 *
 * Without this, every act paints its own mood (home.css, "moods") and the
 * page is complete, with hard seams. Once this runs it marks `.v5` with
 * [data-moods]: the acts stop painting, and one ground under the whole page
 * ramps from mood to mood as each act takes the middle of the screen.
 *
 * Switched, not scrubbed: a scrubbed ramp parks the page on a muddy in-between
 * the moment a visitor stops scrolling at a boundary. A switch always lands.
 *
 * One watcher decides which act is under the middle of the screen on every
 * scroll update, rather than each act toggling itself: a fast flick can carry
 * an act through the middle and out again inside one frame, and a toggle that
 * fires for neither edge would leave the page on the wrong ground for good.
 *
 * Renders nothing.
 */
export default function MoodShift() {
  useEffect(() => {
    setupGsap()
    const root = document.querySelector('.v5')
    if (!root) return

    // <html> is the canvas behind everything, scrollbar track included
    const paperEls = [document.documentElement, document.body]
    const sections = Array.from(document.querySelectorAll('[data-mood]'))
    if (!sections.length) return

    const moods = new Map(sections.map((s) => [s, readMood(s)]))

    // The nav floats over everything, so it keeps a mood of its own: it
    // usually follows the page, but a stretch of the page can switch the
    // ground early, behind something that covers the screen, and ask the
    // nav to switch later, once that something starts to leave.
    const nav = root.querySelector('.v5-nav')

    /** One surface that carries a mood: its tokens, and anything painted
     *  with its ground. Switches by tweening, so it always lands. */
    function surface(el, canvas) {
      let current = null
      let tweens = []
      return {
        apply(section, instant) {
          const mood = moods.get(section)
          const name = section.dataset.mood
          if (!mood || name === current) return
          current = name

          tweens.forEach((t) => t.kill())
          tweens = []

          if (instant || prefersReducedMotion()) {
            gsap.set(el, mood)
            if (canvas) gsap.set(canvas, { backgroundColor: mood['--bg'] })
            return
          }

          tweens.push(gsap.to(el, { ...pick(mood, GROUND), duration: RAMP, ease: 'power2.out' }))
          tweens.push(gsap.to(el, {
            ...pick(mood, INK),
            duration: STEP,
            delay: RAMP / 2 - STEP / 2,
            ease: 'power2.out',
          }))
          // the canvas under the page, so overscroll never shows the old ground
          if (canvas) {
            tweens.push(gsap.to(canvas, { backgroundColor: mood['--bg'], duration: RAMP, ease: 'power2.out' }))
          }
        },
        reset() { current = null },
        kill() { tweens.forEach((t) => t.kill()) },
      }
    }

    const page = surface(root, paperEls)
    const bar = nav ? surface(nav, null) : null

    // Take over from the per-act grounds only once the first mood is set on
    // the page itself, so there is no frame where neither is painting.
    page.apply(sections[0], true)
    bar?.apply(sections[0], true)
    root.dataset.moods = 'live'

    // each act's span, measured (and re-measured on refresh) by ScrollTrigger.
    // An element can ask to take over earlier than the middle of the screen
    // with data-mood-start (a ScrollTrigger start, e.g. 'top 75%'). A mood
    // inside an act holds until that act ends, so it hands straight over to
    // the next act rather than dropping back to its host's mood across the
    // act's bottom padding in between.
    //
    // data-mood-nav-start does the same for the nav alone; without it the nav
    // switches where the page does.
    const span = (section, start) =>
      ScrollTrigger.create({
        trigger: section,
        start: start || 'top 55%',
        endTrigger: section.parentElement?.closest('[data-mood]') || section,
        end: 'bottom 55%',
      })
    const spans = sections.map((s) => span(s, s.dataset.moodStart))
    const navSpans = sections.map((s, i) =>
      s.dataset.moodNavStart ? span(s, s.dataset.moodNavStart) : spans[i]
    )

    // Acts sit end to end, so at most one of them covers any point. A mood
    // can also sit inside an act (the stretch the last project card leaves
    // on), and then the inner one — later in the document — wins.
    function under(list, y) {
      let found = null
      list.forEach((s) => {
        // an element with no box (display: none, as the tail is on phones)
        // still gets a span; it must never win
        if (y >= s.start && y < s.end && s.trigger.getClientRects().length) found = s
      })
      return found
    }

    function update(y, instant) {
      const here = under(spans, y)
      if (here) page.apply(here.trigger, instant)
      const navHere = under(navSpans, y)
      if (navHere) bar?.apply(navHere.trigger, instant)
    }

    const watcher = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => update(self.scroll()),
      onRefresh: (self) => update(self.scroll()),
    })

    // Land on the right ground for wherever the page opened (an anchor link)
    // without playing a ramp nobody asked for.
    page.reset()
    bar?.reset()
    update(watcher.scroll(), true)

    return () => {
      watcher.kill()
      new Set(spans.concat(navSpans)).forEach((s) => s.kill())
      page.kill()
      bar?.kill()
      delete root.dataset.moods
      INK.concat(GROUND).forEach((k) => {
        root.style.removeProperty(k)
        nav?.style.removeProperty(k)
      })
      paperEls.forEach((el) => { el.style.backgroundColor = '' })
    }
  }, [])

  return null
}
