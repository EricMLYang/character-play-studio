import { useLayoutEffect, useEffect, useRef, useState, type PointerEvent } from 'react'
import { GAGS, GAG_LINES, GAG_WELCOME, type Experiment } from '../../shared/gags.mjs'
import { questFor, questWant } from '../../shared/adventures.mjs'
import { preloadVoice, say, stopSpeech } from '../lib/audio'
import { boing, tap, twinkle } from '../lib/sfx'
import type { GameContext } from './games'
import { SubBar } from './ui'
import Strokes from './Strokes'
import { power, release, tier, type Touch } from './gag/gesture'
import { Cover, Stage, sound } from './gag/Stage'
import { runClock } from '../lib/frameClock'

type Props = Pick<GameContext, 'progress' | 'record' | 'library' | 'back' | 'want' | 'go'>
const stars = (counts: number[]) => [0,1,2].map(i => counts[i] ? '★' : '☆').join('')

export default function GagLab({ progress, record, library, back, want, go }: Props) {
  const games = GAGS.filter(g => library.some(c => c.char === g.char))
  const [game, setGame] = useState(() => games.find(g => g.char === want))
  const [writing, setWriting] = useState(false)
  const counts = (g: Experiment) => progress.gags?.[g.char]?.counts ?? []
  const found = games.reduce((sum,g) => sum + counts(g).filter(Boolean).length,0)
  const opened = useRef('')
  const shelf = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!game && opened.current) {
      shelf.current?.querySelector('[data-char="'+opened.current+'"]')?.scrollIntoView({block:'nearest'})
    }
  }, [game])
  useEffect(() => {
    preloadVoice(GAG_LINES)
    return () => stopSpeech()
  }, [])
  useEffect(() => {
    if (writing) return
    if (game && game.char !== opened.current) record({ kind:'gag', char:game.char, result:0 })
    opened.current = game?.char ?? ''
    const timer = window.setTimeout(() => say(game?.guide ?? GAG_WELCOME), 180)
    return () => { clearTimeout(timer); stopSpeech() }
  }, [game, writing, record])
  if (!game) return <div className="gag-lab">
    <SubBar title="🧪 搞怪字研究所" stat={`⭐ ${found} / ${games.length*3}`} onBack={back}/>
    <div className="gag-grid" ref={shelf}>{games.map(g => <button key={g.char} className="gag-card" data-char={g.char}
      aria-label={`玩「${g.char}」${g.title}`} onClick={() => { tap(); setGame(g) }}>
      <span className="gag-cover"><b>{g.char}</b><Cover game={g}/></span>
      <strong>{g.title}</strong>
      <span className="gag-stars" aria-label={`找到 ${counts(g).filter(Boolean).length} 種`}>{stars(counts(g))}</span>
    </button>)}</div>
  </div>
  const { char } = game
  return <div className="gag-lab">
    <SubBar title={`${char}・${game.title}`} stat={stars(counts(game))} onBack={() => writing ? setWriting(false) : setGame(undefined)}
      backLabel={writing ? '← 回實驗' : '← 選字'}/>
    {writing ? <div className="gag-writing"><Strokes char={char} radical onTraced={(strokes,blind) => record({kind:'trace',char,strokes,blind})}/></div> :
      <ExperimentRoom go={go} key={char} game={game} counts={counts(game)} onFound={result => record({kind:'gag',char,result})}
        write={() => setWriting(true)} next={games.length > 1 ? () => setGame(games[(games.indexOf(game)+1)%games.length]) : undefined}/>}
  </div>
}

function ExperimentRoom({go, game, counts, onFound, write, next}: {
  go: GameContext["go"]; game: Experiment; counts: number[]; onFound: (level:number) => void; write: () => void; next?: () => void
}) {
  const { mode, char } = game
  // 玩完可以去的冒險（shared/adventures.mjs 每一筆的 gags）
  const quest = questFor('gags', char)?.id
  const touch = useRef<Touch | undefined>(undefined)
  const n = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const [outcome, setOutcome] = useState({ result:0, at:0 })
  const [line,setLine] = useState(game.guide)
  /** 實驗台自己的時鐘（毫秒）：手勢、結果演到哪都照它算 */
  const clock = useRef(performance.now())
  const [now, setNow] = useState(clock.current)
  const { result, at } = outcome
  useEffect(() => {
    let last = 0
    const stop = runClock((t) => {
      clock.current = t * 1000
      if (clock.current-last >= 30) { last = clock.current; setNow(last) }
    }, clock.current / 1000)
    return () => { stop(); clearTimeout(timer.current); stopSpeech() }
  }, [])
  const speak = (text: string) => { setLine(text); stopSpeech(); say(text) }
  const reset = () => {
    clearTimeout(timer.current)
    touch.current = undefined
    n.current = 0
    setOutcome({result:0, at:0})
    setLine(game.guide)
    stopSpeech()
  }
  const show = (level: number, replay = false) => {
    reset()
    if (!replay) onFound(level)
    setOutcome({ result:level, at:clock.current })
    sound(game,level)
    speak(game.results[level-1])
  }
  const point = (e: PointerEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX-box.left)*800/box.width, y: (e.clientY-box.top)*420/box.height }
  }
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || e.button !== 0 || touch.current) return
    if (result) reset()
    clearTimeout(timer.current)
    stopSpeech()
    const pos = point(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    touch.current = { id:e.pointerId,start:pos,pos,since:clock.current,distance:0 }
    if (mode === 'tap') { n.current++; twinkle(Math.min(4,n.current-1),5) }
    else tap()
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = touch.current
    if (!g || e.pointerId !== g.id) return
    const pos = point(e)
    g.distance += Math.abs(pos.x - g.pos.x)
    g.pos = pos
  }
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const g = touch.current
    if (!g || e.pointerId !== g.id) return
    move(e)
    touch.current = undefined
    const level = release(mode,g,n.current,clock.current)
    if (!level) { reset(); speak(game.guide); return }
    if (mode === 'tap' && n.current < 5) {
      timer.current = window.setTimeout(() => show(level),620)
    } else if (mode === 'plant' && level < 3) {
      n.current = level
      boing()
      timer.current = window.setTimeout(() => show(level),3900)
    } else show(level)
  }
  const cancel = () => { if (touch.current) reset() }
  const f = power(mode,touch.current,n.current,now)
  const active = Boolean(touch.current || n.current)
  const amount = result || (active ? mode === 'plant' ? n.current : tier(f) : 0)
  return <div className="gag-room">
    <div className="gag-wrap">
      <button className="gag-stage" data-char={char} data-result={result} aria-label={game.guide}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
        onContextMenu={e=>e.preventDefault()} onClick={e => { if (e.detail === 0 && !touch.current) show(result%3+1) }}>
        <Stage game={game} t={now/1000} age={Math.max(0,(now-at)/1000)} f={f} touch={touch.current} n={n.current} result={result}/>
      </button>
    </div>
    <div className="gag-panel">
      <button className="gag-line" onClick={()=>speak(line)}>🔊 {line}</button>
      <div className="gag-prizes">{game.icons.map((icon,i) =>
        <button key={i} className={amount === i+1 ? 'lit' : ''} data-found={!!counts[i]}
          aria-label={counts[i] ? '重播'+game.results[i] : '提示'+(i+1)}
          onClick={()=>{ if (counts[i]) show(i+1,true); else { reset(); speak(game.hints[i]) } }}>
          {counts[i] ? icon : '？'}<small>{i+1}</small>
        </button>)}</div>
      <div className="gag-actions">
        <button onClick={write}>✍️ 描字</button>
        {mode==='plant' && n.current ? <button className="grow" onClick={()=>show(n.current)}>🌱 長大</button> :
          <button onClick={()=>{reset(); speak(game.guide)}}>↻ 再玩</button>}
        {!!result && quest && <button aria-label="去冒險" onClick={()=>go('adventure',questWant('gag',quest))}>🚀</button>}
        {next && <button onClick={next}>下一字 →</button>}
      </div>
    </div>
  </div>
}
