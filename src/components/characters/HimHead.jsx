import { Eye } from './Face'

const stubble = Array.from({ length: 150 }, (_, i) => {
  const a = i * 2.39996
  const r = Math.sqrt((i + 0.5) / 150)
  return [Math.cos(a) * r * 44, -46 + Math.sin(a) * r * 22]
})

export default function HimHead({ look, closed, smile = 1 }) {
  return (
    <g>
      <ellipse cx="-47" cy="0" rx="9" ry="15" fill="#c8896a" transform="rotate(-8 -47 0)" />
      <ellipse cx="47" cy="0" rx="9" ry="15" fill="#c8896a" transform="rotate(8 47 0)" />
      <circle cx="49" cy="11" r="2.4" fill="#eef1f6" />
      <path fill="url(#himSkin)" d="M0-64C33-64 46-44 45-14C45 14 40 34 28 47Q16 62 0 63Q-16 62-28 47C-40 34-45 14-45-14C-46-44-33-64 0-64Z" />
      {/* short crop with faded sides */}
      <path fill="url(#himFade)" d="M-45-2C-52-50-32-74 0-74S52-50 45-2L40-6C40-24 38-34 32-40Q0-47-32-40C-38-34-40-24-40-6Z" />
      <path fill="#241410" d="M-39-40C-42-64-22-76 0-76S42-64 39-40Q20-47 0-45T-39-40Z" />
      <g fill="#4d3025">{stubble.map(([x, y], i) => <circle key={i} cx={x * 0.82} cy={y - 9} r=".9" />)}</g>
      {/* beard: soft shadow, defined jawline, moustache and chin tuft */}
      <path fill="#3a1f16" opacity=".22" d="M-44 6C-40 30-30 52-12 60Q0 66 12 60C30 52 40 30 44 6C34 30 24 34 14 27Q0 22-14 27C-24 34-34 30-44 6Z" />
      <path fill="#1f100c" d="M-43 8C-39 34-28 52-13 60Q0 67 13 60C28 52 39 34 43 8C36 30 30 42 18 49Q9 55 0 54Q-9 55-18 49C-30 42-36 30-43 8Z" />
      <path fill="#1c0e0a" d="M-7 42Q0 39 7 42L4 56H-4Z" />
      <g fill="none" stroke="#1f100c" strokeLinecap="round">
        <path d="M-34-20Q-22-27-7-20" strokeWidth="5" /><path d="M7-20Q22-27 34-20" strokeWidth="5" />
      </g>
      <Eye x={-20} y={-6} look={look} closed={closed} />
      <Eye x={20} y={-6} look={look} closed={closed} />
      <path d="M3-6Q4 6 8 14Q5 20-2 19Q-6 19-8 16" fill="none" stroke="#a96b4e" strokeWidth="2" strokeLinecap="round" />
      <path fill="#b86a64" d={`M-14 ${33 - smile * 2}Q0 34 14 ${33 - smile * 2}Q8 ${40 + smile} 0 ${40 + smile}Q-8 ${40 + smile}-14 ${33 - smile * 2}Z`} />
      <path fill="#1c0e0a" d="M0 23C9 20 16 24 22 29Q27 33 31 29C30 37 22 38 15 35Q6 31 0 33Q-6 31-15 35C-22 38-30 37-31 29Q-27 33-22 29C-16 24-9 20 0 23Z" />
    </g>
  )
}
