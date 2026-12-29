// 一整面圖的畫面（書架、主角牆、選角）：捲到才載。
// React 照寫的順序設屬性，src 先設好圖就開始載了，loading 寫在後面等於沒寫
//（2026-12-30：選角本來就寫了 lazy，59 張還是一次全載；書架一打開 216 張、解開 116 MB）。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((f) => f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`])
/** 每個 <img …>。裡面的 {…} 可能有 >（箭頭函式），跳過大括號再找結尾 */
const images = (code) => [...code.matchAll(/<img\b/g)].map((m) => {
  let depth = 0, i = m.index
  for (; i < code.length; i++) { if (code[i] === '{') depth++; else if (code[i] === '}') depth--; else if (code[i] === '>' && !depth) break }
  return code.slice(m.index, i + 1)
})

test('loading 要寫在 src 前面，不然圖還是一次全載', () => {
  const lazy = walk('src').filter((f) => f.endsWith('.tsx')).flatMap((f) => images(read(f)).filter((tag) => /\sloading=/.test(tag)).map((tag) => ({ f, tag })))
  assert.ok(lazy.length >= 5, `只找到 ${lazy.length} 個，是不是寫法換了`)
  assert.deepEqual(lazy.filter(({ tag }) => tag.search(/\sloading=/) > tag.search(/\ssrc=/)).map(({ f, tag }) => `${f}：${tag}`), [])
})

test('書架、主角牆、選角的圖都是捲到才載', () => {
  assert.match(read('src/play/Story.tsx'), /<img loading="lazy" src=\{coverSrc\(b\.story, b\.open\)\}/)
  assert.match(read('src/play/Story.tsx'), /<Emoji lazy emoji=\{b\.story\.emoji\}/)
  assert.match(read('src/play/Names.tsx'), /<Emoji lazy emoji=\{c\.name\.emoji\}/)
  assert.match(read('src/play/battle/Picker.tsx'), /<img loading="lazy" src=/)
})
