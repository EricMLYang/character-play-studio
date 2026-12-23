import test from 'node:test'
import assert from 'node:assert/strict'
import { eggImpact, eggPose } from '../src/play/eggMotion.ts'

test('雷蛙的蛋在拍到那一刻才裂開，第二次拍會飛起又落回荷葉', () => {
  for (const extra of [false, true]) {
    const t = eggImpact(extra)
    assert.equal(eggPose('拍', extra, t - .01).crack, false)
    assert.equal(eggPose('拍', extra, t).crack, true)
    assert.equal(eggPose('拍', extra, t).press, 1)
    assert.equal(eggPose('怕', extra, t).crack, false)
  }
  assert.ok(eggPose('拍', true, 3.23).y < 150)
  assert.equal(eggPose('拍', true, 5).y, 278)
  assert.equal(eggPose('怕', true, 5).roll, 1)
})

test('小恐龍先搭便車，第二次跑有襪子，抱的彩蛋轉三圈後放開', () => {
  const rider = eggPose('跑', false, 2)
  assert.ok(rider.companionY < rider.y - 100)
  assert.equal(rider.sock, 0)
  assert.equal(eggPose('跑', true, 4).sock, 1)
  assert.equal(eggPose('抱', false, 5).join, 1)
  const spun = eggPose('抱', true, 5)
  assert.equal(spun.tilt, 1080)
  assert.equal(spun.join, 0)
})

test('雷蛙八段演出都留在字卡右邊，寶寶跳起時不切到頭', () => {
  for (const c of '拍怕跑抱') for (const extra of [false, true]) {
    for (let frame = 0; frame <= 300; frame++) {
      const p = eggPose(c, extra, frame / 60)
      assert.ok(p.x >= 405 && p.x < 600 && p.y >= 130 && p.y <= 295, c)
      assert.ok(p.companionX > 375 && p.companionX < 728 && p.companionY >= 70 && p.companionY < 350, c)
    }
  }
})

test('小恐龍坐頭上、抱懷裡都不蓋到雷蛙的臉', () => {
  // 雷蛙的臉大約在 y - 100 到 y + 20；小恐龍坐著時半身高約 67，抱著時縮小到約 50
  for (const t of [1.6, 2.4, 3, 5]) {
    const run = eggPose('跑', false, t), hug = eggPose('抱', false, t)
    assert.ok(run.companionY + 67 <= run.y - 80, `跑 ${t}`)
    assert.ok(hug.companionY - 50 >= hug.y + 14, `抱 ${t}`)
  }
})
