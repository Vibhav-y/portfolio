'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { setupGsap, gsap, ScrollTrigger, observeReveals, prefersReducedMotion } from '../../lib/motion'
import { pack } from './bubbles'

/**
 * The tools act: a tab per group, and the group's tools as a cluster of
 * bubbles beside it. Switching tabs re-packs the cluster — tools that belong
 * to both groups glide to their new place, the rest leave and arrive.
 *
 * On a desktop the act holds still at the top of the screen for a moment,
 * and the whole cluster pops in at once as it settles. Elsewhere there is no
 * hold — the cluster pops in as the act comes up the screen. Scrolling on
 * down leaves it out; only scrolling back up above the act shrinks it away,
 * all at once, ready to pop in again.
 *
 * Grouped by what each cluster is for.
 */
const GROUPS = [
  { id: 'all', k: 'All' },
  { id: 'languages', k: 'Languages' },
  { id: 'frontend', k: 'Frontend' },
  { id: 'backend', k: 'Backend' },
  { id: 'data', k: 'Data' },
  { id: 'desktop', k: 'Desktop & systems' },
  { id: 'ai', k: 'AI' },
  { id: 'foundations', k: 'Foundations' },
]

// "All" is every tool at once; each other tab is its group.
const inGroup = (tool, group) => group.id === 'all' || tool.in.includes(group.id)

// Every tool, once. `in` is every group it belongs to (a tool in two groups
// stays on screen and moves when switching between them), `w` its relative
// size. Tools with a mark show it; the rest are set as words.
const TOOLS = [
  { id: 'ts', label: 'TypeScript', icon: 'typescript', w: 0.62, in: ['languages', 'frontend', 'backend'] },
  { id: 'js', label: 'JavaScript', icon: 'javascript', w: 1, in: ['languages', 'frontend'] },
  { id: 'py', label: 'Python', icon: 'python', w: 0.8, in: ['languages'] },
  { id: 'java', label: 'Java', icon: 'java', w: 0.8, in: ['languages'] },
  { id: 'sql', label: 'SQL', icon: 'sql', w: 0.42, in: ['languages', 'data'] },

  { id: 'react', label: 'React', icon: 'react', w: 1, in: ['frontend'] },
  { id: 'next', label: 'Next.js', icon: 'next-js', w: 0.78, in: ['frontend'] },
  { id: 'tw', label: 'Tailwind', icon: 'tailwind', w: 0.6, in: ['frontend'] },
  { id: 'html', label: 'HTML', icon: 'html5', w: 0.44, in: ['frontend'] },
  { id: 'css', label: 'CSS', icon: 'css3', w: 0.4, in: ['frontend'] },

  { id: 'node', label: 'Node.js', icon: 'node-js', w: 1, in: ['backend', 'desktop'] },
  { id: 'express', label: 'Express', icon: 'express', w: 0.7, in: ['backend'] },
  { id: 'rest', label: 'REST APIs', icon: 'rest-apis', w: 0.55, in: ['backend'] },
  { id: 'supabase', label: 'Supabase', icon: 'supabase', w: 0.8, in: ['backend', 'data'] },

  { id: 'pg', label: 'PostgreSQL', icon: 'postgresql', w: 1, in: ['data'] },
  { id: 'mongo', label: 'MongoDB', icon: 'mongodb', w: 0.7, in: ['data'] },

  { id: 'git', label: 'Git', icon: 'git', w: 1, in: ['desktop'] },
  { id: 'electron', label: 'Electron', icon: 'electron', w: 0.8, in: ['desktop'] },

  { id: 'rag', label: 'RAG pipelines', tone: 'ink', w: 0.9, in: ['ai'] },
  { id: 'agents', label: 'Agent loops', tone: 'accent', w: 0.75, in: ['ai'] },
  { id: 'retrieval', label: 'Retrieval quality', tone: 'stone', w: 0.64, in: ['ai'] },
  { id: 'embed', label: 'Embeddings', tone: 'stone', w: 0.5, in: ['ai'] },

  { id: 'dsa', label: 'Data structures', tone: 'ink', w: 0.85, in: ['foundations'] },
  { id: 'algo', label: 'Algorithms', tone: 'accent', w: 0.7, in: ['foundations'] },
  { id: 'cloud', label: 'Cloud computing', tone: 'stone', w: 0.62, in: ['foundations'] },
  { id: 'net', label: 'Networks', tone: 'stone', w: 0.5, in: ['foundations'] },
]

const GAP = 12 // px between bubbles
const GAP_NARROW = 6 // the same, on a phone
const FILL_NARROW = 0.46 // share of a phone's field the cluster aims to cover
const MOVE = 0.85 // s, a bubble gliding to its new place

// Desktop: how long the act holds at the top, in screen heights of scroll.
const HOLD = 0.9
const HELD = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'

export default function Stack() {
  const root = useRef(null)
  const field = useRef(null)
  const tabRefs = useRef([])
  const tabList = useRef(null)
  const show = useRef(null) // set by the effect below: show(groupIndex, instant)
  const [active, setActive] = useState(0)

  useEffect(() => observeReveals(root.current), [])

  useLayoutEffect(() => {
    setupGsap()
    const box = field.current
    if (!box) return

    const bubbles = Array.from(box.querySelectorAll('[data-bubble]'))
    let layouts = [] // per group: Map(bubble index -> {x, y, r})
    let unit = 1 // the largest radius in any layout; bubbles are drawn at this size and scaled
    let shown = 0 // the group on screen, or asked for while the cluster is away
    let arrived = false // whether the cluster is out (the act is on screen)
    let tl = null

    function layout() {
      const w = box.clientWidth
      const h = box.clientHeight
      // A field with no size yet (a hidden tab, a collapsed pane) has nowhere
      // to put anything. Every group is left empty until the resize observer
      // below sees it get a size and lays it out for real.
      if (!w || !h) {
        layouts = GROUPS.map(() => new Map())
        return
      }
      layouts = GROUPS.map((group) => {
        const members = []
        TOOLS.forEach((tool, i) => { if (inGroup(tool, group)) members.push(i) })
        // with every tool on screen at once the sizes are evened out, so the
        // smallest words stay readable
        const weight = (i) => (group.id === 'all' ? 0.5 + 0.5 * TOOLS[i].w : TOOLS[i].w)
        // a phone's field is narrow and the cluster has to read at a glance:
        // pack tighter, so the bubbles come out as large as the width allows
        const spots = w < 600
          ? pack(members.map(weight), w, h, GAP_NARROW, FILL_NARROW)
          : pack(members.map(weight), w, h, GAP)
        return new Map(members.map((i, n) => [i, spots[n]]))
      })
      unit = Math.max(1, ...layouts.flatMap((m) => Array.from(m.values(), (s) => s.r)))
      box.style.setProperty('--box', `${(unit * 2).toFixed(2)}px`)
    }

    const visible = (el) => gsap.getProperty(el, 'autoAlpha') > 0.02 && gsap.getProperty(el, 'scale') > 0.02

    function place(group) {
      const spots = layouts[group]
      bubbles.forEach((el, i) => {
        const spot = spots.get(i)
        if (spot) gsap.set(el, { x: spot.x, y: spot.y, scale: spot.r / unit, autoAlpha: 1 })
        else gsap.set(el, { scale: 0, autoAlpha: 0 })
      })
    }

    // Every bubble that leaves shrinks away at the same moment, and every one
    // that arrives pops in at the same moment — the cluster moves as one,
    // never bubble by bubble. Arrivals wait for departures to clear first.
    function go(group, instant) {
      tl?.kill()
      shown = group
      if (instant || prefersReducedMotion()) {
        place(group)
        return
      }

      const spots = layouts[group]
      const cx = box.clientWidth / 2
      const cy = box.clientHeight / 2
      const leaving = []
      const staying = []
      const entering = []
      bubbles.forEach((el, i) => {
        const on = visible(el)
        if (spots.has(i)) (on ? staying : entering).push(i)
        else if (on) leaving.push(i)
      })
      tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
      if (leaving.length) {
        tl.to(leaving.map((i) => bubbles[i]), {
          scale: 0, autoAlpha: 0, duration: 0.3, ease: 'power2.in',
        }, 0)
      }
      staying.forEach((i) => {
        const s = spots.get(i)
        tl.to(bubbles[i], { x: s.x, y: s.y, scale: s.r / unit, duration: MOVE, ease: 'expo.out' }, 0.06)
      })
      const arrive = leaving.length ? 0.18 : 0
      entering.forEach((i) => {
        const s = spots.get(i)
        tl.fromTo(bubbles[i], {
          x: cx + (s.x - cx) * 0.78,
          y: cy + (s.y - cy) * 0.78,
          scale: 0,
          autoAlpha: 1,
        }, {
          x: s.x, y: s.y, scale: s.r / unit, duration: 0.62, ease: 'back.out(1.3)',
        }, arrive)
      })
    }

    layout()
    box.dataset.live = 'true'
    gsap.set(bubbles, { scale: 0, autoAlpha: 0 })

    /** Every bubble on screen shrinks away at the same moment. */
    function leave() {
      tl?.kill()
      const on = bubbles.filter(visible)
      if (prefersReducedMotion()) {
        gsap.set(bubbles, { scale: 0, autoAlpha: 0 })
        return
      }
      tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
      if (on.length) tl.to(on, { scale: 0, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0)
    }

    const stay = (out) => {
      if (out === arrived) return
      arrived = out
      if (out) go(shown, false)
      else leave()
    }

    // The cluster is out from the point it pops in to the end of the page:
    // only scrolling back up above that point takes it away again.
    // ScrollTrigger settles a jump straight past (an anchor link, a fast
    // flick) on the right side.
    const mm = gsap.matchMedia()

    // Desktop: the act pins at the top, and the cluster pops in as it lands.
    mm.add(HELD, () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: `+=${HOLD * 100}%`,
        pin: true,
        anticipatePin: 1,
        // the pin adds scroll below this act: have every trigger refresh in
        // page order, so the ones further down are measured after it
        refreshPriority: 0,
      })
      const presence = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'max',
        onToggle: (self) => stay(self.isActive),
      })
      // opened with the act already on screen (a reload, an anchor), or
      // switched here from the other layout
      stay(presence.isActive)
    })

    // Phones, tablets, reduced motion: no pin. The cluster pops in once the
    // field's top is past the upper third of the screen.
    mm.add(`not all and ${HELD}`, () => {
      const presence = ScrollTrigger.create({
        trigger: box,
        start: 'top 35%',
        end: 'max',
        onToggle: (self) => stay(self.isActive),
      })
      stay(presence.isActive)
    })

    show.current = (group) => {
      if (!arrived) { shown = group; return }
      go(group, false)
    }

    let last = { w: box.clientWidth, h: box.clientHeight }
    const resize = new ResizeObserver(() => {
      if (box.clientWidth === last.w && box.clientHeight === last.h) return
      last = { w: box.clientWidth, h: box.clientHeight }
      layout()
      if (arrived) go(shown, true)
    })
    resize.observe(box)

    return () => {
      resize.disconnect()
      mm.revert()
      tl?.kill()
      show.current = null
      delete box.dataset.live
      box.style.removeProperty('--box')
      gsap.set(bubbles, { clearProps: 'all' })
    }
    // built once; tab changes go through show.current
  }, [])

  function select(i, focus) {
    if (i === active) return
    setActive(i)
    show.current?.(i)
    const tab = tabRefs.current[i]
    if (focus) tab?.focus({ preventScroll: true })
    // on a phone the tabs are one row that scrolls sideways: bring the chosen
    // one to the middle of it, without moving the page
    const list = tabList.current
    if (tab && list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({
        left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      })
    }
  }

  function onKey(e) {
    const n = GROUPS.length
    const map = {
      ArrowDown: (active + 1) % n,
      ArrowRight: (active + 1) % n,
      ArrowUp: (active - 1 + n) % n,
      ArrowLeft: (active - 1 + n) % n,
      Home: 0,
      End: n - 1,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    select(map[e.key], true)
  }

  const group = GROUPS[active]

  return (
    <section ref={root} className="v5-act v5-tools" id="stack" data-mood="bone">
      <h2 className="v5-tools__title" data-reveal>
        The tools<br />
        <em>I work with.</em>
      </h2>

      <div ref={tabList} className="v5-tools__tabs" role="tablist" aria-label="Tool groups" aria-orientation="vertical" onKeyDown={onKey}>
        {GROUPS.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => { tabRefs.current[i] = el }}
            type="button"
            role="tab"
            id={`tools-tab-${g.id}`}
            aria-controls="tools-panel"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            className="v5-tools__tab"
            onClick={() => select(i, false)}
          >
            {g.k}
          </button>
        ))}
      </div>

      <div
        ref={field}
        className="v5-tools__field"
        id="tools-panel"
        role="tabpanel"
        aria-labelledby={`tools-tab-${group.id}`}
      >
        {TOOLS.map((tool) => (
          <div
            key={tool.id}
            className={`v5-bubble${tool.icon ? ' v5-bubble--mark' : ` v5-bubble--${tool.tone}`}`}
            data-bubble
            data-first={inGroup(tool, GROUPS[0]) ? '' : undefined}
            aria-hidden={!inGroup(tool, group)}
          >
            <div className="v5-bubble__inner">
              {tool.icon ? (
                <>
                  <img src={`/tool-icons/${tool.icon}.svg`} alt="" width="128" height="128" />
                  <span className="v5-bubble__name">{tool.label}</span>
                </>
              ) : (
                <span className="v5-bubble__word">{tool.label}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
