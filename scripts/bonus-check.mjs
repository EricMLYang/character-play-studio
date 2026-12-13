// npm run bonus:check -- dumpling --sheet /tmp/dumpling.html
// 靜態總覽直接畫播放器的 Frame，不開試玩伺服器、不碰進度。
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { choiceChars, storyById, storyLines } from '../shared/stories.mjs'
import { BONUSES, bonusLines } from '../shared/bonuses.mjs'
import { lengthOfAct, strokeGroup, flight } from '../src/play/bonus/motion.ts'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export function checkShot(shot, data) {
  assert.ok(shot.line.trim(), '旁白空白')
  assert.ok(shot.duration === undefined || (Number.isFinite(shot.duration) && shot.duration > 0), '秒數錯誤')
  const rad = data.radStrokes ?? []
  const all = data.strokes.map((_, i) => i)
  const groups = shot.groups === 'whole' ? [all] : shot.groups ?? [rad]
  assert.ok(groups.length > 0 && groups.length === shot.targets.length, '筆畫分組與落點數不同')
  assert.equal(new Set(groups.flat()).size, groups.flat().length, '筆畫重複')
  groups.forEach((group, i) => {
    assert.ok(group.length && group.every(n => all.includes(n) && strokeGroup(shot, n, rad) === i), '筆畫缺漏或超出範圍')
    const [x, y] = shot.targets[i]
    assert.ok(x >= 0 && x <= 800 && y >= 0 && y <= 450, '落點不在舞台上')
    assert.equal(flight(3.7, i), 0, '部件還沒回來')
  })
}

export async function checkBonuses({ id, output, voice = false } = {}) {
  const lines = new Set(storyLines())
  const items = voice && JSON.parse(fs.readFileSync('public/voice/index.json')).items
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
  try {
    const { Frame } = await vite.ssrLoadModule('/src/play/bonus/Kit.tsx')
    const { editions } = await vite.ssrLoadModule('/src/play/bonus/registry.ts')
    const shows = fs.readdirSync('src/play/bonus/shows').filter(f => f.endsWith('.tsx')).map(f => f.slice(0,-4))
    assert.deepEqual(shows.sort(), Object.keys(BONUSES).sort(), '登記與演出檔案不符')
    const selected = editions.filter(e => !id || e.id === id)
    assert.ok(selected.length, '找不到加演版 ' + id)
    const html = ['<!doctype html><meta charset="utf-8"><style>body{background:#182133;color:white;font:18px sans-serif}section{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}svg{width:100%;border-radius:14px}figure{margin:0}</style>']
    for (const show of selected) {
      const story = storyById(show.id)
      assert.ok(story, show.id)
      assert.deepEqual(new Set(Object.keys(show.shots)), new Set(choiceChars(story)), show.id + ' 選項不符')
      for (const line of bonusLines(show)) {
        assert.ok(lines.has(line), line)
        if (items) assert.ok(items[line]?.dur && fs.existsSync('public/voice/' + items[line].file), '缺音檔：' + line)
      }
      for (const [char, shot] of Object.entries(show.shots)) {
        try {
          const data = JSON.parse(fs.readFileSync('public/strokes/' + char + '.json'))
          checkShot(shot, data)
          const end = lengthOfAct(0, shot.duration)
          for (const [at, sound] of show.sounds(char)) {
            assert.ok(at >= 0 && at < end && typeof sound === 'function', '音效時間或函式不正確')
          }
          html.push(renderToStaticMarkup(createElement('h3', null, story.title + ' · ' + shot.line)), '<section>')
          for (const [i, t] of [0, 1.1, 1.6, 2.12, 2.55, 3, end - .05, 2.22].entries()) {
            const hits = i === 7 ? 3 : 0
            const svg = renderToStaticMarkup(createElement(Frame, { char, t, shot, data, Stage: show.Stage, hits, tapAge: hits ? .42 : 10 }), { identifierPrefix: show.id + char + i })
            assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
            if (output) html.push('<figure>' + svg + (hits ? '連點三次' : t.toFixed(2) + ' 秒') + '</figure>')
          }
          html.push('</section>')
        } catch (e) { throw new Error(show.id + '／' + char + '：' + e.message, { cause: e }) }
      }
      console.log('✓', story.title, Object.keys(show.shots).length, '段')
    }
    if (output) fs.writeFileSync(output, html.join('\n'), { flag: 'wx' })
  } finally { await vite.close() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const i = args.indexOf('--sheet')
  const output = i < 0 ? undefined : args.splice(i, 2)[1]
  if (i >= 0) assert.ok(output?.endsWith('.html'), '請指定新的 .html 檔')
  await checkBonuses({ id: args.find(s => !s.startsWith('--')), output, voice: args.includes('--voice') })
}
