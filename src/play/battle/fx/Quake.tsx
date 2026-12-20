import type { CSSProperties } from 'react'
import { nth, type FxProps } from './parts'

/** 每一腳踩下去，碎石往哪邊彈（-1 往後、1 往前） */
const ROCKS = [-1, -0.3, 0.8]

/** 地震：出招的人一跺腳，地上裂開一道發光的縫，腳印（招式的 icon）沿著地面一個接一個蓋過去，每一腳揚起塵土、碎石彈開，最後一腳剛好踩在對手腳下 */
export default function Quake({ hero }: FxProps) {
  return <>
    <svg className="quake-crack" viewBox="0 0 100 10" preserveAspectRatio="none">
      <path className="halo" d="M0 5L9 2L17 8L28 3L37 7L49 2L60 8L71 3L82 7L91 3L100 5" />
      <path d="M0 5L9 2L17 8L28 3L37 7L49 2L60 8L71 3L82 7L91 3L100 5" />
    </svg>
    {[1, 2, 3].map((k) => (
      <div key={k} className="quake-step" style={nth(k)}>
        <i className="duel-dust" />
        {ROCKS.map((dx) => <b key={dx} style={{ '--dx': dx } as CSSProperties} />)}
        <span className="duel-icon">{hero.icon}</span>
      </div>
    ))}
  </>
}
