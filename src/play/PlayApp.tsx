import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Library, Progress } from '../types'
import { getLibrary } from '../lib/api'
import { taiwanDay, starIndex } from '../../shared/domain.mjs'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'
import { browseCharacters } from '../../shared/selection.mjs'
import { hasPick, matchesPick, togglePick, type ZhuyinPick } from '../../shared/zhuyin.mjs'
import { hasMovie } from '../anim/clips'
import { applyEvent, replayPending, queueEvent, flushEvents, type PlayEvent } from '../lib/playQueue'
import { arrive } from '../lib/sfx'
import { pick } from '../lib/random'
import { Confetti } from './ui'
import Home, { type ExploreMemo } from './Home'
import Viewer from './Viewer'
import { Ride } from './Train'
import { setParts, setSounds } from './parts'
import { groupMovies, hueMap, type WordGroup } from './words'
import { starCaps } from './stars'
import { hasSeen, markSeen } from './seen'
import { pathDone, todayPath } from './today'
import { PARTNERS, partnerCount, serveNextWith, type Partner } from './partners'
import Chest from './Chest'
import Crown from './Crown'
import DayCard from './DayCard'
import { useCelebrationsHeld } from './hold'
import Stage, { useStagePointer } from './Stage'
import type { SceneId } from './stageScenes'
import { recentMade } from './magicWorld'
import { GAMES, gameById, type GameContext, type NewEvent } from './games'
import { useRoute, type Route } from './route'
import { STANDALONE } from '../lib/target'
import { hasPlayerName } from '../lib/playerName'
import { FirstName } from './NameForm'
import DeviceParent from './DeviceParent'
import { SKIM, booksRead, guideFor } from './guide'
import { FEW_OPEN } from './stories'
import { guideOff, setGuideOff } from '../lib/guideSwitch'
import { useNudge } from './useNudge'
import './play.css'

export type Filter = 'all' | 'video' | 'unwatched' | 'full'
const EMPTY: Progress = { watched: {} }

/**
 * 孩子端的外框：載入字庫與進度、決定現在在哪個畫面（首頁或 games.tsx 裡的某個遊戲）、
 * 字卡與字火車蓋在上面播。記紀錄都走 record，離線時畫面先動、之後再補送。
 */
export default function PlayApp() {
  const [lib, setLib] = useState<Library | null>(null)
  const [progress, setProgress] = useState<Progress>(EMPTY)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  /** 注音找字（ZhuyinPad.tsx）：null 是鍵盤收著；開著時是每一組選了哪個符號。放這裡是因為字卡清單要照它篩 */
  const [zhuyin, setZhuyin] = useState<ZhuyinPick | null>(null)
  /**
   * 首頁是在「自己逛逛」還是「今天的路」。放這裡不放 Home：進遊戲時 Home 整個卸載，
   * 狀態放在 Home 裡的話，從自己逛逛點了故事屋、按返回，就被丟回今天的路（爸爸 2026-11-24 回報的）。
   * 從哪裡出發就回哪裡：自己逛逛出發的回自己逛逛，今天的路出發的回今天的路。重新整理就回今天的路，不存起來。
   */
  /** 首頁停在哪一面：今天的路（true）、大冒險（false）；沒選過就照他讀過幾本書決定（roadOpen） */
  const [road,setRoad]=useState<boolean>()
  /** 第一次打開剛填好名字：名字的家要照新名字重排 */
  const [named,setNamed]=useState(false)
  const [explore, setExplore] = useState(false)
  /** 自己逛逛捲到哪、剛剛點了哪一格遊戲：Home 卸載又掛回來時照這個還原（Home.tsx 的 ExploreMemo） */
  const exploreMemo = useRef<ExploreMemo>({ top: 0, shelf: 0, place: '' })
  const [error, setError] = useState('')
  const [syncError, setSyncError] = useState(false)
  const { route, go, back } = useRoute()
  const game = gameById(route.screen)
  const screen = game ? route.screen : 'home'
  // 這個畫面的景（games.tsx 每一筆的 scene），首頁有自己的
  const scene: SceneId = game ? game.scene ?? 'meadow' : 'home'
  const active = route.char ?? null
  const ride = route.ride ?? null
  const home = useRef<HTMLDivElement>(null)
  useStagePointer()
  // 走進一個地方響那個地方的小旋律（第一次打開不響：還沒有人碰過畫面，瀏覽器也不讓出聲）
  const arrived = useRef(false)
  useEffect(() => {
    if (arrived.current) arrive(scene)
    arrived.current = true
  }, [screen])
  const lastActive = useRef<string | null>(null)

  // 觀看層開著時，背後的字庫要完全退出（不能被 Tab 進去、讀屏也不該唸）；關閉後回到剛才那張字卡
  useEffect(() => {
    const el = home.current as (HTMLDivElement & { inert?: boolean }) | null
    if (el) el.inert = Boolean(active || ride)
    if (active) { lastActive.current = active; return }
    const char = lastActive.current
    lastActive.current = null
    if (!char || !el) return
    const card = el.querySelector<HTMLButtonElement>(`.card[data-char="${CSS.escape(char)}"]`)
    if (card) {
      card.scrollIntoView({ block: 'nearest' })
      card.focus({ preventScroll: true })
    } else {
      el.querySelector<HTMLButtonElement>('.chip[aria-pressed="true"]')?.focus()
    }
  }, [active, ride])

  const sync = useCallback(() => {
    flushEvents().then(() => setSyncError(false)).catch(() => setSyncError(true))
  }, [])

  useEffect(() => {
    let again = 0, gone = false
    const load = () => getLibrary().then((l) => {
      setParts(l.parts)
      setSounds(l.characters)
      setLib(l)
      setProgress(replayPending({ ...EMPTY, ...l.progress }, l.progress.completedEvents))
      sync()
    }).catch(() => {
      if (gone) return
      // 他讀不懂這行字、也不會重新整理：每三秒自己再試，Mac 睡醒、Wi-Fi 慢半拍都會自己好
      setError('連不上，正在再試一次…（請確認 Mac 開著、服務有啟動）')
      again = window.setTimeout(load, 3000)
    })
    void load()
    window.addEventListener('online', sync)
    return () => { gone = true; clearTimeout(again); window.removeEventListener('online', sync) }
  }, [sync])

  /** 他在詞語拼圖拼過的詞（字卡頁的語詞旁邊標拼圖） */
  const puzzled = useMemo(() => new Set(Object.keys(progress.puzzles || {})), [progress.puzzles])
  // 有影片（含動畫）的字排在前面，而且照 words.ts 排成一個個詞；上一個／下一個也照這個順序走
  const { all, groups, hues } = useMemo(() => {
    const visible = browseCharacters(lib?.characters || [])
    const groups = groupMovies(visible.filter(hasMovie))
    return { groups, hues: hueMap(groups), all: [...groups.flatMap((g) => g.items), ...visible.filter((c) => !hasMovie(c))] }
  }, [lib, named])
  // 他在字火車組的詞，新的在前；詞裡有字被藏起來或拿掉影片就先不放
  const mine = useMemo<WordGroup[]>(() => {
    const byChar = new Map(groups.flatMap((g) => g.items).map((c) => [c.char, c]))
    return Object.entries(progress.words || {}).sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]))
      .map(([text]) => ({ key: text, label: '🚂 我接的', mine: true, items: [...text].map((ch) => byChar.get(ch)!) }))
      .filter((g) => g.items.every(Boolean))
  }, [groups, progress.words])
  // 每個字幾顆星：整份紀錄只掃一遍，字卡與總數共用（shared/domain.mjs 的 STAR_DEEDS）
  const stars = useMemo(() => starIndex(progress), [progress])
  const starTotal = useMemo(() => [...stars.values()].reduce((sum, n) => sum + n, 0), [stars])
  // 每個字最多幾顆：字庫變了才要重算（拆字表與語詞都跟著字庫走）
  const caps = useMemo(() => starCaps(all), [all])

  /** 星星集滿的字（caps 是每個字做得到幾顆，stars.ts） */
  const isFull = useCallback((char: string) => {
    const got = stars.get(char) || 0
    return got > 0 && got >= (caps.get(char) ?? 5)
  }, [stars, caps])
  const fullCount = useMemo(() => all.filter((c) => isFull(c.char)).length, [all, isFull])
  // 搜尋，或「還沒看過／集滿星星」這兩個篩選時字卡平鋪；其他時候照詞組排（下面 groups 那個 prop）
  // pool 是還沒照注音篩的清單：注音鍵盤照它算哪幾顆按得下去，跟字卡牆是同一份，才不會按出 0 個字
  const pool = useMemo(() => {
    const q = query.trim().toLowerCase()
    const keep = (c: typeof all[number]) =>
      filter === 'all' ? true
      : filter === 'video' ? hasMovie(c)
      : filter === 'full' ? isFull(c.char)
      : !progress.watched[c.char]
    return all.filter((c) => keep(c) &&
      (!q || q.includes(c.char) || c.zhuyin.includes(q) || c.meaning.toLowerCase().includes(q)))
  }, [all, query, filter, progress, isFull])
  const zhuyinOn = Boolean(zhuyin && hasPick(zhuyin))
  const items = useMemo(() => (zhuyin && zhuyinOn ? pool.filter((c) => matchesPick(c.zhuyin, zhuyin)) : pool), [pool, zhuyin, zhuyinOn])

  // 星星可能在任何一個遊戲裡拿到（看完影片、憑記憶寫出來、餵怪獸認出來、在詞裡讀到、找到它的家），
  // 所以「拿到了！」這一下放在最外框，一個地方管全部，遊戲本身不用各做一次。
  const [pop, setPop] = useState<{ key: number; icon: string; text: string; big: boolean } | null>(null)
  /** 星星集滿一段，開出一位新夥伴（partners.ts） */
  const [chest, setChest] = useState<Partner | null>(null)
  /** 一個字的星星集滿了：加冕（Crown.tsx）。跟寶箱同時發生就排在寶箱後面 */
  const [crown, setCrown] = useState<{ char: string; stars: number } | null>(null)
  /** 今天的路走完：今日戰報（DayCard.tsx） */
  const [day, setDay] = useState(false)
  /** 首頁今天的路兩旁站著他最近在魔法筆變出來的東西，點了去魔法筆（magicWorld.ts 的 recentMade） */
  const madeByHim = useMemo(() => recentMade(progress.town || {}, (c) => all.find((e) => e.char === c)?.emoji, 2, progress.fused), [progress.town, progress.fused, all])
  /** 魔法筆一輪還在演（hold.ts）：加冕、寶箱、戰報等它演完再出來 */
  const held = useCelebrationsHeld()
  // 今天的路（today.ts）：走完要慶祝一次
  const path = useMemo(() => todayPath(all, progress), [all, progress])
  // 新來的孩子先帶路（guide.ts）；more 是今天走完了還想再來一章，再讀完一本就收回去
  const [more, setMore] = useState(0)
  const [off, setOff] = useState(guideOff)
  const reads = booksRead(progress)
  const guide = useMemo(() => off ? undefined : guideFor(all, progress, { more: more === reads && more > 0, feed: partnerCount(starTotal) > 1 }), [all, progress, more, reads, off, starTotal])
  /** 帶路的五天，加上之後書還讀得不多的頭幾週：停著不動照樣提醒，寶箱不打斷故事，新字一個接一個 */
  const early = Boolean(guide) || reads < FEW_OPEN
  useNudge(early)
  const setGuide = (on: boolean) => { setOff(!on); void setGuideOff(!on).catch(() => {}) }
  // 平常的首頁是大冒險；書還讀得不多的孩子停在今天的路，那裡一直看得到下一步
  const roadOpen = !guide && (road ?? reads < FEW_OPEN)
  const walked = !guide && pathDone(path)
  const before = useRef<{ stars: Map<string, number>; total: number; walked: boolean } | null>(null)
  useEffect(() => {
    // 字庫還沒載到的時候 progress 是空的，整份進度一進來會看起來像「剛剛拿到兩百顆星」
    if (!lib) return
    const was = before.current
    before.current = { stars, total: starTotal, walked }
    // 第一次拿到真的進度：這些星星是以前拿的，不是現在拿到的，不慶祝
    if (!was) return
    // 剛剛哪個字多拿了一顆星，那一顆有沒有把它集滿
    const got = [...stars].find(([char, n]) => n > (was.stars.get(char) || 0))
    const full = got && got[1] >= (caps.get(got[0]) ?? 5)
    // 集滿一個字跟開寶箱一樣大，各有各的畫面；同一下兩件事都發生就先演寶箱，關掉再演加冕
    if (full) setCrown({ char: got[0], stars: got[1] })
    if (partnerCount(starTotal) > partnerCount(was.total)) {
      setChest(PARTNERS[partnerCount(starTotal) - 1])
      return
    }
    if (full) return
    if (walked && !was.walked) {
      // 不只放彩帶：一張「今天的字」卡，他今天碰過的字一個個飛進來（DayCard 自己唸「今天的路走完了」）
      setDay(true)
      return
    }
    if (!got) return
    setPop({ key: Date.now(), icon: '⭐', text: `「${got[0]}」拿到一顆星星！`, big: false })
  }, [stars, starTotal, caps, lib, walked])
  useEffect(() => {
    if (!pop) return
    const t = setTimeout(() => setPop(null), pop.big ? 3200 : 2200)
    return () => clearTimeout(t)
  }, [pop])

  // 今天看過幾個「不同的字」：重播同一個字不會多一顆星，鼓勵他往下一個字走
  const todayCount = useMemo(() => {
    const today = taiwanDay()
    return Object.values(progress.watched).filter((w) => taiwanDay(w.last) === today).length
  }, [progress])

  // ---------- 去哪裡 ----------
  const here: Route = { screen }
  /** 開一個字：已經開著別的字（上一個／下一個）就換掉，不要讓返回鍵一個一個退 */
  const open = useCallback((char: string) => go({ screen, char }, { replace: Boolean(active) }), [go, screen, active])
  const close = () => back(here)
  const startRide = useCallback((text: string) => go({ screen, ride: text }), [go, screen])
  /** 哪些新遊戲他已經進去過（首頁的 🆕 要不要亮）。放 state 才會在他進去之後馬上熄掉 */
  const [seen, setSeen] = useState<string[]>(() => GAMES.filter((g) => g.fresh && hasSeen(g.id)).map((g) => g.id))
  /** 進一個遊戲：記下他來過（🆕 熄掉），want 是「為了哪個字來的」（字卡上的「去 →」） */
  const enter = (id: string, want?: string, replace = false) => {
    markSeen(id)
    setSeen((s) => (s.includes(id) ? s : [...s, id]))
    go({ screen: id, ...(want ? { want } : {}) }, { replace })
  }
  const toScreen = (id: string) => enter(id)
  const reset = () => { setQuery(''); setFilter('all'); setZhuyin(null) }
  /** 打開或收起自己逛逛：換一面就從頭開始（捲動歸零）；收起來時搜尋、篩選、注音一起清掉 */
  const showExplore = (open: boolean) => {
    exploreMemo.current = { top: 0, shelf: 0, place: '' }
    setExplore(open)
    if (!open) reset()
  }

  // 選擇困難時的出口：優先給還沒看過的字，都看過了就在目前清單裡隨機
  const surprise = useCallback(() => {
    const pool = items.filter((c) => !progress.watched[c.char])
    const from = pool.length ? pool : items
    if (from.length) open(pick(from).char)
  }, [items, progress, open])

  // ---------- 記紀錄 ----------
  const record = useCallback((event: NewEvent) => {
    const full = { id: crypto.randomUUID(), at: new Date().toISOString(), ...event } as PlayEvent
    queueEvent(full)
    setProgress((p) => applyEvent(p, full))
    sync()
  }, [sync])

  if (!lib) return <div className="boot">{error || '載入中…'}</div>
  if (STANDALONE && !hasPlayerName()) return <div className="play"><Stage scene="home" /><FirstName onDone={() => setNamed(true)} /></div>

  const entry = all.find((c) => c.char === active)
  const index = items.findIndex((c) => c.char === active)
  /** 頭幾週寶箱、加冕等他回到首頁再開：讀到一半跳出來，按了「去找牠」故事就斷了 */
  const later = early && (screen !== 'home' || Boolean(entry))
  // 帶路時從首頁打開的是這一章的字：看完直接接下一個字，最後一個接故事；從玩具裡打開的看完就回去
  const chapter = guide && screen === 'home' && (guide.step === 'learn' || guide.step === 'read') && guide.chars.some((c) => c.char === active)
  const rest = chapter ? guide.chars.filter((c) => !c.done && c.char !== active) : []
  // 帶路結束的頭幾週，從今天的路打開的新朋友照前五天的樣子：看完接下一個，最後一個看完回到路上（原本要從兩顆返回鍵裡猜一顆）
  const friends = path.find((s) => s.id === 'new')?.chars ?? []
  const friendsLeft = friends.filter((c) => c !== active && !progress.watched[c])
  const lesson = guide ? (chapter ? {
    skim: SKIM.has(active ?? ''), left: rest.length, praise: rest.length ? FIXED_LINES.guideNextChar : FIXED_LINES.guideLastChar, next: rest.length ? '下一個字' : '📖 讀故事',
    onNext: () => rest.length ? go({ screen: 'home', char: rest[0].char }, { replace: true }) : enter('story', guide.book.story.id, true),
  } : { next: '看完了', onNext: close })
    : early && roadOpen && !explore && screen === 'home' && active && friends.includes(active) ? {
      left: friendsLeft.length, praise: friendsLeft.length ? FIXED_LINES.guideNextChar : FIXED_LINES.guideFriends, next: friendsLeft.length ? '下一個字' : '看完了',
      onNext: () => friendsLeft.length ? go({ screen: 'home', char: friendsLeft[0] }, { replace: true }) : close(),
    } : undefined
  const ctx: GameContext = {
    library: all, groups, hues, stars: starTotal, savedWords: mine.map((g) => g.key), progress, focus: path.flatMap((s) => s.chars), record, open, ride: startRide, guided: Boolean(guide),
    back: () => back({ screen: 'home' }), go: enter, want: route.want, path: guide ? [] : path,
    // 從遊戲走到下一站：換掉這個遊戲（返回鍵回首頁，不是回剛剛玩完的遊戲）；開字就開在首頁上面
    walk: (next) => {
      if (!next) back({ screen: 'home' })
      else if (next.kind === 'char') go({ screen: 'home', char: next.char }, { replace: true })
      else if(next.id==='home'){
        setRoad(undefined)
        showExplore(false)
        go({screen:'home'},{replace:true})
      } else enter(next.id, next.want, true)
    },
  }

  return (
    // 頭幾週除了首頁都用帶路的樣子：不管在哪個畫面，橘色那顆就是下一步（guide.css）
    <div className={'play' + (guide || lesson || (early && screen !== 'home') ? ' guided' : '')}>
      {/* 底下那片景（stageScenes.ts）；自己畫背景的遊戲（games.tsx 的 ownStage）不放 */}
      {!game?.ownStage && <Stage scene={scene} />}
      <div className="screen" ref={home}>
        {/*
          key 帶上 want：他已經站在這個遊戲裡、從字卡點「去 →」進來的時候，
          畫面沒有換、遊戲不會重新掛載，第一題就不會換成他要的那個字。
        */}
        {game ? <div className="scene-enter" key={`${screen}:${route.want ?? ''}`}>{game.render(ctx)}</div> : (
          <Home
            items={items}
            groups={!query.trim() && !zhuyinOn && (filter === 'all' || filter === 'video') ? [...groups.filter((g) => g.pin), ...mine, ...groups.filter((g) => !g.pin)] : null}
            total={all.length}
            watched={progress.watched}
            progress={progress}
            stars={stars}
            starCaps={caps}
            allHaveMovies={all.length > 0 && all.every(hasMovie)}
            starTotal={starTotal}
            fullCount={fullCount}
            todayCount={todayCount}
            query={query}
            onQuery={setQuery}
            filter={filter}
            onFilter={setFilter}
            onPick={open}
            onSurprise={surprise}
            onReset={reset}
            road={roadOpen} setRoad={setRoad}
            explore={explore}
            onExplore={showExplore}
            exploreMemo={exploreMemo}
            zhuyin={zhuyin}
            zhuyinPool={pool}
            // 打開鍵盤時打字搜尋與篩選歸零：鍵盤是照整個字庫找，篩選列在鍵盤開著時也收起來
            onZhuyinToggle={() => { if (zhuyin) setZhuyin(null); else { setQuery(''); setFilter('all'); setZhuyin({}) } }}
            onZhuyinPick={(sym) => setZhuyin((z) => togglePick(z || {}, sym))}
            onZhuyinClear={() => setZhuyin({})}
            // 遊戲架照 GAMES 的順序排（他最常玩的在前面，games.tsx）
            places={GAMES.map((g) => ({ id: g.id, icon: g.icon, title: g.title, subtitle: g.subtitle(progress), fresh: Boolean(g.fresh) && !seen.includes(g.id), poster: g.poster?.(all, progress) }))}
            onScreen={toScreen}
            onRide={startRide}
            path={path}
            walked={walked}
            made={madeByHim}
            guide={guide}
            early={early} covered={Boolean(entry || ride || chest || crown)}
            onMore={() => setMore(reads)}
            // 說了「整座樂園都打開了」，按下去就要看得到整架玩具；之後每天打開是今天的路
            onOpenAll={() => { setGuide(false); showExplore(true) }}
            parentPanel={(onClose) => <DeviceParent library={all} progress={progress} guided={Boolean(guide)} onGuide={setGuide} onClose={onClose} />}
            onGo={(go) => {
              if (!go) surprise()
              else if (go.kind === 'char') open(go.char)
              else enter(go.id, go.want)
            }}
          />
        )}
      </div>
      {entry && (
        <Viewer
          key={entry.char}
          entry={entry}
          count={progress.watched[entry.char]?.count || 0}
          resident={progress.town?.[entry.char]}
          library={all}
          hues={hues}
          puzzled={puzzled}
          progress={progress}
          prev={index > 0 ? items[index - 1] : undefined}
          next={index >= 0 && index < items.length - 1 ? items[index + 1] : undefined}
          onGo={(c) => open(c.char)}
          onJump={open}
          onClose={close}
          // 「回影片字卡」要看得到影片字卡：字卡牆只在自己逛逛，所以一定落在自己逛逛（從遊戲裡開的字也一樣）
          onBrowseVideos={() => { reset(); setFilter('video'); showExplore(true); go({ screen: 'home' }, { replace: true }) }}
          onComplete={(e, id) => record({ char: e.char, id })}
          onTraced={(e, strokes, blind) => record({ kind: 'trace', char: e.char, strokes, ...(blind ? { blind: true } : {}) })}
          onTown={() => go({ screen: 'town' }, { replace: true })}
          onGame={(id, want) => enter(id, want, true)}
          guide={lesson}
        />
      )}
      {ride && (
        <Ride key={ride} text={ride} library={all} hues={hues}
          onWatched={(c) => record({ char: c.char })}
          onClose={close}
          onBuild={() => go({ screen: 'train' }, { replace: true })} />
      )}
      {chest && !held && !later && <Chest partner={chest} onClose={() => setChest(null)}
        onGo={() => { serveNextWith(chest.id); setChest(null); enter('feed') }} />}
      {crown && !chest && !held && !later && <Crown char={crown.char} stars={crown.stars} onClose={() => setCrown(null)} />}
      {/* 戰報等他關掉字卡再出來：走完的那一下常常是在字卡上（看完第二個新字），蓋上去會打斷描字 */}
      {day && !(chest && !later) && !(crown && !later) && !held && !entry && !ride && <DayCard progress={progress} onClose={() => setDay(false)} />}
      {pop && !chest && !crown && (
        <>
          {/* 彩帶要從整個畫面的頂端灑下來，所以不能包在那顆小藥丸裡 */}
          {pop.big && <div className="star-rain" aria-hidden><Confetti /></div>}
          <div className={'star-pop' + (pop.big ? ' full' : '')} key={pop.key} role="status">
            <span className="pop-star" aria-hidden>{pop.icon}</span>
            <b>{pop.text}</b>
          </div>
        </>
      )}
      {syncError && <button className="sync-note" onClick={sync}>玩的紀錄先存在這台裝置，點這裡再存一次</button>}
    </div>
  )
}

