import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { Box3, Object3D, Vector3 } from 'three'
import { AvatarLoader } from '../../animations/AvatarLoader'
import packUrl from '../../assets/models/pack.glb?url'

// The airport kit is one catalogue with every piece laid out far apart. This hands out single pieces, centred and sitting on the ground.
export function usePack() {
  const gltf = useLoader(AvatarLoader, packUrl)
  return useMemo(() => {
    gltf.scene.updateMatrixWorld(true)
    const found = {}
    gltf.scene.traverse((o) => { if (o.isMesh) found[o.name.replace(/_AIRPORT_0$/, '').replace(/^\d+(\.\d+)*\./, '')] = o })
    const by = {}
    gltf.scene.traverse((o) => { if (o.isMesh) by[o.name.replace(/_AIRPORT_0$/, '')] = o })
    const piece = (name, scale = 1) => {
      const src = by[name]
      if (!src) return null
      const mesh = src.clone()
      mesh.material = src.material
      const holder = new Object3D()
      // bake the kit position out: put the mesh at its own origin with the node's rotation/scale
      const b = new Box3().setFromObject(src), c = new Vector3(), size = new Vector3()
      b.getCenter(c); b.getSize(size)
      const wrap = new Object3D()
      wrap.add(mesh)
      mesh.matrixAutoUpdate = false
      mesh.matrix.copy(src.matrixWorld)
      mesh.matrix.premultiply(new (src.matrixWorld.constructor)().makeTranslation(-c.x, -b.min.y, -c.z))
      holder.add(wrap)
      holder.scale.setScalar(scale)
      return { node: holder, size: size.multiplyScalar(scale) }
    }
    return { piece, names: Object.keys(by) }
  }, [gltf])
}
