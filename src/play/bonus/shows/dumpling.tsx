import { useId } from 'react'
import { boing, bubble, clink, drum, hic, plop, pops } from '../../../lib/sfx'
import { actingAt } from '../../dumplingMotion'
import { bounceAt, clamp01 } from '../motion'
import { Arms, Burst, Camera, Eyes } from '../Kit'
import type { Cue, Show, StageProps } from '../types'

const { sin, PI } = Math
const cocoa = '#50253a'
const faces: Record<string, string> = { 糖: '🍿', 果: '🍎', 蟲: '🐛', 冰: '❄️', 茶: '🌱', 心: '💗' }

// 同一顆餃子也演原故事的遠景，縮小時只畫表情，手腳不會穿過盤子。
export function Dumpling({ size, t, action = '', tapAge = 10, small = false }: {
  size: number; t: number; action?: string; tapAge?: number; small?: boolean
}) {
  const id = useId()
  const tapped = tapAge < .78
  const { height, width, tilt, lift, p, kiss } = actingAt(action, t, tapAge)
  const delayed = bounceAt(p - .055)
  const active = t > 1.45 && !small
  const cold = active && action === '冰'
  const laugh = active && action === '蟲'
  const shiver = kiss ? -52 * kiss : cold ? sin(t * 68) * 4 : laugh ? sin(t * 34) * 6 : 0
  const turn = tapped ? 360 * clamp01((p - .35) / .39) : 0
  const blink = kiss > .5 || t % 2.29 > 2.15 || (p > .24 && p < .37) || (p > .73 && p < .8)
  const look = small ? sin(t * 4) * 4 : t < 1.1 ? -5 : tapped ? 0 : 3 * sin(t * 5)
  const air = small ? 0 : height
  const w = small ? 1 : width + .015 * sin(5 * t)
  const head = -70 + (delayed.width - 1) * 33
  const leg = active && action === '蟲' ? sin(t * 23) * 24 : 12 * lift
  return <g transform={`scale(${size / 260})`}>
    <defs>
      <radialGradient id={id} cx=".43" cy=".28" r=".77">
        <stop stopColor="#fffef2"/><stop offset=".64" stopColor={cold ? '#b2efff' : '#ffe7ae'}/>
        <stop offset="1" stopColor={cold ? '#38a6cd' : '#e99352'}/>
      </radialGradient>
    </defs>
    <g transform={`translate(${shiver} ${(small ? 29 : 0) - air}) rotate(${small ? 0 : turn + tilt + 2 * sin(5 * t)})`}
      stroke={cocoa} strokeWidth={small ? 8 : 5} strokeLinecap="round" strokeLinejoin="round">
      {!small && [-1, 1].map(s => <g key={s} transform={`translate(${s * 46} 54) rotate(${s * 9 + leg})`}>
        <path d="M0 0 Q-6 10 0 28" fill="none" strokeWidth="10"/>
        <ellipse cx={s * 4} cy="30" rx="19" ry="11" fill="#ed653d"/>
      </g>)}
      <g transform={`translate(0 64) scale(${w} ${1 / w}) translate(0 -64)`}>
        {!small && <Arms t={t} lift={delayed.lift}/>}
        <path d={`M-110 16 Q-110 -5 -85 -23 Q-78 ${head} -50 ${head + 10} Q-25 ${head - 34} 0 ${head - 3} Q32 ${head - 32} 53 ${head + 9} Q82 ${head} 88 -20 C140 34 90 69 0 68 Q-111 70 -110 16Z`}
          fill={`url(#${id})`}/>
        <path d={`M-85 -23 Q-76 -39 -58 -33 M-50 ${head+10} Q-34 -49 -38 -38 M0 ${head-3} L0 -45 M53 ${head+9} Q32 -49 38 -38 M88 -20 Q75 -39 60 -33`}
          fill="none" stroke="#c58146" strokeWidth="5"/>
        <Eyes blink={blink || laugh} look={look} lift={lift} small={small} cold={cold}/>
        {cold ? <path d="M-21 30 l7 -7 7 7 7 -7 7 7 7 -7 7 7" fill="none"/> :
          kiss > .36 ? <path d="M-7 14 Q-30 18 -12 25 Q-26 35 -5 35 L5 25Z" fill="#ff4f68"/> :
          tapped || lift > .45 ? <ellipse cy="22" rx="13" ry={12 + 10 * lift} fill="#9c3852"/> :
          <path d={`M-23 17 Q0 25 23 17 Q0 ${laugh ? 78 : 56} -23 17Z`} fill="#ff6179"/>}
      </g>
    </g>
  </g>
}

// 同一段戲點越多次，飛出來的東西越多，最多七顆。手指放開也會自己收尾。
function Kitchen({ char, t, tapAge, hits }: StageProps) {
  const id = useId()
  const surprised = tapAge < .8
  const k = surprised ? tapAge / .8 : (t - 1.56) / 1.4
  const pulse = sin(PI * clamp01(k))
  const zoom = 1 + pulse * .052
  const { height, swing, kiss } = actingAt(char, t, tapAge)
  const ice = clamp01((t - 1.6) * 5) * (1 - clamp01((t - 2.74) * 3))
  const fruit = clamp01((t - 1.51) / .62)
  const appleY = 91 + 115 * fruit ** 2 - 74 * sin(PI * clamp01((t - 2.13) / .67)) - 43 * clamp01((t - 2.55) * 4)
  const sprout = clamp01((t - 1.36) * 4) * (1 - clamp01((t - 2.8) * 3))
  return <>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#55bcb1"/><stop offset="1" stopColor="#faffd6"/>
      </linearGradient>
      <pattern id={id+'tile'} width="74" height="74" patternUnits="userSpaceOnUse">
        <rect width="74" height="74" rx="6" fill="none" stroke="white" opacity=".24" strokeWidth="4"/>
      </pattern>
    </defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    <rect width="800" height="320" fill={`url(#${id}tile)`}/>
    <path d="M0 303H800V450H0Z" fill="#edaa69"/>
    <path d="M0 321H800M0 400H800" stroke="#cc7544" strokeWidth="5" opacity=".48"/>
    <path d="M0 0H800V12H0Z" fill="#a94d3d"/>
    {Array.from({length: 10}, (_, i) => <path key={i} d={`M${80*i} 0h80v25a40 24 0 0 1 -80 0Z`} fill={i%2 ? '#fff6dc' : '#fa7355'}/>)}
    <Camera zoom={zoom}>
      <ellipse cx="545" cy="354" rx="166" ry="35" fill="#924723" opacity=".3"/>
      <ellipse cx="545" cy="345" rx="169" ry="38" fill="#99bfd2"/>
      <ellipse cx="545" cy="337" rx="169" ry="36" fill="#fdf7ed" stroke="#fcffff" strokeWidth="7"/>
      <ellipse cx="545" cy="336" rx={93 - pulse * 29} ry="17" opacity={.21 - .1 * pulse} fill="#5b3436"/>
      <g transform="translate(545 241)"><Dumpling size={270} t={t} action={char} tapAge={tapAge}/></g>
      <Burst k={k} hits={hits} icon={faces[char]}/>
    </Camera>
    {char === '果' && t > 1.45 && t < 3.3 && <text x="545" y={appleY} textAnchor="middle" fontSize={70 * clamp01((t - 1.45) * 7)}>🍎</text>}
    {char === '冰' && ice > 0 && <g transform={`translate(545 331) scale(${ice})`} stroke="#e7fdff" strokeWidth="5" strokeLinejoin="round">
      <path d="M-102 4L-113 -39L-76 -30L-62 -72L-21 -43L7 -67L34 -39L81 -68L84 -30L111 -43L100 4Z" fill="#50d1ef" opacity=".82"/>
      <path d="M-78 -26L-60 -7M-60 -32L-46 -18M43 -17L60 -36" fill="none"/>
    </g>}
    {char === '茶' && sprout > 0 && <g transform={`translate(${545 + 8 * swing} ${165 - height}) rotate(${swing * 18}) scale(${sprout})`}>
      <path d="M0 0 Q-24 -8 -58 -45 Q-8 -53 0 -17 Q12 -61 57 -56 Q42 -19 0 0Z" fill="#86db48" stroke="#12684a" strokeWidth="5"/>
    </g>}
    {kiss > .03 && <text x={462 - 75 * kiss} y={227 - 35 * kiss} fontSize={70 * kiss} textAnchor="middle">💋</text>}
  </>
}

const reactions: Record<string, () => void> = {
  糖: () => pops(2, 3), 果: plop, 蟲: hic, 冰: clink, 茶: bubble, 心: drum,
}

export default {
  Stage: Kitchen,
  Cover: () => <Dumpling size={220} t={0}/>,
  actorArt: (art, size, time) => art === 'prop:dumpling' ? <Dumpling size={size} t={time} small/> : null,
  sounds: char => [
    [1.46, reactions[char]], [2.1, char === '心' ? drum : char === '果' ? plop : boing],
    ...(char === '果' ? [[2.32, boing] as Cue] : char === '心' ? [[2.48, plop] as Cue] : []),
  ],
} satisfies Show
