'use client'

import { ArrowUpRight } from 'lucide-react'
import useMagnetic from './useMagnetic'

// What he builds, one at a time. The last line is the summary the others add
// up to, and the roll comes back round to the first.
const WORDS = ['AI agents.', 'desktop software.', 'real-time systems.', 'the whole stack.']

/**
 * The opening viewport.
 *
 * Built like a magazine opener rather than a landing page: the name set as
 * large as the page is wide, one portrait, and one sentence whose last words
 * turn over to say what he builds. Nothing here is a card or a badge.
 *
 * None of it waits on script. The entrance, the roll and the name's size are
 * all CSS (home.css, "hero" and "hero entrance"), so the first paint is the
 * finished composition and a slow or failed hydration changes nothing.
 */
export default function Hero() {
  const primaryRef = useMagnetic()

  return (
    <section className="v5-hero" id="top" data-mood="ink">
      <div className="v5-hero__body">
        <div className="v5-hero__copy">
          <p className="v5-hero__title">
            <span className="visually-hidden">
              I build AI agents, desktop software and real-time systems — the whole stack.
            </span>
            <span className="v5-hero__line v5-hero__lead" aria-hidden="true"><span>I build</span></span>
            {/* The entrance rises the outer span and the roll turns the track
                inside it — two animations on one element would fight over
                the same transform. */}
            <span className="v5-hero__line v5-hero__roll" aria-hidden="true">
              <span>
                <span className="v5-hero__track">
                  {WORDS.concat(WORDS[0]).map((word, i) => (
                    <span className="v5-hero__word" key={`${word}-${i}`}>{word}</span>
                  ))}
                </span>
              </span>
            </span>
          </p>

          <p className="v5-hero__sub">
            Final-year Computer Science student at Lovely Professional University.
            My favourite part is the moment a messy idea becomes something you
            can actually use.
          </p>

          <div className="v5-hero__acts">
            <a ref={primaryRef} href="#projects" className="v5-btn v5-btn--primary">
              See the projects
            </a>
            <a
              href="/resume/general%20cv.pdf"
              target="_blank"
              rel="noreferrer"
              className="v5-link"
            >
              Résumé
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <figure className="v5-hero__figure">
          <div className="v5-hero__avatar">
            <img
              src="/profile-denim-480.webp"
              srcSet="/profile-denim-480.webp 480w, /profile-denim-780.webp 780w, /profile-denim-1086.webp 1086w"
              sizes="(max-width: 859px) 46vw, 26vw"
              alt="Vibhav Yadav"
              width="780"
              height="1040"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </figure>
      </div>

      <h1 className="v5-hero__name">
        <span>Vibhav Yadav</span>
      </h1>
    </section>
  )
}
