import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 熊貓不是球：熊貓（hero:sleepanda）的第三本。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 大晴天的草地，天上一朵笑臉雲（cloud-happy）一直在左上角當參照（象那一段熊貓球就掉在它上面）。
// 一起玩的是小豹（props-35 舊圖＋props-49 新圖，兩張表差 LEO_OLD 倍）、大象（props-13＋props-52，差 ELE_NEW 倍）、蜜蜂（props-6／46／61）。
// 真的球是 ⚽（sb）。熊貓縮成球（ball）以後一直在睡：zzz 一直冒，球滾、飛的時候照 rollTrack 補位置（球心比圖的中心低 BALL_DY）。
//
// 站位（接戲靠這幾個數字）：
// P0（play、ball、lost 開頭）：小豹站左邊 X0L、熊貓站中間 PX、大象站右邊 X0E，蜜蜂飛在 BEE0；⚽ 在小豹頭上。
// W1（lost 結尾，等「給＿玩一下」，豹、象、蜂演完都回到這裡）：熊貓球在 (PX, BALL_CY)、角度是 360 的倍數；
//   小豹 W1L（朝右）、大象 W1E（朝左）擠在球的兩邊，蜜蜂 BEE1；⚽ 不在場。
// W2（snore 結尾，等「球在＿裡」，河、田演完回到這裡）：小豹繞到球的右邊 W2L（朝左），大象退到 W2E，蜜蜂 BEE2；左邊空出來給河、田、花。
// E（find:花 結尾＝end 開頭）：W2，小豹舉著 ⚽（leopard-lift）、大象跳舞（elephant-dance），左邊多一叢花（patch）。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 大晴天的草地 */
const BG = { top: '#5AA6E6', bottom: '#D4EEFB', floor: '#8CC860', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const easeOut = (k: number) => 1 - (1 - k) * (1 - k)
const easeIn = (k: number) => k * k
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k))
const rad = (deg: number) => (deg * Math.PI) / 180
const gy = (size: number) => r1(77 - 0.42 * size)

// —— 熊貓：size 44（站姿高約 38；縮成球直徑約 30）
const S = 44
const H = (pose: string) => `hero:sleepanda/${pose}`
const G = gy(S)
/** 縮成球的半徑；球心比圖的中心低 BALL_DY */
const R = 0.34 * S
const BALL_DY = 0.09 * S
const BALL_CY = r2(G + BALL_DY)
/** 滾的時候每走 1 單位轉幾度 */
const DEG = 180 / Math.PI / R
/** 熊貓（球）在中間 */
const PX = 76
const HOME: Vec = { x: PX, y: BALL_CY }
/** ball 圖翻面時的鼻子（u 0.63、v 0.58）：打呼的泡泡從這裡往右吹 */
const NOSE: Vec = { x: r1(PX + 0.13 * S), y: r1(G + 0.08 * S) }

// —— 小豹：舊圖 size 44（站姿高約 33）；新圖（lift、wave）畫得大 LEO_OLD 倍，同一隻要 scaleTo 1/LEO_OLD
const LS = 44
const LY = gy(LS)
const LEO_OLD = 1.13
/** P0、W1、W2 的位置 */
const X0L = 34
const W1L = 46
const W2L = 104
/** 舊圖 leopard 的頭頂（u 0.45、v 0.21）：⚽ 頂在這裡；朝右是不翻面 */
const leoHead = (x: number): Vec => ({ x: r1(x - 0.05 * LS), y: r1(LY - 0.29 * LS - 2) })
/** leopard-lift 兩手中間（u 0.46、v 0.06）上面放東西：r 是那個東西的半徑 */
const liftTop = (x: number, r: number): Vec => ({ x: r1(x - 0.04 * (LS / LEO_OLD)), y: r1(LY + 0.5 * LS - (1 - 0.06) * (LS / LEO_OLD) - r + 1.2) })

// —— 大象：props-13 size 54（站姿高約 41）；props-52 的 dance、knot 畫得大，要 scaleTo ELE_NEW
const ES = 54
const EY = gy(ES)
const ELE_NEW = 0.93
const X0E = 124
const W1E = 112
const W2E = 136
/** elephant 的頭頂（u 0.4、v 0.25），朝左 */
const eleHead = (x: number, r: number): Vec => ({ x: r1(x - 0.1 * ES), y: r1(EY - 0.25 * ES - r + 2) })
/** elephant 的鼻子尖（u 0.22、v 0.88），朝左 */
const eleTrunk = (x: number): Vec => ({ x: r1(x - 0.28 * ES), y: r1(EY + 0.38 * ES) })

// —— 蜜蜂：float，size 20（引擎會放大到 25 左右）
const BS = 20
const BEE0: Vec = { x: 58, y: 26 }
const BEE1: Vec = { x: 62, y: 28 }
const BEE2: Vec = { x: 56, y: 26 }

// —— ⚽：float，size 8（引擎放大到 10 左右，半徑約 5.2）
const SBS = 8
const SBR = 5.2

// —— 天上的笑臉雲
const CLOUD: Vec = { x: 30, y: 14 }
const CLS = 28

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
/** P0：大家在玩球 */
const F0 = viewC(1.2, 80, 47)
/** W1：大家擠在球旁邊 */
const FW1 = viewC(1.3, 84, 51)
/** 第一題玩起來：整個草地 */
const FWIDE = viewC(1.04, 80, 46)
/** W2：左邊空出來 */
const FW2 = view(1.12, 14, 6)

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

/** 在 t0～t1 之間照 fn 走：每一小段不超過 step 秒、也不超過 4.5 單位（快的時候切細，引擎才不會當成在走路、讓身體歪） */
/** 蜜蜂在 c 下面繞一圈再回到 c（只往下繞，不會頂到畫面上緣） */
const beeLoop = (b: Bag, t0: number, t1: number, c: Vec, rx = 6, ry = 4) =>
  track(b, 'bee', t0, t1, (t) => { const a = ((t - t0) / (t1 - t0)) * Math.PI * 2; return { x: r1(c.x + rx * Math.sin(a)), y: r1(c.y + ry * (1 - Math.cos(a))) } })
const track = (b: Bag, id: string, t0: number, t1: number, fn: (t: number) => Vec, step = 0.05, more: Partial<Move> = {}) => {
  let t = t0
  while (t < t1 - 0.001) {
    let t2 = Math.min(t1, r2(t + step))
    while (t2 - t > 0.011 && Math.hypot(fn(t2).x - fn(t).x, fn(t2).y - fn(t).y) > 4.5) t2 = r2(t + (t2 - t) / 2)
    b.m(to(t, id, r2(t2 - t), fn(t2), { ease: 'linear', ...more }))
    t = t2
  }
  return b
}

/**
 * 熊貓球：記著現在球心在哪、轉到幾度、縮成幾倍（飛到天上看起來小一點）。
 * 角色的位置（圖的中心）＝球心往「轉過去的上方」退 BALL_DY×s，再補上縮小時以腳底為準的位移。
 */
class Ball {
  c: Vec
  th = 0
  s = 1
  constructor(c: Vec = HOME) { this.c = { ...c } }
  pos(c: Vec, th: number, s: number): Vec {
    const d = BALL_DY * s
    return { x: c.x + d * Math.sin(rad(th)), y: c.y - d * Math.cos(rad(th)) - 0.42 * S * (1 - s) }
  }
  /** 照 c(k)、角度 th0 + deg × k、大小 s0 → s1（k 從 0 到 1）走 t0～t1 */
  go(b: Bag, t0: number, t1: number, c: (k: number) => Vec, deg: number, s1 = this.s, kOf: (u: number) => number = (u) => u) {
    const th0 = this.th, s0 = this.s
    const at = (t: number) => {
      const k = kOf(clamp01((t - t0) / (t1 - t0)))
      return { c: c(k), th: th0 + deg * k, s: lerp(s0, s1, k) }
    }
    let t = t0
    while (t < t1 - 0.001) {
      let t2 = Math.min(t1, r2(t + 0.05))
      const p = (u: number) => { const a = at(u); return this.pos(a.c, a.th, a.s) }
      while (t2 - t > 0.011 && Math.hypot(p(t2).x - p(t).x, p(t2).y - p(t).y) > 4.5) t2 = r2(t + (t2 - t) / 2)
      const a = at(t), q = at(t2)
      b.m(to(t, 'pd', r2(t2 - t), p(t2), { ease: 'linear' }))
      const da = r1(q.th - a.th)
      if (da) b.m(mv(t, 'pd', 'rotateTo', { amount: da, dur: r2(t2 - t), ease: 'linear', pivot: 'center' }))
      if (Math.abs(q.s - a.s) > 1e-4) b.m(mv(t, 'pd', 'scaleTo', { amount: +(q.s / a.s).toFixed(4), dur: r2(t2 - t), ease: 'linear' }))
      t = t2
    }
    const e = at(t1)
    this.c = e.c; this.th = e.th; this.s = e.s
    return this
  }
  /** 拋物線飛到 p（最高點比起點、終點連線高 h） */
  fly(b: Bag, t0: number, t1: number, p: Vec, h: number, deg: number, s1 = this.s, kOf?: (u: number) => number) {
    const p0 = { ...this.c }
    return this.go(b, t0, t1, (k) => ({ x: lerp(p0.x, p.x, k), y: lerp(p0.y, p.y, k) - 4 * h * k * (1 - k) }), deg, s1, kOf)
  }
  /** 在地上滾到 x（角度照距離算；整數圈由 extra 補，停下來臉才是正的） */
  roll(b: Bag, t0: number, t1: number, x: number, kOf: (u: number) => number = easeOut) {
    const x0 = this.c.x
    const y = this.c.y
    let deg = (x - x0) * DEG
    const end = this.th + deg
    deg += Math.round(end / 360) * 360 - end
    return this.go(b, t0, t1, (k) => ({ x: lerp(x0, x, k), y }), deg, this.s, kOf)
  }
  /** 把角度湊回 360 的倍數要再轉幾度（往 dir 那個方向） */
  toWhole(dir: 1 | -1, extra = 0) {
    const end = this.th + dir * extra
    const whole = dir > 0 ? Math.ceil(end / 360) * 360 : Math.floor(end / 360) * 360
    return whole - this.th
  }
}

/** 換姿勢的時候順便處理大小（兩張表比例不一樣）與朝向（每張圖原本朝哪邊） */
class Poser {
  k: number
  flip: boolean
  id: string
  prefix: string
  scale: Record<string, number>
  face: Record<string, 'L' | 'R'>
  constructor(id: string, prefix: string, scale: Record<string, number>, face: Record<string, 'L' | 'R'>, pose: string, flip: boolean) {
    this.id = id
    this.prefix = prefix
    this.scale = scale
    this.face = face
    this.k = scale[pose] ?? 1
    this.flip = flip
  }
  /** 換成 pose；dir 給了就朝那邊（L／R），沒給就不翻 */
  to(at: number, pose: string, dir?: 'L' | 'R'): Move[] {
    const out: Move[] = [mv(at, this.id, 'swap', { emoji: `${this.prefix}${pose}` })]
    const k = this.scale[pose] ?? 1
    if (Math.abs(k - this.k) > 1e-6) out.push(mv(at, this.id, 'scaleTo', { amount: +(k / this.k).toFixed(4), dur: 0.01 }))
    this.k = k
    if (dir) out.push(...this.turn(at, pose, dir))
    return out
  }
  /** 轉向 dir（看這張圖原本朝哪邊；正面的圖沒有寫在 face 裡，照原本的翻面） */
  turn(at: number, pose: string, dir: 'L' | 'R'): Move[] {
    const nat = this.face[pose]
    if (!nat) return []
    const want = nat !== dir
    if (want === this.flip) return []
    this.flip = want
    return [mv(at, this.id, 'flip')]
  }
}
const LEO_K: Record<string, number> = { 'leopard-lift': 1 / LEO_OLD, 'leopard-wave': 1 / LEO_OLD }
const LEO_F: Record<string, 'L' | 'R'> = { leopard: 'R', 'leopard-run': 'L', 'leopard-brake': 'L' }
const ELE_K: Record<string, number> = { 'elephant-dance': ELE_NEW, 'elephant-knot': ELE_NEW }
const ELE_F: Record<string, 'L' | 'R'> = { elephant: 'L', 'elephant-laugh': 'L' }
const BEE_F: Record<string, 'L' | 'R'> = { bee: 'L', 'bee-sting': 'L', 'bee-dizzy': 'L' }
const leoP = (pose = 'leopard', flip = false) => new Poser('leo', 'prop:', LEO_K, LEO_F, pose, flip)
const eleP = (pose = 'elephant', flip = false) => new Poser('ele', 'prop:', ELE_K, ELE_F, pose, flip)
const beeP = (pose = 'bee', flip = true) => new Poser('bee', 'prop:', {}, BEE_F, pose, flip)

/** 打呼的 zzz 一段接一段 */
const snore = (b: Bag, t0: number, t1: number, more: Partial<Fx> = {}, gap = 1.3) => {
  for (let t = t0; t < t1 - 0.4; t = r2(t + gap)) b.f({ at: t, kind: 'zzz', actor: 'pd', dur: Math.min(1.5, r2(t1 - t)), dx: 4, ...more } as Fx)
  return b
}
/** 睡著的呼吸：吸（拉長）、吐 */
const breathe = (b: Bag, ts: number[], k = 0.06) => {
  for (const t of ts) b.m(mv(t, 'pd', 'squash', { amount: -k, dur: 0.4 }))
  return b
}
/** ⚽ 飛到 p：拋物線最高比連線高 h，轉 deg 度 */
const kick = (b: Bag, at: number, dur: number, p: Vec, h: number, deg = 360) =>
  b.m(to(at, 'sb', dur, p, { arc: h, ease: 'linear' }), mv(at, 'sb', 'rotateTo', { amount: deg, dur, ease: 'linear', pivot: 'center' }))

// —— 打呼的鼻涕泡泡（染淡的 🔵）
/** doze 圖翻面（朝右）時，自帶泡泡的中心在 x + 0.255 × S */
const dozeBub = (p: Vec, g: number): Vec => ({ x: r1(p.x + 0.255 * S + 3 * (g - 1)), y: r1(p.y + 0.055 * S) })
/** ball 圖（翻面）的泡泡：從鼻子往右上吹 */
const ballBub = (g: number): Vec => ({ x: r1(NOSE.x + 2 + 2.8 * (g - 1)), y: r1(NOSE.y - 1 - 1.6 * (g - 1)) })

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    { id: 'cl', emoji: 'prop:cloud-happy', ...CLOUD, size: CLS, float: true, pivot: 'center' },
    { id: 'field', emoji: 'prop:field', x: 18, y: gy(42) + 2, size: 42, hidden: true },
    { id: 'ele', emoji: 'prop:elephant', x: X0E, y: EY, size: ES },
    { id: 'rab', emoji: 'prop:rabbit-chomp', x: 30, y: 60, size: 30, hidden: true },
    { id: 'leo', emoji: 'prop:leopard', x: X0L, y: LY, size: LS },
    { id: 'river', emoji: 'prop:river-side', x: 8, y: r1(91 - 0.461 * 90), size: 90, hidden: true },
    { id: 'frog', emoji: 'prop:frog', x: 18, y: 50, size: 26, hidden: true },
    { id: 'bee', emoji: 'prop:bee', ...BEE0, size: BS, float: true, flip: true },
    { id: 'patch', emoji: 'prop:mountain-flower', x: 36, y: gy(44), size: 44, hidden: true },
    { id: 'pd', emoji: H('idle'), x: PX, y: G, size: S, pivot: 'center' },
    { id: 'sb', emoji: '⚽', ...leoHead(X0L), size: SBS, float: true, pivot: 'center' },
    { id: 'bub', emoji: '🔵', x: 0, y: 0, size: 6, hidden: true, float: true, tint: 'saturate(.55) brightness(1.75) opacity(.6)' },
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** W1：熊貓球在中間，小豹、大象擠在兩邊，⚽ 飛走了 */
const W1 = (o: Over = {}) => CAST({
  pd: { emoji: H('ball'), x: PX, y: G, flip: true },
  leo: { x: W1L }, ele: { x: W1E }, bee: { ...BEE1 }, sb: { hidden: true },
  ...o,
})
/** W2：小豹繞到右邊（朝左），大象退後，左邊空出來 */
const W2 = (o: Over = {}) => W1({ leo: { x: W2L, flip: true }, ele: { x: W2E }, bee: { ...BEE2 }, ...o })

const scenes: Scenes = {
  // 大家在玩球，熊貓在看。——小豹用頭頂球、頂給大象，大象用頭頂給蜜蜂，蜜蜂頂回小豹……球從熊貓頭上飛過來飛過去，
  // 他的頭跟著轉來轉去，越轉越慢，打一個大哈欠
  play: (() => {
    const b = new Bag()
    const LH = leoHead(X0L)
    const EH = eleHead(X0E, SBR)
    const BH: Vec = { x: r1(BEE0.x + 8), y: r1(BEE0.y + 9) }
    const leo = leoP()
    const flips: number[] = []
    const look = (t: number) => { flips.push(t); b.m(mv(t, 'pd', 'flip'), mv(t, 'pd', 'hop', { amount: 1.5, dur: 0.16 })) }
    // 小豹頭上顛兩下
    b.m(mv(0.05, 'sb', 'hop', { amount: 7, dur: 0.3 }), mv(0.4, 'sb', 'hop', { amount: 7, dur: 0.3 }))
    b.m(mv(0.05, 'leo', 'squash', { amount: 0.08, dur: 0.12 }), mv(0.4, 'leo', 'squash', { amount: 0.08, dur: 0.12 }))
    b.s(0.05, 'tap').s(0.4, 'tap')
    // 一頂：飛過熊貓的頭，到大象的頭上
    const pass = (t: number, from: 'leo' | 'ele' | 'bee', p: Vec, h: number, dur: number) => {
      b.m(mv(t, from, 'hop', { amount: 3, dur: 0.18 }), mv(t, from, 'squash', { amount: 0.1, dur: 0.14 }))
      kick(b, t, dur, p, h)
      b.s(t, 'boing')
    }
    pass(0.75, 'leo', EH, 26, 0.6)
    b.m(leo.to(0.75, 'leopard-happy'), leo.to(1.2, 'leopard'))
    look(0.95)
    pass(1.4, 'ele', BH, 12, 0.5)
    look(1.6)
    b.m(mv(1.9, 'bee', 'hop', { amount: -3, dur: 0.18 }), mv(1.9, 'bee', 'tilt', { amount: 14, dur: 0.2 }))
    kick(b, 1.92, 0.42, LH, 6)
    b.s(1.92, 'tap')
    // 越傳越快，他的頭也越轉越快
    pass(2.35, 'leo', EH, 22, 0.48)
    b.m(leo.to(2.35, 'leopard-happy'), leo.to(2.7, 'leopard'))
    look(2.45)
    pass(2.85, 'ele', LH, 22, 0.48)
    look(2.95)
    pass(3.35, 'leo', EH, 22, 0.45)
    look(3.45)
    // 轉不動了：打一個大哈欠（球還在傳）
    pass(3.82, 'ele', LH, 22, 0.45)
    const YAWN = 3.85
    b.m(mv(YAWN, 'pd', 'swap', { emoji: H('yawn') }))
    b.f({ at: r2(YAWN + 0.1), kind: 'blow', actor: 'pd', dx: 6, dy: -12, to: { x: PX + 22, y: 26 }, n: 3, dur: 0.6 })
    b.s(YAWN, 'deflate')
    b.m(mv(4.55, 'pd', 'swap', { emoji: H('idle') }), mv(4.6, 'pd', 'tilt', { amount: 8, dur: 0.4 }), mv(5.0, 'pd', 'tilt', { amount: -6, dur: 0.35 }))
    // 小豹頭上顛
    for (const t of [4.35, 4.7, 5.05]) {
      b.m(mv(t, 'sb', 'hop', { amount: 6, dur: 0.3 }), mv(t, 'leo', 'squash', { amount: 0.07, dur: 0.12 }))
      b.s(t, 'tap')
    }
    b.c(frame(3.7, 0.5, viewC(1.4, 72, 50)))
    b.say(0.3, '大家在玩球，熊貓在看。')
    return scene({ duration: 5.4, bg: BG, actors: CAST(), ...b.out(), camera: [start(F0), ...b.out().camera] })
  })(),

  // 熊貓睡了，變一個球！——他站著睡著，頭一點一點，鼻涕泡泡越吹越大（球還在他頭上飛過來飛過去），
  // 啵！泡泡破掉，他縮成一顆黑白球，在原地呼呼大睡；大家還在玩，沒看到
  ball: (() => {
    const b = new Bag()
    const LH = leoHead(X0L)
    const EH = eleHead(X0E, SBR)
    const leo = leoP()
    const p: Vec = { x: PX, y: G }
    // 站著睡著，頭一點一點，泡泡越吹越大
    const D = 0.1
    b.m(mv(D, 'pd', 'swap', { emoji: H('doze') }), at0(D, 'bub', dozeBub(p, 1)), mv(r2(D + 0.02), 'bub', 'pop', { dur: 0.15 }))
    let g = 1
    for (const [t, a] of [[0.2, 8], [0.52, 11], [0.84, 14]] as const) {
      b.m(mv(t, 'pd', 'tilt', { amount: a, dur: 0.28 }))
      g *= 1.35
      b.m(mv(r2(t + 0.05), 'bub', 'scaleTo', { amount: 1.35, dur: 0.2, ease: 'out' }), to(r2(t + 0.05), 'bub', 0.2, dozeBub(p, g), { ease: 'out' }))
    }
    b.f({ at: 0.25, kind: 'zzz', actor: 'pd', dx: -4, dur: 1.0 })
    // 球從他頭上飛過去，泡泡晃一下
    const pass = (t: number, from: 'leo' | 'ele', q: Vec, h: number, dur: number) => {
      b.m(mv(t, from, 'hop', { amount: 3, dur: 0.18 }), mv(t, from, 'squash', { amount: 0.1, dur: 0.14 }))
      kick(b, t, dur, q, h)
      b.s(t, 'boing')
    }
    pass(0.3, 'leo', EH, 24, 0.55)
    b.m(leo.to(0.3, 'leopard-happy'), leo.to(0.7, 'leopard'))
    b.m(mv(0.6, 'bub', 'shake', { amount: 0.6, dur: 0.2 }))
    pass(0.95, 'ele', LH, 24, 0.5)
    // 啵！縮成一顆球
    const POP = 1.3
    b.m(mv(POP, 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: POP, kind: 'burst', ...dozeBub(p, g), emoji: '💦', n: 7, dur: 0.4, scale: 1 })
    b.s(POP, 'bubble')
    b.m(mv(POP, 'pd', 'swap', { emoji: H('ball') }), mv(POP, 'pd', 'squash', { amount: 0.22, dur: 0.22 }))
    b.f({ at: r2(POP + 0.05), kind: 'puff', x: PX, y: 77, dur: 0.45, scale: 1.1 })
    b.s(r2(POP + 0.05), 'plop')
    breathe(b, [1.9, 2.7, 3.5], 0.07)
    snore(b, 1.6, 4.3, { dx: 2 })
    // 大家還在玩，沒看到
    pass(1.6, 'leo', EH, 24, 0.55)
    b.m(leo.to(1.6, 'leopard-happy'), leo.to(2.0, 'leopard'))
    pass(2.25, 'ele', LH, 24, 0.5)
    for (const t of [2.8, 3.15, 3.5, 3.85]) {
      b.m(mv(t, 'sb', 'hop', { amount: 6, dur: 0.3 }), mv(t, 'leo', 'squash', { amount: 0.07, dur: 0.12 }))
      b.s(t, 'tap')
    }
    b.m(mv(2.9, 'bee', 'hop', { amount: 3, dur: 0.3 }), mv(3.5, 'bee', 'tilt', { amount: 12, dur: 0.3 }))
    b.c(frame(0.1, 0.4, viewC(1.55, 76, 52)), frame(1.7, 0.9, F0))
    b.say(0.3, '熊貓睡了，變一個球！')
    return scene({
      duration: 4.2, bg: BG,
      actors: CAST({ pd: { flip: true } }),
      ...b.out(), camera: [start(viewC(1.4, 72, 50)), ...b.out().camera],
    })
  })(),

  // 球飛走了！這裡有一個球！——小豹用力一頂，球飛出畫面不見了；大家抬頭等，沒有掉下來，左看右看；
  // 蜜蜂看到地上的熊貓球，飛過去比給大家看：「這裡有一個球！」小豹、大象跑過來，好開心（W1）
  lost: (() => {
    const b = new Bag()
    const leo = leoP()
    const ele = eleP()
    const bee = beeP()
    // 用力一頂：球飛出畫面
    b.m(leo.to(0.1, 'leopard-happy'), mv(0.1, 'leo', 'hop', { amount: 5, dur: 0.25 }), mv(0.1, 'leo', 'squash', { amount: 0.14, dur: 0.14 }))
    kick(b, 0.1, 0.5, { x: 178, y: -24 }, 10, 720)
    b.m(mv(0.62, 'sb', 'vanish', { dur: 0.01 }))
    b.s(0.1, 'boing').s(0.15, 'whoosh')
    // 大家抬頭看右上：等……沒有掉下來
    b.m(leo.to(0.5, 'leopard', 'R'), mv(0.5, 'leo', 'hop', { amount: 2, dur: 0.2 }))
    b.m(...ele.turn(0.4, 'elephant', 'R'), mv(0.45, 'ele', 'tilt', { amount: -8, dur: 0.5 }))
    b.m(to(0.4, 'bee', 0.3, { x: 72, y: 23 }, { ease: 'out' }))
    b.f({ at: 0.85, kind: 'sweat', actor: 'leo', dur: 0.5 }, { at: 0.9, kind: 'pop', actor: 'bee', emoji: '❓', dur: 0.5 })
    // 左看右看
    b.m(...leo.turn(1.1, 'leopard', 'L'), mv(1.1, 'leo', 'hop', { amount: 1.5, dur: 0.15 }))
    b.m(...ele.turn(1.15, 'elephant', 'L'), mv(1.15, 'ele', 'hop', { amount: 1.5, dur: 0.15 }))
    b.m(...bee.turn(1.2, 'bee', 'L'))
    b.s(1.1, 'tap')
    // 蜜蜂看到了：這裡有一個球！
    const SPOT = 1.5
    b.f({ at: SPOT, kind: 'pop', actor: 'bee', emoji: '❗', dur: 0.45 })
    b.s(SPOT, 'blip')
    b.m(...bee.turn(1.55, 'bee', 'R'), to(1.55, 'bee', 0.3, { x: 60, y: 40 }, { ease: 'out' }))
    b.m(mv(1.9, 'bee', 'hop', { amount: 3, dur: 0.2 }), mv(2.15, 'bee', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 1.95, kind: 'burst', x: PX, y: 52, emoji: '✨', n: 5, dur: 0.45, scale: 0.8 })
    // 小豹、大象跑過來
    b.m(leo.to(2.05, 'leopard', 'R'), to(2.05, 'leo', 0.3, { x: W1L, y: LY }, { ease: 'out' }))
    b.m(...ele.turn(2.1, 'elephant', 'L'), to(2.1, 'ele', 0.4, { x: W1E, y: EY }, { ease: 'out' }))
    b.f({ at: 2.2, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 }, { at: 2.3, kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.4 })
    b.s(2.05, 'tap')
    // 好開心：有球了
    b.m(leo.to(2.6, 'leopard-happy'), mv(2.6, 'leo', 'hop', { amount: 3, dur: 0.22 }), mv(2.65, 'ele', 'hop', { amount: 3, dur: 0.22 }))
    b.s(2.6, 'cheer')
    b.m(leo.to(3.0, 'leopard'), to(2.75, 'bee', 0.35, BEE1, { ease: 'inOut' }))
    // 湊過去看
    b.m(mv(3.15, 'leo', 'tilt', { amount: 8, dur: 0.45 }), mv(3.25, 'ele', 'tilt', { amount: -8, dur: 0.45 }))
    beeLoop(b, 3.1, 3.7, BEE1)
    b.m(mv(3.6, 'leo', 'hop', { amount: 1.5, dur: 0.18 }))
    snore(b, 0.2, 3.8, { dx: 2 })
    breathe(b, [0.8, 1.7, 2.6, 2.95, 3.35], 0.06)
    b.c(frame(0.12, 0.45, viewC(1.15, 92, 42)), frame(1.4, 0.4, viewC(1.45, 74, 50)), frame(2.25, 0.6, FW1))
    b.say(0.3, '球飛走了！這裡有一個球！')
    return scene({
      duration: 3.8, bg: BG,
      actors: CAST({ pd: { emoji: H('ball'), flip: true } }),
      ...b.out(), camera: [start(F0), ...b.out().camera],
    })
  })(),

  // 是豹！豹一丟，就跑過去接！——小豹揮手「我來！」，把熊貓球舉過頭，往右一丟，自己咻一聲跑得比球快、跑過去接住；
  // 再往左丟、再跑去接，越丟越高、越跑越快；最後一丟飛出畫面，他早早跑到下面等，球掉下來把他壓扁、頭暈；
  // 球從他身上滾下來，滾回中間（W1）。熊貓一直在睡。
  'toss:豹': (() => {
    const b = new Bag()
    const leo = leoP()
    const ele = eleP()
    const bee = beeP()
    const ball = new Ball()
    const XR = 108
    const XL = 30
    const top = (x: number) => liftTop(x, R)
    // 我來！
    b.m(leo.to(0.05, 'leopard-wave'), mv(0.05, 'leo', 'hop', { amount: 3, dur: 0.22 }))
    b.f({ at: 0.08, kind: 'burst', actor: 'leo', emoji: '✨', n: 6, dy: -4, dur: 0.45, scale: 0.9 })
    b.s(0.05, 'blip')
    // 大象、蜜蜂讓開
    b.m(to(0.2, 'ele', 0.4, { x: 138, y: EY }, { ease: 'out' }), to(0.2, 'bee', 0.35, { x: 140, y: 17 }, { ease: 'out' }))
    // 走到球旁邊，舉起來
    b.m(leo.to(0.45, 'leopard', 'R'), to(0.45, 'leo', 0.25, { x: 58, y: LY }, { ease: 'out' }))
    const LIFT = 0.72
    b.m(leo.to(LIFT, 'leopard-lift'))
    ball.fly(b, LIFT, r2(LIFT + 0.18), top(58), 2, 0)
    b.f({ at: r2(LIFT + 0.18), kind: 'sweat', actor: 'leo', dur: 0.4 })
    b.s(LIFT, 'tap')
    // 丟過去，自己跑得比球快，跑過去接
    const rounds: [number, number, number, number, 1 | -1][] = [
      // 丟的時間、球飛多久、多高、跑多久、往哪邊
      [0.98, 0.6, 12, 0.22, 1],
      [1.85, 0.55, 15, 0.18, -1],
      [2.6, 0.5, 18, 0.14, 1],
    ]
    for (const [t, fly, h, run, dir] of rounds) {
      const nx = dir > 0 ? XR : XL
      b.m(mv(t, 'leo', 'squash', { amount: 0.12, dur: 0.12 }))
      ball.fly(b, t, r2(t + fly), top(nx), h, 360 * dir)
      b.s(t, 'whoosh')
      b.m(leo.to(r2(t + 0.04), 'leopard-run', dir > 0 ? 'R' : 'L'), to(r2(t + 0.04), 'leo', run, { x: nx, y: LY }, { ease: 'out' }))
      b.m(leo.to(r2(t + 0.06 + run), 'leopard-lift'))
      b.m(mv(r2(t + fly), 'leo', 'squash', { amount: 0.12, dur: 0.15 }))
      b.s(r2(t + fly), 'tap')
      b.m(...bee.turn(r2(t + 0.1), 'bee', dir > 0 ? 'R' : 'L'))
    }
    // 最後一丟：飛出畫面，他早早跑到下面等
    const BIG = 3.3
    const LAND = 4.2
    const SQ: Vec = { x: XL, y: 42 }
    b.m(mv(BIG, 'leo', 'squash', { amount: 0.15, dur: 0.12 }))
    ball.fly(b, BIG, LAND, SQ, 74, -720)
    b.s(BIG, 'whoosh')
    b.m(leo.to(3.34, 'leopard-run', 'L'), to(3.34, 'leo', 0.14, { x: XL, y: LY }, { ease: 'out' }), leo.to(3.5, 'leopard-lift'))
    b.m(...bee.turn(3.4, 'bee', 'L'))
    // 等呀等：喘氣、看上面
    b.f({ at: 3.65, kind: 'sweat', actor: 'leo', dur: 0.5 }, { at: 3.9, kind: 'pop', actor: 'leo', emoji: '❓', dur: 0.45 })
    b.m(mv(3.7, 'leo', 'squash', { amount: -0.06, dur: 0.3 }), mv(4.05, 'leo', 'squash', { amount: -0.06, dur: 0.3 }))
    b.m(mv(3.6, 'ele', 'tilt', { amount: 6, dur: 0.4 }))
    // 碰！壓扁了
    b.m(leo.to(r2(LAND - 0.02), 'leopard-dizzy'), mv(r2(LAND - 0.02), 'leo', 'stretchTo', { amount: 1.35, dur: 0.08 }))
    b.f({ at: LAND, kind: 'burst', x: XL, y: 54, emoji: '💥', n: 1, dur: 0.3, scale: 1 })
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.3, do: 'shake', amount: 1.1 })
    // 大象笑翻
    b.m(ele.to(4.3, 'elephant-laugh'), mv(4.55, 'ele', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 4.35, kind: 'pop', actor: 'ele', emoji: '😆', dx: -8, dy: 10, dur: 0.6 })
    // 球從他身上滾下來，滾回中間
    ball.fly(b, 4.4, 4.68, { x: 52, y: BALL_CY }, 6, 150)
    b.m(mv(4.68, 'pd', 'squash', { amount: 0.12, dur: 0.15 }))
    b.s(4.68, 'plop')
    ball.roll(b, 4.7, 5.25, PX)
    b.m(mv(4.45, 'leo', 'stretchTo', { amount: r2(1 / 1.35), dur: 0.2, ease: 'back' }))
    b.f({ at: 4.5, kind: 'dizzy', actor: 'leo', dur: 0.75 })
    // 爬起來回去；大象、蜜蜂也回來
    b.m(leo.to(5.15, 'leopard', 'R'), to(5.18, 'leo', 0.3, { x: W1L, y: LY }, { ease: 'out' }))
    b.m(ele.to(4.85, 'elephant', 'L'), to(4.9, 'ele', 0.4, { x: W1E, y: EY }, { ease: 'out' }))
    b.m(...bee.turn(4.9, 'bee', 'R'), to(4.9, 'bee', 0.35, BEE1, { ease: 'inOut' }))
    snore(b, 0.1, 6, { dx: 2 })
    b.c(frame(0.25, 0.5, FWIDE), { at: LAND, dur: 0.4, do: 'punch', amount: 0.06, to: { x: XL, y: 60 } }, frame(5.1, 0.5, FW1))
    b.say(0.3, '豹一丟，就跑過去接！')
    return scene({ duration: 6.1, bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是象！象把熊貓丟到雲上了！——大象跳舞「我來！」，走過去用鼻子一甩，熊貓球咻一聲飛出畫面；
  // 一會兒從天上掉下來，剛好落在雲上（遠遠的、小一點），在雲上繼續睡；雲一歪，球滑下來，大象慌張地往右跑、又往左跑，
  // 碰！砸在大象的頭上，大象頭暈；球順著大象的背滾下來，滾回中間（W1）
  'toss:象': (() => {
    const b = new Bag()
    const leo = leoP()
    const ele = eleP()
    const ball = new Ball()
    // 我來！
    b.m(ele.to(0.05, 'elephant-dance'), mv(0.05, 'ele', 'hop', { amount: 3, dur: 0.22 }))
    b.f({ at: 0.08, kind: 'burst', actor: 'ele', emoji: '✨', n: 6, dy: -4, dur: 0.45, scale: 1 })
    b.s(0.05, 'blip')
    // 小豹讓開；雲飄過來
    b.m(to(0.15, 'leo', 0.3, { x: 18, y: LY }, { ease: 'out' }))
    const CL1: Vec = { x: 46, y: 42 }
    b.m(to(0.2, 'cl', 1.2, CL1, { ease: 'inOut' }))
    // 走過去，用鼻子一甩
    const EA = 104
    b.m(ele.to(0.42, 'elephant', 'L'), to(0.45, 'ele', 0.25, { x: EA, y: EY }, { ease: 'out' }))
    b.m(mv(0.75, 'ele', 'tilt', { amount: -10, dur: 0.2 }))
    const UP = 0.95
    b.m(ele.to(UP, 'elephant-dance'), mv(UP, 'ele', 'squash', { amount: -0.12, dur: 0.2 }))
    ball.fly(b, UP, 1.3, { x: 62, y: -42 }, 0, 360, 0.7)
    b.s(UP, 'whoosh')
    b.f({ at: UP, kind: 'burst', x: PX, y: 64, emoji: '💨', n: 5, dur: 0.4, scale: 0.8 })
    // 大家抬頭
    b.m(mv(1.05, 'leo', 'hop', { amount: 2, dur: 0.2 }), to(1.0, 'bee', 0.3, { x: 92, y: 20 }, { ease: 'out' }))
    b.f({ at: 1.1, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 })
    // 從天上掉下來，落在雲上
    const ON = 1.75
    const onCloud = (cx: number): Vec => ({ x: cx, y: r1(CL1.y - 0.19 * CLS + 3 - R * 0.7) })
    ball.fly(b, 1.38, ON, onCloud(CL1.x), 0, 360, 0.7, easeIn)
    b.m(mv(ON, 'cl', 'squash', { amount: 0.18, dur: 0.25 }), mv(ON, 'cl', 'hop', { amount: -3, dur: 0.3 }), mv(ON, 'pd', 'squash', { amount: 0.15, dur: 0.2 }))
    b.s(ON, 'boing')
    b.f({ at: ON, kind: 'burst', x: CL1.x, y: 26, emoji: '✨', n: 5, dur: 0.4, scale: 0.7 })
    // 在雲上睡：雲帶著他慢慢飄
    const CL2: Vec = { x: 54, y: 42 }
    b.m(to(1.95, 'cl', 1.0, CL2, { ease: 'inOut' }))
    ball.go(b, 1.95, 2.95, (k) => ({ x: lerp(CL1.x, CL2.x, k), y: onCloud(0).y }), 0, 0.7, easeInOut)
    b.m(ele.to(1.85, 'elephant', 'L'), mv(2.0, 'ele', 'tilt', { amount: 6, dur: 0.5 }))
    b.m(leo.to(2.05, 'leopard-happy'), mv(2.1, 'leo', 'hop', { amount: 2, dur: 0.2 }), mv(2.45, 'leo', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 2.1, kind: 'pop', actor: 'leo', emoji: '😆', dur: 0.6 })
    b.m(to(2.2, 'bee', 0.5, { x: 74, y: 12 }, { ease: 'inOut' }), mv(2.75, 'bee', 'hop', { amount: 2, dur: 0.2 }))
    breathe(b, [2.1, 2.6], 0.08)
    // 雲一歪：球滑下來；大象慌張地往右跑、又往左跑
    const TIP = 2.95
    b.m(mv(TIP, 'cl', 'rotateTo', { amount: 24, dur: 0.2, pivot: 'center' }))
    b.f({ at: r2(TIP + 0.05), kind: 'sweat', actor: 'cl', dur: 0.4 })
    b.s(TIP, 'slide')
    const EC = 74
    const HEAD = eleHead(EC, R)
    b.f({ at: 3.0, kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.4 })
    b.m(ele.to(3.0, 'elephant', 'R'), to(3.0, 'ele', 0.15, { x: 120, y: EY }, { ease: 'out' }))
    b.m(ele.to(3.18, 'elephant', 'L'), to(3.18, 'ele', 0.22, { x: EC, y: EY }, { ease: 'out' }))
    b.f({ at: 3.2, kind: 'sweat', actor: 'ele', dur: 0.4 })
    const BONK = 3.5
    ball.fly(b, 3.05, BONK, HEAD, 0, 200, 1, easeIn)
    // 碰！砸在大象的頭上
    b.m(mv(BONK, 'ele', 'squash', { amount: 0.22, dur: 0.22 }), mv(BONK, 'pd', 'squash', { amount: 0.12, dur: 0.18 }))
    b.f({ at: BONK, kind: 'burst', x: HEAD.x, y: r1(HEAD.y + R - 2), emoji: '💥', n: 1, dur: 0.3, scale: 1 }, { at: r2(BONK + 0.1), kind: 'dizzy', actor: 'ele', dur: 0.9 })
    b.s(BONK, 'bonk')
    b.c({ at: BONK, dur: 0.3, do: 'shake', amount: 1 })
    b.m(mv(3.3, 'cl', 'rotateTo', { amount: -24, dur: 0.3, pivot: 'center' }), to(3.6, 'cl', 1.0, CLOUD, { ease: 'inOut' }))
    // 頭上彈一下，順著背滾下來，滾回中間
    ball.fly(b, 3.58, 3.85, HEAD, 9, 0)
    ball.fly(b, 3.88, 4.25, { x: 98, y: BALL_CY }, 4, 160)
    b.m(mv(4.25, 'pd', 'squash', { amount: 0.12, dur: 0.15 }))
    b.f({ at: 4.25, kind: 'puff', x: 98, y: 77, dur: 0.4 })
    b.s(4.25, 'plop')
    ball.roll(b, 4.28, 4.85, PX)
    // 大家回去
    b.m(to(4.35, 'ele', 0.45, { x: W1E, y: EY }, { ease: 'inOut' }))
    b.m(leo.to(4.3, 'leopard', 'R'), to(4.35, 'leo', 0.35, { x: W1L, y: LY }, { ease: 'out' }))
    b.m(to(4.4, 'bee', 0.4, BEE1, { ease: 'inOut' }))
    snore(b, 0.1, 5.5, { dx: 2 })
    b.c(frame(0.15, 0.35, viewC(1.12, 80, 46)), frame(1.55, 0.35, viewC(1.3, 64, 45)), frame(2.95, 0.4, viewC(1.2, 80, 47)), frame(4.6, 0.5, FW1))
    b.say(0.3, '象把熊貓丟到雲上了！')
    return scene({ duration: 5.5, bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是蜂！蜂用屁屁一打，熊貓跳來跳去！——蜜蜂飛出來「我來！」，先用頭頂，頂不動，自己撞暈；
  // 氣得轉過身，用屁屁的針一戳——熊貓球像彈珠一樣跳來跳去：撞到小豹的頭、撞到大象的頭、彈地、把蜜蜂撞飛，
  // 最後彈一彈，停回中間（W1）。大家都頭暈，只有熊貓還在睡。
  'toss:蜂': (() => {
    const b = new Bag()
    const leo = leoP()
    const ele = eleP()
    const bee = beeP()
    const ball = new Ball()
    // 我來！
    b.m(to(0.05, 'bee', 0.25, { x: PX, y: 30 }, { ease: 'out' }), mv(0.3, 'bee', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 0.3, kind: 'burst', actor: 'bee', emoji: '✨', n: 6, dur: 0.45, scale: 0.9 })
    b.s(0.05, 'blip')
    // 大家讓開
    const LX = 18
    const EXb = 132
    b.m(to(0.1, 'leo', 0.3, { x: LX, y: LY }, { ease: 'out' }), to(0.1, 'ele', 0.35, { x: EXb, y: EY }, { ease: 'out' }))
    // 用頭頂：頂不動，自己撞暈
    b.m(to(0.45, 'bee', 0.18, { x: 54, y: 44 }, { ease: 'out' }), to(0.68, 'bee', 0.08, { x: 59.5, y: 49 }, { ease: 'in' }))
    const BUTT = 0.76
    b.f({ at: BUTT, kind: 'burst', x: 66, y: 51, emoji: '💥', n: 1, dur: 0.25, scale: 0.6 })
    b.m(mv(BUTT, 'pd', 'squash', { amount: 0.05, dur: 0.12 }))
    b.s(BUTT, 'bonk')
    b.m(bee.to(0.8, 'bee-dizzy'), to(0.8, 'bee', 0.2, { x: 48, y: 36 }, { ease: 'out' }))
    b.f({ at: 0.82, kind: 'dizzy', actor: 'bee', dur: 0.4 })
    // 氣得轉過身：用屁屁的針一戳
    b.m(bee.to(1.08, 'bee-sting', 'L'), mv(1.08, 'bee', 'hop', { amount: 2, dur: 0.15 }))
    b.s(1.08, 'blip')
    b.m(to(1.15, 'bee', 0.15, { x: 44, y: 46 }, { ease: 'out' }))
    const JAB = 1.38
    b.m(to(r2(JAB - 0.08), 'bee', 0.08, { x: 52.5, y: 52 }, { ease: 'in' }))
    b.f({ at: JAB, kind: 'burst', x: 61, y: 62, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 })
    b.s(JAB, 'boing')
    b.c({ at: JAB, dur: 0.3, do: 'punch', amount: 0.06, to: { x: 60, y: 60 } })
    b.m(to(1.45, 'bee', 0.35, { x: 94, y: 32 }, { ease: 'out' }))
    // 跳來跳去：小豹的頭
    const P1: Vec = { x: 28, y: 32 }
    ball.fly(b, 1.4, 1.68, P1, 14, -360)
    b.m(leo.to(1.68, 'leopard-dizzy'), mv(1.68, 'leo', 'squash', { amount: 0.25, dur: 0.2 }))
    b.f({ at: 1.68, kind: 'burst', x: 20, y: 44, emoji: '💥', n: 1, dur: 0.25, scale: 0.8 }, { at: 1.75, kind: 'dizzy', actor: 'leo', dur: 1.4 })
    b.s(1.68, 'bonk')
    // 大象的頭
    const P2: Vec = { x: 116, y: 30 }
    ball.fly(b, 1.7, 2.05, P2, 16, 360)
    b.m(ele.to(2.05, 'elephant-knot'), mv(2.05, 'ele', 'squash', { amount: 0.2, dur: 0.2 }))
    b.f({ at: 2.05, kind: 'burst', x: 124, y: 42, emoji: '💥', n: 1, dur: 0.25, scale: 0.8 }, { at: 2.1, kind: 'sweat', actor: 'ele', dur: 0.8 })
    b.s(2.05, 'bonk')
    b.c({ at: 2.05, dur: 0.25, do: 'shake', amount: 0.8 })
    // 彈地
    ball.fly(b, 2.07, 2.27, { x: 106, y: BALL_CY }, 3, 200)
    b.m(mv(2.27, 'pd', 'squash', { amount: 0.18, dur: 0.12 }))
    b.f({ at: 2.27, kind: 'puff', x: 106, y: 77, dur: 0.35 })
    b.s(2.27, 'tap')
    // 把蜜蜂撞飛
    const P4: Vec = { x: 88, y: 46 }
    ball.fly(b, 2.29, 2.52, P4, 10, -270)
    b.m(bee.to(2.52, 'bee-dizzy', 'R'), to(2.52, 'bee', 0.4, { x: 132, y: 23 }, { ease: 'out' }), mv(2.52, 'bee', 'rotateTo', { amount: 360, dur: 0.4, pivot: 'center' }))
    b.f({ at: 2.52, kind: 'burst', x: 92, y: 38, emoji: '💥', n: 1, dur: 0.25, scale: 0.7 }, { at: 2.95, kind: 'dizzy', actor: 'bee', dur: 0.6 })
    b.s(2.52, 'bonk')
    // 彈一彈，停回中間
    ball.fly(b, 2.54, 2.78, { x: 70, y: BALL_CY }, 6, -160)
    b.m(mv(2.78, 'pd', 'squash', { amount: 0.16, dur: 0.12 }))
    b.f({ at: 2.78, kind: 'puff', x: 70, y: 77, dur: 0.35 })
    b.s(2.78, 'tap')
    ball.fly(b, 2.8, 3.08, { x: 80, y: BALL_CY }, 10, 120)
    b.m(mv(3.08, 'pd', 'squash', { amount: 0.12, dur: 0.12 }))
    b.s(3.08, 'tap')
    ball.fly(b, 3.1, 3.28, { x: 77, y: BALL_CY }, 4, 40)
    ball.roll(b, 3.3, 3.6, PX)
    // 大家慢慢回來
    b.m(leo.to(3.35, 'leopard', 'R'), to(3.4, 'leo', 0.35, { x: W1L, y: LY }, { ease: 'out' }))
    b.m(ele.to(3.3, 'elephant', 'L'), to(3.35, 'ele', 0.4, { x: W1E, y: EY }, { ease: 'out' }))
    b.m(bee.to(3.45, 'bee', 'R'), to(3.45, 'bee', 0.4, BEE1, { ease: 'inOut' }))
    snore(b, 0.1, 1.2, { dx: 2 })
    snore(b, 3.3, 4.4, { dx: 2 })
    b.c(frame(0.2, 0.4, FWIDE), frame(3.45, 0.5, FW1))
    b.say(0.3, '蜂用屁屁一打，熊貓跳來跳去！')
    return scene({ duration: 4.4, bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 這個球會睡！是熊貓！——小豹又要去舉球，球打一個大呼（zzz 好大），鼻涕泡泡越吹越大；
  // 蜜蜂湊過去看，泡泡在牠臉上啵一聲破掉，大家嚇一跳；小豹繞到球的另一邊，大家退開一點，瞪著這顆會睡的球（W2）
  snore: (() => {
    const b = new Bag()
    const leo = leoP()
    const ele = eleP()
    const bee = beeP()
    // 小豹又要去舉球
    b.m(to(0.05, 'leo', 0.25, { x: 54, y: LY }, { ease: 'out' }))
    // 呼——！好大一聲
    const SN = 0.3
    b.m(mv(SN, 'pd', 'squash', { amount: -0.14, dur: 0.45 }))
    b.f({ at: SN, kind: 'zzz', actor: 'pd', dx: 2, dur: 1.4, scale: 1.6 })
    b.s(SN, 'deflate')
    b.m(leo.to(0.45, 'leopard-brake', 'R'), mv(0.45, 'leo', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 0.47, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 })
    b.s(0.45, 'blip')
    // 鼻涕泡泡越吹越大
    const B0 = 0.55
    b.m(at0(B0, 'bub', ballBub(1)), mv(r2(B0 + 0.02), 'bub', 'pop', { dur: 0.15 }))
    let g = 1
    for (const [t, k] of [[0.7, 1.4], [0.95, 1.4], [1.2, 1.4], [1.42, 1.25]] as const) {
      g *= k
      b.m(mv(t, 'bub', 'scaleTo', { amount: k, dur: 0.2, ease: 'out' }), to(t, 'bub', 0.2, ballBub(g), { ease: 'out' }))
      b.m(mv(t, 'pd', 'squash', { amount: -0.05, dur: 0.2 }))
    }
    // 大象退一步，蜜蜂湊過去看
    b.m(to(0.6, 'ele', 0.3, { x: 124, y: EY }, { ease: 'out' }))
    b.m(...bee.turn(0.8, 'bee', 'L'), to(0.8, 'bee', 0.5, { x: 102, y: 44 }, { ease: 'inOut' }))
    b.f({ at: 1.3, kind: 'pop', actor: 'bee', emoji: '❓', dur: 0.35 })
    // 啵！破在蜜蜂臉上
    const POP = 1.62
    const big = ballBub(g)
    b.m(mv(POP, 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: POP, kind: 'burst', ...big, emoji: '💦', n: 8, dur: 0.45, scale: 1.1 })
    b.s(POP, 'bubble')
    b.m(bee.to(POP, 'bee-dizzy', 'R'), to(POP, 'bee', 0.35, { x: 118, y: 40 }, { ease: 'out' }), mv(POP, 'bee', 'rotateTo', { amount: 360, dur: 0.35, pivot: 'center' }))
    b.m(mv(r2(POP + 0.02), 'leo', 'hop', { amount: 4, dur: 0.22 }), mv(r2(POP + 0.05), 'ele', 'hop', { amount: 4, dur: 0.22 }))
    b.f({ at: r2(POP + 0.05), kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.45 }, { at: r2(POP + 0.1), kind: 'sweat', actor: 'leo', dur: 0.5 })
    b.c({ at: POP, dur: 0.3, do: 'punch', amount: 0.06, to: { x: 90, y: 56 } })
    b.m(mv(1.75, 'pd', 'squash', { amount: 0.06, dur: 0.3 }))
    snore(b, 1.8, 4.0, { dx: 2 })
    // 小豹繞到另一邊；大家退開一點，瞪著這顆會睡的球
    b.m(leo.to(2.1, 'leopard', 'R'), to(2.12, 'leo', 0.5, { x: W2L, y: LY }, { ease: 'inOut' }))
    b.m(...leo.turn(2.7, 'leopard', 'L'), mv(2.7, 'leo', 'hop', { amount: 2, dur: 0.18 }))
    b.m(to(2.2, 'ele', 0.35, { x: W2E, y: EY }, { ease: 'out' }))
    b.m(bee.to(2.25, 'bee', 'R'), to(2.3, 'bee', 0.6, BEE2, { ease: 'inOut' }))
    b.f({ at: 2.95, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 }, { at: 3.05, kind: 'pop', actor: 'bee', emoji: '❗', dur: 0.4 })
    b.m(mv(2.95, 'ele', 'tilt', { amount: -8, dur: 0.4 }), mv(3.05, 'bee', 'hop', { amount: 3, dur: 0.2 }))
    breathe(b, [2.6, 2.95, 3.35], 0.06)
    b.m(mv(3.2, 'leo', 'tilt', { amount: 8, dur: 0.4 }), mv(3.4, 'ele', 'tilt', { amount: -6, dur: 0.4 }))
    beeLoop(b, 3.25, 3.85, BEE2)
    b.c(frame(0.35, 0.45, viewC(1.45, 86, 52)), frame(2.0, 0.8, FW2))
    b.say(0.3, '這個球會睡！是熊貓！')
    return scene({ duration: 3.9, bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是花！真的球在花裡！——左邊冒出一叢花，蜜蜂鑽進去，花叢一直晃、花瓣亂飛；蜜蜂抱著足球飛出來，好重、滿頭汗，
  // 飛到小豹頭上一放，小豹舉起來接住；大家歡呼（E）
  'find:花': (() => {
    const b = new Bag()
    const leo = leoP('leopard', true)
    const ele = eleP()
    const bee = beeP()
    const PATCH: Vec = { x: 36, y: gy(44) }
    b.m(mv(0.1, 'patch', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'burst', x: PATCH.x, y: 60, emoji: '🌼', n: 6, dur: 0.5, scale: 0.9 })
    b.s(0.1, 'poof')
    // 蜜蜂鑽進去
    // 頭先鑽進去，屁屁卡在外面扭來扭去
    const IN: Vec = { x: 38, y: 57 }
    b.m(...bee.turn(0.35, 'bee', 'L'), to(0.38, 'bee', 0.32, IN, { ease: 'in' }), mv(0.38, 'bee', 'rotateTo', { amount: -100, dur: 0.3, pivot: 'center' }))
    b.s(0.7, 'slide')
    // 花叢一直晃、花瓣亂飛
    for (const t of [0.78, 1.05, 1.32]) {
      b.m(mv(t, 'patch', 'shake', { amount: 1.8, dur: 0.22 }), mv(t, 'patch', 'squash', { amount: -0.06, dur: 0.2 }), mv(t, 'bee', 'shake', { amount: 2.5, dur: 0.22 }))
      b.f({ at: t, kind: 'burst', x: r1(PATCH.x + (t > 1 ? 6 : -6)), y: 58, emoji: t > 1 ? '🌸' : '🌼', n: 4, dur: 0.4, scale: 0.7 })
      b.s(t, 'tap')
    }
    b.f({ at: 0.9, kind: 'pop', actor: 'leo', emoji: '❓', dur: 0.4 })
    b.m(mv(0.95, 'ele', 'tilt', { amount: -6, dur: 0.4 }))
    // 抱著足球飛出來
    const OUT = 1.55
    const carry = (p: Vec): Vec => ({ x: r1(p.x + 2), y: r1(p.y + 12.5) })
    const B1: Vec = { x: 34, y: 34 }
    b.m(bee.to(OUT, 'bee-carry'), mv(OUT, 'bee', 'rotateTo', { amount: 100, dur: 0.15, pivot: 'center' }), to(OUT, 'bee', 0.4, B1, { ease: 'out' }))
    b.m(at0(r2(OUT - 0.02), 'sb', carry(IN)), mv(OUT, 'sb', 'pop', { dur: 0.12 }), to(OUT, 'sb', 0.4, carry(B1), { ease: 'out' }))
    b.f({ at: OUT, kind: 'burst', x: PATCH.x, y: 60, emoji: '✨', n: 7, dur: 0.5, scale: 1 }, { at: r2(OUT + 0.3), kind: 'sweat', actor: 'bee', dur: 0.6 })
    b.s(OUT, 'boing')
    // 好重：一顛一顛飛到小豹那邊
    const HAND = liftTop(W2L, SBR)
    const B2: Vec = { x: r1(HAND.x - 2), y: r1(HAND.y - 16.5 - 4) }
    const path = (k: number): Vec => ({ x: lerp(B1.x, B2.x, k), y: lerp(B1.y, B2.y, k) + 3 * Math.sin(k * Math.PI * 4) })
    track(b, 'bee', 2.0, 2.65, (t) => path((t - 2.0) / 0.65))
    track(b, 'sb', 2.0, 2.65, (t) => carry(path((t - 2.0) / 0.65)))
    // 小豹舉手接
    b.m(leo.to(2.35, 'leopard-lift'), mv(2.35, 'leo', 'hop', { amount: 2, dur: 0.18 }))
    const DROP = 2.7
    b.m(to(DROP, 'sb', 0.12, HAND, { ease: 'in' }), mv(r2(DROP + 0.12), 'leo', 'squash', { amount: 0.08, dur: 0.12 }))
    b.s(r2(DROP + 0.12), 'tap')
    // 大家歡呼
    const YAY = 2.95
    b.m(bee.to(YAY, 'bee', 'R'), to(YAY, 'bee', 0.45, BEE2, { ease: 'inOut', arc: 6 }))
    for (const t of [YAY, 3.35]) b.m(mv(t, 'leo', 'hop', { amount: 3, dur: 0.25 }), mv(t, 'sb', 'hop', { amount: 3, dur: 0.25 }))
    b.m(ele.to(YAY, 'elephant-dance'), mv(r2(YAY + 0.05), 'ele', 'hop', { amount: 3, dur: 0.25 }), mv(3.4, 'ele', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: YAY, kind: 'burst', x: 104, y: 22, emoji: '🎉', n: 7, dur: 0.8, scale: 1.1 })
    b.s(YAY, 'cheer')
    // 熊貓動了一下
    b.m(mv(3.55, 'pd', 'shake', { amount: 0.8, dur: 0.25 }))
    b.m(mv(3.75, 'leo', 'hop', { amount: 3, dur: 0.25 }), mv(3.75, 'sb', 'hop', { amount: 3, dur: 0.25 }), mv(3.8, 'ele', 'hop', { amount: 3, dur: 0.25 }), mv(3.7, 'bee', 'hop', { amount: 3, dur: 0.25 }))
    snore(b, 0.1, 4.1, { dx: 2 })
    b.c(frame(0.1, 0.5, viewC(1.75, 42, 57)), frame(1.6, 0.35, viewC(1.35, 56, 46)), frame(2.15, 0.5, viewC(1.3, 90, 47)), frame(3.0, 0.5, FW2))
    b.say(0.3, '是花！真的球在花裡！')
    return scene({ duration: 4.1, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是河！河裡沒有球，是蛙！——左邊冒出一條河，小豹衝過去撲通跳下去；水裡冒泡泡……他舉著一顆綠綠圓圓的東西冒出來，好得意——
  // 是青蛙！青蛙一跳，跳到熊貓球的頭上坐著呱呱叫（熊貓還在睡）；小豹爬上岸，濕答答地發抖；青蛙跳回河裡，河不見了，
  // 小豹甩甩水走回去（W2）
  'find:河': (() => {
    const b = new Bag()
    const leo = leoP('leopard', true)
    const ele = eleP()
    b.m(mv(0.1, 'river', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'burst', x: 18, y: 72, emoji: '💦', n: 6, dur: 0.5, scale: 0.9 })
    b.s(0.1, 'splash')
    // 衝過去，撲通跳下去
    b.m(leo.to(0.35, 'leopard-run', 'L'), to(0.35, 'leo', 0.3, { x: 50, y: LY }, { ease: 'in' }))
    const DIVE = 0.95
    b.m(to(0.68, 'leo', r2(DIVE - 0.68), { x: 22, y: LY + 30 }, { arc: 14, ease: 'in' }), mv(0.68, 'leo', 'rotateTo', { amount: -30, dur: 0.27 }))
    b.f({ at: DIVE, kind: 'burst', x: 22, y: 70, emoji: '💦', n: 9, dur: 0.55, scale: 1.3 })
    b.s(DIVE, 'splash')
    b.c({ at: DIVE, dur: 0.3, do: 'shake', amount: 0.8 })
    b.m(mv(r2(DIVE + 0.05), 'leo', 'rotateTo', { amount: 30, dur: 0.05 }))
    // 水裡冒泡泡
    for (const t of [1.15, 1.4]) b.f({ at: t, kind: 'burst', x: 22, y: 71, emoji: '💧', n: 3, dur: 0.35, scale: 0.5 })
    b.s(1.15, 'bubble')
    b.m(to(0.9, 'ele', 0.4, { x: 122, y: EY }, { ease: 'out' }))
    b.f({ at: 1.3, kind: 'pop', actor: 'ele', emoji: '❓', dur: 0.45 })
    // 舉著一顆綠綠圓圓的東西冒出來
    const UP = 1.65
    const DY = 12.4
    const FROG_ON: Vec = { x: 20, y: 50.5 }
    b.m(leo.to(UP, 'leopard-lift'), at0(UP, 'leo', { x: 22, y: LY + 30 }), to(r2(UP + 0.02), 'leo', 0.25, { x: 22, y: LY + DY }, { ease: 'out' }))
    b.m(at0(UP, 'frog', { x: FROG_ON.x, y: FROG_ON.y + 18 }), mv(r2(UP + 0.02), 'frog', 'pop', { dur: 0.1 }), to(r2(UP + 0.02), 'frog', 0.25, FROG_ON, { ease: 'out' }))
    b.f({ at: r2(UP + 0.05), kind: 'burst', x: 22, y: 70, emoji: '💦', n: 6, dur: 0.45, scale: 1 })
    b.s(UP, 'splash')
    b.m(mv(2.0, 'leo', 'hop', { amount: 2, dur: 0.2 }), mv(2.0, 'frog', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 2.0, kind: 'burst', ...FROG_ON, emoji: '✨', n: 5, dur: 0.4, scale: 0.7 })
    // 是青蛙！呱
    b.m(mv(2.25, 'frog', 'squash', { amount: -0.15, dur: 0.25 }))
    b.f({ at: 2.25, kind: 'zzz', actor: 'frog', emoji: '🎵', dx: 4, dur: 0.8 })
    b.s(2.25, 'boing')
    b.f({ at: 2.35, kind: 'pop', actor: 'leo', emoji: '❗', dx: 4, dur: 0.4 })
    // 青蛙一跳，坐到熊貓球的頭上
    const HOP = 2.5
    const ON_BALL: Vec = { x: 76, y: r1(BALL_CY - R + 3 - 0.461 * 26) }
    b.m(mv(HOP, 'frog', 'swap', { emoji: 'prop:frog-jump' }), mv(HOP, 'frog', 'flip'), to(HOP, 'frog', 0.35, ON_BALL, { arc: 14, ease: 'linear' }))
    b.m(mv(r2(HOP + 0.35), 'frog', 'swap', { emoji: 'prop:frog' }), mv(r2(HOP + 0.35), 'frog', 'squash', { amount: 0.18, dur: 0.18 }), mv(r2(HOP + 0.36), 'pd', 'squash', { amount: 0.08, dur: 0.15 }))
    b.s(r2(HOP + 0.35), 'plop')
    b.m(mv(3.05, 'frog', 'squash', { amount: -0.15, dur: 0.25 }))
    b.f({ at: 3.05, kind: 'zzz', actor: 'frog', emoji: '🎵', dx: 4, dur: 0.7 })
    b.s(3.05, 'boing')
    // 小豹爬上岸，濕答答地發抖
    const WET = 2.75
    b.m(leo.to(WET, 'leopard-wet'), to(WET, 'leo', 0.3, { x: 50, y: LY }, { arc: 8, ease: 'out' }))
    b.f({ at: r2(WET + 0.3), kind: 'burst', actor: 'leo', emoji: '💧', n: 5, dur: 0.5, scale: 0.6 })
    for (const t of [3.1, 3.35]) b.m(mv(t, 'leo', 'shake', { amount: 1, dur: 0.2 }))
    b.s(3.1, 'tap')
    // 大象、蜜蜂笑
    b.m(ele.to(2.9, 'elephant-laugh'), mv(3.2, 'ele', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 2.95, kind: 'pop', actor: 'ele', emoji: '😆', dx: -8, dy: 10, dur: 0.6 })
    b.m(mv(3.0, 'bee', 'hop', { amount: 3, dur: 0.2 }), mv(3.3, 'bee', 'hop', { amount: 3, dur: 0.2 }))
    // 青蛙跳回河裡，河不見了
    const BACK = 3.45
    b.m(mv(BACK, 'frog', 'swap', { emoji: 'prop:frog-jump' }), mv(BACK, 'frog', 'flip'), to(BACK, 'frog', 0.35, { x: 16, y: 80 }, { arc: 12, ease: 'linear' }), mv(r2(BACK + 0.36), 'frog', 'vanish', { dur: 0.01 }))
    b.f({ at: r2(BACK + 0.36), kind: 'burst', x: 16, y: 72, emoji: '💦', n: 6, dur: 0.45, scale: 0.9 })
    b.s(r2(BACK + 0.36), 'splash')
    b.m(mv(4.0, 'river', 'vanish', { dur: 0.25 }))
    b.f({ at: 4.0, kind: 'puff', x: 18, y: 78, dur: 0.45, scale: 1.2 })
    // 甩甩水，走回去
    b.m(leo.to(3.95, 'leopard', 'R'), mv(3.95, 'leo', 'spin', { dur: 0.3, pivot: 'center' }))
    b.f({ at: 3.95, kind: 'burst', actor: 'leo', emoji: '💦', n: 7, dur: 0.4, scale: 0.9 })
    b.m(to(4.3, 'leo', 0.4, { x: W2L, y: LY }, { ease: 'inOut' }), ...leo.turn(4.75, 'leopard', 'L'))
    b.m(ele.to(3.9, 'elephant', 'L'), to(4.0, 'ele', 0.4, { x: W2E, y: EY }, { ease: 'inOut' }))
    snore(b, 0.1, 5.3, { dx: 2 })
    b.c(frame(0.1, 0.5, viewC(1.25, 64, 49)), frame(4.15, 0.5, FW2))
    b.say(0.3, '是河！河裡沒有球，是蛙！')
    return scene({ duration: 5.3, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是田！田裡沒有球，是兔！——左邊冒出一塊田，大象走過去用鼻子挖呀挖、泥巴亂飛；鼻子抓到了，用力拔、再用力拔——
  // 拔出來的是一隻正在啃紅蘿蔔的兔子，咻一聲飛到大象頭上坐著繼續啃；兔子跳走了，田不見了，大象走回去（W2）
  'find:田': (() => {
    const b = new Bag()
    const leo = leoP('leopard', true)
    const ele = eleP()
    b.m(mv(0.1, 'field', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'burst', x: 22, y: 66, emoji: 'prop:clod', n: 6, dur: 0.5, scale: 0.8 })
    b.s(0.1, 'poof')
    // 大象走過去
    const EF = 47
    b.m(to(0.35, 'ele', 0.6, { x: EF, y: EY }, { ease: 'inOut' }))
    b.m(to(0.4, 'bee', 0.5, { x: 100, y: 24 }, { ease: 'inOut' }))
    const TIP = eleTrunk(EF)
    // 挖呀挖
    for (const t of [1.05, 1.3, 1.55]) {
      b.m(mv(t, 'ele', 'tilt', { amount: -14, dur: 0.22 }))
      b.f({ at: r2(t + 0.1), kind: 'burst', x: TIP.x, y: 70, emoji: 'prop:clod', n: 4, dur: 0.35, scale: 0.6 })
      b.s(r2(t + 0.1), 'tap')
    }
    // 抓到了：用力拔、再用力拔
    for (const t of [1.85, 2.15]) {
      b.m(mv(t, 'ele', 'tilt', { amount: 16, dur: 0.25 }), mv(t, 'ele', 'squash', { amount: -0.08, dur: 0.25 }), mv(t, 'field', 'shake', { amount: 1, dur: 0.25 }))
      b.s(t, 'slide')
    }
    b.f({ at: 1.9, kind: 'sweat', actor: 'ele', dur: 0.6 })
    // 啵！拔出來的是兔子
    const POP = 2.45
    const RAB_ON: Vec = eleHead(EF, 0.461 * 30 - 2)
    b.m(at0(r2(POP - 0.02), 'rab', { x: TIP.x, y: 70 }), mv(POP, 'rab', 'pop', { dur: 0.12 }), to(POP, 'rab', 0.4, RAB_ON, { arc: 16, ease: 'linear' }))
    b.m(mv(POP, 'ele', 'squash', { amount: 0.1, dur: 0.15 }))
    b.f({ at: POP, kind: 'burst', x: TIP.x, y: 70, emoji: 'prop:clod', n: 7, dur: 0.5, scale: 0.9 })
    b.s(POP, 'poof')
    b.m(mv(r2(POP + 0.4), 'rab', 'squash', { amount: 0.18, dur: 0.18 }), mv(r2(POP + 0.42), 'ele', 'squash', { amount: 0.08, dur: 0.15 }))
    b.s(r2(POP + 0.4), 'plop')
    b.f({ at: r2(POP + 0.45), kind: 'pop', actor: 'ele', emoji: '❗', dx: -4, dur: 0.4 })
    // 坐在大象頭上啃紅蘿蔔
    for (const t of [3.0, 3.25, 3.5]) {
      b.m(mv(t, 'rab', 'squash', { amount: 0.1, dur: 0.14 }))
      b.s(t, 'crack')
    }
    b.f({ at: 3.0, kind: 'burst', x: r1(RAB_ON.x - 5), y: r1(RAB_ON.y + 2), emoji: '🥕', n: 3, dur: 0.4, scale: 0.4 })
    b.m(leo.to(2.95, 'leopard-happy'), mv(3.0, 'leo', 'hop', { amount: 2, dur: 0.2 }), mv(3.35, 'leo', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 3.0, kind: 'pop', actor: 'leo', emoji: '😆', dx: -6, dy: 8, dur: 0.6 })
    b.m(mv(3.1, 'bee', 'hop', { amount: 3, dur: 0.2 }), mv(3.4, 'bee', 'hop', { amount: 3, dur: 0.2 }))
    // 兔子跳走了
    const AWAY = 3.75
    b.m(mv(AWAY, 'rab', 'swap', { emoji: 'prop:rabbit-hop' }), to(AWAY, 'rab', 0.45, { x: -16, y: 62 }, { arc: 10, ease: 'linear' }), mv(r2(AWAY + 0.46), 'rab', 'vanish', { dur: 0.01 }))
    b.s(AWAY, 'boing')
    b.m(mv(4.0, 'field', 'vanish', { dur: 0.25 }))
    b.f({ at: 4.0, kind: 'burst', x: 22, y: 66, emoji: 'prop:clod', n: 5, dur: 0.45, scale: 0.7 })
    // 大家回去
    b.m(leo.to(4.05, 'leopard', 'L'))
    b.m(to(4.1, 'ele', 0.6, { x: W2E, y: EY }, { ease: 'inOut' }))
    b.m(to(4.15, 'bee', 0.5, BEE2, { ease: 'inOut' }))
    snore(b, 0.1, 5.3, { dx: 2 })
    b.c(frame(0.1, 0.5, viewC(1.15, 76, 47)), frame(0.95, 0.5, viewC(1.35, 52, 47)), frame(4.1, 0.6, FW2))
    b.say(0.3, '是田！田裡沒有球，是兔！')
    return scene({ duration: 5.3, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 熊貓起來了，不知道大家笑什麼！——大家一歡呼，球攤開來，熊貓坐起來揉眼睛：什麼？左看右看；
  // 小豹把足球丟給他，大家哈哈大笑；他也跟著笑……笑著笑著打一個哈欠，又縮成一顆球。
  // 小豹要去拿球——舉起來的又是熊貓！大家笑翻
  end: (() => {
    const b = new Bag()
    const leo = leoP('leopard-lift', true)
    const ele = eleP('elephant-dance')
    const bee = beeP()
    const ball = new Ball()
    const HAND = liftTop(W2L, SBR)
    // 還在歡呼
    b.m(mv(0.1, 'leo', 'hop', { amount: 3, dur: 0.25 }), mv(0.1, 'sb', 'hop', { amount: 3, dur: 0.25 }), mv(0.15, 'ele', 'hop', { amount: 3, dur: 0.25 }))
    // 球攤開來，坐起來揉眼睛
    b.m(mv(0.35, 'pd', 'shake', { amount: 1, dur: 0.25 }))
    const UP = 0.6
    b.m(mv(UP, 'pd', 'swap', { emoji: H('wake') }), mv(UP, 'pd', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: UP, kind: 'puff', x: PX, y: 77, dur: 0.4 })
    b.s(UP, 'plop')
    // 大家停下來看他
    b.m(ele.to(0.85, 'elephant', 'L'), mv(0.85, 'ele', 'hop', { amount: 2, dur: 0.18 }), to(0.4, 'bee', 0.4, { x: 56, y: 36 }, { ease: 'inOut' }))
    b.f({ at: 0.85, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 }, { at: 0.9, kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.4 })
    b.s(0.85, 'blip')
    // 什麼？左看右看
    b.m(mv(1.25, 'pd', 'flip'), mv(1.25, 'pd', 'hop', { amount: 1.5, dur: 0.16 }), mv(1.65, 'pd', 'flip'), mv(1.65, 'pd', 'hop', { amount: 1.5, dur: 0.16 }))
    b.f({ at: 1.3, kind: 'pop', actor: 'pd', emoji: '❓', dx: 6, dur: 0.8 })
    // 小豹把足球丟給他
    const LAP: Vec = { x: 70, y: 67 }
    kick(b, 1.85, 0.4, LAP, 12, -360)
    b.m(leo.to(2.3, 'leopard-happy'), mv(r2(2.25), 'pd', 'squash', { amount: 0.1, dur: 0.15 }))
    b.s(1.85, 'boing').s(2.25, 'tap')
    // 大家哈哈大笑
    const HA = 2.3
    b.m(ele.to(HA, 'elephant-laugh'))
    for (const [id, ts] of [['leo', [2.4, 2.85, 3.3]], ['ele', [2.45, 2.9, 3.35]], ['bee', [2.35, 2.8, 3.25]]] as const) for (const t of ts) b.m(mv(t, id, 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: 2.35, kind: 'pop', actor: 'leo', emoji: '😆', dur: 0.7 }, { at: 2.5, kind: 'pop', actor: 'ele', emoji: '😆', dx: -8, dy: 10, dur: 0.7 }, { at: 2.65, kind: 'pop', actor: 'bee', emoji: '😆', dur: 0.7 })
    b.s(HA, 'cheer')
    // 他也跟著笑；足球滾到旁邊
    const LOL = 2.9
    b.m(mv(LOL, 'pd', 'swap', { emoji: H('laugh') }), mv(r2(LOL + 0.3), 'pd', 'hop', { amount: 2, dur: 0.2 }), mv(r2(LOL + 0.65), 'pd', 'hop', { amount: 2, dur: 0.2 }))
    const SB_GROUND: Vec = { x: 50, y: r1(77 - SBR) }
    b.m(to(LOL, 'sb', 0.4, SB_GROUND, { arc: 4, ease: 'out' }), mv(LOL, 'sb', 'rotateTo', { amount: -300, dur: 0.4, pivot: 'center' }))
    // 打一個哈欠……又縮成一顆球
    const YAWN = 3.75
    b.m(mv(YAWN, 'pd', 'swap', { emoji: H('yawn') }))
    b.f({ at: r2(YAWN + 0.1), kind: 'blow', actor: 'pd', dx: -6, dy: -12, to: { x: PX - 20, y: 28 }, n: 3, dur: 0.5 })
    b.s(YAWN, 'deflate')
    const CURL = 4.25
    b.m(mv(CURL, 'pd', 'swap', { emoji: H('ball') }), mv(CURL, 'pd', 'squash', { amount: 0.2, dur: 0.2 }))
    b.f({ at: CURL, kind: 'puff', x: PX, y: 77, dur: 0.4 })
    b.s(CURL, 'plop')
    snore(b, 4.35, 6.2, { dx: 2 })
    // 小豹要去拿球——舉起來的又是熊貓！
    b.m(leo.to(4.4, 'leopard', 'L'), to(4.45, 'leo', 0.3, { x: 96, y: LY }, { ease: 'out' }))
    const LIFT = 4.85
    b.m(leo.to(LIFT, 'leopard-lift'))
    ball.fly(b, LIFT, r2(LIFT + 0.2), liftTop(96, R), 3, 0)
    b.f({ at: r2(LIFT + 0.25), kind: 'sweat', actor: 'leo', dur: 0.5 })
    b.s(LIFT, 'tap')
    b.f({ at: 5.15, kind: 'pop', actor: 'ele', emoji: '😆', dx: -8, dy: 10, dur: 0.6 }, { at: 5.2, kind: 'pop', actor: 'bee', emoji: '😆', dur: 0.6 })
    for (const [id, ts] of [['ele', [5.15, 5.55, 5.95]], ['bee', [5.2, 5.6, 6.0]]] as const) for (const t of ts) b.m(mv(t, id, 'hop', { amount: 3, dur: 0.25 }))
    b.s(5.15, 'cheer')
    b.m(mv(5.45, 'leo', 'hop', { amount: 1.5, dur: 0.2 }), mv(5.45, 'pd', 'hop', { amount: 1.5, dur: 0.2 }), mv(5.85, 'leo', 'hop', { amount: 1.5, dur: 0.2 }), mv(5.85, 'pd', 'hop', { amount: 1.5, dur: 0.2 }))
    b.c(frame(0.4, 0.5, viewC(1.5, 82, 52)), frame(2.2, 0.6, viewC(1.2, 86, 47)))
    b.say(0.3, '熊貓起來了，不知道大家笑什麼！')
    return scene({
      duration: 6.3, bg: BG,
      actors: W2({
        leo: { emoji: 'prop:leopard-lift', x: W2L, y: gy(r2(LS / LEO_OLD)), size: r2(LS / LEO_OLD), flip: true },
        ele: { emoji: 'prop:elephant-dance', x: W2E, y: gy(r2(ES * ELE_NEW)), size: r2(ES * ELE_NEW) },
        sb: { hidden: false, ...HAND },
        patch: { hidden: false },
      }),
      ...b.out(), camera: [start(FW2), ...b.out().camera],
    })
  })(),
}

export default scenes
