import type { CharEntry, Progress, StoryAnswer } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { pickDecoys } from './puzzles'
import { pick } from '../lib/random'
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

export type StoryQuestion = Pick<StoryAnswer, 'origin' | 'after'> & { target: string; cards: string[] }

function makeCards(known: CharEntry[], target: CharEntry, tried: string[], random: () => number) {
  const others = known.filter(c => c.zhuyin !== target.zhuyin).map(c => c.char)
  const cards = pickDecoys(target.char, '', others.filter(c => tried.includes(c)), others, 2, random)
  if (cards.length < 2) return
  cards.splice(Math.floor(random() * 3), 0, target.char)
  return cards
}

/** 每字以最近的立即題起算。跳過隔日、到第七天才回來，就只出一週題。 */
function reviewState(progress: Progress, today: string) {
  const recent = new Set<string>()
  const originals = new Map<string, StoryAnswer>()
  const completed = new Set<string>()
  for (const a of progress.storyRecall ?? []) {
    if (taiwanDay(a.at) === today) recent.add(a.char)
    if (a.after) completed.add([a.char, a.origin, a.after].join('/'))
    else if (a.at > (originals.get(a.char)?.at ?? '')) originals.set(a.char, a)
  }
  const pending = [...originals.values()].filter(a => !completed.has([a.char, a.at, 7].join('/')))
  const due = pending.flatMap(a => {
    const days = (Date.parse(today) - Date.parse(taiwanDay(a.at))) / 86400000
    const after: 1 | 7 = days >= 7 ? 7 : 1
    if (days < 1 || recent.has(a.char) || completed.has([a.char, a.at, after].join('/'))) return []
    return [{ story: a.story, target: a.char, origin: a.at, after }]
  }).sort((a, b) => a.origin.localeCompare(b.origin))
  return { recent, pending, due }
}

const playable = (library: CharEntry[], progress: Progress) =>
  library.filter(c => !c.hidden && c.zhuyin && progress.watched[c.char]?.count)

/** 進書架先問一題，還沒唸書名或看貼紙。 */
export function dueStoryQuestion(library: CharEntry[], progress: Progress, today = taiwanDay(), random = Math.random) {
  const known = playable(library, progress)
  for (const review of reviewState(progress, today).due) {
    const target = known.find(c => c.char === review.target)
    const story = STORIES.find(s => s.id === review.story)
    if (!target || !story || !choiceChars(story).includes(target.char)) continue
    const cards = makeCards(known, target, [], random)
    if (cards) return { ...review, cards }
  }
}

/** 完讀事件尚未送出，這一遍也要算進去。待複習期間保留原題的起算日。 */
export function storyQuestion(library: CharEntry[], progress: Progress, tried: string[], today = taiwanDay(), random = Math.random): StoryQuestion | undefined {
  const finished = Object.values(progress.stories ?? {}).reduce((n, story) => n + story.count, 0)
  if ((finished + 1) % 3 !== 0) return

  const { recent, pending } = reviewState(progress, today)
  const misses = new Set(progress.storyRecall?.filter(a => a.char !== a.picked).map(a => a.char))
  const known = playable(library, progress)
  const candidates = known.filter(c => tried.includes(c.char) && !recent.has(c.char) && !pending.some(a => a.char === c.char))
  const weak = candidates.filter(c => misses.has(c.char) || progress.recall?.[c.char]?.wrong)
  const pool = weak.length ? weak : candidates
  const target = pick(pool, random)
  if (!target) return
  const cards = makeCards(known, target, tried, random)
  if (cards) return { target: target.char, cards }
}

/** 還有幾張貼紙沒拿到 */
export const missing = (book: Book) => book.stickers.filter((s) => !s.got).length

/**
 * 接下來推薦哪一本（書架上會跳的那本）：還沒讀過的先（有好幾本就挑書架上最上面、也就是最新的那本），
 * 再來是貼紙還沒收齊的，都收齊了就挑最久沒讀的。都打不開就沒有。
 */
export function nextBook(shelf: Book[]): Book | undefined {
  const open = shelf.filter((b) => b.open)
  return open.find((b) => b.count === 0)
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
