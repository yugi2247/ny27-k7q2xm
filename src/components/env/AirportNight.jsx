import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AdditiveBlending, Box3, CanvasTexture, Color, DoubleSide, Object3D, PlaneGeometry, Vector3 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { AvatarLoader } from '../../animations/AvatarLoader'
import { COARSE } from '../characters/SafeCanvas'
import { Sky, Moon, IBL } from './LondonRain'
import { usePack } from './Pack'
import planeUrl from '../../assets/models/plane.glb?url'

// Scales a loaded model so its longest horizontal side is `len`, centres it and sits it on y=0.
function fit(scene, len) {
  const b = new Box3().setFromObject(scene), s = new Vector3(); b.getSize(s)
  const k = len / Math.max(s.x, s.z), c = new Vector3(); b.getCenter(c)
  scene.scale.setScalar(k)
  scene.position.set(-c.x * k, -b.min.y * k, -c.z * k)
  return { k, size: s.multiplyScalar(k) }
}

const glow = (c, i) => new Color(c).multiplyScalar(i)

function Ground() {
  const mirror = useMemo(() => {
    const res = COARSE ? 384 : 768
    const r = new Reflector(new PlaneGeometry(180, 120), { textureWidth: res, textureHeight: res, clipBias: 0.003, color: 0x6a7090 })
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0, -34)
    return r
  }, [])
  const film = useMemo(() => ({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW;
      void main(){
        vec3 col = vec3(0.03, 0.035, 0.07);
        // warm floodlight pools on the apron and a faint centre-line
        for (int i = 0; i < 4; i++){ float x = -42.0 + float(i) * 28.0; float d = length(vW.xz - vec2(x, -36.0)); col += vec3(0.9, 0.62, 0.3) * exp(-d * d * 0.004) * 0.5; }
        gl_FragColor = vec4(col, 0.8);
      }`,
  }), [])
  return (
    <>
      <primitive object={mirror} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -34]}>
        <planeGeometry args={[180, 120]} />
        <shaderMaterial args={[film]} />
      </mesh>
    </>
  )
}

// a soft additive glow disc that always shows face-on (cheap bloom-friendly light source)
function Halo({ position, color = '#ffd9a0', size = 3, intensity = 2 }) {
  const mat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uC: { value: glow(color, intensity) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.); mv.xy += position.xy * ' + size.toFixed(2) + '; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = exp(-d * d * 5.0) * (1.0 - smoothstep(.85, 1., d)); gl_FragColor = vec4(uC * a, a); }',
  }), [color, size, intensity])
  return <mesh position={position} renderOrder={5}><planeGeometry args={[1, 1]} /><shaderMaterial args={[mat]} toneMapped={false} /></mesh>
}

function Floodlight({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 7, 0]}><cylinderGeometry args={[0.12, 0.18, 14, 6]} /><meshStandardMaterial color="#1a1f3c" /></mesh>
      <mesh position={[0, 14.2, 0.2]}><boxGeometry args={[2.2, 0.7, 0.5]} /><meshBasicMaterial color={glow('#fff0d0', 5)} toneMapped={false} /></mesh>
      <Halo position={[0, 14.2, 0.8]} size={9} intensity={1.5} />
    </group>
  )
}

/* ---------- aircraft ---------- */
// span axis is x in the model; nose points -z. Rotating y by +90deg makes the nose point -x, so the left wing is +z.
function Aircraft({ x, z, len = 26, move = 0, taxiFrom = 0, flip = false }) {
  const gltf = useLoader(AvatarLoader, planeUrl)
  const g = useRef(), strobe = useRef(), size = useRef(null)
  const { node, span, hgt } = useMemo(() => {
    const s = gltf.scene.clone(true)
    const { size: sz } = fit(s, len)
    const wrap = new Object3D(); wrap.add(s)
    return { node: wrap, span: sz.x, hgt: sz.y }
  }, [gltf, len])
  void size
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (move) g.current.position.x = x + ((((taxiFrom - t * move) % 140) + 140) % 140) - 70 - x
    strobe.current.scale.setScalar(Math.max(0.001, Math.pow(Math.max(0, Math.sin(t * 5 + x)), 18)))
  })
  const w = span / 2 * 0.93
  return (
    <group ref={g} position={[x, 0, z]} rotation={[0, flip ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <primitive object={node} />
      {/* red left, green right, white tail; strobes and a belly beacon */}
      <mesh position={[w, hgt * 0.38, -len * 0.12]}><sphereGeometry args={[0.28, 8, 6]} /><meshBasicMaterial color={glow('#ff2020', 7)} toneMapped={false} /></mesh>
      <Halo position={[w, hgt * 0.38, -len * 0.12]} color="#ff3030" size={2.6} intensity={1.4} />
      <mesh position={[-w, hgt * 0.38, -len * 0.12]}><sphereGeometry args={[0.28, 8, 6]} /><meshBasicMaterial color={glow('#20ff60', 7)} toneMapped={false} /></mesh>
      <Halo position={[-w, hgt * 0.38, -len * 0.12]} color="#30ff70" size={2.6} intensity={1.4} />
      <mesh position={[0, hgt * 0.95, -len * 0.46]}><sphereGeometry args={[0.22, 8, 6]} /><meshBasicMaterial color={glow('#ffffff', 5)} toneMapped={false} /></mesh>
      <group ref={strobe}>
        <mesh position={[w + 0.1, hgt * 0.38, -len * 0.12]}><sphereGeometry args={[0.35, 8, 6]} /><meshBasicMaterial color={glow('#ffffff', 14)} toneMapped={false} /></mesh>
        <Halo position={[-w - 0.1, hgt * 0.38, -len * 0.12]} color="#ffffff" size={5} intensity={3} />
        <Halo position={[w + 0.1, hgt * 0.38, -len * 0.12]} color="#ffffff" size={5} intensity={3} />
      </group>
      <Pool z={0} w={span * 1.1} d={len * 0.7} a={0.3} />
      <mesh position={[0, hgt * 0.18, -len * 0.47]}><sphereGeometry args={[0.2, 8, 6]} /><meshBasicMaterial color={glow('#fff4d8', 9)} toneMapped={false} /></mesh>
      <Halo position={[0, hgt * 0.18, -len * 0.48]} size={3.4} intensity={2.4} />
      <Strip from={[-len * 0.001, hgt * 0.52, -len * 0.36]} to={[-len * 0.001, hgt * 0.52, len * 0.22]} n={22} color="#ffe2b0" i={2.2} r={0.07} />
      <mesh position={[0, hgt * 0.02, len * 0.1]}><sphereGeometry args={[0.25, 8, 6]} /><meshBasicMaterial color={glow('#ff2a2a', 5)} toneMapped={false} /></mesh>
    </group>
  )
}

// a jet on final approach far away: a bright landing light sliding down the glide path
function Approach() {
  const g = useRef()
  useFrame(({ clock }) => {
    const p = (clock.elapsedTime / 26) % 1
    g.current.position.set(70 - p * 150, 34 - p * 31, -95)
  })
  return (
    <group ref={g}>
      <mesh><sphereGeometry args={[0.35, 8, 6]} /><meshBasicMaterial color={glow('#fff4d8', 12)} toneMapped={false} /></mesh>
      <Halo position={[0, 0, 0]} size={12} intensity={2.2} />
      <mesh position={[3.6, 0.1, 0]}><sphereGeometry args={[0.2, 6, 4]} /><meshBasicMaterial color={glow('#ff2020', 8)} toneMapped={false} /></mesh>
      <mesh position={[-3.6, 0.1, 0]}><sphereGeometry args={[0.2, 6, 4]} /><meshBasicMaterial color={glow('#20ff60', 8)} toneMapped={false} /></mesh>
    </group>
  )
}

// rows of blue taxiway and white runway lights, HDR so they bloom
function EdgeLights() {
  const ref = useRef()
  const pts = useMemo(() => {
    const a = []
    for (let i = 0; i < 64; i++) { a.push([-76 + i * 2.4, -66, '#4b8cff']); a.push([-76 + i * 2.4, -78, '#fff2d0']) }
    for (let i = 0; i < 40; i++) a.push([-48 + i * 2.4, -27.5, '#4b8cff'])
    return a
  }, [])
  useEffect(() => {
    const d = new Object3D()
    pts.forEach(([x, z, c], i) => { d.position.set(x, 0.12, z); d.updateMatrix(); ref.current.setMatrixAt(i, d.matrix); ref.current.setColorAt(i, new Color(c).multiplyScalar(6)) })
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor.needsUpdate = true
  }, [pts])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pts.length]} frustumCulled={false}>
      <sphereGeometry args={[0.16, 6, 4]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/* ---------- detailed lighting for each piece of the airport ---------- */
const bulb = (c, i = 6) => glow(c, i)

// a slowly sweeping beacon on top of the control tower
function Beacon({ y }) {
  const g = useRef()
  useFrame(({ clock }) => { g.current.rotation.y = clock.elapsedTime * 1.6 })
  return (
    <group position={[0, y, 0]}>
      <mesh><sphereGeometry args={[0.35, 8, 6]} /><meshBasicMaterial color={bulb('#fff4d8', 6)} toneMapped={false} /></mesh>
      <group ref={g}>
        <mesh position={[3.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[1.1, 7, 14, 1, true]} /><meshBasicMaterial color={bulb('#ffe6b0', 0.9)} transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} toneMapped={false} side={DoubleSide} /></mesh>
        <Halo position={[0.9, 0, 0]} size={4} intensity={2} />
      </group>
      <Halo position={[0, 0, 0]} size={5} intensity={1.6} />
    </group>
  )
}

// a light on the apron that flashes (beacons on vehicles)
function Strobe({ position, color = '#ffb020', rate = 4, phase = 0, size = 2.2 }) {
  const m = useRef()
  useFrame(({ clock }) => { const k = Math.pow(Math.max(0, Math.sin(clock.elapsedTime * rate + phase)), 6); m.current.scale.setScalar(0.25 + k) })
  return (
    <group ref={m} position={position}>
      <mesh><sphereGeometry args={[0.22, 8, 6]} /><meshBasicMaterial color={bulb(color, 7)} toneMapped={false} /></mesh>
      <Halo position={[0, 0, 0]} color={color} size={size} intensity={2.2} />
    </group>
  )
}

// headlights: two hot points, two glows and a wet-apron beam on the ground ahead
function Headlights({ x = 0, y = 0.6, z = 0, spread = 0.7, dir = 1, color = '#fff0d0', beam = 5 }) {
  return (
    <group position={[x, y, z]}>
      {[-1, 1].map((k) => <group key={k} position={[0, 0, k * spread]}>
        <mesh><sphereGeometry args={[0.18, 8, 6]} /><meshBasicMaterial color={bulb(color, 8)} toneMapped={false} /></mesh>
        <Halo position={[dir * 0.3, 0, 0]} color={color} size={2.2} intensity={2.4} />
      </group>)}
      <mesh position={[dir * beam / 2, -y + 0.05, 0]} rotation={[-Math.PI / 2, 0, dir > 0 ? 0 : Math.PI]}>
        <planeGeometry args={[beam, spread * 3.2]} /><meshBasicMaterial color={bulb(color, 0.7)} transparent opacity={0.28} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

// a strip of small LEDs along a line
function Strip({ from, to, n = 10, color = '#ffd9a0', r = 0.09, i = 5 }) {
  const pts = useMemo(() => Array.from({ length: n }, (_, k) => { const t = n === 1 ? 0 : k / (n - 1); return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t] }), [from, to, n])
  return <>{pts.map((p, k) => <mesh key={k} position={p}><sphereGeometry args={[r, 6, 4]} /><meshBasicMaterial color={bulb(color, i)} toneMapped={false} /></mesh>)}</>
}

// a pool of warm light on the apron under something
function Pool({ x = 0, z = 0, w = 8, d = 6, color = '#ffc27a', a = 0.35 }) {
  return <mesh position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial color={bulb(color, 1)} transparent opacity={a} blending={AdditiveBlending} depthWrite={false} toneMapped={false} alphaMap={POOL} /></mesh>
}
const POOL = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
})()

function Apron() {
  const pack = usePack()
  useFrame(({ clock }) => pack.night.forEach((m) => { m.userData.uT.value = clock.elapsedTime }))
  // each piece comes with its lights, set in the piece's own frame (so they turn with it); `extra` gets the scaled size
  const put = (name, scale, x, z, ry = 0, y = 0, extra) => {
    const p = pack.piece(name, scale)
    if (!p) return null
    return <group key={name + x + z} position={[x, y, z]} rotation={[0, ry, 0]}><primitive object={p.node} />{extra && extra(p.size)}</group>
  }
  return (
    <group>
      {/* terminal modules: a lit curtain of glass, a warm kerb-side glow, entrance light pools */}
      {put('07Modulo1', 0.5, -20, -74, Math.PI / 2, 0, (s) => <><Pool x={0} z={0} w={s.x * 1.2} d={s.z * 1.2} a={0.28} /><Strip from={[-s.x * 0.45, 0.4, s.z * 0.5]} to={[s.x * 0.45, 0.4, s.z * 0.5]} n={14} i={3.5} /><Strip from={[-s.x * 0.45, 0.4, -s.z * 0.5]} to={[s.x * 0.45, 0.4, -s.z * 0.5]} n={14} i={3.5} /></>)}
      {put('07Modulo2', 0.5, 16, -74, Math.PI / 2, 0, (s) => <><Pool x={0} z={0} w={s.x * 1.2} d={s.z * 1.2} a={0.28} /><Strip from={[-s.x * 0.45, 0.4, s.z * 0.5]} to={[s.x * 0.45, 0.4, s.z * 0.5]} n={14} i={3.5} /><Strip from={[-s.x * 0.45, 0.4, -s.z * 0.5]} to={[s.x * 0.45, 0.4, -s.z * 0.5]} n={14} i={3.5} /></>)}
      {/* control tower: lit cab, aviation-red mast lights, sweeping beacon */}
      {put('02ControlTower', 0.42, -50, -76, 0, 0, (s) => <><Beacon y={s.y + 0.5} /><Strobe position={[0, s.y * 0.97, 0]} color="#ff2a2a" rate={2} size={2.4} /><Halo position={[0, s.y * 0.8, 0]} size={s.x * 3.2} intensity={0.9} color="#ffcf8a" /><Pool w={s.x * 3} d={s.x * 3} a={0.3} /></>)}
      {/* hangar: bright open door, floodlit front */}
      {put('04Hangar', 0.5, 56, -70, 0, 0, (s) => <><Pool z={s.z * 0.8} w={s.x * 1.3} d={s.z * 1.3} a={0.34} /><Strip from={[-s.x * 0.38, s.y * 0.55, s.z * 0.5]} to={[s.x * 0.38, s.y * 0.55, s.z * 0.5]} n={9} color="#fff0d0" i={4} /><Halo position={[0, s.y * 0.4, s.z * 0.55]} size={s.x * 1.1} intensity={0.8} color="#ffd9a0" /></>)}
      {/* jet bridge tunnel: warm glow along it */}
      {put('06Tunnel', 0.5, -17, -50, 0, 0, (s) => <><Strip from={[-s.x * 0.45, s.y * 0.55, 0]} to={[s.x * 0.45, s.y * 0.55, 0]} n={10} color="#ffe2b0" i={3.5} /><Pool w={s.x * 1.1} d={s.z * 1.8} a={0.26} /></>)}
      {/* stairs: LED handrails and a light at the door */}
      {put('03AirplaneStairs', 0.55, 4, -30, Math.PI / 2, 0, (s) => <><Strip from={[-s.x * 0.45, s.y * 0.35, s.z * 0.45]} to={[s.x * 0.45, s.y * 0.95, s.z * 0.45]} n={8} color="#9fd0ff" i={4} r={0.07} /><Strip from={[-s.x * 0.45, s.y * 0.35, -s.z * 0.45]} to={[s.x * 0.45, s.y * 0.95, -s.z * 0.45]} n={8} color="#9fd0ff" i={4} r={0.07} /><Pool w={s.x * 1.6} d={s.z * 1.8} color="#9fc2ff" a={0.3} /></>)}
      {/* vehicles: head and tail lamps, beacons */}
      {put('20PassengerBus', 0.6, 22, -24, 0, 0, (s) => <><Headlights x={s.x * 0.5} y={s.y * 0.28} spread={s.z * 0.3} dir={1} beam={s.x * 1.1} /><Headlights x={-s.x * 0.5} y={s.y * 0.28} spread={s.z * 0.3} dir={-1} color="#ff2a2a" beam={s.x * 0.4} /><Strip from={[-s.x * 0.4, s.y * 0.55, s.z * 0.51]} to={[s.x * 0.4, s.y * 0.55, s.z * 0.51]} n={6} color="#ffe6b8" i={3} /><Strip from={[-s.x * 0.4, s.y * 0.55, -s.z * 0.51]} to={[s.x * 0.4, s.y * 0.55, -s.z * 0.51]} n={6} color="#ffe6b8" i={3} /></>)}
      {put('211BaggageTruck', 0.7, 14, -36, 0.3, 0, (s) => <><Headlights x={s.x * 0.5} y={s.y * 0.3} spread={s.z * 0.28} beam={s.x * 0.9} /><Strobe position={[0, s.y * 1.02, 0]} phase={0.4} /></>)}
      {put('212BaggageTruck', 0.7, 28, -40, -0.2, 0, (s) => <><Headlights x={s.x * 0.5} y={s.y * 0.3} spread={s.z * 0.28} beam={s.x * 0.9} /><Strobe position={[0, s.y * 1.02, 0]} phase={2} /></>)}
      {put('213BaggageTruck', 0.7, 34, -33, 0, 0, (s) => <><Headlights x={s.x * 0.5} y={s.y * 0.3} spread={s.z * 0.28} beam={s.x * 0.9} /><Strobe position={[0, s.y * 1.02, 0]} phase={4} /></>)}
      {put('19Firetruck', 0.9, -40, -34, 0.4, 0, (s) => <><Headlights x={s.x * 0.5} y={s.y * 0.3} spread={s.z * 0.28} beam={s.x * 0.9} /><Strobe position={[0, s.y * 1.02, s.z * 0.18]} color="#ff2a2a" rate={6} size={3} /><Strobe position={[0, s.y * 1.02, -s.z * 0.18]} color="#3a7bff" rate={6} phase={3.14} size={3} /></>)}
      {put('05Container', 0.8, 40, -30, 0.2, 0, (s) => <><Pool w={s.x * 1.6} d={s.z * 1.8} a={0.25} /><Strip from={[-s.x * 0.45, s.y * 0.98, s.z * 0.45]} to={[s.x * 0.45, s.y * 0.98, s.z * 0.45]} n={4} color="#ffd9a0" i={3} /></>)}
    </group>
  )
}

export default function AirportNight() {
  useFrame(({ camera, clock }) => {
    camera.position.x = Math.sin(clock.elapsedTime * 0.13) * 0.16
    camera.position.y = 1.2 + Math.sin(clock.elapsedTime * 0.21) * 0.03
  })
  return (
    <group>
      <IBL />
      <Sky /><Moon />
      <hemisphereLight args={['#7e8ad8', '#1b1236', 1.5]} />
      <directionalLight position={[-6, 8, 6]} intensity={1.0} color="#ffd9a8" />
      <Ground />
      <Apron />
      {[-42, -14, 14, 42].map((x) => <Floodlight key={x} x={x} z={-36} />)}
      <Aircraft x={-12} z={-27} len={24} />
      <Aircraft x={0} z={-53} len={18} move={2.2} taxiFrom={10} flip />
      <Approach />
      <EdgeLights />
    </group>
  )
}
