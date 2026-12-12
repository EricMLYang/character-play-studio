import { useEffect, useState } from 'react'
import { FIXED_LINES as lines } from '../../shared/voice-lines.mjs'
import type { CharEntry, Progress } from '../types'
import { say, sayAll, stopSpeech } from '../lib/audio'
import { boing, snap, whoosh } from '../lib/sfx'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { holdCelebrations } from './hold'
import { SubBar } from './ui'
import './styles/part-tale.css'

const acts = [
  { prompt: lines.eggStart, base: '白', next: lines.eggHatch, options: [
    { char: '拍', part: '扌', icon: '✋', pose: 'push', line: lines.eggPat },
    { char: '怕', part: '忄', icon: '❤️', pose: 'scared', line: lines.eggFear },
  ] },
  { prompt: lines.eggNext, base: '包', next: lines.eggReplay, options: [
    { char: '跑', part: '足', icon: '🦶', pose: 'dash', line: lines.eggRun },
    { char: '抱', part: '扌', icon: '✋', pose: 'hug', line: lines.eggHug },
  ] },
]
const choices = acts.flatMap(act => act.options)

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

export default function PartTale({ progress, onScene, back }: {
  progress: Progress; onScene: (char: string) => void; back: () => void
}) {
  const [page, setPage] = useState(0)
  const [pick, setPick] = useState<(typeof choices)[number]>()
  const [run, setRun] = useState(0)
  const act = acts[page]
  const line = pick?.line ?? act.prompt
  useEffect(() => {
    holdCelebrations(true)
    return () => { holdCelebrations(false); stopSpeech() }
  }, [])
  useEffect(() => {
    if (!pick) { say(line); return }
    snap()
    const timer = window.setTimeout(pick.char === '跑' ? whoosh : boing, 1550)
    const cancel = sayAll([line, lines.eggAgain, act.next])
    return () => { clearTimeout(timer); cancel() }
  }, [line, run, pick, act])

  return <div className="egg-play">
    <SubBar title="雷蛙的神祕蛋" onBack={back} backLabel="← 返回" stat={page ? '②' : '①'} />
    <div className="egg-stage" key={run} data-scene={pick?.char}>
      <img className="egg-frog" src={'/hero/boomfrog/' + (pick?.pose ?? (page ? 'surprised' : 'ponder')) + '.png'} alt="雷蛙" />
      {page ? <img className="egg-baby" src={'/hero/rex/' + (pick ? 'hug' : 'happy') + '.png'} alt="小恐龍" />
        : <div className="egg-shell">🥚{pick?.char === '拍' && <b>ϟ</b>}</div>}
    </div>
    <button className="egg-line" onClick={() => setRun(run + 1)}>🔊 {line}</button>
    <div className="egg-controls">
      {act.options.map(o => <button key={o.char} aria-label={o.part} className="egg-piece" aria-pressed={o === pick}
        onClick={() => { setPick(o); setRun(run + 1); if (!progress.partScenes?.[o.char]) onScene(o.char) }}>
        <Piece {...o} mode="left" />
        <span>{o.icon}{progress.partScenes?.[o.char] ? '⭐' : ''}</span>
      </button>)}
      <b>➜</b>
      <div className="egg-joined" key={run}><Piece char={pick?.char ?? act.options[0].char} part={act.base} mode={pick ? 'whole' : 'right'} /></div>
    </div>
    <button className="egg-next" disabled={!pick} onClick={() => { setPage(1 - page); setPick(undefined); setRun(run + 1) }}>
      {page ? '↻' : '🥚'} {act.next} ➜
    </button>
  </div>
}
