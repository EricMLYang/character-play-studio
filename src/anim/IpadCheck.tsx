import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import AnimPlayer from './AnimPlayer'
import type { Clip } from './clip'
import { loadClip } from './clips'
import { loadScenes } from '../story/scenes'
import { loadNameScene } from '../names/scenes'

// npm run ipad:check 用的頁面：Chrome 和 Safari 引擎各開一個，畫同一段戲的同一格。
// 只有那支腳本會在開發伺服器上載入它，孩子端與 iPad 版都不打包。
export type Kind = 'story' | 'name' | 'char'
let root: Root | undefined
const frame = () => new Promise((r) => requestAnimationFrame(r))
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function open(kind: Kind, id: string, beat: string, width: number) {
  const clip = kind === 'story' ? (await loadScenes(id))?.[beat] : kind === 'name' ? await loadNameScene(id) : await loadClip(id)
  if (!clip) throw new Error(`沒有這段動畫：${id} ${beat}`)
  if (!root) {
    document.body.innerHTML = '<style>*{transition:none!important}body{margin:0;background:#fff;overflow:hidden}.anim-stage{border-radius:0!important;display:block}</style><div id="ipad-check"></div>'
    root = createRoot(document.getElementById('ipad-check')!)
  }
  document.getElementById('ipad-check')!.style.cssText = `width:${width}px;height:${(width * 9) / 16}px;overflow:hidden`
  return clip
}
const draw = (key: string, clip: Clip, t: number) =>
  flushSync(() => root!.render(<AnimPlayer key={key} clip={clip} playing={false} t={t} onTime={() => {}} />))

/**
 * 定格在一段戲的 at（0～1），圖都到了、染好了才回來。
 * again：複查，從前面 0.4 秒播進那一格。直接定格時圖比濾鏡晚到，Safari 會留著空的那一張；真的在播就每格重算，不會這樣
 */
export async function show(kind: Kind, id: string, beat: string, at: number, width: number, again = false) {
  const clip = await open(kind, id, beat, width), t = clip.duration * at
  if (again) for (let back = 0.4; back > 0; back -= 0.02) { draw(id + beat, clip, Math.max(0, t - back)); await frame() }
  draw(id + beat, clip, t)
  for (const stop = Date.now() + 8000; !document.querySelector('svg.anim-stage[data-ready]') && Date.now() < stop;) await frame()
  const pictures = () => Promise.all([...document.querySelectorAll<SVGImageElement>('svg.anim-stage image')].map((el) => {
    const img = new Image()
    img.src = el.href.baseVal
    return img.decode().catch(() => {})
  }))
  await pictures()
  await document.fonts.ready
  // 染色的圖先用濾鏡頂著、染好才換（Tinted.tsx）；正在發光的那幾格一直是濾鏡，等一下就好
  for (const stop = Date.now() + 1500; document.querySelector('svg.anim-stage filter[id^=tint]') && Date.now() < stop;) await frame()
  await pictures()
  if (again) await nap(500)
  for (let i = 0; i < 4; i++) await frame()
}

/** 從頭到尾每 0.2 秒畫一格，每一格花幾毫秒（先走一遍把圖載好、染好） */
export async function speed(kind: Kind, id: string, beat: string, width: number) {
  const clip = await open(kind, id, beat, width), slow: { t: number; ms: number }[] = []
  for (const measure of [false, true]) {
    for (let t = 0; t < clip.duration; t += 0.2) {
      draw(id + beat, clip, t)
      const from = performance.now()
      await frame()
      if (!measure) continue
      await frame()
      slow.push({ t: +t.toFixed(1), ms: Math.round((performance.now() - from) / 2) })
    }
    if (!measure) await nap(200)
  }
  return slow
}
