import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Meet({ turned }) {
  return (
    <motion.div className="caption" {...rise(0.6)}>
      <h2>{turned ? 'And there you are, my favourite place to arrive.' : 'Beneath a sky of new beginnings...'}</h2>
      {!turned && <p>Tap Chetu. She is turning toward you.</p>}
    </motion.div>
  )
}
