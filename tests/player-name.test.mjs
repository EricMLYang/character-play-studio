import { test, beforeEach } from 'node:test'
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

let store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }

const N = await import('../src/lib/playerName.ts')
const { PARTNERS, serveLine } = await import('../src/play/partners.ts')
const { groupMovies } = await import('../src/play/words.ts')
const { nameFamilies } = await import('../src/play/families.ts')
const { STORIES, storyLines } = await import('../shared/stories.mjs')
const { commonChars } = await import('../src/play/gateRules.ts')

const ROOT = path.resolve(import.meta.dirname, '..')
const entry = (char) => ({ char, zhuyin: '', meaning: '', priority: 1, media: [] })
beforeEach(async () => { store = new Map(); await N.loadPlayerName() })

test('沒設過名字：一切照原本的，音檔也對得到', () => {
  assert.equal(N.hasPlayerName(), false)
  assert.equal(N.playerName(), N.AUTHOR_NAME)
  for (const line of storyLines()) assert.equal(N.withName(line), line)
})

test('設了名字：重開還在，故事每一句都換掉', async () => {
  assert.equal(await N.savePlayerName(' 王 小明 '), true)
  await N.loadPlayerName()
  assert.equal(N.hasPlayerName(), true)
  assert.equal(N.playerName(), '王小明')
  const lines = storyLines().filter((line) => line.includes(N.AUTHOR_NAME))
  assert.ok(lines.length > 20, '故事裡本來就有他的名字')
  for (const line of lines) {
    assert.ok(!N.withName(line).includes(N.AUTHOR_NAME), line)
    assert.ok(N.withName(line).includes('王小明'), line)
  }
  assert.equal(PARTNERS[0].name, '王小明')
  assert.equal(serveLine(PARTNERS[0]), '王小明端菜來了！')
})

test('名字只收 1～8 個文字；不能用的不會存', async () => {
  for (const ok of ['安', '歐陽小安', 'Amy', 'ㄚㄇㄧ']) assert.equal(N.cleanName(ok), ok)
  for (const bad of ['', '   ', '小安！', '小安1', '＿', '一二三四五六七八九', '😀', null, 3]) assert.equal(N.cleanName(bad), undefined, String(bad))
  assert.equal(await N.savePlayerName('小安！'), false)
  assert.equal(store.size, 0)
  store.set('cps-device:player-name-v1', JSON.stringify('壞掉的,名字'))
  await N.loadPlayerName()
  assert.equal(N.playerName(), N.AUTHOR_NAME, '存的東西壞了就用原本的')
})

test('首頁名字那一組：字庫湊得齊才放，疊字不會重複', async () => {
  const movies = ['小', '安', '楊', '捷', '睿'].map(entry)
  assert.equal(groupMovies(movies)[0].label, `🏎️ ${N.AUTHOR_NAME}賽車手`)
  await N.savePlayerName('安安')
  assert.deepEqual(groupMovies(movies)[0].items.map((c) => c.char), ['安'])
  assert.equal(groupMovies(movies)[0].label, '🏎️ 安安賽車手')
  await N.savePlayerName('王小明')
  const groups = groupMovies(movies)
  assert.ok(!groups.some((g) => g.pin))
  assert.equal(groups.flatMap((g) => g.items).length, movies.length, '字一個都不能少')
  const family = { id: 'x', kind: 'radical', members: { 安: 'x' }, list: [entry('安')], forms: ['x'], name: 'x' }
  assert.ok(nameFamilies('安安', [family]).length <= 1)
})

test('字卡的意思：換了名字就拿掉「楊捷睿的捷」那段', async () => {
  const { characters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/characters.json'), 'utf8'))
  const his = characters.filter((c) => c.meaning?.includes(N.AUTHOR_NAME))
  assert.ok(his.length)
  for (const c of his) assert.equal(N.plainMeaning(c.meaning), c.meaning)
  await N.savePlayerName('小安')
  for (const c of his) {
    const text = N.plainMeaning(c.meaning)
    assert.ok(text && !text.includes(N.AUTHOR_NAME) && !text.includes('小安'), text)
  }
})

test('孩子端顯示名字一律走 playerName：畫面程式裡不能寫死', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])
  const bad = walk(path.join(ROOT, 'src/play')).filter((f) => /\.tsx?$/.test(f)).filter((f) => {
    const code = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    return code.includes(N.AUTHOR_NAME)
  })
  assert.deepEqual(bad.map((f) => path.relative(ROOT, f)), [])
})

test('換了名字：不把原本那個名字的字當成「故事裡一直出現的常用字」教他', async () => {
  const at = '2026-12-01T00:00:00.000Z'
  const progress = { watched: {}, stories: Object.fromEntries(STORIES.map((s) => [s.id, { count: 1, last: at, seen: {} }])) }
  const taught = () => [...N.AUTHOR_NAME].filter((c) => commonChars(progress).has(c))
  assert.ok(taught().length, '沒換名字的孩子照樣會學到自己的名字')
  const rest = commonChars(progress).size - taught().length
  await N.savePlayerName('小安')
  assert.deepEqual(taught(), [])
  assert.equal(commonChars(progress).size, rest, '只少了名字那幾個字')
})
