'use client'

import { useEffect, useRef } from 'react'
import { Mail } from 'lucide-react'
import { observeReveals } from '../../lib/motion'
import { CONTACT_EMAIL, openMail } from '../../lib/openMail'
import { STROKES, SIGNATURE_VIEWBOX, SIGNATURE_LENGTH } from './signature'

// Four short facts, none of them already said by the hero above.
const FACTS = [
  { k: 'Learned by needing', v: 'CRDTs, libgit2 bindings and agent loops' },
  { k: 'Likes', v: 'Robust backends, and interfaces with personality' },
  { k: 'Certified', v: 'Cloud Computing, IIT Kharagpur — Elite' },
  { k: 'Rated', v: 'Five stars in Java and Python on HackerRank' },
]

// What he is into right now, turning over under the signature like a P.S.
const NOW = [
  'RAG pipelines.',
  'retrieval quality.',
  'developer tooling.',
  'data structures.',
]

// The two brand marks, drawn inline so they take the text colour like the
// mail icon does (the icon set has no brand marks).
const GITHUB = 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
const LINKEDIN = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'

function Brand({ d }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

// Where to find him, under the facts.
const LINKS = [
  { label: 'GitHub', href: 'https://github.com/Vibhav-y', icon: GITHUB, handle: 'Vibhav-y' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vibhav-yadav/', icon: LINKEDIN, handle: 'in/vibhav-yadav' },
]

// The scroll writes the signature between these two points of the drawing
// passing through the screen (percentages of its `cover` range), each stroke
// in its own slice of that window, in the order the pen made them.
const DRAW_FROM = 12
const DRAW_TO = 52

function range(at) {
  return `${(DRAW_FROM + (at / SIGNATURE_LENGTH) * (DRAW_TO - DRAW_FROM)).toFixed(2)}%`
}

/**
 * The about act, as a short signed note: one sentence, his signature written
 * out by the scroll, a P.S. on what he is into right now, and four facts.
 *
 * The writing is a CSS scroll-driven animation (home.css, "act: about"), so it
 * needs no script, and where scroll timelines are unsupported or motion is
 * reduced the signature is simply there, already written.
 */
export default function About() {
  const root = useRef(null)

  useEffect(() => observeReveals(root.current), [])

  return (
    <section ref={root} className="v5-act" id="about" data-mood="ink">
      <div className="v5-about__top">
        <h2 className="v5-about__statement" data-reveal>
          Make it work, then make it feel good.{' '}
          <span>
            The empty states, the error copy, the <b>hundred milliseconds</b>{' '}
            before a thing responds.
          </span>
        </h2>

        <svg
          className="v5-about__sig"
          viewBox={SIGNATURE_VIEWBOX}
          role="img"
          aria-label="Signed, Vibhav Yadav"
        >
          {STROKES.map((stroke, i) => (
            <path
              key={i}
              d={stroke.d}
              pathLength="1"
              style={{
                '--from': range(stroke.delay),
                '--to': range(stroke.delay + stroke.duration),
              }}
            />
          ))}
        </svg>
      </div>

      <div className="v5-now" data-reveal>
        <span className="v5-now__k">Currently</span>
        <span className="v5-now__line">
          Going down the rabbit hole on
          <span className="v5-now__wheel" aria-hidden="true">
            <ul>
              {NOW.map((word) => <li key={word}>{word}</li>)}
            </ul>
          </span>
          <span className="visually-hidden">
            {NOW.join(' ')}
          </span>
        </span>
      </div>

      <dl className="v5-about__facts">
        {FACTS.map((fact) => (
          <div className="v5-fact" key={fact.k} data-reveal>
            <dt>{fact.k}</dt>
            <dd>{fact.v}</dd>
          </div>
        ))}
      </dl>

      <ul className="v5-about__links" data-reveal>
        {LINKS.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noreferrer" className="v5-link">
              <Brand d={link.icon} />
              {link.label}
              <span className="v5-about__handle">{link.handle}</span>
            </a>
          </li>
        ))}
        <li>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="v5-link"
            onClick={(e) => { e.preventDefault(); openMail() }}
          >
            <Mail size={15} aria-hidden="true" />
            Email
            <span className="v5-about__handle">{CONTACT_EMAIL}</span>
          </a>
        </li>
      </ul>
    </section>
  )
}
