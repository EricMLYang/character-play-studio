import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Ease, Move, Vec } from '../../anim/clip'
import { cord } from '../../anim/shape'
import type { Scenes } from './index'

// 誰來拉車？：爸爸（hero:eric）開著天藍色的敞篷小車，載楊捷睿（hero:yang）去玩。鄉下的土路，晴天。
//
// 爸爸和楊捷睿開車去玩：小車從左邊開進來，一路顛、兩個人唱歌；前面路上有一個洞（洞邊一堆土）。
// 車子到洞裡了：車開過去，前輪咚一聲陷進洞，車頭栽下去；爸爸踩油門，輪子只會噴土（W0）。
// 爸爸推，楊捷睿推：兩個人跳下車，爸爸推車屁股、楊捷睿推爸爸的屁股；一起用力，車頭快上來了——又咚地掉回洞裡，兩個人跌坐，
//   爬起來彎腰喘氣（W1）。
// 叫＿來拉車（有目標；誰來都從右邊咬住車頭的繩子，W1 開頭、幫倒忙的回到 W1）：
//   牛：一頭牛衝進來，繩子綁好、轉身，一步一步拉，車頭從洞裡拔出來，整台車被拉回路上；兩個人跳起來歡呼（E1）。
//   蝶：五隻蝴蝶飛進來，一起拉繩子、拚命拍翅膀、冒汗，車子不動；牠們飛去抓爸爸舉高的手——爸爸被抬上天、腳亂踢，
//     楊捷睿笑翻；蝴蝶累了一鬆手，爸爸咚地趴在地上、頭暈；蝴蝶飛走，爸爸爬起來喘氣。
//   蟲：一隻小毛毛蟲爬進來，咬住繩子用力拉，身體越拉越長——啪！彈回去，整隻飛過車子，黏在爸爸的鼻子上當鬍子；
//     爸爸憋、憋、大噴嚏，毛毛蟲被噴到天上。
// 牛走了。大家上車，去玩：牛點點頭走掉，兩個人揮手、跳回車上，爸爸指著前面（W2）。
// 去＿裡玩（都可以；三段都先讓車開出畫面，新的地方在空空的舞台上冒出來亮相，車子再從左邊開進來）：
//   田：一大塊田字形的菜田；車停在田邊，田裡跳出三隻蛙，一隻跳到爸爸頭上、一隻跳到楊捷睿頭上、一隻跳上車頭，輪流呱呱叫。
//   山：一座尖尖的雪山；車子變小（開遠了）一路爬上去，停在最尖的山頂上搖搖晃晃，兩個人歡呼；車子往後一倒，
//     整台車倒著溜下山、衝回路上，兩個人頭暈；楊捷睿跳起來還要再玩。
//   林：三棵大樹；兩個人下車看樹，猴子從樹上盪下來跳進駕駛座，把車開走；爸爸追出去，車子繞了一圈從左邊開回來，
//     爸爸跟在車子後面跑；猴子停好車，大笑跳回樹上，爸爸彎腰喘氣，楊捷睿笑到跳。
// 聲音：車 rumble／whoosh、顛 tap、咚 bonk、噴土 crack、牛 rumble、繩子 boing、蝴蝶 blip、毛毛蟲 slide／boing、噴嚏 achoo、
//   蛙 plop／blip、山頂 cheer、溜下山 slide、猴子 hic、喇叭 blip。
//
// 站位（接戲靠這幾個數字）：
// 小車 prop:car-blue（size C 48，flip 朝右）只畫門以下（half 'bottom'、cut CUT）＝敞篷車。爸爸、楊捷睿坐車時排在車子前面的陣列裡（畫在車後面），
//   門擋住下半身；位置照車子的中心、大小、角度算（Car 類別：一起移動、一起轉、一起縮放）。坐在車上的腳底要在 70 以上（引擎才不會幫他們踩步伐）。
// W0（車子到洞裡了＝推的開頭）：車子 STUCK（車頭栽進洞，轉 9 度），兩個人坐在車上。
// W1（等「叫＿來拉車」）：車子 STUCK；爸爸 tired 站在 DX、楊捷睿 tired 站在 YX，都朝右。
// E1（牛的結尾＝牛走了的開頭）：車子 OUT（路上）；牛在 COW_END 朝左；兩個人 happy 站在 DX／YX。
// W2（等「去＿裡玩」）：車子 OUT，兩個人坐在車上（爸爸 point、楊捷睿 happy）。洞、土堆還在。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 晴天的鄉下：藍天、土黃色的路 */
const BG = { top: '#5DB4EC', bottom: '#D4F1FF', floor: '#C9A46E', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues) }
  }
}

// —— 鏡頭（只有臉部近景自己定；其他交給自動取景）
const MID = { x: 80, y: 45 }
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: f.z === 1 ? MID : aim(f.c, f.z) })

// —— 小車與坐在上面的人
const C = 48
/** 門的上緣（圖的 v 0.56）：切掉車頂與窗戶，變成敞篷車 */
const CUT = 0.56
/** 車子在路上時的中心高度 */
const ROAD = gy(C)
const DS = 36
const YS = 28
const KS = 5
const MK = 20
type G = { x: number; y: number; s: number; r: number }
type Mem = { size: number; float?: boolean; off: Vec }
/** 每個跟著車子走的東西：大小、在車上的位置（車子朝右、原大小時，相對車子中心） */
const MEM: Record<string, Mem> = {
  car: { size: C, off: { x: 0, y: 0 } },
  dad: { size: DS, off: { x: 6, y: -2.6 } },
  yang: { size: YS, off: { x: -9, y: -0.4 } },
  /** 車屁股保險桿上的繩結（繩子從這裡往左拉出去：車子要倒著拉出洞） */
  knot: { size: KS, float: true, off: { x: -22, y: 12 } },
  /** 猴子坐駕駛座 */
  mk: { size: MK, off: { x: 6, y: -0.9 } },
}
const rot = (p: Vec, deg: number): Vec => {
  const a = (deg * Math.PI) / 180
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }
}
/** 畫出來的中心要在 c、縮放 s 時，劇本的 y 要寫多少（縮放以圖的 v 0.92 為支點；地上的小角色以腳底放大） */
const yOf = (m: Mem, c: number, s: number) => {
  const k = castScale(m.size)
  return m.float ? c - 0.42 * m.size * k * (1 - s) : c - 0.42 * m.size + 0.42 * m.size * k * s
}
const place = (g: G, id: string): Vec => {
  const m = MEM[id]
  const o = rot({ x: m.off.x * g.s, y: m.off.y * g.s }, g.r)
  return { x: r1(g.x + o.x), y: r1(yOf(m, g.y + o.y, g.s)) }
}
/** 地上的東西（車子以外）畫出來的中心：給頭頂、鼻子這些位置用 */
const center = (id: string, g: G): Vec => {
  const m = MEM[id]
  const o = rot({ x: m.off.x * g.s, y: m.off.y * g.s }, g.r)
  return { x: g.x + o.x, y: g.y + o.y }
}

class Car {
  g: G
  on: string[]
  constructor(g: G, on: string[]) { this.g = { ...g }; this.on = [...on] }
  /** 車子（和坐在上面的、繩結）一起移動、縮放、轉 */
  go(b: Bag, at: number, dur: number, to: Partial<G>, ease: Ease = 'inOut', arc?: number) {
    const n = { ...this.g, ...to }
    for (const id of ['car', 'knot', ...this.on]) {
      b.m({ at, actor: id, do: 'moveTo', to: place(n, id), dur, ease, ...(arc ? { arc } : {}) })
      if (n.s !== this.g.s) b.m({ at, actor: id, do: 'scaleTo', amount: n.s / this.g.s, dur, ease })
      if (n.r !== this.g.r) b.m({ at, actor: id, do: 'rotateTo', amount: r1(n.r - this.g.r), dur, ease })
    }
    this.g = n
  }
  /** 一起跳一下（路上顛） */
  hop(b: Bag, at: number, amount: number, dur: number) {
    for (const id of ['car', 'knot', ...this.on]) b.m({ at, actor: id, do: 'hop', amount, dur })
  }
  /** 一起消失、一起出現（開出畫面以後換地方） */
  vanish(b: Bag, at: number) { for (const id of ['car', ...this.on]) b.m({ at, actor: id, do: 'vanish', dur: 0.01 }) }
  pop(b: Bag, at: number) { for (const id of ['car', ...this.on]) b.m({ at, actor: id, do: 'pop', dur: 0.01 }) }
}
/** 一開場就轉著的（車頭栽在洞裡）：t=0 一起轉好 */
const tilt0 = (g: G, ids: string[]): Move[] => (g.r ? ['car', 'knot', ...ids].map((actor) => ({ at: 0, actor, do: 'rotateTo' as const, amount: g.r, dur: 0 })) : [])

const OUT: G = { x: 62, y: ROAD, s: 1, r: 0 }
/** 車頭栽進洞裡 */
const STUCK: G = { x: 81, y: r1(ROAD + 2.5), s: 1, r: 12 }

const car = (g: G, more: Partial<Actor> = {}): Actor => ({ id: 'car', emoji: 'prop:car-blue', ...place(g, 'car'), size: C, flip: true, half: 'bottom', cut: CUT, pivot: 'center', ...more })
const knot = (g: G): Actor => ({ id: 'knot', emoji: '🪢', ...place(g, 'knot'), size: KS, float: true, pivot: 'center', hidden: true })
const ER = (pose: string) => `hero:eric/${pose}`
const YG = (pose: string) => `hero:yang/${pose}`
const dad = (pose: string, p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: ER(pose), ...p, size: DS, flip: true, pivot: 'center', ...more })
const yang = (pose: string, p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: YG(pose), ...p, size: YS, flip: true, pivot: 'center', ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dad', do: 'swap', emoji: ER(pose) })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: YG(pose) })

/** 站在地上：爸爸、楊捷睿（W1：洞的右邊、車頭前面，朝左） */
const DX = 114
const YX = 130
const DGY = gy(DS)
const YGY = gy(YS)
const DAD_G: Vec = { x: DX, y: DGY }
const YANG_G: Vec = { x: YX, y: YGY }

// —— 路上的洞（後半畫在車子後面、前緣畫在車子前面：前輪才像陷進去）
const HS = 30
const HX = 93
const HY = r1(gy(HS) + 4.5)
const holeB: Actor = { id: 'holeB', emoji: 'prop:hole', x: HX, y: HY, size: HS }
const holeF: Actor = { id: 'holeF', emoji: 'prop:hole', x: HX, y: HY, size: HS, half: 'bottom', cut: 0.83 }
/** 洞口（噴土從這裡） */
const LIP: Vec = { x: HX, y: 73 }

/** 噴一把土 */
const dirtSpray = (b: Bag, at: number, p: Vec = LIP, scale = 0.6) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: '🟤', n: 5, scale, dur: 0.4 })
}

/** 一個場景的陣列：洞的後半、站在地上或坐在車上的人、車、繩結、洞的前緣，再加其他 */
const stage = (g: G, people: Actor[], extra: Actor[] = [], back: Actor[] = [], hole = true): Actor[] =>
  [...back, ...(hole ? [holeB] : []), ...people, car(g), knot(g), ...(hole ? [holeF] : []), ...extra]
const seated = (g: G, dp: string, yp: string): Actor[] => [dad(dp, place(g, 'dad')), yang(yp, place(g, 'yang'))]
const standing = (dp: string, yp: string): Actor[] => [dad(dp, DAD_G, { flip: false }), yang(yp, YANG_G, { flip: false })]

/** 繩子：從車頭的繩結拉到 who */
// 綁在身上哪裡：牛綁屁股、蟲綁尾巴（牠趴得很低）
const TIE: Record<string, [number, number]> = { cow: [7, 0], bug: [4, 4.2] }
const rope = (b: Bag, at: number, dur: number, who: string) => {
  b.f(cord(at, dur, (w) => w('knot'), (w) => { const p = w(who), o = TIE[who] ?? [2, 1.5]; return { x: p.x + o[0], y: p.y + o[1] } }, (t) => 1.1 + 0.7 * Math.sin(t * 16)))
}

/** W1 等著的樣子：兩個人彎腰喘氣（各喘一下） */
const pant = (b: Bag, at: number) => {
  b.m(ds(at, 'tired'), ys(r2(at + 0.12), 'tired'))
  b.f({ at: r2(at + 0.1), kind: 'sweat', actor: 'dad', dur: 0.5 })
  b.m({ at: r2(at + 0.25), actor: 'yang', do: 'squash', amount: 0.08, dur: 0.3 })
}

// —— 牛（朝左；拉車時 flip 朝右）
const CS = 34
const CY = gy(CS)
const COW_IN = 36
const COW_END = 24

// —— 目的地
const FS = 50
const FIELD: Actor = { id: 'field', emoji: 'prop:field', x: 100, y: gy(FS), size: FS, hidden: true }
const MS = 72
const MX = 100
const MY = gy(MS)
const MOUNT: Actor = { id: 'mount', emoji: 'prop:mountain', x: MX, y: MY, size: MS, hidden: true }
const onMount = (u: number, v: number): Vec => ({ x: MX + (u - 0.5) * MS, y: MY + (v - 0.5) * MS })
const TREES: Actor[] = [
  { id: 't1', emoji: 'prop:tree', x: 24, y: gy(54), size: 54, hidden: true },
  { id: 't2', emoji: 'prop:tree', x: 82, y: gy(62), size: 62, hidden: true },
  { id: 't3', emoji: 'prop:tree', x: 138, y: gy(52), size: 52, hidden: true },
]

/**
 * 開走：先加速、在洞前面一跳飛過洞，開出畫面右邊；車子衝出去的同時（REVEAL）洞收掉、新的地方冒出來，
 * 畫面上一直有東西（不留空的路）；車子再從左邊開進來停在 x
 */
/** 新的地方冒出來的時間：車子正衝出畫面右邊 */
const REVEAL = 0.6
const travel = (b: Bag, cr: Car, x: number, reveal: () => void) => {
  cr.go(b, 0.05, 0.28, { x: 74 }, 'in')
  b.s(0.05, 'rumble')
  b.f({ at: 0.05, kind: 'puff', actor: 'car', dur: 0.4 })
  cr.go(b, 0.33, 0.25, { x: 116 }, 'linear', 8)
  b.s(0.33, 'boing')
  cr.go(b, 0.58, 0.17, { x: 200 }, 'linear')
  b.s(0.58, 'whoosh')
  b.m({ at: REVEAL, actor: 'holeB', do: 'vanish', dur: 0.15 }, { at: REVEAL, actor: 'holeF', do: 'vanish', dur: 0.15 })
  reveal()
  cr.vanish(b, 0.76)
  cr.go(b, 0.77, 0.01, { x: -40 }, 'linear')
  cr.pop(b, 0.8)
  cr.go(b, 0.82, 0.7, { x }, 'out')
  b.s(0.82, 'rumble')
}

const scenes: Scenes = {
  // 爸爸和楊捷睿開車去玩！——小車從左邊開進來（爸爸開車、楊捷睿坐後面舉手），路上顛幾下，兩個人唱歌；前面路上有一個洞
  go: (() => {
    const b = new Bag()
    const g0: G = { x: -34, y: ROAD, s: 1, r: 0 }
    const cr = new Car(g0, ['dad', 'yang'])
    cr.go(b, 0.1, 1.7, { x: 50 }, 'out')
    b.s(0.1, 'rumble')
    for (const at of [0.55, 0.95, 1.35]) { cr.hop(b, at, 1.6, 0.18); b.s(at, 'tap') }
    // 唸到「爸爸」揮手、唸到「楊捷睿」他舉手跳
    b.m(ds(0.45, 'wave'), { at: 0.5, actor: 'dad', do: 'tilt', amount: 6, dur: 0.3 })
    b.m(ys(1.0, 'happy'), { at: 1.05, actor: 'yang', do: 'squash', amount: -0.1, dur: 0.25 })
    // 唱歌
    b.m(ds(1.7, 'laugh'))
    b.f({ at: 1.8, kind: 'zzz', actor: 'yang', emoji: '🎵', dur: 1.6 }, { at: 2.0, kind: 'zzz', actor: 'dad', emoji: '🎶', dur: 1.4 })
    for (const [i, at] of [1.9, 2.3, 2.7, 3.1].entries()) {
      b.m({ at, actor: i % 2 ? 'dad' : 'yang', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.35 })
      b.m({ at: r2(at + 0.1), actor: i % 2 ? 'yang' : 'dad', do: 'tilt', amount: i % 2 ? 7 : -7, dur: 0.35 })
    }
    // 唱到忘我：楊捷睿笑、爸爸兩手放開方向盤舉起來
    b.m(ys(2.2, 'laugh'), ds(2.45, 'happy'), ys(2.75, 'happy'), ds(3.05, 'laugh'))
    for (const at of [2.1, 2.5, 2.9]) { cr.hop(b, at, 1.3, 0.2); b.s(at, 'tap') }
    b.say(0.35, '爸爸和楊捷睿開車去玩！')
    return scene({ duration: 3.6, bg: BG, actors: stage(g0, seated(g0, 'idle', 'wave')), ...b.out() })
  })(),

  // 車子到洞裡了！不走了！——車子往前開，楊捷睿先看到洞；前輪咚地陷進洞，車頭栽下去，兩個人彈起來；
  // 爸爸踩油門，車子抖、洞裡一直噴土，就是不上來；排氣管噗一聲冒煙（W0）
  hole: (() => {
    const b = new Bag()
    const g0: G = { x: 50, y: ROAD, s: 1, r: 0 }
    const cr = new Car(g0, ['dad', 'yang'])
    b.m(ys(0.2, 'surprised'))
    b.f({ at: 0.22, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    cr.go(b, 0.1, 0.55, { x: STUCK.x }, 'in')
    b.s(0.1, 'rumble')
    // 咚！
    const IN = 0.65
    cr.go(b, IN, 0.14, { y: STUCK.y, r: STUCK.r }, 'in')
    b.s(r2(IN + 0.1), 'bonk')
    b.c({ at: r2(IN + 0.1), dur: 0.3, do: 'shake', amount: 0.6 })
    dirtSpray(b, r2(IN + 0.1), LIP, 0.8)
    for (const id of ['dad', 'yang']) b.m({ at: r2(IN + 0.12), actor: id, do: 'hop', amount: 3.5, dur: 0.3 })
    b.m(ds(r2(IN + 0.12), 'surprised'))
    b.f({ at: r2(IN + 0.2), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.4, dx: 10, dy: 8 })
    // 踩油門：車子抖、一直噴土，不上來
    const GAS = 1.35
    b.m(ds(GAS, 'angry'))
    b.s(GAS, 'rumble')
    for (let at = r2(GAS + 0.05), i = 0; at < GAS + 1.2; at = r2(at + 0.1), i++) {
      b.m({ at, actor: 'car', do: 'shake', amount: 0.6, dur: 0.09 })
      if (i % 3 === 0) { dirtSpray(b, at, { x: LIP.x + 2, y: 70 }, 0.7); b.s(at, 'crack') }
    }
    b.m(ys(r2(GAS + 0.3), 'scared'))
    // 噗！排氣管冒一團煙，爸爸傻眼
    const PFF = r2(GAS + 1.3)
    b.f({ at: PFF, kind: 'burst', x: r1(STUCK.x - 26), y: 58, emoji: 'prop:smoke', n: 1, scale: 1.4, dur: 0.5 })
    b.s(PFF, 'deflate')
    b.m(ds(r2(PFF + 0.1), 'cry'), { at: r2(PFF + 0.1), actor: 'dad', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ys(r2(PFF + 0.25), 'surprised'))
    b.say(0.6, '車子到洞裡了！不走了！')
    return scene({ duration: r2(PFF + 0.8), bg: BG, actors: stage(g0, seated(g0, 'laugh', 'happy')), ...b.out() })
  })(),

  // 爸爸推，楊捷睿推，推不上來！——兩個人跳下車；爸爸推車屁股（車搖一下），楊捷睿推爸爸的屁股；一起用力三下，
  // 車頭快上來了——咚地掉回洞裡，兩個人一起跌坐；爬起來彎腰喘氣（W1）
  push: (() => {
    const b = new Bag()
    const g = STUCK
    // 跳下車
    b.m(ds(0.1, 'idle'), { at: 0.1, actor: 'dad', do: 'flip' }, { at: 0.1, actor: 'dad', do: 'moveTo', to: DAD_G, dur: 0.45, arc: 12 })
    b.m(ys(0.3, 'idle'), { at: 0.3, actor: 'yang', do: 'flip' }, { at: 0.3, actor: 'yang', do: 'moveTo', to: YANG_G, dur: 0.5, arc: 12 })
    b.s(0.5, 'tap')
    b.s(0.7, 'tap')
    // 爸爸推
    const P1 = 0.8
    b.m(ds(P1, 'push'), { at: P1, actor: 'dad', do: 'moveTo', to: { x: DX - 2, y: DGY }, dur: 0.15 })
    for (const at of [0.95, 1.3]) {
      b.m({ at, actor: 'dad', do: 'squash', amount: -0.08, dur: 0.3 }, { at, actor: 'car', do: 'rotateTo', amount: -2, dur: 0.15 },
        { at: r2(at + 0.15), actor: 'car', do: 'rotateTo', amount: 2, dur: 0.15 })
    }
    b.f({ at: 1.1, kind: 'sweat', actor: 'dad', dur: 0.5 })
    // 楊捷睿推爸爸的屁股
    const P2 = 1.65
    b.m(ys(P2, 'push'), { at: P2, actor: 'yang', do: 'moveTo', to: { x: YX - 4, y: YGY }, dur: 0.15 })
    b.f({ at: r2(P2 + 0.1), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.35 })
    // 一起用力三下，車頭一次比一次抬高
    const HEAVE = [2.0, 2.35, 2.7]
    for (const [i, at] of HEAVE.entries()) {
      const up = -3 - 2 * i
      b.m({ at, actor: 'dad', do: 'squash', amount: -0.1, dur: 0.28 }, { at, actor: 'yang', do: 'squash', amount: -0.12, dur: 0.28 },
        { at, actor: 'car', do: 'rotateTo', amount: up, dur: 0.15 }, { at: r2(at + 0.17), actor: 'car', do: 'rotateTo', amount: -up, dur: 0.15 })
      b.s(at, 'tap')
      dirtSpray(b, r2(at + 0.1), LIP, 0.5)
    }
    // 快上來了……咚！掉回去，兩個人跌坐
    const FAIL = 3.05
    b.m({ at: FAIL, actor: 'car', do: 'rotateTo', amount: -10, dur: 0.2, ease: 'out' }, { at: r2(FAIL + 0.3), actor: 'car', do: 'rotateTo', amount: 10, dur: 0.12, ease: 'in' })
    b.s(r2(FAIL + 0.42), 'bonk')
    b.c({ at: r2(FAIL + 0.42), dur: 0.3, do: 'shake', amount: 0.6 })
    dirtSpray(b, r2(FAIL + 0.42), LIP, 0.9)
    b.m(ds(r2(FAIL + 0.45), 'fall'), ys(r2(FAIL + 0.5), 'fall'), { at: r2(FAIL + 0.45), actor: 'yang', do: 'moveTo', to: YANG_G, dur: 0.2, ease: 'out' })
    b.f({ at: r2(FAIL + 0.55), kind: 'dizzy', actor: 'dad', dur: 0.6 })
    // 爬起來喘氣
    const UP = r2(FAIL + 1.15)
    pant(b, UP)
    b.say(0.75, '爸爸推，楊捷睿推，推不上來！')
    return scene({
      duration: r2(UP + 0.75),
      bg: BG,
      actors: stage(g, seated(g, 'cry', 'surprised')),
      moves: [...tilt0(g, ['dad', 'yang']), ...b.out().moves],
      fx: b.out().fx,
      camera: b.out().camera,
      cues: b.out().cues,
    })
  })(),

  // 牛來了！牛把車拉上來了！——一頭牛哞地從左邊衝進來（在車屁股後面的空地停下），繩子綁好、轉身，一步一步拉；
  // 車頭從洞裡拔出來、整台車被倒著拉回路上；兩個人跳起來歡呼，牛得意地轉回來（E1）
  'pull:牛': (() => {
    const b = new Bag()
    const cr = new Car(STUCK, [])
    b.m({ at: 0.05, actor: 'cow', do: 'enter', from: { x: -25, y: CY }, dur: 0.55, ease: 'out' })
    b.s(0.05, 'rumble')
    b.m(ds(0.45, 'surprised'), ys(0.5, 'surprised'))
    b.f({ at: 0.5, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.35 })
    // 繩子綁好、轉身
    b.m({ at: 0.9, actor: 'knot', do: 'pop', dur: 0.15 })
    rope(b, 0.9, 1.6, 'cow')
    b.s(0.9, 'boing')
    b.m({ at: 1.1, actor: 'cow', do: 'flip' }, { at: 1.1, actor: 'cow', do: 'squash', amount: 0.1, dur: 0.2 })
    // 一步一步拉
    b.m({ at: 1.25, actor: 'cow', do: 'moveTo', to: { x: COW_IN - 6, y: CY }, dur: 0.25 }, { at: 1.25, actor: 'cow', do: 'squash', amount: -0.1, dur: 0.25 })
    b.f({ at: 1.25, kind: 'sweat', actor: 'cow', dur: 0.4 })
    b.m({ at: 1.3, actor: 'car', do: 'shake', amount: 0.6, dur: 0.2 })
    b.s(1.3, 'rumble')
    // 拔出來了！
    const POP = 1.6
    b.c(frame(1.4, 0.2, { z: 1.6, c: { x: 46, y: 56 } }), frame(2.0, 0.3, { z: 1, c: MID }))
    b.m({ at: POP, actor: 'cow', do: 'moveTo', to: { x: COW_END, y: CY }, dur: 0.4, ease: 'out' })
    cr.go(b, POP, 0.4, OUT, 'out', 5)
    b.s(POP, 'boing')
    dirtSpray(b, r2(POP + 0.05), LIP, 1.0)
    b.f({ at: r2(POP + 0.4), kind: 'puff', actor: 'car', dur: 0.4 })
    // 歡呼
    const YAY = 2.1
    b.m(ds(YAY, 'happy'), ys(r2(YAY + 0.08), 'happy'))
    b.m({ at: YAY, actor: 'dad', do: 'hop', amount: 4, dur: 0.3 }, { at: r2(YAY + 0.1), actor: 'yang', do: 'hop', amount: 5, dur: 0.3 })
    b.f({ at: r2(YAY + 0.1), kind: 'burst', actor: 'yang', emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    b.s(YAY, 'cheer')
    // 牛得意地轉回來
    const PROUD = 2.55
    b.m({ at: PROUD, actor: 'knot', do: 'vanish', dur: 0.1 })
    b.m({ at: PROUD, actor: 'cow', do: 'flip' }, { at: PROUD, actor: 'cow', do: 'swap', emoji: 'prop:cow-drink' })
    b.m({ at: r2(PROUD + 0.3), actor: 'cow', do: 'hop', amount: 2, dur: 0.25 })
    b.m({ at: r2(PROUD + 0.35), actor: 'yang', do: 'hop', amount: 4, dur: 0.3 })
    b.say(0.3, '牛來了！牛把車拉上來了！')
    return scene({
      duration: 3.45,
      bg: BG,
      actors: stage(STUCK, standing('tired', 'tired'), [{ id: 'cow', emoji: 'prop:cow', x: COW_IN, y: CY, size: CS, flip: true, hidden: true }]),
      moves: [...tilt0(STUCK, []), ...b.out().moves],
      fx: b.out().fx,
      camera: b.out().camera,
      cues: b.out().cues,
    })
  })(),

  // 好多蝶！爸爸飛起來了！——五隻蝴蝶從左上飛進來，一起拉繩子、拚命拍翅膀、冒汗，車子不動；牠們飛去抓爸爸舉高的手，
  // 爸爸被抬上天、腳亂踢，楊捷睿笑翻；蝴蝶累了一鬆手，爸爸咚地趴在地上頭暈；蝴蝶飛走，兩個人回到彎腰喘氣（W1）
  'pull:蝶': (() => {
    const b = new Bag()
    const BS = 10
    const ids = ['b1', 'b2', 'b3', 'b4', 'b5']
    /** 先在左邊空中亮相的位置 */
    const SHOW: Vec[] = [{ x: 22, y: 34 }, { x: 36, y: 26 }, { x: 48, y: 36 }, { x: 28, y: 46 }, { x: 42, y: 50 }]
    /** 拉繩子的位置（車屁股左邊，散開一點） */
    const PULL: Vec[] = [{ x: 30, y: 58 }, { x: 40, y: 50 }, { x: 46, y: 62 }, { x: 34, y: 68 }, { x: 26, y: 48 }]
    const flap = (id: string, t0: number, t1: number, gap = 0.14) => {
      for (let at = t0, i = 0; at < t1; at = r2(at + gap), i++) b.m({ at, actor: id, do: 'swap', emoji: i % 2 ? 'prop:butterfly' : 'prop:butterfly-side' })
    }
    // 一群蝴蝶從左上飛進來
    for (const [i, id] of ids.entries()) {
      const at = r2(0.05 + i * 0.06)
      b.m({ at, actor: id, do: 'enter', from: { x: r1(SHOW[i].x - 60), y: r1(SHOW[i].y - 20) }, dur: 0.5, ease: 'out' })
      flap(id, at, 4.6, 0.14 + i * 0.01)
    }
    b.s(0.1, 'blip')
    b.m(ds(0.5, 'surprised'), ys(0.55, 'surprised'))
    // 牠們去拉繩子：轉過來朝左、一起用力，冒汗；車子只抖了一下
    const PULLT = 0.85
    b.m({ at: PULLT, actor: 'knot', do: 'pop', dur: 0.15 })
    for (const [i, id] of ids.entries()) {
      b.m({ at: PULLT, actor: id, do: 'moveTo', to: PULL[i], dur: 0.3 }, { at: r2(PULLT + 0.3), actor: id, do: 'flip' })
      rope(b, r2(PULLT + 0.3), 0.6, id)
      for (const [k, at] of [1.3, 1.6].entries()) b.m({ at: r2(at + i * 0.03), actor: id, do: 'moveTo', to: { x: r1(PULL[i].x - 3 + 3 * k), y: PULL[i].y }, dur: 0.25 })
    }
    b.s(1.2, 'boing')
    b.f({ at: 1.4, kind: 'sweat', actor: 'b2', dur: 0.5 }, { at: 1.5, kind: 'sweat', actor: 'b5', dur: 0.5 })
    b.m({ at: 1.45, actor: 'car', do: 'shake', amount: 0.4, dur: 0.2 })
    b.f({ at: 1.75, kind: 'pop', actor: 'yang', emoji: '❓', dur: 0.35 })
    // 飛去抓爸爸舉高的手
    const GRAB = 2.05
    b.m({ at: r2(GRAB - 0.15), actor: 'knot', do: 'vanish', dur: 0.1 })
    b.m(ds(r2(GRAB - 0.25), 'jump'))
    /** 一群抓在頭頂上（像一串氣球），不要擋到臉 */
    const HOLD = (p: Vec): Vec[] => [
      { x: r1(p.x - 11), y: r1(p.y - 20) }, { x: r1(p.x + 11), y: r1(p.y - 20) },
      { x: r1(p.x - 5), y: r1(p.y - 28) }, { x: r1(p.x + 6), y: r1(p.y - 29) }, { x: r1(p.x), y: r1(p.y - 21) },
    ]
    for (const [i, id] of ids.entries()) {
      b.m({ at: r2(GRAB - 0.3), actor: id, do: 'flip' })
      b.m({ at: r2(GRAB - 0.3), actor: id, do: 'moveTo', to: HOLD(DAD_G)[i], dur: 0.3, ease: 'out' })
    }
    b.s(GRAB, 'blip')
    // 爸爸飛起來了！左右晃、腳亂踢
    const UP = r2(GRAB + 0.1)
    const path: [number, Vec, number][] = [[UP, { x: 114, y: 49 }, 0.6], [r2(UP + 0.6), { x: 121, y: 43 }, 0.5], [r2(UP + 1.1), { x: 115, y: 41 }, 0.45]]
    for (const [at, p, d] of path) {
      b.m({ at, actor: 'dad', do: 'moveTo', to: p, dur: d })
      for (const [i, id] of ids.entries()) b.m({ at, actor: id, do: 'moveTo', to: HOLD(p)[i], dur: d })
    }
    b.s(UP, 'whoosh')
    b.m(ds(r2(UP + 0.5), 'scared'))
    for (let at = r2(UP + 0.55), i = 0; at < UP + 1.5; at = r2(at + 0.12), i++) b.m({ at, actor: 'dad', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.11 })
    b.m(ys(r2(UP + 0.3), 'laugh'))
    for (const at of [r2(UP + 0.45), r2(UP + 0.85), r2(UP + 1.25)]) b.m({ at, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 蝴蝶累了，一鬆手——咚
    const LET = r2(UP + 1.6)
    b.f({ at: r2(LET - 0.25), kind: 'sweat', actor: 'b1', dur: 0.4 }, { at: r2(LET - 0.2), kind: 'sweat', actor: 'b2', dur: 0.4 })
    for (const [i, id] of ids.entries()) b.m({ at: r2(LET + i * 0.03), actor: id, do: 'moveTo', to: { x: r1(70 + i * 14), y: r1(12 + (i % 2) * 6) }, dur: 0.4, ease: 'out' })
    b.m(ds(LET, 'surprised'), { at: LET, actor: 'dad', do: 'moveTo', to: DAD_G, dur: 0.3, ease: 'in' })
    const LAND = r2(LET + 0.3)
    b.m(ds(LAND, 'flat'))
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.3, do: 'shake', amount: 0.6 })
    b.f({ at: r2(LAND + 0.1), kind: 'dizzy', actor: 'dad', dur: 0.8, dy: 8 })
    b.m(ys(r2(LAND + 0.1), 'surprised'))
    // 蝴蝶飛走，爸爸爬起來
    for (const [i, id] of ids.entries()) {
      b.m({ at: r2(LAND + 0.4 + i * 0.05), actor: id, do: 'moveTo', to: { x: r1(175 + i * 4), y: r1(10 + i * 5) }, dur: 0.6, ease: 'in' })
      b.m({ at: r2(LAND + 1.05 + i * 0.05), actor: id, do: 'vanish', dur: 0.01 })
    }
    pant(b, r2(LAND + 0.95))
    b.say(1.0, '好多蝶！爸爸飛起來了！')
    const butterflies: Actor[] = ids.map((id, i) => ({ id, emoji: 'prop:butterfly-side', ...SHOW[i], size: BS, float: true, flip: true, hidden: true }))
    return scene({
      duration: r2(LAND + 1.7),
      bg: BG,
      actors: stage(STUCK, standing('tired', 'tired'), butterflies),
      moves: [...tilt0(STUCK, []), ...b.out().moves],
      fx: b.out().fx,
      camera: b.out().camera,
      cues: b.out().cues,
    })
  })(),

  // 蟲飛到爸爸的鼻子上了！——一隻小毛毛蟲從左邊一拱一拱爬進來，咬住繩子用力拉，身體越拉越長——啪！彈回去，整隻飛過車子，
  // 黏在爸爸的鼻子上當鬍子；爸爸憋一下、兩下——哈啾！毛毛蟲被噴到天上；兩個人回到彎腰喘氣（W1）
  'pull:蟲': (() => {
    const b = new Bag()
    const BUG = 10
    const BE = eff(BUG)
    const BY = r1(77 - 0.42 * BE)
    // 一拱一拱爬進來（先在左邊空地亮相）
    const IN: Vec = { x: 38, y: BY }
    b.m({ at: 0.05, actor: 'bug', do: 'enter', from: { x: 6, y: BY }, dur: 0.7, ease: 'linear' })
    for (const at of [0.05, 0.25, 0.45, 0.65]) b.m({ at, actor: 'bug', do: 'squash', amount: -0.18, dur: 0.18 })
    b.s(0.1, 'slide')
    b.m(ds(0.25, 'surprised'), ys(0.3, 'surprised'))
    b.f({ at: 0.3, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.35 })
    // 全景裡先看到牠爬進來、他們兩個在旁邊看，再推近
    b.c(frame(0.6, 0.3, { z: 2, c: { x: 48, y: 62 } }))
    // 咬住繩子、轉身，用力拉：身體越拉越長
    b.m({ at: 0.85, actor: 'knot', do: 'pop', dur: 0.15 }, { at: 0.85, actor: 'bug', do: 'flip' })
    rope(b, 0.85, 1.05, 'bug')
    b.s(0.85, 'boing')
    const STR = [1.05, 1.35, 1.6]
    let k = 1
    for (const [i, at] of STR.entries()) {
      const amt = [1.4, 1.3, 1.25][i]
      k *= amt
      b.m({ at, actor: 'bug', do: 'stretchTo', amount: amt, dur: 0.22 }, { at, actor: 'bug', do: 'moveTo', to: { x: r1(IN.x - (k - 1) * BE * 0.42), y: BY }, dur: 0.22 })
      b.s(at, 'slide')
    }
    b.f({ at: 1.4, kind: 'sweat', actor: 'bug', dur: 0.45 })
    b.m({ at: 1.5, actor: 'car', do: 'shake', amount: 0.3, dur: 0.15 })
    // 啪！彈回去，整隻飛過車子
    const SNAP = 1.9
    b.m({ at: SNAP, actor: 'bug', do: 'stretchTo', amount: r2(1 / k), dur: 0.1, ease: 'out' })
    b.m({ at: r2(SNAP - 0.05), actor: 'knot', do: 'vanish', dur: 0.05 })
    b.s(SNAP, 'boing')
    /** 爸爸 surprised 的鼻子（朝左：圖的 u 0.42、v 0.42）；毛毛蟲橫著黏在鼻子上 */
    const NOSE: Vec = { x: r1(DX - 0.08 * DS), y: r1(DGY - 0.08 * DS) }
    const ON: Vec = { x: NOSE.x, y: r1(NOSE.y - 1) }
    const FLY = r2(SNAP + 0.08)
    b.m({ at: FLY, actor: 'bug', do: 'moveTo', to: ON, dur: 0.5, arc: 26, ease: 'inOut' }, { at: FLY, actor: 'bug', do: 'spin', times: 2, dur: 0.5 })
    b.s(FLY, 'whoosh')
    b.c(frame(FLY, 0.35, { z: 1, c: MID }))
    const STICK = r2(FLY + 0.5)
    b.m(ds(r2(STICK - 0.05), 'surprised'), { at: STICK, actor: 'bug', do: 'squash', amount: 0.25, dur: 0.2 })
    b.s(STICK, 'plop')
    // 臉部近景：鼻子上一條毛毛蟲
    b.c(frame(r2(STICK - 0.1), 0.25, { z: 1.8, c: { x: r1(NOSE.x - 2), y: r1(NOSE.y + 1) } }))
    b.m(ys(r2(STICK + 0.2), 'laugh'))
    // 毛毛蟲在鼻子下面扭；爸爸憋一下、兩下
    for (const [i, at] of [r2(STICK + 0.3), r2(STICK + 0.6), r2(STICK + 0.9)].entries()) b.m({ at, actor: 'bug', do: 'tilt', amount: i % 2 ? -14 : 14, dur: 0.26 })
    for (const [i, at] of [r2(STICK + 0.55), r2(STICK + 0.95)].entries()) {
      b.m({ at, actor: 'dad', do: 'squash', amount: -0.1 - 0.05 * i, dur: 0.3 }, { at, actor: 'dad', do: 'tilt', amount: 6 + 4 * i, dur: 0.3 },
        { at, actor: 'bug', do: 'hop', amount: 1.5 + i, dur: 0.3 })
      b.s(at, 'hic')
    }
    // 哈啾！
    const ACHOO = r2(STICK + 1.4)
    b.m(ds(ACHOO, 'sneeze'))
    b.s(ACHOO, 'achoo')
    b.c(frame(r2(ACHOO - 0.05), 0.25, { z: 1.25, c: { x: 90, y: 46 } }), { at: ACHOO, dur: 0.3, do: 'shake', amount: 0.7 })
    b.f({ at: r2(ACHOO + 0.03), kind: 'burst', x: r1(DX - 0.3 * DS), y: r1(DGY + 1), emoji: '💦', n: 6, scale: 0.8, dur: 0.45 })
    b.m({ at: r2(ACHOO + 0.02), actor: 'bug', do: 'moveTo', to: { x: 40, y: 10 }, dur: 0.45, ease: 'out' }, { at: r2(ACHOO + 0.02), actor: 'bug', do: 'spin', times: 3, dur: 0.7 },
      { at: r2(ACHOO + 0.47), actor: 'bug', do: 'moveTo', to: { x: -10, y: -10 }, dur: 0.25, ease: 'in' }, { at: r2(ACHOO + 0.75), actor: 'bug', do: 'vanish', dur: 0.01 })
    b.m(ys(r2(ACHOO + 0.2), 'surprised'))
    b.c(frame(r2(ACHOO + 0.6), 0.3, { z: 1, c: MID }))
    pant(b, r2(ACHOO + 0.75))
    b.say(r2(SNAP - 0.05), '蟲飛到爸爸的鼻子上了！')
    return scene({
      duration: r2(ACHOO + 1.45),
      bg: BG,
      actors: stage(STUCK, standing('tired', 'tired'), [{ id: 'bug', emoji: 'prop:caterpillar', ...IN, size: BUG, float: true, flip: true, pivot: 'center', hidden: true }]),
      moves: [...tilt0(STUCK, []), ...b.out().moves],
      fx: b.out().fx,
      camera: b.out().camera,
      cues: b.out().cues,
    })
  })(),

  // 牛走了。大家上車，去玩！——牛點點頭、轉身往左走掉，兩個人揮手；轉身跳回車上，車子發動冒一團煙，爸爸指著前面（W2）
  ride: (() => {
    const b = new Bag()
    const cr = new Car(OUT, [])
    b.m({ at: 0.1, actor: 'cow', do: 'hop', amount: 2, dur: 0.25 })
    b.m({ at: 0.4, actor: 'cow', do: 'flip' }, { at: 0.4, actor: 'cow', do: 'swap', emoji: 'prop:cow' })
    b.m({ at: 0.5, actor: 'cow', do: 'moveTo', to: { x: -30, y: CY }, dur: 0.9, ease: 'in' })
    b.s(0.45, 'rumble')
    b.m(ds(0.35, 'wave'), ys(0.42, 'wave'))
    b.m({ at: 0.5, actor: 'dad', do: 'tilt', amount: -8, dur: 0.3 }, { at: 0.6, actor: 'yang', do: 'tilt', amount: -8, dur: 0.3 })
    // 轉身跳上車
    const GET = 1.2
    b.m(ds(GET, 'happy'), { at: GET, actor: 'dad', do: 'flip' }, { at: GET, actor: 'dad', do: 'moveTo', to: place(OUT, 'dad'), dur: 0.5, arc: 14 })
    b.m(ys(r2(GET + 0.2), 'happy'), { at: r2(GET + 0.2), actor: 'yang', do: 'flip' }, { at: r2(GET + 0.2), actor: 'yang', do: 'moveTo', to: place(OUT, 'yang'), dur: 0.55, arc: 16 })
    b.s(r2(GET + 0.5), 'tap')
    b.s(r2(GET + 0.75), 'tap')
    cr.on = ['dad', 'yang']
    // 發動
    const GO = 2.05
    cr.hop(b, GO, 1.5, 0.2)
    b.f({ at: GO, kind: 'burst', x: r1(OUT.x - 27), y: 66, emoji: 'prop:smoke', n: 1, scale: 1.1, dur: 0.45 })
    b.s(GO, 'rumble')
    b.m(ds(r2(GO + 0.35), 'point'), { at: r2(GO + 0.4), actor: 'dad', do: 'tilt', amount: -6, dur: 0.3 })
    b.m({ at: r2(GO + 0.5), actor: 'yang', do: 'hop', amount: 3, dur: 0.28 })
    cr.hop(b, r2(GO + 0.9), 1.0, 0.18)
    // 爸爸按喇叭，楊捷睿笑著彈起來，再一起指著前面
    const HONK = r2(GO + 0.85)
    b.m(ds(HONK, 'laugh'))
    b.f({ at: HONK, kind: 'pop', actor: 'dad', emoji: '📯', dur: 0.35 })
    b.s(HONK, 'blip')
    b.m(ys(r2(HONK + 0.15), 'laugh'), { at: r2(HONK + 0.15), actor: 'yang', do: 'hop', amount: 5, dur: 0.3 })
    b.m(ds(r2(HONK + 0.5), 'point'), ys(r2(HONK + 0.55), 'happy'))
    b.say(0.3, '牛走了。大家上車，去玩！')
    return scene({
      duration: 3.85,
      bg: BG,
      actors: stage(OUT, standing('happy', 'happy'), [{ id: 'cow', emoji: 'prop:cow-drink', x: COW_END, y: CY, size: CS, flip: true }]),
      ...b.out(),
    })
  })(),

  // 到田裡了！蛙都跳到車上了！——車開出畫面，一大塊田字形的菜田冒出來，車子開回來停在田邊；
  // 田裡跳出三隻蛙：一隻跳到爸爸頭上、一隻跳到楊捷睿頭上、一隻跳上車頭；輪流呱呱叫，兩個人笑
  'where:田': (() => {
    const b = new Bag()
    const cr = new Car(OUT, ['dad', 'yang'])
    const AX = 46
    travel(b, cr, AX, () => {
      b.m({ at: REVEAL, actor: 'field', do: 'pop', dur: 0.3 })
      b.f({ at: r2(REVEAL + 0.03), kind: 'burst', x: FIELD.x, y: 60, emoji: '✨', n: 7, scale: 1.1, dur: 0.5 })
      b.s(REVEAL, 'poof')
    })
    const g: G = { ...OUT, x: AX }
    const FR = 12
    const FE = eff(FR)
    /** 蛙坐在 p（頭頂）上：蛙的腳在圖的 v 0.96 */
    const sitOn = (p: Vec): Vec => ({ x: r1(p.x), y: r1(p.y - 0.46 * FE + 1.2) })
    const dc = center('dad', g)
    const yc = center('yang', g)
    const HEADS: Vec[] = [
      sitOn({ x: dc.x, y: dc.y - 0.44 * DS }),
      sitOn({ x: yc.x, y: yc.y - 0.44 * eff(YS) }),
      sitOn({ x: g.x + 15, y: g.y + 3.5 }),
    ]
    const FROM: Vec[] = [{ x: 88, y: 58 }, { x: 100, y: 52 }, { x: 112, y: 60 }]
    // 車停好以後鏡頭框住車子和整塊田（田要完整看得到：蛙是從田裡跳上車的）
    b.c(frame(1.4, 0.4, { z: 1.4, c: { x: 74, y: 46 } }))
    // 田裡的菜在動（裡面有東西）
    for (const at of [1.2, 1.45]) b.m({ at, actor: 'field', do: 'squash', amount: 0.05, dur: 0.2 })
    const JUMP = [1.75, 2.15, 2.55]
    for (const [i, at] of JUMP.entries()) {
      const id = `f${i + 1}`
      // 從菜裡冒出來
      b.m({ at: r2(at - 0.3), actor: id, do: 'pop', dur: 0.2 }, { at: r2(at - 0.25), actor: id, do: 'hop', amount: 2, dur: 0.2 })
      b.s(r2(at - 0.3), 'blip')
      // 跳過去
      b.m({ at, actor: id, do: 'swap', emoji: 'prop:frog-jump' }, { at, actor: id, do: 'moveTo', to: HEADS[i], dur: 0.38, arc: 14 })
      b.m({ at: r2(at + 0.38), actor: id, do: 'swap', emoji: 'prop:frog' }, { at: r2(at + 0.38), actor: id, do: 'squash', amount: 0.2, dur: 0.2 })
      b.s(r2(at + 0.38), 'plop')
    }
    // 頭上有蛙！
    b.m(ds(r2(JUMP[0] + 0.4), 'surprised'), { at: r2(JUMP[0] + 0.4), actor: 'dad', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(JUMP[0] + 0.4), actor: 'f1', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ys(r2(JUMP[0] + 0.5), 'laugh'))
    b.m(ys(r2(JUMP[1] + 0.4), 'surprised'), { at: r2(JUMP[1] + 0.4), actor: 'yang', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(JUMP[1] + 0.4), actor: 'f2', do: 'hop', amount: 2, dur: 0.2 })
    // 輪流呱呱叫（叫一下，下面那個人就被壓一下）
    const CROAK = [3.25, 3.55, 3.85, 4.15]
    for (const [i, at] of CROAK.entries()) {
      const id = ['f1', 'f2', 'f3', 'f1'][i]
      b.m({ at, actor: id, do: 'squash', amount: -0.25, dur: 0.22 }, { at, actor: id, do: 'swap', emoji: i === 3 ? 'prop:frog-wink' : 'prop:frog' })
      b.f({ at, kind: 'pop', actor: id, emoji: '🎵', dur: 0.35 })
      b.s(at, 'blip')
    }
    b.m(ds(3.5, 'laugh'), ys(3.6, 'laugh'))
    b.m({ at: 3.6, actor: 'dad', do: 'squash', amount: 0.08, dur: 0.25 }, { at: 3.6, actor: 'f1', do: 'hop', amount: -1, dur: 0.25 })
    b.f({ at: 4.2, kind: 'burst', actor: 'yang', emoji: '✨', n: 5, scale: 0.6, dur: 0.5 })
    b.say(1.1, '到田裡了！蛙都跳到車上了！')
    const frogs: Actor[] = FROM.map((p, i) => ({ id: `f${i + 1}`, emoji: 'prop:frog', ...p, size: FR, float: true, hidden: true }))
    return scene({ duration: 4.75, bg: BG, actors: stage(OUT, seated(OUT, 'point', 'happy'), frogs, [FIELD]), ...b.out() })
  })(),

  // 到山上了！車子下山了！好快！——車開出畫面，一座尖尖的雪山冒出來；車子開回來、變小（開遠了）一路爬上去，停在最尖的山頂上搖搖晃晃，
  // 兩個人歡呼；車子往後一倒，整台車倒著溜下山、衝回路上，兩個人頭暈；楊捷睿跳起來還要再玩
  'where:山': (() => {
    const b = new Bag()
    const cr = new Car(OUT, ['dad', 'yang'])
    travel(b, cr, 30, () => {
      b.m({ at: REVEAL, actor: 'mount', do: 'pop', dur: 0.3 })
      b.f({ at: r2(REVEAL + 0.03), kind: 'burst', x: MX, y: 40, emoji: '✨', n: 7, scale: 1.2, dur: 0.5 })
      b.s(REVEAL, 'poof')
    })
    // 左邊的山坡：坡度約 59 度。車子變小貼著坡往上爬（車底離坡面 SINK）
    const SLOPE = -50
    const nrm = { x: -0.857, y: -0.515 }
    const onSlope = (v: number, s: number): Vec => {
      // 左坡在圖上：v 0.2 → u 0.467、v 0.8 → u 0.105（中間線性）
      const uu = 0.467 + ((v - 0.2) / 0.6) * (0.105 - 0.467)
      const p = onMount(uu, v)
      const d = 0.4 * C * s
      return { x: r1(p.x + nrm.x * d), y: r1(p.y + nrm.y * d) }
    }
    const S1 = 0.6
    const S2 = 0.45
    const FOOT = onSlope(0.85, S1)
    const NEAR = onSlope(0.27, S2)
    const PEAK = onMount(0.51, 0.155)
    const TOP: G = { x: PEAK.x, y: r1(PEAK.y - 0.4 * C * S2 + 1), s: S2, r: 0 }
    // 爬上去
    const CLIMB = 1.6
    cr.go(b, CLIMB, 0.18, { ...FOOT, s: S1, r: SLOPE }, 'in')
    b.s(CLIMB, 'rumble')
    cr.go(b, r2(CLIMB + 0.18), 0.55, { ...NEAR, s: S2 }, 'linear')
    for (const at of [r2(CLIMB + 0.3), r2(CLIMB + 0.55)]) { cr.hop(b, at, 1, 0.14); b.s(at, 'tap') }
    const ONTOP = r2(CLIMB + 0.73)
    cr.go(b, ONTOP, 0.22, TOP, 'out')
    // 山頂上搖搖晃晃、歡呼
    b.m(ds(r2(ONTOP + 0.15), 'happy'), ys(r2(ONTOP + 0.2), 'happy'))
    b.s(r2(ONTOP + 0.2), 'cheer')
    b.f({ at: r2(ONTOP + 0.25), kind: 'burst', x: TOP.x, y: r1(TOP.y - 12), emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    // 鏡頭推近山頂：小小的車停在最尖的地方
    b.c(frame(r2(ONTOP - 0.15), 0.3, { z: 2, c: { x: TOP.x, y: r1(TOP.y - 3) } }))
    const ROCK = [r2(ONTOP + 0.3), r2(ONTOP + 0.55)]
    cr.go(b, ROCK[0], 0.22, { r: 9 }, 'inOut')
    cr.go(b, ROCK[1], 0.22, { r: -9 }, 'inOut')
    // 往後一倒，倒著溜下山
    const TIP = r2(ONTOP + 0.8)
    cr.go(b, TIP, 0.15, { ...NEAR, s: S2, r: SLOPE }, 'in')
    b.m(ds(TIP, 'scared'), ys(r2(TIP + 0.05), 'surprised'))
    b.f({ at: TIP, kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.35 })
    const SLIDE = r2(TIP + 0.15)
    b.c(frame(r2(SLIDE + 0.05), 0.35, { z: 1, c: MID }))
    cr.go(b, SLIDE, 0.4, { ...FOOT, s: S1 }, 'in')
    b.s(SLIDE, 'slide')
    // 衝回路上，往後滑一大段
    const FLOOR_T = r2(SLIDE + 0.4)
    cr.go(b, FLOOR_T, 0.18, { x: r1(FOOT.x - 12), y: ROAD, s: 1, r: 0 }, 'out')
    b.s(r2(FLOOR_T + 0.15), 'bonk')
    b.c({ at: r2(FLOOR_T + 0.15), dur: 0.3, do: 'shake', amount: 0.6 })
    cr.go(b, r2(FLOOR_T + 0.2), 0.5, { x: 34 }, 'out')
    b.f({ at: r2(FLOOR_T + 0.2), kind: 'puff', actor: 'car', dur: 0.5 })
    // 頭暈；楊捷睿跳起來還要再玩
    const DAZE = r2(FLOOR_T + 0.6)
    b.m(ds(DAZE, 'dizzy'), ys(r2(DAZE + 0.05), 'dizzy'))
    b.f({ at: r2(DAZE + 0.05), kind: 'dizzy', actor: 'dad', dur: 0.9 }, { at: r2(DAZE + 0.1), kind: 'dizzy', actor: 'yang', dur: 0.8 })
    const AGAIN = r2(DAZE + 1.0)
    b.m(ys(AGAIN, 'know'), { at: AGAIN, actor: 'yang', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(AGAIN + 0.05), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    b.m({ at: r2(AGAIN + 0.4), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    b.say(1.75, '到山上了！車子下山了！好快！')
    return scene({ duration: r2(AGAIN + 0.85), bg: BG, actors: stage(OUT, seated(OUT, 'point', 'happy'), [], [MOUNT]), ...b.out() })
  })(),

  // 到林子裡了！猴子把車開走了！——車開出畫面，三棵大樹冒出來；車子開回來，兩個人下車看樹；猴子從樹上盪下來跳進駕駛座，
  // 把車開走；爸爸追出去，車子繞一圈從左邊開回來，爸爸跟在後面跑；猴子停好車、大笑跳回樹上，爸爸彎腰喘氣，楊捷睿笑到跳
  'where:林': (() => {
    const b = new Bag()
    const cr = new Car(OUT, ['dad', 'yang'])
    const AX = 74
    travel(b, cr, AX, () => {
      for (const [i, t] of TREES.entries()) {
        const at = r2(REVEAL + i * 0.06)
        b.m({ at, actor: t.id, do: 'pop', dur: 0.3 })
        b.f({ at: r2(at + 0.03), kind: 'burst', x: t.x, y: r1(t.y - 6), emoji: '✨', n: 5, scale: 0.8, dur: 0.45 })
      }
      b.s(REVEAL, 'poof')
    })
    // 兩個人下車看樹
    const OFF = 1.65
    cr.on = []
    b.m(ds(OFF, 'idle'), { at: OFF, actor: 'dad', do: 'moveTo', to: { x: 44, y: DGY }, dur: 0.4, arc: 10 })
    b.m(ys(r2(OFF + 0.15), 'idle'), { at: r2(OFF + 0.15), actor: 'yang', do: 'moveTo', to: { x: 26, y: YGY }, dur: 0.4, arc: 9 })
    b.m({ at: r2(OFF + 0.45), actor: 'dad', do: 'flip' }, ds(r2(OFF + 0.45), 'point'))
    b.m({ at: r2(OFF + 0.6), actor: 'yang', do: 'flip' }, ys(r2(OFF + 0.6), 'point'))
    // 猴子從樹上盪下來
    const g: G = { ...OUT, x: AX }
    const HANG: Vec = { x: 86, y: 36 }
    b.m({ at: 1.85, actor: 'mk', do: 'pop', dur: 0.25 })
    for (const [i, at] of [2.05, 2.3].entries()) b.m({ at, actor: 'mk', do: 'tilt', amount: i ? -14 : 14, dur: 0.24 })
    b.s(1.9, 'hic')
    const DROP = 2.55
    b.m({ at: DROP, actor: 'mk', do: 'swap', emoji: 'prop:monkey-ride' }, { at: DROP, actor: 'mk', do: 'moveTo', to: place(g, 'mk'), dur: 0.3, arc: 6 })
    b.s(r2(DROP + 0.3), 'tap')
    b.m({ at: r2(DROP + 0.3), actor: 'car', do: 'squash', amount: 0.08, dur: 0.2 })
    // 他們回頭一看
    b.m({ at: r2(DROP + 0.35), actor: 'dad', do: 'flip' }, ds(r2(DROP + 0.35), 'surprised'), { at: r2(DROP + 0.4), actor: 'yang', do: 'flip' }, ys(r2(DROP + 0.4), 'surprised'))
    b.f({ at: r2(DROP + 0.4), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.35 })
    // 開走了！
    const AWAY = r2(DROP + 0.6)
    cr.on = ['mk']
    b.f({ at: AWAY, kind: 'pop', actor: 'mk', emoji: '📯', dur: 0.35 })
    b.s(AWAY, 'blip')
    cr.go(b, r2(AWAY + 0.1), 0.5, { x: 200 }, 'in')
    b.s(r2(AWAY + 0.1), 'whoosh')
    // 爸爸追出去
    const CHASE = r2(AWAY + 0.35)
    b.m(ds(CHASE, 'dash'), { at: CHASE, actor: 'dad', do: 'moveTo', to: { x: 190, y: DGY }, dur: 0.75, ease: 'in' })
    b.m(ys(r2(AWAY + 0.5), 'laugh'))
    // 繞一圈，從左邊開回來，爸爸跟在後面跑
    const LOOP = r2(CHASE + 0.8)
    cr.vanish(b, r2(AWAY + 0.65))
    cr.go(b, r2(AWAY + 0.7), 0.01, { x: -40 }, 'linear')
    b.m({ at: r2(LOOP - 0.05), actor: 'dad', do: 'moveTo', to: { x: -30, y: DGY }, dur: 0.01 })
    cr.pop(b, LOOP)
    b.m(...['mk'].map((id) => ({ at: LOOP, actor: id, do: 'swap' as const, emoji: 'prop:monkey-laugh' })))
    cr.go(b, LOOP, 0.75, { x: 92 }, 'out')
    b.s(LOOP, 'whoosh')
    b.m({ at: r2(LOOP + 0.15), actor: 'dad', do: 'moveTo', to: { x: 50, y: DGY }, dur: 0.75, ease: 'out' })
    b.m(ys(r2(LOOP + 0.3), 'laugh'), { at: r2(LOOP + 0.35), actor: 'yang', do: 'hop', amount: 4, dur: 0.3 })
    // 猴子停好車，大笑跳回樹上
    const BACK = r2(LOOP + 0.85)
    b.m({ at: BACK, actor: 'mk', do: 'moveTo', to: HANG, dur: 0.4, arc: 10 }, { at: r2(BACK + 0.4), actor: 'mk', do: 'swap', emoji: 'prop:monkey-laugh' })
    b.s(BACK, 'boing')
    b.f({ at: r2(BACK + 0.45), kind: 'pop', actor: 'mk', emoji: '😆', dur: 0.4 })
    b.m(ds(r2(BACK - 0.05), 'tired'))
    b.f({ at: BACK, kind: 'sweat', actor: 'dad', dur: 0.5 })
    b.m({ at: r2(BACK + 0.35), actor: 'yang', do: 'hop', amount: 4, dur: 0.3 }, { at: r2(BACK + 0.65), actor: 'mk', do: 'hop', amount: 2, dur: 0.25 })
    b.say(1.0, '到林子裡了！猴子把車開走了！')
    const monkey: Actor = { id: 'mk', emoji: 'prop:monkey-hang', ...HANG, size: MK, hidden: true }
    return scene({ duration: r2(BACK + 1.0), bg: BG, actors: stage(OUT, [...seated(OUT, 'point', 'happy'), monkey], [], TREES), ...b.out() })
  })(),
}

export default scenes
