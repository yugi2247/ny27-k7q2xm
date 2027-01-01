import { motion } from 'framer-motion'
import { rise } from '../animations/variants'
import { CREDITS } from '../content/story'

export default function Finale({ onReplay }) {
  return (
    <div className="finale">
      <motion.h1 {...rise(0.4)}>Happy New Year, Chetu! ❤️</motion.h1>
      <motion.p className="love" {...rise(1.6)}>Love you, always.</motion.p>
      <motion.div className="replay" {...rise(2.8)}>
        <button className="big" onClick={onReplay}>Watch Our Story Again ❤️</button>
      </motion.div>
      {/* the credits roll from the bottom to the top, like the end of a film */}
      <div className="credits" aria-label="Credits">
        <div className="roll">
          {CREDITS.map((c, i) =>
            c.big ? (
              <p key={i} className="credit-big">{c.big}</p>
            ) : (
              <div key={i} className="credit">
                <h3>{c.role}</h3>
                {c.names.map((n) => <p key={n}>{n}</p>)}
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
