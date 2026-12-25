import { BATTLE as L, BEATS, poseAt, type Beat, type Card, type Fighter } from '../../../shared/battle.mjs'
import Arena from './Arena'
import { Effect } from './fx'
import { Cheer } from './fx/parts'
import { art } from './roster'
import { BEAT_VARS } from './timeline'
import { withName } from '../../lib/playerName'

/** 一場的結果：哪一題、他選了哪個字、誰出招（0 我方、1 對手） */
export type Verdict = { card: Card; pick: string; winner: 0 | 1 }

/**
 * 對戰畫面：上面是舞台（兩位角色、比分、特效、上一場的結果），下面是題目區（聽詞、三張字卡）。
 * 出招中（beat 不是 null）：舞台掛上 acting 和出招那一家的 school-<家族>（光色），震動、聚光、歡呼都掛在這上面；
 * 題目區把整個詞放大，空格先留著他剛剛看的「?」框，蓄力那一格答案落進框裡亮起來（答對答錯都一樣，他看到正確的字），
 * 字卡鎖住，舞台上的按鈕顯示招式名稱。
 * 演完：舞台上的按鈕變成「↻ 上一場」，點了重播。舞台和題目區都掛著 BEAT_VARS，CSS 的動畫時間從這裡讀。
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
  score: [number, number]
  onReplay: (v: Verdict) => void
  onHint: () => void
  onListen: () => void
  onAnswer: (char: string) => void
}) {
  const winning = last && [me, foe][last.winner]
  const acting = beat && last && winning
  // 比分在收尾那一格才加上這一分（數字跳一下）。重播也照演一次：先少算剛剛那一分
  const pending = acting && BEATS[beat] < BEATS.win ? last.winner : null
  const digit = (side: 0 | 1) => <span className={acting && last.winner === side ? 'won' : ''}>{score[side] - Number(pending === side)}</span>
  return <>
    <div className={`duel-field${acting ? ` acting school-${winning.school}` : ''}`} style={BEAT_VARS}>
      {/* 命中時震動的只有這一層（背景、角色、特效），比分和按鈕不動 */}
      <div className="duel-world">
        <Arena />
        <Hero f={me} side={0} winner={last?.winner} beat={beat} />
        <Hero f={foe} side={1} winner={last?.winner} beat={beat} />
        {acting && <Effect hero={winning} reverse={!!last.winner} />}
      </div>
      <div className="duel-score">{digit(0)} ∶ {digit(1)}</div>
      {last && winning
        ? <button className="duel-verdict" disabled={!!beat} onClick={() => onReplay(last)} aria-label={L.replay}>
          {beat ? winning.move : <>{'↻ '}{last.card.word} · {last.winner ? L.lose : L.win}</>}
        </button>
        : <button className="duel-verdict" onClick={onHint}>{L.hint}</button>}
    </div>
    <div className="duel-console" style={BEAT_VARS}>
      <div className="duel-prompt">
        {beat && last
          ? <p className="duel-word duel-reveal" aria-live="polite">
            <small>{last.winner ? L.lose : L.win}</small> {[...card.word].map((c, i) => i === card.blank ? <b key={i}><i aria-hidden="true">?</i><span>{c}</span></b> : c)}
          </p>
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

/** 舞台上的一邊。出招時，出招的一邊是 striker（衝出去、收尾時歡呼），另一邊是 receiver（被打退） */
function Hero({ f, side, winner, beat }: { f: Fighter; side: 0 | 1; winner?: number; beat: Beat | null }) {
  const wins = winner === side
  return (
    <div className={`duel-side side${side} ${beat ? (wins ? 'striker' : 'receiver') : ''}`}>
      <div className="duel-status">{wins ? '🏆 ' : ''}{withName(f.name)}<small>{f.icon} {f.move}</small></div>
      <div className="duel-base" />
      <div className="duel-actor"><img src={art(f, poseAt(f, wins, beat))} alt={withName(f.name)} /></div>
      {beat && wins && <Cheer hero={f} />}
    </div>
  )
}
