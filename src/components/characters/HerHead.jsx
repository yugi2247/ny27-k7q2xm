import { Eye } from './Face'

// Chetu's head. Used by every view of her, so her face, hair and gold never drift between scenes.
export function HerHairBack() {
  return (
    <g className="sway">
      <path fill="url(#herHair)" d="M-4-74C-52-76-66-34-62 6C-58 44-76 66-70 100C-84 128-66 150-74 178C-62 196-44 190-40 206C-24 188-30 170-20 150C-14 120-30 90-22 60L40 40C52 66 44 96 56 118C50 138 62 150 72 152C66 128 80 104 66 76C56 50 66 26 62-6C62-48 40-73-4-74Z" />
      <g fill="none" stroke="#5a3326" strokeWidth="1.6" opacity=".7" strokeLinecap="round">
        <path d="M-52 30C-48 66-70 92-58 122S-60 160-52 184" />
        <path d="M-40 56C-34 86-56 110-42 138S-46 168-40 190" />
        <path d="M52 36C48 66 66 86 58 112S64 136 68 146" />
      </g>
    </g>
  )
}

function Earring({ side }) {
  return (
    <g transform={`translate(${side * 47} 16)`}>
      <g className="dangle">
        <g fill="url(#gold)" stroke="#8a5a12" strokeWidth=".6">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 5} cy={Math.sin((a * Math.PI) / 180) * 5} r="3.2" />
          ))}
          <circle r="3" />
          <path d="M-5 9Q0 3 5 9L6 14H-6Z" />
        </g>
        <g fill="#f6cf6a">
          <circle cx="-4" cy="17" r="1.8" /><circle cy="18" r="1.8" /><circle cx="4" cy="17" r="1.8" />
        </g>
      </g>
    </g>
  )
}

export default function HerHead({ look, closed, smile = 1 }) {
  return (
    <g>
      <ellipse cx="-44" cy="6" rx="8" ry="12" fill="#e5ab8b" />
      <ellipse cx="44" cy="6" rx="8" ry="12" fill="#e5ab8b" />
      <path fill="url(#herSkin)" d="M0-60C32-60 47-36 46-6C46 24 32 46 14 57Q0 65-14 57C-32 46-46 24-46-6C-47-36-32-60 0-60Z" />
      <ellipse cx="-28" cy="18" rx="12" ry="8" fill="url(#blush)" />
      <ellipse cx="28" cy="18" rx="12" ry="8" fill="url(#blush)" />
      <g fill="none" stroke="#2b140d" strokeWidth="3.2" strokeLinecap="round" opacity=".92">
        <path d="M-33-17Q-21-24-8-19" /><path d="M8-19Q21-24 33-17" />
      </g>
      <Eye x={-20} y={-4} look={look} closed={closed} lash />
      <Eye x={20} y={-4} look={look} closed={closed} lash />
      <path d="M2-4Q3 8 6 16Q3 21-4 19" fill="none" stroke="#c4846a" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="0" cy="-23" r="2.6" fill="#7a0d2c" />
      <g>
        <path fill="#c2465c" d={`M-15 ${33 - smile * 2}Q-7 29 0 32Q7 29 15 ${33 - smile * 2}Q0 37-15 ${33 - smile * 2}Z`} />
        <path fill="#d96678" d={`M-15 ${33 - smile * 2}Q0 37 15 ${33 - smile * 2}Q8 ${43 + smile} 0 ${43 + smile}Q-8 ${43 + smile}-15 ${33 - smile * 2}Z`} />
      </g>
      {/* hairline, centre-left parting and the loose strands from her photo */}
      <path fill="url(#herHair)" d="M-6-70C-40-68-58-42-52 8C-46-8-42-28-32-36C-20-44-12-50-6-62C4-48 24-44 34-34C44-24 46-6 52 8C60-40 34-72-6-70Z" />
      <g className="sway" fill="none" stroke="#1d0d09" strokeLinecap="round">
        <path d="M-40-38C-54-12-40 8-50 30S-48 56-56 70" strokeWidth="3" />
        <path d="M40-36C54-14 44 6 52 24S48 46 56 58" strokeWidth="2.2" />
      </g>
      <path d="M-6-66C-24-60-38-48-44-28" fill="none" stroke="#6b3d2c" strokeWidth="1.5" opacity=".6" />
      <Earring side={-1} />
      <Earring side={1} />
    </g>
  )
}
