// Shared animated facial features, so both faces blink and emote the same way.
export function Eye({ x, y, look = [0, 0], closed, lash = false }) {
  const id = `eye${Math.round(x)}${lash ? 'f' : 'm'}`
  if (closed) {
    return (
      <g stroke="#2a130e" strokeWidth="2.6" fill="none" strokeLinecap="round">
        <path d={`M${x - 11} ${y} Q${x} ${y + 8} ${x + 11} ${y}`} />
        {lash && <path d={`M${x + Math.sign(x) * 10} ${y + 2} l${Math.sign(x) * 4} 3`} />}
      </g>
    )
  }
  const shape = `M${x - 12} ${y + 1} Q${x} ${y - 11} ${x + 12} ${y} Q${x} ${y + 9} ${x - 12} ${y + 1}Z`
  return (
    <g className="blink" style={{ transformOrigin: `${x}px ${y}px` }}>
      <clipPath id={id}><path d={shape} /></clipPath>
      <path d={shape} fill="#fdf6f2" />
      <g clipPath={`url(#${id})`}>
        <g className="gaze" style={{ transform: `translate(${look[0]}px, ${look[1]}px)` }}>
          <circle cx={x} cy={y} r="7" fill="#46230f" />
          <circle cx={x} cy={y} r="3.6" fill="#150804" />
          <circle cx={x + 2.6} cy={y - 2.6} r="2" fill="#fff" />
        </g>
      </g>
      <path d={`M${x - 12.5} ${y + 1} Q${x} ${y - 12} ${x + 12.5} ${y}`} fill="none" stroke="#24100b" strokeWidth={lash ? 2.8 : 2} strokeLinecap="round" />
      {lash && <path d={`M${x + Math.sign(x) * 11} ${y - 1} l${Math.sign(x) * 4} -3.5`} stroke="#24100b" strokeWidth="1.8" strokeLinecap="round" />}
    </g>
  )
}
