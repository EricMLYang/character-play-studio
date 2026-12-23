import { achoo, hic, plop } from '../../../lib/sfx'
import { At, Icon, seq, sides, sin } from '../../../story/films/ReelKit'
import { Pig } from '../Pig'
import type { Secret } from '../types'

/** 鼻子爆米花：小豬鼻子裡的玉米啪啪爆開，最後兩邊堆滿爆米花 */
const cold: Secret = {
  sounds: [hic, plop, achoo],
  Scene: ({ t, u, bump, act, end, x, y, ease, arc }) => <>
    <At x={x} y={y} s={1.18} r={-11 * arc(1.84, .4)}>
      <Pig t={t} hits={2} tapAge={u < 2 ? 1 - act * .58 : 2} char="" acting={{ gasp: act > .2, stride: 0, look: -3, lift: end + bump, mood: end > .6 ? 'grin' : undefined }} />
    </At>
    {/* 玉米飛進鼻子 */}
    <Icon x={207 + 196 * ease(.36, .5)} y={224 - 72 * arc(.36, .5)} s={80 * (1 - ease(.76, .2))}>🌽</Icon>
    {/* 爆米花從兩個鼻孔噴出來，一顆一顆畫拋物線 */}
    {seq(28).map((i) => {
      const f = (t * 1.12 + i * .173) % 1, s = i % 2 ? 1 : -1
      return <At key={i} x={x + s * (17 + f * (191 + (i % 7) * 26))} y={y - 8 - (202 + i % 3 * 23) * sin(f * 3.14) + 154 * f * f} r={f * 386} s={act * (1 + .5 * bump)}>
        <path d="M-14 1Q-25 -16 -6 -15Q9 -30 14 -8Q31 4 13 10Q8 24 -5 15Q-24 19 -14 1Z" fill="#fff6c0" stroke="#c57c27" strokeWidth="3" /><circle r="6" fill="#ffb538" />
      </At>
    })}
    {sides.map((s) => <Icon key={s} x={x + s * 193} y={317} s={136 * end}>🍿</Icon>)}
  </>,
}

export default cold
