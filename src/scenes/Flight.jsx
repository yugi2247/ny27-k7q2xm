import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import mapUrl from '../assets/london-map.jpg'

const SECONDS = 26
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const HOURS = 9
const KM = 8200
const ROUTE = 'M25.5 39C60 41 98 46 142 56'   // ends exactly on the Chennai marker
const END = [142, 56]
const ASPECT = 1.6   // the map image is 1.6 : 1 (viewBox 160 x 100)
const fmt = (n) => Math.round(n).toLocaleString('en-GB')
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// the night map fills the whole screen (cover-fit); the camera starts on London and slowly follows the route east
function useCover() {
  const [s, setS] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => { const f = () => setS({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const W = Math.max(s.w, s.h * ASPECT * 1.02), H = W / ASPECT
  const x = (focus) => clamp(s.w / 2 - focus * W, s.w - W, 0)
  const y = clamp(s.h * 0.46 - 0.5 * H, s.h - H, 0)
  return { W, H, x0: x(0.255), x1: x(0.84), y }
}

export default function Flight({ onLand }) {
  const progress = useRef(0)
  const [p, setP] = useState(0)
  const cv = useCover()

  useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => {
      const x = Math.min(1, (performance.now() - start) / 1000 / SECONDS)
      progress.current = x * x * (3 - 2 * x)
      setP(x)
      if (x >= 1) clearInterval(id)
    }, 100)
    return () => clearInterval(id)
  }, [])

  const left = Math.ceil(HOURS * (1 - progress.current))
  return (
    <div className="flight">
      <div className="fl-full" aria-hidden="true">
        <motion.div className="fl-mapbox" style={{ width: cv.W, height: cv.H, top: cv.y }} initial={{ x: cv.x0, scale: 1.5 }} animate={{ x: cv.x1, scale: 1 }}
          transition={{ x: { duration: SECONDS - 1, ease: [0.45, 0.05, 0.4, 1], delay: 1.2 }, scale: { duration: 3.2, ease: 'easeOut' } }}>
          <img src={mapUrl} alt="" draggable="false" />
          <svg viewBox="0 0 160 100" preserveAspectRatio="none">
            <defs><filter id="rglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4" /></filter></defs>
            <path d={ROUTE} className="fl-route-glow" filter="url(#rglow)" /><path d={ROUTE} className="fl-route" />
            <circle cx="25.5" cy="39" r="1.4" className="fl-pin" /><circle cx="25.5" cy="39" r="1.4" className="fl-ping" />
            <circle cx={END[0]} cy={END[1]} r="1.4" className="fl-pin" /><circle cx={END[0]} cy={END[1]} r="1.4" className="fl-ping" style={{ animationDelay: '.6s' }} />
            <g className="fl-plane"><animateMotion dur={`${SECONDS - 2}s`} begin="1.2s" fill="freeze" rotate="auto" path={ROUTE} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0.05 0.4 1" />
              <circle r="1.8" fill="#ffb86a" opacity=".35" filter="url(#rglow)" />
              <path transform="scale(.62)" d="M3 0L-1.4 -1.1L-2.2 -3.6L-3 -3.6L-2.6 -1.2L-5 -0.6L-5.2 -1.6L-6 -1.6L-5.6 0L-6 1.6L-5.2 1.6L-5 0.6L-2.6 1.2L-3 3.6L-2.2 3.6L-1.4 1.1Z" fill="#fff6dc" /></g>
          </svg>
          <span className="fl-lbl london">London</span>
          <span className="fl-lbl chennai">Chennai</span>
        </motion.div>
        <div className="fl-vig" />
      </div>
      <h2>London → Chennai</h2>
      <p className="hud">
        <span><b>{fmt(p > 0.94 ? 38000 * ((1 - p) / 0.06) : 38000 * ramp(p, 0.08, 0.4))}</b> ft</span>
        <span><b>{p >= 1 ? '0' : fmt(890 * ramp(p, 0.04, 0.3))}</b> km/h</span>
        <span><b>{fmt(KM * (1 - progress.current))}</b> km to go</span>
      </p>
      <p className="eta">{p < 1 ? `${left} hours of sky between us...` : 'Chennai, I am coming to you.'}</p>
      <div className="land">
        {p >= 1 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <button className="big" onClick={onLand}>Land in Chennai ✈️</button>
          </motion.div>
        )}
      </div>
    </div>
  )
}
