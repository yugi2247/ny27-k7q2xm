import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Hearts from '../components/Hearts'
import { PROPOSAL } from '../content/story'

export default function Proposal({ onOpen, onYes, onAnswer }) {
  const [step, setStep] = useState('closed') // closed -> opened -> asking -> yes
  useEffect(() => {
    if (step === 'opened') { const t = setTimeout(() => setStep('asking'), 2200); return () => clearTimeout(t) }
    if (step === 'yes') { const t = setTimeout(onYes, 3600); return () => clearTimeout(t) }
  }, [step, onYes])

  const open = () => { setStep('opened'); onOpen() }
  const gap = 1.1

  return (
    <>
      <AnimatePresence>
        {(step === 'closed' || step === 'opened') && (
          <motion.div className="caption" key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.5 } }} exit={{ opacity: 0 }}>
            <h2>One last thing, my love...</h2>
            <p>{step === 'closed' ? 'Open the little box.' : ''}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(step === 'closed' || step === 'opened') && (
          <motion.div className="ring-spot" key="box" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1, transition: { delay: 1, duration: 0.9 } }} exit={{ opacity: 0, scale: 1.5, transition: { duration: 0.8 } }}>
            <button className={`ringbox ${step === 'opened' ? 'open' : ''}`} onClick={open} disabled={step !== 'closed'} aria-label="Open the little box">
              <span className="rb-base" /><span className="rb-ring"><i /></span><span className="rb-front" /><span className="rb-lid" />
            </button>
            {step === 'opened' && (
              <div className="burst" aria-hidden="true">
                {Array.from({ length: 30 }, (_, i) => (
                  <i key={i} style={{ '--a': `${i * 12}deg`, '--d': `${70 + ((i * 53) % 80)}px`, animationDelay: `${(i % 5) * 0.1}s` }} />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {(step === 'asking' || step === 'yes') && (
        <div className="ask">
          {PROPOSAL.lines.map((line, i) => (
            <motion.p key={line} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * gap, duration: 0.9 }}>{line}</motion.p>
          ))}
          {step === 'asking' && (
            <motion.div className="answers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: PROPOSAL.lines.length * gap + 0.3 }}>
              {PROPOSAL.yes.map((label) => <button key={label} className="big" onClick={() => { setStep('yes'); onAnswer?.() }}>{label}</button>)}
            </motion.div>
          )}
          {step === 'yes' && <motion.p className="after" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>{PROPOSAL.after}</motion.p>}
        </div>
      )}
      {step === 'yes' && <Hearts ambient />}
    </>
  )
}
