import { useCanvas } from '../animations/useCanvas'
import { Skyline, Floor } from './Rooftop'
import AirportLife from './AirportLife.jsx'
import Env3D, { WEBGL2 } from './env/Env3D'
import Airliner from './Airliner'
import eyeVideo from '../assets/video/eye-fireworks.mp4'

// Page 1 background: the London Eye fireworks film, silent, looping, covering the screen.
function EyeVideo() {
  return (
    <div className="eye-video" aria-hidden="true">
      <video src={eyeVideo} autoPlay muted loop playsInline preload="auto" disablePictureInPicture />
      <div className="eye-video-shade" />
    </div>
  )
}

// Snow falls through the air, settles on the pavement for a moment, then melts into a wet sheen with little ripples.
function Snow() {
  const ref = useCanvas((g) => {
    const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.8, p: Math.random() * 6, land: Math.random() }))
    const settled = []   // flakes that have landed: { x, y, r, t0 }
    const puddles = Array.from({ length: 5 }, (_, i) => ({ x: 0.12 + i * 0.19 + Math.random() * 0.06, k: Math.random(), w: 0.07 + Math.random() * 0.05, wet: 0 }))
    let last = 0, floorTop = 0, check = 0, wet = 0
    return {
      frame(w, h, t) {
        const dt = Math.min(0.1, Math.max(0, t - last)); last = t
        if (check-- <= 0) {   // where the pavement starts, in canvas pixels
          check = 30
          const el = document.querySelector('.floor.london')
          floorTop = el ? el.getBoundingClientRect().top - g.canvas.getBoundingClientRect().top : h * 0.8
        }
        const depth = Math.max(8, h - floorTop)
        g.clearRect(0, 0, w, h)
        // the pavement slowly gets a wet, reflective sheen and puddles as the snow melts on it
        wet = Math.min(1, wet + dt / 40)
        for (const q of puddles) {
          q.wet = Math.min(1, q.wet + dt / (14 + q.k * 20))
          const cx = q.x * w, cy = floorTop + depth * (0.35 + q.k * 0.45), rx = q.w * w * q.wet, ry = rx * 0.16
          if (rx < 2) continue
          const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx)
          gr.addColorStop(0, 'rgba(255,214,150,0.30)'); gr.addColorStop(0.55, 'rgba(120,160,255,0.22)'); gr.addColorStop(1, 'rgba(120,160,255,0)')
          g.fillStyle = gr
          g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore()
        }
        g.fillStyle = `rgba(140,180,255,${0.10 * wet})`
        g.fillRect(0, floorTop + 2, w, depth)

        g.fillStyle = '#fff'
        for (const f of flakes) {
          f.y += dt * (0.032 * f.r) * 1.0
          f.x += Math.sin(t * 0.5 + f.p) * 0.0004
          const landY = floorTop / h + (depth / h) * (0.15 + f.land * 0.8)
          if (f.y >= landY) {   // lands: rest on the floor, then melt
            settled.push({ x: f.x * w, y: landY * h, r: f.r, t0: t })
            f.y = -0.02; f.x = Math.random(); f.land = Math.random()
          }
          g.globalAlpha = 0.35 + f.r / 6
          g.beginPath(); g.arc(f.x * w, f.y * h, f.r, 0, 7); g.fill()
        }
        // landed flakes: white at first, then shrink into a wet spot with an expanding ripple
        for (let i = settled.length - 1; i >= 0; i--) {
          const s = settled[i], age = t - s.t0
          if (age > 5) { settled.splice(i, 1); continue }
          const persp = 0.2 + 0.2 * ((s.y - floorTop) / depth)
          if (age < 1.8) {
            g.globalAlpha = 0.85 * (1 - age / 2.4)
            g.fillStyle = '#fff'
            g.save(); g.translate(s.x, s.y); g.scale(1, persp); g.beginPath(); g.arc(0, 0, s.r * 1.6 * (1 - age / 4), 0, 7); g.fill(); g.restore()
          }
          if (age > 1.2) {
            const m = (age - 1.2) / 3.8
            g.globalAlpha = 0.5 * (1 - m)
            g.strokeStyle = '#a9c8ff'; g.lineWidth = 1
            g.save(); g.translate(s.x, s.y); g.scale(1, persp); g.beginPath(); g.arc(0, 0, 2 + m * 12 * s.r / 2, 0, 7); g.stroke(); g.restore()
            g.globalAlpha = 0.28 * (1 - m)
            g.fillStyle = '#8fb4ff'
            g.save(); g.translate(s.x, s.y); g.scale(1, persp); g.beginPath(); g.arc(0, 0, s.r * 2.2, 0, 7); g.fill(); g.restore()
          }
        }
        g.globalAlpha = 1
      },
    }
  })
  return <canvas ref={ref} className="layer" aria-hidden="true" />
}

function LondonSkyline() {
  const blocks = Array.from({ length: 34 }, (_, i) => ({ x: i * 36 + ((i * 17) % 13), h: 40 + ((i * 53) % 70), w: 26 + ((i * 7) % 18) }))
  return (
    <svg className="skyline london" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill="#0f1631">
        {blocks.map((b, i) => <rect key={i} x={b.x} y={320 - b.h} width={b.w} height={b.h} />)}
        {/* Elizabeth Tower and the Houses of Parliament */}
        <rect x="152" y="118" width="36" height="202" /><rect x="147" y="92" width="46" height="30" />
        <path d="M147 92L170 28L193 92Z" /><rect x="186" y="228" width="262" height="92" />
        {[196, 232, 268, 304, 340, 376, 412].map((x) => <path key={x} d={`M${x} 228l7-22l7 22Z`} />)}
        <rect x="428" y="170" width="38" height="150" />
        {/* Tower Bridge */}
        <rect x="560" y="150" width="44" height="170" /><rect x="776" y="150" width="44" height="170" />
        <path d="M556 150L582 96L608 150Z" /><path d="M772 150L798 96L824 150Z" />
        <rect x="604" y="166" width="172" height="8" /><rect x="510" y="236" width="360" height="12" />
        {/* The Shard */}
        <path d="M1096 320L1128 24L1160 320Z" />
      </g>
      <g fill="none" stroke="#0f1631" strokeWidth="3">
        <path d="M510 236Q535 160 580 160M870 236Q845 160 800 160" />
        <circle cx="990" cy="196" r="86" stroke="#2a386b" /><path d="M990 196L950 320M990 196L1030 320" stroke="#0f1631" strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M990 196L${990 + Math.cos(i * 0.5236) * 86} ${196 + Math.sin(i * 0.5236) * 86}`} stroke="#2a386b" strokeWidth="1.2" />)}
      </g>
      <g fill="#ffcf7a">
        <circle cx="170" cy="138" r="12" />
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={990 + Math.cos(i * 0.3927) * 86} cy={196 + Math.sin(i * 0.3927) * 86} r="3.2" />)}
        {Array.from({ length: 90 }, (_, i) => <rect key={i} x={(i * 131) % 1190} y={220 + ((i * 43) % 90)} width="4" height="6" opacity={0.3 + (i % 5) / 9} />)}
      </g>
    </svg>
  )
}

function StreetLamp({ side }) {
  return (
    <svg className={`lamp ${side}`} viewBox="0 0 70 230" aria-hidden="true">
      <circle className="halo" cx="35" cy="34" r="34" fill="#ffb648" opacity=".22" />
      <g fill="#171a2e"><rect x="31" y="56" width="8" height="170" /><rect x="22" y="212" width="26" height="14" /><path d="M20 20h30l-4 36H24Z" /><path d="M16 20L35 4l19 16Z" /></g>
      <path d="M26 24h18l-3 28H29Z" fill="#ffd27a" />
    </svg>
  )
}

function Tractor() {
  return (
    <svg className="tractor" viewBox="0 0 300 50" aria-hidden="true">
      <g fill="#1d1744">
        <path d="M4 40V22H24L34 12H52V40Z" /><rect x="52" y="24" width="248" height="3" />
        {[70, 140, 210].map((x) => <rect key={x} x={x} y="12" width="56" height="26" rx="2" />)}
      </g>
      <g fill="#2d2660">{[70, 140, 210].map((x) => <rect key={x} x={x + 4} y="16" width="48" height="4" />)}</g>
      <path d="M28 14H48V22H24Z" fill="#ffd27a" opacity=".7" /><circle className="blink" cx="38" cy="10" r="3" fill="#ffb648" />
      <g fill="#0b0820">{[14, 44, 84, 112, 154, 182, 224, 252].map((x) => <circle key={x} cx={x} cy="42" r="6" />)}</g>
    </svg>
  )
}

function Airport() {
  return (
    <>
      <div className="sun" />
      <AirportLife />
      <svg className="far" viewBox="0 0 400 120" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
        <g fill="#2a1d55"><path d="M40 120V54H52V120Z" /><path d="M24 54H68L60 40H32Z" /><rect x="30" y="30" width="32" height="12" rx="2" /></g>
        <g fill="#2e2260"><path d="M130 120V92Q130 70 166 70Q202 70 202 92V120Z" /><path d="M262 120V96L276 84H352L362 96V120Z" /><rect x="214" y="104" width="34" height="16" /></g>
        <g fill="#ffd27a" opacity=".55"><rect x="152" y="98" width="28" height="22" rx="2" /><rect x="282" y="100" width="12" height="6" /><rect x="300" y="100" width="12" height="6" /><rect x="318" y="100" width="12" height="6" /><rect x="336" y="100" width="12" height="6" /></g>
        <g fill="#ffd27a"><circle cx="46" cy="36" r="2" /><circle cx="54" cy="36" r="2" /></g>
        <path className="sweep" d="M46 24L330 -10L330 58Z" fill="#fff3c4" opacity=".16" />
        <circle className="blink" cx="46" cy="24" r="3" fill="#ff4d6d" />
      </svg>
      <svg className="terminal" viewBox="0 0 520 220" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
        <defs><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd9a0" stopOpacity=".85" /><stop offset="1" stopColor="#ff9b6a" stopOpacity=".55" /></linearGradient></defs>
        <path d="M0 220V118L40 92H440L520 126V220Z" fill="#171235" />
        <path d="M24 92H462L440 108H46Z" fill="#2c2260" /><path d="M46 108H440" stroke="#ffcf7a" strokeWidth="1.6" opacity=".7" />
        <rect x="44" y="112" width="400" height="66" fill="url(#glass)" opacity=".8" />
        <g stroke="#171235" strokeWidth="2.2">{Array.from({ length: 21 }, (_, i) => <path key={i} d={`M${44 + i * 20} 112V178`} />)}<path d="M44 140H444" strokeWidth="1.4" /></g>
        <g fill="#171235" opacity=".75">{Array.from({ length: 30 }, (_, i) => <rect key={i} x={50 + (i * 37) % 380} y={146 + (i % 3) * 9} width="4" height="12" rx="2" />)}</g>
        <g fill="#ffcf7a">{Array.from({ length: 22 }, (_, i) => <rect key={i} x={36 + i * 19} y="184" width="12" height="20" opacity={0.45 + (i % 4) / 8} />)}</g>
        <rect x="44" y="176" width="400" height="4" fill="#0e0a24" />
      </svg>
      <div className="sign">Vanakkam, Chennai</div>
      <svg className="palm left" viewBox="0 0 120 300" aria-hidden="true"><path d="M60 300C56 220 66 150 60 80" stroke="#0e0a24" strokeWidth="9" fill="none" /><g fill="#0e0a24">{[-70, -40, -10, 20, 50, 80].map((a) => <ellipse key={a} cx="60" cy="78" rx="52" ry="7" transform={`rotate(${a - 90} 60 78) translate(46 0)`} />)}</g></svg>
      <svg className="palm right" viewBox="0 0 120 300" aria-hidden="true"><path d="M60 300C64 220 54 150 60 80" stroke="#0e0a24" strokeWidth="9" fill="none" /><g fill="#0e0a24">{[-70, -40, -10, 20, 50, 80].map((a) => <ellipse key={a} cx="60" cy="78" rx="52" ry="7" transform={`rotate(${a - 90} 60 78) translate(46 0)`} />)}</g></svg>
      <Airliner className="parked" parked />
      <Tractor />
      <Airliner className="plane" />
      <div className="floor airport" />

    </>
  )
}

// A temple gopuram on the far skyline, and warm lanterns drifting up past it.
function Gopuram() {
  const tiers = [[120, 30], [102, 26], [86, 22], [72, 18], [60, 14], [50, 11]]
  let y = 150
  return (
    <svg className="gopuram" viewBox="0 0 140 170" aria-hidden="true">
      <g fill="#1c1552">
        <rect x="14" y="150" width="112" height="20" />
        {tiers.map(([w, h], i) => { y -= h; return <path key={i} d={`M${70 - w / 2} ${y + h}L${70 - w / 2 + 4} ${y}H${70 + w / 2 - 4}L${70 + w / 2} ${y + h}Z`} /> })}
        <path d="M58 12L70 0L82 12Z" /><rect x="66" y="-6" width="8" height="8" />
      </g>
      <g fill="#ffd27a" opacity=".7">{Array.from({ length: 30 }, (_, i) => <rect key={i} x={30 + (i % 6) * 16} y={38 + Math.floor(i / 6) * 22} width="4" height="7" opacity={0.35 + (i % 3) / 4} />)}</g>
      <g stroke="#f2b84a" strokeWidth="1.5" opacity=".55"><path d="M14 150H126" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${34 + i * 3} ${120 - i * 22}H${106 - i * 3}`} />)}</g>
    </svg>
  )
}

// Strings of lights hung along the roof, swagged between posts.
function FairyLights() {
  const colours = ['#ffd27a', '#ff8fb3', '#fff3d0', '#ffa94d', '#9fe3ff']
  const bulbs = Array.from({ length: 44 }, (_, i) => {
    const x = (i / 43) * 100
    const local = (x / 25) % 1
    return { x, y: 10 + 42 * Math.sin(Math.PI * local), c: colours[i % 5] }
  })
  const wire = Array.from({ length: 101 }, (_, i) => { const x = i; const l = (x / 25) % 1; return `${x},${10 + 42 * Math.sin(Math.PI * l)}` }).join(' ')
  return (
    <div className="fairy" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={wire} fill="none" stroke="#2a1d55" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg>
      {bulbs.map((b, i) => <i key={i} style={{ left: `${b.x}%`, top: `${b.y}%`, '--c': b.c, animationDelay: `${(i % 7) * -0.45}s` }} />)}
    </div>
  )
}

function Lanterns() {
  return (
    <div className="lanterns" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ left: `${8 + ((i * 37) % 84)}%`, '--dur': `${26 + (i % 4) * 6}s`, '--delay': `${-i * 5}s`, '--s': 0.7 + (i % 3) * 0.25 }} />)}
    </div>
  )
}

export default function Places({ place, scene }) {
  if (place === 'eye') return <EyeVideo />
  if (false) return <><LondonSkyline /><div className="fog" /><div className="floor london" /></>
  if (place === 'london' && WEBGL2) return <Env3D scene="london" />
  if (place === 'london') {
    return (
      <>
        <div className="moon dim" />
        <LondonSkyline />
        <div className="fog" /><div className="fog two" />
        <div className="river" /><div className="trails" /><div className="trails back" />
        <div className="floor london" />
        <StreetLamp side="left" /><StreetLamp side="right" />
        <Snow />
      </>
    )
  }
  if (place === 'airport' && WEBGL2) return <Env3D scene="airport" />
  if (place === 'airport') return <Airport />
  if (place === 'chennai' && WEBGL2) return <><Env3D scene="airport" /><Lanterns /><FairyLights /></>
  if (place === 'chennai') return <><Gopuram /><Skyline /><Lanterns /><Floor /><FairyLights /></>
  return null
}

