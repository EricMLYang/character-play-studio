import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { BEATS, ROUND_MS, type Beat, type Card, type Fighter } from '../../../shared/battle.mjs'
import { TopBar } from './Battle'
import { ROSTER } from './roster'
import Stage, { type Verdict } from './Stage'

/**
 * 對戰的試播頁：/anim?battle=<我方>:<對手>（掛在動畫試播頁 AnimLab 底下，孩子端與 iPad 版都不打包）。
 * 給 npm run anim:shot -- --battle 逐格截圖用：畫的是真正的 Stage 和真正的 CSS，不出聲、不記紀錄。
 *   &strike=1   對手出招（他答錯了，特效整層鏡像）
 *   &t=<秒>     打開就定格在那一秒
 *
 * 定格（window.__battleSeek(秒)）：跟孩子端一樣，從 ready 開始一格一格把節拍換上去，記下每一段 CSS 動畫是在哪一格出現的；
 * 換到這一秒該在的那一格以後，把每一段動畫停在「從它出現算起過了多久」。所以延遲、長度、哪一格才掛上去的元素都跟真的一樣。
 * 過了 ROUND_MS 是演完的樣子（題目不換，像看完重播）。
 */
export default function Lab() {
  const qs = new URLSearchParams(location.search)
  const [meId, foeId] = (qs.get('battle') ?? '').split(':')
  const me = ROSTER.find((f) => f.id === meId)
  const foe = ROSTER.find((f) => f.id === foeId)
  if (!me || !foe || me === foe) return <div className="boot">要兩位不同的角色：?battle=frostlion:skyshot（有：{ROSTER.map((f) => f.id).join('、')}）</div>
  const winner = qs.get('strike') === '1' ? 1 : 0
  // 題目用我方家族的第一題，正確答案排在中間；對手出招就是他選了第一個干擾字
  const q = me.questions[0]
  const card: Card = { ...q, rank: 0, cards: [q.decoys[0], q.char, q.decoys[1]] }
  const verdict: Verdict = { card, pick: winner ? q.decoys[0] : q.char, winner }
  return <Frozen me={me} foe={foe} verdict={verdict} start={Number(qs.get('t')) || 0} />
}

function Frozen({ me, foe, verdict, start }: { me: Fighter; foe: Fighter; verdict: Verdict; start: number }) {
  const [beat, setBeat] = useState<Beat | null>(null)
  /** 換一次就整個舞台重掛，動畫從頭算 */
  const [take, setTake] = useState(0)

  useEffect(() => {
    const w = window as unknown as { __battleSeek?: (sec: number) => number }
    w.__battleSeek = (sec) => {
      const t = sec * 1000
      const born = new Map<Animation, number>()
      const note = (ms: number) => { for (const a of document.getAnimations()) if (!born.has(a)) born.set(a, ms) }
      flushSync(() => { setTake((n) => n + 1); setBeat(null) })
      note(0)
      if (t < ROUND_MS) {
        for (const [b, ms] of Object.entries(BEATS) as [Beat, number][]) {
          if (ms > t) break
          flushSync(() => setBeat(b))
          note(ms)
        }
      }
      for (const [a, from] of born) {
        a.pause()
        a.currentTime = t - from
      }
      return ROUND_MS / 1000
    }
    // 第一次定格等這一輪畫完再做（flushSync 不能在畫面還在畫的時候叫）
    queueMicrotask(() => w.__battleSeek?.(start))
    return () => { delete w.__battleSeek }
  }, [])

  const noop = () => {}
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <section className="duel" data-ready="1">
        <TopBar dueling onBack={noop} onListen={noop} />
        <Stage key={take} me={me} foe={foe} card={verdict.card} last={verdict} beat={beat}
          score={verdict.winner ? [0, 1] : [1, 0]} onReplay={noop} onHint={noop} onListen={noop} onAnswer={noop} />
      </section>
    </div>
  )
}
