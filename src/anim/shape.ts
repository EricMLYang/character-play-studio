import { headY } from './clip'
import type { Fx, Shape, Vec } from './clip'

// 色塊特效（fx 的 kind: 'shape'）用的小工具：把一串點接成平滑的路徑

const n = (v: number) => +v.toFixed(2)

/** 平滑地通過每一個點（Catmull-Rom）。head 是開頭的指令：'M' 新的一筆、'L' 接在前一筆後面 */
export function smooth(pts: Vec[], head: 'M' | 'L' = 'M'): string {
  let d = `${head}${n(pts[0].x)} ${n(pts[0].y)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] ?? c
    d += `C${n(b.x + (c.x - a.x) / 6)} ${n(b.y + (c.y - a.y) / 6)} ${n(c.x - (e.x - b.x) / 6)} ${n(c.y - (e.y - b.y) / 6)} ${n(c.x)} ${n(c.y)}`
  }
  return d
}

/** 一串圓點（浪花、泡沫）：疊在一起就是一團，不會看到一顆一顆的邊 */
export const dots = (ps: (Vec & { r: number })[]) => ps.map((p) => `M${n(p.x - p.r)} ${n(p.y)}a${n(p.r)} ${n(p.r)} 0 1 0 ${n(2 * p.r)} 0a${n(p.r)} ${n(p.r)} 0 1 0 ${n(-2 * p.r)} 0Z`).join('')

/** 一串點的前面 k（0～1）那一段 */
export function part(pts: Vec[], k: number): Vec[] {
  const n = Math.max(0, Math.min(1, k)) * (pts.length - 1), i = Math.floor(n)
  const out = pts.slice(0, i + 1)
  if (i < pts.length - 1) out.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * (n - i), y: pts[i].y + (pts[i + 1].y - pts[i].y) * (n - i) })
  return out
}

/**
 * 一條圓順的帶子（蛇身、水柱、香味、聲波）：從第一點長到最後一點（grow 秒），最後 fade 秒淡掉。
 * pts 給函式就能跟著角色動。edge 是外圈（描邊或一層淡淡的光，edgeO 是它的透明度）、shine 是中間偏上的亮線。
 */
export function rope(at: number, dur: number, pts: Vec[] | ((t: number, where: (id: string) => Vec) => Vec[]), color: string, width: number,
  o: { edge?: string; edgeW?: number; edgeO?: number; shine?: string; grow?: number; fade?: number } = {}): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const all = typeof pts === 'function' ? pts(t, where) : pts
    const k = o.grow === 0 ? 1 : (t - at) / (o.grow ?? 0.12)
    if (k <= 0.02) return []
    const p = k >= 1 ? all : part(all, k)
    const d = smooth(p), op = Math.max(0, Math.min(1, (at + dur - t) / (o.fade ?? 0.1)))
    return [
      ...(o.edge ? [{ d, stroke: o.edge, sw: width + (o.edgeW ?? 1.2), o: op * (o.edgeO ?? 1) }] : []),
      { d, stroke: color, sw: width, o: op },
      ...(o.shine ? [{ d: smooth(p.map((q) => ({ x: q.x, y: q.y - width * 0.2 }))), stroke: o.shine, sw: width * 0.22, o: op * 0.8 }] : []),
    ]
  } }
}

/**
 * 一條繩子，兩頭綁在兩個東西上（跟著它們動），中間垂 sag；拉緊就把 sag 調小。
 * 比 kind: 'line' 像繩子：line 是一根直直的棍子，兩頭常常沒接到。
 */
export function cord(at: number, dur: number, from: (where: (id: string) => Vec, t: number) => Vec, to: (where: (id: string) => Vec, t: number) => Vec, sag: number | ((t: number) => number), width = 1.1, c: { color?: string; edge?: string; shine?: string } = {}): Fx {
  return rope(at, dur, (t, where) => {
    const a = from(where, t), b = to(where, t), s = typeof sag === 'function' ? sag(t) : sag
    return [0, 0.25, 0.5, 0.75, 1].map((p) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p + s * 4 * p * (1 - p) }))
  }, c.color ?? '#C68A4E', width, { edge: c.edge ?? '#6B4020', edgeW: 0.7, shine: c.shine ?? '#F0C48A' })
}

/**
 * 聲波：從 o（嘴巴）往 dir（度，0 右、180 左）一圈一圈打出去，n 圈，每一圈是兩端細、中間粗的月牙。
 * 圈越大弧越扁，上下不超過 h，才不會掃到上面的字框。r0 是第一圈的半徑、step 是圈距、lag 是每圈晚多久。
 */
export function soundWaves(at: number, o: Vec, n: number, c: { color: string; width: number; dir?: number; r0?: number; step?: number; h?: number; lag?: number; dur?: number }): Fx[] {
  const d = ((c.dir ?? 180) * Math.PI) / 180, lag = c.lag ?? 0.05, dur = c.dur ?? 0.34
  return Array.from({ length: n }, (_, i): Fx => {
    const r = (c.r0 ?? 5) + (c.step ?? 6) * i, t0 = at + lag * i
    const half = Math.min((38 * Math.PI) / 180, Math.asin(Math.min(1, (c.h ?? 15) / r)))
    return { at: t0, dur, kind: 'shape', draw: (t) => {
      const p = (t - t0) / dur, R = r + (c.step ?? 6) * 0.35 * p
      const side = (k: 1 | -1) => Array.from({ length: 9 }, (_, j) => {
        const a = d - half + (2 * half * j) / 8, q = R + (k * c.width * Math.sin((Math.PI * j) / 8)) / 2
        return { x: o.x + Math.cos(a) * q, y: o.y + Math.sin(a) * q }
      })
      return [{ d: `${smooth(side(1))}${smooth(side(-1).reverse(), 'L')}Z`, fill: c.color, stroke: c.color, sw: 0.7, o: Math.min(1, p / 0.12, (1 - p) / 0.4) }]
    } }
  })
}

/** 一陣風：ys 每一排是幾道頭尾尖尖、微微彎的流線，從 x0 掃到 x1（往左或往右） */
export function windStreaks(at: number, ys: number[], x0: number, x1: number, c: { color: string; edge: string; width: number; dur?: number; long?: number }): Fx {
  const dur = c.dur ?? 0.65, long = c.long ?? 34, dir = Math.sign(x1 - x0), far = Math.abs(x1 - x0)
  return { at, dur, kind: 'shape', draw: (t) => {
    let d = ''
    ys.forEach((y, r) => {
      // 每排兩道，一前一後
      for (const [m, w] of [[0, 1], [0.34, 0.7]]) {
        const p = (t - at) / dur * 1.55 - (r % 4) * 0.07 - m
        const head = Math.min(1, p) * far, tail = Math.max(0, p * far - long * (w + (r % 2) * 0.25))
        if (p <= 0.03 || head - tail < 2) continue
        const side = (k: 1 | -1) => Array.from({ length: 9 }, (_, j) => {
          const q = j / 8, x = tail + (head - tail) * q
          return { x: x0 + dir * x, y: y + m * 7 + Math.sin(x * 0.07 + r * 2) * 2.4 + (k * c.width * 1.8 * w * Math.sin(Math.PI * q ** 1.4)) / 2 }
        })
        d += `${smooth(side(1))}${smooth(side(-1).reverse(), 'L')}Z`
      }
    })
    return d ? [{ d, fill: c.color, stroke: c.edge, sw: 0.3, o: Math.min(1, (at + dur - t) / 0.15) }] : []
  } }
}

/** 一條頭粗尾細的帶子（樹根、尾巴）：沿著 pts 走，粗細從 w0 收到 w1，尾端是圓尖的 */
export function taper(pts: Vec[], w0: number, w1: number): string {
  const N = pts.length - 1
  const side = (k: 1 | -1) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const w = ((w0 + ((w1 - w0) * i) / N) / 2) * k
    return { x: p.x - ((b.y - a.y) / l) * w, y: p.y + ((b.x - a.x) / l) * w }
  })
  const end = pts[N], back = pts[Math.max(0, N - 1)], l = Math.hypot(end.x - back.x, end.y - back.y) || 1
  const tip = { x: end.x + ((end.x - back.x) / l) * w1 * 0.7, y: end.y + ((end.y - back.y) / l) * w1 * 0.7 }
  return `${smooth([...side(1), tip, ...side(-1).reverse()])}Z`
}

/**
 * 揮過去的一道弧。white（白色的風切）是兩頭尖、靠前面最寬的月牙；有顏色的（尾巴、手臂）是尾細頭粗、頭收圓。
 */
export function swipe(pts: Vec[], width: number, white: boolean): string {
  const N = pts.length - 1
  const side = (k: 1 | -1) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const q = i / N, w = (white ? Math.sin(Math.PI * q ** 1.8) : (0.25 + 0.75 * q) * Math.min(1, ((1 - q) * N + 0.35) / 1.4)) * (width / 2) * k
    return { x: p.x - ((b.y - a.y) / l) * w, y: p.y + ((b.x - a.x) / l) * w }
  })
  return `${smooth([...side(1), ...side(-1).reverse().slice(1)])}Z`
}

/**
 * 雨：每一欄從 src 直直下到 dst，頭尖尾圓的雨滴一滴接一滴，碰到底濺開一小圈。
 * stick 給了就跟著那個角色走（雲在飄，雨跟著飄）：base 是寫 cols 時它所在的位置。
 */
export function raindrops(at: number, dur: number, cols: { src: Vec; dst: Vec }[], width: number, len: number, c: { color?: string; hi?: string; speed?: number; stick?: { id: string; base: Vec } } = {}): Fx {
  const speed = c.speed ?? 150, gap = Math.max(26, len * 2.6)
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const u = t - at, o = Math.min(1, (at + dur - t) / 0.12)
    const p = c.stick && where(c.stick.id), ox = p ? p.x - c.stick!.base.x : 0, oy = p ? p.y - c.stick!.base.y : 0
    let drops = '', shine = '', splash = ''
    cols.forEach(({ src, dst }, i) => {
      const L = Math.hypot(dst.x - src.x, dst.y - src.y)
      if (L < 2) return
      const ux = (dst.x - src.x) / L, uy = (dst.y - src.y) / L, off = (i * 0.618 % 1) * gap
      const pt = (d: number, side = 0) => `${n(src.x + ox + ux * d - uy * side)} ${n(src.y + oy + uy * d + ux * side)}`
      // 開始下的時候從上面落下來，不會一出現就滿天都是
      for (let head = (u * speed + off) % gap; head < L + gap; head += gap) {
        if (head > u * speed + 4) continue
        const h = Math.min(head, L), tail = Math.max(0, head - len), r = width / 2
        if (h - tail > r) {
          const neck = Math.max(tail, h - r)
          drops += `M${pt(tail)}L${pt(neck, r)}A${n(r)} ${n(r)} 0 0 0 ${pt(neck, -r)}Z`
          shine += `M${pt(tail + (h - tail) * 0.45, -r * 0.25)}L${pt(Math.max(tail, h - r), -r * 0.3)}`
        }
        if (head > L && head < L + 16) splash += `M${pt(L - 1.6, 1.8)}L${pt(L - 0.4, 0.8)}M${pt(L - 1.6, -1.8)}L${pt(L - 0.4, -0.8)}`
      }
    })
    const out: Shape[] = []
    if (drops) out.push({ d: drops, fill: c.color ?? '#3B82F6', stroke: c.color ?? '#3B82F6', sw: 0.3, o }, { d: shine, stroke: c.hi ?? '#DCEEFF', sw: width * 0.25, o })
    if (splash) out.push({ d: splash, stroke: c.color ?? '#3B82F6', sw: 0.6, o: o * 0.8 })
    return out
  } }
}

/**
 * 一道水柱：從 from 往上拱一點噴到 to，前細後粗、裡面有往前流的亮紋，打到的地方一團水花。
 * from、to 可以給函式，跟著角色動。果汁、番茄醬、火也能用（換 color、edge、hi，splash: false 不要水花）。
 */
export function waterJet(at: number, dur: number, from: Vec | ((where: (id: string) => Vec) => Vec), to: Vec | ((where: (id: string) => Vec) => Vec), width: number, c: { color?: string; edge?: string; hi?: string; lift?: number; grow?: number; splash?: boolean } = {}): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const a = typeof from === 'function' ? from(where) : from, b = typeof to === 'function' ? to(where) : to
    const u = t - at, go = c.grow === 0 ? 1 : Math.min(1, u / (c.grow ?? 0.14)), o = Math.min(1, (at + dur - t) / 0.12)
    const lift = c.lift ?? Math.min(6, Math.hypot(b.x - a.x, b.y - a.y) * 0.1), N = 20
    const pos = (p: number): Vec => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - lift * 4 * p * (1 - p) + 0.3 * Math.sin(p * 14 - u * 30) * p })
    if (go < 0.2) return []
    const pts = Array.from({ length: N + 1 }, (_, i) => pos((go * i) / N))
    // 兩頭加一顆圓點收成圓頭（先畫大一號的當描邊）
    const w0 = width * 0.65, w1 = width * (0.65 + 0.6 * go)
    const body = (rim: number) => `${taper(pts, w0 + rim * 2, w1 + rim * 2)}${dots([{ ...pts[0], r: w0 / 2 + rim }, { ...pts[N], r: w1 / 2 + rim }])}`
    // 水紋：上下兩排錯開的細長亮紋往前流（排成一直線會像馬路的虛線）
    const side = (p: number, off: number): Vec => { const q = pos(p); return { x: q.x, y: q.y + off * width * (0.7 + 0.5 * p) } }
    const flow = Array.from({ length: 5 }, (_, i) => ({ p: ((i * 0.37 + u * 2.2) % 1) * go, off: i % 2 ? 0.2 : -0.24 })).filter((f) => f.p + 0.2 < go)
    const splash = go < 1 ? '' : dots(Array.from({ length: 7 }, (_, i) => {
      const r = i * 0.9 + u * 9
      return { x: b.x + Math.cos(r) * width * 0.6, y: b.y + Math.sin(r * 1.3) * width * 0.5, r: width * (0.28 + 0.1 * Math.sin(r * 2)) }
    }))
    return [
      { d: body(0.45), fill: c.edge ?? '#4AA3E0', o },
      { d: body(0), fill: c.color ?? '#8FD6FF', o },
      ...flow.map((f) => ({ d: smooth([side(f.p, f.off), side(f.p + 0.1, f.off), side(f.p + 0.2, f.off)]), stroke: c.hi ?? '#FFFFFF', sw: width * 0.13, o: o * 0.75 })),
      ...(splash && c.splash !== false ? [{ d: splash, fill: c.hi ?? '#DFF4FF', stroke: c.edge ?? '#4AA3E0', sw: 0.35, o: o * 0.9 }] : []),
    ]
  } }
}

/**
 * 一大片水甩過去：幾道拋物線一起長出來，每一道都是出水的地方細、落下的地方寬，疊成一整片（外框一起先畫，道跟道之間不會有線）。
 * paths 是每一道的點，w 是最寬的地方。
 */
export function waterSheet(at: number, dur: number, paths: { pts: Vec[]; w: number }[], grow = 0.24): Fx {
  return { at, dur, kind: 'shape', draw: (t) => {
    const o = Math.min(1, (at + dur - t) / 0.15)
    const live = paths.map((p, j) => ({ ...p, u: Math.min(1, (t - at - j * 0.03) / grow) })).filter((p) => p.u > 0.12)
      .map((p) => ({ ...p, shown: part(p.pts, p.u) })).filter((p) => p.shown.length > 2)
    const body = (rim: number) => live.map(({ shown, w, u }) => {
      const w0 = w * 0.45 + rim, w1 = w * (0.45 + 0.55 * u) + rim
      return `${taper(shown, w0, w1)}${dots([{ ...shown[0], r: w0 / 2 }, { ...shown[shown.length - 1], r: w1 / 2 }])}`
    })
    const flow = live.flatMap(({ shown, w }, j) => [0, 0.36, 0.7].map((q, i) => {
      const n = shown.length - 1, k = Math.floor(((q + j * 0.21 + (t - at) * 1.6) % 1) * n)
      return k + 3 > n ? '' : smooth(shown.slice(k, k + 4).map((p) => ({ x: p.x + (i % 2 ? 0.2 : -0.2) * w, y: p.y })))
    })).filter(Boolean)
    return [
      // 併成一條路徑：變淡的時候重疊的地方才不會深一塊
      ...(live.length ? [{ d: body(1).join(''), fill: '#3E97DD', o }, { d: body(0).join(''), fill: '#8FD6FF', o }] : []),
      ...flow.map((d) => ({ d, stroke: '#FFFFFF', sw: 0.7, o: o * 0.85 })),
    ]
  } }
}

/** 噴火：從嘴巴往外越噴越寬，外橘內黃、邊邊一直跳 */
export function flameJet(at: number, dur: number, from: Vec | ((where: (id: string) => Vec) => Vec), dest: Vec | ((where: (id: string) => Vec) => Vec), width: number): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const a = typeof from === 'function' ? from(where) : from, to = typeof dest === 'function' ? dest(where) : dest, u = t - at
    const go = Math.min(1, u / 0.18), o = Math.min(1, (at + dur - t) / 0.12), N = 16
    if (go < 0.08) return []
    const L = Math.hypot(to.x - a.x, to.y - a.y) || 1, nx = -(to.y - a.y) / L, ny = (to.x - a.x) / L
    const cone = (k: number, reach: number) => {
      const side = (s: 1 | -1) => Array.from({ length: N + 1 }, (_, i) => {
        const p = i / N, w = width * k * go * (0.16 + 0.95 * p ** 0.8) * (1 + 0.22 * Math.sin(p * 13 - u * 34 + s * 1.7)) * (p > 0.68 ? Math.sqrt(Math.max(0, 1 - ((p - 0.68) / 0.32) ** 2)) : 1)
        return { x: a.x + (to.x - a.x) * p * go * reach + nx * w * s, y: a.y + (to.y - a.y) * p * go * reach + ny * w * s }
      })
      return `${smooth([...side(1), ...side(-1).reverse()])}Z`
    }
    return [
      { d: cone(1, 1), fill: '#FF6A1A', stroke: '#C93A06', sw: 0.6, o },
      { d: cone(0.62, 0.86), fill: '#FFA51F', o },
      { d: cone(0.3, 0.66), fill: '#FFE66B', o },
    ]
  } }
}

/** 青蛙的長舌頭：從嘴巴彈出去，尖端一坨圓圓的；to 給函式就跟著被捲住的東西縮回來 */
export function tongue(at: number, dur: number, from: Vec | ((where: (id: string) => Vec) => Vec), to: Vec | ((where: (id: string) => Vec) => Vec), width: number, color = '#F0507E'): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const a = typeof from === 'function' ? from(where) : from, b0 = typeof to === 'function' ? to(where) : to
    const go = Math.min(1, (t - at) / 0.1), b = { x: a.x + (b0.x - a.x) * go, y: a.y + (b0.y - a.y) * go }
    const sag = Math.hypot(b.x - a.x, b.y - a.y) * 0.05
    const line = smooth([a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag }, b]), tip = dots([{ ...b, r: width * 0.8 }]), rim = dots([{ ...b, r: width * 0.8 + 0.5 }])
    return [
      { d: line, stroke: '#8E1F45', sw: width + 1 }, { d: rim, fill: '#8E1F45' },
      { d: line, stroke: color, sw: width }, { d: tip, fill: color },
      { d: smooth([{ x: a.x, y: a.y - width * 0.2 }, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag - width * 0.2 }, { x: b.x, y: b.y - width * 0.3 }]), stroke: '#FFB3CC', sw: width * 0.2, o: 0.9 },
    ]
  } }
}

/** 太陽曬下來的一道光：從太陽往下越照越寬，半透明、會一閃一閃（不要用橘色粗線，看起來像一根鉛筆） */
export function sunRay(at: number, dur: number, from: Vec | ((where: (id: string) => Vec) => Vec), to: Vec, width: number, c: { color?: string; hi?: string } = {}): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const a = typeof from === 'function' ? from(where) : from, u = t - at
    const go = Math.min(1, u / 0.16), o = Math.min(1, (at + dur - t) / 0.18) * (0.88 + 0.12 * Math.sin(u * 26))
    const L = Math.hypot(to.x - a.x, to.y - a.y) || 1, nx = -(to.y - a.y) / L, ny = (to.x - a.x) / L
    const b = { x: a.x + (to.x - a.x) * go, y: a.y + (to.y - a.y) * go }
    const cone = (k: number) => {
      const w0 = width * 0.28 * k, w1 = width * 0.5 * k * (0.4 + 0.6 * go)
      const p = (v: Vec, w: number) => `${(v.x + nx * w).toFixed(2)},${(v.y + ny * w).toFixed(2)}`
      return `M${p(a, w0)} L${p(b, w1)} Q${(b.x + (b.x - a.x) / L * w1).toFixed(2)},${(b.y + (b.y - a.y) / L * w1).toFixed(2)} ${p(b, -w1)} L${p(a, -w0)} Z`
    }
    return [
      { d: cone(1), fill: c.color ?? '#FFC52E', o: o * 0.45 },
      { d: cone(0.68), fill: c.color ?? '#FFC52E', o: o * 0.55 },
      { d: cone(0.34), fill: c.hi ?? '#FFF6C2', o: o * 0.85 },
    ]
  } }
}

/**
 * 一圈聲波：以 c 為中心、往 dir（1 右、-1 左）那一側的一整片月牙，中間粗、兩頭尖。
 * 以前用上下兩段 swoosh 拼，中間有一道接縫。
 */
export function arcWave(at: number, dur: number, c: Vec | ((where: (id: string) => Vec) => Vec), dir: 1 | -1, r: number, width: number, color: string): Fx {
  return { at, dur, kind: 'shape', draw: (t, where) => {
    const o = typeof c === 'function' ? c(where) : c, p = (t - at) / dur, R = r * (0.86 + 0.14 * Math.min(1, p / 0.3)), half = (54 * Math.PI) / 180
    const side = (k: 1 | -1) => Array.from({ length: 13 }, (_, j) => {
      const a = -half + (2 * half * j) / 12, q = R + (k * width * (0.18 + 0.82 * Math.sin((Math.PI * j) / 12))) / 2
      return { x: o.x + dir * Math.cos(a) * q, y: o.y + Math.sin(a) * q }
    })
    const d = `${smooth([...side(1), ...side(-1).reverse()])}Z`, fade = Math.max(0, Math.min(1, p / 0.1, (1 - p) / 0.35))
    return [{ d, stroke: '#3A2E5C', sw: 1.2, o: fade * 0.35 }, { d, fill: color, stroke: color, sw: 0.3, o: fade }]
  } }
}

/**
 * 一直冒的熱氣：一整條彎彎的白煙，兩頭尖、慢慢往上扭，跟著 actor 走。每一輪 1 秒，兩輪錯開半拍，所以一直看得到。
 * (dx, dy) 是最下面那一點（相對 actor 頭頂）；r 是大小（整道高約 1.8 × r）；width 是最寬的地方。
 */
export function steam(actor: string, from: number, to: number, dx: number, dy: number, r: number, width: number): Fx[] {
  const out: Fx[] = []
  for (const ph of [0, 1]) for (let s = from + ph * 0.5; s < to - 0.05; s += 1) {
    const at = s, dur = Math.min(1, to - s)
    out.push({ at, dur, kind: 'shape', draw: (t, where) => {
      const a = where(actor) as Parameters<typeof headY>[0] & Vec, x0 = a.x + dx, y0 = headY(a) + dy
      const u = (t - at) / dur, up = r * 0.5 * u
      const pts = Array.from({ length: 13 }, (_, i) => {
        const p = i / 12
        return { x: x0 + 0.3 * r * Math.sin(p * 6.2 + ph * 3.1 - u * 1.6) * (0.35 + p * 0.65), y: y0 - up - 1.8 * r * p }
      })
      const d = swipe(pts, width * 1.15, true), o = Math.max(0, Math.min(1, u / 0.2, (1 - u) / 0.35))
      return [{ d, stroke: '#9DB8CC', sw: 0.8, o: o * 0.35 }, { d, fill: '#FFFFFF', o: o * 0.92 }]
    } })
  }
  return out
}
