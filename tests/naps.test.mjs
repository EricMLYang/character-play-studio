import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context) } catch (error) {
      if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context)
      throw error
    }
  },
})

const { napOf, sleepersIn } = await import('../src/play/naps.ts')
const { recall } = await import('../shared/domain.mjs')

const progress = {
  watched: {},
  town: { 火: {}, 水: {}, 山: {}, 木: {} },
  recall: {
    火: { box: 1, due: '2026-11-04', last: '2026-11-03T10:00:00Z' },
    水: { box: 2, due: '2026-11-06', last: '2026-11-04T10:00:00Z' },
    山: { box: 3, due: '2026-11-12', last: '2026-11-04T10:00:00Z' },
  },
}

test('今天（或更早）該考的睡著、明天要考的想睡、其他醒著，沒考過的也醒著', () => {
  assert.equal(napOf(progress, '火', '2026-11-05'), 'asleep')
  assert.equal(napOf(progress, '火', '2026-11-04'), 'asleep')
  assert.equal(napOf(progress, '水', '2026-11-05'), 'sleepy')
  assert.equal(napOf(progress, '山', '2026-11-05'), 'awake')
  assert.equal(napOf(progress, '木', '2026-11-05'), 'awake')
  assert.equal(napOf(progress, '水', '2026-11-30'), 'asleep')
})

test('跨月也算得對（10/31 的明天是 11/1）', () => {
  const p = { watched: {}, recall: { 日: { box: 1, due: '2026-11-01', last: '2026-10-30T00:00:00Z' } } }
  assert.equal(napOf(p, '日', '2026-10-31'), 'sleepy')
})

test('叫醒他（認對一次）排程往後推，他就醒著了', () => {
  const woke = recall(progress, '火', true, '2026-11-05T03:00:00Z')
  assert.equal(napOf(woke, '火', '2026-11-05'), 'awake')
  const missed = recall(progress, '火', false, '2026-11-05T03:00:00Z')
  assert.equal(napOf(missed, '火', '2026-11-05'), 'asleep', '認錯了今天還要再考')
})

test('小鎮裡睡著的只算住在小鎮的字', () => {
  const p = { ...progress, recall: { ...progress.recall, 雲: { box: 0, due: '2026-11-01', last: '2026-10-31T00:00:00Z' } } }
  assert.deepEqual(sleepersIn(p, '2026-11-05'), ['火'])
})

test('今天寫過的字今天醒著（剛寫的筆跡要看得到），昨天寫的照舊睡著', () => {
  const p = (last) => ({ ...progress, town: { ...progress.town, 火: { traces: 1, first: '2026-10-01T00:00:00Z', last, strokes: [] } } })
  assert.equal(napOf(p('2026-11-05T02:00:00Z'), '火', '2026-11-05'), 'awake', '到期但今天寫過')
  assert.equal(napOf(p('2026-11-04T02:00:00Z'), '火', '2026-11-05'), 'asleep', '到期、昨天寫過')
  assert.equal(napOf(p('not-a-date'), '火', '2026-11-05'), 'asleep', 'last 不合法照舊規則')
  assert.equal(napOf(p(undefined), '火', '2026-11-05'), 'asleep', 'last 缺了照舊規則')
})

test('今天是台灣日期：UTC 16:30 已經是台灣隔天', () => {
  const p = { ...progress, town: { ...progress.town, 火: { traces: 1, first: '2026-11-04T16:30:00Z', last: '2026-11-04T16:30:00Z', strokes: [] } } }
  assert.equal(napOf(p, '火', '2026-11-05'), 'awake', 'UTC 11-04 16:30 是台灣 11-05')
  assert.equal(napOf(p, '火', '2026-11-04'), 'asleep')
  const before = { ...p, town: { ...p.town, 火: { ...p.town.火, last: '2026-11-04T15:59:00Z' } } }
  assert.equal(napOf(before, '火', '2026-11-05'), 'asleep', 'UTC 11-04 15:59 還是台灣 11-04')
})

test('睡著的居民不算今天寫過的', () => {
  const p = { ...progress, town: { ...progress.town, 火: { traces: 1, first: '2026-11-05T01:00:00Z', last: '2026-11-05T01:00:00Z', strokes: [] } } }
  assert.deepEqual(sleepersIn(p, '2026-11-05'), [])
  assert.deepEqual(sleepersIn(p, '2026-11-06'), ['火', '水'], '隔天到期的照舊睡著')
})
