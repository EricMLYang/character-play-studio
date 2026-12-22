import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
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

const ROOT = path.resolve(import.meta.dirname, '..')
const { STORIES, choiceChars, storyChars, stickersOf, storyById, storyLines, STORY_FIXED } = await import('../shared/stories.mjs')
const { recordEvent } = await import('../shared/play-events.mjs')
const { mergeExport } = await import('../shared/progress-export.mjs')
const { gateDue, gateQuestions, nextQueue, reviewState, commonChars, GATE_EVERY, GATE_SIZE } = await import('../src/play/gateRules.ts')

const library = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/characters.json'), 'utf8')).characters.filter((c) => !c.hidden)
const byChar = new Map(library.map((c) => [c.char, c]))
const at = '2026-11-12T02:00:00Z'
const today = '2026-11-12'
const watched = (chars) => Object.fromEntries([...chars].map((c) => [c, { count: 1, last: at }]))
/** 讀完這幾本、每個選項都選過 */
const read = (ids, when = at) => ({
  watched: watched(ids.flatMap((id) => choiceChars(storyById(id)))),
  stories: Object.fromEntries(ids.map((id) => [id, { count: 1, first: when, last: when, seen: Object.fromEntries(stickersOf(storyById(id)).map((s) => [s.beat, when])) }])),
})
/** 可重現的亂數 */
const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648 }
const save = (p, kind, e, now = Date.parse(e.at)) => recordEvent(p, kind, e, (c) => byChar.has(c), today, now)

test('讀滿兩本才要過關，過了重新數；家長放行也重新數，但不算過關', () => {
  assert.equal(GATE_EVERY, 2)
  assert.equal(gateDue({ watched: {} }, today), false)
  assert.equal(gateQuestions(library, read(['cold']), today), undefined, '第一本不用過關')
  const p = read(['cold', 'robot'])
  assert.equal(gateQuestions(library, p, today).length, GATE_SIZE)
  const { progress } = save(p, 'gate', { id: 'gate-00001', char: 'story', at })
  assert.deepEqual(progress.gate, { passes: 1, skips: 0, last: at, reads: 2 })
  assert.equal(gateDue(progress, today), false)
  progress.stories.dragon = read(['dragon']).stories.dragon
  assert.equal(gateDue(progress, today), false)
  progress.stories.dragon.count = 2
  assert.equal(gateDue(progress, today), true)
  const skipped = save(progress, 'gate', { id: 'gate-00002', char: 'story', at, skip: true }).progress
  assert.deepEqual([skipped.gate.passes, skipped.gate.skips], [1, 1])
  assert.equal(gateDue(skipped, today), false)
  assert.ok(save(p, 'gate', { id: 'gate-00003', char: 'cold', at }).error)
})

test('三題三種考法，只考他看過、選過的字；選項不同音、圖不重複，看字選圖不會把字唸出來', () => {
  const p = read(STORIES.slice(0, 30).map((s) => s.id))
  const asks = new Set(), commons = new Set()
  for (let seed = 1; seed <= 400; seed++) {
    const questions = gateQuestions(library, p, today, seeded(seed))
    assert.equal(questions.length, GATE_SIZE)
    assert.equal(new Set(questions.map((q) => q.target)).size, GATE_SIZE)
    for (const q of questions) {
      asks.add(q.ask)
      const common = commonChars(p).has(q.target)
      if (common) { commons.add(q.target); assert.equal(q.ask, 'fill'); assert.equal(q.line.say.split(q.target).length, 2) }
      assert.ok(storyChars(storyById(q.story)).includes(q.target))
      assert.equal(new Set(q.cards).size, 3)
      assert.ok(q.cards.includes(q.target))
      for (const c of q.cards) {
        assert.ok(common ? commonChars(p).has(c) : p.watched[c], `「${c}」還沒看過`)
        if (c !== q.target) assert.notEqual(byChar.get(c).zhuyin, byChar.get(q.target).zhuyin)
      }
      if (q.ask === 'picture') assert.equal(new Set(q.cards.map((c) => byChar.get(c).emoji)).size, 3)
      if (q.ask === 'fill') assert.equal(q.line.say.includes(q.target) && q.line.shown.includes('＿'), true)
      const event = { id: `gate-ask-${seed}`, at, story: q.story, char: q.target, picked: q.cards[0], cards: q.cards, ask: q.ask }
      assert.equal(save(p, 'storyRecall', event).error, undefined)
    }
  }
  assert.deepEqual([...asks].sort(), ['fill', 'listen', 'picture'])
  assert.ok(commons.size > 0, '有一題是常用字')
})

test('隔日與一週題從第一次考起算，隔天進門就要過關，複習一律聽音', () => {
  const origin = '2026-11-12T15:59:59Z' // 台灣還是 11/12
  const p = read(['cold', 'robot'])
  p.gate = { passes: 1, skips: 0, last: origin, reads: 2 }
  p.storyRecall = [{ story: 'cold', char: '火', picked: '雪', at: origin }]
  assert.equal(gateDue(p, today), false)
  assert.equal(gateDue(p, '2026-11-13'), true)
  const review = gateQuestions(library, p, '2026-11-13')[0]
  assert.deepEqual([review.target, review.ask, review.after, review.origin], ['火', 'listen', 1, origin])
  assert.equal(gateQuestions(library, p, '2026-11-19')[0].after, 7)
  const done = { ...p.storyRecall[0], at: '2026-11-13T03:00:00Z', after: 1, origin }
  p.storyRecall.push(done)
  assert.equal(reviewState(p, '2026-11-13').due.length, 0)
  assert.equal(reviewState(p, '2026-11-18').due.length, 0)
  assert.ok(reviewState(p, '2026-11-18').pending.has('火'), '等一週題的字不重新出題')
  assert.equal(reviewState(p, '2026-11-19').due[0].after, 7)
  // 今天已經過關，就算還有該複習的字，也等讀滿兩本再說
  p.gate.last = '2026-11-19T03:00:00Z'
  assert.equal(gateDue(p, '2026-11-19'), false)
})

test('常用字：讀過五本以上都出現、從沒當過選項才算；一關剛好一題、放最後，隔日複習照樣用整句考', () => {
  const p = read(STORIES.slice(0, 30).map((s) => s.id))
  const common = commonChars(p)
  for (const c of '的好是') assert.ok(common.get(c)?.length >= 5, c)
  assert.ok(!common.has('火'))
  const questions = gateQuestions(library, p, today, seeded(5))
  assert.deepEqual(questions.map((q) => common.has(q.target)), [false, false, true])
  p.gate = { passes: 1, skips: 0, last: at, reads: 30 }
  p.storyRecall = [{ story: questions[2].story, char: questions[2].target, picked: questions[2].cards[0], cards: questions[2].cards, ask: 'fill', at }]
  const next = gateQuestions(library, p, '2026-11-13', seeded(5))
  assert.equal(next.filter((q) => common.has(q.target)).length, 1)
  assert.deepEqual([next.at(-1).target, next.at(-1).after, next.at(-1).ask], [questions[2].target, 1, 'fill'])
})

test('答錯排到最後再考、卡片換位置，答對才會少一題：一定過得去', () => {
  const start = gateQuestions(library, read(['cold', 'robot']), today, seeded(7))
  let queue = nextQueue(start, false, seeded(3))
  assert.deepEqual(queue.map((q) => q.target), [start[1], start[2], start[0]].map((q) => q.target))
  assert.deepEqual([...queue[2].cards].sort(), [...start[0].cards].sort())
  while (queue.length) queue = nextQueue(queue, true)
  assert.deepEqual(queue, [])
})

test('湊不出題目就不擋：字庫被家長收起來也進得去', () => {
  assert.equal(gateQuestions([], read(['cold', 'robot']), today), undefined)
  assert.equal(gateQuestions(library.slice(0, 2), read(['cold', 'robot']), today), undefined)
})

test('iPad 匯出的過關紀錄合得回來，要唸的話都先做成音檔', () => {
  const data = { events: [{ kind: 'gate', id: 'gate-ipad-1', char: 'story', at, seq: 1 }] }
  const merged = mergeExport(read(['cold', 'robot']), data, 0, (c) => byChar.has(c), today, Date.parse(at))
  assert.equal(merged.progress.gate.passes, 1)
  const lines = new Set(storyLines())
  for (const key of ['gateHello', 'gatePicture', 'gateFill', 'gateHere', 'gateAgain', 'gatePass', 'storyListen', 'storyReview']) assert.ok(lines.has(STORY_FIXED[key]), key)
})
