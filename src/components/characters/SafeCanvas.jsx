import { useState } from 'react'
import { Canvas } from '@react-three/fiber'

// integrated / software graphics (most thin laptops) get the lighter settings too: fewer pixels, smaller mirrors, no heavy anti-aliasing
const WEAK = (() => {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return /intel|swiftshader|llvmpipe|software|mali|powervr/i.test(r) || (navigator.hardwareConcurrency || 8) <= 4
  } catch { return false }
})()
export const COARSE = typeof window !== 'undefined' && (!!window.matchMedia?.('(pointer: coarse)').matches || WEAK)

// A phone can drop a WebGL view when it runs short of graphics memory (the white box with a sad face).
// When that happens the canvas is simply built again, so the character comes back instead of staying blank.
export default function SafeCanvas({ onCreated, children, ...rest }) {
  const [round, setRound] = useState(0)
  return (
    <Canvas
      key={round}
      dpr={COARSE ? [1, 1.5] : [1, 1.75]}
      {...rest}
      onCreated={(state) => {
        onCreated?.(state)
        state.gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          setTimeout(() => setRound((n) => n + 1), 300)
        })
      }}
    >
      {children}
    </Canvas>
  )
}
