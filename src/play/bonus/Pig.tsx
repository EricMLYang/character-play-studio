import { useId } from 'react'
import { Arms, Eyes } from './Kit'
import { bounceAt, clamp01 } from './motion'
import type { StageProps } from './types'

const { sin, cos, PI } = Math
const sides = [-1, 1]
const cocoa = '#612d40'

/** 臉：smile 笑、grin 大笑瞇眼、bliss 閉眼陶醉、sad 八字眉、ouch 眼睛擠成 ><、gasp 圓嘴。沒給就照原本的樣子 */
export type PigMood = 'smile' | 'grin' | 'bliss' | 'sad' | 'ouch' | 'gasp'

function PigMouth({ mood, t }: { mood: PigMood; t: number }) {
  if (mood === 'gasp') return <ellipse cy="42" rx="11" ry={13 + 2 * sin(t * 9)} fill={cocoa}/>
  if (mood === 'grin') return <g><path d="M-26 31Q0 40 26 31Q22 66 0 66Q-22 66 -26 31Z" fill="#8d2243"/><path d="M-13 56Q0 48 13 56Q8 64 0 64Q-8 64 -13 56Z" fill="#ff8796" stroke="none"/></g>
  if (mood === 'sad') return <path d="M-17 50Q0 34 17 50" fill="none"/>
  if (mood === 'ouch') return <path d="M-22 46q7 -10 14 0t15 0t15 0" fill="none"/>
  return <path d="M-22 36Q0 58 22 36" fill="none"/>
}

export function Pig({ t, char, hits, tapAge, acting }: StageProps & {
  acting?: { lift: number; stride: number; look: number; gasp: boolean; noNose?: boolean; mood?: PigMood; red?: number }
}) {
  const id = useId()
  const tap = clamp01(tapAge / .78)
  const poke = sin(PI * tap)
  const sneeze = char === '雪'
  const action = clamp01((t - 1.46) / .4) * clamp01((3.5 - t) / .45)
  const frozen = sneeze ? action : 0
  const cookie = char === '餅' ? action : 0
  const teeth = char === '石' ? clamp01((t - 1.78) / .94) : 0
  // 咬石頭崩了牙：擠眼到牙齒飛完
  const mood = acting?.mood ?? (teeth > .1 && t < 3.3 ? 'ouch' : undefined)
  const jump = bounceAt(tap < 1 ? tap : acting ? 0 : (t - 1.28) / 1.53)
  const shiver = char && (t < 1.4 || frozen) ? 3 * sin(t * 58) : 0
  const puff = hits % 3 === 2 ? clamp01(tap * 4) * clamp01((1.35 - tapAge) * 3) : 0
  const flip = hits && hits % 3 === 0 && char === '石' ? 360 * clamp01((tap - .33) / .41) : 0
  const nose = 1 + puff * .12 + poke * (hits % 3 === 2 ? .04 : .46) + cookie * .28 + frozen * .32 + .04 * sin(6 * t)
  const lift = Math.max(jump.lift, acting?.lift ?? 0)
  return <g stroke={cocoa} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"
    transform={`translate(${shiver} ${-jump.height * .58}) rotate(${jump.tilt + flip})`}>
    <defs><radialGradient id={id} cx=".32" cy=".23" r=".8">
      <stop stopColor="#ffe7d8"/><stop offset=".63" stopColor="#ffb5ae"/><stop offset="1" stopColor="#ff8189"/>
    </radialGradient></defs>
    <path fill="none" stroke="#b84661" strokeWidth="7" d="M68 65q38 6 33-17t-15 1t36 -2"/>
    {sides.map(s => <g key={s} transform={`translate(${s * 38} 83) rotate(${s * (lift * 43 + (acting?.stride ?? 0) * 62)})`}>
      <rect x="-20" y="-12" width="40" height="37" rx="16" fill="#804454"/>
      <path d="M0 22v-10"/>
    </g>)}
    <g transform={`translate(0 84) scale(${jump.width} ${1 / jump.width}) translate(0 -84)`}>
      <g transform="translate(0 34) scale(.76)"><Arms t={t} lift={lift} fill="#ffada9"/></g>
      <ellipse cy="43" rx="71" ry="49" fill="#ff939d"/>
      <ellipse cy="60" rx="41" ry="24" stroke="none" fill="#ffcfbe"/>
      <path d="M48 38Q80 30 116 70L99 92L52 55Z" fill="#08a5aa"/>
      <rect x="-78" y="18" width="156" height="39" rx="19" fill="#19cbc2"/>
      <path d="M-50 34Q0 53 52 34" fill="none" stroke="#fff7ba" strokeWidth="9"/>
      <g transform={`translate(0 ${-16 + 3 * sin(t * 6)})`}>
        {sides.map(s => <g key={s} transform={`scale(${s} 1) translate(54 -50) rotate(${lift * 25 + poke * 37})`}>
          <path d="M-21 -6 Q-16 -65 34 -35 Q65 -20 26 28Z" fill="#ffa497"/>
          <path d="M-4 -8 Q27 -43 29 13Z" stroke="none" fill="#ea667d"/>
        </g>)}
        <path d="M-92 -8 C-93 -111 93 -111 92 -8 C122 81 -122 81 -92 -8Z" fill={`url(#${id})`}/>
        {!!acting?.red && <path d="M-92 -8 C-93 -111 93 -111 92 -8 C122 81 -122 81 -92 -8Z" fill="#ff2f1f" stroke="none" opacity={.55 * acting.red}/>}
        <g transform="translate(0 -24)">
          <Eyes look={acting?.look ?? -7 * cos(t * 3)} lift={lift} small={mood === 'sad' || mood === 'ouch'}
            blink={t % 2.4 > 2.28 || frozen > .8 || poke > .8 || mood === 'grin' || mood === 'bliss'} hide={mood === 'ouch'}/>
          {(mood === 'sad' || mood === 'ouch') && sides.map(s => <g key={s} transform={`scale(${s} 1) translate(44 3)`} fill="none">
            <path d="M-16 -31L13 -21"/>
            {mood === 'ouch' && <path d="M13 -11L-11 1L13 13" strokeWidth="8"/>}
          </g>)}
        </g>
        {puff > 0 && sides.map(s => <circle key={s} cx={s * 68} cy="17" r={14 + puff * 21} fill="#ff9298"/>)}
        {mood ? <PigMouth mood={mood} t={t}/> : puff > .3 || acting?.gasp ? <circle cy="42" r={acting?.gasp ? 11 : 5} fill={cocoa}/> : <path d={`M-20 37Q0 44 20 37 Q0 ${60 + 12 * lift} -20 37Z`} fill="#ce365d"/>}
        <g opacity={acting?.noNose ? 0 : 1} transform={`translate(0 ${12 + 12 * (nose - 1)}) scale(${nose}) rotate(${poke * 25 + cookie * 19 * sin(t * 7)})`}>
          <rect x="-35" y="-21" width="70" height="46" rx={21 - 14 * frozen} fill={cookie ? '#ffc469' : frozen ? '#91edff' : '#ff7287'}/>
          {sides.map(s => <ellipse key={s} cx={s * 13} rx="6" ry="10" fill={cocoa} stroke="none"/>)}
          {cookie > 0 && [-24,-5,22,4].map((x,i) => <circle key={x} cx={x} cy={i%2 ? 14 : -11} r="4" fill="#84372c" stroke="none"/>)}
          {frozen > 0 && <path d="M-30 20l9 27 8-27 8 14 5-14 10 21 9-21" fill="#bffffe" stroke="#3888bd" strokeWidth="3"/>}
        </g>
      </g>
    </g>
    {teeth > 0 && teeth < 1 && sides.map(s => <g key={s} transform={`translate(${s * (13 + teeth * 176)} ${24 - sin(PI * teeth) * 175 + 107 * teeth}) rotate(${s * 490 * teeth})`}>
      <rect x="-12" y="-15" width="24" height="30" rx="7" fill="white" strokeWidth="3"/>
    </g>)}
  </g>
}
