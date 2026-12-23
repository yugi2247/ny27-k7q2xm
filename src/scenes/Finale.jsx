import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Finale({ onReplay }) {
  return (
    <div className="finale">
      <motion.h1 {...rise(0.4)}>Happy New Year, Chetu! ❤️</motion.h1>
      <motion.p className="love" {...rise(1.6)}>Love You!</motion.p>
      <motion.div className="replay" {...rise(2.8)}>
        <button className="big" onClick={onReplay}>Watch Our Story Again ❤️</button>
      </motion.div>
    </div>
  )
}
