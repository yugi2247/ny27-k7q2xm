import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Her3D from './characters/Her3D'
import Him3D from './characters/Him3D'
import { useGaze } from '../animations/useGaze'

// Both characters live here for the whole story, so they stay identical from scene to scene.
const CAMERA = {
  invite: { scale: 1, y: '0%' },
  london: { scale: 1.04, y: '0%' },
  flight: { scale: 1, y: '0%' },
  landing: { scale: 1, y: '0%' },
  meet: { scale: 1, y: '0%' },
  surprise: { scale: 1.03, y: '0%' },
  letter: { scale: 1.12, y: '3%' },
  moment: { scale: 1.38, y: '-13%' },
  proposal: { scale: 1.1, y: '-2%' },
  celebrate: { scale: 1, y: '0%' },
  finale: { scale: 1, y: '0%' },
}
import { KISS_X, setKissStart } from '../animations/kiss'
const TOGETHER = ['meet', 'surprise', 'letter', 'moment', 'proposal', 'celebrate', 'finale']

export default function Stage({ fx, scene, turned, onTurn, ringOpen, happy }) {
  const together = useGaze()
  const [walking, setWalking] = useState(false)
  const [arrived, setArrived] = useState(false)
  const visible = scene !== 'invite'
  const sky = scene === 'celebrate'
  const kiss = scene === 'celebrate' // after the yes: they turn to each other and kiss
  useEffect(() => { setKissStart(kiss ? performance.now() : null) }, [kiss])
  const moment = scene === 'moment'
  const withHer = TOGETHER.includes(scene)
  // Chetu's 3D view is only built from the landing scene on: one graphics view fewer while a phone is busy with London and the flight
  const [herOn, setHerOn] = useState(false)
  useEffect(() => { if (withHer || scene === 'landing') setHerOn(true); if (scene === 'invite') setHerOn(false) }, [scene, withHer])
  const withHim = withHer || scene === 'london' || (scene === 'landing' && arrived)

  useEffect(() => {
    setArrived(false)
    if (scene === 'surprise') {
      setWalking(true)
      const t = setTimeout(() => setWalking(false), 2400)
      return () => clearTimeout(t)
    }
    if (scene === 'landing') {
      // the plane touches down, then he walks out of the terminal
      const a = setTimeout(() => { setArrived(true); setWalking(true) }, 5200)
      const b = setTimeout(() => setWalking(false), 8700)
      return () => { clearTimeout(a); clearTimeout(b) }
    }
    setWalking(false)
  }, [scene])

  // footsteps while he walks
  useEffect(() => {
    if (!walking) return
    const id = setInterval(() => fx?.('step'), 370)
    return () => clearInterval(id)
  }, [walking, fx])

  const herPose = moment ? 'hold'
    : scene === 'meet' && turned ? 'wave'
    : scene === 'surprise' ? 'take'
    : scene === 'proposal' ? (happy ? 'cheer' : ringOpen ? 'gasp' : 'idle')
    : kiss ? 'kiss' : 'idle'
  const herLook = kiss ? [0, 0] : sky ? [0, -3] : together ? [-3.5, 0] : [0, 0]
  const hisLook = kiss ? [0, 0] : sky ? [0, -3] : together ? [3.5, 0] : [0, 0]
  const hisX = { london: '50%', meet: '-6%', surprise: '12%', moment: '14%', proposal: '12%', celebrate: KISS_X.him, finale: '12%' }[scene] ?? '6%'

  let x = hisX
  let duration = 1.4
  if (scene === 'surprise' && walking) { x = ['-70%', hisX]; duration = 2.4 }
  if (scene === 'landing') { x = arrived ? ['-170%', '50%'] : '-170%'; duration = arrived ? 3.5 : 0 }
  const dim = scene === 'letter' ? 0.35 : 1

  return (
    <motion.div className="world" initial={false} animate={CAMERA[scene]} transition={{ duration: 2.2, ease: [0.4, 0, 0.2, 1] }}>
      <AnimatePresence>
        {visible && (
          <motion.div key="cast" className="cast" initial={{ opacity: 0 }} animate={{ opacity: scene === 'flight' ? 0 : 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }}>
            <motion.div className="actor" style={kiss ? { position: 'relative', zIndex: 2 } : undefined} initial={false} animate={{ x, opacity: withHim ? dim : 0 }} transition={{ duration, ease: 'linear', opacity: { duration: 0.8, ease: 'easeOut' } }}>
              <Him3D
                pose={scene === 'meet' ? 'wave' : scene === 'surprise' ? 'offer' : scene === 'proposal' && !happy ? 'kneel' : scene === 'finale' ? 'clap' : scene === 'celebrate' ? 'kiss' : happy ? 'cheer' : 'idle'}
                walking={walking}
                envelope={scene === 'surprise' && walking}
                suitcase={['london', 'landing', 'meet'].includes(scene)}
                wet={scene === 'london'}
                ring={scene === 'proposal'}
                ringOpen={ringOpen}
                look={hisLook}
                smile={moment ? 2 : 1}
                tilt={sky || moment ? 3 : 0}
              />
            </motion.div>
            <motion.div className="actor" initial={false} animate={{ x: moment ? '-14%' : scene === 'celebrate' ? KISS_X.her : scene === 'surprise' || scene === 'proposal' || scene === 'finale' ? '-4%' : '-6%', opacity: withHer ? dim : 0 }} transition={{ duration: scene === 'celebrate' ? 1 : 1.8, ease: 'linear', opacity: { duration: 0.8 } }}>
              <div className="herwrap">
                {herOn && (<Her3D
                  pose={herPose}
                  letter={moment}
                  back={scene === 'meet' && !turned}
                  look={herLook}
                  smile={moment || sky ? 2.5 : 1}
                  tilt={sky || moment ? -4 : 0}
                />)}
                {scene === 'meet' && !turned && <button className="turn" onClick={onTurn} aria-label="Turn Chetu around" />}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
