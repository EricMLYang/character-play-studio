import { useEffect, useRef, useState } from 'react'
import { FIXED_LINES as lines } from '../../shared/voice-lines.mjs'
import type { CharEntry, Progress } from '../types'
import { say, sayAll, stopSpeech } from '../lib/audio'
import { boing, burp, crack, drum, hic, liftoff, snap, toot, whoosh } from '../lib/sfx'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { holdCelebrations } from './hold'
import { useDrag } from './useDrag'
import { SubBar } from './ui'
import './styles/part-tale.css'

const acts = [
  { prompt: lines.eggStart, base: '白', next: lines.eggHatch, options: [
    { char: '拍', part: '扌', icon: '✋', pose: 'push', line: lines.eggPat,
      extra: lines.eggPatMore, gag: 'surprised', sound: liftoff, prop: '💨' },
    { char: '怕', part: '忄', icon: '❤️', pose: 'scared', line: lines.eggFear,
      extra: lines.eggFearMore, gag: 'stinky', sound: toot, prop: '💨' },
  ] },
  { prompt: lines.eggNext, base: '包', next: lines.eggReplay, options: [
    { char: '跑', part: '足', icon: '🦶', pose: 'dash', line: lines.eggRun,
      extra: lines.eggRunMore, gag: 'dash', sound: whoosh, prop: '🧦' },
    { char: '抱', part: '扌', icon: '✋', pose: 'hug', line: lines.eggHug,
      extra: lines.eggHugMore, gag: 'dizzy', sound: burp, prop: '🌀' },
  ] },
] as const
const monsters = {
  '扌': { pose: 'giggle', hint: lines.eggHand, sound: boing },
  '忄': { pose: 'scared', hint: lines.eggHeart, sound: drum },
  '足': { pose: 'stinky', hint: lines.eggFoot, sound: toot },
}
const choices = [...acts[0].options, ...acts[1].options]

export function PartDoor({ library, progress, open }: { library: CharEntry[]; progress: Progress; open: () => void }) {
  if (!choices.every(o => library.some(e => e.char === o.char))) return null
  return <button className="egg-door" onClick={open}>
    <img src="/hero/boomfrog/peek.png" alt="" /> 雷蛙的神祕蛋 🥚
    <small>⭐ {choices.filter(o => progress.partScenes?.[o.char]).length}/4 ▶</small>
  </button>
}

// 用同一個字的筆畫做按鈕和合體動畫，足變窄時也保留真正的字形。
function Piece({ char, part, mode }: { char: string; part: string; mode: 'left' | 'whole' | 'right' }) {
  const [data, setData] = useState<StrokeData>()
  useEffect(() => {
    let active = true
    loadChar(char).then(d => { if (active) setData(d) }).catch(() => {})
    return () => { active = false }
  }, [char])
  if (!data?.radStrokes) return <span>{mode === 'left' ? part : mode === 'whole' ? char : '□' + part}</span>
  return <svg viewBox={mode === 'left' ? '-80 0 600 1024' : '0 0 1024 1024'} aria-hidden>
    <g transform="translate(0 900) scale(1 -1)">
      {data.strokes.map((d, i) => {
        const left = data.radStrokes!.includes(i)
        if (mode === 'left' && !left) return null
        return <path key={i} d={d} fill={left ? '#08759b' : '#382943'}
          className={left && mode === 'whole' ? 'egg-slide' : undefined} opacity={left && mode === 'right' ? 0 : 1} />
      })}
    </g>
    {mode === 'right' && <rect x="30" y="100" width="360" height="824" rx="70" fill="#daf5fa" stroke="#08759b" strokeWidth="18" strokeDasharray="42 22" />}
  </svg>
}

type Choice = typeof choices[number]

export default function PartTale({ progress, onScene, back }: {
  progress: Progress; onScene: (char: string) => void; back: () => void
}) {
  const [page, setPage] = useState(0)
  const [pick, setPick] = useState<Choice>()
  const [run, setRun] = useState(0)
  const act = acts[page]
  const [extra, setExtra] = useState(false)
  const [held, setHeld] = useState<Choice>()
  const slot = useRef<HTMLDivElement>(null)
  const cancel = useRef(() => {})
  const line = pick ? (extra ? pick.extra : pick.line) : act.prompt
  const choose = (o: Choice) => {
    setHeld(undefined)
    setExtra(o === pick && !extra)
    setPick(o)
    setRun(n => n + 1)
    if (!progress.partScenes?.[o.char]) onScene(o.char)
  }
  const drag = useDrag({ target: () => slot.current, onDrop: id => {
    const o = act.options.find(option => option.char === id)
    if (o) choose(o)
  } })
  useEffect(() => {
    holdCelebrations(true)
    return () => { holdCelebrations(false); stopSpeech() }
  }, [])
  // 手指還沒放開只演預告，不拿星星。換一隻時也停掉上一段排隊的旁白。
  useEffect(() => {
    if (!held) return
    const monster = monsters[held.part]
    const timer = window.setTimeout(() => {
      cancel.current()
      monster.sound()
      say(monster.hint)
    }, 270)
    return () => { clearTimeout(timer); stopSpeech() }
  }, [held])
  useEffect(() => {
    if (pick) snap()
    const sound = !pick ? hic : extra ? pick.sound : pick.char === '跑' ? whoosh : pick.char === '拍' ? crack : boing
    const timer = window.setTimeout(sound, extra ? 2450 : 1550)
    const stop = sayAll(!pick ? (page ? [line] : [line, lines.eggGuide]) : extra ? [line, act.next] : [line, lines.eggAgain, act.next])
    cancel.current = () => { clearTimeout(timer); stop() }
    return cancel.current
  }, [line, run, pick, act, extra, page])

  const pose = held ? monsters[held.part].pose : pick ? (extra ? pick.gag : pick.pose) : page ? 'surprised' : 'ponder'
  return <div className="egg-play">
    <SubBar title="雷蛙的神祕蛋" onBack={back} backLabel="← 返回" stat={page ? '②' : '①'} />
    <div className="egg-stage" key={run} data-scene={held ? undefined : pick?.char} data-hold={held?.part} data-gag={!held && extra ? pick?.char : undefined}>
      <img className="egg-frog" src={'/hero/boomfrog/' + pose + '.png'} alt="雷蛙" />
      {page ? <img className="egg-baby" src={'/hero/rex/' + (held ? 'peek' : extra ? pick?.char === '跑' ? 'stinky' : 'blow' : pick ? 'hug' : 'happy') + '.png'} alt="小恐龍" />
        : <div className="egg-shell">🥚{!held && pick?.char === '拍' && <b>ϟ</b>}</div>}
      {held && <div className="egg-tease" aria-hidden>{held.icon}</div>}
      {!held && extra && pick && <div className="egg-prop" aria-hidden>{pick.prop}</div>}
    </div>
    <button className="egg-line" onClick={() => setRun(run + 1)}>🔊 {held ? monsters[held.part].hint : line}</button>
    <div className="egg-controls">
      {act.options.map(o => {
        const handlers = drag(o.char)
        return <button key={o.char} aria-label={o.part} className="egg-piece" data-part={o.part} aria-pressed={o === pick}
          {...handlers} onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            setHeld(o)
            handlers.onPointerDown(e)
          }} onLostPointerCapture={() => setHeld(undefined)} onClick={() => choose(o)}>
          <i className="egg-eyes" aria-hidden />
          <Piece {...o} mode="left" />
          <span>{o.icon}{progress.partScenes?.[o.char] ? '⭐' : ''}</span>
        </button>
      })}
      <b>➜</b>
      <div className="egg-joined" ref={slot}><Piece key={held?.char ?? run} char={held?.char ?? pick?.char ?? act.options[0].char}
        part={act.base} mode={pick && !held ? 'whole' : 'right'} /></div>
    </div>
    <button className="egg-next" disabled={!pick} onClick={() => { setPage(1 - page); setExtra(false); setPick(undefined); setRun(run + 1) }}>
      {page ? '↻' : '🥚'} {act.next} ➜
    </button>
  </div>
}
