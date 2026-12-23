import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 熊貓球下山：熊貓（hero:sleepanda）的第一本。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 舞台：開滿花的綠色小山（props-36 mountain-flower 放大、沉到地板下面，只露山頂），熊貓站在山頂上；
// 他睡著縮成球，順著山坡滾到地上，接下來鏡頭「跟著球走」：球在畫面上幾乎不動、原地轉，
// 樹、草叢、花、石頭（DEC）一直往左退，看起來就是球一直往右滾下山。第一題的動物也是地上的東西，一樣跟著往左退。
//
// 會滾的東西（熊貓的 ball、龜殼）圖的中心不是球心：轉的時候照角度把位置補回來（rollTrack），球才是貼著地滾、不會一顛一顛。
//
// 站位（接戲靠這幾個數字）：
// E1（sleepy 結尾＝ball 開頭）：站在山頂 onHill(X1) 打瞌睡（doze、翻面朝右），鼻涕泡泡很大。
// W1（ball 結尾，等「＿快跑」，牛龜蛇演完都回到這裡）：球在 (WX, G)、轉的角度是 360 的倍數，DEC 在各自的 x0。
// W2（stop 結尾，等「用＿叫他起來」，燈、糖演完回到這裡）：仰躺打呼（sleep、不翻面）在 (PX2, G)；DEC 停在 decStop。
// E5（wake:竹 結尾＝friends 開頭）：竹子吃光了，朝右捧著肚子笑（laugh、翻面）在 (MX, G)，竹子藏起來。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 大晴天的山坡：藍天、綠草地（白色的熊貓、橘色睡衣在藍天前看得清楚） */
const BG = { top: '#5AA6E6', bottom: '#D4EEFB', floor: '#8CC860', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const easeIn = (k: number) => k * k
const easeOut = (k: number) => 1 - (1 - k) * (1 - k)
/** 一開始在畫面右邊外面，0.4 秒內滑進來（不要原地長出來） */
const slideIn = (t: number) => 58 * (1 - easeOut(clamp01((t - 0.02) / 0.38)))
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k))
const rad = (deg: number) => (deg * Math.PI) / 180

// —— 熊貓：size 40（站姿高約 34）
const S = 40
const H = (pose: string) => `hero:sleepanda/${pose}`
const G = r1(77 - 0.42 * S)
/** 縮成球的半徑（ball 圖寬 u 0.18～0.86）；球心比圖的中心低 BALL_DY */
const R = 0.34 * S
const BALL_DY = 0.09 * S
/** 球心貼著地的高度 */
const BALL_CY = G + BALL_DY
/** 滾的時候每走 1 單位轉幾度 */
const DEG = 180 / Math.PI / R

// —— 山：mountain-flower（內容 v 0.44～0.96），放大成 HS、沉到地板下面
const HS = 160
const HX = 60
const HY = 50.8
/** 山頂的面（腳底那一條線）：照圖量的，近似 v = 0.47 + 1.9 (u − 0.5)² */
const hillY = (x: number) => HY - 0.03 * HS + (1.9 * (x - HX) ** 2) / HS
/** 站在山上 x 那一點的角色位置 */
const onHill = (x: number): Vec => ({ x: r1(x), y: r1(hillY(x) - 0.46 * S) })
/** 球貼著山坡、接觸點在 x 時的球心（沿著法線離開一個半徑）；低過地面就是在地上 */
const ballC = (x: number): Vec => {
  const s = (3.8 * (x - HX)) / HS
  const n = Math.hypot(1, s)
  // 山坡邊緣有一圈描邊和花，球心往裡面吃 2.5 才看得出貼著山坡
  const r = R - 2.5
  return { x: x + (r * s) / n, y: Math.min(BALL_CY, hillY(x) - r / n) }
}
/** 站在山頂打瞌睡的地方 */
const X1 = 66

// —— 一路上的草叢、花、石頭（不放樹：綠色的蛇飛過綠色的樹冠會看不見）：W1 時各在 x0；往左退出畫面就從右邊外面再進來（一圈 LOOP）
const XL = -32
const LOOP = 224
type Deco = { id: string; emoji: string; size: number; x0: number }
const DEC: Deco[] = [
  { id: 'sf', emoji: '🌻', size: 16, x0: 186 },
  { id: 'bush', emoji: 'prop:bush', size: 28, x0: 72 },
  { id: 'fl1', emoji: '🌼', size: 10, x0: 128 },
  { id: 'rk', emoji: 'prop:rock', size: 16, x0: 16 },
  { id: 'fl2', emoji: '🌷', size: 10, x0: 100 },
  { id: 'gr', emoji: '🌿', size: 12, x0: -14 },
]
/** 一路上的東西站得比角色後面一點（腳底在 74），看起來是背景 */
const decoY = (d: Deco) => r1(74 - 0.42 * d.size)
const wrap = (x: number) => XL + ((((x - XL) % LOOP) + LOOP) % LOOP)

// —— 第一題：球心的位置
const WX = 54
/** 第一題一段戲多長、一路上的東西退多快（一段剛好退一圈 LOOP，結尾才回到 W1） */
const Q1_DUR = { 牛: 5.6, 龜: 5.6, 蛇: 5.8 }

// —— 第二題：仰躺打呼的位置
const PX2 = 84
/** sleep 圖的鼻子（u 0.42、v 0.52）、嘴巴（u 0.46、v 0.6） */
const NOSE2: Vec = { x: r1(PX2 + (0.42 - 0.5) * S), y: r1(G + 0.02 * S) }
/** 抱竹子啃（munch 翻面朝右）的位置 */
const MX = 114
/** 竹子（props-31 bamboo，細高，竹竿在正中間）：冒出來的地方 */
const BS = 44
const BAM_X = 128
const BAM_Y = r1(77 - 0.42 * BS)
/** munch 圖的兩個拳頭（u 0.35、v 0.59 與 u 0.47、v 0.72），翻面以後 u 反過來；竹子的中心放在兩拳中間 */
const holdAt = (x: number, flip: boolean): Vec => ({ x: r1(x + (flip ? 1 : -1) * (0.5 - 0.41) * S), y: r1(G + (0.655 - 0.5) * S - 4) })
const HOLD = holdAt(MX, true)
const HOLD_K = 0.8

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
/** 山頂（sleepy）：他站在山頂、旁邊是天 */
const FTOP = viewC(1.45, 66, 36)
/** 第一題：球在左邊、右邊空出來給動物（x 22～145、y 17～86） */
const FQ1 = view(1.3, 22, 17)
/** 第二題：他躺在中間 */
const FQ2 = viewC(1.5, 90, 54)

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

/** 在 t0～t1 之間照 fn 走（每 step 秒一小段等速直線，接起來就是一條曲線） */
const track = (b: Bag, id: string, t0: number, t1: number, fn: (t: number) => Vec, step = 0.05, more: Partial<Move> = {}) => {
  for (let t = t0; t < t1 - 0.001; t = r2(t + step)) {
    const t2 = Math.min(t1, r2(t + step))
    b.m(to(t, id, r2(t2 - t), fn(t2), { ease: 'linear', ...more }))
  }
  return b
}
/**
 * 會滾的東西：c(t) 是球心、th(t) 是轉到的總角度（以圖的中心為支點），d 是球心在圖的中心下面多少。
 * 角色的位置＝球心減掉轉過去的那一截，球心就一直貼著 c 走。
 */
const rollTrack = (b: Bag, id: string, t0: number, t1: number, c: (t: number) => Vec, th: (t: number) => number, d: number, step = 0.05) => {
  const pos = (t: number): Vec => ({ x: c(t).x + d * Math.sin(rad(th(t))), y: c(t).y - d * Math.cos(rad(th(t))) })
  for (let t = t0; t < t1 - 0.001; t = r2(t + step)) {
    const t2 = Math.min(t1, r2(t + step))
    b.m(to(t, id, r2(t2 - t), pos(t2), { ease: 'linear' }))
    const a = r1(th(t2) - th(t))
    if (a) b.m(mv(t, id, 'rotateTo', { amount: a, dur: r2(t2 - t), ease: 'linear', pivot: 'center' }))
  }
  return b
}
/**
 * 轉的角度：照球心怎麼走（c）加上一路上的東西往後退的速度（v）積分；最後湊成 360 的倍數，停下來臉才是正的。
 * k 是轉快一點的倍率（牛在上面跑時球轉得特別快）。
 */
const spinOf = (c: (t: number) => Vec, v: (t: number) => number, t0: number, t1: number, k: (t: number) => number = () => 1) => {
  const h = 0.01
  const acc: number[] = [0]
  for (let t = t0; t < t1 - 1e-9; t += h) {
    const p = c(t), q = c(t + h)
    const dx = q.x - p.x, dy = q.y - p.y
    acc.push(acc[acc.length - 1] + (Math.sign(dx || 1) * Math.hypot(dx, dy) + v(t) * h) * DEG * k(t))
  }
  const total = acc[acc.length - 1]
  const fix = (Math.max(1, Math.round(total / 360)) * 360) / total
  return (t: number) => {
    const i = Math.min(acc.length - 1, Math.max(0, Math.round((t - t0) / h)))
    return acc[i] * fix
  }
}
/** 一路上的東西照 dist（往前滾了多遠）往左退；loop 就退出畫面從右邊再進來 */
const scroll = (b: Bag, t0: number, t1: number, dist: (t: number) => number, x0: (d: Deco) => number, loop = true) => {
  for (const d of DEC) {
    const y = decoY(d)
    const raw = (t: number) => x0(d) - dist(t)
    for (let t = t0; t < t1 - 0.001; t = r2(t + 0.05)) {
      const t2 = Math.min(t1, r2(t + 0.05))
      if (loop && Math.floor((raw(t2) - XL) / LOOP) !== Math.floor((raw(t) - XL) / LOOP)) b.m(at0(t, d.id, { x: wrap(raw(t2)), y }))
      else b.m(to(t, d.id, r2(t2 - t), { x: loop ? wrap(raw(t2)) : raw(t2), y }, { ease: 'linear' }))
    }
  }
  return b
}
/** 打呼的 zzz 一段接一段 */
const snore = (b: Bag, id: string, t0: number, t1: number, more: Partial<Fx> = {}) => {
  for (let t = t0; t < t1 - 0.4; t = r2(t + 1.4)) b.f({ at: t, kind: 'zzz', actor: id, dur: Math.min(1.6, r2(t1 - t)), ...more } as Fx)
  return b
}

// —— 鼻涕泡泡（doze 圖自帶的泡泡上再疊一顆染淡的 🔵）：翻面（朝右）時中心在 x + BUB.x
const BUB: Vec = { x: 0.255 * S, y: 0.055 * S }
const BUB_DX = 5
const bubAt = (p: Vec, g: number): Vec => ({ x: r1(p.x + BUB.x + BUB_DX * (g - 1)), y: r1(p.y + BUB.y) })
/** 打瞌睡：頭一點、泡泡大一圈（從 g0 倍開始），回傳最後的倍率 */
const nod = (b: Bag, p: Vec, t0: number, n: number, gap: number, g0: number, grow: number, tilt0 = 8) => {
  let g = g0
  for (let i = 0; i < n; i++) {
    const t = r2(t0 + i * gap)
    b.m(mv(t, 'pd', 'tilt', { amount: tilt0 + 2 * i, dur: r2(gap * 0.9) }))
    g = g * grow
    b.m(mv(r2(t + 0.05), 'bub', 'scaleTo', { amount: grow, dur: r2(gap * 0.6), ease: 'out' }), to(r2(t + 0.05), 'bub', r2(gap * 0.6), bubAt(p, g), { ease: 'out' }))
  }
  return g
}

// —— 第一題的動物：一律宣告 size 36 以上（引擎不會自動放大，量好的位置才準）
const CW = 40
const CWY = r1(77 - 0.42 * CW)
const TS = 36
const TSY = r1(77 - 0.42 * TS)
/** 龜殼（turtle-shell，內容 v 0.41～0.96）的中心在圖的中心下面多少 */
const SHELL_DY = 0.185 * TS
const SHELL_CY = TSY + SHELL_DY
const SN = 36
const SNY = r1(77 - 0.42 * SN)
/** 球頂（站在球上的東西腳底在這裡） */
const BALL_TOP = BALL_CY - R

// —— 第二題的燈
const LS = 42
const LY = r1(77 - 0.42 * LS)
const LAMP_OFF = 'brightness(0.45) saturate(0.4)'
const LAMP_ON = 'drop-shadow(0 0 2px #FFF2A8) drop-shadow(0 0 6px rgba(255,214,90,0.95))'
/** 光從燈罩的下緣往下照：beam 從角色的 y + 0.25 × size 開始，所以用一個看不見的小角色（ray）當光源 */
const RAY = 4
const rayAt = (lampX: number): Vec => ({ x: lampX, y: r1(LY + (0.28 - 0.5) * LS - 0.25 * RAY * 1.3) })

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序） */
const CAST = (o: Over = {}, deco: (d: Deco) => number = (d) => d.x0): Actor[] => {
  const a: Actor[] = [
    ...DEC.map((d): Actor => ({ id: d.id, emoji: d.emoji, x: r1(deco(d)), y: decoY(d), size: d.size })),
    { id: 'hill', emoji: 'prop:mountain-flower', x: HX, y: HY, size: HS, hidden: true },
    { id: 'lamp', emoji: 'prop:lamp', x: 40, y: LY, size: LS, hidden: true, tint: LAMP_ON },
    { id: 'ray', emoji: '⭐', x: 70, y: 30, size: RAY, float: true, tint: 'opacity(0)' },
    { id: 'cow', emoji: 'prop:cow-drink', x: 190, y: CWY, size: CW, hidden: true },
    { id: 'tt', emoji: 'prop:turtle', x: 190, y: TSY, size: TS, hidden: true, pivot: 'center' },
    { id: 'sn', emoji: 'prop:snake-flower', x: 190, y: SNY, size: SN, hidden: true, pivot: 'center' },
    { id: 'pd', emoji: H('ball'), x: WX, y: G, size: S, pivot: 'center' },
    { id: 'bam', emoji: 'prop:bamboo', x: BAM_X, y: BAM_Y, size: BS, hidden: true },
    { id: 'scent', emoji: 'prop:scent', x: BAM_X, y: 50, size: 14, hidden: true, float: true },
    { id: 'candy', emoji: '🍬', x: 60, y: 36, size: 12, hidden: true, float: true, pivot: 'center' },
    { id: 'bub', emoji: '🔵', x: 0, y: 0, size: 6, hidden: true, float: true, tint: 'saturate(.55) brightness(1.75) opacity(.6)' },
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** 到山下：一路上的東西停下來前又退了多遠（stop 的結尾） */
const STOP_T = 2.2
const STOP_V = LOOP / Q1_DUR.牛
const STOP_DIST = (STOP_V * STOP_T) / 2
const decStop = (d: Deco) => wrap(d.x0 - STOP_DIST)
/** W2：仰躺打呼 */
const W2 = (o: Over = {}) => CAST({ pd: { emoji: H('sleep'), x: PX2, y: G }, ...o }, decStop)
/** E5：竹子吃光了，朝右捧著肚子笑 */
const E5 = (o: Over = {}) => W2({
  pd: { emoji: H('laugh'), x: MX, y: G, flip: true },
  ...o,
})

// —— ball 那一段：滾下山的路線、落地以後往前滾了多遠（第一題開頭的 DEC 位置由它倒推）
const POP = 0.45
const ROLL0 = 0.5
const ROLL1 = 1.4
/** 球的接觸點從 X1 滾到 ROLL_X（早就落到地上了） */
const ROLL_X = 110
const SETTLE = 3.4
const BALL_T = 5.0
const V1 = LOOP / Q1_DUR.牛
/** 落地以後往前滾了多遠：一開始很快，慢慢變成第一題的速度 */
const ballDist = (t: number) => {
  if (t <= ROLL1) return 0
  const k = t - ROLL1
  const T = 1.6
  if (k <= T) return V1 * (2.4 * k - (1.4 * k * k) / (2 * T))
  return V1 * (2.4 * T - (1.4 * T) / 2) + V1 * (k - T)
}
const BALL_D = ballDist(BALL_T)
/** ball 這一段的球心 */
const ballPath = (t: number): Vec => {
  if (t <= ROLL0) return ballC(X1)
  if (t <= ROLL1) return ballC(lerp(X1, ROLL_X, easeIn((t - ROLL0) / (ROLL1 - ROLL0))))
  const end = ballC(ROLL_X)
  return { x: lerp(end.x, WX, easeInOut(clamp01((t - ROLL1) / (SETTLE - ROLL1)))), y: BALL_CY }
}

/** 第一題每一段的共同部分：一路上的東西退一圈、球照 c 滾（k 是轉速倍率）、zzz 一直冒 */
const q1Base = (b: Bag, dur: number, c: (t: number) => Vec, k?: (t: number) => number) => {
  const v = LOOP / dur
  scroll(b, 0, dur, (t) => v * t, (d) => d.x0)
  const th = spinOf(c, () => v, 0, dur, k)
  rollTrack(b, 'pd', 0, dur, c, th, BALL_DY)
  snore(b, 'pd', 0.1, dur - 0.1, { dx: 2 })
  return v
}

const scenes: Scenes = {
  // 熊貓在山上，好想睡。——他在開滿花的山頂上走，打一個大哈欠；站著睡著了，鼻涕泡泡一點一點變大；
  // 頭一點嚇醒（泡泡縮回去），再走兩步，又站著睡著，泡泡越吹越大（E1）
  sleepy: (() => {
    const b = new Bag()
    const P0 = onHill(36)
    b.m(to(0.05, 'pd', 0.95, onHill(58), { ease: 'out' }))
    b.s(0.05, 'tap')
    // 打一個大哈欠
    b.m(mv(1.05, 'pd', 'swap', { emoji: H('yawn') }), mv(1.05, 'pd', 'squash', { amount: -0.12, dur: 0.45 }))
    b.s(1.05, 'deflate')
    // 再走兩步，站著睡著
    b.m(mv(1.6, 'pd', 'swap', { emoji: H('walk') }), to(1.6, 'pd', 0.3, onHill(62)))
    const D1 = 1.95
    const p1 = onHill(62)
    b.m(mv(D1, 'pd', 'swap', { emoji: H('doze') }), at0(D1, 'bub', bubAt(p1, 1)), mv(r2(D1 + 0.02), 'bub', 'pop', { dur: 0.15 }))
    const g = nod(b, p1, r2(D1 + 0.1), 3, 0.3, 1, 1.3)
    b.f({ at: r2(D1 + 0.15), kind: 'zzz', actor: 'pd', dx: -6, dur: 0.9 })
    // 頭一點，嚇醒：泡泡縮回去
    const JOLT = 2.95
    b.m(mv(JOLT, 'pd', 'swap', { emoji: H('surprised') }), mv(JOLT, 'pd', 'hop', { amount: 3, dur: 0.22 }))
    b.m(mv(JOLT, 'bub', 'scaleTo', { amount: r2(1 / g), dur: 0.12, ease: 'in' }), to(JOLT, 'bub', 0.12, bubAt(p1, 1), { ease: 'in' }), mv(r2(JOLT + 0.1), 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: r2(JOLT + 0.02), kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.4 })
    b.s(JOLT, 'blip')
    // 再走兩步
    b.m(mv(3.35, 'pd', 'swap', { emoji: H('walk') }), to(3.35, 'pd', 0.32, onHill(X1)))
    // 又睡著了：這次泡泡越吹越大
    const D2 = 3.75
    const p2 = onHill(X1)
    b.m(mv(D2, 'pd', 'swap', { emoji: H('doze') }), at0(D2, 'bub', bubAt(p2, 1)), mv(r2(D2 + 0.02), 'bub', 'pop', { dur: 0.15 }))
    nod(b, p2, r2(D2 + 0.1), 4, 0.36, 1, 1.3)
    b.f({ at: r2(D2 + 0.2), kind: 'zzz', actor: 'pd', dx: -6, dur: 1.4 })
    b.say(0.4, '熊貓在山上，好想睡。')
    return scene({
      duration: 5.35, bg: BG,
      actors: CAST({ hill: { hidden: false }, pd: { emoji: H('walk'), ...P0, flip: true } }, (d) => d.x0 + BALL_D),
      ...b.out(), camera: [start(FTOP), ...b.out().camera],
    })
  })(),

  // 他一睡，就變球下山了！——泡泡再大一圈，啵！破掉，他縮成一顆黑白球，順著山坡咕嚕咕嚕滾下去，
  // 碰一聲落到地上；鏡頭跟著球走，山往後退出畫面，樹、草、花一路往後退（W1）
  ball: (() => {
    const b = new Bag()
    const p = onHill(X1)
    const G1 = 1.3 ** 4
    b.m(mv(0, 'bub', 'scaleTo', { amount: r2(G1), dur: 0 }))
    // 頭再點一下，泡泡再大一圈
    b.m(mv(0.05, 'pd', 'tilt', { amount: 14, dur: 0.36 }))
    b.m(mv(0.08, 'bub', 'scaleTo', { amount: 1.3, dur: 0.3, ease: 'out' }), to(0.08, 'bub', 0.3, bubAt(p, G1 * 1.3), { ease: 'out' }))
    // 啵！破掉，縮成一顆球
    b.m(mv(POP, 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: POP, kind: 'burst', ...bubAt(p, G1 * 1.3), emoji: '💦', n: 7, dur: 0.4, scale: 1 })
    b.s(POP, 'bubble')
    b.m(mv(POP, 'pd', 'swap', { emoji: H('ball') }), mv(POP, 'pd', 'flip'), mv(POP, 'pd', 'squash', { amount: 0.2, dur: 0.2 }))
    b.m(at0(POP, 'pd', { x: ballC(X1).x, y: ballC(X1).y - BALL_DY }))
    // 順著山坡滾下去、落到地上，再往前滾（一路上的東西往後退）
    const th = spinOf(ballPath, (t) => (t > ROLL1 ? (ballDist(t + 0.01) - ballDist(t)) / 0.01 : 0), ROLL0, BALL_T)
    rollTrack(b, 'pd', ROLL0, BALL_T, ballPath, th, BALL_DY)
    b.s(ROLL0, 'slide')
    // 山坡上的花一顛一顛
    b.m(mv(0.85, 'pd', 'hop', { amount: 2, dur: 0.15 }), mv(1.08, 'pd', 'hop', { amount: 3, dur: 0.18 }))
    // 碰！落到地上
    const LAND = 1.28
    b.m(mv(LAND, 'pd', 'squash', { amount: 0.22, dur: 0.22 }))
    b.f({ at: LAND, kind: 'puff', x: ballC(108).x, y: 76, dur: 0.5, scale: 1.2 })
    b.c({ at: LAND, dur: 0.3, do: 'shake', amount: 1 })
    b.s(LAND, 'bonk')
    // 山往後退出畫面
    track(b, 'hill', ROLL1, 3.2, (t) => ({ x: HX - ballDist(t), y: HY }))
    b.m(mv(3.2, 'hill', 'vanish', { dur: 0.01 }))
    scroll(b, ROLL1, BALL_T, ballDist, (d) => d.x0 + BALL_D, false)
    // 一路上一顛一顛、揚起灰
    for (const t of [2.2, 3.3, 4.3]) {
      b.m(mv(t, 'pd', 'hop', { amount: 2.5, dur: 0.22 }))
      b.f({ at: r2(t + 0.22), kind: 'puff', x: r1(ballPath(t).x - 8), y: 76, dur: 0.4, scale: 0.7 })
    }
    snore(b, 'pd', 1.6, BALL_T, { dx: 2 })
    b.c(frame(0.5, 0.8, viewC(1.35, 92, 48)), frame(1.45, 1.6, FQ1))
    b.say(0.55, '他一睡，就變球下山了！')
    return scene({
      duration: BALL_T, bg: BG,
      actors: CAST({
        hill: { hidden: false },
        pd: { emoji: H('doze'), ...p, flip: true },
        bub: { hidden: false, ...bubAt(p, G1) },
      }, (d) => d.x0 + BALL_D),
      ...b.out(), camera: [start(FTOP), ...b.out().camera],
    })
  })(),

  // 是牛！牛在熊貓的上面跑！——一頭低頭吃草的牛（往左退過來），抬頭看到球衝過來，嚇一跳轉身就跑；
  // 球從後面一鏟，把牠鏟到球頂上——牛只好在滾動的球上面一直跑（像馬戲團踩球），越跑越快、滿頭汗；
  // 腳一滑，四腳朝天翻到後面去，摔在地上頭暈，被留在後面（W1）。熊貓一直在睡。
  'run:牛': (() => {
    const b = new Bag()
    const dur = Q1_DUR.牛
    const v = LOOP / dur
    const RUN = 0.55
    const HIT = 1.15
    const ON = 1.45
    const SLIP = 3.4
    const LAND = 3.95
    // 球：衝上去鏟牛，牛在上面跑時退回來一點，最後回到 WX
    const bx = (t: number) => {
      if (t < 0.6) return WX
      if (t < HIT) return lerp(WX, WX + 16, easeIn((t - 0.6) / (HIT - 0.6)))
      if (t < SLIP + 0.7) return lerp(WX + 16, WX + 10, easeInOut(clamp01((t - HIT) / 1.0)))
      return lerp(WX + 10, WX, easeInOut(clamp01((t - SLIP - 0.7) / 1.0)))
    }
    q1Base(b, dur, (t) => ({ x: bx(t), y: BALL_CY }), (t) => (t > ON && t < SLIP ? 1.8 : 1))
    // 牛在吃草，跟著地往後退
    const X0 = 124
    const xa = (t: number) => X0 - v * (t - 0.05) + slideIn(t)
    b.m(at0(0.02, 'cow', { x: X0 + 58, y: CWY }), mv(0.03, 'cow', 'pop', { dur: 0.01 }))
    b.s(0.05, 'whoosh')
    track(b, 'cow', 0.05, RUN, (t) => ({ x: xa(t), y: CWY }))
    b.m(mv(0.15, 'cow', 'tilt', { amount: -6, dur: 0.25 }))
    // 抬頭看到球：嚇一跳，轉身就跑（跑得比球慢）
    b.f({ at: 0.4, kind: 'pop', actor: 'cow', emoji: '❗', dur: 0.45 })
    b.m(mv(0.4, 'cow', 'hop', { amount: 3, dur: 0.2 }))
    b.s(0.4, 'blip')
    b.m(mv(RUN, 'cow', 'swap', { emoji: 'prop:cow' }), mv(RUN, 'cow', 'flip'))
    const xb = (t: number) => xa(RUN) - (v - 22) * (t - RUN)
    track(b, 'cow', RUN, HIT, (t) => ({ x: xb(t), y: CWY }))
    for (let t = RUN + 0.05; t < HIT - 0.05; t = r2(t + 0.12)) b.m(mv(t, 'cow', 'hop', { amount: 1.4, dur: 0.11 }))
    b.f({ at: 0.7, kind: 'sweat', actor: 'cow', dur: 0.5 })
    // 鏟！牛被鏟到球頂上
    const top = (t: number): Vec => ({ x: r1(bx(t) + 3 + 3 * Math.sin((2 * Math.PI * (t - ON)) / 0.8)), y: r1(BALL_TOP - 0.46 * CW + 1.5) })
    b.f({ at: HIT, kind: 'burst', x: r1(bx(HIT) + R), y: 62, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 })
    b.s(HIT, 'bonk')
    b.m(to(HIT, 'cow', r2(ON - HIT), top(ON), { arc: 10, ease: 'out' }), mv(HIT, 'cow', 'tilt', { amount: -14, dur: 0.3 }))
    b.m(mv(ON, 'pd', 'squash', { amount: 0.14, dur: 0.18 }))
    b.s(ON, 'plop')
    b.c({ at: HIT, dur: 0.3, do: 'punch', amount: 0.05, to: { x: 80, y: 50 } })
    // 在球上面一直跑：腳步越來越快、身體前後晃、滿頭汗
    track(b, 'cow', ON, SLIP, top)
    for (let t = ON + 0.02, i = 0; t < SLIP - 0.05; i++) {
      const gap = t < 2.7 ? 0.13 : 0.085
      b.m(mv(t, 'cow', 'hop', { amount: t < 2.7 ? 1.3 : 1.8, dur: r2(gap - 0.01) }))
      if (i % 3 === 0) b.s(t, 'tap')
      t = r2(t + gap)
    }
    for (const [t, a] of [[1.6, 7], [2.05, -7], [2.5, 8], [2.95, -10]] as const) b.m(mv(t, 'cow', 'tilt', { amount: a, dur: 0.42 }))
    b.f({ at: 2.0, kind: 'sweat', actor: 'cow', dur: 0.6 }, { at: 2.9, kind: 'burst', actor: 'cow', emoji: '💦', n: 4, dy: -2, dur: 0.5, scale: 0.7 })
    b.f({ at: 3.1, kind: 'sweat', actor: 'cow', dur: 0.4 })
    // 腳一滑：四腳朝天翻到後面去，摔在地上
    b.m(mv(SLIP, 'cow', 'swap', { emoji: 'prop:cow-fly' }))
    b.m(to(SLIP, 'cow', r2(LAND - SLIP), { x: 36, y: CWY }, { arc: 14, ease: 'linear' }), mv(SLIP, 'cow', 'rotateTo', { amount: -360, dur: r2(LAND - SLIP), pivot: 'center' }))
    b.s(SLIP, 'whoosh')
    b.m(mv(LAND, 'cow', 'squash', { amount: 0.25, dur: 0.2 }))
    b.f({ at: LAND, kind: 'puff', x: 36, y: 76, dur: 0.45 }, { at: r2(LAND + 0.05), kind: 'dizzy', actor: 'cow', dur: 0.9 })
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.25, do: 'shake', amount: 0.7 })
    // 被留在後面（跟著地往後退出畫面）
    track(b, 'cow', r2(LAND + 0.05), r2(dur - 0.05), (t) => ({ x: 36 - v * (t - LAND - 0.05), y: CWY }))
    b.m(mv(r2(dur - 0.04), 'cow', 'vanish', { dur: 0.01 }))
    b.say(0.35, '牛在熊貓的上面跑！')
    return scene({ duration: dur, bg: BG, actors: CAST(), ...b.out(), camera: [start(FQ1), ...b.out().camera] })
  })(),

  // 是龜！龜跑不快，也變一個球！——烏龜（往左退過來）看到球，轉身拚命跑，可是好慢好慢、滿頭汗；
  // 乾脆縮進殼裡——球一撞，龜殼也咕嚕咕嚕滾起來，兩顆球並排一起滾，碰一下彈一下，龜殼滾到前面去了（W1）。
  'run:龜': (() => {
    const b = new Bag()
    const dur = Q1_DUR.龜
    const v = LOOP / dur
    const RUN = 0.55
    const HIDE = 1.45
    q1Base(b, dur, () => ({ x: WX, y: BALL_CY }))
    const X0 = 126
    const xa = (t: number) => X0 - v * (t - 0.05) + slideIn(t)
    b.m(at0(0.02, 'tt', { x: X0 + 58, y: TSY }), mv(0.03, 'tt', 'pop', { dur: 0.01 }))
    b.s(0.05, 'whoosh')
    track(b, 'tt', 0.05, RUN, (t) => ({ x: xa(t), y: TSY }))
    // 看到球：嚇一跳，轉身拚命跑——好慢好慢
    b.f({ at: 0.4, kind: 'pop', actor: 'tt', emoji: '❗', dur: 0.45 })
    b.m(mv(0.4, 'tt', 'hop', { amount: 3, dur: 0.2 }))
    b.s(0.4, 'blip')
    b.m(mv(RUN, 'tt', 'flip'))
    const xb = (t: number) => xa(RUN) - (v - 9) * (t - RUN)
    track(b, 'tt', RUN, HIDE, (t) => ({ x: xb(t), y: TSY }))
    for (let t = RUN + 0.05; t < HIDE - 0.05; t = r2(t + 0.1)) b.m(mv(t, 'tt', 'hop', { amount: 1.1, dur: 0.09 }))
    b.f({ at: 0.7, kind: 'sweat', actor: 'tt', dur: 0.45 }, { at: 1.1, kind: 'sweat', actor: 'tt', dur: 0.4 })
    // 乾脆縮進殼裡（翻面朝右：殼在圖的左半邊，往左移 0.074 × size 才對齊）
    const sx = xb(HIDE) - 0.074 * TS
    b.m(mv(HIDE, 'tt', 'swap', { emoji: 'prop:turtle-shell' }), at0(HIDE, 'tt', { x: sx, y: TSY }), mv(HIDE, 'tt', 'squash', { amount: 0.2, dur: 0.18 }))
    b.s(HIDE, 'plop')
    // 球一撞：龜殼也滾起來，兩顆球並排滾，碰一下彈一下，龜殼滾到前面去
    const HIT = r2(HIDE + (sx - 0.37 * TS - (WX + R)) / v)
    const BUMP = 3.35
    const GO = 3.6
    const OUT = 4.5
    const xs = (t: number) => {
      if (t <= HIT) return sx - v * (t - HIDE)
      const x0 = sx - v * (HIT - HIDE)
      if (t <= 2.4) return lerp(x0, 106, easeOut((t - HIT) / (2.4 - HIT)))
      if (t <= 3.0) return 106
      if (t <= BUMP) return lerp(106, WX + R + 0.37 * TS - 1, easeIn((t - 3.0) / (BUMP - 3.0)))
      if (t <= GO) return lerp(WX + R + 0.37 * TS - 1, WX + R + 0.37 * TS + 8, easeOut((t - BUMP) / (GO - BUMP)))
      return lerp(WX + R + 0.37 * TS + 8, 200, easeIn(clamp01((t - GO) / (OUT - GO))))
    }
    track(b, 'tt', HIDE, HIT, (t) => ({ x: xs(t), y: TSY }))
    const cs = (t: number): Vec => ({ x: xs(t), y: SHELL_CY })
    const ths = spinOf(cs, () => v, HIT, OUT)
    rollTrack(b, 'tt', HIT, OUT, cs, ths, SHELL_DY)
    b.f({ at: HIT, kind: 'burst', x: r1(WX + R + 1), y: 63, emoji: '💥', n: 1, dur: 0.3, scale: 0.8 })
    b.m(mv(HIT, 'pd', 'squash', { amount: 0.12, dur: 0.18 }))
    b.s(HIT, 'bonk')
    b.s(r2(HIT + 0.1), 'slide')
    b.f({ at: 2.5, kind: 'dizzy', actor: 'tt', dur: 0.8 })
    // 碰一下：兩顆一起彈起來
    b.m(mv(BUMP, 'tt', 'hop', { amount: 7, dur: 0.35 }), mv(BUMP, 'pd', 'hop', { amount: 4, dur: 0.3 }))
    b.f({ at: BUMP, kind: 'burst', x: r1(WX + R), y: 58, emoji: '✨', n: 4, dur: 0.4, scale: 0.6 })
    b.s(BUMP, 'boing')
    b.s(GO, 'whoosh')
    b.m(mv(OUT, 'tt', 'vanish', { dur: 0.01 }))
    // 只剩球自己滾
    b.m(mv(4.85, 'pd', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 5.07, kind: 'puff', x: WX - 8, y: 76, dur: 0.4, scale: 0.7 })
    b.say(0.35, '龜跑不快，也變一個球！')
    return scene({ duration: dur, bg: BG, actors: CAST(), ...b.out(), camera: [start(FQ1), ...b.out().camera] })
  })(),

  // 是蛇！蛇沒有腳！蛇飛上天了！——蛇（往左退過來）看到球，轉身想逃，可是沒有腳，扭來扭去還在原地、滿頭汗；
  // 球一撞，蛇被撞飛上天，轉呀轉，掉下來打成一個蝴蝶結、頭暈；球滾過來在蝴蝶結上一彈，跳過去了（W1）。
  'run:蛇': (() => {
    const b = new Bag()
    const dur = Q1_DUR.蛇
    const v = LOOP / dur
    const RUN = 0.55
    const X0 = 128
    const xa = (t: number) => X0 - v * (t - 0.05) + slideIn(t)
    // 蛇的左緣碰到球的時候
    const HIT = r2(0.05 + (X0 - 0.4 * SN - (WX + R)) / v)
    const APEX = r2(HIT + 0.55)
    const LAND = r2(HIT + 1.1)
    const XL0 = xa(HIT)
    const XLAND = 100
    // 蝴蝶結退到球前面一點點：球一彈，往前跳過去，再慢慢退回 WX
    const BOUNCE = r2(LAND + (XLAND - 0.46 * SN - (WX + R) - 9) / v)
    const JUMP = 0.8
    const bx = (t: number) => {
      if (t < BOUNCE) return WX
      if (t < BOUNCE + JUMP) return lerp(WX, WX + 26, (t - BOUNCE) / JUMP)
      return lerp(WX + 26, WX, easeInOut(clamp01((t - BOUNCE - JUMP) / 1.1)))
    }
    q1Base(b, dur, (t) => ({ x: bx(t), y: BALL_CY }))
    b.m(at0(0.02, 'sn', { x: X0 + 58, y: SNY }), mv(0.03, 'sn', 'pop', { dur: 0.01 }))
    b.s(0.05, 'whoosh')
    track(b, 'sn', 0.05, HIT, (t) => ({ x: xa(t), y: SNY }))
    // 看到球：轉身想逃——沒有腳，扭來扭去還在原地
    b.f({ at: 0.4, kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.45 })
    b.m(mv(0.4, 'sn', 'hop', { amount: 3, dur: 0.2 }))
    b.s(0.4, 'blip')
    b.m(mv(RUN, 'sn', 'flip'))
    for (let t = RUN + 0.05, i = 0; t < HIT - 0.08; t = r2(t + 0.12), i++) b.m(mv(t, 'sn', 'tilt', { amount: i % 2 ? -12 : 12, dur: 0.12 }), mv(t, 'sn', 'hop', { amount: 0.8, dur: 0.1 }))
    b.f({ at: 0.75, kind: 'sweat', actor: 'sn', dur: 0.5 })
    // 碰！蛇被撞飛上天，轉呀轉
    b.f({ at: HIT, kind: 'burst', x: r1(WX + R + 1), y: 60, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 })
    b.m(mv(HIT, 'pd', 'squash', { amount: 0.12, dur: 0.18 }))
    b.s(HIT, 'bonk')
    b.s(r2(HIT + 0.05), 'whoosh')
    const fly = (t: number): Vec => {
      const k = (t - HIT) / (LAND - HIT)
      const x = lerp(XL0, XLAND, k)
      const y = SNY - 4 * 38 * k * (1 - k)
      return { x, y }
    }
    track(b, 'sn', HIT, LAND, fly)
    b.m(mv(HIT, 'sn', 'rotateTo', { amount: 720, dur: r2(LAND - HIT), pivot: 'center', ease: 'out' }))
    // 在天上打成一個蝴蝶結
    b.m(mv(APEX, 'sn', 'swap', { emoji: 'prop:snake-knot' }))
    b.f({ at: APEX, kind: 'burst', actor: 'sn', emoji: '✨', n: 5, dur: 0.4, scale: 0.8 })
    b.s(APEX, 'blip')
    // 掉下來，頭暈
    b.m(mv(LAND, 'sn', 'squash', { amount: 0.3, dur: 0.2 }))
    b.f({ at: LAND, kind: 'puff', x: XLAND, y: 76, dur: 0.45 }, { at: r2(LAND + 0.05), kind: 'dizzy', actor: 'sn', dur: 1.0 })
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.25, do: 'shake', amount: 0.7 })
    track(b, 'sn', LAND, r2(dur - 0.05), (t) => ({ x: XLAND - v * (t - LAND), y: SNY }))
    // 球滾過來，一彈跳過蝴蝶結（蝴蝶結嚇得縮一下）
    b.m(mv(BOUNCE, 'pd', 'squash', { amount: 0.2, dur: 0.12 }), mv(r2(BOUNCE + 0.08), 'pd', 'hop', { amount: 24, dur: r2(JUMP - 0.08) }))
    b.m(mv(r2(BOUNCE + 0.15), 'sn', 'squash', { amount: 0.3, dur: 0.5 }))
    b.s(BOUNCE, 'boing')
    b.f({ at: r2(BOUNCE + JUMP), kind: 'puff', x: r1(WX + 26), y: 76, dur: 0.4, scale: 0.9 })
    b.s(r2(BOUNCE + JUMP), 'tap')
    b.m(mv(r2(dur - 0.04), 'sn', 'vanish', { dur: 0.01 }))
    // 蛇飛上天：鏡頭退開一點，天和雲都在畫面裡
    b.c(frame(r2(HIT - 0.05), 0.35, view(1.08, 4, 0)), frame(r2(LAND + 0.1), 0.5, FQ1))
    b.say(0.35, '蛇沒有腳！蛇飛上天了！')
    return scene({ duration: dur, bg: BG, actors: CAST(), ...b.out(), camera: [start(FQ1), ...b.out().camera] })
  })(),

  // 到山下了，熊貓不起來！——地變平了，一路上的東西越退越慢；球往前滾、越滾越慢，前後晃一晃停住，
  // 攤開來仰躺打呼；鼻涕泡泡一吸一吐，一下比一下大，最後啵一聲破掉，他還是不起來（W2）
  stop: (() => {
    const b = new Bag()
    const v = STOP_V
    const T = STOP_T
    const dist = (t: number) => (t < T ? v * (t - (t * t) / (2 * T)) : STOP_DIST)
    scroll(b, 0, 2.4, dist, (d) => d.x0)
    // 球往前滾到 PX2，越滾越慢，停住
    const c = (t: number): Vec => ({ x: lerp(WX, PX2, easeInOut(clamp01(t / T))), y: BALL_CY })
    const th = spinOf(c, (t) => (t < T ? v * (1 - t / T) : 0), 0, T)
    rollTrack(b, 'pd', 0, T, c, th, BALL_DY)
    // 前後晃一晃
    const ROCK = 0.6
    const thEnd = th(T)
    const rock = (t: number) => 24 * Math.sin((2 * Math.PI * (t - T)) / 0.4) * (1 - (t - T) / ROCK)
    rollTrack(b, 'pd', T, r2(T + ROCK), (t) => ({ x: PX2 + rock(t) / DEG, y: BALL_CY }), (t) => thEnd + rock(t), BALL_DY)
    snore(b, 'pd', 0.1, 2.6, { dx: 2 })
    // 攤開來仰躺打呼
    const OPEN = r2(T + ROCK + 0.1)
    b.m(mv(OPEN, 'pd', 'swap', { emoji: H('sleep') }), at0(OPEN, 'pd', { x: PX2, y: G }), mv(OPEN, 'pd', 'squash', { amount: 0.2, dur: 0.22 }))
    b.f({ at: OPEN, kind: 'puff', x: PX2, y: 76, dur: 0.45, scale: 1.1 })
    b.s(OPEN, 'plop')
    // 鼻涕泡泡一吸一吐，一下比一下大；最後啵一聲破掉
    const bub = (g: number): Vec => ({ x: r1(NOSE2.x + 1 + 1.5 * (g - 1)), y: r1(NOSE2.y - 4 - 3.2 * (g - 1)) })
    const B0 = r2(OPEN + 0.35)
    b.m(at0(B0, 'bub', bub(1)), mv(r2(B0 + 0.02), 'bub', 'pop', { dur: 0.15 }))
    let g = 1
    let t = r2(B0 + 0.1)
    for (const big of [1.8, 2.4, 3.2]) {
      // 吸：泡泡大、肚子鼓；吐：泡泡縮
      b.m(mv(t, 'bub', 'scaleTo', { amount: r2(big / g), dur: 0.35, ease: 'out' }), to(t, 'bub', 0.35, bub(big), { ease: 'out' }))
      b.m(mv(t, 'pd', 'squash', { amount: -0.07, dur: 0.4 }))
      g = big
      if (big < 3) {
        b.m(mv(r2(t + 0.4), 'bub', 'scaleTo', { amount: r2(1.1 / g), dur: 0.3, ease: 'in' }), to(r2(t + 0.4), 'bub', 0.3, bub(1.1), { ease: 'in' }))
        b.m(mv(r2(t + 0.45), 'pd', 'squash', { amount: 0.06, dur: 0.3 }))
        g = 1.1
      }
      t = r2(t + 0.75)
    }
    const PO = r2(t - 0.3)
    b.m(mv(PO, 'bub', 'vanish', { dur: 0.05 }))
    b.f({ at: PO, kind: 'burst', ...bub(3.2), emoji: '💦', n: 6, dur: 0.4, scale: 0.8 })
    b.s(PO, 'bubble')
    b.m(mv(r2(PO + 0.05), 'pd', 'hop', { amount: 1.5, dur: 0.2 }))
    snore(b, 'pd', r2(OPEN + 0.2), r2(PO + 0.8), { dx: 4, dy: -2 })
    b.c(frame(0.7, 1.6, FQ2))
    b.say(0.5, '到山下了，熊貓不起來！')
    return scene({ duration: r2(PO + 0.75), bg: BG, actors: CAST(), ...b.out(), camera: [start(FQ1), ...b.out().camera] })
  })(),

  // 是竹！熊貓聞一聞，起來了！——他腳邊的地上冒出一根竹子，香味飄到他的鼻子：聞一聞、再聞一聞，
  // 眼睛變成星星，一撲撲過去，抱著竹子坐好，一口一口啃到吃光，打個飽嗝、捧著肚子笑（E5）
  'wake:竹': (() => {
    const b = new Bag()
    // 地上冒出一根竹子，一節一節長高
    b.m(at0(0.05, 'bam', { x: BAM_X, y: BAM_Y }), mv(0.1, 'bam', 'pop', { dur: 0.15 }), mv(0.1, 'bam', 'scaleTo', { amount: 0.3, dur: 0 }))
    b.m(mv(0.14, 'bam', 'scaleTo', { amount: r2(1 / 0.3), dur: 0.45, ease: 'back' }))
    b.f({ at: 0.1, kind: 'burst', x: BAM_X, y: 75, emoji: '🌱', n: 5, dur: 0.45, scale: 0.7 }, { at: 0.55, kind: 'burst', x: BAM_X, y: 40, emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(0.1, 'poof')
    // 香味飄過去
    const SC0: Vec = { x: BAM_X - 6, y: 36 }
    b.m(at0(0.7, 'scent', SC0), mv(0.72, 'scent', 'pop', { dur: 0.2 }))
    b.m(to(0.75, 'scent', 0.75, { x: NOSE2.x + 3, y: NOSE2.y - 6 }, { ease: 'inOut' }), mv(0.75, 'scent', 'tilt', { amount: -12, dur: 0.75 }))
    b.m(mv(1.55, 'scent', 'vanish', { dur: 0.15 }))
    // 聞一聞、再聞一聞
    for (const [t, a] of [[1.35, 1.6], [1.7, 2.6]] as const) {
      b.m(mv(t, 'pd', 'hop', { amount: a, dur: 0.2 }), mv(t, 'pd', 'squash', { amount: -0.06, dur: 0.2 }))
      b.s(t, 'blip')
    }
    // 眼睛變星星，撲過去
    const POUNCE = 2.05
    const GRAB = 2.5
    b.m(mv(POUNCE, 'pd', 'swap', { emoji: H('pounce') }), mv(POUNCE, 'pd', 'flip'))
    b.m(to(r2(POUNCE + 0.05), 'pd', r2(GRAB - POUNCE - 0.05), { x: MX, y: G }, { arc: 9, ease: 'out' }))
    b.f({ at: POUNCE, kind: 'burst', actor: 'pd', emoji: '✨', n: 6, dy: -4, dur: 0.5 })
    b.s(POUNCE, 'boing')
    // 抱著竹子坐好
    b.m(mv(GRAB, 'pd', 'swap', { emoji: H('munch') }), mv(GRAB, 'pd', 'squash', { amount: 0.12, dur: 0.2 }))
    b.m(at0(GRAB, 'bam', HOLD), mv(GRAB, 'bam', 'scaleTo', { amount: HOLD_K, dur: 0.05 }), mv(GRAB, 'bam', 'rotateTo', { amount: 14, dur: 0.05 }))
    b.s(GRAB, 'tap')
    // 一口一口啃：每一口竹子短一截、掉一把葉子，臉頰鼓起來嚼一嚼
    const MOUTH: Vec = { x: r1(MX + (0.5 - 0.37) * S), y: r1(G + (0.44 - 0.5) * S) }
    const BITES = [2.75, 3.15, 3.55, 3.95]
    const LEFT = [0.72, 0.48, 0.26, 0]
    let k = HOLD_K
    BITES.forEach((t, i) => {
      b.m(mv(t, 'pd', 'squash', { amount: 0.16, dur: 0.14 }), mv(t, 'pd', 'hop', { amount: 1.2, dur: 0.14 }))
      b.f({ at: t, kind: 'burst', ...MOUTH, emoji: '🍃', n: 5, dur: 0.4, scale: 0.6 })
      b.s(t, 'crack')
      if (LEFT[i] > 0) {
        const nk = HOLD_K * LEFT[i]
        b.m(mv(t, 'bam', 'scaleTo', { amount: r2(nk / k), dur: 0.1 }))
        k = nk
      } else {
        b.m(mv(t, 'bam', 'vanish', { dur: 0.08 }))
      }
      // 嚼一嚼：鼓起來、扁下去
      for (const d of [0.17, 0.28]) b.m(mv(r2(t + d), 'pd', 'squash', { amount: -0.07, dur: 0.1 }))
    })
    // 吃光了：打一個飽嗝，捧著肚子滿足地笑
    const BURP = 4.35
    b.m(mv(BURP, 'pd', 'hop', { amount: 2.5, dur: 0.2 }), mv(BURP, 'pd', 'squash', { amount: -0.12, dur: 0.2 }))
    b.f({ at: BURP, kind: 'pop', ...MOUTH, emoji: '💨', dur: 0.5, scale: 1.1 })
    b.s(BURP, 'gulp')
    const HAPPY = 4.6
    b.m(mv(HAPPY, 'pd', 'swap', { emoji: H('laugh') }), mv(HAPPY, 'pd', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: HAPPY, kind: 'pop', actor: 'pd', emoji: '💕', dur: 0.6 })
    b.s(HAPPY, 'cheer')
    b.c(frame(1.95, 0.5, viewC(1.5, 102, 54)))
    b.say(0.35, '是竹！熊貓聞一聞，起來了！')
    return scene({ duration: 5.1, bg: BG, actors: W2(), ...b.out(), camera: [start(FQ2), ...b.out().camera] })
  })(),

  // 是燈！熊貓一打，燈黑了！——一盞亮亮的燈冒出來，跳到他頭邊、彎腰照著他的臉；他坐起來揉眼睛，燈好開心；
  // 他一掌打過去，燈倒了、黑了，他倒回去睡。燈爬起來再照——他縮成一顆球滾過去，把燈撞飛出畫面，攤開來繼續睡（W2）
  'wake:燈': (() => {
    const b = new Bag()
    const LX = 58
    const LEAN = 25
    // 燈冒出來
    b.m(at0(0.05, 'lamp', { x: 46, y: LY }), mv(0.1, 'lamp', 'pop', { dur: 0.25 }))
    b.f({ at: 0.15, kind: 'burst', x: 46, y: 46, emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(0.1, 'blip')
    // 跳到他頭邊、彎腰照著他的臉
    b.m(to(0.7, 'lamp', 0.3, { x: LX, y: LY }, { arc: 6 }), mv(0.95, 'lamp', 'rotateTo', { amount: LEAN, dur: 0.2 }))
    b.s(0.7, 'boing')
    /** 燈斜 LEAN 度時燈罩的下緣（以腳底為支點轉） */
    const shade = (x: number): Vec => ({ x: r1(x + (0.92 - 0.28) * LS * Math.sin(rad(LEAN))), y: r1(77 - (0.92 - 0.28) * LS * Math.cos(rad(LEAN))) })
    const ray = (x: number): Vec => ({ x: shade(x).x, y: r1(shade(x).y - 0.25 * RAY * 1.3) })
    b.m(at0(1.0, 'ray', ray(LX)))
    b.f({ at: 1.05, kind: 'beam', actor: 'ray', n: 18, dur: 0.75 })
    b.s(1.05, 'blip')
    // 他皺眉、坐起來揉眼睛——燈好開心
    b.m(mv(1.15, 'pd', 'squash', { amount: 0.1, dur: 0.2 }), mv(1.15, 'pd', 'shake', { amount: 0.5, dur: 0.2 }))
    b.m(mv(1.35, 'pd', 'swap', { emoji: H('wake') }), at0(1.35, 'pd', { x: 86, y: G }))
    b.m(mv(1.45, 'lamp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 1.45, kind: 'burst', ...shade(LX), emoji: '✨', n: 4, dur: 0.4, scale: 0.6 })
    // 一掌打過去：燈倒了、黑了
    const SWAT = 1.8
    b.m(mv(SWAT, 'pd', 'swap', { emoji: H('wait') }), at0(SWAT, 'pd', { x: 80, y: G }), mv(SWAT, 'pd', 'hop', { amount: 2, dur: 0.18 }))
    b.f({ at: r2(SWAT + 0.05), kind: 'burst', x: 66, y: 57, emoji: '💥', n: 1, dur: 0.3, scale: 0.8 })
    b.s(SWAT, 'bonk')
    b.c({ at: SWAT, dur: 0.25, do: 'punch', amount: 0.04, to: { x: 70, y: 56 } })
    b.m(mv(r2(SWAT + 0.05), 'lamp', 'rotateTo', { amount: -LEAN - 85, dur: 0.3, ease: 'in' }))
    const DOWN = r2(SWAT + 0.35)
    b.m(mv(DOWN, 'lamp', 'tint', { filter: LAMP_OFF }))
    b.f({ at: DOWN, kind: 'puff', x: 40, y: 76, dur: 0.45 })
    b.c({ at: DOWN, dur: 0.25, do: 'shake', amount: 0.6 })
    b.s(DOWN, 'crack')
    // 倒回去睡
    const BACK = r2(DOWN + 0.2)
    b.m(mv(BACK, 'pd', 'swap', { emoji: H('sleep') }), at0(BACK, 'pd', { x: PX2, y: G }), mv(BACK, 'pd', 'squash', { amount: 0.18, dur: 0.2 }))
    b.s(BACK, 'plop')
    snore(b, 'pd', r2(BACK + 0.1), 3.4, { dx: 4, dy: -2 })
    // 燈爬起來，再照一次（更亮）
    const UP = 2.9
    b.m(mv(UP, 'lamp', 'rotateTo', { amount: LEAN + 85, dur: 0.35, ease: 'back' }))
    b.m(mv(r2(UP + 0.4), 'lamp', 'tint', { filter: LAMP_ON }), mv(r2(UP + 0.4), 'lamp', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(UP + 0.45), kind: 'beam', actor: 'ray', n: 24, dur: 0.55 })
    b.s(r2(UP + 0.4), 'blip')
    // 他縮成一顆球滾過去，把燈撞飛
    const CURL = 3.55
    const HIT = 3.75
    b.m(mv(CURL, 'pd', 'swap', { emoji: H('ball') }), mv(CURL, 'pd', 'squash', { amount: 0.15, dur: 0.15 }))
    const cx = (t: number) => (t < HIT ? lerp(PX2, PX2 - 8, easeIn((t - CURL) / (HIT - CURL))) : lerp(PX2 - 8, PX2, easeInOut(clamp01((t - HIT) / 0.35))))
    rollTrack(b, 'pd', CURL, r2(HIT + 0.35), (t) => ({ x: cx(t), y: BALL_CY }), (t) => (cx(t) - PX2) * DEG, BALL_DY)
    b.f({ at: HIT, kind: 'burst', x: 68, y: 62, emoji: '💥', n: 1, dur: 0.3, scale: 1 })
    b.s(HIT, 'bonk')
    b.s(r2(HIT + 0.05), 'whoosh')
    b.m(mv(HIT, 'lamp', 'tint', { filter: LAMP_OFF }))
    b.m(to(HIT, 'lamp', 0.6, { x: -30, y: 30 }, { arc: 12, ease: 'out' }), mv(HIT, 'lamp', 'rotateTo', { amount: -540, dur: 0.6 }))
    b.m(mv(r2(HIT + 0.62), 'lamp', 'vanish', { dur: 0.01 }))
    b.m(at0(r2(HIT + 0.62), 'ray', { x: 70, y: 30 }))
    // 攤開來繼續睡
    const OPEN = r2(HIT + 0.4)
    b.m(mv(OPEN, 'pd', 'swap', { emoji: H('sleep') }), at0(OPEN, 'pd', { x: PX2, y: G }), mv(OPEN, 'pd', 'squash', { amount: 0.15, dur: 0.2 }))
    b.s(OPEN, 'plop')
    for (const t of [r2(OPEN + 0.5), r2(OPEN + 1.05)]) b.m(mv(t, 'pd', 'squash', { amount: -0.07, dur: 0.45 }))
    snore(b, 'pd', r2(OPEN + 0.1), r2(OPEN + 1.55), { dx: 4, dy: -2, scale: 1.25 })
    // 燈倒下來躺在地上，鏡頭退一點讓整盞燈都在畫面裡
    b.c(frame(DOWN, 0.3, viewC(1.3, 82, 52)), frame(r2(OPEN + 0.3), 0.6, FQ2))
    b.say(0.35, '是燈！熊貓一打，燈黑了！')
    return scene({ duration: r2(OPEN + 1.55), bg: BG, actors: W2(), ...b.out(), camera: [start(FQ2), ...b.out().camera] })
  })(),

  // 是糖！熊貓在夢裡吃糖！——一顆糖飄下來，到他的嘴邊；他閉著眼睛坐起來，頭上冒出夢（夢裡也是糖），
  // 一口吃掉、嚼呀嚼，好甜；倒回去睡，嘴巴還在嚼，夢裡的糖越來越多（W2）
  'wake:糖': (() => {
    const b = new Bag()
    b.m(at0(0.05, 'candy', { x: 60, y: 34 }), mv(0.1, 'candy', 'pop', { dur: 0.25 }))
    b.f({ at: 0.15, kind: 'burst', x: 60, y: 34, emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(0.1, 'blip')
    b.m(mv(0.35, 'candy', 'tilt', { amount: 15, dur: 0.3 }))
    // 飄到他的嘴邊
    const SIT_X = 86
    const MOUTH: Vec = { x: r1(SIT_X + (0.37 - 0.5) * S), y: r1(G + (0.44 - 0.5) * S) }
    b.m(to(0.6, 'candy', 0.5, { x: MOUTH.x - 5, y: MOUTH.y - 2 }, { ease: 'inOut' }), mv(0.6, 'candy', 'tilt', { amount: -15, dur: 0.5 }))
    // 聞一聞，閉著眼睛坐起來
    b.m(mv(1.0, 'pd', 'hop', { amount: 1.6, dur: 0.2 }))
    const SIT = 1.25
    b.m(mv(SIT, 'pd', 'swap', { emoji: H('munch') }), at0(SIT, 'pd', { x: SIT_X, y: G }), mv(SIT, 'pd', 'squash', { amount: 0.1, dur: 0.2 }))
    b.f({ at: 1.35, kind: 'bubble', actor: 'pd', emoji: '🍬', dur: 2.1, dx: 6 })
    // 一口吃掉
    const CHOMP = 1.6
    b.m(to(r2(CHOMP - 0.1), 'candy', 0.1, MOUTH), mv(r2(CHOMP - 0.1), 'candy', 'scaleTo', { amount: 0.6, dur: 0.1 }), mv(CHOMP, 'candy', 'vanish', { dur: 0.05 }))
    b.m(mv(CHOMP, 'pd', 'squash', { amount: 0.16, dur: 0.18 }))
    b.f({ at: CHOMP, kind: 'burst', ...MOUTH, emoji: '✨', n: 5, dur: 0.4, scale: 0.6 })
    b.s(CHOMP, 'gulp')
    // 嚼呀嚼，好甜
    for (const t of [1.9, 2.15, 2.4, 2.65, 2.9]) b.m(mv(t, 'pd', 'squash', { amount: 0.07, dur: 0.18 }))
    b.s(1.9, 'tap').s(2.4, 'tap')
    b.f({ at: 2.7, kind: 'pop', actor: 'pd', emoji: '💕', dur: 0.6 })
    // 倒回去睡，嘴巴還在嚼，夢裡的糖越來越多
    const BACK = 3.3
    b.m(mv(BACK, 'pd', 'swap', { emoji: H('sleep') }), at0(BACK, 'pd', { x: PX2, y: G }), mv(BACK, 'pd', 'squash', { amount: 0.18, dur: 0.2 }))
    b.s(BACK, 'plop')
    b.f({ at: r2(BACK + 0.2), kind: 'bubble', actor: 'pd', emoji: '🍬', dur: 1.9, dx: 4, scale: 1.25 })
    for (const t of [3.75, 4.05, 4.35, 4.75, 5.05]) b.m(mv(t, 'pd', 'squash', { amount: 0.06, dur: 0.18 }))
    snore(b, 'pd', r2(BACK + 0.6), 5.4, { dx: -6, dy: -2 })
    b.say(0.4, '是糖！熊貓在夢裡吃糖！')
    return scene({ duration: 5.4, bg: BG, actors: W2(), ...b.out(), camera: [start(FQ2), ...b.out().camera] })
  })(),

  // 牛，龜，蛇都下山了！大家一起笑！——他吃飽了在笑，後面轟隆隆：牛跑下來煞車、龜殼滾下來、
  // 蛇的蝴蝶結像輪子一樣滾下來；他回頭一看，龜伸出頭、蛇解開來，大家看看他，一起哈哈大笑；他比個讚
  friends: (() => {
    const b = new Bag()
    b.s(0.1, 'rumble')
    // 他聽到聲音，回頭看
    b.m(mv(0.3, 'pd', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 0.3, kind: 'pop', actor: 'pd', emoji: '❗', dur: 0.45 })
    b.m(mv(0.5, 'pd', 'flip'), mv(0.5, 'pd', 'swap', { emoji: H('surprised') }))
    // 牛跑下來、煞車
    const CX = 40
    b.m(at0(0.05, 'cow', { x: -30, y: CWY }), mv(0.08, 'cow', 'swap', { emoji: 'prop:cow' }), mv(0.08, 'cow', 'flip'), mv(0.1, 'cow', 'pop', { dur: 0.05 }))
    b.m(to(0.15, 'cow', 0.55, { x: CX, y: CWY }, { ease: 'back' }))
    b.f({ at: 0.65, kind: 'puff', x: CX + 12, y: 76, dur: 0.4 })
    b.s(0.15, 'whoosh')
    // 龜殼滾下來
    const TX = 67
    const t0 = 0.55, t1 = 1.1
    const cs = (t: number): Vec => ({ x: lerp(-25, TX, easeOut(clamp01((t - t0) / (t1 - t0)))), y: SHELL_CY })
    b.m(mv(0.5, 'tt', 'swap', { emoji: 'prop:turtle-shell' }), mv(0.5, 'tt', 'flip'), at0(0.5, 'tt', { x: -25, y: SHELL_CY - SHELL_DY }), mv(0.52, 'tt', 'pop', { dur: 0.05 }))
    rollTrack(b, 'tt', t0, t1, cs, spinOf(cs, () => 0, t0, t1), SHELL_DY)
    b.s(t0, 'slide')
    b.s(t1, 'tap')
    // 蛇的蝴蝶結像輪子一樣滾下來
    const SX = 92
    const k0 = 0.95, k1 = 1.55
    const ck = (t: number): Vec => ({ x: lerp(-25, SX, easeOut(clamp01((t - k0) / (k1 - k0)))), y: SNY })
    b.m(mv(0.9, 'sn', 'swap', { emoji: 'prop:snake-knot' }), at0(0.9, 'sn', { x: -25, y: SNY }), mv(0.92, 'sn', 'pop', { dur: 0.05 }))
    rollTrack(b, 'sn', k0, k1, ck, spinOf(ck, () => 0, k0, k1), 0)
    b.s(k0, 'slide')
    b.s(k1, 'tap')
    // 龜伸出頭、蛇解開來
    b.m(mv(1.4, 'tt', 'swap', { emoji: 'prop:turtle' }), at0(1.4, 'tt', { x: TX + 0.074 * TS, y: TSY }), mv(1.4, 'tt', 'hop', { amount: 2.5, dur: 0.2 }))
    b.s(1.4, 'blip')
    b.m(mv(1.95, 'sn', 'swap', { emoji: 'prop:snake-flower' }), mv(1.95, 'sn', 'flip'), mv(1.95, 'sn', 'hop', { amount: 3, dur: 0.22 }))
    b.f({ at: 1.95, kind: 'burst', actor: 'sn', emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(1.95, 'poof')
    b.f({ at: 1.3, kind: 'dizzy', actor: 'cow', dur: 0.8 })
    // 大家一起哈哈大笑
    const PLANT = 2.5
    b.m(mv(PLANT, 'pd', 'swap', { emoji: H('laugh') }))
    b.m(mv(2.55, 'cow', 'swap', { emoji: 'prop:cow-drink' }))
    const laughs: [string, number[]][] = [['pd', [2.7, 3.2, 3.7]], ['cow', [2.8, 3.3, 3.8]], ['tt', [2.9, 3.4, 3.9]], ['sn', [2.75, 3.25, 3.75]]]
    for (const [id, ts] of laughs) for (const t of ts) b.m(mv(t, id, 'hop', { amount: id === 'pd' ? 3 : 2.5, dur: 0.25 }))
    b.m(mv(2.75, 'sn', 'tilt', { amount: 10, dur: 0.5 }), mv(3.25, 'sn', 'tilt', { amount: -10, dur: 0.5 }))
    b.f({ at: 2.8, kind: 'pop', actor: 'cow', emoji: '😆', dur: 0.7 }, { at: 3.1, kind: 'pop', actor: 'tt', emoji: '😆', dur: 0.7 }, { at: 3.4, kind: 'pop', actor: 'sn', emoji: '😆', dur: 0.7 })
    b.s(2.7, 'cheer')
    // 他比個讚
    const SHOW = 4.4
    b.m(mv(SHOW, 'pd', 'swap', { emoji: H('show') }), mv(SHOW, 'pd', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: SHOW, kind: 'burst', actor: 'pd', emoji: '✨', n: 8, dy: -10, dur: 0.8, scale: 1.1 }, { at: r2(SHOW + 0.3), kind: 'burst', x: 80, y: 24, emoji: '🎉', n: 7, dur: 0.9, scale: 1.1 })
    b.s(SHOW, 'blip')
    for (const [id, t] of [['cow', 4.6], ['tt', 4.75], ['sn', 4.9], ['pd', 5.1]] as const) b.m(mv(t, id, 'hop', { amount: 2, dur: 0.22 }))
    b.c(frame(0.1, 0.5, viewC(1.16, 80, 50)))
    b.say(0.6, '牛，龜，蛇都下山了！大家一起笑！')
    return scene({ duration: 5.6, bg: BG, actors: E5(), ...b.out(), camera: [start(viewC(1.5, 102, 54)), ...b.out().camera] })
  })(),
}

export default scenes
