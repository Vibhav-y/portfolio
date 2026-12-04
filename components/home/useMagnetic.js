'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/motion'

/**
 * Magnetic hover: the element leans toward the cursor and springs back.
 *
 * Cheap by construction — a quickTo setter writes straight to the transform
 * on each pointermove, so there is no per-frame tween allocation and no
 * layout read after the single bounding-box measurement on enter.
 *
 * Skipped entirely on coarse pointers (there is no hover to respond to) and
 * under prefers-reduced-motion.
 *
 * @param {number} strength how far the element may travel, in px
 */
export default function useMagnetic(strength = 14) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })

    let box = null

    const onEnter = () => {
      box = el.getBoundingClientRect()
    }
    const onMove = (event) => {
      if (!box) box = el.getBoundingClientRect()
      const dx = (event.clientX - (box.left + box.width / 2)) / (box.width / 2)
      const dy = (event.clientY - (box.top + box.height / 2)) / (box.height / 2)
      xTo(gsap.utils.clamp(-1, 1, dx) * strength)
      yTo(gsap.utils.clamp(-1, 1, dy) * strength)
    }
    const onLeave = () => {
      box = null
      xTo(0)
      yTo(0)
    }

    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      el.removeEventListener('pointerenter', onEnter)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
    }
  }, [strength])

  return ref
}
