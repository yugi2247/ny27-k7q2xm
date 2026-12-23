import { useState } from 'react'
import { motion } from 'framer-motion'
import { rise } from '../animations/variants'
import { PACKING } from '../content/story'

export default function London({ onFly }) {
  const [packed, setPacked] = useState([])
  const done = packed.length === PACKING.length
  const pack = (item) => setPacked((all) => (all.includes(item) ? all : [...all, item]))

  return (
    <>
      <motion.div className="caption" {...rise(0.4)}>
        <h2>London. A cold night, and my mind is far away...</h2>
        <p>{done ? 'All packed.' : 'Tap to pack for the trip.'}</p>
      <motion.div className="packing" {...rise(1.2)}>
        {!done && PACKING.map((item) => (
          <button key={item} className={packed.includes(item) ? 'packed' : ''} onClick={() => pack(item)} aria-pressed={packed.includes(item)}>
            {packed.includes(item) ? '✓ ' : ''}{item}
          </button>
        ))}
        {done && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <button className="big" onClick={onFly}>Fly to Chennai ✈️</button>
          </motion.div>
        )}
      </motion.div>
      </motion.div>
    </>
  )
}
