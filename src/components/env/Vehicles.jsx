import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, ExtrudeGeometry, Shape, ShaderMaterial } from 'three'

// Procedurally built, rounded, glossy vehicles: bevelled bodies with clear-coat paint, glazed windows with lit interiors
// and passengers, spinning wheels with hubs, real lamps with beams on the wet road, and a soft contact shadow.

function rounded(w, h, r) {
  const s = new Shape(), x0 = -w / 2
  s.moveTo(x0 + r, 0); s.lineTo(x0 + w - r, 0); s.quadraticCurveTo(x0 + w, 0, x0 + w, r)
  s.lineTo(x0 + w, h - r); s.quadraticCurveTo(x0 + w, h, x0 + w - r, h)
  s.lineTo(x0 + r, h); s.quadraticCurveTo(x0, h, x0, h - r); s.lineTo(x0, r); s.quadraticCurveTo(x0, 0, x0 + r, 0)
  return s
}
function body(shape, depth, bevel) {
  const g = new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}

const GLASS = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    varying vec2 vUv; uniform float uSeed;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      float cols = 9.0;
      vec2 g = vec2(vUv.x * cols, vUv.y);
      vec2 id = floor(g), f = fract(g);
      float frameX = step(0.045, f.x) * step(f.x, 0.955);
      float frameY = step(0.08, f.y) * step(f.y, 0.92);
      float pane = frameX * frameY;
      // warm cabin light, brightest at the ceiling
      vec3 cabin = mix(vec3(0.32, 0.2, 0.09), vec3(0.8, 0.55, 0.28), f.y);
      // a passenger in some windows: head and shoulders in silhouette
      float occ = step(0.58, h(id + uSeed));
      vec2 q = f - vec2(0.5 + (h(id + 4.0 + uSeed) - 0.5) * 0.2, 0.0);
      float head = 1.0 - smoothstep(0.1, 0.13, length((q - vec2(0.0, 0.5)) * vec2(1.0, 1.3)));
      float shoulders = 1.0 - smoothstep(0.26, 0.3, length((q - vec2(0.0, 0.14)) * vec2(1.0, 1.6)));
      float person = occ * max(head, shoulders);
      vec3 c = mix(cabin, vec3(0.05, 0.035, 0.04), person);
      // faint streak of reflected city light across the glass
      c += vec3(0.25, 0.3, 0.5) * smoothstep(0.0, 1.0, f.y) * 0.18 * (0.5 + 0.5 * sin(vUv.x * 7.0 + f.y * 3.0));
      c = mix(vec3(0.015, 0.015, 0.03), c, pane);
      gl_FragColor = vec4(c, 1.0);
    }`,
}
const glassMat = (seed) => new ShaderMaterial({ ...GLASS, uniforms: { uSeed: { value: seed } } })

export function Beam({ x, y, z, len = 6, wid = 3 }) {
  const mat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float a = pow(max(1.0 - vUv.x, 0.0), 1.6) * (1.0 - abs(vUv.y - .5) * 2.0); a = max(a, 0.0); gl_FragColor = vec4(vec3(1.0, .92, .72) * a * .5, a * .5); }',
  }), [])
  // a beam of light lying on the wet road in front of the lamp
  return (
    <mesh position={[x + len / 2, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
      <planeGeometry args={[len, wid]} />
      <shaderMaterial args={[mat]} />
    </mesh>
  )
}
export function Shadow({ w, d }) {
  const mat = useMemo(() => ({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length((vUv - .5) * 2.); gl_FragColor = vec4(0., 0., 0.02, (1.0 - smoothstep(.45, 1.0, d)) * .75); }',
  }), [])
  return (
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <planeGeometry args={[w, d]} />
      <shaderMaterial args={[mat]} />
    </mesh>
  )
}
function Wheel({ x, z, r, spin }) {
  const ref = useRef()
  useFrame((_, dt) => { ref.current.rotation.z -= spin.current * dt / r })
  return (
    <group position={[x, r, z]}>
      <group ref={ref}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, r * 0.62, 24]} /><meshStandardMaterial color="#08080d" roughness={0.85} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, Math.sign(z) * r * 0.32]}><cylinderGeometry args={[r * 0.6, r * 0.6, r * 0.04, 20]} /><meshStandardMaterial color="#9aa0b4" roughness={0.3} metalness={0.9} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0, Math.sign(z) * r * 0.34]} rotation={[0, 0, (i / 5) * Math.PI * 2]}><boxGeometry args={[r * 0.09, r * 1.1, r * 0.03]} /><meshStandardMaterial color="#2a2c3a" roughness={0.4} metalness={0.8} /></mesh>
        ))}
      </group>
    </group>
  )
}

export function Bus({ lane, dir, speed, offset, span = 56 }) {
  const g = useRef(), spin = useRef(speed)
  const shell = useMemo(() => body(rounded(10, 4.1, 0.35), 2.5, 0.12), [])
  const g1 = useMemo(() => glassMat(1), []), g2 = useMemo(() => glassMat(5), [])
  useFrame(({ clock }) => {
    const p = ((clock.elapsedTime * speed + offset) % span + span) % span
    g.current.position.x = dir * (p - span / 2)
  })
  const sides = [1, -1]
  return (
    <group ref={g} position={[0, 0, lane]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]} scale={0.62}>
      <Shadow w={11.5} d={3.6} />
      <mesh geometry={shell} position={[0, 0.45, 0]}><meshPhysicalMaterial color="#b3112b" roughness={0.3} metalness={0.15} clearcoat={1} clearcoatRoughness={0.12} /></mesh>
      {/* dark skirt, roof and cream band between the decks */}
      <mesh position={[0, 0.62, 0]}><boxGeometry args={[10.1, 0.42, 2.58]} /><meshStandardMaterial color="#101018" roughness={0.7} /></mesh>
      <mesh position={[0, 4.6, 0]}><boxGeometry args={[9.3, 0.12, 2.1]} /><meshStandardMaterial color="#6d6f80" roughness={0.6} metalness={0.4} /></mesh>
      <mesh position={[0, 2.72, 0]}><boxGeometry args={[10.04, 0.1, 2.52]} /><meshStandardMaterial color="#e8dcc8" roughness={0.5} /></mesh>
      {/* glazed windows, both decks, both sides, lit cabins with passengers */}
      {sides.map((s) => [[1.95, 0.85], [3.4, 0.95]].map(([y, hgt], i) => (
        <mesh key={`${s}${i}`} position={[0.2, y, s * 1.285]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[8.6, hgt]} /><primitive object={i ? g2 : g1} attach="material" /></mesh>
      )))}
      {/* lit advert panel under the lower windows */}
      {sides.map((s) => <mesh key={s} position={[0.4, 1.18, s * 1.285]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[5.2, 0.7]} /><meshBasicMaterial color={s > 0 ? [0.06, 0.14, 0.32] : [0.34, 0.22, 0.07]} toneMapped={false} /></mesh>)}
      {/* front: windscreens, destination blind, headlamps, bumper */}
      <mesh position={[5.12, 3.4, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2.1, 0.95]} /><meshPhysicalMaterial color="#0d1020" roughness={0.05} metalness={0.9} clearcoat={1} /></mesh>
      <mesh position={[5.12, 1.95, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2.1, 0.9]} /><meshPhysicalMaterial color="#12162a" roughness={0.05} metalness={0.9} clearcoat={1} /></mesh>
      <mesh position={[5.13, 2.45, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.2, 0.26]} /><meshBasicMaterial color={[3.4, 1.7, 0.3]} toneMapped={false} /></mesh>
      {[0.8, -0.8].map((z) => <mesh key={z} position={[5.14, 0.95, z]}><sphereGeometry args={[0.2, 16, 12]} /><meshBasicMaterial color={[6, 5.4, 4]} toneMapped={false} /></mesh>)}
      <mesh position={[5.1, 0.55, 0]}><boxGeometry args={[0.2, 0.28, 2.3]} /><meshStandardMaterial color="#14141c" roughness={0.5} metalness={0.5} /></mesh>
      {/* rear lamps and mirrors */}
      {[0.9, -0.9].map((z) => <mesh key={z} position={[-5.12, 1.1, z]}><boxGeometry args={[0.06, 0.34, 0.2]} /><meshBasicMaterial color={[5, 0.2, 0.2]} toneMapped={false} /></mesh>)}
      {sides.map((s) => <mesh key={s} position={[4.7, 2.6, s * 1.5]}><boxGeometry args={[0.1, 0.5, 0.12]} /><meshStandardMaterial color="#0a0a10" roughness={0.4} metalness={0.6} /></mesh>)}
      {[[-3.1], [3.2]].map(([x]) => sides.map((s) => <Wheel key={`${x}${s}`} x={x} z={s * 1.1} r={0.55} spin={spin} />))}
      {/* the beams the headlamps throw on the wet road */}
      <Beam x={5.2} y={0} z={0.8} len={7} wid={2.4} />
    </group>
  )
}

export function Car({ lane, dir, speed, offset, color, span = 56 }) {
  const g = useRef(), spin = useRef(speed)
  const shell = useMemo(() => {
    const s = new Shape()
    s.moveTo(-2.3, 0); s.lineTo(2.3, 0); s.lineTo(2.35, 0.42); s.quadraticCurveTo(2.3, 0.72, 1.7, 0.78)
    s.lineTo(0.95, 0.84); s.quadraticCurveTo(0.45, 1.34, -0.2, 1.38); s.lineTo(-0.9, 1.36)
    s.quadraticCurveTo(-1.6, 1.2, -1.9, 0.86); s.lineTo(-2.25, 0.8); s.quadraticCurveTo(-2.4, 0.6, -2.3, 0)
    return body(s, 1.85, 0.1)
  }, [])
  const cabin = useMemo(() => {
    const s = new Shape()
    s.moveTo(-1.55, 0.86); s.quadraticCurveTo(-0.9, 1.3, -0.2, 1.3); s.quadraticCurveTo(0.35, 1.28, 0.85, 0.9); s.lineTo(-1.55, 0.86)
    return body(s, 1.7, 0.03)
  }, [])
  useFrame(({ clock }) => {
    const p = ((clock.elapsedTime * speed + offset) % span + span) % span
    g.current.position.x = dir * (p - span / 2)
  })
  return (
    <group ref={g} position={[0, 0, lane]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
      <Shadow w={5.4} d={2.5} />
      <mesh geometry={shell} position={[0, 0.2, 0]}><meshPhysicalMaterial color={color} roughness={0.25} metalness={0.5} clearcoat={1} clearcoatRoughness={0.1} /></mesh>
      <mesh geometry={cabin} position={[0, 0.2, 0]}><meshPhysicalMaterial color="#070912" roughness={0.04} metalness={0.95} clearcoat={1} /></mesh>
      {[0.68, -0.68].map((z) => <mesh key={z} position={[2.36, 0.62, z]}><boxGeometry args={[0.06, 0.12, 0.36]} /><meshBasicMaterial color={[6, 5.5, 4.2]} toneMapped={false} /></mesh>)}
      <mesh position={[-2.38, 0.66, 0]}><boxGeometry args={[0.05, 0.1, 1.4]} /><meshBasicMaterial color={[4.5, 0.15, 0.15]} toneMapped={false} /></mesh>
      {[1.4, -1.4].map((x) => [0.84, -0.84].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.36} spin={spin} />))}
      <Beam x={2.4} y={0} z={0.68} len={5} wid={1.8} />
    </group>
  )
}

/* ---------- real models (GLB): normalised to a target length, lamps made emissive, glass lit from inside ---------- */
import { Suspense } from 'react'
import { AvatarLoader } from '../../animations/AvatarLoader'
import { useLoader } from '@react-three/fiber'
import { MeshPhysicalMaterial, MeshStandardMaterial, CylinderGeometry, TorusGeometry, BoxGeometry, Box3, BufferAttribute, BufferGeometry, Color, Matrix3, Mesh, Vector3, DoubleSide as DS } from 'three'

// Wheels are baked into the body meshes: find the round, thin, ground-level pieces (connected triangle groups), cluster them per wheel
// (tyre + rim + hub + disc) and give every piece a pivot on that wheel's axle so the whole wheel rolls together.
// A clean alloy wheel built from primitives: dark barrel, dished face, ten spokes, polished lip, hub cap, lug nuts and a brake disc.
// Local z is the axle; `side` says which way is outward.
const ALLOY = new MeshStandardMaterial({ color: '#c9ccd4', metalness: 1, roughness: 0.22, envMapIntensity: 2.4 })
const BARREL = new MeshStandardMaterial({ color: '#16181d', metalness: 0.6, roughness: 0.55 })
const DISC = new MeshStandardMaterial({ color: '#6b6f78', metalness: 0.9, roughness: 0.4, envMapIntensity: 1.6 })
function alloyWheel(R, face, side, axis) {
  const g = new Group(), inner = new Group()
  g.add(inner)
  g.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), axis)
  const cyl = (r0, r1, h, mat, z, open = false) => { const m = new Mesh(new CylinderGeometry(r0, r1, h, 40, 1, open), mat); m.rotation.x = Math.PI / 2; m.position.z = z; inner.add(m); return m }
  const z0 = side * face
  cyl(R * 0.97, R * 0.97, face * 1.6, new MeshStandardMaterial({ color: '#16181d', metalness: 0.6, roughness: 0.55, side: DoubleSide }), 0, true)  // barrel
  cyl(R * 0.62, R * 0.62, 0.012, DISC, -side * face * 0.35)                               // brake disc behind the spokes
  cyl(R * 0.93, R * 0.93, 0.012, BARREL, z0 - side * face * 0.5)                          // dished face the spokes stand on
  const lip = new Mesh(new TorusGeometry(R * 0.955, R * 0.05, 10, 48), ALLOY); lip.position.z = z0; inner.add(lip)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const sp = new Mesh(new BoxGeometry(R * 0.72, R * 0.11, face * 0.22), ALLOY)
    sp.position.set(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, z0 - side * face * 0.34); sp.rotation.z = a; inner.add(sp)
  }
  cyl(R * 0.2, R * 0.2, face * 0.3, ALLOY, z0 - side * face * 0.2)                        // hub cap
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const n = cyl(R * 0.035, R * 0.035, face * 0.12, DISC, z0 - side * face * 0.12); n.position.x = Math.cos(a) * R * 0.3; n.position.y = Math.sin(a) * R * 0.3 }
  return g
}

function splitWheels(root, length, minItems = 3, clean = false) {
  root.updateMatrixWorld(true)
  const meshes = []
  root.traverse((o) => { if (o.isMesh && o.geometry.index) meshes.push(o) })
  const pieces = []
  for (const o of meshes) {
    const geo = o.geometry, pos = geo.attributes.position, idx = geo.index, n = pos.count
    const parent = new Int32Array(n).map((_, i) => i)
    const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a] } return a }
    for (let t = 0; t < idx.count; t += 3) { const a = find(idx.getX(t)), b = find(idx.getX(t + 1)), c = find(idx.getX(t + 2)); parent[b] = a; parent[c] = a }
    const comp = new Map()
    for (let v = 0; v < n; v++) {
      const r = find(v); let c = comp.get(r)
      if (!c) comp.set(r, (c = { verts: [], mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }))
      c.verts.push(v)
      for (let k = 0; k < 3; k++) { const x = pos.getComponent(v, k); if (x < c.mn[k]) c.mn[k] = x; if (x > c.mx[k]) c.mx[k] = x }
    }
    for (const c of comp.values()) {
      if (c.verts.length < 12) continue
      // centroid and axle (the least-spread direction of the vertices) in the vehicle's own space
      const V = c.verts.map((v) => new Vector3().fromBufferAttribute(pos, v).applyMatrix4(o.matrixWorld))
      const cw = V.reduce((a, v) => a.add(v), new Vector3()).multiplyScalar(1 / V.length)
      const C = [0, 0, 0, 0, 0, 0] // xx yy zz xy xz yz
      for (const v of V) { const x = v.x - cw.x, y = v.y - cw.y, z = v.z - cw.z; C[0] += x * x; C[1] += y * y; C[2] += z * z; C[3] += x * y; C[4] += x * z; C[5] += y * z }
      const tr = C[0] + C[1] + C[2]
      // power iteration on (tr*I - C): its dominant direction is C's smallest
      let ax = new Vector3(1, 0.7, 0.3).normalize()
      for (let it = 0; it < 40; it++) {
        const nx = (tr - C[0]) * ax.x - C[3] * ax.y - C[4] * ax.z, ny = -C[3] * ax.x + (tr - C[1]) * ax.y - C[5] * ax.z, nz = -C[4] * ax.x - C[5] * ax.y + (tr - C[2]) * ax.z
        ax.set(nx, ny, nz).normalize()
      }
      const ext = (dir) => { let lo = 1e9, hi = -1e9; for (const v of V) { const t = (v.x - cw.x) * dir.x + (v.y - cw.y) * dir.y + (v.z - cw.z) * dir.z; if (t < lo) lo = t; if (t > hi) hi = t } return hi - lo }
      const thick = ext(ax)
      const u = new Vector3(0, 1, 0).sub(ax.clone().multiplyScalar(ax.y)).normalize(), w2 = new Vector3().crossVectors(ax, u)
      const e1 = ext(u), e2 = ext(w2)
      const d1 = Math.min(e1, e2), d2 = Math.max(e1, e2)
      if (d1 < 0.02 * length || d2 > 0.2 * length || d2 / d1 > 1.25 || thick > 0.9 * d1 || cw.y - d2 / 2 > 0.1 * length) continue
      if (Math.abs(ax.y) > 0.3) continue
      pieces.push({ o, c, cw, d: (d1 + d2) / 2, ax, thick })
    }
  }
  // seeds: the big pieces (tyres); the rest join a seed when their centre sits on it
  pieces.sort((a, b) => b.d - a.d)
  const wheelsDef = []
  for (const p of pieces) {
    let w = wheelsDef.find((q) => { const v = p.cw.clone().sub(q.cw), along = v.dot(q.ax); return v.addScaledVector(q.ax, -along).length() < 0.15 * q.d && Math.abs(along) < 0.5 * q.d })
    if (!w) { if (p.d < 0.07 * length || p.d > 0.17 * length || p.thick > 0.5 * p.d || p.cw.y - p.d / 2 > 0.04 * length) continue; w = { cw: p.cw.clone(), d: p.d, ax: p.ax.clone(), items: [] }; wheelsDef.push(w) }
    w.items.push(p)
  }
  const wheels = []
  // a real wheel is built from several pieces (tyre, rim, hub, disc); lone discs are brakes or panels
  const real = wheelsDef.filter((w) => w.items.length >= minItems)
  if (real.length) {
    // the model may be authored slightly crooked: square the whole vehicle up so its axles lie exactly across the travel direction
    let sx = 0, sz = 0
    for (const w of real) { const a = w.ax.x < 0 ? w.ax.clone().negate() : w.ax; sx += a.x; sz += a.z }
    root.parent.rotation.y = Math.atan2(sz, sx)
  }
  for (const w of real) {
    // pieces pointing along the axle (a hub face lies flat to the same axle) only
    const items = w.items.filter((p) => Math.abs(p.ax.dot(w.ax)) > 0.9)
    const axisW = w.ax.clone()
    const pivot = new Group()
    const rimOf = clean ? items.reduce((a, b) => (b.d < a.d ? b : a)) : null
    for (const p of items) {
      const { o, c } = p
      const geo = o.geometry, idx = geo.index
      // bake the piece into the vehicle's own space (plain floats, no mirrored/quantised node transform) and hang it on a pivot at the wheel centre
      const nm = new Matrix3().getNormalMatrix(o.matrixWorld)
      const g = new BufferGeometry()
      const remap = new Map(); c.verts.forEach((v, j) => remap.set(v, j))
      const P = new Float32Array(c.verts.length * 3), N = new Float32Array(c.verts.length * 3), U = geo.attributes.uv ? new Float32Array(c.verts.length * 2) : null
      const v3 = new Vector3()
      c.verts.forEach((v, j) => {
        v3.fromBufferAttribute(geo.attributes.position, v).applyMatrix4(o.matrixWorld).sub(w.cw).toArray(P, j * 3)
        if (geo.attributes.normal) v3.fromBufferAttribute(geo.attributes.normal, v).applyMatrix3(nm).normalize().toArray(N, j * 3)
        if (U) { U[j * 2] = geo.attributes.uv.getX(v); U[j * 2 + 1] = geo.attributes.uv.getY(v) }
      })
      g.setAttribute('position', new BufferAttribute(P, 3))
      if (geo.attributes.normal) g.setAttribute('normal', new BufferAttribute(N, 3))
      if (U) g.setAttribute('uv', new BufferAttribute(U, 2))
      const mine = new Set(c.verts), tri = [], keep = []
      const flip = o.matrixWorld.determinant() < 0
      for (let t = 0; t < idx.count; t += 3) {
        const a = idx.getX(t), b = idx.getX(t + 1), d = idx.getX(t + 2)
        if (mine.has(a)) tri.push(remap.get(a), remap.get(flip ? d : b), remap.get(flip ? b : d))
        else keep.push(a, b, d)
      }
      g.setIndex(tri)
      geo.setIndex(keep)
      const wm = o.material.clone(); wm.normalMap = null; wm.roughness = Math.max(wm.roughness ?? 0.5, 0.5)
      const mesh = new Mesh(g, wm)
      if (p !== rimOf) pivot.add(mesh)   // a scanned flat rim disc is swapped for a properly built alloy wheel below
    }
    if (rimOf) {
      // outward side of the axle, and how far the rim face sits from the tyre's centre
      const side = Math.sign(w.cw.dot(w.ax)) || 1
      let face = 0
      const gp = rimOf.o.geometry.attributes.position
      const tmp = new Vector3()
      for (const v of rimOf.c.verts) { tmp.fromBufferAttribute(gp, v).applyMatrix4(rimOf.o.matrixWorld).sub(w.cw); face = Math.max(face, tmp.dot(w.ax) * side) }
      pivot.add(alloyWheel(rimOf.d / 2, Math.max(face, 0.05), side, w.ax))
    }
    pivot.position.copy(w.cw)
    root.parent.add(pivot)
    wheels.push({ pivot, axisW, r: w.d / 2, angle: 0 })
  }
  return wheels
}

function prepare(root, length, kind) {
  if (kind === 'taxi') root.rotation.x = -Math.PI / 2   // the taxi was exported lying on its tail: Z is up and Y is its length
  root.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    o.material = mats.map((m) => {
      m = m.clone()
      const n = (m.name || '').toLowerCase()
      // car paint: real clear-coat over the colour; tyres: matte rubber (not every surface is glossy)
      const paint = (kind === 'taxi' && n === 'carpaint') || (kind === 'mini' && n === 'kuzov_main_color') || (kind === 'bus' && /^palettematerial00[24]$/.test(n))
      if (paint) { const q = new MeshPhysicalMaterial({ name: m.name, color: m.color, map: m.map, roughness: m.roughness, metalness: m.metalness, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, envMapIntensity: m.envMapIntensity }); q.clearcoat = 1; q.clearcoatRoughness = 0.06; m = q }
      if (/tire|tyre|rubber/.test(n)) { m.roughness = 0.92; m.metalness = 0; m.envMapIntensity = 0.5 }
      if (m.transmission) { m.transmission = 0 }
      const lamp = (c, i) => { m.emissive = new Color(c); m.emissiveIntensity = i; m.toneMapped = false }
      const pane = (op) => { m.transparent = true; m.opacity = op; m.color = new Color('#151210'); m.roughness = 0.05; m.depthWrite = false; m.side = DS }
      if (kind === 'taxi') {
        // LTI TX4: black cab. Glass lenses carry the lamps; the yellow part on the roof is the TAXI sign.
        if (n === 'clearglass') { m.transparent = false; m.opacity = 1; m.color = new Color('#fff6e0'); lamp('#fff2d0', 2.6) }
        else if (n === 'redglass') { m.transparent = false; m.opacity = 1; m.color = new Color('#b00'); lamp('#ff1a1a', 2.6) }
        else if (n === 'orangeglass') { m.transparent = false; m.opacity = 1; lamp('#ff8a1a', 1.2) }
        else if (n === 'windowglass') { pane(0.7); m.emissive = new Color('#ffb060'); m.emissiveIntensity = 0.16 }
        else if (n === 'material__4') lamp('#ffc21a', 2.2)
        else if (n === 'carpaint') { m.color = new Color('#16181f'); m.roughness = 0.28; m.metalness = 0.45; m.envMapIntensity = 2.4 }
      } else if (kind === 'mini') {
        // Mini Cooper (Union Jack roof)
        if (n === 'glass_front_lights') { m.transparent = false; m.opacity = 1; m.color = new Color('#fff6e0'); lamp('#fff2d0', 2.8) }
        else if (n === 'glass_backlights') { m.transparent = false; m.opacity = 1; lamp('#ff1a1a', 3) }
        else if (n === 'back_lights_emissive_color_01') lamp('#ff1a1a', 3.5)
        else if (n === 'glass_windows') { pane(0.62); m.emissive = new Color('#ffb060'); m.emissiveIntensity = 0.15 }
        else if (n === 'kuzov_main_color') { m.roughness = 0.2; m.metalness = 0.25; m.emissive = new Color('#3a0e00'); m.emissiveIntensity = 0.5 }
      } else {
        if (n.includes('glass') && !n.includes('head')) {
          pane(0.62)
          if (kind === 'bus') { m.emissive = new Color('#ffb060'); m.emissiveIntensity = 0.75 }
        }
        if (n.includes('headlight')) lamp('#fff2d0', 3)
        if (n.includes('tail')) lamp('#ff1a1a', 4)
        if (kind === 'bus' && /^palettematerial00[24]$/.test(n)) { m.map = null; m.color = new Color('#e01a30'); m.metalness = 0.15; m.roughness = 0.35; m.emissive = new Color('#4a0610'); m.emissiveIntensity = 0.7 } // London red
      }
      // different materials, different physics: rubber is matte, chrome is a mirror, paint has a clear lacquer over it
      if (/tire|tyre|rubber/.test(n)) { m.color = new Color('#16171b'); m.roughness = 0.92; m.metalness = 0 }
      if (/chrome/.test(n)) { m.metalness = 1; m.roughness = 0.14 }
      if (/brakedisk/.test(n)) { m.metalness = 0.9; m.roughness = 0.45 }
      if (m.isMeshStandardMaterial) m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.3)
      if (/^carpaint$|^kuzov_main_color$/.test(n)) {
        const p = new MeshPhysicalMaterial(); p.copy(m)
        p.clearcoat = 1; p.clearcoatRoughness = 0.05; p.envMapIntensity = 2.2
        return p
      }
      return m
    })
    if (o.material.length === 1) o.material = o.material[0]
  })
  // scale so the longest horizontal side is `length`, put it flat on the ground and centre it
  const box = new Box3().setFromObject(root), size = box.getSize(new Vector3())
  const long = Math.max(size.x, size.z), k = length / long
  root.scale.multiplyScalar(k)
  const b2 = new Box3().setFromObject(root), c = b2.getCenter(new Vector3())
  root.position.set(-c.x, -b2.min.y, -c.z)
  return size.z > size.x   // true when the model's long side is z
}

function ModelVehicle({ url, length, kind, lane, dir, speed, offset, front = 1, span = 56, scale = 1, beam = true }) {
  const g = useRef()
  const gltf = useLoader(AvatarLoader, url)
  const { node, longZ, wheels } = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const holder = new Group()
    holder.add(clone)
    clone.traverse((o) => { if (o.isMesh) o.geometry = o.geometry.clone() }) // every vehicle gets its own geometry: the wheels are cut out of it
    const longZ = prepare(clone, length, kind)
    const wheels = splitWheels(clone, length, kind === 'taxi' ? 2 : 3, kind === 'taxi')
    return { node: holder, longZ, wheels }
  }, [gltf, length, kind])
  useFrame(({ clock }, dt) => {
    let p = ((clock.elapsedTime * speed + offset) % span + span) % span
    g.current.position.x = dir * (p - span / 2)
    // roll the wheels at the speed the vehicle travels: omega = (up x v) / r, turned into an angle about each wheel's own axle
    g.current.updateMatrixWorld(true)
    const vx = dir * speed
    for (const w of wheels) {
      const axWorld = w.axisW.clone().transformDirection(node.matrixWorld)
      w.angle += (-vx / (w.r * scale)) * axWorld.z * dt
      w.pivot.quaternion.setFromAxisAngle(w.axisW, w.angle)
    }
  })
  // models drive along x: turn the long axis onto x, then flip so the nose points the way it travels
  const yaw = (longZ ? (front > 0 ? Math.PI / 2 : -Math.PI / 2) : (front > 0 ? 0 : Math.PI)) + (dir > 0 ? 0 : Math.PI)
  return (
    <group ref={g} position={[0, 0, lane]} scale={scale}>
      <Shadow w={length * 1.15} d={length * 0.42} />
      <group rotation={[0, yaw, 0]}><primitive object={node} /></group>
      {beam && <Beam x={dir > 0 ? length / 2 : -length / 2} y={0} z={0} len={dir > 0 ? length * 1.2 : -length * 1.2} wid={length * 0.4} />}
    </group>
  )
}
import { Group } from 'three'
export function RealBus(props) { return <Suspense fallback={null}><ModelVehicle front={-1} {...props} kind="bus" length={9.5} /></Suspense> }
export function RealTaxi(props) { return <Suspense fallback={null}><ModelVehicle {...props} kind="taxi" length={4.6} /></Suspense> }
export function RealMini(props) { return <Suspense fallback={null}><ModelVehicle {...props} kind="mini" length={3.9} /></Suspense> }
export function RealCar(props) { return <Suspense fallback={null}><ModelVehicle {...props} kind="car" length={4.6} /></Suspense> }
