import type { Vec } from './clip'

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
