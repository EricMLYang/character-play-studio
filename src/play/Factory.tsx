import { useEffect, useRef, useState } from 'react'
import { FACTORY_SAY as V, FACTORY_WORDS, THEMES, factoryFound, wordOf } from '../../shared/factory.mjs'
import { questFor, questWant } from '../../shared/adventures.mjs'
import { preloadVoice, sayAll, stopSpeech } from '../lib/audio'
import * as sfx from '../lib/sfx'
// 這裡的 pick 是他選的那一個選項，抽一個改叫 pickOne
import { pick as pickOne } from '../lib/random'
import type { GameContext } from './games'
import { SubBar } from './ui'
import Puzzle from './Puzzle'
import Strokes from './Strokes'
import { Film } from './factory/Film'

/**
 * 造詞工廠：一個主題字配三個字，選哪個就演哪個詞的短片（factory/Film.tsx）。
 * 三種玩法：自由玩（三個都可以演）、任務（聽題目選對的詞）、寫字（照筆順寫完才演）；
 * 「拼圖」是原本的詞語拼圖（Puzzle.tsx）。
 *
 * 主題、選項、音效、天色都在 shared/factory.mjs 的 THEMES，這裡不認得任何一個主題。
 */
type Mode = 'free' | 'mission' | 'pen'
const MODES = [['free', '🎪 自由玩'], ['mission', '🎯 任務'], ['pen', '🪄 寫字']] as const

export default function Factory({ ctx, pen = false }: { ctx: GameContext; pen?: boolean }) {
  const { record, library, progress, back } = ctx
  // 帶著字進來（字卡上的「去 →」）就直接開拼圖：他是為了那個字的星星來的
  const [classic, setClassic] = useState(!!ctx.want)
  const [mode, setMode] = useState<Mode>(pen ? 'pen' : 'free')
  const [topic, setTopic] = useState(0)
  /** 任務模式的答案是第幾個選項 */
  const [goal, setGoal] = useState(0)
  const [pick, setPick] = useState(-1)
  /** 寫字模式正在寫的字 */
  const [writing, setWriting] = useState('')
  /** 演第幾次：同一個詞再按一次也要從頭演 */
  const [take, setTake] = useState(0)
  /** 任務模式這一題答錯過的選項（按不了） */
  const [failed, setFailed] = useState<number[]>([])
  const cancel = useRef<() => void>(() => {})
  const theme = THEMES[topic]
  const mission = mode === 'mission'
  const wordAt = (i: number) => wordOf(theme, theme.choices[i].char)
  const word = pick < 0 ? '' : wordAt(pick)
  const won = mission && pick === goal
  const prompt = mission ? theme.choices[goal].ask : mode === 'pen' ? V.pen : theme.intro
  // 演完可以去的冒險（shared/adventures.mjs 每一筆的 factory）
  const quest = questFor('factory', theme.base)?.id
  const seen = (w: string) => Boolean(progress.factory?.[w]?.seen)

  /** 唸幾句，新的打斷舊的 */
  function speak(...lines: string[]) {
    cancel.current()
    cancel.current = sayAll(lines, 0.85, 90)
  }

  useEffect(() => {
    if (classic) return
    preloadVoice(theme.choices.flatMap((c) => [c.char, c.line, c.ask]))
    speak(prompt)
    return () => { cancel.current(); stopSpeech() }
  }, [mode, topic, goal, classic])

  /** 換玩法或換主題；按的就是現在這一組時再唸一次題目 */
  function reset(m: Mode, i: number) {
    if (m === mode && topic === i) {
      speak(prompt)
      return
    }
    setMode(m)
    setTopic(i)
    setPick(-1)
    setFailed([])
    setWriting('')
    if (m === 'mission') {
      // 出他答過最少次的詞，一樣少就隨機挑
      const tries = THEMES[i].choices.map((c) => progress.factory?.[wordOf(THEMES[i], c.char)]?.attempts ?? 0)
      const fewest = tries.flatMap((n, j) => (n === Math.min(...tries) ? [j] : []))
      setGoal(pickOne(fewest))
    }
  }

  /** 演第 i 個選項。replay 是點短片再看一次，不記紀錄 */
  function play(i: number, replay = false) {
    const choice = wordAt(i)
    const right = i === goal
    if (!replay) {
      // 任務的第一下才算詞義首答，答錯之後再選記成 retry
      if (mission && !failed.length) record({ kind: 'factory', mode: 'mission', char: choice, target: wordAt(goal) })
      else record({ kind: 'factory', mode: mission ? 'retry' : mode, char: choice })
      if (mission && !right) setFailed((prev) => [...prev, i])
    }
    setPick(i)
    setTake((n) => n + 1)
    sfx[theme.choices[i].sound]()
    if (mission && right) sfx.cheer()
    speak(theme.choices[i].line, ...(mission ? (right ? [V.win] : [V.try, prompt]) : []))
  }

  if (classic) {
    return <Puzzle library={library} hues={ctx.hues} progress={progress} want={ctx.want} onPick={ctx.open}
      onBack={ctx.want ? back : () => setClassic(false)} onSolve={(word, char, ok) => record({ kind: 'puzzle', word, char, ok })} />
  }

  if (writing) {
    return (
      <div className="wf">
        <SubBar title={`🪄 寫「${writing}」`} backLabel="← 換字" onBack={() => { setWriting(''); speak(prompt) }} />
        <div className="wf-pad">
          <Strokes char={writing} radical onUnavailable={() => { setWriting(''); speak(prompt) }}
            onTraced={(strokes, blind) => {
              // 選項的字不一定都在字庫裡，在的才記描字
              if (library.some((e) => e.char === writing)) record({ kind: 'trace', char: writing, strokes, blind })
              setWriting('')
              play(theme.choices.findIndex((c) => c.char === writing))
            }} />
        </div>
      </div>
    )
  }

  return (
    <div className="wf">
      <SubBar title="🏭 造詞工廠" stat={`⭐ ${factoryFound(progress)}/${FACTORY_WORDS.length}`} onBack={back} />
      <div className="wf-nav">
        {MODES.map(([id, label]) => <button key={id} data-mode={id} aria-pressed={mode === id} onClick={() => reset(id, topic)}>{label}</button>)}
        <button className="wf-classic" onClick={() => setClassic(true)}>🧩 拼圖</button>
      </div>
      <main className="wf-main">
        <div className="wf-screen">
          <div className="wf-topics">
            {THEMES.map((th, i) => (
              <button key={th.base} aria-pressed={i === topic} aria-label={th.title} onClick={() => reset(mode, i)}>
                {th.icon} {th.base}<small>{th.choices.map((c) => (seen(wordOf(th, c.char)) ? '★' : '☆')).join('')}</small>
              </button>
            ))}
          </div>
          <button className="wf-movie" data-word={word} aria-label={word ? '再看一次' + word : '再聽一次'} onClick={() => (pick < 0 ? speak(prompt) : play(pick, true))}>
            <Film key={topic + '-' + take + '-' + mode} theme={theme} word={word} />
            {word && <b>↻ {word}</b>}
          </button>
          <button className="wf-line" onClick={() => speak(prompt)}>{mission && word ? (won ? '✅ ' : '↻ ') : '🔊 '}{prompt}</button>
        </div>
        <div className="wf-controls">
          <div className="wf-word" aria-label={word || theme.title}>
            {/* 還沒選就顯示「火？」「？球」：問號在選的字要放的位置 */}
            {(word || wordOf(theme, '？')).split('').map((c, i) => <b key={i} className={c !== theme.base ? 'wf-fill' : ''}>{c}</b>)}
            {word && quest && <button className="wf-next" aria-label="去冒險" onClick={() => ctx.go('adventure', questWant('factory', quest))}>🚀</button>}
          </div>
          <div className="wf-options">
            {theme.choices.map((c, i) => (
              <button key={c.char} data-char={c.char} aria-label={c.char} disabled={won || failed.includes(i)} aria-pressed={pick === i} onClick={() => {
                if (mode === 'pen') {
                  setWriting(c.char)
                  speak(V.write, c.char)
                } else play(i)
              }}>
                {/* 任務模式不給圖示：圖示等於答案 */}
                <small>{mission ? '' : c.icon}</small>{c.char}<i>{seen(wordAt(i)) ? '★' : ''}</i>
              </button>
            ))}
          </div>
          <button className="wf-next" onClick={() => reset(mode, (topic + 1) % THEMES.length)}>
            {won ? '🎉 下一個任務' : mission ? '換任務' : mode === 'pen' ? '換一組字' : '下一場'} →
          </button>
        </div>
      </main>
    </div>
  )
}
