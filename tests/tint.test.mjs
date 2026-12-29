// 染色與發光（src/anim/Tinted.tsx）：iPad 的 Safari 不吃 SVG 裡面的 CSS 濾鏡，全部要經過它
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const { steps, dye, underlay } = await vite.ssrLoadModule('/src/anim/Tinted.tsx')

test('每一份劇本寫的染色都認得（不認得的話，播到那裡畫面會壞掉）', async () => {
  let tints = 0
  for (const dir of ['src/anim/clips', 'src/names/scenes', 'src/story/scenes']) {
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'index.ts')) {
      const book = (await vite.ssrLoadModule(`/${dir}/${file}`)).default
      for (const clip of book?.actors ? [book] : Object.values(book ?? {})) {
        for (const css of [...(clip.actors ?? []).map((a) => a.tint), ...(clip.moves ?? []).map((m) => m.filter)].filter(Boolean)) {
          assert.doesNotThrow(() => assert.ok(steps(css).length), `${dir}/${file}：${css}`)
          tints++
        }
      }
    }
  }
  assert.ok(tints > 300, `只找到 ${tints} 個染色，是不是劇本的寫法換了`)
})

test('算出來的顏色跟瀏覽器的 CSS 濾鏡一樣', () => {
  const dot = (css, rgba) => { const d = new Uint8ClampedArray(rgba); dye(d, steps(css)); return [...d] }
  assert.deepEqual(dot('brightness(.5)', [200, 100, 50, 255]), [100, 50, 25, 255])
  assert.deepEqual(dot('brightness(0) opacity(.45)', [200, 100, 50, 200]), [0, 0, 0, 90])
  assert.deepEqual(dot('grayscale(1)', [200, 100, 50, 255]), [118, 118, 118, 255])
  assert.deepEqual(dot('contrast(2)', [200, 100, 50, 255]), [255, 72, 0, 255])
  assert.deepEqual(dot('invert(1)', [200, 100, 50, 255]), [55, 155, 205, 255])
  assert.deepEqual(dot('sepia(1)', [200, 100, 50, 255]), [165, 147, 114, 255])
  assert.deepEqual(dot('hue-rotate(0deg) saturate(1)', [200, 100, 50, 255]), [200, 100, 50, 255])
  // 每一步都夾在 0～255 再往下算：先爆亮再變暗，回不到原來的顏色
  assert.deepEqual(dot('brightness(3) brightness(.5)', [200, 100, 50, 255]), [128, 128, 75, 255])
  assert.deepEqual(steps('brightness(1.2) drop-shadow(0 .9px 4px rgba(255,214,90,0.95))').at(-1), { kind: 'shadow', dx: 0, dy: 0.9, blur: 4, color: 'rgba(255,214,90,0.95)' })
  // 剪影：不管原本什麼顏色，都塗成那一個顏色，透明的地方還是透明
  assert.deepEqual(dot('paint(40 30 60)', [200, 100, 50, 128]), [40, 30, 60, 128])
  assert.throws(() => steps('glow(3)'), /不認得/)
})

test('光暈自己糊：往四邊散開、總量不變、不會蓋過原本的圖', () => {
  const w = 41, d = new Uint8ClampedArray(w * w * 4), at = (x, y) => [...d.slice((y * w + x) * 4, (y * w + x) * 4 + 4)]
  for (let y = 15; y <= 25; y++) for (let x = 15; x <= 25; x++) d.set([10, 20, 30, 255], (y * w + x) * 4)
  underlay(d, w, w, { dx: 0, dy: 0, blur: 3 }, [255, 200, 0, 255])
  assert.deepEqual(at(20, 20), [10, 20, 30, 255])
  const side = [14, 11, 8, 4].map((x) => at(x, 20)[3])
  assert.ok(side[0] > 90 && side[0] < 140, `邊邊大約剩一半：${side}`)
  assert.ok(side[0] > side[1] && side[1] > side[2] && side[2] >= side[3] && side[3] < 6, `越遠越淡：${side}`)
  assert.deepEqual([at(14, 20), at(26, 20), at(20, 14), at(20, 26)].map((c) => c[3]), Array(4).fill(side[0]))
  assert.deepEqual(at(14, 20).slice(0, 2), [255, 200])
  // 不糊的影子：直接往下挪
  const e = new Uint8ClampedArray(4 * 4 * 4)
  e.set([9, 9, 9, 255], 0)
  underlay(e, 4, 4, { dx: 0, dy: 1, blur: 0 }, [255, 0, 0, 128])
  assert.deepEqual([...e.slice(16, 20)], [255, 0, 0, 128])
})

test('SVG 裡面要變色、發光一律用 <Tinted>：直接寫 CSS 濾鏡，在 iPad 上完全沒效果', () => {
  // 只是好看、沒有也無妨的淡淡陰影；最後一個是整塊舞台（不是 SVG 裡面的東西，Safari 吃得下）
  const FINE = ["filter: 'drop-shadow(0 1.2px 0 rgba(0,0,0,.18))'", "filter: art === '3d' ? SOFT : STICKER", 'filter: ask > 0 ?', "filter: 'saturate(1.18) contrast(1.06)'"]
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : [path.join(dir, f.name)]))
  for (const file of walk('src').filter((f) => f.endsWith('.tsx') && !f.includes('/studio/'))) {
    for (const [i, text] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
      if (!/style=\{.*\bfilter:/.test(text) || FINE.some((ok) => text.includes(ok))) continue
      assert.fail(`${file}:${i + 1} 直接寫了 CSS 濾鏡，改用 src/anim/Tinted.tsx：${text.trim().slice(0, 100)}`)
    }
  }
})

test('關節動畫不自己包 <filter>：Safari 每一格都重算，一個角色就掉到每秒 20 格', () => {
  for (const f of fs.readdirSync('src/story/films').filter((f) => f.endsWith('.tsx'))) {
    assert.doesNotMatch(fs.readFileSync(`src/story/films/${f}`, 'utf8'), /<filter\b|<fe[A-Z]/, `${f}：變黑、變綠用 KingKit 的 Dark，染色用 Tinted.tsx 的 TintedImage`)
  }
})

test('樣式檔也一樣：filter 不能套在 SVG 裡面的東西上', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : [path.join(dir, f.name)]))
  const files = walk('src').filter((f) => !f.includes('/studio/'))
  // SVG 裡面的東西掛過哪些 class；`fx-trail-${…}` 這種記開頭
  const inner = new Set()
  for (const file of files.filter((f) => f.endsWith('.tsx'))) {
    for (const [, plain, made] of fs.readFileSync(file, 'utf8').matchAll(/<(?:g|path|circle|ellipse|rect|text|image|line|polyline|polygon|use|tspan)\b[^>]*?className=(?:"([^"]+)"|\{`([^`]+)`\})/g)) {
      for (const c of (plain ?? made).split(/\s+/)) if (c.split('${')[0].length > 2) inner.add(c.includes('${') ? `${c.split('${')[0]}*` : c)
    }
  }
  assert.ok(inner.size > 20, `只找到 ${inner.size} 個 class，是不是寫法換了`)
  const isInner = (c) => inner.has(c) || [...inner].some((i) => i.endsWith('*') && c.startsWith(i.slice(0, -1)))
  for (const file of files.filter((f) => f.endsWith('.css'))) {
    for (const [, selector, body] of fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/(^|[;\s])filter\s*:(?!\s*none)/.test(body)) continue
      for (const one of selector.split(',')) {
        const last = one.trim().split(/[\s>+~]+/).at(-1)
        assert.ok(!/^(g|path|circle|ellipse|rect|text|image|line|polyline|use)\b/.test(last) && ![...last.matchAll(/\.([\w-]+)/g)].some((m) => isInner(m[1])),
          `${file}：${one.trim()} 是 SVG 裡面的東西，iPad 上 filter 沒效果`)
      }
    }
  }
})

test('關節動畫裡要給他讀的字用 <Glyph> 畫，不用系統的楷書（iPad 上沒有，會變成黑體）', () => {
  // 只剩喊出來、不是要他讀的：不要！、誰在拉？、哈…
  const allowed = { 'ComeOut.tsx': 1, 'NinjaCave.tsx': 3 }
  const dir = 'src/story/films'
  const used = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'))
    .map((f) => [f, (fs.readFileSync(path.join(dir, f), 'utf8').match(/fontFamily:\s*'var\(--kai\)'/g) ?? []).length]).filter(([, n]) => n))
  assert.deepEqual(used, allowed)
})
