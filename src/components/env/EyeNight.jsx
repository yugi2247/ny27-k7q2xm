import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, FogExp2, LatheGeometry, MeshStandardMaterial, Object3D, PlaneGeometry, Vector2, Vector3 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { AvatarLoader } from '../../animations/AvatarLoader'
import eyeUrl from '../../assets/models/eye.glb?url'
import { Sky, Moon, City, IBL } from './LondonRain'
import { Stars } from './RooftopNight'
import { COARSE } from '../characters/SafeCanvas'

/* Page 1: the real London Eye (a scanned model of the Eye and the South Bank), re-lit for night.
   The model carries one daylight-baked texture. We keep its colours but darken them to moonlight, and use the texture's own
   bright parts (the steel of the wheel, glazed towers) as the source of warm light. The river is a mirror, so the wheel's lights
   fall on the water. The ring of coloured bulbs is added on top of the wheel. */

// where things are inside the model (model units; 1 unit is roughly 60 m)
const WHEEL = new Vector3(-0.25, -0.49, -0.73)   // rim centre, from the scan: its highest point is the top of the rim
const TURN = (12 * Math.PI) / 180   // turns the wheel's plane square-on to the camera (measured from the scan, see notes)
const WATER_Y = -2.14
const EYE_Z = -22
export const EYE_FOCUS = { z: EYE_Z }
const S = 4.8                      // model units to scene units
const WHEEL_R = 0.94

function nightMaterial(map) {
  const m = new MeshStandardMaterial({ map, roughness: 0.82, metalness: 0.05, flatShading: true })
  m.userData.uT = { value: 0 }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = m.userData.uT
    // the scan ends in ragged scrub and slab edges on the near bank: leave them out so the river runs clean up to the camera
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWp.z > ' + (EYE_Z + 6.5).toFixed(1) + ') discard; float edgeFade = 1.0 - smoothstep(6.0, 11.5, abs(vWp.x)); float lowFade = smoothstep(-0.2, 1.4, vWp.y);')
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        vec3 tx = diffuseColor.rgb;
        float lum = dot(tx, vec3(0.3, 0.59, 0.11));
        float sat = max(tx.r, max(tx.g, tx.b)) - min(tx.r, min(tx.g, tx.b));
        diffuseColor.rgb = tx * vec3(0.34, 0.38, 0.62) * mix(0.25, 1.0, edgeFade) * mix(0.45, 1.0, lowFade);
      `)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        #include <emissivemap_fragment>
        // pale, bright parts of the scan (wheel steel, glass, white stone) are the lit ones; foliage and brown ground are not
        float lit = smoothstep(0.50, 0.86, lum) * (1.0 - smoothstep(0.18, 0.4, sat));
        vec3 warm = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.74, 1.0), 0.5 + 0.5 * sin(vViewPosition.x * 0.02 + uT * 0.15));
        totalEmissiveRadiance += tx * warm * lit * 0.9 * edgeFade;
        // every surface picks up a little warm city glow from below
        totalEmissiveRadiance += tx * vec3(0.55, 0.3, 0.22) * 0.07;
      `)
  }
  return m
}

/* only the 32 glowing capsules light the wheel (no rim bulbs, spoke lights or hub) */
function WheelLights() {
  return (
    <group position={[WHEEL.x, WHEEL.y, WHEEL.z]} rotation={[0, -TURN - Math.PI / 2, 0]}>
      <Pods />
    </group>
  )
}

/* the 32 passenger capsules: each a glowing pod hanging on the rim, with a soft halo, slowly changing colour */
function Pods() {
  const ref = useRef(), halo = useRef()
  const N = 32
  useEffect(() => {
    const o = new Object3D()
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2
      o.position.set(0, Math.cos(a) * (WHEEL_R + 0.045), Math.sin(a) * (WHEEL_R + 0.045)); o.scale.set(1, 1, 1); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix)
      halo.current.setMatrixAt(i, o.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true; halo.current.instanceMatrix.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, c = new Color()
    for (let i = 0; i < N; i++) {
      c.setHSL((i / N + t * 0.02) % 1, 0.35 + 0.25 * Math.sin(t * 0.5 + i), 0.72)
      ref.current.setColorAt(i, c.clone().multiplyScalar(2.6)); halo.current.setColorAt(i, c)
    }
    ref.current.instanceColor.needsUpdate = true; halo.current.instanceColor.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[0.048, 12, 10]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>
      <instancedMesh ref={halo} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[0.13, 10, 8]} /><meshBasicMaterial transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></instancedMesh>
    </>
  )
}

/* small lit hot-air balloons drifting across the night sky behind the wheel: glowing envelopes, a burner flame in each basket */
const BALLOONS = [
  { x: -9.5, y: 11.5, z: -30, s: 1.0, h: 0.02, sp: 0.07 }, { x: 10, y: 14, z: -36, s: 0.85, h: 0.08, sp: 0.05 },
  { x: -13, y: 6.2, z: -24, s: 0.8, h: 0.6, sp: 0.06 }, { x: 12.5, y: 7.4, z: -27, s: 0.9, h: 0.95, sp: 0.08 },
  { x: -6.5, y: 16.5, z: -42, s: 0.6, h: 0.5, sp: 0.04 }, { x: 5.2, y: 3.8, z: -20, s: 0.55, h: 0.12, sp: 0.09 },
]
const envelope = (() => {
  const pts = []
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; const r = Math.sin(a) * (1 - 0.18 * Math.cos(a)) * 1.0; pts.push(new Vector2(Math.max(0.001, r * (t > 0.82 ? 0.55 + (1 - t) * 2.5 : 1)), -Math.cos(a) * 1.15)) }
  return new LatheGeometry(pts, 28)
})()
function Balloon({ b, i }) {
  const g = useRef(), flame = useRef()
  const mat = useMemo(() => ({
    uniforms: { uA: { value: new Color().setHSL(b.h, 0.8, 0.58) }, uB: { value: new Color().setHSL((b.h + 0.5) % 1, 0.55, 0.62) } },
    vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uA, uB; varying vec3 vP; varying vec2 vUv; void main(){ float st = step(0.5, fract(vUv.x * 8.0)); vec3 c = mix(uA, uB, st); float lit = 0.55 + 0.9 * smoothstep(1.0, -1.1, vP.y); gl_FragColor = vec4(c * lit * 1.5, 1.0); }',
  }), [b])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + i * 7
    // each balloon sails across the sky and slowly climbs; it fades in at one edge and out at the other, then comes round again
    const dir = i % 2 ? -1 : 1, u = (((t * b.sp * 0.28 + b.h) % 1) + 1) % 1
    const edge = Math.min(1, Math.min(u, 1 - u) / 0.08)
    g.current.position.set(dir * (-18 + u * 36) + Math.sin(t * 0.5) * 0.5, b.y - 2.5 + u * 5 + Math.sin(t * 0.9 + i) * 0.35, b.z)
    g.current.rotation.y = t * 0.12; g.current.rotation.z = Math.sin(t * 0.6) * 0.06 + dir * -0.03
    g.current.scale.setScalar(b.s * (0.3 + 0.7 * edge))
    flame.current.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(t * 7 + i)) * (0.7 + 0.3 * Math.sin(t * 2.3)))
  })
  return (
    <group ref={g}>
      <mesh geometry={envelope} position={[0, 1.2, 0]}><shaderMaterial args={[mat]} toneMapped={false} /></mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.cos(k * 1.571) * 0.26, -0.1, Math.sin(k * 1.571) * 0.26]}><cylinderGeometry args={[0.008, 0.008, 0.7, 4]} /><meshBasicMaterial color="#2a2030" /></mesh>)}
      <mesh position={[0, -0.5, 0]}><boxGeometry args={[0.36, 0.26, 0.36]} /><meshStandardMaterial color="#5a3a24" roughness={0.9} /></mesh>
      <mesh ref={flame} position={[0, 0.0, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshBasicMaterial color={new Color('#ffb040').multiplyScalar(4)} toneMapped={false} /></mesh>
      <mesh position={[0, 1.15, 0]} scale={2.1}><sphereGeometry args={[0.8, 14, 10]} /><meshBasicMaterial color={new Color().setHSL(b.h, 0.8, 0.5)} transparent opacity={0.045} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  )
}
function Balloons() { return <>{BALLOONS.map((b, i) => <Balloon key={i} b={b} i={i} />)}</> }

/* the river: a mirror under a dark film, with moving glints (the wheel lights land on it as reflections) */
function River() {
  const mirror = useMemo(() => {
    const res = COARSE ? 512 : 1024
    const r = new Reflector(new PlaneGeometry(260, 200), { textureWidth: res, textureHeight: res, clipBias: 0.003, color: 0x7f86b0 })
    r.rotation.x = -Math.PI / 2
    return r
  }, [])
  const film = useMemo(() => ({
    uniforms: { uT: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform float uT; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      void main(){
        // long ripples across the river and tiny glints that twinkle
        float r = n(vec2(vW.x * 0.9 + uT * 0.12, vW.z * 3.2 + uT * 0.9)) * 0.5 + n(vec2(vW.x * 2.6 + uT * 0.55, vW.z * 8.0 - uT * 1.3)) * 0.5;
        // long swells rolling toward the camera
        float swell = 0.5 + 0.5 * sin(vW.z * 1.3 - uT * 1.5 + sin(vW.x * 0.35 + uT * 0.4) * 2.2);
        float glint = smoothstep(0.7, 1.0, n(vec2(vW.x * 5.0 + uT * 0.9, vW.z * 14.0 - uT * 1.6)) * (r + 0.35 * swell) + 0.16 * h(floor(vec2(vW.x * 9.0, vW.z * 30.0 + uT * 3.5))));
        float d = length(vW.xz - vec2(0.0, -22.0));
        vec3 col = vec3(0.02, 0.03, 0.09) + vec3(0.5, 0.55, 1.0) * swell * 0.06 + vec3(1.0, 0.7, 0.4) * glint * 0.7 * exp(-d * 0.03);
        float a = 0.5 + r * 0.16 + swell * 0.1 + glint * 0.25;
        gl_FragColor = vec4(col, min(a, 0.85));
      }`,
  }), [])
  useFrame(({ clock }) => { film.uniforms.uT.value = clock.elapsedTime })
  return (
    <>
      <primitive object={mirror} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={2}><planeGeometry args={[260, 200]} /><shaderMaterial args={[film]} /></mesh>
    </>
  )
}

/* soft haze that sits behind the wheel and picks out its outline, and a few drifting motes */
function Atmosphere() {
  const halo = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = exp(-d * d * 3.0) * 0.22; gl_FragColor = vec4(mix(vec3(1.0, .6, .45), vec3(.55, .5, 1.0), d) * a, a); }',
  }), [])
  const motes = useMemo(() => {
    let s = 4; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const N = COARSE ? 40 : 80, pos = [], ph = []
    for (let i = 0; i < N; i++) { pos.push((r() - 0.5) * 36, r() * 14, -8 - r() * 26); ph.push(r() * 6.28) }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('ph', new Float32BufferAttribute(ph, 1))
    return {
      g, m: {
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
        vertexShader: 'attribute float ph; uniform float uT; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y + uT * (0.18 + fract(ph) * 0.2), 14.0); p.x += sin(uT * 0.4 + ph) * 0.6; vA = (0.3 + 0.7 * abs(sin(uT * 0.8 + ph))) * smoothstep(0.0, 2.0, p.y) * (1.0 - smoothstep(10.0, 14.0, p.y)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (3.0 + 4.0 * fract(ph * 7.0)) * (24.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = (1. - smoothstep(.0, 1., d)) * vA; gl_FragColor = vec4(vec3(1.0, .8, .55) * a * 1.4, a * .8); }',
      },
    }
  }, [])
  useFrame(({ clock }) => { motes.m.uniforms.uT.value = clock.elapsedTime })
  return (
    <>
      <mesh position={[0, WHEEL_Y(), -26]} scale={34}><planeGeometry args={[1, 1]} /><shaderMaterial args={[halo]} toneMapped={false} /></mesh>
      <points geometry={motes.g}><shaderMaterial args={[motes.m]} toneMapped={false} /></points>
    </>
  )
}
const WHEEL_Y = () => S * (WHEEL.y - WATER_Y)


function EyeModel() {
  const gltf = useLoader(AvatarLoader, eyeUrl)
  const mat = useMemo(() => {
    let map = null
    gltf.scene.traverse((o) => { if (o.isMesh && !map) map = o.material.map })
    return nightMaterial(map)
  }, [gltf])
  useEffect(() => {
    gltf.scene.traverse((o) => { if (o.isMesh) { o.material = mat; o.frustumCulled = false } })
  }, [gltf, mat])
  useFrame(({ clock }) => { mat.userData.uT.value = clock.elapsedTime })
  // model +x (the river side) is turned toward the camera; the waterline sits at y 0
  return (
    <group position={[0, 0, EYE_FOCUS.z]} rotation={[0, TURN, 0]} scale={S}>
      <group position={[-WHEEL.x, -WATER_Y, -WHEEL.z]}>
        <primitive object={gltf.scene} />
        <WheelLights />
      </group>
    </group>
  )
}

function Rig() {
  const { scene } = useThree()
  useEffect(() => { scene.fog = new FogExp2('#232a5a', 0.016); return () => { scene.fog = null } }, [scene])
  useFrame(({ camera, clock, size }) => {
    const t = clock.elapsedTime, aspect = size.width / size.height
    const wy = WHEEL_Y()
    const dist = Math.max((2 * S * WHEEL_R) / (0.828 * 0.62), (2 * S * WHEEL_R) / (0.828 * aspect * 0.86)) * (aspect < 0.8 ? 1.6 : 1.32) * (1.04 - 0.07 * (0.5 + 0.5 * Math.sin(t * 0.09)))   // slow push-in and out
    const drift = Math.sin(t * 0.11)
    camera.position.set(drift * 1.6, 1.7 + Math.sin(t * 0.17) * 0.12, EYE_FOCUS.z + dist)
    const lift = aspect < 0.8 ? 0.17 : 0.06                           // on a phone the wheel rides high, above the title
    const visH = 2 * dist * Math.tan(0.3927)
    camera.lookAt(drift * -0.6, wy - lift * visH, EYE_FOCUS.z)
  })
  return null
}

export default function EyeNight() {
  return (
    <group>
      <IBL />
      <Sky /><Stars />
      <Moon position={[-20, 44, -80]} scale={22} />
      <hemisphereLight args={['#8d93e6', '#2a1d48', 1.5]} />
      <directionalLight position={[-6, 12, 6]} intensity={1.1} color="#aab4ff" />
      <pointLight position={[0, 3, -16]} intensity={90} distance={30} decay={2} color="#ffb072" />
      <Rig />
      <EyeModel />
      <River />
      <Atmosphere />
      <Balloons />
      <pointLight position={[0, WHEEL_Y(), -17]} intensity={55} distance={26} decay={2} color="#ffc98a" />
      <pointLight position={[-7, 4, -19]} intensity={30} distance={22} decay={2} color="#8f7cff" />
      <pointLight position={[7, 4, -19]} intensity={30} distance={22} decay={2} color="#ff7aa8" />
      <group position={[0, 0, -34]} scale={1.15}><City /></group>
    </group>
  )
}
