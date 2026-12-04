'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { observeReveals } from '../../lib/motion'
import { CONTACT_EMAIL } from '../../lib/openMail'
import ContactForm from '../ContactForm'

const CHANNELS = [
  { label: 'LinkedIn', value: 'in/vibhav-yadav', href: 'https://www.linkedin.com/in/vibhav-yadav/' },
  { label: 'GitHub', value: 'Vibhav-y', href: 'https://github.com/Vibhav-y' },
]

export default function Contact() {
  const root = useRef(null)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const timer = useRef(null)

  useEffect(() => observeReveals(root.current), [])

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      setFailed(false)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2400)
    } catch {
      setFailed(true)
    }
  }

  return (
    <section ref={root} className="v5-act" id="contact" data-mood="ink">
      <div className="v5-actHead">
        <h2 data-reveal>
          What are you<br />
          <em>working on?</em>
        </h2>
      </div>

      <div className="v5-contact__grid">
        <div>
          <p className="v5-about__lede" data-reveal style={{ maxWidth: '18ch' }}>
            Hiring, building something, or just saying hi.
          </p>

          <ul className="v5-chan" data-reveal>
            <li>
              <span className="v5-chan__k">Email</span>
              <a className="v5-chan__v" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <button
                type="button"
                className="v5-copy"
                onClick={copyEmail}
                data-done={copied ? 'true' : undefined}
              >
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </li>
            {CHANNELS.map((channel) => (
              <li key={channel.label}>
                <span className="v5-chan__k">{channel.label}</span>
                <a
                  className="v5-chan__v v5-link"
                  href={channel.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {channel.value}
                </a>
              </li>
            ))}
          </ul>

          {failed ? (
            <p className="v5-contact__fail" role="status">
              Copying isn&rsquo;t available here — the address is {CONTACT_EMAIL}.
            </p>
          ) : null}
        </div>

        <div data-reveal>
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
