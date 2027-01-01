import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Celebration() {
  return (
    <motion.div className="caption" {...rise(1)}>
      <h2>May this year be kind to our dreams, and gentle with our hearts...</h2>
      <p>Touch the sky to set a firework free.</p>
    </motion.div>
  )
}
