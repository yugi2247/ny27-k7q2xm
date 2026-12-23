import HerHead, { HerHairBack } from './HerHead'
import { Hand, limb, along } from './parts'

const SKIN = '#eab392'

// Joint positions: [shoulder, elbow, wrist, hand rotation]
const ARMS = {
  idle: { l: [[98, 212], [78, 298], [86, 372], 8], r: [[202, 212], [222, 298], [214, 372], -8] },
  hold: { l: [[98, 212], [82, 300], [136, 266], -115], r: [[202, 212], [220, 300], [166, 260], 115] },
}

function Arm({ pose: [s, e, w, rot] }) {
  const cuff = along(s, e, 0.68)
  return (
    <g>
      {limb(s, e, 27, SKIN)}
      {limb(e, w, 21, SKIN)}
      {/* brocade sleeve with two silver bands and the white floral cuff */}
      {limb(s, cuff, 36, 'url(#brocade)')}
      {[0.45, 0.66].map((t) => <g key={t}>{limb(along(s, cuff, t), along(s, cuff, t + 0.07), 36, '#ded7e2')}</g>)}
      {limb(along(s, cuff, 0.86), cuff, 37, 'url(#motif)')}
      {[0.78, 0.84, 0.9, 0.96].map((t, i) => (
        <g key={t}>{limb(along(e, w, t), along(e, w, t + 0.025), 25, i % 2 ? '#c4123f' : '#e8b23d')}</g>
      ))}
      <Hand at={w} skin={SKIN} angle={rot} />
    </g>
  )
}

export default function Chetu({ pose = 'idle', look = [0, 0], closed = false, smile = 1, tilt = 0, letter = false }) {
  const arms = ARMS[pose]
  return (
    <svg className="character" viewBox="0 0 300 640" role="img" aria-label="Chetu in her maroon saree and gold jewellery">
      <ellipse cx="150" cy="622" rx="100" ry="14" fill="#05030f" opacity=".45" />
      <g className="breathe">
        <g transform="translate(150 116)">
          <g className="headmove" style={{ '--tilt': `${tilt}deg` }}><HerHairBack /></g>
        </g>
        {/* saree skirt */}
        <path fill="url(#saree)" d="M112 312C104 400 82 520 72 612Q150 632 232 612C220 520 196 400 188 312Z" />
        <path fill="url(#butta)" d="M112 312C104 400 82 520 72 612Q150 632 232 612C220 520 196 400 188 312Z" />
        <g stroke="#5c0626" strokeWidth="2.4" fill="none" opacity=".6" className="pleats">
          <path d="M140 340Q132 470 118 616" /><path d="M150 340Q148 480 142 620" /><path d="M160 340Q164 480 168 620" /><path d="M170 340Q180 470 196 616" />
        </g>
        <path fill="url(#motif)" d="M73 590Q150 610 231 590L234 612Q150 634 70 612Z" />
        {/* neck, midriff and blouse */}
        <path fill={SKIN} d="M135 150H165L168 196Q150 208 132 196Z" />
        <path fill={SKIN} d="M112 272H188L190 318H110Z" />
        <path fill="url(#brocade)" d="M132 188Q150 204 168 188L204 200Q212 232 190 282Q150 294 110 282Q88 232 96 200Z" />
        <path d="M132 188Q150 208 168 188" fill="none" stroke="url(#zari)" strokeWidth="5" />
        {/* gold necklace */}
        <path d="M133 180Q150 224 167 180" fill="none" stroke="url(#gold)" strokeWidth="3" />
        <path d="M133 180Q150 224 167 180" fill="none" stroke="#fff2b8" strokeWidth="1.4" strokeDasharray="1 5" strokeLinecap="round" />
        <path d="M150 200l6 8-6 10-6-10Z" fill="url(#gold)" />
        <path fill="url(#saree)" d="M110 304Q150 316 190 304L194 346Q150 360 106 346Z" />
        {/* pallu over her left shoulder, with the silver border */}
        <path fill="url(#pallu)" d="M106 318Q134 260 172 190L212 200Q222 262 190 330Q154 352 112 344Z" />
        <path fill="url(#butta)" d="M106 318Q134 260 172 190L212 200Q222 262 190 330Q154 352 112 344Z" />
        <path d="M106 320Q134 260 173 190" fill="none" stroke="url(#motif)" strokeWidth="15" />
        <path d="M112 342Q172 312 208 206" fill="none" stroke="url(#zari)" strokeWidth="4" />
        <Arm pose={arms.l} />
        <Arm pose={arms.r} />
        {letter && (
          <g transform="translate(150 262) rotate(-5)">
            <rect x="-30" y="-36" width="60" height="68" rx="3" fill="#fff4dc" stroke="#d9a85a" />
            {[-22, -12, -2, 8, 18].map((y) => <path key={y} d={`M-21 ${y}q10-4 21 0t21 0`} stroke="#8c5a50" strokeWidth="1.4" fill="none" />)}
            <g transform="translate(-13 6)"><Hand at={[-12, 0]} skin={SKIN} angle={-100} /></g>
            <g transform="translate(13 6) scale(-1 1)"><Hand at={[-12, 0]} skin={SKIN} angle={-100} /></g>
          </g>
        )}
        {/* lock of hair falling over her right shoulder */}
        <path className="sway" fill="url(#herHair)" d="M106 130C88 170 114 196 96 232C86 256 100 278 92 300C114 290 112 264 120 246C134 218 112 196 122 170C128 154 118 136 106 130Z" />
        <g transform="translate(150 116)">
          <g className="headmove" style={{ '--tilt': `${tilt}deg` }}><HerHead look={look} closed={closed} smile={smile} /></g>
        </g>
      </g>
    </svg>
  )
}
