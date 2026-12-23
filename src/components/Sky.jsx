import { useCanvas } from '../animations/useCanvas'

export default function Sky({ dim = 1 }) {
  const ref = useCanvas((g) => {
    const stars = Array.from({ length: 170 }, () => [Math.random(), Math.random() * 0.8, Math.random() * 1.4 + 0.3, Math.random() * 7])
    const motes = Array.from({ length: 34 }, () => [Math.random(), Math.random(), Math.random() * 2 + 1, Math.random() * 7])
    return {
      frame(w, h, t) {
        g.clearRect(0, 0, w, h)
        for (const [x, y, r, p] of stars) {
          g.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + p))) * dim
          g.fillStyle = '#fff6e4'
          g.beginPath(); g.arc(x * w, y * h, r, 0, 7); g.fill()
        }
        for (const [x, y, r, p] of motes) {
          const yy = (((y - t * 0.018 * r) % 1) + 1) % 1
          g.globalAlpha = 0.25 + 0.2 * Math.sin(t + p)
          g.fillStyle = p > 3.5 ? '#ffc7d6' : '#ffd98a'
          g.beginPath(); g.arc(x * w + Math.sin(t * 0.6 + p) * 18, yy * h, r * 1.6, 0, 7); g.fill()
        }
        g.globalAlpha = 1
      },
    }
  }, [dim])
  return <canvas ref={ref} className="layer" aria-hidden="true" />
}
