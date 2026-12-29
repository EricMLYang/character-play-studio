import Battle from './battle/Battle'
import Adventure from './adventure/Adventure'
import GagLab from './GagLab'
import type { ReactNode } from 'react'
import type { CharEntry, Progress } from '../types'
import type { PlayEvent } from '../../shared/play-events.mjs'
import type { WordGroup } from './words'
import Town from './Town'
import Train from './Train'
import Feed from './Feed'
import Breakfast from './Breakfast'
import Factory from './Factory'
import Roots from './Roots'
import Book from './Book'
import Spell from './Spell'
import Story, { coverSrc } from './Story'
import { freshBook, shelfOf } from './stories'
import { hasScenes } from '../story/scenes'
import Names from './Names'
import { knownCount } from './dishes'
import { collectedNames } from '../../shared/names.mjs'
import { questWant } from '../../shared/adventures.mjs'
import { SHARE } from '../../shared/edition.mjs'
import { FACTORY_WORDS, factoryFound } from '../../shared/factory.mjs'
import type { Stop, StopGo } from './today'
import type { SceneId } from './stageScenes'

/**
 * 首頁「自己逛逛」裡可以去的地方（今天的路那五站也是從這裡挑，today.ts）。一個遊戲一筆：入口按鈕、網址（#/<id>）、
 * 返回鍵都從這張表來，PlayApp 不用知道有哪些遊戲。
 *
 * **這張表的順序就是自己逛逛那一排遊戲架的順序**：他最常玩的排前面（2026-11-24 爸爸排的：故事屋、搞怪字、造詞工廠、魔法筆、主角館、
 * 餵大怪獸、小鎮、字火車、指讀小書、字的家族）。別的地方都是用 id 找（gameById、today.ts 自己寫死每一站），
 * 不靠這個順序。tests/explore-shelf.test.mjs 擋著順序與每一格的底色。
 *
 * 加一個新遊戲：
 * 1. 寫畫面元件（src/play/<Game>.tsx），樣式放 src/play/styles/<game>.css 並在 play.css 接上
 * 2. 規則拆成純函式放另一個檔，檔名**不要只有大小寫不同**（Puzzle.tsx 配 puzzle.ts 在 macOS 上會
 *    被 TypeScript 當成同一個檔，所以規則檔叫 puzzles.ts、books.ts）
 * 3. 要記進度的話：規則寫在 shared/domain.mjs，在 shared/play-events.mjs 加一種紀錄，Progress 型別加欄位。
 *    考的能力跟既有遊戲一樣就共用那一種紀錄（造詞工廠的經典模式記 puzzle，跟詞語拼圖同一份）
 * 4. 有固定台詞的話：shared/voice-lines.mjs 加句型，音檔就會預先做好。他還不會讀字，畫面上的話要唸得出來
 * 5. 在下面 GAMES 加一筆（排在哪裡就是遊戲架上的位置）；剛做好的加 fresh: true，首頁入口會亮一顆 🆕（他進去過一次就不亮）。
 *    入口那一格的底色寫 .place-<id>（各遊戲自己的樣式檔第一行），tests/explore-shelf.test.mjs 也要加上它。
 *    背景寫在同一筆：scene 挑一個景（沒寫是草地），自己畫背景的加 ownStage: true。PlayApp 不認得個別遊戲，不要在那裡加特例。
 *    不佔遊戲架一格、只從別的畫面走進去的，加在檔尾的 SCREENS
 * 6. 如果這個遊戲是某一顆星星的來源（shared/domain.mjs 的 STAR_DEEDS.where）：接 ctx.want，
 *    讓進來的第一題就出那個字
 */
export type GameContext = {
  /** 孩子端看得到的字，照首頁的順序 */
  library: CharEntry[]
  /** 首頁的詞組（有影片的字），不含他自己在字火車接的 */
  groups: WordGroup[]
  /** 每個字的顏色（hueMap），跟 ui.tsx 的 hueOf 一起用，同一個字到哪裡都同色 */
  hues: Map<string, number>
  /** 總共收集到幾顆星星（shared/domain.mjs 的 starIndex 加總），決定有哪幾位夥伴 */
  stars: number
  /** 他在字火車接過的詞，新的在前 */
  savedWords: string[]
  progress: Progress
  /** 今天的路上的字（today.ts）：指讀小書優先用這些字 */
  focus: string[]
  /** 記一筆紀錄；沒給編號與時間就自動補上 */
  record: (event: NewEvent) => void
  /** 開一個字（觀看層蓋在遊戲上面，關掉回到這裡） */
  open: (char: string) => void
  /** 坐一次字火車 */
  ride: (text: string) => void
  /** 回首頁 */
  back: () => void
  /** 今天的路（today.ts）：遊戲結束時看這一站做完沒、下一站是哪 */
  path: Stop[]
  /** 走到今天的路上的某一站（換掉目前這個遊戲，返回鍵回首頁） */
  walk: (go: StopGo) => void
  /** 正在帶路（guide.ts）：做完這件事就回首頁看下一步，先不給其他岔路 */
  guided: boolean
  /** 去另一個遊戲（小鎮的夥伴那一排會用） */
  go: (id: string, want?:string) => void
  /**
   * 他為了什麼來的（網址的 #/<id>?w=…）。大多數遊戲是一個字：字卡上點「還差這顆星星 → 去」進來時是那個字，
   * 有接的遊戲要讓**進來的第一題**出這個字——他要的是那一顆星星，進來卻考別的字就等於白跑一趟。
   * 「再玩一次」就不算了（那時他已經在玩這個遊戲，不是為了那個字來的）。
   *
   * 兩個遊戲另有格式，組與拆都用它們自己的函式，不要手拼字串：
   * - 字的家族：字，或「家族id:字」（families.ts 的 familyWant／parseFamilyWant）
   * - 冒險：「來源.冒險id」，小鎮的收藏再帶「.造型」（shared/adventures.mjs 的 questWant／parseQuestWant）
   */
  want?: string
}
type Distribute<T> = T extends { id: string; at: string } ? Omit<T, 'id' | 'at'> & { id?: string; at?: string } : never
export type NewEvent = Distribute<PlayEvent>

export type Game = {
  id: string
  icon: string
  title: string
  /** 剛做好的玩法：他還沒進去過的話，首頁入口會亮一顆 🆕（進去過就不亮了，記在這台裝置） */
  fresh?: boolean
  /** 入口按鈕上的小字 */
  subtitle: (progress: Progress) => string
  /** 有新東西時，首頁放一張封面直接帶他去：src 圖、title 名字、want 是進去要打開的那一個。沒有新的就不放 */
  poster?: (library: CharEntry[], progress: Progress) => { src: string; title: string; want: string } | undefined
  render: (ctx: GameContext) => ReactNode
  /** 底下那片景（stageScenes.ts 的 SCENES），走進來的小旋律也照它（sfx.ts 的 arrive）；沒寫是草地 */
  scene?: SceneId
  /** 自己畫背景（例如餵大怪獸的天色跟著端菜的夥伴）：外框就不放共用的那片景 */
  ownStage?: true
}

export const GAMES: Game[] = [
  {
    // 2026-11-12：他讀的字，決定故事怎麼演（Story.tsx、shared/stories.mjs）。之前沒有「讀一段有意思的話、而且讀了有用」的地方
    id: 'story', icon: '📚', title: '故事屋', fresh: true,
    subtitle: (p) => { const n = Object.values(p.stories || {}).reduce((sum, s) => sum + Object.keys(s.seen || {}).length, 0); return n ? `${n} 張貼紙` : '你讀的字會演出來' },
    // 他最常玩故事屋，可是首頁看不出有新書：25 本沒讀過，按鈕長得跟平常一樣（2026-12-30 看紀錄）
    poster: (library, progress) => {
      const book = freshBook(shelfOf(library, progress).filter((b) => hasScenes(b.story.id)))
      return book && { src: coverSrc(book.story), title: book.story.title, want: book.story.id }
    },
    render: (ctx) => (
      <Story onAdventure={id=>ctx.go('adventure',questWant('story',id))} onScene={char => ctx.record({ kind: 'partScene', char })} library={ctx.library} progress={ctx.progress} path={ctx.path} onWalk={ctx.walk} onPick={ctx.open} onBack={ctx.back}
        guided={ctx.guided} want={ctx.want}
        onBreakfast={() => ctx.go('breakfast')}
        onSticker={(story, beat) => ctx.record({ kind: 'story', char: story, beat })}
        onDone={(story) => ctx.record({ kind: 'story', char: story, done: true })}
        onAnswer={answer => ctx.record({ kind: 'storyRecall', ...answer })}
        onGate={skip => ctx.record({ kind: 'gate', char: 'story', ...(skip ? { skip: true as const } : {}) })}
        onRead={(text, char, ok) => ctx.record({ kind: 'book', char, text, ok })} />
    ),
  },
  {
    id: 'gag', icon: '🧪', title: '搞怪字', fresh: true,
    subtitle: p => `搞怪字研究所，發現 ${Object.values(p.gags ?? {}).reduce((n,g) => n + g.counts.filter(Boolean).length, 0)} 種變化`,
    render: ctx => <GagLab {...ctx}/>,
  },
  {
    // id 還是 'puzzle'：這一格原本是詞語拼圖，網址（#/puzzle）和裝置上記的「進去過」都用這個 id，改名會讓 🆕 又亮起來
    id: 'puzzle', icon: '🏭', title: '造詞工廠', fresh: true, scene: 'puzzle',
    subtitle: p => `換一個字，發現 ${factoryFound(p)} / ${FACTORY_WORDS.length} 種故事`,
    render: ctx => <Factory ctx={ctx}/>,
  },
  {
    // 2026-11-06 第二夜：寫出來，就變出來（Spell.tsx）。描字有史以來 13 次，這個遊戲是為了讓他想寫
    // 背景是他的魔法世界（World.tsx），不放共用的景
    id: 'spell', icon: '🪄', title: '魔法筆', fresh: true, ownStage: true,
    subtitle: (p) => { const n = Object.keys(p.town || {}).length; return n ? `寫過 ${n} 個字` : '寫什麼就變什麼' },
    render: (ctx) => (
      <Spell onFactory={()=>ctx.go('factorypen')} library={ctx.library} progress={ctx.progress} stars={ctx.stars} want={ctx.want} focus={ctx.focus} path={ctx.path} onWalk={ctx.walk} onBack={ctx.back} onTown={() => ctx.go('town')}
        onTraced={(char, strokes, blind) => ctx.record({ kind: 'trace', char, strokes, ...(blind ? { blind: true } : {}) })}
        onFused={(word) => ctx.record({ kind: 'fuse', char: word })} />
    ),
  },
  {
    // 2026-11-14：把喜歡的角色的名字一個字一個字拼出來，那個主角就出場演一段（Names.tsx、shared/names.mjs）
    id: 'names', icon: '🦸', title: '主角館', fresh: true,
    // 只算名單上還有的（紀錄裡有拿掉的名字，collectedNames）
    subtitle: (p) => { const n = collectedNames(p).length; return n ? `${n} 張貼紙` : '拼出名字，主角就出來' },
    render: (ctx) => (
      <Names library={ctx.library} progress={ctx.progress} onBack={ctx.back}
        onDone={(id) => ctx.record({ kind: 'name', char: id, done: true })} />
    ),
  },
  {
    id: 'battle', icon: '⚔️', title: '英雄對戰', fresh: true,
    subtitle: p => p.battle?.games ? `完成 ${p.battle.games} 場，練過 ${Object.keys(p.battle.words).length} 個詞` : '選兩位英雄，聽詞出招！',
    render: ctx => <Battle {...ctx}/>,
  },
  {
    // 天色跟著端菜的夥伴（partners.ts 的 skyFor），景自己放
    id: 'feed', icon: '🍽️', title: '餵大怪獸', scene: 'feed', ownStage: true,
    subtitle: (p) => { const n = knownCount(p); return n ? `認得 ${n} 個字` : '牠肚子好餓' },
    // 跳石頭過河與小偵探 2026-10-24 併進來了：夥伴來端菜、第三道是一筆一筆畫的神秘料理
    render: (ctx) => (
      <Feed library={ctx.library} progress={ctx.progress} stars={ctx.stars} onPick={ctx.open} onBack={ctx.back} want={ctx.want}
        onBreakfast={SHARE ? undefined : () => ctx.go('breakfast')}
        onRecall={(char, ok) => ctx.record({ kind: 'recall', char, ok })} path={ctx.path} onWalk={ctx.walk} />
    ),
  },
  {
    id: 'town', icon: '🏡', title: '我的小鎮', scene: 'town',
    subtitle: (p) => { const n = Object.keys(p.town || {}).length; return n ? `住了 ${n} 個字` : '寫一個字搬進來' },
    render: (ctx) => (
      <Town residents={ctx.progress.town || {}} progress={ctx.progress} library={ctx.library} hues={ctx.hues} stars={ctx.stars}
        onPick={ctx.open} onBack={ctx.back} onGame={ctx.go} onRecall={(char, ok) => ctx.record({ kind: 'recall', char, ok })}
        onVisit={() => ctx.record({ kind: 'townVisit', char: 'town' })} />
    ),
  },
  {
    // 2026-10-24 併進小書後拿掉入口，10/28 他說還是喜歡，放回「自己逛逛」（不在今天的路上）
    id: 'train', icon: '🚂', title: '字火車', fresh: true, scene: 'train',
    subtitle: () => '自己接一個詞',
    render: (ctx) => (
      <Train groups={ctx.groups} saved={ctx.savedWords} onBack={ctx.back}
        onSave={text => ctx.record({kind:'word',char:text})} onRide={ctx.ride}
        onRemove={(text) => ctx.record({ kind: 'word', char: text, remove: true })} />
    ),
  },
  {
    id: 'book', icon: '📖', title: '指讀小書', fresh: true, scene: 'book',
    subtitle: (p) => { const n = Object.keys(p.books || {}).length; return n ? `讀過 ${n} 句` : '自己讀一本小書' },
    render: (ctx) => (
      <Book library={ctx.library} progress={ctx.progress} focus={ctx.focus} stars={ctx.stars} path={ctx.path} onWalk={ctx.walk} onPick={ctx.open} onBack={ctx.back}
        onRead={(text, char, ok, mine) => ctx.record({ kind: 'book', char, text, ok, ...(mine ? { mine: true } : {}) })} />
    ),
  },
  {
    id: 'roots', icon: '🏠', title: '字的家族', fresh: true, scene: 'roots',
    subtitle: (p) => { const n = Object.values(p.radicals || {}).reduce((sum, f) => sum + Object.keys(f).length, 0); return n ? `找到 ${n} 個家人` : '部首會變身' },
    render: (ctx) => (
      <Roots onScene={char => ctx.record({ kind: 'partScene', char })} library={ctx.library} progress={ctx.progress} want={ctx.want} path={ctx.path} onWalk={ctx.walk} onPick={ctx.open} onBack={ctx.back}
        onFind={(family, char, ok, word) => ctx.record({ kind: 'radical', char, family, ok, ...(word ? { word } : {}) })} />
    ),
  },
]

/**
 * 從別的地方走進去、不佔遊戲架一格的畫面。網址一樣是 #/<id>，欄位跟 GAMES 一樣（不用入口按鈕的那幾個）。
 */
export type Screen = Pick<Game, 'id' | 'render' | 'scene' | 'ownStage'>
const SCREENS: Screen[] = [
  // 冒險：首頁的冒險入口，故事屋、搞怪字、造詞工廠的「🚀」，小鎮的收藏（want 的格式見 GameContext）
  { id: 'adventure', render: (ctx) => <Adventure ctx={ctx} /> },
  // 魔法筆的「去造詞工廠寫詞」：直接開寫字模式
  { id: 'factorypen', render: (ctx) => <Factory ctx={ctx} pen /> },
  // 早餐店：從餵大怪獸和故事結尾進去。背景自己畫，到站的小旋律借餵大怪獸的。
  // 主演是人馬機器人和火車衝鋒（edition.mjs 的 HOME_HEROES），給別人的版本沒有這一間
  ...(SHARE ? [] : [{ id: 'breakfast', scene: 'feed', ownStage: true, render: (ctx) => <Breakfast onBack={ctx.back} /> } satisfies Screen]),
]

export const gameById = (id: string): Screen | undefined => GAMES.find((g) => g.id === id) ?? SCREENS.find((s) => s.id === id)
