import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PMREMGenerator, ShadowMaterial } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { COARSE } from './SafeCanvas'

// Shared lighting for the two characters: a soft environment for the skin, cloth and shoes to reflect,
// plus one shadow-casting light and an invisible floor that only shows the shadow (the canvas stays transparent).
export default function CharLight() {
  const { gl, scene } = useThree()
  const light = useRef()
  useEffect(() => {
    const pm = new PMREMGenerator(gl)
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = tex
    scene.environmentIntensity = 0.2
    return () => { scene.environment = null; tex.dispose(); pm.dispose() }
  }, [gl, scene])
  let frames = 0
  useFrame(() => {
    // the avatar loads after this component: mark every mesh as a shadow caster for the first couple of seconds
    if (frames++ > 150) return
    scene.traverse((o) => { if (o.isMesh && o.material && !o.userData.floor && !o.userData.noShadow) { o.castShadow = true } })
  })
  useEffect(() => { if (light.current) light.current.shadow.needsUpdate = true })
  return (
    <>
      <directionalLight
        ref={light}
        position={[1.2, 4.2, 2.2]}
        intensity={0.9}
        color="#fff0dc"
        castShadow
        shadow-mapSize={COARSE ? [512, 512] : [1024, 1024]}
        shadow-camera-left={-1.6} shadow-camera-right={1.6} shadow-camera-top={2.4} shadow-camera-bottom={-1.2}
        shadow-camera-near={1} shadow-camera-far={9}
        shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={COARSE ? 4 : 7}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow renderOrder={-2} userData={{ floor: true }}>
        <planeGeometry args={[6, 6]} />
        <primitive object={Object.assign(new ShadowMaterial({ opacity: 0.32, color: '#05030f' }), { depthWrite: false })} attach="material" />
      </mesh>
    </>
  )
}
