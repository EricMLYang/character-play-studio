import { scene } from '../scene'
import { waterJet } from '../../anim/shape'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 河馬洗一洗：河馬（hero:hippo）的第二本。戲的說明寫在 shared/stories.mjs 那本書的註解。
//
// 舞台：左邊是草地河岸（中間一攤泥巴 mud），右邊一大段河（props-61 river-side，水面 WATER 68，左緣 x 83），河水後面墊 props-62 riverbed（整條河噴上天時露出來）。
// 河馬 size S 40。一身泥巴是 tint（MUD 一級比一級黑）；燙紅是 RED、沾滿沙是 SAND。
//
// 站位（接戲靠這幾個數字）：
// W1（等「跳到＿裡洗一洗」）：河馬黑黑的（MUD[2]），在岸上的泥巴裡（HX, G）托著下巴想（ponder），朝左；左邊的岸（x 6～50）空著給茶碗、沙堆出場。
//   茶、沙演完都回到這裡（茶碗滾出畫面、沙堆被甩光）。河演完他乾乾淨淨地仰躺漂在河上（FX, FLOAT_Y）。
// W2（等「＿也要洗一洗」）：河馬乾乾淨淨站在河裡（HX2, HY2），朝左指著岸上（point）；岸上空著給豹、爸爸出場，天上空著給烏雲飄進來。
// 鏡頭：整本都自己寫 zoom（view）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 大晴天的藍天、綠草地（泥巴、河馬都是暖色，襯在亮的天和草上才看得清楚） */
const BG = { top: '#5BA6E6', bottom: '#CDEBFA', floor: '#86C25A', scenery: 'hills' as const }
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
  /** 河馬換上色（一身泥巴、燙紅、沾滿沙；空字串＝洗乾淨） */
  tint(at: number, filter: string) { this.m({ at: r2(at), actor: 'hp', do: 'tint', filter } as Move); return this }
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
/**
 * z 倍、畫面左上角在 (left, top) 的鏡頭。
 * 引擎把定點夾在 x −20＋80/z～180−80/z、y −20＋45/z～90−45/z 裡（cameraAt），所以推近時畫面的左上角只能落在下面這個範圍：
 * 超出去的照引擎會夾成的樣子先夾好，寫在這裡的就是實際看到的（例如 1.5 倍時畫面最右只到 x 149、最下只到 y 80）。
 */
const view = (z: number, left: number, top: number): Frame => {
  const k = 1 - 1 / z
  const l = Math.min(Math.max(left, (-20 + 80 / z) * k), (180 - 80 / z) * k)
  const t = Math.min(Math.max(top, (-20 + 45 / z) * k), (90 - 45 / z) * k)
  return { z, to: { x: r1(l / k), y: r1(t / k) } }
}
/** z 倍、畫面中心在 c */
const around = (z: number, c: Vec): Frame => view(z, c.x - 80 / z, c.y - 45 / z)
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: f.to })
const start = (f: Frame) => frame(-0.3, 0, f)

// —— 河：props-61 river-side 壓窄（內容在 v 0.732～0.961，兩頭圓），x 80～148 整段在畫面裡（推近的鏡頭右邊最多看到 x 150），河底在 92
const RS = 88
const RW = 0.84
const RX = 114
const RY = r1(92 - 0.461 * RS)
const WATER = r1(92 - (0.229 * RS) / RW)
/** 河底的泥巴（props-62 riverbed，內容 v 0.59～0.959）：撐得跟河一樣寬、一樣高 */
const BED = 69
const BEDW = 1.07
const BEDY = r1(92 - 0.459 * BED)
/** 整條河噴上天：往上這麼多 */
const UP = 38

// —— 河馬：size 40；岸上站在 (HX, G)，河裡站在 (HX2, HY2)（腳底 79，水到游泳圈）
const S = 40
const H = (pose: string) => `hero:hippo/${pose}`
const G = r1(77 - 0.42 * S)
const HX = 64
const HX2 = 112
const HY2 = r1(76 - 0.46 * S)
/** 仰躺漂在水上（float 的身體一半在水下） */
const FX = 112
const FLOAT_Y = r1(WATER + 1 - 0.205 * S)
/** 泡在水裡只露頭頂（soak 的水面在圖的 v 0.94） */
const SOAK_Y = r1(WATER + 1 - 0.44 * S)
/** 坐在河底的泥巴上（屁股在 y 84：推近的鏡頭最下面只看得到 y 84 左右） */
const BED_Y = r1(84 - 0.46 * S)
const hs = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'hp', 'swap', { emoji: H(pose), ...more })
/** 河馬的圖上 (u, v) 那一點（河馬在 (x, y)、沒有翻面、放大 k 倍：從腳底 v 0.96 往上長） */
const hp = (u: number, v: number, x: number, y: number, k = 1): Vec => ({ x: r1(x + (u - 0.5) * S * k), y: r1(y + 0.46 * S - (0.96 - v) * S * k) })
/** spout 的身體只有 idle 的 0.65 倍：換過去同一刻放大 1.5 倍，換回來縮回去 */
const SPOUT_K = 1.5
const spoutOn = (b: Bag, at: number) => b.m(hs(at, 'spout'), mv(at, 'hp', 'scaleTo', { amount: SPOUT_K, dur: 0 }))
const spoutOff = (b: Bag, at: number, pose: string) => b.m(hs(at, pose), mv(at, 'hp', 'scaleTo', { amount: r2(1 / SPOUT_K), dur: 0 }))

// —— 一身泥巴：一滾黑一層（tint）
const MUD = ['brightness(0.75) sepia(0.45)', 'brightness(0.57) sepia(0.55)', 'brightness(0.42) sepia(0.55) saturate(1.1)']
/** 燙紅了（茶） */
const RED = 'saturate(2.2) hue-rotate(-22deg) brightness(0.95)'
const RED1 = 'brightness(0.72) sepia(0.5) saturate(2) hue-rotate(-25deg)'
/** 沾滿沙（沙）：黃黃的沙河馬 */
const SAND = ['brightness(0.8) sepia(0.8) saturate(1.8)', 'sepia(1) saturate(2.6) brightness(1.08) hue-rotate(-5deg)']

// —— 岸上：泥巴（props-38 mud 壓扁，染深）
const MUD_S = 30
const MUD_W = 1.5
const MUD_Y = r1(79 - 0.461 * MUD_S)
// —— 茶碗（props-38 tea-bowl，茶的面約在 v 0.36～0.5）：從天上掉在左邊的岸上。只畫 v 0.36 以下（圖上的熱氣會蓋住坐在裡面的他的臉），熱氣另外用 tea 的上半截（steamL／R）
const TEA_X = 34
const TEA_S = 42
const TEA_CUT = 0.36
/** 茶的面（碗口） */
const TEA_TOP = r1(78 - 0.461 * TEA_S + (TEA_CUT - 0.5) * TEA_S)
const TEA_Y = r1(78 - 0.461 * TEA_S)
/** 坐在茶碗裡（頭和肩膀露在茶的上面） */
const IN_TEA_Y = r1(TEA_TOP + 19 - 0.46 * S)
/** 一縷熱氣（props-35 tea 的上半截 v 0.04～0.29）：底落在茶的面上 */
const STEAM_S = 34
const STEAM_Y = r1(TEA_TOP + 1 - (0.29 - 0.5) * STEAM_S)
// —— 沙堆（props-44 sand-pile，內容 v 0.176～0.961）
const SAND_X = 36
const SAND_S = 40
const SAND_Y = r1(78 - 0.461 * SAND_S)
const SAND_W = 1.5
/** 坐在壓扁的沙堆裡（腳藏在沙裡） */
const IN_SAND_Y = r1(73 - 0.46 * S)

// —— 動物：一律宣告成 size 34（引擎不會自動放大），每一段第 0 秒再 scaleTo 縮成要的大小
const BIG = 34
/** 不同張表的同一隻動物，同 size 時畫出來不一樣大：換過去時乘上比例（props-49 的小豹要縮） */
const FACTOR: Record<string, number> = {
  'frog': 1, 'frog-jump': 1, 'frog-freeze': 0.85,
  'leopard': 1, 'leopard-run': 1, 'leopard-wet': 1, 'leopard-happy': 1, 'leopard-brake': 1, 'leopard-splat': 0.8,
  'leopard-sit': 0.885,
}
const KOF: Record<string, number> = { frog: 0.42, leo: 1, fish: 0.42 }
const POSE0 = { frog: 'frog', leo: 'leopard-run', fish: 'fish-jump' }
/** 動物換了圖、縮成 k 以後：圖的底（v 0.96）要落在 stage 的 bottom，actor 的 y */
const onto = (id: string, pose: string, x: number, bottom: number): Vec => {
  const k = KOF[id] * (FACTOR[pose] ?? 1)
  return { x, y: r1(bottom - 0.04 * BIG * k - 0.42 * BIG) }
}
/** 動物出場：瞬間移到 p、啵一聲出來（重新出場的大小從頭算，同一刻再縮回要的大小） */
const appear = (b: Bag, at: number, id: string, p: Vec, dur = 0.05) => {
  b.m(at0(r2(at - 0.02), id, p), mv(at, id, 'pop', { dur }), mv(at, id, 'scaleTo', { amount: r2(KOF[id] * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  return b
}
/** 每一段的第 0 秒：河、泥巴、河底撐寬，動物縮成要的大小 */
const base = (b: Bag) => {
  b.m(mv(0, 'river', 'stretchTo', { amount: RW, dur: 0 }), mv(0, 'bed', 'stretchTo', { amount: BEDW, dur: 0 }), mv(0, 'mud', 'stretchTo', { amount: MUD_W, dur: 0 }))
  for (const id of ['frog', 'leo', 'fish']) b.m(mv(0, id, 'scaleTo', { amount: r2(KOF[id] * (FACTOR[b.pose[id]] ?? 1)), dur: 0 }))
  return b
}

// —— 爸爸（hero:eric，跟別本書同一個戴眼鏡的爸爸）：size 44，比河馬高一點
const DAD_S = 44
/** 小豹在岸上亮相的地方（河邊） */
const LEO_X = 60
const DAD_X = 60
const DAD_G = r1(78 - 0.46 * DAD_S)
// —— 天上：烏雲（props-15 cloud-dark）飄進來被洗成白雲（props-32 cloud-happy）
const CLOUD_S = 40
const CLOUD: Vec = { x: 106, y: 14 }

/** 茶從碗裡噴出來的水花（props-55 splash 染成茶色） */
const TEA_TINT = 'sepia(1) saturate(2.4) hue-rotate(-8deg) brightness(0.72)'

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序：河水蓋住河馬的腳；茶碗、沙堆畫在河馬前面——他坐在裡面） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    // 背景的太陽不要畫（河、噴泉、被頂上天的豹都會疊上去）：有 prop:sun-* 的角色，播放器就不畫背景的太陽
    { id: 'sun', emoji: 'prop:sun-happy', x: 20, y: -30, size: 18, float: true, hidden: true },
    { id: 'rainbow', emoji: 'prop:rainbow-arch', x: 71, y: 25, size: 64, float: true, hidden: true },
    { id: 'cloud', emoji: 'prop:cloud-dark', x: 200, y: CLOUD.y, size: CLOUD_S, float: true, hidden: true },
    { id: 'bed', emoji: 'prop:riverbed', x: RX, y: BEDY, size: BED },
    { id: 'mud', emoji: 'prop:mud', x: HX, y: MUD_Y, size: MUD_S, float: true, tint: 'brightness(0.6)' },
    { id: 'fish', emoji: 'prop:fish-jump', x: 140, y: 82, size: BIG, float: true, hidden: true },
    { id: 'dad', emoji: 'hero:eric/idle', x: -20, y: DAD_G, size: DAD_S, hidden: true },
    { id: 'hp', emoji: H('ponder'), x: HX, y: G, size: S, tint: MUD[2] },
    { id: 'river', emoji: 'prop:river-side', x: RX, y: RY, size: RS },
    { id: 'reeds', emoji: 'prop:reeds', x: 87, y: r1(77 - 0.42 * 14), size: 14 },
    { id: 'steamL', emoji: 'prop:tea', x: TEA_X - 11, y: STEAM_Y, size: STEAM_S, float: true, hidden: true, half: 'top', cut: 0.29 },
    { id: 'steamR', emoji: 'prop:tea', x: TEA_X + 11, y: STEAM_Y, size: STEAM_S, float: true, hidden: true, half: 'top', cut: 0.29, flip: true },
    { id: 'bowl', emoji: 'prop:tea-bowl', x: TEA_X, y: TEA_Y, size: TEA_S, hidden: true, pivot: 'center', half: 'bottom', cut: TEA_CUT },
    { id: 'teaL', emoji: 'prop:splash', x: TEA_X - 16, y: 50, size: 26, float: true, hidden: true, tint: TEA_TINT },
    { id: 'teaR', emoji: 'prop:splash', x: TEA_X + 16, y: 50, size: 26, float: true, hidden: true, tint: TEA_TINT, flip: true },
    { id: 'sand', emoji: 'prop:sand-pile', x: SAND_X, y: SAND_Y, size: SAND_S, hidden: true },
    { id: 'frog', emoji: 'prop:frog', x: -20, y: 70, size: BIG, float: true, hidden: true, flip: true },
    { id: 'leo', emoji: 'prop:leopard-run', x: -30, y: 60, size: BIG, float: true, hidden: true, flip: true },
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** W1：黑黑的河馬在泥巴裡托著下巴想 */
const W1 = (o: Over = {}) => CAST(o)
/** W2：乾乾淨淨的河馬站在河裡，朝左指著岸上 */
const W2 = (o: Over = {}) => CAST({ hp: { emoji: H('point'), x: HX2, y: HY2, tint: undefined }, ...o })

// —— 鏡頭
/** 岸上（W1）：泥巴裡的河馬在右、左邊的岸空著（x 11～111、y 23～80） */
const FB = view(1.6, 0, 30)
/** 河岸＋整條河（x 23～151、y 11～83） */
const FR = view(1.25, 40, 20)
/** 河裡的河馬＋岸上（W2：x 42～149、y 20～80） */
const FW2 = view(1.5, 60, 30)
/** 往天上看（x 35～149、y 3.5～68） */
const FUP = view(1.4, 35, 0)

/** 小青蛙跳一下（跳的時候換 frog-jump，落地換回 frog、壓扁） */
const frogHop = (b: Bag, at: number, x: number, dur = 0.3, arc = 6) => {
  b.ps(at, 'frog', 'frog-jump')
  b.m(to(at, 'frog', dur, onto('frog', 'frog', x, 78), { arc, ease: 'linear' }))
  b.ps(r2(at + dur), 'frog', 'frog')
  b.m(mv(r2(at + dur), 'frog', 'squash', { amount: 0.2, dur: 0.16 }))
  b.s(r2(at + dur), 'boing')
}
/** 泥巴亂飛 */
const mudFly = (b: Bag, at: number, x: number, y: number, n = 6, scale = 1) => b.f({ at, kind: 'burst', x, y, emoji: 'prop:mud', n, scale, dur: 0.45 })
/** 一道水柱從河馬的大嘴巴（cave）噴到 p */
const jet = (b: Bag, at: number, dur: number, from: Vec, p: Vec, h: Vec = { x: HX2, y: HY2 }) => {
  b.f(waterJet(at, dur, (where) => { const m = where('hp'); return { x: m.x + from.x - h.x, y: m.y + from.y - h.y } }, p, 3.6))
  return b
}

const scenes: Scenes = {
  // 河馬在土裡玩，好開心！——他走過來看到一攤泥巴，開心一跳、一屁股坐進去，仰躺著扭來扭去、縮成球滾過來滾過去，泥巴亂飛，越滾越黑；坐起來大笑
  mud: (() => {
    const b = base(new Bag(POSE0))
    b.m(to(0.05, 'hp', 0.85, { x: 38, y: G }, { ease: 'out' }))
    b.m(hs(0.9, 'happy'), mv(0.9, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: 0.95, kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.5 })
    b.s(0.9, 'blip')
    // 一屁股坐進泥巴
    const JUMP = 1.25
    const LAND = 1.7
    b.m(hs(1.1, 'smug'), mv(1.1, 'hp', 'squash', { amount: 0.2, dur: 0.15 }))
    b.m(to(JUMP, 'hp', r2(LAND - JUMP), { x: HX, y: G }, { arc: 12, ease: 'linear' }), hs(r2(JUMP + 0.15), 'sit'))
    b.m(mv(LAND, 'hp', 'squash', { amount: 0.18, dur: 0.2 }), mv(LAND, 'mud', 'squash', { amount: 0.25, dur: 0.2 }))
    b.tint(LAND, MUD[0])
    mudFly(b, LAND, HX, 70, 7, 1.2)
    b.c({ at: LAND, dur: 0.25, do: 'shake', amount: 0.6 })
    b.s(JUMP, 'whoosh').s(LAND, 'plop')
    // 仰躺扭來扭去
    const LIE = 2.05
    b.m(hs(LIE, 'float'))
    for (let t = LIE + 0.05, i = 0; t < 2.75; t = r2(t + 0.22), i++) b.m(mv(t, 'hp', 'tilt', { amount: i % 2 ? -12 : 12, dur: 0.2, pivot: 'center' }))
    mudFly(b, 2.2, HX - 8, 72, 5)
    mudFly(b, 2.55, HX + 8, 72, 5)
    b.tint(2.3, MUD[1])
    b.s(2.2, 'plop').s(2.55, 'plop')
    // 縮成球滾過來滾過去
    const ROLL = 2.8
    b.m(hs(ROLL, 'cannonball'), to(ROLL, 'hp', 0.4, { x: HX - 12, y: G }, { ease: 'inOut' }), mv(ROLL, 'hp', 'rotateTo', { amount: -360, dur: 0.4, pivot: 'center' }))
    b.m(to(r2(ROLL + 0.42), 'hp', 0.45, { x: HX + 8, y: G }, { ease: 'inOut' }), mv(r2(ROLL + 0.42), 'hp', 'rotateTo', { amount: 360, dur: 0.45, pivot: 'center' }))
    mudFly(b, r2(ROLL + 0.2), HX - 12, 72, 6)
    mudFly(b, r2(ROLL + 0.65), HX + 6, 72, 6)
    b.tint(r2(ROLL + 0.45), MUD[2])
    b.s(ROLL, 'slide').s(r2(ROLL + 0.42), 'slide')
    // 坐起來大笑（轉回朝左）
    const UP1 = 3.75
    b.m(hs(UP1, 'laugh'), mv(UP1, 'hp', 'flip'), to(UP1, 'hp', 0.2, { x: HX, y: G }), mv(UP1, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    mudFly(b, UP1, HX, 66, 8, 1.1)
    b.s(UP1, 'boing')
    // 開心得把泥巴往天上丟，再笑
    b.m(hs(4.2, 'happy'), mv(4.2, 'hp', 'hop', { amount: 3.5, dur: 0.28 }))
    mudFly(b, 4.25, HX, 50, 7, 1.2)
    b.s(4.2, 'plop')
    b.m(hs(4.6, 'laugh'), mv(4.6, 'hp', 'squash', { amount: 0.1, dur: 0.2 }))
    for (let t = 4.7; t < 4.95; t = r2(t + 0.12)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.11 }))
    b.s(4.6, 'hic')
    b.c(frame(1.2, 0.6, around(1.75, { x: 60, y: 58 })), frame(3.6, 0.5, FB))
    b.say(1.55, '河馬在土裡玩，好開心！')
    return scene({
      duration: 5.0, bg: BG,
      actors: W1({ hp: { emoji: H('walk'), x: -12, flip: true, tint: undefined } }),
      ...b.out(), camera: [start(view(1.5, 0, 28)), ...b.out().camera],
    })
  })(),

  // 河馬黑黑的！他要洗一洗。——小青蛙跳過來，看到黑黑的他嚇得跳起來逃走；他低頭看自己，好黑！揉鼻子、甩一甩都沒用；
  // 他舉手要去洗，托著下巴想去哪裡洗（W1）
  black: (() => {
    const b = base(new Bag(POSE0))
    b.m(mv(0.1, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    mudFly(b, 0.12, HX, 56, 5, 0.9)
    appear(b, 0.05, 'frog', onto('frog', 'frog', -6, 78))
    frogHop(b, 0.05, 14)
    frogHop(b, 0.4, 30)
    b.m(hs(0.75, 'happy'), mv(0.75, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    // 青蛙嚇一跳：跳起來逃走
    const EEK = 0.95
    b.ps(EEK, 'frog', 'frog-freeze')
    b.m(mv(EEK, 'frog', 'hop', { amount: 9, dur: 0.35 }))
    b.f({ at: EEK, kind: 'pop', actor: 'frog', emoji: '❗', dur: 0.45 })
    b.s(EEK, 'boing')
    b.m(mv(1.35, 'frog', 'flip'))
    frogHop(b, 1.35, 10, 0.25, 7)
    frogHop(b, 1.62, -14, 0.25, 7)
    // 他低頭看自己：好黑
    const LOOK = 1.55
    b.m(hs(LOOK, 'surprised'), mv(LOOK, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(LOOK + 0.05), kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.5 })
    b.c(frame(1.4, 0.45, around(1.75, { x: HX, y: 53 })))
    // 揉鼻子：沒用
    b.m(hs(2.2, 'sniff'))
    b.f({ at: 2.3, kind: 'burst', ...hp(0.3, 0.3, HX, G), emoji: '💨', n: 3, scale: 0.6, dur: 0.4 })
    b.s(2.25, 'tap')
    // 甩一甩：泥巴亂飛，還是黑的
    const SHAKE = 2.65
    b.m(hs(SHAKE, 'scared'), mv(SHAKE, 'hp', 'shake', { amount: 1.6, dur: 0.45 }))
    mudFly(b, r2(SHAKE + 0.1), HX, 58, 8, 1.2)
    b.s(SHAKE, 'slide')
    b.c(frame(2.6, 0.5, FB))
    // 要去洗一洗！托著下巴想：去哪裡洗？
    const WANT = 3.25
    b.m(hs(WANT, 'point'), mv(WANT, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: r2(WANT + 0.05), kind: 'pop', actor: 'hp', emoji: '💡', dur: 0.5 })
    b.s(WANT, 'blip')
    b.m(hs(3.95, 'ponder'), mv(3.95, 'hp', 'tilt', { amount: 6, dur: 0.45 }))
    b.say(1.45, '河馬黑黑的！他要洗一洗。')
    return scene({ duration: 4.7, bg: BG, actors: W1({ hp: { emoji: H('laugh') } }), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 是河！河馬一跳，河水都飛上天了！——河裡的小魚跳一下（第一眼給河）；他轉身走到河邊，縮成一顆球跳進河裡——他太重了，
  // 整條河的水都被擠上天，河底只剩坐在泥巴上愣住的他和啪啪跳的小魚；河掉回來，他泡在水裡只露頭，黑黑的泥巴在水面化開一圈，
  // 他越來越白，乾乾淨淨地浮起來、仰躺漂著
  'wash:河': (() => {
    const b = base(new Bag(POSE0))
    b.c(frame(0.05, 0.5, FR))
    // 第一眼給河：小魚跳出水面、水面一閃一閃
    const FJ = 0.1
    b.m(at0(r2(FJ - 0.02), 'fish', { x: 134, y: r1(WATER - 2 - 0.42 * BIG) }), mv(FJ, 'fish', 'pop', { dur: 0.05 }), mv(FJ, 'fish', 'scaleTo', { amount: KOF.fish, dur: 0 }),
      to(FJ, 'fish', 0.6, { x: 118, y: r1(WATER + 6 - 0.42 * BIG) }, { arc: 16, ease: 'linear' }), mv(FJ, 'fish', 'rotateTo', { amount: -70, dur: 0.6, pivot: 'center' }))
    b.f({ at: FJ, kind: 'burst', x: 134, y: WATER - 2, emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.f({ at: r2(FJ + 0.58), kind: 'burst', x: 118, y: WATER - 2, emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.f({ at: 0.2, kind: 'burst', x: 112, y: WATER - 4, emoji: '✨', n: 6, scale: 0.8, dur: 0.6 })
    b.s(FJ, 'plop').s(r2(FJ + 0.6), 'plop')
    // 轉身、走到河邊
    b.m(hs(0.2, 'happy'), mv(0.2, 'hp', 'flip'), mv(0.2, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    b.m(hs(0.6, 'walk'), to(0.6, 'hp', 0.4, { x: 74, y: G }))
    // 縮成一顆球跳進河裡
    const JUMP = 1.15
    const SPLASH = 1.7
    b.m(mv(1.0, 'hp', 'squash', { amount: 0.22, dur: 0.15 }))
    b.m(hs(JUMP, 'cannonball'), to(JUMP, 'hp', r2(SPLASH - JUMP), { x: FX, y: BED_Y }, { arc: 30, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 撲通！整條河都被擠上天：河底只剩坐在泥巴上的他
    b.m(to(SPLASH, 'river', 0.3, { x: RX, y: RY - UP + 8 }, { ease: 'out' }), to(r2(SPLASH + 0.35), 'river', 0.5, { x: RX, y: RY - UP }, { ease: 'out' }))
    b.m(hs(SPLASH, 'sit'), mv(SPLASH, 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: SPLASH, kind: 'burst', x: FX, y: WATER - 8, emoji: 'prop:splash', n: 1, scale: 2.6, dur: 0.45 })
    b.f({ at: r2(SPLASH + 0.05), kind: 'burst', x: FX, y: 52, emoji: '💦', n: 9, scale: 1.5, dur: 0.6 })
    b.c({ at: SPLASH, dur: 0.35, do: 'shake', amount: 1.2 })
    b.s(SPLASH, 'splash').s(r2(SPLASH + 0.05), 'rumble')
    // 河水潑到岸上
    for (const [t, x] of [[1.85, 46], [2.0, 64], [2.15, 38]] as const) b.f({ at: t, kind: 'burst', x, y: 70, emoji: '💦', n: 5, scale: 0.8, dur: 0.45 })
    // 小魚在河底的泥巴上啪啪跳
    b.m(at0(r2(SPLASH + 0.08), 'fish', { x: 134, y: r1(84 - 0.42 * BIG) }), mv(r2(SPLASH + 0.08), 'fish', 'rotateTo', { amount: 70, dur: 0.01, pivot: 'center' }))
    for (const [t, a] of [[2.0, 5], [2.45, 4], [2.9, 4.5]] as const) {
      b.m(mv(t, 'fish', 'hop', { amount: a, dur: 0.3 }), mv(r2(t + 0.15), 'fish', 'flip'))
      b.s(t, 'tap')
    }
    // 河懸在天上：他愣住、往上看
    const HANG = 2.15
    b.m(hs(HANG, 'surprised'), mv(HANG, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(HANG + 0.05), kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.5 })
    b.m(mv(2.4, 'river', 'shake', { amount: 0.8, dur: 0.8 }))
    b.m(hs(2.8, 'scared'), mv(2.8, 'hp', 'shake', { amount: 0.8, dur: 0.4 }))
    // 河掉回來：他泡在水裡只露頭
    const FALL = 3.25
    const LAND = 3.45
    b.m(to(FALL, 'river', r2(LAND - FALL), { x: RX, y: RY }, { ease: 'in' }))
    b.m(at0(r2(LAND - 0.02), 'fish', { x: 132, y: 84 }), mv(LAND, 'fish', 'vanish', { dur: 0.01 }))
    b.m(hs(LAND, 'soak'), mv(LAND, 'hp', 'flip'), to(LAND, 'hp', 0.2, { x: FX, y: SOAK_Y }, { ease: 'out' }))
    b.f({ at: LAND, kind: 'burst', x: FX - 6, y: WATER - 8, emoji: 'prop:splash', n: 1, scale: 2.8, dur: 0.45 })
    b.c({ at: LAND, dur: 0.35, do: 'shake', amount: 1 })
    b.s(FALL, 'whoosh').s(LAND, 'splash')
    // 黑黑的泥巴在水面化開一圈，他越來越白
    // 小泥團一圈一圈從他身邊往外散開、越來越淡、越來越少
    for (const [t, n, k] of [[3.7, 8, 1.6], [3.95, 7, 1.35], [4.2, 6, 1.1], [4.45, 5, 0.85]] as const) {
      b.f({ at: t, kind: 'burst', x: FX, y: r1(WATER - 3), emoji: 'prop:mud', n, scale: k, dur: 0.55 })
    }
    b.f({ at: 3.8, kind: 'burst', x: FX, y: WATER - 6, emoji: '🫧', n: 5, scale: 0.8, dur: 0.6 })
    b.f({ at: 4.3, kind: 'burst', x: FX, y: WATER - 6, emoji: '🫧', n: 5, scale: 0.8, dur: 0.6 })
    b.s(3.8, 'bubble').s(4.3, 'bubble')
    b.tint(3.95, MUD[1]).tint(4.3, MUD[0]).tint(4.65, '')
    for (let t = 3.75; t < 4.8; t = r2(t + 0.3)) b.m(mv(t, 'hp', 'tilt', { amount: 6, dur: 0.28 }))
    // 乾乾淨淨地浮起來，仰躺漂著
    const UP2 = 4.9
    b.m(hs(UP2, 'float'), to(UP2, 'hp', 0.3, { x: FX, y: FLOAT_Y }, { ease: 'back' }))
    b.f({ at: UP2, kind: 'burst', x: FX, y: FLOAT_Y - 4, emoji: '✨', n: 8, scale: 1.1, dur: 0.7 })
    b.f({ at: r2(UP2 + 0.3), kind: 'pop', actor: 'hp', emoji: '💕', dur: 0.6 })
    b.s(UP2, 'blip')
    for (let t = r2(UP2 + 0.3), i = 0; t < 5.9; t = r2(t + 0.4), i++) b.m(mv(t, 'hp', 'rotateTo', { amount: i % 2 ? -10 : 10, dur: 0.38, pivot: 'center' }))
    b.c(frame(3.5, 0.6, around(1.7, { x: FX - 4, y: 58 })))
    b.say(0.3, '是河！河馬一跳，河水都飛上天了！')
    return scene({ duration: 6.0, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 是茶！茶好熱，河馬變紅了！——天上掉下一個好大的茶碗（咚！冒著熱氣）；他開心地縮成球跳進去，太重了，茶從碗裡噴出來；
  // 他閉眼好舒服——熱氣越冒越多，滿頭大汗，整隻燙紅了，跳出來大哭亂跳；茶碗被他踢翻滾出畫面；他慢慢涼下來，還是黑黑的（W1）
  'wash:茶': (() => {
    const b = base(new Bag(POSE0))
    // 茶碗從天上掉下來
    b.m(mv(0.05, 'bowl', 'drop', { dur: 0.35 }))
    for (const [id, t] of [['steamL', 0.4], ['steamR', 0.5]] as const) {
      b.m(mv(t, id, 'pop', { dur: 0.2 }))
      for (let u = r2(t + 0.3), i = 0; u < 3.1; u = r2(u + 0.35), i++) b.m(mv(u, id, 'tilt', { amount: i % 2 ? -8 : 8, dur: 0.33 }))
      b.m(mv(3.15, id, 'vanish', { dur: 0.2 }))
    }
    b.f({ at: 0.35, kind: 'puff', actor: 'bowl', dur: 0.4 })
    b.c({ at: 0.35, dur: 0.25, do: 'shake', amount: 0.7 })
    b.s(0.05, 'whoosh').s(0.35, 'bonk')
    b.m(hs(0.4, 'surprised'), mv(0.4, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    // 縮成球跳進去
    const JUMP = 0.85
    const IN = 1.3
    b.m(hs(0.7, 'happy'), mv(0.7, 'hp', 'squash', { amount: 0.2, dur: 0.15 }))
    b.m(hs(JUMP, 'cannonball'), to(JUMP, 'hp', r2(IN - JUMP), { x: TEA_X, y: IN_TEA_Y }, { arc: 16, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 太重了：茶從碗裡噴出來
    b.m(hs(IN, 'smug'), mv(IN, 'hp', 'squash', { amount: 0.12, dur: 0.2 }), mv(IN, 'bowl', 'squash', { amount: 0.12, dur: 0.2 }))
    for (const id of ['teaL', 'teaR']) b.m(mv(IN, id, 'pop', { dur: 0.1 }), mv(r2(IN + 0.4), id, 'vanish', { dur: 0.15 }))
    b.f({ at: IN, kind: 'burst', x: TEA_X, y: 48, emoji: '💦', n: 7, scale: 1.2, dur: 0.5 })
    b.c({ at: IN, dur: 0.25, do: 'shake', amount: 0.6 })
    b.s(IN, 'splash')
    // 好舒服——熱氣越冒越多，滿頭大汗
    b.m(mv(1.6, 'hp', 'tilt', { amount: -5, dur: 0.4 }))
    b.f({ at: 1.55, kind: 'burst', x: TEA_X, y: 38, emoji: '♨️', n: 3, scale: 0.8, dur: 0.6 })
    b.f({ at: 1.9, kind: 'sweat', actor: 'hp', dur: 0.7 })
    b.f({ at: 2.0, kind: 'burst', x: TEA_X, y: 34, emoji: '♨️', n: 5, scale: 1.1, dur: 0.6 })
    b.tint(1.85, RED1)
    b.m(hs(2.1, 'surprised'), mv(2.1, 'hp', 'hop', { amount: 1.5, dur: 0.2 }))
    b.tint(2.25, RED)
    b.f({ at: 2.3, kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.45 })
    for (let t = 2.3; t < 2.7; t = r2(t + 0.1)) b.m(mv(t, 'hp', 'shake', { amount: 0.7, dur: 0.09 }))
    b.s(2.1, 'hic')
    // 跳出來，大哭亂跳
    const OUT = 2.75
    const DOWN = 3.15
    const LX = 62
    b.m(hs(OUT, 'surprised'), to(OUT, 'hp', r2(DOWN - OUT), { x: LX, y: G }, { arc: 20, ease: 'linear' }))
    b.f({ at: OUT, kind: 'burst', x: TEA_X, y: 46, emoji: '♨️', n: 4, scale: 1, dur: 0.5 })
    b.s(OUT, 'boing')
    // 燙得亂跳：一下哭、一下抱著自己、一下跳好高
    for (const [t, dx, pose, a] of [[3.25, -5, 'cry', 6], [3.6, 4, 'scared', 4], [3.95, -3, 'cry', 7]] as const) {
      b.m(hs(t, pose), mv(t, 'hp', 'hop', { amount: a, dur: 0.3 }), to(t, 'hp', 0.3, { x: LX + dx, y: G }))
      b.f({ at: t, kind: 'burst', x: LX + dx, y: 64, emoji: '♨️', n: 3, scale: 0.8, dur: 0.4 })
      b.s(t, 'boing')
    }
    // 茶碗被他踢翻，滾出畫面
    b.m(mv(OUT, 'bowl', 'tilt', { amount: 12, dur: 0.3 }), mv(3.2, 'bowl', 'rotateTo', { amount: -320, dur: 0.85, ease: 'in' }), to(3.2, 'bowl', 0.85, { x: -40, y: TEA_Y }, { ease: 'in' }))
    b.m(at0(3.2, 'teaL', { x: TEA_X - 18, y: 58 }), mv(3.25, 'teaL', 'pop', { dur: 0.1 }), mv(3.6, 'teaL', 'vanish', { dur: 0.15 }))
    b.s(3.2, 'slide')
    // 涼下來，還是黑黑的；走回泥巴那裡想
    b.m(hs(4.35, 'dizzy'))
    b.f({ at: 4.35, kind: 'burst', x: LX, y: 58, emoji: '💨', n: 4, scale: 0.8, dur: 0.5 })
    b.tint(4.45, RED1).tint(4.75, MUD[2])
    b.m(hs(4.85, 'walk'), to(4.85, 'hp', 0.4, { x: HX, y: G }))
    b.m(hs(5.25, 'ponder'), mv(5.25, 'hp', 'tilt', { amount: 6, dur: 0.45 }))
    b.c(frame(0.05, 0.4, view(1.55, 0, 26)), frame(4.6, 0.5, FB))
    b.say(0.5, '是茶！茶好熱，河馬變紅了！')
    return scene({ duration: 5.85, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 是沙！沙裡沒有水，河馬變黃了！——一大堆沙冒出來；他縮成球撲進去，沙堆被他坐扁；他在沙裡搓呀搓，只搓出一團一團的灰，
  // 越搓越黃，變成一隻沙河馬；想噴水沖掉，嘴巴噴出來的也是沙，淋了自己一頭；甩一甩，沙飛光了，還是黑黑的（W1）
  'wash:沙': (() => {
    const b = base(new Bag(POSE0))
    b.m(mv(0.05, 'sand', 'pop', { dur: 0.25 }))
    b.f({ at: 0.1, kind: 'puff', actor: 'sand', dur: 0.4 })
    b.s(0.05, 'poof')
    b.m(hs(0.3, 'surprised'), mv(0.3, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    // 縮成球撲進去：沙堆被他坐扁
    const JUMP = 0.95
    const IN = 1.45
    b.m(hs(0.75, 'happy'), mv(0.75, 'hp', 'squash', { amount: 0.2, dur: 0.15 }))
    b.m(hs(JUMP, 'cannonball'), to(JUMP, 'hp', r2(IN - JUMP), { x: SAND_X, y: IN_SAND_Y }, { arc: 18, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    b.m(hs(IN, 'sit'), mv(IN, 'sand', 'stretchTo', { amount: SAND_W, dur: 0.12, ease: 'out' }))
    b.f({ at: IN, kind: 'burst', x: SAND_X, y: 52, emoji: 'prop:sand-pile', n: 8, scale: 1.4, dur: 0.55 })
    b.f({ at: IN, kind: 'puff', x: SAND_X, y: 74, dur: 0.5 })
    b.c({ at: IN, dur: 0.3, do: 'shake', amount: 0.8 })
    b.s(IN, 'bonk')
    // 搓呀搓：只有一團一團的灰，越搓越黃
    for (const [t, i] of [[1.75, 0], [2.05, 1], [2.35, 2]] as const) {
      b.m(mv(t, 'hp', 'shake', { amount: 1, dur: 0.25 }), mv(t, 'hp', 'hop', { amount: 1.2, dur: 0.2 }))
      b.f({ at: t, kind: 'burst', x: SAND_X + (i % 2 ? 8 : -8), y: 50, emoji: '💨', n: 3, scale: 0.7, dur: 0.4 })
      b.s(t, 'slide')
    }
    b.tint(1.85, SAND[0]).tint(2.25, SAND[1])
    b.m(hs(2.55, 'smug'), mv(2.55, 'hp', 'squash', { amount: -0.06, dur: 0.3 }))
    b.f({ at: 2.6, kind: 'burst', x: SAND_X, y: 40, emoji: '✨', n: 4, scale: 0.6, dur: 0.4 })
    // 想噴水沖掉：噴出來的也是沙
    const SPOUT = 3.0
    spoutOn(b, SPOUT)
    b.f({ at: r2(SPOUT + 0.05), kind: 'fountain', ...hp(0.47, 0.08, SAND_X, IN_SAND_Y, SPOUT_K), emoji: 'prop:sand-pile', n: 8, dur: 0.9 })
    b.s(SPOUT, 'whoosh')
    b.m(mv(SPOUT, 'hp', 'squash', { amount: -0.08, dur: 0.3 }))
    b.f({ at: 3.55, kind: 'burst', ...hp(0.5, 0.45, SAND_X, IN_SAND_Y, SPOUT_K), emoji: 'prop:sand-pile', n: 6, scale: 1, dur: 0.45 })
    spoutOff(b, 3.65, 'dizzy')
    b.f({ at: 3.7, kind: 'dizzy', actor: 'hp', dur: 0.6 })
    b.s(3.6, 'plop')
    // 甩一甩：沙飛光了，還是黑黑的
    const SHAKE = 4.3
    b.m(hs(SHAKE, 'scared'), mv(SHAKE, 'hp', 'shake', { amount: 1.6, dur: 0.45 }))
    b.f({ at: r2(SHAKE + 0.1), kind: 'burst', x: SAND_X, y: 52, emoji: 'prop:sand-pile', n: 10, scale: 1.5, dur: 0.55 })
    b.m(mv(r2(SHAKE + 0.1), 'sand', 'vanish', { dur: 0.3 }))
    b.tint(r2(SHAKE + 0.2), MUD[2])
    b.s(SHAKE, 'poof')
    b.m(hs(4.85, 'angry'), mv(4.85, 'hp', 'hop', { amount: 2.5, dur: 0.22 }), to(4.85, 'hp', 0.2, { x: SAND_X + 2, y: G }))
    b.m(hs(5.2, 'walk'), mv(5.2, 'hp', 'flip'), to(5.2, 'hp', 0.55, { x: HX, y: G }))
    b.m(hs(5.75, 'ponder'), mv(5.75, 'hp', 'flip'), mv(5.75, 'hp', 'tilt', { amount: 6, dur: 0.45 }))
    b.c(frame(0.05, 0.4, view(1.55, 0, 24)), frame(5.1, 0.5, FB))
    b.say(0.45, '是沙！沙裡沒有水，河馬變黃了！')
    return scene({ duration: 6.35, bg: BG, actors: W1(), ...b.out(), camera: [start(FB), ...b.out().camera] })
  })(),

  // 河馬不黑了！他用嘴噴水，好好玩！——他仰躺漂著，翻身站在河裡，乾乾淨淨、比個讚；吸一口水，從嘴巴噴出一道噴泉，水落下來淋了自己一頭，
  // 笑；再噴一次更高，把自己都頂起來；落回水裡，朝岸上一指（W2）
  clean: (() => {
    const b = base(new Bag(POSE0))
    b.f({ at: 0.1, kind: 'burst', x: FX, y: FLOAT_Y - 4, emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.m(mv(0.1, 'hp', 'tilt', { amount: 10, dur: 0.35, pivot: 'center' }))
    // 翻身站起來：比個讚
    const UP1 = 0.5
    b.m(hs(UP1, 'happy'), mv(UP1, 'hp', 'rotateTo', { amount: 0, dur: 0.01, pivot: 'center' }), to(UP1, 'hp', 0.3, { x: HX2, y: HY2 }, { ease: 'back' }))
    b.f({ at: UP1, kind: 'burst', x: HX2, y: WATER - 8, emoji: 'prop:splash', n: 1, scale: 1.8, dur: 0.4 })
    b.s(UP1, 'splash')
    b.m(hs(0.95, 'show'), mv(0.95, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    b.f({ at: 1.0, kind: 'burst', x: HX2, y: 50, emoji: '✨', n: 6, scale: 0.9, dur: 0.5 })
    b.s(0.95, 'blip')
    // 吸一口水，噴出一道噴泉
    b.m(hs(1.45, 'cave-inhale'), mv(1.45, 'hp', 'squash', { amount: -0.08, dur: 0.3 }))
    b.f({ at: 1.5, kind: 'burst', ...hp(0.4, 0.2, HX2, HY2), emoji: '💧', n: 4, scale: 0.6, dur: 0.35 })
    b.s(1.45, 'gulp')
    const SP1 = 1.85
    spoutOn(b, SP1)
    b.f({ at: r2(SP1 + 0.1), kind: 'fountain', ...hp(0.47, 0.1, HX2, HY2, SPOUT_K), n: 8, dur: 0.8 })
    b.s(SP1, 'whoosh')
    // 水落下來淋了自己一頭
    b.f({ at: 2.4, kind: 'rain', x: HX2 + 8, y: 36, n: 8, dur: 0.6 })
    spoutOff(b, 2.55, 'laugh')
    for (let t = 2.6; t < 3.0; t = r2(t + 0.13)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.12 }))
    b.s(2.55, 'hic')
    // 再噴一次更高：把自己都頂起來
    const SP2 = 3.05
    spoutOn(b, SP2)
    b.m(to(SP2, 'hp', 0.3, { x: HX2, y: HY2 - 6 }, { ease: 'out' }), to(r2(SP2 + 0.45), 'hp', 0.2, { x: HX2, y: HY2 }, { ease: 'in' }))
    b.f({ at: r2(SP2 + 0.1), kind: 'fountain', ...hp(0.47, 0.1, HX2, HY2 - 6, SPOUT_K), n: 10, scale: 1.3, dur: 0.8 })
    b.s(SP2, 'whoosh')
    spoutOff(b, r2(SP2 + 0.65), 'happy')
    b.f({ at: r2(SP2 + 0.65), kind: 'burst', x: HX2, y: WATER - 6, emoji: '💦', n: 6, scale: 1, dur: 0.45 })
    b.s(r2(SP2 + 0.65), 'splash')
    // 朝岸上一指：誰也要洗？
    const PT = 4.3
    b.m(hs(PT, 'point'), mv(PT, 'hp', 'hop', { amount: 2.5, dur: 0.22 }))
    b.s(PT, 'blip')
    b.c(frame(0.3, 0.6, view(1.35, 42, 13)), frame(4.1, 0.5, FW2))
    b.say(0.3, '河馬不黑了！他用嘴噴水，好好玩！')
    return scene({
      duration: 4.95, bg: BG,
      actors: W1({ hp: { emoji: H('float'), x: FX, y: FLOAT_Y, tint: undefined } }),
      ...b.out(), camera: [start(around(1.7, { x: FX - 4, y: 58 })), ...b.out().camera],
    })
  })(),

  // 是豹！豹怕水，跳到河馬的頭上了！——小豹衝到岸上煞車、插腰亮相；河馬一噴，豹濕答答發抖——豹怕水，一跳跳到河馬的頭上；
  // 河馬張開手保持平衡，豹抱胸生悶氣；河馬再噴，噴泉把豹頂上天，豹反而玩得好開心；落回他頭上，一起笑
  'who:豹': (() => {
    const b = base(new Bag(POSE0))
    appear(b, 0.05, 'leo', onto('leo', 'leopard-run', 10, 78))
    b.m(to(0.05, 'leo', 0.4, onto('leo', 'leopard-run', LEO_X, 78), { ease: 'out' }))
    b.s(0.05, 'whoosh')
    b.ps(0.45, 'leo', 'leopard-brake')
    b.m(at0(0.45, 'leo', onto('leo', 'leopard-brake', LEO_X, 78)))
    b.f({ at: 0.45, kind: 'burst', x: LEO_X + 8, y: 74, emoji: 'prop:dust-dash', n: 1, scale: 0.9, dur: 0.35 })
    b.s(0.45, 'slide')
    b.ps(0.75, 'leo', 'leopard')
    b.m(at0(0.75, 'leo', onto('leo', 'leopard', LEO_X, 78)), mv(0.75, 'leo', 'hop', { amount: 2, dur: 0.2 }))
    // 河馬一噴：豹濕答答
    b.m(hs(0.95, 'cave-inhale'), mv(0.95, 'hp', 'squash', { amount: -0.08, dur: 0.25 }))
    const SPRAY = 1.25
    const MOUTH = hp(0.1, 0.38, HX2, HY2)
    b.m(hs(SPRAY, 'cave'), to(SPRAY, 'hp', 0.1, { x: HX2 + 1, y: HY2 }))
    jet(b, SPRAY, 0.5, MOUTH, { x: LEO_X + 2, y: 64 })
    b.s(SPRAY, 'splash')
    const HIT = r2(SPRAY + 0.08)
    b.f({ at: HIT, kind: 'burst', x: LEO_X, y: 62, emoji: 'prop:splash', n: 1, scale: 1.3, dur: 0.4 })
    b.f({ at: r2(HIT + 0.1), kind: 'burst', x: LEO_X, y: 62, emoji: '💦', n: 6, scale: 0.9, dur: 0.45 })
    b.ps(HIT, 'leo', 'leopard-wet')
    b.m(at0(HIT, 'leo', onto('leo', 'leopard-wet', LEO_X, 78)))
    for (let t = r2(HIT + 0.1); t < 1.95; t = r2(t + 0.12)) b.m(mv(t, 'leo', 'shake', { amount: 0.8, dur: 0.11 }))
    // 豹怕水：一跳跳到河馬的頭上
    const HEAD = hp(0.45, 0.11, HX2, HY2)
    b.ps(2.0, 'leo', 'leopard-brake')
    b.m(mv(2.0, 'leo', 'hop', { amount: 3, dur: 0.2 }))
    b.f({ at: 2.0, kind: 'pop', actor: 'leo', emoji: '❗', dur: 0.4 })
    b.s(2.0, 'boing')
    const LEAP = 2.2
    const ON = 2.65
    b.ps(LEAP, 'leo', 'leopard-run')
    b.m(to(LEAP, 'leo', r2(ON - LEAP), onto('leo', 'leopard-run', HEAD.x, HEAD.y), { arc: 20, ease: 'linear' }))
    b.m(hs(2.4, 'balance'))
    b.ps(ON, 'leo', 'leopard-sit')
    b.m(at0(ON, 'leo', onto('leo', 'leopard-sit', HEAD.x, r2(HEAD.y + 4))), mv(ON, 'leo', 'squash', { amount: 0.2, dur: 0.15 }))
    b.m(to(ON, 'hp', 0.15, { x: HX2, y: HY2 + 2 }, { ease: 'out' }), mv(ON, 'hp', 'squash', { amount: 0.1, dur: 0.2 }))
    b.f({ at: ON, kind: 'burst', x: HX2, y: WATER - 4, emoji: '💦', n: 5, scale: 0.8, dur: 0.4 })
    b.s(ON, 'plop')
    // 張開手保持平衡、豹抱胸生悶氣
    for (let t = 2.9, i = 0; t < 3.5; t = r2(t + 0.2), i++) {
      const a = i % 2 ? -1 : 1
      b.m(mv(t, 'hp', 'tilt', { amount: 4 * a, dur: 0.19 }), mv(t, 'leo', 'tilt', { amount: 9 * a, dur: 0.19 }))
    }
    b.f({ at: 3.0, kind: 'pop', actor: 'leo', emoji: '💢', dur: 0.5, scale: 0.7 })
    // 再噴：噴泉把豹頂上天，豹玩得好開心
    const SP = 3.55
    const TOP = hp(0.47, 0.12, HX2, HY2 + 6, SPOUT_K)
    spoutOn(b, SP)
    b.ps(SP, 'leo', 'leopard-splat')
    b.m(to(SP, 'leo', 0.3, onto('leo', 'leopard-splat', TOP.x, TOP.y), { ease: 'out' }))
    b.s(SP, 'whoosh')
    b.ps(3.95, 'leo', 'leopard-happy')
    b.m(at0(3.95, 'leo', onto('leo', 'leopard-happy', TOP.x, TOP.y)))
    for (let t = 4.0; t < 4.75; t = r2(t + 0.25)) b.m(mv(t, 'leo', 'hop', { amount: 2.5, dur: 0.24 }))
    b.f({ at: 4.05, kind: 'pop', actor: 'leo', emoji: '💕', dur: 0.6, scale: 0.8 })
    b.s(4.0, 'cheer')
    // 落回他頭上，一起笑
    const DOWN = 4.85
    const HEAD2 = hp(0.45, 0.07, HX2, HY2 + 2)
    spoutOff(b, DOWN, 'laugh')
    b.m(to(DOWN, 'leo', 0.2, onto('leo', 'leopard-happy', HEAD2.x, HEAD2.y + 3), { ease: 'in' }), mv(r2(DOWN + 0.2), 'leo', 'squash', { amount: 0.2, dur: 0.15 }))
    b.f({ at: DOWN, kind: 'burst', x: HX2, y: WATER - 6, emoji: '💦', n: 6, scale: 1, dur: 0.45 })
    b.s(DOWN, 'splash')
    for (let t = 5.15; t < 6.1; t = r2(t + 0.3)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.25 }), mv(r2(t + 0.08), 'leo', 'hop', { amount: 1.8, dur: 0.22 }))
    b.c(frame(3.4, 0.45, view(1.3, 40, 2)), frame(DOWN, 0.4, around(1.6, { x: 106, y: 50 })))
    b.say(0.45, '是豹！豹怕水，跳到河馬的頭上了！')
    return scene({ duration: 6.2, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是爸爸！爸爸也跳到河裡了！——爸爸走到岸上，插腰笑；河馬一噴，爸爸一身水、嚇一跳；爸爸秀秀肌肉、蹲低，
  // 一跳跳進河裡——撲通！水花把河馬彈上天，轉一圈落回河裡；兩個一起在河裡笑，河馬再噴一道噴泉淋大家
  'who:爸': (() => {
    const b = base(new Bag(POSE0))
    b.m(at0(0.03, 'dad', { x: 14, y: DAD_G }), mv(0.05, 'dad', 'pop', { dur: 0.05 }), to(0.05, 'dad', 0.5, { x: DAD_X, y: DAD_G }, { ease: 'out' }))
    b.s(0.05, 'tap')
    b.m(mv(0.6, 'dad', 'hop', { amount: 1.5, dur: 0.2 }))
    // 河馬一噴：爸爸一身水
    const SPRAY = 0.8
    const MOUTH = hp(0.1, 0.38, HX2, HY2)
    b.m(hs(SPRAY, 'cave'), mv(SPRAY, 'hp', 'squash', { amount: -0.06, dur: 0.2 }))
    jet(b, SPRAY, 0.45, MOUTH, { x: DAD_X + 2, y: 58 })
    b.s(SPRAY, 'splash')
    const HIT = r2(SPRAY + 0.08)
    b.f({ at: HIT, kind: 'burst', x: DAD_X, y: 56, emoji: 'prop:splash', n: 1, scale: 1.4, dur: 0.4 })
    b.f({ at: r2(HIT + 0.1), kind: 'burst', x: DAD_X, y: 54, emoji: '💦', n: 7, scale: 1, dur: 0.5 })
    b.m(mv(HIT, 'dad', 'swap', { emoji: 'hero:eric/surprised' }), mv(HIT, 'dad', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: r2(HIT + 0.2), kind: 'sweat', actor: 'dad', dur: 0.6 })
    b.m(hs(1.05, 'laugh'))
    for (let t = 1.1; t < 1.7; t = r2(t + 0.15)) b.m(mv(t, 'hp', 'shake', { amount: 0.5, dur: 0.14 }))
    b.s(1.1, 'hic')
    // 秀秀肌肉、蹲低，一跳跳進河裡
    b.m(mv(1.35, 'dad', 'swap', { emoji: 'hero:eric/smug' }), mv(1.35, 'dad', 'hop', { amount: 1.5, dur: 0.2 }))
    b.f({ at: 1.4, kind: 'burst', actor: 'dad', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    b.s(1.35, 'blip')
    b.m(mv(1.75, 'dad', 'swap', { emoji: 'hero:eric/sneak' }), mv(1.75, 'dad', 'squash', { amount: 0.15, dur: 0.2 }))
    const JUMP = 1.95
    const IN = 2.45
    const DAD_IN: Vec = { x: 95, y: r1(85 - 0.46 * DAD_S) }
    b.m(mv(JUMP, 'dad', 'swap', { emoji: 'hero:eric/jump' }), to(JUMP, 'dad', r2(IN - JUMP), DAD_IN, { arc: 24, ease: 'linear' }))
    b.s(JUMP, 'whoosh')
    // 撲通！水花把河馬彈上天
    b.f({ at: IN, kind: 'burst', x: DAD_IN.x, y: WATER - 8, emoji: 'prop:splash', n: 1, scale: 2.6, dur: 0.45 })
    b.f({ at: r2(IN + 0.05), kind: 'burst', x: DAD_IN.x + 8, y: 50, emoji: '💦', n: 9, scale: 1.4, dur: 0.55 })
    b.c({ at: IN, dur: 0.35, do: 'shake', amount: 1.1 })
    b.s(IN, 'splash')
    const LX = 126
    b.m(hs(IN, 'surprised'), to(IN, 'hp', 0.35, { x: LX - 4, y: HY2 - 20 }, { ease: 'out' }), mv(IN, 'hp', 'spin', { times: 1, dur: 0.6, pivot: 'center' }))
    b.m(to(r2(IN + 0.38), 'hp', 0.3, { x: LX, y: HY2 }, { ease: 'in' }))
    b.f({ at: r2(IN + 0.1), kind: 'pop', actor: 'hp', emoji: '❗', dur: 0.4 })
    const LAND = r2(IN + 0.68)
    b.m(hs(LAND, 'laugh'), mv(LAND, 'hp', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: LAND, kind: 'burst', x: LX, y: WATER - 8, emoji: 'prop:splash', n: 1, scale: 1.8, dur: 0.4 })
    b.s(LAND, 'splash')
    // 兩個一起在河裡笑，河馬再噴一道噴泉淋大家
    for (let t = r2(LAND + 0.1); t < 3.9; t = r2(t + 0.25)) b.m(mv(t, 'dad', 'hop', { amount: 1.5, dur: 0.22 }))
    const SP = 3.85
    spoutOn(b, SP)
    b.f({ at: r2(SP + 0.1), kind: 'fountain', ...hp(0.47, 0.1, LX, HY2, SPOUT_K), n: 10, scale: 1.4, dur: 0.9 })
    b.s(SP, 'whoosh')
    b.f({ at: 4.35, kind: 'rain', x: DAD_IN.x + 10, y: 34, n: 8, dur: 0.6 })
    b.f({ at: 4.4, kind: 'pop', actor: 'dad', emoji: '💕', dur: 0.6 })
    spoutOff(b, 4.6, 'happy')
    b.s(4.6, 'cheer')
    b.m(mv(4.65, 'hp', 'hop', { amount: 2, dur: 0.25 }), mv(4.65, 'dad', 'hop', { amount: 1.8, dur: 0.22 }))
    // 爸爸潑水回去：河馬被潑到臉、眨眼一縮，又笑；兩個一起在水裡上下彈
    const SPLASH = 4.95
    const FACE = hp(0.35, 0.32, LX, HY2)
    b.m(mv(r2(SPLASH - 0.1), 'dad', 'swap', { emoji: 'hero:eric/push' }), mv(r2(SPLASH - 0.1), 'dad', 'squash', { amount: 0.1, dur: 0.15 }))
    b.f(waterJet(SPLASH, 0.24, (where) => { const p = where('dad'); return { x: p.x + 8, y: p.y + 2 } }, FACE, 3, { grow: 0.1 }))
    b.f({ at: r2(SPLASH + 0.12), kind: 'burst', x: FACE.x, y: FACE.y, emoji: 'prop:splash', n: 1, scale: 1.1, dur: 0.35 })
    b.f({ at: r2(SPLASH + 0.15), kind: 'burst', x: FACE.x, y: FACE.y, emoji: '💦', n: 5, scale: 0.7, dur: 0.4 })
    b.s(SPLASH, 'splash')
    b.m(hs(r2(SPLASH + 0.12), 'surprised'), mv(r2(SPLASH + 0.12), 'hp', 'squash', { amount: -0.12, dur: 0.2 }), mv(r2(SPLASH + 0.12), 'hp', 'shake', { amount: 0.6, dur: 0.2 }))
    b.m(hs(5.3, 'laugh'), mv(5.3, 'dad', 'swap', { emoji: 'hero:eric/happy' }))
    b.s(5.3, 'cheer')
    for (const t of [5.3, 5.5]) b.m(mv(t, 'hp', 'hop', { amount: 2.5, dur: 0.2 }), mv(r2(t + 0.05), 'dad', 'hop', { amount: 2, dur: 0.18 }))
    b.c(frame(1.85, 0.45, view(1.25, 40, 6)), frame(3.3, 0.5, view(1.3, 52, 10)))
    b.say(0.5, '是爸爸！爸爸也跳到河裡了！')
    return scene({ duration: 5.75, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),

  // 是天！黑黑的雲變白了！——鏡頭往天上看：一朵黑黑的烏雲飄過來，臭著臉；河馬往天上噴，烏雲被噴得一身水、嚇得鼓起臉，
  // 啵一下洗成白白的雲、笑了；白雲滴下一陣雨給河馬沖，他張嘴接雨；天上出了一道彩虹，一起笑
  'who:天': (() => {
    const b = base(new Bag(POSE0))
    b.c(frame(0.05, 0.45, FUP))
    b.m(mv(0.05, 'cloud', 'pop', { dur: 0.05 }), to(0.05, 'cloud', 0.6, CLOUD, { ease: 'out' }))
    b.s(0.05, 'whoosh')
    b.m(mv(0.7, 'cloud', 'tilt', { amount: 6, dur: 0.3 }), mv(1.0, 'cloud', 'tilt', { amount: -6, dur: 0.3 }))
    b.m(hs(0.3, 'surprised'), mv(0.3, 'hp', 'hop', { amount: 2, dur: 0.2 }))
    // 往天上噴
    b.m(hs(0.85, 'cave-inhale'), mv(0.85, 'hp', 'squash', { amount: -0.08, dur: 0.25 }))
    b.s(0.85, 'gulp')
    const SP = 1.2
    spoutOn(b, SP)
    b.f(waterJet(r2(SP + 0.05), 0.7, (where) => { const p = where('hp'); return { x: p.x - 1, y: p.y - 20 } }, { x: CLOUD.x, y: 26 }, 3.8))
    b.s(SP, 'whoosh')
    // 烏雲被噴得一身水，鼓起臉
    const HIT = 1.35
    b.m(mv(HIT, 'cloud', 'swap', { emoji: 'prop:cloud-scared' }))
    b.f({ at: HIT, kind: 'burst', x: CLOUD.x, y: 24, emoji: 'prop:splash', n: 1, scale: 1.4, dur: 0.4 })
    for (const t of [1.45, 1.75]) b.f({ at: t, kind: 'burst', x: CLOUD.x, y: 16, emoji: '💦', n: 6, scale: 1, dur: 0.4 })
    for (let t = 1.4; t < 2.0; t = r2(t + 0.12)) b.m(mv(t, 'cloud', 'shake', { amount: 1, dur: 0.11 }))
    b.s(HIT, 'splash')
    // 啵！洗成白白的雲
    const WHITE = 2.05
    b.m(mv(WHITE, 'cloud', 'swap', { emoji: 'prop:cloud-happy' }), mv(WHITE, 'cloud', 'squash', { amount: -0.15, dur: 0.25 }))
    b.f({ at: WHITE, kind: 'burst', x: CLOUD.x, y: 16, emoji: '✨', n: 8, scale: 1.2, dur: 0.6 })
    b.s(WHITE, 'poof')
    spoutOff(b, 2.2, 'surprised')
    // 白雲滴下一陣雨給河馬沖，他張嘴接雨
    for (const t of [2.5, 2.8, 3.1, 3.4]) b.f({ at: t, kind: 'rain', x: CLOUD.x + 2, y: 28, n: 6, dur: 0.6 })
    b.m(hs(2.6, 'yawn'), mv(2.6, 'hp', 'hop', { amount: 2, dur: 0.22 }))
    b.s(2.6, 'gulp')
    b.m(mv(2.6, 'cloud', 'hop', { amount: 1.5, dur: 0.3 }), mv(3.0, 'cloud', 'hop', { amount: 1.5, dur: 0.3 }))
    // 天上出了一道彩虹，一起笑
    const BOW = 3.4
    b.m(mv(BOW, 'rainbow', 'pop', { dur: 0.35 }))
    b.f({ at: BOW, kind: 'burst', x: 70, y: 28, emoji: '✨', n: 8, scale: 1.2, dur: 0.6 })
    b.s(BOW, 'cheer')
    b.m(hs(3.6, 'laugh'))
    for (let t = 3.7; t < 4.9; t = r2(t + 0.3)) b.m(mv(t, 'hp', 'shake', { amount: 0.6, dur: 0.25 }), mv(r2(t + 0.1), 'cloud', 'hop', { amount: 1.5, dur: 0.25 }))
    b.m(hs(4.3, 'happy'), mv(4.3, 'hp', 'hop', { amount: 3, dur: 0.25 }))
    b.say(0.5, '是天！黑黑的雲變白了！')
    return scene({ duration: 5.1, bg: BG, actors: W2(), ...b.out(), camera: [start(FW2), ...b.out().camera] })
  })(),
}

export default scenes
