// A side-view airliner, nose to the left. Original livery (no real airline's marks).
// `parked` leaves out the landing beam, touchdown smoke and spinning wheels.
export default function Airliner({ className = '', parked = false }) {
  const windows = Array.from({ length: 27 }, (_, i) => 78 + i * 9.6)
  return (
    <svg className={`airliner ${className}`} viewBox="0 0 430 136" aria-hidden="true">
      <defs>
        <linearGradient id="af-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#ece6f8" /><stop offset="1" stopColor="#a99fc8" />
        </linearGradient>
        <linearGradient id="af-tail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6c35a" /><stop offset="1" stopColor="#e0527a" />
        </linearGradient>
        <linearGradient id="af-stripe" x1="0" x2="1">
          <stop offset="0" stopColor="#f6c35a" /><stop offset="1" stopColor="#e0527a" />
        </linearGradient>
        <linearGradient id="af-beam" x1="1" x2="0">
          <stop offset="0" stopColor="#fff3c4" stopOpacity=".55" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="af-smoke"><stop offset="0" stopColor="#e4dff0" stopOpacity=".8" /><stop offset="1" stopColor="#e4dff0" stopOpacity="0" /></radialGradient>
      </defs>

      {!parked && <path className="beam" d="M16 72L-190 112L-190 34Z" fill="url(#af-beam)" />}
      <ellipse cx="215" cy="131" rx="170" ry="4.5" fill="#000" opacity=".4" />

      {/* far tailplane, behind the body */}
      <path d="M352 44L424 36L428 41L362 52Z" fill="#cfc5e6" />
      {/* tail fin with the livery */}
      <path d="M326 38L372 -8L396 -8L392 40Z" fill="url(#af-tail)" />
      <path d="M345 20L376 -8L386 -8L352 34Z" fill="#fff" opacity=".28" />
      <circle cx="381" cy="14" r="7.5" fill="#fff" opacity=".9" /><circle cx="381" cy="14" r="3.4" fill="#e0527a" />

      {/* body */}
      <path d="M12 66C12 52 36 42 80 40L340 36C378 36 404 46 414 60L414 66C404 80 376 90 338 91L80 92C36 92 12 82 12 66Z" fill="url(#af-body)" />
      <path d="M16 72C60 78 200 78 412 66" stroke="url(#af-stripe)" strokeWidth="4.5" fill="none" />
      {/* cockpit */}
      <path d="M26 55L56 50L57 58L33 62Z" fill="#1c1844" />
      <path d="M60 50L70 49L70 57L61 58Z" fill="#1c1844" />
      {/* doors and passenger windows */}
      <g fill="none" stroke="#b6acd2" strokeWidth="1.2"><rect x="62" y="52" width="9" height="22" rx="3" /><rect x="324" y="50" width="9" height="22" rx="3" /></g>
      <g fill="#ffd98a">{windows.map((x, i) => <rect key={x} x={x} y="56" width="5" height="7" rx="2.4" opacity={0.7 + (i % 3) * 0.12} />)}</g>
      <path d="M80 56L340 52" stroke="#9a90bd" strokeWidth=".6" opacity=".5" />

      {/* near tailplane */}
      <path d="M348 56L416 58L412 63L342 62Z" fill="#dcd3ee" />

      {/* wing, winglet, engine */}
      <path d="M150 78L270 73L318 110L298 114L196 94L150 86Z" fill="#d3c9e8" />
      <path d="M150 78L270 73L276 80L158 85Z" fill="#fff" opacity=".35" />
      <path d="M318 110L326 96L330 98L324 114Z" fill="#e0527a" />
      <path d="M176 88L212 88L209 95L180 95Z" fill="#b9afd6" />
      <ellipse cx="196" cy="102" rx="34" ry="12" fill="url(#af-body)" />
      <ellipse cx="164" cy="102" rx="6.5" ry="11.5" fill="#2d2660" /><ellipse cx="164" cy="102" rx="6.5" ry="11.5" fill="none" stroke="#f6f1ff" strokeWidth="1.6" />
      <path className={parked ? '' : 'fan'} d="M164 91V113M157 102H171" stroke="#8c83b4" strokeWidth="1.2" />

      {/* landing gear */}
      <g stroke="#6d6592" strokeWidth="4" strokeLinecap="round"><path d="M80 92L80 118" /><path d="M236 92L236 116" /></g>
      {[[80, 122, 7], [226, 122, 8.5], [246, 122, 8.5]].map(([x, y, r]) => (
        <g key={x} className={parked ? '' : 'wheel'} style={{ transformOrigin: `${x}px ${y}px` }}>
          <circle cx={x} cy={y} r={r} fill="#1a1630" /><circle cx={x} cy={y} r={r * 0.45} fill="#8a82b0" />
          <path d={`M${x - r * 0.45} ${y}H${x + r * 0.45}`} stroke="#1a1630" strokeWidth="1.4" />
        </g>
      ))}

      {/* lights */}
      <circle className="blink" cx="206" cy="37" r="3" fill="#ff3b58" />
      <circle className="strobe" cx="394" cy="-6" r="2.6" fill="#fff" />
      <circle className="strobe two" cx="326" cy="105" r="2.4" fill="#fff" />
      <circle cx="154" cy="86" r="2.4" fill="#ff3b58" opacity=".9" />

      {!parked && (
        <g>
          {[[226, 0], [246, 0.08], [80, 0.5]].map(([x, d], i) => (
            <circle key={i} className="puff" style={{ '--d': `${4.3 + d * 3}s` }} cx={x} cy="126" r="14" fill="url(#af-smoke)" />
          ))}
        </g>
      )}
    </svg>
  )
}
