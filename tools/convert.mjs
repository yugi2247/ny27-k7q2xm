// One-off: Mixamo FBX (without skin) -> compact JSON clips for the site.
import fs from 'node:fs'
import path from 'node:path'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
const [, , dir, out] = process.argv
const r = (n) => Math.round(n * 1e4) / 1e4
const res = {}
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.fbx'))) {
  const buf = fs.readFileSync(path.join(dir, f))
  const obj = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '')
  const clip = obj.animations[0]
  const tracks = []
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split('.')
    const name = bone.replace(/^mixamorig\d*:?/, '')
    const own = Array.from(t.times, r)
    if (prop === 'quaternion') tracks.push({ n: name, q: Array.from(t.values, r), t: own })
    else if (prop === 'position' && name === 'Hips') tracks.push({ n: name, p: Array.from(t.values, r), t: own })
  }
  const times = Array.from(clip.tracks[0].times, r)
  res[f.replace('.fbx', '')] = { d: r(clip.duration), times, tracks }
  console.log(f, 'dur', clip.duration.toFixed(2), 'frames', times.length, 'tracks', tracks.length, 'bones sample', tracks.slice(0, 3).map((t) => t.n).join(','))
}
fs.writeFileSync(out, JSON.stringify(res))
console.log('bytes', fs.statSync(out).size)
