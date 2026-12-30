import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import Globe from '../components/Globe'
import Globe3D from '../components/Globe3D'
import { WEBGL2 } from '../components/env/Env3D'

const SECONDS = 13
const HOURS = 9
const KM = 8200
const fmt = (n) => Math.round(n).toLocaleString('en-GB')

export default function Flight({ onLand }) {
  const progress = useRef(0)
  const [p, setP] = useState(0)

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
      <h2>London → Chennai</h2>
      <div className="window">
        {WEBGL2 ? <Globe3D progress={progress} /> : <Globe progress={progress} />}
        <div className="glare" />
        <div className="shade" />
      </div>
      <p className="hud">
        <span><b>{fmt(p < 0.08 ? 38000 * (p / 0.08) : p > 0.94 ? 38000 * ((1 - p) / 0.06) : 38000)}</b> ft</span>
        <span><b>{p < 1 ? '890' : '0'}</b> km/h</span>
        <span><b>{fmt(KM * (1 - progress.current))}</b> km to go</span>
      </p>
      <p className="eta">{p < 1 ? `${left} hours to go...` : 'Chennai, here I come.'}</p>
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
