import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { storyById, storyLines, stickersOf, beatsOf, isChoice, beatOf } from '../shared/stories.mjs'
import { loadStoryScenes } from '../scripts/story-check.mjs'
import { moonPose } from '../src/story/films/moonMotion.ts'

const book = storyById('mooncake')
test('月餅長篇四次選字、三個結局，部件旁白先於正文，字卡有筆畫', async () => {
  const scenes = await loadStoryScenes(book.id)
  const choices = book.pages.filter(isChoice)
  const lines = new Set(storyLines())
  assert.equal(choices.length, 4)
  assert.equal(stickersOf(book).length, 11)
  assert.ok(choices.at(-1).options.every(o => o.ok))
  for (const page of choices) for (const o of page.options) {
    const clip = scenes[beatOf(page, o)]
    assert.ok(o.hint && lines.has(o.hint))
    assert.equal(clip.film.hint, o.hint)
    assert.ok(clip.cues.find(c => c.say).at > 2)
    const data = JSON.parse(fs.readFileSync('public/strokes/' + o.char + '.json'))
    if (!['水','豆'].includes(o.char)) assert.ok(data.radStrokes?.length)
  }
})

test('冰和沙讓河床恢復原狀，選水才過河，雲接到小龜後一起降落', () => {
  for (const char of '沙冰') {
    const p = moonPose('bed:' + char, 7.95)
    assert.equal(p.sand + p.ice + p.wet, 0)
  }
  assert.equal(moonPose('bed:水', 7.95).wet, 1)
  const caught = moonPose('sky:雲', 7.95)
  const down = moonPose('down', 0)
  for (const key of ['x', 'tx', 'ty', 'cloud', 'up']) assert.equal(caught[key], down[key])
  assert.equal(moonPose('down', 5.8).up, 0)
})

test('月餅每段戲都有可畫的開場、動作與收尾，點擊彩蛋也能一起畫', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
  try {
    const { MoonFrame } = await vite.ssrLoadModule('/src/story/films/Mooncake.tsx')
    const scenes = await loadStoryScenes(book.id)
    for (const beat of beatsOf(book)) {
      assert.equal(scenes[beat].film.beat, beat)
      for (const t of [0, 2.3, 4.1, scenes[beat].duration]) {
        const frame = renderToStaticMarkup(createElement('svg', null, createElement(MoonFrame, { beat, t, ...(t === 2.3 ? { hits: 3, age: .4 } : {}) })))
        assert.doesNotMatch(frame, /NaN|Infinity|undefined/, beat)
        assert.match(frame, /radialGradient/)
      }
    }
  } finally { await vite.close() }
})
