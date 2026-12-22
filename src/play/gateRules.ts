import type { CharEntry, Progress, StoryAnswer } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { STORIES, beatOf, choiceChars, isChoice, type ChoicePage, type StoryOption } from '../../shared/stories.mjs'
import { shuffle } from '../lib/random'
import { pickDecoys } from './puzzles'

/**
 * 故事屋的「過三關」（畫面在 Gate.tsx）：什麼時候要過關、考哪幾個字、怎麼考。純函式，好測。
 *
 * 為什麼要有（2026-12-23）：他在故事裡選過 136 個字，考過的只有 9 個；選字頁又有一半以上選什麼都會往下走，
 * 讀得再多也看不出認不認得。12/12 做的聽音題三遍才一題、可以跳過，爸爸要的是「過了才能繼續看」。
 *
 * - 讀完 GATE_EVERY 本要過一次；隔天（或一週後）有字該複習，那天第一次進故事屋也要過一次。
 * - 三題三種考法：聽音找字（音→字）、看字選圖（字→意思，不唸）、聽句填字（句子裡認字）。
 * - 沒有「失敗」：答錯先告訴他是哪一個，那題排到最後再考，全部自己答對才過關。所以一定過得去，亂點只會更久。
 */
export const GATE_EVERY = 2
export const GATE_SIZE = 3
/** 一次最多幾題複習，留位置給還沒考過的字 */
const REVIEWS = 2

export type GateAsk = 'listen' | 'picture' | 'fill'
export type GateQuestion = Pick<StoryAnswer, 'origin' | 'after'> & {
  ask: GateAsk
  story: string
  target: string
  cards: string[]
  /** 聽句填字：哪一頁的哪個選項 */
  line?: { page: ChoicePage; option: StoryOption }
}

/** 圖一看就懂的字才拿來「看字選圖」。抽象的（他、大、打）和圖示對不上意思的（頭🎩、短🐹）不放。 */
const CLEAR = new Set('火雪餅象龜猴球水電瓜辣蟲燈蛇魚獅熊車馬雲花蜂手牛豬星蛋肉蛙冰山兔菜糖木茶龍陽餃蟹蝶鼻腳弓竹傘葉書日月果燕耳寶牙貓豹包羊蝦犬鹿王雨心嘴門腦家飛睡')
/** 圖太像、不能放在同一題的（每一組裡最多出現一個） */
const SAME_PICTURE = ['雨電雲傘', '雪冰', '日陽星月', '鼻嘴牙耳', '腳手', '貓豹獅', '花葉竹木菜', '蛋球', '餅包餃']
const clash = (a: string, b: string) => SAME_PICTURE.some((g) => g.includes(a) && g.includes(b))

const totalReads = (progress: Progress) => Object.values(progress.stories ?? {}).reduce((n, s) => n + s.count, 0)

/** 每字以最近的第一次考為準。跳過隔日、到第七天才回來，就只出一週題。 */
export function reviewState(progress: Progress, today: string) {
  const askedToday = new Set<string>()
  const originals = new Map<string, StoryAnswer>()
  const completed = new Set<string>()
  for (const a of progress.storyRecall ?? []) {
    if (taiwanDay(a.at) === today) askedToday.add(a.char)
    if (a.after) completed.add([a.char, a.origin, a.after].join('/'))
    else if (a.at > (originals.get(a.char)?.at ?? '')) originals.set(a.char, a)
  }
  const pending = [...originals.values()].filter((a) => !completed.has([a.char, a.at, 7].join('/')))
  const due = pending.flatMap((a) => {
    const days = (Date.parse(today) - Date.parse(taiwanDay(a.at))) / 86400000
    const after: 1 | 7 = days >= 7 ? 7 : 1
    if (days < 1 || askedToday.has(a.char) || completed.has([a.char, a.at, after].join('/'))) return []
    return [{ story: a.story, target: a.char, origin: a.at, after }]
  }).sort((a, b) => a.origin.localeCompare(b.origin))
  return { askedToday, pending: new Set(pending.map((a) => a.char)), due }
}

/** 這次要不要過關：讀滿幾本了，或今天還沒過關而有字該複習 */
export function gateDue(progress: Progress, today = taiwanDay()) {
  const gate = progress.gate
  if (totalReads(progress) - (gate?.reads ?? 0) >= GATE_EVERY) return true
  return (!gate || taiwanDay(gate.last) !== today) && reviewState(progress, today).due.length > 0
}

/** 他在故事裡真的選過的字 → 選過它的那幾本（最近讀的在前） */
function chosenIn(progress: Progress) {
  const out = new Map<string, string[]>()
  const logs = Object.entries(progress.stories ?? {}).sort((a, b) => b[1].last.localeCompare(a[1].last))
  for (const [id, log] of logs) {
    const story = STORIES.find((s) => s.id === id)
    if (!story) continue
    for (const page of story.pages) {
      if (!isChoice(page)) continue
      for (const o of page.options) {
        if (!log.seen?.[beatOf(page, o)] || out.get(o.char)?.includes(id)) continue
        out.set(o.char, [...(out.get(o.char) ?? []), id])
      }
    }
  }
  return out
}

/** 要過關就回題目，不用過關（或認得的字還湊不出題目）回 undefined。 */
export function gateQuestions(library: CharEntry[], progress: Progress, today = taiwanDay(), random = Math.random): GateQuestion[] | undefined {
  if (!gateDue(progress, today)) return
  const known = library.filter((c) => !c.hidden && c.zhuyin && progress.watched[c.char]?.count)
  const byChar = new Map(known.map((c) => [c.char, c]))
  const chosen = chosenIn(progress)
  const { askedToday, pending, due } = reviewState(progress, today)

  const reviews = due.filter((d) => byChar.has(d.target) && storyHas(d.story, d.target)).slice(0, REVIEWS)

  // 新題：剛讀過的那幾本優先，再來是考錯過的、還沒考過的。同一天考過、還在等隔日題的不重考
  const since = progress.gate?.last ?? ''
  const missed = new Set((progress.storyRecall ?? []).filter((a) => a.char !== a.picked).map((a) => a.char))
  const asked = new Set((progress.storyRecall ?? []).map((a) => a.char))
  const score = (c: string) => {
    const justRead = (chosen.get(c) ?? []).some((id) => progress.stories![id].last > since)
    return (justRead ? 4 : 0) + (missed.has(c) || progress.recall?.[c]?.wrong ? 2 : 0) + (asked.has(c) ? 0 : 1)
  }
  const fresh = shuffle([...chosen.keys()].filter((c) => byChar.has(c) && !askedToday.has(c) && !pending.has(c)), random)
    .sort((a, b) => score(b) - score(a))
    .map((target) => ({ target, story: chosen.get(target)![0], origin: undefined, after: undefined }))

  const out: GateQuestion[] = []
  const used = new Set<string>()
  for (const item of [...reviews, ...fresh]) {
    if (out.length >= GATE_SIZE) break
    if (used.has(item.target)) continue
    // 複習一律聽音，才能跟之前的成績比；其他輪流換考法，那個字出不了就換下一種
    const left = (['listen', 'picture', 'fill'] as const).filter((k) => !out.some((q) => q.ask === k))
    const kinds: readonly GateAsk[] = item.after ? ['listen'] : [...left, 'listen']
    const question = kinds.map((ask) => build(ask, item, byChar, progress, random)).find(Boolean)
    if (!question) continue
    used.add(item.target)
    out.push(question)
  }
  return out.length ? out : undefined
}

const storyHas = (id: string, char: string) => {
  const story = STORIES.find((s) => s.id === id)
  return Boolean(story && choiceChars(story).includes(char))
}

type Item = Pick<GateQuestion, 'target' | 'story' | 'origin' | 'after'>

function build(ask: GateAsk, item: Item, byChar: Map<string, CharEntry>, progress: Progress, random: () => number): GateQuestion | undefined {
  const { target, story, after, origin } = item
  const entry = byChar.get(target)!
  const base = { story, target, ...(after && { after, origin }) }
  // 同音的字聽不出差別，不能放在一起
  const others = [...byChar.values()].filter((c) => c.zhuyin !== entry.zhuyin)

  if (ask === 'picture') {
    if (!CLEAR.has(target) || !entry.emoji) return
    const decoys: CharEntry[] = []
    for (const c of shuffle(others.filter((c) => CLEAR.has(c.char) && c.emoji), random)) {
      if ([entry, ...decoys].some((x) => x.emoji === c.emoji || clash(x.char, c.char))) continue
      decoys.push(c)
      if (decoys.length === 2) return { ...base, ask, cards: shuffle([target, ...decoys.map((d) => d.char)], random) }
    }
    return
  }

  let line: GateQuestion['line']
  if (ask === 'fill') {
    const tale = STORIES.find((s) => s.id === story)
    for (const page of tale?.pages ?? []) {
      const option = isChoice(page) ? page.options.find((o) => o.char === target && progress.stories?.[story]?.seen[beatOf(page, o)]) : undefined
      if (option) { line = { page: page as ChoicePage, option }; break }
    }
    if (!line) return
  }
  const names = others.map((c) => c.char)
  const decoys = pickDecoys(target, line?.page.ask ?? '', names, names, 2, random)
  if (decoys.length < 2) return
  return { ...base, ask, cards: shuffle([target, ...decoys], random), ...(line && { line }) }
}

/**
 * 一關一關走的隊伍：答對就過這一關；答錯的排到最後再考（卡片換位置，記位置沒有用）。
 * 隊伍空了就是過關。
 */
export const nextQueue = (queue: GateQuestion[], ok: boolean, random = Math.random): GateQuestion[] => {
  const [now, ...rest] = queue
  return ok ? rest : [...rest, { ...now, cards: shuffle(now.cards, random) }]
}
