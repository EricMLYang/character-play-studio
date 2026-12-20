import { boing, hic, magic } from '../../../lib/sfx'
import { At, Icon, ink, sides, sin } from '../../../story/films/ReelKit'
import { Actor } from '../../gag/Actor'
import type { Secret } from '../types'

/** 奶油鬍子：小老鼠說沒偷吃，嘴邊的奶油鬍子卻越長越長，最後打成蝴蝶結 */
const cake: Secret = {
  sounds: [hic, boing, magic],
  Scene: ({ t, bump, act, end, dance, y }) => <>
    <Icon x={171} y={301} s={167}>🎂</Icon>
    <At x={450} y={y} s={1.19}><Actor name="mouse" t={t} energy={bump + .34 * dance} />
      {/* 左右兩撇鬍子：第二幕變長，第三幕往中間捲 */}
      {sides.map((s) => <At key={s} x={s * 4} y={10} w={s} r={4 * sin(t * 7)}>
        <path d={`M0 0 Q${40 + 112 * act} ${-34 - 28 * end} ${26 + 128 * act - 61 * end} ${7 + 21 * end} Q${36 + 96 * act} ${22 + 38 * end} 0 12Z`} fill="#fff3d8" stroke={ink} strokeWidth="4" />
      </At>)}
      <circle cy="12" r={18 * end} fill="#f94267" stroke={ink} strokeWidth={3 * end} />
    </At>
  </>,
}

export default cake
