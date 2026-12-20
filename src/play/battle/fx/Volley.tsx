import { Projectile, Trail, type FxProps } from './parts'

/** 一次三顆（火系的預設）：飛行物再帶兩顆元素一起飛，一顆偏高、一顆偏低 */
export default function Volley({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    <Projectile icon={hero.icon} />
    <div className="duel-shot high"><span className="duel-icon">{hero.element}</span></div>
    <div className="duel-shot low"><span className="duel-icon">{hero.element}</span></div>
  </>
}
