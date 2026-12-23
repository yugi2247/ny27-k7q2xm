// Marigold and mango-leaf garlands, taken from the doorway in her photograph.
function Marigold({ x, y, i }) {
  const colour = i % 3 ? '#f59a1f' : '#f8c52c'
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="9" fill={colour} />
      <circle r="8" fill="none" stroke="#c96a0c" strokeWidth="2.4" strokeDasharray="2.5 3" opacity=".55" />
      <circle r="3.6" fill="#ffd86b" opacity=".55" />
    </g>
  )
}

function Swag() {
  return (
    <svg viewBox="0 0 240 100" className="swag" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => {
        const t = (i + 0.5) / 9
        return <path key={i} transform={`translate(${t * 240} ${10 + Math.sin(t * Math.PI) * 30}) rotate(${(i % 2 ? 1 : -1) * 6})`} d="M0 0Q11 22 0 48Q-11 22 0 0Z" fill={i % 2 ? '#2f6b3c' : '#24552f'} />
      })}
      {Array.from({ length: 17 }, (_, i) => {
        const t = i / 16
        return <Marigold key={i} i={i} x={t * 240} y={10 + Math.sin(t * Math.PI) * 34} />
      })}
    </svg>
  )
}

function Strand({ side }) {
  return (
    <svg viewBox="0 0 24 240" className={`strand ${side}`} aria-hidden="true">
      {Array.from({ length: 13 }, (_, i) => <Marigold key={i} i={i} x={12} y={10 + i * 17} />)}
      <path d="M12 226l-6 12M12 226v13M12 226l6 12" stroke="#fff4dc" strokeWidth="2" />
    </svg>
  )
}

export default function Toran() {
  return (
    <div className="toran">
      <div className="swags">{Array.from({ length: 8 }, (_, i) => <Swag key={i} />)}</div>
      <Strand side="left" />
      <Strand side="right" />
    </div>
  )
}
