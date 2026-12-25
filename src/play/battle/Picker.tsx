import { useState } from 'react'
import { BATTLE as L, type Fighter } from '../../../shared/battle.mjs'
import { boing, tap } from '../../lib/sfx'
import Arena from './Arena'
import { ROSTER, art } from './roster'
import { withName } from '../../lib/playerName'

/** 我方、對手；還沒選的是 null */
export type Pair = [Fighter | null, Fighter | null]

/**
 * 選角色：上面兩格（我方、對手）中間 VS，下面是整個名單，最底下隨機配對和開始。
 * 點名單的角色放進現在亮著的那一格，放好自動換另一格；點到另一格已經選的角色就兩邊對調。
 * 點上面的格子換那一格重選，點 VS 交換兩邊。他讀不到字，名字和招式都唸出來。
 */
export default function Picker({ pair, onPair, speak, onStart }: {
  pair: Pair
  onPair: (pair: Pair) => void
  speak: (...lines: string[]) => void
  onStart: () => void
}) {
  /** 現在亮著、等著放人的那一格：0 我方、1 對手 */
  const [slot, setSlot] = useState(0)
  const [me, foe] = pair

  function choose(f: Fighter) {
    tap()
    const next: Pair = [...pair]
    if (pair[1 - slot] === f) next[1 - slot] = pair[slot]
    next[slot] = f
    onPair(next)
    setSlot(1 - slot)
    speak(f.name, f.move, ...(!next[1] ? [L.rival] : []))
  }

  function shuffle() {
    const a = Math.floor(Math.random() * ROSTER.length)
    // 第二位從其他人裡挑，不會抽到同一位
    const b = (a + 1 + Math.floor(Math.random() * (ROSTER.length - 1))) % ROSTER.length
    onPair([ROSTER[a], ROSTER[b]])
    setSlot(0)
    speak(ROSTER[a].name, ROSTER[b].name)
    boing()
  }

  return (
    <div className="duel-pick">
      <div className="duel-pair">
        <Arena />
        {pair.map((f, i) => (
          <button className={'duel-slot side' + i} key={i} aria-pressed={slot === i}
            onClick={() => { setSlot(i); speak(f?.name ?? (i ? L.rival : L.choose)) }}>
            <small>{i ? L.foe : L.you}</small>
            {f ? <><img src={art(f, f.base)} alt="" /><strong>{withName(f.name)}</strong><span>{f.icon} {f.move}</span></> : <b>?</b>}
          </button>
        ))}
        <button aria-label={L.swap} className="duel-vs" disabled={!me || !foe} onClick={() => { onPair([foe, me]); boing() }}>
          VS{me && foe && <small>⇄</small>}
        </button>
      </div>
      <div className="duel-roster">
        {ROSTER.map((f) => (
          <button key={f.id} aria-pressed={pair.includes(f)} className={'side' + pair.indexOf(f)} onClick={() => choose(f)}>
            <img src={art(f, f.base)} alt="" loading="lazy" /><strong>{withName(f.name)}</strong>
            {pair.includes(f) && <small>{pair[0] === f ? L.you : L.foe}</small>}
          </button>
        ))}
      </div>
      <footer className="duel-actions">
        <button onClick={shuffle}>🎲 {L.shuffle}</button>
        <button className="primary" disabled={!me || !foe} onClick={onStart}>{!me ? L.pickMe : !foe ? L.rival : L.go} {me && foe ? '▶' : ''}</button>
      </footer>
    </div>
  )
}
