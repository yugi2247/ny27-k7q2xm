import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Object3D, Vector3, CatmullRomCurve3, TubeGeometry } from 'three'
import { Sky, Moon, City } from './LondonRain'
import { COARSE } from '../characters/SafeCanvas'

const glow = (c, i) => new Color(c).multiplyScalar(i)
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

export function Stars() {
  const g = useMemo(() => {
    const r = rnd(9), pos = [], ph = []
    for (let i = 0; i < 520; i++) {
      const v = new Vector3(r() * 2 - 1, r() * 0.9 + 0.08, r() * 2 - 1).normalize().multiplyScalar(80)
      pos.push(v.x, v.y, v.z); ph.push(r() * 6.28)
    }
    const geo = new BufferGeometry(); geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('ph', new Float32BufferAttribute(ph, 1)); return geo
  }, [])
  const mat = useMemo(() => ({
    uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'attribute float ph; uniform float uT; varying float vA; void main(){ vA = 0.45 + 0.55 * abs(sin(uT * 0.9 + ph)); gl_PointSize = 1.6 + 1.6 * fract(ph); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.0, .96, .88) * vA * 1.6, vA * (1. - smoothstep(.4, 1., d))); }',
  }), [])
  useFrame(({ clock }) => { mat.uniforms.uT.value = clock.elapsedTime })
  return <points geometry={g}><shaderMaterial args={[mat]} toneMapped={false} /></points>
}

/* a gopuram: the tiered temple gateway tower that says "Chennai" at a glance, with warm lamps on every tier */
function Gopuram({ x, z, s = 1 }) {
  const tiers = 7
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 1.2, 0]}><boxGeometry args={[7, 2.4, 3.2]} /><meshStandardMaterial color="#2a1d4a" roughness={0.9} /></mesh>
      <mesh position={[0, 1.2, 1.62]}><planeGeometry args={[1.5, 2]} /><meshBasicMaterial color={glow('#ffb35a', 2.4)} toneMapped={false} /></mesh>
      {Array.from({ length: tiers }, (_, i) => {
        const w = 5.6 - i * 0.68, h = 1.25 - i * 0.05, y = 2.4 + i * 1.2 + h / 2
        return (
          <group key={i} position={[0, y, 0]}>
            <mesh><boxGeometry args={[w, h, w * 0.5]} /><meshStandardMaterial color={i % 2 ? '#3a2766' : '#33235c'} roughness={0.85} /></mesh>
            <mesh position={[0, 0.08, w * 0.255]}><boxGeometry args={[w * 0.82, 0.12, 0.04]} /><meshBasicMaterial color={glow(i % 2 ? '#ff7aa8' : '#ffc27a', 2.2)} toneMapped={false} /></mesh>
            {[-1, -0.5, 0, 0.5, 1].map((k) => <mesh key={k} position={[k * w * 0.36, -0.12, w * 0.255]}><boxGeometry args={[0.14, 0.34, 0.04]} /><meshBasicMaterial color={glow('#ffd58a', 2.8)} toneMapped={false} /></mesh>)}
          </group>
        )
      })}
      <mesh position={[0, 2.4 + tiers * 1.2 + 0.5, 0]}><boxGeometry args={[3.2, 0.7, 1.4]} /><meshStandardMaterial color="#3a2766" /></mesh>
      {[-1.2, -0.4, 0.4, 1.2].map((k) => <mesh key={k} position={[k, 2.4 + tiers * 1.2 + 1.25, 0]}><sphereGeometry args={[0.2, 10, 8]} /><meshBasicMaterial color={glow('#ffcf7a', 3.5)} toneMapped={false} /></mesh>)}
    </group>
  )
}

function Deck() {
  const pool = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float a = exp(-((vUv.y - .72) * 4.5) * ((vUv.y - .72) * 4.5)) * smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x); gl_FragColor = vec4(vec3(1., .55, .5) * a * .55, a); }',
  }), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]}><planeGeometry args={[40, 24]} /><meshStandardMaterial color="#2c1b52" roughness={0.45} metalness={0.3} /></mesh>
      {/* parapet with a lit top edge, and railing posts */}
      <mesh position={[0, 0.55, -3.2]}><boxGeometry args={[40, 1.1, 0.4]} /><meshStandardMaterial color="#2a1d4a" roughness={0.8} /></mesh>
      <mesh position={[0, 1.12, -3.2]}><boxGeometry args={[40, 0.05, 0.45]} /><meshBasicMaterial color={glow('#ffb78a', 0.9)} toneMapped={false} /></mesh>
      {Array.from({ length: 23 }, (_, i) => <mesh key={i} position={[-11 + i, 1.5, -3.2]}><boxGeometry args={[0.1, 0.8, 0.1]} /><meshStandardMaterial color="#4a3a86" roughness={0.6} /></mesh>)}
      <mesh position={[0, 1.92, -3.2]}><boxGeometry args={[40, 0.07, 0.09]} /><meshStandardMaterial color="#5a4a9c" roughness={0.5} /></mesh>
    </group>
  )
}

// two swags of fairy lights, twinkling
function FairyLights() {
  const ref = useRef()
  const bulbs = useMemo(() => {
    const out = []
    const cols = ['#ff8fb4', '#ffd27a', '#8fd0ff', '#ffa86a', '#c9a0ff', '#fff2d0']
    ;[[-9, 9, 2.8, 1.5, -2.4], [-9, 9, 3.3, 2.1, -3.0]].forEach(([x0, x1, y0, sag, z], row) => {
      const n = 26
      for (let i = 0; i <= n; i++) {
        const t = i / n
        out.push({ p: [x0 + (x1 - x0) * t, y0 - Math.sin(Math.PI * t) * sag * (row ? 0.7 : 1), z], c: cols[(i + row * 2) % cols.length], ph: i * 1.7 + row })
      }
    })
    return out
  }, [])
  const wires = useMemo(() => [[-9, 9, 2.8, 1.5, -2.4], [-9, 9, 3.3, 2.1, -3.0]].map(([x0, x1, y0, sag, z], row) => {
    const pts = Array.from({ length: 30 }, (_, i) => { const t = i / 29; return new Vector3(x0 + (x1 - x0) * t, y0 - Math.sin(Math.PI * t) * sag * (row ? 0.7 : 1), z) })
    return new TubeGeometry(new CatmullRomCurve3(pts), 60, 0.012, 4, false)
  }), [])
  useEffect(() => {
    const o = new Object3D()
    bulbs.forEach((b, i) => { o.position.set(...b.p); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) })
    ref.current.instanceMatrix.needsUpdate = true
  }, [bulbs])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, c = new Color()
    bulbs.forEach((b, i) => { c.set(b.c).multiplyScalar(2.2 + 2.2 * Math.max(0, Math.sin(t * 1.6 + b.ph))); ref.current.setColorAt(i, c) })
    ref.current.instanceColor.needsUpdate = true
  })
  return (
    <group>
      {wires.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color="#120c24" /></mesh>)}
      <instancedMesh ref={ref} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[0.075, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

// paper lanterns drifting up and swaying, each with a soft glow
function Lanterns() {
  const body = useRef(), halo = useRef()
  const N = COARSE ? 12 : 18
  const L = useMemo(() => { const r = rnd(21); return Array.from({ length: N }, () => ({ x: (r() - 0.5) * 22, z: -4 - r() * 26, y0: r() * 12, sp: 0.18 + r() * 0.22, s: 0.35 + r() * 0.35, ph: r() * 6.28 })) }, [N])
  const haloMat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.); mv.xy += position.xy * 1.0 * length(vec3(instanceMatrix[0])); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = exp(-d * d * 4.5) * (1. - smoothstep(.85, 1., d)); gl_FragColor = vec4(vec3(1.0, .6, .25) * a * 1.5, a); }',
  }), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, o = new Object3D()
    L.forEach((l, i) => {
      o.position.set(l.x + Math.sin(t * 0.4 + l.ph) * 0.6, 1.5 + ((l.y0 + t * l.sp) % 13), l.z)
      o.scale.setScalar(l.s); o.updateMatrix(); body.current.setMatrixAt(i, o.matrix)
      o.scale.setScalar(l.s * 3.2); o.updateMatrix(); halo.current.setMatrixAt(i, o.matrix)
    })
    body.current.instanceMatrix.needsUpdate = true; halo.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={body} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[0.55, 0.36, 0.9, 10, 1, true]} />
        <meshBasicMaterial color={glow('#ff9a45', 2.6)} toneMapped={false} side={2} />
      </instancedMesh>
      <instancedMesh ref={halo} args={[undefined, undefined, N]} frustumCulled={false} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial args={[haloMat]} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

export default function RooftopNight() {
  useFrame(({ camera, clock }) => {
    camera.position.x = Math.sin(clock.elapsedTime * 0.13) * 0.18
    camera.position.y = 1.5 + Math.sin(clock.elapsedTime * 0.21) * 0.03
    camera.rotation.x = 0.27
  })
  return (
    <group>
      <Sky /><Stars />
      <Moon position={[8, 36, -70]} scale={26} />
      <hemisphereLight args={['#8a82e0', '#2a1648', 1.3]} />
      <directionalLight position={[4, 6, 6]} intensity={0.8} color="#ffd9b8" />
      <City />
      <Gopuram x={-7} z={-38} s={1.2} />
      <Gopuram x={26} z={-52} s={1.1} />
      <Deck />
      <FairyLights />
      <Lanterns />
    </group>
  )
}
