import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { COARSE } from '../characters/SafeCanvas'
import { GradeEffect } from './grade'
import LondonRain from './LondonRain'
import AirportNight from './AirportNight'
import RooftopNight from './RooftopNight'

export const WEBGL2 = (() => {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
})()

// One real 3D world behind the characters. The characters keep their own canvases on top, so their kiss timing, outfits and clips are untouched.
export default function Env3D({ scene = 'london' }) {
  const grade = useMemo(() => new GradeEffect(), [])
  return (
    <div className="env3d" aria-hidden="true">
      <Canvas
        dpr={COARSE ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 45, position: [0, 1.2, 7], rotation: [0.1, 0, 0], near: 0.1, far: 200 }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true }}
      >
        <Suspense fallback={null}>
          {scene === 'london' && <LondonRain />}
          {scene === 'airport' && <AirportNight />}
          {scene === 'rooftop' && <RooftopNight />}
        </Suspense>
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
