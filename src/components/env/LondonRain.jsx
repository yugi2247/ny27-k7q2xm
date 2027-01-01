import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BackSide, BoxGeometry, DoubleSide, ShaderMaterial, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, Vector3 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PMREMGenerator } from 'three'
import { RealBus, RealTaxi, RealMini } from './Vehicles'
import busUrl from '../../assets/models/bus.glb?url'
import taxiUrl from '../../assets/models/taxi.glb?url'
import miniUrl from '../../assets/models/mini.glb?url'
import { Streetlights, Pavements, Terrace } from './LondonStreet'
import { COARSE } from '../characters/SafeCanvas'

const LAMPS = [[-1.5, -2.6], [1.5, -2.6]]   // x, z of the two street lamps
const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) })()

/* ---------- sky: deep blue dome, warm city glow on the horizon, a hazy moon behind the cloud ---------- */
export function Sky() {
  const mat = useMemo(() => ({
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float y = clamp(vP.y, -0.1, 1.0);
        vec3 top = vec3(0.012, 0.016, 0.06), mid = vec3(0.05, 0.07, 0.2), low = vec3(0.30, 0.18, 0.36), glow = vec3(0.9, 0.45, 0.32);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.35, y));
        c = mix(c, top, smoothstep(0.3, 1.0, y));
        c += glow * exp(-abs(y) * 9.0) * 0.28;
        // drifting rain cloud: soft noise banding in the lower sky
        vec2 q = vP.xz / (vP.y + 0.4) * 2.0;
        float n = h(floor(q * 6.0)) * 0.5 + h(floor(q * 14.0)) * 0.25;
        c *= 0.92 + n * 0.12 * smoothstep(0.0, 0.5, y);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), [])
  return (
    <mesh renderOrder={-10}>
      <sphereGeometry args={[90, 24, 16]} />
      <shaderMaterial args={[mat]} side={BackSide} depthWrite={false} />
    </mesh>
  )
}

export function Moon({ position = [-20, 46, -80], scale = 20 }) {
  const halo = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float core = (1.0 - smoothstep(.16, .2, d)) * 3.0; float halo = exp(-d * 4.0) * .55; gl_FragColor = vec4(vec3(1.0, .93, .78) * (core + halo), core + halo); }',
  }), [])
  return (
    <mesh position={position} scale={scale}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial args={[halo]} toneMapped={false} />
    </mesh>
  )
}

/* ---------- the city: instanced buildings with procedural, emissive windows (HDR values, so they bloom) ---------- */
export function City() {
  const items = useMemo(() => {
    const list = []
    for (let row = 0; row < 3; row++) {
      for (let x = -70; x < 70; x += 3.4 + rand() * 3.4) {
        const w = 2 + rand() * 3.2, d = 2 + rand() * 3, hgt = (row === 0 ? 2.5 : 4 + row * 1.5) + rand() * (row === 0 ? 4.5 : 6 + row * 3)
        list.push([x + rand(), -30 - row * 11 - rand() * 4, w * 1.4, hgt, d])
      }
    }
    return list
  }, [])
  return <CityMesh items={items} />
}

export function CityMesh({ items, brick = 0 }) {
  const inst = useMemo(() => {
    const geo = new BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0)
    const material = new ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vW; varying vec3 vN; varying float vId;
        void main(){
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vW = wp.xyz; vN = normal; vId = float(gl_InstanceID);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vW; varying vec3 vN; varying float vId;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          float side = step(0.5, abs(vN.x));
          vec2 uv = vec2(mix(vW.x, vW.z, side), vW.y);
          vec2 sc = uv * vec2(2.0, 1.5);
          vec2 cell = floor(sc);
          vec2 f = fract(sc);
          // filtered window edges: the panes stay smooth as the camera drifts and melt into an even glow when they get too small to resolve (this is what made the skyline shimmer)
          vec2 w = fwidth(sc) * 0.8 + 1e-4;
          float on = step(0.6, h(cell + vId * 3.7));
          float px = smoothstep(0.2 - w.x, 0.2 + w.x, f.x) * (1.0 - smoothstep(0.8 - w.x, 0.8 + w.x, f.x));
          float py = smoothstep(0.25 - w.y, 0.25 + w.y, f.y) * (1.0 - smoothstep(0.75 - w.y, 0.75 + w.y, f.y));
          float res = 1.0 - smoothstep(0.3, 0.6, max(w.x, w.y));
          float facade = step(0.5, abs(vN.x) + abs(vN.z)) * step(vN.y, 0.5);
          float win = on * mix(0.3, px * py, res) * facade;
          float warm = h(cell + 11.3);
          vec3 lit = mix(vec3(1.7, 1.05, 0.4), vec3(0.8, 1.2, 1.9), step(0.8, warm));
          float dist = length(vW.xz - vec2(0.0, 6.0));
          float fog = smoothstep(20.0, 90.0, dist);
          vec3 body = mix(vec3(0.035, 0.04, 0.11), vec3(0.2, 0.14, 0.3), fog * 0.9);
          body *= mix(vec3(1.0), vec3(2.1, 1.25, 1.0), step(0.5, h(vec2(vId, 3.1))) * ${brick.toFixed(1)});
          body += vec3(0.05, 0.04, 0.09) * smoothstep(0.0, 14.0, vW.y) * (1.0 - fog);
          vec3 col = mix(body, lit, win * (1.0 - fog * 0.55));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
    const m = new InstancedMesh(geo, material, items.length)
    const o = new Object3D()
    items.forEach(([x, z, w, hgt, d], i) => { o.position.set(x, 0, z); o.scale.set(w, hgt, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    return m
  }, [items])
  return <primitive object={inst} />
}

/* Big Ben-style clock tower: the one landmark, with a glowing clock face */
function Tower() {
  return (
    <group position={[9, 0, -36]} scale={1.0}>
      <mesh position={[0, 4.5, 0]}><boxGeometry args={[1.5, 9, 1.5]} /><meshStandardMaterial color="#171a3c" roughness={0.9} /></mesh>
      <mesh position={[0, 9.6, 0]}><boxGeometry args={[1.8, 1.6, 1.8]} /><meshStandardMaterial color="#1d2046" roughness={0.9} /></mesh>
      <mesh position={[0, 11.9, 0]}><coneGeometry args={[1.2, 3, 4]} /><meshStandardMaterial color="#14173a" roughness={0.8} /></mesh>
      <mesh position={[0, 9.7, 0.93]}><circleGeometry args={[0.55, 24]} /><meshBasicMaterial color={[2.2, 1.6, 0.7]} toneMapped={false} /></mesh>
      <mesh position={[0, 9.7, -0.93]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.55, 24]} /><meshBasicMaterial color={[2.2, 1.6, 0.7]} toneMapped={false} /></mesh>
    </group>
  )
}

/* ---------- street lamps: emissive heads + soft volumetric shaft + a pool of warm light on the wet ground ---------- */
function Lamp({ x, z }) {
  const shaft = useMemo(() => ({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(normalize(vN), vV)), 1.6); float a = pow(max(1.0 - vUv.y, 0.0), 1.7) * rim * 0.55; gl_FragColor = vec4(vec3(1.0, .72, .38) * a, a); }',
  }), [])
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.15, 0]}><cylinderGeometry args={[0.025, 0.04, 2.3, 8]} /><meshStandardMaterial color="#10122a" roughness={0.6} metalness={0.5} /></mesh>
      <mesh position={[0, 2.38, 0]}><sphereGeometry args={[0.12, 16, 12]} /><meshBasicMaterial color={[6, 3.8, 1.5]} toneMapped={false} /></mesh>
      <mesh position={[0, 1.2, 0]}><coneGeometry args={[1.05, 2.3, 24, 1, true]} /><shaderMaterial args={[shaft]} /></mesh>
    </group>
  )
}

/* ---------- wet ground: planar mirror of the whole scene under a dark wet-asphalt film, with ripples and lamp pools ---------- */
function WetGround() {
  const { size } = useThree()
  const mirror = useMemo(() => {
    const res = COARSE ? 384 : 768
    const r = new Reflector(new PlaneGeometry(120, 90), { textureWidth: res, textureHeight: res, clipBias: 0.003, color: 0x8a90b8 })
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0, -24)
    return r
  }, [])
  const film = useMemo(() => ({
    uniforms: { uT: { value: 0 }, uLamp: { value: LAMPS.map(([x, z]) => new Vector3(x, 0, z)) } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform float uT; uniform vec3 uLamp[2]; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rings(vec2 p){
        float acc = 0.0;
        for (int k = 0; k < 3; k++){
          float s = 1.6 + float(k) * 0.95;
          vec2 g = p * s, id = floor(g), f = fract(g) - 0.5;
          float r0 = h(id + float(k) * 17.0);
          float ph = fract(uT * 0.5 + r0 * 3.1);
          vec2 c = (vec2(h(id + 3.3), h(id + 9.1)) - 0.5) * 0.5;
          float d = length(f - c);
          acc += (1.0 - smoothstep(0.0, 0.06, abs(d - ph * 0.45))) * (1.0 - ph) * (1.0 - ph) * step(0.4, r0);
        }
        return acc;
      }
      void main(){
        float dist = length(vW.xz - vec2(0.0, 6.0));
        float rp = rings(vW.xz) * (1.0 - smoothstep(10.0, 24.0, dist));
        vec3 col = vec3(0.025, 0.03, 0.08);
        float a = 0.5;
        for (int i = 0; i < 2; i++){ float d = length(vW.xz - uLamp[i].xz); float g = exp(-d * d * 0.55); col += vec3(0.9, 0.55, 0.22) * g * 0.5; a += g * 0.16; }
        col += vec3(0.55, 0.7, 1.0) * rp * 0.55; a += rp * 0.4;
        gl_FragColor = vec4(col, min(a, 0.85));
      }`,
  }), [])
  useFrame(({ clock }) => { film.uniforms.uT.value = clock.elapsedTime })
  void size
  return (
    <>
      <primitive object={mirror} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -24]}>
        <planeGeometry args={[120, 90]} />
        <shaderMaterial args={[film]} />
      </mesh>
    </>
  )
}


/* ---------- the road behind him: lit double-decker buses and cars, slowly passing in both directions ---------- */
const LANE = { east: -10.6, west: -12.6 }   // z of the two lanes
function Road() {
  const mat = useMemo(() => ({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW;
      void main(){
        float z = vW.z;
        float inRoad = step(-14.4, z) * step(z, -9.2);
        float dash = step(0.5, fract(vW.x * 0.22)) * step(abs(z + 11.65), 0.07);
        float edge = step(abs(z + 14.1), 0.06) + step(abs(z + 9.5), 0.06);
        float kerb = step(abs(z + 9.05), 0.14);
        vec3 col = vec3(0.012, 0.014, 0.035);
        col += vec3(0.9, 0.82, 0.55) * dash * 0.7 + vec3(0.8, 0.8, 0.9) * edge * 0.35 + vec3(0.2, 0.2, 0.3) * kerb;
        gl_FragColor = vec4(col, inRoad * 0.82 + kerb * 0.5);
      }`,
  }), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -12]} renderOrder={1}>
      <planeGeometry args={[140, 12]} />
      <shaderMaterial args={[mat]} />
    </mesh>
  )
}

/* ---------- rain: thousands of streaks animated entirely on the GPU (one draw call) ---------- */
function Rain() {
  const N = COARSE ? 700 : 1300
  const { mesh, mat } = useMemo(() => {
    const g = new PlaneGeometry(1, 1)
    const seed = new Float32Array(N * 4)
    for (let i = 0; i < N; i++) { seed[i * 4] = rand(); seed[i * 4 + 1] = rand(); seed[i * 4 + 2] = rand(); seed[i * 4 + 3] = rand() }
    g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4))
    const material = new ShaderMaterial({
      uniforms: { uT: { value: 0 }, uLamp: { value: LAMPS.map(([x, z]) => new Vector3(x, 2.4, z)) } },
      side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeed; uniform float uT; varying vec2 vUv; varying float vA; varying vec3 vW;
        void main(){
          vUv = uv;
          float speed = 9.0 + aSeed.z * 5.0;
          float H = 9.0;
          float y = H - mod(uT * speed + aSeed.w * H, H);
          vec3 c = vec3((aSeed.x - 0.5) * 14.0 + (H - y) * 0.12, y, 5.0 - aSeed.y * 24.0);
          vec4 mv = viewMatrix * vec4(c, 1.0);
          float d = -mv.z;
          vec2 dir = normalize(vec2(0.12, -1.0));
          vec2 perp = vec2(-dir.y, dir.x);
          float len = 0.55 + aSeed.z * 0.35, wid = 0.008 + d * 0.0007;
          mv.xy += dir * (position.y) * len + perp * position.x * wid;
          vW = c; vA = (0.35 + aSeed.z * 0.5) * (1.0 - smoothstep(14.0, 30.0, d));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLamp[2]; varying vec2 vUv; varying float vA; varying vec3 vW;
        void main(){
          float along = smoothstep(0.0, 0.5, vUv.y) * (1.0 - smoothstep(0.5, 1.0, vUv.y));
          float across = 1.0 - smoothstep(0.1, 0.5, abs(vUv.x - 0.5));
          float lit = 0.0;
          for (int i = 0; i < 2; i++) lit += exp(-length(vW - uLamp[i]) * 0.7);
          vec3 col = mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.8, 0.5), clamp(lit, 0.0, 1.0)) * (0.55 + lit * 2.0);
          float a = along * across * vA * 0.9;
          gl_FragColor = vec4(col * a, a);
        }`,
    })
    const m = new InstancedMesh(g, material, N)
    m.frustumCulled = false
    return { mesh: m, mat: material }
  }, [N])
  useFrame(({ clock }) => { mat.uniforms.uT.value = clock.elapsedTime })
  return <primitive object={mesh} />
}

// Image-based lighting: a soft studio-style environment map gives the paint, glass and metal something to reflect.
export function IBL() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new PMREMGenerator(gl)
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = tex
    scene.environmentIntensity = 0.1
    return () => { scene.environment = null; tex.dispose(); pm.dispose() }
  }, [gl, scene])
  return null
}

export default function LondonRain() {
  const group = useRef()
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    camera.position.x = 2.4 + Math.sin(t * 0.13) * 0.2   // seen from a little to his right, still looking at him in the middle
    camera.position.z = 7 - (0.5 + 0.5 * Math.sin(t * 0.07)) * 0.5
    camera.rotation.y = 0.125 + Math.sin(t * 0.1) * 0.008
    camera.position.y = 1.2 + Math.sin(t * 0.21) * 0.03
  })
  return (
    <group ref={group}>
      <IBL />
      <Sky /><Moon /><City /><Tower />
      {LAMPS.map(([x, z]) => <Lamp key={x} x={x} z={z} />)}
      <hemisphereLight args={['#7e8ad8', '#1b1236', 1.4]} />
      <directionalLight position={[3, 6, 8]} intensity={1.1} color="#ffd9a8" />
      <Road /><Pavements /><Terrace /><Streetlights />
      {/* warm light from the lamps, so the passing cars and buses pick it up */}
      {[-9, 0, 9].map((x) => <pointLight key={x} position={[x, 3, -11.6]} intensity={26} distance={15} decay={2} color="#ffb06a" />)}
      <RealBus url={busUrl} lane={LANE.east} dir={1} speed={3.2} offset={50} span={130} scale={0.62} />
      <RealBus url={busUrl} lane={LANE.west} dir={-1} speed={2.8} offset={105} span={130} scale={0.62} />
      <RealTaxi url={taxiUrl} lane={LANE.east} dir={1} speed={4.4} offset={95} span={130} scale={0.85} />
      <RealMini url={miniUrl} lane={LANE.west} dir={-1} speed={5} offset={20} span={130} scale={0.85} />
      <WetGround />
      <Rain />
    </group>
  )
}
