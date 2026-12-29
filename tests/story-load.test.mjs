import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { createServer } from 'vite'

// 每次都用全新的 vite：要量的是「還沒載過」的時候
const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const ready = () => [...(vite.moduleGraph.getModulesByFile(path.resolve('src/story/films/StoryReel.tsx')) ?? [])].some((m) => m.ssrModule?.default)

test('打開關節動畫的書，播放器到齊才算載好（不然旁白在唸、舞台還是空的）；一般的書不用等它', async () => {
  const { loadScenes } = await vite.ssrLoadModule('/src/story/scenes/index.ts')
  assert.ok(await loadScenes('cold'))
  assert.equal(ready(), false, '一般的書不該去載那一大包')
  const scenes = await loadScenes('bigmouth')
  assert.ok(Object.values(scenes).every((clip) => clip.film))
  assert.equal(ready(), true)
})
