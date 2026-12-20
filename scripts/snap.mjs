// 畫面快照：重整畫面程式之前存一份基準，改完再比一次，確認孩子看到的每一格都沒變。
//
//   npm run snap -- save             # 存基準（全部）
//   npm run snap -- save reel        # 只存一種
//   npm run snap                     # 跟基準比，列出哪一段、哪個時間點不一樣（有差異 exit 1）
//   npm run snap -- reel gag         # 只比這幾種
//
// reel     故事屋的關節動畫與月餅：每本、每段，從 0 秒到結尾後一秒，再加連點的反應（從 AnimPlayer 畫，連分派一起比）
// extra    番外篇：每部、每幕的進度，加被戳的樣子
// gag      搞怪字研究所的實驗台：每個字，還沒碰、正在拖、三種結果
// factory  造詞工廠的短片：每個詞，從 0 秒到停格
//
// 用伺服器端渲染（SSR）畫出 SVG 字串，不開瀏覽器、不碰進度、不做語音。
// 比得到的是「某個時間點畫面長怎樣」；音效、筆畫資料（SSR 還沒載入，部件卡顯示整個字）比不到。
// React useId 產生的 id 會因為元件多包一層而改名，比對前照出現順序換成 id0、id1…。
// 基準放在 .snap/（不進 git），只給這台 Mac 改前改後比。
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, '.snap')

/** 從 0 到 end（含），每 step 一格，再加上指定的時間點 */
function times(end, step, extra = []) {
  const list = [...extra, end]
  for (let t = 0; t < end; t += step) list.push(Math.round(t * 1000) / 1000)
  return [...new Set(list)].sort((a, b) => a - b)
}

/** useId 的 id（:R…:）照出現順序換成固定的名字 */
function normalize(markup) {
  const ids = new Map()
  return markup.replace(/:R[0-9a-zA-Z]*:/g, (id) => {
    if (!ids.has(id)) ids.set(id, `:id${ids.size}:`)
    return ids.get(id)
  })
}

/**
 * 每一種畫面：shoot(load, put) 把每一格交給 put(段, 時間點, 元素)。
 * 段是「哪一本／哪一部／哪個字」，時間點寫成 t=秒數，報告照段分組。
 */
const SURFACES = {
  async reel(load, put) {
    const { STORIES } = await load('/shared/stories.mjs')
    const { default: AnimPlayer } = await load('/src/anim/AnimPlayer.tsx')
    const { ReelFrame } = await load('/src/story/films/StoryReel.tsx')
    const draw = (clip, t) => createElement(AnimPlayer, { clip, t, playing: false, onTime() {} })
    for (const story of STORIES) {
      const file = `/src/story/scenes/${story.id}.ts`
      if (!fs.existsSync(path.join(ROOT, file))) continue
      const scenes = (await load(file)).default
      for (const [beat, clip] of Object.entries(scenes)) {
        if (!clip.film) continue
        const segment = `${story.id}/${beat}`
        // 播放器用 lazy 載入動畫檔，第一次只畫出空白，等載好再畫
        const first = await settle(() => renderToStaticMarkup(draw(clip, 0)))
        // 2.1、2.15：吃掉道具的書在 2.05～2.2 秒把部件卡往前撥
        for (const t of times(clip.duration, .25, [2.1, 2.15, clip.duration + 1])) put(segment, `t=${t}`, draw(clip, t))
        // 連點的反應：ReelFrame 才收 hits、age（自備播放器的書沒有 data-reel，略過）
        if (!first.includes('data-reel=')) continue
        for (const t of [1, 2.2, 4]) {
          put(segment, `t=${t} 點第三下`, createElement(ReelFrame, { book: clip.film.id, beat, time: t, hits: 3, age: .38 }))
          put(segment, `t=${t} 點第一下`, createElement(ReelFrame, { book: clip.film.id, beat, time: t, hits: 1, age: .1 }))
        }
      }
    }
  },

  async extra(load, put) {
    const { EXTRAS } = await load('/shared/story-extras.mjs')
    const { SecretFrame } = await load('/src/play/bonus/SecretShow.tsx')
    // 每幕的進度 u 跟旁白長度伸縮，實際秒數 t 給呼吸用；這裡讓 t 跟著 u 走
    for (const id of Object.keys(EXTRAS)) {
      for (const u of times(3, .2)) {
        put(id, `u=${u}`, createElement(SecretFrame, { id, t: u * 3.5, u, bump: 0 }))
        put(id, `u=${u} 被戳`, createElement(SecretFrame, { id, t: u * 3.5, u, bump: .6 }))
      }
    }
  },

  async gag(load, put) {
    const { GAGS } = await load('/shared/gags.mjs')
    const { Stage } = await load('/src/play/gag/Stage.tsx')
    const touch = { id: 1, start: { x: 152, y: 181 }, pos: { x: 420, y: 220 }, since: 0, distance: 280 }
    for (const game of GAGS) {
      const draw = (props) => createElement(Stage, { game, age: 0, f: 0, n: 0, result: 0, ...props })
      for (const t of times(3.5, .5)) {
        put(game.char, `t=${t} 還沒碰`, draw({ t }))
        put(game.char, `t=${t} 正在拖`, draw({ t, touch, f: .6, n: 2 }))
        // 結果從出現那一刻（age=0）演起
        for (const result of [1, 2, 3]) put(game.char, `t=${t} 結果${result}`, draw({ t: 10 + t, age: t, result }))
      }
    }
  },

  async factory(load, put) {
    const { THEMES, wordOf } = await load('/shared/factory.mjs')
    const { FilmFrame } = await load('/src/play/factory/Film.tsx')
    for (const theme of THEMES) {
      // 空字串是還沒選詞的待機畫面
      for (const word of ['', ...theme.choices.map((c) => wordOf(theme, c.char))]) {
        for (const t of times(3.6, .3)) put(`${theme.base}${word ? '→' + word : ''}`, `t=${t}`, createElement(FilmFrame, { theme, word, t }))
      }
    }
  },
}

/** 畫到結果不是空的為止（lazy 元件要等一下才載好），回傳畫出來的那一格 */
async function settle(render) {
  for (let i = 0; i < 100; i++) {
    const markup = render()
    if (markup) return markup
    await new Promise((done) => setTimeout(done, 20))
  }
  throw new Error('畫面一直是空的')
}

async function shoot(name) {
  const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true } })
  const shots = {}
  try {
    await SURFACES[name]((file) => vite.ssrLoadModule(file), (segment, point, element) => {
      shots[segment] ??= {}
      shots[segment][point] = normalize(renderToStaticMarkup(element))
    })
  } finally { await vite.close() }
  return shots
}

const fileOf = (name) => path.join(DIR, `${name}.json.gz`)
const count = (shots) => Object.values(shots).reduce((n, points) => n + Object.keys(points).length, 0)

/** 兩段字串第一個不一樣的地方，前後各留一點 */
function excerpt(a, b) {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const cut = (s) => (i > 60 ? '…' : '') + s.slice(Math.max(0, i - 60), i + 100) + (s.length > i + 100 ? '…' : '')
  return [cut(a), cut(b)]
}

function compare(name, before, now) {
  const changed = []
  let first
  for (const segment of new Set([...Object.keys(before), ...Object.keys(now)])) {
    const a = before[segment] ?? {}, b = now[segment] ?? {}
    const points = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((p) => a[p] !== b[p])
    if (!points.length) continue
    changed.push(`  ${segment}：${points.map((p) => (p in a ? p in b ? p : p + '（現在沒有）' : p + '（基準沒有）')).join('、')}`)
    const shown = points.find((p) => p in a && p in b)
    if (!first && shown) first = [segment, shown, ...excerpt(a[shown], b[shown])]
  }
  const total = changed.reduce((n, line) => n + line.split('、').length, 0)
  console.log(`${name}：${count(now)} 格，${changed.length ? `${changed.length} 段不一樣（${total} 格）` : '跟基準一樣'}`)
  for (const line of changed.slice(0, 40)) console.log(line)
  if (changed.length > 40) console.log(`  …另外 ${changed.length - 40} 段`)
  if (first) console.log(`  第一處差異 ${first[0]} ${first[1]}\n    基準 ${first[2]}\n    現在 ${first[3]}`)
  return changed.length
}

const args = process.argv.slice(2)
const save = args[0] === 'save'
const names = args.filter((a) => a !== 'save')
const unknown = names.filter((n) => !SURFACES[n])
if (unknown.length) {
  console.error(`沒有這種畫面：${unknown.join('、')}（有 ${Object.keys(SURFACES).join('、')}）`)
  process.exit(1)
}
let problems = 0
for (const name of names.length ? names : Object.keys(SURFACES)) {
  const shots = await shoot(name)
  if (save) {
    fs.mkdirSync(DIR, { recursive: true })
    fs.writeFileSync(fileOf(name), zlib.gzipSync(JSON.stringify(shots)))
    console.log(`${name}：存了 ${Object.keys(shots).length} 段、${count(shots)} 格 → ${path.relative(ROOT, fileOf(name))}`)
  } else if (!fs.existsSync(fileOf(name))) {
    console.log(`${name}：還沒有基準，先跑 npm run snap -- save ${name}`)
    problems++
  } else {
    problems += compare(name, JSON.parse(zlib.gunzipSync(fs.readFileSync(fileOf(name)))), shots)
  }
}
process.exit(problems ? 1 : 0)
