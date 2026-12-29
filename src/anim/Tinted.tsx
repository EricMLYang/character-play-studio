import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react'

/**
 * 染色、發光：劇本照 CSS 的寫法寫（`brightness(.4) saturate(.5)`、`drop-shadow(0 0 4px #FFE27A)`），這裡換成 Safari 也認得的做法。
 *
 * 不能直接寫 style={{ filter }}：Safari（iPad）不吃 SVG 裡面元素的 CSS 濾鏡，整個沒效果。
 * 2026-12-30 拿 Safari 的引擎跟 Chrome 逐格比對才發現，42 本故事看得出來：
 * 怕黑的熊影子變成一隻真的熊、滿身泥巴的河馬是乾淨的、放屁的綠煙是白的。
 *
 * - 一般的東西用 <Tinted> 包起來：換成 SVG 自己的 <filter>。
 * - 一張圖用 <TintedImage>：先用濾鏡頂著，同時把染好的圖存成一張新的，好了就換過去。
 *   Safari 的 SVG 濾鏡每一格都要重算，五六個染色的東西就只剩每秒 8 格；換成圖以後是 60 格。
 */
type Step =
  /** 三列（紅、綠、藍），每列：原本的紅、綠、藍各拿多少，再加多少 */
  | { kind: 'color'; rows: number[] }
  | { kind: 'alpha'; k: number }
  | { kind: 'shadow'; dx: number; dy: number; blur: number; color: string }
  | { kind: 'blur'; blur: number }

const line = (slope: number, add = 0) => [slope, 0, 0, add, 0, slope, 0, add, 0, 0, slope, add]
/** 從底色（灰階、泛黃）往原色走 k：0 是全變、1 是原樣，超過 1 更鮮豔 */
const toward = (base: number[], k: number) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => base[r * 3 + c] * (1 - k) + (r === c ? k : 0)).concat(0))
const GRAY = [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722]
const SEPIA = [0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131]
const hue = (deg: number) => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180)
  return [
    0.213 + 0.787 * c - 0.213 * s, 0.715 - 0.715 * c - 0.715 * s, 0.072 - 0.072 * c + 0.928 * s, 0,
    0.213 - 0.213 * c + 0.143 * s, 0.715 + 0.285 * c + 0.14 * s, 0.072 - 0.072 * c - 0.283 * s, 0,
    0.213 - 0.213 * c - 0.787 * s, 0.715 - 0.715 * c + 0.715 * s, 0.072 + 0.928 * c + 0.072 * s, 0,
  ]
}

/** CSS 濾鏡字串 → 一步一步要做的事，照 CSS 規格（Filter Effects）的算法。寫了不認得的就丟錯，tests/tint.test.mjs 會先擋下來 */
export function steps(css: string): Step[] {
  // drop-shadow 的顏色自己也有括號
  return [...css.matchAll(/([a-z-]+)\(((?:[^()]|\([^()]*\))*)\)/g)].map(([, name, arg]) => {
    const v = arg.trim().endsWith('%') ? parseFloat(arg) / 100 : parseFloat(arg)
    switch (name) {
      case 'brightness': return { kind: 'color', rows: line(v) }
      case 'contrast': return { kind: 'color', rows: line(v, 0.5 - 0.5 * v) }
      case 'invert': return { kind: 'color', rows: line(1 - 2 * v, v) }
      case 'saturate': return { kind: 'color', rows: toward(GRAY, v) }
      case 'grayscale': return { kind: 'color', rows: toward(GRAY, 1 - Math.min(1, v)) }
      case 'sepia': return { kind: 'color', rows: toward(SEPIA, 1 - Math.min(1, v)) }
      case 'hue-rotate': return { kind: 'color', rows: hue(v) }
      case 'opacity': return { kind: 'alpha', k: v }
      case 'blur': return { kind: 'blur', blur: v }
      // 不是 CSS 的：整張塗成一個顏色，只留形狀（剪影）。paint(40 30 60)
      case 'paint': return { kind: 'color', rows: arg.trim().split(/\s+/).flatMap((c) => [0, 0, 0, +c / 255]) }
      case 'drop-shadow': {
        const m = /^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(?:([\d.]+)(?:px)?\s+)?(\S.*)$/.exec(arg.trim())
        if (m) return { kind: 'shadow', dx: +m[1], dy: +m[2], blur: +(m[3] ?? 0), color: m[4] }
      }
    }
    throw new Error(`Tinted 不認得的濾鏡：${name}(${arg})`)
  })
}
/** 光暈往外散多遠（舞台座標） */
const reach = (list: Step[]) => list.reduce((far, s) =>
  far + (s.kind === 'shadow' ? Math.max(Math.abs(s.dx), Math.abs(s.dy)) + 3 * s.blur : s.kind === 'blur' ? 3 * s.blur : 0), 0)

function Primitive({ step: s }: { step: Step }) {
  if (s.kind === 'shadow') return <feDropShadow dx={s.dx} dy={s.dy} stdDeviation={s.blur} floodColor={s.color} />
  if (s.kind === 'blur') return <feGaussianBlur stdDeviation={s.blur} />
  const [r, g, b] = [0, 4, 8].map((i) => (s.kind === 'color' ? s.rows : line(1)).slice(i, i + 4).map((v) => +v.toFixed(5)))
  const row = ([x, y, z, add]: number[]) => `${x} ${y} ${z} 0 ${add}`
  return <feColorMatrix type="matrix" values={`${row(r)} ${row(g)} ${row(b)} 0 0 0 ${s.kind === 'alpha' ? s.k : 1} 0`} />
}

/** 包住要染色的東西；size 是它大概多大（有光暈時算範圍用）。css 沒寫就原樣，裡面的東西不會重新載入 */
export default function Tinted({ css, size = 24, children }: { css?: string; size?: number; children: ReactNode }) {
  const id = `tint${useId().replace(/:/g, '')}`
  const list = css ? steps(css) : []
  // 濾鏡的範圍要夠大，不然光暈被切成一個方塊
  const far = 0.15 + (1.15 * reach(list)) / size
  return <>
    {list.length > 0 && <filter id={id} x={-far} y={-far} width={1 + 2 * far} height={1 + 2 * far} colorInterpolationFilters="sRGB">
      {list.map((step, i) => <Primitive key={i} step={step} />)}
    </filter>}
    <g filter={list.length ? `url(#${id})` : undefined}>{children}</g>
  </>
}

// ---------- 染好的圖 ----------
/** grow：有光暈的圖四周多留了一圈，畫的時候要放大這麼多倍 */
type Dyed = { url: string; grow: number }
/** 最近用到的 60 張，最前面的最久沒用；一段戲最多十來張 */
const KEEP = 60
const dyed = new Map<string, Dyed>()
let queue: Promise<unknown> = Promise.resolve()

/** 照著每一步算出每個點的顏色（每一步都夾在 0～255，跟瀏覽器一樣） */
export function dye(data: Uint8ClampedArray, list: Step[]) {
  for (const s of list) {
    if (s.kind === 'alpha') { for (let i = 3; i < data.length; i += 4) data[i] *= s.k; continue }
    if (s.kind !== 'color') continue
    const [a, b, c, d, e, f, g, h, j, k, l, m] = s.rows, up = d * 255, vp = h * 255, wp = m * 255
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue
      const x = data[i], y = data[i + 1], z = data[i + 2]
      data[i] = a * x + b * y + c * z + up
      data[i + 1] = e * x + f * y + g * z + vp
      data[i + 2] = j * x + k * y + l * z + wp
    }
  }
}

/** 每一條線各自糊開（box blur），圖外面都當透明。next：下一條線隔幾格、step：線上的下一點隔幾格 */
function smear(from: Float32Array, to: Float32Array, lines: number, length: number, next: number, step: number, r: number) {
  for (let l = 0; l < lines; l++) {
    const start = l * next
    let sum = 0
    for (let i = -r; i < length; i++) {
      if (i + r < length) sum += from[start + (i + r) * step]
      if (i >= 0) to[start + i * step] = sum / (2 * r + 1)
      if (i >= r) sum -= from[start + (i - r) * step]
    }
  }
}
/**
 * 在圖的底下墊一層糊開的影子（光暈也是影子）。不用畫布自己的 shadowBlur：
 * Safari 的光暈比 CSS 寫的窄一大圈，年獸的燈籠就不亮了。糊三次等於高斯模糊，瀏覽器的濾鏡也是這樣算。
 */
export function underlay(data: Uint8ClampedArray, w: number, h: number, s: { dx: number; dy: number; blur: number }, [red, green, blue, alpha]: number[]) {
  const now = new Float32Array(w * h), next = new Float32Array(w * h)
  const dx = Math.round(s.dx), dy = Math.round(s.dy), r = Math.round((s.blur * 3 * Math.sqrt(2 * Math.PI)) / 8)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x - dx, fy = y - dy
    if (fx >= 0 && fy >= 0 && fx < w && fy < h) now[y * w + x] = data[(fy * w + fx) * 4 + 3]
  }
  if (r > 0) for (let pass = 0; pass < 3; pass++) {
    smear(now, next, h, w, w, 1, r)
    smear(next, now, w, h, 1, w, r)
  }
  for (let i = 0; i < w * h; i++) {
    const top = data[i * 4 + 3] / 255, low = ((now[i] / 255) * alpha / 255) * (1 - top), all = top + low
    if (!low) continue
    data[i * 4] = (data[i * 4] * top + red * low) / all
    data[i * 4 + 1] = (data[i * 4 + 1] * top + green * low) / all
    data[i * 4 + 2] = (data[i * 4 + 2] * top + blue * low) / all
    data[i * 4 + 3] = all * 255
  }
}

async function make(href: string, css: string, size: number): Promise<Dyed> {
  const img = new Image()
  img.src = href
  await img.decode()
  const list = steps(css), px = pixels(size), pad = Math.ceil((reach(list) / size) * px), full = px + 2 * pad, k = px / size
  const c = document.createElement('canvas')
  c.width = c.height = full
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  // 顏色怎麼寫都行（#FFD400、rgba(…)）：塗一點再讀回來
  const inks = list.map((s) => {
    if (s.kind !== 'shadow') return [0, 0, 0, 0]
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = s.color
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data]
  })
  ctx.clearRect(0, 0, 1, 1)
  ctx.drawImage(img, pad, pad, px, px)
  const dots = ctx.getImageData(0, 0, full, full)
  list.forEach((s, i) => (s.kind === 'shadow' ? underlay(dots.data, full, full, { dx: s.dx * k, dy: s.dy * k, blur: s.blur * k }, inks[i]) : dye(dots.data, [s])))
  ctx.putImageData(dots, 0, 0)
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done))
  if (!blob) throw new Error('存不成圖')
  const url = URL.createObjectURL(blob), ready = new Image()
  // 先解開一次，換過去的那一格才不會空白
  ready.src = url
  await ready.decode()
  return { url, grow: full / px }
}
/** 小東西不用 512 那麼細 */
const pixels = (size: number) => (size < 16 ? 256 : 512)

/** 染好的那張圖；還沒好（或不用染）是 undefined */
function useDyed(href: string, css: string | undefined, size: number) {
  const [, again] = useState(0)
  // 模糊只有濾鏡做得到，不存成圖
  const key = css && !/blur\(/.test(css) ? [href, css, pixels(size), /shadow/.test(css) ? size : ''].join('|') : ''
  const hit = dyed.get(key)
  if (hit) { dyed.delete(key); dyed.set(key, hit) }
  useEffect(() => {
    if (!key || dyed.has(key)) return
    let alive = true
    // 一張一張來，不要擠在同一格
    queue = queue.then(async () => {
      if (!alive || dyed.has(key)) return
      dyed.set(key, await make(href, css!, size))
      if (dyed.size > KEEP) {
        const [old, { url }] = dyed.entries().next().value!
        dyed.delete(old)
        URL.revokeObjectURL(url)
      }
    }).catch(() => {}).then(() => { if (alive) again((n) => n + 1) })
    return () => { alive = false }
  }, [key])
  return hit
}

/** 一張圖（中心在原點、邊長 size），要染色就寫 css */
export function TintedImage({ href, css, size }: { href: string; css?: string; size: number }) {
  const done = useDyed(href, css, size), s = size * (done?.grow ?? 1)
  return <Tinted css={done ? '' : css} size={size}><image href={done?.url ?? href} x={-s / 2} y={-s / 2} width={s} height={s} /></Tinted>
}

/** 變黑、變綠：裡面用 <Img> 畫的圖，上面都再蓋一張同形狀的單色剪影。ink 是剪影怎麼染、k 是蓋多濃（0～1） */
export const Cover = createContext<{ ink: string; k: number } | null>(null)

/** 關節動畫裡的角色圖、道具圖。要整隻變黑時不用濾鏡（Safari 每格重算，一個角色就掉到 20 格），蓋剪影就好 */
export function Img({ href, x, y, size }: { href: string; x: number; y: number; size: number }) {
  const cover = useContext(Cover), flat = useDyed(href, cover?.ink, size)
  const box = { x, y, width: size, height: size }
  return <>
    <image href={href} {...box} />
    {cover && <g opacity={cover.k}><Tinted css={flat ? '' : cover.ink}><image href={flat?.url ?? href} {...box} /></Tinted></g>}
  </>
}
