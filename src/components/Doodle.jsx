// Small pencil sketches for the margins of the letter. Every drawing is a handful of strokes
// on a 48 x 48 canvas; the wobble comes from one shared filter, so they look hand-drawn.
const ray = (cx, cy, r1, r2, n, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = off + (i / n) * Math.PI * 2
    return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`
  })
const person = (x, h) => [`M${x - 3.5} ${44 - h - 9} a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0`, `M${x} ${44 - h - 5.5} V${44 - 9}`, `M${x} ${44 - h} L${x - 4} 44 M${x} ${44 - h} L${x + 4} 44`, `M${x - 5} ${44 - h - 1} H${x + 5}`]

const D = {
  heart: ['M24 40 C8 28 6 16 14 11 C19 8 23 11 24 15 C25 11 29 8 34 11 C42 16 40 28 24 40Z', 'M16 16 Q14 19 15 22'],
  sparkle: ['M24 6 L27 21 L42 24 L27 27 L24 42 L21 27 L6 24 L21 21Z', 'M38 8 V14 M35 11 H41'],
  firework: [...ray(24, 18, 5, 13, 9, 0.2), 'M24 28 Q20 36 24 44', 'M10 8 l2 2 M38 6 l-2 2'],
  star: ['M24 6 L29 19 L43 19.5 L32 28 L36 42 L24 34 L12 42 L16 28 L5 19.5 L19 19Z'],
  chat: ['M7 10 H41 V32 H22 L13 41 V32 H7Z', 'M24 27 C17 22 17 15 21 15 C23 15 24 16.5 24 17.5 C24 16.5 25 15 27 15 C31 15 31 22 24 27Z'],
  phone: ['M16 5 H32 Q35 5 35 8 V40 Q35 43 32 43 H16 Q13 43 13 40 V8 Q13 5 16 5Z', 'M20 38 H28', 'M39 15 Q43 24 39 33', 'M42 11 Q48 24 42 37'],
  sunrise: ['M3 35 H45', 'M13 35 A11 11 0 0 1 35 35', 'M24 15 V8', 'M10 21 L5 16', 'M38 21 L43 16', 'M6 29 L2 28', 'M42 29 L46 28', 'M12 41 H36'],
  cup: ['M9 19 H33 V30 Q33 39 21 39 Q9 39 9 30Z', 'M33 22 Q43 22 40 30 Q38 33 33 32', 'M15 8 Q19 12 15 16', 'M23 6 Q27 10 23 14', 'M6 43 H38'],
  apple: ['M24 15 C16 8 6 14 8 27 C10 39 18 43 24 39 C30 43 38 39 40 27 C42 14 32 8 24 15Z', 'M24 15 Q24 9 28 5', 'M28 9 Q37 4 37 11 Q30 13 28 9Z'],
  drop: ['M24 5 C24 5 10 22 10 31 A14 14 0 0 0 38 31 C38 22 24 5 24 5Z', 'M17 32 Q18 38 24 39'],
  dumbbell: ['M13 15 V33', 'M7 19 V29', 'M35 15 V33', 'M41 19 V29', 'M13 24 H35', 'M3 24 H7 M41 24 H45'],
  bowl: ['M5 26 H43 Q41 41 24 41 Q7 41 5 26Z', 'M13 26 Q8 14 19 11 Q24 19 18 26', 'M25 26 Q22 11 35 9 Q38 19 31 26', 'M36 26 Q36 18 41 17'],
  calendar: ['M7 11 H41 V41 H7Z', 'M7 19 H41', 'M16 6 V14', 'M32 6 V14', 'M15 30 L22 36 L34 25'],
  sprout: ['M24 43 V24', 'M24 29 Q9 29 9 13 Q22 13 24 29', 'M24 24 Q39 24 39 9 Q26 9 24 24', 'M11 43 H37'],
  house: ['M6 24 L24 7 L42 24', 'M11 21 V41 H37 V21', 'M20 41 V30 H28 V41', 'M32 12 V7 H36 V15'],
  egg: ['M9 25 C6 13 20 6 31 11 C42 14 43 28 35 35 C27 42 13 39 9 25Z', 'M19 24 A5 5 0 1 0 29 24 A5 5 0 1 0 19 24Z', 'M5 44 H43'],
  rings: ['M5 31 A10 10 0 1 0 25 31 A10 10 0 1 0 5 31Z', 'M23 31 A10 10 0 1 0 43 31 A10 10 0 1 0 23 31Z', 'M10 16 L15 9 L20 16Z'],
  family: [...person(10, 16), ...person(24, 20), ...person(38, 13)],
  umbrella: ['M5 25 Q24 -3 43 25 Q37 21 33 25 Q28 21 24 25 Q20 21 15 25 Q11 21 5 25Z', 'M24 25 V39 Q24 45 18 42', 'M24 4 V1'],
  cloud: ['M11 32 Q3 32 5 25 Q7 20 13 22 Q15 12 25 14 Q34 14 34 22 Q43 22 41 30 Q40 32 36 32Z', 'M10 36 L8 42', 'M19 37 L17 43', 'M28 37 L26 43', 'M36 36 L34 42'],
  gift: ['M8 20 H40 V43 H8Z', 'M5 13 H43 V20 H5Z', 'M24 13 V43', 'M24 13 C17 3 9 7 15 13', 'M24 13 C31 3 39 7 33 13'],
  rose: ['M24 5 C17 5 15 14 21 16 C12 17 13 28 24 28 C35 28 36 17 27 16 C33 14 31 5 24 5Z', 'M24 28 V44', 'M24 39 Q33 34 36 40 Q29 43 24 39Z', 'M24 34 Q15 30 12 36 Q19 39 24 34Z'],
  smile: ['M5 24 A19 19 0 1 0 43 24 A19 19 0 1 0 5 24Z', 'M17 19 V23', 'M31 19 V23', 'M14 29 Q24 40 34 29'],
  pen: ['M34 5 L43 14 L19 38 L8 41 L11 30Z', 'M29 10 L38 19', 'M11 30 L19 38', 'M4 45 Q12 41 18 45 T32 45'],
  glasses: ['M8 7 H21 L19 25 Q15 30 11 25Z', 'M15 29 V42 M9 42 H21', 'M27 7 H40 L38 25 Q34 30 30 25Z', 'M33 29 V42 M27 42 H39', 'M24 2 V5 M18 2 L20 4 M30 2 L28 4'],
  hat: ['M24 7 L39 43 H9Z', 'M17 25 H31', 'M13 35 H35', 'M21 4 A3 3 0 1 0 27 4 A3 3 0 1 0 21 4Z'],
  feet: ['M12 21 Q6 21 7 30 Q8 39 14 39 Q19 39 18 30 Q17 21 12 21Z', 'M32 6 Q26 6 27 15 Q28 24 34 24 Q39 24 38 15 Q37 6 32 6Z'],
  infinity: ['M24 24 C20 13 4 13 4 24 C4 35 20 35 24 24 C28 13 44 13 44 24 C44 35 28 35 24 24Z'],
}

// Little movements. Parts that move on their own are drawn as separate units (each with its own pencil wobble);
// every other drawing moves as a whole, with the style named in WHOLE.
const UNITS = {
  family: [[[0, 1, 2, 3], 'dance d0'], [[4, 5, 6, 7], 'dance d1'], [[8, 9, 10, 11], 'dance d2']],
  cloud: [[[0]], [[1], 'rain r0'], [[2], 'rain r1'], [[3], 'rain r2'], [[4], 'rain r3']],
  cup: [[[0, 1, 2, 5]], [[3], 'steam s0'], [[4], 'steam s1']],
  feet: [[[0], 'step s0'], [[1], 'step s1']],
}
const WHOLE = {
  heart: 'pulse', chat: 'bob', phone: 'wiggle', sparkle: 'twinkle', star: 'twinkle', firework: 'pulse', sunrise: 'bob', apple: 'bob',
  drop: 'bob', dumbbell: 'lift', bowl: 'bob', calendar: 'bob', sprout: 'sway', house: 'bob', egg: 'bob', rings: 'twinkle', umbrella: 'sway',
  gift: 'wiggle', rose: 'sway', smile: 'bob', pen: 'wiggle', glasses: 'wiggle', hat: 'wiggle', infinity: 'pulse',
}

export const SKETCH_FILTER_ID = 'pencil'

export function SketchDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <filter id={SKETCH_FILTER_ID} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" />
      </filter>
    </svg>
  )
}

export default function Doodle({ name, tilt = 0, delay = 0 }) {
  const paths = D[name]
  if (!paths) return null
  const units = UNITS[name] ?? [[paths.map((_, i) => i)]]
  return (
    <svg className={`doodle${WHOLE[name] ? ` w-${WHOLE[name]}` : ''}`} viewBox="-2 -2 52 52" aria-hidden="true" style={{ '--tilt': `${tilt}deg`, '--delay': `${delay}s` }}>
      {units.map(([idxs, cls], u) => (
        <g key={u} className={cls}>
          <g filter={`url(#${SKETCH_FILTER_ID})`}>
            {idxs.map((i) => <path key={i} d={paths[i]} pathLength="1" style={{ animationDelay: `${delay + i * 0.12}s` }} />)}
          </g>
        </g>
      ))}
    </svg>
  )
}
