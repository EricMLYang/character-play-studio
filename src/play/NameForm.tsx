import { useState } from 'react'
import { NAME_MAX, cleanName, hasPlayerName, playerName, savePlayerName } from '../lib/playerName'
import { tap } from '../lib/sfx'

/**
 * 小主角叫什麼名字（家長打字）。單機版第一次打開會問（FirstName），之後在家長面板改；網頁版在 Studio 上面那排改。
 * 存好就整頁重新整理：故事、夥伴、名字的家到處都有名字。
 * 第一次打開不重新整理（onSaved）：重來一次的話，「可以出聲」的許可會跟著不見，孩子進去的第一句話就聽不到。
 */
export default function NameForm({ cta = '存好', onSaved }: { cta?: string; onSaved?: () => void }) {
  const [text, setText] = useState(hasPlayerName() ? playerName() : '')
  const [note, setNote] = useState('')
  const save = async () => {
    if (!cleanName(text)) return setNote(`請輸入 1～${NAME_MAX} 個字，不要有數字或標點`)
    tap()
    try {
      await savePlayerName(text)
      if (onSaved) onSaved()
      else location.reload()
    } catch { setNote('存不下來，請再試一次') }
  }
  return (
    <form className="name-form" onSubmit={(e) => { e.preventDefault(); void save() }}>
      <label htmlFor="player-name">孩子的名字</label>
      <div>
        <input id="player-name" value={text} onChange={(e) => { setText(e.target.value); setNote('') }}
          placeholder="例如：小安" autoComplete="off" enterKeyHint="done" />
        <button type="submit" disabled={!text.trim()}>{cta}</button>
      </div>
      {note && <p role="alert">{note}</p>}
    </form>
  )
}

/** 給大人看的三句話：第一次打開、家長面板都放同一份 */
export function HowTo() {
  return (
    <ul className="how-to">
      <li><span aria-hidden>📖</span><p><b>一天一本故事，大約 10 分鐘。</b>認識三四個字，就能讀一本會演給他看的故事。</p></li>
      <li><span aria-hidden>🔊</span><p><b>請打開聲音。</b>每一步都會唸出來，還不識字也能自己玩。</p></li>
      <li><span aria-hidden>🙂</span><p><b>選錯、寫歪都沒關係。</b>故事照樣會演，陪他一起笑就好。</p></li>
    </ul>
  )
}

/** 單機版第一次打開：先請大人看三句話、填名字，再交給孩子 */
export function FirstName({ onDone }: { onDone: () => void }) {
  return (
    <div className="mine first-name" role="dialog" aria-modal="true" aria-label="給大人：開始之前">
      <div className="mine-back" />
      <div className="mine-sheet">
        <h2><img src="/hero/yang/wave.png" alt="" draggable={false} />歡迎來到字字樂園</h2>
        <small>👪 先請大人看一下</small>
        <HowTo />
        <NameForm cta="開始 →" onSaved={onDone} />
        <small>他會變成故事裡的小主角，小名也可以。名字只存在這台裝置。</small>
        <small>之後想看他學了什麼，長按右上角的「👪 家長」。</small>
      </div>
    </div>
  )
}
