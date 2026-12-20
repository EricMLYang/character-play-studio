/**
 * 他自己寫的字。座標是 hanzi-writer 內部的（x 0–1024、y -124–900 且朝上），
 * 翻成 SVG 的方向就好，不用知道當時畫布多大。
 */
export function Handwriting({ strokes, char }: { strokes?: number[][]; char: string }) {
  if (!strokes?.some((s) => s.length >= 2)) return <span className="hand-fallback">{char}</span>
  return (
    <svg className="hand" viewBox="0 0 1024 1024" aria-hidden>
      <g transform="translate(0 900) scale(1 -1)">
        {strokes.map((s, i) => s.length >= 2 && (
          <polyline key={i} points={s.join(' ')} fill="none" stroke="currentColor" strokeWidth="64"
            strokeLinecap="round" strokeLinejoin="round" style={{ ['--i' as any]: i }} />
        ))}
      </g>
    </svg>
  )
}

