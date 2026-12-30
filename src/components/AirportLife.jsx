// The living airport behind the landing scene: a distant runway with sequenced approach lights, apron floodlights,
// jet bridges, and aircraft in the sky with proper navigation lights (red left wing, green right wing, white strobes).
// Everything is drawn in code; no real airline marks.

// One small jet seen from the side, nose to the right. Lights glow and strobe.
function Jet({ className = '', style, landing = false }) {
  return (
    <svg className={`jet ${className}`} style={style} viewBox="0 0 120 40" aria-hidden="true">
      {landing && <path className="lbeam" d="M112 20L260 34L260 6Z" fill="url(#jet-beam)" />}
      <path d="M6 20C14 15 40 13 70 13H96C108 13 116 17 118 20C116 23 108 26 96 26H70C40 26 14 25 6 20Z" fill="#4a3f7a" />
      <path d="M8 21C40 23 90 23 116 21" stroke="#e0527a" strokeWidth="1.2" fill="none" opacity=".8" />
      <path d="M12 19L22 3L28 3L26 18Z" fill="#3c3266" />
      <path d="M58 22L84 33L88 32L70 21Z" fill="#352b5e" />
      <ellipse cx="66" cy="27" rx="9" ry="3.2" fill="#2e2556" />
      <circle className="nav red" cx="76" cy="31" r="1.8" fill="#ff2e4d" />
      <circle className="nav green" cx="64" cy="14" r="1.6" fill="#38ff8a" />
      <circle className="strobe-w" cx="24" cy="3" r="1.7" fill="#fff" />
      <circle className="strobe-w two" cx="84" cy="32.5" r="1.6" fill="#fff" />
      <circle className="beacon" cx="62" cy="12.4" r="1.6" fill="#ff3b58" />
      {landing && <circle cx="117" cy="21" r="2.6" fill="#fffbe0" />}
    </svg>
  )
}

export default function AirportLife() {
  return (
    <div className="alife" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="jet-beam" x1="0" x2="1"><stop offset="0" stopColor="#fffbe0" stopOpacity=".7" /><stop offset="1" stopColor="#fffbe0" stopOpacity="0" /></linearGradient>
        </defs>
      </svg>

      {/* aircraft in the sky: always something moving, none of it on top of the story text */}
      <Jet className="t1" />
      <Jet className="t2" />
      <Jet className="t3 landing" landing />
      <Jet className="t4 takeoff" />
      <Jet className="t5" />
      <span className="farstar s1" /><span className="farstar s2" /><span className="farstar s3" />

      {/* distant runway with edge lights, a flashing approach-light 'rabbit' and PAPI */}
      <svg className="runway" viewBox="0 0 800 60" preserveAspectRatio="none">
        <path d="M0 40H800V58H0Z" fill="#14102e" />
        <path d="M0 40H800" stroke="#4a7dff" strokeWidth="1.2" opacity=".8" />
        <g fill="#6fa0ff">{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={8 + i * 16} cy="41.5" r="1.4" />)}</g>
        <g fill="#ffd27a" opacity=".9">{Array.from({ length: 25 }, (_, i) => <rect key={i} x={20 + i * 32} y="49" width="14" height="1.6" />)}</g>
        <g className="papi"><circle cx="640" cy="37" r="2" fill="#ff3b58" /><circle cx="650" cy="37" r="2" fill="#ff3b58" /><circle cx="660" cy="37" r="2" fill="#fff" /><circle cx="670" cy="37" r="2" fill="#fff" /></g>
      </svg>
      <div className="approach">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>

      {/* hangars and a second tower on the far apron */}
      <svg className="hangars" viewBox="0 0 400 70" preserveAspectRatio="xMidYMax meet">
        <g fill="#1b1540"><path d="M10 70V42Q10 26 50 26Q90 26 90 42V70Z" /><path d="M110 70V40Q110 24 150 24Q190 24 190 40V70Z" /><rect x="214" y="46" width="70" height="24" /><rect x="300" y="38" width="8" height="32" /><path d="M296 38H312L308 30H300Z" /></g>
        <g fill="#ffd27a" opacity=".5"><rect x="30" y="48" width="40" height="10" /><rect x="130" y="46" width="40" height="10" /><rect x="222" y="52" width="10" height="5" /><rect x="238" y="52" width="10" height="5" /><rect x="254" y="52" width="10" height="5" /><rect x="272" y="52" width="6" height="5" /></g>
        <circle className="beacon" cx="304" cy="29" r="2" fill="#ff3b58" />
      </svg>

      {/* floodlight masts along the apron */}
      {[8, 34, 62, 90].map((x, i) => (
        <div key={x} className="mast" style={{ '--x': `${x}%`, '--d': `${i * 0.7}s` }}>
          <b /><u />
        </div>
      ))}
      {/* jet bridges reaching out from the terminal */}
      <svg className="bridges" viewBox="0 0 220 80" preserveAspectRatio="xMaxYMax meet">
        <g fill="#2a2058"><path d="M220 20H150L120 34V40L152 26H220Z" /><path d="M220 46H160L134 58V64L162 52H220Z" /></g>
        <g fill="#ffcf7a" opacity=".7"><rect x="124" y="35" width="8" height="4" /><rect x="138" y="59" width="8" height="4" /></g>
        <g fill="#1a1440"><rect x="118" y="38" width="5" height="40" /><rect x="132" y="62" width="5" height="16" /></g>
      </svg>
    </div>
  )
}
