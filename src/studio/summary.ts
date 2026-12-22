import type { CharEntry, Progress } from '../types'
import { charStars, starIndex, taiwanDay, totalStars } from '../../shared/domain.mjs'
import { NO_PICTURE } from '../play/puzzles'
import { nextPartner, partnerCount } from '../play/partners'
import { deedsFor } from '../play/stars'
import { browseCharacters } from '../../shared/selection.mjs'
import { writeLevel, type WriteLevel } from '../play/wishes'
import { STORIES, beatOf } from '../../shared/stories.mjs'
import { commonChars } from '../play/gateRules'
import { freeChoice, shelfOf, type Book } from '../play/stories'

/**
 * 家長看的學習小結：孩子端各個遊戲記下的東西，整理成大人一眼看得懂的幾個數字與清單。
 * 只讀 progress，不改任何東西。日期一律用台灣時間。
 */
export type Summary = {
  /** 看過幾個字、今天看了幾個 */
  watched: number
  watchedToday: number
  /** 餵大怪獸：認得幾個字（記住程度至少升過一級）、今天該複習幾個、找錯最多次的字 */
  known: number
  dueToday: number
  tricky: { char: string; wrong: number; right: number }[]
  /** 詞語拼圖：收集了幾個詞、今天拼了幾個新詞、第一下就對的比例（0–1，沒拼過是 null） */
  words: number
  wordsToday: number
  firstTry: number | null
  /** 上次要靠提示才拼好的詞，下次會先回來複習 */
  practice: { word: string; char: string }[]
  /** 最近收集、畫得出來的詞：家長可以問「你在哪裡看過○○？」 */
  talk: { word: string; emoji?: string }[]
  /** 小鎮：描過幾個字 */
  traced: number
  /** 他在孩子端追的那條線：一共幾顆星星、換到幾位夥伴、下一位還差幾顆 */
  stars: number
  partners: number
  toNextPartner: number | null
  /** 星星集滿、戴皇冠的字 */
  full: string[]
  /**
   * 研究上最有效的兩件事他做得最少：寫（憑記憶寫）跟自己認出來。
   * 這兩排是「看過、但還沒憑記憶寫過」與「只看過一次」的字，家長挑一兩個帶他做。
   */
  notWritten: string[]
  onlyOnce: string[]
  /**
   * 寫字等級（魔法筆的鷹架，src/play/wishes.ts）：描過的字各在哪一級。
   * 🧙 聽寫級的字＝他不看就寫得出來，研究上這才是真的會了。
   */
  writeLevels: Record<WriteLevel, string[]>
  /** 最近 7 天寫過（描或憑記憶）幾個不同的字 */
  wroteThisWeek: number
  /**
   * 今天寫了幾個不同的字（最後一次寫是今天的）。第二夜魔法筆的目標是「一次玩下來寫 6 個字以上」，
   * 爸爸試玩完一看就知道有沒有到。（紀錄只存每個字最後一次寫的時間，所以只算得準今天，往前的天會被後來重寫的蓋掉）
   */
  wroteToday: number
  /** 最近寫的字，帶著他最後一次寫的筆跡（小鎮紀錄裡存的）：爸爸看得到他的字長什麼樣 */
  recentWrites: { char: string; strokes: number[][]; blind: boolean }[]
  /** 魔法筆合體合出來過的詞（新的在前）：同一個字放進不同的詞裡，是詞素意識 */
  fused: string[]
  /**
   * 故事屋（src/play/Story.tsx）：每一本讀完幾遍、貼紙拿到幾張（一種結果一張）、還要先認識哪幾個字才打得開。
   * firstTry 是「選的頁第一次就選到幫得上忙的那個字」的比例（0–1，還沒選過是 null）——選項只有字，這是他自己讀出來的。
   */
  stories: { title: string; count: number; got: number; total: number; need: string[] }[]
  storyFirstTry: number | null
  reading: ReturnType<typeof readingReport>
  /**
   * 只差一顆就集滿的字，跟缺的是哪一顆。
   * 家長最用得上的一條：孩子端那隻角色也會講這個，但這裡一次看得到全部，
   * 可以挑一個跟他說「我們去把『田』補完吧」。
   */
  nearly: { char: string; deed: string; where: string | null }[]
}

/** 台灣日曆日計算，晚回來的題目另外標出，保留實際間隔。 */
export function readingReport(progress: Progress, shelf: Book[], today: string) {
  const answers = progress.storyRecall ?? []
  const mixups = new Map<string, number>()
  for (const a of answers) {
    if (a.char === a.picked) continue
    const pair = a.char + ' → ' + a.picked
    mixups.set(pair, (mixups.get(pair) ?? 0) + 1)
  }
  const stages = ([undefined, 1, 7] as const).map(after => {
    const group = answers.filter(a => a.after === after)
    const right = group.filter(a => a.char === a.picked)
    const late = group.filter(a => a.origin && after &&
      Date.parse(taiwanDay(a.at)) - Date.parse(taiwanDay(a.origin)) > after * 86400000)
    return {
      label: after === 7 ? '一週後' : after ? '隔日' : '第一次考',
      total: group.length, correct: right.length, late: late.length,
      chars: [...new Set(right.map(a => a.char))],
    }
  })
  // 2026-12-23 以前只有聽音找字，沒有記 ask
  const asks = ([['listen', '聽音找字'], ['picture', '看字選圖'], ['fill', '聽句填字']] as const).map(([ask, label]) => {
    const group = answers.filter(a => (a.ask ?? 'listen') === ask)
    return { label, total: group.length, correct: group.filter(a => a.char === a.picked).length }
  }).filter(a => a.total > 0)
  // 常用字：讀過的書裡一直出現、但從沒當過選項的（gateRules.ts）。最近一次第一下就對的算認得
  const common = commonChars(progress)
  const latest = new Map(answers.filter(a => common.has(a.char)).map(a => [a.char, a.char === a.picked]))
  const commonWords = { total: common.size, known: [...latest].filter(([, ok]) => ok).map(([c]) => c), missed: [...latest].filter(([, ok]) => !ok).map(([c]) => c) }
  const revisited = shelf.filter(b => {
    const log = progress.stories?.[b.story.id]
    if (!log?.count || !b.stickers.length) return false
    const last = taiwanDay(log.last)
    return b.stickers.every(s => s.got && taiwanDay(log.seen[s.beat]) < last)
  }).map(b => b.story.title)
  const fresh = Object.entries(progress.watched).filter(([, w]) => {
    const first = w.first ?? (w.count === 1 ? w.last : undefined)
    if (!first) return false
    const age = Date.parse(today) - Date.parse(taiwanDay(first))
    return age >= 0 && age < 7 * 86400000
  }).map(([char]) => char)
  // 檢討當時的前 67 本固定成一組，避免新上架的書改變比較基準。
  const original = new Set(STORIES.slice(0, 67).map(s => s.id))
  const pages = shelf.flatMap(b => b.story.pages.filter(freeChoice).map(p => ({
    original: original.has(b.story.id),
    seen: p.options.map(o => Boolean(progress.stories?.[b.story.id]?.seen[beatOf(p, o)])),
  })))
  const baseline = pages.filter(p => p.original)
  const branches = pages.flatMap(p => p.seen)
  return {
    stages, asks, commonWords, gate: progress.gate, revisited, fresh, branches: branches.length, explored: branches.filter(Boolean).length,
    baseline: {
      pages: baseline.length, full: baseline.filter(p => p.seen.every(Boolean)).length,
      branches: baseline.flatMap(p => p.seen).length, explored: baseline.flatMap(p => p.seen).filter(Boolean).length,
    },
    mixups: [...mixups].sort((a, b) => b[1] - a[1]).slice(0, 5),
  }
}

export function summarize(progress: Progress, characters: CharEntry[], now = new Date()): Summary {
  const today = taiwanDay(now)
  const watched = Object.entries(progress.watched || {})
  const recall = Object.entries(progress.recall || {})
  const puzzles = Object.entries(progress.puzzles || {})
  const pictures = new Map(characters.flatMap((c) => (c.words || []).map((w) => [w.text, w.emoji] as const)))
  const attempts = puzzles.reduce((n, [, p]) => n + p.count, 0)
  const stars = totalStars(progress)
  // 每個字拿到幾顆、做得到幾顆（孩子端看得到的字才算；拿不到的那顆不列入，不然永遠差一顆）
  const index = starIndex(progress)
  const visible = browseCharacters(characters)
  const counted = visible.map((entry) => {
    const got = index.get(entry.char) || 0
    const deeds = deedsFor(entry, new Set(visible.map((c) => c.char)))
    return { entry, got, deeds }
  })
  // 故事屋裡選對的字記成小書紀錄（句子是填好的整句），從故事的選項認得出哪幾筆是故事來的
  const shelf = shelfOf(visible, progress)
  const picks = shelf.flatMap((b) => b.story.pages.flatMap((page) => ('options' in page
    ? page.options.filter((o) => page.all || o.ok).map((o) => progress.books?.[page.ask.replace('＿', o.char)]) : [])))
    .filter((line): line is NonNullable<typeof line> => Boolean(line))
  const picked = picks.reduce((n, line) => n + line.count, 0)
  return {
    reading: readingReport(progress, shelf, today),
    stories: shelf.map((b) => ({ title: b.story.title, count: b.count, got: b.stickers.filter((x) => x.got).length, total: b.stickers.length, need: b.need })),
    storyFirstTry: picked ? picks.reduce((n, line) => n + line.right, 0) / picked : null,
    watched: watched.length,
    watchedToday: watched.filter(([, w]) => taiwanDay(w.last) === today).length,
    known: recall.filter(([, r]) => r.box > 0).length,
    dueToday: recall.filter(([, r]) => r.due <= today).length,
    tricky: recall.filter(([, r]) => r.wrong > 0)
      .sort((a, b) => b[1].wrong - a[1].wrong || a[1].right - b[1].right)
      .slice(0, 6).map(([char, r]) => ({ char, wrong: r.wrong, right: r.right })),
    words: puzzles.length,
    wordsToday: puzzles.filter(([, p]) => taiwanDay(p.first) === today).length,
    firstTry: attempts ? puzzles.reduce((n, [, p]) => n + p.right, 0) / attempts : null,
    practice: puzzles.filter(([, p]) => p.lastOk === false)
      .sort((a, b) => Date.parse(b[1].last) - Date.parse(a[1].last))
      .slice(0, 8).map(([word, p]) => ({ word, char: p.char })),
    talk: puzzles.filter(([word]) => !NO_PICTURE.has(word))
      .sort((a, b) => Date.parse(b[1].first) - Date.parse(a[1].first))
      .slice(0, 3).map(([word]) => ({ word, emoji: pictures.get(word) })),
    traced: Object.keys(progress.town || {}).length,
    notWritten: visible.filter((c) => progress.watched?.[c.char] && !(progress.town?.[c.char]?.blind))
      .sort((a, b) => (progress.watched[b.char].count) - (progress.watched[a.char].count)).slice(0, 10).map((c) => c.char),
    onlyOnce: visible.filter((c) => progress.watched?.[c.char]?.count === 1)
      .sort((a, b) => Date.parse(progress.watched[a.char].last) - Date.parse(progress.watched[b.char].last)).slice(0, 10).map((c) => c.char),
    writeLevels: Object.entries(progress.town || {}).reduce((acc, [char, r]) => {
      // writeLevel 是「下一次要怎麼寫」：描過一次 → 下次看一眼。家長看的是「現在到哪」，所以直接用它的名字
      acc[writeLevel(r)].push(char)
      return acc
    }, { trace: [], look: [], blind: [], memory: [] } as Record<WriteLevel, string[]>),
    wroteThisWeek: Object.values(progress.town || {}).filter((r) => now.getTime() - Date.parse(r.last) < 7 * 864e5).length,
    wroteToday: Object.values(progress.town || {}).filter((r) => r.last && taiwanDay(r.last) === today).length,
    recentWrites: Object.entries(progress.town || {}).filter(([, r]) => r.strokes?.length)
      .sort((a, b) => Date.parse(b[1].last) - Date.parse(a[1].last)).slice(0, 10)
      .map(([char, r]) => ({ char, strokes: r.strokes, blind: (r.blind || 0) > 0 })),
    fused: Object.entries(progress.fused || {}).sort((a, b) => Date.parse(b[1]) - Date.parse(a[1])).map(([word]) => word),
    stars: stars,
    partners: partnerCount(stars),
    toNextPartner: nextPartner(stars)?.need ?? null,
    full: counted.filter((c) => c.got > 0 && c.got >= c.deeds.length).map((c) => c.entry.char),
    nearly: counted.filter((c) => c.got > 0 && c.got + 1 === c.deeds.length).slice(0, 8).map((c) => {
      const has = charStars(progress, c.entry.char)
      const missing = c.deeds.find((d) => !has[d.id])!
      return { char: c.entry.char, deed: missing.label, where: missing.where }
    }),
  }
}
