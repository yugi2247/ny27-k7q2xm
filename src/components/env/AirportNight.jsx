import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AdditiveBlending, Box3, Color, DoubleSide, Object3D, PlaneGeometry, Vector3 } from 'three'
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

function Apron() {
  const pack = usePack()
  const put = (name, scale, x, z, ry = 0, y = 0) => {
    const p = pack.piece(name, scale)
    if (!p) return null
    return <group key={name + x + z} position={[x, y, z]} rotation={[0, ry, 0]}><primitive object={p.node} /></group>
  }
  return (
    <group>
      {put('07Modulo1', 0.5, -20, -74, Math.PI / 2)}
      {put('07Modulo2', 0.5, 16, -74, Math.PI / 2)}
      {put('02ControlTower', 0.42, -50, -76)}
      {put('04Hangar', 0.5, 56, -70)}
      {put('06Tunnel', 0.5, -17, -50)}
      {put('03AirplaneStairs', 0.55, 4, -30, Math.PI / 2)}
      {put('20PassengerBus', 0.6, 22, -24)}
      {put('211BaggageTruck', 0.7, 14, -36, 0.3)}
      {put('212BaggageTruck', 0.7, 28, -40, -0.2)}
      {put('213BaggageTruck', 0.7, 34, -33)}
      {put('19Firetruck', 0.9, -40, -34, 0.4)}
      {put('05Container', 0.8, 40, -30, 0.2)}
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
