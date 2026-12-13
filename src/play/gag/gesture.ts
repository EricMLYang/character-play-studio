import type { Experiment } from '../../../shared/gags.mjs'

export type Mode = Experiment['mode']
export type Point = { x: number; y: number }
export type Touch = { id: number; start: Point; pos: Point; since: number; distance: number }
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function power(mode: Mode, touch: Touch | undefined, n: number, now: number) {
  if (mode === 'plant') return n / 3
  if (mode === 'tap') return clamp((n - 1) / 5)
  if (!touch) return 0
  switch (mode) {
    case 'hold': return clamp((now - touch.since) / 1800)
    case 'stretch': return clamp((touch.pos.x - touch.start.x) / 445)
    case 'rub': return clamp(touch.distance / 890)
    case 'cloud': return clamp((touch.pos.x - 310) / 465)
  }
}
export const tier = (p: number) => p < 1/3 ? 1 : p < 2/3 ? 2 : 3

// 用舞台座標，手機和 iPad 的門檻一致。失手放到外面不會直接送出答案。
export function release(mode: Mode, touch: Touch, n: number, now: number) {
  const { x, y } = touch.pos
  if (x < -20 || x > 820 || y < -20 || y > 440) return 0
  if (mode === 'plant') return touch.start.x < 310 && x > 337 && y > 158 ? Math.min(n+1,3) : 0
  if (mode === 'cloud' && (x < 306 || touch.start.x > 310)) return 0
  if (mode === 'stretch' && x - touch.start.x < 25) return 0
  if (mode === 'rub' && touch.distance < 35) return 0
  return tier(power(mode, touch, n, now))
}
