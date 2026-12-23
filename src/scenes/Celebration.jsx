import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Celebration() {
  return (
    <motion.div className="caption" {...rise(1)}>
      <h2>May this year bring us more beautiful memories...</h2>
      <p>Tap the sky to light a firework.</p>
    </motion.div>
  )
}
