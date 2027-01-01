import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { Box3, Color, Object3D, Vector3 } from 'three'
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
    // night treatment for the kit's single palette atlas: the white paint falls into moonlit blue, and the pale-blue glazing becomes
    // lit windows (a warm glow on a world-space grid so each pane differs and a few are dark)
    const night = new Map()
    const nightMat = (src) => {
      if (night.has(src)) return night.get(src)
      const m = src.clone(); m.envMapIntensity = 0.7
      const uT = { value: 0 }
      m.userData.uT = uT
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uT = uT
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uT; float hh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }')
          .replace('#include <map_fragment>', `#include <map_fragment>
            float glass = smoothstep(0.12, 0.26, diffuseColor.b - diffuseColor.r) * step(0.38, diffuseColor.r);
            vec3 cell = floor(vec3(vWp.x * 2.2, vWp.y * 2.6, vWp.z * 2.2));
            float lit = step(0.3, hh(cell)) * (0.75 + 0.25 * sin(uT * 0.5 + hh(cell + 3.0) * 6.28));
            vec3 paint = diffuseColor.rgb * vec3(0.5, 0.54, 0.82);
            diffuseColor.rgb = mix(paint, vec3(0.05, 0.07, 0.14), glass);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            totalEmissiveRadiance += glass * lit * mix(vec3(1.0, 0.7, 0.38), vec3(1.0, 0.86, 0.62), hh(cell + 9.0)) * 1.05;`)
      }
      night.set(src, m)
      return m
    }
    const piece = (name, scale = 1) => {
      const src = by[name]
      if (!src) return null
      const mesh = src.clone()
      mesh.material = nightMat(src.material)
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
    return { piece, names: Object.keys(by), night }
  }, [gltf])
}
