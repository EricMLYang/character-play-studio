import assert from 'node:assert/strict'
import fs from 'node:fs'
import { registerHooks } from 'node:module'
import test from 'node:test'

registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context) } catch (error) {
    if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context)
    throw error
  }
} })
const { FIRST_BOOKS, GUIDE_BOOKS, GUIDE_WORDS, SKIM, TOYS, guideFor, isNew } = await import('../src/play/guide.ts')
const { parentReport } = await import('../src/play/parentReport.ts')
const { recordEvent } = await import('../shared/play-events.mjs')
const { todayPath } = await import('../src/play/today.ts')
const { FEW_OPEN, SHELF_FULL, bookChars, shelfOf } = await import('../src/play/stories.ts')
const { STORIES, choiceChars } = await import('../shared/stories.mjs')

const library = JSON.parse(fs.readFileSync(new URL('../data/characters.json', import.meta.url), 'utf8')).characters
const known = (c) => library.some((e) => e.char === c)
const at = (day, minute = 0) => new Date(Date.parse(`2026-12-0${day}T02:00:00Z`) + minute * 60000).toISOString()
const dayOf = (day) => `2026-12-0${day}`
const strokes = (c) => JSON.parse(fs.readFileSync(new URL(`../public/strokes/${c}.json`, import.meta.url), 'utf8')).strokes.length
/** 第幾本要認的字（照書裡出現的順序） */
const charsAt = (i) => choiceChars(STORIES.find((s) => s.id === FIRST_BOOKS[i]))
let n = 0
/** 照真的紀錄規則記一筆：帶路只看紀錄，走法要跟孩子真的玩一樣 */
const play = (progress, kind, body, when) => {
  const result = recordEvent(progress, kind, { id: `guide-test-${n++}`, at: when, ...body }, known)
  assert.equal(result.error, undefined, `${kind} ${JSON.stringify(body)}：${result.error}`)
  return result.progress
}
const rescue = (p, day) => {
  for (const [action, index] of [['start'], ['pick', 1], ['branch', 0], ['finish', 0]]) p = play(p, 'quest', { char: 'frost', action, ...(index === undefined ? {} : { index }), ...(action === 'start' ? { source: 'home' } : {}) }, at(day))
  return p
}

test('從空的紀錄一路照大按鈕走：第一天就讀到第一本，五天讀完五本，每一步只有一件事', () => {
  let p = { watched: {} }
  const learned = []
  for (let day = 1; day <= GUIDE_BOOKS; day++) {
    const today = dayOf(day)
    const seen = []
    for (let step = 0; step < 12; step++) {
      const g = guideFor(library, p, { today })
      assert.ok(g, `第 ${day} 天還在帶路`)
      seen.push(g.step)
      if (g.step === 'rest' || g.step === 'grad') break
      assert.equal(g.chapter, day)
      assert.equal(g.book.story.id, FIRST_BOOKS[day - 1])
      if (g.step === 'rescue') { assert.equal(g.go.id, 'adventure'); p = rescue(p, day) }
      else if (g.step === 'learn') { assert.equal(g.go.kind, 'char'); learned.push(g.go.char); p = play(p, 'watch', { char: g.go.char }, at(day, step)) }
      else { assert.deepEqual(g.go, { kind: 'game', id: 'story', want: g.book.story.id }); assert.ok(g.book.open, '叫他去讀的書一定打得開'); p = play(p, 'story', { char: g.book.story.id, done: true }, at(day, step)) }
    }
    const last = guideFor(library, p, { today })
    assert.equal(seen[0], day === 1 ? 'rescue' : 'learn')
    assert.equal(last.step, day === GUIDE_BOOKS ? 'grad' : 'rest')
    assert.deepEqual(last.toys, TOYS.slice(0, day), '讀完一本多開一個玩具')
    assert.deepEqual(last.books.map((b) => b.story.id), FIRST_BOOKS.slice(0, day))
    assert.ok(seen.filter((s) => s === 'learn').length <= 4, `第 ${day} 天最多四個新字`)
  }
  assert.ok(learned.length <= 18, `五本書一共 ${learned.length} 個新字`)
  assert.equal(guideFor(library, p, { today: dayOf(6) }), undefined, '隔天就是一般的首頁')
})

test('今天讀完了還想再來：下一章照樣接得上；隔天沒按也會自己換下一章', () => {
  let p = rescue({ watched: {} }, 1)
  charsAt(0).forEach((c, i) => { p = play(p, 'watch', { char: c }, at(1, i)) })
  p = play(p, 'story', { char: FIRST_BOOKS[0], done: true }, at(1, 5))
  assert.equal(guideFor(library, p, { today: dayOf(1) }).step, 'rest')
  assert.deepEqual(guideFor(library, p, { today: dayOf(1) }).today, charsAt(0))
  const more = guideFor(library, p, { today: dayOf(1), more: true })
  assert.equal(more.step, 'learn')
  assert.equal(more.book.story.id, FIRST_BOOKS[1])
  assert.equal(more.rescue, false, '救小豬只有第一章有')
  assert.equal(guideFor(library, p, { today: dayOf(2) }).step, 'learn')
})

test('救小豬玩到一半關掉：回來接著玩，不會又把小豬凍回去', () => {
  let p = { watched: {} }
  for (const [action, index] of [['start'], ['pick', 1]]) p = play(p, 'quest', { char: 'frost', action, ...(index === undefined ? { source: 'home' } : { index }) }, at(1))
  const g = guideFor(library, p, { today: dayOf(1) })
  assert.equal(g.step, 'rescue')
  assert.equal(g.scene?.stage, 1)
})

test('已經在玩的孩子不會被帶路：讀過很多書、或認得很多字', () => {
  const day = dayOf(3)
  const watched = Object.fromEntries(library.slice(0, GUIDE_WORDS).map((c) => [c.char, { count: 1, last: at(1) }]))
  assert.equal(guideFor(library, { watched }, { today: day }), undefined)
  const stories = Object.fromEntries(STORIES.slice(0, GUIDE_BOOKS + 1).map((s) => [s.id, { first: at(3), last: at(3), count: 1, seen: {} }]))
  assert.equal(guideFor(library, { watched: {}, stories }, { today: day }), undefined, '今天剛讀完也一樣')
  assert.equal(isNew({ watched: {}, stories }), false)
})

test('頭五本的字都在字庫裡、都看得到圖', () => {
  for (const id of FIRST_BOOKS) {
    const story = STORIES.find((s) => s.id === id)
    assert.ok(story, `${id} 還在`)
    for (const c of choiceChars(story)) assert.ok(library.find((e) => e.char === c)?.emoji, `「${c}」有圖`)
  }
})

test('頭五本好寫、會再遇到：一天不超過 40 畫，第三天起都有學過的字，五位不同的主角', () => {
  const known = new Set()
  const all = []
  FIRST_BOOKS.forEach((id, i) => {
    const fresh = charsAt(i).filter((c) => !known.has(c))
    const load = fresh.reduce((sum, c) => sum + strokes(c), 0)
    assert.ok(load <= 40, `第 ${i + 1} 天要學 ${fresh.join('')}，一共 ${load} 畫`)
    if (i >= 2) assert.ok(charsAt(i).length > fresh.length, `第 ${i + 1} 天沒有再遇到學過的字`)
    fresh.forEach((c) => { known.add(c); all.push(c) })
  })
  const mean = all.reduce((sum, c) => sum + strokes(c), 0) / all.length
  assert.ok(mean <= 9, `平均 ${mean.toFixed(1)} 畫，比一年級課本難寫`)
  assert.equal(new Set(FIRST_BOOKS.map((id) => STORIES.find((s) => s.id === id).hero)).size, FIRST_BOOKS.length)
})

test('看過就好的字：剛好是頭五本裡 12 畫以上的，而且都有影片或動畫可以看', () => {
  const first = new Set(FIRST_BOOKS.flatMap((_, i) => charsAt(i)))
  assert.deepEqual([...SKIM].sort(), [...first].filter((c) => strokes(c) >= 12).sort())
  for (const c of SKIM) {
    const entry = library.find((e) => e.char === c)
    assert.ok(entry.media.some((m) => m.review === 'published') || fs.existsSync(new URL(`../src/anim/clips/${c}.ts`, import.meta.url)),
      `「${c}」沒有影片也沒有動畫，看過就好會變成沒東西看`)
  }
})

test('家長看的摘要：今天做了什麼、還不熟的字只算自己認錯的', () => {
  let p = { watched: {} }
  for (const c of ['蛙', '蛇', '星']) p = play(p, 'watch', { char: c }, at(1))
  p = play(p, 'watch', { char: '瓜' }, at(2))
  p = play(p, 'story', { char: 'fishing', done: true }, at(2, 3))
  p = play(p, 'recall', { char: '蛇', ok: false }, at(2, 5))
  p = play(p, 'recall', { char: '蛙', ok: false }, at(2, 5))
  p = play(p, 'recall', { char: '蛙', ok: true }, at(2, 6))
  const r = parentReport(library, p, dayOf(2))
  assert.deepEqual(r.today, { words: ['瓜'], books: ['爸爸去打魚'] })
  assert.equal(r.words.length, 4)
  assert.deepEqual(r.shaky, ['蛇'], '後來答對的就不算了')
  assert.equal(r.tested, 2)
  assert.equal(parentReport(library, { watched: {} }, dayOf(2)).tested, 0)
})

test('帶路結束以後照今天的路走：手上的書讀完了就會有下一本，不會連續兩天沒有新書', () => {
  const opened = () => shelfOf(library, p).filter((b) => b.open).length
  const start = Date.parse('2026-06-01T02:00:00Z')
  const now = (day, minute) => new Date(start + day * 86400000 + minute * 60000).toISOString()
  let p = { watched: {} }
  for (const c of new Set(FIRST_BOOKS.flatMap((id) => choiceChars(STORIES.find((s) => s.id === id))))) p = play(p, 'watch', { char: c }, now(0, 1))
  for (const id of FIRST_BOOKS) p = play(p, 'story', { char: id, done: true }, now(0, 2))
  let dry = 0, day = 0
  // 走到書櫃滿為止（約三個月）：只看頭一個半月會漏掉後段的斷層（門檻設 60 本時，第 73 天起連續 8 天沒有新書）
  while (opened() < SHELF_FULL) {
    day++
    assert.ok(day <= 120, `四個月了書櫃還沒開滿（${opened()} 本）`)
    const today = now(day, 0).slice(0, 10)
    // 真的一個一個學：學完第一個字，第二個字會重新算過
    for (let i = 0; i < 2; i++) {
      const stop = todayPath(library, p, today).find((s) => s.id === 'new')
      assert.equal(stop.go?.kind, 'char', `第 ${day} 天的第 ${i + 1} 個新字`)
      p = play(p, 'watch', { char: stop.go.char }, now(day, i))
    }
    const book = shelfOf(library, p).find((b) => b.open && !b.count)
    dry = book ? 0 : dry + 1
    assert.ok(dry < 2, `第 ${day} 天，已經連續 ${dry} 天沒有新書（打得開 ${opened()} 本）`)
    if (book) p = play(p, 'story', { char: book.story.id, done: true }, now(day, 5))
  }
})

test('湊書的字：剛開始全部拿來湊，之後手上沒書才留一個，書櫃滿了就不湊', () => {
  const shelf = (open, unread, need = ['甲', '乙']) => [
    ...Array.from({ length: open }, (_, i) => ({ open: true, need: [], count: i < unread ? 0 : 1 })), { open: false, need, count: 0 }]
  assert.deepEqual(bookChars(shelf(FEW_OPEN - 1, 3)), ['甲', '乙'])
  assert.deepEqual(bookChars(shelf(FEW_OPEN, 0)), ['甲'])
  assert.deepEqual(bookChars(shelf(FEW_OPEN, 1)), [], '手上還有沒讀的書')
  assert.deepEqual(bookChars(shelf(FEW_OPEN, 0), 1), [], '今天那一個已經學了，另一個給常用字')
  assert.deepEqual(bookChars(shelf(SHELF_FULL, 0)), [])
})
