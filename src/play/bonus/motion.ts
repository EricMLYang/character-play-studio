import type { Shot } from '../../../shared/bonuses.mjs'

// 動作原畫：時間、離地高度、身體寬度、傾角、手臂抬起量。手腳的支點會跟著麵皮移動。
// 落地先壓扁、再回彈，肩膀與頭頂的皺褶比身體晚半拍。
type Frame = [number, number, number, number, number]
const jump: Frame[] = [
  [0, 0, 1, 0, 0], [.12, 0, .99, -4, .05], [.23, 0, 1.08, -8, .2],
  [.32, 0, 1.25, -5, .05], [.39, 16, .84, 2, .65], [.45, 55, .9, 8, 1],
  [.54, 76, 1, 11, 1], [.6, 72, 1.04, 9, .96], [.71, 18, .88, -3, .75],
  [.74, 0, 1.27, -5, .6], [.8, 0, .91, 3, .28], [.88, 3, 1.05, -2, .14],
  [.94, 0, .99, 1, .04], [1, 0, 1, 0, 0],
]
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
export function bounceAt(progress: number) {
  const p = clamp01(progress)
  const j = jump.findIndex(f => f[0] >= p)
  const a = jump[Math.max(0, j - 1)], b = jump[j]
  const k = j ? (p - a[0]) / (b[0] - a[0]) : 0
  const mix = (i: number) => a[i] + (b[i] - a[i]) * k
  return { height: mix(1), width: mix(2), tilt: mix(3), lift: mix(4) }
}


export function strokeGroup(shot: Shot, index: number, rad: number[]) {
  if (shot.groups === 'whole') return 0
  if (shot.groups) return shot.groups.findIndex(g => g.includes(index))
  return rad.includes(index) ? 0 : -1
}

export const lengthOfAct = (seconds: number, duration = 0) => Math.max(3.7, duration, seconds + .48)
export const flight = (t: number, i: number) =>
  clamp01((t - .75 - i * .08) / .7) * (1 - clamp01((t - 2.86 - i * .05) / .5))
export const canTap = (t: number, last: number, end: number) => t - last >= .22 && t < end
export const endAfterTap = (end: number, last: number) => Math.max(end, last + .8)
