import { Box3, AnimationClip, AnimationMixer, AnimationUtils, LoopOnce, LoopRepeat, Matrix4, QuaternionKeyframeTrack, VectorKeyframeTrack, Vector3 } from 'three'
import data from '../assets/clips.json'

// Mixamo motion-capture clips, played on the avatar's own skeleton (same bone names, prefix removed).
// Only the body's rotations are used, plus the hips' up-and-down bounce: the clips' forward drift is dropped
// because the story moves him across the screen itself.
export function createRig(scene, bones) {
  const mixer = new AnimationMixer(scene)
  const hips = bones.Hips
  const rest = hips.position.clone()
  const parentScale = hips.parent.getWorldScale(new Vector3()).y || 1
  const cache = new Map()
  let current = null
  let name = ''
  let snap = []

  const feet = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map((n) => bones[n]).filter(Boolean)
  const inv = new Matrix4()
  const p = new Vector3()
  // lowest foot, measured in the model's own space so moving the whole model doesn't change it
  // the real sole: lowest vertex of the shoes (cheap, ~5k vertices), falling back to the foot bones
  let shoes = null
  scene.traverse((n) => { if (n.isSkinnedMesh && /shoe|foot|sneaker/i.test(n.name)) shoes = n })
  const box = new Box3()
  function footY() {
    if (shoes) {
      scene.updateWorldMatrix(true, true)
      shoes.skeleton.update()
      box.setFromObject(shoes, true)
      return box.min.y - scene.getWorldPosition(p).y
    }
    return boneY()
  }
  function boneY() {
    scene.updateWorldMatrix(true, true)
    inv.copy(scene.matrixWorld).invert()
    let low = Infinity
    for (const f of feet) { f.getWorldPosition(p).applyMatrix4(inv); low = Math.min(low, p.y) }
    return low
  }

  // 'Kiss_1:F' keeps his legs and feet standing flat as in the idle pose; 'Waving:L' keeps only the left arm of a clip (the other arm stays relaxed); 'Praying@3' stops the clip after 3 s
  function clip(key) {
    if (cache.has(key)) return cache.get(key)
    const [full, until] = key.split('@')
    const [base, side] = full.split(':')
    const src = data[base]
    const idle = Object.fromEntries(data['Breathing Idle'].tracks.filter((t) => t.q).map((t) => [t.n, t.q.slice(0, 4)]))
    const armOf = (n) => /^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.exec(n)?.[1]
    const legOf = (n) => /^(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/.test(n)
    const keep = side === 'L' ? 'Left' : side === 'R' ? 'Right' : null
    const tracks = []
    for (const t of src.tracks) {
      if (t.q && side === 'F' && legOf(t.n) && idle[t.n]) {
        tracks.push(new QuaternionKeyframeTrack(`${t.n}.quaternion`, [0, src.d], [...idle[t.n], ...idle[t.n]]))
      } else if (t.q && keep && armOf(t.n) && armOf(t.n) !== keep) {
        tracks.push(new QuaternionKeyframeTrack(`${t.n}.quaternion`, [0, src.d], [...idle[t.n], ...idle[t.n]]))
      } else if (t.q) tracks.push(new QuaternionKeyframeTrack(`${t.n}.quaternion`, t.t, t.q))
      else if (t.p) {
        // the clip is in centimetres on a different body: turn the bounce into a fraction of this body's hip height
        const STAND = 91.5 // hip height of every Mixamo clip's standing pose, in cm
        const k = rest.y / STAND
        const values = []
        // the kiss clips are a pair: his step towards her (and hers towards him) is kept, so they start a little apart and meet in the middle
        const travel = base === 'Kiss_1' // his step in is kept (it carries his lean); her hips stay put so her feet don't slide
        for (let i = 0; i < t.p.length; i += 3) values.push(rest.x + (travel ? (t.p[i] - t.p[0]) * k : 0), rest.y + (t.p[i + 1] - STAND) * k, rest.z + (travel ? (t.p[i + 2] - t.p[2]) * k : 0))
        tracks.push(new VectorKeyframeTrack('Hips.position', t.t, values))
      }
    }
    let c = new AnimationClip(key, src.d, tracks)
    if (until) c = AnimationUtils.subclip(c, key, 0, Math.round(+until * 30), 30)
    cache.set(key, c)
    return c
  }
  void parentScale

  // Standing on tiptoe or floating happens when a clip made for another body is put on this one.
  // So every frame the model is lowered until its lowest foot touches the floor, except in clips where
  // he really leaves the ground (jumps), which use the lowest point of the whole clip instead.
  scene.updateWorldMatrix(true, true)
  const floor = shoes ? 0 : footY() // with real soles the model's own origin is the floor
  const AIR = ['Joyful Jump']
  const airShift = {}
  const calibrate = (key) => {
    const a = mixer.clipAction(clip(key)); a.play(); a.timeScale = 0
    let low = Infinity
    for (let i = 0; i < 24; i++) { a.time = (i / 24) * clip(key).duration; mixer.update(0); low = Math.min(low, footY()) }
    a.stop(); mixer.update(0)
    return low - floor
  }
  for (const key of AIR) airShift[key] = calibrate(key)

  return {
    // Fades into a clip. `once` plays it through and holds the last pose.
    play(key, { once = false, fade = 0.35, speed = 1 } = {}) {
      if (key === name) return
      const next = mixer.clipAction(clip(key))
      next.reset()
      next.setLoop(once ? LoopOnce : LoopRepeat, Infinity)
      next.clampWhenFinished = once
      next.timeScale = speed
      // the very first clip starts at full weight: fading in from nothing would show the stiff T-pose
      if (current) next.fadeIn(fade).play(); else next.play()
      if (current) current.fadeOut(fade)
      current = next
      name = key
    },
    update: (dt) => mixer.update(dt),
    // how far to lower the model right now so its feet are on the floor
    drop() { const base = name.split(/[:@]/)[0]; const f = footY() - floor; return base in airShift ? Math.min(airShift[base], f) : f },
    pose(key, time) { // for testing a single frame
      name = ''
      mixer.stopAllAction()
      const a = mixer.clipAction(clip(key)); a.play(); a.timeScale = 0; a.time = time; mixer.update(0)
      snap = Object.values(bones).map((b) => [b, b.quaternion.clone(), b.position.clone()])
    },
    restore() { for (const [b, q, p] of snap) { b.quaternion.copy(q); b.position.copy(p) } },
    get name() { return name },
  }
}
