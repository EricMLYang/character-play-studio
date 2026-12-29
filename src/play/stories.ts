import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { STORIES, choiceChars, stickersOf, storyChars, type Story, type StoryPage, type ChoicePage } from '../../shared/stories.mjs'

/**
 * 故事屋（Story.tsx）的規則：書架上有哪幾本、哪幾本打得開、接下來讀哪一本、什麼時候換他先讀。純函式，好測。
 * 故事的內容在 shared/stories.mjs，每一段演什麼在 src/story/scenes/。
 */
export type Book = {
  story: Story
  /** 打得開：選項的字他都看過了 */
  open: boolean
  /** 還要先認識哪幾個字（選項裡他還沒看過的） */
  need: string[]
  /** 每一種結果一張貼紙：拿到了沒 */
  stickers: { beat: string; char: string; emoji: string; got: boolean }[]
  /** 讀完幾遍 */
  count: number
  last?: string
}

/**
 * 書架：只放「每個字都在孩子端字庫裡」的故事（家長把某個字收起來，那本就先不出現，不會讀到點不開的字）。
 * 選項是他要自己讀的字，全部看過才打開；故事裡其他字會唸給他聽，不擋。
 * 照新舊排，最新的在最上面：STORIES 是照加入的先後寫的（新書加在最後），這裡倒過來
 * （2026-12-05 爸爸說「主角館和故事館，按照新舊排列，最新的在上面」；之前新書在最底下，要捲四十幾本才看得到）。
 */
export function shelfOf(library: CharEntry[], progress: Progress): Book[] {
  const known = new Set(library.map((c) => c.char))
  const watched = progress.watched || {}
  return STORIES.filter((story) => storyChars(story).every((c) => known.has(c))).map((story) => {
    const log = progress.stories?.[story.id]
    const need = choiceChars(story).filter((c) => !watched[c])
    return {
      story, need, open: need.length === 0, count: log?.count ?? 0, last: log?.last,
      stickers: stickersOf(story).map((s) => ({ ...s, got: Boolean(log?.seen?.[s.beat]) })),
    }
  }).reverse()
}

export const freeChoice = (page: StoryPage): page is ChoicePage =>
  'options' in page && !page.all && page.options.every(o => o.ok)

/** 還有幾張貼紙沒拿到 */
export const missing = (book: Book) => book.stickers.filter((s) => !s.got).length

/** 新書：還沒讀過、現在就打得開的，好幾本就挑書架上最上面（最新）的那本。首頁拿它的封面告訴他有新故事 */
export const freshBook = (shelf: Book[]) => shelf.find((b) => b.open && b.count === 0)

/**
 * 接下來推薦哪一本（書架上會跳的那本）：還沒讀過的先（有好幾本就挑書架上最上面、也就是最新的那本），
 * 再來是貼紙還沒收齊的，都收齊了就挑最久沒讀的。都打不開就沒有。
 */
export function nextBook(shelf: Book[]): Book | undefined {
  const open = shelf.filter((b) => b.open)
  return freshBook(shelf)
    ?? open.filter((b) => missing(b) > 0).sort((a, b) => (a.last ?? '').localeCompare(b.last ?? ''))[0]
    ?? [...open].sort((a, b) => (a.last ?? '').localeCompare(b.last ?? ''))[0]
}

/**
 * 讀完過一遍的故事，再讀就「換他先讀」：字先出來、不唸，他讀好了按一下才演給他看（先自己想、再對答案）。
 * 第一遍是唸給他聽、字跟著亮——那時他還不知道故事在講什麼。
 */
export const yourTurn = (book: Pick<Book, 'count'>) => book.count >= 1

/** 今天讀完過故事了沒（今天的路「讀一讀」那一站用） */
export const storyToday = (progress: Progress, today = taiwanDay()) =>
  Object.values(progress.stories || {}).some((log) => log.count > 0 && taiwanDay(log.completed ?? log.last) === today)

/** 打得開的書不到這個數就算剛開始：書架改排「快能讀的在前」，新字先教能打開書的 */
export const FEW_OPEN = 20

/** 能讀的（沒讀過的先）、再來是差最少字的 */
export const nearFirst = (shelf: Book[]) => [...shelf].sort((a, b) =>
  a.need.length - b.need.length || Number(a.count > 0) - Number(b.count > 0))

/** 打得開的書到這個數，書櫃就算滿了，不再特別湊下一本 */
export const SHELF_FULL = 90

/**
 * 今天的新字裡，哪幾個要先拿來湊下一本書（差最少字的那本缺的）。learned：今天已經學了幾個新字。
 * 剛開始兩個字都拿來湊；打得開 FEW_OPEN 本以後，手上的書都讀完了才留一個，另一個學常用字；書櫃滿了就不特別湊。
 * 2026-12-25 用這份程式模擬全新的孩子（每天兩個新字、讀一本）：打得開 90 本之前（約三個月）不會連續兩天沒有新書。
 * 原本滿 20 本就停手，第 26 天起連續 15 天沒有新書；門檻設 60 本的話，第 73 天又斷 8 天。
 */
export function bookChars(shelf: Book[], learned = 0): string[] {
  const open = shelf.filter((b) => b.open)
  const need = nearFirst(shelf).find((b) => !b.open)?.need ?? []
  if (open.length < FEW_OPEN) return need
  return open.length < SHELF_FULL && !learned && open.every((b) => b.count) ? need.slice(0, 1) : []
}

/** 一系列連著看的書（Story.after 是上一本）：上一本打開了，下一本缺的字就先教，故事才不會斷在一半 */
export const sequelChars = (shelf: Book[]) =>
  shelf.filter((b) => b.open).flatMap((b) => shelf.find((next) => next.story.after === b.story.id && !next.open)?.need ?? [])

/** 看了這個字會多打開哪幾本（只差這一個字的）：今天的新字優先挑這種 */
export function opensWith(char: string, shelf: Book[]) {
  return shelf.filter((b) => b.need.length === 1 && b.need[0] === char)
}

/**
 * 一句話唸到第幾個字（字跟著聲音亮）。標點不亮，但會讓前一個字多停一下。
 * elapsed 是這句開始唸之後過了幾秒，dur 是整句多長；還沒開始回 -1，唸完回 -1。
 */
export function litIndex(text: string, elapsed: number, dur: number) {
  if (elapsed < 0 || elapsed >= dur) return -1
  const chars = [...text]
  const weight = chars.map((c) => (/[。！？，]/.test(c) ? 0.7 : 1))
  const total = weight.reduce((a, b) => a + b, 0)
  let at = 0
  for (let i = 0; i < chars.length; i++) {
    at += weight[i]
    if (elapsed / dur < at / total) {
      // 落在標點的停頓裡：亮著的還是前一個字
      let k = i
      while (k > 0 && weight[k] < 1) k--
      return k
    }
  }
  return -1
}
