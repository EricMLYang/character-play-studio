import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { choiceChars } from '../../shared/stories.mjs'
import { questWant } from '../../shared/adventures.mjs'
import { shelfOf, storyToday, type Book } from './stories'
import type { StopGo } from './today'

/**
 * 帶路：全新的孩子頭五本書，首頁只有一件事可以做（畫面在 GuideBoard.tsx）。純函式，好測。
 *
 * 為什麼要有（2026-12-25 用空紀錄走一遍）：故事屋 94 本全鎖，照「今天的路」每天兩個字要第九天才打得開第一本；
 * 首頁同時有六個入口，第一次來的人不知道該按哪個。
 *
 * 一天一章：認識這本書要的字（三四個）→ 讀這本書 → 今天就走完了。第一天前面多一段救小豬，不用認字就能玩。
 * 每讀完一本多開一個玩具（TOYS），讀過的書一直都能再讀；讀完 GUIDE_BOOKS 本說一聲「全部打開了」，
 * 之後就是原本的首頁（書還不多的時候先停在今天的路，PlayApp.tsx）。
 *
 * 全部從已經在記的紀錄算出來，沒有新的進度欄位。已經認得很多字、讀過很多書的孩子不會進來；
 * 家長也可以在家長面板直接打開全部玩法（lib/guideSwitch.ts）。
 */
export const GUIDE_BOOKS = 5
/** 看過這麼多字的不算新來的（之前就在玩、只是沒讀故事） */
export const GUIDE_WORDS = 60
/**
 * 頭五本照這個順序。挑書的規則（tests/guide.test.mjs 會擋）：
 * - 好寫：一天最多四個新字、全部加起來不超過 40 畫。第一版（爸爸去打魚→他叫花生→小龍愛吃→大魚哭了→樹上的大果）只看字少，
 *   14 個字平均 11.8 畫，第四天要學蜂、龜、機，一共 47 畫；一年級課本平均才 9 畫（2026-12-26 重挑）。
 * - 會再遇到：從第三天起，每本都有前幾天學過的字。
 * - 五位不同的主角，沒有家人、也沒有照玩具畫的（shared/edition.mjs）：給別人的版本一樣用這五本。
 */
export const FIRST_BOOKS = ['monster', 'dragon', 'dogsniff', 'peanut', 'rain']
/**
 * 頭五本裡 12 畫以上的字：看過影片就能往下走，不自動切到描字（想描還是按得到「換你寫」）。
 * 課綱也是先認讀、後書寫；剛來的頭幾天，寫不完十八畫的「蟲」就走不到故事，太不划算。
 */
export const SKIM = new Set('聞辣蟲傘葉')
/** 讀完第幾本多開哪個玩具（games.tsx 的 id） */
export const TOYS = ['gag', 'puzzle', 'names', 'spell']

export const booksRead = (progress: Progress) => Object.values(progress.stories ?? {}).filter((s) => s.count > 0).length
/** 還在帶路的階段嗎（家長有沒有關掉另外看） */
export const isNew = (progress: Progress) => booksRead(progress) < GUIDE_BOOKS && Object.keys(progress.watched ?? {}).length < GUIDE_WORDS

export type Guide = {
  /** 第幾章（從 1 算） */
  chapter: number
  /** rest：今天這本讀完了；grad：第五本也讀完了，要把整座樂園打開 */
  step: 'rescue' | 'learn' | 'read' | 'rest' | 'grad'
  /** 這一章要讀的書；rest、grad 的時候是今天剛讀完的那本 */
  book: Book
  /** 這本書要自己讀的字，照書裡出現的順序 */
  chars: { char: string; done: boolean }[]
  /** 第一章才有救小豬那一段 */
  rescue: boolean
  /** 救小豬玩到一半：從第幾幕接、小豬長什麼樣（冒險的 stage、branch） */
  scene?: { stage: number; branch: number }
  /** 大按鈕去哪裡 */
  go: StopGo
  /** 已經打開的玩具 */
  toys: string[]
  /** 讀過的書，先讀的在前 */
  books: Book[]
  /** 今天新認識的字，先認識的在前 */
  today: string[]
}

/**
 * 現在該做哪一件事；不是新來的（或書都不見了）回 undefined。
 * more：今天走完了還想再來一章；feed：寶箱開出夥伴了，牠會去餵大怪獸端菜，那個玩具就一起打開。
 */
export function guideFor(library: CharEntry[], progress: Progress, { more = false, feed = false, today = taiwanDay() } = {}): Guide | undefined {
  const read = booksRead(progress)
  const readToday = storyToday(progress, today)
  // 第五本讀完的那一天還要說一聲「全部打開了」，隔天就是一般的首頁
  const grad = read === GUIDE_BOOKS && readToday && Object.keys(progress.watched ?? {}).length < GUIDE_WORDS
  if (!isNew(progress) && !grad) return
  const shelf = shelfOf(library, progress)
  const first = (b: Book) => progress.stories?.[b.story.id]?.first ?? b.last ?? ''
  const books = shelf.filter((b) => b.count).sort((a, b) => first(a).localeCompare(first(b)))
  const base = {
    books, toys: [...TOYS.slice(0, read), ...(feed ? ['feed'] : [])],
    today: Object.entries(progress.watched ?? {}).filter(([, w]) => taiwanDay(w.first ?? w.last) === today)
      .sort((a, b) => (a[1].first ?? a[1].last).localeCompare(b[1].first ?? b[1].last)).map(([char]) => char),
  }
  const charsOf = (b: Book) => choiceChars(b.story).map((char) => ({ char, done: !b.need.includes(char) }))
  if (grad || (!more && readToday)) {
    const last = [...books].sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''))[0]
    if (!last) return
    return { ...base, chapter: read, step: grad ? 'grad' : 'rest', book: last, chars: charsOf(last), rescue: false, go: null }
  }
  const unread = shelf.filter((b) => !b.count)
  const book = FIRST_BOOKS.map((id) => unread.find((b) => b.story.id === id)).find(Boolean)
    ?? [...unread].sort((a, b) => a.need.length - b.need.length)[0]
  if (!book) return
  const quest = progress.quests?.frost
  const rescue = read === 0
  const chars = charsOf(book)
  const next = chars.find((c) => !c.done)
  const step = rescue && !quest?.badges.length ? 'rescue' : next ? 'learn' : 'read'
  return {
    ...base, chapter: read + 1, step, book, chars, rescue,
    ...(step === 'rescue' && quest && quest.stage > 0 && quest.stage < 3 ? { scene: { stage: quest.stage, branch: quest.stage === 2 ? quest.branch : -1 } } : {}),
    go: step === 'rescue' ? { kind: 'game', id: 'adventure', want: questWant('home', 'frost') }
      : next ? { kind: 'char', char: next.char }
      : { kind: 'game', id: 'story', want: book.story.id },
  }
}
