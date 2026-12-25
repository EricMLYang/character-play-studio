import { useMemo, useState } from 'react'
import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { exportProgress, describeImport, restoreProgress } from '../lib/standalone'
import { saveTextFile, pickTextFile } from '../lib/deviceFiles'
import { playerName } from '../lib/playerName'
import { BUILD } from '../lib/target'
import NameForm, { HowTo } from './NameForm'
import { GUIDE_BOOKS, isNew } from './guide'
import { parentReport } from './parentReport'

/**
 * iPad 單機版的家長面板（長按 👪 打開）。單機版沒有 Studio，大人要的都在這裡：
 * 他學了什麼（parentReport.ts）、怎麼陪他玩、要不要一步一步帶（guide.ts），最下面是名字與紀錄的匯出、還原。
 * - 匯出：存到 pCloud 或「檔案」，給 Mac 的 Studio 匯入、也是備份（刪掉 App 紀錄就沒了）
 * - 還原：換簽名帳號後的新 App、換 iPad、誤刪重裝時，用匯出檔整份取代這台的紀錄
 */
export default function DeviceParent({ library, progress, guided, onGuide, onClose }: {
  library: CharEntry[]
  progress: Progress
  /** 現在正在一步一步帶 */
  guided: boolean
  onGuide: (on: boolean) => void
  onClose: () => void
}) {
  const [note, setNote] = useState('')
  const [pending, setPending] = useState<{ data: unknown; text: string } | null>(null)
  const report = useMemo(() => parentReport(library, progress), [library, progress])

  const doExport = async () => {
    const data = await exportProgress()
    saveTextFile(`字字樂園紀錄-${taiwanDay()}.json`, JSON.stringify(data))
    setNote(`已匯出 ${data.events.length} 筆紀錄`)
  }
  const pick = async () => {
    setNote('')
    const raw = await pickTextFile()
    if (raw === null) return
    let data: unknown
    try { data = JSON.parse(raw) } catch { return setNote('這個檔打不開，不是紀錄檔') }
    const info = await describeImport(data)
    if (info.error) return setNote(info.error)
    setPending({ data, text: `檔案是 ${taiwanDay(info.exportedAt)} 匯出的，有 ${info.fileEvents} 筆紀錄；這台現在有 ${info.hereEvents} 筆。` +
      (info.sameDevice ? '' : '（檔案來自另一台裝置或另一個 App）') + '還原後，這台的紀錄會整份換成檔案裡的。' })
  }
  const restore = async () => {
    if (!pending) return
    await restoreProgress(pending.data)
    location.reload()
  }
  const { today } = report

  return (
    <div className="mine" role="dialog" aria-modal="true" aria-label="家長">
      <div className="mine-back" onClick={onClose} />
      <div className="mine-sheet device-parent">
        {pending ? (
          <>
            <h2>還原紀錄</h2>
            <p>{pending.text}</p>
            <button className="device-parent-btn warn" onClick={restore}>確定還原</button>
            <button className="device-parent-btn" onClick={() => setPending(null)}>先不要</button>
          </>
        ) : (
          <>
            <h2>👪 {playerName()}學了什麼</h2>
            <button className="device-parent-x" onClick={onClose} aria-label="關閉">✕</button>
            <p className="parent-today">
              <b>今天</b>
              {today.words.length || today.books.length
                ? [today.words.length ? `認識了「${today.words.join('、')}」` : '', ...today.books.map((t) => `讀了《${t}》`)].filter(Boolean).join('，')
                : '還沒開始'}
            </p>
            <dl className="parent-stats">
              <div><dd>{report.words.length}</dd><dt>看過的字</dt></div>
              <div><dd>{report.written}</dd><dt>自己寫過</dt></div>
              <div><dd>{report.books.length}</dd><dt>讀過的故事</dt></div>
            </dl>
            {report.tested > 0 && (
              <section>
                <h3>還不熟的字</h3>
                {report.shaky.length
                  ? <><p className="parent-chars">{report.shaky.slice(0, 12).map((c) => <b key={c}>{c}</b>)}</p><p>自己認的時候認錯過，之後會再出現。</p></>
                  : <p>最近自己認的字都答對了。</p>}
              </section>
            )}
            {report.words.length > 0 && (
              <details>
                <summary>看過的字（{report.words.length}）</summary>
                <p className="parent-chars">{report.words.map((c) => <b key={c}>{c}</b>)}</p>
              </details>
            )}
            {report.books.length > 0 && (
              <details>
                <summary>讀過的故事（{report.books.length}）</summary>
                <ul>{report.books.map((b) => <li key={b.title}>《{b.title}》{b.count > 1 ? ` ${b.count} 遍` : ''}</li>)}</ul>
              </details>
            )}
            <section>
              <h3>怎麼陪他玩</h3>
              <HowTo />
            </section>
            {isNew(progress) && (
              <section>
                <h3>玩法</h3>
                <p>{guided ? `現在首頁一次只放一件事。讀完 ${GUIDE_BOOKS} 本故事，所有玩法會自動打開。` : '現在所有玩法都打開了。'}</p>
                <button className="device-parent-btn" onClick={() => onGuide(!guided)}>{guided ? '現在就全部打開' : '改回一次一件事'}</button>
              </section>
            )}
            <section>
              <h3>設定</h3>
              <NameForm />
              <div className="parent-files">
                <button className="device-parent-btn" onClick={doExport}>匯出紀錄</button>
                <button className="device-parent-btn" onClick={pick}>從檔案還原紀錄</button>
              </div>
              {note && <p role="status">{note}</p>}
              <p>紀錄只存在這台裝置。刪掉 App 就沒了，記得偶爾匯出。</p>
            </section>
            <button className="device-parent-btn main" onClick={onClose}>關閉</button>
          </>
        )}
        <small>版本 {BUILD.version}（{BUILD.build}）</small>
      </div>
    </div>
  )
}
