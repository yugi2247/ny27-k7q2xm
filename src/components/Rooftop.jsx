export function Skyline() {
  return (
    <>
      <div className="moon" />
      <svg className="skyline" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path fill="#1a1646" d="M0 220V120h60V90h50v50h70V70h40V50h20v20h40v80h90V100h80v40h60V60h70v90h100V95h50V75h30v20h50v55h90V85h80v50h60V55h60v95h90v70Z" />
        <g fill="#ffd98a">
          {Array.from({ length: 70 }, (_, i) => <rect key={i} x={(i * 173) % 1190} y={150 + ((i * 37) % 60)} width="4" height="6" opacity={0.3 + (i % 5) / 10} />)}
        </g>
      </svg>
    </>
  )
}

function Lamp({ side }) {
  return (
    <svg className={`lamp ${side}`} viewBox="0 0 90 210" aria-hidden="true">
      <circle className="halo" cx="45" cy="48" r="42" fill="#ffb648" opacity=".18" />
      <g fill="url(#gold)">
        <path d="M45 14l6 14-6 8-6-8Z" /><path d="M10 56Q45 82 80 56Q62 52 45 54T10 56Z" />
        <path d="M40 68h10l-2 30q10 6 0 14l4 56q-7 8 0 12h-14q7-4 0-12l4-56q-10-8 0-14Z" />
        <path d="M20 200q4-22 25-22t25 22Z" />
      </g>
      {[14, 29, 45, 61, 76].map((x, i) => (
        <path key={x} className="flame" style={{ animationDelay: `${i * -0.23}s`, transformOrigin: `${x}px 56px` }} d={`M${x} 34q8 13 0 22q-8-9 0-22Z`} fill="#ffd45e" />
      ))}
    </svg>
  )
}

export function Floor() {
  return (
    <>
      <div className="parapet" />
      <div className="floor" />
      <Lamp side="left" />
      <Lamp side="right" />
    </>
  )
}
