import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { STORIES } from '../../shared/stories.mjs'

/**
 * 單機版家長面板的「他學了什麼」（DeviceParent.tsx）：全部從紀錄算，沒有新的進度欄位。純函式，好測。
 * 「還不熟」只算他自己認、最近一次認錯的字：餵大怪獸、故事屋的過三關。看過幾次不算，看過不等於認得。
 */
export type ParentReport = {
  today: { words: string[]; books: string[] }
  /** 看過的字，新的在前 */
  words: string[]
  /** 自己寫過（描過）的字有幾個 */
  written: number
  books: { title: string; count: number }[]
  shaky: string[]
  /** 自己認過（考過）幾個字：一個都沒有的時候不能說「都很熟」 */
  tested: number
}

export function parentReport(library: CharEntry[], progress: Progress, today = taiwanDay()): ParentReport {
  const known = new Set(library.map((c) => c.char))
  const on = (at?: string) => Boolean(at) && taiwanDay(at!) === today
  const watched = Object.entries(progress.watched ?? {}).filter(([c]) => known.has(c))
    .sort((a, b) => (b[1].first ?? b[1].last).localeCompare(a[1].first ?? a[1].last))
  const title = new Map(STORIES.map((s) => [s.id, s.title]))
  const read = Object.entries(progress.stories ?? {}).filter(([id, s]) => s.count > 0 && title.has(id)).sort((a, b) => b[1].last.localeCompare(a[1].last))
  /** 每個字最近一次自己認的結果 */
  const latest = new Map<string, { at: string; ok: boolean }>()
  const answer = (char: string, at: string, ok: boolean) => {
    if (known.has(char) && at >= (latest.get(char)?.at ?? '')) latest.set(char, { at, ok })
  }
  // 餵大怪獸答錯的字當天就要再考（domain.mjs 的 recall）：到期日就是那一天＝最近一次是錯的
  for (const [c, r] of Object.entries(progress.recall ?? {})) answer(c, r.last, r.due > taiwanDay(r.last))
  for (const a of progress.storyRecall ?? []) answer(a.char, a.at, a.picked === a.char)
  return {
    today: { words: watched.filter(([, w]) => on(w.first ?? w.last)).map(([c]) => c).reverse(), books: read.filter(([, s]) => on(s.completed ?? s.last)).map(([id]) => title.get(id)!) },
    words: watched.map(([c]) => c),
    written: Object.keys(progress.town ?? {}).filter((c) => known.has(c)).length,
    books: read.map(([id, s]) => ({ title: title.get(id)!, count: s.count })),
    shaky: [...latest].filter(([, r]) => !r.ok).sort((a, b) => b[1].at.localeCompare(a[1].at)).map(([c]) => c),
    tested: latest.size,
  }
}
