import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'

// 每次都用全新的 vite：要量的是「還沒載過」的時候
const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const loaded = (file) => [...(vite.moduleGraph.getModulesByFile(path.resolve('src/story/films', file)) ?? [])].some((m) => m.ssrModule)
const films = fs.readdirSync('src/story/films').filter((f) => f.endsWith('.tsx'))

test('打開關節動畫的書，那本的戲到齊才算載好（不然旁白在唸、舞台還是空的）；沒打開的不載', async () => {
  const { loadScenes } = await vite.ssrLoadModule('/src/story/scenes/index.ts')
  const { reelOf } = await vite.ssrLoadModule('/src/story/films/load.ts')
  assert.ok(await loadScenes('cold'))
  assert.deepEqual(films.filter(loaded), [], '一般的書用不到關節動畫')
  const scenes = await loadScenes('bigmouth')
  assert.ok(Object.values(scenes).every((clip) => clip.film))
  assert.ok(loaded('StoryReel.tsx') && reelOf('bigmouth'))
  // 他一次只讀一本：全部一起載的話，進故事屋就要多抓 9MB，他點了要等好幾秒才出聲
  const others = films.filter(loaded)
  assert.ok(others.length < films.length / 2, '只該載這本和它借用的零件：' + others.join('、'))
  assert.equal(reelOf('sunawake'), undefined)
})
