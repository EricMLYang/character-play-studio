import { useEffect, useId, useRef, useState } from 'react'
import { DUMPLING_LINES } from '../../shared/stories.mjs'
import { say, stopSpeech, voiceDuration } from '../lib/audio'
import { boing, bubble, clink, drum, hic, plop, pops, snap, toot, twinkle, whoosh } from '../lib/sfx'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { actingAt, bounceAt, clamp01, lengthOfAct, strokeGroup } from './dumplingMotion'
import { litIndex } from './stories'
import './styles/dumpling.css'

const { sin, cos, PI } = Math
const cocoa = '#50253a'
const ink = '#00698b'
const count: Record<string, number> = { 冰: 2, 蟲: 3 }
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
        {!small && [-1, 1].map(s => <g key={s} transform={`translate(${s * 90} 20) scale(${s} 1) rotate(${18 - 87 * delayed.lift + sin(t * 8) * 9})`}>
          <path d="M0 0 Q26 13 42 -5" strokeWidth="8" fill="none"/>
          <circle cx="43" cy="-5" r="13" fill="#fff0bb"/>
        </g>)}
        <path d={`M-110 16 Q-110 -5 -85 -23 Q-78 ${head} -50 ${head + 10} Q-25 ${head - 34} 0 ${head - 3} Q32 ${head - 32} 53 ${head + 9} Q82 ${head} 88 -20 C140 34 90 69 0 68 Q-111 70 -110 16Z`}
          fill={`url(#${id})`}/>
        <path d={`M-85 -23 Q-76 -39 -58 -33 M-50 ${head+10} Q-34 -49 -38 -38 M0 ${head-3} L0 -45 M53 ${head+9} Q32 -49 38 -38 M88 -20 Q75 -39 60 -33`}
          fill="none" stroke="#c58146" strokeWidth="5"/>
        {[-1, 1].map(s => <g key={s} transform={`translate(${s * 44} 3)`}>
          <ellipse cx={s * 17} cy="24" rx="19" ry="9" stroke="none" fill="#ff8e82" opacity=".77"/>
          {blink || laugh ? <path d="M-14 4 Q0 -14 14 4" fill="none" strokeWidth="8"/> :
            <g transform={`translate(${look} ${lift * -8})`}>
              <ellipse rx="11" ry={cold ? 11 : 16} fill={cocoa}/>
              <circle cx="-3" cy="-6" r="4.7" fill="white" stroke="none"/>
            </g>}
          {!small && <path d={`M-12 -24 Q0 ${-34 - 7 * lift} 12 -26`} fill="none"/>}
        </g>)}
        {cold ? <path d="M-21 30 l7 -7 7 7 7 -7 7 7 7 -7 7 7" fill="none"/> :
          kiss > .36 ? <path d="M-7 14 Q-30 18 -12 25 Q-26 35 -5 35 L5 25Z" fill="#ff4f68"/> :
          tapped || lift > .45 ? <ellipse cy="22" rx="13" ry={12 + 10 * lift} fill="#9c3852"/> :
          <path d={`M-23 17 Q0 25 23 17 Q0 ${laugh ? 78 : 56} -23 17Z`} fill="#ff6179"/>}
      </g>
    </g>
  </g>
}

function Card({ char, data, t }: { char: string; data?: StrokeData; t: number }) {
  const part = (i: number) => strokeGroup(char, i, data?.radStrokes ?? [])
  const strokes = (group: number) => data?.strokes.map((d, i) => part(i) === group ? <path key={i} d={d}/> : null)
  const matrix = 'scale(.222 -.222) translate(-512 -385)'
  const groups = Array.from({ length: count[char] ?? 1 }, (_, i) => i)
  const from = [162, 207]
  const [x, y] = ({ 茶: [545, 205], 冰: [553, 340], 糖: [641, 192], 果: [556, 97], 心: [412, 184], 蟲: [451, 274] } as Record<string, number[]>)[char]
  return <>
    <rect x="33" y="78" width="258" height="270" rx="36" fill="#bd6a3e"/>
    <rect x="33" y="68" width="258" height="270" rx="36" fill="#fffbea" stroke="#fff" strokeWidth="8"/>
    <path d="M162 72V334 M38 203H286" stroke="#edcda1" strokeWidth="2" strokeDasharray="8 9"/>
    <g transform={`translate(162 207) ${matrix}`} fill={cocoa}>{strokes(-1)}</g>
    {!data && <text x="162" y="275" textAnchor="middle" fontSize="190" fill={ink}>{char}</text>}
    {groups.map(i => {
      const k = clamp01((t - .75 - i * .08) / .7) * (1 - clamp01((t - 2.86 - i * .05) / .5))
      const px = from[0] + (x + i * (char === '冰' ? 107 : 85) - from[0]) * k
      const py = from[1] + (y - (char === '冰' ? i * 60 : 0) - from[1]) * k - 91 * sin(PI * k)
      const color = char === '茶' ? '#168145' : char === '心' ? '#e63765' : ink
      return <g key={i}>
        <g transform={`translate(162 207) ${matrix}`} fill={color} opacity=".21">{strokes(i)}</g>
        <g transform={`translate(${px} ${py}) rotate(${k * 8 * sin(13 * t)}) scale(${1 - k * .33})`}>
          <g transform={matrix} fill={color} stroke={k ? '#fff' : 'none'} strokeWidth="24" paintOrder="stroke">{strokes(i)}</g>
        </g>
      </g>
    })}
  </>
}

// 同一段戲點越多次，飛出來的東西越多，最多七顆。手指放開也會自己收尾。
function Kitchen({ char, t, tapAge, hits }: { char: string; t: number; tapAge: number; hits: number }) {
  const [data, setData] = useState<StrokeData>()
  const id = useId()
  useEffect(() => {
    let live = true
    loadChar(char).then(d => { if (live) setData(d) }).catch(() => {})
    return () => { live = false }
  }, [char])
  const surprised = tapAge < .8
  const k = surprised ? tapAge / .8 : (t - 1.56) / 1.4
  const pulse = sin(PI * clamp01(k))
  const zoom = 1 + pulse * .052
  const { height, swing, kiss } = actingAt(char, t, tapAge)
  const ice = clamp01((t - 1.6) * 5) * (1 - clamp01((t - 2.74) * 3))
  const fruit = clamp01((t - 1.51) / .62)
  const appleY = 91 + 115 * fruit ** 2 - 74 * sin(PI * clamp01((t - 2.13) / .67)) - 43 * clamp01((t - 2.55) * 4)
  const sprout = clamp01((t - 1.36) * 4) * (1 - clamp01((t - 2.8) * 3))
  return <svg viewBox="0 0 800 450" aria-hidden="true" className="dumpling-film">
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
    <g transform={`translate(544 230) scale(${zoom}) translate(-544 -230)`}>
      <ellipse cx="545" cy="354" rx="166" ry="35" fill="#924723" opacity=".3"/>
      <ellipse cx="545" cy="345" rx="169" ry="38" fill="#99bfd2"/>
      <ellipse cx="545" cy="337" rx="169" ry="36" fill="#fdf7ed" stroke="#fcffff" strokeWidth="7"/>
      <ellipse cx="545" cy="336" rx={93 - pulse * 29} ry="17" opacity={.21 - .1 * pulse} fill="#5b3436"/>
      <g transform="translate(545 241)"><Dumpling size={270} t={t} action={char} tapAge={tapAge}/></g>
      {k > 0 && k < 1 && Array.from({length: 4 + Math.min(hits, 3)}, (_, i) => {
        const angle = PI * (.08 + .84 * i / (3 + Math.min(hits, 3)))
        const x = 545 + cos(angle) * (105 + 85 * k)
        const y = 231 - sin(angle) * 135 - 56 * pulse + k * k * 145
        return <text key={i} transform={`translate(${x} ${y}) rotate(${(i%2 ? -1 : 1)*k*90})`} textAnchor="middle" fontSize={44 * Math.min(1, 4 * pulse)}>{faces[char]}</text>
      })}
    </g>
    {char === '果' && t > 1.45 && t < 3.3 && <text x="545" y={appleY} textAnchor="middle" fontSize={70 * clamp01((t - 1.45) * 7)}>🍎</text>}
    {char === '冰' && ice > 0 && <g transform={`translate(545 331) scale(${ice})`} stroke="#e7fdff" strokeWidth="5" strokeLinejoin="round">
      <path d="M-102 4L-113 -39L-76 -30L-62 -72L-21 -43L7 -67L34 -39L81 -68L84 -30L111 -43L100 4Z" fill="#50d1ef" opacity=".82"/>
      <path d="M-78 -26L-60 -7M-60 -32L-46 -18M43 -17L60 -36" fill="none"/>
    </g>}
    {char === '茶' && sprout > 0 && <g transform={`translate(${545 + 8 * swing} ${165 - height}) rotate(${swing * 18}) scale(${sprout})`}>
      <path d="M0 0 Q-24 -8 -58 -45 Q-8 -53 0 -17 Q12 -61 57 -56 Q42 -19 0 0Z" fill="#86db48" stroke="#12684a" strokeWidth="5"/>
    </g>}
    {kiss > .03 && <text x={462 - 75 * kiss} y={227 - 35 * kiss} fontSize={70 * kiss} textAnchor="middle">💋</text>}
    {/* 部首留在最上層，冰和葉子不能把筆畫蓋掉。 */}
    <Card char={char} data={data} t={t}/>
    {t < 1.4 && !hits && <text x="613" y={297 + 9 * sin(11*t)} fontSize="65">👆</text>}
  </svg>
}

const reactions: Record<string, () => void> = {
  糖: () => pops(2, 3), 果: plop, 蟲: hic, 冰: clink, 茶: bubble, 心: drum,
}

export default function DumplingShow({ char, onFinish }: { char: string; onFinish: () => void }) {
  const line = DUMPLING_LINES[char]
  const seconds = voiceDuration(line) ?? .27 * line.length
  const [t, setT] = useState(0)
  const taps = useRef({ at: -10, hits: 0 })
  const finish = useRef(onFinish)
  finish.current = onFinish
  useEffect(() => {
    const start = performance.now()
    let frame = 0, last = -1
    const cues: [number, () => void][] = [
      [.75, whoosh], [1.46, reactions[char]], [2.1, char === '心' ? drum : char === '果' ? plop : boing], [3.34, snap],
    ]
    if (char === '果') cues.push([2.32, boing])
    if (char === '心') cues.push([2.48, plop])
    say(line, .85)
    const tick = (now: number) => {
      const time = (now - start) / 1000
      const end = Math.max(lengthOfAct(seconds), taps.current.at + .8)
      if (time >= end) { finish.current(); return }
      for (const [at, play] of cues) if (at > last && time >= at && time - at < .3) play()
      last = time
      setT(time)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); stopSpeech() }
  }, [char, line, seconds])
  const poke = () => {
    if (t - taps.current.at < .22 || t >= lengthOfAct(seconds)) return
    taps.current = { at: t, hits: taps.current.hits + 1 }
    if (taps.current.hits % 3 === 0) toot()
    else twinkle(taps.current.hits % 5, 5)
  }
  const lit = litIndex(line, t, seconds)
  return <div className="story-page">
    <div className="story-frame">
      <button className="story-stage dumpling-tap" onClick={poke} aria-label="戳戳餃子的肚子">
        <Kitchen char={char} t={t} tapAge={t - taps.current.at} hits={taps.current.hits}/>
      </button>
    </div>
    <div className="story-panel">
      <p className="story-line">{[...line].map((c, i) => <span className={'story-char' + (i === lit ? ' lit' : '')} key={i}>{c}</span>)}</p>
      <button className="story-btn" onClick={onFinish} aria-label="接著演">▶</button>
    </div>
  </div>
}
