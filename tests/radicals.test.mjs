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

const { RADICALS, familyOf, radicalLines, radicalGlyphs } = await import('../shared/radicals.mjs')
const { recordEvent } = await import('../shared/play-events.mjs')
const { familiesIn, familyFor, foundIn, homesFor, sizeOf, storyMembers, pickFinds, nameFamilies, FIND_ROUNDS, familyWant, parseFamilyWant } = await import('../src/play/families.ts')
const { SOUNDS, soundLines } = await import('../shared/phonetics.mjs')

const ROOT = path.resolve(import.meta.dirname, '..')
const strokeData = (char) => {
  const file = path.join(ROOT, 'node_modules/hanzi-writer-data', `${char}.json`)
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
}
const at = '2026-10-20T03:00:00Z'
const entry = (char) => ({ char, zhuyin: '', meaning: '', priority: 1, emoji: '', media: [] })
// 固定的「亂數」：每次都挑第一個
const first = () => 0

test('every radical family is complete: forms, name, and one spoken line per member', () => {
  const ids = new Set()
  for (const r of RADICALS) {
    assert.ok(!ids.has(r.id), `重複的 id：${r.id}`)
    ids.add(r.id)
    assert.ok(r.forms.length >= 1 && r.forms.length <= 2, r.id)
    for (const key of ['name', 'emoji', 'intro', 'change', 'common']) assert.ok(r[key], `${r.id} 少了 ${key}`)
    assert.ok(Object.keys(r.members).length >= 2, `${r.id} 至少要兩個家人`)
    for (const [char, why] of Object.entries(r.members)) assert.ok(why.length >= 3, `${r.id}／${char} 少了原因`)
  }
})

test('a character lives in only one family', () => {
  const seen = new Map()
  for (const r of RADICALS) for (const char of Object.keys(r.members)) {
    assert.ok(!seen.has(char), `${char} 同時在 ${seen.get(char)} 和 ${r.id}`)
    seen.set(char, r.id)
  }
  assert.equal(familyOf('河').id, 'water')
  assert.equal(familyOf('可'), undefined, '意思連不上的同部首字不收')
})

test('every radical shape can be written stroke by stroke, and every member knows which strokes are its radical', () => {
  for (const glyph of radicalGlyphs()) assert.ok(strokeData(glyph), `${glyph} 沒有筆順資料，門牌畫不出來`)
  for (const r of RADICALS) for (const char of Object.keys(r.members)) {
    const data = strokeData(char)
    assert.ok(data, `${char} 沒有筆順資料`)
    assert.ok(data.radStrokes?.length, `${char} 的筆順資料沒有標部首，故事裡亮不起來`)
  }
})

test('every family line is pre-rendered (he cannot read yet)', () => {
  const lines = new Set(radicalLines())
  for (const r of RADICALS) {
    for (const line of [r.intro, r.change, r.common, ...Object.values(r.members)]) assert.ok(lines.has(line), line)
  }
})

test('the radical event only accepts a real member of that family', () => {
  const known = (c) => '河海手打'.includes(c)
  const ok = recordEvent({ watched: {} }, 'radical', { char: '河', family: 'water', ok: true, id: 'evt-00000101', at }, known, '2026-10-20')
  assert.equal(ok.progress.radicals.water.河, at)
  assert.ok(recordEvent({ watched: {} }, 'radical', { char: '打', family: 'water', ok: true, id: 'evt-00000102', at }, known).error, '打不住三點水')
  assert.ok(recordEvent({ watched: {} }, 'radical', { char: '河', family: 'nope', ok: true, id: 'evt-00000103', at }, known).error)
  const again = recordEvent(ok.progress, 'radical', { char: '河', family: 'water', ok: false, id: 'evt-00000104', at: '2026-10-21T03:00:00Z' }, known, '2026-10-21')
  assert.equal(again.progress.radicals.water.河, at, '第一次找到的時間留著')
})

test('families only appear when at least two members are in the child library', () => {
  const families = familiesIn(['河', '海', '打'].map(entry)).filter((f) => f.kind === 'radical')
  assert.deepEqual(families.map((f) => f.id), ['water'])
  assert.deepEqual(families[0].list.map((c) => c.char), ['河', '海'])
  assert.equal(familyFor('打', families), undefined, '提手旁只有一個字，先不出現')
  assert.equal(foundIn(families[0], { watched: {}, radicals: { water: { 海: at } } }), 1)
})

test('the story introduces the character he came from first, then ones he has watched', () => {
  const [water] = familiesIn(['河', '海', '湖'].map(entry))
  assert.deepEqual(storyMembers(water, { watched: { 湖: { count: 1, last: at } } }).map((c) => c.char), ['湖', '河', '海'])
  assert.deepEqual(storyMembers(water, { watched: { 湖: { count: 1, last: at } } }, '海').map((c) => c.char), ['海', '湖', '河'], '從字卡點進來的字先出場')
})

test('find rounds: one family member per round with two characters from other families, unfound members first', () => {
  const families = familiesIn(['河', '海', '湖', '洗', '湯', '浪', '打', '拍', '吃', '喝'].map(entry))
  const water = families.find((f) => f.id === 'water')
  const rounds = pickFinds(water, families, { watched: {}, radicals: { water: { 河: at } } }, first)
  assert.equal(rounds.length, FIND_ROUNDS)
  assert.notEqual(rounds[0].char, '河', '找過的家人放後面')
  for (const r of rounds) {
    assert.equal(r.options.length, 3)
    assert.deepEqual(r.options.filter((c) => familyOf(c)?.id === 'water'), [r.char], '三張裡只有一張是這一家的')
  }
})

test('找家人：別家的字裡也看得到這個部首、或押韻的，不拿來當干擾', async () => {
  const { alsoHas } = await import('../shared/radicals.mjs')
  const { rimeOf } = await import('../shared/zhuyin.mjs')
  const library = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/characters.json'), 'utf8')).characters
  const families = familiesIn(library)
  // 加、路 裡面都有口；字 裡面有子：問「哪一個字有口字旁」時不能擺在旁邊
  assert.ok(alsoHas('mouth', '加') && alsoHas('mouth', '路') && alsoHas('child', '字') && alsoHas('shell', '讀'))
  for (const family of families.filter((f) => f.kind !== 'word')) {
    for (const c of family.list) assert.ok(!alsoHas(family.id, c.char), `${c.char} 本來就住在 ${family.id}`)
    const rimes = new Set(family.list.map((c) => rimeOf(c.zhuyin)))
    for (let i = 0; i < 12; i++) for (const r of pickFinds(family, families, { watched: {} })) {
      assert.equal(r.options.length, 3, `${family.id} 的干擾字不夠`)
      for (const o of r.options.filter((o) => o !== r.char)) {
        if (family.kind === 'radical') assert.ok(!alsoHas(family.id, o), `問 ${family.name}，${o} 裡面也有`)
        else assert.ok(!rimes.has(rimeOf(library.find((c) => c.char === o).zhuyin)), `問${family.name}，${o} 也像`)
      }
    }
  }
})

test('his name lives in three families', () => {
  const families = familiesIn(['楊', '林', '捷', '打', '睿', '眼'].map(entry))
  assert.deepEqual(nameFamilies('楊捷睿', families).map((h) => h.family.id), ['tree', 'hand', 'eye'])
  assert.deepEqual(nameFamilies('楊捷睿', familiesIn(['楊', '林'].map(entry))), [], '有字找不到家就整條不顯示')
})

test('聲音家：門牌不一定在字庫裡，一個家人就開門；干擾字不念起來像', () => {
  for (const s of SOUNDS) assert.ok(s.forms.length === 1 && Object.keys(s.members).length >= 1 && s.intro && s.change && s.common, s.id)
  const lines = new Set(soundLines())
  for (const s of SOUNDS) for (const line of [s.forms[0], s.intro, ...Object.values(s.members)]) assert.ok(lines.has(line), line)
  const lib = ['跑', '抱', '媽', '河', '哥', '粉', '紅', '空'].map(entry)
  const families = familiesIn(lib)
  const bao = families.find((f) => f.id === 'sound-bao')
  assert.deepEqual(bao.list.map((c) => c.char), ['跑', '抱'])
  assert.ok(families.some((f) => f.id === 'sound-ma'), '馬 不在字庫也開門：門牌是示範')
  const progress = { watched: Object.fromEntries(lib.map((c) => [c.char, { count: 1, last: at }])) }
  for (const r of pickFinds(bao, families, progress, first)) {
    assert.equal(r.options.length, 3)
    for (const o of r.options) if (o !== r.char) assert.ok(!Object.hasOwn(bao.members, o), `${o} 念起來像包，不能當干擾`)
  }
  assert.deepEqual(homesFor('河', families).map((f) => f.id).sort(), ['sound-ke'], '河 住可的聲音家（三點水那一家在這個字庫沒開）')
})

test('詞家族：同一個字的詞住一起，家人是詞，找到的詞記在那個字底下', () => {
  const lib = [
    { ...entry('火'), words: [{ text: '火車', emoji: '🚂' }, { text: '火山', emoji: '🌋' }, { text: '煙火', emoji: '🎆' }] },
    { ...entry('水'), words: [{ text: '喝水', emoji: '🥤' }, { text: '水果', emoji: '🍎' }, { text: '水杯', emoji: '🥛' }] },
    { ...entry('山'), words: [{ text: '爬山', emoji: '🧗' }] },
  ]
  const families = familiesIn(lib)
  const fire = families.find((f) => f.id === 'word-火')
  assert.ok(fire && fire.kind === 'word')
  assert.equal(sizeOf(fire), 3)
  assert.ok(!families.some((f) => f.id === 'word-山'), '不到三個詞先不成家')
  assert.equal(fire.members['火車'], '火車的火', '家人那句用詞語拼圖本來就有的音檔')
  const progress = { watched: { 火: { count: 1, last: at }, 水: { count: 1, last: at } } }
  const rounds = pickFinds(fire, families, progress, first)
  assert.equal(rounds.length, 3)
  for (const r of rounds) {
    assert.ok(r.char.includes('火'))
    for (const o of r.options) if (o !== r.char) assert.ok(!o.includes('火'), `${o} 也有火，不能當干擾`)
  }
  const known = (c) => '火水山'.includes(c)
  const got = recordEvent({ watched: {} }, 'radical', { char: '火', family: 'word-火', word: '火車', ok: true, id: 'evt-00000301', at }, known, '2026-10-20')
  assert.equal(got.progress.radicals['word-火']['火車'], at)
  assert.equal(foundIn(fire, got.progress), 1)
  assert.ok(recordEvent({ watched: {} }, 'radical', { char: '火', family: 'word-火', word: '喝水', ok: true, id: 'evt-00000302', at }, known).error, '詞裡要有這個字')
})

test('進字的家族帶的 want：組出來再拆回去一樣；只有字的也認得', () => {
  assert.deepEqual(parseFamilyWant(familyWant('water', '海')), { family: 'water', char: '海' })
  assert.deepEqual(parseFamilyWant('海'), { char: '海' })
  assert.deepEqual(parseFamilyWant(undefined), { char: undefined })
})
