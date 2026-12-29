// 離開再回來：鎖螢幕、切到別的 App 之後，戲從剛才那一秒接著演，聲音也會回來
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { runClock, MAX_STEP } = await import('../src/lib/frameClock.ts')

test('動畫的時鐘：離開十分鐘回來，從剛才那一秒接著演；卡一下不會跳過要唸的那句', (t) => {
  let now = 1000, next
  globalThis.requestAnimationFrame = (fn) => { next = fn; return 1 }
  globalThis.cancelAnimationFrame = () => { next = undefined }
  t.mock.method(performance, 'now', () => now)
  const frame = (ms) => { now += ms; const fn = next; next = undefined; fn?.(now) }
  const seen = []
  runClock((at) => { seen.push(at); return at < 1 }, 0.2)
  frame(100); frame(100)
  assert.ok(Math.abs(seen.at(-1) - 0.4) < 1e-9, '平常照真實時間走')
  frame(600_000)
  assert.ok(Math.abs(seen.at(-1) - 0.4 - MAX_STEP) < 1e-9, '離開的十分鐘只算一小步')
  while (next) frame(100)
  assert.ok(seen.at(-1) >= 1 && seen.at(-2) < 1, 'tick 回 false 就停在那一格')

  const stop = runClock(() => {})
  frame(16); stop()
  assert.equal(next, undefined, '停了就不再要下一格')

  // AnimPlayer 一格跳超過 0.5 秒就不出聲、BonusShow 晚 0.3 秒的音效不補：一步都要比它們短，話才不會漏掉
  assert.ok(MAX_STEP < 0.3)
})

test('會動的畫面都走 runClock，不要自己拿「現在 − 開始」當時間', () => {
  const allowed = {
    'src/lib/frameClock.ts': '時鐘本身',
    'src/play/Stage.tsx': '手指移動，一格只套一次',
    'src/play/PushPart.tsx': '部件飛進去，三分之一秒就結束',
    'src/anim/IpadCheck.tsx': '量每一格要多久，不是在播',
  }
  const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((f) => f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`])
  const own = walk('src').filter((f) => /\.tsx?$/.test(f) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('requestAnimationFrame'))
  assert.deepEqual(own.filter((f) => !allowed[f]), [], '改用 src/lib/frameClock.ts 的 runClock')
})

test('聲音被系統切斷（鎖螢幕、來電）：回到畫面、碰一下畫面、要出聲的時候都會叫醒', async () => {
  const on = {}, listen = (type, fn) => { (on[type] ??= []).push(fn) }
  let resumed = 0, later
  class AudioContext {
    state = 'suspended'; currentTime = 0
    resume() { resumed++; this.state = 'running'; return Promise.resolve() }
    suspend() { this.state = 'suspended'; return Promise.resolve() }
  }
  globalThis.window = { AudioContext, addEventListener: listen, setTimeout: (fn) => { later = fn } }
  globalThis.document = { hidden: false, addEventListener: listen }
  const { audioContext } = await import('../src/lib/sfx.ts')
  const fire = (type) => on[type].forEach((fn) => fn())

  for (const type of ['touchend', 'click', 'visibilitychange', 'pageshow']) fire(type)
  assert.equal(resumed, 0, '還沒用過聲音就什麼都不做')
  const ac = audioContext()
  for (const [why, wake] of [['碰一下', () => fire('touchend')], ['點一下', () => fire('click')], ['回到畫面', () => fire('visibilitychange')], ['要出聲', audioContext]]) {
    ac.state = 'interrupted'; wake()
    assert.equal(ac.state, 'running', why)
  }
  const before = resumed
  fire('click')
  assert.equal(resumed, before, '本來就在出聲，不用叫')

  // Safari 說自己在跑、時鐘卻不動：關掉再開一次
  fire('visibilitychange'); later()
  await new Promise((r) => setImmediate(r))
  assert.equal(resumed, before + 1)
  fire('visibilitychange'); ac.currentTime = 1; later()
  await new Promise((r) => setImmediate(r))
  assert.equal(resumed, before + 1, '時鐘在走就不要動它')
})
