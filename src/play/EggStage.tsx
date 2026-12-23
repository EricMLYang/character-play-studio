import { useEffect, useId, useState } from 'react'
import { Card, Eyes } from './bonus/Kit'
import { clamp01 } from './bonus/motion'
import { eggPose } from './eggMotion'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { voiceDuration } from '../lib/audio'
import { litIndex } from './stories'

const { sin, PI, abs } = Math
const sides = [-1, 1]
const ink = '#252350'
type Pose = ReturnType<typeof eggPose>

/** 雷蛙的兩隻手。only 只畫一邊（另一隻手自己伸出去時）；low 抱在比較低的地方，不蓋到懷裡小龍的臉 */
function Arms({ p, hug, only, low = false }: { p: Pose; hug: number; only?: number; low?: boolean }) {
  const [inX, inY] = low ? [77, 78] : [91, 45]
  return <>
    {sides.filter(s => !only || s === only).map(s => <g key={s} transform={`translate(${s*59} 22) scale(${s} 1) rotate(${(1 - hug)*(p.stride*s*46 - 54*p.leap - 23*p.join)})`}>
      <path d={`M0 0 Q32 ${28 + 18*hug} ${51 + p.press*29 - inX*hug} ${-7 - p.press*33 + (inY - 7*s)*hug}`} fill="none" strokeWidth="19" stroke="#4059de"/>
      <circle cx={51 + p.press*29 - inX*hug} cy={-7 - p.press*33 + (inY - 7*s)*hug} r="18" fill="#657fff"/>
    </g>)}
  </>
}

/** hush：閉緊嘴巴忍著不出聲 */
/** hug 0～1：兩隻手往下收，抱住自己的肚子 */
/** hand：右手自己伸到 to 那裡（k 0→1）；finger 是伸出一根手指頭（噓）。不要再貼黃色的手 emoji，會變成三隻手 */
export type Hand = { k: number; to: [number, number]; finger?: boolean }
/** armless：手另外畫（抱著東西時，手要蓋在東西前面） */
export function Thunder({ p, t, fear, sleep = false, hush = false, squint = false, hug = 0, hand, armless = false }: { p: Pose; t: number; fear: boolean; sleep?: boolean; hush?: boolean; squint?: boolean; hug?: number; hand?: Hand; armless?: boolean }) {
  const id = useId()
  return <g transform={`translate(${p.x} ${p.y}) rotate(${p.tilt})`}>
    <defs><radialGradient id={id} cx=".34" cy=".21" r=".84">
      <stop stopColor="#8acaff"/><stop offset=".64" stopColor="#4865ee"/><stop offset="1" stopColor="#313795"/>
    </radialGradient></defs>
    <path d={`M-45 6Q-96 -20 -124 ${17 + sin(12*t)*13}L-95 25L-111 44Q-81 47 -44 25Z`} fill="#ff4853"/>
    {sides.map(s => <g key={s} transform={`translate(${s*39} 52) rotate(${s*(p.stride*68 + p.leap*49)})`}>
      <ellipse cy="12" rx="25" ry="34" fill="#475bea"/>
      <ellipse cx="-7" cy="39" rx="30" ry="13" fill="#5e74f5"/>
      <path d="M-19 43v6M-8 42v7" strokeWidth="3"/>
    </g>)}
    <ellipse cy="26" rx="66" ry="59" fill="#4257da"/>
    <ellipse cy="38" rx="45" ry="40" fill="#ffe67c"/>
    <path d="M-73 0Q0 24 73 0L66 30Q0 57 -66 30Z" fill="#fa3f4e"/>
    <g transform={`translate(0 ${-31 + sin(t*5)*3})`}>
      <path d="M-84 -9Q-81 -94 -28 -61L27 -61Q85 -95 85 -9C118 70 -117 70 -84 -9Z" fill={`url(#${id})`}/>
      <ellipse cy="25" rx="68" ry="27" fill="#fff2a2"/>
      {sides.map(s => <g key={s}>
        <ellipse cx={s*44} cy="-25" rx="29" ry="32" fill={sleep ? '#6f9cf4' : 'white'}/>
        {sleep && <path d={`M${s*44 - 18} -20q18 16 36 0`} fill="none" strokeWidth="6"/>}
        <path transform={`translate(${s*42} -55) rotate(${s*15 + p.stride*12})`} d="M-10 4L4 -40H27L12 -23H25L-5 8L1 -9Z" fill="#ffcd21" strokeWidth="3"/>
      </g>)}
      {!sleep && <g transform="translate(0 -28)"><Eyes blink={squint || t%2.4 > 2.27 || p.press > .86} look={fear ? -6 : 7} lift={p.leap} small/></g>}
      {sleep ? <ellipse cy="26" rx={22 + 5*sin(t*3)} ry={14 + 5*sin(t*3)} fill="#93274b"/> : hush ? <path d="M-22 27q11 -7 22 0t22 0" fill="none" strokeWidth="6"/> : fear || p.leap > .1 || p.spin % 1 !== 0 ? <ellipse cy="25" rx="17" ry={11 + abs(sin(t*12))*8} fill="#93274b"/> :
        <path d="M-25 19Q0 29 25 19Q0 54 -25 19Z" fill="#ff7d88"/>}
    </g>
    {!armless && <Arms p={p} hug={hug} only={hand && hand.k > 0 ? -1 : undefined}/>}
    {hand && hand.k > 0 && (() => {
      const x = 110 + (hand.to[0] - 110)*hand.k, y = 15 + (hand.to[1] - 15)*hand.k
      return <g>
        <path d={`M59 22Q${86 - 4*hand.k} ${52 - 2*hand.k} ${x} ${y}`} fill="none" strokeWidth="19" stroke="#4059de"/>
        {hand.finger && <rect x={x - 8} y={y - 42} width="16" height="40" rx="8" fill="#657fff"/>}
        <circle cx={x} cy={y} r="18" fill="#657fff"/>
      </g>
    })()}
  </g>
}

/** 小恐龍的臉：cold 冷到牙齒打顫、gasp 嚇一跳、ouch 眼睛擠成 ><。沒給就是張嘴笑 */
export type BabyMood = 'cold' | 'gasp' | 'ouch'
export function Baby({ t, join, mood }: { t: number; join: number; mood?: BabyMood }) {
  return <g transform={`translate(${mood === 'cold' ? 3*sin(t*46) : 0} 0) scale(${.82 - .13*join})`}>
    <path d="M22 40Q85 59 97 0Q117 85 32 80Z" fill="#67bf46"/>
    <path d="M0 -65L26 -100L49 -66L78 -76L70 -42L96 -31L68 -7Z" fill="#ff9f28"/>
    <ellipse cy="36" rx="56" ry="57" fill="#6ec955"/>
    <ellipse cy="43" rx="35" ry="42" fill="#ffe397"/>
    {sides.map(s => <g key={s}>
      <ellipse cx={s*39} cy="84" rx="21" ry="13" fill="#71d44c"/>
      <path d={`M${s*44} 34q${s*41} 2 ${s*43} ${-28 + sin(t*9)*14}`} strokeWidth="17" stroke="#66bd42" fill="none"/>
    </g>)}
    <ellipse cy="-27" rx="70" ry="59" fill="#8ed64e"/>
    <g transform="translate(0 -48) scale(.8)"><Eyes blink={t%2 > 1.9} look={-6} lift={0} small hide={mood === 'gasp' || mood === 'ouch'}/>
      {mood === 'gasp' && sides.map(s => <g key={s} transform={`translate(${s*44} 0)`}><circle r="25" fill="white"/><circle r="8" fill="#432b51" stroke="none"/></g>)}
      {mood === 'ouch' && sides.map(s => <path key={s} transform={`scale(${s} 1) translate(44 0)`} d="M16 -15L-12 1L16 17" fill="none" strokeWidth="8"/>)}
      {(mood === 'cold' || mood === 'ouch') && sides.map(s => <path key={s} transform={`scale(${s} 1) translate(44 0)`} d="M-16 -33L15 -22" fill="none"/>)}
    </g>
    {mood === 'cold' ? <g><path d="M-44 0Q0 10 42 -1L36 25Q0 38 -34 22Z" fill="white"/><path d="M-40 13Q0 24 39 11M-22 5V26M0 6V30M20 4V27" fill="none" strokeWidth="3"/></g>
      : mood === 'gasp' ? <ellipse cx="4" cy="22" rx="15" ry={15 + 3*sin(t*9)} fill="#93274b"/>
      : mood === 'ouch' ? <path d="M-28 20q9 -10 18 0t18 0t18 0" fill="none"/>
      : <path d="M-46 -2Q0 7 47 -4Q5 68 -46 -2Z" fill="#fc7080"/>}
    <ellipse cx="-36" cy="-15" rx="54" ry="24" fill="#a7e658"/>
    <path d="M-67 -22v4M-48 -24v4"/>
  </g>
}

function Shell({ p, t }: { p: Pose; t: number }) {
  return <g transform={`translate(0 ${-20 * Math.max(0,sin(t*5))**6}) rotate(${360*p.roll + 5*sin(5*t)})`}>
    <path d="M0 -97C68 -97 116 79 0 79C-116 79 -68 -97 0 -97Z" fill="#fff9db"/>
    <g fill="#faaf5b" stroke="none"><circle cy="-64" r="15"/><circle cx="41" cy="26" r="17"/><circle cx="-27" cy="49" r="12"/></g>
    <g transform="scale(.68)"><Eyes blink={p.crack} look={-5} lift={0} small/></g>
    {p.crack && <path d="M0 -96L-17 -54L8 -51L-5 -24L17 -31L5 6" fill="none"/>}
  </g>
}

// 同一個時鐘控制手腳、飛出的真實筆畫、彩蛋和逐字亮起的字幕。
export default function EggStage({ char, baby, extra, hint, line, replay }: {
  char: string; baby: boolean; extra: boolean; hint?: string; line: string; replay: () => void
}) {
  const [t, setTime] = useState(0)
  const [data, setData] = useState<StrokeData>()
  const id = useId()
  const duration = voiceDuration(line) ?? .3 * line.length
  useEffect(() => {
    let live = true
    if (char) loadChar(char).then(d => { if (live) setData(d) }).catch(() => {})
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const time = (now - start) / 1000
      setTime(time)
      if (time < Math.max(duration + .5, 5)) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { live = false; cancelAnimationFrame(frame) }
  }, [char, duration])
  const p = eggPose(char, extra, t)
  const lit = litIndex(line, t - (hint ? .27 : 0), duration)
  const puff = extra && (char === '怕' || char === '拍') ? clamp01(p.age / 1.4) : 0
  const target: [number, number] = char === '跑' ? [533, 341] : char === '怕' ? [486, 320] : [607, 272]
  return <>
    <div className="story-frame"><div className="story-stage egg-stage" data-scene={char} data-gag={extra ? char : undefined}>
      <svg viewBox="0 0 800 450" className="bonus-film" aria-hidden>
        <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={baby ? '#e98ca7' : '#59bcea'}/><stop offset="1" stopColor="#fff4bd"/></linearGradient></defs>
        <rect width="800" height="450" fill={`url(#${id})`}/>
        <circle cx="679" cy="91" r="54" fill="#ffef9e"/>
        {[84,327,609].map(x => <path key={x} transform={`translate(${x + 7*t} ${40+x%77})`} d="M-63 0Q-63 -30 -30 -23Q0 -76 34 -20Q67 -22 63 0Z" fill="#ffffffbf"/>)}
        <path d="M0 263Q206 117 446 302Q629 167 800 257V450H0" fill="#76cba5"/>
        <path d="M0 313Q356 257 800 327V450H0" fill="#399eb3"/>
        <ellipse cx="531" cy="377" rx="289" ry="52" fill="#248873"/>
        <ellipse cx="531" cy="363" rx="284" ry="48" fill="#a1df72"/>
        <path d="M543 375L632 411L681 403Z" fill="#399eb3"/>
        <ellipse cx={p.x} cy="377" rx="90" ry="12" fill="#588b7388"/>
        <g stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          <Thunder p={p} t={t} fear={char === '怕'} armless={char === '抱'}/>
          <g transform={`translate(${p.companionX} ${p.companionY})`}>
            {baby ? <Baby t={t} join={p.join * (char === '抱' ? 1.8 : 1)}/> : <Shell p={p} t={t}/>}
          </g>
          {char === '抱' && <g transform={`translate(${p.x} ${p.y}) rotate(${p.tilt})`}><Arms p={p} hug={p.join} low/></g>}
        </g>
        {p.sock > 0 && <text fontSize="81" textAnchor="middle" transform={`translate(${p.x + 30*p.sock} ${p.y + 79 - p.sock*276 - sin(PI*p.sock)*74}) rotate(${p.sock*720})`}>🧦</text>}
        {puff > 0 && puff < 1 && <text x={488 + puff*48} y={355 - puff*95} fontSize={115*sin(PI*puff)}>💨</text>}
        {hint ? <text x="145" y={240 + 20*sin(8*t)} fontSize="125" textAnchor="middle">{hint}</text> :
          char ? <Card char={char} shot={{ line, targets: [target] }} data={data} t={t}/> :
          <text x="146" y="265" fontSize="128" fill={ink} textAnchor="middle">{baby ? '包' : '白'}</text>}
      </svg>
    </div></div>
    <button className="egg-line" onClick={replay}>🔊 {[...line].map((c, i) =>
      <span key={i} className={i === lit ? 'part-lit' : c === char ? 'part-word' : undefined}>{c}</span>)}</button>
  </>
}
