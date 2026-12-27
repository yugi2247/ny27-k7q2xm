import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { KISS_YAW, KISS_T, kissTime, smooth } from '../../animations/kiss'
import SafeCanvas, { COARSE } from './SafeCanvas'
import { shrinkTextures } from '../../animations/shrink'
import Blob from './Blob'
import { Box3, Color, CylinderGeometry, Mesh, MeshStandardMaterial, MathUtils, Shape, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three'
import { AvatarLoader } from '../../animations/AvatarLoader'
import { aim, collectBones, turn } from '../../animations/pose'
import { createRig } from '../../animations/clips'
import modelUrl from '../../assets/her.glb?url'
import { Fallback } from './Fallback'
import Chetu from './Chetu'
import ChetuShoulder from './ChetuShoulder'

useLoader.preload(AvatarLoader, modelUrl)

const gold = new MeshStandardMaterial({ color: '#f0b93a', metalness: 0.85, roughness: 0.28, emissive: '#6b4300', emissiveIntensity: 0.35 })
const red = new MeshStandardMaterial({ color: '#c4123f', roughness: 0.45 })
const bindi = new MeshStandardMaterial({ color: '#8a0a2a', roughness: 0.5 })

const heart = new Shape()
heart.moveTo(0, -0.022)
heart.bezierCurveTo(-0.045, 0.008, -0.022, 0.036, 0, 0.012)
heart.bezierCurveTo(0.022, 0.036, 0.045, 0.008, 0, -0.022)

// Avaturn only offers its own clothes, so her maroon colour, skin tone and gold jewellery are added here.
// Each piece is placed on the rest pose and then attached to a bone, so it follows the movement.
const NECK_Y = 1.478, NECK_DROP = 0.07, NECK_Z = 0
function dress(scene, bones) {
  const tint = { avaturn_shoes_0_material: '#f6f6f4', avaturn_body_material: '#ecc3a8' }
  scene.traverse((o) => {
    if (o.isMesh && tint[o.material?.name]) { o.material = o.material.clone(); o.material.color = new Color(tint[o.material.name]); if (o.material.name === 'avaturn_shoes_0_material') { o.material.map = null; o.material.roughness = 0.55; o.material.metalness = 0 } }
  })
  scene.updateWorldMatrix(true, true)
  const add = (bone, mesh, [x, y, z], rotate) => {
    mesh.position.set(x, y, z)
    if (rotate) mesh.rotation.set(...rotate)
    scene.add(mesh)
    mesh.updateWorldMatrix(true, false)
    bone.attach(mesh)
  }
  const ear = (side) => add(bones.Head, new Mesh(new SphereGeometry(0.013, 16, 12), gold), [side * 0.074, 1.648, -0.012]) &&
    add(bones.Head, new Mesh(new CylinderGeometry(0.005, 0.013, 0.04, 10), gold), [side * 0.074, 1.615, -0.012])
  ear(1); ear(-1)
  add(bones.Head, new Mesh(new SphereGeometry(0.005, 12, 10), bindi), [0, 1.708, 0.084])
  // a necklace that hangs in a soft U on the collarbones: high at the back, lowest at the front
  const chain = new CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    const front = Math.cos(a / 2) ** 2 // 1 at the front, 0 at the back
    const r = 0.056 + 0.016 * front
    return new Vector3(r * Math.sin(a), NECK_Y - NECK_DROP * front, r * Math.cos(a))
  }), true)
  add(bones.Neck, new Mesh(new TubeGeometry(chain, 72, 0.0032, 6, true), gold), [0, 0, 0])
  add(bones.Neck, new Mesh(new SphereGeometry(0.011, 12, 10), gold), [0, NECK_Y - NECK_DROP - 0.006, 0.072 + NECK_Z])
}

const calm = (bone, amount) => bone.quaternion.slerp(bone.userData.rest, amount)
const mid = new Vector3()
const tmp = new Vector3()

const CURL = 0.7
function Avatar({ pose, back, look, tilt, letter }) {
  const { scene } = useLoader(AvatarLoader, modelUrl)
  shrinkTextures(scene)
  const bones = useMemo(() => {
    const b = collectBones(scene)
    dress(scene, b)
    return b
  }, [scene])
  const rig = useMemo(() => createRig(scene, bones), [scene, bones])
  const group = useRef(null)
  const shades = useRef(null)
  const paper = useRef(null)
  const w = useRef({ hold: 0, back: 0, look: 0, up: 0, yb: -0.14, emb: 0 })

  const dbg = useRef(null)
  const feetBase = useRef(null) // her feet's clean pose: a finished clip stops rewriting still bones, so a tweak would otherwise pile up each frame
  useFrame((_, dt) => {
    const s = w.current
    const kt = pose === 'kiss' ? kissTime() : -1
    const ease = (key, goal, speed = 4) => { s[key] = MathUtils.damp(s[key], goal, speed, dt) }
    ease('hold', pose === 'hold' ? 1 : 0, 3)
    s.emb = smooth(kt, KISS_T.armsFrom, KISS_T.armsTo)
    const kin = smooth(kt, KISS_T.kissFrom, KISS_T.kissTo) * (1 - smooth(kt, KISS_T.partFrom, KISS_T.partTo))
    const breathe = Math.sin(kt / 850 + 1) * 0.012 * smooth(kt, 4000, 5000)
    ease('back', back ? 1 : 0, 2.2)
    ease('yb', pose === 'take' ? -0.8 : pose === 'gasp' ? -0.5 : pose === 'kiss' ? -KISS_YAW : -0.14, 3)
    // she turns her head by whatever her body hasn't already turned (he is about 0.5 rad to her side)
    ease('look', look[0] < 0 && s.back < 0.5 ? MathUtils.clamp((-0.5 - s.yb) / 1.1, -0.5, 0.3) : 0, 3)
    ease('up', look[1] < 0 ? 1 : 0, 2)
    group.current.rotation.y = MathUtils.lerp(s.yb, 2.15, s.back)

    // body: recorded motion clips
    if (import.meta.env.DEV && window.__kt != null && pose === 'kiss') { const c = ['Kiss:F', Math.min(3.7, Math.max(0, (kt - KISS_T.clip) / 1000))]; if (dbg.current?.[1] !== c[1]) { dbg.current = c; rig.pose(...c) } rig.restore() } else if (import.meta.env.DEV && window.__clipH) { if (dbg.current !== window.__clipH) { dbg.current = window.__clipH; rig.pose(...window.__clipH) } rig.restore() } else {
    const clip = { wave: 'Waving:R', take: 'Reaching Out', gasp: 'Surprised', cheer: 'Joyful Jump', clap: 'Victory Idle', kiss: kt >= KISS_T.clip ? 'Kiss:F' : 'Breathing Idle' }[pose] ?? 'Breathing Idle'
    rig.play(clip, { once: pose === 'take' || pose === 'gasp' || pose === 'kiss' })
    rig.update(dt) }

    scene.updateWorldMatrix(true, true)
    s.drop = rig.drop() // tracked every frame: any lag would show as floating or sinking
    group.current.position.y = -s.drop
    s.frames = (s.frames ?? 0) + 1
    group.current.visible = s.frames > 3
    if (shades.current) shades.current.visible = group.current.visible
    if (import.meta.env.DEV) { window.__her = { scene, group: group.current }; window.__herlow = () => new Box3().setFromObject(scene, true).min.y }

    // holding the letter to her heart: her arms are eased from the recorded pose into hands-at-chest
    if (s.hold > 0.01) {
      scene.updateWorldMatrix(true, true)
      const names = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']
      const before = names.map((n) => bones[n].quaternion.clone())
      const point = (name, child, x, y, z) => aim(scene, bones[name], bones[child], x, y, z)
      point('LeftArm', 'LeftForeArm', 0.1, -1, 0.42)
      point('LeftForeArm', 'LeftHand', -0.5, 0.45, 0.8)
      point('RightArm', 'RightForeArm', -0.1, -1, 0.42)
      point('RightForeArm', 'RightHand', 0.5, 0.45, 0.8)
      // fingers wrap round the edges of the paper
      for (const side of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) {
        const b = bones[`${side}Hand${f}${k}`]
        if (b) b.rotateZ((side === 'Left' ? 1 : -1) * CURL * s.hold * (k === 1 ? 0.8 : 1))
      }
      names.forEach((n, i) => { const target = bones[n].quaternion.clone(); bones[n].quaternion.copy(before[i]).slerp(target, s.hold) })
    }

    if (s.emb < 0.002) feetBase.current = null
    if (s.emb > 0.01) {
      scene.updateWorldMatrix(true, true)
      const names = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']
      const before = names.map((n) => bones[n].quaternion.clone())
      const point = (name, child, x, y, z) => aim(scene, bones[name], bones[child], x, y, z)
      point('LeftArm', 'LeftForeArm', 0.5, 0.1, 0.45)
      point('LeftForeArm', 'LeftHand', -0.55, 0.4, 0.45)
      point('RightArm', 'RightForeArm', -0.5, 0.1, 0.45)
      point('RightForeArm', 'RightHand', 0.55, 0.4, 0.45)
      names.forEach((n, i) => { const target = bones[n].quaternion.clone(); bones[n].quaternion.copy(before[i]).slerp(target, s.emb) })
      // she rises onto her toes to reach him
      if (!feetBase.current) feetBase.current = { Left: bones.LeftFoot.quaternion.clone(), Right: bones.RightFoot.quaternion.clone() }
      for (const side of ['Left', 'Right']) { bones[`${side}Foot`].quaternion.copy(feetBase.current[side]); turn(scene, bones[`${side}Foot`], 1, 0, 0, TIP * s.emb) }
      group.current.position.y = -s.drop + TIP_LIFT * s.emb
    }

    calm(bones.Neck, 0.45); calm(bones.Head, 0.5)
    // eye contact, looking away, and looking up at the fireworks, layered on top
    const away = s.back
    turn(scene, bones.Neck, 0, 1, 0, s.look * 0.5 - away * 0.55)
    turn(scene, bones.Head, 0, 1, 0, s.look * 0.6 - away * 0.8)
    turn(scene, bones.Head, 0, 0, 1, -tilt * 0.02)
    turn(scene, bones.Head, 1, 0, 0, -0.28 * s.up + 0.05 * s.hold - 0.12 * s.emb - (0.22 + breathe) * kin)
    turn(scene, bones.Head, 0, 0, 1, -0.2 * kin)

    scene.updateWorldMatrix(true, true)
    paper.current.visible = letter && s.hold > 0.6
    bones.LeftHand.getWorldPosition(mid)
    bones.RightHand.getWorldPosition(tmp)
    mid.add(tmp).multiplyScalar(0.5)
    paper.current.position.set(mid.x, mid.y + 0.07, mid.z + 0.1)
    paper.current.rotation.y = group.current.rotation.y
  })

  return (
    <>
      <group ref={group}><primitive object={scene} /></group>
      <group ref={shades}><Blob size={1} /></group>
      <mesh ref={paper}>
        <boxGeometry args={[0.19, 0.23, 0.006]} />
        <meshStandardMaterial color="#fff0d2" emissive="#8a6a30" emissiveIntensity={0.55} />
      </mesh>
    </>
  )
}

const TIP = -0.5 // how far her feet point down when she rises on tiptoe (radians)
const TIP_LIFT = 0.02 // and how far her body rises with them (metres)
export default function Her3D({ turnable, ...props }) {
  const spare = props.back ? <ChetuShoulder look={props.look} /> : <Chetu {...props} />
  return (
    <Fallback spare={spare}>
      <div className="model" role="img" aria-label="Chetu, as a 3D character">
        <SafeCanvas
          resize={{ offsetSize: true }}
          camera={{ fov: 21.6, position: [0, 1.33, 7.45] }}
          onCreated={({ camera }) => camera.lookAt(0, 1.33, 0)}
          gl={{ alpha: true, antialias: !COARSE, powerPreference: 'low-power' }}
        >
          <hemisphereLight args={['#ffe9dc', '#38306a', 2]} />
          <directionalLight position={[1.5, 2.5, 3]} intensity={1.7} color="#ffe2bd" />
          <directionalLight position={[-3, 2, -2]} intensity={2.2} color="#ff7aa8" />
          <Suspense fallback={null}>
            <Avatar {...props} />
          </Suspense>
        </SafeCanvas>
      </div>
    </Fallback>
  )
}
