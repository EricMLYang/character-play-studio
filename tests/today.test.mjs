import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// 前端模組用不帶副檔名的相對路徑（給 Vite 用），Node 找不到時補上 .ts 再試
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context) } catch (error) {
      if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context)
      throw error
    }
  },
})

const { todayPath, currentStop, pathDone, NEW_PER_DAY } = await import('../src/play/today.ts')

const today = '2026-10-22'
// 台灣時間 2026-10-22 早上，存成 UTC
const now = '2026-10-22T01:00:00Z'
const before = '2026-10-19T01:00:00Z'
const entry = (char, i, words = []) => ({ char, zhuyin: '', meaning: '', emoji: '', priority: i, media: [], words })
// 河、海、湖、洗 住三點水；火、山、口、木 各自那一家只有自己；早、晚 住日字旁
const library = ['河', '海', '湖', '洗', '火', '山', '口', '木', '早', '晚'].map((c, i) => entry(c, i, c === '火' ? [{ text: '火車', emoji: '🚂' }] : []))
const watched = (chars, at, count = 1) => Object.fromEntries([...chars].map((c) => [c, { count, last: at }]))
const ids = (stops) => stops.map((s) => s.id)

test('字還太少的時候只有新朋友跟回家：其他玩法都要先有看過的字', () => {
  const stops = todayPath(library, { watched: watched('火山', before) }, today)
  assert.deepEqual(ids(stops), ['new', 'home'])
  assert.equal(stops[0].need, NEW_PER_DAY)
  assert.equal(currentStop(stops).id, 'new')
  assert.equal(pathDone(stops), false)
})

test('看過四個字之後五站都在，順序固定', () => {
  const stops = todayPath(library, { watched: watched('火山口木', before) }, today)
  assert.deepEqual(ids(stops), ['recall', 'new', 'family', 'read', 'home'])
  for (const s of stops) {
    assert.ok(s.say && s.hint && s.cta && s.hero, s.id)
    assert.ok(s.need >= 1, s.id)
  }
})

test('新朋友優先挑能讓某一家湊起來的字：看過河，就先推海、湖', () => {
  const stops = todayPath(library, { watched: watched('河火山口', before) }, today)
  const fresh = stops.find((s) => s.id === 'new')
  assert.deepEqual(fresh.chars, ['海', '湖'], '河的家人排在前面，不是照字庫順序')
  assert.deepEqual(fresh.go, { kind: 'char', char: '海' })
  assert.equal(fresh.done, 0)
})

test('今天第一次看的字算新朋友做到了，同一天重算不會換掉', () => {
  const progress = { watched: { ...watched('河火山口', before), 海: { count: 1, last: now } } }
  const stops = todayPath(library, progress, today)
  const fresh = stops.find((s) => s.id === 'new')
  assert.deepEqual(fresh.chars, ['海', '湖'])
  assert.equal(fresh.done, 1)
  assert.deepEqual(fresh.go, { kind: 'char', char: '湖' }, '按鈕直接帶去還沒看的那個')
  // 看第二次還是今天的新字；看了很多次就不是了
  const again = todayPath(library, { watched: { ...progress.watched, 海: { count: 2, last: now } } }, today)
  assert.equal(again.find((s) => s.id === 'new').done, 1)
})

test('新朋友兩邊輪流：雙數日先教日常用字表，單數日先教讀過的書裡常出現的字', async () => {
  const { COMMON_CHARS } = await import('../shared/common-chars.mjs')
  const { STORIES } = await import('../shared/stories.mjs')
  // 書都讀過了，「的、了、是、我」在好多本裡都有，但還沒看過字卡；後面四個是表上最前面的
  const inBook = ['的', '了', '是', '我']
  const lib = [...inBook, ...COMMON_CHARS.slice(0, 4)].map((c, i) => entry(c, i))
  const progress = { watched: {}, stories: Object.fromEntries(STORIES.map((s) => [s.id, { count: 1, first: before, last: before, seen: {} }])) }
  const fresh = (day) => todayPath(lib, progress, day).find((s) => s.id === 'new').chars
  assert.deepEqual(fresh('2026-10-22'), ['左', '右'], '表上的字兩個一組，照順序')
  assert.ok(fresh('2026-10-23').every((c) => inBook.includes(c)))
  // 書裡的字都看過了，單數日也繼續教表上的，不會空著
  const done = { ...progress, watched: watched(inBook, before) }
  assert.deepEqual(todayPath(lib, done, '2026-10-23').find((s) => s.id === 'new').chars, ['左', '右'])
})

test('系列書：上一本打開了，下一本缺的字馬上教，不會斷在一半', async () => {
  const { STORIES, storyById, storyChars, choiceChars } = await import('../shared/stories.mjs')
  const series = STORIES.filter((s) => s.after)
  assert.ok(series.length >= 4)
  for (const story of series) {
    const prev = storyById(story.after)
    assert.ok(prev, `${story.id} 的上一本 ${story.after} 不存在`)
    // 書架新的在上面、推薦挑最上面那本：下一本要寫在上一本前面，他才會從第一本看起
    assert.ok(STORIES.indexOf(story) < STORIES.indexOf(prev), `${story.id} 要寫在 ${prev.id} 前面`)
  }
  // 別的書都打得開、日常用字表還沒教完：系列缺的兩個字排在表前面
  const { COMMON_CHARS } = await import('../shared/common-chars.mjs')
  const story = storyById('handsrun'), need = ['毛', '推']
  const chars = [...new Set([...STORIES.flatMap(storyChars), ...COMMON_CHARS])]
  const lib = chars.map((c, i) => entry(c, i))
  const known = [...new Set(STORIES.flatMap(choiceChars))].filter((c) => !need.includes(c))
  const progress = { watched: watched(known, before), stories: Object.fromEntries(STORIES.map((s) => [s.id, { count: 1, first: before, last: before, seen: {} }])) }
  assert.deepEqual(choiceChars(story).filter((c) => !known.includes(c)).sort(), [...need].sort())
  assert.deepEqual(todayPath(lib, progress, '2026-10-22').find((s) => s.id === 'new').chars.sort(), need.sort())
})

test('日常用字表：每個字都在字庫裡、沒有重複、順序就是字庫的順序', async () => {
  const fs = await import('node:fs')
  const { COMMON_CHARS, commonOrder } = await import('../shared/common-chars.mjs')
  const byChar = new Map(JSON.parse(fs.readFileSync(new URL('../data/characters.json', import.meta.url), 'utf8')).characters.map((c) => [c.char, c]))
  const chars = [...COMMON_CHARS]
  assert.equal(new Set(chars).size, chars.length)
  assert.deepEqual(chars.filter((c) => !byChar.has(c)), [])
  const order = chars.map((c) => byChar.get(c).priority)
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  assert.equal(commonOrder('左'), 0)
  assert.equal(commonOrder('龍'), undefined)
})

test('想起來：到期的字列出來，今天自己認出來幾個就算幾個', () => {
  const progress = {
    watched: watched('河海火山口', before),
    recall: {
      河: { box: 1, due: '2026-10-22', last: before, right: 1, wrong: 0 },
      海: { box: 1, due: '2026-10-20', last: before, right: 1, wrong: 0 },
      火: { box: 2, due: '2026-10-30', last: now, right: 2, wrong: 0 },
    },
  }
  const recall = todayPath(library, progress, today).find((s) => s.id === 'recall')
  assert.deepEqual(recall.chars, ['河', '海'], '到期的才列，火 還沒到')
  assert.equal(recall.done, 1, '火 是今天認對的')
  assert.equal(recall.need, 3)
  assert.deepEqual(recall.go, { kind: 'game', id: 'feed' })
})

test('牠的家：先挑今天的字住的那一家，今天找到一個家人就算', () => {
  const progress = { watched: watched('河海火山', before), recall: { 河: { box: 1, due: '2026-10-22', last: before, right: 1, wrong: 0 } } }
  const family = todayPath(library, progress, today).find((s) => s.id === 'family')
  assert.deepEqual(family.chars, ['河'], '河 到期、住三點水')
  assert.match(family.label, /三點水/)
  assert.deepEqual(family.go, { kind: 'game', id: 'roots', want: '河' })
  assert.equal(family.done, 0)
  const found = { ...progress, radicals: { water: { 湖: now } } }
  assert.equal(todayPath(library, found, today).find((s) => s.id === 'family').done, 1, '哪一家都算')
})

test('讀一讀：翻開小書，一句算一句，一天三句', () => {
  const progress = { watched: watched('河海山口', before), books: { '河馬好大！': { char: '河', first: now, last: now, count: 1, right: 1 } } }
  const read = todayPath(library, progress, today).find((s) => s.id === 'read')
  assert.deepEqual(read.go, { kind: 'game', id: 'book' })
  assert.equal(read.need, 3)
  assert.equal(read.done, 1)
})

test('到過小鎮就算回家，全部做完整條路才走完', () => {
  const progress = {
    townLast: now,
    watched: { ...watched('河海火山口木', before), 早: { count: 1, last: now }, 晚: { count: 1, last: now } },
    recall: { 河: { box: 1, due: '2026-10-30', last: now, right: 1, wrong: 0 }, 海: { box: 1, due: '2026-10-30', last: now, right: 1, wrong: 0 },
      火: { box: 1, due: '2026-10-30', last: now, right: 1, wrong: 0 } },
    radicals: { water: { 河: now } },
    books: { '火車好大！': { char: '火', first: now, last: now, count: 1, right: 1 }, '你有火山。': { char: '火', first: now, last: now, count: 1, right: 1 },
      '河馬好可愛！': { char: '河', first: now, last: now, count: 1, right: 1 } },
  }
  const stops = todayPath(library, progress, today)
  assert.ok(stops.slice(0, -1).every((s) => s.done >= s.need), '前四站都做完')
  assert.equal(stops.at(-1).done, 1)
  assert.equal(pathDone(stops), true)
  assert.equal(currentStop(stops), null)
  assert.equal(todayPath(library,{...progress,townLast:before},today).at(-1).done,0)
  // 少做一件，仍然到過小鎮
  const notYet = todayPath(library, { ...progress, radicals: {} }, today)
  assert.equal(notYet.at(-1).done, 1)
  assert.equal(currentStop(notYet).id, 'family')
})

test('stopAfter：這一站做完了沒、下一站是第一個還沒做完的；沒有這一站就什麼都沒有', async () => {
  const { stopAfter } = await import('../src/play/today.ts')
  const s = (id, done, need = 1) => ({ id, done, need, icon: '', title: id, hint: '', hero: '', cta: '', say: id, chars: [], go: null })
  const path = [s('recall', 3, 3), s('new', 0, 2), s('family', 1), s('read', 0, 3), s('home', 0)]
  assert.deepEqual([stopAfter(path, 'recall').stopDone, stopAfter(path, 'recall').nextStop.id], [true, 'new'])
  assert.equal(stopAfter(path, 'family').nextStop.id, 'read')
  assert.equal(stopAfter(path, 'read').stopDone, false)
  assert.equal(stopAfter([s('new', 0), s('home', 0)], 'read').stop, undefined)
})

test('寫一寫（魔法筆）：字庫有會變身的字就在新朋友後面；今天寫了幾個字就算幾個；按鈕帶今天的字去', () => {
  const lib = ['火', '水', '木', '山', '口'].map((c, i) => ({ ...entry(c, i), emoji: { 火: '🔥', 水: '💧', 木: '🌳' }[c] || '' }))
  const town = { 火: { traces: 1, first: now, last: now, strokes: [] }, 水: { traces: 1, first: before, last: before, strokes: [] } }
  const stops = todayPath(lib, { watched: watched('山口', before), town }, today)
  assert.deepEqual(ids(stops), ['new', 'write', 'home'])
  const write = stops.find((s) => s.id === 'write')
  assert.equal(write.need, 3)
  assert.equal(write.done, 1, '火 是今天寫的，水 是以前寫的')
  assert.deepEqual(write.go.id, 'spell')
  assert.ok(write.say && write.hint && write.cta && write.hero)
  // 新朋友挑到的字（火、水、木 還沒看過）會變身的，就是今天要寫的
  assert.ok(write.chars.every((c) => '火水木'.includes(c)) && write.chars.length > 0)
  assert.equal(write.go.want, write.chars[0])
})
