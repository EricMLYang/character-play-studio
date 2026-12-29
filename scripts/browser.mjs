// 給腳本用的瀏覽器：在背景開真正的 Chrome，看真正的頁面（anim:shot 截動畫、story:walk 把故事走一遍、play:poke 亂按）。
//
// 不碰孩子的紀錄：跟 npm run play 一樣把儲存根目錄換成暫存資料夾，關掉時整個刪掉。
// 不連外：Chrome 的 DNS 全部擋掉，只准連 127.0.0.1；控制 Chrome 用 Node 內建的 WebSocket 直接講 DevTools 協定，不用裝套件。
import { fork, spawn } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** 隔離的儲存根目錄：字庫與進度是複製的，影片、筆順、音檔用 symlink 指回真的那一份 */
function isolate(prefix) {
  const storage = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  process.env.CPS_STORAGE_ROOT = storage
  // 音檔用現成的就好，不必每開一次就檢查一萬多句
  process.env.CPS_VOICE ||= 'off'
  fs.mkdirSync(path.join(storage, 'data'), { recursive: true })
  fs.mkdirSync(path.join(storage, 'public'), { recursive: true })
  for (const name of ['characters.json', 'parts.json', 'prompt-template.json', 'progress.json']) {
    const from = path.join(ROOT, 'data', name)
    if (fs.existsSync(from)) fs.copyFileSync(from, path.join(storage, 'data', name))
  }
  if (fs.existsSync(path.join(ROOT, 'data/prompts'))) fs.cpSync(path.join(ROOT, 'data/prompts'), path.join(storage, 'data/prompts'), { recursive: true })
  for (const rel of ['media', 'public/strokes', 'public/voice']) {
    const from = path.join(ROOT, rel)
    if (fs.existsSync(from)) fs.symlinkSync(from, path.join(storage, rel))
  }
  return storage
}

/**
 * 開好隔離的伺服器和 Chrome。
 *   lab.base          伺服器網址
 *   lab.storage       暫存資料夾（要改假資料就改 data/ 底下的檔）
 *   lab.page(onError) 一個新分頁；頁面裡的例外、console.error、抓不到的檔案都會叫 onError(文字)
 *   lab.close()       全部關掉、暫存刪掉。按 Ctrl+C 也會自己收
 */
export async function openLab(prefix, { chromeArgs = [] } = {}) {
  if (!fs.existsSync(CHROME)) throw new Error(`找不到 Chrome：${CHROME}`)
  const storage = isolate(prefix)
  let server, chrome, cdp
  const close = async () => {
    try { cdp?.close() } catch { /* 已經關了 */ }
    try { chrome?.kill('SIGKILL') } catch { /* 已經關了 */ }
    try { await server?.close() } catch { /* 已經關了 */ }
    fs.rmSync(storage, { recursive: true, force: true, maxRetries: 3 })
  }
  // Ctrl+C、被 timeout 停掉、派工的那一頭先走了（disconnect），都要收乾淨：不然 Chrome 和一份 80MB 的暫存會一直留著
  for (const [event, code] of [['SIGINT', 130], ['SIGTERM', 143], ['disconnect', 1]]) process.once(event, async () => { await close(); process.exit(code) })
  try {
    const port = await freePort()
    // hmr 關掉：跑到一半有人存檔，頁面也不會被重新載入
    server = await createServer({
      configFile: path.join(ROOT, 'vite.config.ts'),
      root: ROOT,
      logLevel: 'warn',
      server: { host: '127.0.0.1', port, strictPort: true, open: false, hmr: false },
    })
    await server.listen()
    chrome = spawn(CHROME, [
      '--headless=new', `--user-data-dir=${path.join(storage, 'chrome-profile')}`, '--remote-debugging-port=0',
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
      '--disable-background-networking', '--disable-component-update', '--disable-domain-reliability',
      '--disable-features=Translate,OptimizationHints,MediaRouter,AutofillServerCommunication',
      // 只准連本機：其他網址一律解析不到
      '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
      '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', ...chromeArgs, 'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe'] })
    cdp = await connect(await devtoolsUrl(chrome))
    return { base: `http://127.0.0.1:${port}`, storage, page: cdp.page, close }
  } catch (error) {
    await close()
    throw error
  }
}

function devtoolsUrl(chrome) {
  return new Promise((resolve, reject) => {
    let buf = ''
    const timer = setTimeout(() => reject(new Error('Chrome 沒有啟動（10 秒）')), 10000)
    chrome.stderr.on('data', (d) => {
      buf += d
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/)
      if (m) { clearTimeout(timer); resolve(m[1]) }
    })
    chrome.on('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome 結束了（${code}）`)) })
  })
}

/** 頁面回報的事件 → 一句錯誤；不是錯誤就回 undefined */
function errorIn(method, params) {
  if (method === 'Runtime.exceptionThrown') return params.exceptionDetails.exception?.description?.split('\n')[0] ?? params.exceptionDetails.text
  if (method === 'Runtime.consoleAPICalled' && params.type === 'error') return params.args.map((a) => a.value ?? a.description ?? '').join(' ')
  // favicon.ico 是瀏覽器自己去抓的，不算
  if (method === 'Log.entryAdded' && params.entry.level === 'error' && !params.entry.url?.endsWith('/favicon.ico')) return `${params.entry.text}${params.entry.url ? ` ${params.entry.url}` : ''}`
}

async function connect(url) {
  const ws = new WebSocket(url)
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('連不上 Chrome DevTools')) })
  let id = 0
  const waiting = new Map(), listeners = new Map()
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.method) {
      const error = errorIn(msg.method, msg.params)
      if (error) listeners.get(msg.sessionId)?.(error)
      return
    }
    const w = msg.id && waiting.get(msg.id)
    if (!w) return
    waiting.delete(msg.id)
    if (msg.error) w.no(new Error(`${w.method}：${msg.error.message}`))
    else w.ok(msg.result)
  }
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const msgId = ++id
    waiting.set(msgId, { ok, no, method })
    ws.send(JSON.stringify({ id: msgId, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
  return {
    close: () => ws.close(),
    async page(onError = () => {}) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      listeners.set(sessionId, onError)
      const p = {
        send: (method, params) => send(method, params, sessionId),
        async eval(expression) {
          const r = await p.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
          if (r.exceptionDetails) throw new Error(`頁面裡出錯：${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`)
          return r.result.value
        },
      }
      await p.send('Page.enable')
      await p.send('Runtime.enable')
      await p.send('Log.enable')
      return p
    },
  }
}

function freePort() {
  return new Promise((ok, no) => {
    const s = net.createServer()
    s.unref()
    s.on('error', no)
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port === 5180 ? freePort() : port)) })
  })
}

/**
 * 分工：開幾個程序，一個程序一台伺服器、一個 Chrome（同一個 Chrome 的背景分頁會被降速，動畫演不完）。
 * 每個程序跑 script --worker <args>，裡面呼叫 takeJobs。做完一件叫一次 onResult；做到一半程序死掉的那件叫 onLost。
 */
export async function deal({ script, args, jobs, items, onResult, onLost }) {
  const queue = [...items]
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, () => new Promise((resolve) => {
    const child = fork(script, ['--worker', ...args])
    let current
    const next = () => { current = queue.shift(); child.send(current === undefined ? { quit: true } : { job: current }) }
    child.on('message', (msg) => { if (msg.result) onResult(msg.result); next() })
    child.on('exit', () => { if (current !== undefined) onLost(current); resolve() })
  })))
}

/** 分工的那一頭：一次做一件、做完回報，沒事了就收 */
export function takeJobs(lab, work) {
  process.on('message', async (msg) => {
    if (msg.quit) { await lab.close(); process.exit(0) }
    process.send({ result: await work(msg.job) })
  })
  process.send({ ready: true })
}

/**
 * 用一頁空白頁的 canvas 把一串截圖拼成格狀，左上角貼標籤，最上面一行標題。
 * shots 是 [{ label, data: Buffer }]；small 是一段一列那種小格子用的小標籤。
 */
export async function stitch(sheetPage, shots, title, { cols, small = false, type = 'png' }) {
  const imgs = JSON.stringify(shots.map((s) => ({ label: s.label, src: `data:image/${type};base64,${s.data.toString('base64')}` })))
  const dataUrl = await sheetPage.eval(`(async () => {
    const shots = ${imgs}
    const cols = Math.min(${cols}, shots.length), rows = Math.ceil(shots.length / cols)
    const imgs = await Promise.all(shots.map((s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s.src })))
    const w = imgs[0].naturalWidth, h = imgs[0].naturalHeight, gap = 6, head = 44
    const c = document.createElement('canvas')
    c.width = cols * w + (cols + 1) * gap
    c.height = head + rows * h + (rows + 1) * gap
    const g = c.getContext('2d')
    g.fillStyle = '#26232B'; g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = '#fff'; g.font = 'bold 24px "PingFang TC", "Heiti TC", sans-serif'; g.textBaseline = 'middle'
    g.fillText(${JSON.stringify(title)}, gap + 6, head / 2 + 3)
    imgs.forEach((img, i) => {
      const x = gap + (i % cols) * (w + gap), y = head + gap + Math.floor(i / cols) * (h + gap)
      // 大小照第一張（Safari 引擎截的圖是兩倍大）
      g.drawImage(img, x, y, w, h)
      const label = shots[i].label
      g.font = 'bold ${small ? 16 : 22}px Menlo, "PingFang TC", monospace'
      const tw = g.measureText(label).width
      g.fillStyle = 'rgba(0,0,0,.72)'
      g.beginPath(); g.roundRect(x + 6, y + 6, tw + 16, 30, 7); g.fill()
      g.fillStyle = '#FFE14D'; g.fillText(label, x + 14, y + 22)
    })
    return c.toDataURL('image/png')
  })()`)
  return Buffer.from(dataUrl.split(',')[1], 'base64')
}
