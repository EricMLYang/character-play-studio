// 自己逛逛的遊戲架（Home.tsx 的 .home-shelf）：順序照他最常玩的排、每一格都有自己的底色。
// 順序與底色直接讀原始碼裡 GAMES 的 id；要看欄位的才用 Vite 把 games.tsx 整個載進來（它會載入每個遊戲的畫面元件）。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

/** GAMES 陣列裡每一筆的 id，照寫的順序 */
function gameIds() {
  const src = read('src/play/games.tsx')
  const start = src.indexOf('export const GAMES')
  const body = src.slice(start, src.indexOf('\n]\n', start))
  return [...body.matchAll(/^\s{4}id: '([\w-]+)'/gm)].map((m) => m[1])
}

test('遊戲架的順序：他最常玩的在前面（爸爸 2026-11-24 排的）', () => {
  assert.deepEqual(gameIds(), ['story', 'gag', 'puzzle', 'spell', 'names', 'battle', 'feed', 'town', 'train', 'book', 'roots'])
})

test('遊戲架每一格都有自己的底色（.place-<id>）：沒有的話那一格是白的，跟旁邊分不出是哪一種', () => {
  const css = fs.readdirSync(path.join(ROOT, 'src/play/styles')).map((f) => read(`src/play/styles/${f}`)).join('\n')
  const missing = gameIds().filter((id) => !new RegExp(`\\.place-${id}\\s*\\{[^}]*background`).test(css))
  assert.deepEqual(missing, [])
})

test('其他地方不靠 GAMES 的順序：今天的路自己寫每一站要去哪', () => {
  // 改遊戲架的順序只動 GAMES；要是哪天 today.ts 開始照 GAMES 的順序挑站，這裡會提醒要另外排
  assert.ok(!/\bGAMES\b/.test(read('src/play/today.ts')))
})

test('外框不認得個別遊戲：PlayApp 裡沒有拿遊戲 id 比較的地方（背景、到站旋律、隱藏畫面都寫在 games.tsx 那一筆）', async () => {
  const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
  try {
    const { GAMES, gameById } = await vite.ssrLoadModule('/src/play/games.tsx')
    const ids = [...GAMES.map((g) => g.id), 'adventure', 'factorypen', 'breakfast']
    for (const id of ids) assert.equal(gameById(id)?.id, id, `#/${id} 找得到畫面`)
    const compared = [...read('src/play/PlayApp.tsx').matchAll(/(?:[!=]==\s*['"]([\w-]+)['"])|(?:['"]([\w-]+)['"]\s*[!=]==)/g)]
      .map((m) => m[1] ?? m[2])
    assert.deepEqual(compared.filter((id) => ids.includes(id)), [])
    // 原本寫在外框裡的特例，現在是這幾筆的欄位
    const scenes = Object.fromEntries(ids.map((id) => [id, gameById(id).scene]))
    assert.deepEqual(scenes, { story: undefined, gag: undefined, puzzle: 'puzzle', spell: undefined, names: undefined, battle: undefined,
      feed: 'feed', town: 'town', train: 'train', book: 'book', roots: 'roots', adventure: undefined, factorypen: undefined, breakfast: 'feed' })
    assert.deepEqual(ids.filter((id) => gameById(id).ownStage), ['spell', 'feed', 'breakfast'])
  } finally {
    await vite.close()
  }
})
