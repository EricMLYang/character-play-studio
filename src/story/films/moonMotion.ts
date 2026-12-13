import { clamp01 } from '../../play/bonus/motion.ts'

const { sin, PI, abs } = Math
export function moonPose(beat: string, t: number) {
  const [page, char] = beat.split(':')
  const at = (start: number, dur: number) => {
    const k = clamp01((t - start) / dur)
    return k * k * (3 - 2 * k)
  }
  const arc = (start: number, dur: number) => sin(PI * clamp01((t - start) / dur))
  const span = (start: number, end: number, d = .6) => at(start, d) * (1 - at(end - d, d))
  const kitchen = ['moon','plate','toes','chase'].includes(page)
  const last = ['together','gift','listen','inside'].includes(page)
  const flying = page === 'sky' || page === 'fall'
  const cause = char ? span(1.55, 6.65) : 0
  const feet = page === 'toes' ? at(2.19,.45) : page === 'chase' || page === 'bank' || page === 'eyes' ? 1 : page === 'hello' ? 1-at(.8,.66) : 0
  const run = char === '跑' ? span(1.8, 6) : 0
  const leap = char === '跳' ? arc(3.61, 1.16) : 0
  const ice = char === '冰' ? cause : 0
  const sand = char === '沙' ? cause : 0
  const shock = char === '雷' ? span(3.7, 6.6, .2) : 0
  const snow = char === '雪' ? span(2.1, 6.3, .9) : 0
  const cloud = char === '雲' ? at(2.1, 1.3) : page === 'down' ? 1 - at(3, 1.4) : 0
  const up = page === 'rocket' ? at(1.32, 2) : flying ? 1 : page === 'down' ? 1 - at(.3, 3.7) : 0
  const wet = ['spout','bean','rocket','down'].includes(page) || last ? 1 : char === '水' ? at(1.8, 1.4) : 0
  const caught = char === '雲' ? at(3.25, 1.2) : page === 'down' ? 1 : 0
  const hug = page === 'together' ? at(.7, 1.2) * (1 - at(1.9, 1.3)) : 0
  const tilt = page === 'listen' ? span(.5, 4.8, .8) : 0
  const reveal = page === 'hello' ? at(.8, .66) : page === 'eyes' ? span(1, 5.7, .5) * .56 : kitchen || page === 'bank' ? 0 : 1
  const spout = page === 'spout' ? at(1.45, 1.33) : 0
  const fart = page === 'rocket' ? span(1.26, 3.6, .38) : char === '豆' ? arc(4.62, 1.68) : 0
  const chase = run * sin(2.65 * t)
  const glide = ice * sin(3.1 * t)
  const step = page === 'bank' ? 1 - at(.35, 2) : 0
  const approach = page === 'moon' ? 1 - at(.15, 2.3) : 0
  const stride = sin(19*t) * Math.min(1, run + step + approach)
  const jump = page === 'chase' && !run && char === '跳' ? arc(2.12, 1.06) + arc(4.58, 1.2) : 0
  const swallow = page === 'bean' ? at(1.95, 1.4) : page === 'rocket' ? 1 - at(1.26, .6) : 0
  const x = 247 - 345 * approach - 370 * step + 74 * chase + 49 * leap + 112 * glide + 11 * shock * sin(t*51) +
    up * 80 + caught * (page === 'down' ? 59 * up : 59) + tilt * 84 + (page === 'toes' ? 82 * arc(.3, 2.5) : 0)
  const y = 269 - 16 * abs(stride) - 135 * leap - 28 * up + 95 * sand + 20 * glide - (page === 'rocket' ? 99 * arc(1.32, 2) : 0) +
    11 * sin(t*5) * up + 8 * shock * sin(t*46)
  const pan = flying ? 1 - caught : 0
  let tx = kitchen ? 549 + 98 * chase : 512
  let ty = kitchen ? 198 - 26 * feet - jump * 87 - 14 * abs(stride) : 298 - 33 * feet
  if (page === 'bank') tx -= 650 * (1 - at(0, 1.64))
  if (page === 'bed') {
    const swim = wet * (1-at(6.4, 1.2))
    tx += 81 * glide + 96 * swim * sin(t*3)
    ty -= 26 * wet + 13 * sin(t*8)*swim
  }
  if (page === 'spout') { ty -= 26 + 417 * spout; tx += 42 * sin(t*3) * spout }
  if (page === 'bean' || page === 'rocket') ty = -170 + 297 * up
  if (flying) {
    tx = 533 + 53 * sin(t*2) * pan - 56 * caught
    ty = 138 + (page === 'fall' ? 124 * arc(.05, 5.6) : 43 * sin(t*3) * pan) + 108 * caught
  }
  if (page === 'down') { tx = 512 - 35 * up; ty = 298 - 52 * up }
  if (last) { tx = 512 + 80 * hug - (page === 'together' ? 135 * arc(2.1, 2.25) : 0); ty -= 54 * hug }
  const mother = page === 'home' ? at(.35, 1.28) : page === 'rocket' ? 1-up : ['bed','spout','bean'].includes(page) || last ? 1 : page === 'down' ? 1-up : 0
  const lift = Math.max(leap, shock, cloud, fart, page === 'home' ? arc(1, 3) : 0, page === 'together' ? arc(2, 2.5) :
    page === 'plate' ? arc(.75, 2.25) : page === 'hello' ? arc(1.15, 2.24) :
    page === 'spout' ? span(1.75,5.6) : page === 'fall' ? .72+.27*sin(t*7) :
    page === 'gift' ? span(1.62, 4.57) : page === 'inside' ? arc(2,4.2) : 0)
  const present = page === 'gift' ? at(.68, 1.67) : page === 'listen' || page === 'inside' ? 1 : 0
  return { page, char, feet, kitchen, last, x, y, tx, ty, reveal, mother, up, wet, caught, present, hug, cloud, stride, lift, leap,
    shock, snow, run, ice, sand, fart, spout, swallow, tilt, glide, jump, chase, at, span, arc }
}
