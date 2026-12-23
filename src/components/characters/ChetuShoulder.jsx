import HerHead from './HerHead'
import { Hand, limb } from './parts'

const SKIN = '#eab392'

// Her photograph's pose: back turned, looking over her shoulder.
export default function ChetuShoulder({ look = [0, 0] }) {
  return (
    <svg className="character" viewBox="0 0 300 640" role="img" aria-label="Chetu looking back over her shoulder">
      <ellipse cx="150" cy="622" rx="100" ry="14" fill="#05030f" opacity=".45" />
      <g className="breathe">
        <path fill="url(#saree)" d="M108 300C96 380 108 420 90 612Q150 632 222 612C206 500 214 400 194 300Z" />
        <path fill="url(#butta)" d="M108 300C96 380 108 420 90 612Q150 632 222 612C206 500 214 400 194 300Z" />
        <path fill="url(#motif)" d="M92 590Q150 608 220 590L223 612Q150 634 89 612Z" />
        <path fill={SKIN} d="M132 150H166L172 190Q206 196 208 214L196 312H108L100 224Q104 196 130 188Z" />
        <path fill="url(#brocade)" d="M100 258Q150 270 204 252L194 312H110Z" />
        <path d="M100 258Q150 270 204 252" stroke="url(#motif)" strokeWidth="10" fill="none" />
        <path d="M118 204Q152 222 190 202M152 214L146 262" stroke="#a30f3e" strokeWidth="2.5" fill="none" />
        {limb([106, 224], [90, 300], 30, 'url(#brocade)')}
        {limb([90, 300], [96, 388], 20, SKIN)}
        <Hand at={[96, 390]} skin={SKIN} angle={4} />
        {/* sleeve and arm nearest the viewer */}
        {limb([204, 224], [222, 306], 24, SKIN)}
        {limb([222, 306], [216, 388], 20, SKIN)}
        {limb([203, 218], [216, 280], 38, 'url(#brocade)')}
        {limb([211, 258], [213, 266], 38, '#ded7e2')}
        {limb([216, 278], [218, 288], 39, 'url(#motif)')}
        {[356, 364, 372, 380].map((y, i) => <path key={y} d={`M205 ${y}q12 5 24 0`} stroke={i % 2 ? '#c4123f' : '#e8b23d'} strokeWidth="5" fill="none" />)}
        <Hand at={[216, 392]} skin={SKIN} angle={-4} />
        {/* pallu falling from the shoulder down her back */}
        <path fill="url(#pallu)" d="M162 190Q206 180 220 212Q196 300 190 380Q186 500 174 560L122 552Q134 430 132 340Q140 240 162 190Z" />
        <path d="M164 192Q136 260 136 350T124 550" fill="none" stroke="url(#motif)" strokeWidth="15" />
        <path d="M182 190Q154 280 154 370T146 552M200 196Q176 280 172 380T164 556" fill="none" stroke="#700728" strokeWidth="2.5" />
        <path d="M218 214Q196 300 190 380T174 558" fill="none" stroke="url(#zari)" strokeWidth="4" />
        {/* long hair down her back */}
        <g className="sway">
          <path fill="url(#herHair)" d="M112 100C92 140 112 170 96 214C80 252 98 282 82 322C72 352 88 372 80 400C102 388 100 366 110 346C126 316 108 290 124 262C140 232 128 196 146 176C150 130 140 96 112 100Z" />
          <path d="M116 130C100 180 120 210 102 250S104 320 90 370M130 150C118 190 134 220 116 262S114 326 100 356" fill="none" stroke="#63392a" strokeWidth="1.5" opacity=".7" />
        </g>
        <path d="M134 176Q156 214 172 190" fill="none" stroke="url(#gold)" strokeWidth="2.6" />
        <g transform="translate(152 116) rotate(7)">
          <g className="headmove"><HerHead look={look} smile={0.6} /></g>
        </g>
      </g>
    </svg>
  )
}
