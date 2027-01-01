import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, DoubleSide, Object3D } from 'three'
import { CityMesh } from './LondonRain'
import { COARSE } from '../characters/SafeCanvas'

// The street itself: a row of real London-style lamp posts down BOTH kerbs (instanced), pavements, a terrace of shopfronts with lit windows.
// Road runs along x between z -14.4 and -9.2 (see Road in LondonRain).
export const NEAR_KERB = -9.2, FAR_KERB = -14.4

const rnd = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

function useInstances(count, fill, deps = []) {
  const ref = useRef()
  useEffect(() => {
    const o = new Object3D()
    for (let i = 0; i < count; i++) { fill(o, i, ref.current); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) }
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/* ---------- lamp posts: one InstancedMesh per part, so ~28 lamps cost five draw calls ---------- */
export function Streetlights() {
  const lamps = useMemo(() => {
    const out = [], r = rnd(5)
    // near side (faces the viewer) every ~6.4 units, far side staggered, a little irregular like a real street
    for (let x = -42; x <= 42; x += 6.4) out.push({ x: x + (r() - 0.5) * 0.6, z: NEAR_KERB + 0.35, face: -1, s: 1.0 })
    for (let x = -39; x <= 42; x += 7.4) out.push({ x: x + (r() - 0.5) * 0.6, z: FAR_KERB - 0.35, face: 1, s: 0.95 })
    return out
  }, [])
  const N = lamps.length
  const H = 3.1

  const pole = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, H * l.s / 2, l.z); o.rotation.set(0, 0, 0); o.scale.set(l.s, l.s, l.s) }, [lamps])
  // curved arm reaching over the road, then the lantern
  const arm = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, H * l.s + 0.05 * l.s, l.z + l.face * 0.34 * l.s); o.rotation.set(0, 0, 0); o.scale.set(l.s, l.s, l.s) }, [lamps])
  const head = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, H * l.s - 0.02, l.z + l.face * 0.68 * l.s); o.rotation.set(0, 0, 0); o.scale.set(l.s, l.s, l.s) }, [lamps])
  const base = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, 0.2 * l.s, l.z); o.rotation.set(0, 0, 0); o.scale.set(l.s, l.s, l.s) }, [lamps])
  // soft pool of warm light on pavement and road, plus a faint column of light in the rain
  const pool = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, 0.075, l.z + l.face * 1.6 * l.s); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(l.s * 6.2, l.s * 6.2, 1) }, [lamps])
  const cone = useInstances(N, (o, i) => { const l = lamps[i]; o.position.set(l.x, (H * l.s) / 2 - 0.05, l.z + l.face * 0.68 * l.s); o.rotation.set(0, 0, 0); o.scale.set(l.s, l.s, l.s) }, [lamps])

  const poolMat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = exp(-d * d * 3.2) * (1. - smoothstep(.8, 1., d)); gl_FragColor = vec4(vec3(1.0, .62, .26) * a * .5, a * .5); }',
  }), [])
  const coneMat = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(normalize(vN), vV)), 1.5); float a = pow(max(1.0 - vUv.y, 0.0), 1.8) * rim * 0.32; gl_FragColor = vec4(vec3(1.0, .7, .36) * a, a); }',
  }), [])

  return (
    <group>
      <instancedMesh ref={pole} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[0.032, 0.05, H, 8]} /><meshStandardMaterial color="#0f1226" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={base} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[0.075, 0.1, 0.4, 8]} /><meshStandardMaterial color="#0f1226" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={arm} args={[undefined, undefined, N]} frustumCulled={false}>
        <boxGeometry args={[0.05, 0.05, 0.72]} /><meshStandardMaterial color="#0f1226" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[0.1, 12, 8]} /><meshBasicMaterial color={new Color('#ffb25a').multiplyScalar(3.4)} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, N]} frustumCulled={false} renderOrder={3}>
        <planeGeometry args={[1, 1]} /><shaderMaterial args={[poolMat]} />
      </instancedMesh>
      <instancedMesh ref={cone} args={[undefined, undefined, N]} frustumCulled={false} renderOrder={3}>
        <coneGeometry args={[0.95, H, 16, 1, true]} /><shaderMaterial args={[coneMat]} />
      </instancedMesh>
    </group>
  )
}

/* ---------- pavements with kerbs and a faint slab pattern, wet and picking up the lamp light ---------- */
export function Pavements() {
  const mat = useMemo(() => ({
    uniforms: {},
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW;
      void main(){
        vec2 g = abs(fract(vW.xz * vec2(0.55, 0.9)) - 0.5);
        float seam = 1.0 - smoothstep(0.0, 0.03, min(0.5 - g.x, 0.5 - g.y));
        vec3 col = vec3(0.055, 0.06, 0.13) + seam * vec3(0.018, 0.02, 0.04);
        // warm light from the lamp pools, repeating along the street
        float pool = exp(-(((fract(vW.x / 6.4 + 0.5) - 0.5) * 6.4) * ((fract(vW.x / 6.4 + 0.5) - 0.5) * 6.4)) * 0.18);
        col += vec3(0.16, 0.09, 0.035) * pool * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }), [])
  return (
    <group>
      {[[NEAR_KERB + 0.07 + 1.45, 2.9], [FAR_KERB - 0.07 - 2.2, 4.4]].map(([z, w]) => (
        <mesh key={z} position={[0, 0.03, z]}><boxGeometry args={[120, 0.06, w]} /><shaderMaterial args={[mat]} /></mesh>
      ))}
      {/* kerb edge catching a little light */}
      {[NEAR_KERB + 0.03, FAR_KERB - 0.03].map((z) => (
        <mesh key={z} position={[0, 0.045, z]}><boxGeometry args={[120, 0.09, 0.09]} /><meshStandardMaterial color="#2a2e52" roughness={0.5} /></mesh>
      ))}
    </group>
  )
}

/* ---------- a London terrace across the road: brick-toned fronts with lit windows and glowing shop fronts and awnings ---------- */
export function Terrace() {
  const { items, shops } = useMemo(() => {
    const r = rnd(33), items = [], shops = []
    for (let x = -52; x < 52; ) {
      const w = 3.2 + r() * 1.6, hgt = 4.6 + r() * 3.4
      items.push([x + w / 2, -21.4, w, hgt, 5])
      shops.push({ x: x + w / 2, w, c: Math.floor(r() * 6), h: 1.15 + r() * 0.3 })
      x += w + 0.02
    }
    return { items, shops }
  }, [])
  const shopMat = useMemo(() => ({
    vertexShader: 'varying vec2 vUv; varying vec3 vC; varying float vI; void main(){ vUv = uv; vC = instanceColor; vI = float(gl_InstanceID); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vC; varying float vI;
      float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      void main(){
        // a lit shop window: bright ceiling light fading toward the floor, mullions, shelves with goods in silhouette, dark sill
        float panes = 3.0 + floor(h(vI) * 3.0);
        float mull = step(0.035, abs(fract(vUv.x * panes) - 0.5) * 2.0 - 0.0) ;
        float mullion = 1.0 - smoothstep(0.0, 0.05, abs(fract(vUv.x * panes) - 0.0)) ;
        float frame = step(0.04, vUv.x) * step(vUv.x, 0.96) * step(0.12, vUv.y) * step(vUv.y, 0.97);
        float light = mix(0.5, 1.15, vUv.y);
        float shelf = step(0.88, fract(vUv.y * 3.0 + 0.2)) * 0.0;
        float goods = step(0.55, h(floor(vUv.x * panes * 4.0) + vI * 7.0)) * step(vUv.y, 0.2 + 0.3 * h(floor(vUv.x * panes * 4.0) + 5.0 + vI));
        vec3 c = vC * light * (1.0 - 0.55 * goods) * (1.0 - 0.9 * mullion) * 0.62;
        gl_FragColor = vec4(c * frame, 1.0);
      }`,
  }), [])
  const N = shops.length
  const cols = ['#ffc47a', '#ff9bb8', '#8fd8ff', '#ffe0a0', '#ffa75a', '#c6a8ff']
  const glass = useInstances(N, (o, i, m) => { const s = shops[i]; o.position.set(s.x, 0.15 + s.h / 2 + 0.05, -18.88); o.rotation.set(0, 0, 0); o.scale.set(s.w * 0.82, s.h, 1); m.setColorAt(i, new Color(cols[s.c]).multiplyScalar(COARSE ? 1.6 : 1.8)) }, [shops])
  const awning = useInstances(N, (o, i, m) => { const s = shops[i]; o.position.set(s.x, 1.5, -18.72); o.rotation.set(0.5, 0, 0); o.scale.set(s.w * 0.9, 1, 1); m.setColorAt(i, new Color(cols[(s.c + 2) % 6]).multiplyScalar(0.18)) }, [shops])
  return (
    <group>
      <CityMesh items={items} brick={1} />
      <instancedMesh ref={glass} args={[undefined, undefined, N]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} /><shaderMaterial args={[shopMat]} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={awning} args={[undefined, undefined, N]} frustumCulled={false}>
        <planeGeometry args={[1, 0.55]} /><meshStandardMaterial roughness={0.7} side={DoubleSide} />
      </instancedMesh>
    </group>
  )
}
