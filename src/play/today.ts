import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'
import { familyOf } from '../../shared/radicals.mjs'
import { commonOrder } from '../../shared/common-chars.mjs'
import { familiesIn, familyFor, foundIn } from './families'
import { dueDishes } from './dishes'
import { sleepersIn } from './naps'
import { SPELLS } from '../../shared/spells.mjs'
import { bookChars, nextBook, opensWith, sequelChars, shelfOf, storyToday } from './stories'
import { commonChars } from './gateRules'

/**
 * 今天的路：打開就是這五站，走完就結束（10～15 分鐘）。
 *
 * 以前是「今天的三件事」加一排遊戲入口，6 歲只會點最熟的那個：他的紀錄裡「看」很多、
 * 「寫」跟「自己認出來」很少，剛好跟研究說最有效的兩件事相反。所以首頁改成一條路，
 * 每一站就是一個字要學會的一步（docs/learning-redesign-plan.md）：
 *
 *   ① 想起來  複習到期的字（間隔提取）      → 餵大怪獸
 *   ② 新朋友  今天的新字：看 → 描 → 憑記憶寫 → 字卡
 *   ②' 寫一寫  把字寫出來，寫的字變成真的       → 魔法筆（2026-11-06：他幾乎不寫字，寫字要自己一站）
 *   ③ 牠的家  今天的字住哪一家               → 部首家族
 *   ④ 讀一讀  讀一本故事，他選的字決定怎麼演   → 故事屋（一本都打不開才是指讀小書）
 *   ⑤ 回家    搬進小鎮、開寶箱               → 小鎮
 *
 * 全部從已經在記的紀錄算出來（哪一筆是今天做的看台灣日期），沒有新的進度欄位：
 * 換裝置、重新整理都一樣。字太少（看過不到 4 個）的時候只有「新朋友」跟「回家」——其他玩法都要先有看過的字。
 */
export type StopGo =
  | { kind: 'game'; id: string; want?: string }
  | { kind: 'char'; char: string }
  | null

export type Stop = {
  id: 'recall' | 'new' | 'write' | 'family' | 'read' | 'home'
  icon: string
  title: string
  /** 這一站要做什麼，一句話 */
  hint: string
  /** 站在這一站的角色（public/hero/<hero>/idle.png） */
  hero: string
  /** 按鈕上的字 */
  cta: string
  /** 唸出來的那句（他還不會讀字；shared/voice-lines.mjs 的 path*） */
  say: string
  /** 這一站的字（顯示用，也是 want） */
  chars: string[]
  /** 這一站的補充標籤（例如住哪一家） */
  label?: string
  done: number
  need: number
  go: StopGo
}

/** 一天幾個新字、複習幾個、拼幾個詞 */
export const NEW_PER_DAY = 2
export const RECALL_PER_DAY = 3
export const READ_PER_DAY = 3
/** 寫一寫：一天寫幾個字（魔法筆一輪就是三個願望） */
export const WRITE_PER_DAY = 3
/** 看過的字不到這個數就先不開遊戲那幾站 */
const ENOUGH = 4

/** 新紀錄以首次觀看日為準，舊紀錄沿用次數推估。 */
const newToday = (w: Progress['watched'][string] | undefined, today: string) =>
  w?.first ? taiwanDay(w.first) === today : !!w && taiwanDay(w.last) === today && w.count <= 2

export function todayPath(library: CharEntry[], progress: Progress, today = taiwanDay()): Stop[] {
  const watched = progress.watched || {}
  const known = new Set(library.map((c) => c.char))
  const seen = Object.keys(watched).filter((c) => known.has(c)).length
  const enough = seen >= ENOUGH
  const families = familiesIn(library)
  const stops: Stop[] = []

  // ① 想起來：到期的字，照大怪獸真的會出的那幾道列（dishes.ts 的 dueDishes；沒有到期的它也會出新的）
  const due = dueDishes(Object.keys(watched).filter((c) => known.has(c)), progress, today)
  const recalledToday = Object.values(progress.recall || {}).filter((r) => taiwanDay(r.last) === today && r.due > today).length
  const recallNeed = enough ? RECALL_PER_DAY : 0
  if (recallNeed) {
    stops.push({ id: 'recall', icon: '🍽️', title: '想起來', hint: '前幾天的字，你還記得嗎？', hero: 'monster', cta: '去餵牠 →',
      say: FIXED_LINES.pathRecall, chars: due.slice(0, RECALL_PER_DAY), done: Math.min(recalledToday, recallNeed), need: recallNeed,
      go: { kind: 'game', id: 'feed' } })
  }

  // ② 新朋友：還沒看過的字，優先挑能讓某一家湊起來的（集中識字），再照字庫順序
  const candidates = library.filter((c) => !watched[c.char] || newToday(watched[c.char], today))
  // 故事屋：只差這一個字就能打開一本故事的字最優先（學新字有了「打開下一本」這個理由），再來才是能讓某一家湊起來的
  const shelf = shelfOf(library, progress)
  const common = commonChars(progress)
  // 書還不多：先湊齊差最少字的那本，不要照字庫順序東教一個西教一個，也不要讓新書斷掉
  const near = new Set(bookChars(shelf, Object.values(watched).filter((w) => newToday(w, today)).length))
  // 系列書：讀完上一本，接下來兩天就湊齊下一本
  const sequel = new Set(sequelChars(shelf))
  // 雙數日先教日常用字表（左右、朋友、學校……），單數日先教他讀過的書裡常出現的字：兩邊輪流，誰都不會被擠到最後
  const dailyFirst = Number(today.slice(-2)) % 2 === 0
  const rank = (c: CharEntry) => {
    if (newToday(watched[c.char], today)) return 0
    if (near.has(c.char)) return 0.4
    if (sequel.has(c.char)) return 0.45
    if (opensWith(c.char, shelf).length) return 0.5
    const daily = commonOrder(c.char)
    if (daily !== undefined && dailyFirst) return 0.5 + (daily + 1) / 10000
    // 他讀過的書裡一直出現、還沒看過字卡的（好、來、是……），出現越多本越先
    const books = common.get(c.char)?.length ?? 0
    if (books) return 1 - Math.min(books, 90) / 200
    if (daily !== undefined) return 1.5
    const family = familyOf(c.char)
    const kin = family ? Object.keys(family.members).filter((m) => m !== c.char && watched[m]).length : 0
    return kin > 0 ? 1 : 2
  }
  const picks = [...candidates].sort((a, b) => rank(a) - rank(b) || a.priority - b.priority).slice(0, NEW_PER_DAY)
  const newNeed = Math.min(NEW_PER_DAY, candidates.length)
  const fresh = picks.filter((c) => newToday(watched[c.char], today)).length
  const nextNew = picks.find((c) => !newToday(watched[c.char], today))
  if (newNeed) {
    stops.push({ id: 'new', icon: '🌈', title: '新朋友', hint: '認識今天的新字：看一看、描一描、遮起來寫', hero: 'yang', cta: '去看字 →',
      say: FIXED_LINES.pathNew, chars: picks.map((c) => c.char), done: Math.min(fresh, newNeed), need: newNeed,
      go: nextNew ? { kind: 'char', char: nextNew.char } : null })
  }

  // ②' 寫一寫：魔法筆（Spell.tsx）。字庫裡有會變身的字就開（全新的孩子也開：寫字不必先認得很多字）；
  // 今天寫了幾個字＝小鎮紀錄最後一次是今天的字（字卡上描的也算）
  const byChar = new Map(library.map((c) => [c.char, c]))
  const spellable = SPELLS.filter((s) => byChar.get(s.char)?.emoji)
  if (spellable.length) {
    const wroteToday = Object.values(progress.town || {}).filter((r) => taiwanDay(r.last) === today).length
    const writeChars = [...picks.map((c) => c.char), ...due.slice(0, RECALL_PER_DAY)].filter((c) => spellable.some((s) => s.char === c))
    stops.push({ id: 'write', icon: '🪄', title: '寫一寫', hint: '寫出來，就變出來！', hero: 'ninja', cta: '拿魔法筆 →',
      say: FIXED_LINES.pathWrite, chars: writeChars, done: Math.min(wroteToday, WRITE_PER_DAY), need: WRITE_PER_DAY,
      go: { kind: 'game', id: 'spell', ...(writeChars[0] ? { want: writeChars[0] } : {}) } })
  }
  // ③ 牠的家：今天的字裡誰住的那一家開了門；都沒有就找一家還沒找齊的
  const todayChars = [...due.slice(0, RECALL_PER_DAY), ...picks.map((c) => c.char)]
  const fromToday = todayChars.find((c) => familyFor(c, families))
  const unfinished = families.find((f) => foundIn(f, progress) < f.list.length) ?? families[0]
  const want = fromToday ?? unfinished?.list[0]?.char
  const family = want ? familyFor(want, families) : undefined
  const foundToday = Object.values(progress.radicals || {}).reduce((n, f) => n + Object.values(f).filter((at) => taiwanDay(at) === today).length, 0)
  if (enough && family && want) {
    stops.push({ id: 'family', icon: '🏠', title: '牠的家', hint: `「${want}」住在哪一家？`, hero: 'dino', cta: '去看看 →',
      say: FIXED_LINES.pathFamily, chars: [want], label: `${family.emoji} ${family.name}的家`, done: progress.familyLast && taiwanDay(progress.familyLast) === today ? 1 : Math.min(foundToday, 1), need: 1,
      go: { kind: 'game', id: 'roots', want } })
  }

  // ④ 讀一讀：今天的字組成的小書，一句算一句（最後一頁自己接的也算）
  const readNeed = enough ? READ_PER_DAY : 0
  const readToday = Object.values(progress.books || {}).filter((b) => taiwanDay(b.last) === today).length
  // 有打得開的故事就去故事屋（2026-11-12）：讀完一本這一站就算走完；一本都打不開才退回指讀小書
  const tale = nextBook(shelf)
  if (readNeed && tale) {
    stops.push({ id: 'read', icon: '📚', title: '讀一讀', hint: `讀故事「${tale.story.title}」：你選的字會演出來`, hero: tale.story.hero, cta: '去故事屋 →',
      say: FIXED_LINES.pathStory, chars: [], done: storyToday(progress, today) ? readNeed : 0, need: readNeed,
      go: { kind: 'game', id: 'story' } })
  } else if (readNeed) {
    stops.push({ id: 'read', icon: '📖', title: '讀一讀', hint: '用今天的字讀一本小書，指出那個字', hero: 'raccoon', cta: '翻開小書 →',
      say: FIXED_LINES.pathRead, chars: [], done: Math.min(readToday, readNeed), need: readNeed,
      go: { kind: 'game', id: 'book' } })
  }

  // ⑤ 回家：到過小鎮就算回家，各站可分開走
  const rest = progress.townLast && taiwanDay(progress.townLast) === today
  // 小鎮裡有字睡著了（今天該複習的字，naps.ts）：回家那一站改說去叫醒他們。不列出是哪幾個字——到了小鎮要自己想起來
  const sleepers = sleepersIn(progress, today)
  stops.push({ id: 'home', icon: '🏡', title: '回家', hero: 'sheriff', cta: '去小鎮 →',
    hint: sleepers.length ? `小鎮裡有 ${sleepers.length} 個字睡著了，去叫醒他們！` : '回小鎮看看今天搬進來的字',
    say: sleepers.length ? FIXED_LINES.pathWake : FIXED_LINES.pathHome, chars: [], done: rest ? 1 : 0, need: 1, go: { kind: 'game', id: 'town' } })
  return stops
}

/**
 * 遊戲裡看「今天的路」：這個遊戲是哪一站、做完了沒、做完之後下一站是哪（第一個還沒做完的）。
 * 從「自己逛逛」進來、或字還太少時沒有這一站，stop 就是 undefined。做完那一站就給「下一站」按鈕。
 */
export function stopAfter(path: Stop[] | undefined, id: Stop['id']) {
  const stops = path ?? []
  const stop = stops.find((s) => s.id === id)
  const nextStop = stop ? stops.slice(stops.indexOf(stop) + 1).find((s) => s.done < s.need) : undefined
  return { stop, nextStop, stopDone: Boolean(stop && stop.done >= stop.need) }
}

/** 現在走到哪一站（第一個沒做完的）；全部做完回 null */
export const currentStop = (stops: Stop[]) => stops.find((s) => s.done < s.need) ?? null

/** 整條路走完了沒 */
export const pathDone = (stops: Stop[]) => stops.length > 0 && stops.every((s) => s.done >= s.need)
