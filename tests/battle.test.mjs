import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { POSES } from '../src/play/poses.ts'
import { fighter, MOVES, SCHOOLS, BEATS, ROUND_MS, BATTLE_LINES, QUESTIONS, duelResult, poseAt, deckFor } from '../shared/battle.mjs'
import { recordEvent, acceptEvent } from '../shared/play-events.mjs'

/** 字庫裡的字、選單上的角色、會預先做成音檔的句子 */
const known = new Set(JSON.parse(fs.readFileSync('data/characters.json')).characters.map((x) => x.char))
const roster = Object.keys(POSES)
const lines = new Set(BATTLE_LINES)

// ---------- 規則：角色、題卡、紀錄、勝負、每一格的姿勢 ----------

test('選單上的角色都有可用的圖、招式和配音；新來的只要有站姿也能上場', () => {
  for (const id of roster) {
    const hero = fighter(id, id, POSES[id])
    assert.ok(POSES[id].includes('idle'))
    for (const pose of ['idle', hero.pose, hero.ready, hero.charge, hero.base, hero.win, hero.hit, hero.land]) {
      assert.ok(fs.existsSync(`public/hero/${id}/${pose}.png`), `${id}/${pose}`)
    }
    assert.ok(lines.has(hero.move), hero.move)
    assert.equal(new Set(hero.questions.map((q) => q.word)).size, 6)
    if (MOVES[id]) assert.equal(hero.pose, MOVES[id].pose)
  }
  for (const id of Object.keys(MOVES)) assert.ok(roster.includes(id))
  const future = fighter('future', '新朋友', ['idle'])
  assert.equal(future.pose, 'idle')
  assert.ok(lines.has(future.move))
  assert.deepEqual(future, fighter('future', '新朋友', ['idle']))
})

test('題卡：一個答案和兩個不同的干擾字，詞、例句和字都有配音；錯過的詞排前面，字庫沒有的字不出題', () => {
  for (const q of QUESTIONS) {
    assert.equal(q.word[q.blank], q.char)
    assert.equal(new Set([q.char, ...q.decoys]).size, 3)
    assert.ok(q.sentence.includes(q.word))
    for (const text of [q.word, q.sentence, q.char, ...q.decoys]) assert.ok(lines.has(text), text)
    for (const c of [...q.word, ...q.decoys]) assert.ok(known.has(c), c)
  }
  const hero = fighter('skyshot', '星弓龍', POSES.skyshot)
  const deck = deckFor(hero, known, {}, { 火車: { picked: '口' } }, () => 0.3)
  assert.equal(deck[0].word, '火車')
  assert.equal(new Set(deck.map((c) => c.word)).size, deck.length)
  assert.ok(deck.slice(1, 6).every((q) => hero.questions.some((c) => q.word === c.word)))
  const limited = new Set(known)
  limited.delete('火')
  assert.ok(deckFor(hero, limited, {}).every((q) => !q.word.includes('火') && !q.cards.includes('火')))
})

test('紀錄保留第一次選字，離線重送不重算；不接受不在選項內的字或同一位對手', () => {
  const event = { id: 'duel-1234', at: new Date().toISOString(), hero: 'comet', rival: 'skyshot', word: '月光', char: '月', picked: '魚', move: 0, result: 'won' }
  const save = (p, e) => recordEvent(p, 'battle', e, (c) => known.has(c))
  const { progress } = save({ watched: {} }, event)
  assert.equal(progress.battle.games, 1)
  assert.equal(progress.battle.wins, 1)
  assert.equal(progress.battle.words.月光.first, 0)
  assert.equal(progress.battle.words.月光.picked, '魚')
  assert.equal(save(progress, event).added, false)
  const again = save(progress, { ...event, id: 'duel-5678', picked: '月', result: 'playing' }).progress
  assert.equal(again.battle.games, 1)
  assert.equal(again.battle.words.月光.tries, 2)
  assert.equal(again.battle.words.月光.first, 1)
  for (const bad of [{ picked: '馬' }, { char: '光' }, { move: 4 }, { rival: 'comet' }, { result: 'win' }]) {
    assert.equal(acceptEvent('battle', { ...event, ...bad }, () => true), false)
  }
})

test('一次選字即結算，答錯對手贏，錯誤結果和無效選項不收', () => {
  const hero = fighter('skyshot', '星弓龍', POSES.skyshot)
  for (const q of deckFor(hero, known, {})) {
    assert.equal(duelResult('skyshot', 'skyshot', q, q.char), null)
    assert.equal(duelResult('skyshot', 'comet', q, '錯'), null)
    for (const c of q.cards) {
      const event = duelResult('skyshot', 'comet', q, c)
      const e = { ...event, id: 'battle-123', at: new Date().toISOString() }
      assert.equal(event.result, c === q.char ? 'won' : 'lost')
      assert.equal(acceptEvent('battle', { ...e, result: 'playing' }, () => true), false)
      assert.equal(acceptEvent('battle', { ...e, result: c === q.char ? 'lost' : 'won' }, () => true), false)
      const { progress } = recordEvent({ watched: {} }, 'battle', e, (ch) => known.has(ch))
      assert.equal(progress.battle.games, 1)
      assert.equal(progress.battle.wins, Number(c === q.char))
      assert.equal(progress.battle.words[q.word].picked, c)
    }
  }
})

test('招牌姿勢照順序上場，只有一張圖的新角色每個階段都有畫面', () => {
  const poses = ['ready', 'charge', 'pose', 'win', 'hit', 'land']
  const stages = (id) => {
    const actor = fighter(id, id, POSES[id] ?? ['idle'])
    return poses.map((key) => actor[key])
  }
  assert.deepEqual(stages('skyshot').slice(0, 3), ['nock', 'draw', 'release'])
  assert.deepEqual(stages('comet').slice(0, 3), ['dash', 'stride', 'kick'])
  assert.deepEqual(stages('future'), poses.map(() => 'idle'))
})

test('勝負兩邊每格都落在角色自己的姿勢表，受擊和落地不用階段名稱當檔名', () => {
  for (const id of roster) {
    const f = fighter(id, id, POSES[id])
    for (const win of [true, false]) {
      for (const beat of [null, 'ready', 'charge', 'pose', 'hit', 'land', 'win']) {
        assert.ok(POSES[id].includes(poseAt(f, win, beat)), `${id} ${beat}`)
      }
    }
    assert.equal(poseAt(f, false, 'hit'), f.hit)
    assert.equal(poseAt(f, false, 'land'), f.land)
  }
})

// ---------- 架構的把關：誰用哪種特效是資料、畫面不認角色、節拍只有一個出處 ----------

/** 對戰的畫面程式與樣式 */
const SCREEN = fs.readdirSync('src/play/battle', { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => `src/play/battle/${f}`)
const STYLES = ['src/play/styles/battle.css', 'src/play/styles/battle-fx.css']
const read = (file) => fs.readFileSync(file, 'utf8')

/** 特效登記表寫在 TSX 裡，node 載不進來：照字面一行一行抓出來（名稱、用的元件、整行含註解） */
function fxLines() {
  const body = read('src/play/battle/fx/index.tsx').match(/export const FX\b[^=]*=\s*\{([\s\S]*?)\n\}/)
  assert.ok(body, '找不到 fx/index.tsx 的 FX 登記表')
  return [...body[1].matchAll(/^\s*(\w+)\s*:\s*\{\s*view:\s*(\w+).*$/gm)].map(([line, name, view]) => ({ name, view, line }))
}
const registeredFx = () => fxLines().map((f) => f.name)

/** 一條 animation 的值拆成一段一段（逗號隔開的好幾個動畫；括號裡的逗號不算） */
function animationParts(value) {
  let flat = value
  while (/\([^()]*\)/.test(flat)) flat = flat.replace(/[\w-]*\([^()]*\)/g, 'X')
  return flat.split(',').map((part) => part.trim().split(/\s+/))
}

test('招式表每一列：家族存在，出招與前置姿勢都在角色自己的姿勢包裡（打錯字不會默默換成別張）', () => {
  for (const [id, move] of Object.entries(MOVES)) {
    assert.ok(Object.hasOwn(SCHOOLS, move.school), `${id}：${move.school}`)
    for (const pose of [move.pose, ...(move.lead ?? [])]) assert.ok(POSES[id].includes(pose), `${id}/${pose}`)
    if (move.lead) assert.equal(move.lead.length, 2, id)
  }
})

test('特效是資料：招式表與家族用到的特效都有登記，角色拿到的就是那一列寫的（沒寫用家族預設）', () => {
  const names = registeredFx()
  for (const [school, { fx }] of Object.entries(SCHOOLS)) assert.ok(names.includes(fx), `${school} 的預設特效 ${fx} 沒有登記`)
  for (const [id, move] of Object.entries(MOVES)) {
    if (move.fx) assert.ok(names.includes(move.fx), `${id} 的特效 ${move.fx} 沒有登記`)
    assert.equal(fighter(id, id, POSES[id]).fx, move.fx ?? SCHOOLS[move.school].fx, id)
  }
  const future = fighter('future', '新朋友', ['idle'])
  assert.equal(future.fx, SCHOOLS[future.school].fx)
})

test('特效登記表：登記的都有人用（沒有死掉的特效），都有自己的一段樣式；借別人元件的、沒有樣式的都要註明', () => {
  const used = new Set([...Object.values(SCHOOLS).map((s) => s.fx), ...Object.values(MOVES).map((m) => m.fx).filter(Boolean)])
  const css = read('src/play/styles/battle-fx.css')
  const entries = fxLines()
  assert.ok(entries.length >= 11, '登記表讀不到（格式變了要跟著改這個測試）')
  for (const { name, view, line } of entries) {
    assert.ok(used.has(name), `${name} 登記了但沒有任何家族或角色用`)
    if (!line.includes('沒有自己的樣式')) assert.match(css, new RegExp(`\\.fx-${name}\\b`), `battle-fx.css 沒有 .fx-${name} 的樣式`)
    // 元件名稱跟特效名稱不一樣（Shot ≠ rebound）就是借來的
    if (view.toLowerCase() !== name) assert.match(line, /借/, `${name} 借了 ${view} 的元件，登記那一行要註明`)
  }
})

test('畫面不認角色：對戰的畫面程式和樣式裡沒有任何角色 id', () => {
  assert.ok(SCREEN.length >= 5, '找不到 src/play/battle 的畫面程式')
  for (const file of SCREEN) {
    const src = read(file)
    assert.doesNotMatch(src, /\.id\s*[!=]==?\s*['"`]|['"`]\s*[!=]==?\s*[\w.]*\.id\b/, `${file} 拿角色 id 跟字串比`)
    for (const id of roster) assert.doesNotMatch(src, new RegExp(`['"\`]${id}['"\`]`), `${file} 寫了角色 id '${id}'`)
  }
  for (const file of STYLES) {
    const classes = [...read(file).matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1])
    for (const id of roster) assert.ok(!classes.some((c) => c === id || c.endsWith(`-${id}`)), `${file} 有角色 ${id} 專用的樣式`)
  }
})

test('節拍只有一個出處：畫面照 BEATS 排程，CSS 的延遲都從節拍變數推，不寫死秒數', () => {
  // ready 是 0：特效層在這一格掛上去，CSS 的延遲從這一刻算起
  const times = Object.values(BEATS)
  assert.equal(BEATS.ready, 0)
  assert.ok(times.every((ms, i) => i === 0 || ms > times[i - 1]), '節拍要照順序')
  assert.ok(ROUND_MS > times.at(-1))
  assert.ok(ROUND_MS <= 1800, '一場最多 1.8 秒，孩子等不住')
  for (const file of SCREEN) {
    assert.doesNotMatch(read(file), /\b(later|setTimeout)\(\s*\d|setTimeout\([^)]*,\s*\d/, `${file} 用寫死的毫秒數排事情`)
  }
  for (const file of STYLES) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '')
    // 用到的節拍變數都要在 BEATS 裡：沒有的話整條 animation 會失效
    for (const [, name] of css.matchAll(/var\(--t-([\w-]+)\)/g)) assert.ok(Object.hasOwn(BEATS, name), `${file}：--t-${name} 不在 BEATS`)
    for (const [, prop, value] of css.matchAll(/(animation|animation-delay)\s*:\s*([^;}]+)/g)) {
      if (/^none\b/.test(value.trim()) || /\binfinite\b/.test(value)) continue
      // 一個動畫一段：calc(...)、var(...) 收起來以後剩下的秒數，簡寫只能有一個（長度），第二個就是寫死的延遲
      const parts = animationParts(value)
      const raw = value.split(/,(?![^()]*\))/)
      parts.forEach((tokens, i) => {
        const secs = tokens.filter((t) => /^-?[\d.]+m?s$/.test(t))
        assert.ok(secs.length <= (prop === 'animation' ? 1 : 0), `${file}：「${prop}: ${value.trim()}」寫死了延遲`)
        if (prop === 'animation-delay' || file.endsWith('battle-fx.css')) assert.match(raw[i] ?? value, /var\(--t-/, `${file}：「${prop}: ${value.trim()}」第 ${i + 1} 段沒有掛在節拍上`)
      })
    }
  }
})
