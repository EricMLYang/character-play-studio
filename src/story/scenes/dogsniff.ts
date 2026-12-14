import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小偷變變變：「警犬和小偷」的續集（狗狗警長 hero:sheriff ＋ 貓小偷 hero:burglar）。傍晚的街上（橘粉色的天、城市、淺褐色人行道），
// 路邊一個銀色垃圾桶。小偷很會躲，警犬的鼻子很會找，可是小偷每次都是自己露餡。
//
// 小偷偷了警犬的蛋糕！——警犬捧著大蛋糕流口水；小偷踮腳溜過來，趁他張大嘴一把搶走（他咬到空氣），跑到垃圾桶邊掀開蓋子把蛋糕丟進去，
//   蓋子一蓋，摀嘴偷笑；警犬氣得跺腳吹哨子。
// 警犬的鼻子聞到小偷了！——小偷閉眼裝沒事；警犬彎腰順著味道（黃色的味道線從小偷身上飄過來）一路聞過去，鼻子碰到他的肚子——
//   兩個對看一眼，警犬跳回來一指，小偷嚇到發抖（W1）。
// 小偷說，變＿（全部都要；都是舉手一喊、砰一團煙，變成那樣東西，可是頭和白襪子腳露在外面；警犬先愣一下，然後那樣東西自己的樣子讓他露餡）：
//   木：變成一棵大樹，頭在樹葉中間、腳在樹下。警犬聞一聞樹幹，忽然好急，夾著腿跳兩下，抬起一隻腳對著樹——樹上的臉嚇到眼睛瞪大，
//     大樹踩著兩隻腳咻地跑出畫面；警犬抬著腳愣住，氣得跺腳；小偷踮腳溜回來（W1）。
//   牛：變成一頭乳牛，牛臉換成小偷的臉。警犬好開心，捧一大把菜葉餵牛：小偷只好咬一大口，嚼一嚼，臉發青、抖——好苦！
//     菜葉全噴到警犬臉上，砰一聲變回來，吐著舌頭搖頭，跑回原位（W1）。
//   車：變成一台小藍車，頭從車窗探出來，兩個輪子中間是兩隻白襪子腳。警犬跳上車頂、往前一指，車子站起來（輪子離地、底下是小偷的腿），靠兩隻腳拚命跑，
//     越跑越慢、吐舌頭——咚！車子扁掉，砰一聲小偷變回來趴在地上，警犬坐在他背上；小偷鑽出來跑回原位（W1）。
// 小偷在裡面！好黑，警犬看不見！——小偷跳進垃圾桶，蓋子砰地蓋上（鏡頭跟過去）；警犬湊過去，蓋子掀開一條縫：裡面黑黑的，只有兩顆眼睛眨一眨，
//   蓋子又砰地蓋上，嚇得他一屁股坐下；爬起來跺腳，走過去叩叩敲蓋子；蓋子慢慢掀開，小偷露出眼睛偷看，警犬托著下巴想（W2）。
// 警犬說，看我的＿（有目標）：
//   牙（幫倒忙）：警犬張大嘴兇他，一顆大牙亮出來，小偷嚇得縮回去、蓋子砰地蓋上；蓋子再掀開——咦，那是蛀牙！小偷拿著牙刷跳出來，警犬張著嘴往左讓一步，
//     小偷站在兩個中間刷刷刷，牙刷碰著大牙，泡泡往外噴，
//     大牙亮晶晶，小偷鞠個躬又跳回桶裡；警犬吐泡泡（W2）。
//   心（幫倒忙）：警犬捧出一張愛心卡，小偷眼睛變愛心，從桶裡站起來伸手；警犬閉眼嘟嘴等他——小偷一把搶走愛心卡跳回去，蓋子砰地蓋上，
//     警犬親到的是垃圾桶的蓋子，皺著臉呸呸（W2）。
//   蟲（對的）：警犬手心上一隻小毛毛蟲，揮揮手；小偷嚇得發抖；毛毛蟲爬到桶上、鑽進蓋子底下——桶子狂抖，蓋子噴上天，
//     小偷從桶裡彈出來（邊飛邊縮小），掉在警犬舉高的兩手上，被高高舉著發抖；蓋子掉回桶上；毛毛蟲從蓋子底下探頭揮揮手，小偷抖得更兇（E2）。
// 蟲把蛋糕吃光了！——桶子裡咕嚕咕嚕，蓋子頂開，蛋糕冒出來、毛毛蟲跟著探頭：啊嗚三口把蛋糕吃光，越吃越胖，
//   打一個嗝噴出一顆草莓，咚地打在小偷頭上彈到地上；兩個大哭，第二個嗝把兩個吹得往後一仰再彈回來，毛毛蟲揮手，警犬哭著把小偷一下一下拋高。
// 聲音：踮腳 tap、咬空 clink、蓋子 clink／bonk、哨子 blip、變身 poof、跑 whoosh、聞 tap、吃 gulp、噴 achoo、車子扁 deflate、刷牙 bubble、嗝 hic。
//
// 站位（接戲靠這幾個數字）：警犬 size D 38、小偷 size C 48，都站在地上；警犬一律翻面朝右，小偷朝左。垃圾桶 size CAN 34 在 CANX 132。
// W1（等「小偷說，變＿」）：警犬 DX 64 point（指著小偷），小偷 TX 114 scared（背後就是垃圾桶）。鏡頭 F。
// W2（等「警犬說，看我的＿」）：警犬 DX2 100 ponder，小偷只露出頭（peek）在蓋子底下偷看，蓋子掀在 LID_UP。鏡頭 G（往右移到垃圾桶這邊）。
// E2（蟲的結尾＝最後一頁的開頭）：警犬 DX2 lift 兩手把小偷（catF，縮小的一隻）高高舉在頭上，鏡頭 G2 退一點讓兩個都在畫面裡；蓋子蓋好，毛毛蟲在桶裡。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 傍晚的街上：橘粉色的天、淺褐色的人行道 */
const BG = { top: '#FFAE8E', bottom: '#FFE6CC', floor: '#CDB592', scenery: 'city' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)

// —— 鏡頭：整本兩個固定的框（換頁時大小不會一遠一近）
const MID: Vec = { x: 80, y: 45 }
type Frame = { z: number; c: Vec }
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** 街上（x 約 20～152）：警犬、小偷、變出來的東西、垃圾桶都在 */
const F: Frame = { z: 1.22, c: { x: 86, y: 50 } }
/** 垃圾桶這邊（x 約 45～159）：警犬與垃圾桶 */
const G: Frame = { z: 1.4, c: { x: 102, y: 52 } }
/** 警犬把小偷舉過頭：退一點、往上一點，頭上的小偷才不會出畫面 */
const G2: Frame = { z: 1.3, c: { x: 104, y: 49 } }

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
  out(f: Frame) {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: [frame(-0.3, 0, f), ...by(this.camera)], cues: by(this.cues) }
  }
}
const hop = (at: number, actor: string, amount = 3, dur = 0.25): Move => ({ at, actor, do: 'hop', amount, dur })
const sq = (at: number, actor: string, amount = 0.12, dur = 0.22): Move => ({ at, actor, do: 'squash', amount, dur })
const tilt = (at: number, actor: string, amount: number, dur = 0.3): Move => ({ at, actor, do: 'tilt', amount, dur })
const shake = (at: number, actor: string, amount = 0.8, dur = 0.3): Move => ({ at, actor, do: 'shake', amount, dur })
/** 隱藏的角色在 pos 一下子出現 */
const appear = (at: number, id: string, pos: Vec): Move[] => [
  { at, actor: id, do: 'moveTo', to: pos, dur: 0.01 }, { at, actor: id, do: 'enter', from: pos, dur: 0.01 }]
/** 一起移動（東西連著頭、腳一起走） */
const together = (at: number, dur: number, parts: [string, Vec][], more: Partial<Move> = {}): Move[] =>
  parts.map(([actor, to]) => ({ at, dur, actor, do: 'moveTo', to, ...more }))

// —— 警犬（翻面朝右）
const D = 38
const DG = gy(D)
const DX0 = 46
const DX = 64
const DX2 = 100
const P = (pose: string) => `hero:sheriff/${pose}`
const ds = (at: number, pose: string): Move => ({ at, actor: 'dog', do: 'swap', emoji: P(pose) })
const dm = (at: number, dur: number, x: number, y = DG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'dog', do: 'moveTo', to: { x, y }, ...more })
/** 警犬圖上 (u, v) 那一點（圖朝左畫，翻面朝右時 u 鏡射） */
const dogPt = (u: number, v: number, x: number, y = DG, flip = true): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * D), y: r1(y + D * (v - 0.5)) })

// —— 小偷（朝左）
const C = 48
const CG = gy(C)
const TX = 114
const B = (pose: string) => `hero:burglar/${pose}`
const cs = (at: number, pose: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: B(pose) })
const cm = (at: number, dur: number, x: number, y = CG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'cat', do: 'moveTo', to: { x, y }, ...more })

// —— 垃圾桶：上下切成兩半（蓋子 lid、桶身 canB），蓋子才掀得開；小偷在桶裡只露頭（peek，畫在桶身後面）
const CAN = 34
const CANX = 132
const CANY = gy(CAN)
/** 桶口（蓋子在圖的 v 0.27 以上） */
const LID_CUT = 0.27
const RIM = r1(77 + (LID_CUT - 0.92) * CAN)
/** 蓋子掀起來一條縫（小偷露出眼睛偷看）：蓋子剛好頂在他頭上 */
const LID_UP = r1(CANY - 9.6)
const lidAt = (dy: number): Vec => ({ x: CANX, y: r1(CANY + dy) })
/** 只露頭的小偷：眼睛（v 0.4）剛好在桶口上面一點；PEEK_IN 是整顆頭縮進桶裡 */
const PEEK_Y = r1(RIM - 2 + 0.1 * C)
const PEEK_IN = r1(PEEK_Y + 15)
const PEEK_CUT = 0.6
/** 站在桶裡的小偷（腳在桶裡，身體從桶口露出來） */
const IN_CAN: Vec = { x: CANX, y: r1(CG - 7) }

// —— 小偷變身：頭（臉）與白襪子腳疊在變出來的東西上
const OX = 108
/** 頭：只畫 v 0.6 以上（耳朵、眼罩、眼睛、嘴）；head 是頭的中心（v 0.41）要放的地方 */
const FACE_CUT = 0.6
const faceY = (head: Vec, size: number) => r1(head.y + 0.09 * size)
// 大樹（props-7 tree）：樹葉中間放臉，樹幹底下放腳
const TREE = 60
const TREE_Y = gy(TREE)
const TREE_FS = 40
const TREE_FACE: Vec = { x: OX, y: faceY({ x: OX, y: r1(77 + (0.33 - 0.92) * TREE) }, TREE_FS) }
// 乳牛（props-61 cow-full，朝左、牛臉在左邊）：牛臉換成小偷的臉
const COW = 54
const COW_X = 106
const COW_Y = gy(COW)
const COW_FS = 40
const COW_FACE: Vec = { x: r1(COW_X + (0.2 - 0.5) * COW), y: faceY({ x: 0, y: r1(77 + (0.45 - 0.92) * COW) }, COW_FS) }
// 小藍車（props-37 car-blue，車頭朝左）：前車窗放臉、兩個輪子中間放腳
const CAR = 48
const CAR_Y = gy(CAR)
const CAR_FS = 36
const carFace = (x: number): Vec => ({ x: r1(x + (0.47 - 0.5) * CAR), y: faceY({ x: 0, y: r1(77 + (0.45 - 0.92) * CAR) }, CAR_FS) })
/** 坐在車頂後半（jump 是兩腳往前縮的坐姿，腳底在圖的 v 0.95）：車頂在 v 0.3 */
const ROOF_Y = r1(77 + (0.3 - 0.92) * CAR)
const onRoof = (x: number): Vec => ({ x: r1(x + 0.08 * CAR), y: r1(ROOF_Y + 4.5 - 0.42 * D - 0.03 * D) })
/** 腳：小偷圖 v 0.86 以下（白襪子鞋） */
const FEET_CUT = 0.86

// —— 東西
const CAKE = 15
/** 捧在警犬胸前（drool 雙手在 v 0.56）：蛋糕在嘴巴下面，流口水的臉看得到 */
const cakeAt = (x: number): Vec => { const h = dogPt(0.5, 0.66, x); return { x: r1(h.x + 4), y: h.y } }
const GRASS = 15
const TOOTH = 9
const CARD = 13
const BUG = 13
const BERRY = 9
/** 被舉起來的小偷的大小 */
const CF = 26

/** 全部的角色（陣列順序＝繪製順序：小偷、桶裡的東西在桶身後面；變出來的東西在桶前面；警犬手上的東西在他前面） */
const CAST = (dogActor: Actor, catActor: Actor, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  catActor,
  { id: 'peek', emoji: B('idle'), x: CANX, y: PEEK_IN, size: C, half: 'top', cut: PEEK_CUT, float: true, hidden: true, ...extra.peek },
  { id: 'cakeIn', emoji: 'prop:cake', x: CANX, y: 40, size: CAKE, float: true, hidden: true },
  { id: 'canB', emoji: 'prop:trash-can', x: CANX, y: CANY, size: CAN, half: 'bottom', cut: LID_CUT },
  // 桶口黑黑的（蓋子掀開那一下）與裡面的兩顆眼睛
  { id: 'dark', emoji: 'prop:hole', x: CANX, y: r1(RIM - 0.35 * eff(24)), size: 24, float: true, tint: 'brightness(0.18)', hidden: true },
  { id: 'eyes', emoji: 'prop:eyes', x: CANX, y: r1(RIM - 2), size: 11, float: true, hidden: true },
  { id: 'bugIn', emoji: 'prop:caterpillar', x: CANX, y: RIM, size: BUG, float: true, hidden: true, ...extra.bugIn },
  { id: 'lid', emoji: 'prop:trash-can', x: CANX, y: CANY, size: CAN, half: 'top', cut: LID_CUT, float: true, ...extra.lid },
  { id: 'tree', emoji: 'prop:tree', x: OX, y: TREE_Y, size: TREE, hidden: true },
  { id: 'cow', emoji: 'prop:cow-full', x: COW_X, y: COW_Y, size: COW, hidden: true },
  { id: 'car', emoji: 'prop:car-blue', x: OX, y: CAR_Y, size: CAR, hidden: true },
  { id: 'face', emoji: B('idle'), x: OX, y: 40, size: TREE_FS, half: 'top', cut: FACE_CUT, float: true, hidden: true, ...extra.face },
  { id: 'feet', emoji: B('idle'), x: OX, y: CG, size: C, half: 'bottom', cut: FEET_CUT, hidden: true, ...extra.feet },
  dogActor,
  { id: 'cake', emoji: 'prop:cake', ...cakeAt(DX0), size: CAKE, float: true, hidden: true, ...extra.cake },
  { id: 'grass', emoji: 'prop:veg-leaves', x: 80, y: 50, size: GRASS, float: true, hidden: true },
  { id: 'tooth', emoji: 'prop:big-tooth', x: 105, y: 55, size: TOOTH, float: true, pivot: 'center', hidden: true },
  { id: 'card', emoji: 'prop:heart-card', x: 104, y: 58, size: CARD, float: true, pivot: 'center', hidden: true },
  { id: 'bug', emoji: 'prop:caterpillar', x: 114, y: 55, size: BUG, float: true, hidden: true },
  { id: 'brush', emoji: '🪥', x: 120, y: 50, size: 11, float: true, pivot: 'center', hidden: true },
  { id: 'catF', emoji: B('scared'), x: DX2, y: 40, size: CF, float: true, hidden: true, ...extra.catF },
  { id: 'berry', emoji: '🍓', x: CANX, y: 50, size: BERRY, float: true, pivot: 'center', hidden: true },
  { id: 'kiss', emoji: 'prop:kiss-mark', x: 118, y: 52, size: 9, float: true, hidden: true },
  ...[1, 2].map((i): Actor => ({ id: `scent${i}`, emoji: 'prop:scent', x: 100, y: 50, size: 14, float: true, hidden: true })),
]
const dog = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'dog', emoji: P(pose), x, y: DG, size: D, flip: true, ...more })
const cat = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'cat', emoji: B(pose), x, y: CG, size: C, ...more })
const W1 = (): Actor[] => CAST(dog('point', DX), cat('scared', TX))
const W2 = (): Actor[] => CAST(dog('ponder', DX2), cat('idle', CANX, { hidden: true }), { peek: { y: PEEK_Y, hidden: false }, lid: lidAt(LID_UP - CANY) })
/** 被橫抱在警犬懷裡的小偷（轉 75 度躺著，畫在警犬前面） */
/** 被舉起來的小偷：縮小成 CF，腳（圖的 v 0.92）踩在警犬舉高的兩隻手上（lift 的手在圖的 v 0.13），兩張臉都露出來 */
const HANDS_Y = r1(DG + D * (0.13 - 0.5))
const HELD: Vec = { x: DX2, y: r1(HANDS_Y + 1 - 0.42 * eff(CF)) }
/** 小偷的頭頂（草莓掉在這裡） */
const HELD_TOP: Vec = { x: HELD.x, y: r1(HELD.y - 0.33 * eff(CF)) }
const E2 = (): Actor[] => CAST(dog('lift', DX2), cat('idle', CANX, { hidden: true }), { catF: { ...HELD, hidden: false } })

/** 東西從天上咚一聲掉下來／啵一聲冒出來的亮晶晶 */
const sparkle = (b: Bag, at: number, at2: Vec, n = 6, scale = 0.8) => b.f({ at, kind: 'burst', ...at2, emoji: '✨', n, scale, dur: 0.5 })
/** 吹哨子 */
const whistle = (b: Bag, at: number) => {
  b.m(ds(at, 'whistle'), sq(at, 'dog', -0.08, 0.25))
  b.f({ at: r2(at + 0.05), kind: 'pop', actor: 'dog', emoji: '🎵', dur: 0.45, dx: 9, dy: 8 })
  b.s(at, 'blip')
}
/** 小偷舉手一喊、砰一團煙，變成那樣東西：回傳煙蓋住的那一刻 */
const transform = (b: Bag, ids: string[], cx: number, cy: number, scale: number) => {
  b.m(cs(0.05, 'know'), hop(0.05, 'cat', 4, 0.2))
  b.f({ at: 0.12, kind: 'pop', actor: 'cat', emoji: '✨', dur: 0.3, dx: -6, dy: 6 })
  const POOF = 0.22
  b.f({ at: POOF, kind: 'burst', x: cx, y: cy, emoji: 'prop:smoke', n: 1, scale, dur: 0.5 })
  b.s(POOF, 'poof')
  b.m({ at: r2(POOF + 0.06), actor: 'cat', do: 'vanish', dur: 0.04 })
  for (const id of ids) b.m({ at: r2(POOF + 0.08), actor: id, do: 'pop', dur: 0.2 })
  // 警犬愣一下：小偷呢？
  b.m(ds(r2(POOF + 0.15), 'surprised'), hop(r2(POOF + 0.15), 'dog', 3, 0.22))
  b.f({ at: r2(POOF + 0.2), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.45, dx: 7, dy: 8 })
  return POOF
}
/** 砰一聲變回小偷 */
const unpoof = (b: Bag, at: number, ids: string[], cx: number, cy: number, scale: number) => {
  b.f({ at, kind: 'burst', x: cx, y: cy, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
  for (const id of ids) b.m({ at: r2(at + 0.06), actor: id, do: 'vanish', dur: 0.04 })
}
/** 警犬回到 W1：轉回朝右、指著小偷 */
const dogToW1 = (b: Bag, at: number, from: number) => {
  if (Math.abs(from - DX) > 1) b.m(dm(at, 0.3, DX, DG, { arc: 4 }))
  b.m(ds(r2(at + 0.05), 'point'), hop(r2(at + 0.3), 'dog', 3, 0.22))
  b.f({ at: r2(at + 0.32), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.4, dx: 7, dy: 8 })
  b.s(r2(at + 0.3), 'blip')
}
/** 小偷回到 W1：嚇到發抖 */
const catToW1 = (b: Bag, at: number) => {
  b.m(cs(at, 'scared'), hop(at, 'cat', 3, 0.22))
  for (let t = r2(at + 0.25); t < at + 0.6; t = r2(t + 0.12)) b.m(shake(t, 'cat', 0.7, 0.11))
}
/** 蓋子砰地蓋上 */
const slam = (b: Bag, at: number, k = 1) => {
  b.m({ at, actor: 'lid', do: 'moveTo', to: lidAt(0), dur: 0.08, ease: 'in' })
  b.m(sq(r2(at + 0.08), 'canB', 0.1 * k, 0.2), sq(r2(at + 0.08), 'lid', 0.1 * k, 0.2))
  b.c({ at: r2(at + 0.08), dur: 0.25, do: 'shake', amount: 0.4 * k })
  b.s(r2(at + 0.08), 'clink')
  return r2(at + 0.08)
}
/** 小偷從站在桶裡縮下去：整隻換成只露頭的 peek，一路縮到看不見 */
const sinkIn = (b: Bag, at: number, dur = 0.15) => {
  b.m({ at, actor: 'cat', do: 'vanish', dur: 0.01 }, ...appear(at, 'peek', { x: CANX, y: IN_CAN.y }),
    { at, actor: 'peek', do: 'swap', emoji: B('idle') },
    { at: r2(at + 0.01), actor: 'peek', do: 'moveTo', to: { x: CANX, y: PEEK_IN }, dur, ease: 'in' },
    { at: r2(at + dur + 0.02), actor: 'peek', do: 'vanish', dur: 0.01 })
}
/** 只露頭的小偷整隻站起來（站在桶裡） */
const standUp = (b: Bag, at: number, pose: string, dur = 0.15) => {
  b.m({ at, actor: 'peek', do: 'swap', emoji: B(pose) }, { at, actor: 'peek', do: 'moveTo', to: { x: CANX, y: IN_CAN.y }, dur, ease: 'out' })
  b.m(cs(at, pose), ...appear(r2(at + dur), 'cat', IN_CAN), { at: r2(at + dur), actor: 'peek', do: 'vanish', dur: 0.01 })
}
/** 回到 W2：蓋子慢慢掀開，小偷露出眼睛偷看 */
const peekBack = (b: Bag, at: number) => {
  b.m(...appear(at, 'peek', { x: CANX, y: PEEK_IN }), { at, actor: 'peek', do: 'swap', emoji: B('idle') },
    { at: r2(at + 0.01), actor: 'peek', do: 'moveTo', to: { x: CANX, y: PEEK_Y }, dur: 0.3, ease: 'out' },
    { at: r2(at + 0.01), actor: 'lid', do: 'moveTo', to: lidAt(LID_UP - CANY), dur: 0.3, ease: 'out' })
  b.s(at, 'tap')
}

const scenes: Scenes = {
  // 小偷偷了警犬的蛋糕！——警犬捧著大蛋糕流口水；小偷踮腳溜過來，趁他張大嘴一把搶走，跑到垃圾桶邊把蛋糕丟進去、蓋上，摀嘴偷笑；
  // 警犬咬到空氣，氣得跺腳吹哨子
  cake: (() => {
    const b = new Bag()
    // 蛋糕亮晶晶，警犬開心得跳一下
    sparkle(b, 0.1, cakeAt(DX0), 6, 0.8)
    b.m(hop(0.15, 'dog', 3, 0.25), hop(0.15, 'cake', 3, 0.25))
    b.s(0.15, 'clink')
    // 小偷踮腳溜進來（三步）
    const SN = [0.15, 0.4, 0.65]
    const SX = [150, 124, 98]
    b.m({ at: 0.14, actor: 'cat', do: 'enter', from: { x: 176, y: CG }, dur: 0.01 })
    SN.forEach((at, i) => {
      b.m(cm(at, 0.22, SX[i]), hop(at, 'cat', 3, 0.22))
      b.s(r2(at + 0.2), 'tap')
    })
    // 警犬閉眼張大嘴要咬
    const OPEN = 0.75
    b.m(ds(OPEN, 'yawn'), tilt(OPEN, 'dog', 6, 0.4), { at: OPEN, actor: 'cake', do: 'moveTo', to: { x: r1(cakeAt(DX0).x + 2), y: r1(cakeAt(DX0).y - 3) }, dur: 0.25 })
    // 一把搶走（reach 的手在圖的 u 0.15、v 0.55）
    const GRAB = 1.0
    const reachX = r1(cakeAt(DX0).x + 4 + 0.35 * C)
    b.m(cs(r2(GRAB - 0.1), 'reach'), cm(r2(GRAB - 0.1), 0.12, reachX, CG, { ease: 'in' }))
    b.s(GRAB, 'whoosh')
    // 抱著蛋糕跑到垃圾桶左邊（runhold 是往左跑的圖：翻面朝右）
    const RUN = r2(GRAB + 0.12)
    const BIN = 112
    const held = (x: number): Vec => ({ x: r1(x + 0.27 * C), y: r1(CG + 0.08 * C) })
    b.m(cs(RUN, 'runhold'), { at: RUN, actor: 'cat', do: 'flip' }, cm(RUN, 0.4, BIN, CG, { ease: 'out' }))
    b.m({ at: GRAB, actor: 'cake', do: 'moveTo', to: { x: r1(reachX - 12), y: r1(CG + 6) }, dur: 0.12 },
      { at: RUN, actor: 'cake', do: 'moveTo', to: held(BIN), dur: 0.4, ease: 'out' })
    // 咬到空氣
    const CHOMP = 1.15
    b.m(sq(CHOMP, 'dog', 0.18, 0.22), tilt(CHOMP, 'dog', 10, 0.22))
    b.f({ at: CHOMP, kind: 'burst', ...dogPt(0.37, 0.42, DX0), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.s(CHOMP, 'clink')
    b.m(ds(r2(CHOMP + 0.3), 'surprised'), hop(r2(CHOMP + 0.3), 'dog', 4, 0.25))
    b.f({ at: r2(CHOMP + 0.32), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.45, dx: 7, dy: 8 })
    // 掀開蓋子，蛋糕丟進去（換成畫在桶身後面的 cakeIn，往下沉），蓋上
    const LIFT = 1.55
    b.m({ at: LIFT, actor: 'lid', do: 'moveTo', to: lidAt(-13), dur: 0.15, ease: 'out' })
    b.s(LIFT, 'clink')
    const OVER: Vec = { x: CANX, y: r1(RIM - 10) }
    b.m(cs(LIFT, 'lift'), { at: LIFT, actor: 'cake', do: 'moveTo', to: OVER, dur: 0.2, arc: 6 })
    const DROP = r2(LIFT + 0.25)
    b.m({ at: DROP, actor: 'cake', do: 'vanish', dur: 0.01 }, ...appear(DROP, 'cakeIn', OVER),
      { at: r2(DROP + 0.01), actor: 'cakeIn', do: 'moveTo', to: { x: CANX, y: r1(RIM + 16) }, dur: 0.2, ease: 'in' },
      { at: r2(DROP + 0.25), actor: 'cakeIn', do: 'vanish', dur: 0.01 })
    b.s(r2(DROP + 0.2), 'plop')
    slam(b, r2(DROP + 0.3))
    // 轉回來摀嘴偷笑
    const SNICKER = r2(DROP + 0.45)
    b.m({ at: SNICKER, actor: 'cat', do: 'flip' }, cs(SNICKER, 'giggle'), cm(SNICKER, 0.25, TX), hop(SNICKER, 'cat', 3, 0.22))
    for (let at = r2(SNICKER + 0.3); at < 3.15; at = r2(at + 0.15)) b.m(shake(at, 'cat', 0.6, 0.14))
    b.f({ at: r2(SNICKER + 0.1), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    // 警犬氣得跺腳、吹哨子
    const MAD = 2.25
    b.m(ds(MAD, 'stomp'), hop(MAD, 'dog', 4, 0.22), hop(r2(MAD + 0.3), 'dog', 4, 0.22))
    b.f({ at: r2(MAD + 0.05), kind: 'pop', actor: 'dog', emoji: '💢', dur: 0.45, dx: 7, dy: 8 })
    b.s(MAD, 'bonk').s(r2(MAD + 0.3), 'bonk')
    whistle(b, 2.7)
    b.m(tilt(3.0, 'dog', 8, 0.25))
    b.say(0.45, '小偷偷了警犬的蛋糕！')
    return scene({
      duration: 3.3, bg: BG,
      actors: CAST(dog('drool', DX0), cat('sneak', 176, { hidden: true }), { cake: { hidden: false } }),
      ...b.out(F),
    })
  })(),

  // 警犬的鼻子聞到小偷了！——小偷閉眼裝沒事；警犬彎腰順著味道一路聞過去，鼻子碰到他的肚子——對看一眼，警犬跳回來一指，小偷嚇到發抖（W1）
  sniff: (() => {
    const b = new Bag()
    // 小偷裝沒事（閉眼、抬頭、搖頭晃腦）
    b.m(cs(0.1, 'smug'), hop(0.1, 'cat', 2, 0.2), tilt(0.4, 'cat', -6, 0.4), tilt(1.0, 'cat', 6, 0.4))
    b.f({ at: 0.2, kind: 'pop', actor: 'cat', emoji: '🎵', dur: 0.5, dx: -6, dy: 6 }, { at: 0.85, kind: 'pop', actor: 'cat', emoji: '🎵', dur: 0.5, dx: -8, dy: 4 })
    // 味道從小偷身上飄過來
    const smell = (at: number, id: string, from: Vec, to: Vec) => {
      b.m(...appear(at, id, from), { at: r2(at + 0.01), actor: id, do: 'moveTo', to, dur: 0.6, ease: 'inOut' },
        { at: r2(at + 0.45), actor: id, do: 'vanish', dur: 0.2 })
    }
    // 彎腰聞，一步一步往前（每一步鼻子湊一下）
    b.m(ds(0.15, 'sneak'))
    const STEPS = [[0.25, 58], [0.6, 72], [0.95, 86], [1.3, 96]] as const
    STEPS.forEach(([at, x], i) => {
      b.m(dm(at, 0.25, x), sq(r2(at + 0.25), 'dog', -0.1, 0.15), tilt(r2(at + 0.25), 'dog', 8, 0.2))
      b.s(r2(at + 0.27), 'tap')
      if (i < 3) smell(at, i % 2 ? 'scent2' : 'scent1', { x: r1(TX - 14), y: 56 }, dogPt(0.15, 0.45, x + 8))
    })
    // 鼻子碰到肚子
    const TOUCH = 1.6
    b.m(sq(TOUCH, 'dog', -0.12, 0.2))
    b.s(TOUCH, 'boing')
    b.m(cs(r2(TOUCH + 0.05), 'surprised'), hop(r2(TOUCH + 0.05), 'cat', 4, 0.25))
    b.f({ at: r2(TOUCH + 0.1), kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.4, dx: -4, dy: 6 })
    // 抬頭對看一眼……
    const LOOK = r2(TOUCH + 0.3)
    b.m(ds(LOOK, 'surprised'), hop(LOOK, 'dog', 3, 0.22))
    // ……警犬跳回來一指，小偷嚇到發抖（W1）
    const BACK = r2(LOOK + 0.45)
    b.m(dm(BACK, 0.3, DX, DG, { arc: 6 }), ds(r2(BACK + 0.3), 'point'), hop(r2(BACK + 0.35), 'dog', 3, 0.22))
    b.f({ at: r2(BACK + 0.35), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.45, dx: 7, dy: 8 })
    b.s(r2(BACK + 0.3), 'blip')
    catToW1(b, r2(BACK + 0.3))
    b.say(0.3, '警犬的鼻子聞到小偷了！')
    return scene({ duration: r2(BACK + 0.95), bg: BG, actors: CAST(dog('stomp', DX0), cat('giggle', TX)), ...b.out(F) })
  })(),

  // 是大樹！大樹跑走了！——砰！變成一棵大樹（頭在樹葉中間、腳在樹下）；警犬聞一聞樹幹，忽然好急，夾腿跳兩下，抬起一隻腳——
  // 大樹嚇到眼睛瞪大，踩著兩隻腳咻地跑出畫面；警犬抬著腳愣住、跺腳；小偷踮腳溜回來（W1）
  'turn:木': (() => {
    const b = new Bag()
    const P0 = transform(b, ['tree', 'face', 'feet'], r1(TX - 4), 46, 5.2)
    b.m({ at: r2(P0 + 0.3), actor: 'face', do: 'swap', emoji: B('smug') })
    // 聞一聞樹幹：樹上的臉偷偷冒汗
    const SNIFF = 0.65
    b.m(ds(SNIFF, 'sneak'), dm(SNIFF, 0.35, 84))
    for (const at of [1.0, 1.2]) { b.m(sq(at, 'dog', -0.1, 0.15)); b.s(at, 'tap') }
    b.m({ at: 0.95, actor: 'face', do: 'swap', emoji: B('scared') }, shake(1.0, 'face', 0.6, 0.4))
    b.f({ at: 1.0, kind: 'sweat', actor: 'face', dur: 0.6 })
    // 忽然好急：夾著腿跳兩下
    const NEED = 1.2
    b.m(ds(NEED, 'hold'), hop(NEED, 'dog', 4, 0.2), hop(r2(NEED + 0.22), 'dog', 4, 0.2), dm(NEED, 0.4, 90))
    b.s(NEED, 'tap').s(r2(NEED + 0.22), 'tap')
    // 抬起一隻腳對著樹（kick 的腳在朝向那一側）
    const LEG = 1.65
    b.m(ds(LEG, 'kick'), sq(LEG, 'dog', -0.06, 0.2))
    b.s(LEG, 'boing')
    // 樹上的臉嚇到瞪大眼睛，整棵樹抖
    const EEK = r2(LEG + 0.1)
    b.m({ at: EEK, actor: 'face', do: 'swap', emoji: B('surprised') }, shake(EEK, 'tree', 0.8, 0.3), shake(EEK, 'face', 0.8, 0.3))
    b.f({ at: EEK, kind: 'pop', actor: 'face', emoji: '❗', dur: 0.4, dy: 4 })
    // 踩著兩隻腳咻地跑出畫面（往右）
    const RUN = r2(EEK + 0.3)
    b.m({ at: RUN, actor: 'feet', do: 'swap', emoji: B('dash'), cut: 0.8 }, { at: RUN, actor: 'feet', do: 'flip' })
    b.m(hop(RUN, 'tree', 4, 0.15), hop(RUN, 'face', 4, 0.15), hop(RUN, 'feet', 4, 0.15))
    const GO = r2(RUN + 0.15)
    // 一步一步跑（每一步整棵樹顛一下），越跑越快
    b.m(together(GO, 0.85, [['tree', { x: 192, y: TREE_Y }], ['face', { x: 192, y: TREE_FACE.y }], ['feet', { x: 192, y: CG }]], { ease: 'in' }))
    for (let at = GO; at < GO + 0.8; at = r2(at + 0.16)) {
      b.m(hop(at, 'tree', 2.5, 0.15), hop(at, 'face', 2.5, 0.15), hop(at, 'feet', 2.5, 0.15))
      b.s(at, 'tap')
    }
    b.m(tilt(GO, 'tree', 8, 0.8), tilt(GO, 'face', 8, 0.8))
    b.f({ at: GO, kind: 'burst', x: OX, y: 36, emoji: '🍃', n: 7, scale: 0.9, dur: 0.6 },
      { at: r2(GO + 0.1), kind: 'burst', x: r1(OX - 4), y: 71, emoji: 'prop:dust-dash', n: 1, scale: 1.3, dur: 0.45 })
    b.s(GO, 'whoosh')
    // 警犬抬著腳愣住……
    b.f({ at: r2(GO + 0.25), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.45, dx: 7, dy: 8 })
    b.m(hop(r2(GO + 0.2), 'dog', 3, 0.22))
    // ……放下腳，氣得跺腳
    const MAD = r2(GO + 0.85)
    b.m(ds(MAD, 'stomp'), hop(MAD, 'dog', 4, 0.22), hop(r2(MAD + 0.28), 'dog', 4, 0.22))
    b.f({ at: r2(MAD + 0.05), kind: 'pop', actor: 'dog', emoji: '💢', dur: 0.45, dx: 7, dy: 8 })
    b.s(MAD, 'bonk').s(r2(MAD + 0.28), 'bonk')
    // 小偷踮腳溜回來
    const SNEAK = r2(GO + 0.85)
    b.m({ at: SNEAK, actor: 'cat', do: 'swap', emoji: B('sneak') }, ...appear(SNEAK, 'cat', { x: 176, y: CG }))
    for (const [i, x] of [150, 130, TX].entries()) {
      const at = r2(SNEAK + i * 0.22)
      b.m(cm(at, 0.2, x), hop(at, 'cat', 3, 0.2))
      b.s(r2(at + 0.18), 'tap')
    }
    const SPOT = r2(SNEAK + 0.75)
    dogToW1(b, SPOT, 90)
    catToW1(b, r2(SPOT + 0.3))
    b.say(0.65, '是大樹！大樹跑走了！')
    return scene({
      duration: r2(SPOT + 1.0), bg: BG,
      actors: W1().map((a) => a.id === 'face' ? { ...a, ...TREE_FACE, size: TREE_FS } : a.id === 'feet' ? { ...a, x: OX } : a),
      ...b.out(F),
    })
  })(),

  // 是牛！小偷吃了草，好苦！——砰！變成一頭乳牛（牛臉換成小偷的臉）；警犬好開心，捧一大把菜葉餵牛：小偷只好咬一大口，
  // 嚼一嚼，臉發青、抖——好苦！菜葉全噴到警犬臉上，砰一聲變回來，吐著舌頭搖頭，跑回原位（W1）
  'turn:牛': (() => {
    const b = new Bag()
    const P0 = transform(b, ['cow', 'face'], r1(TX - 6), 48, 5.4)
    b.m({ at: r2(P0 + 0.3), actor: 'face', do: 'swap', emoji: B('smug') })
    // 聞一聞：臉偷偷冒汗
    const SNIFF = 0.6
    b.m(ds(SNIFF, 'sneak'), dm(SNIFF, 0.3, 70), sq(0.95, 'dog', -0.1, 0.15))
    b.s(0.95, 'tap')
    b.m({ at: 0.9, actor: 'face', do: 'swap', emoji: B('scared') }, shake(0.95, 'face', 0.5, 0.3))
    b.f({ at: 0.95, kind: 'sweat', actor: 'face', dur: 0.5 })
    // 是牛嘛！捧出一大把菜葉
    const IDEA = 1.15
    b.m(ds(IDEA, 'happy'), hop(IDEA, 'dog', 4, 0.25))
    b.f({ at: r2(IDEA + 0.05), kind: 'pop', actor: 'dog', emoji: '💡', dur: 0.4, dx: 7, dy: 8 })
    const HAND = dogPt(0.15, 0.5, 70)
    const grassAt = (h: Vec): Vec => ({ x: r1(h.x + 2), y: r1(h.y - 0.3 * eff(GRASS)) })
    const OFFER = 1.4
    b.m(ds(OFFER, 'reach'), ...appear(OFFER, 'grass', grassAt(HAND)), { at: OFFER, actor: 'grass', do: 'pop', dur: 0.2 })
    sparkle(b, OFFER, grassAt(HAND), 5, 0.6)
    b.s(OFFER, 'blip')
    // 送到嘴邊
    const MOUTH: Vec = { x: r1(COW_FACE.x - 0.08 * COW_FS), y: r1(COW_FACE.y - 0.09 * COW_FS + 2) }
    const NEAR = 1.65
    const DOGX = r1(MOUTH.x - 0.35 * D - 9)
    /** 菜葉送到嘴巴前面、低一點（葉子不要擋住小偷的臉） */
    const FEED: Vec = { x: r1(MOUTH.x - 6), y: r1(MOUTH.y + 1) }
    b.m(dm(NEAR, 0.2, DOGX), { at: NEAR, actor: 'grass', do: 'moveTo', to: FEED, dur: 0.2 })
    // 咬一大口
    const BITE = 1.9
    b.m({ at: BITE, actor: 'face', do: 'swap', emoji: B('eat') }, sq(BITE, 'face', 0.12, 0.2),
      { at: BITE, actor: 'grass', do: 'swap', emoji: 'prop:veg-leaves-bite' }, shake(BITE, 'grass', 0.6, 0.2))
    b.f({ at: BITE, kind: 'burst', x: r1(MOUTH.x - 3), y: r1(MOUTH.y - 4), emoji: '🍃', n: 4, scale: 0.6, dur: 0.35 })
    b.s(BITE, 'gulp')
    // 嚼一嚼
    for (const at of [2.15, 2.35]) b.m(sq(at, 'face', 0.14, 0.18), sq(at, 'cow', 0.04, 0.18))
    // 警犬退一步、捧著菜葉等他吃完（菜葉離開臉，嚼的樣子看得到）
    const BACKX = r1(DOGX - 7)
    // 菜葉放低在胸前（drool 的雙手），警犬看他嚼的表情露出來
    b.m(dm(2.1, 0.2, BACKX), { at: 2.1, actor: 'grass', do: 'moveTo', to: { x: r1(dogPt(0.3, 0.7, BACKX).x + 2), y: dogPt(0.3, 0.72, BACKX).y }, dur: 0.2 }, ds(2.1, 'drool'))
    // 好苦！臉發青、狂抖
    const BITTER = 2.55
    b.m({ at: BITTER, actor: 'face', do: 'swap', emoji: B('sour') }, { at: BITTER, actor: 'face', do: 'tint', filter: 'sepia(0.6) hue-rotate(50deg) saturate(1.8)' })
    for (let at = BITTER; at < BITTER + 0.55; at = r2(at + 0.1)) b.m(shake(at, 'face', 1.2, 0.09), shake(at, 'cow', 0.5, 0.09))
    b.f({ at: r2(BITTER + 0.05), kind: 'sweat', actor: 'face', dur: 0.5 }, { at: r2(BITTER + 0.1), kind: 'stink', actor: 'face', dur: 0.6 })
    b.s(BITTER, 'rumble')
    // 菜葉全噴到警犬臉上
    const SPIT = r2(BITTER + 0.6)
    b.m({ at: SPIT, actor: 'face', do: 'swap', emoji: B('sneeze') }, sq(SPIT, 'face', -0.15, 0.2))
    b.f({ at: SPIT, kind: 'blow', actor: 'face', dx: -6, dy: 0, target: 'dog', emoji: '🍃', n: 6, dur: 0.4 })
    b.s(SPIT, 'achoo')
    const HIT = r2(SPIT + 0.25)
    b.m(ds(HIT, 'sour'), { at: HIT, actor: 'grass', do: 'vanish', dur: 0.1 })
    for (let at = HIT; at < HIT + 0.5; at = r2(at + 0.1)) b.m(shake(at, 'dog', 1, 0.09))
    b.f({ at: HIT, kind: 'burst', ...dogPt(0.4, 0.35, BACKX), emoji: '🍃', n: 6, scale: 0.8, dur: 0.6 })
    // 砰一聲變回來：吐著舌頭搖頭
    const BACK = r2(SPIT + 0.35)
    unpoof(b, BACK, ['cow', 'face'], r1(TX - 6), 48, 5.4)
    const OUTX = 104
    b.m(cs(BACK, 'tired'), ...appear(r2(BACK + 0.06), 'cat', { x: OUTX, y: CG }))
    for (const [i, at] of [r2(BACK + 0.25), r2(BACK + 0.45)].entries()) b.m(tilt(at, 'cat', i ? 10 : -10, 0.18))
    b.s(r2(BACK + 0.25), 'tap')
    // 跑回原位；警犬抹掉臉上的葉子，再指著他
    const HOME = r2(BACK + 0.7)
    b.m(cm(HOME, 0.25, TX, CG, { ease: 'out' }))
    catToW1(b, r2(HOME + 0.25))
    dogToW1(b, r2(HOME + 0.1), BACKX)
    b.say(0.55, '是牛！小偷吃了草，好苦！')
    return scene({
      duration: r2(HOME + 1.0), bg: BG,
      actors: W1().map((a) => a.id === 'face' ? { ...a, ...COW_FACE, size: COW_FS } : a),
      ...b.out(F),
    })
  })(),

  // 是車！車有腳，小偷好累！——砰！變成一台小藍車（頭從車窗探出來，兩個輪子中間兩隻白襪子腳）；警犬跳上車頂往前一指，
  // 車子靠兩隻腳拚命跑，越跑越慢、吐舌頭——咚！車子扁掉，小偷變回來趴在地上、警犬坐在他背上；小偷鑽出來跑回原位（W1）
  'turn:車': (() => {
    const b = new Bag()
    const F0 = carFace(OX)
    const P0 = transform(b, ['car', 'face', 'feet'], r1(TX - 4), 52, 4.8)
    b.m({ at: r2(P0 + 0.3), actor: 'face', do: 'swap', emoji: B('smug') })
    // 是車！跳上車頂
    const YAY = 0.6
    b.m(ds(YAY, 'happy'), hop(YAY, 'dog', 4, 0.25))
    const JUMP = 0.9
    const ROOF = onRoof(OX)
    b.m(ds(JUMP, 'jump'), dm(JUMP, 0.35, ROOF.x, ROOF.y, { arc: 2 }))
    b.s(JUMP, 'boing')
    const SIT = r2(JUMP + 0.35)
    b.m(sq(SIT, 'car', 0.15, 0.22), sq(SIT, 'feet', 0.15, 0.22), { at: SIT, actor: 'face', do: 'swap', emoji: B('surprised') }, hop(SIT, 'face', -2, 0.2))
    b.s(SIT, 'plop')
    // 往前一指：快開！（轉向左邊）
    const GOGO = r2(SIT + 0.2)
    b.m({ at: GOGO, actor: 'dog', do: 'flip' }, ds(GOGO, 'point'), hop(GOGO, 'dog', 2, 0.2))
    b.s(GOGO, 'blip')
    // 車子靠兩隻腳拚命跑（往左），越跑越慢
    // 車子站起來：輪子離地，底下是小偷的兩條腿
    const STAND = r2(GOGO + 0.15)
    const UP = 8
    const lift = (v: Vec): Vec => ({ x: v.x, y: r1(v.y - UP) })
    b.m({ at: STAND, actor: 'feet', do: 'swap', emoji: B('dash'), cut: 0.68 }, { at: STAND, actor: 'face', do: 'swap', emoji: B('heave') })
    b.m(together(STAND, 0.15, [['car', lift({ x: OX, y: CAR_Y })], ['face', lift(F0)], ['dog', lift(onRoof(OX))]], { ease: 'out' }))
    b.s(STAND, 'boing')
    const RUN = r2(STAND + 0.2)
    const ENDX = 66
    const DUR = 1.3
    b.m(together(RUN, DUR, [['car', lift({ x: ENDX, y: CAR_Y })], ['face', lift(carFace(ENDX))], ['feet', { x: ENDX, y: CG }], ['dog', lift(onRoof(ENDX))]], { ease: 'out' }))
    for (let at = RUN, i = 0; at < RUN + DUR - 0.1; i++) {
      const gap = r2(0.12 + 0.022 * i)
      for (const id of ['car', 'face', 'dog']) b.m(hop(at, id, 1.6, r2(gap - 0.01)))
      b.f({ at, kind: 'puff', x: r1(OX - (OX - ENDX) * ((at - RUN) / DUR) ** 0.6 + 4), y: 73, n: 2, dur: 0.3 })
      b.s(at, 'tap')
      at = r2(at + gap)
    }
    b.s(RUN, 'whoosh')
    // 好累：吐舌頭、冒汗
    const TIRED = r2(RUN + 0.8)
    b.m({ at: TIRED, actor: 'face', do: 'swap', emoji: B('tired') })
    b.f({ at: TIRED, kind: 'sweat', actor: 'face', dur: 0.8 })
    // 咚！車子扁掉
    const FLAT = r2(RUN + DUR + 0.05)
    b.m({ at: FLAT, actor: 'car', do: 'stretchTo', amount: 1.35, dur: 0.15, ease: 'in' }, sq(FLAT, 'feet', 0.4, 0.2),
      together(FLAT, 0.15, [['car', { x: ENDX, y: r1(CAR_Y + 2) }], ['face', { x: carFace(ENDX).x, y: r1(carFace(ENDX).y + 4) }]], { ease: 'in' }),
      dm(FLAT, 0.15, onRoof(ENDX).x, r1(onRoof(ENDX).y + 7), { ease: 'in' }))
    b.s(FLAT, 'deflate')
    b.c({ at: r2(FLAT + 0.15), dur: 0.3, do: 'shake', amount: 0.7 })
    // 砰一聲變回小偷：趴在地上，警犬坐在他背上
    const POOF2 = r2(FLAT + 0.25)
    unpoof(b, POOF2, ['car', 'face', 'feet'], ENDX, 60, 4.4)
    const LIE = r1(ENDX + 4)
    b.m(cs(POOF2, 'flat'), ...appear(r2(POOF2 + 0.06), 'cat', { x: LIE, y: CG }))
    // flat 的背在圖的 v 0.8 上下：警犬（fall 坐姿，屁股在 v 0.92）坐在上面
    const ONBACK = r1(77 + (0.8 - 0.92) * C - 0.42 * D)
    b.m(ds(r2(POOF2 + 0.06), 'fall'), dm(r2(POOF2 + 0.06), 0.15, ENDX, ONBACK, { ease: 'in' }), { at: r2(POOF2 + 0.06), actor: 'dog', do: 'flip' })
    b.f({ at: r2(POOF2 + 0.2), kind: 'puff', x: ENDX, y: 73, n: 5, dur: 0.4 })
    b.s(r2(POOF2 + 0.2), 'bonk')
    for (let at = r2(POOF2 + 0.35); at < POOF2 + 0.9; at = r2(at + 0.12)) b.m(shake(at, 'cat', 1, 0.11))
    b.f({ at: r2(POOF2 + 0.35), kind: 'dizzy', actor: 'cat', dur: 0.6 })
    // 小偷鑽出來，跑回原位；警犬掉到地上，爬起來指著他
    const OUT = r2(POOF2 + 0.85)
    b.m(cs(OUT, 'dash'), { at: OUT, actor: 'cat', do: 'flip' }, cm(OUT, 0.35, TX, CG, { ease: 'out' }))
    b.f({ at: OUT, kind: 'burst', x: r1(LIE + 8), y: 71, emoji: 'prop:dust-dash', n: 1, scale: 1.1, dur: 0.4 })
    b.s(OUT, 'whoosh')
    b.m({ at: r2(OUT + 0.35), actor: 'cat', do: 'flip' })
    b.m(ds(OUT, 'flat'), dm(OUT, 0.12, ENDX, DG, { ease: 'in' }))
    b.s(r2(OUT + 0.12), 'bonk')
    catToW1(b, r2(OUT + 0.35))
    dogToW1(b, r2(OUT + 0.4), ENDX)
    b.say(0.6, '是車！車有腳，小偷好累！')
    return scene({
      duration: r2(OUT + 1.1), bg: BG,
      actors: W1().map((a) => a.id === 'face' ? { ...a, ...F0, size: CAR_FS } : a.id === 'feet' ? { ...a, x: OX } : a),
      ...b.out(F),
    })
  })(),

  // 小偷在裡面！好黑，警犬看不見！——小偷跳進垃圾桶，蓋子砰地蓋上（鏡頭跟過去）；警犬湊過去，蓋子掀開一條縫：裡面黑黑的，只有兩顆眼睛眨一眨，
  // 蓋子又砰地蓋上，嚇得他一屁股坐下；他繞著桶子聞；蓋子慢慢掀開，小偷露出眼睛偷看，警犬托著下巴想（W2）
  dark: (() => {
    const b = new Bag()
    // 小偷轉身跳進桶裡：蓋子掀開、跳上去站在桶裡、縮下去
    const TURN = 0.1
    b.m({ at: TURN, actor: 'cat', do: 'flip' }, cs(TURN, 'jump'), { at: TURN, actor: 'lid', do: 'moveTo', to: lidAt(-16), dur: 0.15, ease: 'out' })
    b.s(TURN, 'clink')
    b.m(cm(r2(TURN + 0.1), 0.3, IN_CAN.x, IN_CAN.y, { arc: 14 }))
    b.s(r2(TURN + 0.1), 'boing')
    const IN = r2(TURN + 0.45)
    sinkIn(b, IN, 0.15)
    const SHUT = slam(b, r2(IN + 0.2), 1.3)
    for (const at of [r2(SHUT + 0.25), r2(SHUT + 0.45)]) b.m(shake(at, 'canB', 0.6, 0.15), shake(at, 'lid', 0.6, 0.15))
    // 警犬愣一下，鏡頭往垃圾桶那邊移
    b.m(ds(0.35, 'surprised'), hop(0.35, 'dog', 3, 0.22))
    b.f({ at: 0.4, kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.4, dx: 7, dy: 8 })
    b.c(frame(0.85, 0.8, G))
    const WALK = 0.95
    b.m(ds(WALK, 'walk'), dm(WALK, 0.5, DX2))
    // 湊過去看：蓋子掀開一條縫——黑黑的，兩顆眼睛
    const LEAN = r2(WALK + 0.5)
    b.m(ds(LEAN, 'sneak'), dm(LEAN, 0.2, 104))
    const CRACK = r2(LEAN + 0.25)
    b.m({ at: CRACK, actor: 'lid', do: 'moveTo', to: lidAt(-8), dur: 0.12, ease: 'out' }, { at: CRACK, actor: 'dark', do: 'pop', dur: 0.1 })
    b.m({ at: r2(CRACK + 0.15), actor: 'eyes', do: 'pop', dur: 0.15 })
    b.s(CRACK, 'tap')
    // 眨一眨
    for (const at of [r2(CRACK + 0.45), r2(CRACK + 0.75)]) b.m({ at, actor: 'eyes', do: 'stretchTo', amount: 1.0, dur: 0.01 }, sq(at, 'eyes', 0.7, 0.14))
    b.m(ds(r2(CRACK + 0.3), 'surprised'), hop(r2(CRACK + 0.3), 'dog', 2, 0.2))
    b.f({ at: r2(CRACK + 0.35), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.4, dx: 7, dy: 8 })
    // 蓋子又砰地蓋上：嚇得一屁股坐下
    const BANG = r2(CRACK + 1.0)
    b.m({ at: BANG, actor: 'eyes', do: 'vanish', dur: 0.05 }, { at: BANG, actor: 'dark', do: 'vanish', dur: 0.05 })
    slam(b, BANG, 1.3)
    b.m(ds(r2(BANG + 0.08), 'fall'), dm(r2(BANG + 0.08), 0.2, 96, DG, { ease: 'out' }))
    b.f({ at: r2(BANG + 0.1), kind: 'burst', x: r1(CANX - 6), y: r1(RIM - 2), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.s(r2(BANG + 0.28), 'bonk')
    // 爬起來氣得跺腳
    const UP = r2(BANG + 0.5)
    b.m(ds(UP, 'stomp'), hop(UP, 'dog', 4, 0.22), hop(r2(UP + 0.25), 'dog', 4, 0.22))
    b.f({ at: r2(UP + 0.05), kind: 'pop', actor: 'dog', emoji: '💢', dur: 0.4, dx: 7, dy: 8 })
    b.s(UP, 'bonk').s(r2(UP + 0.25), 'bonk')
    // 走過去敲蓋子：叩、叩
    const KNOCK = r2(UP + 0.55)
    b.m(ds(KNOCK, 'point'), dm(KNOCK, 0.2, 106))
    for (const at of [r2(KNOCK + 0.2), r2(KNOCK + 0.4)]) {
      b.m(tilt(at, 'dog', 10, 0.15), hop(at, 'lid', 4, 0.15), sq(at, 'canB', 0.08, 0.15))
      b.f({ at, kind: 'burst', x: r1(CANX - 9), y: r1(RIM - 3), emoji: '💥', n: 1, scale: 0.7, dur: 0.2 })
      b.s(at, 'tap')
    }
    // 蓋子慢慢掀開，小偷露出眼睛偷看；警犬退一步，托著下巴想（W2）
    const OPEN = r2(KNOCK + 0.6)
    peekBack(b, OPEN)
    b.m(ds(r2(OPEN + 0.1), 'surprised'), hop(r2(OPEN + 0.1), 'dog', 3, 0.2))
    b.f({ at: r2(OPEN + 0.15), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.35, dx: 7, dy: 8 })
    const THINK = r2(OPEN + 0.45)
    b.m(ds(THINK, 'ponder'), dm(THINK, 0.25, DX2), tilt(r2(THINK + 0.3), 'dog', 6, 0.3))
    b.m(tilt(r2(OPEN + 0.5), 'peek', -6, 0.3))
    b.say(0.5, '小偷在裡面！好黑，警犬看不見！')
    return scene({ duration: Math.max(4.75, r2(THINK + 0.55)), bg: BG, actors: W1(), ...b.out(F) })
  })(),

  // 是牙！小偷給警犬洗牙！——警犬張大嘴兇他，一顆大牙亮出來，小偷嚇得一縮——可是那是蛀牙！小偷拿著牙刷跳出來；警犬張著嘴往左讓一步，
  // 小偷站在兩個中間刷刷刷，牙刷碰著大牙、泡泡往外噴，大牙亮晶晶，小偷鞠個躬又跳回桶裡；警犬吐泡泡（W2）
  'show:牙': (() => {
    const b = new Bag()
    // 張大嘴兇他：一顆大牙亮出來
    const MOUTH = dogPt(0.37, 0.4, DX2)
    const TOOTH_AT: Vec = { x: r1(MOUTH.x + 3), y: r1(MOUTH.y + 1) }
    b.m(ds(0.05, 'yawn'), dm(0.05, 0.2, 103), ...appear(0.1, 'tooth', TOOTH_AT), { at: 0.1, actor: 'tooth', do: 'pop', dur: 0.25 })
    sparkle(b, 0.15, TOOTH_AT, 6, 0.8)
    b.s(0.1, 'rumble')
    b.c({ at: 0.15, dur: 0.3, do: 'punch', amount: 0.06 })
    for (const at of [0.4, 0.6]) b.m(shake(at, 'dog', 0.8, 0.18), hop(at, 'tooth', 1.5, 0.18))
    // 小偷嚇得一縮……
    b.m({ at: 0.35, actor: 'peek', do: 'swap', emoji: B('scared') }, { at: 0.35, actor: 'peek', do: 'moveTo', to: { x: CANX, y: PEEK_IN }, dur: 0.12, ease: 'in' })
    slam(b, 0.35)
    for (const at of [0.55, 0.7]) b.m(shake(at, 'canB', 0.8, 0.12), shake(at, 'lid', 0.8, 0.12))
    // ……可是那是蛀牙！小偷拿著牙刷跳出來
    const SEE = 0.8
    b.m({ at: SEE, actor: 'peek', do: 'moveTo', to: { x: CANX, y: PEEK_Y }, dur: 0.15, ease: 'out' }, { at: SEE, actor: 'lid', do: 'moveTo', to: lidAt(LID_UP - CANY), dur: 0.15, ease: 'out' },
      { at: SEE, actor: 'peek', do: 'swap', emoji: B('surprised') })
    b.f({ at: r2(SEE + 0.05), kind: 'pop', actor: 'peek', emoji: '❗', dur: 0.4, dx: -2, dy: 2 })
    const OUT = r2(SEE + 0.35)
    standUp(b, OUT, 'happy', 0.12)
    b.m({ at: OUT, actor: 'lid', do: 'moveTo', to: lidAt(-22), dur: 0.15, ease: 'out' })
    b.s(OUT, 'boing')
    // 警犬張著嘴往左讓一步（大牙跟著嘴走），小偷跳到兩個中間看得見的地方：整張臉、拿牙刷的手都露出來
    const DXL = 80
    const MOVE = r2(103 - DXL)
    const TOOTH2: Vec = { x: r1(TOOTH_AT.x - MOVE), y: TOOTH_AT.y }
    b.m(dm(r2(OUT + 0.05), 0.25, DXL), { at: r2(OUT + 0.05), actor: 'tooth', do: 'moveTo', to: TOOTH2, dur: 0.25 })
    const SIDE = 106
    const BRUSH_UP = (x: number): Vec => ({ x: r1(x - 0.36 * C), y: r1(CG - 0.02 * C) })
    b.m(cm(r2(OUT + 0.15), 0.3, SIDE, CG, { arc: 10 }))
    b.m(...appear(r2(OUT + 0.15), 'brush', { x: CANX, y: r1(IN_CAN.y - 4) }), { at: r2(OUT + 0.15), actor: 'brush', do: 'pop', dur: 0.15 },
      { at: r2(OUT + 0.16), actor: 'brush', do: 'moveTo', to: BRUSH_UP(SIDE), dur: 0.3, arc: 10 })
    b.m({ at: r2(OUT + 0.45), actor: 'lid', do: 'moveTo', to: lidAt(0), dur: 0.15, ease: 'in' })
    b.s(r2(OUT + 0.6), 'clink')
    // 刷刷刷：牙刷在大牙上來回，泡泡越來越多
    const SCRUB = r2(OUT + 0.5)
    b.m(cs(SCRUB, 'reach'))
    // 牙刷的刷毛碰在大牙上，上下刷
    const AT_TOOTH = (k: number): Vec => ({ x: r1(TOOTH2.x + 3 + k), y: r1(TOOTH2.y - 1 + k * 3) })
    b.m({ at: SCRUB, actor: 'brush', do: 'moveTo', to: AT_TOOTH(0), dur: 0.1 })
    for (let i = 0; i < 8; i++) {
      const at = r2(SCRUB + 0.1 + i * 0.1)
      b.m({ at, actor: 'brush', do: 'moveTo', to: AT_TOOTH(i % 2 ? 1 : -1), dur: 0.09 }, tilt(at, 'cat', i % 2 ? 5 : -5, 0.09))
      // 泡泡從牙齒往外噴，小小的，不蓋住兩張臉
      if (i % 2 === 0) b.f({ at, kind: 'burst', x: r1(TOOTH2.x + 1), y: r1(TOOTH2.y + 3), emoji: '🫧', n: 3 + i / 2, scale: 0.45 + 0.05 * i, dur: 0.45 })
      if (i % 2 === 0) b.s(at, 'bubble')
    }
    for (let at = r2(SCRUB + 0.2); at < SCRUB + 0.9; at = r2(at + 0.15)) b.m(shake(at, 'dog', 0.8, 0.14))
    // 大牙亮晶晶
    const SHINE = r2(SCRUB + 1.0)
    b.m({ at: SHINE, actor: 'tooth', do: 'tint', filter: 'brightness(1.15)' }, hop(SHINE, 'tooth', 2, 0.2))
    sparkle(b, SHINE, TOOTH2, 7, 0.9)
    b.s(SHINE, 'clink')
    // 小偷鞠個躬，跳回桶裡
    const BOW = r2(SHINE + 0.05)
    b.m(cs(BOW, 'bow'), { at: BOW, actor: 'brush', do: 'moveTo', to: { x: r1(SIDE - 4), y: r1(CG + 8) }, dur: 0.2 })
    const HOP = r2(BOW + 0.4)
    b.m(cs(HOP, 'jump'), { at: HOP, actor: 'lid', do: 'moveTo', to: lidAt(-16), dur: 0.12, ease: 'out' }, cm(HOP, 0.25, IN_CAN.x, IN_CAN.y, { arc: 10 }),
      { at: HOP, actor: 'brush', do: 'vanish', dur: 0.15 })
    b.s(HOP, 'boing')
    sinkIn(b, r2(HOP + 0.27), 0.12)
    slam(b, r2(HOP + 0.42))
    // 警犬吐泡泡（大牙不見了），搖搖頭
    const PUFF = r2(HOP + 0.1)
    b.m(ds(PUFF, 'blow'), { at: PUFF, actor: 'tooth', do: 'vanish', dur: 0.2 })
    b.f({ at: PUFF, kind: 'blow', actor: 'dog', dx: 6, dy: 3, to: { x: 112, y: 30 }, emoji: '🫧', n: 5, dur: 0.7 })
    b.s(PUFF, 'bubble')
    const SHAKE = r2(PUFF + 0.6)
    b.m(ds(SHAKE, 'ponder'), dm(SHAKE, 0.25, DX2), shake(SHAKE, 'dog', 1.2, 0.3))
    peekBack(b, r2(HOP + 0.85))
    b.say(0.5, '是牙！小偷給警犬洗牙！')
    return scene({ duration: r2(HOP + 1.3), bg: BG, actors: W2(), ...b.out(G) })
  })(),

  // 是愛心！小偷把心偷走了！——警犬捧出一張愛心卡，小偷眼睛變愛心，從桶裡站起來伸手；警犬閉眼嘟嘴等他——
  // 小偷一把搶走愛心卡跳回去，蓋子砰地蓋上，警犬親到的是垃圾桶的蓋子，皺著臉呸呸（W2）
  'show:心': (() => {
    const b = new Bag()
    // 捧出一張愛心卡（drool 的雙手在胸前）
    const CARD_AT: Vec = { x: r1(DX2 + 6), y: r1(dogPt(0.5, 0.58, DX2).y - 2) }
    b.m(ds(0.05, 'drool'), ...appear(0.1, 'card', CARD_AT), { at: 0.1, actor: 'card', do: 'pop', dur: 0.25 }, hop(0.1, 'dog', 3, 0.25))
    b.f({ at: 0.15, kind: 'burst', ...CARD_AT, emoji: '💗', n: 6, scale: 0.8, dur: 0.6 })
    b.s(0.1, 'cheer')
    for (const at of [0.45, 0.75]) b.m(hop(at, 'card', 2, 0.25), tilt(at, 'dog', 5, 0.25))
    // 小偷眼睛變愛心
    const LOVE = 0.5
    b.m({ at: LOVE, actor: 'peek', do: 'swap', emoji: B('blush') }, hop(LOVE, 'peek', 2, 0.2), hop(LOVE, 'lid', 2, 0.2))
    b.f({ at: r2(LOVE + 0.05), kind: 'burst', x: CANX, y: r1(PEEK_Y - 12), emoji: '💕', n: 5, scale: 0.7, dur: 0.6 })
    b.s(LOVE, 'blip')
    // 從桶裡站起來，伸手
    const RISE = 0.85
    standUp(b, RISE, 'blush', 0.2)
    b.m({ at: RISE, actor: 'lid', do: 'moveTo', to: lidAt(-22), dur: 0.2, ease: 'out' })
    const REACH = r2(RISE + 0.35)
    b.m(cs(REACH, 'reach'), cm(REACH, 0.25, r1(IN_CAN.x - 6), r1(IN_CAN.y - 2)))
    // 警犬閉眼嘟嘴，湊過去等他
    const PUCKER = 1.1
    b.m(ds(PUCKER, 'blow'), dm(PUCKER, 0.3, 104), tilt(PUCKER, 'dog', 8, 0.4))
    b.m({ at: PUCKER, actor: 'card', do: 'moveTo', to: { x: r1(CARD_AT.x + 4), y: CARD_AT.y }, dur: 0.3 })
    b.f({ at: r2(PUCKER + 0.1), kind: 'pop', actor: 'dog', emoji: '💗', dur: 0.45, dx: 7, dy: 8 })
    // 一把搶走愛心卡，跳回桶裡
    const SNATCH = 1.75
    b.m({ at: SNATCH, actor: 'card', do: 'moveTo', to: { x: r1(CANX - 6), y: r1(IN_CAN.y - 4) }, dur: 0.12, ease: 'in' })
    b.s(SNATCH, 'whoosh')
    b.m(cs(r2(SNATCH + 0.1), 'giggle'), cm(r2(SNATCH + 0.1), 0.1, IN_CAN.x, IN_CAN.y))
    const DUCK = r2(SNATCH + 0.25)
    b.m({ at: DUCK, actor: 'card', do: 'moveTo', to: { x: CANX, y: r1(RIM + 4) }, dur: 0.12, ease: 'in' }, { at: r2(DUCK + 0.1), actor: 'card', do: 'vanish', dur: 0.03 })
    sinkIn(b, DUCK, 0.12)
    slam(b, r2(DUCK + 0.15), 1.2)
    // 警犬親到的是蓋子：嘴巴碰到蓋子那一下
    const KISS = r2(DUCK + 0.3)
    const LIPS = dogPt(0.3, 0.42, 0)
    const KX = r1(CANX - 13 - LIPS.x)
    b.m(dm(KISS, 0.12, KX, DG, { ease: 'in' }), sq(r2(KISS + 0.12), 'dog', 0.1, 0.2))
    b.m(...appear(r2(KISS + 0.12), 'kiss', { x: r1(CANX - 11), y: r1(RIM - 3) }), { at: r2(KISS + 0.12), actor: 'kiss', do: 'pop', dur: 0.15 })
    b.f({ at: r2(KISS + 0.15), kind: 'burst', x: r1(CANX - 11), y: r1(RIM - 6), emoji: '💗', n: 3, scale: 0.6, dur: 0.4 })
    b.s(r2(KISS + 0.12), 'plop')
    // 睜開眼：呸呸呸
    const YUCK = r2(KISS + 0.55)
    b.m(ds(YUCK, 'sour'), dm(YUCK, 0.2, 98, DG, { ease: 'out' }), { at: YUCK, actor: 'kiss', do: 'vanish', dur: 0.3 })
    for (let at = r2(YUCK + 0.1); at < YUCK + 0.55; at = r2(at + 0.1)) b.m(shake(at, 'dog', 1.1, 0.09))
    b.f({ at: r2(YUCK + 0.1), kind: 'blow', actor: 'dog', dx: 6, dy: 4, to: { x: 80, y: 62 }, emoji: '💦', n: 4, dur: 0.5 })
    b.s(r2(YUCK + 0.1), 'achoo')
    // 桶裡冒出愛心（他抱著愛心卡偷笑）；蓋子掀開，又在偷看
    b.f({ at: r2(YUCK + 0.2), kind: 'burst', x: CANX, y: r1(RIM - 8), emoji: '💕', n: 4, scale: 0.6, dur: 0.5 })
    const THINK = r2(YUCK + 0.65)
    b.m(ds(THINK, 'ponder'), dm(THINK, 0.2, DX2), tilt(r2(THINK + 0.2), 'dog', -6, 0.3))
    peekBack(b, r2(THINK + 0.05))
    b.say(0.5, '是愛心！小偷把心偷走了！')
    return scene({ duration: r2(THINK + 0.6), bg: BG, actors: W2(), ...b.out(G) })
  })(),

  // 是蟲！小偷一跳，警犬抱到他了！——警犬手心上一隻小毛毛蟲，揮揮手；小偷嚇得發抖；毛毛蟲爬到桶上、鑽進蓋子底下——桶子狂抖，
  // 蓋子噴上天，小偷從桶裡彈出來，跳進警犬懷裡被橫抱著發抖；蓋子掉回桶上（E2）
  'show:蟲': (() => {
    const b = new Bag()
    // 手心上一隻小毛毛蟲（reach 的手在圖的 u 0.15、v 0.5）
    const PALM = dogPt(0.15, 0.5, DX2)
    const bugOn = (p: Vec): Vec => ({ x: p.x, y: r1(p.y - 0.42 * eff(BUG)) })
    b.m(ds(0.05, 'reach'), ...appear(0.1, 'bug', bugOn(PALM)), { at: 0.1, actor: 'bug', do: 'pop', dur: 0.25 })
    sparkle(b, 0.12, bugOn(PALM), 5, 0.6)
    b.s(0.1, 'blip')
    b.m({ at: 0.45, actor: 'bug', do: 'swap', emoji: 'prop:caterpillar-wave' }, hop(0.45, 'bug', 2, 0.2), tilt(0.65, 'bug', 8, 0.25))
    // 小偷嚇得發抖
    b.m({ at: 0.55, actor: 'peek', do: 'swap', emoji: B('scared') })
    for (let at = 0.6; at < 1.6; at = r2(at + 0.1)) b.m(shake(at, 'peek', 0.9, 0.09), shake(at, 'lid', 0.5, 0.09))
    b.f({ at: 0.6, kind: 'sweat', actor: 'peek', dur: 0.9 })
    // 毛毛蟲跳到桶上，爬上去、鑽進蓋子底下（換成畫在蓋子後面的 bugIn）
    const HOPX = 0.95
    const SIDE: Vec = { x: r1(CANX - 11), y: r1(RIM + 6) }
    b.m({ at: HOPX, actor: 'bug', do: 'swap', emoji: 'prop:caterpillar' }, { at: HOPX, actor: 'bug', do: 'moveTo', to: SIDE, dur: 0.25, arc: 6 })
    b.s(HOPX, 'boing')
    const ON = r2(HOPX + 0.25)
    b.m({ at: ON, actor: 'bug', do: 'vanish', dur: 0.01 }, ...appear(ON, 'bugIn', SIDE),
      { at: r2(ON + 0.01), actor: 'bugIn', do: 'moveTo', to: { x: r1(CANX - 7), y: r1(RIM - 3) }, dur: 0.3 },
      { at: r2(ON + 0.32), actor: 'bugIn', do: 'moveTo', to: { x: CANX, y: r1(RIM - 1) }, dur: 0.15 },
      { at: r2(ON + 0.45), actor: 'bugIn', do: 'vanish', dur: 0.05 })
    b.s(r2(ON + 0.1), 'tap').s(r2(ON + 0.3), 'tap')
    b.m(ds(r2(ON + 0.1), 'giggle'))
    // 桶子狂抖
    const SHOOK = r2(ON + 0.5)
    b.m({ at: SHOOK, actor: 'peek', do: 'moveTo', to: { x: CANX, y: PEEK_IN }, dur: 0.08 }, { at: SHOOK, actor: 'lid', do: 'moveTo', to: lidAt(0), dur: 0.08 },
      { at: r2(SHOOK + 0.1), actor: 'peek', do: 'vanish', dur: 0.01 })
    for (let at = r2(SHOOK + 0.08); at < SHOOK + 0.4; at = r2(at + 0.08)) b.m(shake(at, 'canB', 1.4, 0.07), shake(at, 'lid', 1.4, 0.07))
    b.s(SHOOK, 'rumble')
    // 蓋子噴上天，小偷彈出來（往上、往警犬那邊）
    const BLAST = r2(SHOOK + 0.4)
    b.m({ at: BLAST, actor: 'lid', do: 'moveTo', to: lidAt(-40), dur: 0.35, ease: 'out' }, { at: BLAST, actor: 'lid', do: 'flip' })
    b.c({ at: BLAST, dur: 0.3, do: 'shake', amount: 0.8 })
    b.s(BLAST, 'boing')
    const APEX: Vec = { x: 114, y: 28 }
    // 往上飛的時候慢慢縮成被舉起來的大小（CF），接到 catF 時大小對得上，不會一下變小
    b.m(cs(BLAST, 'flail'), ...appear(BLAST, 'cat', IN_CAN), cm(r2(BLAST + 0.01), 0.28, APEX.x, APEX.y, { ease: 'out' }),
      { at: r2(BLAST + 0.01), actor: 'cat', do: 'scaleTo', amount: r2(eff(CF) / C), dur: 0.28 })
    b.f({ at: BLAST, kind: 'burst', x: CANX, y: r1(RIM - 4), emoji: '💥', n: 1, scale: 1.0, dur: 0.3 })
    // 警犬張開雙手
    // 警犬兩手舉高去接；鏡頭退一點
    b.m(ds(r2(BLAST + 0.05), 'lift'), dm(r2(BLAST + 0.05), 0.2, DX2), hop(r2(BLAST + 0.05), 'dog', 2, 0.2))
    b.c(frame(BLAST, 0.35, G2))
    // 掉到警犬舉高的手上（換成畫在警犬前面、縮小的 catF）
    const FALL = r2(BLAST + 0.3)
    b.m({ at: FALL, actor: 'cat', do: 'vanish', dur: 0.01 }, ...appear(FALL, 'catF', APEX),
      { at: FALL, actor: 'catF', do: 'swap', emoji: B('flail') },
      { at: r2(FALL + 0.01), actor: 'catF', do: 'moveTo', to: HELD, dur: 0.25, ease: 'in' })
    const CATCH = r2(FALL + 0.26)
    b.m(sq(CATCH, 'dog', 0.15, 0.25), sq(CATCH, 'catF', 0.15, 0.2), { at: CATCH, actor: 'catF', do: 'swap', emoji: B('scared') })
    b.s(CATCH, 'plop')
    b.f({ at: CATCH, kind: 'puff', x: DX2, y: 73, n: 4, dur: 0.4 })
    // 蓋子掉回桶上（喀！）
    b.m({ at: r2(BLAST + 0.55), actor: 'lid', do: 'flip' }, { at: r2(BLAST + 0.55), actor: 'lid', do: 'moveTo', to: lidAt(0), dur: 0.25, ease: 'in' })
    b.s(r2(BLAST + 0.8), 'clink')
    b.m(sq(r2(BLAST + 0.8), 'canB', 0.08, 0.2))
    // 抱到了：警犬得意地顛一顛，小偷縮成一團發抖
    const PROUD = r2(CATCH + 0.35)
    for (const [i, at] of [PROUD, r2(PROUD + 0.35), r2(PROUD + 0.7), r2(PROUD + 1.05)].entries()) b.m(hop(at, 'dog', 3, 0.25), hop(at, 'catF', i % 2 ? 5 : 3, 0.25))
    for (let at = CATCH; at < PROUD + 1.35; at = r2(at + 0.12)) b.m(shake(at, 'catF', 0.8, 0.11))
    b.f({ at: r2(CATCH + 0.1), kind: 'sweat', actor: 'catF', dur: 0.8 }, { at: r2(PROUD + 0.05), kind: 'pop', actor: 'dog', emoji: '😆', dur: 0.6, dx: 12, dy: 14 })
    b.s(PROUD, 'cheer')
    // 毛毛蟲從蓋子底下探出頭揮揮手：小偷抖得更兇，縮進警犬懷裡
    const BYE = r2(PROUD + 0.4)
    b.m(...appear(BYE, 'bugIn', { x: r1(CANX - 4), y: r1(RIM + 4) }), { at: BYE, actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar-wave' },
      { at: r2(BYE + 0.01), actor: 'bugIn', do: 'moveTo', to: { x: r1(CANX - 4), y: r1(RIM - 5) }, dur: 0.2, ease: 'out' },
      { at: r2(BYE + 0.01), actor: 'lid', do: 'moveTo', to: lidAt(-4), dur: 0.2, ease: 'out' })
    b.m(tilt(r2(BYE + 0.25), 'bugIn', 10, 0.25), tilt(r2(BYE + 0.5), 'bugIn', -10, 0.25))
    b.s(BYE, 'blip')
    b.m(sq(r2(BYE + 0.2), 'catF', 0.15, 0.25))
    b.f({ at: r2(BYE + 0.2), kind: 'pop', actor: 'catF', emoji: '😱', dur: 0.5, dx: 4, dy: 2 })
    const HIDE = r2(BYE + 0.8)
    b.m({ at: HIDE, actor: 'bugIn', do: 'moveTo', to: { x: r1(CANX - 4), y: r1(RIM + 4) }, dur: 0.15, ease: 'in' }, { at: HIDE, actor: 'lid', do: 'moveTo', to: lidAt(0), dur: 0.15, ease: 'in' },
      { at: r2(HIDE + 0.16), actor: 'bugIn', do: 'vanish', dur: 0.01 })
    b.s(r2(HIDE + 0.15), 'clink')
    b.say(0.5, '是蟲！小偷一跳，警犬抱到他了！')
    return scene({ duration: Math.max(4.7, r2(HIDE + 0.45)), bg: BG, actors: W2(), ...b.out(G) })
  })(),

  // 蟲把蛋糕吃光了！——桶子裡咕嚕咕嚕，蓋子頂開，蛋糕冒出來、毛毛蟲跟著探出頭：啊嗚、啊嗚、啊嗚三口把蛋糕吃光，
  // 肚子越吃越圓，打一個嗝噴出一顆草莓，咚地打在小偷頭上彈到地上；兩個一起大哭——第二個嗝把他們吹得往後一仰，
  // 毛毛蟲揮揮手，警犬把小偷一下一下拋高哭。警犬全程舉著小偷（lift），兩張臉都露在外面
  end: (() => {
    const b = new Bag()
    // 桶子裡咕嚕咕嚕：兩個人轉頭看
    for (const at of [0.1, 0.35]) {
      b.m(sq(at, 'canB', 0.1, 0.18), hop(at, 'lid', 3, 0.18))
      b.s(at, 'rumble')
    }
    b.m(hop(0.2, 'dog', 3, 0.2), { at: 0.2, actor: 'catF', do: 'swap', emoji: B('surprised') }, hop(0.2, 'catF', 5, 0.2))
    b.f({ at: 0.25, kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.45, dx: 7, dy: 8 })
    // 蓋子頂開：蛋糕冒出來，毛毛蟲在旁邊探出頭
    const POP = 0.6
    b.m({ at: POP, actor: 'lid', do: 'moveTo', to: lidAt(-17), dur: 0.15, ease: 'out' })
    b.s(POP, 'boing')
    const CAKE_UP: Vec = { x: r1(CANX + 3), y: r1(RIM - 0.3 * eff(CAKE)) }
    b.m(...appear(POP, 'cakeIn', { x: CAKE_UP.x, y: r1(RIM + 12) }), { at: r2(POP + 0.01), actor: 'cakeIn', do: 'moveTo', to: CAKE_UP, dur: 0.2, ease: 'out' })
    const BUGAT: Vec = { x: r1(CANX - 6), y: r1(RIM - 0.3 * eff(BUG)) }
    b.m(...appear(r2(POP + 0.1), 'bugIn', { x: BUGAT.x, y: r1(RIM + 8) }), { at: r2(POP + 0.11), actor: 'bugIn', do: 'moveTo', to: BUGAT, dur: 0.2, ease: 'out' })
    b.m({ at: r2(POP + 0.1), actor: 'bugIn', do: 'flip' })
    // 啊嗚、啊嗚、啊嗚：蛋糕越來越小，毛毛蟲越來越胖
    const BITES = [1.0, 1.35, 1.7]
    BITES.forEach((at, i) => {
      const left = 1 - (i + 1) / 3
      b.m({ at, actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar-yawn' }, { at: r2(at + 0.15), actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar' },
        sq(r2(at + 0.15), 'bugIn', 0.15, 0.15),
        { at: r2(at + 0.15), actor: 'bugIn', do: 'scaleTo', amount: r2(1 + 0.12 * (i + 1)), dur: 0.15 })
      if (left > 0) b.m({ at: r2(at + 0.15), actor: 'cakeIn', do: 'scaleTo', amount: r2(0.3 + 0.7 * left), dur: 0.1 }, shake(r2(at + 0.15), 'cakeIn', 0.6, 0.15))
      else b.m({ at: r2(at + 0.15), actor: 'cakeIn', do: 'vanish', dur: 0.08 })
      b.f({ at: r2(at + 0.15), kind: 'burst', x: CAKE_UP.x, y: CAKE_UP.y, emoji: '🍰', n: 3, scale: 0.4, dur: 0.3 })
      b.s(r2(at + 0.15), 'gulp')
    })
    b.m(hop(1.15, 'dog', 2, 0.2), hop(1.15, 'catF', 2, 0.2), hop(1.5, 'catF', 3, 0.2))
    // 打一個大嗝：噴出一顆草莓，咚地落在小偷頭上
    const BURP = 2.15
    // 張大嘴的圖本來就畫得比較大：縮回原來的比例，看起來才是同一隻
    b.m({ at: BURP, actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar-yawn' }, { at: BURP, actor: 'bugIn', do: 'scaleTo', amount: 1.05, dur: 0.01 }, sq(BURP, 'bugIn', -0.15, 0.25))
    b.f({ at: BURP, kind: 'burst', x: r1(BUGAT.x - 4), y: r1(BUGAT.y - 6), emoji: '💨', n: 1, scale: 0.9, dur: 0.4 })
    b.s(BURP, 'hic')
    const HEAD: Vec = { x: HELD_TOP.x, y: r1(HELD_TOP.y - 0.3 * eff(BERRY)) }
    b.m(...appear(BURP, 'berry', { x: r1(BUGAT.x - 4), y: r1(BUGAT.y - 5) }), { at: BURP, actor: 'berry', do: 'pop', dur: 0.1 },
      { at: r2(BURP + 0.01), actor: 'berry', do: 'moveTo', to: HEAD, dur: 0.45, arc: 5, ease: 'linear' },
      { at: r2(BURP + 0.01), actor: 'berry', do: 'spin', times: 2, dur: 0.45 })
    const PLOP = r2(BURP + 0.46)
    b.m(sq(PLOP, 'catF', 0.15, 0.2))
    b.f({ at: PLOP, kind: 'burst', x: HEAD.x, y: r1(HEAD.y - 2), emoji: '💫', n: 3, scale: 0.6, dur: 0.5 })
    b.s(PLOP, 'bonk')
    // 草莓彈開，掉到地上滾
    const GROUND_Y = r1(77 - 0.45 * eff(BERRY))
    const BOUNCE = r2(PLOP + 0.05)
    b.m({ at: BOUNCE, actor: 'berry', do: 'moveTo', to: { x: r1(HELD.x - 18), y: GROUND_Y }, dur: 0.4, arc: 10, ease: 'linear' },
      { at: BOUNCE, actor: 'berry', do: 'spin', times: 1, dur: 0.4 })
    b.s(r2(BOUNCE + 0.4), 'plop')
    b.m({ at: r2(BURP + 0.45), actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar' })
    // 我的蛋糕……兩個一起大哭
    const CRY = r2(PLOP + 0.25)
    b.m({ at: CRY, actor: 'catF', do: 'swap', emoji: B('cry') }, hop(CRY, 'catF', 3, 0.2))
    b.f({ at: CRY, kind: 'burst', x: r1(DX2 - 2), y: r1(DG - 0.2 * D), emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
    b.s(CRY, 'deflate')
    // 第二個嗝：兩個被吹得往後一仰，再彈回來；草莓也被吹著滾
    const BURP2 = r2(CRY + 0.4)
    b.m({ at: BURP2, actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar-yawn' }, sq(BURP2, 'bugIn', -0.18, 0.25))
    b.f({ at: BURP2, kind: 'blow', actor: 'bugIn', dx: -6, dy: -4, target: 'dog', emoji: '💨', n: 5, dur: 0.4 })
    b.s(BURP2, 'hic')
    const PUSH = r2(BURP2 + 0.12)
    const back = (dx: number): [string, Vec][] => [['dog', { x: r1(DX2 + dx), y: DG }], ['catF', { x: r1(HELD.x + dx), y: HELD.y }]]
    b.m(together(PUSH, 0.12, back(-7), { ease: 'out' }), together(r2(PUSH + 0.15), 0.35, back(0), { ease: 'back' }))
    b.m({ at: PUSH, actor: 'berry', do: 'moveTo', to: { x: r1(HELD.x - 26), y: GROUND_Y }, dur: 0.35, ease: 'out' }, { at: PUSH, actor: 'berry', do: 'spin', times: 1, dur: 0.35 })
    b.m({ at: r2(BURP2 + 0.45), actor: 'bugIn', do: 'swap', emoji: 'prop:caterpillar-wave' })
    // 毛毛蟲揮手；警犬哭著把小偷一下一下拋高
    const TOSS = [r2(BURP2 + 0.6), r2(BURP2 + 0.95), r2(BURP2 + 1.3)]
    TOSS.forEach((at, i) => {
      b.m(hop(at, 'dog', 3, 0.3), hop(at, 'catF', 9, 0.3), tilt(r2(at + 0.15), 'bugIn', i % 2 ? -10 : 10, 0.3))
      b.f({ at, kind: 'burst', x: r1(DX2 + (i % 2 ? 6 : -6)), y: r1(DG - 0.2 * D), emoji: '💦', n: 3, scale: 0.6, dur: 0.35 },
        { at: r2(at + 0.1), kind: 'burst', x: HELD.x, y: r1(HELD.y - 4), emoji: '💦', n: 3, scale: 0.5, dur: 0.35 })
      b.s(at, 'boing')
    })
    b.say(0.7, '蟲把蛋糕吃光了！')
    return scene({ duration: r2(TOSS[2] + 0.4), bg: BG, actors: E2(), ...b.out(G2) })
  })(),
}

export default scenes
