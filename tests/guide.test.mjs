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
const { FIRST_BOOKS, GUIDE_BOOKS, GUIDE_WORDS, TOYS, guideFor, isNew } = await import('../src/play/guide.ts')
const { parentReport } = await import('../src/play/parentReport.ts')
const { recordEvent } = await import('../shared/play-events.mjs')
const { STORIES, choiceChars } = await import('../shared/stories.mjs')

const library = JSON.parse(fs.readFileSync(new URL('../data/characters.json', import.meta.url), 'utf8')).characters
const known = (c) => library.some((e) => e.char === c)
const at = (day, minute = 0) => new Date(Date.parse(`2026-12-0${day}T02:00:00Z`) + minute * 60000).toISOString()
const dayOf = (day) => `2026-12-0${day}`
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
    assert.ok(seen.filter((s) => s === 'learn').length <= 3, `第 ${day} 天最多三個新字`)
  }
  assert.ok(learned.length <= 15, `五本書一共 ${learned.length} 個新字`)
  assert.equal(guideFor(library, p, { today: dayOf(6) }), undefined, '隔天就是一般的首頁')
})

test('今天讀完了還想再來：下一章照樣接得上；隔天沒按也會自己換下一章', () => {
  let p = rescue({ watched: {} }, 1)
  for (const c of ['蛙', '蛇', '星']) p = play(p, 'watch', { char: c }, at(1))
  p = play(p, 'story', { char: 'fishing', done: true }, at(1, 5))
  assert.equal(guideFor(library, p, { today: dayOf(1) }).step, 'rest')
  assert.deepEqual(guideFor(library, p, { today: dayOf(1) }).today, ['蛙', '蛇', '星'])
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
