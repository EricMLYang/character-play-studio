// 照「今天的路」每天學 2 個新字、讀 1 本新書，看新字什麼時候輪到、新書會不會斷。改了 src/play/today.ts 的排法就跑一次。
//
//   node docs/common-chars/check/daily.mjs            全新的孩子，給別人的版本（讀完頭五本以後開始算）
//   node docs/common-chars/check/daily.mjs home 200   自己家的字庫，全新的孩子，模擬 200 天
//   node docs/common-chars/check/daily.mjs now        照 data/progress.json 現在的進度往下算（只讀，不會寫）
import fs from 'node:fs'
import path from 'node:path'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const [mode = 'share', days = '200'] = process.argv.slice(2)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const load = (file) => import(pathToFileURL(path.join(ROOT, file)))
if (mode === 'share') globalThis.__CPS_SHARE__ = true
// 前端模組的相對路徑不帶副檔名（給 Vite 用），Node 找不到時補上 .ts
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context)
    throw error
  }
} })

const { forOthers } = await load('server/share-library.mjs')
const { STORIES, choiceChars } = await load('shared/stories.mjs')
const { completeWatch, readStory } = await load('shared/domain.mjs')
const { COMMON_CHARS } = await load('shared/common-chars.mjs')
const { FIRST_BOOKS } = await load('src/play/guide.ts')
const { shelfOf } = await load('src/play/stories.ts')
const { todayPath } = await load('src/play/today.ts')

const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/characters.json'), 'utf8')).characters
const library = (mode === 'share' ? forOthers(all) : all).filter((c) => !c.hidden)
// 每天都從台灣早上 10 點開始算，UTC 的日期才會跟台灣的日期一樣
const day0 = Date.parse(`${mode === 'now' ? new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10) : '2026-06-01'}T02:00:00Z`)
const at = (day, minute) => new Date(day0 + day * 864e5 + minute * 6e4).toISOString()

let progress = { watched: {} }
if (mode === 'now') progress = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/progress.json'), 'utf8'))
else {
  const first = FIRST_BOOKS.map((id) => STORIES.find((s) => s.id === id)).filter(Boolean)
  for (const c of new Set(first.flatMap(choiceChars))) progress = completeWatch(progress, c, at(0, 1))
  for (const s of first) progress = readStory(progress, s.id, undefined, true, at(0, 2))
}

let dry = 0, longest = 0, full = 0
const rows = [], when = {}
for (let day = 1; day <= Number(days); day++) {
  const today = at(day, 0).slice(0, 10), got = []
  for (let i = 0; i < 2; i++) {
    const step = todayPath(library, progress, today).find((s) => s.id === 'new')
    if (step?.go?.kind !== 'char') break
    got.push(step.go.char); when[step.go.char] = day
    progress = completeWatch(progress, step.go.char, at(day, i))
  }
  const shelf = shelfOf(library, progress), fresh = shelf.find((b) => b.open && !b.count), open = shelf.filter((b) => b.open).length
  dry = fresh ? 0 : dry + 1
  if (open < Math.min(90, shelf.length)) longest = Math.max(longest, dry)
  else full ||= day
  if (fresh) progress = readStory(progress, fresh.story.id, undefined, true, at(day, 5))
  rows.push(got.map((c) => (COMMON_CHARS.includes(c) ? `〔${c}〕` : c)).join(''))
  if (!got.length) break
}
const daily = [...COMMON_CHARS].map((c) => when[c]).filter(Boolean).sort((a, b) => a - b)
console.log(`字庫 ${library.length} 字；書櫃滿在第 ${full} 天，開滿之前最長 ${longest} 天沒有新書`)
console.log(`日常用字表：第一個在第 ${daily[0]} 天，一半在第 ${daily[Math.floor(daily.length / 2)]} 天以前，${daily.length} 個全部在第 ${daily.at(-1)} 天以前。〔〕是表上的字`)
for (let i = 0; i < rows.length; i += 10) console.log(String(i + 1).padStart(4), rows.slice(i, i + 10).join(' '))
