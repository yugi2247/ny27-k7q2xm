import { useState } from 'react'
import { Canvas } from '@react-three/fiber'

// A phone can drop a WebGL view when it runs short of graphics memory (the white box with a sad face).
// When that happens the canvas is simply built again, so the character comes back instead of staying blank.
export default function SafeCanvas({ onCreated, children, ...rest }) {
  const [round, setRound] = useState(0)
  return (
    <Canvas
      key={round}
      dpr={[1, 1.75]}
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
