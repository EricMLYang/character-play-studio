import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 飛龍和大熊：飛龍（hero:flydragon）的第三本故事（前兩本是「飛龍飛太快」「飛龍和星星」）。
// 雲海上面露出一座雪山的山尖，大熊（props-64 的 bear-*）站在山尖上；右上一個笑咪咪的太陽。整本都在山頂這一帶。
// 戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 站位（接戲靠這幾個數字）：大熊 size BS 46 站在山尖（BX, CAP），一直朝左（看飛龍）。飛龍 size S 40。
// W1（等「飛龍把＿給熊」）：飛龍在 W1 朝右擺 happy（坐在半空、雙手舉高），大熊擺 hungry（按著肚子流口水）。東西都在 P0 冒出來。
// W2（等「熊把＿給飛龍」）：晚上（夜空 night 蓋滿、雲和山染暗、太陽下山了），飛龍一樣在 W1，大熊擺 give（雙手往左捧著）。東西都在 GIFT 冒出來。
// 鏡頭：整本都自己寫 zoom。平常 FW（1.2 倍）；東西拋到熊的頭上時退到全景 FZ（這個引擎的鏡頭看不到 y 0 以上，所以頭上的戲都擠在 0～25 之間）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 晴天的天空；地面改成雲海的淡藍白（遠方的小山、小樹都變成霧裡的影子，看起來在很高的地方） */
const BG = { top: '#3D8FE0', bottom: '#BFE6FF', floor: '#CFE0F2', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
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
/** 一個角色的一個動作 */
const mv = (at: number, actor: string, d: Move['do'], more: Partial<Move> = {}): Move => ({ at: r2(at), actor, do: d, ...more } as Move)
const to = (at: number, actor: string, dur: number, p: Vec, more: Partial<Move> = {}): Move => mv(at, actor, 'moveTo', { dur: r2(dur), to: { x: r1(p.x), y: r1(p.y) }, ...more })
/** 瞬間移到 p */
const at0 = (at: number, actor: string, p: Vec): Move => to(at, actor, 0.01, p)
/** 立刻縮成 k 倍（出場的同一刻也要再寫一次：重新出場的角色大小從頭算） */
const sized = (at: number, id: string, k: number): Move => mv(at, id, 'scaleTo', { amount: k, dur: 0 })

// —— 鏡頭：zoom 的 to 是不動的定點（畫面 = 定點 + 倍率 ×（舞台 − 定點）），引擎把定點夾在 [−20 + 45/z, 90 − 45/z] 裡
type Frame = { z: number; to: Vec }
/** z 倍、畫面左上角在 (left, top) 的鏡頭 */
const view = (z: number, left: number, top: number): Frame => ({ z, to: { x: r1(left / (1 - 1 / z)), y: r1(top / (1 - 1 / z)) } })
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: f.to })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 平常：山尖、大熊、旁邊的飛龍、下面的雲海（x 11～144、y 9～84） */
const FW = view(1.2, 11, 8.75)
/** 全景（y 0～90）：東西拋到熊的頭上時 */
const FZ: Frame = { z: 1, to: { x: 80, y: 45 } }
/** 大熊的近景（x 55～149、y 12～65） */
const FB = view(1.7, 54.8, 12)

// —— 飛龍：朝左（看右邊的熊要 flip）
const S = 40
const F = (pose: string) => `hero:flydragon/${pose}`
const ds = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'fd', 'swap', { emoji: F(pose), ...more })
const dflip = (at: number): Move => mv(at, 'fd', 'flip')
/** W1：在熊的左邊飛著（happy：坐在半空、雙手舉高），朝右看熊 */
const W1: Vec = { x: 42, y: 44 }
/** carry 的腳底（圖的 v 0.95） */
const FEET = 0.45 * S

// —— 大熊（props-64 bear-*，同一個比例可以 swap；都朝左）站在山尖上
const BS = 46
const BX = 100
/** 山尖（雪的最上面） */
const CAP = 64
const BY = r1(CAP + 1 - 0.459 * BS)
const B = (pose: string) => `prop:bear-${pose}`
const bs = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'bear', 'swap', { emoji: B(pose), ...more })
/** 熊的圖上 (u, v) 那一點（熊在 x） */
const bpt = (u: number, v: number, x = BX, flip = false): Vec => ({ x: r1(x + (flip ? -1 : 1) * (u - 0.5) * BS), y: r1(BY + (v - 0.5) * BS) })
/** 各個姿勢的嘴、臉 */
const MOUTH = { hungry: [0.4, 0.4], gape: [0.45, 0.33], chew: [0.42, 0.36], shock: [0.43, 0.4], laugh: [0.42, 0.35] } as const
const FACE_SHOCK: [number, number] = [0.45, 0.31]

// —— 大山（props-12 mountain，雪頂；橫向撐寬 PK 倍、山尖在圖的 v 0.154）：只露出上半截，山腳在雲海裡
const PS = 72
const PK = 1.2
const PEAK_Y = r1(CAP - 0.461 * PS + ((0.961 - 0.154) * PS) / PK)

// —— 小東西一律宣告成 size 34（引擎不會自動放大），每一段第 0 秒再 scaleTo 縮成要的大小
const BIG = 34
/** 底部（圖的 v1）在 bottom 時 actor 的 y：scaleTo 以底部為準，所以底部不跟著縮放動 */
const yAtBottom = (bottom: number, v1 = 0.961) => r1(bottom - (v1 - 0.5) * BIG)
/** 縮成 k 倍、內容上緣在 v0、下緣在 v1 的東西：中心放在 c 時 actor 的位置 */
const placeC = (c: Vec, k: number, v0: number, v1 = 0.961): Vec => ({ x: r1(c.x), y: yAtBottom(c.y + ((v1 - v0) * BIG * k) / 2, v1) })

// —— 雲海（props-39 cloud-snack，沒有臉；寬扁、內容在 v 0.293～0.959）：後面一排蓋住地平線的小山小樹，前面一排蓋住山腳
const CLOUD_S = 60
const BACK_CLOUDS: Vec[] = [{ x: 6, y: 72 }, { x: 42, y: 78 }, { x: 148, y: 71 }, { x: 180, y: 76 }, { x: 128, y: 84 }, { x: 70, y: 86 }]
const FRONT_CLOUDS: Vec[] = [{ x: -2, y: 92 }, { x: 34, y: 98 }, { x: 160, y: 94 }, { x: 102, y: 104 }]
const CLOUD_IDS = [...BACK_CLOUDS.map((_, i) => `bc${i}`), ...FRONT_CLOUDS.map((_, i) => `fc${i}`)]
// —— 太陽（sun-happy）：右上角，熊的右邊
const SUN: Vec = { x: 136, y: 24 }
// —— 小燕子（props-13 swallow，往左飛）：從熊的腳下飛過去，看得出山有多高
const BIRD_S = 14

// —— 第一題的東西（都在 P0 冒出來：飛龍和熊中間的空中）
const P0: Vec = { x: 72, y: 58 }
/** 蔥油餅（props-14 pancake，內容在 v 0.096～0.961）：畫出來 16 */
const PAN_K = r2(16 / BIG)
const PAN_V0 = 0.096
/** 一碗白飯（props-14 rice，碗口在 v 0.47）：畫出來 17；倒過來的空碗只畫下半截 */
const RICE_K = r2(17 / BIG)
const RICE_V0 = 0.043
/** 一袋紅豆（props-51 bean-sack，寬扁、內容在 v 0.326～0.961；翻面以後袋口朝右）：畫出來 22 寬 */
const SACK_K = r2(22 / BIG)
const SACK_V0 = 0.326
/** 東西的高 */
const hOf = (k: number, v0: number, v1 = 0.961) => (v1 - v0) * BIG * k
/** 飛龍（carry）抓著的東西的中心 */
const carried = (p: Vec, k: number, v0: number): Vec => ({ x: p.x, y: r1(p.y + FEET - 1 + hOf(k, v0) / 2) })
/** 飛龍要抓 P0 的東西時站的位置 */
const grabAt = (k: number, v0: number): Vec => ({ x: P0.x, y: r1(P0.y - hOf(k, v0) / 2 - FEET + 1) })

// —— 晚上（props-52 night-sky：星空在上、墨綠色草地在下，草地上緣在圖的 v 0.816）：蓋滿整個畫面，草地藏在雲海後面
const ND = 240
const NIGHT: Vec = { x: 80, y: r1(86 - (0.816 - 0.5) * ND) }
const nightTint = (o: number) => `opacity(${o}) brightness(1.15) saturate(0.85)`
/** 晚上的雲和山：暗下來、偏藍 */
const DUSK = (k: number) => (k <= 0 ? '' : `brightness(${r2(1 - 0.42 * k)}) saturate(${r2(1 - 0.25 * k)})`)
/** 晚上的熊與東西：稍微暗一點點，還是看得清楚 */
const DIM = (k: number) => (k <= 0 ? '' : `brightness(${r2(1 - 0.12 * k)})`)
/** 燈的光：亮黃的光暈 */
const GLOW = 'drop-shadow(0 0 1.2px #FFF3A6) drop-shadow(0 0 3px rgba(255,208,0,0.9))'

// —— 第二題的東西（都先在熊捧著的手上面冒出來）
const GIFT: Vec = { x: 84, y: 38 }

/** 燈引來的小蟲（props 的 bee、butterfly、beetle） */
const BUGS = ['bee', 'butterfly', 'beetle', 'bee', 'butterfly', 'beetle'].map((e, i) => ({ id: `k${i}`, emoji: `prop:${e}` }))
const BEANS = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9']
// —— 小顆粒（豆子、飯粒）：一樣宣告成 BIG，出場時縮成 k 倍（縮放以底部為準，中心大約往下 17 ×（1 − k））
const GRAIN_K = 0.13
const BEAN_K = 0.42
const grainY = (cy: number, k: number) => r1(cy - 17 * (1 - k))

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    { id: 'night', emoji: 'prop:night-sky', x: NIGHT.x, y: NIGHT.y, size: ND, float: true, hidden: true, tint: nightTint(0) },
    { id: 'sun', emoji: 'prop:sun-happy', x: SUN.x, y: SUN.y, size: 18, float: true },
    ...BACK_CLOUDS.map((p, i): Actor => ({ id: `bc${i}`, emoji: 'prop:cloud-snack', x: p.x, y: p.y, size: CLOUD_S, float: true, flip: i % 2 === 1 })),
    { id: 'peak', emoji: 'prop:mountain', x: BX, y: PEAK_Y, size: PS },
    { id: 'bird', emoji: 'prop:swallow', x: 180, y: 70, size: BIRD_S, float: true, hidden: true },
    { id: 'bear', emoji: B('hungry'), x: BX, y: BY, size: BS },
    { id: 'pan', emoji: 'prop:pancake', ...placeC(P0, PAN_K, PAN_V0), size: BIG, float: true, hidden: true, pivot: 'center' },
    { id: 'rice', emoji: 'prop:rice', ...placeC(P0, RICE_K, RICE_V0), size: BIG, float: true, hidden: true, pivot: 'center' },
    { id: 'sack', emoji: 'prop:bean-sack', ...placeC(P0, SACK_K, SACK_V0), size: BIG, float: true, hidden: true, pivot: 'center', flip: true },
    { id: 'fd', emoji: F('happy'), x: W1.x, y: W1.y, size: S, flip: true },
    { id: 'gift', emoji: 'prop:umbrella', x: GIFT.x, y: GIFT.y, size: BIG, float: true, hidden: true },
    ...BUGS.map((k): Actor => ({ id: k.id, emoji: k.emoji, x: 60, y: 30, size: BIG, float: true, hidden: true })),
    { id: 'chick', emoji: 'prop:chick', x: 60, y: 40, size: BIG, float: true, hidden: true, pivot: 'center' },
    ...BEANS.map((id): Actor => ({ id, emoji: '🫘', x: 60, y: 40, size: BIG, float: true, hidden: true })),
    { id: 'r0', emoji: 'prop:rice-grain', x: 96, y: 20, size: BIG, float: true, hidden: true },
    { id: 'r1', emoji: 'prop:rice-grain', x: 102, y: 20, size: BIG, float: true, hidden: true },
    { id: 'r2', emoji: 'prop:rice-grain', x: 107, y: 22, size: BIG, float: true, hidden: true },
    ...FRONT_CLOUDS.map((p, i): Actor => ({ id: `fc${i}`, emoji: 'prop:cloud-snack', x: p.x, y: p.y, size: CLOUD_S, float: true, flip: i % 2 === 0 })),
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** 每一段的第 0 秒：山撐寬、小東西縮成要的大小 */
const base = (b: Bag) => b.m(
  mv(0, 'peak', 'stretchTo', { amount: PK, dur: 0 }),
  sized(0, 'pan', PAN_K), sized(0, 'rice', RICE_K), sized(0, 'sack', SACK_K),
)
/** 晚上的樣子（W2 以後的每一段一開始就是這樣） */
const NIGHT_OVER: Over = {
  night: { hidden: false, tint: nightTint(1) },
  sun: { hidden: true },
  peak: { tint: DUSK(1) },
  bear: { emoji: B('give'), tint: DIM(1) },
  ...Object.fromEntries(CLOUD_IDS.map((id) => [id, { tint: DUSK(1) }])),
}
const atW1 = (o: Over = {}) => CAST(o)
const atW2 = (o: Over = {}) => CAST({ ...NIGHT_OVER, ...o })

/** 一顆小東西從 from 拋到 dest：出場、縮好、拋物線飛過去、到了就不見 */
const toss = (b: Bag, id: string, at: number, from: Vec, dest: Vec, dur: number, k: number, arc = 6) => {
  b.m(at0(r2(at - 0.02), id, { x: from.x, y: grainY(from.y, k) }), mv(at, id, 'pop', { dur: 0.03 }), sized(at, id, k),
    to(r2(at + 0.01), id, dur, { x: dest.x, y: grainY(dest.y, k) }, { arc, ease: 'linear' }), mv(r2(at + dur), id, 'vanish', { dur: 0.03 }))
}
/** 在半空飛著：一上一下 */
const bob = (b: Bag, id: string, t0: number, t1: number, amount = 1.4, period = 0.5) => {
  for (let t = t0; t < t1 - 0.12; t = r2(t + period)) b.m(mv(t, id, 'hop', { amount, dur: r2(Math.min(period - 0.04, t1 - t)) }))
}
/** 東西在 P0 啵一聲冒出來、彈一下（亮相）；熊眼睛一亮張大嘴 */
const popFood = (b: Bag, id: string, k: number) => {
  b.m(mv(0.1, id, 'pop', { dur: 0.25 }), sized(0.1, id, k), mv(0.4, id, 'hop', { amount: 2.5, dur: 0.25 }))
  b.f({ at: 0.12, kind: 'burst', x: P0.x, y: P0.y, emoji: '✨', n: 6, dur: 0.5, scale: 0.9 })
  b.s(0.1, 'boing')
  b.m(bs(0.3, 'gape'), mv(0.3, 'bear', 'hop', { amount: 2.5, dur: 0.25 }))
}
/** 飛龍（carry）飛過去用腳抓住 P0 的東西，回傳抓到的時間 */
const grab = (b: Bag, k: number, v0: number) => {
  b.m(ds(0.55, 'carry'), to(0.55, 'fd', 0.25, grabAt(k, v0), { ease: 'out' }))
  b.s(0.55, 'whoosh')
  b.s(0.8, 'tap')
  return 0.8
}
/** 一起移動：飛龍與抓著的東西 */
const both = (b: Bag, id: string, k: number, v0: number, at: number, dur: number, p: Vec, more: Partial<Move> = {}) =>
  b.m(to(at, 'fd', dur, p, more), to(at, id, dur, placeC(carried(p, k, v0), k, v0), more))
/** 回到 W1（happy，朝右），回傳到的時間 */
const homeW1 = (b: Bag, at: number, dur = 0.5) => {
  b.m(ds(at, 'happy'), to(at, 'fd', dur, W1, { ease: 'inOut' }))
  return r2(at + dur)
}
/** 嚼一嚼、吞下去，還是好餓（回到 hungry）；回傳回到 hungry 的時間 */
const chewDown = (b: Bag, at: number) => {
  b.m(bs(at, 'chew'))
  for (const [i, t] of [at, r2(at + 0.18), r2(at + 0.36)].entries()) b.m(mv(t, 'bear', 'squash', { amount: i % 2 ? -0.06 : 0.08, dur: 0.16 }))
  b.s(at, 'tap')
  const GULP = r2(at + 0.6)
  b.m(mv(GULP, 'bear', 'hop', { amount: 3, dur: 0.25 }))
  b.s(GULP, 'gulp')
  const BACK = r2(GULP + 0.3)
  b.m(bs(BACK, 'hungry'), mv(BACK, 'bear', 'tilt', { amount: -7, dur: 0.4 }))
  return BACK
}


/** 熊捧著的雙手（give 的手心） */
const PALM = bpt(0.2, 0.57)
/** happy 舉高的那隻手（朝右時；圖上 (0.58, 0.2)） */
const handUp = (d: Vec): Vec => ({ x: r1(d.x - 0.08 * S), y: r1(d.y - 0.3 * S) })
/** 一格一格天黑：夜空淡入、雲和山暗下來、熊稍微暗一點 */
const nightfall = (b: Bag, t0: number, t1: number) => {
  b.m(mv(t0, 'night', 'enter', { from: NIGHT, dur: 0.01 }))
  const n = 7
  for (let i = 1; i <= n; i++) {
    const t = r2(t0 + ((t1 - t0) * i) / n)
    const k = r2(i / n)
    b.m(mv(t, 'night', 'tint', { filter: nightTint(k) }), mv(t, 'peak', 'tint', { filter: DUSK(k) }), mv(t, 'bear', 'tint', { filter: DIM(k) }))
    for (const id of CLOUD_IDS) b.m(mv(t, id, 'tint', { filter: DUSK(k) }))
  }
}
/** 第二題的東西在熊的手上冒出來（底部在手心），熊捧著它往上一抬 */
const popGift = (b: Bag, k: number, v1 = 0.961) => {
  b.m(mv(0.1, 'gift', 'pop', { dur: 0.25 }), sized(0.1, 'gift', k))
  b.f({ at: 0.12, kind: 'burst', x: PALM.x, y: r1(PALM.y - 8), emoji: '✨', n: 6, dur: 0.5, scale: 0.9 })
  b.s(0.1, 'boing')
  b.m(mv(0.15, 'bear', 'hop', { amount: 3, dur: 0.3 }), mv(0.15, 'gift', 'hop', { amount: 3, dur: 0.3 }))
  void v1
}
/** 東西放在手心上時 actor 的位置 */
const onPalm = (v1 = 0.961): Vec => ({ x: PALM.x, y: yAtBottom(PALM.y + 1, v1) })

const scenes: Scenes = {
  // 大熊在高高的山上。——先是大熊的近景（他揮手），往後拉開：原來他站在雲海上面的山尖上。
  // 一隻燕子從他腳下飛過去，他彎腰往下看（好高！），再跟燕子揮手、開心地跳一下。
  top: (() => {
    const b = new Bag()
    base(b)
    b.c(frame(0.5, 1.0, FW))
    b.m(bs(0, 'wave'), mv(0.2, 'bear', 'hop', { amount: 2, dur: 0.25 }), mv(0.55, 'bear', 'tilt', { amount: 8, dur: 0.4 }))
    // 燕子從他腳下飛過去，他往下看
    b.m(mv(1.2, 'bird', 'enter', { from: { x: 175, y: 74 }, dur: 0.01 }), to(1.2, 'bird', 1.5, { x: -20, y: 70 }, { ease: 'linear' }))
    for (let t = 1.2; t < 2.7; t = r2(t + 0.22)) b.m(mv(t, 'bird', 'hop', { amount: 2, dur: 0.2 }))
    b.m(bs(1.4, 'shock'), mv(1.4, 'bear', 'hop', { amount: 3, dur: 0.2 }))
    b.s(1.4, 'boing')
    b.m(bs(1.75, 'give'), to(1.75, 'bear', 0.3, { x: r1(BX - 4), y: r1(BY + 1) }), mv(1.75, 'bear', 'tilt', { amount: -16, dur: 0.6 }))
    // 跟燕子揮手、開心地跳
    b.m(bs(2.45, 'wave'), to(2.45, 'bear', 0.25, { x: BX, y: BY }), mv(2.45, 'bear', 'hop', { amount: 3, dur: 0.25 }), mv(2.75, 'bear', 'tilt', { amount: -8, dur: 0.3 }), mv(3.05, 'bear', 'tilt', { amount: 8, dur: 0.3 }))
    b.s(2.45, 'tap')
    b.m(bs(3.35, 'laugh'), mv(3.35, 'bear', 'hop', { amount: 2.5, dur: 0.25 }))
    b.m(bs(3.7, 'wave'))
    b.say(0.35, '大熊在高高的山上。')
    return scene({ duration: 3.9, bg: BG, actors: CAST({ fd: { hidden: true } }), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 他的肚子叫了。好餓好餓！——咕嚕！肚子鼓一下（衝擊線），他嚇一跳、低頭看肚子；咕嚕！更大一聲把他震得跳起來；
  // 他彎腰啊嗚咬一口山頂的雪——好冰！呸呸吐出來；最後垮下來蹲著大哭（W1 的 hungry）。
  hungry: (() => {
    const b = new Bag()
    base(b)
    const BELLY = bpt(0.5, 0.66)
    const rumble = (at: number, big: number) => {
      b.m(bs(at, 'shock'), mv(at, 'bear', 'squash', { amount: -0.1 * big, dur: 0.25 }))
      b.f({ at, kind: 'burst', x: BELLY.x, y: BELLY.y, emoji: '💥', n: 4 + 2 * big, dur: 0.45, scale: 0.9 + 0.3 * big })
      b.c({ at, dur: 0.3, do: 'shake', amount: 0.4 * big })
      b.s(at, 'rumble')
    }
    // 咕嚕！嚇一跳，低頭看肚子
    rumble(0.15, 1)
    b.m(bs(0.5, 'hungry'), mv(0.5, 'bear', 'tilt', { amount: -14, dur: 0.45 }))
    b.f({ at: 0.55, kind: 'pop', actor: 'bear', emoji: '❓', dur: 0.4 })
    // 咕嚕！更大一聲，震得跳起來
    const R2 = 1.0
    rumble(R2, 2)
    b.m(mv(r2(R2 + 0.05), 'bear', 'hop', { amount: 9, dur: 0.4 }), mv(r2(R2 + 0.05), 'bear', 'shake', { amount: 1.5, dur: 0.4 }))
    b.m(bs(r2(R2 + 0.45), 'hungry'), mv(r2(R2 + 0.45), 'bear', 'squash', { amount: 0.14, dur: 0.2 }))
    b.f({ at: r2(R2 + 0.45), kind: 'puff', x: BX, y: CAP, n: 4, dur: 0.35 })
    b.s(r2(R2 + 0.45), 'tap')
    // 彎腰咬一口雪
    const BITE = 1.7
    b.m(bs(BITE, 'gape'), mv(BITE, 'bear', 'tilt', { amount: -30, dur: 0.55 }))
    const SNOW = { x: r1(BX - 12), y: r1(CAP - 4) }
    const CH = r2(BITE + 0.22)
    b.m(bs(CH, 'chew'), mv(CH, 'bear', 'squash', { amount: 0.1, dur: 0.15 }))
    b.f({ at: CH, kind: 'burst', x: SNOW.x, y: SNOW.y, emoji: '❄️', n: 7, dur: 0.45, scale: 1.1 })
    b.s(CH, 'crack')
    // 好冰！呸呸吐出來
    const SPIT = r2(CH + 0.38)
    b.m(bs(SPIT, 'shock'), mv(SPIT, 'bear', 'shake', { amount: 1.6, dur: 0.3 }))
    b.f({ at: SPIT, kind: 'blow', actor: 'bear', to: { x: 58, y: 30 }, emoji: '❄️', n: 4, dx: -6, dy: 6, dur: 0.45 })
    b.s(SPIT, 'achoo')
    // 垮下來蹲著大哭
    const CRY = r2(SPIT + 0.4)
    const M = bpt(...MOUTH.hungry)
    b.m(bs(CRY, 'hungry'), mv(CRY, 'bear', 'squash', { amount: 0.16, dur: 0.9 }))
    b.f({ at: CRY, kind: 'burst', x: M.x, y: r1(M.y - 4), emoji: '💧', n: 4, dur: 0.5, scale: 0.8 })
    b.s(CRY, 'hic')
    b.m(mv(r2(CRY + 0.2), 'bear', 'tilt', { amount: -10, dur: 0.28 }), mv(r2(CRY + 0.5), 'bear', 'tilt', { amount: 10, dur: 0.28 }))
    b.f({ at: r2(CRY + 0.5), kind: 'burst', x: M.x, y: r1(M.y - 4), emoji: '💧', n: 3, dur: 0.4, scale: 0.7 })
    b.say(0.3, '他的肚子叫了。好餓好餓！')
    return scene({ duration: r2(Math.max(CRY + 0.85, 0.3 + 2.41 + 0.55)), bg: BG, actors: CAST({ fd: { hidden: true }, bear: { emoji: B('wave') } }), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 飛龍飛上來了！他飛好快！——雲海裡冒出一個小黃點，咻地往上衝、越來越大（飛龍），衝出畫面上面；大熊抬頭看。
  // 他從右上角咻地斜斜飛過熊的臉前面，熊被風吹得轉一圈；他從左邊回來，翅膀往前撐開煞車，停在熊的左邊（W1），舉手打招呼。
  come: (() => {
    const b = new Bag()
    base(b)
    const UP = 0.2
    b.m(ds(0, 'climb'), at0(0, 'fd', { x: 46, y: 96 }))
    b.m(mv(UP, 'fd', 'pop', { dur: 0.1 }), sized(UP, 'fd', 0.25), mv(r2(UP + 0.01), 'fd', 'scaleTo', { amount: 4, dur: 0.75, ease: 'in' }), to(UP, 'fd', 0.75, { x: 52, y: 40 }, { ease: 'out' }))
    b.f({ at: UP, kind: 'burst', x: 46, y: 84, emoji: '✨', n: 6, dur: 0.5, scale: 0.8 })
    b.s(UP, 'whoosh')
    const OUT = r2(UP + 0.75)
    b.m(to(OUT, 'fd', 0.3, { x: 58, y: -40 }, { ease: 'in' }))
    b.f({ at: OUT, kind: 'puff', x: 52, y: 62, n: 4, dur: 0.4 })
    b.m(bs(0.55, 'gape'), mv(0.55, 'bear', 'hop', { amount: 2, dur: 0.2 }))
    const ZIP = 1.35
    b.m(ds(ZIP, 'fly'), dflip(ZIP), at0(ZIP, 'fd', { x: 180, y: 8 }), to(r2(ZIP + 0.02), 'fd', 0.45, { x: -40, y: 46 }, { ease: 'linear' }))
    b.s(ZIP, 'whoosh')
    const PASS = r2(ZIP + 0.2)
    b.m(bs(PASS, 'shock'), mv(PASS, 'bear', 'rotateTo', { amount: -360, dur: 0.4, pivot: 'center' }))
    b.f({ at: PASS, kind: 'puff', actor: 'bear', n: 6, dur: 0.45, dy: 18 })
    b.c({ at: PASS, dur: 0.25, do: 'shake', amount: 0.5 })
    const BACK = r2(ZIP + 0.7)
    b.m(ds(BACK, 'brake'), dflip(BACK), at0(BACK, 'fd', { x: -30, y: 40 }), to(r2(BACK + 0.02), 'fd', 0.55, W1, { ease: 'out' }))
    b.f({ at: r2(BACK + 0.2), kind: 'sweat', actor: 'fd', dur: 0.5 })
    b.s(BACK, 'slide')
    const HI = r2(BACK + 0.6)
    b.m(ds(HI, 'happy'), mv(HI, 'fd', 'hop', { amount: 3, dur: 0.3 }))
    b.f({ at: HI, kind: 'burst', actor: 'fd', emoji: '✨', n: 6, dur: 0.5, dy: 6 })
    b.s(HI, 'boing')
    b.m(bs(r2(HI + 0.15), 'hungry'), mv(r2(HI + 0.15), 'bear', 'hop', { amount: 2, dur: 0.25 }))
    bob(b, 'fd', r2(HI + 0.35), r2(HI + 1.0))
    b.say(0.3, '飛龍飛上來了！他飛好快！')
    return scene({ duration: r2(HI + 1.0), bg: BG, actors: CAST({ fd: { hidden: true } }), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 餅飛太快了！餅在熊的臉上！——蔥油餅在中間啵一聲冒出來；飛龍用腳抓住，往後退一點、咻地衝向大熊——翅膀往前撐開煞車，
  // 餅卻從腳下飛出去，像飛盤一樣轉著，啪！整張蓋在熊的臉上；熊雙手亂揮、在山尖上左右踩來踩去；飛龍先嚇一跳，又忍不住笑。
  // 熊張大嘴，一口、兩口、三口把餅吃掉，鼓著臉頰嚼一嚼吞下去——還是好餓（W1）。
  'feed:餅': (() => {
    const b = new Bag()
    base(b)
    popFood(b, 'pan', PAN_K)
    const G = grab(b, PAN_K, PAN_V0)
    const carry = (at: number, dur: number, p: Vec, more: Partial<Move> = {}) => both(b, 'pan', PAN_K, PAN_V0, at, dur, p, more)
    carry(r2(G + 0.05), 0.3, { x: 26, y: 40 }, { ease: 'out' })
    const DASH = r2(G + 0.4)
    carry(DASH, 0.28, { x: 54, y: 30 }, { ease: 'in' })
    b.s(DASH, 'whoosh')
    const BRAKE = r2(DASH + 0.28)
    b.m(ds(BRAKE, 'brake'), to(BRAKE, 'fd', 0.3, { x: 58, y: 30 }, { ease: 'out' }))
    b.f({ at: BRAKE, kind: 'sweat', actor: 'fd', dur: 0.5 })
    b.s(BRAKE, 'slide')
    const FACE = bpt(...FACE_SHOCK)
    const ON = placeC(FACE, PAN_K * 1.3, PAN_V0)
    const HIT = r2(BRAKE + 0.3)
    b.m(to(BRAKE, 'pan', 0.3, ON, { ease: 'linear' }), mv(BRAKE, 'pan', 'rotateTo', { amount: 720, dur: 0.3, ease: 'linear' }), mv(BRAKE, 'pan', 'scaleTo', { amount: 1.3, dur: 0.3 }))
    b.m(bs(r2(HIT - 0.02), 'shock'), mv(HIT, 'bear', 'squash', { amount: 0.15, dur: 0.2 }), mv(HIT, 'pan', 'squash', { amount: 0.2, dur: 0.2 }))
    b.f({ at: HIT, kind: 'burst', x: FACE.x, y: FACE.y, emoji: '✨', n: 6, dur: 0.45, scale: 1.1 })
    b.c({ at: HIT, dur: 0.5, do: 'punch', amount: 0.18, to: { x: 96, y: 34 } }, { at: HIT, dur: 0.3, do: 'shake', amount: 0.6 })
    b.s(HIT, 'plop')
    b.m(ds(r2(HIT + 0.05), 'surprised'), mv(r2(HIT + 0.05), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    const STEPS = [{ dx: -3, pose: 'gape' }, { dx: 3, pose: 'shock' }, { dx: -3, pose: 'gape' }, { dx: 0, pose: 'shock' }]
    STEPS.forEach((st, i) => {
      const t = r2(HIT + 0.35 + i * 0.32)
      b.m(bs(t, st.pose), to(t, 'bear', 0.22, { x: BX + st.dx, y: BY }, { ease: 'out' }), mv(t, 'bear', 'hop', { amount: 2, dur: 0.22 }))
      b.m(to(t, 'pan', 0.22, { x: ON.x + st.dx, y: ON.y }, { ease: 'out' }), mv(t, 'pan', 'hop', { amount: 2, dur: 0.22 }), mv(t, 'pan', 'tilt', { amount: i % 2 ? -10 : 10, dur: 0.3 }))
      b.s(t, 'tap')
    })
    b.f({ at: r2(HIT + 0.4), kind: 'sweat', actor: 'bear', dur: 1.0 })
    b.m(ds(r2(HIT + 0.6), 'laugh'))
    for (const t of [r2(HIT + 0.7), r2(HIT + 1.05)]) b.m(mv(t, 'fd', 'hop', { amount: 2.5, dur: 0.25 }))
    const BITE = r2(HIT + 1.7)
    const MG = bpt(...MOUTH.gape)
    b.m(bs(BITE, 'gape'))
    const bites = [{ k: 0.75, dy: 3 }, { k: 0.5, dy: 4 }]
    bites.forEach((bt, i) => {
      const t = r2(BITE + i * 0.25)
      b.m(mv(t, 'pan', 'scaleTo', { amount: bt.k / (i ? bites[i - 1].k : 1), dur: 0.08 }), to(t, 'pan', 0.08, placeC({ x: MG.x, y: r1(MG.y - 6 + bt.dy) }, PAN_K * 1.3 * bt.k, PAN_V0)))
      b.m(mv(t, 'bear', 'squash', { amount: 0.1, dur: 0.12 }))
      b.f({ at: t, kind: 'burst', x: MG.x, y: MG.y, emoji: 'prop:pancake', n: 5, dur: 0.35, scale: 0.6 })
      b.s(t, 'crack')
    })
    const LAST = r2(BITE + 0.5)
    b.m(to(LAST, 'pan', 0.08, placeC(MG, PAN_K * 1.3 * 0.3, PAN_V0)), mv(LAST, 'pan', 'scaleTo', { amount: 0.5, dur: 0.08 }), mv(r2(LAST + 0.08), 'pan', 'vanish', { dur: 0.02 }))
    b.f({ at: LAST, kind: 'burst', x: MG.x, y: MG.y, emoji: 'prop:pancake', n: 6, dur: 0.4, scale: 0.6 })
    b.s(LAST, 'crack')
    const BACK = chewDown(b, r2(LAST + 0.1))
    const HOME = homeW1(b, r2(BITE + 0.2))
    bob(b, 'fd', HOME, r2(BACK + 0.6))
    b.say(1.1, '餅飛太快了！餅在熊的臉上！')
    return scene({ duration: r2(BACK + 0.6), bg: BG, actors: atW1(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),
  // 天上下飯了！熊用大嘴接！——一大碗白飯冒出來；飛龍抓住、退後、咻地衝過去，一煞車，碗從腳下甩出去、往上飛到熊的頭上，
  // 在半空翻過來：白飯像雨一樣灑下來；熊仰頭張大嘴，左邊接、右邊接；空碗最後咚地倒扣在熊的頭上（像一頂帽子），
  // 熊頂著碗嚼一嚼吞下去，搖搖頭把碗甩掉——還是好餓（W1）。
  'feed:飯': (() => {
    const b = new Bag()
    base(b)
    popFood(b, 'rice', RICE_K)
    const G = grab(b, RICE_K, RICE_V0)
    const carry = (at: number, dur: number, p: Vec, more: Partial<Move> = {}) => both(b, 'rice', RICE_K, RICE_V0, at, dur, p, more)
    carry(r2(G + 0.05), 0.3, { x: 26, y: 40 }, { ease: 'out' })
    b.c(frame(0.9, 0.5, FZ))
    const DASH = r2(G + 0.4)
    carry(DASH, 0.25, { x: 56, y: 32 }, { ease: 'in' })
    b.s(DASH, 'whoosh')
    // 煞車：碗甩出去，往上飛到熊的頭上、翻過來
    const BRAKE = r2(DASH + 0.25)
    b.m(ds(BRAKE, 'brake'), to(BRAKE, 'fd', 0.3, { x: 60, y: 32 }, { ease: 'out' }))
    b.f({ at: BRAKE, kind: 'sweat', actor: 'fd', dur: 0.5 })
    b.s(BRAKE, 'slide')
    const TOP = placeC({ x: 99, y: 8 }, RICE_K, RICE_V0)
    b.m(to(BRAKE, 'rice', 0.4, TOP, { ease: 'out', arc: 6 }), mv(BRAKE, 'rice', 'rotateTo', { amount: 180, dur: 0.45 }))
    const SPILL = r2(BRAKE + 0.3)
    b.m(mv(SPILL, 'rice', 'swap', { emoji: 'prop:rice', half: 'bottom', cut: 0.47 }))
    b.s(SPILL, 'poof')
    // 飯雨
    for (const [i, t] of [SPILL, r2(SPILL + 0.3), r2(SPILL + 0.6), r2(SPILL + 0.9)].entries()) {
      b.f({ at: t, kind: 'rain', x: i % 2 ? 103 : 96, y: 10, emoji: 'prop:rice-grain', n: 9, dur: 0.6 })
    }
    // 熊仰頭張大嘴，左邊接、右邊接（每一口都是大嘴裡有飯粒）
    b.m(bs(r2(BRAKE - 0.05), 'shock'))
    const CATCH = [{ t: r2(SPILL + 0.15), dx: -3 }, { t: r2(SPILL + 0.5), dx: 3 }, { t: r2(SPILL + 0.85), dx: 0 }]
    CATCH.forEach((c, i) => {
      b.m(bs(c.t, 'gape'), to(c.t, 'bear', 0.2, { x: BX + c.dx, y: BY }, { ease: 'out' }), mv(c.t, 'bear', 'hop', { amount: 2.5, dur: 0.2 }), mv(c.t, 'bear', 'tilt', { amount: i % 2 ? 8 : -8, dur: 0.3 }))
      const M = bpt(...MOUTH.gape, BX + c.dx)
      const g = `r${i}`
      b.m(at0(r2(c.t - 0.02), g, { x: M.x + 1, y: grainY(14, GRAIN_K) }), mv(c.t, g, 'pop', { dur: 0.03 }), sized(c.t, g, GRAIN_K), to(r2(c.t + 0.01), g, 0.2, { x: M.x, y: grainY(M.y, GRAIN_K) }, { ease: 'in' }), mv(r2(c.t + 0.22), g, 'vanish', { dur: 0.03 }))
      b.m(mv(r2(c.t + 0.22), 'bear', 'squash', { amount: 0.08, dur: 0.12 }))
      b.s(r2(c.t + 0.22), 'tap')
    })
    // 空碗倒扣在熊的頭上
    const HAT = r2(SPILL + 1.25)
    const HAT_AT = placeC({ x: 99, y: 27 }, RICE_K, RICE_V0)
    b.m(to(r2(HAT - 0.25), 'rice', 0.25, HAT_AT, { ease: 'in' }))
    b.m(bs(HAT, 'shock'), mv(HAT, 'bear', 'squash', { amount: 0.14, dur: 0.2 }), mv(HAT, 'rice', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: HAT, kind: 'burst', x: 99, y: 22, emoji: '✨', n: 5, dur: 0.4 })
    b.s(HAT, 'clink')
    b.c(frame(r2(HAT + 0.05), 0.5, FW))
    // 頂著碗嚼一嚼吞下去
    const BACK = chewDown(b, r2(HAT + 0.35))
    const GULP = r2(HAT + 0.95)
    b.m(mv(GULP, 'rice', 'hop', { amount: 3, dur: 0.25 }))
    // 搖搖頭把碗甩掉
    const SHAKE = r2(BACK + 0.05)
    b.m(mv(SHAKE, 'bear', 'shake', { amount: 2, dur: 0.3 }), mv(SHAKE, 'rice', 'shake', { amount: 2, dur: 0.2 }))
    b.m(to(r2(SHAKE + 0.2), 'rice', 0.5, { x: 132, y: 100 }, { arc: 10, ease: 'in' }), mv(r2(SHAKE + 0.2), 'rice', 'rotateTo', { amount: 400, dur: 0.5 }), mv(r2(SHAKE + 0.7), 'rice', 'vanish', { dur: 0.02 }))
    b.s(r2(SHAKE + 0.2), 'whoosh')
    // 飛龍：嚇一跳，笑出來，回到 W1
    b.m(ds(r2(SPILL + 0.2), 'surprised'), mv(r2(SPILL + 0.2), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    b.m(ds(r2(SPILL + 0.7), 'laugh'), mv(r2(SPILL + 0.75), 'fd', 'hop', { amount: 2, dur: 0.25 }), mv(r2(HAT + 0.1), 'fd', 'hop', { amount: 3, dur: 0.25 }), mv(r2(HAT + 0.4), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    const HOME = homeW1(b, r2(HAT + 0.7))
    const END = r2(Math.max(SHAKE + 0.85, 1.35 + 2.77 + 0.55))
    bob(b, 'fd', HOME, END)
    b.say(1.35, '天上下飯了！熊用大嘴接！')
    return scene({ duration: END, bg: BG, actors: atW1(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 豆飛來飛去！熊跑來跑去吃！——一袋紅豆冒出來；飛龍抓住就衝，停不下來：咻地從熊的前面飛過去、又從右邊衝回來、又飛過去，
  // 袋子甩來甩去，紅豆從袋口一顆一顆飛出來，往四面八方飛；熊在山尖上轉來轉去、張大嘴追著豆子接，一顆打在頭上；
  // 最後飛龍從右邊滑過去煞住、轉回來，把袋子倒過來抖一抖，剩下的紅豆一顆接一顆飛進熊的嘴裡；熊的臉頰塞得鼓鼓的，吞下去——還是好餓（W1）。
  'feed:豆': (() => {
    const b = new Bag()
    base(b)
    popFood(b, 'sack', SACK_K)
    const G = grab(b, SACK_K, SACK_V0)
    const carry = (at: number, dur: number, p: Vec, more: Partial<Move> = {}) => both(b, 'sack', SACK_K, SACK_V0, at, dur, p, more)
    const jump = (at: number, p: Vec) => b.m(at0(at, 'fd', p), at0(at, 'sack', placeC(carried(p, SACK_K, SACK_V0), SACK_K, SACK_V0)))
    const turn = (at: number) => b.m(dflip(at), mv(at, 'sack', 'flip'))
    /** 袋口（dir 1：袋口朝右） */
    const hole = (p: Vec, dir: number): Vec => { const c = carried(p, SACK_K, SACK_V0); return { x: r1(c.x + 7 * dir), y: r1(c.y - 2) } }
    let bean = 0
    const fling = (at: number, from: Vec, dest: Vec, dur = 0.35, arc = 8) => toss(b, BEANS[bean++ % BEANS.length], at, from, dest, dur, BEAN_K, arc)
    const run = (at: number, x: number, flip: boolean, lean: number) => {
      if (flip) b.m(mv(at, 'bear', 'flip'))
      b.m(bs(at, 'gape'), to(at, 'bear', 0.2, { x, y: BY }), mv(at, 'bear', 'hop', { amount: 3, dur: 0.2 }), mv(r2(at + 0.05), 'bear', 'tilt', { amount: lean, dur: 0.35 }))
      b.f({ at, kind: 'puff', x, y: CAP, n: 3, dur: 0.3 })
      b.s(at, 'tap')
    }
    const chomp = (at: number) => { b.m(mv(at, 'bear', 'squash', { amount: 0.1, dur: 0.12 })); b.s(at, 'tap') }
    // 第一趟：往下一沉，從熊的肚子前面（臉的下面）往右衝過去，在右邊轉回來
    const P1 = r2(G + 0.05)
    carry(P1, 0.15, { x: 78, y: 57 }, { ease: 'in' })
    carry(r2(P1 + 0.15), 0.35, { x: 118, y: 56 }, { ease: 'linear' })
    b.s(P1, 'whoosh')
    fling(r2(P1 + 0.2), hole({ x: 90, y: 57 }, 1), { x: 70, y: 14 }, 0.5, 12)
    fling(r2(P1 + 0.26), hole({ x: 102, y: 56 }, 1), bpt(...MOUTH.gape), 0.35, 12)
    fling(r2(P1 + 0.32), hole({ x: 114, y: 56 }, 1), { x: 138, y: 18 }, 0.5, 10)
    b.m(bs(r2(P1 + 0.15), 'shock'), mv(r2(P1 + 0.15), 'bear', 'hop', { amount: 3, dur: 0.2 }))
    b.m(bs(r2(P1 + 0.45), 'gape'))
    chomp(r2(P1 + 0.61))
    // 第二趟：在右邊轉身（朝左）衝回來，熊轉身往右跑去接，一顆打在頭上
    const P2 = r2(P1 + 0.55)
    turn(P2)
    b.f({ at: P2, kind: 'sweat', actor: 'fd', dur: 0.3 })
    carry(r2(P2 + 0.05), 0.5, { x: 46, y: 58 }, { ease: 'linear' })
    b.s(P2, 'whoosh')
    const R = BX + 4
    run(r2(P2 + 0.1), R, true, 14)
    fling(r2(P2 + 0.12), hole({ x: 112, y: 57 }, -1), bpt(...MOUTH.gape, R, true), 0.35, 12)
    fling(r2(P2 + 0.22), hole({ x: 92, y: 58 }, -1), { x: R - 2, y: 22 }, 0.3, 10)
    fling(r2(P2 + 0.34), hole({ x: 66, y: 58 }, -1), { x: 46, y: 16 }, 0.45, 10)
    chomp(r2(P2 + 0.47))
    const BONK = r2(P2 + 0.53)
    b.m(bs(BONK, 'shock'), mv(BONK, 'bear', 'squash', { amount: 0.12, dur: 0.15 }))
    b.f({ at: BONK, kind: 'burst', x: R - 2, y: 22, emoji: '✨', n: 5, dur: 0.4, scale: 0.8 })
    b.s(BONK, 'bonk')
    // 第三趟：在左邊轉身又要衝，熊轉回來往左跑——這次飛龍翅膀往前撐開，煞住了
    const P3 = r2(P2 + 0.6)
    turn(P3)
    b.m(ds(P3, 'brake'))
    carry(r2(P3 + 0.05), 0.4, { x: 56, y: 44 }, { ease: 'out' })
    b.s(P3, 'slide')
    b.f({ at: r2(P3 + 0.2), kind: 'sweat', actor: 'fd', dur: 0.5 })
    const L = BX - 4
    run(r2(P3 + 0.1), L, true, -14)
    fling(r2(P3 + 0.08), hole({ x: 48, y: 56 }, 1), { x: 60, y: 12 }, 0.45, 10)
    // 煞住，把袋子倒過來抖一抖：剩下的紅豆一顆接一顆飛進熊的嘴裡
    const POUR = r2(P3 + 0.5)
    const SP = { x: 54, y: 34 }
    b.m(ds(POUR, 'carry'))
    carry(POUR, 0.2, SP)
    b.m(mv(r2(POUR + 0.15), 'sack', 'tilt', { amount: 40, dur: 0.6 }), mv(r2(POUR + 0.15), 'sack', 'shake', { amount: 1.5, dur: 0.6 }))
    b.m(bs(r2(POUR - 0.1), 'gape'), mv(r2(POUR - 0.1), 'bear', 'hop', { amount: 2, dur: 0.2 }))
    const MG = bpt(...MOUTH.gape, L)
    for (let i = 0; i < 4; i++) {
      const t = r2(POUR + 0.2 + i * 0.13)
      fling(t, hole(SP, 1), MG, 0.28, 6)
      b.m(mv(r2(t + 0.28), 'bear', 'squash', { amount: 0.06, dur: 0.1 }))
    }
    b.s(r2(POUR + 0.48), 'tap')
    b.s(r2(POUR + 0.75), 'tap')
    const BACK = chewDown(b, r2(POUR + 0.85))
    b.m(mv(r2(POUR + 0.85), 'bear', 'scaleTo', { amount: 1.08, dur: 0.2 }), mv(r2(POUR + 1.4), 'bear', 'scaleTo', { amount: 1 / 1.08, dur: 0.2 }))
    b.m(to(r2(BACK - 0.05), 'bear', 0.3, { x: BX, y: BY }))
    // 空袋子掉下去，飛龍笑著回到 W1
    const DROP = r2(POUR + 0.9)
    b.m(to(DROP, 'sack', 0.6, { x: 52, y: 110 }, { ease: 'in' }), mv(DROP, 'sack', 'rotateTo', { amount: -200, dur: 0.6 }), mv(r2(DROP + 0.6), 'sack', 'vanish', { dur: 0.02 }))
    b.m(ds(DROP, 'laugh'), mv(r2(DROP + 0.05), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    const HOME = homeW1(b, r2(DROP + 0.45))
    const END = r2(Math.max(BACK + 0.65, 1.0 + 3.04 + 0.55))
    bob(b, 'fd', HOME, END)
    b.say(1.0, '豆飛來飛去！熊跑來跑去吃！')
    return scene({ duration: END, bg: BG, actors: atW1(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 熊的肚子大大的。天也黑了。——大熊啵地一下變成吃飽的樣子：坐下來，肚子又大又圓；他摸摸大肚子、左右搖，打一個大大的飽嗝；
  // 飛龍笑著拍手。太陽往下沉進雲海裡，天一格一格黑下來（星星出來了）；大熊站起來，雙手往前捧著（要送東西給飛龍，W2）。
  full: (() => {
    const b = new Bag()
    base(b)
    const POP = 0.15
    b.m(bs(POP, 'full'), mv(POP, 'bear', 'squash', { amount: -0.15, dur: 0.3 }), mv(POP, 'bear', 'hop', { amount: 3, dur: 0.3 }))
    const BELLY = bpt(0.5, 0.7)
    b.f({ at: r2(POP + 0.05), kind: 'burst', x: BELLY.x, y: BELLY.y, emoji: '✨', n: 7, dur: 0.5, scale: 1.1 })
    b.s(POP, 'boing')
    b.c({ at: r2(POP + 0.05), dur: 0.6, do: 'punch', amount: 0.15, to: { x: BX, y: 50 } })
    // 摸摸大肚子、左右搖
    for (const [i, t] of [0.65, 0.95].entries()) b.m(mv(t, 'bear', 'tilt', { amount: i % 2 ? -8 : 8, dur: 0.28 }), mv(t, 'bear', 'squash', { amount: 0.06, dur: 0.28 }))
    // 大大的飽嗝
    const BURP = 1.3
    b.m(mv(BURP, 'bear', 'squash', { amount: -0.12, dur: 0.25 }), mv(BURP, 'bear', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: BURP, kind: 'blow', actor: 'bear', to: { x: 66, y: 34 }, n: 3, dy: 4, dur: 0.6 })
    b.s(BURP, 'hic')
    // 飛龍笑、拍手，被飽嗝吹得往後一晃
    b.m(ds(0.4, 'laugh'), mv(0.45, 'fd', 'hop', { amount: 3, dur: 0.25 }), mv(0.8, 'fd', 'hop', { amount: 3, dur: 0.25 }))
    b.m(ds(r2(BURP + 0.3), 'surprised'), to(r2(BURP + 0.3), 'fd', 0.2, { x: W1.x - 4, y: W1.y }, { ease: 'out' }), mv(r2(BURP + 0.3), 'fd', 'tilt', { amount: -10, dur: 0.4 }))
    b.m(ds(r2(BURP + 0.75), 'happy'), to(r2(BURP + 0.75), 'fd', 0.35, W1, { ease: 'inOut' }))
    // 天黑了：太陽沉進雲海，夜空淡入
    const DUSK0 = 1.45
    nightfall(b, DUSK0, r2(DUSK0 + 0.9))
    b.m(mv(r2(DUSK0 - 0.1), 'sun', 'swap', { emoji: 'prop:sun-shock' }), to(r2(DUSK0 - 0.1), 'sun', 0.9, { x: SUN.x + 4, y: 84 }, { ease: 'in' }), mv(r2(DUSK0 + 0.8), 'sun', 'vanish', { dur: 0.05 }))
    b.s(DUSK0, 'whoosh')
    // 大熊站起來，雙手捧著要送東西
    const UP = r2(DUSK0 + 1.1)
    b.m(bs(UP, 'give'), mv(UP, 'bear', 'hop', { amount: 4, dur: 0.3 }), mv(UP, 'bear', 'squash', { amount: -0.08, dur: 0.3 }))
    b.s(UP, 'boing')
    bob(b, 'fd', r2(BURP + 1.1), r2(UP + 0.65))
    b.say(0.3, '熊的肚子大大的。天也黑了。')
    return scene({ duration: r2(Math.max(UP + 0.65, 0.3 + 2.56 + 0.55)), bg: BG, actors: atW1(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 是傘！傘一開，飛龍慢慢下來了！——大熊手上冒出一把收著的紅傘，往上一拋，飛龍伸手接住；他揮揮手說再見，咻地往下衝回家
  // （又太快了，眼看要一頭栽進雲海）——傘啵地一開，把他一下拉住；他吊在傘下面，左右搖、慢慢地飄下去，一邊揮手；山上的大熊也揮手。
  'gift:傘': (() => {
    const b = new Bag()
    base(b)
    const K = r2(26 / BIG)
    const CL = 0.3
    const P = onPalm(0.959)
    b.m(at0(0, 'gift', P))
    popGift(b, K)
    /** 傘柄的勾子（圖的 v 0.92＝縮放的定點）在 h 時 actor 的位置 */
    const hookAt = (h: Vec): Vec => ({ x: h.x, y: r1(h.y - 0.42 * BIG) })
    // 往上一拋，飛龍往下飛一點伸手接住（傘撐開時上面才不會切到）
    const W0: Vec = { x: 44, y: 50 }
    b.m(to(0.5, 'fd', 0.4, W0, { ease: 'inOut' }))
    const TOSS = 0.65
    b.m(to(TOSS, 'gift', 0.35, hookAt(handUp(W0)), { arc: 3 }), mv(TOSS, 'gift', 'tilt', { amount: -15, dur: 0.35 }))
    b.s(TOSS, 'whoosh')
    const CATCH = r2(TOSS + 0.35)
    b.m(mv(CATCH, 'fd', 'hop', { amount: 3, dur: 0.25 }), mv(CATCH, 'gift', 'hop', { amount: 3, dur: 0.25 }))
    b.s(CATCH, 'tap')
    // 揮揮手（傘舉高），往下衝回家：太快了，傘被風吹得收起來
    const DIVE = r2(CATCH + 0.3)
    const D1: Vec = { x: 50, y: 66 }
    b.m(ds(DIVE, 'surprised'), to(DIVE, 'fd', 0.4, D1, { ease: 'in' }), to(DIVE, 'gift', 0.4, hookAt(handUp(D1)), { ease: 'in' }))
    b.m(mv(DIVE, 'gift', 'scaleTo', { amount: CL, dur: 0.15 }), mv(DIVE, 'gift', 'stretchTo', { amount: CL, dur: 0.15 }))
    b.s(DIVE, 'whoosh')
    b.f({ at: r2(DIVE + 0.15), kind: 'sweat', actor: 'fd', dur: 0.5 })
    b.m(bs(r2(DIVE + 0.1), 'shock'), mv(r2(DIVE + 0.1), 'bear', 'hop', { amount: 2, dur: 0.2 }))
    // 傘一開：啵！一下拉住、往上彈
    const OPEN = r2(DIVE + 0.4)
    const D2: Vec = { x: 50, y: 46 }
    b.m(mv(OPEN, 'gift', 'scaleTo', { amount: r2(1 / CL), dur: 0.12 }), mv(OPEN, 'gift', 'stretchTo', { amount: r2(1 / CL), dur: 0.12 }))
    b.m(ds(OPEN, 'happy'), to(OPEN, 'fd', 0.3, D2, { ease: 'out' }), to(OPEN, 'gift', 0.3, hookAt(handUp(D2)), { ease: 'out' }), mv(OPEN, 'fd', 'squash', { amount: 0.15, dur: 0.25 }))
    b.f({ at: OPEN, kind: 'burst', x: r1(D1.x - 3), y: r1(D1.y - 28), emoji: '✨', n: 7, dur: 0.5, scale: 1.1 })
    b.s(OPEN, 'poof')
    // 慢慢飄下去，左右搖、揮手；山上的大熊也揮手
    const SLOW = r2(OPEN + 0.3)
    const PATH: Vec[] = [{ x: 56, y: 50 }, { x: 48, y: 54 }, { x: 56, y: 58 }, { x: 48, y: 62 }, { x: 54, y: 66 }]
    PATH.forEach((p, i) => {
      const t = r2(SLOW + i * 0.5)
      b.m(to(t, 'fd', 0.5, p, { ease: 'inOut' }), to(t, 'gift', 0.5, hookAt(handUp(p)), { ease: 'inOut' }))
      b.m(mv(t, 'fd', 'tilt', { amount: i % 2 ? -8 : 8, dur: 0.48 }), mv(t, 'gift', 'tilt', { amount: i % 2 ? -6 : 6, dur: 0.48 }))
    })
    b.m(bs(r2(SLOW + 0.3), 'wave'), mv(r2(SLOW + 0.3), 'bear', 'hop', { amount: 2, dur: 0.25 }), mv(r2(SLOW + 1.0), 'bear', 'tilt', { amount: 8, dur: 0.4 }), mv(r2(SLOW + 1.6), 'bear', 'tilt', { amount: -8, dur: 0.4 }), mv(r2(SLOW + 2.1), 'bear', 'hop', { amount: 2, dur: 0.25 }))
    b.m(ds(r2(SLOW + 0.9), 'show'), ds(r2(SLOW + 1.9), 'happy'))
    b.f({ at: r2(SLOW + 0.9), kind: 'burst', actor: 'fd', emoji: '✨', n: 5, dur: 0.5 })
    const END = r2(Math.max(SLOW + 2.5, 0.3 + 3.63 + 0.55))
    b.say(0.3, '是傘！傘一開，飛龍慢慢下來了！')
    return scene({ duration: END, bg: BG, actors: atW2({ gift: { emoji: 'prop:umbrella', ...onPalm(0.959) } }), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 是蛋！蛋裡的小鳥也飛太快了！——大熊手上冒出一顆蛋，輕輕拋給飛龍，飛龍雙手舉著接住；蛋搖一搖、裂開，探出一隻小黃鳥；
  // 小鳥拍拍翅膀學飛龍飛——咻！一下就衝出去，從熊的臉前面飛過，熊被風吹得轉一圈（跟飛龍一模一樣）；牠從右邊繞回來，翅膀往前撐開煞車，
  // 剛好停在飛龍的頭上，跟飛龍擺一樣的姿勢；大熊笑倒，飛龍也笑。
  'gift:蛋': (() => {
    const b = new Bag()
    base(b)
    const K = r2(14 / BIG)
    const P = onPalm()
    b.m(at0(0, 'gift', P))
    popGift(b, K)
    const hold = (h: Vec): Vec => ({ x: h.x, y: yAtBottom(h.y + 7) })
    const TOSS = 0.7
    b.m(to(TOSS, 'gift', 0.35, hold(handUp(W1)), { arc: 6 }), mv(TOSS, 'gift', 'rotateTo', { amount: -360, dur: 0.35 }))
    /** 接住以後往下飛一點（頭上頂著蛋），上面才有地方讓小鳥飛 */
    const D: Vec = { x: 44, y: 54 }
    const H = handUp(D)
    b.s(TOSS, 'whoosh')
    const CATCH = r2(TOSS + 0.35)
    b.m(mv(CATCH, 'fd', 'squash', { amount: 0.12, dur: 0.2 }), to(r2(CATCH + 0.05), 'fd', 0.3, D, { ease: 'inOut' }), to(r2(CATCH + 0.05), 'gift', 0.3, hold(H), { ease: 'inOut' }))
    b.s(CATCH, 'tap')
    // 搖一搖、裂開、探出小鳥
    const WOB = r2(CATCH + 0.25)
    b.m(mv(WOB, 'gift', 'shake', { amount: 1.5, dur: 0.35 }))
    const CRACK = r2(WOB + 0.35)
    b.m(mv(CRACK, 'gift', 'swap', { emoji: 'prop:egg-crack' }), mv(CRACK, 'gift', 'squash', { amount: 0.12, dur: 0.15 }))
    b.s(CRACK, 'crack')
    const PEEK = r2(CRACK + 0.3)
    b.m(mv(PEEK, 'gift', 'swap', { emoji: 'prop:egg-chick' }), mv(PEEK, 'gift', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: PEEK, kind: 'burst', x: H.x, y: r1(H.y - 8), emoji: '✨', n: 6, dur: 0.45 })
    b.s(PEEK, 'boing')
    b.m(ds(PEEK, 'surprised'), bs(PEEK, 'shock'), mv(r2(PEEK + 0.3), 'bear', 'tilt', { amount: -12, dur: 0.4 }), to(r2(PEEK + 0.3), 'bear', 0.3, { x: BX - 4, y: BY }))
    b.m(mv(r2(PEEK + 0.35), 'fd', 'tilt', { amount: 10, dur: 0.4 }))
    // 小鳥跳出來、拍翅膀，咻地衝出去
    const CK = r2(18 / BIG)
    const OUT = r2(PEEK + 0.45)
    const C0: Vec = { x: H.x, y: r1(H.y - 10) }
    b.m(mv(OUT, 'gift', 'swap', { emoji: 'prop:egg-crack', half: 'bottom', cut: 0.45 }))
    b.m(at0(r2(OUT - 0.02), 'chick', { x: C0.x, y: yAtBottom(C0.y + 6, 0.959) }), mv(OUT, 'chick', 'pop', { dur: 0.15 }), sized(OUT, 'chick', CK), mv(OUT, 'chick', 'flip'))
    b.m(mv(r2(OUT + 0.1), 'chick', 'hop', { amount: 3, dur: 0.15 }), mv(r2(OUT + 0.25), 'chick', 'hop', { amount: 3, dur: 0.15 }))
    b.s(OUT, 'bubble')
    const ZIP = r2(OUT + 0.4)
    b.m(to(ZIP, 'chick', 0.35, { x: 180, y: 30 }, { ease: 'in' }))
    b.s(ZIP, 'whoosh')
    b.m(mv(r2(ZIP + 0.05), 'gift', 'vanish', { dur: 0.15 }))
    const PASS = r2(ZIP + 0.15)
    b.m(bs(PASS, 'shock'), to(PASS, 'bear', 0.2, { x: BX, y: BY }), mv(PASS, 'bear', 'rotateTo', { amount: 360, dur: 0.4, pivot: 'center' }))
    b.f({ at: PASS, kind: 'puff', actor: 'bear', n: 6, dur: 0.45, dy: 18 })
    b.c({ at: PASS, dur: 0.25, do: 'shake', amount: 0.5 })
    b.m(ds(r2(PASS + 0.1), 'laugh'), mv(r2(PASS + 0.1), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    // 繞回來，煞車，停在飛龍的頭上
    const BACK = r2(ZIP + 0.6)
    const HEAD: Vec = { x: r1(D.x - 1), y: r1(D.y - 0.4 * S) }
    b.m(mv(BACK, 'chick', 'flip'), at0(BACK, 'chick', { x: 175, y: 10 }), to(r2(BACK + 0.02), 'chick', 0.45, { x: HEAD.x, y: r1(yAtBottom(HEAD.y, 0.959) + 11) }, { ease: 'out', arc: 6 }))
    b.m(mv(r2(BACK + 0.02), 'chick', 'tilt', { amount: -20, dur: 0.45 }))
    b.s(BACK, 'slide')
    const LAND = r2(BACK + 0.47)
    b.m(mv(LAND, 'chick', 'squash', { amount: 0.2, dur: 0.2 }), mv(LAND, 'fd', 'squash', { amount: 0.1, dur: 0.2 }))
    b.s(LAND, 'tap')
    b.m(bs(r2(PASS + 0.5), 'laugh'), mv(r2(PASS + 0.5), 'bear', 'hop', { amount: 2, dur: 0.25 }))
    // 一起擺姿勢：飛龍 show、小鳥也張開翅膀；大熊笑倒
    const POSE = r2(LAND + 0.25)
    b.m(ds(POSE, 'show'), mv(POSE, 'fd', 'hop', { amount: 3, dur: 0.3 }), mv(POSE, 'chick', 'hop', { amount: 4, dur: 0.3 }))
    b.f({ at: POSE, kind: 'burst', actor: 'fd', emoji: '✨', n: 6, dur: 0.5 })
    b.s(POSE, 'cheer')
    b.m(mv(r2(POSE + 0.1), 'bear', 'tilt', { amount: 14, dur: 0.4 }), mv(r2(POSE + 0.5), 'bear', 'tilt', { amount: -14, dur: 0.4 }))
    const END = r2(Math.max(POSE + 0.9, 0.3 + 3.11 + 0.55))
    b.m(mv(r2(POSE + 0.5), 'fd', 'hop', { amount: 2, dur: 0.3 }), mv(r2(POSE + 0.5), 'chick', 'hop', { amount: 3, dur: 0.3 }))
    b.say(0.3, '是蛋！蛋裡的小鳥也飛太快了！')
    return scene({ duration: END, bg: BG, actors: atW2({ gift: { emoji: 'prop:egg', ...onPalm() } }), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 是燈！好多蟲飛過來了，飛龍快飛！——大熊手上方冒出一盞好大、亮亮的燈（在兩個人中間亮相）；飛龍用腳抓起來——
  // 蜜蜂、蝴蝶、甲蟲從四面八方飛過來，圍著燈轉；飛龍嚇一跳，提著燈快飛：在半空繞了一圈又一圈，小蟲排成一串緊緊跟在燈後面；
  // 他飛到大熊面前，把燈塞到熊的手上就跑——小蟲全部圍到大熊身上，熊嚇一跳，飛龍在旁邊笑，熊也笑出來。
  'gift:燈': (() => {
    const b = new Bag()
    base(b)
    const K = r2(19 / BIG)
    const V0 = 0.041
    const V1 = 0.959
    const H = hOf(K, V0, V1)
    const L0: Vec = { x: 64, y: 46 }
    /** 燈的中心在 c 時 actor 的位置 */
    const lampAt = (c: Vec): Vec => placeC(c, K, V0, V1)
    /** 飛龍（carry）在 p 時燈的中心 */
    const under = (p: Vec): Vec => ({ x: p.x, y: r1(p.y + FEET - 1 + H / 2) })
    /** 燈的中心在 c 時飛龍的位置 */
    const over = (c: Vec): Vec => ({ x: c.x, y: r1(c.y - H / 2 - FEET + 1) })
    // 亮相：好大一盞燈，在中間亮起來
    b.m(at0(0, 'gift', lampAt(L0)), mv(0.1, 'gift', 'pop', { dur: 0.25 }), sized(0.1, 'gift', K), mv(0.1, 'gift', 'tint', { filter: GLOW }))
    b.m(mv(0.4, 'gift', 'scaleTo', { amount: 1.15, dur: 0.15 }), mv(0.55, 'gift', 'scaleTo', { amount: r2(1 / 1.15), dur: 0.15 }))
    b.f({ at: 0.12, kind: 'burst', x: L0.x, y: L0.y, emoji: '✨', n: 8, dur: 0.5, scale: 1.2 })
    b.s(0.1, 'boing')
    b.m(mv(0.15, 'bear', 'hop', { amount: 3, dur: 0.3 }))
    // 飛龍用腳抓起來；鏡頭退到全景，上面才有地方
    b.c(frame(0.5, 0.5, FZ))
    const G = 0.75
    b.m(ds(r2(G - 0.25), 'carry'), to(r2(G - 0.25), 'fd', 0.25, over(L0), { ease: 'out' }))
    b.s(G, 'tap')
    const lift = (at: number, dur: number, p: Vec, more: Partial<Move> = {}) => b.m(to(at, 'fd', dur, p, more), to(at, 'gift', dur, lampAt(under(p)), more))
    // 小蟲從四面八方飛過來，圍著燈
    const ring = (c: Vec, i: number, r = 12, phase = 0): Vec => {
      const a = phase + (i / BUGS.length) * Math.PI * 2
      return { x: r1(c.x + r * Math.cos(a)), y: r1(c.y + r * 0.75 * Math.sin(a)) }
    }
    const BK = 0.32
    const bugY = (c: Vec): Vec => ({ x: c.x, y: grainY(c.y, BK) })
    const FROM: Vec[] = [{ x: -10, y: 14 }, { x: 170, y: 12 }, { x: -10, y: 66 }, { x: 170, y: 52 }, { x: 40, y: 4 }, { x: 120, y: 4 }]
    const IN = 0.95
    BUGS.forEach((k, i) => {
      const t = r2(IN + i * 0.06)
      b.m(at0(r2(t - 0.02), k.id, bugY(FROM[i])), mv(t, k.id, 'pop', { dur: 0.1 }), sized(t, k.id, BK))
      b.m(to(r2(t + 0.01), k.id, 0.45, bugY(ring(L0, i)), { ease: 'out', arc: 4 }))
      if (FROM[i].x > 80) b.m(mv(t, k.id, 'flip'))
    })
    b.s(IN, 'bubble')
    b.m(bs(r2(IN + 0.2), 'shock'), mv(r2(IN + 0.2), 'bear', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(IN + 0.3), kind: 'sweat', actor: 'fd', dur: 0.5 })
    b.m(mv(r2(IN + 0.35), 'fd', 'shake', { amount: 1.5, dur: 0.3 }), mv(r2(IN + 0.35), 'gift', 'shake', { amount: 1.5, dur: 0.3 }))
    // 快飛！繞一圈又一圈，小蟲排成一串跟在燈後面
    const RUN = 1.7
    const DT = 0.14
    const O: Vec = { x: 52, y: 56 }
    const path: Vec[] = Array.from({ length: 15 }, (_, i) => {
      const a = Math.PI + (i / 7) * Math.PI * 2
      return { x: r1(O.x + 24 * Math.cos(a)), y: r1(O.y + 7 * Math.sin(a)) }
    })
    let facing = 1
    path.forEach((c, i) => {
      const t = r2(RUN + i * DT)
      const prev = i ? path[i - 1] : L0
      const dir = c.x > prev.x ? 1 : -1
      if (dir !== facing) { b.m(dflip(t)); facing = dir }
      lift(t, DT, over(c), { ease: 'linear' })
      BUGS.forEach((k, j) => {
        const lag = r2(t + 0.1 * (j + 1))
        const q = { x: r1(c.x - dir * 3), y: r1(c.y + (j % 2 ? 4 : -4)) }
        b.m(to(lag, k.id, DT, bugY(q), { ease: 'linear' }))
        if (i > 0 && (path[i - 1].x > (i > 1 ? path[i - 2].x : L0.x)) !== (c.x > path[i - 1].x)) b.m(mv(lag, k.id, 'flip'))
      })
    })
    b.s(RUN, 'whoosh')
    b.s(r2(RUN + 7 * DT), 'whoosh')
    b.m(bs(r2(RUN + 0.4), 'laugh'), mv(r2(RUN + 0.5), 'bear', 'hop', { amount: 2, dur: 0.25 }), mv(r2(RUN + 1.0), 'bear', 'tilt', { amount: 10, dur: 0.4 }))
    // 把燈塞到熊的手上就跑
    const GIVE = r2(RUN + path.length * DT)
    const PALM_C: Vec = { x: PALM.x, y: r1(PALM.y - H / 2 + 1) }
    if (facing !== 1) { b.m(dflip(GIVE)); facing = 1 }
    b.m(bs(GIVE, 'give'))
    lift(GIVE, 0.3, over(PALM_C), { ease: 'inOut' })
    const LET = r2(GIVE + 0.3)
    b.c(frame(LET, 0.5, FW))
    b.s(LET, 'tap')
    BUGS.forEach((k, j) => b.m(to(r2(LET + 0.05 + j * 0.04), k.id, 0.35, bugY(ring({ x: BX - 2, y: 36 }, j, 16)), { ease: 'out' })))
    const BACK = r2(LET + 0.1)
    b.m(ds(BACK, 'fly'), dflip(BACK), to(BACK, 'fd', 0.35, { x: 34, y: 46 }, { ease: 'out' }))
    b.s(BACK, 'whoosh')
    const SHOCK = r2(LET + 0.35)
    b.m(bs(SHOCK, 'shock'), mv(SHOCK, 'bear', 'hop', { amount: 4, dur: 0.25 }), mv(SHOCK, 'gift', 'hop', { amount: 4, dur: 0.25 }))
    b.f({ at: SHOCK, kind: 'pop', actor: 'bear', emoji: '❗', dur: 0.4 })
    b.s(SHOCK, 'boing')
    // 小蟲圍著熊轉；飛龍在旁邊笑，熊也笑出來
    for (let n = 1; n <= 4; n++) {
      const t = r2(SHOCK + n * 0.25)
      BUGS.forEach((k, j) => b.m(to(t, k.id, 0.25, bugY(ring({ x: BX - 2, y: 36 }, j, 16, n * 0.9)), { ease: 'linear' })))
    }
    b.m(ds(r2(BACK + 0.4), 'laugh'), dflip(r2(BACK + 0.4)), mv(r2(BACK + 0.45), 'fd', 'hop', { amount: 3, dur: 0.25 }), mv(r2(BACK + 0.8), 'fd', 'hop', { amount: 3, dur: 0.25 }))
    const LOL = r2(SHOCK + 0.5)
    b.m(bs(LOL, 'laugh'), mv(LOL, 'bear', 'hop', { amount: 3, dur: 0.25 }), to(LOL, 'gift', 0.2, lampAt({ x: r1(BX - 12), y: r1(BY + 8) })), mv(r2(LOL + 0.3), 'bear', 'tilt', { amount: 10, dur: 0.4 }), mv(r2(LOL + 0.3), 'gift', 'tilt', { amount: 10, dur: 0.4 }))
    b.s(LOL, 'cheer')
    const END = r2(Math.max(SHOCK + 1.15, 0.3 + 3.87 + 0.55))
    b.say(0.3, '是燈！好多蟲飛過來了，飛龍快飛！')
    return scene({ duration: END, bg: BG, actors: atW2({ gift: { emoji: 'prop:lantern', ...lampAt(L0) } }), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),
}

export default scenes
