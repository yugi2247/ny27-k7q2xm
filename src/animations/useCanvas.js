import { useEffect, useRef } from 'react'

// Full-screen canvas with a frame loop. `setup` returns { frame(w, h, t), tap?(x, y) }.
export function useCanvas(setup, deps = []) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const scene = setup(g)
    const tap = (e) => !e.target.closest('button, input, .paper') && scene.tap?.(e.clientX, e.clientY)
    let id
    const loop = (t) => {
      scene.frame(w, h, t / 1000)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    window.addEventListener('resize', resize)
    window.addEventListener('pointerdown', tap)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', tap)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}
