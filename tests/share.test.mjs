// 給別人的版本（shared/edition.mjs 的 SHARE）：拿掉他的名字、照他的玩具畫的主角、別人的角色名之後，每個玩法都還要接得起來。
// 旗標要在載入別的模組**之前**設好，所以下面一律用動態 import。安裝檔裡還有沒有漏網的字串，由 app-build 最後再掃一次。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { registerHooks } from 'node:module'

globalThis.__CPS_SHARE__ = true
// src/ 裡的 import 不寫副檔名（Vite 會補），Node 不會
registerHooks({
  resolve(spec, context, next) {
    try { return next(spec, context) } catch (error) {
      if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, context)
      throw error
    }
  },
})
const { SHARE, SHARE_NAMES, HOME_HEROES, HOME_STORIES } = await import('../shared/edition.mjs')
const { HOME_CHARS, HOME_NAME, OTHERS_MEDIA, forOthers, leaksIn } = await import('../server/share-library.mjs')
const { buildSnapshot } = await import('../server/app-bundle.mjs')
const { AUTHOR_NAME } = await import('../src/lib/playerName.ts')
const { STORIES, choiceChars, storyChars } = await import('../shared/stories.mjs')
const { NAMES } = await import('../shared/names.mjs')
const { QUESTS } = await import('../shared/adventures.mjs')
const { SPELLS } = await import('../shared/spells.mjs')
const { recordEvent } = await import('../shared/play-events.mjs')
const { FIRST_BOOKS } = await import('../src/play/guide.ts')
const { POSES } = await import('../src/play/poses.ts')
const { PARTNERS } = await import('../src/play/partners.ts')
const { SHELF_FULL, shelfOf } = await import('../src/play/stories.ts')
const { todayPath } = await import('../src/play/today.ts')

const root = new URL('../', import.meta.url)
const read = (file) => fs.readFileSync(new URL(file, root), 'utf8')
const home = JSON.parse(read('data/characters.json')).characters
const library = forOthers(home)
const known = new Set(library.map((c) => c.char))

test('字庫：自家的字拿掉了，沒有別人的角色名和他的名字，每張卡都還有詞可以教', () => {
  assert.ok(SHARE)
  assert.equal(HOME_NAME, AUTHOR_NAME, '他的名字兩邊要一樣，打包時才換得乾淨')
  assert.equal(library.length, home.length - HOME_CHARS.length)
  assert.ok(HOME_CHARS.every((c) => !known.has(c)))
  const { snapshot, mediaFiles } = buildSnapshot({ characters: home, parts: {}, progress: { watched: {} }, share: true })
  assert.deepEqual(leaksIn(JSON.stringify(snapshot)), [])
  assert.ok(OTHERS_MEDIA.every((file) => !mediaFiles.includes(file)), '畫面就是別人角色的影片不能帶')
  for (const c of snapshot.characters) assert.ok(c.words.some((w) => w.text && w.emoji), `「${c.char}」一個有圖的詞都沒有`)
})

test('濾字庫不會改到原本那一份：家裡的版本照舊', () => {
  const before = structuredClone(home)
  forOthers(home)
  assert.deepEqual(home, before)
  const kept = buildSnapshot({ characters: home, parts: {}, progress: { watched: {} } }).snapshot.characters
  assert.equal(kept.length, home.filter((c) => !c.hidden).length)
})

test('故事：有玩具主角的不放，其他每一本的字都在字庫裡、都上得了書架', () => {
  assert.ok(HOME_STORIES.every((id) => !STORIES.some((s) => s.id === id)))
  for (const s of STORIES) assert.deepEqual(storyChars(s).filter((c) => !known.has(c)), [], `〈${s.title}〉有字庫沒有的字`)
  assert.equal(shelfOf(library, { watched: {} }).length, STORIES.length)
  assert.ok(FIRST_BOOKS.every((id) => STORIES.some((s) => s.id === id)))
})

test('玩具主角只出現在不放的那幾本、和入口關掉的兩個玩法裡', () => {
  const uses = (file) => HOME_HEROES.some((id) => new RegExp(`hero[:/]${id}\\b`).test(read(file)))
  const list = (dir) => fs.readdirSync(new URL(dir, root), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => dir + f)
  const found = list('src/').filter(uses)
  assert.deepEqual(found.filter((f) => f.startsWith('src/story/scenes/')).map((f) => f.slice('src/story/scenes/'.length, -3)).sort(), [...HOME_STORIES].sort())
  assert.deepEqual(found.filter((f) => !f.startsWith('src/story/scenes/')).sort(), ['src/play/SunSpell.tsx', 'src/play/breakfastScenes.ts'])
  // 這兩個玩法的入口（games.tsx、Spell.tsx）要看 SHARE
  assert.match(read('src/play/games.tsx').split('\n').find((l) => l.includes("id: 'breakfast'")), /SHARE \?/)
  assert.match(read('src/play/Spell.tsx').split('\n').find((l) => l.includes('const sunEntry')), /!SHARE &&/)
  assert.ok(HOME_HEROES.every((id) => !POSES[id] && !PARTNERS.some((p) => p.id === id)))
})

test('對戰名單：照家人畫的主角不寫家裡的叫法', () => {
  // 名單的名字從 src/anim/heroes/ 讀（battle/roster.ts）；寫英文名字的都是家人
  const dir = new URL('src/anim/heroes/', root)
  const latin = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && /[a-z]/i.test(JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')).name ?? ''))
  assert.deepEqual(latin.map((f) => f.split('.')[0]).filter((id) => POSES[id] && !SHARE_NAMES[id]), [])
  // 新的叫法要有音檔可以唸：字庫的語詞本來就會做
  const words = new Set(library.flatMap((c) => c.words.map((w) => w.text)))
  assert.ok(Object.values(SHARE_NAMES).every((name) => words.has(name)))
})

test('主角館、冒險、魔法筆用到的字都還在', () => {
  const han = (text) => [...text].filter((c) => /\p{Script=Han}/u.test(c))
  assert.deepEqual(NAMES.filter((n) => han(n.text).some((c) => !known.has(c))).map((n) => n.text), [])
  assert.deepEqual(SPELLS.map((s) => s.char).filter((c) => !known.has(c)), [])
  const lost = QUESTS.flatMap((q) => [q.answer, q.write]).filter((c) => home.some((e) => e.char === c) && !known.has(c))
  assert.deepEqual(lost, [])
})

test('照今天的路走：書櫃開滿以前，不會連續兩天沒有新書', () => {
  let n = 0
  const play = (p, kind, body, at) => {
    const r = recordEvent(p, kind, { id: `share-test-${n++}`, at, ...body }, (c) => known.has(c))
    assert.ok(!r.error, r.error)
    return r.progress
  }
  const start = Date.parse('2026-06-01T02:00:00Z')
  const at = (day, minute) => new Date(start + day * 864e5 + minute * 6e4).toISOString()
  let p = { watched: {} }
  const first = FIRST_BOOKS.map((id) => STORIES.find((s) => s.id === id))
  for (const c of new Set(first.flatMap(choiceChars))) p = play(p, 'watch', { char: c }, at(0, 1))
  for (const s of first) p = play(p, 'story', { char: s.id, done: true }, at(0, 2))
  let dry = 0
  for (let day = 1; day <= 200; day++) {
    const today = at(day, 0).slice(0, 10)
    for (let i = 0; i < 2; i++) {
      const stop = todayPath(library, p, today).find((s) => s.id === 'new')
      if (stop?.go?.kind !== 'char') break
      p = play(p, 'watch', { char: stop.go.char }, at(day, i))
    }
    const shelf = shelfOf(library, p)
    if (shelf.filter((b) => b.open).length >= Math.min(SHELF_FULL, STORIES.length)) return
    const fresh = shelf.find((b) => b.open && !b.count)
    dry = fresh ? 0 : dry + 1
    assert.ok(dry < 2, `第 ${day} 天，連續兩天沒有新書`)
    if (fresh) p = play(p, 'story', { char: fresh.story.id, done: true }, at(day, 5))
  }
  assert.fail('兩百天還開不滿書櫃')
})
