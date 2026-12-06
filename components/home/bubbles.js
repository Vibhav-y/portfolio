// Packs a set of circles into a box: the tools act's bubbles, one layout per
// tab. Sizes come in as relative weights; the packer works out a radius for
// each so the cluster covers about a third of the box, settles them into a loose
// blob around the centre, then shrinks it if it overflows and centres it.
//
// Deterministic — the same weights in the same box always give the same
// layout — so a tab looks the same every time it is opened.

const GOLDEN = Math.PI * (3 - Math.sqrt(5)) // the golden angle, ~137.5°
const SETTLE = 320 // relaxation passes
const FILL = 0.34 // share of the box the circles cover before fitting

/** Pushes apart any two circles closer than their radii plus the gap, each
 *  moving in proportion to the other's size so big ones barely budge. */
function separate(circles, gap) {
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i]
      const b = circles[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let d = Math.hypot(dx, dy)
      const need = a.r + b.r + gap
      if (d >= need) continue
      if (d < 0.001) {
        dx = 0.001 * (j - i)
        dy = 0
        d = dx
      }
      const push = (need - d) / d
      const wa = b.r / (a.r + b.r)
      const wb = a.r / (a.r + b.r)
      a.x -= dx * push * wa
      a.y -= dy * push * wa
      b.x += dx * push * wb
      b.y += dy * push * wb
    }
  }
}

function bounds(circles) {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  circles.forEach((c) => {
    x0 = Math.min(x0, c.x - c.r)
    y0 = Math.min(y0, c.y - c.r)
    x1 = Math.max(x1, c.x + c.r)
    y1 = Math.max(y1, c.y + c.r)
  })
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }
}

/**
 * @param {number[]} weights relative sizes, one per circle
 * @param {number} w box width
 * @param {number} h box height
 * @param {number} gap space kept between circles, in px
 * @param {number} fill share of the box the circles aim to cover
 * @returns {{x:number, y:number, r:number}[]} centres within the box, same order
 */
export function pack(weights, w, h, gap = 12, fill = FILL) {
  if (!weights.length || !w || !h) return []

  const sumSq = weights.reduce((s, k) => s + k * k, 0)
  const unit = Math.sqrt((fill * w * h) / (Math.PI * sumSq))
  const mean = weights.reduce((s, k) => s + k, 0) / weights.length

  // largest first, so the big circles take the middle
  const order = weights.map((_, i) => i).sort((a, b) => weights[b] - weights[a] || a - b)
  const sx = w / Math.max(w, h)
  const sy = h / Math.max(w, h)

  const circles = new Array(weights.length)
  order.forEach((index, rank) => {
    const angle = rank * GOLDEN
    const dist = Math.sqrt(rank) * mean * unit * 1.6
    circles[index] = {
      x: Math.cos(angle) * dist * sx,
      y: Math.sin(angle) * dist * sy,
      r: Math.max(18, weights[index] * unit),
    }
  })

  // pull everything toward the middle (harder along the short side, so the
  // blob takes the box's proportions) while pushing overlaps apart
  for (let step = 0; step < SETTLE; step++) {
    const pull = step < SETTLE * 0.8 ? 0.05 * (1 - step / (SETTLE * 0.8)) : 0
    circles.forEach((c) => {
      c.x -= c.x * pull * sy * sy
      c.y -= c.y * pull * sx * sx
    })
    separate(circles, gap)
    separate(circles, gap)
  }

  // fit: shrink if it overflows, never grow
  const box = bounds(circles)
  const fit = Math.min((0.92 * w) / box.w, (0.92 * h) / box.h, 1)
  const cx = (box.x0 + box.x1) / 2
  const cy = (box.y0 + box.y1) / 2
  return circles.map((c) => ({
    x: w / 2 + (c.x - cx) * fit,
    y: h / 2 + (c.y - cy) * fit,
    r: c.r * fit,
  }))
}
