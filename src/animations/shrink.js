// Phones have far less graphics memory than laptops. The avatars carry 1024px textures; at the size they are
// drawn, 512px looks the same and uses a quarter of the memory.
const done = new WeakSet()
export function shrinkTextures(scene, max = 512) {
  if (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches) return scene
  scene.traverse((o) => {
    const mats = o.isMesh ? [].concat(o.material) : []
    for (const m of mats) {
      for (const key in m) {
        const t = m[key]
        if (!t || !t.isTexture || done.has(t) || t.name === 'defaultMat_BaseColore') continue // her printed kurta keeps its full detail
        done.add(t)
        const img = t.image
        if (!img || !(img.width > max)) continue
        const c = document.createElement('canvas')
        c.width = c.height = max
        c.getContext('2d').drawImage(img, 0, 0, max, max)
        t.image = c
        t.needsUpdate = true
      }
    }
  })
  return scene
}
