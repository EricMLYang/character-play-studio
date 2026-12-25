import { useState } from 'react'
import { NAME_MAX, cleanName, hasPlayerName, playerName, savePlayerName } from '../lib/playerName'

/**
 * 小主角叫什麼名字（家長打字）。單機版第一次打開會問（FirstName），之後在家長面板改；網頁版在 Studio 上面那排改。
 * 存好就整頁重新整理：故事、夥伴、名字的家到處都有名字。
 */
export default function NameForm() {
  const [text, setText] = useState(hasPlayerName() ? playerName() : '')
  const [note, setNote] = useState('')
  const save = async () => {
    if (!cleanName(text)) return setNote(`請輸入 1～${NAME_MAX} 個字，不要有數字或標點`)
    try {
      await savePlayerName(text)
      location.reload()
    } catch { setNote('存不下來，請再試一次') }
  }
  return (
    <form className="name-form" onSubmit={(e) => { e.preventDefault(); void save() }}>
      <label htmlFor="player-name">孩子的名字</label>
      <div>
        <input id="player-name" value={text} onChange={(e) => { setText(e.target.value); setNote('') }}
          placeholder="例如：小安" autoComplete="off" enterKeyHint="done" />
        <button type="submit" disabled={!text.trim()}>存好</button>
      </div>
      {note && <p role="alert">{note}</p>}
    </form>
  )
}

/** 單機版第一次打開：先問名字再進去 */
export function FirstName() {
  return (
    <div className="mine first-name" role="dialog" aria-modal="true" aria-label="孩子的名字">
      <div className="mine-back" />
      <div className="mine-sheet">
        <img src="/hero/yang/happy.png" alt="" draggable={false} />
        <h2>故事的小主角叫什麼名字？</h2>
        <p>請大人幫忙輸入。名字只存在這台裝置，之後可以在「👪 家長」改。</p>
        <NameForm />
      </div>
    </div>
  )
}
