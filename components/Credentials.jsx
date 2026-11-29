'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { credentials as s } from '../app/styleNames'

export default function Credentials({ certificates }) {
  // `active` means only "which one is open in the viewer".
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  // Which row the pointer is over, for the floating preview. Null when none.
  const [hovered, setHovered] = useState(null)
  const dialog = useRef(null)
  const ledger = useRef(null)
  const openers = useRef([])

  const current = certificates[active]
  const srcOf = (file) => `/Certificates/${encodeURIComponent(file)}`

  // The index is read through a ref so this effect can mount once. Keyed on
  // `active` it would tear down and re-run on every certificate change, and the
  // cleanup would release the scroll lock while the viewer was still open.
  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => {
    const element = dialog.current
    let previousOverflow = ''
    const restore = () => {
      document.body.style.overflow = previousOverflow
      setZoomed(false)
      openers.current[activeRef.current]?.focus()
    }
    const lock = () => {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    element.addEventListener('close', restore)
    element.addEventListener('viewer-open', lock)
    return () => {
      element.removeEventListener('close', restore)
      element.removeEventListener('viewer-open', lock)
      document.body.style.overflow = previousOverflow
    }
  }, [])

  function openViewer(index) {
    setHovered(null)
    setActive(index)
    setZoomed(false)
    dialog.current.showModal()
    dialog.current.dispatchEvent(new Event('viewer-open'))
  }

  // The preview sits beside the pointer and flips to its left side when there
  // is no room on the right. Positions go straight onto CSS variables so
  // following the pointer never re-renders the list.
  function followPointer(event) {
    if (event.pointerType !== 'mouse') return
    const box = ledger.current
    const bounds = box.getBoundingClientRect()
    const width = 230
    const gap = 28
    const x = event.clientX - bounds.left
    const left = x + gap + width <= bounds.width ? x + gap : Math.max(0, x - gap - width)
    box.style.setProperty('--preview-x', `${left}px`)
    box.style.setProperty('--preview-y', `${event.clientY - bounds.top}px`)
  }

  function move(direction) {
    setActive((i) => (i + direction + certificates.length) % certificates.length)
    setZoomed(false)
  }

  return (
    <div className={s.block} id="certificates">
      <h3 className={s.heading}>Certifications</h3>

      <div
        ref={ledger}
        className={s.ledger}
        onPointerMove={followPointer}
        onPointerLeave={() => setHovered(null)}
      >
        <ul className={s.list}>
          {certificates.map((cert, index) => {
            const { issuer, title, note, date, dateLabel } = cert
            return (
              <li key={title}>
                <button
                  type="button"
                  ref={(node) => { openers.current[index] = node }}
                  className={s.row}
                  data-active={hovered === index ? '' : undefined}
                  onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(index) }}
                  onClick={() => openViewer(index)}
                  aria-haspopup="dialog"
                >
                  <span className={s.issuer}>{issuer}</span>
                  <span className={s.title}>
                    {title}
                    {note && <span className={s.note}>{note}</span>}
                  </span>
                  <span className={s.date}>{date ? <time dateTime={date}>{dateLabel}</time> : dateLabel}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className={s.preview} data-shown={hovered !== null ? '' : undefined} aria-hidden="true">
          <div>
            {certificates.map((cert, index) => (
              <img key={cert.title} src={srcOf(cert.file)} alt="" loading="lazy" data-active={hovered === index ? '' : undefined}/>
            ))}
          </div>
        </div>
      </div>

      <dialog
        ref={dialog}
        className={s.viewer}
        aria-labelledby="credential-viewer-title"
        onKeyDown={(event) => {
          if (zoomed) return
          if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
          if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
        }}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close() }}
      >
        <div className={s.viewerBar}>
          <div>
            <h3 id="credential-viewer-title">{current.title}</h3>
            <span>{current.issuer}</span>
          </div>
          <div className={s.viewerTools}>
            <button type="button" onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed} aria-label={zoomed ? 'Fit certificate to screen' : 'Zoom in'}>
              {zoomed ? <ZoomOut size={19}/> : <ZoomIn size={19}/>}
            </button>
            {current.verifyUrl && (
              <a className={s.viewerVerify} href={current.verifyUrl} target="_blank" rel="noreferrer">Verify credential</a>
            )}
            <button type="button" onClick={() => dialog.current.close()} aria-label="Close certificate" autoFocus><X size={21}/></button>
          </div>
        </div>

        <div className={`${s.viewerContent} ${zoomed ? s.zoomed : ''}`}>
          <img src={srcOf(current.file)} alt={`${current.issuer}: ${current.title} — certificate awarded to Vibhav Yadav`}/>
        </div>

        <nav className={s.viewerNav} aria-label="Browse certificates">
          <button type="button" onClick={() => move(-1)} aria-label="Previous certificate"><ChevronLeft size={17} aria-hidden="true"/><span>Previous</span></button>
          <span aria-live="polite">{active + 1} / {certificates.length}</span>
          <button type="button" onClick={() => move(1)} aria-label="Next certificate"><span>Next</span><ChevronRight size={17} aria-hidden="true"/></button>
        </nav>
      </dialog>
    </div>
  )
}
