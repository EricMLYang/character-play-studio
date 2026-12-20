import type { CSSProperties } from 'react'
import type { FxProps } from './parts'

/** 落點（占舞台的 %）：散在對手身上，最後一顆打在正中間（命中點） */
const DROPS = [[66, 70], [84, 64], [70, 50], [81, 80], [75, 60]]

/** 從天而降：招式的 icon 一顆接一顆從舞台上面掉到對手身上，最後一顆剛好命中 */
export default function Rain({ hero }: FxProps) {
  return <>
    {DROPS.map(([x, y], k) => (
      <div key={k} className="rain-drop duel-icon" style={{ '--k': k, left: `${x}%`, top: `${y}%` } as CSSProperties}>{hero.icon}</div>
    ))}
  </>
}
