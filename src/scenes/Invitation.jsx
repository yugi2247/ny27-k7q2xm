import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Invitation({ onStart }) {
  return (
    <div className="invite">
      <motion.h1 {...rise(0.3)}>Hey Chetu... ❤️</motion.h1>
      <motion.p {...rise(1.4)}>Between midnight and a brand new year, I saved something for you.</motion.p>
      <motion.div {...rise(2.4)}>
        <button className="big" onClick={onStart}>Start Our Little Story ✨</button>
      </motion.div>
    </div>
  )
}
