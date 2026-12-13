import { useId } from 'react'
import { achoo, bonk, clink, gulp, pops, toot, twinkle } from '../../../lib/sfx'
import { Arms, Burst, Camera, Eyes } from '../Kit'
import { bounceAt, clamp01 } from '../motion'
import type { Show, StageProps } from '../types'

const { sin, cos, PI } = Math
const sides = [-1, 1]
const idle = { t: 0, char: '', hits: 0, tapAge: 10 }
const cocoa = '#612d40'

function Pig({ t, char, hits, tapAge }: StageProps) {
  const id = useId()
  const tap = clamp01(tapAge / .78)
  const poke = sin(PI * tap)
  const sneeze = char === '雪'
  const action = clamp01((t - 1.46) / .4) * clamp01((3.5 - t) / .45)
  const frozen = sneeze ? action : 0
  const cookie = char === '餅' ? action : 0
  const teeth = char === '石' ? clamp01((t - 1.78) / .94) : 0
  const jump = bounceAt(tap < 1 ? tap : (t - 1.28) / 1.53)
  const shiver = char && (t < 1.4 || frozen) ? 3 * sin(t * 58) : 0
  const puff = hits % 3 === 2 ? clamp01(tap * 4) * clamp01((1.35 - tapAge) * 3) : 0
  const flip = hits && hits % 3 === 0 && char === '石' ? 360 * clamp01((tap - .33) / .41) : 0
  const nose = 1 + puff * .12 + poke * (hits % 3 === 2 ? .04 : .46) + cookie * .28 + frozen * .32 + .04 * sin(6 * t)
  const lift = jump.lift
  return <g stroke={cocoa} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"
    transform={`translate(${shiver} ${-jump.height * .58}) rotate(${jump.tilt + flip})`}>
    <defs><radialGradient id={id} cx=".32" cy=".23" r=".8">
      <stop stopColor="#ffe7d8"/><stop offset=".63" stopColor="#ffb5ae"/><stop offset="1" stopColor="#ff8189"/>
    </radialGradient></defs>
    <path fill="none" stroke="#b84661" strokeWidth="7" d="M68 65q38 6 33-17t-15 1t36 -2"/>
    {sides.map(s => <g key={s} transform={`translate(${s * 38} 83) rotate(${s * lift * 43})`}>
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
        <g transform="translate(0 -24)"><Eyes look={-7 * cos(t * 3)} lift={lift} blink={t % 2.4 > 2.28 || frozen > .8 || poke > .8}/></g>
        {puff > 0 && sides.map(s => <circle key={s} cx={s * 68} cy="17" r={14 + puff * 21} fill="#ff9298"/>)}
        {puff > .3 ? <circle cy="42" r="5" fill={cocoa}/> : <path d={`M-20 37Q0 44 20 37 Q0 ${60 + 12 * lift} -20 37Z`} fill="#ce365d"/>}
        <g transform={`translate(0 ${12 + 12 * (nose - 1)}) scale(${nose}) rotate(${poke * 25 + cookie * 19 * sin(t * 7)})`}>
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

function Winter(props: StageProps) {
  const { t, char, hits, tapAge } = props
  const id = useId()
  const hot = char === '火'
  const k = clamp01((t - 1.63) / 1.35)
  const pop = tapAge < .78
  const surprise = char === '火' ? '🍿' : char === '雪' ? '☃️' : char === '餅' ? '🍪' : '🦷'
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={hot ? '#fa8f86' : '#628aca'}/><stop offset="1" stopColor={hot ? '#ffe3a5' : '#d5faff'}/>
    </linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    <circle cx="700" cy="80" r="49" fill="#ffefbb"/>
    <path d="M0 300Q260 102 466 296Q677 146 800 228V450H0" fill="#a6cbef"/>
    {[25,325,716,787].map((x,i) => <g key={x} transform={`translate(${x} 338) scale(${i%2 ? 1 : .7})`}>
      <path d="M0 -211L-74 -30H74Z" fill="#277d8e"/>
      <path d="M0 -216L-52 -103L-27 -109L-66 -64Q0 -40 66 -64L27 -109L52 -103Z" fill="#e7ffff"/>
    </g>)}
    <path d="M0 335Q329 290 800 333V450H0" fill="#f9ffff"/>
    {Array.from({length: 33},(_,i) => <circle key={i} cx={(i * 277) % 810 + 9 * sin(i + t)} cy={(i * 67 + t * 46) % 390} r={2 + i%5} fill="#ffffffbf"/>)}
    <Camera zoom={1 + .06 * sin(PI * k)}>
      <ellipse cx="545" cy="371" rx="121" ry="15" fill="#b0d6ec"/>
      <g transform="translate(545 261)"><Pig {...props}/></g>
      {(pop ? hits % 3 !== 2 : hot || char === '雪') && <Burst k={pop ? tapAge / .78 : k} hits={hits} icon={pop ? hits % 3 === 1 ? '⭐' : surprise : hot ? '🍿' : '❄️'}/>}
    </Camera>
  </>
}

export default {
  Cover: () => <Pig {...idle}/>,
  Stage: Winter,
  sounds: char => char === '火' ? [[1.7, () => pops(2, 4)], [2.1, () => pops(3, 4)]] :
    char === '餅' ? [[1.63, gulp]] : char === '雪' ? [[1.62, clink], [2.05, achoo]] : [[1.78, bonk], [2.66, clink]],
  onTap: hits => hits % 3 === 0 ? toot() : twinkle(hits % 5, 5),
} satisfies Show
