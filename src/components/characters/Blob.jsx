import { useMemo } from 'react'
import { CanvasTexture } from 'three'

// A soft contact shadow lying on the floor (world y = 0), so it always sits under the feet whatever the screen shape.
export default function Blob({ blobRef, x = 0, z = 0, size = 1, opacity = 0.85 }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62)
    grad.addColorStop(0, 'rgba(5,3,15,1)')
    grad.addColorStop(0.55, 'rgba(5,3,15,0.6)')
    grad.addColorStop(1, 'rgba(5,3,15,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    return new CanvasTexture(c)
  }, [])
  return (
    <mesh ref={blobRef} position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]} scale={size} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}
