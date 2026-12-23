import type { Fx, Vec } from './clip'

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
