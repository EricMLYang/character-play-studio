import { drum, toot } from '../../../lib/sfx'
import { At, Icon, abs, ink, sides, sin } from '../../../story/films/ReelKit'
import { Actor } from '../../gag/Actor'
import type { Secret } from '../types'

/** 屁屁指揮家：雷蛙睡著了，兩邊的鼓自己響，原來是屁屁拿著指揮棒 */
const thunderdance: Secret = {
  sounds: [drum, drum, toot],
  night: true,
  // 跟著鼓點一上一下
  move: ({ act, dance }) => ({ lift: act * dance * 71 }),
  Scene: ({ t, bump, act, end, dance, x, y }) => <>
    {sides.map((s) => <At key={s} x={400 + s * 227} y={282 - abs(sin(9 * t + s)) * 76 * act} r={s * 16 * sin(t * 9) * act}>
      <Icon x={0} y={0} s={154}>🥁</Icon>
      {/* 🎶 是黑的，夜裡看不見，用亮黃的音符 */}
      <text x={0} y={-100} fontSize={74 * act} fontWeight="bold" fill="#ffe25a" stroke={ink} strokeWidth={9 * act} paintOrder="stroke" strokeLinejoin="round" textAnchor="middle">♫</text>
    </At>)}
    <At x={x} y={y} r={-28 + act * 28 + sin(t * 9) * 14 * act} s={1.17}>
      <Actor name="frog" t={t} energy={bump + act * dance} sleep />
      {/* 💤 是深藍色，夜裡看不見，自己寫白色的 Z */}
      {[0, 1].map((i) => <text key={i} x={-104 - i * 40} y={-84 - i * 34 + sin(t * 3 + i) * 5} fontSize={(58 - i * 16) * (1 - act)} fontWeight="bold" fill="white" textAnchor="middle">Z</text>)}
      {/* 第三幕：兩根指揮棒 */}
      {sides.map((s) => <At key={s} x={s * 56} y={74} r={s * (sin(t * 11) * 32 + 60)} s={end}>
        <path d="M0 0V-133" stroke={ink} strokeWidth="15" strokeLinecap="round" /><path d="M0 0V-133" stroke="#fff3d6" strokeWidth="7" strokeLinecap="round" /><circle cy="-135" r="15" fill="#ffce43" stroke={ink} strokeWidth="4" />
      </At>)}
    </At>
    <Icon x={241} y={315} s={119 * end}>💨</Icon>
  </>,
}

export default thunderdance
