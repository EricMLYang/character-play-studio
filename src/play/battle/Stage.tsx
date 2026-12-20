import { BATTLE as L, poseAt, type Beat, type Card, type Fighter } from '../../../shared/battle.mjs'
import Arena from './Arena'
import { Effect } from './fx'
import { art } from './roster'
import { BEAT_VARS } from './timeline'

/** 一場的結果：哪一題、他選了哪個字、誰出招（0 我方、1 對手） */
export type Verdict = { card: Card; pick: string; winner: 0 | 1 }

/**
 * 對戰畫面：上面是舞台（兩位角色、比分、特效、上一場的結果），下面是題目區（聽詞、三張字卡）。
 * 出招中（beat 不是 null）：題目區顯示剛剛那一題的對錯、字卡鎖住，舞台上的按鈕顯示招式名稱。
 * 演完：舞台上的按鈕變成「↻ 上一場」，點了重播。舞台掛著 BEAT_VARS，CSS 的動畫延遲從這裡讀。
 */
export default function Stage({ me, foe, card, last, beat, score, onReplay, onHint, onListen, onAnswer }: {
  me: Fighter
  foe: Fighter
  /** 畫面上的這一題：出招中是剛剛那一題，其他時候是現在要答的 */
  card: Card
  /** 上一場（還沒打過是 undefined） */
  last?: Verdict
  /** 正在演的那一格；null 是沒在出招 */
  beat: Beat | null
  /** 這一對這一次的比分：[我方, 對手] */
  score: number[]
  onReplay: (v: Verdict) => void
  onHint: () => void
  onListen: () => void
  onAnswer: (char: string) => void
}) {
  const winning = last && [me, foe][last.winner]
  return <>
    <div className="duel-field" style={BEAT_VARS}>
      <Arena />
      <Hero f={me} side={0} winner={last?.winner} beat={beat} />
      <Hero f={foe} side={1} winner={last?.winner} beat={beat} />
      <div className="duel-score">{score[0]} ∶ {score[1]}</div>
      {last && winning && beat && <Effect hero={winning} reverse={!!last.winner} />}
      {last && winning
        ? <button className="duel-verdict" disabled={!!beat} onClick={() => onReplay(last)} aria-label={L.replay}>
          {beat ? winning.move : <>{'↻ '}{last.card.word} · {last.winner ? L.lose : L.win}</>}
        </button>
        : <button className="duel-verdict" onClick={onHint}>{L.hint}</button>}
    </div>
    <div className="duel-console">
      <div className="duel-prompt">
        {beat && last
          ? <strong aria-live="polite">{last.winner ? L.lose : L.win} <mark>{card.word}</mark></strong>
          : <button className="duel-word" onClick={onListen} aria-label={L.review}>🔊 {[...card.word].map((c, i) => i === card.blank ? <b key={i}>?</b> : c)}</button>}
      </div>
      <div className="duel-cards">
        {card.cards.map((c) => (
          <button disabled={!!beat} key={c} onClick={() => onAnswer(c)}
            className={!beat ? '' : c === card.char ? 'right' : c === last?.pick ? 'miss' : 'dim'}>{c}</button>
        ))}
      </div>
    </div>
  </>
}

/** 舞台上的一邊。出招時，出招的一邊是 striker（衝出去），另一邊是 receiver（被打退） */
function Hero({ f, side, winner, beat }: { f: Fighter; side: 0 | 1; winner?: number; beat: Beat | null }) {
  const wins = winner === side
  return (
    <div className={`duel-side side${side} ${beat ? (wins ? 'striker' : 'receiver') : ''}`}>
      <div className="duel-status">{wins ? '🏆 ' : ''}{f.name}<small>{f.icon} {f.move}</small></div>
      <div className="duel-base" />
      <div className="duel-actor"><img src={art(f, poseAt(f, wins, beat))} alt={f.name} /></div>
    </div>
  )
}
