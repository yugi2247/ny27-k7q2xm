import { Quaternion, Vector3 } from 'three'

// The avatar arrives in a T-pose with no animation clips, so we pose its skeleton ourselves.
// Directions are in the character's own space: +x his left, +y up, +z forward.
const a = new Vector3()
const b = new Vector3()
const q = new Quaternion()
const parent = new Quaternion()
const root = new Quaternion()

export function collectBones(model) {
  const bones = {}
  model.traverse((o) => {
    if (o.isSkinnedMesh) o.frustumCulled = false
    if (!o.isBone) return
    o.userData.rest ??= o.quaternion.clone()
    bones[o.name] = o
  })
  return bones
}

export function reset(bones) {
  for (const bone of Object.values(bones)) bone.quaternion.copy(bone.userData.rest)
}

// Rotate `bone` by a rotation given in world space.
function rotateWorld(bone, rotation) {
  bone.parent.getWorldQuaternion(parent)
  bone.quaternion.premultiply(parent).premultiply(rotation).premultiply(parent.invert())
  bone.updateWorldMatrix(false, true)
}

// Point the segment bone -> child along a direction.
export function aim(model, bone, child, x, y, z) {
  bone.updateWorldMatrix(true, true)
  bone.getWorldPosition(a)
  child.getWorldPosition(b)
  b.sub(a).normalize()
  model.getWorldQuaternion(root)
  a.set(x, y, z).normalize().applyQuaternion(root)
  rotateWorld(bone, q.setFromUnitVectors(b, a))
}

// Turn a bone about one of the character's axes.
export function turn(model, bone, x, y, z, angle) {
  if (!angle) return
  bone.updateWorldMatrix(true, false)
  model.getWorldQuaternion(root)
  a.set(x, y, z).applyQuaternion(root)
  rotateWorld(bone, new Quaternion().setFromAxisAngle(a, angle))
}

// A recorded clip that has reached its last frame stops rewriting bones whose value no longer changes, so a layered
// tweak applied every frame would pile up on itself. This keeps each tweaked bone's clean pose and puts it back
// at the start of every frame; call it right after the clip has been updated and before any tweak.
export function stabilise(bones, names, store) {
  for (const n of names) {
    const b = bones[n]
    if (!b) continue
    const e = store[n] ?? (store[n] = { base: b.quaternion.clone(), out: null })
    if (e.out && b.quaternion.angleTo(e.out) < 1e-6) b.quaternion.copy(e.base)
    else e.base.copy(b.quaternion)
  }
}
export function remember(bones, names, store) {
  for (const n of names) if (bones[n] && store[n]) store[n].out = (store[n].out ?? bones[n].quaternion.clone()).copy(bones[n].quaternion)
}
