'use client'

import { useEffect, useRef } from 'react'
import { setupGsap, gsap, ScrollTrigger, observeReveals } from '../../lib/motion'
import { geometry, clipPath } from './stretch'

// The same three moves on every project. Each is a tile that rests as a mark
// and stretches into a card as the act scrolls by.
const STEPS = [
  {
    k: 'Scope',
    shape: 'plus',
    t: 'Start with the problem.',
    d: 'Map the journey, name the constraints, and decide what a useful first version actually has to do. Most of what I cut, I cut here.',
  },
  {
    k: 'Build',
    shape: 'star',
    t: 'Make the system tangible.',
    d: 'Connect interface, data and business logic in one working slice. A thing that runs end to end tells you more in a day than a plan tells you in a week.',
  },
  {
    k: 'Finish',
    shape: 'circle',
    t: 'Care for the last mile.',
    d: 'Edge cases, performance, interaction detail. Keep simplifying until it stops feeling like software and starts feeling obvious.',
  },
]

// How long the marks take to arrive, and how far apart they set off.
const GROW = 1.1
const STAGGER = 0.12

/**
 * The process act. Pinned while it scrolls: the heading stays put, the three
 * marks grow in, then stretch together into cards that hold the steps.
 *
 * All of that is an enhancement. The markup is three ordinary cards, and that
 * is what shows without script, with reduced motion and on narrow screens —
 * the act only takes its extra scroll length once the script has taken over
 * ([data-stretch='live'] in home.css), so nothing is left as dead space.
 */
export default function Process() {
  const root = useRef(null)

  useEffect(() => observeReveals(root.current), [])

  useEffect(() => {
    setupGsap()
    const section = root.current
    if (!section) return

    const mm = gsap.matchMedia()
    mm.add('(min-width: 860px) and (prefers-reduced-motion: no-preference)', () => {
      const tiles = Array.from(section.querySelectorAll('[data-tile]')).map((el) => ({
        el,
        kind: el.dataset.tile,
        meta: el.querySelector('[data-meta]'),
        k: el.querySelector('[data-k]'),
        text: el.querySelector('[data-text]'),
        center: el.querySelector('[data-center]'),
        grow: 0,
        w: 0,
        h: 0,
        geo: null,
        nameY: 0,
      }))
      const state = { open: 0 }

      function measure() {
        tiles.forEach((tile) => {
          tile.w = tile.el.clientWidth
          tile.h = tile.el.clientHeight
          tile.geo = geometry(tile.kind, tile.w, tile.h)
          tile.el.style.setProperty('--end', `${Math.round(tile.geo.end)}px`)
          // where the name settles: the label's own place at the head of the
          // card's text, which the CSS centres in the card (offsets ignore the
          // arrival's transform, so this holds mid-animation too)
          tile.nameY = tile.meta.offsetTop + tile.k.offsetTop + tile.k.offsetHeight / 2
        })
      }

      // the step itself only reads once the card is most of the way open; as a
      // small mark it would be cut mid-sentence by the shape
      const textIn = (open) => Math.min(1, Math.max(0, (open - 0.55) / 0.35))
      // The name sits in the middle of the resting mark and rides up with the
      // stretch to the head of the card's text, on the shape's own axis, so it
      // reads as the label of the title and paragraph below it. It is the same
      // word throughout, so it is never two labels.

      function draw() {
        tiles.forEach((tile) => {
          if (!tile.geo) return
          tile.el.style.clipPath = clipPath(tile.kind, tile.geo, tile.w, tile.h, tile.grow, state.open)
          tile.text.style.opacity = textIn(state.open)
          const lift = tile.nameY - tile.h / 2
          tile.center.style.transform = `translateY(${Math.round(lift * state.open * 100) / 100}px)`
        })
      }

      // the act takes its pinned length now, before anything is measured
      section.dataset.stretch = 'live'
      measure()
      draw()

      const metas = tiles.map((t) => t.meta)
      // the note sits at the foot of the pinned stage, below where the scroll
      // reveal would ever see it arrive, so it comes in with the marks instead
      const note = section.querySelector('[data-note]')
      const arrive = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      arrive.fromTo(tiles, { grow: 0 }, { grow: 1, duration: GROW, stagger: STAGGER, onUpdate: draw }, 0)
      arrive.fromTo(metas, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: GROW, stagger: STAGGER }, GROW * 0.12)
      arrive.fromTo(note, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: GROW }, GROW * 0.3)

      const arrival = ScrollTrigger.create({
        trigger: section,
        start: 'top 70%',
        end: 'max',
        onEnter: () => arrive.play(),
        onLeaveBack: () => arrive.reverse(),
      })
      // opened from an anchor further down: arrive already arrived
      if (arrival.isActive) arrive.progress(1)

      const stretch = gsap.to(state, {
        open: 1,
        ease: 'power2.inOut',
        onUpdate: draw,
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.5,
        },
      })

      const resize = new ResizeObserver(() => {
        measure()
        draw()
      })
      resize.observe(section.querySelector('.v5-proc__row'))

      // the act just grew by its pinned length: everything below it moved, so
      // re-measure, and if the page opened on an anchor further down (the
      // browser jumped there before the act grew), land on it again
      requestAnimationFrame(() => {
        ScrollTrigger.refresh()
        const hash = window.location.hash
        const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null
        if (target && section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
          target.scrollIntoView()
        }
      })

      return () => {
        resize.disconnect()
        arrival.kill()
        arrive.kill()
        stretch.scrollTrigger?.kill()
        stretch.kill()
        delete section.dataset.stretch
        tiles.forEach((tile) => {
          tile.el.style.clipPath = ''
          tile.el.style.removeProperty('--end')
          tile.text.style.opacity = ''
          tile.center.style.transform = ''
        })
        gsap.set([...metas, note], { clearProps: 'transform,opacity,visibility' })
      }
    })

    // Narrow screens: no pin and no stage, but the same figure. The cards
    // are stacked, so each one arrives as its mark when it comes up the
    // screen and stretches open into its card as it rises towards the
    // middle — every tile on its own scroll, so the one being read is the
    // one moving.
    mm.add('(max-width: 859px) and (prefers-reduced-motion: no-preference)', () => {
      section.dataset.stretch = 'each'

      const tiles = Array.from(section.querySelectorAll('[data-tile]')).map((el) => ({
        el,
        kind: el.dataset.tile,
        meta: el.querySelector('[data-meta]'),
        k: el.querySelector('[data-k]'),
        text: el.querySelector('[data-text]'),
        center: el.querySelector('[data-center]'),
        grow: 0,
        open: 0,
        w: 0,
        h: 0,
        geo: null,
        nameY: 0,
      }))

      function measure(tile) {
        tile.w = tile.el.clientWidth
        tile.h = tile.el.clientHeight
        tile.geo = geometry(tile.kind, tile.w, tile.h)
        tile.el.style.setProperty('--end', `${Math.round(tile.geo.end)}px`)
        tile.nameY = tile.meta.offsetTop + tile.k.offsetTop + tile.k.offsetHeight / 2
      }

      const textIn = (open) => Math.min(1, Math.max(0, (open - 0.55) / 0.35))

      function draw(tile) {
        if (!tile.geo) return
        tile.el.style.clipPath = clipPath(tile.kind, tile.geo, tile.w, tile.h, tile.grow, tile.open)
        tile.text.style.opacity = textIn(tile.open)
        const lift = tile.nameY - tile.h / 2
        tile.center.style.transform = `translateY(${Math.round(lift * tile.open * 100) / 100}px)`
      }

      const triggers = []
      const tweens = []
      tiles.forEach((tile) => {
        measure(tile)
        draw(tile)

        const arrive = gsap.fromTo(tile, { grow: 0 }, {
          grow: 1,
          duration: GROW,
          ease: 'power3.out',
          paused: true,
          onUpdate: () => draw(tile),
        })
        tweens.push(arrive)
        const arrival = ScrollTrigger.create({
          trigger: tile.el,
          start: 'top 92%',
          end: 'max',
          onEnter: () => arrive.play(),
          onLeaveBack: () => arrive.reverse(),
        })
        if (arrival.isActive) arrive.progress(1)
        triggers.push(arrival)

        const stretch = gsap.to(tile, {
          open: 1,
          ease: 'power2.inOut',
          onUpdate: () => draw(tile),
          scrollTrigger: {
            trigger: tile.el,
            start: 'top 78%',
            end: 'top 30%',
            scrub: 0.5,
          },
        })
        tweens.push(stretch)
      })

      const resize = new ResizeObserver(() => {
        tiles.forEach((tile) => { measure(tile); draw(tile) })
      })
      resize.observe(section.querySelector('.v5-proc__row'))

      requestAnimationFrame(() => ScrollTrigger.refresh())

      return () => {
        resize.disconnect()
        triggers.forEach((t) => t.kill())
        tweens.forEach((t) => { t.scrollTrigger?.kill(); t.kill() })
        delete section.dataset.stretch
        tiles.forEach((tile) => {
          tile.el.style.clipPath = ''
          tile.el.style.removeProperty('--end')
          tile.text.style.opacity = ''
          tile.center.style.transform = ''
        })
      }
    })

    return () => mm.revert()
  }, [])

  return (
    <section ref={root} className="v5-act v5-proc" id="process" data-mood="paper">
      <div className="v5-proc__stage">
        <h2 className="v5-proc__title" data-reveal>
          Same three moves,<br />
          <em>every single time.</em>
        </h2>

        <p className="v5-proc__note" data-note>
          Whatever the project, <span>the order stays the same</span>.
        </p>

        <ol className="v5-proc__row">
          {STEPS.map((step) => (
            <li className="v5-proc__item" key={step.k}>
              <div className={`v5-proc__tile v5-proc__tile--${step.shape}`} data-tile={step.shape}>
                <span className="v5-proc__center" data-center aria-hidden="true">{step.k}</span>
                <div className="v5-proc__meta" data-meta>
                  <span className="v5-proc__k" data-k>{step.k}</span>
                  <div className="v5-proc__text" data-text>
                    <h3 className="v5-proc__t">{step.t}</h3>
                    <p className="v5-proc__d">{step.d}</p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
