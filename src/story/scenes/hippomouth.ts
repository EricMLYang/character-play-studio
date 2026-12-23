import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 河馬的大嘴：河馬（hero:hippo）的第一本故事。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 舞台：左邊是草地河岸（後面一座雪頂的山），右邊一大段河（props-61 river-side 撐寬，水面 WATER 68），
//   河馬 size S 60 站在河裡（腳底在水面下，水到小鴨游泳圈），朝左看岸上。天上的烏雲是 props-15 的 cloud-dark，雨是一滴一滴的 rain 效果（不用 lights 壓暗）。
// 大嘴巴：G 表的 cave（嘴巴張成一個橫的大山洞，屋頂是上嘴巴、地板是舌頭）；三隻擠在一起時換 cave-max（嘴巴張到極限、上下好深）。
//   嘴裡的動物畫在河馬前面，位置都照圖上量好的 (u, v) 算（hp、hpMax）。
//
// 站位（接戲靠這幾個數字）：
// W1（等「＿在河馬的嘴裡了」）：河馬在 (HX, HY) 擺 cave，嘴裡空的；下著雨、烏雲在天上；三隻動物都在畫面外。三個選項演完都回到這裡
//   （動物走進嘴巴深處、不見了——孩子端不知道他點的順序，三隻一起擠在嘴裡做在下一頁 full）。
// W2（等「大家飛到＿上了」）：雨停了、太陽出來；河馬在 (HX, HY) 擺 sniff（揉鼻子往上看），三隻在天上翻滾（SKY_*）。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 陰天也看得出是白天的藍天、綠草地（下雨靠烏雲和雨滴，不壓暗） */
const BG = { top: '#6E9FD0', bottom: '#CFE4F3', floor: '#7DBB56', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  /** 動物現在用的是哪一張圖（換到不同比例的那張要同一刻 scaleTo 補回來） */
  pose: Record<string, string> = {}
  constructor(pose: Record<string, string> = {}) { this.pose = { ...pose } }
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx.map((f) => ({ ...f, at: r2(f.at) }))); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Sfx) { this.cues.push({ at: r2(at), sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  /** 動物換圖：不同張表的比例不一樣，同一刻補一個 scaleTo */
  ps(at: number, id: string, pose: string) {
    const from = this.pose[id]
    this.m(mv(at, id, 'swap', { emoji: `prop:${pose}` }))
    const k = (FACTOR[pose] ?? 1) / (FACTOR[from] ?? 1)
    if (Math.abs(k - 1) > 0.005) this.m(mv(at, id, 'scaleTo', { amount: +k.toFixed(4), dur: 0 }))
    this.pose[id] = pose
    return this
  }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues) }
  }
}
/** 一個角色的一個動作 */
const mv = (at: number, actor: string, d: Move['do'], more: Partial<Move> = {}): Move => ({ at: r2(at), actor, do: d, ...more } as Move)
const to = (at: number, actor: string, dur: number, p: Vec, more: Partial<Move> = {}): Move => mv(at, actor, 'moveTo', { dur: r2(dur), to: { x: r1(p.x), y: r1(p.y) }, ...more })
const at0 = (at: number, actor: string, p: Vec): Move => to(at, actor, 0.01, p)

// —— 鏡頭：zoom 的 to 是不動的定點（畫面 = 定點 + 倍率 ×（舞台 − 定點））
type Frame = { z: number; to: Vec }
/** z 倍、畫面左上角在 (left, top) 的鏡頭 */
const view = (z: number, left: number, top: number): Frame => ({ z, to: { x: r1(left / (1 - 1 / z)), y: r1(top / (1 - 1 / z)) } })
/** z 倍、畫面中心在 c */
const around = (z: number, c: Vec): Frame => view(z, c.x - 80 / z, c.y - 45 / z)
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: f.to })
const start = (f: Frame) => frame(-0.3, 0, f)

// —— 河：props-61 river-side 撐寬（內容在 v 0.732～0.961），x 60～170，河底在 92
const RS = 112
const RW = 1.07
const RX = 115
const RY = r1(92 - 0.461 * RS)
const WATER = r1(92 - (0.229 * RS) / RW)

// —— 河馬：size 60，站在河裡（腳底 84，水到游泳圈），朝左
const S = 60
const HX = 86
const HY = r1(84 - 0.46 * S)
const H = (pose: string) => `hero:hippo/${pose}`
const hs = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'hp', 'swap', { emoji: H(pose), ...more })
/** 河馬的圖上 (u, v) 那一點（河馬在 (x, y)、沒有翻面） */
const hp = (u: number, v: number, x = HX, y = HY): Vec => ({ x: r1(x + (u - 0.5) * S), y: r1(y + (v - 0.5) * S) })
/** 仰躺漂在水上（float 的身體一半在水下） */
const FLOAT_Y = r1(WATER + 10.5 - 0.46 * S)
/** 泡在水裡只露頭頂（soak 的水面在圖的 v 0.94） */
const SOAK_Y = r1(WATER + 1 - 0.44 * S)
// cave（大山洞）：舌頭的面 v 0.445、屋頂 v 0.31、上排大門牙 u 0.19～0.27（牙尖 v 0.35）、嘴巴深處 u 0.56、鼻孔 v 0.19
const TONGUE = hp(0.4, 0.445).y
const ROOF = hp(0.4, 0.31).y
const TOOTH: Vec = hp(0.23, 0.35)
const DEEP: Vec = hp(0.57, 0.44)
// cave-max（嘴巴張到極限）：裡面 u 0.27～0.55、v 0.14～0.6；上排大門牙 u 0.24～0.32（牙尖 v 0.2）；鼻孔 u 0.2～0.3、v 0.05
const MAX_FLOOR = hp(0.4, 0.6).y
const MAX_TOOTH: Vec = hp(0.28, 0.2)
const MAX_NOSE: Vec = hp(0.22, 0.06)

// —— 背景：雪頂的山（props-12 mountain，內容 v 0.154～0.961），在左邊的河岸後面
const MS = 58
const MX = 24
const MY = r1(76 - (0.961 - 0.5) * MS)
const PEAK: Vec = { x: MX, y: r1(MY + (0.17 - 0.5) * MS) }
/** 河邊的蘆葦（擋住河水的左端） */
const REEDS = { x: 59, s: 20 }

// —— 天上：烏雲（props-15 cloud-dark，內容 v 0.299～0.961）與太陽（下雨時不在；雨停了才出來）
const CS = 46
const CLOUDS: Vec[] = [{ x: 12, y: 9 }, { x: 56, y: 5 }, { x: 100, y: 8 }, { x: 144, y: 4 }]
const CLOUD_OFF: Vec[] = [{ x: -40, y: 9 }, { x: -30, y: 2 }, { x: 200, y: 8 }, { x: 205, y: 4 }]
const SUN: Vec = { x: 112, y: 20 }

// —— 動物：一律宣告成 size 34（引擎不會自動放大），每一段第 0 秒再 scaleTo 縮成要的大小（縮放以圖的 v 0.92 為準）
const BIG = 34
/** 圖的 v 1 在 stage 的 y＝b 時（腳底），actor 的 y */
const feet = (b: number) => r1(b - 14.7)
/** 不同張表的同一隻動物，同 size 時畫出來不一樣大：換過去時乘上比例（props-52 的青蛙要縮 0.85、props-49 的小豹要縮 1／1.13） */
const FACTOR: Record<string, number> = {
  'frog': 1, 'frog-jump': 1, 'frog-flat': 1, 'frog-sleep': 0.85, 'frog-freeze': 0.85, 'frog-tired': 0.85, 'frog-spin': 0.85, 'frog-wink': 0.79,
  'swallow': 1, 'swallow-carry': 1, 'swallow-nap': 1,
  'leopard': 1, 'leopard-run': 1, 'leopard-wet': 1, 'leopard-happy': 1, 'leopard-brake': 1, 'leopard-dizzy': 1, 'leopard-splat': 0.8,
  'leopard-sit': 0.885, 'leopard-yawn': 0.885, 'leopard-wave': 0.885, 'leopard-lift': 0.885, 'leopard-nap': 0.823,
}
/** 蛙（props-4 frog，畫出來約 8.8 高：剛好坐得進 cave 的嘴裡） */
const FROG_K = 0.36
/** 燕子（props-13 swallow，畫出來約 14 寬） */
const BIRD_K = 0.45
/** 小豹（props-35，畫出來約 24 高：比 cave 的嘴巴大得多，河馬要張到 cave-max 才塞得進去） */
const LEO_K = 0.95
/** 在岸上亮相的地方（空的草地，山的右邊） */
const SHOW_X = 42
const BANK = 77

/** 喊人來的聲波（props-44 shout-wave，往右擴散；翻面就是往左喊） */
const SHOUT: Actor = { id: 'shout', emoji: 'prop:shout-wave', x: 50, y: 40, size: 18, float: true, flip: true, hidden: true }

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序：動物畫在河馬前面——在嘴裡也看得到；河水蓋住河馬的腳） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    { id: 'sun', emoji: 'prop:sun-happy', x: SUN.x, y: SUN.y, size: 24, float: true, hidden: true },
    { id: 'mtn', emoji: 'prop:mountain', x: MX, y: MY, size: MS, tint: 'saturate(0.8) brightness(1.06)' },
    ...CLOUDS.map((p, i): Actor => ({ id: `c${i}`, emoji: 'prop:cloud-dark', x: p.x, y: p.y, size: CS, float: true, flip: i % 2 === 1 })),
    { id: 'car', emoji: 'prop:car-blue', x: -30, y: feet(BANK), size: BIG, hidden: true, flip: true },
    { id: 'fish', emoji: 'prop:fish-jump', x: 130, y: 80, size: BIG, float: true, hidden: true },
    { id: 'hp', emoji: H('cave'), x: HX, y: HY, size: S },
    { id: 'river', emoji: 'prop:river-side', x: RX, y: RY, size: RS },
    { id: 'reeds', emoji: 'prop:reeds', x: REEDS.x, y: r1(77 - 0.42 * REEDS.s), size: REEDS.s },
    { id: 'leo', emoji: 'prop:leopard-run', x: -30, y: feet(BANK), size: BIG, float: true, hidden: true },
    { id: 'frog', emoji: 'prop:frog', x: -20, y: feet(BANK), size: BIG, float: true, hidden: true },
    { id: 'bird', emoji: 'prop:swallow', x: -20, y: 30, size: BIG, float: true, hidden: true },
    SHOUT,
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** 每一段的第 0 秒：河撐寬、動物縮成要的大小 */
const base = (b: Bag) => {
  b.m(mv(0, 'river', 'stretchTo', { amount: RW, dur: 0 }))
  for (const [id, k] of [['frog', FROG_K], ['bird', BIRD_K], ['leo', LEO_K], ['fish', 0.42], ['car', 0.95]] as const) {
    b.m(mv(0, id, 'scaleTo', { amount: r2(k * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  }
  return b
}
const POSE0 = { frog: 'frog', bird: 'swallow', leo: 'leopard-run' }
const KOF: Record<string, number> = { frog: FROG_K, bird: BIRD_K, leo: LEO_K, car: 0.95 }
/** 動物換了圖、縮成 k 以後：圖的底（v 0.96）要落在 stage 的 bottom，actor 的 y */
const onto = (id: string, pose: string, x: number, bottom: number, more = 1): Vec => {
  const k = KOF[id] * (FACTOR[pose] ?? 1) * more
  return { x, y: r1(bottom - 0.04 * BIG * k - 0.42 * BIG) }
}
/** 同上，但給的是圖的正中間（在天上飛的時候） */
const mid = (id: string, pose: string, x: number, c: number): Vec => {
  const k = KOF[id] * (FACTOR[pose] ?? 1)
  return { x, y: r1(c - 0.42 * BIG + 0.42 * BIG * k) }
}
/** 動物畫出來多高（圖的 v 0.96 到 top） */
const tall = (id: string, pose: string, top: number, more = 1) => KOF[id] * (FACTOR[pose] ?? 1) * more * BIG * (0.96 - top)
/** 藏起來的動物先換好圖（還沒出場，不用補大小，出場時 appear 會照新的圖算） */
const dress = (b: Bag, at: number, id: string, pose: string) => {
  b.m(mv(at, id, 'swap', { emoji: `prop:${pose}` }))
  b.pose[id] = pose
}
/** 動物出場：瞬間移到 p、啵一聲出來（重新出場的大小從頭算，同一刻再縮回要的大小） */
const appear = (b: Bag, at: number, id: string, p: Vec, dur = 0.05) => {
  b.m(at0(r2(at - 0.02), id, p), mv(at, id, 'pop', { dur }), mv(at, id, 'scaleTo', { amount: r2(KOF[id] * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  return b
}

// —— 雨：一滴 = 一個 n 1 的 rain（引擎畫在錨點 x − 10 × scale、往下落 30 × scale）
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
/**
 * t0～t1 每 every 秒落 per 滴，x 在 x0～x1、從 y 0～35 開始落。河馬頭上那一段只落到他的頭頂（嘴巴這個山洞裡沒有雨）。
 * 水面上偶爾濺一朵小水花。
 */
function rain(b: Bag, t0: number, t1: number, o: { x0?: number; x1?: number; per?: number; every?: number; seed?: number; hx?: number } = {}) {
  const { x0 = 0, x1 = 160, per = 6, every = 0.1, seed = 0, hx = HX } = o
  let i = seed * 1000
  const SC = 1.3
  for (let t = t0; t < t1 - 0.05; t += every) {
    for (let j = 0; j < per; j++) {
      i++
      const x = x0 + rnd(i) * (x1 - x0)
      const y = rnd(i + 0.5) * 35
      const over = x > hx - 24 && x < hx + 20
      // 頭上那一段：落到頭頂（約 y 31）就停
      const scale = over ? r2(Math.max(0.5, Math.min(SC, (31 - y - 4) / 30))) : SC
      const at = r2(t + (j / per) * every)
      if ((over && y > 22) || at > t1 - 0.02) continue
      b.f({ at, kind: 'rain', x: r1(x + 10 * scale), y: r1(y), n: 1, scale, dur: 0.5, emoji: '💧' })
    }
    // 河面上的小水花
    i++
    const sx = 64 + rnd(i + 0.3) * 96
    if (!(sx > hx - 22 && sx < hx + 20)) b.f({ at: r2(t), kind: 'fountain', x: r1(sx), y: WATER, n: 3, scale: 0.35, dur: 0.35, emoji: '💧' })
  }
}

// —— 鏡頭
/** 河馬睡覺的近景 */
const FN = view(2.0, 56, 38)
/** 往上看：烏雲飄過來（x 22～150、y 2～74） */
const FUP = view(1.25, 22, 2)
/** 下雨了：烏雲、岸上的三隻、河裡的他都在（x 8～131、y 8～77） */
const FR = view(1.3, 8, 8)
/** 岸邊＋河馬（x 18～118、y 28～84） */
const FB = view(1.6, 18, 28)
/** 燕子在天上亮相（x 14～94、y 22～67） */
const FREVB = view(2.0, 14, 22)
/** 嘴巴的近景 */
const FM = around(2.4, { x: 76, y: 50 })
/** 嘴巴張到極限的近景 */
const FMX = around(1.8, { x: 80, y: 46 })
/** 天上（W2：三隻在天上翻滾，x 4～147、y 0～80） */
const FS = view(1.12, 4, 0)

// —— full／sneeze：三隻擠在 cave-max 的嘴裡睡（豹坐在舌頭上、蛙睡在他前面、燕子趴在豹的頭上，尾巴朝外戳到鼻孔）
/** 小豹在嘴裡縮成一團（比平常小一點，才塞得進 cave-max 的嘴裡） */
const IN_K = 0.82
const IN_LEO = onto('leo', 'leopard-nap', 82, MAX_FLOOR, IN_K)
const IN_FROG = onto('frog', 'frog-sleep', 76, r1(MAX_FLOOR + 0.5))
const IN_BIRD = onto('bird', 'swallow', 78, r1(MAX_FLOOR - tall('leo', 'leopard-sit', 0.11, IN_K) + 2))
/** 憋到滿臉通紅（full 的最後一拍到 sneeze 噴出來之前） */
const RED = 'saturate(1.9) hue-rotate(-18deg) brightness(0.92)'
const POSE15 = { frog: 'frog-sleep', bird: 'swallow-nap', leo: 'leopard-nap' }
/** W1.5（full 的結尾＝sneeze 的開頭）：雨停了、太陽出來，河馬嘴巴張到極限，三隻擠在裡面睡 */
const W15 = (o: Over = {}) => CAST({
  sun: { hidden: false }, ...Object.fromEntries([0, 1, 2, 3].map((i) => [`c${i}`, { ...CLOUD_OFF[i] }])),
  hp: { emoji: H('cave-max') },
  leo: { emoji: 'prop:leopard-nap', ...IN_LEO, hidden: false },
  frog: { emoji: 'prop:frog-sleep', ...IN_FROG, hidden: false },
  bird: { emoji: 'prop:swallow-nap', ...IN_BIRD, hidden: false, flip: true },
  ...o,
})
// —— W2：三隻被噴上天，在河馬的左上方翻滾
const POSE2 = { frog: 'frog-spin', bird: 'swallow', leo: 'leopard-splat' }
const SKY: Record<string, Vec> = {
  leo: mid('leo', 'leopard-splat', 42, 20),
  frog: mid('frog', 'frog-spin', 60, 30),
  bird: mid('bird', 'swallow', 70, 12),
}
const W2 = (o: Over = {}) => W15({
  hp: { emoji: H('sniff') },
  leo: { emoji: 'prop:leopard-splat', ...SKY.leo, hidden: false },
  frog: { emoji: 'prop:frog-spin', ...SKY.frog, hidden: false },
  bird: { emoji: 'prop:swallow', ...SKY.bird, hidden: false, flip: true },
  ...o,
})
/** 在天上翻滾：轉圈、上下 */
const tumble = (b: Bag, t0: number, t1: number) => {
  for (const [id, off] of [['leo', 0], ['frog', 0.17], ['bird', 0.33]] as const) {
    for (let t = r2(t0 + off), i = 0; t < t1 - 0.3; t = r2(t + 0.55), i++) {
      b.m(i % 2 ? mv(t, id, 'hop', { amount: 2, dur: 0.5 }) : mv(t, id, 'spin', { times: 1, dur: 0.5, pivot: 'center' }))
    }
  }
}

/** 在半空飛著：一上一下 */
const bob = (b: Bag, id: string, t0: number, t1: number, amount = 1.4, period = 0.4) => {
  for (let t = t0; t < t1 - 0.12; t = r2(t + period)) b.m(mv(t, id, 'hop', { amount, dur: r2(Math.min(period - 0.04, t1 - t)) }))
}
/** 冷得發抖：一下一下 */
const shiver = (b: Bag, id: string, t0: number, t1: number, amount = 0.7) => {
  for (let t = t0; t < t1 - 0.1; t = r2(t + 0.3)) b.m(mv(t, id, 'shake', { amount, dur: 0.28 }))
}
/** 青蛙跳一下（跳的時候換 frog-jump，落地換回 frog、壓扁） */
const frogHop = (b: Bag, at: number, p: Vec, dur = 0.32, arc = 6) => {
  b.ps(at, 'frog', 'frog-jump')
  b.m(to(at, 'frog', dur, { x: p.x, y: feet(p.y) }, { arc, ease: 'linear' }))
  b.ps(r2(at + dur), 'frog', 'frog')
  b.m(mv(r2(at + dur), 'frog', 'squash', { amount: 0.2, dur: 0.16 }))
  b.s(r2(at + dur), 'boing')
}

/** 喊人來的聲波（props-44 shout-wave，往右擴散；翻面就是往左喊）：在嘴巴前面冒一下 */
const shout = (b: Bag, at: number, p: Vec) => {
  b.m(at0(r2(at - 0.02), 'shout', p), mv(at, 'shout', 'pop', { dur: 0.12 }), mv(r2(at + 0.12), 'shout', 'moveTo', { to: { x: r1(p.x - 6), y: p.y }, dur: 0.4, ease: 'out' }),
    mv(r2(at + 0.45), 'shout', 'vanish', { dur: 0.12 }))
}
/** W1：河馬在岸邊張著大山洞嘴巴，天上四朵烏雲、下著雨 */
const W1 = (o: Over = {}) => CAST(o)

const scenes: Scenes = {
  // 河馬在河裡睡。——他仰躺漂在河上打呼，隨著水一晃一晃；小魚從他肚子上跳過去，他咂咂嘴；鏡頭往上一看，烏雲飄過來了
  nap: (() => {
    const b = base(new Bag(POSE0))
    const X0 = 104
    const X1 = 97
    b.m(to(0, 'hp', 4.6, { x: X1, y: FLOAT_Y }, { ease: 'linear' }))
    // 隨著水一晃一晃、肚子一起一伏
    for (let t = 0.1, i = 0; t < 4.4; t = r2(t + 0.8), i++) {
      b.m(mv(t, 'hp', 'rotateTo', { amount: i % 2 ? -8 : 8, dur: 0.78, pivot: 'center' }), mv(t, 'hp', 'squash', { amount: -0.07, dur: 0.78 }))
    }
    for (const t of [0.2, 1.6, 3.0]) b.f({ at: t, kind: 'zzz', x: r1(X0 - 21 - t * 1.5), y: r1(FLOAT_Y - 2), dur: 1.5 })
    b.s(0.2, 'bubble')
    // 小魚從他肚子上跳過去，他咂咂嘴、翹一下腳
    const FJ = 1.5
    b.m(at0(r2(FJ - 0.02), 'fish', { x: 134, y: feet(WATER + 4) }), mv(FJ, 'fish', 'pop', { dur: 0.05 }), mv(FJ, 'fish', 'scaleTo', { amount: 0.62, dur: 0 }), mv(FJ, 'fish', 'flip'),
      to(FJ, 'fish', 0.8, { x: 70, y: feet(WATER + 4) }, { arc: 30, ease: 'linear' }), mv(r2(FJ + 0.8), 'fish', 'vanish', { dur: 0.05 }))
    b.m(mv(FJ, 'fish', 'rotateTo', { amount: -60, dur: 0.8, pivot: 'center' }))
    b.f({ at: FJ, kind: 'burst', x: 134, y: WATER - 2, emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.f({ at: r2(FJ + 0.78), kind: 'burst', x: 70, y: WATER - 2, emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.s(FJ, 'plop').s(r2(FJ + 0.8), 'plop')
    b.m(mv(r2(FJ + 0.4), 'hp', 'hop', { amount: 2, dur: 0.3 }))
    b.f({ at: r2(FJ + 0.45), kind: 'pop', x: 84, y: r1(FLOAT_Y - 6), emoji: '💕', dur: 0.6 })
    // 烏雲飄過來：鏡頭往上一看
    const UP = 2.8
    b.c(frame(UP, 0.7, FUP))
    for (const [i, t] of [[2, 2.5], [1, 2.9]] as const) b.m(to(t, `c${i}`, 1.4, CLOUDS[i], { ease: 'out' }))
    b.say(0.4, '河馬在河裡睡。')
    return scene({
      duration: 4.6, bg: BG,
      actors: CAST({ hp: { emoji: H('float'), x: X0, y: FLOAT_Y, pivot: 'center' }, ...Object.fromEntries([0, 1, 2, 3].map((i) => [`c${i}`, { x: [CLOUD_OFF[0].x, 190, 190, CLOUD_OFF[3].x][i] }])) }),
      ...b.out(), camera: [start(FN), ...b.out().camera],
    })
  })(),

  // 下雨了！大家好冷！——烏雲越來越多，下起大雨；雨打在他肚子上，他翻身站起來，張大嘴接雨好開心；
  // 岸上的蛙、燕子、小豹淋得濕答答、抖個不停，找不到地方，往左邊跑掉了；他伸手想叫住他們
  rain: (() => {
    const b = base(new Bag(POSE0))
    const X = 97
    b.m(to(0, 'c0', 0.9, CLOUDS[0], { ease: 'out' }), to(0.1, 'c3', 0.9, CLOUDS[3], { ease: 'out' }))
    rain(b, 0.2, 5.8)
    b.s(0.2, 'splash')
    b.c(frame(0.5, 0.8, FR))
    // 雨打在肚子上：醒過來，翻身站起來
    b.f({ at: 0.45, kind: 'burst', x: X, y: r1(FLOAT_Y - 4), emoji: '💦', n: 4, scale: 0.6, dur: 0.35 })
    b.m(mv(0.45, 'hp', 'squash', { amount: 0.1, dur: 0.2 }))
    const UPT = 0.75
    b.m(hs(UPT, 'surprised'), mv(UPT, 'hp', 'rotateTo', { amount: 0, dur: 0.01, pivot: 'center' }), to(UPT, 'hp', 0.3, { x: X, y: HY }, { ease: 'back' }))
    b.f({ at: UPT, kind: 'burst', x: X, y: r1(WATER - 10), emoji: 'prop:splash', n: 1, scale: 2.4, dur: 0.45 })
    b.s(UPT, 'splash')
    // 他愛水：仰頭張嘴接雨
    b.m(hs(1.3, 'yawn'), mv(1.3, 'hp', 'hop', { amount: 2, dur: 0.25 }))
    b.f({ at: 1.4, kind: 'burst', ...hp(0.42, 0.2, X), emoji: '💧', n: 5, scale: 0.6, dur: 0.5 })
    b.s(1.4, 'gulp')
    b.m(hs(1.95, 'happy'), mv(1.95, 'hp', 'hop', { amount: 3, dur: 0.3 }))
    // 岸上的三隻跑進來：淋得濕答答
    appear(b, 0.57, 'frog', { x: -6, y: feet(BANK) })
    b.m(mv(0.57, 'frog', 'flip'), mv(0.62, 'bird', 'flip'), mv(0.77, 'leo', 'flip'))
    frogHop(b, 0.6, { x: 20, y: BANK }, 0.3)
    frogHop(b, 0.95, { x: 40, y: BANK }, 0.3)
    appear(b, 0.62, 'bird', { x: -14, y: 34 })
    b.m(to(0.65, 'bird', 0.55, { x: 52, y: 52 }, { ease: 'out' }))
    appear(b, 0.77, 'leo', { x: -22, y: feet(BANK) })
    b.m(to(0.8, 'leo', 0.45, { x: 28, y: feet(BANK) }, { ease: 'out' }))
    b.ps(1.25, 'leo', 'leopard-wet')
    bob(b, 'bird', 1.2, 3.4, 1.2, 0.35)
    shiver(b, 'leo', 1.35, 3.3, 0.8)
    shiver(b, 'frog', 1.45, 3.3, 0.6)
    b.f({ at: 1.5, kind: 'burst', actor: 'bird', emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
    b.f({ at: 1.7, kind: 'sweat', actor: 'frog', dur: 0.6 })
    // 小豹打一個噴嚏、蛙躲到蘆葦下面（還是淋到）、燕子擠到小豹頭上
    b.m(mv(2.1, 'leo', 'squash', { amount: -0.12, dur: 0.2 }))
    b.f({ at: 2.3, kind: 'burst', x: 15, y: 66, emoji: '💦', n: 3, scale: 0.6, dur: 0.35 })
    frogHop(b, 2.2, { x: 50, y: BANK }, 0.3)
    b.f({ at: 2.6, kind: 'burst', x: 50, y: 66, emoji: '💧', n: 4, scale: 0.6, dur: 0.4 })
    b.m(mv(2.38, 'bird', 'flip'), to(2.4, 'bird', 0.35, { x: 24, y: 55 }, { arc: 4 }))
    // 找不到地方：往左邊跑掉
    const OFF = 3.4
    b.m(mv(OFF, 'frog', 'flip'))
    b.ps(OFF, 'leo', 'leopard-run')
    frogHop(b, OFF, { x: 26, y: BANK }, 0.3)
    frogHop(b, r2(OFF + 0.35), { x: 4, y: BANK }, 0.3)
    frogHop(b, r2(OFF + 0.7), { x: -18, y: BANK }, 0.3)
    b.m(to(r2(OFF + 0.05), 'bird', 0.6, { x: -20, y: 30 }, { ease: 'in' }), to(r2(OFF + 0.15), 'leo', 0.45, { x: -30, y: feet(BANK) }, { ease: 'in' }))
    b.s(OFF, 'whoosh')
    // 河馬看見了，想叫住他們（伸手）、垮下臉
    b.m(hs(2.6, 'surprised'), mv(2.6, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    b.f({ at: 2.65, kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.45 })
    b.m(hs(3.6, 'reach'), to(3.6, 'hp', 0.4, { x: 93, y: HY }))
    b.m(hs(4.4, 'cry'), mv(4.4, 'hp', 'squash', { amount: 0.08, dur: 0.25 }))
    b.m(hs(5.1, 'ponder'), mv(5.1, 'hp', 'tilt', { amount: -6, dur: 0.4 }))
    b.say(0.5, '下雨了！大家好冷！')
    return scene({
      duration: 5.8, bg: BG,
      actors: CAST({ hp: { emoji: H('float'), x: X, y: FLOAT_Y, pivot: 'center' }, c0: { x: CLOUD_OFF[0].x }, c3: { x: CLOUD_OFF[3].x } }),
      ...b.out(), camera: [start(FUP), ...b.out().camera],
    })
  })(),

  // 河馬說，來我的嘴裡！——他托著下巴想，眼睛一亮；走到岸邊，大嘴巴張成一個大山洞，朝岸上大喊（W1）
  call: (() => {
    const b = base(new Bag(POSE0))
    rain(b, 0, 4.0, { seed: 2 })
    b.c(frame(0.9, 0.7, FB))
    b.m(mv(0.1, 'hp', 'tilt', { amount: 6, dur: 0.45 }))
    b.m(hs(0.6, 'point'), mv(0.6, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: 0.62, kind: 'pop', actor: 'hp', emoji: '💡', dur: 0.5 })
    b.s(0.6, 'blip')
    b.m(hs(1.0, 'walk'), to(1.0, 'hp', 0.55, { x: HX, y: HY }))
    // 大嘴巴張開：好大的山洞
    const OPEN = 1.6
    b.m(hs(OPEN, 'cave'), mv(OPEN, 'hp', 'squash', { amount: -0.1, dur: 0.3 }))
    b.s(OPEN, 'boing')
    shout(b, r2(OPEN + 0.15), { x: 56, y: hp(0.2, 0.4).y })
    b.s(r2(OPEN + 0.15), 'whoosh')
    b.m(mv(2.6, 'hp', 'hop', { amount: 2.5, dur: 0.3 }))
    shout(b, 2.65, { x: 56, y: hp(0.2, 0.4).y })
    b.f({ at: 3.3, kind: 'burst', x: 74, y: 50, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 })
    b.m(mv(3.35, 'hp', 'squash', { amount: 0.06, dur: 0.25 }))
    b.say(1.0, '河馬說，來我的嘴裡！')
    return scene({
      duration: 4.0, bg: BG,
      actors: W1({ hp: { emoji: H('ponder'), x: 93 } }),
      ...b.out(), camera: [start(FR), ...b.out().camera],
    })
  })(),

  // 蛙在嘴裡跳來跳去！——小青蛙跳到岸上（亮相），一跳就跳進大嘴巴；在舌頭上彈來彈去，頭碰到屋頂，河馬被搔癢笑到流淚；
  // 青蛙眨眼好舒服（沒淋到雨了），再跳到嘴巴深處（W1）
  'in:蛙': (() => {
    const b = base(new Bag(POSE0))
    appear(b, 0.05, 'frog', { x: -6, y: feet(BANK) })
    b.m(mv(0.05, 'frog', 'flip'))
    frogHop(b, 0.05, { x: 22, y: BANK }, 0.3)
    frogHop(b, 0.4, { x: SHOW_X, y: BANK }, 0.3)
    shiver(b, 'frog', 0.75, 1.1, 0.5)
    b.f({ at: 0.8, kind: 'pop', actor: 'frog', emoji: '❗', dur: 0.35 })
    // 一跳就進去
    const IN = 1.15
    b.ps(IN, 'frog', 'frog-jump')
    b.m(mv(r2(IN - 0.1), 'frog', 'squash', { amount: 0.2, dur: 0.1 }), to(IN, 'frog', 0.45, { x: 75, y: feet(TONGUE) }, { arc: 16, ease: 'linear' }))
    b.ps(r2(IN + 0.45), 'frog', 'frog')
    b.m(mv(r2(IN + 0.45), 'frog', 'squash', { amount: 0.25, dur: 0.15 }), mv(r2(IN + 0.45), 'hp', 'squash', { amount: 0.04, dur: 0.15 }))
    b.s(IN, 'boing').s(r2(IN + 0.45), 'plop')
    b.c(frame(1.3, 0.45, FM))
    // 在舌頭上彈來彈去：頭碰到屋頂
    const B0 = 1.85
    const xs = [83, 71, 81, 73]
    xs.forEach((x, i) => {
      const at = r2(B0 + i * 0.3)
      b.ps(at, 'frog', 'frog-jump')
      b.m(to(at, 'frog', 0.26, { x, y: feet(TONGUE) }, { arc: 1.2, ease: 'linear' }), mv(r2(at + 0.13), 'frog', 'squash', { amount: -0.15, dur: 0.1 }))
      b.ps(r2(at + 0.26), 'frog', 'frog')
      b.m(mv(r2(at + 0.26), 'frog', 'squash', { amount: 0.2, dur: 0.12 }))
      b.f({ at: r2(at + 0.13), kind: 'burst', x: r1((x + (i ? xs[i - 1] : 75)) / 2), y: r1(ROOF + 1), emoji: '💥', n: 1, scale: 0.35, dur: 0.18 })
      b.s(at, 'boing')
    })
    // 河馬被搔癢，笑到流淚
    b.m(hs(1.95, 'cave-giggle'))
    for (let t = 2.0; t < 3.1; t = r2(t + 0.2)) b.m(mv(t, 'hp', 'shake', { amount: 0.5, dur: 0.18 }))
    b.s(2.0, 'hic')
    // 青蛙眨眼好舒服，揮揮手，跳到嘴巴深處
    const SIT = r2(B0 + 4 * 0.3 + 0.1)
    b.ps(SIT, 'frog', 'frog-wink')
    b.m(mv(SIT, 'frog', 'hop', { amount: 1, dur: 0.2 }))
    b.f({ at: r2(SIT + 0.05), kind: 'pop', actor: 'frog', emoji: '💕', dur: 0.5, scale: 0.7 })
    const GO = r2(SIT + 0.6)
    b.ps(GO, 'frog', 'frog-jump')
    b.m(to(GO, 'frog', 0.3, { x: DEEP.x, y: feet(DEEP.y) }, { arc: 1, ease: 'in' }), mv(GO, 'frog', 'scaleTo', { amount: 0.6, dur: 0.3 }),
      mv(r2(GO + 0.25), 'frog', 'vanish', { dur: 0.1 }))
    b.m(hs(r2(GO + 0.1), 'cave'), mv(r2(GO + 0.35), 'hp', 'squash', { amount: -0.06, dur: 0.25 }))
    b.s(r2(GO + 0.3), 'bubble')
    b.c(frame(r2(GO + 0.2), 0.5, FB))
    b.say(0.5, '蛙在嘴裡跳來跳去！')
    const D = r2(GO + 1.0)
    rain(b, 0, D, { seed: 3 })
    return scene({ duration: D, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 燕子在大牙上玩！——燕子淋得濕答答飛進來（在空的天上停一下），飛進大嘴巴，倒吊在上排大門牙上盪來盪去；
  // 河馬鬥雞眼看門牙；燕子甩甩身上的水，噴了河馬一臉，再翻上來走到嘴巴深處（W1）
  'in:燕': (() => {
    const b = base(new Bag(POSE0))
    const HOV = { x: 48, y: 30 }
    b.c(frame(0.05, 0.4, FREVB))
    appear(b, 0.05, 'bird', { x: -12, y: 28 })
    b.m(mv(0.05, 'bird', 'flip'), to(0.05, 'bird', 0.4, HOV, { ease: 'out' }))
    b.s(0.05, 'whoosh')
    bob(b, 'bird', 0.45, 1.05, 1.3, 0.3)
    b.f({ at: 0.6, kind: 'burst', actor: 'bird', emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
    // 飛進大嘴巴，倒吊在大門牙上
    const HANG = 1.35
    const TIP = { x: TOOTH.x, y: r1(TOOTH.y - 0.42 * BIG) }
    b.ps(1.0, 'bird', 'swallow-carry')
    b.m(to(1.0, 'bird', 0.35, TIP, { ease: 'out' }), mv(1.05, 'bird', 'rotateTo', { amount: 180, dur: 0.3 }))
    b.s(1.0, 'whoosh').s(HANG, 'tap')
    b.c(frame(1.05, 0.45, FM))
    b.m(hs(1.3, 'cave-cross'), mv(1.3, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    // 盪來盪去
    for (let t = HANG + 0.1, i = 0; t < 2.7; t = r2(t + 0.32), i++) b.m(mv(r2(t), 'bird', 'tilt', { amount: i % 2 ? -32 : 32, dur: 0.3 }))
    b.s(1.6, 'slide').s(2.25, 'slide')
    // 甩甩身上的水：噴了河馬一臉
    const SHAKE = 2.8
    b.m(mv(SHAKE, 'bird', 'shake', { amount: 1.2, dur: 0.35 }))
    b.f({ at: r2(SHAKE + 0.05), kind: 'burst', x: TOOTH.x, y: r1(TOOTH.y + 5), emoji: '💦', n: 6, scale: 0.7, dur: 0.45 })
    b.f({ at: r2(SHAKE + 0.15), kind: 'burst', ...hp(0.48, 0.22), emoji: '💧', n: 4, scale: 0.6, dur: 0.4 })
    b.s(SHAKE, 'splash')
    b.m(hs(r2(SHAKE + 0.15), 'cave-giggle'), mv(r2(SHAKE + 0.15), 'hp', 'squash', { amount: 0.08, dur: 0.2 }))
    // 一個後空翻，飛到嘴巴深處
    const GO = r2(SHAKE + 0.6)
    const FLY_Y = r1((ROOF + TONGUE) / 2 + 0.36 * BIG * BIRD_K - 0.42 * BIG)
    b.m(mv(GO, 'bird', 'rotateTo', { amount: -180, dur: 0.25 }), to(GO, 'bird', 0.25, { x: 76, y: FLY_Y }))
    b.ps(r2(GO + 0.25), 'bird', 'swallow')
    b.m(to(r2(GO + 0.3), 'bird', 0.3, { x: DEEP.x, y: FLY_Y }, { ease: 'in' }), mv(r2(GO + 0.3), 'bird', 'scaleTo', { amount: 0.6, dur: 0.3 }), mv(r2(GO + 0.55), 'bird', 'vanish', { dur: 0.1 }))
    b.m(hs(r2(GO + 0.35), 'cave'), mv(r2(GO + 0.6), 'hp', 'squash', { amount: -0.06, dur: 0.25 }))
    b.s(r2(GO + 0.55), 'bubble')
    b.c(frame(r2(GO + 0.45), 0.5, FB))
    b.say(0.45, '燕子在大牙上玩！')
    const D = r2(GO + 1.25)
    rain(b, 0, D, { seed: 4 })
    return scene({ duration: D, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 豹太大了！屁屁在外面！——小豹衝進來煞車（亮相），濕答答發抖；一跳撲向大嘴巴，河馬嘴張到極限、臉漲紅冒汗；
  // 小豹頭先塞進去，屁屁和尾巴卡在嘴巴外面亂踢；河馬吸一大口，咻地吸進去，臉頰鼓一下（W1）
  'in:豹': (() => {
    const b = base(new Bag(POSE0))
    appear(b, 0.05, 'leo', { x: -26, y: feet(BANK) })
    b.m(mv(0.05, 'leo', 'flip'), to(0.05, 'leo', 0.4, { x: SHOW_X - 4, y: feet(BANK) }, { ease: 'out' }))
    b.s(0.05, 'whoosh')
    b.ps(0.45, 'leo', 'leopard-brake')
    b.f({ at: 0.45, kind: 'burst', x: SHOW_X + 6, y: 74, emoji: 'prop:dust-dash', n: 1, scale: 0.9, dur: 0.35 })
    b.s(0.45, 'slide')
    b.ps(0.7, 'leo', 'leopard-wet')
    shiver(b, 'leo', 0.75, 1.15, 0.8)
    // 撲向大嘴巴：河馬嘴張到極限
    const JUMP = 1.2
    b.m(hs(1.1, 'cave-max'), mv(1.1, 'hp', 'squash', { amount: -0.08, dur: 0.25 }))
    b.f({ at: 1.2, kind: 'sweat', actor: 'hp', dur: 1.5 })
    b.c(frame(1.05, 0.5, FMX))
    b.ps(JUMP, 'leo', 'leopard-run')
    const MOUTH = { x: 72, y: feet(57) }
    b.m(to(JUMP, 'leo', 0.35, MOUTH, { arc: 8, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 頭先塞進去：只剩屁屁和尾巴在外面
    const STUCK = r2(JUMP + 0.35)
    b.m(mv(STUCK, 'leo', 'swap', { emoji: 'prop:leopard-run', half: 'right' }), mv(STUCK, 'hp', 'shake', { amount: 0.8, dur: 0.3 }))
    b.s(STUCK, 'bonk')
    b.c({ at: STUCK, dur: 0.25, do: 'shake', amount: 0.5 })
    for (let t = r2(STUCK + 0.15), i = 0; t < 3.2; t = r2(t + 0.18), i++) b.m(mv(t, 'leo', 'tilt', { amount: i % 2 ? -10 : 10, dur: 0.17 }))
    for (let t = r2(STUCK + 0.3); t < 3.1; t = r2(t + 0.45)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.3 }))
    b.s(1.9, 'slide').s(2.5, 'slide')
    // 吸一大口，咻地吸進去
    const SLURP = 3.25
    b.m(mv(SLURP, 'hp', 'squash', { amount: -0.12, dur: 0.3 }), to(SLURP, 'leo', 0.25, { x: 90, y: MOUTH.y }, { ease: 'in' }), mv(SLURP, 'leo', 'scaleTo', { amount: 0.6, dur: 0.25 }),
      mv(r2(SLURP + 0.22), 'leo', 'vanish', { dur: 0.08 }))
    b.s(SLURP, 'deflate')
    b.m(hs(r2(SLURP + 0.3), 'cave'), mv(r2(SLURP + 0.3), 'hp', 'scaleTo', { amount: 1.06, dur: 0.15 }), mv(r2(SLURP + 0.5), 'hp', 'scaleTo', { amount: r2(1 / 1.06), dur: 0.3, ease: 'back' }))
    b.s(r2(SLURP + 0.3), 'bubble')
    b.f({ at: r2(SLURP + 0.35), kind: 'burst', x: 74, y: 50, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 })
    b.c(frame(r2(SLURP + 0.4), 0.5, FB))
    b.say(0.55, '豹太大了！屁屁在外面！')
    const D = r2(SLURP + 1.2)
    rain(b, 0, D, { seed: 5 })
    return scene({ duration: D, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),
  // 雨不下了。大家在嘴裡睡了！——雨停了，烏雲飄走、太陽出來；河馬的嘴巴一下張到極限：三隻擠在裡面睡著了（W1.5）
  full: (() => {
    const b = base(new Bag(POSE0))
    rain(b, 0, 0.9, { seed: 6, per: 4 })
    CLOUD_OFF.forEach((p, i) => b.m(to(r2(0.45 + i * 0.08), `c${i}`, 1.1, p, { ease: 'in' })))
    b.s(0.5, 'whoosh')
    b.c(frame(0.25, 0.6, FR))
    b.m(mv(1.0, 'sun', 'pop', { dur: 0.3 }), mv(1.0, 'hp', 'hop', { amount: 2, dur: 0.25 }))
    b.f({ at: 1.05, kind: 'burst', ...SUN, emoji: '✨', n: 6, scale: 0.7, dur: 0.5 })
    b.s(1.0, 'blip')
    // 大嘴巴張到極限：三隻擠在裡面睡
    const OPEN = 1.65
    b.c(frame(1.4, 0.5, FMX))
    b.m(hs(OPEN, 'cave-max'), mv(OPEN, 'hp', 'squash', { amount: -0.08, dur: 0.3 }))
    dress(b, r2(OPEN - 0.05), 'leo', 'leopard-nap')
    dress(b, r2(OPEN - 0.05), 'bird', 'swallow-nap')
    dress(b, r2(OPEN - 0.05), 'frog', 'frog-sleep')
    b.m(mv(r2(OPEN - 0.05), 'bird', 'flip'))
    appear(b, OPEN, 'leo', IN_LEO, 0.12)
    b.m(mv(OPEN, 'leo', 'scaleTo', { amount: IN_K, dur: 0 }))
    appear(b, r2(OPEN + 0.06), 'frog', IN_FROG, 0.12)
    appear(b, r2(OPEN + 0.12), 'bird', IN_BIRD, 0.12)
    b.s(OPEN, 'boing')
    // 睡得好熟，可是越來越擠：
    // 一、打呼一吸一吐：三隻的肚子一起一伏，河馬的臉頰跟著鼓起來、扁下去（一次比一次用力）
    for (const [id, t] of [['leo', 2.0], ['frog', 2.2], ['bird', 2.5], ['leo', 3.3], ['frog', 3.6], ['bird', 3.9]] as const) b.f({ at: t, kind: 'zzz', actor: id, dur: 1.2 })
    ;[[1.9, 0.05], [2.5, 0.07], [3.1, 0.09], [3.7, 0.12]].forEach(([t, a]) => {
      b.m(mv(t, 'hp', 'squash', { amount: a, dur: 0.55 }), mv(t, 'leo', 'squash', { amount: -0.05, dur: 0.55 }), mv(r2(t + 0.15), 'bird', 'hop', { amount: 0.8, dur: 0.4 }))
      b.s(t, 'bubble')
    })
    // 二、豹翻個身，一屁股把蛙壓扁
    const ROLL = 2.25
    b.m(mv(ROLL, 'leo', 'tilt', { amount: -18, dur: 0.4 }), to(ROLL, 'leo', 0.2, { x: IN_LEO.x - 3, y: IN_LEO.y }))
    b.ps(r2(ROLL + 0.15), 'frog', 'frog-flat')
    b.m(mv(r2(ROLL + 0.15), 'frog', 'squash', { amount: 0.3, dur: 0.2 }), mv(r2(ROLL + 0.15), 'hp', 'shake', { amount: 0.5, dur: 0.25 }))
    b.f({ at: r2(ROLL + 0.15), kind: 'burst', x: IN_FROG.x, y: r1(MAX_FLOOR - 2), emoji: '💥', n: 1, scale: 0.4, dur: 0.2 })
    b.s(r2(ROLL + 0.15), 'deflate')
    // 三、蛙鼓著臉推回去：豹被推回原位、撞到河馬的臉頰
    const PUSH = 2.85
    b.ps(PUSH, 'frog', 'frog')
    b.m(mv(PUSH, 'frog', 'squash', { amount: -0.2, dur: 0.25 }), mv(r2(PUSH - 0.05), 'frog', 'scaleTo', { amount: 1.15, dur: 0.1 }), mv(r2(PUSH + 0.35), 'frog', 'scaleTo', { amount: +(1 / 1.15).toFixed(4), dur: 0.15 }))
    b.f({ at: PUSH, kind: 'pop', actor: 'frog', emoji: '💢', dur: 0.4, scale: 0.7 })
    b.m(to(r2(PUSH + 0.05), 'leo', 0.15, IN_LEO, { ease: 'out' }), mv(r2(PUSH + 0.05), 'leo', 'tilt', { amount: 12, dur: 0.3 }), mv(r2(PUSH + 0.2), 'hp', 'shake', { amount: 0.7, dur: 0.3 }))
    b.s(PUSH, 'boing').s(r2(PUSH + 0.2), 'bonk')
    b.ps(r2(PUSH + 0.55), 'frog', 'frog-sleep')
    // 四、汗越滴越多、抖得越來越兇，最後一拍憋到滿臉通紅（紅臉接到 sneeze 的開頭）
    b.f({ at: 2.0, kind: 'sweat', actor: 'hp', dur: 0.8 }, { at: 2.9, kind: 'sweat', actor: 'hp', dur: 0.8, scale: 1.3 }, { at: 3.6, kind: 'sweat', actor: 'hp', dur: 1.0, scale: 1.6 })
    b.f({ at: 3.65, kind: 'burst', ...hp(0.62, 0.12), emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    for (let t = 3.4, a = 0.4; t < 4.55; t = r2(t + 0.2), a = r2(a + 0.08)) b.m(mv(t, 'hp', 'shake', { amount: a, dur: 0.18 }))
    b.m({ at: 3.9, actor: 'hp', do: 'tint', filter: RED })
    b.m(mv(3.9, 'hp', 'squash', { amount: 0.1, dur: 0.3 }))
    b.f({ at: 3.95, kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.5 })
    b.s(3.9, 'hic')
    b.say(0.4, '雨不下了。大家在嘴裡睡了！')
    const D = 4.6
    return scene({ duration: D, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 河馬一噴，大家都飛起來了！——燕子睡得翻來翻去，尾巴掃到河馬的鼻孔：好癢；吸一口、再吸一大口（往後仰），
  // 哈啾！一個超大的噴嚏，三隻都噴上天；他揉揉鼻子往上看（W2）
  sneeze: (() => {
    const b = base(new Bag(POSE15))
    b.m(mv(0, 'leo', 'scaleTo', { amount: IN_K, dur: 0 }))
    for (let t = 0.15, i = 0; t < 1.15; t = r2(t + 0.25), i++) b.m(mv(t, 'bird', 'tilt', { amount: i % 2 ? -22 : 22, dur: 0.24 }))
    b.m(to(0.15, 'bird', 0.3, { x: IN_BIRD.x - 2, y: IN_BIRD.y - 2 }))
    b.f({ at: 0.35, kind: 'burst', ...MAX_NOSE, emoji: '✨', n: 3, scale: 0.45, dur: 0.3 })
    b.f({ at: 0.85, kind: 'burst', ...MAX_NOSE, emoji: '✨', n: 3, scale: 0.45, dur: 0.3 })
    for (let t = 0.45; t < 1.2; t = r2(t + 0.15)) b.m(mv(t, 'hp', 'shake', { amount: 0.35, dur: 0.13 }))
    b.f({ at: 0.5, kind: 'sweat', actor: 'hp', dur: 0.8 })
    b.s(0.5, 'hic')
    for (const [id, t] of [['leo', 0.1], ['frog', 0.4]] as const) b.f({ at: t, kind: 'zzz', actor: id, dur: 1.0 })
    // 吸一口：三隻醒過來
    const IN1 = 1.25
    b.m(mv(IN1, 'hp', 'squash', { amount: -0.1, dur: 0.45 }))
    b.s(IN1, 'whoosh')
    b.ps(IN1, 'frog', 'frog-freeze')
    b.ps(IN1, 'leo', 'leopard-wet')
    b.ps(IN1, 'bird', 'swallow')
    b.m(mv(IN1, 'bird', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(IN1 + 0.05), kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.45 })
    // 再吸一大口：整個人往後仰（嘴巴朝上，三隻掉進去看不到）
    const IN2 = 1.8
    const ACHOO_TINT = 2.3
    b.m({ at: ACHOO_TINT, actor: 'hp', do: 'tint', filter: '' })
    b.m(hs(IN2, 'cave-inhale'), mv(IN2, 'hp', 'squash', { amount: -0.12, dur: 0.45 }))
    for (const id of ['leo', 'frog', 'bird']) b.m(mv(IN2, id, 'vanish', { dur: 0.06 }))
    b.f({ at: IN2, kind: 'burst', ...hp(0.48, 0.22), emoji: '💨', n: 4, scale: 0.6, dur: 0.4 })
    b.s(IN2, 'whoosh')
    b.c(frame(1.7, 0.5, FR))
    // 哈啾！
    const ACHOO = 2.3
    b.m(hs(ACHOO, 'achoo'), to(ACHOO, 'hp', 0.12, { x: HX - 3, y: HY }), mv(ACHOO, 'hp', 'squash', { amount: 0.12, dur: 0.25 }))
    b.c({ at: ACHOO, dur: 0.35, do: 'shake', amount: 1 })
    b.c(frame(r2(ACHOO + 0.05), 0.55, FS))
    b.s(ACHOO, 'achoo')
    b.f({ at: ACHOO, kind: 'blow', actor: 'hp', dx: -14, dy: 6, to: { x: 20, y: 22 }, dur: 0.6 })
    b.f({ at: ACHOO, kind: 'burst', ...hp(0.12, 0.38, HX - 3), emoji: '💦', n: 6, scale: 0.8, dur: 0.45 })
    const OUT = hp(0.35, 0.42, HX - 3)
    for (const [id, pose, dt, arc] of [['leo', 'leopard-splat', 0, 12], ['frog', 'frog-spin', 0.05, 16], ['bird', 'swallow', 0.1, 8]] as const) {
      const at = r2(ACHOO + dt)
      dress(b, r2(at - 0.03), id, pose)
      appear(b, at, id, mid(id, pose, OUT.x, OUT.y), 0.08)
      b.m(to(at, id, 0.8, SKY[id], { arc, ease: 'linear' }), mv(at, id, 'spin', { times: 2, dur: 0.8, pivot: 'center' }))
    }
    b.s(r2(ACHOO + 0.1), 'boing')
    // 揉揉鼻子往上看：三隻在天上翻滾
    b.m(hs(3.05, 'sniff'), to(3.05, 'hp', 0.3, { x: HX, y: HY }))
    b.m(mv(3.6, 'hp', 'tilt', { amount: -5, dur: 0.5 }))
    tumble(b, 3.1, 5.0)
    b.say(1.6, '河馬一噴，大家都飛起來了！')
    return scene({ duration: 5.0, bg: BG, actors: W15({ hp: { emoji: H('cave-max'), tint: RED } }), ...b.out(), camera: [start(FMX), ...b.out().camera] })
  })(),

  // 是頭！大家在河馬的頭上！——三隻咚、咚、咚落在他頭上疊成一座塔（燕子落在他頭上的蝴蝶結旁邊），每落一隻他就往水裡沉一點；
  // 他張開手保持平衡，塔晃來晃去，往左一倒——他趕快往左一跳接住；大家一起笑
  'land:頭': (() => {
    const b = base(new Bag(POSE2))
    b.m(hs(0.1, 'balance'), mv(0.1, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    b.c(frame(0.1, 0.6, view(1.2, 26, 0)))
    // 每落一隻，他就往水裡沉一點；身上的動物跟著一起往下（燕子落在他的鼻子上）
    const SINK = 2
    const head = (dy: number, x = HX) => hp(0.45, 0.12, x, HY + dy)
    const nose = (dy: number, x = HX) => hp(0.27, 0.21, x, HY + dy)
    const LEO_T = tall('leo', 'leopard-sit', 0.11)
    const at3 = [0.55, 0.9, 1.25]
    let dy = 0
    const place = (at: number, n: number, x = HX, dur = 0.15) => {
      const h = head(dy, x)
      const ps: [string, Vec][] = [['leo', onto('leo', 'leopard-sit', h.x, h.y + 1)], ['frog', onto('frog', 'frog', h.x, h.y + 1 - LEO_T + 1)], ['bird', onto('bird', 'swallow', nose(dy, x).x, nose(dy, x).y)]]
      ps.slice(0, n).forEach(([id, p]) => b.m(to(at, id, dur, p, { ease: 'out' })))
    }
    ;(['leo', 'frog', 'bird'] as const).forEach((id, i) => {
      const at = at3[i]
      const pose = ['leopard-sit', 'frog', 'swallow'][i]
      const h = head(dy)
      const target = i === 0 ? onto('leo', pose, h.x, h.y + 1) : i === 1 ? onto('frog', pose, h.x, h.y + 1 - LEO_T + 1) : onto('bird', pose, nose(dy).x, nose(dy).y)
      b.m(to(r2(at - 0.4), id, 0.4, target, { ease: 'in' }))
      b.ps(at, id, pose)
      b.m(mv(at, id, 'squash', { amount: 0.25, dur: 0.15 }))
      if (id === 'bird') b.m(mv(r2(at - 0.4), 'bird', 'flip'))
      dy += SINK
      b.m(to(at, 'hp', 0.15, { x: HX, y: HY + dy }, { ease: 'out' }), mv(at, 'hp', 'squash', { amount: 0.08, dur: 0.18 }))
      // 上面的（連剛落下的）跟著一起往下
      place(at, i + 1)
      b.f({ at, kind: 'burst', x: HX, y: WATER, emoji: '💦', n: 4, scale: 0.6, dur: 0.35 })
      b.s(at, 'boing')
    })
    // 晃來晃去
    for (let t = 1.55, i = 0; t < 2.6; t = r2(t + 0.3), i++) {
      const a = i % 2 ? -1 : 1
      b.m(mv(t, 'hp', 'tilt', { amount: 4 * a, dur: 0.28 }), mv(t, 'leo', 'tilt', { amount: 7 * a, dur: 0.28 }), mv(t, 'frog', 'tilt', { amount: 12 * a, dur: 0.28 }), mv(t, 'bird', 'tilt', { amount: 8 * a, dur: 0.28 }))
    }
    b.s(1.6, 'slide').s(2.2, 'slide')
    // 往左一倒：大家嚇一跳，他往左一跳接住
    const TIP = 2.65
    b.m(mv(TIP, 'leo', 'tilt', { amount: -25, dur: 0.5 }), mv(TIP, 'frog', 'tilt', { amount: -35, dur: 0.5 }))
    b.ps(TIP, 'frog', 'frog-freeze')
    b.ps(TIP, 'leo', 'leopard-wet')
    b.f({ at: TIP, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 })
    b.m(to(r2(TIP + 0.1), 'hp', 0.3, { x: HX - 6, y: HY + dy }, { arc: 3 }))
    {
      const h = head(dy, HX - 6)
      b.m(to(r2(TIP + 0.1), 'leo', 0.3, onto('leo', 'leopard-wet', h.x, h.y + 1), { arc: 3 }),
        to(r2(TIP + 0.1), 'frog', 0.3, onto('frog', 'frog-freeze', h.x, h.y + 1 - LEO_T + 1), { arc: 4 }),
        to(r2(TIP + 0.1), 'bird', 0.3, onto('bird', 'swallow', nose(dy, HX - 6).x, nose(dy, HX - 6).y), { arc: 3 }))
    }
    b.s(TIP, 'whoosh').s(r2(TIP + 0.4), 'plop')
    b.f({ at: r2(TIP + 0.4), kind: 'burst', x: HX - 6, y: WATER, emoji: '💦', n: 5, scale: 0.7, dur: 0.4 })
    // 大家一起笑
    const LAUGH = 3.25
    b.m(hs(LAUGH, 'laugh'))
    b.ps(LAUGH, 'leo', 'leopard-happy')
    b.ps(LAUGH, 'frog', 'frog-wink')
    b.f({ at: r2(LAUGH + 0.1), kind: 'pop', actor: 'bird', emoji: '💕', dur: 0.6, scale: 0.7 })
    for (let t = r2(LAUGH + 0.05); t < 4.6; t = r2(t + 0.3)) b.m(mv(t, 'hp', 'shake', { amount: 0.5, dur: 0.25 }), mv(t, 'leo', 'hop', { amount: 1.5, dur: 0.25 }), mv(r2(t + 0.1), 'bird', 'hop', { amount: 2, dur: 0.2 }))
    b.s(LAUGH, 'cheer')
    b.say(0.3, '是頭！大家在河馬的頭上！')
    return scene({ duration: 4.8, bg: BG, actors: W2(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),
  // 是車！河馬一坐，車變矮了！——一台小藍車從岸上開過來，三隻咚、咚、咚落在車上；河馬也想坐，爬上岸一跳，
  // 一屁股坐上去：車被他坐得扁扁的，三隻彈起來（蛙落在他頭上）；他站在扁扁的車上，大家一起笑
  'land:車': (() => {
    const b = base(new Bag(POSE2))
    const CX = 38
    const BOT = 78
    const CAR = onto('car', 'car-blue', CX, BOT)
    const ROOF = r1(BOT - tall('car', 'car-blue', 0.33))
    b.c(frame(0.1, 0.6, view(1.15, 2, 0)))
    appear(b, 0.05, 'car', { x: -24, y: CAR.y })
    b.m(to(0.07, 'car', 0.6, CAR, { ease: 'out' }))
    b.f({ at: 0.6, kind: 'puff', actor: 'car', dur: 0.4 })
    b.s(0.05, 'whoosh')
    b.m(hs(0.3, 'surprised'), mv(0.3, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    // 咚、咚、咚：豹在車頂、蛙在前面的引擎蓋、燕子在後面
    const spots = [
      ['leo', 'leopard-sit', CX, ROOF, 0.85],
      ['frog', 'frog', CX + 12, r1(BOT - tall('car', 'car-blue', 0.58)), 1.05],
      ['bird', 'swallow', CX - 12, r1(BOT - tall('car', 'car-blue', 0.6)), 1.25],
    ] as const
    for (const [id, pose, x, y, at] of spots) {
      b.m(to(r2(at - 0.4), id, 0.4, onto(id, pose, x, y), { ease: 'in' }))
      b.ps(at, id, pose)
      b.m(mv(at, id, 'squash', { amount: 0.25, dur: 0.15 }), mv(at, 'car', 'squash', { amount: 0.08, dur: 0.15 }))
      b.s(at, 'boing')
    }
    b.m(mv(0.85, 'bird', 'flip'))
    // 河馬也想坐：爬上岸、一跳
    b.m(hs(1.2, 'happy'), mv(1.2, 'hp', 'hop', { amount: 2.5, dur: 0.25 }))
    b.m(hs(1.45, 'walk'), to(1.45, 'hp', 0.4, { x: 60, y: r1(77 - 0.46 * S) }))
    b.s(1.45, 'splash')
    b.f({ at: 1.5, kind: 'burst', x: 64, y: WATER, emoji: '💦', n: 4, scale: 0.6, dur: 0.35 })
    const JUMP = 1.9
    const SIT = 2.25
    const SIT_Y = r1(ROOF - 0.46 * S)
    b.m(hs(JUMP, 'jump'), to(JUMP, 'hp', r2(SIT - JUMP), { x: CX, y: SIT_Y }, { arc: 8, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 三隻嚇一跳
    b.ps(2.0, 'frog', 'frog-freeze')
    b.ps(2.0, 'leo', 'leopard-wet')
    b.f({ at: 2.0, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.35 })
    // 一屁股坐下去：車變矮了
    const FLAT = 1.45
    const LOW = r1(BOT - tall('car', 'car-blue', 0.33) / FLAT)
    const LOW_Y = r1(LOW - 0.46 * S)
    b.m(hs(SIT, 'sit'), mv(SIT, 'car', 'stretchTo', { amount: FLAT, dur: 0.12, ease: 'out' }), to(SIT, 'hp', 0.12, { x: CX, y: LOW_Y }, { ease: 'out' }), mv(r2(SIT + 0.12), 'hp', 'squash', { amount: 0.12, dur: 0.2 }))
    b.c({ at: SIT, dur: 0.3, do: 'shake', amount: 0.8 })
    b.s(SIT, 'bonk').s(r2(SIT + 0.1), 'deflate')
    b.f({ at: SIT, kind: 'burst', x: CX, y: BOT - 2, emoji: 'prop:dust-dash', n: 2, scale: 0.8, dur: 0.4 })
    // 三隻被彈起來：豹落在扁扁的車頭、燕子落在車尾、蛙落在河馬的頭上
    const POP = r2(SIT + 0.02)
    const HEAD = hp(0.5, 0.17, CX, LOW_Y)
    b.ps(POP, 'leo', 'leopard-splat')
    b.ps(POP, 'frog', 'frog-spin')
    b.m(to(POP, 'leo', 0.55, onto('leo', 'leopard-splat', 58, LOW), { arc: 18, ease: 'linear' }), mv(POP, 'leo', 'spin', { times: 1, dur: 0.55, pivot: 'center' }))
    b.m(to(POP, 'frog', 0.6, onto('frog', 'frog-spin', HEAD.x, HEAD.y), { arc: 20, ease: 'linear' }), mv(POP, 'frog', 'spin', { times: 2, dur: 0.6, pivot: 'center' }))
    b.m(to(POP, 'bird', 0.5, onto('bird', 'swallow', 18, LOW), { arc: 14, ease: 'linear' }))
    b.ps(r2(POP + 0.55), 'leo', 'leopard-happy')
    b.ps(r2(POP + 0.6), 'frog', 'frog')
    b.m(mv(r2(POP + 0.55), 'leo', 'squash', { amount: 0.2, dur: 0.15 }), mv(r2(POP + 0.6), 'frog', 'squash', { amount: 0.25, dur: 0.15 }))
    b.s(r2(POP + 0.55), 'boing')
    // 他站在扁扁的車上，大家一起笑
    const LAUGH = 3.05
    const HEAD2 = hp(0.5, 0.1, CX, LOW_Y)
    b.m(hs(LAUGH, 'laugh'), to(LAUGH, 'frog', 0.12, onto('frog', 'frog', HEAD2.x, HEAD2.y)))
    b.ps(r2(LAUGH + 0.1), 'frog', 'frog-wink')
    b.f({ at: r2(LAUGH + 0.15), kind: 'pop', actor: 'bird', emoji: '💕', dur: 0.6, scale: 0.7 })
    for (let t = r2(LAUGH + 0.05); t < 5.0; t = r2(t + 0.3)) b.m(mv(t, 'hp', 'shake', { amount: 0.5, dur: 0.25 }), mv(r2(t + 0.08), 'leo', 'hop', { amount: 1.5, dur: 0.25 }), mv(r2(t + 0.15), 'bird', 'hop', { amount: 2, dur: 0.2 }))
    b.s(LAUGH, 'cheer')
    b.say(0.45, '是車！河馬一坐，車變矮了！')
    return scene({ duration: 5.2, bg: BG, actors: W2(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是山！大家回到河馬的嘴裡了！——三隻落在雪山的山頂：好冷，抖個不停；河馬張開大嘴巴叫他們；
  // 蛙、燕子、豹一個接一個從山坡溜下來、飛進大嘴巴——豹又太大了，屁屁卡在外面；河馬笑到流淚，大家一起笑
  'land:山': (() => {
    const b = base(new Bag(POSE2))
    b.c(frame(0.1, 0.6, view(1.25, 0, 0)))
    // 山坡：山頂 PEAK，右邊的山腳約在 (50, 76)
    const slope = (x: number) => r1(PEAK.y + (x - PEAK.x) * ((76 - PEAK.y) / (50 - PEAK.x)))
    const left = (x: number) => r1(PEAK.y + (PEAK.x - x) * ((76 - PEAK.y) / (50 - PEAK.x)))
    const tops = [
      ['leo', 'leopard-wet', PEAK.x, r1(PEAK.y + 3), 0.55],
      ['frog', 'frog-freeze', 33, slope(33), 0.8],
      ['bird', 'swallow', 16, left(16), 1.0],
    ] as const
    // 燕子本來朝右：往左飛去雪山先翻面（等一下溜下來再翻一次，剛好朝右）
    b.m(mv(0.5, 'bird', 'flip'))
    for (const [id, pose, x, y, at] of tops) {
      b.m(to(r2(at - 0.45), id, 0.45, onto(id, pose, x, y), { ease: 'in' }))
      b.ps(at, id, pose)
      b.m(mv(at, id, 'squash', { amount: 0.25, dur: 0.15 }))
      b.f({ at, kind: 'burst', x, y, emoji: '❄️', n: 4, scale: 0.5, dur: 0.35 })
      b.s(at, 'plop')
    }
    // 好冷
    shiver(b, 'leo', 0.7, 1.9, 0.8)
    shiver(b, 'frog', 0.9, 1.9, 0.6)
    shiver(b, 'bird', 1.1, 2.6, 0.6)
    b.f({ at: 1.2, kind: 'sweat', actor: 'leo', dur: 0.6 })
    // 河馬張開大嘴巴叫他們回來
    b.m(hs(0.6, 'surprised'), mv(0.6, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    const CALL = 1.3
    b.m(hs(CALL, 'cave'), mv(CALL, 'hp', 'squash', { amount: -0.08, dur: 0.25 }))
    shout(b, r2(CALL + 0.1), { x: 52, y: hp(0.2, 0.4).y })
    b.s(CALL, 'boing')
    // 一個接一個溜下來、飛進大嘴巴
    const FOOT = { x: 50, y: 76 }
    const slide = (id: 'frog' | 'bird' | 'leo', at: number, slidePose: string, end: Vec, endPose: string) => {
      b.m(mv(at, id, 'flip'))
      if (slidePose !== b.pose[id]) b.ps(at, id, slidePose)
      b.m(mv(at, id, 'rotateTo', { amount: 25, dur: 0.15 }), to(at, id, 0.45, onto(id, slidePose, FOOT.x - 3, FOOT.y), { ease: 'in' }))
      b.f({ at: r2(at + 0.1), kind: 'puff', actor: id, dur: 0.35 })
      b.s(at, 'slide')
      const go = r2(at + 0.45)
      b.m(mv(go, id, 'rotateTo', { amount: -25, dur: 0.15 }), to(go, id, 0.4, end, { arc: 10, ease: 'linear' }), mv(r2(go + 0.38), id, 'rotateTo', { amount: 0, dur: 0.05 }))
      b.s(go, 'whoosh')
      return r2(go + 0.4)
    }
    const IN1 = slide('frog', 1.75, 'frog-jump', onto('frog', 'frog', 85, TONGUE), 'frog')
    b.ps(IN1, 'frog', 'frog')
    b.m(mv(IN1, 'frog', 'squash', { amount: 0.25, dur: 0.15 }), mv(IN1, 'hp', 'squash', { amount: 0.05, dur: 0.15 }))
    b.s(IN1, 'plop')
    const IN2 = slide('bird', 2.4, 'swallow', onto('bird', 'swallow', 77, TONGUE), 'swallow')
    b.m(mv(IN2, 'bird', 'squash', { amount: 0.2, dur: 0.15 }), mv(IN2, 'hp', 'squash', { amount: 0.05, dur: 0.15 }))
    b.s(IN2, 'plop')
    // 豹又太大了：頭塞進去，屁屁卡在外面
    const STUCK = slide('leo', 3.0, 'leopard-run', mid('leo', 'leopard-run', 67, r1((ROOF + TONGUE) / 2 + 1)), 'leopard-run')
    b.m(mv(STUCK, 'leo', 'swap', { emoji: 'prop:leopard-run', half: 'right' }), mv(STUCK, 'hp', 'shake', { amount: 0.8, dur: 0.3 }))
    b.c({ at: STUCK, dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(STUCK, 'bonk')
    b.c(frame(r2(STUCK - 0.2), 0.5, around(2.0, { x: 74, y: 50 })))
    // 屁屁卡在外面：尾巴亂甩、跟著大家笑得一跳一跳
    for (let t = r2(STUCK + 0.15), i = 0; t < 5.3; t = r2(t + 0.18), i++) b.m(mv(t, 'leo', 'tilt', { amount: i % 2 ? -10 : 10, dur: 0.17 }))
    for (let t = r2(STUCK + 0.4); t < 5.3; t = r2(t + 0.36)) b.m(mv(t, 'leo', 'hop', { amount: 1.2, dur: 0.3 }))
    // 大家一起笑
    const LAUGH = r2(STUCK + 0.3)
    b.m(hs(LAUGH, 'cave-giggle'))
    b.ps(LAUGH, 'frog', 'frog-wink')
    b.f({ at: r2(LAUGH + 0.1), kind: 'pop', actor: 'bird', emoji: '💕', dur: 0.6, scale: 0.7 })
    for (let t = r2(LAUGH + 0.05); t < 5.4; t = r2(t + 0.25)) b.m(mv(t, 'hp', 'shake', { amount: 0.5, dur: 0.22 }), mv(r2(t + 0.1), 'bird', 'hop', { amount: 1.5, dur: 0.2 }), mv(r2(t + 0.05), 'frog', 'hop', { amount: 1, dur: 0.2 }))
    b.s(LAUGH, 'cheer')
    b.say(0.3, '是山！大家回到河馬的嘴裡了！')
    return scene({ duration: 5.6, bg: BG, actors: W2(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),
}

export default scenes
