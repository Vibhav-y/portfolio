const EMAIL = 'vibhavydm@gmail.com'
// Long enough for a desktop mail client to steal focus, short enough to stay
// inside the browser's transient user activation window for window.open().
const HANDOFF_GRACE = 700

export const CONTACT_EMAIL = EMAIL

// A bare mailto: fails silently on any machine with no registered mail client,
// which looks like a dead button. Try it first, then check: if the tab still
// has focus a moment later nothing opened, so hand off to webmail instead.
export function openMail({ subject = '', body = '' } = {}) {
  const query = []
  if (subject) query.push(`subject=${encodeURIComponent(subject)}`)
  if (body) query.push(`body=${encodeURIComponent(body)}`)
  const suffix = query.length ? `?${query.join('&')}` : ''

  const webmail = new URL('https://mail.google.com/mail/')
  webmail.searchParams.set('view', 'cm')
  webmail.searchParams.set('fs', '1')
  webmail.searchParams.set('to', EMAIL)
  if (subject) webmail.searchParams.set('su', subject)
  if (body) webmail.searchParams.set('body', body)

  const startedAt = Date.now()
  window.location.href = `mailto:${EMAIL}${suffix}`

  setTimeout(() => {
    // The tab went away (a mail client opened) or the timer was suspended by a
    // modal protocol prompt — either way the mailto was handled.
    if (document.hidden || !document.hasFocus()) return
    if (Date.now() - startedAt > HANDOFF_GRACE * 3) return
    window.open(webmail.toString(), '_blank', 'noopener,noreferrer')
  }, HANDOFF_GRACE)
}
