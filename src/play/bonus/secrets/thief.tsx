import { boing, magic, plop } from '../../../lib/sfx'
import { At, Icon, ink, sin } from '../../../story/films/ReelKit'
import { Pig } from '../Pig'
import { Dumpling } from '../shows/dumpling'
import type { Secret } from '../types'

/** 包子抓小偷：豬偵探叫包子追小偷，包子一路聞，帽子一掀，小偷就在下面 */
const thief: Secret = {
  sounds: [magic, boing, plop],
  // 第二幕左右跑來跑去，第三幕停下來
  move: ({ t, act, end }) => ({ dx: act * (1 - end) * 159 * sin(t * 3) }),
  Scene: ({ t, bump, act, end, dance, x, y }) => <>
    <At x={x} y={y - 16 * act * dance} r={-11 * act * sin(t * 7)}>
      <Pig char="" t={t} hits={0} tapAge={9} acting={{ lift: bump + end, gasp: act > .1, look: -6, stride: act * sin(t * 16), mood: end > .3 ? 'gasp' : undefined }} />
      {/* 偵探帽：第三幕飛起來 */}
      <At x={0} y={-86 - 78 * end} r={end * 23}><path d="M-86 0Q-72 -85 0 -76Q84 -75 85 0Z" fill="#c58d59" stroke={ink} strokeWidth="6" />
        <rect x="-104" y="-12" width="208" height="24" rx="12" fill="#f9ce78" stroke={ink} strokeWidth="6" /></At>
    </At>
    <At x={x - 202 + 202 * end} y={291 - 49 * dance * act - 144 * end} s={.66 - .22 * end}>
      <Dumpling size={210} t={t} small />
    </At>
    <Icon x={x + 127} y={y - 51} s={94 * end}>🔍</Icon>
  </>,
}

export default thief
