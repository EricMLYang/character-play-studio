import { useEffect, useRef, useState } from 'react'
import type { CharEntry, Progress } from '../types'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'
import { QUEST_VOICE, questById } from '../../shared/adventures.mjs'
import { SHELF_VOICE } from '../../shared/story-extras.mjs'
import { readItem } from '../lib/deviceStore'
import { preloadVoice, sayAll } from '../lib/audio'
import { audioContext, cheer, tap } from '../lib/sfx'
import Scene from './adventure/Scene'
import Buddy from './Buddy'
import { Handwriting } from './Glyphs'
import { coverSrc } from './Story'
import { GUIDE_BOOKS, type Guide } from './guide'
import { SHELF_KEY, bookmark, type ShelfState } from './storyShelf'
import type { StopGo } from './today'
import { Confetti, emojiArt } from './ui'

/** 今天認識的字最多排幾個 */
const TODAY_MAX = 6

/** 這次打開已經慶祝過哪一本 */
let cheered = ''

/**
 * 新來的孩子的首頁：一張圖、一顆橘色大按鈕，就是下一步（規則在 guide.ts）。
 * 上面那條小路讓他（和旁邊的大人）看得到今天還有幾步；讀完第一本以後，最下面排著他讀過的書和打開的玩具。
 */
export default function GuideBoard({ guide, library, progress, quiet, toys, onGo, onMore, onToy, onOpenAll }: {
  guide: Guide
  library: CharEntry[]
  progress: Progress
  /** 有東西蓋在上面（字卡、家長面板）：先不要講話 */
  quiet: boolean
  toys: { id: string; icon: string; title: string; fresh: boolean }[]
  onGo: (go: StopGo) => void
  /** 今天走完了還想再來一本 */
  onMore: () => void
  onToy: (id: string) => void
  /** 五本都讀完了：打開整座樂園 */
  onOpenAll: () => void
}) {
  const { step, book, chars, rescue, scene, books } = guide
  /** 這本書上次讀到一半（故事屋的書籤，存在這台裝置） */
  const [half, setHalf] = useState(false)
  useEffect(() => {
    let live = true
    void readItem<ShelfState>(SHELF_KEY).then((s) => { if (live) setHalf(Boolean(s?.marks && bookmark(book, s))) }).catch(() => {})
    return () => { live = false }
  }, [book.story.id])
  const over = step === 'rest' || step === 'grad'
  /** 今天這本讀完剛打開、他還沒玩過的那個玩具 */
  const newToy = step === 'rest' && toys.at(-1)?.fresh ? toys.at(-1) : undefined
  const line = step === 'rescue' ? (scene ? QUEST_VOICE.resume : FIXED_LINES.guideRescue)
    : step === 'learn' ? FIXED_LINES.guideLearn
    : step === 'read' ? (half ? SHELF_VOICE.resume : FIXED_LINES.guideRead)
    : step === 'rest' ? FIXED_LINES.guideRest : FIXED_LINES.guideGrad
  const stop = useRef<() => void>(() => {})
  const speak = (...lines: string[]) => { stop.current(); stop.current = sayAll(lines, 0.85) }
  const replay = () => speak(line, ...(newToy ? [FIXED_LINES.guideToy] : []))
  useEffect(() => {
    if (quiet) return
    preloadVoice([line, FIXED_LINES.guideTap, FIXED_LINES.guideToy, FIXED_LINES.guideNext, FIXED_LINES.guideTrace, FIXED_LINES.guideStroke])
    const first = window.setTimeout(replay, 500)
    // 剛打開、還沒有人碰過畫面的時候不准出聲（iPad 也是）：第一下不管點在哪裡，先把那句補唸出來
    const locked = audioContext()?.state === 'suspended'
    if (locked) window.addEventListener('pointerdown', replay, { once: true })
    return () => { clearTimeout(first); window.removeEventListener('pointerdown', replay); stop.current() }
  }, [line, quiet])
  // 同一本書只慶祝一次：玩完玩具回來又撒一次彩帶，就不像慶祝了
  const [party] = useState(over && cheered !== book.story.id)
  useEffect(() => { if (party) { cheered = book.story.id; cheer() } }, [party])

  const known = chars.filter((c) => c.done).length
  const stops = [
    ...(rescue ? [{ id: 'rescue', icon: '🧊', title: '救小豬', done: step !== 'rescue' }] : []),
    { id: 'learn', icon: '🔤', title: `認字 ${known}/${chars.length}`, done: known === chars.length },
    { id: 'read', icon: '📖', title: '讀故事', done: over },
  ]
  const art = (char: string) => {
    const emoji = library.find((c) => c.char === char)?.emoji
    const src = emoji && emojiArt(emoji)
    return src ? <img src={src} alt="" draggable={false} /> : <span aria-hidden>{emoji}</span>
  }
  const leave = (act: () => void) => { tap(); stop.current(); act() }
  const go = () => leave(() => onGo(guide.go))
  const read = (id: string) => leave(() => onGo({ kind: 'game', id: 'story', want: id }))
  const next = chars.find((c) => !c.done)?.char
  const today = guide.today.slice(0, TODAY_MAX)

  return (
    <section className={`guide step-${step}`} aria-label="下一步">
      {party && <Confetti />}
      {step !== 'grad' && (
        <ol className="guide-road" aria-label="今天的進度">
          {stops.map((s) => (
            <li key={s.id} className={(s.done ? 'done' : '') + (s.id === step ? ' now' : '')}>
              <span aria-hidden>{s.done ? '✅' : s.icon}</span><b>{s.title}</b>
            </li>
          ))}
        </ol>
      )}

      {step === 'rescue' && (
        <button className="guide-scene" onClick={go} aria-label="去救小豬">
          <Scene q={questById('frost')!} stage={scene?.stage ?? 0} branch={scene?.branch ?? -1} preview />
        </button>
      )}
      {step === 'learn' && (
        // 手機上一排放三個；剛好四個字的時候排成兩個兩個，不要第四個自己落單
        <div className="guide-art guide-chars" style={{ ['--n' as any]: chars.length, ['--cols' as any]: chars.length === 4 ? 2 : 3 }}>
          {chars.map((c) => (
            <button key={c.char} className={(c.done ? 'done' : '') + (c.char === next ? ' now' : '')}
              aria-label={c.done ? `再看一次「${c.char}」` : `認識「${c.char}」`} onClick={() => leave(() => onGo({ kind: 'char', char: c.char }))}>
              {art(c.char)}<b>{c.char}</b>{c.done && <i aria-hidden>✓</i>}
            </button>
          ))}
        </div>
      )}
      {step === 'read' && (
        <button className="guide-art guide-book" onClick={go} aria-label={`讀「${book.story.title}」`}>
          <img src={coverSrc(book.story)} alt="" draggable={false} /><b>{book.story.title}</b>
        </button>
      )}
      {step === 'rest' && (
        <div className="guide-art guide-day">
          <span className="guide-book"><img src={coverSrc(book.story)} alt="" draggable={false} /><b>{book.story.title}</b></span>
          {today.length > 0 && (
            <div className="guide-today">
              <b>今天認識了</b>
              <div>
                {today.map((c, i) => (
                  <span key={c} style={{ ['--i' as any]: i }}>
                    {progress.town?.[c] ? <Handwriting strokes={progress.town[c].strokes} char={c} /> : c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {step === 'grad' && (
        <div className="guide-art guide-covers">
          {books.map((b, i) => <span key={b.story.id} style={{ ['--i' as any]: i }}><img src={coverSrc(b.story)} alt="" draggable={false} /><b>{b.story.title}</b></span>)}
        </div>
      )}

      <div className="guide-line">
        <Buddy className="guide-buddy" hero="yang" pose={over ? 'happy' : 'point'} greet />
        <button onClick={replay} aria-label="再聽一次"><b>{line}</b><span aria-hidden>🔊</span></button>
      </div>

      {step === 'rest' ? (
        <div className="guide-again">
          <button onClick={() => read(book.story.id)}>🔁 再讀一次</button>
          <button onClick={() => leave(onMore)}>➕ 再學一本</button>
        </div>
      ) : (
        <button className="guide-go" data-nudge={FIXED_LINES.guideTap} onClick={step === 'grad' ? () => leave(onOpenAll) : go}>
          {step === 'rescue' ? (scene ? '接著玩' : '去救小豬') : step === 'learn' ? '認識新字' : step === 'read' ? (half ? '接著讀' : '讀故事') : '打開樂園'} →
        </button>
      )}

      {books.length > 0 && step !== 'grad' && (
        <div className="guide-mine">
          <div className="guide-shelf" role="group" aria-label={`讀過 ${books.length} 本，讀完 ${GUIDE_BOOKS} 本就全部打開`}>
            {books.map((b) => (
              <button key={b.story.id} onClick={() => read(b.story.id)} aria-label={`再讀「${b.story.title}」`}>
                <img src={coverSrc(b.story)} alt="" draggable={false} />
              </button>
            ))}
            {Array.from({ length: Math.max(0, GUIDE_BOOKS - books.length) }, (_, i) => <span key={i} aria-hidden>📕</span>)}
          </div>
          {toys.length > 0 && (
            <nav className="guide-toys" aria-label="已經打開的玩具">
              {toys.map((t) => (
                <button key={t.id} className={t === newToy ? 'fresh' : ''} onClick={() => leave(() => onToy(t.id))} aria-label={`玩${t.title}${t.fresh ? '（新的）' : ''}`}>
                  <span aria-hidden>{t.icon}</span><b>{t.title}</b>{t.fresh && <i aria-hidden>🆕</i>}
                </button>
              ))}
            </nav>
          )}
        </div>
      )}
    </section>
  )
}
