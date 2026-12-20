import { Trail, type FxProps } from './parts'

/** 火系的預設特效：飛行物再帶兩顆元素一起飛，一顆偏高、一顆偏低 */
export default function Volley({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    <div className="duel-shot">{hero.icon}</div>
    <div className="duel-shot high">{hero.element}</div>
    <div className="duel-shot low">{hero.element}</div>
  </>
}
