import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { rise } from '../animations/variants'

export default function Surprise({ onOpened }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const t = setTimeout(onOpened, 2600)
    return () => clearTimeout(t)
  }, [open, onOpened])

  return (
    <>
      <motion.div className="caption" {...rise(0.4)} {...(open && { animate: { opacity: 0 } })}>
        <h2>Someone wrote you a few words, and kept them close...</h2>
        <p>{open ? '' : 'Open the envelope, softly.'}</p>
      </motion.div>
      <motion.div
        className="envelope-spot"
        initial={{ opacity: 0, scale: 0.25, x: '-22vmin', y: '14vh' }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        transition={{ delay: 2.4, duration: 1, ease: 'easeOut' }}
      >
        <button className={`envelope ${open ? 'open' : ''}`} onClick={() => setOpen(true)} aria-label="Open the envelope">
          <span className="back" />
          <span className="sheet">For Chetu</span>
          <span className="front" />
          <span className="flap" />
          <span className="seal">♥</span>
        </button>
        {open && (
          <div className="burst" aria-hidden="true">
            {Array.from({ length: 36 }, (_, i) => (
              <i key={i} style={{ '--a': `${i * 10}deg`, '--d': `${90 + ((i * 47) % 90)}px`, animationDelay: `${(i % 6) * 0.09}s` }} />
            ))}
          </div>
        )}
      </motion.div>
    </>
  )
}
