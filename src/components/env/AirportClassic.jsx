import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AdditiveBlending, Box3, CanvasTexture, Color, DoubleSide, Object3D, PlaneGeometry, Vector3 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { AvatarLoader } from '../../animations/AvatarLoader'
import { COARSE } from '../characters/SafeCanvas'
import { Sky, Moon, IBL } from './LondonRain'
import { Stars } from './RooftopNight'
import planeUrl from '../../assets/models/plane.glb?url'
import voyagerUrl from '../../assets/models/voyager.glb?url'
import jetUrl from '../../assets/models/jet.glb?url'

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

/* ---------- terminal, tower, jet bridge, floodlights: drawn in code ---------- */
function Terminal() {
  const glass = useMemo(() => ({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 g = vec2(vUv.x * 58.0, vUv.y * 3.0);
        vec2 f = fract(g), id = floor(g);
        float mull = step(f.x, 0.07) + step(0.96, f.y);
        float lit = 0.75 + 0.5 * h(id);
        vec3 c = mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.85, 1.0), step(0.78, h(id + 4.0))) * lit * 1.6;
        gl_FragColor = vec4(mull > 0.5 ? vec3(0.02, 0.03, 0.06) : c, 1.0);
      }`,
  }), [])
  return (
    <group position={[0, 0, -46]}>
      <mesh position={[0, 3.2, 0]}><boxGeometry args={[70, 6.4, 9]} /><meshStandardMaterial color="#232a4a" roughness={0.6} metalness={0.3} /></mesh>
      <mesh position={[0, 3.3, 4.55]}><planeGeometry args={[68, 4.6]} /><shaderMaterial args={[glass]} toneMapped={false} /></mesh>
      <mesh position={[0, 6.7, 1.2]}><boxGeometry args={[72, 0.5, 13]} /><meshStandardMaterial color="#3a4268" roughness={0.5} metalness={0.4} /></mesh>
      {/* tower */}
      <group position={[-26, 0, -2]}>
        <mesh position={[0, 8, 0]}><cylinderGeometry args={[1.1, 1.5, 16, 12]} /><meshStandardMaterial color="#2b3254" roughness={0.6} /></mesh>
        <mesh position={[0, 17, 0]}><cylinderGeometry args={[2.6, 1.9, 2.6, 14]} /><meshBasicMaterial color={glow('#ffc27a', 2.2)} toneMapped={false} /></mesh>
        <mesh position={[0, 18.7, 0]}><cylinderGeometry args={[2.9, 2.9, 0.35, 14]} /><meshStandardMaterial color="#1b2040" /></mesh>
        <Beacon y={20} />
      </group>
    </group>
  )
}

function Beacon({ y }) {
  const m = useRef()
  useFrame(({ clock }) => { m.current.scale.setScalar(0.4 + 0.6 * Math.max(0, Math.sin(clock.elapsedTime * 2.4))) })
  return <mesh ref={m} position={[0, y, 0]}><sphereGeometry args={[0.45, 8, 6]} /><meshBasicMaterial color={glow('#ff2a2a', 6)} toneMapped={false} /></mesh>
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

function JetBridge({ x }) {
  return (
    <group position={[x, 0, -39]}>
      <mesh position={[0, 3.4, 0]}><boxGeometry args={[2.2, 2.4, 14]} /><meshStandardMaterial color="#4a5278" roughness={0.5} metalness={0.3} /></mesh>
      <mesh position={[0, 3.45, 0.3]}><boxGeometry args={[2.25, 0.5, 8]} /><meshBasicMaterial color={glow('#ffd9a0', 1.8)} toneMapped={false} /></mesh>
      <mesh position={[0, 1.2, 6.2]}><cylinderGeometry args={[0.25, 0.25, 2.4, 8]} /><meshStandardMaterial color="#222845" /></mesh>
    </group>
  )
}

/* ---------- aircraft ---------- */
// Every aircraft model is measured once (nose, tail, wing tips, fin, fuselage radius) so the same full set of lights can be fitted to any of them:
// port (red) / starboard (green) tip lights, flashing white wing strobes, a flashing red belly beacon, a white tail light, a lit row of cabin windows on both sides,
// a landing light with its beam, and a pool of warm apron light underneath.
const POOLTEX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
})()
const V = new Vector3()
function measure(wrap, len, nose) {
  wrap.updateMatrixWorld(true)
  const pts = []
  wrap.traverse((o) => {
    if (!o.isMesh) return
    const pa = o.geometry.attributes.position
    for (let i = 0; i < pa.count; i += 3) { V.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push(V.x, V.y, V.z) }
  })
  let xmin = 1e9, xmax = -1e9, ymax = -1e9, zmin = 1e9, zmax = -1e9, iL = 0, iR = 0, iF = 0
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2]
    if (x < xmin) { xmin = x; iL = i } if (x > xmax) { xmax = x; iR = i } if (y > ymax) { ymax = y; iF = i }
    if (z < zmin) zmin = z; if (z > zmax) zmax = z
  }
  const at = (i) => new Vector3(pts[i], pts[i + 1], pts[i + 2])
  const zNose = nose > 0 ? zmax : zmin, zTail = nose > 0 ? zmin : zmax
  // the fuselage cross-section a little behind the middle: its vertical extent gives the centre line and the radius
  const zm = (zNose + zTail) / 2 + nose * len * 0.05
  let y0 = 1e9, y1 = -1e9
  for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 2] - zm) < len * 0.03 && Math.abs(pts[i]) < len * 0.085) { y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]) }
  if (y1 < y0) { y0 = 0; y1 = len * 0.12 }
  return { tipL: at(iL), tipR: at(iR), fin: at(iF), zNose, zTail, yc: (y0 + y1) / 2, r: Math.max((y1 - y0) / 2, len * 0.04), span: xmax - xmin, ymax }
}

function Aircraft({ x, z, len = 26, move = 0, taxiFrom = 0, flip = false, url = planeUrl, nose = 1 , tone = 1}) {
  const gltf = useLoader(AvatarLoader, url)
  const g = useRef(), strobe = useRef(), beacon = useRef()
  const win = useRef()
  const { node, m } = useMemo(() => {
    const s = gltf.scene.clone(true)
    fit(s, len)
    s.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.envMapIntensity = 1.1; if (tone !== 1 && o.material.color) o.material.color.multiplyScalar(tone) } })
    const wrap = new Object3D(); wrap.add(s)
    return { node: wrap, m: measure(wrap, len, nose) }
  }, [gltf, len, nose])
  const windows = useMemo(() => {
    const list = [], n = Math.round(len * 1.6), z0 = m.zNose - nose * len * 0.14, z1 = m.zNose - nose * len * 0.8
    const dy = m.r * 0.22, hx = Math.sqrt(Math.max(m.r * m.r - dy * dy, 0)) * 1.015
    for (let i = 0; i < n; i++) {
      if ((i * 7919) % 13 === 0) continue
      const zz = z0 + (z1 - z0) * (i / (n - 1))
      list.push([hx, m.yc + dy, zz], [-hx, m.yc + dy, zz])
    }
    return list
  }, [m, len, nose])
  useEffect(() => {
    const d = new Object3D(), c = new Color()
    windows.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); win.current.setMatrixAt(i, d.matrix); c.set(i % 5 === 0 ? '#bfe0ff' : '#ffd9a0').multiplyScalar(2.4); win.current.setColorAt(i, c) })
    win.current.instanceMatrix.needsUpdate = true; win.current.instanceColor.needsUpdate = true
  }, [windows])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (move) g.current.position.x = ((((taxiFrom - t * move) % 140) + 140) % 140) - 70
    strobe.current.scale.setScalar(Math.max(0.001, Math.pow(Math.max(0, Math.sin(t * 5 + x)), 18)))
    beacon.current.scale.setScalar(Math.max(0.001, Math.pow(Math.max(0, Math.sin(t * 2.6 + x * 0.3)), 6)))
  })
  const right = nose > 0 ? m.tipL : m.tipR, left = nose > 0 ? m.tipR : m.tipL   // facing forward with the nose on +z, starboard is -x
  const lamp = [0, m.yc - m.r * 0.55, m.zNose]
  const lr = len / 20
  return (
    <group ref={g} position={[x, 0, z]} rotation={[0, flip ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <primitive object={node} />
      <instancedMesh ref={win} args={[undefined, undefined, windows.length]} frustumCulled={false}><sphereGeometry args={[Math.max(len * 0.0034, 0.05), 6, 4]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>
      {/* navigation lights: red on the port tip, green on the starboard tip, white on the fin */}
      <mesh position={left}><sphereGeometry args={[0.24 * lr, 8, 6]} /><meshBasicMaterial color={glow('#ff2020', 7)} toneMapped={false} /></mesh>
      <Halo position={left.toArray()} color="#ff3030" size={2.6 * lr} intensity={1.5} />
      <mesh position={right}><sphereGeometry args={[0.24 * lr, 8, 6]} /><meshBasicMaterial color={glow('#20ff60', 7)} toneMapped={false} /></mesh>
      <Halo position={right.toArray()} color="#30ff70" size={2.6 * lr} intensity={1.5} />
      <mesh position={m.fin}><sphereGeometry args={[0.2 * lr, 8, 6]} /><meshBasicMaterial color={glow('#ffffff', 6)} toneMapped={false} /></mesh>
      <Halo position={m.fin.toArray()} color="#fff4e0" size={2 * lr} intensity={1.2} />
      {/* white wing-tip strobes */}
      <group ref={strobe}>
        {[left, right].map((p, i) => <group key={i} position={p}><mesh><sphereGeometry args={[0.32 * lr, 8, 6]} /><meshBasicMaterial color={glow('#ffffff', 14)} toneMapped={false} /></mesh><Halo position={[0, 0, 0]} color="#ffffff" size={5 * lr} intensity={3} /></group>)}
      </group>
      {/* red anti-collision beacon under the belly */}
      <group ref={beacon} position={[0, m.yc - m.r * 0.95, (m.zNose + m.zTail) / 2]}>
        <mesh><sphereGeometry args={[0.24 * lr, 8, 6]} /><meshBasicMaterial color={glow('#ff2a2a', 8)} toneMapped={false} /></mesh>
        <Halo position={[0, 0, 0]} color="#ff3030" size={3.2 * lr} intensity={2} />
      </group>
      {/* landing light and its beam */}
      <mesh position={lamp}><sphereGeometry args={[0.2 * lr, 8, 6]} /><meshBasicMaterial color={glow('#fff4d8', 12)} toneMapped={false} /></mesh>
      <Halo position={lamp} color="#fff0d0" size={3.4 * lr} intensity={2.4} />
      <mesh position={[0, m.yc - m.r * 0.7, m.zNose + nose * len * 0.23]} rotation={[-nose * Math.PI / 2, 0, 0]}>
        <coneGeometry args={[len * 0.15, len * 0.46, 16, 1, true]} /><meshBasicMaterial color={glow('#ffe9c0', 0.9)} transparent opacity={0.14} blending={AdditiveBlending} depthWrite={false} toneMapped={false} side={DoubleSide} />
      </mesh>
      {/* warm apron light pooled under the aircraft */}
      <mesh position={[0, 0.06, (m.zNose + m.zTail) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[m.span * 1.3, len * 0.95]} /><meshBasicMaterial color={glow('#ffc27a', 1)} alphaMap={POOLTEX} transparent opacity={0.3} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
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

export default function AirportClassic() {
  useFrame(({ camera, clock }) => {
    camera.position.x = Math.sin(clock.elapsedTime * 0.13) * 0.16
    camera.position.y = 1.2 + Math.sin(clock.elapsedTime * 0.21) * 0.03
  })
  return (
    <group>
      <IBL />
      <Sky /><Stars /><Moon />
      <hemisphereLight args={['#7e8ad8', '#1b1236', 1.5]} />
      <directionalLight position={[-6, 8, 6]} intensity={1.0} color="#ffd9a8" />
      <Ground />
      <Terminal />
      {[-12, 14].map((x) => <JetBridge key={x} x={x} />)}
      {[-42, -14, 14, 42].map((x) => <Floodlight key={x} x={x} z={-36} />)}
      {/* Air India A320 parked on the left, the Union Jack private jet on the right facing the other way; an airliner and a jet taxi past behind them */}
      <Aircraft x={-12} z={-27} len={24} />
      <Aircraft x={22} z={-34} len={20} url={voyagerUrl} flip />
      <Aircraft x={-25} z={-20} len={12} url={jetUrl} tone={0.8} />
      <Aircraft x={27} z={-22} len={12} url={voyagerUrl} flip tone={0.85} />
      <Aircraft x={10} z={-24} len={9} url={jetUrl} flip tone={0.8} />
      <Aircraft x={0} z={-41} len={17} url={jetUrl} move={1.1} taxiFrom={30} flip tone={0.6} />
      <Aircraft x={0} z={-70} len={20} move={2.2} taxiFrom={10} flip />
      <Aircraft x={0} z={-78} len={18} url={voyagerUrl} move={-1.5} taxiFrom={90} />
      <Approach />
      <EdgeLights />
    </group>
  )
}
