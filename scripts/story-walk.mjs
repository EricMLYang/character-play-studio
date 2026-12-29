// 把故事從頭到尾「真的讀一遍」：在真正的孩子端打開書、選字、推部件、翻頁、換結局，直到貼紙收滿。
//
// 為什麼要這個：story:check 只看劇本、anim:shot 只看單一段戲，書在 App 裡串起來才會壞的事兩個都看不到。
// 2026-12-30 第一次跑就抓到：伺服器剛開時，旁白唸完了第一頁的舞台還是空的。
//
//   npm run story:walk                        全部的書（四本同時走，約十分鐘）
//   npm run story:walk -- superking bigmouth  只走這幾本
//   npm run story:walk -- superking --shots   順便把每一步截圖拼成一張（.anim-shots/walk-superking.png）
//   npm run story:walk -- superking --phone   手機直放；--viewport 768x1024 指定大小（預設 iPad 橫放 1024x768）
//   --jobs <同時幾本，預設 4>、--speed <快轉倍數，預設 6>
//
// 會列出來的事：
//   卡住        等不到下一步（按了沒反應、演不完）
//   空白        旁白在唸、舞台上沒有東西
//   字不對      畫面那行字跟 shared/stories.mjs 寫的不一樣
//   沒有音檔    用了瀏覽器的即時朗讀（還沒跑 npm run voice，或是那句沒進音檔清單）
//   看不到      按鈕、選項、那行字超出畫面，要捲才按得到
//   貼紙沒收滿  每個字都選過了，貼紙簿還有空格
//   頁面錯誤    例外、console.error、抓不到的圖或聲音
//
// 不碰孩子的紀錄、不連外（scripts/browser.mjs）。書都當作已經打開、過三關先不出現。
import { fork } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { STORIES, isChoice, storyById } from '../shared/stories.mjs'
import { ROOT, openLab, stitch } from './browser.mjs'

const argv = process.argv.slice(2)
const opts = { jobs: 4, speed: 6, viewport: '1024x768', shots: false, worker: false }
const ids = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--shots') opts.shots = true
  else if (a === '--phone') opts.viewport = '390x844'
  else if (a === '--worker') opts.worker = true
  else if (a === '--jobs' || a === '--speed') opts[a.slice(2)] = Number(argv[++i])
  else if (a === '--viewport') opts.viewport = argv[++i]
  else ids.push(a)
}
const [WIDTH, HEIGHT] = opts.viewport.split('x').map(Number)
const nap = (ms) => new Promise((r) => setTimeout(r, ms))

if (opts.worker) await worker()
else await main()

// ── 分工：一個程序一台伺服器、一個 Chrome（同一個 Chrome 的背景分頁會被降速，動畫演不完）──────────

async function main() {
  const unknown = ids.filter((id) => !storyById(id))
  if (unknown.length || !(opts.jobs > 0) || !(opts.speed > 0) || !(WIDTH > 0 && HEIGHT > 0)) {
    console.error(unknown.length ? `沒有這本故事：${unknown.join('、')}` : '--jobs、--speed 要大於 0，--viewport 要像 768x1024')
    process.exit(1)
  }
  const queue = ids.length ? [...ids] : STORIES.map((s) => s.id)
  const total = queue.length, started = Date.now(), bad = []
  let done = 0
  await Promise.all(Array.from({ length: Math.min(opts.jobs, total) }, () => new Promise((resolve) => {
    const child = fork(fileURLToPath(import.meta.url), ['--worker', '--speed', String(opts.speed), '--viewport', opts.viewport, ...(opts.shots ? ['--shots'] : [])])
    let current
    const next = () => { current = queue.shift(); child.send(current ? { id: current } : { quit: true }) }
    child.on('message', (msg) => {
      if (msg.result) {
        const { id, problems, secs, stickers, shot } = msg.result
        done++
        if (problems.length) bad.push(id)
        console.log(`${problems.length ? '✗' : '✓'} ${id}「${storyById(id).title}」 貼紙 ${stickers}，${secs} 秒（${done}/${total}）${problems.map((p) => `\n    ${p}`).join('')}${shot ? `\n    ${shot}` : ''}`)
        current = undefined
      }
      next()
    })
    child.on('exit', () => {
      if (current) { bad.push(current); console.log(`✗ ${current} 走到一半程序就結束了`) }
      resolve()
    })
  })))
  console.log(bad.length ? `\n${total} 本裡有 ${bad.length} 本要看：${bad.join('、')}` : `\n${total} 本都走得完，沒有發現問題`)
  console.log(`花了 ${Math.round((Date.now() - started) / 1000)} 秒`)
  process.exit(bad.length ? 1 : 0)
}

async function worker() {
  const lab = await openLab('cps-walk-', { chromeArgs: ['--autoplay-policy=no-user-gesture-required'] })
  const page = await lab.page((error) => errors.push(error))
  const sheetPage = opts.shots ? await lab.page() : undefined
  if (sheetPage) await page.send('Page.bringToFront')
  await page.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false })
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${inPage})(${opts.speed})` })
  process.on('message', async (msg) => {
    if (msg.quit) { await lab.close(); process.exit(0) }
    process.send({ result: await walk(lab, page, sheetPage, msg.id) })
  })
  process.send({ ready: true })
}

// ── 頁面裡先放好的東西 ──────────────────────────────────────

/** 時間快轉、記下即時朗讀的句子、每一格看舞台是不是空的。在頁面裡跑，不能用外面的變數。 */
function inPage(speed) {
  const { setTimeout: later, setInterval: every, requestAnimationFrame: frame } = window
  const now = performance.now.bind(performance), start = now()
  window.setTimeout = (fn, ms = 0, ...args) => later(fn, ms / speed, ...args)
  window.setInterval = (fn, ms = 0, ...args) => every(fn, ms / speed, ...args)
  performance.now = () => start + (now() - start) * speed
  window.requestAnimationFrame = (fn) => frame(() => fn(performance.now()))
  const walk = window.__walk = { live: [], blank: 0, listed: false }
  // 音檔清單到了才開始記：時間快轉以後，進門第一句會趕在清單載完之前就要唸，那不算「沒有音檔」（正常速度不會這樣）
  const get = window.fetch
  window.fetch = (url, ...rest) => {
    const got = get(url, ...rest)
    if (String(url).endsWith('/voice/index.json')) got.then((r) => r.clone().text()).then(() => later(() => { walk.listed = true }, 300), () => {})
    return got
  }
  if (window.speechSynthesis) speechSynthesis.speak = (u) => { if (walk.listed) walk.live.push(u.text); later(() => u.onend?.(new Event('end')), 300) }
  let empty = 0
  const look = () => {
    const stage = document.querySelector('.step-play .story-stage')
    if (stage && !stage.querySelector('svg > *')) { empty ||= now(); walk.blank = Math.max(walk.blank, now() - empty) } else empty = 0
    frame(look)
  }
  frame(look)
}

// ── 走一本 ─────────────────────────────────────────────────

const errors = []
const STEP = `(document.querySelector('.story-album') ? 'done' : document.querySelector('.story')?.className.match(/step-(\\w+)/)?.[1])`
/** 這一步要看得到的東西有沒有超出畫面（在頁面裡跑） */
const OFFSCREEN = `(() => {
  const out = []
  for (const [name, sel] of [['那行字', '.story-line'], ['選項', '.story-option'], ['按鈕', '.story-actions .story-btn'], ['舞台', '.story-stage']])
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect()
      if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) out.push(name + (sel === '.story-option' ? '「' + el.textContent.trim() + '」' : ''))
    }
  return [...new Set(out)]
})()`

async function walk(lab, page, sheetPage, id) {
  const story = storyById(id), started = Date.now(), problems = [], shots = []
  const note = (text) => { if (!problems.includes(text)) problems.push(text) }
  errors.length = 0
  everythingKnown(lab.storage)
  let where = '書架', stickers = '?'

  const until = async (test, what, ms = 15000) => {
    for (const end = Date.now() + ms; Date.now() < end; await nap(30)) {
      const value = await page.eval(test).catch(() => null)
      if (value) return value
    }
    throw new Error(`卡住：${where}，等不到${what}`)
  }
  const step = (name) => until(`${STEP} === '${name}'`, { play: '開演', held: '演完', choose: '選字', push: '推部件', done: '讀完' }[name])
  const click = (sel) => page.eval(`(() => { const el = ${sel}; if (!el) throw new Error('找不到按鈕'); el.click(); return true })()`)
  const snap = async (label) => {
    if (!opts.shots) return
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: Math.min(1, 340 / WIDTH) } })
    shots.push({ label, data: Buffer.from(data, 'base64') })
  }
  const fits = async () => { for (const what of await page.eval(OFFSCREEN)) note(`看不到：${where}的${what}超出畫面`) }
  /** 演這一段：看一眼、等它演完、核對那行字 */
  const watch = async (text, label) => {
    await step('play')
    await nap(2600 / opts.speed)
    await snap(label)
    await until(`${STEP} !== 'play'`, '演完')
    const { shown, blank } = await page.eval(`({ shown: document.querySelector('.story-line')?.getAttribute('aria-label'), blank: __walk.blank })`)
    // 演完如果要再選，那行字會換回問句，只有停在這一頁時才比
    if (await page.eval(STEP) === 'held' && shown !== text) note(`字不對：${where}寫的是「${text}」，畫面是「${shown}」`)
    if (blank > 120) note(`空白：${where}開演後空了 ${Math.round(blank)} 毫秒`)
    await page.eval('__walk.blank = 0')
  }
  /** 選一個字，要推部件的就拖過去（一次用力、一次輕輕點） */
  let pushes = 0
  const choose = async (choice, option) => {
    where = `第 ${story.pages.indexOf(choice) + 1} 頁選「${option.char}」`
    await click(`[...document.querySelectorAll('.story-option')].find((b) => b.getAttribute('aria-label') === '${option.char}')`)
    if (option.by) {
      await until(`${STEP} === 'push' && !!document.querySelector('.push svg[data-ready]')`, '推部件')
      await nap(120)
      const b = await page.eval(`(() => { const s = document.querySelector('.push svg').getBoundingClientRect(), p = document.querySelector('.push-block').getBoundingClientRect(); return { w: s.width, h: s.height, x: p.x + p.width / 2, y: p.y + p.height / 2 } })()`)
      await snap(`${option.char} 推`)
      const mouse = (type, x, y, buttons) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 })
      await mouse('mousePressed', b.x, b.y, 1)
      if (pushes++ % 2 === 0) {
        for (let k = 1; k <= 6; k++) { await mouse('mouseMoved', b.x - b.w * .05 * k, b.y - b.h * .03 * k, 1); await nap(8) }
        await mouse('mouseReleased', b.x - b.w * .3, b.y - b.h * .18, 0)
      } else await mouse('mouseReleased', b.x, b.y, 0)
    }
    await watch(option.text, option.char)
  }

  try {
    await page.send('Storage.clearDataForOrigin', { origin: lab.base, storageTypes: 'local_storage' })
    await page.send('Page.navigate', { url: `${lab.base}/?walk=${id}-${started}#/story` })
    const cover = `[...document.querySelectorAll('.story-cover')].find((b) => b.getAttribute('aria-label')?.includes('「${story.title}」'))`
    await until(`!!${cover}`, '封面')
    if (!(await page.eval(`${cover}.getAttribute('aria-label')`)).startsWith('讀')) throw new Error('卡住：書架上這本還鎖著')
    await click(cover)
    for (const [i, now] of story.pages.entries()) {
      where = `第 ${i + 1} 頁`
      if (!isChoice(now)) await watch(now.text, now.id)
      else {
        // 幫倒忙的先選，最後選一個會往下走的；其他會往下走的，讀完再從貼紙簿補
        const order = now.all ? now.options : [...now.options.filter((o) => !o.ok), now.options.find((o) => o.ok)]
        for (const [k, option] of order.entries()) {
          await step('choose')
          if (!k) { await nap(200); await snap(`選 ${now.options.map((o) => o.char).join('')}`); await fits() }
          await choose(now, option)
        }
      }
      where = `第 ${i + 1} 頁`
      await step('held')
      await fits()
      await click(`document.querySelector('.story-btn.go')`)
    }
    await step('done')
    // 還沒收到的貼紙：每個字都可以的頁按「換結局」，其他的點貼紙簿上的問號
    const free = (p) => !p.all && p.options.every((o) => o.ok)
    const beats = story.pages.filter(isChoice).flatMap((p) => p.options.map((option) => ({ page: p, option })))
    for (let left = beats.length; left > 0; left--) {
      where = '讀完頁'
      const at = await page.eval(`[...document.querySelectorAll('.story-sticker')].findIndex((b) => !b.classList.contains('got'))`)
      if (at < 0) break
      const { page: now, option } = beats[at]
      await click(free(now)
        ? `[...document.querySelectorAll('.story-actions .story-btn')].filter((b) => b.textContent.includes('換結局'))[${story.pages.filter((p) => isChoice(p) && free(p)).indexOf(now)}]`
        : `document.querySelectorAll('.story-sticker')[${at}]`)
      await step('choose')
      await choose(now, option)
      await step('held')
      await click(`document.querySelector('.story-btn.go')`)
      await step('done')
      // 紀錄要送到伺服器再回來，貼紙才會亮
      await until(`document.querySelectorAll('.story-sticker')[${at}]?.classList.contains('got')`, '貼紙亮起來')
    }
    where = '讀完頁'
    await nap(400)
    await snap('讀完')
    const got = await page.eval(`[document.querySelectorAll('.story-sticker.got').length, document.querySelectorAll('.story-sticker').length]`)
    stickers = got.join('/')
    if (got[0] !== got[1]) note(`貼紙沒收滿：${stickers}`)
  } catch (error) {
    note(error.message)
    await snap('停在這裡').catch(() => {})
  }
  const live = await page.eval('__walk.live').catch(() => [])
  for (const text of new Set(live)) note(`沒有音檔：「${text}」`)
  for (const error of new Set(errors)) note(`頁面錯誤：${error.slice(0, 220)}`)
  let shot
  if (opts.shots && shots.length) {
    const out = path.join(ROOT, '.anim-shots')
    fs.mkdirSync(out, { recursive: true })
    shot = path.join(out, `walk-${id}${opts.viewport === '1024x768' ? '' : `-${opts.viewport}`}.png`)
    fs.writeFileSync(shot, await stitch(sheetPage, shots, `${id}「${story.title}」 ${opts.viewport}`, { cols: 6, type: 'jpeg' }))
  }
  return { id, problems, stickers, secs: Math.round((Date.now() - started) / 1000), shot }
}

/** 隔離的那份進度改成：每個字都看過（書全部打開）、一本都沒讀過（不用過三關） */
function everythingKnown(storage) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(storage, 'data', name), 'utf8'))
  const last = new Date(Date.now() - 86400000).toISOString()
  const watched = Object.fromEntries(read('characters.json').characters.map((c) => [c.char, { count: 1, last }]))
  fs.writeFileSync(path.join(storage, 'data/progress.json'), JSON.stringify({ version: 2, watched, completedEvents: {} }))
}
