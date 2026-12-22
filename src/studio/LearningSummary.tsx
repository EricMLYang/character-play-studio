import { QUESTS } from '../../shared/adventures.mjs'
import { FACTORY_WORDS, factoryFound } from '../../shared/factory.mjs'
import GagSummary from './GagSummary'
import { useState } from 'react'
import { inkPath } from '../play/conjuring'
import type { CharEntry, Progress } from '../types'
import { summarize } from './summary'
import { nextDayReturns } from '../../shared/domain.mjs'
import SpellGallery from './SpellGallery'
import { pathDone, todayPath } from '../play/today'

/**
 * 沒選字時 Studio 主區顯示的「孩子的學習小結」：看字、認字（餵大怪獸）、
 * 詞彙（詞語拼圖）、小鎮、星星與夥伴。
 * 最後給家長一兩句可以在生活裡問孩子的話——字要跟生活連起來才記得住。
 */
export default function LearningSummary({ progress, characters, onPick }: {
  progress: Progress
  characters: CharEntry[]
  onPick: (char: string) => void
}) {
  const s = summarize(progress, characters)
  const { reading } = s
  /** 魔法筆預覽（SpellGallery）開著沒 */
  const [gallery, setGallery] = useState(false)
  // 孩子端首頁的「今天的路」：家長看得到他走到哪一站，才接得上話
  const stops = todayPath(characters.filter((c) => !c.hidden), progress)
  const tiles = [
    { label: '看過的字', value: s.watched, note: s.watchedToday ? `今天看了 ${s.watchedToday} 個` : '今天還沒看' },
    { label: '認得的字', value: s.known, note: s.dueToday ? `今天該複習 ${s.dueToday} 個（餵大怪獸）` : '今天沒有要複習的' },
    { label: '收集的詞', value: s.words, note: s.wordsToday ? `今天新拼了 ${s.wordsToday} 個（詞語拼圖）` : '詞語拼圖' },
    { label: '小鎮居民', value: s.traced, note: '描過的字' },
    // 孩子端他自己在追的那條線：看過、憑記憶寫、認出來、在詞裡讀到、找到牠的家各一顆星
    { label: '⭐ 星星', value: s.stars, note: s.toNextPartner === null ? `夥伴收齊了（${s.partners} 位）` : `再 ${s.toNextPartner} 顆開寶箱（已有 ${s.partners} 位夥伴）` },
    { label: '👑 集滿星星', value: s.full.length, note: s.full.length ? s.full.slice(0, 8).join('、') : '五件事都做過的字' },
  ]
  return (
    <div className="st-learn">
      <h2 className="st-learn-title">孩子的學習小結</h2>
      <p className="st-dim">從孩子端的遊戲紀錄整理。要編輯字卡，從左邊選一個字。</p>

      {stops.length > 1 && (
        <p className="st-quests">
          <b>今天的路：</b>
          {stops.map((q) => (
            <span key={q.id} className={q.done >= q.need ? 'done' : ''}>
              {q.done >= q.need ? '✅' : q.icon} {q.title}{q.chars.length ? `（${q.chars.join('、')}）` : ''} {q.need > 1 ? `${q.done}/${q.need}` : ''}
            </span>
          ))}
          {pathDone(stops) && <span className="done">🎉 走完了</span>}
        </p>
      )}

      <div className="st-tiles">
        {tiles.map((t) => (
          <div key={t.label} className="st-tile">
            <span className="st-tile-label">{t.label}</span>
            <b className="st-tile-value">{t.value}</b>
            <span className="st-tile-note">{t.note}</span>
          </div>
        ))}
      </div>

      {s.nearly.length > 0 && (
        <section className="st-card st-nearly">
          <h4>⭐ 只差一顆就集滿</h4>
          <p className="st-dim">
            孩子端那隻角色也會挑一個講，這裡一次看得到全部。點字可以編輯它；
            孩子自己在字卡右上角那排星星點「去 →」，就會直接到那個遊戲，而且第一題就出這個字。
          </p>
          <ul className="st-nearly-list">
            {s.nearly.map((n) => (
              <li key={n.char}>
                <button className="st-nearly-char" onClick={() => onPick(n.char)}>{n.char}</button>
                <span>還差「{n.deed}」</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {s.talk.length > 0 && (
        <section className="st-card st-talk">
          <h4>💬 今天可以問他</h4>
          {s.talk.map((t) => <p key={t.word}>「你在哪裡看過<b>{t.emoji} {t.word}</b>？」</p>)}
          <p className="st-dim">這些是他最近在詞語拼圖收集的詞。讓他用手指、說一說或畫出來，字和生活連起來才記得牢。</p>
        </section>
      )}

      {progress.quests && <section className="st-card st-gags st-adventures">
        <h4>🚀 今日大冒險</h4>
        <p>進入含續玩，不含小鎮看收藏。首答有圖示提示。離開只計按「回去」時尚待完成的幕次。</p>
        <div><table><thead><tr>
          {['冒險','首頁','故事','搞怪字','工廠','進入','續玩','完成','隔日再玩','首答答對','離開 ①②③','換選項','重播結局','收藏'].map(k=><th key={k}>{k}</th>)}
        </tr></thead><tbody>{QUESTS.map(q=>{
          const row=progress.quests?.[q.id]
          if(!row)return null
          const returns=nextDayReturns(row.days)
          return <tr key={q.id}><th>{q.title}</th>
            {['home','story','gag','factory'].map(k=><td key={k}>{row.sources[k]??0}</td>)}
            <td>{row.starts}</td><td>{row.resumes??0}</td><td>{row.finishes}</td><td>{returns}</td>
            <td>{row.right}/{row.attempts}</td><td>{row.leaves.join(' / ')}</td><td>{row.changes}</td>
            <td>{row.replays}</td><td>{row.badges.length}/3</td></tr>
        })}</tbody></table></div>
      </section>}
      <GagSummary progress={progress}/>
      {progress.factory && <section className="st-card st-gags st-factory">
        <h4>🏭 造詞工廠</h4>
        <p>已發現 {factoryFound(progress)} / {FACTORY_WORDS.length} 個詞</p>
        <div><table><thead><tr>
          {['詞語','自由選字','寫完','遊玩天數','任務首答正確'].map(label=><th key={label}>{label}</th>)}
        </tr></thead><tbody>{FACTORY_WORDS.map(word=>{
          const row=progress.factory?.[word]
          return <tr key={word}><th>{word}</th><td>{row?.free??0}</td><td>{row?.writes??0}</td>
            <td>{row?.days.length??0}</td><td>{row?.attempts ? row.right+' / '+row.attempts : '未測'}</td></tr>
        })}</tbody></table></div>
        <p className="st-dim">天數按選到這個詞的日期計算。任務依題目要找的詞記第一次選擇，重試、重播與自由玩都不加分。</p>
      </section>}

      {s.stories.length > 0 && (
        <section className="st-card st-stories">
          <h4>📚 故事屋</h4>
          <p className="st-dim">
            他讀的字會決定故事怎麼演：走到一半停下來，選項<b>只有字</b>（沒有圖、不唸），選了哪個字，那個字的意思就演出來。
            每一種結果一張貼紙，好笑的那幾種也算，所以他會回頭把每個字都選一遍。讀完過的故事再讀，會換他先讀、讀好了才演。
            {s.storyFirstTry !== null && <> 故事選字首次通過率 <b>{Math.round(s.storyFirstTry * 100)}%</b>，含每個都要選與自由結局。</>}
          </p>
          <h4>🗝️ 過三關</h4>
          <p className="st-dim">
            每讀完兩本，或隔天有字該複習時，要過三關才能看下一本。答錯會先教、再考，每題只計第一次點選（三選一，亂猜也有三成多會對）。
            隔日和一週從第一次考的那天起算，晚做的題目也列入該組。
            {reading.gate && <> 過關 <b>{reading.gate.passes}</b> 次{reading.gate.skips > 0 && <>，家長放行 <b>{reading.gate.skips}</b> 次</>}。</>}
          </p>
          {reading.asks.length > 0 && <p>{reading.asks.map(a => `${a.label} ${a.correct}／${a.total}`).join('　')}</p>}
          <div className="st-tiles">
            {reading.stages.map(stage => (
              <div className="st-tile" key={stage.label}>
                <span className="st-tile-label">{stage.label}</span>
                <b className="st-tile-value">{stage.total ? stage.correct + '／' + stage.total : '尚無作答'}</b>
                <small className="st-tile-note">{stage.total > 0 && '首次找對 ' + stage.chars.length + ' 個字'}
                  {stage.late > 0 && '，含延後作答 ' + stage.late + ' 題'}</small>
              </div>
            ))}
          </div>
          {reading.commonWords.total > 0 && <p>
            故事常用字（書裡一直出現、但沒當過選項）{reading.commonWords.total} 個　認得 <b>{reading.commonWords.known.length}</b>{reading.commonWords.known.length > 0 && '　' + reading.commonWords.known.join('、')}
            {reading.commonWords.missed.length > 0 && <>　還不熟　{reading.commonWords.missed.join('、')}</>}
          </p>}
          {reading.stages.map(stage => stage.chars.length > 0 && (
            <p key={stage.label}>{stage.label}找對過　{stage.chars.join('、')}</p>
          ))}
          {reading.mixups.length > 0 && <p>常混淆（題目 → 點到）　{reading.mixups.map(([pair, n]) => pair + '（' + n + ' 次）').join('、')}</p>}
          <p>近七天首次看過 <b>{reading.fresh.length}</b> 字　{reading.fresh.join('、')}</p>
          <p>自由結局已選過 <b>{reading.explored}／{reading.branches}</b> 種　集滿後跨日回訪 <b>{reading.revisited.length}</b> 本</p>
          {reading.baseline.pages === 30 && <p className="st-dim">
            12/11 的 30 個自由選字頁，已探索 {reading.baseline.explored}／{reading.baseline.branches} 種（原有 44），
            全部選過 {reading.baseline.full}／30 頁（原有 4）。
          </p>}
          {reading.revisited.length > 0 && <details><summary>看回訪書名</summary><p>{reading.revisited.join('、')}</p></details>}
          <ul className="st-story-list">
            {s.stories.map((b) => (
              <li key={b.title}>
                <b>{b.title}</b>
                {b.need.length > 0
                  ? <span>🔒 還要先認識 {b.need.map((c) => <button key={c} className="st-learn-char" onClick={() => onPick(c)}>{c}</button>)}</span>
                  : <span>{b.count > 0 ? `讀完 ${b.count} 遍` : '還沒讀'}　貼紙 {b.got} / {b.total}</span>}
              </li>
            ))}
          </ul>
          <p className="st-dim">陪讀的時候：到了選字那一頁先不要幫他唸，問他「你想讓它發生什麼事？」；選到好笑的那種就一起笑，再問「那哪一個字才幫得上忙？」</p>
        </section>
      )}

      {(s.notWritten.length > 0 || s.onlyOnce.length > 0) && (
        <section className="st-card st-practice-more">
          <h4>✏️ 看很多、寫很少</h4>
          <p className="st-dim">研究上最有效的是自己寫出來、自己想起來；這幾個字他看過，但還沒遮起來憑記憶寫過，或只看過一次。帶他挑一個，打開字卡描完按「遮起來，自己寫寫看」。</p>
          <div className="st-chip-rows">
            {s.notWritten.length > 0 && <p><b>還沒憑記憶寫過（看最多次的在前）：</b>{s.notWritten.map((c) => <button key={c} className="st-learn-char" onClick={() => onPick(c)}>{c}</button>)}</p>}
            {s.onlyOnce.length > 0 && <p><b>只看過一次（最久沒再看的在前）：</b>{s.onlyOnce.map((c) => <button key={c} className="st-learn-char" onClick={() => onPick(c)}>{c}</button>)}</p>}
          </div>
        </section>
      )}

      {Object.values(s.writeLevels).some((l) => l.length > 0) && (
        <section className="st-card st-write-levels">
          <h4>🪄 寫字等級（魔法筆） <button className="st-gallery-open" onClick={() => setGallery(true)}>🎧 預覽全部變身</button></h4>
          {gallery && <SpellGallery characters={characters} progress={progress} onClose={() => setGallery(false)} />}
          <p className="st-dim">
            每寫一次升一級：描過一次 → 下次只「看一眼」外框就淡掉 → 描過兩次就「遮起來寫」 → 憑記憶寫出兩次就「聽寫」（不給看）。
            {s.wroteToday > 0 ? <><b>今天寫了 {s.wroteToday} 個字</b>{s.wroteToday >= 6 ? '（六個以上，魔法筆的目標到了）' : ''}，</> : null}最近 7 天寫過 {s.wroteThisWeek} 個字。上面那排是他最近寫的字（他自己的筆跡，🙈＝憑記憶寫過）；🧙 那一排是他不看就寫得出來的字。
          </p>
          {s.recentWrites.length > 0 && (
            <div className="st-hand-row" aria-label="最近寫的字（他自己的筆跡）">
              {s.recentWrites.map((w) => (
                <button key={w.char} className="st-hand" onClick={() => onPick(w.char)} title={`「${w.char}」${w.blind ? '（憑記憶寫過）' : ''}`}>
                  <svg viewBox="0 0 1024 1024" aria-hidden>
                    <g transform="scale(1, -1) translate(0, -900)">{w.strokes.map((st, i) => <path key={i} d={inkPath(st)} />)}</g>
                  </svg>
                  <span>{w.char}{w.blind ? ' 🙈' : ''}</span>
                </button>
              ))}
            </div>
          )}
          <div className="st-chip-rows">
            {([['memory', '🧙 聽寫級'], ['blind', '🙈 遮起來寫'], ['look', '👀 看一眼']] as const).map(([level, label]) => s.writeLevels[level].length > 0 && (
              <p key={level}><b>{label}（{s.writeLevels[level].length}）：</b>{s.writeLevels[level].map((c) => <button key={c} className="st-learn-char" onClick={() => onPick(c)}>{c}</button>)}</p>
            ))}
            {s.fused.length > 0 && <p><b>🔮 合體合出來的詞（{s.fused.length}）：</b>{s.fused.join('、')}</p>}
          </div>
        </section>
      )}

      <div className="st-learn-cols">
        <section className="st-card">
          <h4>常找錯的字</h4>
          {s.tricky.length ? (
            <ul className="st-learn-list">
              {s.tricky.map((t) => (
                <li key={t.char}>
                  <button className="st-learn-char" onClick={() => onPick(t.char)} title="打開這個字">{t.char}</button>
                  <span className="st-dim">找錯 {t.wrong} 次、找對 {t.right} 次</span>
                </li>
              ))}
            </ul>
          ) : <p className="st-dim">認字的遊戲裡還沒有找錯過的字。</p>}
        </section>

        <section className="st-card">
          <h4>還要再練的詞</h4>
          {s.firstTry !== null && <p className="st-dim">詞語拼圖第一下就找對：{Math.round(s.firstTry * 100)}%</p>}
          {s.practice.length ? (
            <ul className="st-learn-list">
              {s.practice.map((p) => (
                <li key={p.word}>
                  <button className="st-learn-char" onClick={() => onPick(p.char)} title={`打開「${p.char}」`}>{p.char}</button>
                  <span>{p.word}</span>
                </li>
              ))}
            </ul>
          ) : <p className="st-dim">{s.words ? '最近拼的詞都是自己找對的。' : '還沒玩過詞語拼圖。'}</p>}
          {s.practice.length > 0 && <p className="st-dim">這些詞下一輪拼圖會先回來複習。</p>}
        </section>
      </div>
    </div>
  )
}
