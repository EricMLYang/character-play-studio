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

// 拆出來的部件飛向身體的不同位置。心本身就是部首，整顆心一起跳。
export function strokeGroup(char: string, index: number, rad: number[]) {
  if (char === '蟲') return Math.floor(index / 6)
  if (char === '心') return 0
  if (!rad.includes(index)) return -1
  return char === '冰' ? index : 0
}
export const lengthOfAct = (seconds: number) => Math.max(3.7, seconds + .48)

// 每個字有自己的重心。蘋果砸下去後才彈起，冰鎖住腳，茶要讓頭上的芽跟著搖。
export function actingAt(char: string, t: number, tapAge: number) {
  const tapped = tapAge < .78
  const apple = char === '果'
  const p = tapped ? tapAge / .78 : apple ? (t - 1.73) / 1.3 : (t - 1.13) / 1.74
  const pose = bounceAt(p)
  const hit = Math.sin(Math.PI * clamp01((t - 1.94) / .42))
  const kiss = char === '心' ? Math.sin(Math.PI * clamp01((t - 2) / .85)) : 0
  const swing = char === '茶' ? Math.sin(t * 13) * Math.sin(Math.PI * clamp01((t - 1.45) / 1.7)) : 0
  const height = tapped ? pose.height : pose.height * (char === '冰' ? .06 : char === '茶' ? .24 : char === '心' ? .5 : 1)
  const width = pose.width + (apple && !tapped ? .23 * hit : 0)
  const tilt = pose.tilt + 9 * swing - 14 * kiss
  return { ...pose, height, width, tilt, p, kiss, swing }
}
