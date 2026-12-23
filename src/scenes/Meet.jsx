import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Meet({ turned }) {
  return (
    <motion.div className="caption" {...rise(0.6)}>
      <h2>{turned ? 'And there you are.' : 'Under the New Year lights...'}</h2>
      {!turned && <p>Tap Chetu, she's looking your way.</p>}
    </motion.div>
  )
}
