// 動畫在 iPad 上的樣子：同一格，Chrome 和這台 Mac 內建的 Safari 引擎（跟 iPad 同一套）各畫一次，比哪裡不一樣，再量播得順不順。
//
// 為什麼要這個：做動畫、驗收都用 Chrome，孩子以後用 iPad。2026-12-30 第一次比就抓到 42 本故事、101 個字的
// 染色與發光在 Safari 完全沒有（怕黑的熊影子是一隻真的熊），草地的場景每秒只剩 13 格。
//
//   npm run ipad:check -- dark nightgrab     這幾本故事的每一段戲
//   npm run ipad:check -- --char 窗燈        這幾個字的動畫
//   npm run ipad:check -- --name nian,dino   主角館的名字
//   npm run ipad:check -- --all              全部的故事、字、名字（一千五百多段，只比畫面，約五分鐘）
//   --at .35,.75  每一段看哪幾個地方（0 是開頭、1 是結尾）
//   --no-speed    不量順不順；--jobs <同時幾組，預設 4>
//
// 會列出來的事：
//   不一樣  兩邊差超過 2% 的面積。並排圖在 .anim-shots/ipad-check.png（左 Chrome、右 Safari）
//   會卡    一格要 30 毫秒以上（每秒不到 33 格）。這台 Mac 都會卡，iPad 只會更卡
//   頁面錯誤
// 差在邊緣利一點、陰影淡一點不算：遠景的模糊、角色的淡陰影在 Safari 本來就不畫（Scenery.tsx、AnimPlayer.tsx）。
//
// 不碰孩子的紀錄、不連外（scripts/browser.mjs）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { STORIES, beatsOf, storyById } from '../shared/stories.mjs'
import { ROOT, deal, openLab, stitch, takeJobs } from './browser.mjs'
import { openSafari, safariTool } from './safari.mjs'

const W = 640, H = 360, LIMIT = 0.02, SLOW = 30
const argv = process.argv.slice(2)
const opts = { jobs: 4, at: [0.35, 0.75], speed: true, all: false, worker: '' }
const books = []
const files = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.ts') && f !== 'index.ts').map((f) => f.slice(0, -3))
/** 打錯的、沒有動畫的先講清楚，不要等到開了瀏覽器才噴程式錯誤 */
const known = (dir, ids, what) => {
  const all = new Set(files(dir)), none = ids.filter((id) => !all.has(id))
  if (none.length) { console.error(`ipad:check：沒有${what}：${none.join('、')}`); process.exit(1) }
  return ids
}
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--all') opts.all = true
  else if (a === '--no-speed') opts.speed = false
  else if (a === '--jobs') opts.jobs = Number(argv[++i])
  else if (a === '--at') opts.at = argv[++i].split(',').map(Number)
  else if (a === '--worker') opts.worker = 'look'
  else if (a === '--time') opts.worker = 'time'
  else if (a === '--char') books.push(...known('src/anim/clips', [...argv[++i]], '這幾個字的動畫（有上架影片的字沒有動畫，不用檢查）').map((id) => ({ kind: 'char', id, beats: [''] })))
  else if (a === '--name') books.push(...known('src/names/scenes', argv[++i].split(','), '這幾個名字').map((id) => ({ kind: 'name', id, beats: [''] })))
  else if (storyById(a)) books.push({ kind: 'story', id: a, beats: beatsOf(storyById(a)) })
  else { console.error(`ipad:check：沒有這本故事：${a}`); process.exit(1) }
}

/** 兩張截圖差多少：縮成 160×90、容許差一個點，算「顏色差很多」的面積 */
const COMPARE = `window.__differ = async (a, b) => {
  const read = async (src) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode()
    const c = document.createElement('canvas'); c.width = 160; c.height = 90
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 160, 90)
    return g.getImageData(0, 0, 160, 90).data
  }
  const x = await read(a), y = await read(b)
  let bad = 0
  for (let r = 1; r < 89; r++) for (let c = 1; c < 159; c++) {
    let best = 999
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const i = (r * 160 + c) * 4, j = ((r + dy) * 160 + c + dx) * 4
      best = Math.min(best, Math.max(Math.abs(x[i] - y[j]), Math.abs(x[i + 1] - y[j + 1]), Math.abs(x[i + 2] - y[j + 2])))
    }
    if (best > 28) bad++
  }
  return bad / (88 * 158)
}`
const call = (fn, { kind, id }, beat, ...rest) =>
  `const m = await import('/src/anim/IpadCheck.tsx'); return await m.${fn}(${[kind, id, beat, ...rest].map((v) => JSON.stringify(v)).join(', ')})`
const where = (book, beat) => `${book.id}${beat ? `/${beat}` : ''}`

if (opts.worker) await worker()
else await main()

async function worker() {
  const lab = await openLab('cps-ipad-'), safari = openSafari(), shot = path.join(lab.storage, 'safari.png')
  const blank = `${lab.base}/anim?char=${encodeURIComponent('火')}&t=0`
  await safari.run({ url: blank, w: opts.worker === 'time' ? 1024 : W, h: opts.worker === 'time' ? 768 : H })
  if (opts.worker === 'time') return takeJobs(lab, async (book) => {
    const slow = []
    for (const beat of book.beats) {
      const r = await safari.run({ js: call('speed', book, beat, 1024) })
      const bad = (r.value ?? []).filter((f) => f.ms >= SLOW)
      if (bad.length > 1) slow.push({ at: where(book, beat), from: bad[0].t, to: bad.at(-1).t, ms: Math.max(...bad.map((f) => f.ms)), n: bad.length })
    }
    return { slow }
  })
  // 畫動畫的那一頁要最後開：後面的分頁算背景，requestAnimationFrame 不會跑，會一直等下去
  const errors = [], judge = await lab.page(), page = await lab.page((e) => errors.push(`Chrome：${e}`))
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await page.send('Page.navigate', { url: blank })
  await judge.eval(COMPARE)
  await new Promise((r) => setTimeout(r, 1200))
  const look = async (book, beat, at, again) => {
    const js = call('show', book, beat, at, W, again)
    const [chrome, r] = await Promise.all([
      page.eval(`(async () => { ${js} })()`).then(() => page.send('Page.captureScreenshot', { format: 'png' })),
      safari.run({ js, out: shot, clip: [0, 0, W, H], snap: W }),
    ])
    errors.push(...r.errors.map((e) => `Safari：${e}`))
    const a = chrome.data, b = fs.readFileSync(shot).toString('base64')
    return { a, b, differ: await judge.eval(`window.__differ(${JSON.stringify(a)}, ${JSON.stringify(b)})`) }
  }
  takeJobs(lab, async (book) => {
    const bad = []
    errors.length = 0
    let n = 0
    for (const beat of book.beats) for (const at of opts.at) {
      n++
      try {
        let r = await look(book, beat, at, false)
        // 有時候只是圖晚到、截太快：從前面播過來再比一次，還是不一樣才算
        if (r.differ > LIMIT) r = await look(book, beat, at, true)
        if (r.differ > LIMIT) bad.push({ at: `${where(book, beat)} ${at}`, ...r })
      } catch (e) { errors.push(`${where(book, beat)}：${e.message}`) }
    }
    return { book, n, bad, errors: [...new Set(errors)] }
  })
}

async function main() {
  if (opts.all) {
    books.push(...STORIES.map((s) => ({ kind: 'story', id: s.id, beats: beatsOf(s) })),
      ...files('src/names/scenes').map((id) => ({ kind: 'name', id, beats: [''] })), ...files('src/anim/clips').map((id) => ({ kind: 'char', id, beats: [''] })))
    if (!argv.includes('--speed')) opts.speed = false
  }
  if (!books.length) { console.error('ipad:check：要給故事的代號，或 --char、--name、--all'); process.exit(1) }
  safariTool()   // 先編譯好，不要四組各編一次
  const t0 = Date.now(), script = fileURLToPath(import.meta.url), bad = [], broken = []
  let frames = 0, slow = []
  // 大本的先做，最後才不會只剩一組在忙
  const items = [...books].sort((a, b) => b.beats.length - a.beats.length)
  await deal({
    script, jobs: opts.jobs, items, args: ['--at', opts.at.join(',')],
    onResult: (r) => {
      frames += r.n
      bad.push(...r.bad)
      broken.push(...r.errors.map((e) => `${r.book.id}　${e}`))
      if (!opts.all || r.bad.length) console.log(`${r.bad.length ? '✗' : '✓'} ${r.book.id}　${r.n} 格${r.bad.length ? `，${r.bad.length} 格不一樣` : '，兩邊一樣'}`)
    },
    onLost: (book) => broken.push(`${book.id}　做到一半瀏覽器關掉了`),
  })
  // 量速度要一個一個來，旁邊有別的在跑就不準
  if (opts.speed) await deal({ script, jobs: 1, items, args: ['--time'], onResult: (r) => slow.push(...r.slow), onLost: (book) => broken.push(`${book.id}　量速度時瀏覽器關掉了`) })
  if (bad.length) {
    bad.sort((a, b) => b.differ - a.differ)
    console.log('\n不一樣：')
    for (const b of bad.slice(0, 40)) console.log(`  ${(b.differ * 100).toFixed(1).padStart(5)}%  ${b.at}`)
    const lab = await openLab('cps-ipad-'), file = path.join(ROOT, '.anim-shots/ipad-check.png')
    try {
      const shots = bad.slice(0, 16).flatMap((b) => [{ label: b.at, data: Buffer.from(b.a, 'base64') }, { label: 'Safari', data: Buffer.from(b.b, 'base64') }])
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, await stitch(await lab.page(), shots, '左 Chrome、右 Safari 引擎（iPad）', { cols: 4 }))
      console.log(`  並排圖：${path.relative(ROOT, file)}`)
    } finally { await lab.close() }
  }
  if (slow.length) {
    console.log('\n會卡：')
    for (const s of slow.sort((a, b) => b.ms * b.n - a.ms * a.n)) console.log(`  ${s.at}　${s.from}～${s.to} 秒，一格 ${s.ms} 毫秒`)
  }
  if (broken.length) console.log(`\n頁面錯誤：\n${broken.map((e) => `  ${e}`).join('\n')}`)
  const ok = !bad.length && !slow.length && !broken.length
  console.log(`\n${books.length} 份、${frames} 格${ok ? `，跟 Chrome 一樣${opts.speed ? '、都順' : ''}` : ''}（${Math.round((Date.now() - t0) / 1000)} 秒）`)
  process.exit(ok ? 0 : 1)
}
