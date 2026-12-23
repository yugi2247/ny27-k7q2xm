import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import Sky from './components/Sky'
import Toran from './components/Toran'
import Places from './components/Places'
import Stage from './components/Stage'
import Confetti from './components/Confetti'
import Fireworks from './components/Fireworks'
import Hearts from './components/Hearts'
import Defs from './components/characters/Defs'
import { MusicControl, Nav } from './components/Controls'
import Invitation from './scenes/Invitation'
import London from './scenes/London'
import Flight from './scenes/Flight'
import Landing from './scenes/Landing'
import Proposal from './scenes/Proposal'
import Meet from './scenes/Meet'
import Surprise from './scenes/Surprise'
import Letter from './scenes/Letter'
import Celebration from './scenes/Celebration'
import Finale from './scenes/Finale'
import { useMusic } from './animations/useMusic'
import { fade } from './animations/variants'

const SCENES = ['invite', 'london', 'flight', 'landing', 'meet', 'surprise', 'letter', 'moment', 'proposal', 'celebrate', 'finale']
const NEXT_LABEL = { london: 'Skip', flight: 'Skip', landing: 'Next', meet: 'Next', surprise: 'Skip', letter: 'Next', moment: 'Next', proposal: 'Skip', celebrate: 'One more thing' }
const PLACE = { london: 'london', flight: 'air', landing: 'airport' }

export default function App() {
  const [index, setIndex] = useState(0)
  const [turned, setTurned] = useState(false)
  const [ringOpen, setRingOpen] = useState(false)
  const [happy, setHappy] = useState(false)
  const music = useMusic()
  const scene = SCENES[index]
  const place = PLACE[scene] ?? 'chennai'

  const { setPlace, fx } = music
  useEffect(() => { setPlace(place) }, [place, setPlace])
  useEffect(() => {
    // one-off sounds for the story beats
    const timers = []
    const at = (ms, name) => timers.push(setTimeout(() => fx(name), ms))
    if (scene === 'london') at(600, 'bell')
    if (scene === 'flight') at(500, 'ding')
    if (scene === 'landing') { at(300, 'flyby'); at(4200, 'chime') }
    return () => timers.forEach(clearTimeout)
  }, [scene, fx])

  // going back before the proposal puts the cheering and the open ring box away again
  useEffect(() => {
    if (SCENES.indexOf(scene) < SCENES.indexOf('proposal')) { setHappy(false); setRingOpen(false) }
  }, [scene])

  const go = useCallback((i) => setIndex(Math.max(0, Math.min(SCENES.length - 1, i))), [])
  const openLetter = useCallback(() => setIndex(SCENES.indexOf('letter')), [])
  const restart = () => { setTurned(false); setRingOpen(false); setHappy(false); go(0) }

  return (
    <MotionConfig reducedMotion="user">
      <main className={`app scene-${scene}`} onClickCapture={(e) => { if (e.target.closest?.('button')) fx('tick') }}>
        <Defs />
        <AnimatePresence>
          <motion.div key={`bg-${place}`} className={`bg bg-${place}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} />
        </AnimatePresence>
        <Sky dim={place === 'airport' ? 0.35 : place === 'air' ? 0 : 1} />
        <AnimatePresence>
          <motion.div key={`scenery-${place}`} className="scenery" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            <Places place={place} />
          </motion.div>
        </AnimatePresence>
        {(scene === 'celebrate' || scene === 'finale') && <Fireworks fx={fx} />}
        <Stage fx={fx} scene={scene} turned={turned} onTurn={() => setTurned(true)} ringOpen={ringOpen} happy={happy} />
        {((scene === 'proposal' && happy) || scene === 'celebrate' || scene === 'finale') && <Confetti fx={fx} />}
        {place === 'chennai' && <Toran />}
        <Hearts ambient={scene === 'moment' || scene === 'finale'} />

        <AnimatePresence mode="wait">
          <motion.section key={scene} className="overlay" {...fade}>
            {scene === 'invite' && <Invitation onStart={() => { music.start(); go(1) }} />}
            {scene === 'london' && <London onFly={() => go(index + 1)} />}
            {scene === 'flight' && <Flight onLand={() => go(index + 1)} />}
            {scene === 'landing' && <Landing />}
            {scene === 'meet' && <Meet turned={turned} />}
            {scene === 'surprise' && <Surprise onOpened={openLetter} />}
            {scene === 'letter' && <Letter />}
            {scene === 'proposal' && <Proposal onAnswer={() => setHappy(true)} onOpen={() => { setRingOpen(true); fx('sparkle') }} onYes={() => { fx('yes'); go(SCENES.indexOf('celebrate')) }} />}
            {scene === 'celebrate' && <Celebration />}
            {scene === 'finale' && <Finale onReplay={restart} />}
          </motion.section>
        </AnimatePresence>

        <MusicControl music={music} />
        {index > 0 && (
          <Nav step={index} total={SCENES.length - 1} onBack={() => go(index - 1)} onNext={NEXT_LABEL[scene] && (() => go(index + 1))} nextLabel={NEXT_LABEL[scene]} />
        )}
      </main>
    </MotionConfig>
  )
}
