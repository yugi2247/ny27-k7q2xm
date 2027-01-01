import { useMemo } from 'react'
import { ShaderMaterial } from 'three'

// A soft contact shadow lying on the floor (world y = 0), so it always sits under the feet whatever the screen shape.
// The fade is worked out in the shader and cut to a round disc, so it can never show up as a square (no texture involved).
export default function Blob({ blobRef, x = 0, z = 0, size = 1, opacity = 0.85 }) {
  const mat = useMemo(() => new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uOp: { value: opacity } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uOp;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        if (r >= 1.0) discard;
        float a = (1.0 - smoothstep(0.0, 1.0, r)); a = a * a * uOp;
        gl_FragColor = vec4(0.02, 0.012, 0.06, a);
      }`,
  }), [opacity])
  return (
    <mesh ref={blobRef} position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]} scale={size} renderOrder={-1} material={mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
