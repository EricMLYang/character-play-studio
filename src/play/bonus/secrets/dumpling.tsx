import { boing, cheer, plop } from '../../../lib/sfx'
import { At, Icon, ink, sin } from '../../../story/films/ReelKit'
import { Dumpling } from '../shows/dumpling'
import type { Secret } from '../types'

/** 爸爸的餃子上學去：小餃子揹書包蹦蹦跳跳，書包一打開，大餃子爸爸坐在裡面 */
const dumpling: Secret = {
  sounds: [plop, boing, cheer],
  Scene: ({ t, act, end, dance, bounce }) => <>
    <At x={299 + 41 * act} y={249 - 70 * dance * act - bounce} r={10 * sin(t * 7)}>
      <Dumpling size={223} t={t} small />
    </At>
    {/* 書包：第二幕長大，第三幕蓋子掀開、爸爸從裡面冒出來 */}
    <At x={472 + 56 * act} y={260 - act * dance * 38} s={.43 + .54 * act}>
      <At x={0} y={-131 * end} s={end} r={7 * sin(5 * t)}><Dumpling size={238} t={t} small />
        <path d="M-57 6Q-27 -17 0 3Q27 -17 57 6Q24 27 0 11Q-24 27 -57 6" fill={ink} /></At>
      <rect x="-108" y="-49" width="216" height="151" rx="33" fill="#3577d9" stroke={ink} strokeWidth="8" />
      <rect x="-77" y="5" width="154" height="73" rx="20" fill="#86caff" stroke={ink} strokeWidth="6" />
      <Icon x={0} y={37} s={53}>⭐</Icon>
      <rect x="-113" y={-83 - 24 * end} width="226" height="69" rx="33" fill="#579afa" stroke={ink} strokeWidth="7" />
    </At>
  </>,
}

export default dumpling
