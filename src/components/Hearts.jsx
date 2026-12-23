import { useEffect, useState } from 'react'

let nextId = 0

// Tap anywhere to send up a heart; `ambient` adds them on their own.
export default function Hearts({ ambient }) {
  const [hearts, setHearts] = useState([])
  useEffect(() => {
    const add = (x, y) => setHearts((h) => [...h.slice(-24), { id: nextId++, x, y, size: 14 + Math.random() * 16 }])
    const tap = (e) => !e.target.closest('button, input, .paper') && add(e.clientX, e.clientY)
    window.addEventListener('pointerdown', tap)
    const timer = ambient && setInterval(() => add(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * 0.75), 650)
    return () => {
      window.removeEventListener('pointerdown', tap)
      clearInterval(timer)
    }
  }, [ambient])
  return (
    <div className="hearts" aria-hidden="true">
      {hearts.map((h) => (
        <span key={h.id} style={{ left: h.x, top: h.y, fontSize: h.size }} onAnimationEnd={() => setHearts((all) => all.filter((a) => a.id !== h.id))}>♥</span>
      ))}
    </div>
  )
}
