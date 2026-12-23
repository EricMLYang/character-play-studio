import { useId } from 'react'
import { boing, bonk, drum, gulp, hic, plop, slide, twinkle } from '../../../lib/sfx'
import { Burst, Camera, Eyes } from '../Kit'
import { cakePose, landing } from '../cakeMotion'
import { clamp01 } from '../motion'
import type { Show, StageProps } from '../types'

const { PI, sin } = Math
const ink = '#422238'
const sides = [-1, 1]
type Pose = ReturnType<typeof cakePose>
const outline = { stroke: ink, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function Mouse({ t, run, crawl, nibble, contact, sad = false, nap = false }: Pick<Pose, 'run' | 'crawl' | 'nibble' | 'contact'> & { t: number; sad?: boolean; nap?: boolean }) {
  const step = run * sin(t * 29) + crawl * sin(t * 13) * .46
  return <g {...outline} transform={`rotate(${8 * run + 38 * crawl - 14 * nibble})`}>
    <path d={`M-30 51C-102 96 -123 ${12 + sin(t * 8) * 27} -85 9`} fill="none" strokeWidth="11"/>
    <path d={`M-30 51C-102 96 -123 ${12 + sin(t * 8) * 27} -85 9`} fill="none" stroke="#ffaba3" strokeWidth="5"/>
    {sides.map(s => <g key={s} transform={`translate(${s * 22} 43) rotate(${s * (16 + step * 78)})`}>
      <rect x="-12" width="24" height="44" rx="11" fill="#394777"/>
      <ellipse cy="40" cx="6" rx="21" ry="12" fill="#ffa3a0"/>
    </g>)}
    <g transform={`scale(${1 + contact * .16} ${1 - contact * .18})`}>
      <ellipse cy="31" rx="42" ry="38" fill="#303860"/>
      <path d="M-41 41L43 38V51L-39 53Z" fill="#ef404b"/>
      {sides.map(s => <g key={s} transform={`translate(${s * 32} 28) scale(${s} 1) rotate(${-28 - s * step * 60 - nibble * 41})`}>
        <path d="M0 0q18 16 40 -1" fill="none" stroke="#303860" strokeWidth="18"/>
        <ellipse cx="42" rx="13" ry="10" fill="#ffaba3"/>
      </g>)}
      <path d={`M-42 -30Q-87 -56 -105 ${-14 + 17 * sin(t * 8)}L-88 -10L-92 10L-39 -12Z`} fill="#f33642"/>
      <g transform={`translate(0 ${-22 + 3 * sin(t * 6)})`}>
        {sides.map(s => <g key={s} transform={`translate(${s * 53} -40) rotate(${step * 18})`}>
          <ellipse rx="38" ry="43" fill="#9f98ac"/><ellipse rx="27" ry="32" fill="#ffb7b1" strokeWidth="3"/>
        </g>)}
        <ellipse rx="66" ry="53" fill="#b7b0bd"/>
        <path d="M-65 -27Q0 -64 65 -27L61 -12Q0 -38 -61 -12Z" fill="#f9384c"/>
        <ellipse cy="24" rx="50" ry="28" fill="#ffefd5" stroke="none"/>
        <g transform="translate(3 -7) scale(.66)"><Eyes look={9} lift={0} blink={nap || nibble > .6 || t % 2.1 > 2} small/></g>
        <ellipse cx="7" cy="9" rx="12" ry="8" fill={ink}/>
        {nap ? <ellipse cx="7" cy="31" rx={8 + 3 * sin(t * 3)} ry={6 + 4 * sin(t * 3)} fill="#fa5577"/> : sad ? <>
          <path d="M-16 40Q7 14 30 40Q7 32 -16 40Z" fill="#fa5577"/>
          {sides.map(s => <path key={s} d={`M${3 + s * 14} -36L${3 + s * 36} -26`} fill="none"/>)}
        </> : <>
          <path d="M-14 24Q7 33 27 20Q6 56 -14 24Z" fill="#fa5577"/>
          <path d="M0 26V36H11V26Z" strokeWidth="2" fill="white"/>
        </>}
        {sides.map(s => <path key={s} transform={`scale(${s} 1)`} d="M42 15l34 -7M42 23l35 7" fill="none" strokeWidth="3"/>)}
      </g>
    </g>
  </g>
}

function Cat({ p, char, t }: { p: Pose; char: string; t: number }) {
  const sour = char === '酸' ? p.action : 0
  const bitter = char === '苦' ? p.action : 0
  const lick = char === '甜' ? p.action : 0
  const awake = p.hat || p.taste || p.contact > .1 || p.run > .7
  const wiggle = (p.crawl * 5 + sour * 7) * sin(t * 24)
  const coat = bitter > .5 ? '#b8e36a' : '#ffa641'
  return <g {...outline} transform={`translate(${p.catX} ${p.catY}) scale(${p.taste ? 1.18 : 1})`}>
    <path d={`M48 63Q137 98 135 ${19 + 13 * sin(t * 6)}`} stroke="#e97c38" strokeWidth="23" fill="none"/>
    <g transform={`rotate(${wiggle}) scale(${1 + p.contact * .16} ${1 - p.contact * .19})`}>
      <path d="M-89 -12L-79 -93Q-75 -105 -32 -60Q0 -68 32 -60Q75 -105 79 -93L89 -12C135 107 -135 107 -89 -12Z" fill={coat}/>
      {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
        <path d="M46 -57L69 -79L76 -39Z" fill="#ff8985" stroke="none"/>
        <path d="M65 -4L92 -13L93 1Z M66 10L94 9L89 23Z" fill="#c75b2b" stroke="none"/>
        <path transform={`translate(59 22) rotate(${-70 * sour})`} d="M0 0L54 -10M0 9L55 18" strokeWidth="4" fill="none"/>
      </g>)}
      <path d="M-25 -60L-17 -39L-10 -62L0 -33L10 -62L17 -39L25 -60Z" stroke="none" fill="#c75b2b"/>
      <ellipse cy="34" rx="61" ry="37" fill="#fff4ce" stroke="none"/>
      {p.hat ? sides.map(s => <g key={s} transform={`translate(${s * 40} -9)`}>
        <circle r="24" fill="white"/><circle cy="-10" r="6" fill={ink}/>
      </g>) : <g transform="translate(0 -11) scale(.86)">
        <Eyes look={-7} lift={p.run} blink={!awake || sour > .5 || lick > .4 || t%3 > 2.85} small/>
      </g>}
      <path d="M-11 11Q0 5 11 11L0 20Z" fill="#f46679"/>
      {lick > 0 && <rect x="-18" y="32" width="36" height={22 + 49 * lick} rx="17" fill="#ff6282"/>}
      {bitter > .5 || p.hat ? <ellipse cy="40" rx="13" ry="14" fill="#9b2948"/> :
        sour > .5 ? <path d="M-30 40L-18 30L-6 40L6 30L18 40L30 30" fill="none"/> :
        <path d="M-26 27Q-19 49 0 25Q19 49 26 27" fill="none"/>}
      {bitter > 0 && <g transform={`translate(0 -58) scale(${bitter})`} fill="#57bf5a">
        <path d="M0 0Q-54 -8 -43 -45Q-10 -46 0 0Q11 -58 47 -52Q57 -9 0 0Z"/>
      </g>}
    </g>
    {sides.map(s => <ellipse key={s} cx={s * 64} cy="71" rx="26" ry="14" fill="#fff5df"/>)}
    {!awake && <text x="91" y={-77 + 11 * sin(t * 4)} stroke="none" fill={ink} fontSize="38" fontWeight="bold">Z</text>}
  </g>
}

function Cake({ p, hits }: { p: Pose; hits: number }) {
  return <g {...outline} strokeWidth="4" transform={`translate(${p.cakeX} ${p.cakeY}) rotate(${p.fly * 360}) scale(${1 - p.nibble * .13})`}>
    <rect x="-51" y="-23" width="102" height="50" rx="10" fill="#ffc969"/>
    <path d="M-48 4H48" stroke="#f65379" strokeWidth="10"/>
    <path d="M-52 -16Q-58 -41 0 -43Q58 -41 52 -16Q49 5 33 -10Q23 -22 13 -7Q0 16 -12 -6Q-16 -21 -30 -9Q-48 5 -52 -16Z" fill="#fffbed"/>
    {[-1, 0, 1].slice(hits % 3).map(i => <g key={i} transform={`translate(${i*27} ${-40 - (i ? 0 : 9)})`}>
      <circle r="12" fill="#ff4057"/><path d="M0 -10l6 -10" stroke="#24774d"/>
    </g>)}
  </g>
}

function Bakery(props: StageProps) {
  const { char, t, hits, tapAge } = props
  const p = cakePose(char, t, hits, tapAge)
  const id = useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#ffb581"/><stop offset="1" stopColor="#fff2be"/></linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    {Array.from({length: 15}, (_, i) => <rect key={i} x={i * 58} width="27" height="350" fill="#ffffff28"/>)}
    <rect x="379" y="29" width="355" height="242" rx="78" fill="#99dded" stroke="#fff7de" strokeWidth="14"/>
    <circle cx="674" cy="92" r="31" fill="#ffe283"/>
    <path d="M385 132H729M555 33V265" stroke="#fff7de" strokeWidth="11"/>
    <rect y="328" width="800" height="122" fill="#de8a5f"/>
    <path d="M0 336H800M0 395H800" stroke="#ffcea2" strokeWidth="9"/>
    <Camera zoom={1 + .035 * p.action} shake={p.contact * sin(t * 82) * 5}>
      <ellipse cx="550" cy="375" rx="218" ry="19" fill="#8e3f3c44"/>
      <Cat p={p} char={char} t={t}/>
      <g transform={p.taste ? 'translate(730 321) scale(.58)' : `translate(${p.mouseX} ${p.mouseY}) scale(.73)`}>
        <Mouse {...p} t={t}/>
      </g>
      <Cake p={p} hits={hits}/>
      {p.hat && <Burst k={clamp01((tapAge - .47) / .31)} hits={hits} icon="🍓"/>}
    </Camera>
  </>
}

export default {
  Cover: () => <Mouse t={0} run={0} crawl={0} contact={0} nibble={0}/>,
  Stage: Bakery,
  onTap: n => n % 3 === 0 ? boing() : gulp(),
  sounds: c => {
    switch (c) {
      case '跳': return [[1.4, boing], [landing, bonk], [2.25, boing]]
      case '跑': return [1.52, 1.73, 1.94, 2.15].map(at => [at, drum])
      case '爬': return [[1.84, hic], [2.23, hic]]
      case '酸': return [[1.64, slide]]
      case '苦': return [[1.56, plop]]
      case '甜': return [[1.71, gulp], [2.3, () => twinkle(3, 4)]]
      default: throw new Error('未設計的蛋糕演出：' + c)
    }
  },
} satisfies Show
