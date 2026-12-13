import { useId } from 'react'
import { boing, bonk, drum, hic, plop, snore, toot, twinkle } from '../../../lib/sfx'
import { Arms, Burst, Camera, Eyes } from '../Kit'
import { clamp01 } from '../motion'
import { beats, dance } from '../thunderMotion'
import type { Cue, Show, StageProps } from '../types'

const { sin, PI } = Math
const outline = '#173553'
const idle: StageProps = { char: '', t: 0, tapAge: 10, hits: 0 }
const sides = [-1, 1]

function Frog({ char, t, tapAge, hits }: StageProps) {
  const id = useId()
  const { squash, scale, sleepy, tilt, height, lift, eyesOnly, roll } = dance(char, t, tapAge, hits)
  const blink = sleepy > .6 || t % 2.5 > 2.37
  const crow = char === '早' && t > 2.3
  const gasp = roll || (char === '天' && t > 2.53) || (char === '慢' && height > 50)
  const mouth = crow ? 16 + 13 * Math.abs(sin(11 * t)) : gasp ? 18 : 8 + 8 * lift
  return <g stroke={outline} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"
    transform={`translate(0 ${-height + 98 * (1 - scale)}) scale(${scale}) rotate(${tilt})`}>
    <defs>
      <radialGradient id={id} cx=".36" cy=".23" r=".8">
        <stop stopColor="#e6ff8c"/><stop offset=".58" stopColor="#94e861"/><stop offset="1" stopColor="#2ab480"/>
      </radialGradient>
    </defs>
    {sides.map(s => <g key={s} transform={`translate(${s * 47} 56) rotate(${s * (-12 + 52 * lift)})`}>
      <path d="M0 0 Q25 16 0 31" fill="none" strokeWidth="17"/>
      <ellipse cy="33" rx="27" ry="12" fill="#ff993a"/>
      <path d="M-9 38v-5M4 38v-5" strokeWidth="3"/>
    </g>)}
    <g transform={`translate(0 73) scale(${squash} ${1 / squash}) translate(0 -73)`}>
      <g transform="translate(0 28) scale(.73)"><Arms t={t} lift={lift} fill="#aef473"/></g>
      <ellipse cy="32" rx="67" ry="48" fill="#52c682"/>
      <ellipse cy="42" rx="44" ry="33" fill="#fff4ba"/>
      <path d="M-73 18 Q-98 37 -122 9 Q-93 10 -76 -5 L-81 20Z" fill="#fb6170"/>
      <path d="M-73 12 Q0 32 73 12 L66 31 Q0 57 -66 31Z" fill="#ff596b"/>
      <circle cy="37" r="13" fill="#ffd640"/>
      <g transform={`translate(0 ${-17 + sin(t * 6) * 2})`}>
        <path d="M-84 -19 Q-85 -78 -49 -78 Q-26 -79 -18 -59 L18 -59 Q29 -79 49 -78 Q85 -76 84 -19 C137 56 -135 56 -84 -19Z"
          fill={`url(#${id})`}/>
        {sides.map(s => <g key={s}>
          <circle cx={s * 44} cy="-39" r="29" strokeWidth="4" fill="#fffef4"/>
          <circle cx={s * 72} cy="-5" r="5" stroke="none" fill="#299c73"/>
        </g>)}
        <g transform="translate(0 -42)"><Eyes blink={blink} look={t < 1.5 ? -6 : 4 * sin(t * 6)} lift={lift * .45} small/></g>
        {sleepy > .6 || gasp || crow ? <ellipse cy="3" rx={crow ? 29 : 15} ry={mouth} fill="#8e2646"/> :
          <path d={`M-32 -2 Q0 9 32 -2 Q0 ${30 + mouth} -32 -2Z`} fill="#ff7b83"/>}
        {crow && <path d="M-17 -60 Q-55 -105 -16 -86 Q0 -128 16 -86 Q55 -105 17 -60Z" fill="#ff5754"/>}
        {sleepy > .6 && <circle cx="22" cy="-2" r={10 + 8 * sin(t * 8)} fill="#c3f5ff" opacity=".9" strokeWidth="3"/>}
      </g>
    </g>
    {eyesOnly && <g transform={`scale(${1 / scale}) translate(0 -25)`}>
      {sides.map(s => <circle key={s} cx={s * 44} r="31" fill="white"/>)}
      <Eyes blink={false} lift={0} small look={7 * sin(8 * t)}/>
    </g>}
  </g>
}

function Sky(props: StageProps) {
  const { t, char, hits, tapAge } = props
  const id = useId()
  const pose = dance(char, t, tapAge, hits)
  const morning = char === '早' ? clamp01((t - 1.45) * 2.1) : 0
  const k = tapAge < .8 ? tapAge / .8 : (t - 1.72) / 1.45
  const pulse = sin(PI * clamp01(k))
  const shake = char === '天' && t > 2.6 && t < 2.95 ? 6 * sin(t * 70) : 0
  return <>
    <defs>
      <linearGradient id={id} x2="0" y2="1"><stop stopColor="#221754"/><stop offset=".6" stopColor="#6751b8"/><stop offset="1" stopColor="#ed87af"/></linearGradient>
    </defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    <rect width="800" height="450" fill="#66daf3" opacity={morning}/>
    {Array.from({ length: 24 }, (_, i) => <path key={i} fill="#fffac2" opacity={.6 + .4 * sin(3 * t + i)}
      transform={`translate(${(i * 137 + 39) % 800} ${20 + i * 67 % 288}) scale(${.37 + .18 * (i % 4)})`}
      d="M0 -12 L3 -3 10 0 3 3 0 12 -3 3 -10 0 -3 -3Z"/>)}
    <path d="M0 368Q50 280 128 351Q193 299 240 350Q330 247 408 361Q514 264 594 351Q708 255 800 332V450H0Z" fill="#d4d9ff"/>
    <path d="M0 427Q111 332 200 420Q277 357 376 428Q470 355 545 419Q659 329 800 411V450H0Z" fill="#fefaff"/>
    {char === '晚' && <path d="M695 47A50 50 0 1 0 758 110Q695 119 695 47" fill="#ffe07a"/>}
    <Camera zoom={1 + .055 * pulse} shake={shake}>
      <g transform={`translate(545 340) scale(1 ${1 - .13 * pose.impact})`} stroke="#472646" strokeWidth="6">
        <path d="M-155 0V51C-155 106 155 106 155 51V0Z" fill="#c93256"/>
        <path d="M-142 21L-111 70L-72 32L-32 86L8 34L55 82L92 30L120 65L145 14" stroke="#ffb854" fill="none"/>
        <ellipse rx="157" ry="43" fill="#ffaf46"/>
        <ellipse rx="145" ry="34" fill="#fff1bd" strokeWidth="3"/>
        <ellipse rx={76 + 40 * pose.impact} ry="19" fill="#c87943" stroke="none" opacity=".45"/>
      </g>
      <g transform="translate(545 241)"><Frog {...props}/></g>
      {pose.roll || (char === '晚' && t > 2.7 && t < 3.9) ?
        <g transform={`translate(674 284) scale(${.9 + .12 * sin(14 * t)})`}>
          <path d="M-46 3Q-22 -2 -24 -23Q-19 -48 5 -28C32 -69 68 -23 47 -8C79 7 42 35 23 23Q-2 47 -19 14Z" fill="#d3ef72" stroke="#548649" strokeWidth="5"/>
          <path d="M0 -9q11 -13 24 -2M6 4q19 -5 23 6" fill="none" stroke="#7dab48" strokeWidth="5"/>
        </g> : <Burst k={k} hits={hits} icon={char === '慢' ? '🫧' : char === '晚' ? '💤' : char === '早' ? '🎵' : '⚡'}/>}
    </Camera>
  </>
}

function sounds(char: string): Cue[] {
  switch (char) {
    case '快': return beats.map(at => [at, drum])
    case '慢': return [[1.45, drum], [3.94, plop]]
    case '小': return [[1.08, boing], [1.7, hic], [3.78, plop]]
    case '天': return [[2.29, boing], [2.65, bonk], [3.37, drum]]
    case '晚': return [[1.8, snore], [2.85, toot]]
    case '早': return [[1.75, drum], [2.31, boing], [3.82, hic]]
    default: throw new Error('缺少鼓點：' + char)
  }
}

export default {
  Cover: () => <Frog {...idle}/>,
  Stage: Sky,
  sounds,
  onTap(hits) {
    drum()
    if (hits % 3 === 0) toot()
    else twinkle(hits % 5, 5)
  },
} satisfies Show
