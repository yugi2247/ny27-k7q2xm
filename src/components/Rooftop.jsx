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

export function Floor() {
  return (
    <>
      <div className="parapet" />
      <div className="floor" />
    </>
  )
}
