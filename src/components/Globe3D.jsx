import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { AdditiveBlending, BackSide, Box3, BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, Matrix4, Object3D, TubeGeometry, Vector3 } from 'three'
import { AvatarLoader } from '../animations/AvatarLoader'
import { COARSE } from './characters/SafeCanvas'
import planeUrl from '../assets/models/plane.glb?url'

const D = Math.PI / 180
const xyz = (lat, lon, r = 1) => new Vector3(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)).multiplyScalar(r)
const LONDON = [51.5, -0.13]
const CHENNAI = [13.08, 80.27]

// [lat, lon, weight]: the cities under (and around) the flight path
const CITIES = [[51.5, -0.13, 3], [48.86, 2.35, 3], [52.37, 4.9, 2], [52.52, 13.4, 2], [41.9, 12.5, 2], [40.4, -3.7, 2], [41, 28.97, 3], [55.75, 37.6, 3], [30.04, 31.24, 3],
  [24.7, 46.7, 2], [25.2, 55.27, 2], [25.28, 51.5, 1], [35.7, 51.4, 3], [33.3, 44.4, 2], [24.86, 67, 3], [19.07, 72.88, 4], [28.6, 77.2, 4], [17.4, 78.5, 3],
  [12.97, 77.6, 3], [13.08, 80.27, 4], [6.93, 79.86, 1], [22.57, 88.36, 4], [23.8, 90.4, 3], [41.3, 69.2, 2], [34.5, 69.2, 1], [31.5, 74.3, 3], [29.4, 48, 1],
  [23.6, 58.6, 1], [37.98, 23.7, 2], [44.4, 26.1, 2], [50.45, 30.5, 2], [52.2, 21, 2], [48.2, 16.4, 2], [21.5, 39.2, 2], [9, 38.7, 2], [38.7, -9.1, 1], [53.3, -6.3, 1],
  [50.1, 8.7, 3], [45.46, 9.19, 2], [53.5, -2.2, 2], [59.3, 18, 1], [60.2, 24.9, 1], [47.5, 19, 2], [44.8, 20.5, 1], [39.9, 32.8, 2], [38.4, 27.1, 1], [36.2, 37.1, 1],
  [33.9, 35.5, 1], [31.8, 35.2, 1], [32, 34.8, 1], [15.5, 32.5, 1], [30.0, 69, 0.5], [26.8, 80.9, 3], [25.6, 85.1, 3], [26.9, 75.8, 2], [23, 72.6, 3], [21.1, 79.1, 2],
  [18.5, 73.9, 3], [15.3, 75.1, 1], [11, 77, 2], [9.9, 76.3, 2], [8.5, 77, 1], [10.8, 78.7, 1], [9.9, 78.1, 1], [20.3, 85.8, 1], [17.7, 83.2, 1], [22.3, 114.2, 3], [1.35, 103.8, 2], [13.7, 100.5, 2]]

function rand(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

function Earth({ progress }) {
  const group = useRef()
  const planeRef = useRef()
  const gltf = useLoader(AvatarLoader, planeUrl)
  const plane = useMemo(() => {
    const s = gltf.scene.clone(true)
    const b = new Box3().setFromObject(s), sz = new Vector3(), c = new Vector3()
    b.getSize(sz); b.getCenter(c)
    const k = 0.2 / Math.max(sz.x, sz.z)
    s.scale.setScalar(k); s.position.set(-c.x * k, -c.y * k, -c.z * k)
    const wrap = new Object3D(); wrap.add(s)
    return wrap
  }, [gltf])

  const { curve, tube } = useMemo(() => {
    const A = xyz(...LONDON), B = xyz(...CHENNAI)
    const om = A.angleTo(B)
    const pts = Array.from({ length: 121 }, (_, i) => {
      const t = i / 120, a = Math.sin((1 - t) * om) / Math.sin(om), b = Math.sin(t * om) / Math.sin(om)
      return A.clone().multiplyScalar(a).add(B.clone().multiplyScalar(b)).multiplyScalar(1.012 + 0.045 * Math.sin(Math.PI * t))
    })
    const cv = new CatmullRomCurve3(pts)
    return { curve: cv, tube: new TubeGeometry(cv, 240, 0.006, 6, false) }
  }, [])

  const lights = useMemo(() => {
    const r = rand(11), pos = [], size = [], col = []
    for (const [la, lo, w] of CITIES) {
      const n = Math.round(10 + w * 14)
      for (let i = 0; i < n; i++) {
        const spread = (0.6 + w * 0.5) * (r() ** 1.6)
        const a = r() * 6.283
        const p = xyz(la + Math.sin(a) * spread, lo + Math.cos(a) * spread / Math.max(0.3, Math.cos(la * D)), 1.002)
        pos.push(p.x, p.y, p.z)
        size.push(0.6 + r() * 1.1 * (0.5 + w / 4))
        const warm = r()
        col.push(1, 0.72 + warm * 0.2, 0.38 + warm * 0.3)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('size', new Float32BufferAttribute(size, 1))
    g.setAttribute('color', new Float32BufferAttribute(col, 3))
    return g
  }, [])
  const lightMat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float size; attribute vec3 color; varying vec3 vC; varying float vVis;
      void main(){
        vC = color;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vVis = smoothstep(0.0, 0.25, dot(normalize(w.xyz), normalize(cameraPosition - w.xyz)) * 0.9 + 0.1);
        vec4 mv = viewMatrix * w;
        gl_PointSize = size * ${COARSE ? '2.6' : '3.6'} * (5.6 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vVis;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 3.5) * (1. - smoothstep(.9, 1., d)); gl_FragColor = vec4(vC * a * 1.5 * vVis, a * vVis); }`,
  }), [])

  const body = useMemo(() => ({
    uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vL = position; vV = normalize(cameraPosition - (modelMatrix * vec4(position,1.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uT; varying vec3 vN; varying vec3 vL; varying vec3 vV;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        vec3 p = normalize(vL);
        float l = dot(vN, normalize(vec3(-0.5, 0.35, 0.8)));
        vec3 ocean = mix(vec3(0.006, 0.014, 0.05), vec3(0.02, 0.045, 0.13), smoothstep(-0.2, 0.9, l));
        // slow, soft cloud banks drifting over the surface, lit a little by the moon-like key
        float c = n3(p * 5.0 + vec3(uT * 0.02, 0., 0.)) * 0.6 + n3(p * 11.0 - vec3(0., uT * 0.03, 0.)) * 0.4;
        c = smoothstep(0.6, 0.9, c) * 0.6;
        vec3 col = ocean + c * vec3(0.10, 0.13, 0.22) * (0.35 + max(l, 0.0));
        float fres = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 3.0);
        col += vec3(0.2, 0.4, 1.0) * fres * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }), [])
  const atmos = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: BackSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - (modelMatrix * vec4(position,1.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(dot(-normalize(vN), normalize(vV)), 0.0), 2.2); gl_FragColor = vec4(vec3(0.25, 0.5, 1.0) * f * 1.5, f); }',
  }), [])

  const grat = useMemo(() => {
    const pts = []
    for (let lat = -75; lat <= 75; lat += 15) for (let i = 0; i < 72; i++) { const a = xyz(lat, i * 5, 1.001), b = xyz(lat, (i + 1) * 5, 1.001); pts.push(a.x, a.y, a.z, b.x, b.y, b.z) }
    for (let lon = -180; lon < 180; lon += 15) for (let i = 0; i < 34; i++) { const a = xyz(-85 + i * 5, lon, 1.001), b = xyz(-85 + (i + 1) * 5, lon, 1.001); pts.push(a.x, a.y, a.z, b.x, b.y, b.z) }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3)); return g
  }, [])

  const stars = useMemo(() => {
    const r = rand(5), pos = []
    for (let i = 0; i < 500; i++) { const v = new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(30 + r() * 10); pos.push(v.x, v.y, v.z) }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); return g
  }, [])

  const tmp = useMemo(() => ({ m: new Matrix4(), p: new Vector3(), t: new Vector3(), x: new Vector3(), y: new Vector3(), z: new Vector3() }), [])
  useFrame(({ clock }) => {
    const p = Math.min(1, Math.max(0, progress.current))
    body.uniforms.uT.value = clock.elapsedTime
    curve.getPoint(p, tmp.p)
    curve.getPoint(Math.min(1, p + 0.01), tmp.t); tmp.t.sub(tmp.p).normalize()
    // spin the globe so the plane stays in front of the camera, north up
    tmp.z.copy(tmp.p).normalize()
    tmp.x.set(0, 1, 0).cross(tmp.z).normalize()
    tmp.y.crossVectors(tmp.z, tmp.x)
    tmp.m.makeBasis(tmp.x, tmp.y, tmp.z).transpose()
    group.current.quaternion.setFromRotationMatrix(tmp.m)
    // the plane rides the arc, nose along the path, belly toward the globe
    const up = tmp.p.clone().normalize()
    const side = new Vector3().crossVectors(tmp.t, up).normalize()
    const m2 = new Matrix4().makeBasis(side, up, tmp.t.clone().negate()) // model nose is -z... flipped below
    planeRef.current.position.copy(tmp.p)
    planeRef.current.quaternion.setFromRotationMatrix(m2)
    tube.setDrawRange(0, Math.max(0, Math.round(p * 240)) * 36)
  })

  return (
    <group>
      <hemisphereLight args={['#bcd0ff', '#1a1a40', 1.6]} />
      <directionalLight position={[-3, 2, 4]} intensity={2.2} color="#ffe2bd" />
      <points geometry={stars}><pointsMaterial color="#cfd8ff" size={0.09} sizeAttenuation transparent opacity={0.8} /></points>
      <group ref={group}>
        <mesh><sphereGeometry args={[1, 64, 48]} /><shaderMaterial args={[body]} /></mesh>
        <lineSegments geometry={grat}><lineBasicMaterial color="#6f9bff" transparent opacity={0.12} /></lineSegments>
        <points geometry={lights}><shaderMaterial args={[lightMat]} toneMapped={false} /></points>
        <mesh geometry={tube}><meshBasicMaterial color={new Color('#ffcf7a').multiplyScalar(2.4)} toneMapped={false} /></mesh>
        <mesh position={xyz(...LONDON, 1.01)}><sphereGeometry args={[0.018, 10, 8]} /><meshBasicMaterial color={new Color('#ffe3b0').multiplyScalar(5)} toneMapped={false} /></mesh>
        <mesh position={xyz(...CHENNAI, 1.01)}><sphereGeometry args={[0.022, 10, 8]} /><meshBasicMaterial color={new Color('#ff8fb4').multiplyScalar(6)} toneMapped={false} /></mesh>
        <group ref={planeRef}><primitive object={plane} rotation={[0, Math.PI, 0]} /></group>
      </group>
      <mesh scale={1.22}><sphereGeometry args={[1, 48, 32]} /><shaderMaterial args={[atmos]} toneMapped={false} /></mesh>
    </group>
  )
}

export default function Globe3D({ progress }) {
  return (
    <Canvas
      dpr={COARSE ? [1, 1.5] : [1, 2]}
      camera={{ fov: 30, position: [0, 0, 5.6], near: 0.1, far: 100 }}
      gl={{ antialias: !COARSE, alpha: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#02030c']} />
      <Suspense fallback={null}>
        <Earth progress={progress} />
      </Suspense>
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.3} mipmapBlur radius={0.7} />
        <Vignette eskil={false} offset={0.3} darkness={0.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}
