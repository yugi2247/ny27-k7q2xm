import { useCanvas } from '../animations/useCanvas'

const COLOURS = ['#ffd27a', '#ff7aa2', '#c59bff', '#fff0c9', '#ff4f7b', '#7ad7ff', '#ffb347', '#9be3a8']

// Party-popper confetti: two cannons from the bottom corners, a shower from the top, then a light trickle.
export default function Confetti({ fx }) {
  const ref = useCanvas((g) => {
    const papers = []
    const born = performance.now() / 1000
    let last = 0
    let landedCount = 0
    let width = window.innerWidth
    let height = window.innerHeight
    const add = (x, y, vx, vy, big = 1) => papers.push({
      x, y, vx, vy, w: (7 + Math.random() * 7) * big, h: (11 + Math.random() * 10) * big,
      colour: COLOURS[(Math.random() * COLOURS.length) | 0], rot: Math.random() * 6.3, spin: (Math.random() - 0.5) * 9,
      flip: Math.random() * 6.3, flipSpeed: 4 + Math.random() * 6, sway: Math.random() * 6.3, ribbon: Math.random() < 0.25,
    })
    const cannon = (fromLeft) => {
      const s = Math.min(width, 900) / 900 + 0.5
      for (let i = 0; i < 130; i++) {
        const a = (fromLeft ? -1 : -1) * (Math.PI / 2) + (fromLeft ? 1 : -1) * (0.15 + Math.random() * 0.7)
        const speed = (9 + Math.random() * 13) * s
        add(fromLeft ? 8 : width - 8, height + 6, Math.sin(a) * speed * (fromLeft ? 1 : 1), -Math.cos(a) * speed * 1.15)
      }
    }
    const draw = (p) => {
      g.save()
      g.translate(p.x, p.y)
      g.rotate(p.rot)
      g.scale(1, p.landed ? p.squash : Math.cos(p.flip))
      g.fillStyle = p.colour
      g.globalAlpha = 0.95
      if (p.ribbon) g.fillRect(-1.5, -p.h * 1.2, 3, p.h * 2.4)
      else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      g.restore()
    }
    setTimeout(() => fx?.('pop'), 80)
    setTimeout(() => cannon(true), 100)
    setTimeout(() => { fx?.('pop'); cannon(false) }, 380)
    setTimeout(() => { fx?.('pop'); cannon(true); cannon(false) }, 1400)
    return {
      frame(w, h, t) {
        width = w
        height = h
        const age = performance.now() / 1000 - born
        g.clearRect(0, 0, w, h)
        const rate = age < 9 ? 0.008 : 0.05 // seconds between papers falling from the top
        if (t - last > rate) {
          last = t
          add(Math.random() * w, -12, (Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.6)
        }
        for (let i = papers.length - 1; i >= 0; i--) {
          const p = papers[i]
          if (p.landed) { draw(p); continue }
          p.vy += 0.16
          p.vx *= 0.985
          p.vy *= p.vy > 3.4 ? 0.95 : 0.995
          p.sway += 0.05
          p.x += p.vx + Math.sin(p.sway) * 0.7
          p.y += p.vy
          p.rot += p.spin * 0.016
          p.flip += p.flipSpeed * 0.016
          // papers come to rest on the floor, at different depths, and stay there
          if (!p.landed && p.vy > 0 && p.y >= (p.floor ??= h * (0.875 + Math.random() * 0.075))) {
            p.landed = true; p.vx = p.vy = p.spin = 0; p.squash = 0.22 + Math.random() * 0.2
            landedCount++
          }
          if (p.landed) { p.y = p.floor }
          else if (p.y > h + 20) { papers.splice(i, 1); continue }
          draw(p)
        }
        // keep the floor from growing without end: the oldest papers on it go first
        if (landedCount > 420) { for (let k = 0; k < papers.length && landedCount > 400; k++) if (papers[k].landed) { papers.splice(k, 1); k--; landedCount-- } }
      },
    }
  }, [])
  return <canvas ref={ref} className="layer confetti" aria-hidden="true" />
}
