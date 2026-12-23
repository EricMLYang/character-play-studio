// 內容審核：照 docs/audit-standard.md 量「檢查抓不到、但孩子看得出來」的瑕疵。
//
//   npm run audit                          # 故事、主角館、識字動畫全部量一遍
//   npm run audit -- --story cake,dad      # 只量幾本（--story 不接值是全部的故事）
//   npm run audit -- --name robot --char 貓狗
//   npm run audit -- --only 靜止,太小       # 只看某幾類
//   npm run audit -- --count               # 只印每一類幾段
//
// 量出來的是「可疑」，不是錯誤（不會 exit 1）：關燈戲、躲起來、忍住不動都可能是故意的，一律打開 anim:shot 看過才改。
// 直接用引擎算每一格，不開瀏覽器。關節動畫的書（films/）沒有角色資料，量不到，只能看總覽圖。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadStoryScenes } from './story-check.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KINDS = ['靜止', '同一張臉', '太小', '切掉', '蓋臉', '太晚出現', '太暗', '沒音效', '換頁換臉', 'emoji臉', '粗線', '倒著走', '撞了沒聲', '憑空冒出']
/** 每 STEP 秒量一格 */
const STEP = 0.05
/** 站著等的符號：有在動，但看起來還是同一個畫面 */
const IDLE_FX = new Set(['sweat', 'zzz', 'stink', 'dizzy', 'bubble'])

/** 側面走路、跑步、飛的姿勢，和側面畫的動物車輛（蝴蝶、蜜蜂左右差不多，不算） */
const WALKING = /^hero:[\w-]+\/(run|dash|tiptoe|walk|fast|getaway|sprint|sneak|sack|sneaksack|fly|charge)$/
const SIDED = /^prop:(leopard-run|swallow|fish|horse|cow|deer|car-|cat$|firetruck|train|duckling|goose|snake-flower)/

const args = process.argv.slice(2)
const pick = { story: null, name: null, char: null }
let only = KINDS, countOnly = false
for (let i = 0; i < args.length; i++) {
  const value = () => (args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : '')
  if (args[i] === '--story') pick.story = value().split(',').filter(Boolean)
  else if (args[i] === '--name') pick.name = value().split(',').filter(Boolean)
  else if (args[i] === '--char') pick.char = [...value()].filter((c) => /\p{Script=Han}/u.test(c))
  else if (args[i] === '--only') only = value().split(',').filter((k) => KINDS.includes(k))
  else if (args[i] === '--count') countOnly = true
  else { console.error(`audit：不認得 ${args[i]}`); process.exit(1) }
}
if (!pick.story && !pick.name && !pick.char) Object.assign(pick, { story: [], name: [], char: [] })

// 先載入一次故事檔，補上「不帶副檔名」的 import 規則（story-check 的 hook）
await loadStoryScenes('cold')
const { actorsAt, baseActorsAt, viewAt, lightAt, bodyBox, durOf } = await import('../src/anim/clip.ts')
const { STORIES, beatsOf, isChoice, beatOf, advances } = await import('../shared/stories.mjs')
const voice = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'public/voice/index.json'), 'utf8')).items } catch { return {} } })()

const isCast = (emoji) => emoji.startsWith('hero:')
const heightIn = (a, view) => { const b = bodyBox({ ...a, sy: a.sy * 1 }, 0.46); return (b.y1 - b.y0) * (a.emoji.startsWith('prop:') ? 1 : Math.abs(a.sy)) / (view.y1 - view.y0) }
/** 臉大概在圖的上半部中間 */
const faceOf = (a) => { const r = a.size * a.s; const feet = a.y + a.size * 0.42; return { x0: a.x - r * 0.22, x1: a.x + r * 0.22, y0: feet - r * a.sy * 0.86, y1: feet - r * a.sy * 0.42 } }
const areaOf = (b) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0)
const overlap = (a, b) => areaOf({ x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1) })
const upright = (a) => Math.abs(((a.r % 360) + 540) % 360 - 180) < 30

/** 連續成立的時段 */
function runs(flags, min) {
  const out = []
  let from = -1
  for (let i = 0; i <= flags.length; i++) {
    if (flags[i] && from < 0) from = i
    if (!flags[i] && from >= 0) { if ((i - from) * STEP >= min) out.push([from * STEP, i * STEP]); from = -1 }
  }
  return out
}
const span = ([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}s`

/** 量一支劇本，回一串 [類別, 說明] */
export function measure(clip, { option = false } = {}) {
  const found = []
  const n = Math.round(clip.duration / STEP)
  const frames = Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.min(clip.duration, i * STEP)
    const actors = actorsAt(clip, t)
    return { t, view: viewAt(clip, t), actors: actors.filter((a) => a.visible && a.o > 0.3 && a.s > 0.05), base: baseActorsAt(clip, t).filter((a) => a.visible && a.o > 0.05) }
  })
  const fxLive = (t) => (clip.fx ?? []).some((f) => !IDLE_FX.has(f.kind) && t >= f.at && t <= f.at + (f.dur ?? 0.6))
    || (clip.fx ?? []).some((f) => IDLE_FX.has(f.kind) && t >= f.at && t <= f.at + 0.3)
  const camLive = (t) => (clip.camera ?? []).some((c) => t >= c.at && t <= c.at + (c.do === 'follow' ? 0.4 : c.dur))
  const glyphLive = (t) => (clip.glyph ?? []).some((g) => t >= g.at && t <= g.at + (g.do === 'ask' ? 0.35 : g.dur)) || clip.builds.some((b) => t >= b.at && t <= b.at + b.dur + 0.3)

  // 靜止：跟 0.1 秒前比，每個角色在畫面上都沒有動（只看劇本寫的動作，引擎自動加的呼吸、晃一下不算）
  const moved = frames.map(({ t, base, view }, i) => {
    if (i < 2 || fxLive(t) || camLive(t) || glyphLive(t)) return true
    const h = view.y1 - view.y0
    const old = new Map(frames[i - 2].base.map((a) => [a.id, a]))
    if (old.size !== base.length) return true
    return base.some((a) => {
      const b = old.get(a.id)
      if (!b || b.emoji !== a.emoji || b.flip !== a.flip || b.tint !== a.tint) return true
      const size = a.size * a.s
      return Math.hypot(a.x - b.x, a.y - b.y) / h > 0.003 || Math.abs(a.r - b.r) * size / h > 0.12
        || Math.abs(a.s * a.sy - b.s * b.sy) * a.size / h > 0.003 || Math.abs(a.o - b.o) > 0.05
    })
  })
  for (const r of runs(moved.map((m) => !m), 0.75)) found.push(['靜止', span(r), r[1] - r[0]])

  // 同一張臉：畫面上所有主角的姿勢都沒換，也沒有大動作
  const heroes = (f) => f.base.filter((a) => isCast(a.emoji) || a.emoji.startsWith('prop:'))
  const same = frames.map((f, i) => {
    if (i < 4) return false
    const old = new Map(heroes(frames[i - 1]).map((a) => [a.id, a]))
    const now = heroes(f)
    if (!now.length) return false
    return now.every((a) => { const b = old.get(a.id); return b && b.emoji === a.emoji && Math.hypot(a.x - b.x, a.y - b.y) < 0.9 && Math.abs(a.r - b.r) < 8 })
  })
  for (const r of runs(same, 2.2)) found.push(['同一張臉', span(r), r[1] - r[0]])

  const say = clip.cues.find((c) => 'say' in c)
  if (say) {
    const dur = voice[say.say]?.dur ?? 1.5
    const heard = frames.filter((f) => f.t >= say.at && f.t <= say.at + dur)
    const most = Math.max(...heard.map((f) => Math.max(0, ...f.actors.filter((a) => isCast(a.emoji) || a.emoji.startsWith('prop:')).map((a) => heightIn(a, f.view)))))
    if (most < 0.35) found.push(['太小', `唸句子時最大的角色只有畫面高 ${(most * 100).toFixed(0)}%`, 1 - most])
  }

  // 切掉、蓋臉：只看站直、在場超過半秒的主角；正在進出場的不算
  const ids = [...new Set(frames.flatMap((f) => f.actors.filter((a) => isCast(a.emoji)).map((a) => a.id)))]
  for (const id of ids) {
    const travelling = (t) => clip.moves.some((m) => m.actor === id && ['enter', 'moveTo', 'drop', 'vanish', 'pop'].includes(m.do) && t >= m.at - 0.05 && t <= m.at + durOf(m) + 0.05)
    const cut = frames.map((f) => {
      const a = f.actors.find((x) => x.id === id)
      if (!a || !upright(a) || travelling(f.t)) return false
      const face = faceOf(a), inside = overlap(face, f.view) / areaOf(face)
      return inside < 0.7 && inside > 0.02
    })
    for (const r of runs(cut, 0.5)) found.push(['切掉', `「${id}」的臉 ${span(r)}`, r[1] - r[0]])
    const covered = new Map()
    frames.forEach((f, i) => {
      const at = f.actors.findIndex((x) => x.id === id), a = f.actors[at]
      if (!a || !upright(a) || lightAt(clip, f.t) > 0.5) return
      const face = faceOf(a)
      for (const b of f.actors.slice(at + 1)) {
        const r = b.size * b.s
        // 圖的四周是空的：蓋的那一張只算中間
        const body = { x0: b.x - r * 0.28, x1: b.x + r * 0.28, y0: b.y + b.size * 0.42 - r * b.sy * 0.8, y1: b.y + b.size * 0.42 }
        if (overlap(face, body) / areaOf(face) > 0.55) (covered.get(b.id) ?? covered.set(b.id, Array(n + 1).fill(false)).get(b.id))[i] = true
      }
    })
    for (const [by, flags] of covered) for (const r of runs(flags, 0.5)) found.push(['蓋臉', `「${id}」被「${by}」擋住 ${span(r)}`, r[1] - r[0]])
  }

  if (option) {
    const start = new Set(frames[0].base.map((a) => `${a.id}|${a.emoji}`))
    const first = frames.find((f) => f.actors.some((a) => !start.has(`${a.id}|${a.emoji}`) && !isCast(a.emoji) && a.x + a.size * a.s * 0.3 > f.view.x0 && a.x - a.size * a.s * 0.3 < f.view.x1 && a.y + a.size * a.s * 0.3 > f.view.y0))
    const cast = frames.find((f) => f.actors.some((a) => !frames[0].base.some((b) => b.id === a.id) && a.x > f.view.x0 && a.x < f.view.x1))
    const at = Math.min(first?.t ?? 99, cast?.t ?? 99)
    if (at > 1.05 && at < 99) found.push(['太晚出現', `${at.toFixed(1)}s 才看到新東西`, at])
  }

  for (const r of runs(frames.map((f) => lightAt(clip, f.t) > 0.62), 1)) found.push(['太暗', span(r), r[1] - r[0]])
  if (!clip.cues.some((c) => 'sfx' in c)) found.push(['沒音效', '整段沒有音效', 1])
  // 頭上飄一張 emoji 臉代替表情：主角有自己的姿勢可以演
  const faces = (clip.fx ?? []).filter((f) => f.kind === 'pop' && f.emoji && /^[\u{1F600}-\u{1F64F}\u{1F910}-\u{1F92F}\u{1F970}-\u{1F97A}]/u.test(f.emoji) && clip.actors.some((a) => a.id === f.actor && isCast(a.emoji)))
  if (faces.length) found.push(['emoji臉', faces.map((f) => `${f.at}s「${f.actor}」${f.emoji}`).join('、'), faces.length])
  // 同一刻疊了一堆線或管子：多半是拿線去拼水、土、彩虹、聲波，看起來一截一截；改用 fx 的 shape（src/anim/shape.ts）
  let most = 0, when = 0
  for (const { t } of frames) {
    const lines = (clip.fx ?? []).filter((f) => (f.kind === 'line' || f.kind === 'tube') && t >= f.at && t < f.at + (f.dur ?? 0.5)).length
    if (lines > most) { most = lines; when = t }
  }
  if (most >= 15) found.push(['粗線', `${when.toFixed(1)}s 同時有 ${most} 條線`, most])
  // 倒著走：圖預設都朝左，往右移要翻面。往後跳、被撞飛、被拖走、順水漂是對的，只看跑步走路的姿勢和有方向的動物車輛
  for (const id of new Set(clip.actors.map((a) => a.id))) {
    let fast = 0
    const back = frames.map((f, i) => {
      const a = f.actors.find((x) => x.id === id), b = i ? frames[i - 1].actors.find((x) => x.id === id) : null
      if (!a || !b || !(WALKING.test(a.emoji) || SIDED.test(a.emoji)) || a.x < f.view.x0 || a.x > f.view.x1) return false
      const vx = (a.x - b.x) / STEP
      if (Math.abs(vx) < 16 || (vx > 0) === !!a.flip) return false
      fast = Math.max(fast, Math.abs(vx))
      return true
    })
    for (const r of runs(back, 0.3)) found.push(['倒著走', `「${id}」 ${span(r)}`, fast])
  }
  // 畫面重重震一下，卻沒有聲音
  const sounds = clip.cues.filter((c) => 'sfx' in c)
  for (const c of clip.camera ?? []) if (c.do === 'shake' && (c.amount ?? 1) >= 1.2 && !sounds.some((s) => s.at > c.at - 0.35 && s.at < c.at + 0.25)) found.push(['撞了沒聲', `${c.at}s 畫面震一下`, 1])
  // 憑空冒出：活的角色在畫面中間從小變大長出來，旁邊又沒有煙或亮光。變出來的、從洞裡長出來的不算
  for (const m of clip.moves) {
    if (m.do !== 'pop' || (m.dur ?? 0.35) < 0.15) continue
    const a = actorsAt(clip, Math.min(clip.duration, m.at + 0.12)).find((x) => x.id === m.actor)
    if (!a || !(a.emoji.startsWith('hero:') || SIDED.test(a.emoji)) || a.x < 12 || a.x > 148) continue
    if ((clip.fx ?? []).some((f) => ['burst', 'pop', 'shape'].includes(f.kind) && Math.abs(f.at - m.at) <= 0.3)) continue
    found.push(['憑空冒出', `「${m.actor}」 ${m.at}s`, 1])
  }
  return found
}

/** 換頁：上一段最後一格 → 下一段第一格，同一位主角的姿勢要一樣（位置、大小由 story:check 管） */
function seams(story, scenes) {
  const joins = []
  let before = []
  for (const page of story.pages) {
    if (!isChoice(page)) { for (const b of before) joins.push([b, beatOf(page)]); before = [beatOf(page)]; continue }
    const beats = (ok) => page.options.filter((o) => Boolean(advances(page, o)) === ok).map((o) => beatOf(page, o))
    for (const o of page.options) for (const b of [...before, ...beats(false), ...(page.all ? beats(true) : [])]) if (b !== beatOf(page, o)) joins.push([b, beatOf(page, o)])
    before = beats(true)
  }
  const out = []
  for (const [a, b] of joins) {
    const from = scenes[a], to = scenes[b]
    if (!from || !to || from.film) continue
    const end = new Map(baseActorsAt(from, from.duration).filter((x) => x.visible && x.o > 0.3).map((x) => [x.id, x]))
    for (const s of baseActorsAt(to, 0)) {
      const e = end.get(s.id)
      if (e && s.visible && s.o > 0.3 && (e.emoji !== s.emoji || e.flip !== s.flip)) out.push(`${a} → ${b}：「${s.id}」${e.emoji !== s.emoji ? `${e.emoji} → ${s.emoji}` : '突然轉身'}`)
    }
  }
  return [...new Set(out)]
}

const load = async (file) => (await import(pathToFileURL(path.join(ROOT, file)).href)).default
const total = Object.fromEntries(KINDS.map((k) => [k, 0]))
let films = 0, clips = 0
function report(where, clip, opts) {
  if (clip.film) { films++; return }
  clips++
  const hits = measure(clip, opts).filter(([k]) => only.includes(k))
  for (const [k] of hits) total[k]++
  if (!countOnly) for (const [k, text] of hits) console.log(`${k}\t${where}\t${text}`)
}
if (pick.story) for (const story of STORIES.filter((s) => !pick.story.length || pick.story.includes(s.id))) {
  const scenes = await loadStoryScenes(story.id)
  for (const beat of beatsOf(story)) if (scenes?.[beat]) report(`${story.id}/${beat}`, scenes[beat], { option: beat.includes(':') })
  if (scenes && only.includes('換頁換臉')) for (const text of seams(story, scenes)) { total['換頁換臉']++; if (!countOnly) console.log(`換頁換臉\t${story.id}\t${text}`) }
}
const list = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.ts') && f !== 'index.ts').map((f) => f.slice(0, -3))
if (pick.name) for (const id of list('src/names/scenes').filter((x) => !pick.name.length || pick.name.includes(x))) report(`主角館/${id}`, await load(`src/names/scenes/${id}.ts`))
if (pick.char) for (const c of list('src/anim/clips').filter((x) => !pick.char.length || pick.char.includes(x))) report(`字/${c}`, await load(`src/anim/clips/${c}.ts`))
console.log(`\n量了 ${clips} 段${films ? `（另有 ${films} 段關節動畫量不到，看總覽圖）` : ''}：${only.map((k) => `${k} ${total[k]}`).join('、')}`)
