'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { contact as s, playground as p } from '../app/styleNames'
import { CONTACT_EMAIL } from '../lib/openMail'
import ContactForm from './ContactForm'

const CHANNELS = [
  { label: 'LinkedIn', value: 'in/vibhav-yadav', href: 'https://www.linkedin.com/in/vibhav-yadav/' },
  { label: 'GitHub', value: 'Vibhav-y', href: 'https://github.com/Vibhav-y' },
]

export default function ContactCard() {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const copyTimer = useRef(null)

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      setCopyFailed(false)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopyFailed(true)
    }
  }

  return (
    <section id="contact" className={s.section} aria-labelledby="contact-title">
      <div className={s.intro}>
        <span className={s.eyebrow}>Get in touch</span>
        <h2 id="contact-title">What are you<br/><span className={p.purpleText}>working on?</span></h2>
        <p className={s.lede}>Hiring, building something, or just saying hi — a few lines are plenty.</p>

        <ul className={s.channels}>
          <li>
            <span className={s.channelLabel}>Email</span>
            <a className={s.channelValue} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <button type="button" className={s.copy} onClick={copyEmail} data-done={copied || undefined}>
              {copied ? <Check size={14} aria-hidden="true"/> : <Copy size={14} aria-hidden="true"/>}
              <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </li>
          {CHANNELS.map((channel) => (
            <li key={channel.label}>
              <span className={s.channelLabel}>{channel.label}</span>
              <a className={s.channelValue} href={channel.href} target="_blank" rel="noreferrer">{channel.value}</a>
            </li>
          ))}
        </ul>
        {copyFailed && <p className={s.note} role="status">Copying isn’t available here — the address is {CONTACT_EMAIL}.</p>}
      </div>

      <ContactForm />
    </section>
  )
}
