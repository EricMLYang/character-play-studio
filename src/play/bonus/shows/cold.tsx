import { useId } from 'react'
import { achoo, bonk, clink, gulp, pops, toot, twinkle } from '../../../lib/sfx'
import { Burst, Camera } from '../Kit'
import { clamp01 } from '../motion'
import { Pig } from '../Pig'
import type { Show, StageProps } from '../types'

const { sin, PI } = Math
const idle = { t: 0, char: '', hits: 0, tapAge: 10 }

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
