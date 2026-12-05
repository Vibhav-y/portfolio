'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUp } from 'lucide-react'

/**
 * The one card left standing. Everything else on the page runs full-bleed; this
 * stays a framed object on purpose, so the page ends on something held rather
 * than trailing off the bottom edge.
 */
export default function Footer() {
  return (
    <footer className="v5-footer">
      <div className="v5-footer__sig">
        <DotName />
      </div>

      <div className="v5-footer__bar">
        <span className="v5-footer__who">
          &copy; {new Date().getFullYear()} Vibhav Yadav
          <small>A little logic. A lot of heart.</small>
        </span>

        <nav className="v5-footer__links" aria-label="Footer">
          <a href="https://github.com/Vibhav-y" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/vibhav-yadav/" target="_blank" rel="noreferrer">LinkedIn</a>
          <Link href="/blog">Blog</Link>
          <a href="/resume/general%20cv.pdf" target="_blank" rel="noreferrer">Résumé</a>
        </nav>

        <a href="#top" className="v5-footer__top" aria-label="Back to top">
          <ArrowUp size={18} aria-hidden="true" />
        </a>
      </div>
    </footer>
  )
}

// Reduced motion as state, so the wordmark redraws still if it changes.
function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

/**
 * The wordmark: VIBHAV drawn as a field of dots on a canvas. The dots shy away
 * from the pointer and drift back; with reduced motion they hold still.
 */
function DotName() {
  const canvasRef = useRef(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const pointer = { x: -10000, y: -10000 }
    let points = []
    let frame = 0
    let visible = true
    let disposed = false
    let ink = getComputedStyle(canvas).color
    // canvas can't resolve CSS variables, so read the self-hosted family name
    const sansFamily = () => getComputedStyle(document.documentElement).getPropertyValue('--ff-sans').trim() || 'sans-serif'

    const sample = () => {
      // Layout size, not getBoundingClientRect: the rect includes any transform
      // on the way in (a page scaled mid-transition on phones), and the
      // ResizeObserver never fires when that transform ends, so the word was
      // left drawn at the scaled size — small, up in the corner, and blurry
      // from a bitmap stretched to fill the box.
      const width = Math.min(Math.max(canvas.clientWidth, 1), 1600)
      const height = Math.min(Math.max(canvas.clientHeight, 1), 440)
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)

      const source = document.createElement('canvas')
      source.width = Math.round(width)
      source.height = Math.round(height)
      const sourceContext = source.getContext('2d')
      sourceContext.fillStyle = '#fff'
      sourceContext.textAlign = 'left'
      sourceContext.textBaseline = 'alphabetic'
      const verticalInset = Math.max(8, height * 0.03)
      let size = Math.min(380, width / 3.45, height - verticalInset * 2)
      sourceContext.font = `600 ${size}px ${sansFamily()}`
      // Space visible outlines rather than font advance boxes. Diagonal pairs
      // need less physical clearance to carry the same visual amount of air.
      const pairGaps = [0.045, 0.045, 0.05, 0.015, -0.22]
      const measureLetters = () => Array.from('VIBHAV', letter => ({
        letter,
        metrics: sourceContext.measureText(letter),
      }))
      let letters = measureLetters()
      const measureWord = () => letters.reduce((total, { metrics }, index) =>
        total + metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight + (pairGaps[index] || 0) * size, 0)
      let wordWidth = measureWord()
      if (wordWidth > width * 0.96) {
        size *= width * 0.96 / wordWidth
        sourceContext.font = `600 ${size}px ${sansFamily()}`
        letters = measureLetters()
        wordWidth = measureWord()
      }
      const startX = (width - wordWidth) / 2
      const metrics = sourceContext.measureText('VIBHAV')
      const glyphHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
      const baseline = (height - glyphHeight) / 2 + metrics.actualBoundingBoxAscent
      let cursorX = startX
      letters.forEach(({ letter, metrics }, index) => {
        sourceContext.fillText(letter, cursorX + metrics.actualBoundingBoxLeft, baseline)
        cursorX += metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight + (pairGaps[index] || 0) * size
      })

      const pixels = sourceContext.getImageData(0, 0, source.width, source.height).data
      const step = width < 600 ? 2.6 : 3.2
      points = []
      for (let row = 0, y = step / 2; y < source.height; row++, y += step) {
        for (let x = step / 2 + (row % 2) * step / 2; x < source.width; x += step) {
          // Coverage across the cell gives smaller dots along the glyph contour.
          let coverage = 0
          for (const dy of [-.8, 0, .8]) for (const dx of [-.8, 0, .8]) {
            const px = Math.max(0, Math.min(source.width - 1, Math.round(x + dx)))
            const py = Math.max(0, Math.min(source.height - 1, Math.round(y + dy)))
            coverage += pixels[(py * source.width + px) * 4 + 3] / 255
          }
          coverage /= 9
          if (coverage > .12) {
            const texture = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
            const radius = step * (.21 + .22 * Math.sqrt(coverage)) * (.82 + .18 * Math.abs(texture))
            points.push({ homeX:x, homeY:y, x, y, radius })
          }
        }
      }
    }

    const draw = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      context.clearRect(0, 0, width, height)
      context.fillStyle = ink
      const influence = 92

      points.forEach((point) => {
        let targetX = point.homeX
        let targetY = point.homeY
        if (!reduceMotion) {
          const dx = point.homeX - pointer.x
          const dy = point.homeY - pointer.y
          const distance = Math.hypot(dx, dy) || 1
          if (distance < influence) {
            const force = (1 - distance / influence) * 46
            targetX += (dx / distance) * force
            targetY += (dy / distance) * force
          }
          point.x += (targetX - point.x) * 0.16
          point.y += (targetY - point.y) * 0.16
        }
        context.beginPath()
        context.arc(reduceMotion ? targetX : point.x, reduceMotion ? targetY : point.y, point.radius, 0, Math.PI * 2)
        context.fill()
      })

      if (visible && !document.hidden && !reduceMotion) frame = requestAnimationFrame(draw)
    }

    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }
    const onPointerLeave = () => { pointer.x = -10000; pointer.y = -10000 }
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      sample()
      draw()
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) draw()
    }, { rootMargin: '120px' })

    const refresh = () => { cancelAnimationFrame(frame); ink = getComputedStyle(canvas).color; draw() }
    document.addEventListener('visibilitychange', refresh)
    document.fonts.load(`600 100px ${sansFamily()}`).then(() => { if (!disposed) { cancelAnimationFrame(frame); sample(); draw() } })
    sample()
    draw()
    resize.observe(canvas)
    observer.observe(canvas)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerleave', onPointerLeave)
    canvas.addEventListener('pointerup', onPointerLeave)

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', refresh)
      resize.disconnect()
      observer.disconnect()
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      canvas.removeEventListener('pointerup', onPointerLeave)
    }
  }, [reduceMotion])

  return <canvas ref={canvasRef} className="v5-footer__dots" role="img" aria-label="Vibhav" />
}
