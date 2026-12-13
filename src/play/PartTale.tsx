import { PART_FILMS, PART_HINTS, type PartOption } from '../../shared/part-tales.mjs'
import AnimPlayer from '../anim/AnimPlayer'
import { partMovie } from './partMovies'
import { litIndex } from './stories'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FIXED_LINES as lines } from '../../shared/voice-lines.mjs'
import type { CharEntry, Progress } from '../types'
import { say, sayAll, stopSpeech, voiceDuration } from '../lib/audio'
import { boing, burp, crack, drum, hic, liftoff, snap, toot, whoosh } from '../lib/sfx'
import { loadChar } from './Strokes'
import type { StrokeData } from './building'
import { holdCelebrations } from './hold'
import { useDrag } from './useDrag'
import { SubBar } from './ui'
import './styles/part-tale.css'

const acts = [
  { prompt: lines.eggStart, base: '白', next: lines.eggHatch, options: [
    { char: '拍', part: '扌', pose: 'push', line: lines.eggPat,
      extra: lines.eggPatMore, gag: 'surprised', sound: liftoff, prop: '💨' },
    { char: '怕', part: '忄', pose: 'scared', line: lines.eggFear,
      extra: lines.eggFearMore, gag: 'stinky', sound: toot, prop: '💨' },
  ] },
  { prompt: lines.eggNext, base: '包', next: lines.eggReplay, options: [
    { char: '跑', part: '足', pose: 'dash', line: lines.eggRun,
      extra: lines.eggRunMore, gag: 'dash', sound: whoosh, prop: '🧦' },
    { char: '抱', part: '扌', pose: 'hug', line: lines.eggHug,
      extra: lines.eggHugMore, gag: 'dizzy', sound: burp, prop: '🌀' },
  ] },
] as const
const monsters: Record<string, { pose: string; hint: string; icon: string; sound: () => void }> = {
  '飠': { pose: 'drool', icon: '🍚', hint: PART_HINTS.飠, sound: hic },
  '木': { pose: 'ponder', icon: '🌳', hint: PART_HINTS.木, sound: boing },
  '火': { pose: 'hot', icon: '🔥', hint: PART_HINTS.火, sound: whoosh },
  '犭': { pose: 'scared', icon: '🐺', hint: PART_HINTS.犭, sound: drum },
  '氵': { pose: 'blow', icon: '💦', hint: PART_HINTS.氵, sound: whoosh },
  '禾': { pose: 'sneeze', icon: '🌾', hint: PART_HINTS.禾, sound: hic },
  '虫': { pose: 'giggle', icon: '🐛', hint: PART_HINTS.虫, sound: boing },
  '亻': { pose: 'peek', icon: '👀', hint: PART_HINTS.亻, sound: drum },
  '糹': { pose: 'slip', icon: '🧶', hint: PART_HINTS.糹, sound: boing },
  '扌': { icon: '✋', pose: 'giggle', hint: lines.eggHand, sound: boing },
  '忄': { icon: '❤️', pose: 'scared', hint: lines.eggHeart, sound: drum },
  '足': { icon: '🦶', pose: 'stinky', hint: lines.eggFoot, sound: toot },
}
const choices = [...acts[0].options, ...acts[1].options]

const shelf = [...PART_FILMS, { title: '雷蛙的神祕蛋', hero: 'boomfrog', cover: 'peek', acts }]
// 保留原索引，部分影片還缺字卡時也能開到選中的那一部。
export function availableFilms(library: CharEntry[], progress: Progress) {
  const chars = new Set(library.map(e => e.char))
  return shelf.flatMap((film, index) => {
    const cards = film.acts.flatMap(a => [...a.options])
    if (!cards.every(o => chars.has(o.char))) return []
    const stars = cards.filter(o => progress.partScenes?.[o.char]).length
    return [{ film, index, score: `${stars}/${cards.length}` }]
  })
}

export function PartDoor({ library, progress, open }: { library: CharEntry[]; progress: Progress; open: (index: number) => void }) {
  return <div className="egg-shelf">{availableFilms(library, progress).map(({ film, index, score }) => {
    return <button className="egg-door" key={film.hero} onClick={() => open(index)}>
      <img src={'/hero/' + film.hero + '/' + film.cover + '.png'} alt="" />
      <span>{film.title}<small>⭐ {score} ▶</small></span>
    </button>
  })}</div>
}

// 時鐘留在影片裡，逐格亮字不必重新畫底下的部首卡。
function Movie({ hero, base, char, extra, held, line, replay }: {
  hero: string; base: string; char: string; extra: boolean; held?: Choice; line: string; replay: () => void
}) {
  const clip = useMemo(() => partMovie(hero, base, char, extra, held && monsters[held.part]), [hero, base, char, extra, held])
  const [t, setTime] = useState(0)
  const lit = litIndex(line, t - (held ? .27 : 0), voiceDuration(line) ?? .27 * line.length)
  return <>
    <div className="story-frame"><div className="story-stage">
      <AnimPlayer clip={clip} t={t} playing={t < clip.duration} onTime={setTime} />
    </div></div>
    <button className="egg-line" onClick={replay}>🔊 {[...line].map((c, i) =>
      <span key={i} className={i === lit ? 'part-lit' : c === char ? 'part-word' : undefined}>{c}</span>)}</button>
  </>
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
  return <svg viewBox={mode === 'left' ? '-40 0 600 1024' : '0 0 1024 1024'} aria-hidden>
    <g transform="translate(0 900) scale(1 -1)">
      {data.strokes.map((d, i) => {
        const left = data.radStrokes!.includes(i)
        if (mode === 'left' && !left) return null
        return <path key={i} d={d} fill={left ? '#08759b' : '#382943'}
          className={left && mode === 'whole' ? 'egg-slide' : undefined} opacity={left && mode === 'right' ? 0 : 1} />
      })}
    </g>
    {mode === 'right' && <rect x="30" y="100" width="310" height="824" rx="70" fill="#daf5fa" stroke="#08759b" strokeWidth="18" strokeDasharray="42 22" />}
  </svg>
}

type Choice = PartOption

export default function PartTale({ index, progress, onScene, back }: {
  index: number; progress: Progress; onScene: (char: string) => void; back: () => void
}) {
  const [page, setPage] = useState(0)
  const [pick, setPick] = useState<Choice>()
  const [run, setRun] = useState(0)
  const film = shelf[index]
  const original = film.hero === 'boomfrog'
  const act = film.acts[page]
  const frog = choices.find(o => o.char === pick?.char)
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
    const sound = !frog ? hic : extra ? frog.sound : frog.char === '跑' ? whoosh : frog.char === '拍' ? crack : boing
    const timer = original ? window.setTimeout(sound, extra ? 2450 : 1550) : undefined
    const stop = sayAll(!pick ? (page ? [line] : [line, lines.eggGuide]) : extra ? [line, act.next] : [line, lines.eggAgain, act.next])
    cancel.current = () => { clearTimeout(timer); stop() }
    return cancel.current
  }, [line, run, pick, act, extra, page, original, frog])

  const pose = held ? monsters[held.part].pose : frog ? (extra ? frog.gag : frog.pose) : page ? 'surprised' : 'ponder'
  return <div className={original ? "egg-play" : "egg-play part-film"}>
    <SubBar title={film.title} onBack={back} backLabel="← 返回" stat={page ? '②' : '①'} />
    {original ? <>
      <div className="egg-stage" key={run} data-scene={held ? undefined : pick?.char} data-hold={held?.part} data-gag={!held && extra ? pick?.char : undefined}>
        <img className="egg-frog" src={'/hero/boomfrog/' + pose + '.png'} alt="雷蛙" />
        {page ? <img className="egg-baby" src={'/hero/rex/' + (held ? 'peek' : extra ? pick?.char === '跑' ? 'stinky' : 'blow' : pick ? 'hug' : 'happy') + '.png'} alt="小恐龍" />
          : <div className="egg-shell">🥚{!held && pick?.char === '拍' && <b>ϟ</b>}</div>}
        {held && <div className="egg-tease" aria-hidden>{monsters[held.part].icon}</div>}
        {!held && extra && pick && <div className="egg-prop" aria-hidden>{frog?.prop}</div>}
      </div>
      <button className="egg-line" onClick={() => setRun(run + 1)}>🔊 {held ? monsters[held.part].hint : line}</button>
    </> : <Movie key={held?.char ?? run} hero={film.hero} base={act.base} char={pick?.char ?? ''} held={held}
      extra={extra} line={held ? monsters[held.part].hint : line} replay={() => setRun(run + 1)} />}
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
          <span>{monsters[o.part].icon}{progress.partScenes?.[o.char] ? '⭐' : ''}</span>
        </button>
      })}
      <b>➜</b>
      <div className="egg-joined" ref={slot}><Piece key={held?.char ?? run} char={held?.char ?? pick?.char ?? act.options[0].char}
        part={act.base} mode={pick && !held ? 'whole' : 'right'} /></div>
    </div>
    <button className="egg-next" disabled={!pick} onClick={() => { setPage(1 - page); setExtra(false); setPick(undefined); setRun(run + 1) }}>
      {page ? '↻' : original ? '🥚' : '🎬'} {act.next} ➜
    </button>
  </div>
}
