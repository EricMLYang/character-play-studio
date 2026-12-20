import { useEffect, useRef, useState } from 'react'
import { BATTLE as L, deckFor, duelResult, type Beat, type Card } from '../../../shared/battle.mjs'
import { sayAll, stopSpeech } from '../../lib/audio'
import { clink } from '../../lib/sfx'
import type { GameContext } from '../games'
import Picker, { type Pair } from './Picker'
import Stage, { type Verdict } from './Stage'
import { preload } from './roster'
import { playMove } from './timeline'

/**
 * 英雄對戰：一個字決勝負（規則與資料在 shared/battle.mjs，玩法在 README 的「⚔️ 英雄對戰」）。
 *
 *   選角色   Picker.tsx：挑自己的英雄和電腦對手
 *   對戰     Stage.tsx：聽詞，從三張字卡補上空格的字。一題就是一場：答對我方出招、答錯對手出招，
 *            照節拍演完（timeline.ts）就接下一題。同一對一直打下去，比分只算這一對這一次
 *   重播     點舞台上的上一場結果再演一次，題目和字卡順序不變，也不再記紀錄
 *
 * 這個檔只管流程與狀態；名單在 roster.ts，特效在 fx/。
 * 紀錄：每選一次字記一筆 battle（duelResult），重播不記。
 */
export default function Battle({ progress, library, record, back }: GameContext) {
  const [pair, setPair] = useState<Pair>([null, null])
  const [me, foe] = pair
  /** 這一批還沒出的題目，第一題就是現在這題；空的時候在選角色 */
  const [deck, setDeck] = useState<Card[]>([])
  /** 上一場的結果：重播用，出招中也顯示這一題 */
  const [last, setLast] = useState<Verdict>()
  /** 正在演的那一格；null 是沒在出招 */
  const [beat, setBeat] = useState<Beat | null>(null)
  /** 這一對這一次的比分：[我方, 對手] */
  const [score, setScore] = useState<[number, number]>([0, 0])
  const cancel = useRef<() => void>(stopSpeech)
  const timers = useRef<number[]>([])
  /** 出招中：不能再選字、不能重播 */
  const locked = useRef(false)

  /** 唸幾句，新的打斷舊的 */
  function speak(...lines: string[]) {
    cancel.current()
    cancel.current = sayAll(lines, 0.75, 80)
  }
  function later(ms: number, fn: () => void) {
    timers.current.push(window.setTimeout(fn, ms))
  }
  /** 停掉排好的節拍和聲音 */
  function clear() {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []
    cancel.current()
    locked.current = false
  }

  useEffect(() => {
    speak(L.choose)
    return clear
  }, [])
  // 只預載這一對的出招姿勢，第一場也能在放箭的瞬間換圖
  useEffect(() => {
    for (const f of pair) if (f) preload(f)
  }, [me, foe])

  /** 這一對的題目，每次重新排、重新洗 */
  function cards() {
    return deckFor(me!, new Set(library.map((c) => c.char)), progress.watched, progress.battle?.words)
  }

  function start() {
    if (!me || !foe) return
    const fresh = cards()
    if (!fresh.length) { speak(L.short); return }
    clear()
    setDeck(fresh)
    setScore([0, 0])
    clink()
    speak(fresh[0].word, fresh[0].sentence)
  }

  /** 回去選角色 */
  function change() {
    clear()
    setDeck([])
    setBeat(null)
    setLast(undefined)
    setPair([null, null])
    speak(L.choose)
  }

  const q = deck[0]

  /** 演一場。replay：重播上一場，不換題 */
  function perform(v: Verdict, replay = false) {
    if (locked.current) return
    locked.current = true
    const hero = pair[v.winner]!
    // 我方出招唸招式名；對手出招就再唸一次這個詞，他聽到正確的答案
    speak(v.winner === 0 ? hero.move : v.card.word)
    playMove(hero, later, setBeat, () => {
      // 同一對直接接下一題。看重播時保留目前的題目和選項順序
      let next = deck
      if (!replay) {
        next = deck.slice(1)
        if (!next.length) {
          // 這一批出完了：重排一批，剛剛那題不要馬上又是第一題
          next = cards()
          if (next.length > 1 && next[0].word === v.card.word) next.push(next.shift()!)
        }
        setDeck(next)
      }
      setBeat(null)
      locked.current = false
      speak(next[0].word, next[0].sentence)
    })
  }

  function answer(c: string) {
    if (!q || !me || !foe || locked.current) return
    const event = duelResult(me.id, foe.id, q, c)
    if (!event) return
    const v: Verdict = { card: q, pick: c, winner: event.result === 'won' ? 0 : 1 }
    setScore(([mine, theirs]) => [mine + Number(!v.winner), theirs + v.winner])
    setLast(v)
    perform(v)
    record(event)
  }

  /** 畫面上的這一題：出招中是剛剛那一題，其他時候是現在要答的 */
  const shown = beat && last ? last.card : q
  function listen() {
    if (shown) speak(shown.word, shown.sentence)
    else speak(L.choose)
  }

  return (
    <section className="duel">
      <TopBar dueling={!!q} onBack={q ? change : back} onListen={listen} />
      {!q
        ? <Picker pair={pair} onPair={setPair} speak={speak} onStart={start} />
        : me && foe && <Stage me={me} foe={foe} card={shown} last={last} beat={beat} score={score}
          onReplay={(v) => perform(v, true)} onHint={() => speak(L.hint, q.word)} onListen={listen} onAnswer={answer} />}
    </section>
  )
}

/** 最上面一排：返回（對戰中是換英雄）、標題、重聽。試播頁（Lab.tsx）也用它，舞台才跟孩子端一樣高 */
export function TopBar({ dueling, onBack, onListen }: { dueling: boolean; onBack: () => void; onListen: () => void }) {
  return (
    <header className="duel-top">
      <button onClick={onBack}>‹ {dueling ? L.change : L.home}</button>
      <h2>⚔️ {L.title}</h2>
      <button aria-label={dueling ? L.review : L.choose} onClick={onListen}>🔊</button>
    </header>
  )
}
