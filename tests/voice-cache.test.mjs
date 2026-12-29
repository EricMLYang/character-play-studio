// 語音的下載與記憶體（src/lib/audio.ts）：一長串的排隊抓、要唸的插隊、解開的只留最近幾句、沒抓到下次再抓
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { createServer } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)) }

// 假的瀏覽器：每一次下載都等測試放行，記下解開了幾次、唸了哪幾句
const asked = [], held = new Map(), played = []
let decoded = 0, spoken = 0, offline = false, lists = 0
const LINES = Array.from({ length: 200 }, (_, i) => `第${i}句`)
const fileOf = (line) => `${LINES.indexOf(line)}.m4a`
globalThis.fetch = (url) => {
  // 清單第一次故意沒抓到
  if (url.endsWith('index.json')) return lists++ === 0 ? Promise.reject(new Error('斷線')) : Promise.resolve({ ok: true, json: async () => ({ items: Object.fromEntries(LINES.map((l) => [l, { file: fileOf(l), dur: 1 }])) }) })
  const file = url.split('/').at(-1)
  asked.push(file)
  if (offline) return Promise.reject(new Error('斷線'))
  return new Promise((done) => held.set(file, () => done({ ok: true, arrayBuffer: async () => new TextEncoder().encode(file).buffer })))
}
const arrive = async (...list) => { for (const file of list.length ? list : [...held.keys()]) { held.get(file)?.(); held.delete(file) } await settle() }
class AudioContext {
  state = 'running'; currentTime = 0; destination = {}
  async decodeAudioData(data) { decoded++; return { duration: 1, name: new TextDecoder().decode(data) } }
  createBufferSource() { return { connect: (x) => x, start() { played.push(this.buffer.name) }, stop() {} } }
  createGain() { return { gain: {}, connect: (x) => x } }
}
globalThis.window = { AudioContext, addEventListener() {}, setTimeout: globalThis.setTimeout }
globalThis.document = { hidden: false, addEventListener() {} }
globalThis.speechSynthesis = { getVoices: () => [], cancel() {}, speak() { spoken++ } }
globalThis.SpeechSynthesisUtterance = class {}

const server = await createServer({ root: ROOT, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
after(() => server.close())
const { say, preloadVoice, voiceDuration } = await server.ssrLoadModule('/src/lib/audio.ts')
await settle()

test('音檔清單第一次沒抓到，過一秒自己再抓，不會整場都用系統朗讀', async () => {
  assert.equal(voiceDuration(LINES[0]), undefined)
  await new Promise((r) => setTimeout(r, 1100))
  await settle()
  assert.equal(lists, 2)
  assert.equal(voiceDuration(LINES[0]), 1)
})

test('一長串預載排隊抓，一次三個；他點下去要唸的那句直接插隊', async () => {
  preloadVoice(LINES.slice(0, 60))
  await settle()
  assert.equal(asked.length, 3, '一次只抓三個')
  say(LINES[50])
  await settle()
  assert.equal(asked.at(-1), '50.m4a')
  await arrive('50.m4a')
  assert.deepEqual(played, ['50.m4a'], '前面還有五十幾句在等，它已經唸了')
  preloadVoice(LINES.slice(100, 120))
  await arrive('0.m4a')
  assert.equal(asked.at(-1), '100.m4a', '換到別的畫面，新的那一串排前面')
  while (held.size) await arrive()
  assert.equal(new Set(asked).size, asked.length, '同一句只抓一次')
  assert.equal(asked.length, 80)
  assert.equal(decoded, 1, '一長串的只先抓下來，不解開')
})

test('馬上要唸的幾句先解開；解開的只留最近幾句，再唸要重解但不用重抓', async () => {
  const before = decoded, downloads = asked.length
  preloadVoice([LINES[1], LINES[2], undefined, '沒有音檔的句子'])
  await settle()
  assert.equal(decoded, before + 2)
  for (let i = 0; i < 60; i++) { say(LINES[i]); await settle() }
  assert.equal(played.at(-1), '59.m4a')
  const full = decoded
  say(LINES[59]); await settle()
  assert.equal(decoded, full, '剛唸過的不用再解')
  say(LINES[0]); await settle()
  assert.equal(decoded, full + 1, '很久以前唸的已經放掉，再解一次')
  assert.equal(played.at(-1), '0.m4a')
  assert.equal(asked.length, downloads, '都不用再下載')
})

test('網路斷一下沒抓到：這次用系統朗讀，下次再抓，不會一直用系統朗讀', async () => {
  offline = true
  say(LINES[150]); await settle()
  assert.equal(spoken, 1)
  offline = false
  say(LINES[150]); await settle(); await arrive()
  assert.equal(played.at(-1), '150.m4a')
  assert.equal(spoken, 1)
})
