import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

const LINES = [
  'Hey Chetu ❤️',
  'Another year begins, and I just wanted to make this little moment special for you.',
  'I hope this year brings you endless happiness, beautiful memories and everything your heart wishes for.',
  'Keep smiling just like you always do.',
  'You deserve all the happiness in the world.',
  'Happy New Year, Chetu! ❤️',
]
const CHARS = LINES.map((l) => Array.from(l))
const TOTAL = CHARS.reduce((n, l) => n + l.length, 0)

export default function Letter() {
  const [n, setN] = useState(0)
  const paper = useRef(null)
  const pen = useRef(null)

  useEffect(() => {
    if (n >= TOTAL) return
    let end = 0
    const paragraphEnd = CHARS.some((l) => (end += l.length) === n)
    const t = setTimeout(() => setN((v) => v + 1), paragraphEnd ? 520 : 38)
    return () => clearTimeout(t)
  }, [n])

  useEffect(() => {
    // keep the line being written in view on short screens
    if (n < TOTAL && pen.current) paper.current.scrollTop = pen.current.offsetTop - paper.current.clientHeight + 56
  }, [n])

  let start = 0
  return (
    <div className="letter-wrap">
      <motion.div
        ref={paper}
        className="paper"
        tabIndex={0}
        onClick={() => setN(TOTAL)}
        initial={{ opacity: 0, rotateX: -55, y: 60 }}
        animate={{ opacity: 1, rotateX: 0, y: 0 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      >
        {CHARS.map((line, i) => {
          const shown = Math.max(0, Math.min(line.length, n - start))
          const writing = n < TOTAL && n >= start && n < start + line.length
          start += line.length
          return (
            <p key={i} aria-label={LINES[i]}>
              <span aria-hidden="true">{line.slice(0, shown).join('')}</span>
              {writing && <span ref={pen} />}
              <span aria-hidden="true" className="unwritten">{line.slice(shown).join('')}</span>
            </p>
          )
        })}
      </motion.div>
      <p className="hint">{n < TOTAL ? 'Tap the letter to read it all at once' : ''}</p>
    </div>
  )
}
