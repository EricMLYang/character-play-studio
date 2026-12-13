import { bounceAt, clamp01 } from './bonus/motion.ts'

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
