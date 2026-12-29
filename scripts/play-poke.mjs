// 照六歲小孩的樣子，把孩子端每一個畫面亂按一通：點按鈕、連點四下（一半的時候把處理器放慢六倍，像忙不過來的平板：四下會排隊、前一下還沒處理完下一下就到了）、點空白、按住、拖來拖去。
//
// 為什麼要這個：測試只驗規則，走讀（story:walk）只照順序按；他不會照順序。
//
//   npm run play:poke                      每一個畫面 × 四種尺寸，各按 12 秒（約四分鐘）
//   npm run play:poke -- battle town       只按這幾個（網址 #/ 後面那個字；home、home.explore、home.road 是首頁的三面）
//   npm run play:poke -- town --viewport 390x844 --secs 60 --seed 7
//   --new   一筆紀錄都沒有，像第一次打開（平常用孩子紀錄的副本）
//   --jobs <同時幾個，預設 5>
//
// 會列出來的事（附上之前按過的六下，還有當下的截圖 .anim-shots/poke-*.png）：
//   當掉        跌倒的小豬（src/play/Oops.tsx），或整片白
//   離開了      退到網站外面，或跑進家長的 Studio
//   頁面錯誤    例外、console.error、抓不到的圖或聲音
//   看不到      按鈕有一截在畫面外，又沒辦法捲過去
//   字超出      名字比按鈕寬，會跟隔壁的疊在一起（2026-12-30：遊戲加到十一個，iPad 直拿時就排不下了）
//   沒東西按    12 秒沒有任何按鈕可以按
//
// 按哪裡由 --seed 決定，但動畫有快慢，同一個 seed 每次會差一點點。不碰孩子的紀錄、不連外（scripts/browser.mjs）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT, deal, openLab, takeJobs } from './browser.mjs'

const SIZES = ['1024x768', '768x1024', '390x844', '844x390']
const SCREENS = ['home', 'home.explore', 'home.road',
  ...[...fs.readFileSync(path.join(ROOT, 'src/play/games.tsx'), 'utf8').matchAll(/\bid: '(\w+)', (?:icon|title|scene|render|ownStage)/g)].map((m) => m[1])]

const argv = process.argv.slice(2)
const opts = { jobs: 5, secs: 12, seed: 1, viewport: '', fresh: false, worker: false }
const picked = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--worker') opts.worker = true
  else if (a === '--new') opts.fresh = true
  else if (a === '--viewport') opts.viewport = argv[++i]
  else if (['--jobs', '--secs', '--seed'].includes(a)) opts[a.slice(2)] = Number(argv[++i])
  else picked.push(a)
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms))

if (opts.worker) await worker()
else await main()

async function main() {
  const unknown = picked.filter((s) => !SCREENS.includes(s))
  if (unknown.length || !(opts.jobs > 0) || !(opts.secs > 0)) {
    console.error(unknown.length ? `沒有這個畫面：${unknown.join('、')}（有 ${SCREENS.join(' ')}）` : '--jobs、--secs 要大於 0')
    process.exit(1)
  }
  const items = (opts.viewport ? [opts.viewport] : SIZES).flatMap((size) => (picked.length ? picked : SCREENS).map((screen) => ({ screen, size })))
  const started = Date.now()
  let bad = 0, taps = 0
  await deal({
    script: fileURLToPath(import.meta.url), args: ['--secs', String(opts.secs), '--seed', String(opts.seed), ...(opts.fresh ? ['--new'] : [])], jobs: opts.jobs, items,
    onResult(r) {
      taps += r.taps
      if (r.notes.length) bad++
      console.log(`${r.notes.length ? '✗' : '✓'} ${r.screen} ${r.size}${r.notes.map(([what, trail]) => `\n    ${what}${trail ? `\n        剛按過：${trail}` : ''}`).join('')}`)
    },
    onLost({ screen, size }) { bad++; console.log(`✗ ${screen} ${size} 按到一半程序就結束了`) },
  })
  console.log(`\n${items.length} 個畫面、按了 ${taps} 下，花了 ${Math.round((Date.now() - started) / 1000)} 秒：${bad ? `${bad} 個要看` : '都撐得住'}`)
  process.exit(bad ? 1 : 0)
}

async function worker() {
  const errors = []
  const lab = await openLab('cps-poke-', { chromeArgs: ['--autoplay-policy=no-user-gesture-required'] })
  if (opts.fresh) fs.rmSync(path.join(lab.storage, 'data/progress.json'), { force: true })
  const page = await lab.page((error) => errors.push(error))
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${inPage})()` })
  takeJobs(lab, (job) => poke(lab, page, errors, job).catch((error) => ({ ...job, taps: 0, notes: [[`沒按成：${error.message}`, '']] })))
}

/** 頁面裡先放好的：看一眼現在有什麼可以按。在頁面裡跑，不能用外面的變數。 */
function inPage() {
  const cutBefore = new Map()
  const scrolls = (el, axis) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const how = getComputedStyle(p)[axis === 'x' ? 'overflowX' : 'overflowY']
      if ((how === 'auto' || how === 'scroll') && (axis === 'x' ? p.scrollWidth > p.clientWidth + 1 : p.scrollHeight > p.clientHeight + 1)) return true
    }
    return false
  }
  /** 按鈕裡的字有沒有比按鈕寬。故意切掉的（overflow）、自己飄在旁邊的（absolute）不算 */
  const wider = (el, r) => {
    if (getComputedStyle(el).overflowX !== 'visible') return false
    const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (words.nextNode()) {
      if (!/[\u4e00-\u9fff]/.test(words.currentNode.data)) continue
      let loose = true
      for (let p = words.currentNode.parentElement; p !== el; p = p.parentElement) {
        const how = getComputedStyle(p)
        if (how.overflowX !== 'visible' || how.position === 'absolute') loose = false
      }
      const range = document.createRange()
      range.selectNodeContents(words.currentNode)
      const w = range.getBoundingClientRect()
      if (loose && w.width && Math.max(r.left - w.left, w.right - r.right) > 3) return true
    }
    return false
  }
  const wideBefore = new Map()
  let looks = 0
  window.__look = () => {
    const root = document.getElementById('root')
    const buttons = [], cut = [], wide = [], careful = ++looks % 4 === 0   // 量字比較花時間，四次量一次
    for (const el of document.querySelectorAll('button:not(:disabled), [role=button]')) {
      const r = el.getBoundingClientRect()
      if (r.width < 8 || r.height < 8 || getComputedStyle(el).visibility === 'hidden') continue
      const name = (el.getAttribute('aria-label') || el.textContent || String(el.className)).trim().slice(0, 16)
      const outX = Math.max(0, -r.left, r.right - innerWidth) / r.width, outY = Math.max(0, -r.top, r.bottom - innerHeight) / r.height
      if ((outX > 0.2 && !scrolls(el, 'x')) || (outY > 0.2 && !scrolls(el, 'y'))) {
        // 飛進飛出、還在動的不算：停在那裡、連看三次都在外面才算
        const was = cutBefore.get(el), still = was && Math.abs(was.x - r.left) < 1 && Math.abs(was.y - r.top) < 1
        const times = still ? was.times + 1 : 1
        cutBefore.set(el, { times, x: r.left, y: r.top })
        if (times === 3) cut.push(name)
      } else cutBefore.delete(el)
      if (careful) {
        const times = wider(el, r) ? (wideBefore.get(el) ?? 0) + 1 : 0
        wideBefore.set(el, times)
        if (times === 3) wide.push(name)
      }
      const x = Math.min(innerWidth - 3, Math.max(3, r.left + r.width / 2)), y = Math.min(innerHeight - 3, Math.max(3, r.top + r.height / 2))
      const top = document.elementFromPoint(x, y)
      if (top && (el.contains(top) || top.contains(el))) buttons.push({ x, y, name })
    }
    const pads = [...document.querySelectorAll('.stroke-canvas svg, .push-block, [class*=stage] svg')].map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 30 && r.top < innerHeight && r.bottom > 0).map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }))
    return { url: location.href, ready: !!root?.childElementCount && !root.querySelector(':scope > .boot'), oops: document.querySelector('.oops small')?.textContent, hash: location.hash, buttons, cut, wide, pads }
  }
}

async function poke(lab, page, errors, { screen, size }) {
  const [width, height] = size.split('x').map(Number), [name, side] = screen.split('.')
  const notes = new Map(), trail = []
  const note = async (what) => {
    if (notes.has(what)) return
    const file = path.join(ROOT, '.anim-shots', `poke-${screen}-${size}-${notes.size + 1}.png`)
    notes.set(what, `${trail.slice(-6).join(' › ')}\n        ${file}`)
    const shot = await page.send('Page.captureScreenshot', { format: 'png' }).catch(() => null)
    if (shot) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(shot.data, 'base64')) }
  }
  // 小小的亂數：同一個 seed、同一個畫面，每次按的順序一樣
  let seed = [...`${screen}${size}${opts.seed}`].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261)
  const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296 }
  const any = (list) => list[Math.floor(rnd() * list.length)]
  const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  const tap = async (x, y, hold = 0) => { await mouse('mousePressed', x, y); if (hold) await nap(hold); await mouse('mouseReleased', x, y) }
  const look = () => page.eval('window.__look?.()').catch(() => undefined)
  /** 像忙不過來的平板：連點四下排著隊，前一下還沒處理完下一下就到了 */
  const busy = async (b) => {
    await page.send('Emulation.setCPUThrottlingRate', { rate: 6 })
    const sent = []
    for (let i = 0; i < 4; i++) { sent.push(tap(b.x, b.y)); await nap(30) }
    await Promise.all(sent)
    await nap(400)
    await page.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  }

  const enter = async () => {
    await page.send('Page.navigate', { url: 'about:blank' })
    await page.send('Page.navigate', { url: `${lab.base}/#/` })
    for (let i = 0; i < 250 && !(await look())?.ready; i++) await nap(60)
    // 跟從首頁走進去一樣（src/play/route.ts 的 go），返回鍵才會真的往回退
    if (name !== 'home') await page.eval(`history.pushState({ cpsDepth: 1 }, '', '#/${name}'); dispatchEvent(new PopStateEvent('popstate'))`)
    await nap(500)
    if (side) await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent.includes('${side === 'explore' ? '自己逛逛' : '今天的路'}'))?.click()`)
  }

  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await enter()
  errors.length = 0
  let taps = 0, lastButton = Date.now()
  for (const end = Date.now() + opts.secs * 1000; Date.now() < end; await nap(50 + rnd() * 200)) {
    const now = await look()
    if (now && !now.url.startsWith(`${lab.base}/#`) && now.url !== `${lab.base}/`) { await note(`離開了：${now.url}`); await enter(); continue }
    if (!now?.ready) { await nap(600); if (!(await look())?.ready) { await note(`當掉：整片白 ${errors.at(-1) ?? ''}`); await enter() } continue }
    if (now.oops !== undefined) { await note(`當掉：${now.oops}`); await enter(); continue }
    for (const what of now.cut) await note(`看不到：「${what}」有一截在畫面外`)
    for (const what of now.wide) await note(`字超出：「${what}」的字比按鈕寬，會跟旁邊的疊在一起`)
    for (const error of errors.splice(0)) await note(`頁面錯誤：${error.slice(0, 200)}`)
    if (now.buttons.length) lastButton = Date.now()
    else if (Date.now() - lastButton > 12000) { await note(`沒東西按：${now.hash}`); await enter(); lastButton = Date.now(); continue }
    // 他自己走回首頁了：四次有一次再把他帶回來
    if (name !== 'home' && !now.hash.startsWith(`#/${name}`) && rnd() < 0.25) { await enter(); continue }

    const how = rnd()
    if (now.pads.length && how < 0.25) {
      const { x, y, w, h } = any(now.pads)
      await mouse('mousePressed', x + (rnd() - 0.5) * w * 0.7, y + (rnd() - 0.5) * h * 0.7)
      for (let i = 0; i < 6; i++) { await mouse('mouseMoved', x + (rnd() - 0.5) * w, y + (rnd() - 0.5) * h); await nap(14) }
      await mouse('mouseReleased', x + (rnd() - 0.5) * w, y)
      trail.push('拖一下')
    } else if (how < 0.35 || !now.buttons.length) {
      await tap(rnd() * width, rnd() * height)
      trail.push('點空白')
    } else {
      let b = any(now.buttons)
      if (/回首頁|←/.test(b.name)) b = any(now.buttons)
      const times = rnd() < 0.2 ? 4 : 1, rush = times > 1 && rnd() < 0.5
      if (rush) await busy(b)
      else for (let i = 0; i < times; i++) await tap(b.x, b.y, times === 1 && rnd() < 0.08 ? 700 : 0)
      taps += times
      trail.push(b.name + (rush ? '×4（慢平板）' : times > 1 ? '×4' : ''))
    }
  }
  // 最後一定連點返回：在慢平板上最容易一路退到網站外面（2026-12-30：舊的寫法 24 次裡 23 次）
  if (name !== 'home') {
    await enter()
    const back = (await look())?.buttons.find((b) => /^[←‹]/.test(b.name))
    if (back) {
      trail.push(`${back.name}×4（慢平板）`)
      await busy(back)
      await nap(600)
      const now = await look()
      if (!now?.url.startsWith(`${lab.base}/`)) await note(`離開了：連點返回退到 ${now?.url ?? '網站外面'}`)
    }
  }
  return { screen, size, taps, notes: [...notes] }
}
