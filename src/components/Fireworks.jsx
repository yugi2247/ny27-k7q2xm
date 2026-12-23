import { useCanvas } from '../animations/useCanvas'

const COLOURS = ['#ffd27a', '#ff7aa2', '#c59bff', '#fff0c9', '#ff4f7b']

export default function Fireworks({ fx }) {
  const ref = useCanvas((g) => {
    let sparks = []
    let rockets = []
    let last = 0
    let count = 0
    let width = window.innerWidth
    let height = window.innerHeight
    const launch = (x, y) => rockets.push({ x, y: height, tx: x, ty: y, heart: count++ % 2 === 0 })
    const burst = ({ tx, ty, heart }) => {
      setTimeout(() => fx?.('boom'), 120)
      const colour = heart ? '#ff6b93' : COLOURS[(Math.random() * COLOURS.length) | 0]
      const n = heart ? 70 : 90
      const scale = Math.min(width, 700) / 700
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        let vx, vy
        if (heart) {
          vx = (16 * Math.sin(a) ** 3) * 0.19
          vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.19
        } else {
          const s = 1 + Math.random() * 3.6
          vx = Math.cos(a) * s
          vy = Math.sin(a) * s
        }
        sparks.push({ x: tx, y: ty, vx: vx * (0.6 + scale), vy: vy * (0.6 + scale), life: 1, colour, heart })
      }
    }
    return {
      tap: launch,
      frame(w, h, t) {
        width = w
        height = h
        g.clearRect(0, 0, w, h)
        if (t - last > 0.85) {
          last = t
          launch(w * (0.14 + Math.random() * 0.72), h * (0.12 + Math.random() * 0.28))
        }
        g.globalCompositeOperation = 'lighter'
        rockets = rockets.filter((r) => {
          r.y += (r.ty - r.y) * 0.07 - 2
          g.fillStyle = '#ffe2a8'
          g.beginPath(); g.arc(r.x, r.y, 2.4, 0, 7); g.fill()
          if (r.y > r.ty + 6) return true
          burst(r)
          return false
        })
        sparks = sparks.filter((s) => {
          s.x += s.vx
          s.y += s.vy
          s.vx *= 0.965
          s.vy = s.vy * 0.965 + (s.heart ? 0.008 : 0.035)
          s.life -= s.heart ? 0.0085 : 0.013
          if (s.life <= 0) return false
          g.globalAlpha = s.life
          g.strokeStyle = s.colour
          g.lineWidth = 2.6
          g.lineCap = 'round'
          g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 3, s.y - s.vy * 3 - 0.5); g.stroke()
          return true
        })
        g.globalAlpha = 1
        g.globalCompositeOperation = 'source-over'
      },
    }
  })
  return <canvas ref={ref} className="layer fireworks" aria-hidden="true" />
}
