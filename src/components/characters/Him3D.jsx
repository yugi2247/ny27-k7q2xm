import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { KISS_YAW, KISS_T, kissTime, smooth } from '../../animations/kiss'
import SafeCanvas, { COARSE } from './SafeCanvas'
import CharLight from './CharLight'
import { shrinkTextures } from '../../animations/shrink'
import Blob from './Blob'
import { Box3, Color, CylinderGeometry, ExtrudeGeometry, MathUtils, Mesh, MeshStandardMaterial, Shape, SkinnedMesh, BufferGeometry, BufferAttribute, Float32BufferAttribute, CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import modelUrl from '../../assets/me.glb?url'
import bagUrl from '../../assets/models/bag.glb?url'
import { AvatarLoader } from '../../animations/AvatarLoader'
import { aim, collectBones, turn } from '../../animations/pose'
import { createRig } from '../../animations/clips'
import Him from './Him'
import { Fallback } from './Fallback'

useLoader.preload(AvatarLoader, modelUrl)

const heart = new Shape()
heart.moveTo(0, -0.022)
heart.bezierCurveTo(-0.045, 0.008, -0.022, 0.036, 0, 0.012)
heart.bezierCurveTo(0.022, 0.036, 0.045, 0.008, 0, -0.022)

// the recorded head and neck movement is eased back towards straight, so heads don't swing about
const calm = (bone, amount) => bone.quaternion.slerp(bone.userData.rest, amount)
const hand = new Vector3()
const handB = new Vector3()
const handC = new Vector3()

const caseShape = (() => {
  const w = 0.2, h = 0.31, r = 0.06
  const sh = new Shape()
  sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r)
  sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h)
  sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h)
  return new ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 8 })
})()

// The real hard-shell trolley case (GLB). It rides in the same rig as the drawn case below, which stays as the fallback until the model has loaded.
function BagModel({ onReady }) {
  const gltf = useLoader(AvatarLoader, bagUrl)
  const node = useMemo(() => {
    const n = gltf.scene.clone(true); n.traverse((o) => { o.userData.noShadow = true; o.castShadow = false; o.receiveShadow = false; if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.alphaTest = 0; m.side = 0 }) })
    n.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.isMeshStandardMaterial) m.envMapIntensity = 1.2 }) })
    const box = new Box3().setFromObject(n), h = box.max.y - box.min.y
    const k = 0.98 / h
    n.scale.multiplyScalar(k)
    const b2 = new Box3().setFromObject(n), c = b2.getCenter(new Vector3())
    n.position.set(-c.x, -b2.min.y + 0.01, -c.z)
    return n
  }, [gltf])
  useEffect(() => { onReady?.() }, [onReady])
  return <primitive object={node} />
}

// A navy hard-shell trolley case: rounded body, ribs, gold corners, spinner wheels, telescopic handle.
function Suitcase({ box, rod, wheels }) {
  const [ready, setReady] = useState(false)
  const gold = { color: '#e8b23d', metalness: 0.6, roughness: 0.3 }
  const dark = { color: '#0f172a', roughness: 0.5 }
  const wheel = [[-0.19, 0.095], [0.19, 0.095], [-0.19, -0.095], [0.19, -0.095]]
  return (
    <group ref={box}>
      <Suspense fallback={null}><BagModel onReady={() => setReady(true)} /></Suspense>
      <group visible={!ready}>{wheel.map(([x, z], i) => (
        <group key={i} position={[x, 0.034, z]} ref={(g) => { if (wheels) wheels.current[i] = g }}>
          <mesh position={[0, 0.036, 0]}><boxGeometry args={[0.05, 0.03, 0.05]} /><meshStandardMaterial color="#1a1d24" roughness={0.5} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.034, 0.034, 0.028, 18]} /><meshStandardMaterial color="#14161b" roughness={0.6} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.016, 0.016, 0.032, 12]} /><meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} /></mesh>
        </group>
      ))}</group>
      <group visible={!ready}>
      <group position={[0, 0.41, 0]}>
        <mesh geometry={caseShape} position={[0, 0, -0.05]}><meshStandardMaterial color="#244a78" roughness={0.38} metalness={0.15} /></mesh>
        {[-0.14, -0.07, 0, 0.07, 0.14].map((x) => [0.1, -0.1].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0, z * 1.0 + (z > 0 ? 0.04 : -0.04)]}><boxGeometry args={[0.022, 0.5, 0.014]} /><meshStandardMaterial color="#2f5d94" roughness={0.4} /></mesh>
        )))}
        {[0.17, -0.17].map((x) => [0.27, -0.27].map((y) => <mesh key={`${x}${y}`} position={[x, y, 0]}><boxGeometry args={[0.07, 0.07, 0.19]} /><meshStandardMaterial {...gold} /></mesh>))}
        <mesh position={[0, 0.02, 0.13]}><boxGeometry args={[0.4, 0.03, 0.012]} /><meshStandardMaterial {...gold} /></mesh>
        <mesh position={[0, 0.02, -0.13]}><boxGeometry args={[0.4, 0.03, 0.012]} /><meshStandardMaterial {...gold} /></mesh>
        <mesh position={[0, 0.335, 0]}><boxGeometry args={[0.16, 0.035, 0.05]} /><meshStandardMaterial {...dark} /></mesh>
        <mesh position={[0, 0, 0.145]}><boxGeometry args={[0.1, 0.06, 0.008]} /><meshStandardMaterial color="#d9d2c0" roughness={0.6} /></mesh>
      </group>
      </group>
      {/* the drawn handle is only the stand-in until the real case (with its own handle) has loaded */}
      <group ref={rod} visible={!ready}>
        {[-0.07, 0.07].map((x) => <mesh key={x} position={[x, 0.5, 0]}><boxGeometry args={[0.014, 1, 0.014]} /><meshStandardMaterial color="#aab2c0" metalness={0.8} roughness={0.3} /></mesh>)}
        <mesh position={[0, 1, 0]}><boxGeometry args={[0.2, 0.028, 0.035]} /><meshStandardMaterial {...dark} /></mesh>
      </group>
    </group>
  )
}

// A small velvet box, drawn larger than life so it reads on a phone.
const RING_UP = 0.025, RING_FWD = 0.08
function RingBox({ lid }) {
  const gold = { color: '#f0b93a', metalness: 0.85, roughness: 0.25, emissive: '#6b4300', emissiveIntensity: 0.4 }
  return (
    <group scale={1.9}>
      <mesh><boxGeometry args={[0.07, 0.04, 0.07]} /><meshStandardMaterial color="#6a0f2e" roughness={0.8} /></mesh>
      <mesh position={[0, 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.014, 0.0045, 8, 20]} /><meshStandardMaterial {...gold} /></mesh>
      <mesh position={[0, 0.05, 0]}><octahedronGeometry args={[0.0085]} /><meshStandardMaterial color="#ffffff" emissive="#cfe8ff" emissiveIntensity={1.6} /></mesh>
      <group ref={lid} position={[0, 0.02, -0.035]}>
        <mesh position={[0, 0.01, 0.035]}><boxGeometry args={[0.072, 0.02, 0.072]} /><meshStandardMaterial color="#7d1238" roughness={0.8} /></mesh>
      </group>
    </group>
  )
}


// His jacket, jeans and the cream tee are painted into the avatar's texture (tools/outfit_him.py). What a
// texture can't do is added here: white sneakers, and the jacket's long sleeves.
// the sleeves' suede: the same brown and the same fine grain as the jacket's texture
const suedeMap = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'); const d = g.createImageData(128, 128)
  for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - 0.5) * 22; d.data[i] = 112 + n; d.data[i + 1] = 80 + n * 0.8; d.data[i + 2] = 56 + n * 0.6; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0)
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = SRGBColorSpace
  return t
})()
const suede = new MeshStandardMaterial({ color: '#ebe6e2', map: suedeMap, roughness: 1, metalness: 0 })
const rib = new MeshStandardMaterial({ color: '#58402e', roughness: 0.95 })
function dress(scene, bones) {
  scene.traverse((o) => {
    if (o.isMesh && o.material?.name === 'avaturn_shoes_0_material') { o.material = o.material.clone(); o.material.color = new Color('#f6f6f4'); o.material.map = null; o.material.roughness = 0.55; o.material.metalness = 0 }
  })
  scene.updateWorldMatrix(true, true)
  const tube = (bone, child, t0, t1, r0, r1, material) => {
    const a = bone.getWorldPosition(new Vector3()), c = child.getWorldPosition(new Vector3())
    const p0 = a.clone().lerp(c, t0), p1 = a.clone().lerp(c, t1)
    const m = new Mesh(new CylinderGeometry(r1, r0, p0.distanceTo(p1), 24, 1, false), material)
    m.position.copy(p0).add(p1).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), p1.clone().sub(p0).normalize())
    scene.add(m); m.updateWorldMatrix(true, false); bone.attach(m)
    return m
  }
  // the jacket sleeves are one piece: a copy of the arm's skin, a little larger and brown, bending with the same bones
  const body = []
  scene.traverse((o) => { if (o.isSkinnedMesh && o.material?.name === 'avaturn_body_material') body.push(o) })
  for (const o of body) {
    const g = o.geometry, sk = o.skeleton
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, nor = g.attributes.normal
    const idx = new Map()
    for (const side of ['Left', 'Right']) idx.set(side, [sk.bones.indexOf(bones[`${side}Arm`]), sk.bones.indexOf(bones[`${side}ForeArm`]), sk.bones.indexOf(bones[`${side}Shoulder`])].filter((n) => n >= 0))
    const sleeve = new Uint8Array(pos.count)
    for (let v = 0; v < pos.count; v++) {
      for (const [, ids] of idx) {
        let sum = 0
        for (let k = 0; k < 4; k++) if (ids.includes(si.getComponent(v, k))) sum += sw.getComponent(v, k)
        if (sum > 0.4) sleeve[v] = 1
      }
    }
    const keep = []
    const ix = g.index
    for (let t = 0; t < ix.count; t += 3) {
      const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2)
      if (sleeve[a] && sleeve[b] && sleeve[c]) keep.push(a, b, c)
    }
    const big = new Float32Array(pos.count * 3)
    // the sleeve starts hidden inside the tee's own sleeve (no thickness) and thickens smoothly down the forearm, so there is no ledge
    for (let v = 0; v < pos.count; v++) {
      // in the bind pose the arms point sideways, so |x| runs along the arm: no thickness at the top (hidden in the tee's sleeve), full thickness by the elbow
      const grow = 0.014 * MathUtils.smoothstep(Math.abs(pos.array[v * 3]), 0.3, 0.42)
      for (let k = 0; k < 3; k++) big[v * 3 + k] = pos.array[v * 3 + k] + nor.array[v * 3 + k] * grow
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(big, 3))
    geo.setAttribute('normal', nor)
    // the sleeve samples a clean patch deep inside the texture's own brown sleeve piece (the tee sleeve's cloth), well away from its edges, so colour, grain and fuzz match
    let jacket = suede
    scene.traverse((q) => { if (q.isMesh && q.material?.name === 'avaturn_look_0_material') jacket = q.material })
    const zig = (n) => Math.abs((((n % 1) + 1) % 1) * 2 - 1)
    const uv = new Float32Array(pos.count * 2)
    for (let v = 0; v < pos.count; v++) {
      const x = pos.array[v * 3], y = pos.array[v * 3 + 1], z = pos.array[v * 3 + 2]
      const ang = Math.atan2(z, y - 1.4) / Math.PI   // round the arm (it points sideways in the bind pose)
      uv[v * 2] = 0.745 + 0.09 * zig(Math.abs(x) * 9 + ang * 4.3); uv[v * 2 + 1] = 0.908 + 0.035 * zig(ang * 5.1 + Math.abs(x) * 7.7)
    }
    // unshare the triangles so none stretches the texture across the strip's seam (that showed up as dark specks)
    const n = keep.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4)
    for (let t = 0; t < n; t += 3) {
      const u0 = uv[keep[t] * 2], v0 = uv[keep[t] * 2 + 1]
      let wide = false
      for (let k = 1; k < 3; k++) if (Math.abs(uv[keep[t + k] * 2] - u0) > 0.04 || Math.abs(uv[keep[t + k] * 2 + 1] - v0) > 0.04) wide = true
      for (let k = 0; k < 3; k++) {
        const s0 = keep[t + k], d = t + k
        for (let c = 0; c < 3; c++) { P[d * 3 + c] = big[s0 * 3 + c]; N[d * 3 + c] = nor.array[s0 * 3 + c] }
        U[d * 2] = wide ? u0 : uv[s0 * 2]; U[d * 2 + 1] = wide ? v0 : uv[s0 * 2 + 1]
        for (let c = 0; c < 4; c++) { SI[d * 4 + c] = si.getComponent(s0, c); SW[d * 4 + c] = sw.getComponent(s0, c) }
      }
    }
    geo.setAttribute('position', new Float32BufferAttribute(P, 3))
    geo.setAttribute('normal', new Float32BufferAttribute(N, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(U, 2))
    geo.setAttribute('skinIndex', new BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new Float32BufferAttribute(SW, 4))
    const m = new SkinnedMesh(geo, jacket)
    m.bind(sk, o.bindMatrix)
    m.frustumCulled = false
    o.parent.add(m)
  }
  for (const side of ['Left', 'Right']) {
    tube(bones[`${side}ForeArm`], bones[`${side}Hand`], 0.8, 0.98, 0.05, 0.048, rib)    // ribbed cuff
  }
}

function Avatar({ pose, walking, look, tilt, envelope, suitcase, ring, ringOpen, wet = false }) {
  const { scene } = useLoader(AvatarLoader, modelUrl)
  shrinkTextures(scene)
  const bones = useMemo(() => { const b = collectBones(scene); dress(scene, b); return b }, [scene])
  const rig = useMemo(() => createRig(scene, bones), [scene, bones])
  // rain: everything he wears slowly darkens and turns glossy, and beads of water sit on his hair and shoulders and trickle down
  const wetMats = useMemo(() => {
    const list = new Map()
    scene.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.isMeshStandardMaterial && !list.has(m)) list.set(m, { c: m.color.clone(), r: m.roughness, e: m.envMapIntensity ?? 1, skin: /skin|body|head|face/i.test(m.name || '') }) }) })
    for (const m of [suede, rib]) list.set(m, { c: m.color.clone(), r: m.roughness, e: m.envMapIntensity ?? 1, skin: false })
    return list
  }, [scene])
  const beads = useRef(null)
  const beadSeed = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ a: ['Head', 'Head', 'LeftShoulder', 'RightShoulder', 'Spine2', 'Neck'][i % 6], x: (Math.sin(i * 12.9) * 0.5), y: (Math.cos(i * 7.7) * 0.5), z: (Math.sin(i * 3.3 + 1) * 0.5), ph: (i * 0.37) % 1, sp: 0.35 + (i % 5) * 0.08 })), [])
  const group = useRef(null)
  const letter = useRef(null)
  const ringRef = useRef(null)
  const lid = useRef(null)
  const w = useRef({ lid: 0, yaw: 0, look: 0, up: 0, emb: 0 })
  const box = useRef(null)
  const caseShadow = useRef(null)
  const shades = useRef(null)
  const rod = useRef(null)
  const wheels = useRef([])
  const bpos = useRef(new Vector3(-0.3, 0, -0.5))
  const hpos = useRef(new Vector3(-0.25, 0.8, 0))
  const up = useRef(new Vector3())
  const grip = useRef(new Vector3())
  const dbg = useRef(null)
  const handA = useRef(new Vector3())
  const chest = useRef(new Vector3())

  useFrame((_, dt) => {
    const s = w.current
    const kt = pose === 'kiss' ? kissTime() : -1
    const ease = (key, goal, speed = 5) => { s[key] = MathUtils.damp(s[key], goal, speed, dt) }
    ease('yaw', walking ? 0.7 : pose === 'offer' || pose === 'kneel' ? 0.85 : pose === 'kiss' ? KISS_YAW : 0.12, 4)
    // to look at her he turns his head by whatever his body hasn't already turned (she is about 0.5 rad to his side)
    ease('look', look[0] > 0 ? MathUtils.clamp((0.5 - s.yaw) / 1.1, -0.3, 0.5) : 0, 3)
    ease('up', look[1] < 0 ? 1 : 0, 2)
    group.current.rotation.y = s.yaw

    // body: recorded motion clips
    const clipName = walking ? (suitcase ? 'Walking:L' : 'Walking') : pose === 'wave' ? 'Waving:L' : pose === 'kneel' ? 'Praying@2.4' : pose === 'offer' ? 'Reaching Out' : pose === 'clap' ? 'Victory Idle' : pose === 'cheer' ? 'Joyful Jump' : pose === 'kiss' && kt >= KISS_T.clip ? 'Kiss_1:F@3.8' : 'Breathing Idle'
    if (import.meta.env.DEV && window.__kt != null && pose === 'kiss') { const c = ['Kiss_1:F@3.8', Math.min(3.8, Math.max(0, (kt - KISS_T.clip) / 1000))]; if (dbg.current?.[1] !== c[1]) { dbg.current = c; rig.pose(...c) } rig.restore() }
    else if (import.meta.env.DEV && window.__clip) { if (dbg.current !== window.__clip) { dbg.current = window.__clip; rig.pose(...window.__clip) } rig.restore() }
    else { rig.play(clipName, { once: (pose === 'offer' || pose === 'kneel' || pose === 'kiss') && !walking, speed: walking ? 1.05 : 1 }); rig.update(dt) }

    scene.updateWorldMatrix(true, true)
    s.drop = rig.drop() // tracked every frame: any lag would show as floating or sinking
    group.current.position.y = -s.drop
    if (pose === 'kneel') {
      // kneeling: the knee of his jeans rests on the ground (the toes tuck up behind him)
      const kneeY = Math.min(bones.LeftLeg.getWorldPosition(hand).y, bones.RightLeg.getWorldPosition(handB).y)
      s.sink = MathUtils.clamp(kneeY - 0.055, 0, 0.12) * smooth(0.26 - kneeY, 0, 0.1)
    } else s.sink = 0
    group.current.position.y -= s.sink
    s.frames = (s.frames ?? 0) + 1
    group.current.visible = s.frames > 3
    if (shades.current) shades.current.visible = group.current.visible
    if (import.meta.env.DEV) { window.__him = { scene, bones, group: group.current }; window.__himlow = () => new Box3().setFromObject(scene, true).min.y }
    if (suitcase && walking && !ring) {
      const before = bones.RightArm.quaternion.clone(), beforeF = bones.RightForeArm.quaternion.clone()
      aim(scene, bones.RightArm, bones.RightForeArm, -0.18, -1, -0.28)
      aim(scene, bones.RightForeArm, bones.RightHand, -0.1, -1, -0.2)
      const k = 1
      const ta = bones.RightArm.quaternion.clone(), tf = bones.RightForeArm.quaternion.clone()
      bones.RightArm.quaternion.copy(before).slerp(ta, k); bones.RightForeArm.quaternion.copy(beforeF).slerp(tf, k)
    }
    // proposing: forearms level, hands flat and together, the box resting on them
    s.kn = MathUtils.damp(s.kn ?? 0, pose === 'kneel' ? 1 : 0, 4, dt)
    if (s.kn > 0.01) {
      scene.updateWorldMatrix(true, true)
      const names = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']
      const before = names.map((n) => bones[n].quaternion.clone())
      aim(scene, bones.LeftArm, bones.LeftForeArm, 0.15, -0.8, 0.55)
      aim(scene, bones.LeftForeArm, bones.LeftHand, -0.5, 0.05, 0.85)
      aim(scene, bones.RightArm, bones.RightForeArm, -0.15, -0.8, 0.55)
      aim(scene, bones.RightForeArm, bones.RightHand, 0.5, 0.05, 0.85)
      names.forEach((n, i) => { const target = bones[n].quaternion.clone(); bones[n].quaternion.copy(before[i]).slerp(target, s.kn) })
    }
    // the kiss: both arms wrap round her waist and back
    s.emb = smooth(kt, 1500, 3800)
    const lean = smooth(kt, KISS_T.clip, KISS_T.kissFrom + 600)
    // heads: he dips towards her, she tips up; opposite tilts keep the noses apart; a slow breath keeps them alive
    const kin = smooth(kt, KISS_T.kissFrom, KISS_T.kissTo) * (1 - smooth(kt, KISS_T.partFrom, KISS_T.partTo))
    const breathe = Math.sin(kt / 850) * 0.012 * smooth(kt, 4000, 5000)
    if (s.emb > 0.01) {
      scene.updateWorldMatrix(true, true)
      const names = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']
      const before = names.map((n) => bones[n].quaternion.clone())
      aim(scene, bones.LeftArm, bones.LeftForeArm, 0.1, -1, -0.12) // far arm hangs behind his own body, out of sight
      aim(scene, bones.LeftForeArm, bones.LeftHand, 0.05, -1, -0.1)
      aim(scene, bones.RightArm, bones.RightForeArm, -0.35, -0.85, 0.35)
      aim(scene, bones.RightForeArm, bones.RightHand, 0.85, -0.3, 0.4)
      names.forEach((n, i) => { const target = bones[n].quaternion.clone(); bones[n].quaternion.copy(before[i]).slerp(target, s.emb) })
    }
    calm(bones.Neck, 0.45); calm(bones.Head, 0.5)
    // eye contact and head tilt are layered on top of the recorded motion
    turn(scene, bones.Neck, 0, 1, 0, s.look * 0.5)
    turn(scene, bones.Head, 0, 1, 0, s.look * 0.6)
    turn(scene, bones.Head, 0, 0, 1, -tilt * 0.02)
    turn(scene, bones.Neck, 1, 0, 0, 0.03 * kin)
    turn(scene, bones.Head, 1, 0, 0, -0.28 * s.up + 0.1 * s.emb + (0.03 + breathe) * kin)
    turn(scene, bones.Head, 0, 0, 1, 0.2 * kin)

    // the envelope or ring box rides in whichever hand is reaching out
    scene.updateWorldMatrix(true, true)
    bones.LeftHandMiddle1.getWorldPosition(hand)
    bones.RightHandMiddle1.getWorldPosition(handA.current)
    bones.Spine2.getWorldPosition(chest.current)
    if (handA.current.distanceTo(chest.current) > hand.distanceTo(chest.current)) hand.copy(handA.current)
    bones.RightHandMiddle1.getWorldPosition(handB)
    bones.LeftHandMiddle1.getWorldPosition(handC)
    handB.add(handC).multiplyScalar(0.5) // between both hands
    letter.current.visible = !ring && (envelope || pose === 'offer')
    letter.current.position.set(hand.x, hand.y - 0.01, hand.z + 0.07)
    ringRef.current.visible = ring && pose === 'kneel'
    ringRef.current.position.set(handB.x, handB.y + RING_UP, handB.z + RING_FWD)
    ringRef.current.rotation.y = group.current.rotation.y
    // he pulls a wheeled case behind him: handle up to his right hand, wheels on the floor
    if (box.current) {
      scene.updateWorldMatrix(true, true)
      bones.RightHandMiddle1.getWorldPosition(grip.current)
      group.current.worldToLocal(grip.current)
      const down = !walking // standing: hands off, the case stands upright beside him
      const H = down ? { x: -0.64, y: 0.86, z: -0.03 } : grip.current
      const B = down ? { x: -0.64, z: -0.03 } : { x: grip.current.x - 0.17, z: grip.current.z - (walking ? 0.52 : 0.3) }   // well clear of his legs
      const k = down ? 5 : 10
      hpos.current.x = MathUtils.damp(hpos.current.x, H.x, k, dt)
      hpos.current.y = MathUtils.damp(hpos.current.y, H.y, k, dt)
      hpos.current.z = MathUtils.damp(hpos.current.z, H.z, k, dt)
      bpos.current.x = MathUtils.damp(bpos.current.x, B.x, k, dt)
      bpos.current.z = MathUtils.damp(bpos.current.z, B.z, k, dt)
      box.current.position.set(bpos.current.x, 0, bpos.current.z)
      if (caseShadow.current) { box.current.getWorldPosition(up.current); caseShadow.current.position.set(up.current.x, 0.004, up.current.z) }
      const dx = hpos.current.x - bpos.current.x, dy = Math.max(hpos.current.y, 0.3), dz = hpos.current.z - bpos.current.z
      const len = Math.hypot(dx, dy, dz)
      box.current.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dx / len, dy / len, dz / len))
      const sc = walking && !down ? MathUtils.clamp(len / 0.98, 0.9, 1.12) : 1
      box.current.scale.setScalar(sc)   // the case's own handle top lands in his hand
      // when the case leans back its lower corners would dip under the floor: lift it by exactly that much, so the wheels stay on the ground
      box.current.position.y = 0.035 + Math.sin(Math.acos(MathUtils.clamp(dy / len, -1, 1))) * 0.17 * sc   // 3.5 cm clear of the soft floor shadow, which would otherwise cut into the case
      if (walking && !down) {
        wheels.current.forEach((wh) => { if (wh) wh.rotation.x -= dt * 9 })
        box.current.rotateZ(Math.sin(performance.now() / 95) * 0.012)
      }
      rod.current.scale.y = Math.max(len - 0.72, 0.02)
      rod.current.position.y = 0.72
      rod.current.children[2].scale.y = 1 / rod.current.scale.y
    }
    // wetness: builds up over ~15 s of rain, dries again once he is indoors
    s.wet = MathUtils.damp(s.wet ?? 0, wet ? 1 : 0, wet ? 0.18 : 0.5, dt)
    if (Math.abs((s.wetApplied ?? -1) - s.wet) > 0.004) {
      s.wetApplied = s.wet
      wetMats.forEach((o, m) => { const k = o.skin ? 0.1 : 0.34; m.color.copy(o.c).multiplyScalar(1 - k * s.wet); m.roughness = MathUtils.lerp(o.r, o.skin ? 0.38 : 0.3, 0.75 * s.wet); m.envMapIntensity = o.e * (1 + 0.9 * s.wet) })
    }
    if (beads.current) {
      beads.current.visible = s.wet > 0.15
      if (beads.current.visible) {
        const t = performance.now() / 1000, a = new Vector3()
        beads.current.children.forEach((b, i) => {
          const d = beadSeed[i], bone = bones[d.a]
          if (!bone) return
          bone.getWorldPosition(a); group.current.worldToLocal(a)
          const u = (t * d.sp + d.ph) % 1, drip = d.a === 'Head' || d.a === 'Neck' ? u * u * 0.16 : u * u * 0.07
          b.position.set(a.x + d.x * (d.a === 'Head' ? 0.15 : 0.12), a.y + (d.a === 'Head' ? 0.05 : 0.04) + d.y * 0.1 - drip, a.z + d.z * 0.14 + 0.05)
          b.scale.setScalar(0.004 + 0.004 * (1 - u) * s.wet)
        })
      }
    }
    s.lid = MathUtils.damp(s.lid, ringOpen ? 1 : 0, 4, dt)
    lid.current.rotation.x = -s.lid * 1.9
  })

  return (
    <>
      <group ref={group}><primitive object={scene} />
        <group ref={beads} visible={false}>{beadSeed.map((_, i) => <mesh key={i}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#d8ecff" roughness={0.04} metalness={0.1} transparent opacity={0.8} emissive="#3a5a8a" emissiveIntensity={0.5} /></mesh>)}</group>{suitcase && <Suitcase box={box} rod={rod} wheels={wheels} />}</group>
      <group ref={shades}><Blob size={1.05} />
      {suitcase && <Blob blobRef={caseShadow} size={0.75} opacity={0.75} />}</group>
      <group ref={ringRef} visible={false}><RingBox lid={lid} /></group>
      <group ref={letter}>
        <mesh><boxGeometry args={[0.21, 0.14, 0.008]} /><meshStandardMaterial color="#fff0d2" emissive="#8a6a30" emissiveIntensity={0.55} /></mesh>
        <mesh position={[0, -0.004, 0.006]}><shapeGeometry args={[heart]} /><meshBasicMaterial color="#c4123f" /></mesh>
      </group>
    </>
  )
}

export default function Him3D(props) {
  const spare = <Him {...props} />
  return (
    <Fallback spare={spare}>
      <div className="model" role="img" aria-label="Me, as a 3D character">
        {/* framed so his feet and head line up with her drawing */}
        <SafeCanvas
          shadows="percentage"
          resize={{ offsetSize: true }}
          camera={{ fov: 21.6, position: [0, 1.33, 7.45] }}
          onCreated={({ camera }) => camera.lookAt(0, 1.33, 0)}
          gl={{ alpha: true, antialias: !COARSE, powerPreference: 'low-power' }}
        >
          <hemisphereLight args={['#ffe9dc', '#38306a', 2]} />
          <directionalLight position={[1.5, 2.5, 3]} intensity={1.7} color="#ffe2bd" />
          <directionalLight position={[-3, 2, -2]} intensity={2.2} color="#ff7aa8" />
          <CharLight />
          <Suspense fallback={null}>
            <Avatar {...props} />
          </Suspense>
        </SafeCanvas>
      </div>
    </Fallback>
  )
}
