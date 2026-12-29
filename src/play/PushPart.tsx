import { useEffect, useRef, useState } from 'react'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { say } from '../lib/audio'
import { pickUp } from '../lib/sfx'
import { foley, preloadFoley, type Foley } from '../lib/foley'
import { powerOf } from '../story/power'
import { STORY_FIXED } from '../../shared/stories.mjs'

/**
 * 推部件：偷字怪把字偷走一半，他親手把那一半推回去，推得越用力，接下來那一招就越大（story/power.ts）。
 *
 * - 按住部件拖、甩出去都可以，放手就飛進字裡；只點一下也會進去（力氣最小）。沒有失敗。
 * - 移動時直接改 DOM，不重畫 React：手指一秒六十次，iPad 上才跟得上。
 * - 撞進去的那一刻：停一下（hit-stop）、震一下、字亮起來、唸那個字。
 */
type Look = { from: string; to: string; glow: string; sound: Foley; charge: string; strike: string; /** 圖在哪位主角的資料夾；沒寫就是自己 */ who?: string }
export const PUSHERS: Record<string, Look> = {
  firewolf: { from: '#4a1420', to: '#ff8a3c', glow: '#ff5a1f', sound: 'fire', charge: 'ready', strike: 'slash' },
  waveelephant: { from: '#0b2a6b', to: '#4fd0f0', glow: '#1aa7e8', sound: 'wave', charge: 'inhale', strike: 'blast' },
  ironmonkey: { from: '#33174f', to: '#ffc65c', glow: '#8a3fd1', sound: 'punch', charge: 'charge', strike: 'punch' },
  swiftdeer: { from: '#3b2a7a', to: '#e2c8ff', glow: '#a04dff', sound: 'swish', charge: 'ready', strike: 'kick' },
  inkthief: { from: '#1c1838', to: '#b9a7e8', glow: '#e0364f', sound: 'ink', charge: 'write', strike: 'write' },
  // 大魔王系列：老朋友們輪流出招
  yang: { from: '#12386b', to: '#8fd6ff', glow: '#ff8a1f', sound: 'swish', charge: 'lift', strike: 'throw' },
  eric: { from: '#4a2c10', to: '#ffd27a', glow: '#ff7a2e', sound: 'thump', charge: 'jump', strike: 'push' },
  bunny: { from: '#6b1f4a', to: '#ffc8de', glow: '#ff5f9a', sound: 'swish', charge: 'ready', strike: 'throw' },
  thunder: { from: '#1c1f5a', to: '#ffe873', glow: '#ffb81f', sound: 'slam', charge: 'windup', strike: 'bang' },
  hippo: { from: '#1d3a6b', to: '#b4ecff', glow: '#2fa8e0', sound: 'foam', charge: 'full', strike: 'spout' },
  shinobi: { from: '#10263f', to: '#8fe8d6', glow: '#17b89a', sound: 'swish', charge: 'sign', strike: 'throw' },
  golem: { from: '#3a3128', to: '#ecd3ac', glow: '#d9822b', sound: 'thump', charge: 'lift', strike: 'throw' },
  strongman: { from: '#5a1a1a', to: '#ffc09a', glow: '#ff4f3c', sound: 'punch', charge: 'squat', strike: 'push' },
  ironturtle: { from: '#123a2a', to: '#b4ee9f', glow: '#2fa85a', sound: 'clang', charge: 'ready', strike: 'shell' },
  dragonking: { from: '#0b2f5a', to: '#8fe6ea', glow: '#12a5b8', sound: 'wave', charge: 'windup', strike: 'blow' },
  flydragon: { from: '#2a2a6b', to: '#c2e4ff', glow: '#4f8dff', sound: 'swish', charge: 'climb', strike: 'fly' },
  comet: { from: '#5a3200', to: '#ffdf7a', glow: '#ff9a1f', sound: 'swish', charge: 'ready', strike: 'dash' },
  mawking: { from: '#4a0f1c', to: '#ff9a8a', glow: '#e0263c', sound: 'fire', charge: 'cook', strike: 'cook' },
  stinkking: { from: '#2f3410', to: '#d6dc7a', glow: '#8a9a1f', sound: 'foam', charge: 'cook', strike: 'cook' },
  // 洗乾淨的臭臭魔王：同一個人，另一組姿勢
  fluffking: { who: 'stinkking', from: '#5a4a8a', to: '#f4ecff', glow: '#ff7fb0', sound: 'spring', charge: 'clean', strike: 'cleanHappy' },
  ironking: { from: '#17183a', to: '#ffd873', glow: '#e04a2f', sound: 'clang', charge: 'idle', strike: 'punchBig' },
}

const WORD = { x: 250, y: 214, size: 290 }
const HOME = { x: 478, y: 312 }
const matrix = (size: number) => `scale(${size / 1024} ${-size / 1024}) translate(-512 -388)`

export default function PushPart({ char, by, part, onDone }: {
  char: string
  /** 哪一位隊員出招（PUSHERS） */
  by: string
  /** 飛走的是哪幾筆；沒寫就用部首，沒有部首資料的整個字一起推 */
  part?: number[]
  onDone: (power: number) => void
}) {
  const look = PUSHERS[by], who = look.who ?? by
  const [data, setData] = useState<StrokeData>()
  const [phase, setPhase] = useState<'ready' | 'hold' | 'fly' | 'hit'>('ready')
  const [power, setPower] = useState(.5)
  const svg = useRef<SVGSVGElement>(null)
  const block = useRef<SVGGElement>(null)
  const pos = useRef({ ...HOME })
  const grab = useRef<{ dx: number; dy: number; x: number; y: number; at: number; speed: number } | null>(null)
  const frame = useRef(0)
  const timers = useRef<number[]>([])
  const finish = useRef(onDone)
  finish.current = onDone

  useEffect(() => {
    let live = true
    // 筆順抓不到也不能卡住故事：直接往下演
    loadChar(char).then((d) => { if (live) setData(d) }).catch(() => { if (live) finish.current(.5) })
    for (const pose of [look.charge, look.strike]) new Image().src = `/hero/${who}/${pose}.png`
    preloadFoley([look.sound, 'thump'])
    say(STORY_FIXED.storyPush, .85)
    const nudge = window.setTimeout(() => say(STORY_FIXED.storyPush, .85), 9000)
    timers.current.push(nudge)
    return () => { live = false; cancelAnimationFrame(frame.current); timers.current.forEach(clearTimeout) }
  }, [char, by])

  const moving = part ?? (data?.radStrokes?.length ? data.radStrokes : data?.strokes.map((_, i) => i)) ?? []
  const lines = data?.medians.filter((_, i) => moving.includes(i)).flat() ?? []
  // 部件自己的中心（舞台大小）：拿在手上時以它為準，放回去才對得上空位
  const center = lines.length
    ? { x: ((Math.min(...lines.map((p) => p[0])) + Math.max(...lines.map((p) => p[0]))) / 2 - 512) * WORD.size / 1024,
        y: -((Math.min(...lines.map((p) => p[1])) + Math.max(...lines.map((p) => p[1]))) / 2 - 388) * WORD.size / 1024 }
    : { x: 0, y: 0 }
  const slot = { x: WORD.x + center.x, y: WORD.y + center.y }
  const place = (x: number, y: number, s = 1, r = 0) => {
    pos.current = { x, y }
    block.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s})`)
  }
  const point = (e: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect()
    return { x: (e.clientX - box.left) / box.width * 800, y: (e.clientY - box.top) / box.height * 450 }
  }

  const launch = (speed: number) => {
    const force = powerOf(speed), from = { ...pos.current }, start = performance.now(), dur = 330 - 170 * force
    setPower(force)
    setPhase('fly')
    timers.current.forEach(clearTimeout)
    foley('swish', .3, .8 + force * .5)
    const step = (now: number) => {
      const u = Math.min(1, (now - start) / dur), k = u * u
      place(from.x + (slot.x - from.x) * k, from.y + (slot.y - from.y) * k - 46 * Math.sin(Math.PI * u) * (1 - force * .7), 1.12 - .12 * k, (1 - k) * -14)
      if (u < 1) { frame.current = requestAnimationFrame(step); return }
      setPhase('hit')
      foley(look.sound, .26 + .2 * force, 1.12 - .24 * force)
      foley('thump', .2 + .25 * force, 1.1 - .3 * force)
      timers.current = [window.setTimeout(() => say(char, .85), 260), window.setTimeout(() => finish.current(force), 1250)]
    }
    frame.current = requestAnimationFrame(step)
  }

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!data || phase !== 'ready' || e.button !== 0) return
    const p = point(e)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 拿不到也照樣能推 */ }
    grab.current = { dx: pos.current.x - p.x, dy: pos.current.y - p.y, x: p.x, y: p.y, at: e.timeStamp, speed: 0 }
    // 按在別的地方：部件不跳到手指下，但一樣推得動
    pickUp()
    setPhase('hold')
  }
  const move = (e: React.PointerEvent) => {
    const g = grab.current
    if (!g) return
    const p = point(e), dt = Math.max(8, e.timeStamp - g.at) / 1000
    // 只算往字那邊（左）的速度，並慢慢忘掉前面的，放手前那一下最準
    g.speed = Math.max(g.speed * .82, (g.x - p.x) / dt)
    g.x = p.x; g.y = p.y; g.at = e.timeStamp
    place(Math.max(60, Math.min(740, p.x + g.dx)), Math.max(60, Math.min(400, p.y + g.dy)), 1.12)
  }
  const up = () => {
    const g = grab.current
    if (!g) return
    grab.current = null
    launch(g.speed)
  }

  const hit = phase === 'hit'
  return <div className={`push push-${phase}`} style={{ ['--kick' as string]: `${Math.round(5 + 15 * power)}px`, background: `linear-gradient(115deg, ${look.to}, ${look.from})` }}>
    <svg ref={svg} viewBox="0 0 800 450" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      role="button" tabIndex={0} aria-label={`把部件推回去，變成${char}`} data-ready={data ? '' : undefined}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && phase === 'ready' && data) { e.preventDefault(); launch(900) } }}>
      <g className="push-rays" stroke="#fff" strokeLinecap="round" opacity=".2">
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${820 - i * 13} ${20 + i * 41}L${470 + (i * 53) % 190} ${40 + i * 38}`} strokeWidth={3 + i % 3 * 3}/>)}
      </g>
      <image className="push-hero" href={`/hero/${who}/${phase === 'fly' || hit ? look.strike : look.charge}.png`} x="452" y="46" width="390" height="390"/>
      <g className="push-word">
        <rect x={WORD.x - 172} y={WORD.y - 172} width="344" height="344" rx="54" fill="#fffbea" stroke="#fff" strokeWidth="10"/>
        {data && <g transform={`translate(${WORD.x} ${WORD.y}) ${matrix(WORD.size)}`}>
          {data.strokes.map((d, i) => moving.includes(i)
            ? <path key={i} d={d} fill={hit ? look.glow : '#fff'} stroke={look.glow} strokeWidth={hit ? 10 : 16} strokeDasharray={hit ? undefined : '34 24'} className={hit ? undefined : 'push-slot'}/>
            : <path key={i} d={d} fill="#3a2440"/>)}
        </g>}
      </g>
      {hit && <g transform={`translate(${slot.x} ${slot.y})`}>
        <circle className="push-ring" r={90 + 130 * power} fill="none" stroke="#fff" strokeWidth={8 + 16 * power}/>
        {Array.from({ length: Math.round(8 + 14 * power) }, (_, i, ) => <g key={i} transform={`rotate(${i * 137.5})`}>
          <path className="push-spark" d={`M0 ${-54 - i % 4 * 12}v${-26 - 44 * power}`} stroke={i % 2 ? '#fff' : look.to} strokeWidth={6 + i % 3 * 3} strokeLinecap="round"/>
        </g>)}
      </g>}
      {data && !hit && <g ref={block} transform={`translate(${HOME.x} ${HOME.y})`} className="push-block">
        <g className="push-bob">
          <circle r="86" fill={look.glow} opacity=".28"/>
          <g transform={`translate(${-center.x} ${-center.y}) ${matrix(WORD.size)}`} fill={look.glow} stroke="#fff" strokeWidth="40" strokeLinejoin="round" paintOrder="stroke">
            {data.strokes.map((d, i) => moving.includes(i) ? <path key={i} d={d}/> : null)}
          </g>
        </g>
      </g>}
      {phase === 'ready' && data && <g className="push-hand"><text x={HOME.x + 26} y={HOME.y + 92} fontSize="62">👆</text></g>}
    </svg>
  </div>
}
