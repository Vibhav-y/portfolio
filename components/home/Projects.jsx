'use client'

import { useEffect, useRef } from 'react'
import { GitBranch } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import { setupGsap, gsap, ScrollTrigger, observeReveals } from '../../lib/motion'
import { FEATURED_PROJECTS } from '../../lib/projects'
import Gallery from './Gallery'

/**
 * The projects act is a stack of sheets.
 *
 * Every project is one sticky pane a screen tall, so the next one scrolls up
 * over the last one the way the page already wants to — there is no pinning
 * anywhere, nothing rewrites the layout, and the scrollbar keeps telling the
 * truth about how much page is left.
 *
 * The script only touches the card layer inside each pane, and only with
 * transform and opacity. The first card arrives smaller than the screen and
 * grows into it; from then on every card stays full screen and the next one
 * slides up over it; the last one has nothing to cover it, so it shrinks back
 * into a card and leaves the way the first one came in.
 */

// How small the first card is as it comes up the screen: far enough from
// full size that growing into it reads as an opening, not a wobble.
const OPEN = 0.72
// The inset card the last one shrinks back to on its way out.
const EDGE = 0.87
// The corner radius a card has while it is a card, in px before scaling —
// about 17px on screen at OPEN, 21px at EDGE. At full screen it is square,
// and the corner grows and shrinks with the scale.
const ROUND = 24
// How dark the last card gets as it leaves.
const SHADE = 0.26
// Seconds the cards take to catch up with the scroll.
const SCRUB = 0.4


export default function Projects() {
  const root = useRef(null)
  const items = useRef([])
  const cards = useRef([])
  const veils = useRef([])
  const tail = useRef(null)

  useEffect(() => {
    setupGsap()
    return observeReveals(root.current)
  }, [])

  useGSAP(
    () => {
      setupGsap()

      const itemEls = items.current.filter(Boolean)
      const cardEls = cards.current.filter(Boolean)
      const veilEls = veils.current.filter(Boolean)
      const tailEl = tail.current
      const n = cardEls.length

      // With one project there is nothing to stack; the CSS alone still gives
      // a perfectly good full-bleed pane.
      if (n < 2 || !tailEl || itemEls.length !== n) return

      const mm = gsap.matchMedia()

      // Desktop only. A sticky pane a screen tall needs the height, and a
      // scrubbed transform per card is not what a phone should be doing while
      // the address bar resizes the viewport underneath it. Small screens and
      // reduced motion get the same cards as a plain list.
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.set(cardEls, { willChange: 'transform' })
        gsap.set(veilEls[n - 1], { willChange: 'opacity' })

        // The first card grows from a card into the whole screen as it comes
        // up to the top.
        gsap.fromTo(
          cardEls[0],
          { scale: OPEN, borderRadius: ROUND },
          {
            scale: 1,
            borderRadius: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: itemEls[0],
              start: 'top bottom',
              end: 'top top',
              scrub: SCRUB,
            },
          }
        )

        // From there every card stays full screen. The next one simply
        // slides up over it; nothing under it moves. Once it is covered
        // completely it is hidden, because it is still stuck to the top
        // underneath and the last card shrinks on its way out — anything left
        // there would show round its edges. Scrolling back up brings it back
        // before any of it can be seen.
        for (let i = 0; i < n - 1; i++) {
          ScrollTrigger.create({
            trigger: itemEls[i + 1],
            start: 'top top',
            onEnter: () => gsap.set(cardEls[i], { autoAlpha: 0 }),
            onLeaveBack: () => gsap.set(cardEls[i], { autoAlpha: 1 }),
          })
        }

        // Nothing covers the last one, so the tail below it buys the scroll
        // room for it to recede on its own.
        gsap
          .timeline({
            scrollTrigger: {
              trigger: tailEl,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: SCRUB,
            },
          })
          // nothing is covering it, so it holds at full bleed for a beat
          // first — otherwise it starts shrinking for no visible reason the
          // moment it lands
          .fromTo(cardEls[n - 1], { scale: 1 }, { scale: 1, ease: 'none', duration: 0.35 })
          .fromTo(
            cardEls[n - 1],
            { scale: 1, borderRadius: 0 },
            { scale: EDGE, borderRadius: ROUND, ease: 'none', duration: 0.65 }
          )
          .fromTo(
            veilEls[n - 1],
            { opacity: 0 },
            { opacity: SHADE, ease: 'none', duration: 0.65 },
            0.35
          )
      })

      // Phones and tablets: the same stack, sized for a card that is taller
      // than the screen. Each pane sticks once its bottom reaches the foot of
      // the screen (or just under the nav, when it is short enough to fit),
      // so the whole card is read before anything covers it; the next one
      // then slides up over it, and the one underneath sinks back and dims.
      // No pinning and nothing scrubbed but transform and opacity, so the
      // address bar resizing the viewport costs nothing.
      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        const deck = root.current.querySelector('.v5-deck')
        deck.dataset.stack = 'live'

        // the pane's height goes to the CSS, which works out where it sticks
        const sizes = new ResizeObserver(() => {
          cardEls.forEach((card, i) => {
            itemEls[i].style.setProperty('--h', `${card.offsetHeight}px`)
          })
        })
        cardEls.forEach((card) => sizes.observe(card))

        gsap.set(cardEls, { transformOrigin: '50% 100%' })
        const sinks = []
        for (let i = 0; i < n - 1; i++) {
          gsap.set([cardEls[i], veilEls[i]], { willChange: 'transform, opacity' })
          sinks.push(
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: itemEls[i + 1],
                  start: 'top bottom',
                  end: 'top 12%',
                  scrub: SCRUB,
                },
              })
              .fromTo(cardEls[i], { scale: 1 }, { scale: 0.92, ease: 'none' }, 0)
              .fromTo(veilEls[i], { opacity: 0 }, { opacity: 0.5, ease: 'none' }, 0)
          )
        }

        return () => {
          sizes.disconnect()
          sinks.forEach((tl) => { tl.scrollTrigger?.kill(); tl.kill() })
          delete deck.dataset.stack
          itemEls.forEach((item) => item.style.removeProperty('--h'))
          gsap.set([...cardEls, ...veilEls], { clearProps: 'transform,opacity,willChange,transformOrigin' })
        }
      })

      return () => mm.revert()
    },
    { scope: root }
  )


  return (
    <section ref={root} className="v5-act v5-projects" id="projects" data-mood="ink">
      <div className="v5-actHead">
        <h2 data-reveal>
          Three things I built<br />
          <em>because I wanted them to exist.</em>
        </h2>
      </div>

      <div className="v5-deck">
        {FEATURED_PROJECTS.map((project, i) => (
          <div
            className="v5-deck__item"
            key={project.id}
            ref={(el) => { items.current[i] = el }}
          >
            <article
              className="v5-deck__card"
              style={{ '--card-accent': project.accent }}
              ref={(el) => { cards.current[i] = el }}
            >
              <div className="v5-deck__body">
                <header className="v5-deck__meta">
                  <span className="v5-deck__kind">{project.label}</span>
                  <span className="v5-deck__year">{project.year}</span>
                </header>

                <div className="v5-deck__mid">
                  <h3 className="v5-deck__name">{project.name}</h3>
                  <p className="v5-deck__sum">{project.summary}</p>

                  <ul className="v5-deck__pts">
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>

                <footer className="v5-deck__foot">
                  <div className="v5-deck__tags">
                    {project.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>

                  {project.github ? (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noreferrer"
                      className="v5-btn"
                    >
                      <GitBranch size={16} aria-hidden="true" />
                      Read the source
                    </a>
                  ) : (
                    <span
                      className="v5-deck__status"
                      data-live={project.status === 'Live' ? 'true' : undefined}
                    >
                      {project.status}
                    </span>
                  )}
                </footer>
              </div>

              <div className="v5-deck__media">
                <Gallery items={project.gallery} name={project.name} />
              </div>

              <span
                className="v5-deck__veil"
                aria-hidden="true"
                ref={(el) => { veils.current[i] = el }}
              />
            </article>
          </div>
        ))}

        {/* Scroll room for the last card to recede into: it is still stuck to
            the top for as long as this sits inside the stack. It carries the
            next act's mood, switched the moment the last card fills the
            screen — the card hides the change, and shrinks away onto the
            light ground rather than onto the dark. The nav sits over the
            card, so it switches later, as the card starts to shrink (the
            exit timeline below holds for its first 35%). */}
        <div
          className="v5-deck__tail"
          aria-hidden="true"
          ref={tail}
          data-mood="paper"
          data-mood-start="top 95%"
          data-mood-nav-start="top 70%"
        />
      </div>
    </section>
  )
}
