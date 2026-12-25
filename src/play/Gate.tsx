import { useEffect, useRef, useState } from 'react'
import type { CharEntry, StoryAnswer } from '../types'
import { sayAll, say, stopSpeech, lasts, preloadVoice } from '../lib/audio'
import { boing, cheer, magic } from '../lib/sfx'
import { LINES } from '../../shared/voice-lines.mjs'
import { withName } from '../lib/playerName'
import { BLANK, STORY_FIXED } from '../../shared/stories.mjs'
import { nextQueue, type GateQuestion } from './gateRules'
import { Confetti, SubBar, emojiArt } from './ui'

const RATE = 0.85

/** 這一題要唸的話。看字選圖不能把字唸出來，那就變成送答案了。 */
const spoken = (q: GateQuestion) =>
  q.ask === 'picture' ? [STORY_FIXED.gatePicture]
  : q.ask === 'fill' ? [STORY_FIXED.gateFill, q.line!.say]
  : [q.after ? STORY_FIXED.storyReview : STORY_FIXED.storyListen, q.target]

/**
 * 故事屋的「過三關」：過了才能看下一本。規則、題目怎麼挑在 gateRules.ts。
 *
 * 答對開一把鎖；答錯先告訴他點到的是什麼、答案是哪一張（要他自己按一次），那題排到最後再考。
 * 只有每題的第一下記成績（onAnswer），重考的不記，才看得出他本來會不會。
 */
export default function Gate({ questions, library, onAnswer, onPass, onSkip, onBack }: {
  questions: GateQuestion[]
  library: CharEntry[]
  onAnswer: (answer: Omit<StoryAnswer, 'at'>) => void
  onPass: () => void
  /** 家長長按放行（太晚了、他累了） */
  onSkip: () => void
  onBack: () => void
}) {
  const [queue, setQueue] = useState(questions)
  /** 換題就加一：同一題馬上重考時，畫面也要重新開始 */
  const [round, setRound] = useState(0)
  const [ready, setReady] = useState(false)
  const [wrong, setWrong] = useState('')
  const [right, setRight] = useState(false)
  const recorded = useRef(new Set<string>())
  const cancel = useRef<() => void>(() => {})
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const quiet = () => { cancel.current(); timers.current.forEach(clearTimeout); timers.current = [] }

  const question = queue[0] as GateQuestion | undefined
  const passed = !question
  const entryOf = (char: string) => library.find((c) => c.char === char)

  useEffect(() => {
    preloadVoice([STORY_FIXED.gateAgain, STORY_FIXED.gateHere, STORY_FIXED.gatePass,
      ...questions.flatMap((q) => [...spoken(q), q.target, ...q.cards.map(LINES.feedNotThis)])])
    return () => { quiet(); stopSpeech() }
  }, [])

  // 出題：唸完才能按，不然還沒聽到字就先點了
  useEffect(() => {
    if (!question) {
      cheer()
      say(STORY_FIXED.gatePass, RATE)
      later(onPass, lasts(STORY_FIXED.gatePass) + 500)
      return
    }
    setReady(false)
    setWrong('')
    setRight(false)
    const lead = round === 0 ? [STORY_FIXED.gateHello] : recorded.current.has(question.target) ? [STORY_FIXED.gateAgain] : []
    const lines = [...lead, ...spoken(question)]
    cancel.current = sayAll(lines, RATE, 200)
    later(() => setReady(true), lines.reduce((ms, line) => ms + lasts(line) + 200, 0))
    return quiet
  }, [round])

  const again = () => { quiet(); cancel.current = sayAll(spoken(question!), RATE, 200) }

  const pick = (char: string) => {
    if (!question || !ready || right) return
    const { target, cards, story, ask, after, origin } = question
    if (!recorded.current.has(target)) {
      recorded.current.add(target)
      onAnswer({ story, char: target, picked: char, cards, ask, ...(after && { after, origin }) })
    }
    quiet()
    if (char !== target) {
      boing()
      setWrong(char)
      cancel.current = sayAll([LINES.feedNotThis(char), STORY_FIXED.gateHere, target], RATE, 200)
      return
    }
    // 答錯之後按到答案不算過關，只是帶他看一次；這題排到最後再考
    const ok = !wrong
    setRight(true)
    if (ok) magic()
    cancel.current = sayAll([target], RATE)
    later(() => {
      setQueue((q) => nextQueue(q, ok))
      setRound((n) => n + 1)
    }, lasts(target) + 700)
  }

  const cleared = questions.length - new Set(queue.map((q) => q.target)).size + Number(right && !wrong)

  return (
    <div className="story gate">
      <SubBar title="🗝️ 過三關" onBack={onBack} />
      <div className="story-done gate-body">
        <div className="gate-locks" role="img" aria-label={`過了 ${cleared} 關，共 ${questions.length} 關`}>
          {questions.map((q, i) => <span key={q.target} className={i < cleared ? 'open' : ''}>{i < cleared ? '⭐' : '🔒'}</span>)}
        </div>
        {passed ? <><Confetti /><b className="story-done-title">🎉 過關了！</b></> : (
          <div className="gate-question" key={round}>
            {question.ask === 'picture' && <b className="gate-char">{question.target}</b>}
            {question.ask === 'listen' && <span className="gate-ear" aria-hidden>👂</span>}
            {question.ask === 'fill' && (
              <p className="story-line gate-line">
                {[...withName(question.line!.shown)].map((c, i) => c === BLANK && !right
                  ? <span key={i} className="story-blank" aria-label="空格" />
                  : <span key={i} className="story-char">{c === BLANK ? question.target : c}</span>)}
              </p>
            )}
            <div className="story-options">
              {question.cards.map((char, i) => {
                const answer = char === question.target
                return (
                  <button key={char} style={{ ['--i' as any]: i }} aria-label={question.ask === 'picture' ? `第 ${i + 1} 張圖` : char}
                    className={'story-option' + (right && answer ? ' mine' : wrong && answer ? ' here' : wrong ? ' used' : '')}
                    disabled={!ready || right || (Boolean(wrong) && !answer)} onClick={() => pick(char)}>
                    {question.ask === 'picture' ? <Picture emoji={entryOf(char)?.emoji} /> : <b>{char}</b>}
                  </button>
                )
              })}
            </div>
            <button className="story-btn" disabled={!ready || right} onClick={again}>🔊 再聽一次</button>
          </div>
        )}
        {!passed && <ParentPass onSkip={() => { quiet(); stopSpeech(); onSkip() }} />}
      </div>
    </div>
  )
}

function Picture({ emoji = '' }: { emoji?: string }) {
  const art = emojiArt(emoji)
  return art ? <img className="gate-picture" src={art} alt="" draggable={false} /> : <span className="gate-picture">{emoji}</span>
}

/** 家長放行：跟首頁的家長鍵一樣要長按，孩子點一下沒有反應。 */
function ParentPass({ onSkip }: { onSkip: () => void }) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number>()
  const stop = () => { clearTimeout(timer.current); setHolding(false) }
  useEffect(() => stop, [])
  return (
    <button className={'gate-parent' + (holding ? ' holding' : '')} aria-label="家長長按兩秒，這次先放行"
      onPointerDown={() => { setHolding(true); timer.current = window.setTimeout(onSkip, 2000) }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>👪 長按放行</button>
  )
}
