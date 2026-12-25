import { useEffect, useRef, useState } from 'react'
import type { CharEntry, DailyBatch, Library, Prompt } from '../types'
import { restoreCharacter, getLibrary, getPrompt, importFile, sendFeedback, recordSubmission, markSubmissionFailed, generatePrompt, selectPrompt, setVisibility, getDailyBatch, startDailyBatch, cancelDailyBatch, importDeviceProgress } from '../lib/api'
import { pickTextFile } from '../lib/deviceFiles'
import { feedbackTags } from '../../shared/domain.mjs'
import MediaReview from './MediaReview'
import { hasClip } from '../anim/clips'
import { ClipMedia } from '../anim/AnimMedia'
import LearningSummary from './LearningSummary'
import { setParts } from '../play/parts'
import CharacterEditor from './CharacterEditor'
import HeroGallery from './HeroGallery'
import NameForm from '../play/NameForm'
import '../play/play.css'
import './studio.css'

const STATUS: Record<string, string> = {
  seed: '待生成', prompted: '已出 prompt', live: '已上架',
}
const EMPTY_LIST: Record<string, string> = {
  seed: '沒有待生成的字：每個字都出過 prompt 了。',
  prompted: '沒有已出 prompt 的字。先選一個待生成的字，用 AI 產生 prompt。',
  live: '還沒有任何字上架。匯入影片或圖片並完成三項確認後，就會出現在這裡。',
  all: '字庫還沒有字，用下面的「＋ 加一個字」開始。',
}
const MEDIA_STATE: Record<string, string> = { published: '使用中', draft: '待確認', paused: '已停用' }
// 標籤 id 跟後端驗證共用 shared/domain.mjs 的 feedbackTags，這裡只補顯示用的文字，
// 避免兩邊各自維護一份標籤清單、加漏了互相對不上。
const TAG_LABELS: Record<string, string> = {
  love: '😍 他超愛', clear: '👍 字很清楚', unclear: '🔍 字看不清',
  noisy: '🌀 太吵太亂', confusing: '❓ 形變沒看懂', fast: '⏩ 太快了',
}
const TAGS = feedbackTags.map((id) => ({ id, label: TAG_LABELS[id] || id }))

export default function StudioApp() {
  const [lib, setLib] = useState<Library | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [heroesOpen, setHeroesOpen] = useState(false)
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [toast, setToast] = useState('')
  const [filter, setFilter] = useState<'all' | 'seed' | 'prompted' | 'live'>('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  const selection = useRef(0)
  const submissionId = useRef(crypto.randomUUID())
  const [copiedHash, setCopiedHash] = useState('')
  const promptText = useRef<HTMLTextAreaElement>(null)
  const [attemptId, setAttemptId] = useState('')
  const [feedbackFile, setFeedbackFile] = useState('')
  const [provider, setProvider] = useState('codex')
  const [model, setModel] = useState('')
  const [direction, setDirection] = useState('')
  const [generating, setGenerating] = useState(false)
  const [listOpen, setListOpen] = useState(true)   // 手機單欄：選字 → 編輯
  const [batch, setBatch] = useState<DailyBatch | null>(null)
  const generation = useRef<AbortController | null>(null)
  useEffect(() => () => generation.current?.abort(), [])

  // setParts：學習小結借用孩子端的模組（今天的路、故事的字卡），挑干擾字要查拆字表，沒設好算出來會跟孩子端不一樣（孩子端在 PlayApp 設）
  const reload = () => getLibrary().then((l) => { setParts(l.parts); setLib(l) })
  /** iPad 單機版匯出的紀錄檔（存在 pCloud 或「檔案」）：只補 Mac 還沒收過的那幾筆 */
  const importFromDevice = async () => {
    const raw = await pickTextFile()
    if (raw === null) return
    try {
      const r = await importDeviceProgress(JSON.parse(raw))
      flash(`iPad 紀錄：新收 ${r.added} 筆` + (r.already ? `，${r.already} 筆之前就收過` : '') + (r.skipped ? `，${r.skipped} 筆的字已不在字庫、略過` : ''), 5000)
      await reload()
    } catch (e) { setError(e instanceof SyntaxError ? '這個檔打不開，不是紀錄檔' : (e as Error).message) }
  }
  useEffect(() => { reload().catch((e) => setError(e.message)) }, [])
  useEffect(() => { getDailyBatch().then(setBatch).catch(() => {}) }, [])

  const active = batch?.job?.active
  useEffect(() => {
    if (!active) return
    const timer = setInterval(async () => {
      const next = await getDailyBatch().catch(() => null)
      if (!next) return
      setBatch(next)
      if (next.job?.active) return
      await reload().catch(() => {})
      if (sel && next.job?.results.some((r) => r.char === sel && r.ok)) {
        await getPrompt(sel).then(setPrompt).catch(() => {})
        setCopiedHash('')
      }
      const ok = next.job?.results.filter((r) => r.ok).length || 0
      flash(next.job?.cancelled ? `已停止，已完成 ${ok} 支` : `今天的 prompt 產生完成（${ok} 支）`)
    }, 3000)
    return () => clearInterval(timer)
  }, [active, sel])
  useEffect(() => {
    const refresh = () => { if (!working.current) reload().catch((e) => setError(e.message)) }
    const timer = setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])

  const run = async (action: () => Promise<unknown>) => {
    if (working.current) return false
    working.current = true; setBusy(true); setError('')
    try { await action(); return true } catch (e) { setError((e as Error).name === 'AbortError' ? '已取消生成，先前版本仍保留。' : (e as Error).message); return false }
    finally { working.current = false; setBusy(false) }
  }

  const flash = (m: string, ms = 2200) => { setToast(m); setTimeout(() => setToast(''), ms) }

  const pick = async (char: string) => {
    if (working.current) return
    const request = ++selection.current
    setSel(char)
    setPrompt(null); setCopiedHash(''); setAttemptId(''); setFeedbackFile(''); setError(''); setDirection('')
    setListOpen(false)
    submissionId.current = crypto.randomUUID()
    try {
      const p = await getPrompt(char)
      if (request === selection.current) setPrompt(p)
      await reload()
    } catch (e) { if (request === selection.current) setError((e as Error).message) }
  }

  const copy = async () => {
    if (!prompt?.id || prompt.stale) return
    try {
      await navigator.clipboard.writeText(prompt.formatted)
    } catch {
      const field = promptText.current
      if (!field) throw new Error('無法複製，請重新選取這個字後再試。')
      field.focus(); field.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch { /* Keep the text selected for manual copying. */ }
      if (!copied) throw new Error('瀏覽器未允許自動複製，已選取整份 prompt，請按 ⌘C（Windows：Ctrl+C）。')
    }
    setCopiedHash(prompt.hash)
    flash('已複製，貼到你的影片 AI 就好')
  }

  const createPrompt = () => run(async () => {
    if (!sel) return
    generation.current = new AbortController()
    setGenerating(true)
    try {
      const next = await generatePrompt({ char: sel, provider, model, direction }, generation.current.signal)
      setPrompt(next); setCopiedHash(''); submissionId.current = crypto.randomUUID()
      await reload(); flash('新創意已生成並保存，可直接複製')
    } finally { setGenerating(false); generation.current = null }
  })

  const drop = async (e: React.DragEvent) => {
    e.preventDefault()
    if (!sel) return flash('先在左邊選一個字')
    const f = e.dataTransfer.files[0]
    if (!f) return
    await upload(f)
  }

  const upload = async (file: File) => {
    if (!sel) return
    await run(async () => {
      await importFile(sel, file, attemptId)
      setAttemptId('')
      flash(`「${sel}」已入庫，請預覽並確認上架`)
      await reload()
    })
  }

  if (!lib) return <div className="st-boot">{error || '載入中…'}</div>

  const entry: CharEntry | undefined = lib.characters.find((c) => c.char === sel)
  // 搜尋：國字（可一次打好幾個）、注音、英文意思、語詞都找得到；搜尋時不管上面的狀態篩選
  const q = query.trim().toLowerCase()
  const list = q
    ? lib.characters.filter((c) => q.includes(c.char) || (c.zhuyin && c.zhuyin.includes(q)) ||
        c.meaning?.toLowerCase().includes(q) || c.words?.some((w) => w.text.includes(q)))
    : lib.characters.filter((c) => filter === 'all' || c.status === filter)
  const stats = {
    live: lib.characters.filter((c) => c.status === 'live').length,
    prompted: lib.characters.filter((c) => c.status === 'prompted').length,
    total: lib.characters.length,
  }

  return (
    <div className="st">
      <header className="st-top">
        <b>Character Play Studio</b>
        <span className="st-stats">已上架 {stats.live} · 待餵 AI {stats.prompted} · 字庫 {stats.total}</span>
        <button className="st-mobile-nav" onClick={() => setListOpen((v) => !v)}>
          {listOpen ? (sel ? `編輯「${sel}」` : '選一個字') : '☰ 換一個字'}
        </button>
        <details className="st-name"><summary>🙂 孩子的名字</summary><div><NameForm /><small>只改這台裝置上的這個瀏覽器</small></div></details>
        <button className="st-btn ghost st-heroes-open" onClick={() => setHeroesOpen(true)}>🧸 角色九宮格</button>
        <button className="st-btn ghost st-import" onClick={importFromDevice}>匯入 iPad 紀錄</button>
        <a className="st-play" href="/">▶ 開播放器</a>
      </header>
      {lib.sandbox && (
        // 試玩伺服器的 Studio 什麼都存不下來（伺服器也會擋）：上架前一眼就要看到，不要等按了才報錯
        <div className="st-sandbox" role="alert">
          ⚠️ 這是試玩伺服器，上傳、上架、改字都存不下來。要上架請開正式的 <a href="http://localhost:5180/studio">localhost:5180/studio</a>
        </div>
      )}
      {heroesOpen && <HeroGallery onClose={() => setHeroesOpen(false)} />}

      <div className={'st-body' + (listOpen ? ' list-open' : '')}>
        <aside className="st-side">
          <section className="st-queue">
            <h3>{lib.production.date} · 今日建議</h3>
            <div className="st-queue-row">
              {lib.queue.map((c) => (
                <button key={c} className={'st-q' + (sel === c ? ' on' : '') + (batch?.ready.includes(c) ? ' ready' : '')}
                  title={batch?.ready.includes(c) ? '已有最新 prompt' : '還沒有 prompt'} onClick={() => pick(c)}>{c}</button>
              ))}
              {!lib.queue.length && <span className="st-dim">沒有新的待製作字，可先處理待匯入與待確認版本。</span>}
            </div>

            {!!lib.queue.length && <div className="st-daily">
              <button className="st-btn" disabled={busy || active || !batch?.pending.length ||
                (provider !== 'template' && !lib.cliProviders.find((p) => p.id === provider)?.installed)}
                onClick={() => run(async () => setBatch(await startDailyBatch(provider, model)))}>
                {batch?.pending.length ? `⚡ 一鍵產生今天 ${batch.pending.length} 支` : '⚡ 一鍵產生今天三支'}
              </button>
              {active && <button className="st-btn ghost" disabled={busy}
                onClick={() => run(async () => setBatch(await cancelDailyBatch()))}>停止</button>}
              <p className="st-hint" aria-live="polite">
                {active ? `正在設計「${batch?.job?.current}」…（${Math.min((batch?.job?.done ?? 0) + 1, batch?.job?.total ?? 1)} / ${batch?.job?.total}）可以先去忙別的，回來就好了。`
                  : !batch ? '讀取今天的狀態…'
                  : !batch.pending.length ? '今天建議的字都已經有最新的 prompt，直接選字複製就好。'
                  : `還缺 ${batch.pending.join('、')}；用目前選的生成工具依序產生，不計影片額度。`}
              </p>
              {!active && !!batch?.job?.results.length && <ul className="st-daily-results">
                {batch.job.results.map((r) => (
                  <li key={r.char} className={r.ok ? 'ok' : 'bad'}>
                    <button onClick={() => pick(r.char)}>{r.char}</button>
                    {r.ok ? ` ✓ ${r.conceptZh || '已產生'}` : ` ✗ ${r.error}`}
                  </li>
                ))}
              </ul>}
            </div>}
            <p className="st-hint">今日已送出 {lib.production.attempts.length} / {lib.production.limit} 支 · 台灣時間</p>
            <p className="st-hint">清單整天固定；複製不扣額度，按「已送出 AI」才記錄。</p>
            {!!lib.pendingAttempts.length && <div className="st-pending">
              <h3>已送出，等影片匯入</h3>
              {lib.pendingAttempts.map((a) => <div key={a.id}><button onClick={() => pick(a.char)}>
                {a.char} · {new Date(a.at).toLocaleDateString('zh-TW', { timeZone: 'Asia/Taipei' })}
              </button><button disabled={busy} onClick={() => run(async () => {
                await markSubmissionFailed(a.id); await reload(); flash('已標記無可用影片，額度紀錄保留，可重新製作')
              })}>沒有可用影片</button></div>)}
            </div>}
          </section>

          <div className="st-search">
            <input type="search" value={query} placeholder="搜尋國字、注音、意思或語詞" aria-label="搜尋字庫"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) pick(list[0].char); if (e.key === 'Escape') setQuery('') }} />
          </div>
          {!q && <div className="st-filters">
            {(['all', 'seed', 'prompted', 'live'] as const).map((f) => (
              <button key={f} className={'st-chip' + (filter === f ? ' on' : '')} onClick={() => setFilter(f)}>
                {f === 'all' ? '全部' : STATUS[f]}
              </button>
            ))}
          </div>}

          <div className="st-list">
            {list.map((c) => (
              <button key={c.char} className={'st-item' + (sel === c.char ? ' on' : '')} onClick={() => pick(c.char)}>
                <span className="st-item-char">{c.char}</span>
                <span className="st-item-meta">
                  <span>{c.emoji} {c.zhuyin || '（還沒有注音）'}</span>
                  <span>
                    <span className={'st-badge b-' + c.status}>{STATUS[c.status]}</span>
                    {c.hidden && <span className="st-badge b-hidden">孩子端隱藏</span>}
                    {hasClip(c.char) && <span className="st-badge b-anim">有動畫</span>}
                  </span>
                </span>
                {c.needsRedo && <span className="st-redo">要重做</span>}
              </button>
            ))}
            {!list.length && q && <p className="st-list-empty">
              字庫裡找不到「{query.trim()}」。可以用下面的「＋ 加一個字」新增。
              <button className="st-btn ghost" onClick={() => setQuery('')}>清除搜尋</button>
            </p>}
            {!list.length && !q && <p className="st-list-empty">
              {EMPTY_LIST[filter]}
              {filter !== 'all' && <button className="st-btn ghost" onClick={() => setFilter('all')}>看全部 {stats.total} 個字</button>}
            </p>}
          </div>

          <CharacterEditor providers={lib.cliProviders} disabled={busy} onSaved={async (char) => {
            await reload(); setFilter('all'); await pick(char); flash(`「${char}」已加入，可隨時編輯資料`)
          }} />
          {!!lib.deletedCharacters?.length && <details className="st-deleted">
            <summary>已刪除的字（{lib.deletedCharacters.length}）</summary>
            {lib.deletedCharacters.map((c) => <button key={c.char} className="st-btn ghost" disabled={busy || active} onClick={() => run(async () => {
              await restoreCharacter(c.char); await reload(); flash(`「${c.char}」已還原，確認後可開放給孩子`)
            })}>還原「{c.char}」</button>)}
          </details>}
        </aside>

        <main className="st-main">
          {error && <div className="st-error" role="alert">{error}</div>}
          {!entry ? (
            <LearningSummary progress={lib.progress} characters={lib.characters} onPick={pick} />
          ) : (
            <>
              <div className="st-head">
                <span className="st-head-char">{entry.char}</span>
                <div>
                  <div className="st-head-line">{entry.emoji} {entry.zhuyin || '（還沒有注音）'} · {entry.meaning || '（還沒有字義）'}</div>
                  <div className="st-dim">{prompt?.id ? prompt.conceptZh : entry.concept.hook}</div>
                </div>
                <div className="st-visibility">
                  <span className={entry.hidden ? 'st-badge b-hidden' : 'st-badge b-live'}>
                    {entry.hidden ? '孩子端隱藏中' : '孩子端看得到'}
                  </span>
                  <button className="st-btn ghost" disabled={busy} onClick={() => run(async () => {
                    const { assets } = await setVisibility(entry.char, !entry.hidden)
                    await reload()
                    // 開放的那一刻才要提醒：孩子端缺了什麼，他會看到什麼替代畫面
                    const notes = [
                      entry.hidden && assets.missingStrokes.includes(entry.char) && '這個字沒有筆順資料，孩子端會用字卡動畫、不能描字',
                      assets.partsError,
                    ].filter(Boolean)
                    flash((entry.hidden ? `「${entry.char}」已開放給孩子` : `「${entry.char}」已從孩子端收起來`)
                      + (notes.length ? `。${notes.join('；')}` : ''), notes.length ? 6000 : 2200)
                  })}>{entry.hidden ? '開放給孩子' : '先收起來'}</button>
                  {entry.hidden && <p className="st-dim">新加的字預設不出現在字庫。注音、字義與素材確認好再開放。</p>}
                </div>
              </div>

              {hasClip(entry.char) && <section className="st-card">
                <div className="st-card-bar"><h4>動畫</h4></div>
                <p className="st-dim">還沒有上架影片時，孩子端會播這段動畫；影片上架後自動改播影片。</p>
                <div className="st-anim"><ClipMedia key={entry.char} char={entry.char} onEnd={() => {}} autoplay={false} /></div>
              </section>}

              <section className="st-card">
                <CharacterEditor key={entry.char} entry={entry} providers={lib.cliProviders} disabled={busy || Boolean(active)}
                  onSaved={async (char) => { await reload(); await pick(char); flash('字卡資料已儲存') }}
                  onDeleted={async () => {
                    ++selection.current; setSel(null); setPrompt(null); setCopiedHash(''); setAttemptId('');
                    await reload(); setBatch(await getDailyBatch()); setListOpen(true); flash('已移到已刪除清單，可隨時還原')
                  }} />
              </section>

              <section className="st-card">
                <div className="st-card-bar">
                  <h4>影片 Prompt</h4>
                  <button className="st-btn" disabled={busy || !prompt?.id || prompt.stale} onClick={() => run(copy)}>{prompt?.id && copiedHash === prompt.hash ? '已複製 ✓' : '複製'}</button>
                </div>
                <div className="st-ai-options">
                  <label className="st-field">生成工具<select value={provider} disabled={busy} onChange={(e) => { setProvider(e.target.value); setModel('') }}>
                    {lib.cliProviders.map((p) => <option key={p.id} value={p.id} disabled={!p.installed}>{p.name}{p.installed ? '' : '（未安裝）'}</option>)}
                    <option value="template">本機模板（備用）</option>
                  </select></label>
                  {provider !== 'template' && <label className="st-field">模型（選填）<input aria-label="模型名稱" value={model} disabled={busy} onChange={(e) => setModel(e.target.value)} placeholder="留空使用工具預設模型" maxLength={120} /></label>}
                </div>
                <label className="st-field">{provider === 'template' ? '這次想怎麼拍？（離線模板不會讀這欄）' : '這次想怎麼拍？（選填）'}
                  <textarea className="st-direction" value={direction} disabled={busy || provider === 'template'} onChange={(e) => setDirection(e.target.value)} maxLength={3000}
                    placeholder="例如：他喜歡工程車。山可以用積木搭起來，最後要看得清楚；這次不要果凍彈跳。" />
                </label>
                <div className="st-generation-actions">
                  <button className="st-btn" disabled={busy || active || (provider !== 'template' && !lib.cliProviders.find((p) => p.id === provider)?.installed)} onClick={createPrompt}>
                    {generating ? '正在設計動畫…' : active ? '今天三支產生中…' : provider === 'template' ? '產生備用模板' : prompt?.id ? '換個創意，重新生成' : '用 AI 設計影片 prompt'}
                  </button>
                  {generating && <button className="st-btn ghost" onClick={() => generation.current?.abort()}>取消生成</button>}
                </div>
                <p className="st-hint" aria-live="polite">{generating ? '正在參考字義、你的回饋與過往版本；通常需要數十秒到數分鐘。'
                  : provider === 'template' ? '離線固定模板：直接用這個字既有的概念組裝，不連線、不會重新創作，上面的拍攝方向不會被讀進去。'
                  : '透過本機 CLI 的登入帳號生成文字；不計入每日三支影片額度。'}</p>
                {prompt?.stale && <p className="st-error">生成規則、字義或回饋已有更新，請重新生成，把新方向交給 AI。</p>}
                {prompt?.id && <p className="st-hint">來源：{prompt.provider === 'template' ? '離線固定模板（沒有用到 AI 模型）'
                  : `${prompt.provider} · ${prompt.actualModel || prompt.requestedModel || '工具預設模型'}`}{prompt.generatedAt ? ` · ${new Date(prompt.generatedAt).toLocaleString('zh-TW')}` : ''}</p>}
                {prompt?.creativeAngle && <p className="st-angle">{prompt.creativeAngle}</p>}
                <textarea ref={promptText} className="st-prompt" aria-label="影片 Prompt" readOnly value={prompt?.id ? prompt.formatted : '選擇工具後按「用 AI 設計影片 prompt」。只填國字也可以開始。'} />
                {prompt?.id && <div className="st-generation-actions">
                  <button className="st-btn" disabled={busy || prompt.stale} onClick={() => run(copy)}>
                    {copiedHash === prompt.hash ? '已複製 ✓' : '一鍵複製 Prompt'}
                  </button>
                  <span className="st-hint" role="status">{copiedHash === prompt.hash ? '可以直接貼到影片 AI。' : '複製完整內容，直接貼到影片 AI。'}</span>
                </div>}
                {!!prompt?.id && !!prompt.appliedFeedback.length && <p className="st-hint">已參考回饋：{prompt.appliedFeedback.map((tag) => TAGS.find((t) => t.id === tag)?.label).join('、')}</p>}
                {!!entry.promptVersions?.length && <label className="st-field">已保存的創意版本
                  <select disabled={busy} value={prompt?.id || ''} onChange={(e) => run(async () => {
                    setPrompt(await selectPrompt(entry.char, e.target.value)); setCopiedHash(''); await reload()
                  })}>
                    {[...entry.promptVersions].reverse().map((p, i, all) => <option key={p.id} value={p.id}>版本 {all.length - i} · {p.provider === 'template' ? '離線模板' : p.provider} · {p.conceptZh}</option>)}
                  </select>
                </label>}
                <div className="st-submit">
                  <span>貼到 AI 並實際送出後，記錄一次。再次生成同一字也算一支。</span>
                  <button className="st-btn" disabled={busy || !prompt?.id || prompt.stale || copiedHash !== prompt.hash || lib.production.attempts.length >= lib.production.limit}
                    onClick={() => run(async () => {
                      if (!prompt) return
                      await recordSubmission(entry.char, prompt.hash, submissionId.current)
                      submissionId.current = crypto.randomUUID(); setCopiedHash('')
                      await reload(); flash('已記錄 1 支，並保存這次 prompt')
                    })}>已送出 AI，記 1 支</button>
                </div>
                {!!lib.production.attempts.length && <details className="st-history">
                  <summary>今天的 {lib.production.attempts.length} 次製作紀錄</summary>
                  {lib.production.attempts.map((a, i) => <details key={a.id}>
                    <summary>第 {i + 1} 支 · {a.char} · {a.mediaFile ? '已匯入' : a.failedAt ? '無可用影片' : '待匯入'}</summary>
                    <pre>{a.prompt.formatted}</pre>
                  </details>)}
                </details>}
              </section>

              <section className="st-card">
                <div className="st-card-bar"><h4>影片 / 圖片</h4></div>
                <label className="st-field">這次匯入對應的製作紀錄
                  <select value={attemptId} onChange={(e) => setAttemptId(e.target.value)} disabled={busy}>
                    <option value="">外部已有素材／圖片（未連結 prompt）</option>
                    {lib.pendingAttempts.filter((a) => a.char === entry.char).map((a) =>
                      <option key={a.id} value={a.id}>{new Date(a.at).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })} · {a.char}</option>)}
                  </select>
                </label>
                <div className="st-drop" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
                  把一個檔案拖進來 → 入庫給「{entry.char}」，確認後才上架
                  <label className="st-file">或選擇檔案<input type="file" aria-label="匯入影片或圖片" accept=".mp4,.webm,.mov,.png,.jpg,.jpeg,.webp" disabled={busy}
                    onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = '' }} /></label>
                </div>
                {!!entry.media?.length && (
                  <div className="st-media">
                    {entry.media.map((m) => (
                      <MediaReview key={`${m.file}-${m.review}`} entry={entry} media={m} busy={busy}
                        run={run} onSaved={async () => { setFeedbackFile(''); await reload(); flash('已更新素材清單') }} />
                    ))}
                  </div>
                )}
              </section>

              <section className="st-card">
                <div className="st-card-bar">
                  <h4>看完的回饋</h4>
                  <span className="st-dim">回饋會交給 AI 設計下一個版本</span>
                </div>
                <label className="st-field">回饋對象
                  <select value={feedbackFile} onChange={(e) => setFeedbackFile(e.target.value)} disabled={busy}>
                    <option value="">這個字的整體概念</option>
                    {entry.media.map((m, i) => <option key={m.file} value={m.file}>版本 {entry.media.length - i} · {m.kind === 'video' ? '影片' : '圖片'} · {MEDIA_STATE[m.review || 'published']}</option>)}
                  </select>
                </label>
                <div className="st-tags">
                  {TAGS.map((t) => (
                    <button key={t.id} className="st-tag" disabled={busy || !prompt}
                      onClick={() => run(async () => {
                        await sendFeedback(entry.char, [t.id], feedbackFile || undefined)
                        setPrompt(await getPrompt(entry.char)); setCopiedHash('')
                        await reload(); flash('已記下；按重新生成，讓 AI 根據回饋重設計')
                      })}>
                      {t.label}
                    </button>
                  ))}
                </div>
                {!!entry.feedback?.length && (
                  <div className="st-fb">
                    {entry.feedback.slice(-6).reverse().map((f, i) => (
                      <span key={i}>{f.tags.map((t) => TAGS.find((x) => x.id === t)?.label ?? t).join(' ')}</span>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {toast && <div className="st-toast">{toast}</div>}
    </div>
  )
}
