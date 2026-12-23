import { useCanvas } from '../animations/useCanvas'

const D = Math.PI / 180
const xyz = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)]
const LONDON = [51.5, -0.13]
const CHENNAI = [13.08, 80.27]

// Real cities under the flight path, so the globe glows where people actually are.
const CITIES = [[48.86, 2.35], [52.37, 4.9], [52.52, 13.4], [41.9, 12.5], [40.4, -3.7], [41, 28.97], [55.75, 37.6], [30.04, 31.24],
  [24.7, 46.7], [25.2, 55.27], [25.28, 51.5], [35.7, 51.4], [33.3, 44.4], [24.86, 67], [19.07, 72.88], [28.6, 77.2], [17.4, 78.5],
  [12.97, 77.6], [6.93, 79.86], [22.57, 88.36], [23.8, 90.4], [41.3, 69.2], [34.5, 69.2], [31.5, 74.3], [29.4, 48], [23.6, 58.6],
  [37.98, 23.7], [44.4, 26.1], [50.45, 30.5], [52.2, 21], [48.2, 16.4], [21.5, 39.2], [9, 38.7], [38.7, -9.1], [53.3, -6.3], [50.1, 8.7]]

export default function Globe({ progress }) {
  const ref = useCanvas((g) => {
    const A = xyz(...LONDON)
    const B = xyz(...CHENNAI)
    const omega = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2])
    const arc = (t, lift = 0.07) => {
      const a = Math.sin((1 - t) * omega) / Math.sin(omega)
      const b = Math.sin(t * omega) / Math.sin(omega)
      const k = 1 + lift * Math.sin(Math.PI * t)
      return [(A[0] * a + B[0] * b) * k, (A[1] * a + B[1] * b) * k, (A[2] * a + B[2] * b) * k]
    }
    const stars = Array.from({ length: 120 }, () => [Math.random(), Math.random(), Math.random() * 1.2 + 0.2, Math.random() * 6])

    return {
      frame(w, h, t) {
        const p = progress.current
        const c = arc(p, 0)
        const lat0 = Math.asin(c[1] / Math.hypot(...c)) * 1
        const lon0 = Math.atan2(c[0], c[2])
        const R = Math.min(w, h) * 0.44
        const cx = w / 2
        const cy = h * 0.5
        const rot = (v) => {
          const x1 = v[0] * Math.cos(lon0) - v[2] * Math.sin(lon0)
          const z1 = v[0] * Math.sin(lon0) + v[2] * Math.cos(lon0)
          return [x1, v[1] * Math.cos(lat0) - z1 * Math.sin(lat0), v[1] * Math.sin(lat0) + z1 * Math.cos(lat0)]
        }
        const scr = (r) => [cx + R * r[0], cy - R * r[1]]

        g.clearRect(0, 0, w, h)
        for (const [x, y, r, s] of stars) {
          g.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t + s))
          g.fillStyle = '#fff'
          g.fillRect(x * w, y * h, r, r)
        }
        g.globalAlpha = 1
        const halo = g.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.28)
        halo.addColorStop(0, 'rgba(110,160,255,.5)')
        halo.addColorStop(1, 'rgba(110,160,255,0)')
        g.fillStyle = halo
        g.beginPath(); g.arc(cx, cy, R * 1.28, 0, 7); g.fill()
        const body = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R)
        body.addColorStop(0, '#1b3770')
        body.addColorStop(1, '#050a1f')
        g.fillStyle = body
        g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill()

        const line = (pts, style, width, dash = []) => {
          g.strokeStyle = style
          g.lineWidth = width
          g.setLineDash(dash)
          g.beginPath()
          let pen = false
          for (const v of pts) {
            const r = rot(v)
            if (r[2] < 0.02) { pen = false; continue }
            const [x, y] = scr(r)
            if (pen) g.lineTo(x, y); else g.moveTo(x, y)
            pen = true
          }
          g.stroke()
          g.setLineDash([])
        }
        for (let lat = -75; lat <= 75; lat += 15) line(Array.from({ length: 73 }, (_, i) => xyz(lat, -180 + i * 5)), 'rgba(130,170,255,.16)', 0.8)
        for (let lon = -180; lon < 180; lon += 15) line(Array.from({ length: 35 }, (_, i) => xyz(-85 + i * 5, lon)), 'rgba(130,170,255,.16)', 0.8)

        for (const [la, lo] of CITIES) {
          const r = rot(xyz(la, lo))
          if (r[2] < 0.05) continue
          const [x, y] = scr(r)
          const glow = g.createRadialGradient(x, y, 0, x, y, 9)
          glow.addColorStop(0, 'rgba(255,214,130,.9)')
          glow.addColorStop(1, 'rgba(255,214,130,0)')
          g.fillStyle = glow
          g.fillRect(x - 9, y - 9, 18, 18)
        }

        const samples = Array.from({ length: 101 }, (_, i) => arc(i / 100))
        line(samples, 'rgba(255,205,150,.28)', 1.4, [3, 6])
        line(samples.slice(0, Math.round(p * 100) + 1), '#ffd27a', 2.6)

        g.font = '600 13px Cormorant Garamond, serif'
        g.textAlign = 'center'
        for (const [name, ll, col] of [['London', LONDON, '#ffe3b0'], ['Chennai', CHENNAI, '#ff9fbd']]) {
          const r = rot(xyz(...ll))
          if (r[2] < 0.05) continue
          const [x, y] = scr(r)
          g.fillStyle = col
          g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill()
          g.fillText(name, x, y - 11)
        }

        const here = rot(arc(p))
        const ahead = rot(arc(Math.min(1, p + 0.01)))
        const [px, py] = scr(here)
        const [qx, qy] = scr(ahead)
        const ang = Math.atan2(qy - py, qx - px)
        // a pulse, then the airliner seen from above
        const pulse = (t * 0.9) % 1
        g.strokeStyle = `rgba(255,217,138,${0.5 * (1 - pulse)})`
        g.lineWidth = 1.5
        g.beginPath(); g.arc(px, py, 6 + pulse * 22, 0, 7); g.stroke()
        g.save()
        g.translate(px, py)
        g.rotate(ang)
        g.scale(1.25, 1.25)
        g.shadowColor = '#ffd98a'
        g.shadowBlur = 14
        g.fillStyle = '#fff'
        g.beginPath() // fuselage
        g.moveTo(14, 0); g.quadraticCurveTo(12, -2.3, 4, -2.3); g.lineTo(-10, -1.4); g.quadraticCurveTo(-13, 0, -10, 1.4); g.lineTo(4, 2.3); g.quadraticCurveTo(12, 2.3, 14, 0)
        g.fill()
        for (const s of [-1, 1]) { // wings, engines, tailplane
          g.beginPath(); g.moveTo(4, s * 2); g.lineTo(-6, s * 15); g.lineTo(-9.5, s * 15); g.lineTo(-5, s * 2); g.closePath(); g.fill()
          g.beginPath(); g.moveTo(-9, s * 1.2); g.lineTo(-14, s * 6.5); g.lineTo(-16, s * 6.5); g.lineTo(-13, s * 1); g.closePath(); g.fill()
          g.fillStyle = '#d9cfee'; g.beginPath(); g.ellipse(-1.5, s * 7.5, 3.4, 1.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'
        }
        g.shadowBlur = 0
        g.fillStyle = '#e0527a'; g.beginPath(); g.arc(-12, 0, 1.3, 0, 7); g.fill()
        g.restore()
      },
    }
  })
  return <canvas ref={ref} className="globe" aria-hidden="true" />
}
