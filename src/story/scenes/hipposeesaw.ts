import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 河馬玩木板：河馬（hero:hippo）的第三本。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 舞台：公園的草地，正中間一塊會上上下下的木板（props-54 log 拉長壓扁）架在一顆石頭（props-3 rock）上。
// 木板以石頭頂上那一點（PX, PY）為支點轉：左邊貼地是 LOW（−TILT 度），右邊貼地是 HIGH（+TILT 度，左邊翹起來）。
// 河馬坐左邊、大象坐右邊（朝左），兩個都坐在離支點 SEAT 的地方。河馬的圖朝左，坐在左邊要朝右（flip），
// 只有 sit-look（臉朝左、眼睛往右上看）不翻：這樣看得出他在看右邊翹起來的那一頭（Bag.h 會自己翻）。
//
// 站位（接戲靠這幾個數字）：
// W1（等「＿坐那一頭」）：木板 LOW（左邊貼地、右邊翹在半空），河馬 sit-look 坐在左邊的低處，看著空空的那一頭。
//   蝶、蟲演完都回到這裡（蝴蝶飛走、小蟲爬走）。象演完是 UP：木板 HIGH，河馬 ride 在左邊的高處、大象 elephant-laugh 坐在右邊的低處。
// play 結尾＝fly 開頭（DOWN）：木板 LOW，大象在右邊的高處、河馬在左邊的低處。
// W2（等「河馬飛到＿上了」）：木板 HIGH，大象 elephant-laugh 坐在右邊的低處，河馬飛出畫面（hidden）。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 大晴天的公園：藍天、綠草地（桃粉色的河馬、灰色的大象襯在亮的天和草上都看得清楚） */
const BG = { top: '#62AEEA', bottom: '#D4EEFB', floor: '#8CC860', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const rad = (deg: number) => (deg * Math.PI) / 180

// —— 木板與石頭
/** 支點：石頭頂上（木板的底邊中點） */
const PX = 100
const PY = 63.5
/** 木板斜的角度（一邊貼地） */
const TILT = 18
const LOW = -TILT
const HIGH = TILT
/** 木板（props-54 log，內容 v 0.488～0.959）：宣告 size 34，第 0 秒縮 PK、拉寬 PW：長約 86、厚約 6 */
const BIG = 34
const PK = 1.02
const PW = 2.7
/** 木板的面在底邊上面多高 */
const TOP = r2((0.92 - 0.488) * BIG * (PK / PW))
/** 石頭（props-3 rock）：宣告 size 34，縮 RK；腳底在地上 77，頂在 y 62.7 */
const RK = 0.6
/** 坐的地方離支點多遠 */
const SEAT = 30
/** 坐上去陷進木板一點，看起來才是坐在上面 */
const SINK = 1

/** 木板的面上、離支點 d（左負右正）那一點；木板斜 a 度 */
const onBoard = (d: number, a: number): Vec => ({
  x: r1(PX + d * Math.cos(rad(a)) + TOP * Math.sin(rad(a))),
  y: r1(PY + d * Math.sin(rad(a)) - TOP * Math.cos(rad(a))),
})

// —— 河馬：size 40（站姿高約 36）；H 表的坐姿一樣高
const S = 40
const H = (pose: string) => `hero:hippo/${pose}`
const G = r1(77 - 0.42 * S)
/** 河馬的屁股（圖的底 v 0.96）落在 p */
const hipOn = (p: Vec, dx = 0): Vec => ({ x: r1(p.x + dx), y: r1(p.y + SINK - 0.46 * S) })
/** 河馬坐在木板上（木板斜 a 度） */
const hippoSeat = (a: number) => hipOn(onBoard(-SEAT, a))
/** 河馬的頭頂（坐姿、站姿的頭頂都在圖的 v 0.06 上下） */
const headOf = (p: Vec): Vec => ({ x: p.x, y: r1(p.y + (0.07 - 0.5) * S) })
/** 不翻的姿勢：sit-look 臉朝左、眼睛往右上看 */
const NOFLIP = new Set(['sit-look'])

// —— 大象（props-13 elephant／elephant-laugh；props-52 elephant-dance 同 size 要縮 0.93）
const E = 42
const EK: Record<string, number> = { 'elephant-dance': 0.93 }
/** 大象的圖的底（v 0.96）落在 p：actor 的 y */
const eleOn = (pose: string, p: Vec, dx = 0): Vec => ({ x: r1(p.x + dx), y: r1(p.y + SINK - 0.42 * E - 0.04 * E * (EK[pose] ?? 1)) })
/** 大象坐在木板上（木板斜 a 度） */
const eleSeat = (a: number, pose = 'elephant-laugh') => eleOn(pose, onBoard(SEAT, a))
const EG = r1(77 - 0.42 * E)

// —— 小東西：一律宣告成 size 34（引擎不會自動放大），每一段第 0 秒再 scaleTo 縮成要的大小
/** 蝴蝶（props-6 butterfly 正面飛；停著是 props-45 butterfly-side，同 size 比較大：乘 0.7） */
const BF_K = 0.6
/** 小蟲（props-6 caterpillar 趴著；props-45 caterpillar-wave 站起來揮手） */
const CT_K = 0.6
const FACTOR: Record<string, number> = { 'butterfly': 1, 'butterfly-side': 0.7, 'butterfly-nap': 0.7, 'caterpillar': 1, 'caterpillar-wave': 0.85, 'caterpillar-yawn': 1 }
const KOF: Record<string, number> = { bf: BF_K, cat: CT_K }
const POSE0: Record<string, string> = { bf: 'butterfly', cat: 'caterpillar-wave', ele: 'elephant' }
/** 小東西換了圖、縮成 k 以後：圖的底（v 0.96）落在 bottom，actor 的 y */
const smallOn = (id: string, pose: string, x: number, bottom: number): Vec => {
  const k = KOF[id] * (FACTOR[pose] ?? 1)
  return { x: r1(x), y: r1(bottom - 0.04 * BIG * k - 0.42 * BIG) }
}

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  /** 角色現在用的是哪一張圖（換到不同比例的那張要同一刻 scaleTo 補回來） */
  pose: Record<string, string>
  /** 木板現在斜幾度 */
  ang: number
  /** 河馬現在有沒有翻面 */
  flipped: boolean
  constructor(ang: number, hpPose: string, pose: Record<string, string> = {}) {
    this.ang = ang
    this.flipped = !NOFLIP.has(hpPose)
    this.pose = { ...POSE0, ...pose }
  }
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx.map((f) => ({ ...f, at: r2(f.at) }))); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Sfx) { this.cues.push({ at: r2(at), sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  /** 河馬換姿勢：坐在左邊要朝右，sit-look 不翻（flip 給了就照給的） */
  h(at: number, pose: string, flip = !NOFLIP.has(pose)) {
    this.m(mv(at, 'hp', 'swap', { emoji: H(pose) }))
    if (flip !== this.flipped) this.m(mv(at, 'hp', 'flip'))
    this.flipped = flip
    return this
  }
  /** 小東西換圖：不同張的比例不一樣，同一刻補一個 scaleTo */
  ps(at: number, id: string, pose: string) {
    const from = this.pose[id]
    this.m(mv(at, id, 'swap', { emoji: `prop:${pose}` }))
    const tab = id === 'ele' ? EK : FACTOR
    const k = (tab[pose] ?? 1) / (tab[from] ?? 1)
    if (Math.abs(k - 1) > 0.005) this.m(mv(at, id, 'scaleTo', { amount: +k.toFixed(4), dur: 0 }))
    this.pose[id] = pose
    return this
  }
  /** 木板斜到 a 度 */
  tilt(at: number, dur: number, a: number, ease: Move['ease'] = 'inOut') {
    this.m(mv(at, 'board', 'rotateTo', { amount: r2(a - this.ang), dur, ease }))
    this.ang = a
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

/** 木板一斜，兩邊坐的人跟著上下（跟木板同一個時間、同一個緩動） */
const seesaw = (b: Bag, at: number, dur: number, a: number, ease: Move['ease'] = 'inOut', riders: { hp?: boolean; ele?: boolean } = { hp: true, ele: true }) => {
  b.tilt(at, dur, a, ease)
  if (riders.hp) b.m(to(at, 'hp', dur, hippoSeat(a), { ease }))
  if (riders.ele) b.m(to(at, 'ele', dur, eleSeat(a, b.pose.ele), { ease }))
  return b
}

/** 小東西出場：瞬間移到 p、啵一聲出來（重新出場的大小從頭算，同一刻再縮回要的大小） */
const appear = (b: Bag, at: number, id: string, p: Vec, dur = 0.05) => {
  b.m(at0(r2(at - 0.02), id, p), mv(at, id, 'pop', { dur }), mv(at, id, 'scaleTo', { amount: r2(KOF[id] * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  return b
}

/** 每一段的第 0 秒：木板拉長、斜到 a 度，石頭、小東西縮成要的大小 */
const base = (b: Bag) => {
  b.m(mv(0, 'board', 'scaleTo', { amount: PK, dur: 0 }), mv(0, 'board', 'stretchTo', { amount: PW, dur: 0 }), mv(0, 'board', 'rotateTo', { amount: b.ang, dur: 0 }))
  b.m(mv(0, 'rock', 'scaleTo', { amount: RK, dur: 0 }))
  for (const id of ['bf', 'cat']) b.m(mv(0, id, 'scaleTo', { amount: r2(KOF[id] * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  if (EK[b.pose.ele]) b.m(mv(0, 'ele', 'scaleTo', { amount: EK[b.pose.ele], dur: 0 }))
  return b
}

/** 重重一坐：地上冒灰、鏡頭震、碰一聲 */
const thud = (b: Bag, at: number, p: Vec, k = 1) => {
  b.f({ at, kind: 'puff', x: p.x, y: p.y, dur: 0.5, scale: k })
  b.f({ at, kind: 'burst', x: p.x, y: p.y - 2, emoji: '💨', n: 4, scale: 0.7 * k, dur: 0.4 })
  b.c({ at, dur: 0.3, do: 'shake', amount: 0.9 * k })
  b.s(at, 'bonk')
  if (k > 1) b.s(r2(at + 0.03), 'rumble')
  return b
}
/** 木板左右兩頭貼地的地方 */
const END_L: Vec = { x: PX - 41, y: 75 }
const END_R: Vec = { x: PX + 41, y: 75 }

// —— 鏡頭：zoom 的 to 是不動的定點（畫面 = 定點 + 倍率 ×（舞台 − 定點））
type Frame = { z: number; to: Vec }
/**
 * z 倍、畫面左上角在 (left, top) 的鏡頭。
 * 引擎把定點夾在 x −20＋80/z～180−80/z、y −20＋45/z～90−45/z 裡，超出去的照引擎會夾成的樣子先夾好，寫在這裡的就是實際看到的。
 */
const view = (z: number, left: number, top: number): Frame => {
  const k = 1 - 1 / z
  const l = Math.min(Math.max(left, (-20 + 80 / z) * k), (180 - 80 / z) * k)
  const t = Math.min(Math.max(top, (-20 + 45 / z) * k), (90 - 45 / z) * k)
  return { z, to: { x: r1(l / k), y: r1(t / k) } }
}
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: f.to })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 以 (cx, cy) 為中心的 z 倍鏡頭（一樣先照引擎夾好） */
const viewC = (z: number, cx: number, cy: number) => view(z, cx - 80 / z, cy - 45 / z)
/** 河馬走過來、壓木板（x 12～143、y 14～88） */
const FA = view(1.22, 12, 14)
/** 整塊木板＋兩邊坐的人（x 19～152、y 4～79） */
const FS = view(1.2, 19, 4)
/** 跟 FS 一樣，往下一點（大象、蝴蝶、小蟲從右邊進來） */
const FR = view(1.2, 19, 8)
/** 推近：河馬和他坐的那一頭（坐下去碰！） */
const FH = view(1.6, 22, 23)
/** 推近：河馬用力壓＋翹在半空的那一頭（x 39～149、y 18～80） */
const FP = view(1.45, 39, 18)
/** 推近：翹在半空的那一頭（蝴蝶、小蟲在上面；河馬不在畫面裡，切過去不要推，推的途中會切到河馬） */
const FE = view(2.6, 91.5, 20)
/** 全景：左邊的雲／山／車＋木板＋大象（W2） */
const FW = view(1.02, 1.5, 0)
/** 推近：左邊的雲／山／車和坐在上面的河馬（x 11～111，大象剛好在畫面外；top 是畫面上緣） */
const FL = (top: number) => view(1.6, 11.25, top)

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序：山、石頭、坐的人在木板後面——木板的前緣蓋住屁股，才像坐在上面） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    // 背景的太陽不要畫（被拋上天的河馬會疊上去）：有 prop:sun-* 的角色，播放器就不畫背景的太陽
    { id: 'sun', emoji: 'prop:sun-happy', x: 20, y: -30, size: 18, float: true, hidden: true },
    { id: 'mtB', emoji: 'prop:mountain', x: MT.x, y: MT.y, size: MS, hidden: true, half: 'bottom', cut: MT_CUT },
    { id: 'cloud', emoji: 'prop:cloud-happy', x: -30, y: CLOUD.y, size: CS, hidden: true, float: true },
    { id: 'car', emoji: 'prop:car-blue', x: -40, y: CAR_Y, size: CAR_S, hidden: true, flip: true },
    { id: 'rock', emoji: 'prop:rock', x: PX, y: r1(77 - 0.42 * BIG), size: BIG },
    { id: 'ele', emoji: 'prop:elephant', x: 190, y: EG, size: E, hidden: true },
    // 山尖：被坐掉以後飛到大象的頭上，要畫在大象前面
    { id: 'mtT', emoji: 'prop:mountain', x: MT.x, y: MT.y, size: MS, hidden: true, half: 'top', cut: MT_CUT, float: true },
    { id: 'hp', emoji: H('sit-look'), ...hippoSeat(LOW), size: S },
    { id: 'board', emoji: 'prop:log', x: PX, y: r1(PY - 0.42 * BIG), size: BIG, float: true },
    { id: 'bf', emoji: 'prop:butterfly', x: 190, y: 10, size: BIG, float: true, hidden: true },
    { id: 'cat', emoji: 'prop:caterpillar-wave', x: 190, y: 70, size: BIG, float: true, hidden: true, flip: true },
    // 天上的雲（只在 fly 出來：河馬被拋上天時從他身邊往下掉，看起來他一直往上飛；畫在河馬前面）
    { id: 'sk1', emoji: 'prop:cloud-happy', x: 58, y: -20, size: 34, float: true, hidden: true },
    { id: 'sk2', emoji: 'prop:cloud-happy', x: 92, y: -20, size: 34, float: true, hidden: true },
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** W1：河馬坐在左邊的低處，看著空空的那一頭 */
const W1 = (o: Over = {}) => CAST(o)
/** UP：河馬在左邊的高處、大象坐在右邊的低處（象的結尾＝play 的開頭） */
const UP = (o: Over = {}) => CAST({ hp: { emoji: H('ride'), ...hippoSeat(HIGH), flip: true }, ele: { emoji: 'prop:elephant-laugh', ...eleSeat(HIGH), hidden: false }, ...o })
/** DOWN：大象在右邊的高處、河馬在左邊的低處（play 的結尾＝fly 的開頭） */
const DOWN = (o: Over = {}) => CAST({ hp: { emoji: H('ride'), ...hippoSeat(LOW), flip: true }, ele: { emoji: 'prop:elephant-laugh', ...eleSeat(LOW), hidden: false }, ...o })
/** W2：河馬飛走了，大象坐在右邊的低處 */
const W2 = (o: Over = {}) => UP({ hp: { emoji: H('drop'), x: 40, y: -40, hidden: true, flip: true }, ...o })

// —— 第二題的三樣東西（宣告在 CAST 前面用到的常數）
/** 雲（props-15 cloud-happy／cloud-puff，內容 v 0.31～0.96）：低低地飄在木板左邊 */
const CS = 38
const CLOUD: Vec = { x: 39, y: 46 }
/** 雲的頂（坐上去陷 4） */
const cloudTop = (c: Vec) => r1(c.y + (0.33 - 0.5) * CS + 4)
/** 雲落到地上 */
const CLOUD_G = r1(77 - 0.459 * CS)
/** 山（props-41 mountain，內容 v 0.154～0.961）：左邊，山尖（v 0.4 以上，有雪）是另一個角色，被坐掉會飛走 */
const MS = 48
const MT: Vec = { x: 40, y: r1(77 - 0.42 * MS) }
const MT_CUT = 0.4
/** 山尖被坐掉以後，平平的山頂 */
const MT_FLAT = r1(MT.y + (MT_CUT - 0.5) * MS)
/** 原本的山頂 */
const MT_PEAK = r1(MT.y + (0.154 - 0.5) * MS)
/** 小藍車（props-37 car-blue，車頂平平的在 v 0.332）：朝右停在木板左邊 */
const CAR_S = 38
const CAR_X = 40
const CAR_Y = r1(77 - 0.42 * CAR_S)
const CAR_ROOF = r1(CAR_Y + (0.36 - 0.5) * CAR_S)

const scenes: Scenes = {
  // 河馬想玩木板，上上下下！——河馬走進公園，看到石頭上架著一塊長木板，眼睛一亮；伸手把翹起來的那一頭往下一壓，
  // 木板咚一聲換邊，一放手又咚一聲彈回來——上上下下！他笑著再壓一次、拍手，比個讚：我要玩！
  want: (() => {
    const b = base(new Bag(HIGH, 'walk'))
    const STAND = 47
    b.m(to(0.05, 'hp', 1.0, { x: STAND, y: G }, { ease: 'out' }))
    // 看到木板
    b.h(1.1, 'surprised').m(mv(1.1, 'hp', 'hop', { amount: 3, dur: 0.22 }))
    b.f({ at: 1.15, kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.5 })
    b.s(1.1, 'blip')
    // 伸手一壓：木板換邊（左邊貼地、右邊翹起來）
    const PRESS = 1.55
    b.h(PRESS, 'reach').m(mv(PRESS, 'hp', 'hop', { amount: 3, dur: 0.2 }))
    b.m(mv(r2(PRESS + 0.2), 'hp', 'squash', { amount: 0.18, dur: 0.2 }))
    b.tilt(r2(PRESS + 0.15), 0.18, LOW, 'in')
    thud(b, r2(PRESS + 0.33), END_L, 0.7)
    // 一放手，彈回來
    const BACK = 2.15
    b.h(BACK, 'happy').m(mv(BACK, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.tilt(BACK, 0.22, HIGH, 'in')
    thud(b, r2(BACK + 0.22), END_R, 0.7)
    // 再壓一次、再放手：上上下下
    const P2 = 2.7
    b.h(P2, 'reach').m(mv(P2, 'hp', 'squash', { amount: 0.18, dur: 0.2 }))
    b.tilt(P2, 0.18, LOW, 'in')
    thud(b, r2(P2 + 0.18), END_L, 0.7)
    const B2 = 3.1
    b.h(B2, 'laugh').m(mv(B2, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.tilt(B2, 0.22, HIGH, 'in')
    thud(b, r2(B2 + 0.22), END_R, 0.7)
    b.f({ at: 3.35, kind: 'burst', x: PX, y: 44, emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    // 拍手跳一跳，比個讚：我要玩！
    b.h(3.75, 'happy').m(mv(3.75, 'hp', 'hop', { amount: 4, dur: 0.3 }))
    b.f({ at: 3.8, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    b.s(3.75, 'boing')
    b.h(4.35, 'show').m(mv(4.35, 'hp', 'squash', { amount: 0.12, dur: 0.2 }))
    b.s(4.35, 'blip')
    b.say(0.45, '河馬想玩木板，上上下下！')
    return scene({
      duration: 5.0, bg: BG,
      actors: W1({ hp: { emoji: H('walk'), x: -14, y: G, flip: true } }),
      ...b.out(), camera: [start(FA), ...b.out().camera],
    })
  })(),

  // 河馬一坐，那一頭下不來了！——他跳上翹起來的那一頭，屁股一碰到：碰！木板這頭撞到地上、那一頭翹到半空；
  // 他開心地坐好、用力往下蹬兩下，那一頭還是翹在上面不下來；抬頭看看那一頭——空空的，沒人；無聊地畫圈圈，又抬頭看（W1）
  sit: (() => {
    const b = base(new Bag(HIGH, 'show'))
    // 蹲低、跳上去，屁股朝下
    b.h(0.1, 'happy').m(mv(0.1, 'hp', 'squash', { amount: 0.2, dur: 0.18 }))
    const JUMP = 0.3
    const ON = 0.8
    b.h(r2(JUMP + 0.12), 'drop').m(to(JUMP, 'hp', r2(ON - JUMP), hippoSeat(HIGH), { arc: 16, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 屁股一碰到：碰！這頭撞到地上
    const BOOM = r2(ON + 0.12)
    b.h(ON, 'sit')
    seesaw(b, ON, r2(BOOM - ON), LOW, 'in', { hp: true })
    thud(b, BOOM, END_L, 1.4)
    b.m(mv(BOOM, 'hp', 'squash', { amount: 0.2, dur: 0.22 }))
    // 那一頭翹到半空，抖一抖
    b.m(mv(r2(BOOM + 0.02), 'board', 'tilt', { amount: -2, dur: 0.3 }))
    b.f({ at: r2(BOOM + 0.05), kind: 'burst', ...onBoard(43, LOW), emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    // 開心地坐好
    b.h(1.45, 'ride').m(mv(1.45, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.s(1.45, 'blip')
    // 用力往下蹬兩下：那一頭還是不下來
    // 他一跳起來，木板這頭跟著抬一點、那一頭沉一點；一坐回去又咚一聲翹回去
    for (const [t, a, d] of [[2.0, 5, 4], [2.5, 8, 7]] as const) {
      b.h(t, 'sit-bounce').m(mv(t, 'hp', 'hop', { amount: a, dur: 0.28 }))
      b.tilt(t, 0.14, LOW + d, 'out').tilt(r2(t + 0.14), 0.14, LOW, 'in')
      b.m(mv(r2(t + 0.28), 'hp', 'squash', { amount: 0.16, dur: 0.18 }))
      b.f({ at: r2(t + 0.28), kind: 'puff', ...END_L, dur: 0.4 })
      b.s(r2(t + 0.28), 'bonk')
    }
    // 抬頭看那一頭：空空的
    b.h(3.05, 'sit-look').m(mv(3.05, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.f({ at: 3.15, kind: 'pop', actor: 'hp', emoji: '❓', dur: 0.6 })
    // 無聊地畫圈圈，又抬頭看
    b.h(3.8, 'sit-sulk').m(mv(3.8, 'hp', 'tilt', { amount: -5, dur: 0.5 }))
    b.m(mv(4.3, 'hp', 'tilt', { amount: 5, dur: 0.4 }))
    b.h(4.75, 'sit-look').m(mv(4.75, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    // 碰！推近他；用力蹬的時候鏡頭帶到翹在半空的那一頭
    b.c(frame(BOOM, 0.25, FH), frame(1.75, 0.4, FP))
    b.say(0.85, '河馬一坐，那一頭下不來了！')
    return scene({
      duration: 5.35, bg: BG,
      actors: W1({ hp: { emoji: H('show'), x: 47, y: G, flip: true } }),
      ...b.out(), camera: [start(FA), frame(0.2, 0.4, view(1.25, 14, 0)), ...b.out().camera],
    })
  })(),

  // 是象！大象一坐，河馬飛起來了！——大象從右邊一跳，輕輕落在翹在半空的那一頭（木板竟然沒動）；河馬開心地舉手；
  // 大象彈起來、一屁股坐下：碰！那一頭撞到地上，河馬被彈上半空，落回木板的高處；兩個一樣大，一上一下玩起來（UP）
  'who:象': (() => {
    const b = base(new Bag(LOW, 'sit-look'))
    // 大象從右邊跳進來，輕輕落在翹在半空的那一頭——木板竟然沒動（還沒坐下去）
    const IN = 0.65
    b.ps(0, 'ele', 'elephant-dance')
    b.m(at0(0.02, 'ele', { x: 182, y: 30 }), mv(0.04, 'ele', 'pop', { dur: 0.01 }), mv(0.05, 'ele', 'scaleTo', { amount: EK['elephant-dance'], dur: 0 }))
    b.m(to(0.05, 'ele', r2(IN - 0.05), eleSeat(LOW, 'elephant-dance'), { arc: 10, ease: 'out' }))
    b.s(0.05, 'whoosh')
    b.ps(IN, 'ele', 'elephant-laugh')
    b.m(at0(IN, 'ele', eleSeat(LOW)), mv(IN, 'ele', 'squash', { amount: 0.12, dur: 0.18 }))
    b.s(IN, 'tap')
    // 河馬看到了，開心地舉手
    b.h(0.75, 'ride-up').m(mv(0.75, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 0.8, kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.45 })
    b.s(0.75, 'blip')
    // 大象彈起來，用力一坐
    const JUMP = 1.0
    const ON = 1.3
    b.m(mv(JUMP, 'ele', 'hop', { amount: 5, dur: r2(ON - JUMP) }))
    b.s(JUMP, 'boing')
    // 碰！那一頭撞到地上，河馬被彈上半空
    const BOOM = r2(ON + 0.14)
    seesaw(b, ON, r2(BOOM - ON), HIGH, 'in', { ele: true })
    thud(b, BOOM, END_R, 1.3)
    b.m(mv(BOOM, 'ele', 'squash', { amount: 0.2, dur: 0.22 }))
    const TOPY = r1(hippoSeat(HIGH).y - 7)
    b.h(r2(ON + 0.04), 'fly').m(to(r2(ON + 0.04), 'hp', 0.45, { x: hippoSeat(HIGH).x - 2, y: TOPY }, { ease: 'out' }))
    b.m(mv(r2(ON + 0.04), 'hp', 'spin', { times: 1, dur: 0.75, pivot: 'center' }))
    b.s(r2(ON + 0.04), 'boing')
    const LAND = r2(ON + 0.85)
    b.m(to(r2(ON + 0.49), 'hp', r2(LAND - ON - 0.49), hippoSeat(HIGH), { ease: 'in' }))
    b.h(LAND, 'ride-up').m(mv(LAND, 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
    b.s(LAND, 'plop')
    // 一上一下玩起來
    let t = 2.75
    for (const a of [LOW, HIGH, LOW, HIGH]) {
      seesaw(b, t, 0.45, a)
      b.h(t, a === LOW ? 'ride' : 'ride-up')
      b.m(mv(r2(t + 0.45), a === LOW ? 'hp' : 'ele', 'squash', { amount: 0.12, dur: 0.18 }))
      b.f({ at: r2(t + 0.45), kind: 'puff', ...(a === LOW ? END_L : END_R), dur: 0.35, scale: 0.7 })
      b.s(r2(t + 0.45), 'tap')
      t = r2(t + 0.6)
    }
    b.f({ at: 3.2, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    b.f({ at: 4.0, kind: 'pop', actor: 'ele', emoji: '💕', dur: 0.6 })
    b.h(5.2, 'ride')
    b.c(frame(1.3, 0.3, view(1.25, 23, 0)), frame(2.5, 0.5, FS))
    b.say(0.35, '是象！大象一坐，河馬飛起來了！')
    return scene({ duration: 5.85, bg: BG, actors: W1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是蝶！蝶太小了，在上面睡了！——一隻小蝴蝶飛到右邊的空地亮相，輕輕停在翹起來的那一頭；河馬用力往下蹬，
  // 一次比一次用力，木板咚咚響，蝴蝶只被彈起來一點點、又停回去——鏡頭切到那一頭：她在上面睡著了（zzz）；切回河馬累得喘氣，
  // 朝牠大喊兩次，第二次蝴蝶才嚇醒、飛走；河馬垂頭畫圈圈，又抬頭看（W1）
  'who:蝶': (() => {
    const b = base(new Bag(LOW, 'sit-look'))
    /** 翅膀拍一拍：正面、側面換來換去 */
    const flap = (t0: number, t1: number, gap = 0.1) => {
      for (let t = t0, i = 0; t < t1; t = r2(t + gap), i++) b.ps(t, 'bf', i % 2 ? 'butterfly' : 'butterfly-side')
      b.ps(t1, 'bf', 'butterfly-side')
    }
    const SHOW: Vec = { x: 132, y: 24 }
    appear(b, 0.05, 'bf', { x: 156, y: 8 })
    b.m(to(0.05, 'bf', 0.5, SHOW, { ease: 'out' }), mv(0.6, 'bf', 'hop', { amount: 2, dur: 0.3 }))
    b.s(0.05, 'whoosh')
    // 河馬：有人來了！
    b.h(0.35, 'ride-up').m(mv(0.35, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.s(0.35, 'blip')
    // 輕輕停在翹起來的那一頭
    const perch = (a: number) => { const p = onBoard(39, a); return smallOn('bf', 'butterfly-side', p.x, p.y + 0.5) }
    b.m(to(0.7, 'bf', 0.35, perch(LOW), { arc: 4, ease: 'out' }))
    flap(0.05, 1.05)
    b.f({ at: 1.05, kind: 'burst', ...perch(LOW), emoji: '✨', n: 3, scale: 0.5, dur: 0.35 })
    b.s(1.05, 'tap')
    // 河馬用力往下蹬：一次比一次用力，蝴蝶只被彈起來一點點
    for (const [t, a, d, k] of [[1.15, 5, 4, 0.8], [1.8, 8, 8, 1.2]] as const) {
      const up = r2(a * 0.055)
      b.h(t, 'sit-bounce').m(mv(t, 'hp', 'hop', { amount: a, dur: up * 2 }))
      b.tilt(t, up, LOW + d, 'out').tilt(r2(t + up), up, LOW, 'in')
      b.m(to(t, 'bf', up, perch(LOW + d), { ease: 'out' }), to(r2(t + up), 'bf', up, perch(LOW), { ease: 'in' }))
      const hit = r2(t + up * 2)
      b.m(mv(hit, 'hp', 'squash', { amount: 0.18, dur: 0.2 }), mv(hit, 'bf', 'hop', { amount: 3 + d * 0.4, dur: 0.35 }))
      flap(hit, r2(hit + 0.35), 0.08)
      thud(b, hit, END_L, k)
    }
    // 還在上面睡著了：鏡頭推近到那一頭
    // （第二下 2.68 蹬下去，鏡頭在那之後切過去：蝴蝶只被彈一下，又停回去睡）
    const NAP = 2.75
    const BACK = 3.75
    b.ps(NAP, 'bf', 'butterfly-nap')
    b.m(mv(3.1, 'bf', 'tilt', { amount: -14, dur: 0.7 }))
    b.f({ at: 3.0, kind: 'zzz', actor: 'bf', dur: 2.0, scale: 1.1 })
    // 切回河馬：累得喘氣
    b.h(BACK, 'sit-tired').m(mv(BACK, 'hp', 'squash', { amount: -0.06, dur: 0.4 }))
    b.f({ at: r2(BACK + 0.05), kind: 'sweat', actor: 'hp', dur: 0.7 })
    // 朝牠大喊：第一次沒醒，第二次嚇醒、飛走
    b.h(4.1, 'sit-yell').m(mv(4.1, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    b.s(4.1, 'boing')
    b.h(4.45, 'sit-bounce').m(mv(4.45, 'hp', 'squash', { amount: 0.12, dur: 0.25 }))
    b.f({ at: 4.5, kind: 'pop', actor: 'hp', emoji: '💢', dur: 0.45 })
    const YELL = 4.75
    b.h(YELL, 'sit-yell').m(mv(YELL, 'hp', 'hop', { amount: 3.5, dur: 0.25 }), mv(YELL, 'hp', 'squash', { amount: -0.12, dur: 0.25 }))
    b.s(YELL, 'boing')
    b.f({ at: r2(YELL + 0.1), kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.45 })
    b.m(mv(r2(YELL + 0.1), 'bf', 'tilt', { amount: 14, dur: 0.1 }), mv(r2(YELL + 0.1), 'bf', 'hop', { amount: 5, dur: 0.25 }))
    b.m(to(r2(YELL + 0.35), 'bf', 0.6, { x: 176, y: -6 }, { ease: 'in' }))
    flap(r2(YELL + 0.1), r2(YELL + 0.95), 0.08)
    b.s(r2(YELL + 0.35), 'whoosh')
    // 垂頭畫圈圈，又抬頭看
    b.h(5.4, 'sit-sulk').m(mv(5.4, 'hp', 'tilt', { amount: -5, dur: 0.4 }))
    b.h(5.8, 'sit-look').m(mv(5.8, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.c(frame(1.1, 0.4, FP), frame(NAP, 0.01, FE), frame(BACK, 0.01, FP))
    b.say(0.3, '是蝶！蝶太小了，在上面睡了！')
    return scene({ duration: 6.2, bg: BG, actors: W1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是蟲！小蟲跳跳跳，沒有用！——一隻小毛毛蟲從草裡冒出來揮手；爬上木板，一路往上爬到翹起來的那一頭；
  // 站起來跳跳跳，木板一動也不動；累得打哈欠，再用力一跳——腳一滑，整隻順著木板溜下來，撞到河馬的肚子，
  // 彈到他的頭上；河馬笑出來，小蟲揮揮手，跳下來爬走（W1）
  'who:蟲': (() => {
    const b = base(new Bag(LOW, 'sit-look'))
    const GX = 118
    appear(b, 0.05, 'cat', smallOn('cat', 'caterpillar-wave', GX, 77.5), 0.25)
    b.m(mv(0.3, 'cat', 'tilt', { amount: 10, dur: 0.3 }), mv(0.6, 'cat', 'tilt', { amount: -10, dur: 0.3 }))
    b.f({ at: 0.1, kind: 'burst', x: GX, y: 74, emoji: '🌱', n: 4, scale: 0.6, dur: 0.4 })
    b.s(0.05, 'poof')
    b.h(0.4, 'ride-up').m(mv(0.4, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.s(0.4, 'blip')
    // 爬上木板、一路往上爬
    const on = (d: number, pose: string) => { const p = onBoard(d, LOW); return smallOn('cat', pose, p.x, p.y + 0.6) }
    b.ps(0.85, 'cat', 'caterpillar')
    b.m(to(0.85, 'cat', 0.25, on(10, 'caterpillar'), { arc: 6, ease: 'linear' }), mv(0.85, 'cat', 'rotateTo', { amount: LOW, dur: 0.2 }))
    b.s(0.85, 'boing')
    for (const [t, d] of [[1.12, 20], [1.3, 28], [1.48, 36]] as const) {
      b.m(to(t, 'cat', 0.16, on(d, 'caterpillar'), { arc: 1.5 }), mv(t, 'cat', 'squash', { amount: -0.15, dur: 0.16 }))
      b.s(t, 'tap')
    }
    b.f({ at: 1.3, kind: 'sweat', actor: 'cat', dur: 0.5 })
    // 站起來跳跳跳：木板一動也不動
    const TOPP = on(36, 'caterpillar-wave')
    b.ps(1.7, 'cat', 'caterpillar-wave')
    b.m(mv(1.7, 'cat', 'rotateTo', { amount: -LOW, dur: 0.1 }), at0(1.7, 'cat', TOPP))
    for (const [t, a] of [[1.8, 6], [2.15, 7], [2.5, 8]] as const) {
      b.m(mv(t, 'cat', 'hop', { amount: a, dur: 0.3 }), mv(r2(t + 0.3), 'cat', 'squash', { amount: 0.25, dur: 0.12 }))
      b.s(r2(t + 0.3), 'tap')
    }
    b.h(1.85, 'sit-look')
    // 沒有用：河馬聳聳肩，小蟲累得打哈欠
    b.h(2.9, 'sit-sulk').m(mv(2.9, 'hp', 'tilt', { amount: -6, dur: 0.4 }))
    b.ps(2.9, 'cat', 'caterpillar-yawn')
    b.m(at0(2.9, 'cat', on(36, 'caterpillar-yawn')))
    b.f({ at: 3.0, kind: 'sweat', actor: 'cat', dur: 0.5 })
    // 再用力一跳——腳一滑，順著木板溜下來
    const BIGJ = 3.35
    b.ps(BIGJ, 'cat', 'caterpillar-wave')
    b.m(at0(BIGJ, 'cat', TOPP), mv(BIGJ, 'cat', 'hop', { amount: 9, dur: 0.4 }))
    b.s(BIGJ, 'boing')
    const SLIP = r2(BIGJ + 0.4)
    b.ps(SLIP, 'cat', 'caterpillar')
    b.m(at0(SLIP, 'cat', on(36, 'caterpillar')), mv(SLIP, 'cat', 'rotateTo', { amount: LOW, dur: 0.08 }), mv(SLIP, 'cat', 'flip'))
    b.f({ at: SLIP, kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.4, scale: 0.8 })
    const BUMP = r2(SLIP + 0.45)
    b.m(to(r2(SLIP + 0.1), 'cat', r2(BUMP - SLIP - 0.1), on(-12, 'caterpillar'), { ease: 'in' }))
    b.s(r2(SLIP + 0.1), 'slide')
    // 撞到河馬的肚子，彈到他的頭上
    const HEAD = headOf(hippoSeat(LOW))
    const ONHEAD = smallOn('cat', 'caterpillar', HEAD.x + 2, HEAD.y + 2)
    const LAND = r2(BUMP + 0.35)
    b.m(to(BUMP, 'cat', r2(LAND - BUMP), ONHEAD, { arc: 10, ease: 'linear' }), mv(BUMP, 'cat', 'rotateTo', { amount: -LOW, dur: 0.3 }))
    b.h(BUMP, 'sit-look').m(mv(BUMP, 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: BUMP, kind: 'burst', x: hippoSeat(LOW).x + 8, y: hippoSeat(LOW).y + 4, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 })
    b.s(BUMP, 'bonk')
    b.m(mv(LAND, 'cat', 'squash', { amount: 0.25, dur: 0.15 }), mv(LAND, 'hp', 'squash', { amount: 0.08, dur: 0.15 }))
    b.s(LAND, 'plop')
    // 河馬笑出來，小蟲揮揮手
    b.h(4.95, 'ride').m(mv(4.95, 'hp', 'hop', { amount: 2, dur: 0.22 }), mv(4.95, 'cat', 'hop', { amount: 2, dur: 0.22 }))
    b.ps(4.95, 'cat', 'caterpillar-wave')
    b.m(at0(4.95, 'cat', smallOn('cat', 'caterpillar-wave', HEAD.x + 2, HEAD.y + 2)))
    b.s(4.95, 'hic')
    // 跳下來爬走
    const OFF = 5.2
    b.ps(OFF, 'cat', 'caterpillar')
    b.m(to(OFF, 'cat', 0.35, smallOn('cat', 'caterpillar', 50, 77.5), { arc: 8, ease: 'linear' }))
    b.m(to(r2(OFF + 0.4), 'cat', 0.45, smallOn('cat', 'caterpillar', -12, 77.5), { ease: 'in' }))
    b.m(mv(r2(OFF + 0.86), 'cat', 'vanish', { dur: 0.01 }))
    b.h(5.4, 'sit-look').m(mv(5.4, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    // 小蟲在那一頭跳的時候推近；滑下來就退回來看河馬
    b.c(frame(1.62, 0.01, FE), frame(r2(SLIP + 0.05), 0.01, FP))
    b.say(0.3, '是蟲！小蟲跳跳跳，沒有用！')
    return scene({ duration: 6.1, bg: BG, actors: W1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 河馬和大象玩，上上下下！——兩個一上一下，越玩越快：在上面的舉手歡呼、在下面的咚一聲；最後大象在上面、河馬在下面（DOWN）
  play: (() => {
    const b = base(new Bag(HIGH, 'ride', { ele: 'elephant-laugh' }))
    const swings: [number, number][] = [[0.2, 0.5], [0.85, 0.5], [1.5, 0.45], [2.1, 0.42], [2.65, 0.38], [3.15, 0.36], [3.6, 0.34]]
    swings.forEach(([t, d], i) => {
      const a = i % 2 ? HIGH : LOW
      seesaw(b, t, d, a)
      // 往上的那個舉手歡呼，往下的那個坐好
      b.h(t, a === HIGH ? 'ride-up' : 'ride')
      const hit = r2(t + d)
      b.m(mv(hit, a === LOW ? 'hp' : 'ele', 'squash', { amount: 0.14, dur: 0.18 }))
      b.m(mv(hit, a === LOW ? 'ele' : 'hp', 'hop', { amount: 2 + i * 0.4, dur: 0.22 }))
      b.f({ at: hit, kind: 'puff', ...(a === LOW ? END_L : END_R), dur: 0.35, scale: 0.7 })
      b.s(hit, 'tap')
    })
    b.f({ at: 1.0, kind: 'pop', actor: 'ele', emoji: '🎵', dur: 0.6 })
    b.f({ at: 1.7, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    b.f({ at: 2.4, kind: 'pop', actor: 'ele', emoji: '💕', dur: 0.6 })
    b.f({ at: 3.0, kind: 'burst', x: PX, y: 40, emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.s(3.0, 'cheer')
    // 停下來：兩個一起笑
    b.h(4.05, 'ride')
    for (let t = 4.1; t < 4.6; t = r2(t + 0.14)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.13 }), mv(r2(t + 0.05), 'ele', 'shake', { amount: 0.6, dur: 0.13 }))
    b.say(0.3, '河馬和大象玩，上上下下！')
    return scene({ duration: 4.7, bg: BG, actors: UP(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 大象用力一坐，河馬飛上天了！——在上面的大象站起來用力一跳，河馬抬頭看、冒汗；大象一屁股坐下去：碰！
  // 河馬整隻被拋上天：鏡頭推近跟著他，他大大的轉著圈往上衝，天上的雲一朵一朵從他身邊往下掉（穿過一朵），最後才越來越小，
  // 叮一聲不見了；鏡頭回到大象：嚇一跳，站起來叫他、冒汗，再坐回去笑到一跳一跳（W2）
  fly: (() => {
    const b = base(new Bag(LOW, 'ride', { ele: 'elephant-laugh' }))
    // 大象蹲低、用力一跳
    b.m(mv(0.15, 'ele', 'squash', { amount: 0.2, dur: 0.2 }))
    const UPJ = 0.35
    const TOPE = eleSeat(LOW, 'elephant-dance')
    b.ps(UPJ, 'ele', 'elephant-dance')
    b.m(at0(UPJ, 'ele', TOPE), to(UPJ, 'ele', 0.35, { x: TOPE.x, y: TOPE.y - 7 }, { ease: 'out' }))
    b.s(UPJ, 'whoosh')
    // 河馬抬頭看，冒汗
    b.h(0.45, 'sit-look').m(mv(0.45, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.f({ at: 0.55, kind: 'sweat', actor: 'hp', dur: 0.6 })
    // 一屁股坐下去：碰！
    const DOWNJ = 0.7
    const SEAT_T = 0.9
    b.m(to(DOWNJ, 'ele', r2(SEAT_T - DOWNJ), TOPE, { ease: 'in' }))
    b.ps(SEAT_T, 'ele', 'elephant-laugh')
    b.m(at0(SEAT_T, 'ele', eleSeat(LOW)))
    const BOOM = r2(SEAT_T + 0.1)
    seesaw(b, SEAT_T, r2(BOOM - SEAT_T), HIGH, 'in', { ele: true })
    thud(b, BOOM, END_R, 1.6)
    b.m(mv(BOOM, 'ele', 'squash', { amount: 0.25, dur: 0.25 }))
    // 河馬整隻被拋上天：鏡頭推近跟著他，他轉著圈、大大的往上衝；天上的雲一朵一朵從他身邊往下掉（他越飛越高），
    // 他穿過一朵雲，最後才越來越小，叮一聲不見了
    const OFF = r2(SEAT_T + 0.02)
    const UPP: Vec = { x: 60, y: 30 }
    const SKY: Vec = { x: 64, y: 8 }
    const GONE = 2.2
    b.h(OFF, 'fly').m(to(OFF, 'hp', r2(1.3 - OFF), UPP, { ease: 'out' }))
    b.m(mv(OFF, 'hp', 'spin', { times: 3, dur: r2(GONE - OFF), pivot: 'center' }))
    for (const t of [1.45, 1.75]) b.m(mv(t, 'hp', 'hop', { amount: 3, dur: 0.3 }))
    b.m(to(1.9, 'hp', r2(GONE - 1.9), SKY, { ease: 'in' }), mv(1.9, 'hp', 'scaleTo', { amount: 0.2, dur: r2(GONE - 1.9), ease: 'in' }))
    b.s(OFF, 'boing')
    // 天上的雲從畫面上面掉下來、經過他：第一朵他整隻穿過去（雲畫在他前面）
    for (const [id, x, t0, k] of [['sk1', 58, 1.15, 0.9], ['sk2', 92, 1.4, 0.65]] as const) {
      b.m(at0(r2(t0 - 0.03), id, { x, y: -14 }), mv(t0, id, 'pop', { dur: 0.01 }), mv(r2(t0 + 0.01), id, 'scaleTo', { amount: k, dur: 0 }))
      b.m(to(t0, id, 0.75, { x, y: 100 }, { ease: 'linear' }))
    }
    b.f({ at: 1.5, kind: 'burst', x: UPP.x, y: UPP.y, emoji: '💨', n: 6, scale: 0.9, dur: 0.4 })
    b.s(1.45, 'poof').s(1.65, 'whoosh')
    // 叮一聲不見了
    b.f({ at: GONE, kind: 'burst', x: SKY.x, y: SKY.y + 2, emoji: '✨', n: 1, scale: 1.5, dur: 0.5 })
    b.m(mv(r2(GONE + 0.02), 'hp', 'vanish', { dur: 0.1 }))
    b.s(GONE, 'blip')
    b.c(frame(BOOM, 0.3, view(1.7, 11, 4)))
    // 鏡頭回到大象：嚇一跳，站起來叫他，再坐回去笑到一跳一跳（天上的雲飄走）
    const DOWNC = 2.35
    b.c(frame(DOWNC, 0.2, viewC(1.5, 112, 52)))
    b.m(mv(2.45, 'ele', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 2.5, kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.4 })
    const CALL = 2.75
    const STANDE = eleSeat(HIGH, 'elephant-dance')
    b.ps(CALL, 'ele', 'elephant-dance')
    b.m(at0(CALL, 'ele', STANDE), mv(CALL, 'ele', 'hop', { amount: 3, dur: 0.22 }), mv(2.98, 'ele', 'hop', { amount: 3, dur: 0.22 }))
    b.s(CALL, 'boing')
    b.f({ at: 2.8, kind: 'sweat', actor: 'ele', dur: 0.5 })
    b.ps(3.25, 'ele', 'elephant-laugh')
    b.m(at0(3.25, 'ele', eleSeat(HIGH)), mv(3.25, 'ele', 'squash', { amount: 0.12, dur: 0.15 }))
    for (const t of [3.4, 3.62]) b.m(mv(t, 'ele', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 3.35, kind: 'pop', actor: 'ele', emoji: '😂', dur: 0.5 })
    b.s(3.4, 'hic')
    b.say(0.3, '大象用力一坐，河馬飛上天了！')
    return scene({ duration: 3.9, bg: BG, actors: DOWN(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是雲！雲和河馬一起下來了！——一朵小白雲飄到木板左邊；河馬從天上掉下來，一屁股坐在雲上：雲被他坐得鼓起臉、冒汗，
  // 載著他慢慢往下沉，一直沉到地上、被壓得扁扁的；雲用力一彈，把河馬彈回木板的高處——碰！大象被翹上去；
  // 雲鬆一口氣、笑著飄回天上，河馬和大象一起笑
  'land:雲': (() => {
    const b = base(new Bag(HIGH, 'drop', { ele: 'elephant-laugh' }))
    b.m(at0(0.02, 'cloud', { x: -22, y: CLOUD.y }), mv(0.04, 'cloud', 'pop', { dur: 0.01 }), to(0.05, 'cloud', 0.55, CLOUD, { ease: 'out' }))
    b.m(mv(0.6, 'cloud', 'tilt', { amount: 6, dur: 0.3 }), mv(0.9, 'cloud', 'tilt', { amount: -6, dur: 0.3 }))
    b.s(0.05, 'whoosh')
    // 河馬從天上掉下來，坐在雲上
    const FALL = 0.7
    const ON = 1.0
    const seatOn = (c: Vec) => hipOn({ x: c.x, y: cloudTop(c) })
    b.m(at0(r2(FALL - 0.02), 'hp', { x: CLOUD.x, y: -30 }), mv(FALL, 'hp', 'pop', { dur: 0.01 }), to(FALL, 'hp', r2(ON - FALL), seatOn(CLOUD), { ease: 'in' }))
    b.s(FALL, 'whoosh')
    b.h(ON, 'sit').m(mv(ON, 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
    b.m(mv(ON, 'cloud', 'swap', { emoji: 'prop:cloud-puff' }), mv(ON, 'cloud', 'squash', { amount: 0.3, dur: 0.25 }))
    const DIP: Vec = { x: CLOUD.x, y: CLOUD.y + 5 }
    b.m(to(ON, 'cloud', 0.15, DIP, { ease: 'out' }), to(ON, 'hp', 0.15, seatOn(DIP), { ease: 'out' }))
    b.f({ at: ON, kind: 'burst', x: CLOUD.x, y: CLOUD.y + 6, emoji: '💨', n: 5, scale: 0.8, dur: 0.4 })
    b.s(ON, 'plop')
    // 載著他慢慢往下沉
    const SINK0 = 1.3
    const GROUND = 2.9
    const CG: Vec = { x: CLOUD.x, y: CLOUD_G }
    b.m(to(SINK0, 'cloud', r2(GROUND - SINK0), CG, { ease: 'inOut' }), to(SINK0, 'hp', r2(GROUND - SINK0), seatOn(CG), { ease: 'inOut' }))
    b.h(1.35, 'ride').h(2.1, 'ride-up')
    b.f({ at: 1.5, kind: 'sweat', actor: 'cloud', dur: 0.7 }, { at: 2.3, kind: 'sweat', actor: 'cloud', dur: 0.7 })
    for (const t of [1.7, 2.4]) b.f({ at: t, kind: 'burst', x: CLOUD.x, y: CLOUD.y + 10 + (t - 1.3) * 10, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 })
    b.m(mv(1.8, 'cloud', 'shake', { amount: 0.8, dur: 0.5 }))
    // 沉到地上，被壓得扁扁的
    const FLAT = 1.35
    const flatTop = r1(77 + 0.04 * CS - (77 + 0.04 * CS - cloudTop(CG)) / FLAT)
    b.m(mv(GROUND, 'cloud', 'stretchTo', { amount: FLAT, dur: 0.15, ease: 'out' }), to(GROUND, 'hp', 0.15, hipOn({ x: CLOUD.x, y: flatTop }), { ease: 'out' }))
    b.h(GROUND, 'sit').m(mv(GROUND, 'hp', 'squash', { amount: 0.12, dur: 0.2 }))
    b.f({ at: GROUND, kind: 'puff', x: CLOUD.x, y: 75, dur: 0.5 })
    b.c({ at: GROUND, dur: 0.25, do: 'shake', amount: 0.6 })
    b.s(GROUND, 'deflate')
    // 雲用力一彈，把河馬彈回木板的高處
    const BOING = 3.35
    const BACK = r2(BOING + 0.5)
    b.m(mv(BOING, 'cloud', 'stretchTo', { amount: r2(1 / FLAT), dur: 0.2, ease: 'back' }), mv(BOING, 'cloud', 'swap', { emoji: 'prop:cloud-happy' }))
    b.h(BOING, 'ride-up').m(to(BOING, 'hp', r2(BACK - BOING), hippoSeat(HIGH), { arc: 7, ease: 'linear' }))
    b.s(BOING, 'boing')
    b.h(BACK, 'sit')
    seesaw(b, BACK, 0.12, LOW, 'in')
    thud(b, r2(BACK + 0.12), END_L, 1.2)
    b.f({ at: r2(BACK + 0.15), kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.45 })
    // 雲笑著飄回天上，大家一起笑
    b.m(to(3.7, 'cloud', 0.9, { x: 40, y: 15 }, { ease: 'inOut' }))
    b.f({ at: 4.3, kind: 'burst', x: 40, y: 14, emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.h(4.3, 'ride').m(mv(4.3, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    for (let t = 4.5; t < 5.3; t = r2(t + 0.16)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.15 }), mv(r2(t + 0.06), 'ele', 'shake', { amount: 0.6, dur: 0.15 }))
    b.m(mv(4.7, 'cloud', 'hop', { amount: 1.5, dur: 0.3 }))
    b.f({ at: 4.6, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    b.s(4.4, 'cheer')
    // 坐上去推近，跟著雲往下沉；彈回木板就退回全景
    b.c(frame(0.9, 0.3, FL(4)), frame(SINK0, r2(GROUND - SINK0), FL(18)), frame(BOING, 0.4, FW))
    b.say(0.35, '是雲！雲和河馬一起下來了！')
    return scene({ duration: 5.45, bg: BG, actors: W2(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 是山！河馬一坐，山尖不見了！——木板左邊冒出一座雪山；河馬從天上掉下來，一屁股坐在尖尖的山頂上：碰！
  // 他太重了，山尖整個被坐掉、飛出去，山頂變得平平的，他坐在上面；山尖咚一聲落在大象的頭上，像戴了一頂雪帽子；
  // 河馬左看右看找山尖，再坐一下，山又矮了一截；兩個一起笑
  'land:山': (() => {
    const b = base(new Bag(HIGH, 'drop', { ele: 'elephant-laugh' }))
    b.m(mv(0.05, 'mtB', 'pop', { dur: 0.3 }), mv(0.05, 'mtT', 'pop', { dur: 0.3 }))
    b.f({ at: 0.1, kind: 'puff', x: MT.x, y: 75, dur: 0.5, scale: 1.3 })
    b.c({ at: 0.15, dur: 0.3, do: 'shake', amount: 0.6 })
    b.s(0.05, 'rumble')
    // 河馬從天上掉下來，坐在尖尖的山頂上
    const FALL = 0.7
    const ON = 1.0
    b.m(at0(r2(FALL - 0.02), 'hp', { x: MT.x, y: -30 }), mv(FALL, 'hp', 'pop', { dur: 0.01 }), mv(r2(FALL + 0.01), 'hp', 'scaleTo', { amount: 0.9, dur: 0.01 }), to(FALL, 'hp', r2(ON - FALL), hipOn({ x: MT.x, y: MT_PEAK + 3 }), { ease: 'in' }))
    b.s(FALL, 'whoosh')
    // 碰！山尖被坐掉、飛出去，山頂變得平平的
    b.h(ON, 'sit').m(to(ON, 'hp', 0.1, hipOn({ x: MT.x, y: MT_FLAT }), { ease: 'in' }), mv(r2(ON + 0.1), 'hp', 'squash', { amount: 0.2, dur: 0.22 }))
    b.m(mv(r2(ON + 0.1), 'mtB', 'squash', { amount: 0.12, dur: 0.25 }))
    b.f({ at: r2(ON + 0.1), kind: 'burst', x: MT.x, y: MT_FLAT, emoji: '❄️', n: 8, scale: 1.1, dur: 0.5 })
    b.f({ at: r2(ON + 0.1), kind: 'burst', x: MT.x, y: MT_FLAT + 4, emoji: '💨', n: 5, scale: 0.9, dur: 0.45 })
    b.c({ at: r2(ON + 0.1), dur: 0.35, do: 'shake', amount: 1.3 })
    b.s(r2(ON + 0.1), 'crack').s(r2(ON + 0.13), 'rumble')
    const ES = eleSeat(HIGH)
    const HAT: Vec = { x: r1(ES.x - 1), y: r1(ES.y - 0.324 * E + 1 - (MT_CUT - 0.5) * MS) }
    const FLY = r2(ON + 0.1)
    const HIT = r2(FLY + 0.75)
    b.m(to(FLY, 'mtT', r2(HIT - FLY), HAT, { arc: 26, ease: 'linear' }))
    b.s(FLY, 'whoosh')
    // 山尖咚一聲落在大象的頭上
    b.m(mv(HIT, 'mtT', 'squash', { amount: 0.2, dur: 0.15 }), mv(HIT, 'ele', 'squash', { amount: 0.12, dur: 0.18 }))
    b.f({ at: HIT, kind: 'burst', x: HAT.x, y: ES.y - 14, emoji: '❄️', n: 6, scale: 0.8, dur: 0.4 })
    b.s(HIT, 'bonk')
    // 河馬找山尖：咦？在大象頭上！
    b.h(1.5, 'sit-look').m(mv(1.5, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.f({ at: 1.6, kind: 'pop', actor: 'hp', emoji: '❓', dur: 0.6 })
    b.f({ at: r2(HIT + 0.1), kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.5 })
    b.m(mv(2.3, 'ele', 'hop', { amount: 2.5, dur: 0.24 }), mv(2.3, 'mtT', 'hop', { amount: 2.5, dur: 0.24 }))
    // 再坐一下：山又矮了一截
    const B2 = 2.85
    const CUT2 = 0.52
    const FLAT2 = r1(MT.y + (CUT2 - 0.5) * MS)
    b.h(B2, 'sit-bounce').m(mv(B2, 'hp', 'hop', { amount: 2, dur: 0.3 }))
    b.m(mv(r2(B2 + 0.3), 'mtB', 'swap', { cut: CUT2 }), to(r2(B2 + 0.3), 'hp', 0.08, hipOn({ x: MT.x, y: FLAT2 }), { ease: 'in' }))
    b.f({ at: r2(B2 + 0.3), kind: 'burst', x: MT.x, y: FLAT2, emoji: '💨', n: 6, scale: 1, dur: 0.45 })
    b.c({ at: r2(B2 + 0.3), dur: 0.3, do: 'shake', amount: 1 })
    b.s(r2(B2 + 0.3), 'bonk')
    // 兩個一起笑
    b.h(3.5, 'ride').m(mv(3.5, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    b.s(3.5, 'cheer')
    for (let t = 3.7; t < 4.6; t = r2(t + 0.16)) {
      b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.15 }), mv(r2(t + 0.06), 'ele', 'shake', { amount: 0.6, dur: 0.15 }), mv(r2(t + 0.06), 'mtT', 'shake', { amount: 0.6, dur: 0.15 }))
    }
    b.f({ at: 3.9, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    // 坐上山尖推近；山尖飛出去就退回全景；再坐一下又推近
    b.c(frame(0.65, 0.3, FL(3.5)), frame(r2(FLY + 0.1), 0.45, FW), frame(2.7, 0.3, FL(14)), frame(3.45, 0.4, FW))
    b.say(0.35, '是山！河馬一坐，山尖不見了！')
    return scene({ duration: 4.85, bg: BG, actors: W2(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),

  // 是車！車也上上下下了！——一台小藍車開到木板左邊；河馬從天上掉下來，一屁股坐在車頂：碰！車被他坐得扁扁的（轉圈眼），
  // 彈回來把他彈起來，再坐扁一次——車也上上下下！第三下車用力一彈，把他彈回木板的那一頭：碰！大象被翹上去；
  // 車開心地跳一跳，河馬和大象一起笑
  'land:車': (() => {
    const b = base(new Bag(HIGH, 'drop', { ele: 'elephant-laugh' }))
    b.m(at0(0.02, 'car', { x: -25, y: CAR_Y }), mv(0.04, 'car', 'pop', { dur: 0.01 }), to(0.05, 'car', 0.55, { x: CAR_X, y: CAR_Y }, { ease: 'out' }))
    b.f({ at: 0.6, kind: 'puff', x: CAR_X - 14, y: 75, dur: 0.4 })
    b.m(mv(0.6, 'car', 'squash', { amount: 0.1, dur: 0.2 }))
    b.s(0.05, 'whoosh').s(0.6, 'slide')
    // 河馬從天上掉下來，坐在車頂（縮小一點，彈起來頭才不會出畫面；回到木板再放回原來的大小）
    const HK = 0.85
    const FALL = 0.75
    const ON = 1.05
    const SEATP = hipOn({ x: CAR_X, y: CAR_ROOF })
    b.m(at0(r2(FALL - 0.02), 'hp', { x: CAR_X, y: -30 }), mv(FALL, 'hp', 'pop', { dur: 0.01 }), mv(r2(FALL + 0.01), 'hp', 'scaleTo', { amount: HK, dur: 0.01 }), to(FALL, 'hp', r2(ON - FALL), SEATP, { ease: 'in' }))
    b.s(FALL, 'whoosh')
    /** 車被坐扁：矮 FLATK、寬 WIDE；車頂往下沉 DROP */
    const FLATK = 0.66
    const WIDE = 1.55
    const DROP = r1((0.92 - 0.36) * CAR_S * (1 - FLATK))
    const flatten = (t: number) => {
      b.m(mv(t, 'car', 'scaleTo', { amount: FLATK, dur: 0.1, ease: 'out' }), mv(t, 'car', 'stretchTo', { amount: WIDE, dur: 0.1, ease: 'out' }))
      b.m(to(t, 'hp', 0.1, { x: SEATP.x, y: r1(SEATP.y + DROP) }, { ease: 'out' }), mv(r2(t + 0.1), 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
      b.f({ at: t, kind: 'burst', x: CAR_X, y: 74, emoji: '💨', n: 5, scale: 0.8, dur: 0.4 })
      b.f({ at: r2(t + 0.1), kind: 'dizzy', actor: 'car', dur: 0.45 })
      b.c({ at: t, dur: 0.3, do: 'shake', amount: 1.2 })
      b.s(t, 'bonk')
    }
    const spring = (t: number, hop: number, dur: number) => {
      b.m(mv(t, 'car', 'scaleTo', { amount: r2(1 / FLATK), dur: 0.2, ease: 'back' }), mv(t, 'car', 'stretchTo', { amount: r2(1 / WIDE), dur: 0.2, ease: 'back' }))
      b.m(to(t, 'hp', 0.12, SEATP, { ease: 'out' }), mv(r2(t + 0.1), 'hp', 'hop', { amount: hop, dur }))
      b.h(r2(t + 0.1), 'ride-up')
      b.s(t, 'boing')
    }
    b.h(ON, 'sit')
    flatten(ON)
    // 車彈回來，河馬被彈起來，又坐扁——車也上上下下
    spring(1.5, 5, 0.4)
    b.h(2.0, 'sit')
    flatten(2.0)
    // 最後一下：車用力一彈，把河馬彈回木板的那一頭——碰！大象被翹上去
    const BOING = 2.5
    const BACK = r2(BOING + 0.55)
    b.m(mv(BOING, 'car', 'scaleTo', { amount: r2(1 / FLATK), dur: 0.2, ease: 'back' }), mv(BOING, 'car', 'stretchTo', { amount: r2(1 / WIDE), dur: 0.2, ease: 'back' }))
    b.h(BOING, 'fly').m(to(BOING, 'hp', r2(BACK - BOING), hippoSeat(HIGH), { arc: 16, ease: 'linear' }), mv(BOING, 'hp', 'scaleTo', { amount: r2(1 / HK), dur: 0.3 }))
    b.m(mv(r2(BOING + 0.05), 'hp', 'spin', { times: 1, dur: 0.45, pivot: 'center' }))
    b.s(BOING, 'boing')
    b.h(BACK, 'sit')
    seesaw(b, BACK, 0.12, LOW, 'in')
    thud(b, r2(BACK + 0.12), END_L, 1.3)
    b.m(mv(r2(BACK + 0.12), 'ele', 'hop', { amount: 5, dur: 0.35 }))
    b.f({ at: r2(BACK + 0.15), kind: 'pop', actor: 'ele', emoji: '❗', dur: 0.45 })
    // 車鬆一口氣、開心地跳一下；兩個一起笑
    b.m(mv(3.4, 'car', 'hop', { amount: 3, dur: 0.25 }), mv(3.7, 'car', 'hop', { amount: 2, dur: 0.2 }))
    b.s(3.4, 'tap')
    const END = 3.55
    b.h(END, 'ride-up').m(mv(END, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    for (let u = r2(END + 0.2); u < r2(END + 0.9); u = r2(u + 0.15)) b.m(mv(u, 'hp', 'shake', { amount: 0.6, dur: 0.14 }), mv(r2(u + 0.05), 'ele', 'shake', { amount: 0.6, dur: 0.14 }))
    b.f({ at: r2(END + 0.1), kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 }, { at: r2(END + 0.3), kind: 'pop', actor: 'ele', emoji: '💕', dur: 0.6 })
    b.s(END, 'cheer')
    b.c(frame(0.85, 0.3, FL(22)), frame(BOING, 0.45, FW))
    b.say(0.35, '是車！車也上上下下了！')
    return scene({ duration: r2(END + 1.0), bg: BG, actors: W2(), ...b.out(), camera: [start(FW), ...b.out().camera] })
  })(),
}

export default scenes
