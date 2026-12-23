// An arm is two thick rounded strokes and a hand; poses are just different joint points.
export function Hand({ at, skin, angle = 0 }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}>
      <path fill={skin} stroke="#b87a5c" strokeWidth=".8" d="M-9-3C-11 9-8 20-4 22Q-2 24-1 18L0 23Q3 26 4 20L5 22Q8 23 8 17L10 6Q15 6 15 0Q12-6 8-7Z" />
    </g>
  )
}

export const limb = (a, b, width, color) => (
  <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" />
)

export const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
