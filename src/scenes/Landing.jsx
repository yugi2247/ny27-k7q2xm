import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Landing() {
  const [arrived, setArrived] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setArrived(true), 5200)
    return () => clearTimeout(t)
  }, [])
  return (
    <motion.div className="caption" key={arrived} {...rise(arrived ? 0 : 0.4)}>
      <h2>{arrived ? '...and somewhere in this glow, you are waiting.' : 'Chennai, on the last night of the year.'}</h2>
    </motion.div>
  )
}
