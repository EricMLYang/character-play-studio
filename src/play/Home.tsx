import {dailyGags} from './storyShelf'
import {taiwanDay} from '../../shared/domain.mjs'
import { Launch } from './adventure/Adventure'
import { questWant } from '../../shared/adventures.mjs'
import { GAGS } from '../../shared/gags.mjs'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { CharEntry, Progress } from '../types'
import { hasMovie } from '../anim/clips'

import { audioContext, tap } from '../lib/sfx'
import { preloadVoice, sayAll } from '../lib/audio'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'
import type { Filter } from './PlayApp'
import { hueMap, type WordGroup } from './words'
import { currentStop, type Stop, type StopGo } from './today'
import { nextPartner, STARS_PER } from './partners'
import Mine from './Mine'
import Buddy, { useReaction } from './Buddy'
import { emojiArt } from './ui'
import GuideBoard from './GuideBoard'
import type { Guide } from './guide'
import { playerName } from '../lib/playerName'
import { STANDALONE } from '../lib/target'
import ZhuyinPad, { ZhuyinMarked, ZhuyinOpen } from './ZhuyinPad'
import { hasPick, pickText, type ZhuyinPick } from '../../shared/zhuyin.mjs'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '🌈 全部字卡' },
  { id: 'video', label: '🎬 有影片' },
  { id: 'unwatched', label: '✨ 還沒看過' },
  // 集滿星星的字：一個都還沒有的時候不出現，不然是一個永遠按了只會空的按鈕
  { id: 'full', label: '👑 集滿星星' },
]

/**
 * 自己逛逛捲到哪：字卡牆往下捲了多少、遊戲架（手機上會橫捲）往右捲了多少、剛剛點進去的是哪一格遊戲。
 * 進遊戲時 Home 整個卸載，這份放在 PlayApp，回來掛上時照它還原——他從故事屋回來，還是在剛剛那個位置。
 */
export type ExploreMemo = { top: number; shelf: number; place: string }

export default function Home({
  items, groups, total, watched, progress, stars, starCaps, allHaveMovies, starTotal, fullCount, todayCount, query, onQuery, filter, onFilter, onPick, onSurprise, onReset, places, onScreen, onRide, path, walked, onGo, made = [],
  zhuyin = null, zhuyinPool = [], onZhuyinToggle, onZhuyinPick, onZhuyinClear,
  explore, onExplore, exploreMemo, road, setRoad, guide, early, covered, onMore, onOpenAll, parentPanel,
}: {
  /** 新來的孩子（guide.ts）：首頁只放下一步，其他入口先收起來 */
  guide?: Guide
  /** 字卡蓋在上面（帶路的首頁先不講話） */
  covered: boolean
  /** 頭幾週（PlayApp 的 early） */
  early: boolean
  onMore: () => void
  onOpenAll: () => void
  /** 單機版的家長面板（DeviceParent），長按 👪 打開 */
  parentPanel: (onClose: () => void) => ReactNode
  /** 在自己逛逛（true）還是今天的路（false）。狀態在 PlayApp：進遊戲再回來要留著 */
  explore: boolean
  /** 打開／收起自己逛逛（收起來時 PlayApp 會把搜尋、篩選、注音清掉） */
  road: boolean
  /** 不給就回到這個孩子平常的首頁（PlayApp 決定是哪一面） */
  setRoad: (open?:boolean)=>void
  onExplore: (open: boolean) => void
  exploreMemo: { current: ExploreMemo }
  /** 他最近在魔法筆變出來的東西（magicWorld.ts 的 recentMade）：站在今天的路兩旁，點了去魔法筆 */
  made?: { char: string; emoji: string }[]
  items: CharEntry[]
  /** 有給就把字卡一個詞一個詞排；搜尋或「還沒看過」時是 null，照清單平鋪 */
  groups: WordGroup[] | null
  total: number
  watched: Progress['watched']
  /** 每個字收集到幾顆星（shared/domain.mjs 的 starIndex），字卡左下角那一排 */
  stars: Map<string, number>
  /** 每個字最多幾顆（stars.ts 的 starCaps）：拿不到的那顆不算，不然永遠差一顆 */
  starCaps: Map<string, number>
  /** 每個字都有影片或動畫：這樣「🎬 有影片」篩出來跟全部一樣，那一格就收起來 */
  allHaveMovies: boolean
  /** 整個樂園總共幾顆星 */
  starTotal: number
  /** 已經集滿星星的字有幾個（0 就不顯示那個篩選） */
  fullCount: number
  todayCount: number
  query: string
  onQuery: (q: string) => void
  filter: Filter
  onFilter: (f: Filter) => void
  onPick: (char: string) => void
  onSurprise: () => void
  onReset: () => void
  /** 「自己逛逛」裡可以去的地方（games.tsx 的 GAMES） */
  places: { id: string; icon: string; title: string; subtitle: string; fresh: boolean; poster?: { src: string; title: string; want: string } }[]
  onScreen: (id: string) => void
  /** 坐一次他自己接的字火車；名字那組也用它把三集連著播 */
  onRide: (text: string) => void
  /** 他的進度，給「我的東西」用 */
  progress: Progress
  /** 今天的路（today.ts）：打開就在這裡，五站走完就結束 */
  path: Stop[]
  walked: boolean
  onGo: (go: StopGo) => void
  /** 注音找字（ZhuyinPad.tsx）：null 是鍵盤收著，開著時是每一組選了哪個符號（狀態在 PlayApp） */
  zhuyin?: ZhuyinPick | null
  /** 還沒照注音篩的字卡：鍵盤照它算哪幾顆按得下去 */
  zhuyinPool?: CharEntry[]
  onZhuyinToggle?: () => void
  onZhuyinPick?: (sym: string) => void
  onZhuyinClear?: () => void
}) {
  const [mine, setMine] = useState(false)
  /** 家長面板開著 */
  const [parent, setParent] = useState(false)
  /** 骰子正在轉（轉完才開那個字） */
  const [rolling, setRolling] = useState(false)
  /*
   * 自己逛逛（explore）：字卡牆、搜尋、遊戲入口都還在，收在路的後面。
   * 他想重看「叫」的影片隨時可以，只是打開來不再是兩百多張字卡攤開讓他挑
   */
  /** 注音鍵盤開著（開著的時候篩選列、遊戲架收起來，找到的字卡緊接在鍵盤下面） */
  const pad = explore && Boolean(zhuyin)
  /** 有選注音：字卡平鋪、注音放大標色 */
  const marked = pad && hasPick(zhuyin)
  const gridKey = groups ? 'grouped' : marked ? pickText(zhuyin) : 'list'
  const grid = useRef<HTMLDivElement>(null)
  const shelf = useRef<HTMLElement>(null)
  /*
   * 從遊戲回來（Home 重新掛上）：字卡牆捲回原本的位置、遊戲架捲到剛剛那一格、焦點放回那一格。
   * 之後字卡牆換一份（注音選了別的、詞組換平鋪）就記下新的位置，不然回來會捲到一個不相干的地方。
   */
  const restored = useRef(false)
  useLayoutEffect(() => {
    const memo = exploreMemo.current
    if (restored.current) { memo.top = grid.current?.scrollTop ?? 0; return }
    restored.current = true
    if (!explore) return
    if (grid.current) grid.current.scrollTop = memo.top
    const row = shelf.current
    if (!row) return
    row.scrollLeft = memo.shelf
    const tile = memo.place ? row.querySelector<HTMLButtonElement>(`.place-${CSS.escape(memo.place)}`) : null
    memo.place = ''
    if (!tile) return
    // 手機上遊戲架是橫捲的：那一格在畫面外就捲過去（只捲這一排，不用 scrollIntoView，它會連字卡牆一起捲）
    if (tile.offsetLeft + tile.offsetWidth > row.scrollLeft + row.clientWidth || tile.offsetLeft < row.scrollLeft) row.scrollLeft = tile.offsetLeft - 14
    tile.focus({ preventScroll: true })
  }, [gridKey, explore])

  // 同一個詞的字卡用同一個顏色，孩子一眼看得出哪幾張是一起的
  /**
   * 這個篩選現在有沒有用：篩出來跟「全部字卡」一樣就等於沒作用，不要白佔一格
   * （手機上那一排本來就擠）。兩個會變的：集滿星星的字還是 0 個、以及每個字都有影片或動畫
   * （現在 249 個字都有，「有影片」就沒意義了；之後加了還沒有素材的字它會自己回來）。
   * 正在用的那個一定留著，不然按下去它就消失了。
   */
  const useful = (f: { id: Filter }) =>
    f.id === filter ? true
    : f.id === 'full' ? fullCount > 0
    : f.id === 'video' ? !allHaveMovies
    : true

  const card = (c: CharEntry, hue: number, i: number) => {
    const count = watched[c.char]?.count || 0
    const video = hasMovie(c)
    const got = stars.get(c.char) || 0
    const cap = starCaps.get(c.char) ?? 5
    const full = got > 0 && got >= cap
    // 只差一顆就集滿：字卡上留一顆亮的空星，從一整片字卡裡看得出「這幾張快好了」
    const nearly = !full && got > 0 && got + 1 === cap
    return (
      <button
        key={c.char}
        data-char={c.char}
        className={'card' + (video ? ' card-video' : '') + (full ? ' card-full' : '') + (nearly ? ' card-nearly' : '')}
        style={{ ['--hue' as any]: `var(--c${hue})`, ['--i' as any]: i }}
        aria-label={`看「${c.char}」${video ? '，有影片' : ''}${count ? `，看過 ${count} 次` : ''}${got ? `，${got} 顆星星${nearly ? '，只差一顆就集滿' : ''}` : ''}`}
        onClick={() => { tap(); onPick(c.char) }}
      >
        <span className="card-emoji" aria-hidden="true">{c.emoji || '✨'}</span>
        <span className="card-char">{c.char}</span>
        <span className="card-zhuyin">{marked ? <ZhuyinMarked zhuyin={c.zhuyin} pick={zhuyin!} /> : c.zhuyin}</span>
        {(video || GAGS.some(g => g.char === c.char)) && <span className="card-badge" aria-hidden="true">
          {GAGS.some(g => g.char === c.char) && '🧪'}{video && '▶ 影片'}
        </span>}
        {count > 0 && <span className="card-count">看過 {count} 次</span>}
        {/* 集滿了就只戴皇冠：五顆星加皇冠會跟「看過 N 次」擠在一起 */}
        {got > 0 && (
          <span className={'card-stars' + (full ? ' crowned' : '')} aria-hidden="true">
            {full ? <span className="card-crown">👑</span>
              : Array.from({ length: got }, (_, n) => <span key={n} style={{ ['--i' as any]: n }}>⭐</span>)}
            {nearly && <span className="card-star-left" style={{ ['--i' as any]: got }}>⭐</span>}
          </span>
        )}
      </button>
    )
  }

  // 他自己接的詞：每節車廂保留那個字在原本的詞裡的顏色（跟字火車貨架一樣），原本的詞照舊依序配色
  // 釘在最前面的詞（名字）排在他接的詞前面，配色要扣掉中間那幾組
  const experiments = dailyGags(GAGS.filter(g => items.some(c => c.char === g.char)),progress,taiwanDay())
  const mineCount = groups?.filter((g) => g.mine).length || 0
  const pinCount = groups?.filter((g) => g.pin).length || 0
  const hueOf = hueMap(groups || [])
  const hueIn = (g: WordGroup, gi: number, c: CharEntry) =>
    g.key === 'more' ? c.priority % 8 : g.mine ? hueOf.get(c.char) ?? 0 : (gi < pinCount ? gi : gi - mineCount) % 8

  return (
    <div className={'home' + (!explore && !road ? ' quest-home':'') + (explore ? ' exploring' : '') + (pad ? ' zy-on' : '')}>
      {mine && (
        <Mine progress={progress} stars={starTotal} fullCount={fullCount}
          onClose={() => { tap(); setMine(false) }}
          // 「星星集滿的字」是字卡牆的篩選：字卡牆只在自己逛逛，從今天的路打開的也要走過去
          onGo={(where) => { setMine(false); if (where === 'full') { if (!explore) onExplore(true); onFilter('full') } else onScreen(where) }} />
      )}
      {/*
        自己逛逛由上到下四層，每一層是什麼要一眼分得出來（爸爸 2026-11-24：原本一整片差不多大的東西，太滿、不好挑）：
        頂列（標題、星星、回今天的路、家長）→ 遊戲架（遊戲方塊）→ 找字工具列（左邊給孩子、右邊給家長）→ 字卡牆。
      */}
      <header className="home-bar">
        <h1 className="home-title">{guide ? `${playerName()}的字字樂園` : '字字樂園'}</h1>
        {/* 星星存摺縮成頂列一顆：點了一樣打開「我的東西」 */}
        {(explore || !road) && <StarBank total={starTotal} onOpen={() => { tap(); setMine(true) }} />}
        {!guide && <button className="chip explore-toggle" aria-pressed={explore} onClick={() => { tap(); setRoad();onExplore(!explore) }}>
          {explore ? '🌈 回首頁' : '🎲 自己逛逛'}
        </button>}
        {!explore && road && <button className="chip" onClick={()=>setRoad(false)}>🌈 大冒險</button>}
        <ParentGate open={parent} onOpen={setParent} panel={parentPanel} />
      </header>

      {guide && <GuideBoard guide={guide} library={items} progress={progress} quiet={covered || parent} onGo={onGo} onMore={onMore} onToy={onScreen} onOpenAll={onOpenAll}
        toys={guide.toys.flatMap((id) => places.filter((p) => p.id === id))} />}
      {!guide && !explore && !road && <Launch progress={progress} quiet={mine} onRoad={()=>setRoad(true)} onScreen={onScreen}
        posters={places.flatMap(p=>p.poster?[{id:p.id,...p.poster}]:[])} onPoster={(id,want)=>onGo({kind:'game',id,want})}
        onStart={id=>onGo({kind:'game',id:'adventure',want:questWant('home',id)})}/>}
      {!guide && !explore && road && (
        <PathBoard early={early} covered={covered || parent} stops={path} walked={walked} starTotal={starTotal} todayCount={todayCount} made={made}
          onGo={onGo} onMine={() => { tap(); setMine(true) }} onExplore={() => { tap(); onExplore(true) }} />
      )}

      {!guide && !explore && experiments.length > 0 && <nav className="gag-shortcuts" aria-label="搞怪字研究所">
        <button onClick={() => onScreen('gag')} aria-label="搞怪字研究所">🧪<b>搞怪字</b></button>
        {experiments.map(g => {
          const left = 3 - (progress.gags?.[g.char]?.counts.filter(Boolean).length ?? 0)
          return <button key={g.char} aria-label={`玩「${g.char}」，還差 ${left} 個發現`}
            onClick={() => { tap(); onGo({ kind: 'game', id: 'gag', want: g.char }) }}>
            {g.char}<small>{left || '✓'}</small>
          </button>
        })}
      </nav>}

      {/*
        遊戲架：一排的大方塊，圖示加名字就好（副標他讀不到，留在 aria-label 與 title 給大人）。
        順序就是 games.tsx 的 GAMES（他最常玩的在前面）。鍵盤開著時收起來，找到的字卡才緊接在鍵盤下面
      */}
      {explore && !pad && (
        <nav className="home-shelf" ref={shelf} aria-label="去玩" onScroll={(e) => { exploreMemo.current.shelf = e.currentTarget.scrollLeft }}>
          {places.map((p, i) => (
            <button key={p.id} className={`place place-${p.id}` + (p.fresh ? ' fresh' : '')} style={{ ['--i' as any]: i }}
              onClick={() => { tap(); exploreMemo.current.place = p.id; onScreen(p.id) }}
              aria-label={`${p.title}${p.fresh ? '（新的）' : ''}：${p.subtitle}`} title={p.subtitle}>
              <span className="place-icon" aria-hidden>{p.icon}</span>
              <b>{p.title}</b>
              {p.fresh && <span className="place-new" aria-hidden>🆕</span>}
            </button>
          ))}
        </nav>
      )}

      {/* 找字工具列：左邊兩顆大的給孩子，右邊小的、淡的給家長（打字搜尋、篩選、字數），窄的畫面家長那一組換到下一行 */}
      {explore && (
        <div className="home-find">
          <div className="home-find-kid">
            {onZhuyinToggle && <ZhuyinOpen open={pad} onToggle={onZhuyinToggle} />}
            {/* 還不會打字的孩子也要有一個「我不知道要看什麼」的出口。骰子先轉一下再開，那一下的期待就是它好玩的地方 */}
            <button className={'chip surprise' + (rolling ? ' rolling' : '')} disabled={!items.length || rolling}
              onClick={() => { tap(); setRolling(true); window.setTimeout(() => { setRolling(false); onSurprise() }, 420) }}>
              <span className="dice" aria-hidden>🎲</span> 隨便給我一個
            </button>
          </div>
          <div className="home-find-parent" role="group" aria-label="打字找字與篩選">
            <input
              className="search"
              type="search"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && items[0]) onPick(items[0].char) }}
              placeholder="輸入國字、注音或英文"
              aria-label="找字"
            />
            {!pad && (
              <div className="home-filters" aria-label="篩選">
                {FILTERS.filter(useful).map((f) => (
                  <button key={f.id} data-filter={f.id} className={'chip' + (filter === f.id ? ' on' : '')} aria-pressed={filter === f.id} onClick={() => onFilter(f.id)}>{f.label}</button>
                ))}
              </div>
            )}
            {/* 鍵盤開著時顯示區自己會說找到幾個字 */}
            {!pad && <span className="home-stat">{items.length === total ? `${total} 個字` : `${items.length} / ${total} 個字`}</span>}
          </div>
        </div>
      )}

      {pad && <ZhuyinPad pick={zhuyin!} pool={zhuyinPool} found={items.length} onPick={(sym) => onZhuyinPick?.(sym)} onClear={() => onZhuyinClear?.()} />}

      {explore && (groups ? (
        <div ref={grid} onScroll={(e) => { exploreMemo.current.top = e.currentTarget.scrollTop }} className="grid grouped" aria-label="字卡瀏覽">
          {[...groups, ...(filter === 'all' ? [{ key: 'more', label: '📚 更多字卡', items: items.filter((c) => !hasMovie(c)) }] : [])]
            .filter((g) => g.items.length)
            .map((g, gi) => (
              <div key={(g.mine ? 'mine:' : '') + g.key} className={'word' + (g.label ? ' word-theme' : '') + (g.mine ? ' word-mine' : '')}
                role="group" aria-label={g.mine ? `我接的「${g.key}」` : g.label || g.key}>
                {/*
                  詞組的標題就是「連著看」的按鈕：一節一節播完每個字，最後把整個詞唸一遍。
                  主題組（🔢 數一數、🌟 新來的字）不給播——那不是一個詞，而且十幾個字連著播太長。
                */}
                {g.mine || g.pin || (!g.label && g.items.length >= 2 && g.items.length <= 4) ? (
                  <button className="word-label word-ride" onClick={() => { tap(); onRide(g.key) }}
                    aria-label={g.label ? `連著看「${g.label}」` : `連著看「${g.key}」`}>
                    {g.label ?? g.key}<span className="word-ride-go" aria-hidden>▶</span>
                  </button>
                ) : g.label && <span className="word-label">{g.label}</span>}
                <div className="word-cards">{g.items.map((c) => card(c, hueIn(g, gi, c), items.indexOf(c)))}</div>
              </div>
            ))}
          {!items.length && <Empty total={total} query={query} filter={filter} onReset={onReset} />}
        </div>
      ) : (
        // 選的注音一變，key 跟著換：整片字卡重新掛上去，一張接一張再「跑出來」一次
        <div key={gridKey} ref={grid} onScroll={(e) => { exploreMemo.current.top = e.currentTarget.scrollTop }} className={'grid' + (marked ? ' zy-grid' : '')} aria-label="字卡瀏覽">
          {items.map((c, i) => card(c, c.priority % 8, i))}
          {!items.length && <Empty total={total} query={query} filter={filter} onReset={onReset} />}
        </div>
      ))}
    </div>
  )
}

/**
 * 今天的路：上面一排五站（做完的打勾、現在這一站亮著），下面是站在這一站的角色，
 * 說這一站要做什麼、這一站的字，按一下直接過去。他讀不到字，那句話會唸出來。
 */
function PathBoard({ early, covered, stops, walked, starTotal, todayCount, made, onGo, onMine, onExplore }: {
  /** 頭幾週：看完字卡回到路上再說一次下一步。書讀多的孩子自己會走，不用每次都講 */
  early: boolean
  /** 有東西蓋在上面（字卡、寶箱、家長面板） */
  covered: boolean
  made: { char: string; emoji: string }[]
  stops: Stop[]
  walked: boolean
  starTotal: number
  todayCount: number
  onGo: (go: StopGo) => void
  onMine: () => void
  onExplore: () => void
}) {
  const now = currentStop(stops)
  /** 角色正在唸的那句。離開首頁要停掉，不然他已經進遊戲了還在背後講話 */
  const voice = useRef<(() => void) | null>(null)
  const line = walked ? FIXED_LINES.pathAllDone : now?.say
  const quiet = early && covered
  const [reaction, react] = useReaction()
  const replay = () => { voice.current?.(); voice.current = sayAll([line!], 0.85) }
  useEffect(() => {
    preloadVoice(stops.map((s) => s.say).concat(FIXED_LINES.pathAllDone))
    if (!line || quiet) return
    const t = window.setTimeout(() => { voice.current?.(); voice.current = sayAll([line], 0.85) }, 500)
    // 剛打開還沒碰過畫面的時候不准出聲：第一下不管點在哪裡，先把那句補唸出來（跟 GuideBoard 一樣）
    const locked = early && audioContext()?.state === 'suspended'
    if (locked) window.addEventListener('pointerdown', replay, { once: true })
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', replay); voice.current?.() }
  }, [line, quiet])
  return (
    <section className="path" aria-label="今天的路">
      {/* 他寫出來的東西站在兩旁（他每次打開樂園都看得到自己寫的魚）；點了去魔法筆再變一個 */}
      {made.slice(0, 2).map(({ char, emoji }, i) => (
        <button key={char} className={`path-made path-made-${i}`} aria-label={`${char}：去魔法筆`} onClick={() => { tap(); onGo({ kind: 'game', id: 'spell', want: char }) }}>
          {emojiArt(emoji) ? <img src={emojiArt(emoji)!} alt="" draggable={false} /> : <span>{emoji}</span>}
          <b>{char}</b>
        </button>
      ))}
      <div className="path-top">
        <StarBank total={starTotal} onOpen={onMine} />
        <TodayStars count={todayCount} />
      </div>
      <Trail stops={stops} now={now} walked={walked} onGo={onGo} />
      <div className="path-now">
        {/* 站在這一站的角色：換站的時候揮手出場，點他會再講一次、跳一下 */}
        <Buddy key={walked ? 'done' : now?.id} className="path-hero" hero={walked || !now ? 'yang' : now.hero} pose={walked ? 'happy' : 'idle'}
          greet reaction={reaction} alt="再聽一次" onClick={line ? () => { tap(); react('cheer'); replay() } : undefined} />
        {walked || !now ? (
          <div className="path-text">
            <b>🎉 今天的路走完了！</b>
            <p>想再玩的話，自己逛逛也可以。</p>
          </div>
        ) : (
          <div className="path-text">
            <b>{now.icon} {now.title}</b>
            <p>{now.hint}</p>
            {(now.chars.length > 0 || now.label) && (
              <div className="path-chars">
                {now.chars.map((c) => <span key={c} className="path-char">{c}</span>)}
                {now.label && <span className="path-label">{now.label}</span>}
              </div>
            )}
          </div>
        )}
        {walked || !now
          ? <button className="path-go ghost" onClick={onExplore}>🎲 自己逛逛</button>
          : <button className="path-go" data-nudge={line} onClick={() => { tap(); onGo(now.go) }}>{now.cta}</button>}
        {line && <button className="path-listen" onClick={replay} aria-label="再聽一次">🔊</button>}
      </div>
    </section>
  )
}

/**
 * 他一共收集到幾顆星。數字對六歲還太抽象，所以主角是那顆大星星，數字只是跟在旁邊。
 * 星星怎麼算在 shared/domain.mjs 的 STAR_DEEDS：一個字最多五顆：看過、憑記憶寫出來、認出來、在詞裡讀到、找到它的家。
 */
function StarBank({ total, onOpen }: { total: number; onOpen: () => void }) {
  if (!total) return null
  const next = nextPartner(total)
  return (
    <button className="bank" onClick={onOpen}
      aria-label={`你收集了 ${total} 顆星星${next ? `，再 ${next.need} 顆就有新夥伴` : ''}，點開看我的東西`}>
      <span className="bank-star" aria-hidden>⭐</span>
      <span className="bank-n">{total}</span>
      {/* 下一個寶箱還差幾顆：星星要有地方可以花，不然只是一個一直變大的數字 */}
      <span className="bank-label">{next ? <>再 {next.need} 顆<br />開寶箱 🎁</> : <>顆星星<br />夥伴收齊了！</>}</span>
      {/* 手機上字會收起來，剩這條看得出離下一個寶箱多近 */}
      {next && <span className="bank-bar" aria-hidden><i style={{ width: `${((STARS_PER - next.need) / STARS_PER) * 100}%` }} /></span>}
    </button>
  )
}

/** 今天看了幾個字。六歲看不懂累計數字，星星看得懂；滿五顆就換一行重新集。 */
function TodayStars({ count }: { count: number }) {
  if (!count) return null
  const row = count % 5 || 5
  return (
    <div className="today" aria-label={`今天看了 ${count} 個字`}>
      <div className="today-stars" aria-hidden>
        {Array.from({ length: row }, (_, i) => <span key={i} style={{ ['--i' as any]: i }}>⭐</span>)}
      </div>
      <span className="today-label">今天看了 {count} 個字</span>
    </div>
  )
}

/** 每個空結果都要說清楚是哪一種空，並給一個回到全字庫的出口。 */
function Empty({ total, query, filter, onReset }: { total: number; query: string; filter: Filter; onReset: () => void }) {
  if (!total) return <p className="home-empty">字庫還沒有字，請大人到家長專區加入。</p>
  const reason = query.trim()
    ? `找不到「${query.trim()}」這個字。`
    : filter === 'video' ? '還沒有上架影片的字，先看其他字卡也可以。'
    : filter === 'unwatched' ? '每個字都看過了，好厲害！'
    : filter === 'full' ? '還沒有集滿星星的字。點一張字卡，右上角的星星會告訴你還差什麼。'
    : '這裡還沒有字。'
  return (
    <p className="home-empty">
      {reason}
      <br />
      <button onClick={onReset}>看全部 {total} 個字</button>
    </p>
  )
}

/**
 * Studio 是家長的地方：要長按才進得去，孩子誤觸不會開到生成與回饋表單。
 * iPad 單機版沒有 Studio，長按打開匯出／還原紀錄的面板（DeviceParent）。
 */
function ParentGate({ open, onOpen, panel }: { open: boolean; onOpen: (open: boolean) => void; panel: (onClose: () => void) => ReactNode }) {
  const [holding, setHolding] = useState(false)
  const [hint, setHint] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const hintTimer = useRef<number | undefined>(undefined)

  const start = () => {
    if (timer.current) return
    setHolding(true)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      if (STANDALONE) { setHolding(false); setHint(false); onOpen(true) } else location.href = '/studio'
    }, 900)
  }
  const cancel = () => {
    setHolding(false)
    if (!timer.current) return
    clearTimeout(timer.current)
    timer.current = undefined
    setHint(true)
    clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(false), 2400)
  }
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(hintTimer.current) }, [])

  return (
    <>
      <button
        className={'home-parent' + (holding ? ' holding' : '')}
        aria-label="家長專區，長按一秒進入"
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start() } }}
        onKeyUp={cancel}
        onBlur={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >👪<span className="parent-label"> 家長<small>（長按）</small></span></button>
      {hint && <div className="home-parent-hint" role="status">長按一秒才會進入家長專區</div>}
      {STANDALONE && open && panel(() => onOpen(false))}
    </>
  )
}

/**
 * 今天的路畫成一條真的小路：五站是路上的五個點，一高一低彎過去；走過的那段路是金色的，
 * 楊捷睿站在現在這一站上面跳。路是量了每一站的位置之後用 SVG 畫的，畫面寬窄怎麼變都接得起來。
 */
function Trail({ stops, now, walked, onGo }: { stops: Stop[]; now: Stop | null; walked: boolean; onGo: (go: StopGo) => void }) {
  const box = useRef<HTMLOListElement>(null)
  const [road, setRoad] = useState<{ d: string; gold: string; w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const draw = () => {
      const base = el.getBoundingClientRect()
      const pts = [...el.querySelectorAll<HTMLElement>('.stop-dot')].map((dot) => {
        const r = dot.getBoundingClientRect()
        return [r.left - base.left + el.scrollLeft + r.width / 2, r.top - base.top + r.height / 2] as const
      })
      if (pts.length < 2) { setRoad(null); return }
      const curve = (list: (readonly [number, number])[]) => list.reduce((d, [x, y], i) => {
        if (!i) return `M${x} ${y}`
        const [px, py] = list[i - 1]
        const mx = (px + x) / 2
        return `${d} C${mx} ${py}, ${mx} ${y}, ${x} ${y}`
      }, '')
      const reached = walked ? pts.length : Math.max(1, stops.findIndex((s) => s === now) + 1)
      setRoad({ d: curve(pts), gold: curve(pts.slice(0, reached)), w: el.scrollWidth, h: el.clientHeight })
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [stops, now, walked])
  // 手機上六站排不下、要橫著捲：先捲到現在這一站，不然走到後面幾站時小主角在畫面外
  useEffect(() => {
    const el = box.current, li = el?.querySelector('.stop.now')?.parentElement
    if (el && li) el.scrollLeft = li.offsetLeft + li.offsetWidth / 2 - el.clientWidth / 2
  }, [now?.id])
  return (
    <ol className="path-road" ref={box}>
      {road && (
        <svg className="road-line" width={road.w} height={road.h} aria-hidden>
          <path d={road.d} className="trail-ground" />
          <path d={road.d} className="trail-dash" />
          {road.gold.includes('C') && <path d={road.gold} className="trail-gold" pathLength={1} />}
        </svg>
      )}
      {stops.map((s, i) => {
        const done = s.done >= s.need
        return (
          <li key={s.id} className={i % 2 ? 'low' : 'high'}>
            <button className={'stop' + (done ? ' done' : '') + (s === now ? ' now' : '')} onClick={() => { tap(); onGo(s.go) }}
              aria-label={`${s.title}${s.need > 1 ? `，做到 ${s.done} / ${s.need}` : ''}${done ? '，做完了' : s === now ? '，現在這一站' : ''}`}>
              {s === now && <img className="stop-me" src="/hero/yang/idle.png" alt="" draggable={false} />}
              <span className="stop-dot" aria-hidden>{done ? '✅' : s.icon}</span>
              <b>{s.title}</b>
              {s.need > 1 && <small>{s.done} / {s.need}</small>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
