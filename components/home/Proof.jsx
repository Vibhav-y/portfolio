'use client'

import { useEffect, useRef, useState } from 'react'
import { setupGsap, gsap, observeReveals, prefersReducedMotion } from '../../lib/motion'

// Every entry here is a real, checkable credential. Nothing is inferred, and
// the verify links go to the issuer rather than to a copy hosted here. The
// image is the certificate itself, shown beside the cursor on hover.
const certImage = (file) => `/Certificates/${encodeURIComponent(file)}`

const CERTS = [
  {
    issuer: 'HackerRank',
    title: 'Frontend Developer (React)',
    date: '5 Nov 2025',
    description: 'Role certification assessing frontend development skills with React.',
    verifyUrl: 'https://www.hackerrank.com/certificates/8df53bbec066',
    image: certImage('image copy 2.webp'),
  },
  {
    issuer: 'HackerRank',
    title: 'Python (Basic)',
    date: '5 Nov 2025',
    description: 'Skill certification covering foundational Python programming.',
    verifyUrl: 'https://www.hackerrank.com/certificates/27eace2083ff',
    image: certImage('image copy.webp'),
  },
  {
    issuer: 'NPTEL',
    title: 'Cloud Computing',
    note: 'Elite',
    date: 'Jan–Apr 2025',
    description: 'The 12-week IIT Kharagpur course, completed with an Elite grade.',
    verifyUrl: null,
    image: certImage('image.webp'),
  },
  {
    issuer: 'Oracle',
    title: 'Data Platform Foundations',
    date: '26 Mar 2026',
    description: 'Oracle Data Platform 2025 Certified Foundations Associate.',
    verifyUrl: null,
    image: certImage('image copy 3.webp'),
  },
]

// Where hovering is a thing: a mouse or trackpad, not a finger.
const HOVER = '(hover: hover) and (pointer: fine)'
// Gap between the cursor and the certificate beside it, in px.
const NUDGE = 28

export default function Proof() {
  const root = useRef(null)
  const peek = useRef(null)
  const move = useRef(null) // set below: move(clientX, clientY)
  const [active, setActive] = useState(-1) // the row under the cursor
  const [open, setOpen] = useState(-1) // the row opened by a tap, where there is no hover

  useEffect(() => observeReveals(root.current), [])

  // The certificate follows the cursor a beat behind it, held beside it
  // rather than under it so the row stays readable, and kept on screen.
  useEffect(() => {
    setupGsap()
    const el = peek.current
    if (!el || !window.matchMedia(HOVER).matches) return
    const still = prefersReducedMotion()
    const xTo = gsap.quickTo(el, 'x', { duration: still ? 0 : 0.55, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: still ? 0 : 0.55, ease: 'power3' })
    move.current = (cx, cy) => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const right = cx + NUDGE + w <= window.innerWidth - 16
      xTo(right ? cx + NUDGE : cx - NUDGE - w)
      yTo(Math.min(Math.max(cy - h / 2, 16), window.innerHeight - h - 16))
    }
    return () => { move.current = null }
  }, [])

  useEffect(() => {
    const el = peek.current
    if (!el || !move.current) return
    const on = active >= 0
    gsap.to(el, {
      autoAlpha: on ? 1 : 0,
      scale: on ? 1 : 0.92,
      duration: prefersReducedMotion() ? 0 : on ? 0.35 : 0.2,
      ease: on ? 'power3.out' : 'power2.in',
      overwrite: 'auto',
    })
  }, [active])

  function enter(i, e) {
    if (!move.current || !CERTS[i].image) return
    // first one in: jump straight to the cursor instead of gliding from
    // wherever the card was last left
    if (active < 0) {
      gsap.set(peek.current, { x: e.clientX + NUDGE, y: e.clientY - peek.current.offsetHeight / 2 })
    }
    move.current(e.clientX, e.clientY)
    setActive(i)
  }

  return (
    <section ref={root} className="v5-act" id="proof" data-mood="bone">
      <div className="v5-actHead">
        <h2 data-reveal>
          Signed off on<br />
          <em>by someone else.</em>
        </h2>
      </div>

      <div className="v5-train" data-reveal>
        <div>
          <span className="v5-train__when">Jun — Jul 2025</span>
          <h3>Full-Stack &amp; DSA Training</h3>
          <span className="v5-train__org">W3Grads</span>
        </div>
        <div>
          <p>
            Built end-to-end applications with React, Node.js, Express and MongoDB,
            and spent the rest of it on the foundations — algorithms, databases and
            networks. The DSA half is the part I still practise.
          </p>
        </div>
      </div>

      <div
        className="v5-certs"
        data-hovering={active >= 0 ? 'true' : undefined}
        onPointerMove={(e) => move.current?.(e.clientX, e.clientY)}
        onPointerLeave={() => setActive(-1)}
      >
        {CERTS.map((cert, i) => (
          <div
            className="v5-cert"
            key={cert.title}
            data-reveal
            data-active={i === active ? 'true' : undefined}
            onPointerEnter={(e) => enter(i, e)}
          >
            <span className="v5-cert__issuer">{cert.issuer}</span>
            <div>
              <h3 className="v5-cert__t">
                {cert.title}
                {cert.note ? <span className="v5-cert__note">{cert.note}</span> : null}
              </h3>
              <p className="v5-cert__d">{cert.description}</p>
            </div>
            <div className="v5-cert__right">
              <span className="v5-cert__date">{cert.date}</span>
              {cert.image ? (
                <button
                  type="button"
                  className="v5-cert__view"
                  aria-expanded={open === i}
                  aria-controls={`cert-shot-${i}`}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {open === i ? 'Hide certificate' : 'View certificate'}
                  <span className="v5-cert__plus" aria-hidden="true" />
                </button>
              ) : null}
              {cert.verifyUrl ? (
                <a
                  className="v5-link"
                  href={cert.verifyUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify
                </a>
              ) : null}
            </div>
            {/* where there is no hover to bring the certificate up beside
                the cursor, a tap opens it here under its row */}
            {cert.image ? (
              <div
                className="v5-cert__shot"
                id={`cert-shot-${i}`}
                data-open={open === i ? 'true' : undefined}
              >
                <div>
                  <img src={cert.image} alt={`${cert.title} certificate`} loading="lazy" decoding="async" />
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {/* the certificate beside the cursor; the row says the same in words */}
      <div className="v5-cert__peek" ref={peek} aria-hidden="true">
        {CERTS.map((cert, i) => (cert.image ? (
          <img
            key={cert.title}
            src={cert.image}
            alt=""
            decoding="async"
            data-on={i === active ? 'true' : undefined}
          />
        ) : null))}
      </div>
    </section>
  )
}
