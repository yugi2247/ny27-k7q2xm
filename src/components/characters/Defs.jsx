// One set of gradients and fabric patterns for every character (rendered once).
const lin = (id, stops, x2 = 1, y2 = 0) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
  </linearGradient>
)
const rad = (id, stops, cx = '42%', cy = '36%') => (
  <radialGradient id={id} cx={cx} cy={cy} r="68%">
    {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
  </radialGradient>
)

export default function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {rad('herSkin', [[0, '#fbd9bd'], [0.65, '#f0bd9c'], [1, '#d99a7b']])}
        {rad('himSkin', [[0, '#e9b694'], [0.65, '#d49a76'], [1, '#ad7254']])}
        {rad('blush', [[0, '#e8697a', 0.5], [1, '#e8697a', 0]], '50%', '50%')}
        {lin('herHair', [[0, '#1a0b08'], [0.45, '#3c1f18'], [1, '#160907']], 1, 1)}
        {lin('himFade', [[0, '#2b1913'], [0.55, '#3a251d'], [1, '#c08665']], 0, 1)}
        {lin('saree', [[0, '#6d0a2c'], [0.3, '#c0124a'], [0.5, '#e32564'], [0.72, '#ab0d40'], [1, '#63082a']])}
        {lin('pallu', [[0, '#8d0b36'], [0.5, '#d41a57'], [1, '#77082e']])}
        {lin('zari', [[0, '#8f8a93'], [0.35, '#f6f2f7'], [0.6, '#b9b2bc'], [1, '#e9e4ea']], 1, 1)}
        {lin('gold', [[0, '#fff0b0'], [0.45, '#e8b23d'], [1, '#9a6410']], 1, 1)}
        {lin('jacket', [[0, '#141638'], [0.45, '#333a7c'], [1, '#10112c']])}
        {lin('trouser', [[0, '#cbb692'], [0.5, '#f3e4c4'], [1, '#b19a75']])}
        <pattern id="brocade" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#b20f43" />
          <path d="M6 1Q9 4 6 6Q3 4 6 1ZM6 11Q3 8 6 6Q9 8 6 11ZM1 6Q4 3 6 6Q4 9 1 6ZM11 6Q8 9 6 6Q8 3 11 6Z" fill="#d9ced8" opacity=".62" />
        </pattern>
        <pattern id="motif" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="url(#zari)" />
          <path d="M2 9C2 2 10 2 10 6C10 9 6 9 6 6" fill="none" stroke="#9c1945" strokeWidth="1.3" />
          <circle cx="3" cy="3" r="1.1" fill="#9c1945" />
        </pattern>
        <pattern id="butta" width="34" height="38" patternUnits="userSpaceOnUse">
          <path d="M8 6l2 3-2 3-2-3ZM25 25l2 3-2 3-2-3Z" fill="#f3d9e6" opacity=".45" />
        </pattern>
      </defs>
    </svg>
  )
}
