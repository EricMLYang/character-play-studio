import test from 'node:test'
import assert from 'node:assert/strict'
import { checkBonuses, checkShot } from '../scripts/bonus-check.mjs'
import { canTap, endAfterTap, flight } from '../src/play/bonus/motion.ts'

test('所有加演版都有台詞、分組和實際可畫的舞台，普通與連點各驗一次', async () => {
  await checkBonuses()
})

test('部件不重複、不憑空出現，漏設落點會報錯', () => {
  const shot = { line: '米', targets: [[505, 215]] }
  const data = { strokes: ['a', 'b'] }
  assert.throws(() => checkShot(shot, data), /缺漏/)
  assert.throws(() => checkShot({ ...shot, groups: [[1, 1]] }, data), /重複/)
  assert.throws(() => checkShot({ ...shot, groups: [[2]] }, data), /超出/)
  assert.throws(() => checkShot({ ...shot, groups: [[0], [1]] }, data), /落點/)
  checkShot({ ...shot, groups: 'whole' }, data)
  for (let i = 0; i < 3; i++) {
    assert.equal(flight(0, i), 0)
    assert.equal(flight(2, i), 1)
    assert.equal(flight(3.7, i), 0)
  }
})

test('戳一下有時間演完，連點也不能無限延後翻頁', () => {
  assert.equal(canTap(.05, 0, 4), false)
  assert.equal(canTap(3.9, 1, 4), true)
  assert.equal(canTap(4.2, 3.9, 4), false)
  assert.equal(endAfterTap(4, -10), 4)
  assert.ok(endAfterTap(4, 3.9) <= 4.8)
})

test('青蛙跟著五個鼓點跳、慢字懸空，第三下才翻跟斗', async () => {
  const { dance, beats } = await import('../src/play/bonus/thunderMotion.ts')
  const pose = (char, t) => dance(char, t, 10, 0)
  assert.equal(beats.length, 5)
  for (const t of beats) {
    assert.ok(pose('快', t).height < 1)
    assert.ok(pose('快', t + .14).height > 30)
  }
  assert.ok(pose('慢', 2.5).height > 80)
  assert.equal(pose('慢', 4).height, 0)
  assert.equal(pose('小', 2.4).eyesOnly, true)
  assert.ok(pose('天', 2.7).height > 50)
  assert.equal(pose('晚', 2).sleepy, 1)
  assert.equal(pose('早', 2).sleepy, 0)
  for (const hits of [1, 2, 3, 4, 5, 6]) {
    assert.equal(dance('慢', 2, .42, hits).roll, hits % 3 === 0)
  }
})
