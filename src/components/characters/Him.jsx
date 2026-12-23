import HimHead from './HimHead'
import { Hand, limb, along } from './parts'

const SKIN = '#cf9472'
const ARMS = {
  idle: [[94, 214], [76, 300], [80, 378], 6],
  rest: [[206, 214], [224, 300], [220, 378], -6],
  offer: [[206, 214], [226, 292], [250, 268], -82],
  wave: [[206, 214], [252, 254], [256, 178], 180],
}

function Arm({ pose: [s, e, w, rot], wave }) {
  return (
    <g>
      {limb(s, e, 36, '#272d68')}
      <g className={wave ? 'wave' : undefined} style={{ transformOrigin: `${e[0]}px ${e[1]}px` }}>
        {limb(e, w, 29, '#242a60')}
        {limb(along(e, w, 0.86), w, 30, '#d9a233')}
        <Hand at={along(e, w, 1.14)} skin={SKIN} angle={rot} />
      </g>
    </g>
  )
}

function Leg({ x, cls }) {
  return (
    <g className={cls} style={{ transformOrigin: `${x}px 390px` }}>
      {limb([x, 390], [x, 586], 40, '#e6d3ad')}
      <path fill="#5a2f1c" d={`M${x - 20} 594h36q18 4 18 18h-54Z`} />
    </g>
  )
}

export default function Him({ pose = 'idle', walking = false, look = [0, 0], closed = false, smile = 1, tilt = 0, envelope = false }) {
  return (
    <svg className={`character ${walking ? 'walking' : ''}`} viewBox="0 0 300 640" role="img" aria-label="Me, in a midnight blue bandhgala">
      <ellipse cx="150" cy="622" rx="96" ry="14" fill="#05030f" opacity=".45" />
      <Leg x={126} cls="leg legA" />
      <Leg x={174} cls="leg legB" />
      <g className="breathe">
        <path fill={SKIN} d="M130 140H170L172 200H128Z" />
        <path fill="url(#jacket)" d="M128 180Q150 192 172 180L214 198Q224 214 214 250Q196 300 198 340L208 436Q150 452 92 436L102 340Q104 300 86 250Q76 214 86 198Z" />
        <path d="M129 180Q150 192 171 180" fill="none" stroke="url(#gold)" strokeWidth="6" />
        <path d="M150 190V440" stroke="url(#gold)" strokeWidth="2" />
        {[212, 244, 276, 308, 340].map((y) => <circle key={y} cx="150" cy={y} r="4.5" fill="url(#gold)" />)}
        <path d="M172 232h26l-4 9h-20Z" fill="#c4123f" />
        <Arm pose={ARMS.idle} />
        <Arm pose={ARMS[pose === 'idle' ? 'rest' : pose]} wave={pose === 'wave'} />
        {envelope && (
          <g className="glow" transform="translate(256 246) rotate(-6)">
            <rect x="-34" y="-23" width="68" height="46" rx="4" fill="#fff0d2" stroke="#e8b23d" strokeWidth="2" />
            <path d="M-34-20L0 6L34-20" fill="none" stroke="#d9a85a" strokeWidth="2" />
            <path transform="translate(0 7)" fill="#c4123f" d="M0 8C-14-2-8-12 0-5C8-12 14-2 0 8Z" />
          </g>
        )}
        <g transform="translate(150 112)">
          <g className="headmove him" style={{ '--tilt': `${tilt}deg` }}><HimHead look={look} closed={closed} smile={smile} /></g>
        </g>
      </g>
    </svg>
  )
}
