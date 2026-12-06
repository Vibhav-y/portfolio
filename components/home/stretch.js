// Geometry for the process act's tiles: each one rests as a small mark (a
// plus, a four-point star, a circle) and stretches into a tall card as the
// page scrolls. Every state is a rounded polygon drawn as an SVG path, so it
// can be used as a clip-path and stays crisp at any size.
//
// The plus and the star are the same twelve-point figure: a body with a tab
// above and below. The plus has thick arms with small corners; the star has
// hairline arms whose inner corners are rounded as far as they will go, which
// is what bends its sides into curves. Opening either widens the body to the
// full card and leaves the tabs as notches top and bottom. The circle is a
// rounded rectangle that opens into a pill.

const K = 0.5523 // cubic handle length for a quarter circle

function lerp(a, b, t) {
  return a + (b - a) * t
}

function mix(from, to, t) {
  const out = {}
  for (const key in to) out[key] = lerp(from[key], to[key], t)
  return out
}

function scaled(shape, by) {
  const out = {}
  for (const key in shape) out[key] = shape[key] * by
  return out
}

/** A closed path through the points, each corner rounded by its own radius.
 *  Where two corners on one edge want more than the edge has, both give way
 *  in proportion, so a radius can be asked for generously. */
function roundedPath(points, radii, cx, cy) {
  const n = points.length
  const fit = radii.map(() => 1)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const len = Math.hypot(points[j][0] - points[i][0], points[j][1] - points[i][1])
    const want = radii[i] + radii[j]
    if (want > len) {
      const f = want > 0 ? len / want : 0
      fit[i] = Math.min(fit[i], f)
      fit[j] = Math.min(fit[j], f)
    }
  }

  const f2 = (v) => Math.round(v * 100) / 100
  const pt = (x, y) => `${f2(cx + x)} ${f2(cy + y)}`
  let d = ''

  for (let i = 0; i < n; i++) {
    const [vx, vy] = points[i]
    const [px, py] = points[(i + n - 1) % n]
    const [nx, ny] = points[(i + 1) % n]
    const lp = Math.hypot(px - vx, py - vy) || 1
    const ln = Math.hypot(nx - vx, ny - vy) || 1
    const r = radii[i] * fit[i]
    const ax = vx + ((px - vx) / lp) * r
    const ay = vy + ((py - vy) / lp) * r
    const bx = vx + ((nx - vx) / ln) * r
    const by = vy + ((ny - vy) / ln) * r
    d += (i === 0 ? 'M ' : ' L ') + pt(ax, ay)
    d += ' C ' + pt(ax + (vx - ax) * K, ay + (vy - ay) * K)
    d += ' ' + pt(bx + (vx - bx) * K, by + (vy - by) * K)
    d += ' ' + pt(bx, by)
  }
  return d + ' Z'
}

function tabbed({ hw, hh, b, t, rt, ri, rb }) {
  const points = [
    [-t, -hh], [t, -hh], [t, -b], [hw, -b],
    [hw, b], [t, b], [t, hh], [-t, hh],
    [-t, b], [-hw, b], [-hw, -b], [-t, -b],
  ]
  const radii = [rt, rt, ri, rb, rb, ri, rt, rt, ri, rb, rb, ri]
  return { points, radii }
}

function boxed({ hw, hh, r }) {
  return {
    points: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]],
    radii: [r, r, r, r],
  }
}

/** The resting mark and the open card for one tile of width w, height h.
 *  `end` is how far the tabs reach into the card, top and bottom, which is
 *  also where the card's content starts. */
export function geometry(kind, w, h) {
  const s = Math.min(w * 0.9, h * 0.42)
  const half = s / 2
  const end = h * 0.2
  const open = { hw: w / 2, hh: h / 2 }

  if (kind === 'circle') {
    return {
      end,
      rest: { hw: half, hh: half, r: half },
      // a tall tile opens into a pill; a wide one (a phone's, stacked) would
      // be all curve that way, so it opens into a rounded card instead
      open: { ...open, r: w <= h * 0.6 ? w / 2 : Math.min(w, h) * 0.16 },
    }
  }

  if (kind === 'star') {
    const arm = s * 0.035
    return {
      end,
      rest: { hw: half, hh: half, b: arm, t: arm, rt: arm, ri: half, rb: arm },
      open: { ...open, b: h / 2 - end, t: w * 0.07, rt: w * 0.045, ri: w, rb: 14 },
    }
  }

  // plus
  const arm = s * 0.15
  return {
    end,
    rest: { hw: half, hh: half, b: arm, t: arm, rt: s * 0.1, ri: s * 0.04, rb: s * 0.1 },
    open: { ...open, b: h / 2 - end, t: w * 0.14, rt: w * 0.07, ri: w, rb: 14 },
  }
}

/** The clip path for a tile at a moment: `grow` (0–1) brings the resting mark
 *  in from nothing, `open` (0–1) stretches it into the card. */
export function clipPath(kind, geo, w, h, grow, open) {
  const shape = mix(scaled(geo.rest, grow), geo.open, open)
  const { points, radii } = kind === 'circle' ? boxed(shape) : tabbed(shape)
  return `path('${roundedPath(points, radii, w / 2, h / 2)}')`
}
