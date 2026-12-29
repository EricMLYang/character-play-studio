// 樣式沒有分區，同一個名字全站共用。兩個元件剛好取了一樣的 class，後寫的會把前一個弄壞，畫面不會報錯。
//（2026-12-30：圖鑑標顏色的字叫 mine，被「我的東西」視窗的 .mine { position: fixed } 抓到畫面正中間，
//  每個收集到的詞少一個字，兩個多月沒人發現；「我的路」清單跟首頁那條線都叫 trail，被壓成一條縫。）
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const walk = (dir, end) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((f) => f.isDirectory() ? walk(`${dir}/${f.name}`, end) : f.name.endsWith(end) ? [`${dir}/${f.name}`] : [])
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

/** 單獨一個 class 就把東西抬離原位（fixed、absolute）的規則 */
const floating = new Set(walk('src', '.css').flatMap((file) => [...read(file).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, , body]) => /position:\s*(fixed|absolute)/.test(body))
  .flatMap(([, selectors]) => selectors.split(',').map((s) => /^\s*\.([a-zA-Z][\w-]*)\s*$/.exec(s)?.[1]).filter(Boolean))))

test('會浮起來的 class 只能有一個主人，別的元件不能剛好取一樣的名字', () => {
  // 看過、確定是故意共用或沒有影響的
  const shared = {
    mine: ['DeviceParent.tsx', 'Gate.tsx', 'Mine.tsx', 'NameForm.tsx', 'Story.tsx'],   // 三個視窗共用；故事的選項自己寫了 position
    cj: ['Conjure.tsx', 'Fuse.tsx'],
    scene: ['Stage.tsx', 'Viewer.tsx'],
    stage: ['Roots.tsx', 'Strokes.tsx', 'Viewer.tsx'],
    viewer: ['Train.tsx', 'Viewer.tsx'],
  }
  const owners = {}
  for (const file of walk('src/play', '.tsx')) {
    for (const [, plain, code] of read(file).matchAll(/className=(?:"([^"]*)"|\{((?:[^{}]|\{[^{}]*\})*)\})/g)) {
      const words = plain ?? [...code.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).join(' ')
      for (const name of words.match(/(?<![\w$-])[a-zA-Z][\w-]*(?![\w-])/g) ?? []) if (floating.has(name) && !name.includes('-')) (owners[name] ??= new Set()).add(path.basename(file))
    }
  }
  assert.ok(floating.size > 40, '讀不到樣式，是不是寫法換了')
  const clash = Object.fromEntries(Object.entries(owners).filter(([, files]) => files.size > 1).map(([name, files]) => [name, [...files].sort()]))
  assert.deepEqual(clash, shared)
})
