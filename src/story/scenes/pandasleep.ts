import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 熊貓睡不了：熊貓（hero:sleepanda）的第二本。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 第一頁是大白天（藍天草地），第二頁起都是晚上：深藍的天（scenery night 自己畫星星），
// 月亮用 props-31 的月公公 moon-sleep（戴睡帽睡覺、冒鼻涕泡；劇本有月亮時引擎就不另外畫）。不用 lights 壓暗。
//
// 站位（接戲靠這幾個數字）：
// W1（night 結尾，等「＿叫熊貓快睡」，蛙、媽、爸演完都回到這裡）：熊貓趴在枕頭上瞪大眼睛（B 表 flat、不翻面）在 (PX, G)，
//   枕頭 pil、月公公 moon 在固定的位置；幫手都不在場。
// W2（tired 結尾，等「熊貓抱＿睡」，雲、魚演完回到這裡）：W1 再加上右邊一排想睡的幫手——
//   好累的青蛙（frog-tired）在 FX2、坐在地上的媽媽（mom-tired）在 MX2、站著的爸爸（dad）在 DX2。
// E5（hug:竹 結尾＝end 開頭）：熊貓仰躺打呼（sleep）在 (SX, G)，竹子橫躺在他肚子上；幫手換成鬆一口氣的樣子。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 大白天：藍天、綠草地 */
const DAY = { top: '#5AA6E6', bottom: '#D4EEFB', floor: '#8CC860', scenery: 'hills' as const }
/** 晚上：深藍的天、藍綠色的地（綠色的青蛙站在上面才分得出來） */
const NIGHT = { top: '#141C55', bottom: '#4A55A8', floor: '#3A4F78', scenery: 'night' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)

// —— 熊貓：size 48（站姿高約 42）
const S = 48
const H = (pose: string) => `hero:sleepanda/${pose}`
const G = gy(S)
/** W1／W2 趴在枕頭上的位置 */
const PX = 80
/** 仰躺打呼的位置（nap 結尾、night 開頭） */
const SX = 80
/** 抱著竹子仰躺打呼的位置（E5）：頭剛好在枕頭上 */
const SX2 = 76

// —— 枕頭（props-34 pillow）：墊在 flat／sleep 的頭底下（兩張圖的頭都在左邊）
const PIL_S = 30
const PIL: Vec = { x: 64, y: gy(PIL_S) }
// —— 月公公
const MOON: Vec = { x: 44, y: 38 }
const MOON_S = 18

// —— 幫手
const FS = 40
/** 青蛙各張圖的比例（frog-wink 撐滿寬、props-52 的四張畫得比較大，同樣的 size 要縮回來才一樣大） */
const FK: Record<string, number> = { 'frog-wink': 0.79, 'frog-tired': 0.85, 'frog-sleep': 0.85, 'frog-freeze': 0.85, 'frog-spin': 0.85 }
const FY = gy(FS)
const MS = 44
const MY = gy(MS)
const DS = 46
const DY = gy(DS)
/** W2：一排想睡的幫手 */
const FX2 = 101
const MX2 = 116
const DX2 = 130

// —— 鏡頭：zoom 的 to 是不動的定點（畫面 = 定點 + 倍率 ×（舞台 − 定點））
type Frame = { z: number; to: Vec }
/** z 倍、畫面左上角在 (left, top) 的鏡頭（照引擎會夾成的樣子先夾好） */
const view = (z: number, left: number, top: number): Frame => {
  const k = 1 - 1 / z
  const l = Math.min(Math.max(left, (-20 + 80 / z) * k), (180 - 80 / z) * k)
  const t = Math.min(Math.max(top, (-20 + 45 / z) * k), (90 - 45 / z) * k)
  return { z, to: { x: r1(l / k), y: r1(t / k) } }
}
/** 以 (cx, cy) 為中心的 z 倍鏡頭 */
const viewC = (z: number, cx: number, cy: number) => view(z, cx - 80 / z, cy - 45 / z)
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: f.to })
const start = (f: Frame) => frame(-0.3, 0, f)
/** W1：熊貓趴在中間偏左，右邊空出來給幫手，月公公在他頭上（左上） */
const FW1 = view(1.65, 30, 27)
/** W2：熊貓在左邊、幫手一排在右邊 */
const FW2 = view(1.27, 16, 19)

/** 一段戲的動作、效果、鏡頭、聲音 */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx.map((f) => ({ ...f, at: r2(f.at) }))); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Sfx) { this.cues.push({ at: r2(at), sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues) }
  }
}
const mv = (at: number, actor: string, d: Move['do'], more: Partial<Move> = {}): Move => ({ at: r2(at), actor, do: d, ...more } as Move)
const to = (at: number, actor: string, dur: number, p: Vec, more: Partial<Move> = {}): Move => mv(at, actor, 'moveTo', { dur: r2(dur), to: { x: r1(p.x), y: r1(p.y) }, ...more })
const at0 = (at: number, actor: string, p: Vec): Move => to(at, actor, 0.01, p)
const pose = (at: number, p: string, more: Partial<Move> = {}): Move => mv(at, 'pd', 'swap', { emoji: H(p), ...more })

/** 換姿勢會順便換大小的青蛙：記著現在是哪一張，換到不同比例的那張就同一刻 scaleTo 補回來 */
const frogPoser = (first: string) => {
  let cur = FK[first] ?? 1
  return (at: number, p: string): Move[] => {
    const k = FK[p] ?? 1
    const out: Move[] = [mv(at, 'frog', 'swap', { emoji: `prop:${p}` })]
    if (Math.abs(k - cur) > 1e-6) out.push(mv(at, 'frog', 'scaleTo', { amount: +(k / cur).toFixed(4), dur: 0.01 }))
    cur = k
    return out
  }
}

/** 打呼的 zzz 一段接一段 */
const snore = (b: Bag, id: string, t0: number, t1: number, more: Partial<Fx> = {}, gap = 1.4) => {
  for (let t = t0; t < t1 - 0.4; t = r2(t + gap)) b.f({ at: t, kind: 'zzz', actor: id, dur: Math.min(1.6, r2(t1 - t)), ...more } as Fx)
  return b
}
/** 睡著的呼吸：吸（拉長）、吐 */
const breathe = (b: Bag, id: string, ts: number[], k = 0.07) => {
  for (const t of ts) b.m(mv(t, id, 'squash', { amount: -k, dur: 0.4 }))
  return b
}

// —— 鼻涕泡泡（doze 圖自帶的泡泡上再疊一顆染淡的 🔵）：不翻面時中心在 x − 0.255 × S
const BUB: Vec = { x: -0.255 * S, y: 0.055 * S }
const BUB_DX = 5
const bubAt = (p: Vec, g: number): Vec => ({ x: r1(p.x + BUB.x - BUB_DX * (g - 1)), y: r1(p.y + BUB.y) })
/** sleep 圖的鼻子（u 0.42、v 0.52）：仰躺時泡泡從這裡往上吹 */
const noseOf = (x: number): Vec => ({ x: r1(x + (0.42 - 0.5) * S), y: r1(G + 0.02 * S) })

/** munch 圖兩個拳頭的中間（u 0.41、v 0.655）：抱著的東西放這裡 */
const holdAt = (x: number): Vec => ({ x: r1(x - 0.09 * S), y: r1(G + 0.155 * S - 4) })
/** 捧著碗：比拳頭低一點，碗才不會擋住臉 */
const bowlAt = (x: number): Vec => ({ x: r1(x - 0.12 * S), y: r1(G + 0.2 * S) })
/** munch 圖的嘴（u 0.37、v 0.44） */
const mouthAt = (x: number): Vec => ({ x: r1(x - 0.13 * S), y: r1(G - 0.06 * S) })

// —— 竹子（props-31 bamboo，細高）
const BS = 44
const BAM: Vec = { x: 28, y: gy(BS) }
const HOLD_K = 0.8
/** 抱著竹子仰躺時，竹子斜斜地躺在他的肚子上 */
const BAM_BELLY: Vec = { x: r1(SX2 + 0.2 * S), y: r1(G - 0.02 * S) }
const BAM_LIE = -60

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    { id: 'moon', emoji: 'prop:moon-sleep', ...MOON, size: MOON_S, float: true },
    { id: 'pil', emoji: 'prop:pillow', ...PIL, size: PIL_S },
    { id: 'dad', emoji: 'hero:eric/idle', x: 190, y: DY, size: DS, hidden: true },
    { id: 'mom', emoji: 'hero:three/idle', x: 190, y: MY, size: MS, hidden: true },
    { id: 'frog', emoji: 'prop:frog', x: 190, y: FY, size: FS, hidden: true },
    { id: 'pd', emoji: H('flat'), x: PX, y: G, size: S },
    { id: 'cloud', emoji: 'prop:cloud-happy', x: 40, y: 30, size: 30, hidden: true, float: true },
    { id: 'bam', emoji: 'prop:bamboo', ...BAM, size: BS, hidden: true },
    { id: 'fish', emoji: 'prop:fish', x: 30, y: 66, size: 26, hidden: true, float: true },
    { id: 'rice', emoji: 'prop:rice', x: 70, y: 60, size: 15, hidden: true, pivot: 'center' },
    { id: 'book', emoji: 'prop:picture-book', x: 120, y: 60, size: 17, hidden: true, float: true },
    { id: 'sw1', emoji: 'prop:shout-wave', x: 100, y: 50, size: 8, hidden: true, float: true, flip: true },
    { id: 'sw2', emoji: 'prop:shout-wave', x: 100, y: 50, size: 8, hidden: true, float: true, flip: true },
    { id: 'wave', emoji: 'prop:shout-wave', x: 100, y: 50, size: 12, hidden: true, float: true, flip: true },
    { id: 'wave2', emoji: 'prop:shout-wave', x: 100, y: 50, size: 12, hidden: true, float: true, flip: true },
    { id: 'scent', emoji: 'prop:scent', x: 40, y: 40, size: 14, hidden: true, float: true },
    { id: 'kiss', emoji: 'prop:kiss-mark', x: 70, y: 50, size: 5.5, hidden: true, float: true },
    { id: 'bub', emoji: '🔵', x: 0, y: 0, size: 6, hidden: true, float: true, tint: 'saturate(.55) brightness(1.75) opacity(.6)' },
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** W1：趴在枕頭上瞪大眼睛 */
const W1 = (o: Over = {}) => CAST(o)
/** W2：W1 再加右邊一排想睡的幫手 */
const W2 = (o: Over = {}) => {
  const base: Over = {
    frog: { emoji: 'prop:frog-tired', x: FX2, y: gy(FS * 0.85), size: r2(FS * 0.85), hidden: false },
    mom: { emoji: 'hero:three/tired', x: MX2, y: MY, hidden: false },
    dad: { emoji: 'hero:eric/idle', x: DX2, y: DY, hidden: false },
  }
  for (const [id, v] of Object.entries(o)) base[id] = { ...base[id], ...v }
  return CAST(base)
}

const scenes: Scenes = {
  // 熊貓好愛睡，吃飯也能睡！——大白天，他走著走著就站著睡著，鼻涕泡泡越吹越大，啵！嚇醒；
  // 坐下來吃一碗飯，扒一口、再扒一口，頭一點一點，往後一倒就睡了，碗翻過來蓋在肚子上，一呼一吸碗跟著跳，最後被呼得滾走
  nap: (() => {
    const b = new Bag()
    const X0 = 108
    const XD = 90
    b.m(to(0.05, 'pd', 0.6, { x: XD, y: G }, { ease: 'out' }))
    b.s(0.05, 'tap')
    // 站著睡著：頭一點一點，泡泡越吹越大
    const D = 0.7
    const p: Vec = { x: XD, y: G }
    b.m(pose(D, 'doze'), at0(D, 'bub', bubAt(p, 1)), mv(r2(D + 0.02), 'bub', 'pop', { dur: 0.15 }))
    let g = 1
    for (let i = 0; i < 3; i++) {
      const t = r2(D + 0.08 + i * 0.27)
      b.m(mv(t, 'pd', 'tilt', { amount: 8 + 3 * i, dur: 0.25 }))
      g *= 1.35
      b.m(mv(r2(t + 0.04), 'bub', 'scaleTo', { amount: 1.35, dur: 0.18, ease: 'out' }), to(r2(t + 0.04), 'bub', 0.18, bubAt(p, g), { ease: 'out' }))
    }
    b.f({ at: r2(D + 0.1), kind: 'zzz', actor: 'pd', dx: 4, dur: 0.8 })
    // 啵！嚇醒
    const POP = 1.55
    b.m(mv(POP, 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: POP, kind: 'burst', ...bubAt(p, g), emoji: '💦', n: 6, dur: 0.4, scale: 0.9 })
    b.s(POP, 'bubble')
    b.m(pose(POP, 'surprised'), mv(POP, 'pd', 'hop', { amount: 4, dur: 0.22 }))
    b.f({ at: r2(POP + 0.02), kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.35 })
    // 坐下來吃飯：扒一口、再扒一口
    const EAT = 1.85
    const XE = 88
    const hold = bowlAt(XE)
    const mouth = mouthAt(XE)
    b.m(pose(EAT, 'munch'), at0(EAT, 'pd', { x: XE, y: G }), at0(EAT, 'rice', hold), mv(r2(EAT + 0.02), 'rice', 'pop', { dur: 0.15 }))
    b.f({ at: EAT, kind: 'burst', ...hold, emoji: '✨', n: 4, dur: 0.35, scale: 0.6 })
    b.s(EAT, 'plop')
    for (const t of [2.05, 2.35]) {
      b.m(to(t, 'rice', 0.08, { x: mouth.x + 2, y: mouth.y + 5 }), to(r2(t + 0.14), 'rice', 0.1, hold))
      b.m(mv(r2(t + 0.06), 'pd', 'squash', { amount: 0.12, dur: 0.14 }))
      b.f({ at: r2(t + 0.06), kind: 'burst', ...mouth, emoji: 'prop:rice-grain', n: 4, dur: 0.3, scale: 0.5 })
      b.s(r2(t + 0.06), 'tap')
    }
    // 頭一點……往後一倒就睡了，碗飛起來翻過來蓋在肚子上
    b.m(mv(2.6, 'pd', 'tilt', { amount: 12, dur: 0.3 }))
    const FALL = 2.85
    const BELLY: Vec = { x: r1(SX + 0.24 * S), y: r1(G + 0.1 * S) }
    b.m(pose(FALL, 'sleep'), at0(FALL, 'pd', { x: SX, y: G }), mv(FALL, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.m(to(FALL, 'rice', 0.4, BELLY, { arc: 14, ease: 'linear' }), mv(FALL, 'rice', 'rotateTo', { amount: 180, dur: 0.4 }))
    b.f({ at: FALL, kind: 'burst', ...mouth, emoji: 'prop:rice-grain', n: 6, dur: 0.45, scale: 0.6 }, { at: FALL, kind: 'puff', x: SX, y: 76, dur: 0.45 })
    b.s(FALL, 'plop').s(r2(FALL + 0.4), 'tap')
    // 一呼一吸，碗跟著跳
    const BR = [3.45, 4.0, 4.55]
    breathe(b, 'pd', BR, 0.08)
    for (const t of BR) b.m(mv(r2(t + 0.05), 'rice', 'hop', { amount: 2.5, dur: 0.25 }))
    snore(b, 'pd', 3.3, 5.4, { dx: 6, dy: -2 }, 1.1)
    // 最後一個大呼：碗被呼得滾走
    const OFF = 4.95
    b.m(mv(OFF, 'pd', 'squash', { amount: -0.12, dur: 0.3 }))
    b.m(to(OFF, 'rice', 0.5, { x: 150, y: 70 }, { arc: 10, ease: 'linear' }), mv(OFF, 'rice', 'rotateTo', { amount: 540, dur: 0.5 }), mv(r2(OFF + 0.5), 'rice', 'vanish', { dur: 0.01 }))
    b.s(OFF, 'whoosh')
    b.c(frame(1.7, 0.5, viewC(1.55, 86, 52)), frame(2.85, 0.5, viewC(1.45, 88, 52)))
    b.say(0.3, '熊貓好愛睡，吃飯也能睡！')
    return scene({
      duration: 5.5, bg: DAY,
      actors: CAST({ moon: { hidden: true }, pil: { hidden: true }, pd: { emoji: H('walk'), x: X0, y: G } }),
      ...b.out(), camera: [start(viewC(1.45, 90, 52)), ...b.out().camera],
    })
  })(),

  // 晚上了，熊貓想睡，可是睡不了！——天黑了，月公公戴著睡帽在天上打呼；他還仰躺著，枕頭啵一聲墊到頭底下，他蹭一蹭、閉緊眼睛……
  // 眼睛啵一聲張開！翻過來、翻過去、再翻過來，坐起來揉眼睛，又趴回枕頭上瞪大眼睛（W1）
  night: (() => {
    const b = new Bag()
    // 天黑了：月公公啵一聲出來
    b.m(mv(0.1, 'moon', 'pop', { dur: 0.3 }))
    b.f({ at: 0.12, kind: 'burst', ...MOON, emoji: '✨', n: 6, dur: 0.5, scale: 0.9 })
    b.s(0.1, 'blip')
    b.m(mv(0.15, 'pil', 'pop', { dur: 0.2 }), mv(0.3, 'pd', 'squash', { amount: 0.1, dur: 0.25 }))
    b.f({ at: 0.15, kind: 'burst', x: PIL.x, y: 62, emoji: '✨', n: 4, dur: 0.4, scale: 0.6 })
    b.s(0.15, 'poof')
    // 月公公打呼
    breathe(b, 'moon', [0.4, 1.3, 2.2, 3.1, 4.0, 4.9], 0.06)
    // 他閉緊眼睛想睡
    breathe(b, 'pd', [0.7], 0.06)
    snore(b, 'pd', 0.5, 1.9, { dx: 6, dy: -2, scale: 0.8 })
    b.f({ at: 0.9, kind: 'zzz', actor: 'moon', dx: 6, dur: 1.4, scale: 0.8 })
    // 蹭一蹭枕頭、閉緊眼睛
    b.m(mv(1.1, 'pd', 'tilt', { amount: -8, dur: 0.35 }), mv(1.5, 'pd', 'tilt', { amount: 8, dur: 0.35 }))
    b.m(mv(1.9, 'pd', 'squash', { amount: 0.14, dur: 0.3 }))
    // 眼睛啵一聲張開
    const OPEN = 2.3
    b.m(pose(OPEN, 'flat'), mv(OPEN, 'pd', 'hop', { amount: 4, dur: 0.22 }))
    b.f({ at: r2(OPEN + 0.02), kind: 'pop', actor: 'pd', emoji: '❗', dx: -10, dur: 0.4 })
    b.s(OPEN, 'blip')
    // 翻過來、翻過去
    // 每翻一次身就左右翻面一次（頭換到另一邊）
    const flips: [number, string][] = [[2.8, 'sleep'], [3.15, 'flat'], [3.5, 'sleep'], [3.85, 'flat']]
    for (const [t, p] of flips) {
      b.m(pose(t, p), mv(t, 'pd', 'hop', { amount: 3, dur: 0.2 }))
      b.f({ at: r2(t + 0.18), kind: 'puff', x: PX, y: 76, dur: 0.35, scale: 0.7 })
      b.s(t, 'slide')
    }
    b.m(mv(2.8, 'pd', 'flip'), mv(3.5, 'pd', 'flip'))
    // 坐起來揉眼睛，又趴回去
    const SIT = 4.2
    b.m(pose(SIT, 'wake'), mv(SIT, 'pd', 'hop', { amount: 2, dur: 0.2 }))
    b.s(SIT, 'tap')
    const DOWN = 4.75
    b.m(pose(DOWN, 'flat'), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 })
    b.s(DOWN, 'plop')
    b.c(frame(0.6, 1.4, FW1), { at: OPEN, dur: 0.35, do: 'punch', amount: 0.08, to: { x: 66, y: 66 } })
    b.say(0.3, '晚上了，熊貓想睡，可是睡不了！')
    return scene({
      duration: 5.4, bg: NIGHT,
      actors: CAST({ moon: { hidden: true }, pil: { hidden: true }, pd: { emoji: H('sleep'), x: SX, y: G } }),
      ...b.out(), camera: [start(viewC(1.2, 84, 50)), ...b.out().camera],
    })
  })(),

  // 是蛙！蛙一唱，月公公也起來了！——青蛙從右邊跳進來，眨眼「交給我」，小小聲唱歌哄他：熊貓翻過來閉上眼睛（快睡了）；
  // 青蛙越唱越起勁，吸一大口氣，呱——一道一道大聲波飛出去：熊貓嚇得跳起來，連天上的月公公都嚇醒了；
  // 青蛙看到月公公瞪著他，僵住、冒汗，跳走了；月公公馬上又睡了，熊貓還是瞪大眼睛趴回去（W1）
  'help:蛙': (() => {
    const b = new Bag()
    const FX1 = 118
    const fp = frogPoser('frog')
    // 跳進來
    b.m(mv(0, 'frog', 'swap', { emoji: 'prop:frog-jump' }), at0(0.02, 'frog', { x: 172, y: 40 }), mv(0.04, 'frog', 'pop', { dur: 0.05 }))
    b.m(to(0.06, 'frog', 0.42, { x: FX1, y: FY }, { arc: 10, ease: 'linear' }))
    b.s(0.06, 'boing')
    const LAND = 0.5
    b.m(fp(LAND, 'frog'), mv(LAND, 'frog', 'squash', { amount: 0.2, dur: 0.18 }))
    b.f({ at: LAND, kind: 'puff', x: FX1, y: 76, dur: 0.4 })
    // 眨眼：交給我
    b.m(fp(0.75, 'frog-wink'), mv(0.75, 'frog', 'hop', { amount: 2.5, dur: 0.2 }))
    b.s(0.75, 'blip')
    // 小小聲唱：熊貓翻過來閉上眼睛
    const SING = 1.05
    b.m(fp(SING, 'frog'), mv(SING, 'frog', 'tilt', { amount: 8, dur: 0.3 }), mv(1.35, 'frog', 'tilt', { amount: -8, dur: 0.3 }))
    // 小小的聲波，慢慢飄到他的頭上
    for (const [id, t] of [['sw1', SING], ['sw2', 1.4]] as const) {
      b.m(at0(t, id, { x: 104, y: 58 }), mv(r2(t + 0.01), id, 'pop', { dur: 0.1 }))
      b.m(to(r2(t + 0.02), id, 0.6, { x: 80, y: 54 }, { ease: 'linear' }), mv(r2(t + 0.6), id, 'vanish', { dur: 0.1 }))
    }
    b.m(pose(1.15, 'sleep'), mv(1.15, 'pd', 'squash', { amount: 0.1, dur: 0.2 }))
    b.f({ at: 1.3, kind: 'zzz', actor: 'pd', dx: 6, dy: -2, dur: 0.8, scale: 0.7 })
    // 吸一大口氣
    const INH = 1.65
    b.m(mv(INH, 'frog', 'squash', { amount: -0.22, dur: 0.35 }), mv(INH, 'frog', 'scaleTo', { amount: 1.25, dur: 0.3, ease: 'out' }))
    b.s(INH, 'deflate')
    // 呱——！聲波一道一道往左飛
    const BELT = 2.0
    b.m(mv(BELT, 'frog', 'squash', { amount: 0.18, dur: 0.2 }), mv(2.3, 'frog', 'squash', { amount: 0.15, dur: 0.2 }), mv(2.6, 'frog', 'squash', { amount: 0.15, dur: 0.2 }))
    for (const [id, t] of [['wave', BELT], ['wave2', 2.3]] as const) {
      b.m(at0(t, id, { x: 102, y: 58 }), mv(r2(t + 0.01), id, 'pop', { dur: 0.08 }))
      b.m(to(r2(t + 0.02), id, 0.5, { x: MOON.x + 10, y: MOON.y + 4 }, { ease: 'out' }), mv(r2(t + 0.02), id, 'scaleTo', { amount: 1.5, dur: 0.5, ease: 'out' }), mv(r2(t + 0.52), id, 'vanish', { dur: 0.08 }))
    }
    b.f({ at: BELT, kind: 'burst', actor: 'frog', emoji: '✨', n: 6, dur: 0.6, scale: 1.1 })
    b.s(BELT, 'achoo').s(2.3, 'boing')
    b.c({ at: BELT, dur: 0.5, do: 'shake', amount: 1.1 })
    // 熊貓嚇得跳起來
    b.m(pose(2.05, 'surprised'), mv(2.05, 'pd', 'hop', { amount: 12, dur: 0.5 }))
    b.f({ at: 2.07, kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.4 })
    // 月公公也嚇醒了
    const MOON_UP = 2.3
    b.m(mv(MOON_UP, 'moon', 'swap', { emoji: 'prop:moon-shock' }), mv(MOON_UP, 'moon', 'hop', { amount: 5, dur: 0.25 }))
    b.f({ at: r2(MOON_UP + 0.05), kind: 'sweat', actor: 'moon', dur: 0.8 }, { at: 2.75, kind: 'pop', actor: 'moon', emoji: '💢', dur: 0.6 })
    b.m(mv(2.75, 'moon', 'shake', { amount: 1.2, dur: 0.4 }))
    b.s(MOON_UP, 'blip')
    // 熊貓指著月公公
    b.m(pose(2.7, 'point'), mv(2.7, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    // 青蛙看到月公公瞪著他：僵住、冒汗，跳走
    const FREEZE = 3.0
    b.m(mv(r2(FREEZE - 0.02), 'frog', 'scaleTo', { amount: 0.8, dur: 0.01 }), fp(FREEZE, 'frog-freeze'), mv(FREEZE, 'frog', 'hop', { amount: 5, dur: 0.25 }))
    b.f({ at: r2(FREEZE + 0.05), kind: 'sweat', actor: 'frog', dur: 0.5 })
    b.s(FREEZE, 'blip')
    const AWAY = 3.4
    b.m(fp(AWAY, 'frog-jump'), mv(AWAY, 'frog', 'flip'), to(AWAY, 'frog', 0.45, { x: 176, y: 40 }, { arc: 10, ease: 'in' }), mv(r2(AWAY + 0.47), 'frog', 'vanish', { dur: 0.01 }))
    b.s(AWAY, 'boing')
    // 月公公馬上又睡了；熊貓叉腰，趴回去瞪大眼睛
    b.m(mv(3.6, 'moon', 'swap', { emoji: 'prop:moon-sleep' }), mv(3.6, 'moon', 'squash', { amount: 0.12, dur: 0.25 }))
    breathe(b, 'moon', [4.0, 4.6], 0.06)
    b.m(pose(3.65, 'angry'), mv(3.65, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    const DOWN = 4.2
    b.m(pose(DOWN, 'flat'), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 })
    b.s(DOWN, 'plop')
    b.c(frame(1.9, 0.3, view(1.4, 28, 18)), frame(3.75, 0.5, FW1))
    b.say(0.3, '是蛙！蛙一唱，月公公也起來了！')
    return scene({ duration: 4.9, bg: NIGHT, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是媽媽！媽媽拍一拍，熊貓飛起來了！——媽媽走進來，抱抱心心；蹲下來拍拍他的肚子：熊貓翻過來閉上眼睛（快睡了）；
  // 媽媽拍得越來越用力，一下、兩下熊貓跟著彈起來，第三下——碰！熊貓被拍飛上天，翻一圈掉回枕頭上，頭暈；媽媽摀嘴、抱歉，輕輕走掉（W1）
  'help:媽': (() => {
    const b = new Bag()
    // 走進來，抱抱心心
    b.m(at0(0.02, 'mom', { x: 172, y: MY }), mv(0.04, 'mom', 'pop', { dur: 0.05 }), to(0.06, 'mom', 0.55, { x: 120, y: MY }, { ease: 'out' }))
    b.m(mv(0.65, 'mom', 'swap', { emoji: 'hero:three/hug' }), mv(0.65, 'mom', 'hop', { amount: 2, dur: 0.2 }))
    b.s(0.65, 'blip')
    // 蹲下來
    b.m(mv(0.95, 'mom', 'swap', { emoji: 'hero:three/idle' }), to(0.95, 'mom', 0.25, { x: 106, y: MY }))
    b.m(mv(1.2, 'mom', 'swap', { emoji: 'hero:three/reach' }))
    b.m(pose(1.0, 'sleep'), mv(1.0, 'pd', 'squash', { amount: 0.1, dur: 0.2 }))
    b.f({ at: 1.15, kind: 'zzz', actor: 'pd', dx: 6, dy: -2, dur: 0.9, scale: 0.7 })
    // 拍一拍，一下比一下用力
    const BELLY: Vec = { x: r1(PX + 0.18 * S), y: r1(G - 0.05 * S) }
    const pats: [number, number, number][] = [[1.4, 0.1, 0], [1.75, 0.15, 5], [2.1, 0.2, 10]]
    for (const [t, sq, hop] of pats) {
      b.m(mv(r2(t - 0.12), 'mom', 'hop', { amount: hop / 3 + 1, dur: 0.12 }), mv(t, 'mom', 'squash', { amount: sq, dur: 0.15 }))
      b.m(mv(t, 'pd', 'squash', { amount: 0.08 + hop / 60, dur: 0.15 }))
      if (hop) b.m(mv(r2(t + 0.02), 'pd', 'hop', { amount: hop, dur: 0.25 }))
      b.f({ at: t, kind: 'burst', ...BELLY, emoji: '✨', n: 3, dur: 0.3, scale: 0.4 + hop / 15 })
      b.s(t, 'tap')
    }
    // 第三下：舉高高——碰！
    const SLAM = 2.55
    b.m(mv(2.3, 'mom', 'hop', { amount: 4, dur: 0.25 }), mv(2.3, 'mom', 'squash', { amount: -0.15, dur: 0.2 }), mv(SLAM, 'mom', 'squash', { amount: 0.25, dur: 0.2 }))
    b.f({ at: SLAM, kind: 'burst', ...BELLY, emoji: '💥', n: 1, dur: 0.3, scale: 1 })
    b.s(SLAM, 'bonk')
    b.c({ at: SLAM, dur: 0.3, do: 'shake', amount: 1 })
    // 熊貓飛上天，翻一圈掉回來
    const APEX: Vec = { x: 78, y: 28 }
    const LAND = 3.45
    b.m(pose(SLAM, 'topple'), to(SLAM, 'pd', 0.45, APEX, { ease: 'out' }), mv(SLAM, 'pd', 'rotateTo', { amount: 360, dur: 0.9, pivot: 'center' }))
    b.m(to(3.0, 'pd', r2(LAND - 3.0), { x: PX, y: G }, { ease: 'in' }))
    b.s(r2(SLAM + 0.05), 'whoosh')
    b.m(pose(LAND, 'flat'), mv(LAND, 'pd', 'squash', { amount: 0.25, dur: 0.22 }))
    b.f({ at: LAND, kind: 'puff', x: PX, y: 76, dur: 0.45, scale: 1.1 }, { at: r2(LAND + 0.05), kind: 'dizzy', actor: 'pd', dur: 1.3 })
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.25, do: 'shake', amount: 0.8 })
    // 媽媽摀嘴、抱歉，輕輕走掉
    b.m(mv(2.85, 'mom', 'swap', { emoji: 'hero:three/surprised' }), mv(2.85, 'mom', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 2.9, kind: 'sweat', actor: 'mom', dur: 0.6 })
    b.m(mv(3.6, 'mom', 'swap', { emoji: 'hero:three/bow' }), mv(3.6, 'mom', 'hop', { amount: 2, dur: 0.2 }))
    b.m(mv(4.05, 'mom', 'swap', { emoji: 'hero:three/idle' }), to(4.05, 'mom', 0.6, { x: 172, y: MY }, { ease: 'in' }), mv(4.67, 'mom', 'vanish', { dur: 0.01 }))
    b.c(frame(2.4, 0.3, view(1.15, 14, 6)), frame(3.5, 0.4, FW1))
    b.say(0.3, '是媽媽！媽媽拍一拍，熊貓飛起來了！')
    return scene({ duration: 5.2, bg: NIGHT, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是爸爸！熊貓沒睡，爸爸睡了！——爸爸拿著繪本走進來，蹲下來唸給他聽：熊貓爬起來，手放耳邊聽得好開心（沒睡）；
  // 爸爸的頭一點一點，伸一個大懶腰打哈欠，咚一聲倒在地上睡著了，書蓋在臉上；他一打呼，書就跳一下；
  // 最後一個大呼把書呼上天，爸爸嚇醒，接住書，不好意思地走掉；熊貓趴回去瞪大眼睛（W1）
  'help:爸': (() => {
    const b = new Bag()
    const DX1 = 132
    const LX = 74
    // 走進來，蹲下來翻開書
    b.m(at0(0.02, 'dad', { x: 174, y: DY }), mv(0.04, 'dad', 'pop', { dur: 0.05 }), to(0.06, 'dad', 0.55, { x: DX1, y: DY }, { ease: 'out' }))
    const HANDS: Vec = { x: r1(DX1 - 0.25 * DS), y: r1(DY + 0.0 * DS) }
    b.m(mv(0.65, 'dad', 'swap', { emoji: 'hero:eric/reach' }), at0(0.65, 'book', HANDS), mv(0.67, 'book', 'pop', { dur: 0.15 }))
    b.f({ at: 0.67, kind: 'burst', ...HANDS, emoji: '✨', n: 4, dur: 0.35, scale: 0.6 })
    b.s(0.65, 'poof')
    // 唸書：書晃一晃
    b.m(mv(0.95, 'book', 'tilt', { amount: 8, dur: 0.3 }), mv(1.3, 'book', 'tilt', { amount: -8, dur: 0.3 }))
    // 熊貓爬起來聽，好開心
    b.m(pose(1.0, 'listen'), mv(1.0, 'pd', 'flip'), at0(1.0, 'pd', { x: LX, y: G }), mv(1.0, 'pd', 'hop', { amount: 3, dur: 0.2 }))
    b.m(mv(1.55, 'pd', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 1.55, kind: 'burst', actor: 'pd', emoji: '✨', n: 4, dy: -4, dur: 0.4, scale: 0.6 })
    b.s(1.0, 'tap')
    // 爸爸的頭一點一點，伸懶腰打哈欠
    b.m(mv(1.35, 'dad', 'tilt', { amount: 12, dur: 0.3 }))
    const YAWN = 1.7
    const UP: Vec = { x: r1(DX1 - 0.34 * DS), y: r1(DY - 0.36 * DS) }
    b.m(mv(YAWN, 'dad', 'swap', { emoji: 'hero:eric/yawn' }), to(YAWN, 'book', 0.15, UP))
    b.f({ at: r2(YAWN + 0.05), kind: 'blow', actor: 'dad', dx: -3, dy: -12, to: { x: DX1 - 22, y: 30 }, n: 3, dur: 0.5 })
    b.s(YAWN, 'deflate')
    // 咚一聲倒下去睡著了，書蓋在臉上
    const FALL = 2.1
    const THUD = 2.4
    // 倒在地上：往左歪，落地那一刻換成趴著睡的圖
    b.m(mv(FALL, 'dad', 'tilt', { amount: -30, dur: r2(THUD - FALL) }), mv(THUD, 'dad', 'swap', { emoji: 'hero:eric/sleep' }), mv(THUD, 'dad', 'squash', { amount: 0.2, dur: 0.25 }))
    const FACE: Vec = { x: r1(DX1 - 0.14 * DS), y: r1(DY + 0.16 * DS) }
    b.m(mv(FALL, 'book', 'swap', { emoji: 'prop:book-tent' }), to(FALL, 'book', r2(THUD - FALL + 0.1), FACE, { arc: 8 }))
    b.f({ at: THUD, kind: 'puff', x: DX1 - 16, y: 76, dur: 0.45, scale: 1.1 })
    b.s(THUD, 'bonk')
    b.c({ at: THUD, dur: 0.25, do: 'shake', amount: 0.8 })
    // 熊貓嚇一跳，看著爸爸打呼，笑出來
    b.m(pose(THUD, 'surprised'), mv(THUD, 'pd', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: r2(THUD + 0.02), kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.35 })
    const SNORES = [2.75, 3.25, 3.75]
    for (const t of SNORES) {
      b.m(mv(t, 'book', 'hop', { amount: 4, dur: 0.3 }), mv(t, 'dad', 'squash', { amount: -0.05, dur: 0.3 }))
      b.s(t, 'deflate')
    }
    for (const t of [2.65, 3.6]) b.f({ at: t, kind: 'zzz', x: FACE.x + 4, y: 58, dur: 1.1, scale: 1.2 })
    b.m(pose(3.0, 'laugh'), mv(3.0, 'pd', 'hop', { amount: 2.5, dur: 0.2 }), mv(3.35, 'pd', 'hop', { amount: 2.5, dur: 0.2 }))
    // 最後一個大呼：書飛上天，爸爸嚇醒，接住書
    const BIG = 4.15
    const WAKE = 4.35
    b.m(to(BIG, 'book', 0.25, { x: FACE.x + 6, y: 36 }, { ease: 'out' }), mv(BIG, 'book', 'rotateTo', { amount: 360, dur: 0.45 }))
    b.s(BIG, 'whoosh')
    b.m(mv(WAKE, 'dad', 'swap', { emoji: 'hero:eric/surprised' }), mv(WAKE, 'dad', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: r2(WAKE + 0.05), kind: 'sweat', actor: 'dad', dur: 0.6 })
    b.s(WAKE, 'blip')
    const CATCH: Vec = { x: r1(DX1 - 0.3 * DS), y: r1(DY - 0.1 * DS) }
    b.m(mv(r2(BIG + 0.4), 'book', 'swap', { emoji: 'prop:picture-book' }), to(r2(BIG + 0.3), 'book', 0.2, CATCH, { ease: 'in' }))
    b.m(pose(WAKE, 'surprised'), mv(WAKE, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    // 不好意思地走掉；熊貓趴回去
    const GO = 4.75
    b.m(mv(GO, 'dad', 'swap', { emoji: 'hero:eric/idle' }), to(GO, 'dad', 0.55, { x: 176, y: DY }, { ease: 'in' }), to(GO, 'book', 0.55, { x: 176 - (DX1 - CATCH.x), y: CATCH.y }, { ease: 'in' }))
    b.m(mv(r2(GO + 0.57), 'dad', 'vanish', { dur: 0.01 }), mv(r2(GO + 0.57), 'book', 'vanish', { dur: 0.01 }))
    const DOWN = 4.85
    b.m(pose(DOWN, 'flat'), mv(DOWN, 'pd', 'flip'), at0(DOWN, 'pd', { x: PX, y: G }), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 })
    b.s(DOWN, 'plop')
    b.c(frame(0.1, 0.5, view(1.45, 36, 24)), frame(4.9, 0.4, FW1))
    b.say(0.3, '是爸爸！熊貓沒睡，爸爸睡了！')
    return scene({ duration: 5.5, bg: NIGHT, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 大家都想睡了，熊貓的眼好大！——青蛙、媽媽、爸爸一個一個回來：青蛙打哈欠、媽媽累得坐在地上、爸爸伸懶腰打哈欠；
  // 熊貓一下子站起來，眼睛瞪得好大（鏡頭推到他的臉）；回頭看大家點頭打瞌睡，又趴回去瞪大眼睛（W2）
  tired: (() => {
    const b = new Bag()
    const fp = frogPoser('frog')
    // 青蛙跳回來，打哈欠
    b.m(mv(0, 'frog', 'swap', { emoji: 'prop:frog-jump' }), at0(0.02, 'frog', { x: 172, y: 40 }), mv(0.04, 'frog', 'pop', { dur: 0.05 }))
    b.m(to(0.06, 'frog', 0.42, { x: FX2, y: FY }, { arc: 10, ease: 'linear' }), fp(0.5, 'frog'), mv(0.5, 'frog', 'squash', { amount: 0.2, dur: 0.18 }))
    b.m(fp(0.75, 'frog-tired'))
    b.f({ at: 0.8, kind: 'blow', actor: 'frog', dx: -4, dy: -2, to: { x: FX2 - 16, y: 50 }, n: 3, dur: 0.5 })
    b.s(0.06, 'boing').s(0.8, 'deflate')
    // 媽媽走回來，累得坐在地上
    b.m(at0(0.15, 'mom', { x: 174, y: MY }), mv(0.17, 'mom', 'pop', { dur: 0.05 }), to(0.2, 'mom', 0.6, { x: MX2, y: MY }, { ease: 'out' }))
    b.m(mv(0.9, 'mom', 'swap', { emoji: 'hero:three/tired' }), mv(0.9, 'mom', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: 0.95, kind: 'sweat', actor: 'mom', dur: 0.6 })
    b.s(0.9, 'plop')
    // 爸爸走回來，伸懶腰打哈欠
    b.m(at0(0.35, 'dad', { x: 176, y: DY }), mv(0.37, 'dad', 'pop', { dur: 0.05 }), to(0.4, 'dad', 0.6, { x: DX2, y: DY }, { ease: 'out' }))
    b.m(mv(1.1, 'dad', 'swap', { emoji: 'hero:eric/yawn' }), mv(1.55, 'dad', 'swap', { emoji: 'hero:eric/idle' }))
    b.f({ at: 1.15, kind: 'blow', actor: 'dad', dx: -3, dy: -12, to: { x: DX2 - 22, y: 30 }, n: 3, dur: 0.5 })
    b.s(1.1, 'deflate')
    // 熊貓一下子站起來，眼睛瞪得好大
    const UP = 1.8
    b.m(pose(UP, 'surprised'), mv(UP, 'pd', 'hop', { amount: 5, dur: 0.25 }))
    b.f({ at: r2(UP + 0.1), kind: 'burst', x: PX - 2, y: r1(G - 0.24 * S), emoji: '✨', n: 6, dur: 0.5, scale: 1.1 })
    b.s(UP, 'boing')
    b.m(mv(2.3, 'pd', 'squash', { amount: -0.08, dur: 0.25 }))
    // 回頭看大家打瞌睡
    b.m(mv(2.7, 'pd', 'flip'), mv(2.7, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    b.m(mv(2.85, 'frog', 'tilt', { amount: 14, dur: 0.5 }), mv(3.0, 'mom', 'tilt', { amount: -12, dur: 0.5 }))
    b.m(mv(3.05, 'dad', 'swap', { emoji: 'hero:eric/yawn' }), mv(3.45, 'dad', 'swap', { emoji: 'hero:eric/idle' }))
    b.f({ at: 3.1, kind: 'blow', actor: 'dad', dx: -3, dy: -12, to: { x: DX2 - 22, y: 30 }, n: 3, dur: 0.45 })
    b.s(3.05, 'deflate')
    // 又趴回去瞪大眼睛
    const DOWN = 3.55
    b.m(pose(DOWN, 'flat'), mv(DOWN, 'pd', 'flip'), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 })
    b.s(DOWN, 'plop')
    b.c(frame(0.1, 0.6, FW2), frame(1.75, 0.3, viewC(2.2, 78, 46)), frame(2.6, 0.4, FW2))
    b.say(0.3, '大家都想睡了，熊貓的眼好大！')
    return scene({ duration: 4.25, bg: NIGHT, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是竹！熊貓聞一聞，一下就睡了！——枕頭旁邊的地上冒出一根竹子，香味飄到他的鼻子：聞一聞、再聞一聞，眼睛變成星星撲過去，
  // 抱著竹子坐好、蹭一蹭（心心），頭一點，抱著竹子倒回枕頭上就睡了；鼻涕泡泡一吸一吐。幫手們開心：媽媽抱抱心心、青蛙笑、爸爸比肌肉（E5）
  'hug:竹': (() => {
    const b = new Bag()
    // 冒出一根竹子
    b.m(at0(0.05, 'bam', BAM), mv(0.1, 'bam', 'pop', { dur: 0.12 }), mv(0.1, 'bam', 'scaleTo', { amount: 0.3, dur: 0 }))
    b.m(mv(0.13, 'bam', 'scaleTo', { amount: r2(1 / 0.3), dur: 0.45, ease: 'back' }))
    b.f({ at: 0.1, kind: 'burst', x: BAM.x, y: 75, emoji: '🌱', n: 5, dur: 0.45, scale: 0.7 }, { at: 0.55, kind: 'burst', x: BAM.x, y: 42, emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(0.1, 'poof')
    // 香味飄到他的鼻子
    const NOSE: Vec = { x: r1(PX - 0.2 * S), y: r1(G + 0.27 * S) }
    b.m(at0(0.7, 'scent', { x: BAM.x + 4, y: 44 }), mv(0.72, 'scent', 'pop', { dur: 0.2 }))
    b.m(to(0.75, 'scent', 0.65, { x: NOSE.x - 4, y: NOSE.y - 8 }, { ease: 'inOut' }), mv(0.75, 'scent', 'tilt', { amount: 12, dur: 0.65 }))
    b.m(mv(1.5, 'scent', 'vanish', { dur: 0.15 }))
    // 聞一聞、再聞一聞
    for (const [t, a] of [[1.25, 2], [1.6, 3]] as const) {
      b.m(mv(t, 'pd', 'hop', { amount: a, dur: 0.2 }), mv(t, 'pd', 'squash', { amount: -0.08, dur: 0.2 }))
      b.s(t, 'blip')
    }
    // 眼睛變星星，撲過去，抱著竹子坐好
    const POUNCE = 1.95
    const GRAB = 2.3
    const MX = 42
    b.m(pose(POUNCE, 'pounce'), to(r2(POUNCE + 0.03), 'pd', r2(GRAB - POUNCE - 0.03), { x: MX, y: G }, { arc: 6, ease: 'out' }))
    b.f({ at: POUNCE, kind: 'burst', actor: 'pd', emoji: '✨', n: 6, dy: -4, dur: 0.45 })
    b.s(POUNCE, 'boing')
    const hold = holdAt(MX)
    b.m(pose(GRAB, 'munch'), mv(GRAB, 'pd', 'squash', { amount: 0.12, dur: 0.2 }))
    b.m(to(GRAB, 'bam', 0.08, hold), mv(GRAB, 'bam', 'scaleTo', { amount: HOLD_K, dur: 0.08 }), mv(GRAB, 'bam', 'rotateTo', { amount: -14, dur: 0.08 }))
    b.f({ at: GRAB, kind: 'burst', x: BAM.x, y: 75, emoji: '🌱', n: 4, dur: 0.35, scale: 0.6 })
    b.s(GRAB, 'tap')
    // 蹭一蹭，心心
    b.m(mv(2.5, 'pd', 'squash', { amount: 0.1, dur: 0.18 }), mv(2.5, 'pd', 'tilt', { amount: -8, dur: 0.3 }))
    b.f({ at: 2.5, kind: 'pop', actor: 'pd', emoji: '💕', dur: 0.6 })
    // 抱著竹子跳回枕頭邊，頭一點……倒下去就睡了
    const BACK = 2.8
    const BX = 66
    b.m(to(BACK, 'pd', 0.3, { x: BX, y: G }, { arc: 7 }), to(BACK, 'bam', 0.3, holdAt(BX), { arc: 7 }))
    b.s(r2(BACK + 0.3), 'tap')
    b.m(mv(3.15, 'pd', 'tilt', { amount: 12, dur: 0.25 }))
    const SLEEP = 3.35
    b.m(pose(SLEEP, 'sleep'), to(SLEEP, 'pd', 0.15, { x: SX2, y: G }), mv(r2(SLEEP + 0.15), 'pd', 'squash', { amount: 0.18, dur: 0.2 }))
    b.m(to(SLEEP, 'bam', 0.15, BAM_BELLY), mv(SLEEP, 'bam', 'rotateTo', { amount: r2(BAM_LIE + 14), dur: 0.15 }))
    b.f({ at: r2(SLEEP + 0.15), kind: 'puff', x: SX2, y: 76, dur: 0.4 })
    b.s(r2(SLEEP + 0.15), 'plop')
    // 一吸一吐：竹子跟著肚子起伏，鼻涕泡泡一下大一下小
    const nose = noseOf(SX2)
    const bub = (g: number): Vec => ({ x: r1(nose.x + 1 + 1.5 * (g - 1)), y: r1(nose.y - 4 - 3 * (g - 1)) })
    const B0 = 3.65
    b.m(at0(B0, 'bub', bub(1)), mv(r2(B0 + 0.02), 'bub', 'pop', { dur: 0.15 }))
    let g = 1
    for (const [t, big] of [[3.7, 2.0], [4.2, 2.6]] as const) {
      b.m(mv(t, 'bub', 'scaleTo', { amount: r2(big / g), dur: 0.35, ease: 'out' }), to(t, 'bub', 0.35, bub(big), { ease: 'out' }))
      b.m(mv(t, 'pd', 'squash', { amount: -0.07, dur: 0.4 }), mv(t, 'bam', 'hop', { amount: 1.5, dur: 0.4 }))
      b.m(mv(r2(t + 0.4), 'bub', 'scaleTo', { amount: r2(1.2 / big), dur: 0.3, ease: 'in' }), to(r2(t + 0.4), 'bub', 0.3, bub(1.2), { ease: 'in' }))
      g = 1.2
    }
    snore(b, 'pd', 3.45, 5.0, { dx: 6, dy: -2 })
    // 幫手們開心
    const fp = frogPoser('frog-tired')
    b.m(mv(3.55, 'mom', 'swap', { emoji: 'hero:three/hug' }), mv(3.55, 'mom', 'hop', { amount: 2, dur: 0.2 }))
    b.m(fp(3.75, 'frog'), mv(3.75, 'frog', 'hop', { amount: 3, dur: 0.2 }))
    b.m(mv(3.95, 'dad', 'swap', { emoji: 'hero:eric/smug' }), mv(3.95, 'dad', 'hop', { amount: 2, dur: 0.2 }))
    b.s(3.55, 'blip')
    b.c(frame(1.9, 0.4, viewC(1.5, 58, 52)), frame(3.3, 0.6, FW2))
    b.say(0.35, '是竹！熊貓聞一聞，一下就睡了！')
    return scene({ duration: 4.95, bg: NIGHT, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是雲！雲在熊貓的頭上下雨了！——一朵軟軟的白雲飄下來，他坐起來把雲抱在懷裡（雲好軟，他閉上眼睛快睡了）；
  // 他抱緊一點、再抱緊一點，雲被擠扁、鼓起臉——哭了，飛到他的頭上嘩啦啦下雨，他淋得一身水、抖個不停，甩一甩；雲哭著飄走，大家偷笑（W2）
  'hug:雲': (() => {
    const b = new Bag()
    // 雲飄下來
    b.m(at0(0.05, 'cloud', { x: 30, y: 27 }), mv(0.08, 'cloud', 'pop', { dur: 0.25 }))
    b.f({ at: 0.1, kind: 'burst', x: 30, y: 27, emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(0.08, 'poof')
    b.m(mv(0.4, 'cloud', 'tilt', { amount: 8, dur: 0.4 }))
    // 他坐起來把雲抱在懷裡：好軟，閉上眼睛
    const HX = 70
    const hold = holdAt(HX)
    const IN: Vec = { x: hold.x - 1, y: hold.y + 7 }
    b.m(to(0.75, 'cloud', 0.4, IN, { ease: 'inOut' }))
    b.m(pose(0.95, 'munch'), at0(0.95, 'pd', { x: HX, y: G }), mv(0.95, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    b.m(mv(1.15, 'cloud', 'squash', { amount: 0.2, dur: 0.3 }), mv(1.15, 'pd', 'squash', { amount: 0.08, dur: 0.3 }))
    b.f({ at: 1.2, kind: 'pop', actor: 'cloud', emoji: '💕', dur: 0.5 }, { at: 1.35, kind: 'zzz', actor: 'pd', dx: 8, dy: -2, dur: 0.8, scale: 0.7 })
    b.s(1.15, 'plop')
    // 抱緊一點、再抱緊一點：雲被擠扁、鼓起臉
    b.m(mv(1.7, 'cloud', 'stretchTo', { amount: 0.82, dur: 0.12 }), mv(1.7, 'pd', 'squash', { amount: 0.1, dur: 0.18 }))
    b.m(mv(1.95, 'cloud', 'stretchTo', { amount: 0.8, dur: 0.12 }), mv(1.95, 'pd', 'squash', { amount: 0.14, dur: 0.18 }), mv(1.95, 'cloud', 'swap', { emoji: 'prop:cloud-puff' }))
    b.s(1.7, 'deflate').s(1.95, 'deflate')
    // 雲哭了，飛到他的頭上下雨
    const CRY = 2.25
    const ABOVE: Vec = { x: HX - 4, y: 31 }
    b.m(mv(CRY, 'cloud', 'stretchTo', { amount: r2(1 / 0.656), dur: 0.1 }), mv(CRY, 'cloud', 'swap', { emoji: 'prop:cloud-cry' }))
    b.m(to(CRY, 'cloud', 0.3, ABOVE, { ease: 'out' }))
    b.s(CRY, 'hic')
    for (const t of [2.5, 2.9, 3.3, 3.7]) b.f({ at: t, kind: 'rain', actor: 'cloud', dy: 4, emoji: '💧', n: 8, dur: 0.8 })
    b.s(2.5, 'splash')
    b.m(pose(2.45, 'surprised'), mv(2.45, 'pd', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 2.47, kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.35 })
    // 淋得一身水、抖個不停
    b.m(pose(2.9, 'scared'), mv(2.9, 'pd', 'shake', { amount: 1.2, dur: 0.7 }))
    b.f({ at: 3.0, kind: 'burst', actor: 'pd', emoji: '💧', n: 5, dy: 6, dur: 0.6, scale: 0.8 })
    // 甩一甩
    b.m(mv(3.65, 'pd', 'shake', { amount: 3, dur: 0.35 }), mv(3.65, 'pd', 'squash', { amount: -0.1, dur: 0.35 }))
    b.f({ at: 3.7, kind: 'burst', actor: 'pd', emoji: '💦', n: 8, dy: 10, dur: 0.5, scale: 1.2 })
    b.s(3.65, 'splash')
    // 雲哭著飄走
    b.m(to(3.85, 'cloud', 0.6, { x: -30, y: 16 }, { ease: 'in' }), mv(4.47, 'cloud', 'vanish', { dur: 0.01 }))
    // 大家偷笑
    const fp = frogPoser('frog-tired')
    b.m(fp(3.0, 'frog-wink'), mv(3.0, 'frog', 'hop', { amount: 2.5, dur: 0.2 }), fp(4.1, 'frog-tired'))
    b.m(mv(3.2, 'dad', 'swap', { emoji: 'hero:eric/yawn' }), mv(3.2, 'dad', 'hop', { amount: 2, dur: 0.2 }), mv(4.15, 'dad', 'swap', { emoji: 'hero:eric/idle' }))
    b.m(mv(3.4, 'mom', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 3.1, kind: 'pop', actor: 'frog', emoji: '😆', dur: 0.6 }, { at: 3.3, kind: 'pop', actor: 'dad', emoji: '😆', dur: 0.6 })
    // 趴回去
    const DOWN = 4.25
    b.m(pose(DOWN, 'flat'), at0(DOWN, 'pd', { x: PX, y: G }), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 }, { at: 4.3, kind: 'burst', actor: 'pd', emoji: '💧', n: 3, dy: 6, dur: 0.5, scale: 0.6 })
    b.s(DOWN, 'plop')
    b.c(frame(0.8, 0.5, viewC(1.5, 72, 50)), frame(2.2, 0.3, viewC(1.55, 67, 48)), frame(4.0, 0.4, FW2))
    b.say(0.35, '是雲！雲在熊貓的頭上下雨了！')
    return scene({ duration: 4.95, bg: NIGHT, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是魚！魚一跳，親到熊貓的臉！——一條魚從左邊跳進來，在地上啪啪跳；他坐起來把魚抱在懷裡，閉上眼睛快睡了；
  // 魚滑溜溜的一直扭，一跳跳出來——嘟著嘴親在他的臉上！他嚇得瞪大眼睛，臉上留一個紅紅的嘴印；魚跳走了，他擦一擦臉，趴回去（W2）
  'hug:魚': (() => {
    const b = new Bag()
    const FIS = 26
    const FGY = gy(FIS)
    // 跳進來，在地上啪啪跳
    b.m(mv(0, 'fish', 'swap', { emoji: 'prop:fish-jump' }), mv(0, 'fish', 'flip'), at0(0.02, 'fish', { x: -12, y: 40 }), mv(0.04, 'fish', 'pop', { dur: 0.05 }))
    b.m(to(0.06, 'fish', 0.42, { x: 36, y: FGY }, { arc: 12, ease: 'linear' }))
    b.s(0.06, 'whoosh')
    b.m(mv(0.5, 'fish', 'swap', { emoji: 'prop:fish' }), mv(0.5, 'fish', 'squash', { amount: 0.2, dur: 0.15 }))
    b.f({ at: 0.5, kind: 'burst', x: 36, y: 72, emoji: '💦', n: 4, dur: 0.35, scale: 0.6 })
    b.s(0.5, 'splash')
    for (const t of [0.65, 0.85]) b.m(mv(t, 'fish', 'hop', { amount: 3, dur: 0.17 }), mv(t, 'fish', 'tilt', { amount: 12, dur: 0.17 }))
    // 他坐起來把魚抱在懷裡，閉上眼睛
    const HUG = 1.05
    const HX = 66
    const hold = holdAt(HX)
    b.m(pose(HUG, 'munch'), at0(HUG, 'pd', { x: HX, y: G }), mv(HUG, 'pd', 'squash', { amount: 0.1, dur: 0.2 }))
    b.m(mv(HUG, 'fish', 'flip'), to(HUG, 'fish', 0.2, { x: hold.x - 1, y: hold.y - 4 }, { arc: 5 }), mv(HUG, 'fish', 'rotateTo', { amount: 70, dur: 0.2 }))
    b.s(HUG, 'tap')
    b.f({ at: 1.3, kind: 'zzz', actor: 'pd', dx: 8, dur: 0.7, scale: 0.7 })
    // 魚滑溜溜的一直扭
    for (const [t, a] of [[1.5, 16], [1.65, -16], [1.8, 18]] as const) b.m(mv(t, 'fish', 'tilt', { amount: a, dur: 0.15 }), mv(t, 'pd', 'shake', { amount: 0.6, dur: 0.15 }))
    b.f({ at: 1.55, kind: 'burst', x: hold.x, y: hold.y, emoji: '💦', n: 4, dur: 0.35, scale: 0.6 })
    // 一跳跳出來
    const JUMP = 1.95
    const KISS = 2.35
    b.m(mv(JUMP, 'fish', 'swap', { emoji: 'prop:fish-jump' }), mv(JUMP, 'fish', 'rotateTo', { amount: -70, dur: 0.15 }), to(JUMP, 'fish', 0.25, { x: hold.x - 8, y: 30 }, { ease: 'out' }))
    b.s(JUMP, 'boing')
    b.m(pose(2.0, 'surprised'), mv(2.0, 'pd', 'hop', { amount: 3, dur: 0.2 }))
    // 親到他的臉！（嘴對著他的左臉頰）
    const CHEEK: Vec = { x: r1(HX - 0.19 * S), y: r1(G - 0.17 * S) }
    const FISH_AT: Vec = { x: r1(CHEEK.x - 0.44 * FIS), y: r1(CHEEK.y - 0.2 * FIS) }
    b.m(mv(KISS, 'fish', 'swap', { emoji: 'prop:fish-pucker' }), to(r2(KISS - 0.1), 'fish', 0.1, FISH_AT, { ease: 'in' }))
    b.m(mv(KISS, 'fish', 'squash', { amount: 0.15, dur: 0.15 }), mv(KISS, 'pd', 'squash', { amount: 0.1, dur: 0.15 }))
    b.f({ at: KISS, kind: 'burst', ...CHEEK, emoji: '❤️', n: 5, dur: 0.6, scale: 0.9 })
    b.s(KISS, 'plop')
    b.c({ at: KISS, dur: 0.35, do: 'punch', amount: 0.06, to: CHEEK })
    // 魚跳走了，臉上留一個嘴印
    const OFF = 2.95
    b.m(mv(OFF, 'fish', 'swap', { emoji: 'prop:fish-jump' }), mv(OFF, 'fish', 'flip'), to(OFF, 'fish', 0.55, { x: -25, y: 60 }, { arc: 10, ease: 'in' }), mv(r2(OFF + 0.57), 'fish', 'vanish', { dur: 0.01 }))
    b.s(OFF, 'boing')
    b.m(at0(OFF, 'kiss', { x: CHEEK.x + 2, y: CHEEK.y + 5 }), mv(r2(OFF + 0.01), 'kiss', 'pop', { dur: 0.12 }))
    b.m(pose(OFF, 'surprised'), mv(OFF, 'pd', 'hop', { amount: 2, dur: 0.15 }))
    // 被親得暈陶陶：頭上冒心心、左右晃
    b.f({ at: 3.15, kind: 'pop', actor: 'pd', emoji: '💕', dur: 0.6 }, { at: 3.3, kind: 'dizzy', actor: 'pd', dur: 0.5 })
    for (const [t, a] of [[3.2, 8], [3.45, -8]] as const) b.m(mv(t, 'pd', 'tilt', { amount: a, dur: 0.25 }), mv(t, 'kiss', 'tilt', { amount: a, dur: 0.25 }))
    // 擦一擦臉，趴回去
    const WIPE = 3.75
    b.m(mv(WIPE, 'pd', 'shake', { amount: 2.5, dur: 0.3 }), mv(r2(WIPE + 0.05), 'kiss', 'vanish', { dur: 0.25 }))
    b.s(WIPE, 'slide')
    const DOWN = 4.15
    b.m(pose(DOWN, 'flat'), at0(DOWN, 'pd', { x: PX, y: G }), mv(DOWN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: PX, y: 76, dur: 0.4 })
    b.s(DOWN, 'plop')
    // 大家的反應
    const fp = frogPoser('frog-tired')
    b.m(mv(2.5, 'mom', 'swap', { emoji: 'hero:three/hug' }), mv(2.5, 'mom', 'hop', { amount: 2, dur: 0.2 }), mv(3.9, 'mom', 'swap', { emoji: 'hero:three/tired' }))
    b.m(fp(2.65, 'frog-wink'), mv(2.65, 'frog', 'hop', { amount: 2, dur: 0.2 }), fp(3.95, 'frog-tired'))
    b.m(mv(2.6, 'dad', 'swap', { emoji: 'hero:eric/surprised' }), mv(2.6, 'dad', 'hop', { amount: 2, dur: 0.2 }), mv(3.85, 'dad', 'swap', { emoji: 'hero:eric/idle' }))
    b.c(frame(0.9, 0.4, viewC(1.55, 64, 50)), frame(4.0, 0.4, FW2))
    b.say(0.35, '是魚！魚一跳，親到熊貓的臉！')
    return scene({ duration: 4.85, bg: NIGHT, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 熊貓睡了！蛙，媽媽，爸爸也睡了！——他抱著竹子打呼；大家互看一眼，青蛙跳到他的肚子上睡著了，
  // 媽媽坐下來頭一歪睡著了，爸爸打個哈欠咚一聲倒下去，書又蓋在臉上；大家跟月公公一起打呼，一個接一個
  end: (() => {
    const b = new Bag()
    const nose = noseOf(SX2)
    const bub = (g: number): Vec => ({ x: r1(nose.x + 1 + 1.5 * (g - 1)), y: r1(nose.y - 4 - 3 * (g - 1)) })
    b.m(mv(0, 'bam', 'rotateTo', { amount: BAM_LIE, dur: 0 }))
    // 熊貓打呼、泡泡一大一小（接著 hug:竹 結尾的泡泡）
    b.m(mv(0, 'bub', 'scaleTo', { amount: 1.2, dur: 0 }))
    let g = 1.2
    for (const [t, big] of [[0.3, 2.0], [1.4, 2.4], [2.6, 2.0], [3.8, 2.6], [5.0, 2.2]] as const) {
      b.m(mv(t, 'bub', 'scaleTo', { amount: r2(big / g), dur: 0.4, ease: 'out' }), to(t, 'bub', 0.4, bub(big), { ease: 'out' }))
      b.m(mv(t, 'pd', 'squash', { amount: -0.07, dur: 0.45 }), mv(t, 'bam', 'hop', { amount: 1.5, dur: 0.45 }))
      b.m(mv(r2(t + 0.5), 'bub', 'scaleTo', { amount: r2(1.2 / big), dur: 0.35, ease: 'in' }), to(r2(t + 0.5), 'bub', 0.35, bub(1.2), { ease: 'in' }))
      g = 1.2
    }
    snore(b, 'pd', 0.1, 6.0, { dx: 6, dy: -2 }, 1.2)
    // 大家互看一眼：噓
    b.m(mv(0.35, 'mom', 'swap', { emoji: 'hero:three/idle' }), mv(0.35, 'mom', 'hop', { amount: 1.5, dur: 0.18 }))
    b.m(mv(0.45, 'dad', 'swap', { emoji: 'hero:eric/idle' }), mv(0.45, 'dad', 'hop', { amount: 1.5, dur: 0.18 }))
    // 青蛙跳到他的肚子上睡著了
    const fp = frogPoser('frog')
    const ON: Vec = { x: r1(SX2 + 0.36 * S), y: r1(G - 0.2 * S - 0.46 * FS * 0.85 + 4) }
    b.m(fp(1.05, 'frog-jump'), to(1.05, 'frog', 0.35, ON, { arc: 10 }))
    b.s(1.05, 'boing')
    b.m(fp(1.4, 'frog-sleep'), mv(1.4, 'frog', 'squash', { amount: 0.2, dur: 0.18 }), mv(1.4, 'pd', 'squash', { amount: 0.1, dur: 0.18 }))
    b.s(1.4, 'plop')
    // 媽媽坐下來，頭一歪睡著了
    b.m(mv(1.7, 'mom', 'swap', { emoji: 'hero:three/doze' }), mv(1.7, 'mom', 'squash', { amount: 0.15, dur: 0.2 }))
    b.m(mv(2.0, 'mom', 'rotateTo', { amount: -16, dur: 0.4 }))
    b.s(1.7, 'plop')
    // 爸爸打個哈欠，咚一聲倒下去，書又蓋在臉上
    b.m(mv(2.15, 'dad', 'swap', { emoji: 'hero:eric/yawn' }))
    b.f({ at: 2.2, kind: 'blow', actor: 'dad', dx: -3, dy: -12, to: { x: DX2 - 20, y: 32 }, n: 3, dur: 0.45 })
    b.s(2.15, 'deflate')
    // 拿出那本書蓋在臉上，站著就睡了，一晃一晃
    const COVER = 2.85
    const HANDS: Vec = { x: r1(DX2 - 0.2 * DS), y: r1(DY + 0.02 * DS) }
    const FACE: Vec = { x: r1(DX2 - 1), y: r1(DY - 0.31 * DS) }
    b.m(mv(2.55, 'dad', 'swap', { emoji: 'hero:eric/idle' }), at0(2.55, 'book', HANDS), mv(2.57, 'book', 'pop', { dur: 0.12 }))
    b.s(2.55, 'poof')
    b.m(mv(COVER, 'book', 'swap', { emoji: 'prop:book-tent' }), to(COVER, 'book', 0.2, FACE, { arc: 4 }), mv(r2(COVER + 0.2), 'dad', 'squash', { amount: 0.08, dur: 0.18 }))
    b.m(mv(r2(COVER + 0.18), 'dad', 'swap', { emoji: 'hero:eric/doze' }))
    b.s(r2(COVER + 0.2), 'tap')
    for (const [t, a] of [[3.2, -7], [3.9, 7], [4.6, -7], [5.3, 7]] as const) b.m(mv(t, 'dad', 'tilt', { amount: a, dur: 0.6 }), mv(t, 'book', 'tilt', { amount: a, dur: 0.6 }))
    // 大家一起打呼，一個接一個
    breathe(b, 'frog', [1.9, 3.2, 4.4, 5.5], 0.08)
    breathe(b, 'mom', [2.6, 3.6, 4.8], 0.05)
    for (const t of [3.55, 4.25, 4.95, 5.65]) b.m(mv(t, 'book', 'hop', { amount: 2.5, dur: 0.25 }))
    breathe(b, 'moon', [0.8, 2.0, 3.0, 4.0, 5.0], 0.06)
    snore(b, 'frog', 1.6, 6.0, { dy: -4, scale: 0.8 }, 1.3)
    snore(b, 'mom', 2.3, 6.0, { scale: 0.9 }, 1.5)
    snore(b, 'moon', 3.2, 6.0, { dx: 8, scale: 0.8 }, 1.5)
    b.f({ at: 3.1, kind: 'zzz', actor: 'dad', dx: 4, dur: 1.4, scale: 1.1 }, { at: 4.6, kind: 'zzz', actor: 'dad', dx: 4, dur: 1.3, scale: 1.1 })
    b.c(frame(0.9, 0.6, viewC(1.35, 98, 52)), frame(3.3, 1.0, view(1.1, 8, 8)))
    b.say(0.3, '熊貓睡了！蛙，媽媽，爸爸也睡了！')
    return scene({
      duration: 5.9, bg: NIGHT,
      actors: W2({
        pd: { emoji: H('sleep'), x: SX2, y: G },
        bam: { ...BAM_BELLY, size: r2(BS * HOLD_K), hidden: false },
        bub: { ...bub(1.2), hidden: false },
        frog: { emoji: 'prop:frog', x: FX2, y: FY, size: FS, hidden: false },
        mom: { emoji: 'hero:three/hug' },
        dad: { emoji: 'hero:eric/smug' },
      }),
      ...b.out(), camera: [start(FW2), ...b.out().camera],
    })
  })(),
}
export default scenes
