import { clamp01 } from './bonus/motion.ts'

const { PI, sin, abs } = Math
export const eggImpact = (extra: boolean) => extra ? 2.45 : 1.55

// 拍、怕共用蛋，抱、跑共用小恐龍。先蓄力，碰到的那一格才播音效。
export function eggPose(char: string, extra: boolean, t: number) {
  const age = t - eggImpact(extra)
  const beat = (start: number, span: number) => clamp01((age - start) / span)
  const arc = (start: number, span: number) => sin(PI * beat(start, span))
  const pat = char === '拍'
  const fear = char === '怕'
  const hug = char === '抱'
  const run = char === '跑'
  const wind = arc(-.5, .5)
  const leap = extra && pat ? arc(0, 1.56) : extra && fear ? arc(0, 1) : 0
  const flee = run || (fear && !extra) ? beat(-.22, .3) * (1 - beat(1.86, .55)) : 0
  const stride = sin(age * 16) * flee
  const spin = extra && hug ? beat(0, 1.85) : extra && pat ? -beat(0, 1.56) : 0
  const join = hug || run ? beat(-.68, .68) * (extra && hug ? 1 - beat(0, .63) : 1) : 0
  const press = pat ? arc(-.35, .7) + (extra ? 0 : arc(.35, .7)) : 0
  const roll = fear && extra ? beat(0, 1.22) : 0
  const x = 440 + 55 * press - 14 * flee + (fear ? 5 * sin(48 * t) : 0) + stride * 9
  const y = 278 - 139 * leap - 24 * abs(stride) + wind * 12 - (run ? 15 * join : 0)
  // 跑：坐在頭頂正中間；抱：抱在肚子前面。兩個都不能蓋到雷蛙的臉
  const companionX = 647 + (x - 647 + (run ? 10 : 0)) * join - 102 * flee * (fear ? 1 : 0) + 58 * roll
  const companionY = 304 + (y - 304 + (run ? -152 : 66)) * join - 111 * arc(-.68, .68) * (run || hug ? 1 : 0)
    - 94 * sin(PI * roll) - (run ? 0 : 23 * abs(stride)) - (pat ? 23 * arc(0, .42) : 0)
  return { x, y, stride, press, leap, roll, spin, join, companionX, companionY, age,
    sock: run && extra ? beat(-.1, 1.09) : 0, crack: pat && age >= 0,
    tilt: 360 * spin * (hug ? 3 : 1) + press * 13 - 9 * flee - 5 * wind,
  }
}
