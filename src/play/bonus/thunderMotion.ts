import { bounceAt, clamp01 } from './motion.ts'

const { sin, PI } = Math
export const beats = [1.9, 2.18, 2.46, 2.74, 3.02]
const hold = (t: number, start: number, stop: number, ease: number) =>
  clamp01((t - start) / ease) * clamp01((stop - t) / ease)

// 鼓點與腳底共用時間。點擊暫時接管舞步，動作結束後接回當時的音樂。
export function dance(char: string, t: number, tapAge: number, hits: number) {
  const tapping = tapAge < .78
  const roll = tapping && hits % 3 === 0
  const u = clamp01(tapAge / .78)
  const fast = char === '快' && t >= beats[0] && t < beats[4] + .28
  const slow = char === '慢' ? hold(t, 1.46, 3.95, .53) : 0
  const sleepy = char === '晚' ? hold(t, 1.32, 4, .4) : char === '早' ? 1 - clamp01((t - 1.73) / .18) : 0
  const ceiling = char === '天' ? hold(t, 2.29, 3.37, .36) : 0
  const tiny = char === '小' ? hold(t, 1.02, 3.83, .65) : 0
  const p = tapping ? u : fast ? ((t - beats[0]) % .28) / .28 : (t - 1.27) / 1.43
  const pose = bounceAt(p)
  const hit = fast ? sin(PI * p) : 0
  const y = tapping ? pose.height : char === '慢' ? 90 * slow : fast ? 32 * hit :
    char === '快' ? 0 : char === '天' ? 61 * ceiling : char === '晚' ? 0 : pose.height
  const squash = tapping ? pose.width : fast ? 1.16 - hit * .27 : char === '慢' ? 1 - .1 * slow :
    char === '天' ? 1 + .19 * ceiling : 1 + .22 * sleepy + (pose.width - 1) * (1 - sleepy)
  const scale = tapping ? 1 : 1 - .94 * tiny
  return {
    roll, height: y, squash, scale, sleepy: tapping ? 0 : sleepy,
    tilt: (roll ? 360 * clamp01((u - .36) / .36) : 0) + (fast ? 13 * sin(t * 23) : pose.tilt) + 2 * sin(t * 4),
    lift: Math.max(pose.lift, slow, ceiling, hit),
    eyesOnly: tiny > .94 && !tapping,
    impact: tapping ? sin(PI * u) : fast ? 1 - hit : Math.max(0, squash - 1) * 2,
  }
}
