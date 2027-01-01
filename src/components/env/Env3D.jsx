import { Component, Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { COARSE } from '../characters/SafeCanvas'
import { GradeEffect } from './grade'
import LondonRain from './LondonRain'
import AirportNight from './AirportClassic'
import RooftopNight from './RooftopNight'
import EyeNight from './EyeNight'

// a model that fails to load must never take the page down: fall back to the plain gradient behind
class Guard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err) { console.warn('3D scene failed to load:', err?.message || err) }
  render() { return this.state.failed ? null : this.props.children }
}

// mounts only once everything in its Suspense has loaded, so the canvas can stay invisible (the plain night gradient shows) until then
// a lost graphics context must be allowed to come back (otherwise the picture stays black)
function ContextGuard() {
  const gl = useThree((s) => s.gl)
  useEffect(() => { const c = gl.domElement, f = (ev) => ev.preventDefault(); c.addEventListener('webglcontextlost', f); return () => c.removeEventListener('webglcontextlost', f) }, [gl])
  return null
}
function Ready({ onReady }) { useEffect(() => { const t = setTimeout(onReady, 60); return () => clearTimeout(t) }, [onReady]); return null }

export const WEBGL2 = (() => {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
})()

// One real 3D world behind the characters. The characters keep their own canvases on top, so their kiss timing, outfits and clips are untouched.
export default function Env3D({ scene = 'london' }) {
  const grade = useMemo(() => new GradeEffect(), [])
  const [ready, setReady] = useState(false)
  return (
    <div className="env3d" aria-hidden="true" style={{ opacity: ready ? 1 : 0, transition: 'opacity .9s ease' }}>
      <Canvas
        dpr={COARSE ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 45, position: [0, 1.2, 7], rotation: [0.1, 0, 0], near: 0.1, far: 200 }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true }}
      >
        <ContextGuard />
        <Guard><Suspense fallback={null}>
          {scene === 'london' && <LondonRain />}
          {scene === 'airport' && <AirportNight />}
          {scene === 'rooftop' && <RooftopNight />}
          {scene === 'eye' && <EyeNight />}
          <Ready onReady={() => setReady(true)} />
        </Suspense></Guard>
        <EffectComposer multisampling={COARSE ? 0 : 4} frameBufferType={undefined}>
          <Bloom intensity={COARSE ? 0.8 : 1.0} luminanceThreshold={1.0} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
          <primitive object={grade} />
          <Vignette eskil={false} offset={0.25} darkness={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
