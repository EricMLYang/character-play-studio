import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 警犬和小偷：狗狗警長（hero:sheriff）第一次主演，小偷（hero:burglar）來偷他的肉。大白天的街上（暖黃的天、城市、淺褐色人行道），
// 藍色制服的他、藍灰色的小偷都襯得出來。
//
// 警犬要吃肉了！好大的肉！——他雙手把一大塊帶骨頭的肉舉在頭上，搖搖晃晃走進來（第一格就看得到整塊肉和兩隻手），肉一閃一閃；
//   放下來抱在胸前，口水直流。
// 小偷來了！他偷了肉！——他閉眼張大嘴要咬；小偷背著布袋從右邊踮腳溜過來，一把抓走肉、塞進布袋，他咬到空氣（喀！）；
//   小偷跑到右邊回頭比 V，他氣得吹哨子。
// 警犬跑，跑不快！小偷好快！——他拚命跑過去，好慢、滿頭汗；小偷咻地從他後面繞到左邊，他回頭再跑，小偷又咻地繞回右邊；
//   他喘到吐舌頭，小偷摀嘴偷笑（W1）。
// 叫＿來（有目標；三個都在一秒內出現）：
//   鹿：小鹿從左邊跳進來（在他身後的空地亮相），他跳上鹿背（坐在鹿屁股那邊，鹿的臉一路露出來），鹿一路衝到小偷面前急煞；
//     他在鹿背上對著小偷的臉吹哨子，一道聲波打到小偷，小偷毛都豎起來、雙手舉高；他跳下來敬禮，鹿跳走；
//     還肉一步一步演：小偷把布袋從背上卸下來放在兩人中間、低頭打開袋口、骨頭先從袋口冒出來、整塊肉抽出來捧在手上、低頭遞過去、
//     警犬接住抱著（E1）。
//   龜：烏龜爬進來，他坐上龜殼；龜一步、一步，好慢，他指著前面急得跳腳；小偷吹著口哨走回來，在他面前偷笑，
//     龜嚇得縮進殼裡，他滾下來趴在地上；小偷走回去，龜殼從他屁股旁邊探出來、停一下，再咻地滑走（比來的時候快好多），他爬起來（回到 W1）。
//   蝶：小蝴蝶飛進來，在他鼻尖前張著翅膀停住（好小），再繞著他的頭飛上去；抓著他的帽子拚命拍翅膀，他離地一點點好開心（「飛不高」落在這裡）；蝴蝶沒力一鬆手，他咚地趴下，
//     蝴蝶停在他鼻子上——哈啾！蝴蝶被噴走（回到 W1）。
// 警犬吃了肉。小偷哭了，他也好餓！——他抱著肉往後跳開、一口吞下，只剩骨頭丟掉；小偷把地上的空布袋踢走、大哭；
//   肚子咕嚕叫，他摀著肚子；警犬彎下腰看他的肚子（又咕嚕一聲），站直了跟小偷對看一眼，再伸出手掌（給你，W2；不笑他）。
// 給他吃＿（都可以，三個結局各一張貼紙；東西都從天上咚一聲掉在他們中間亮相）：
//   冰：小偷抱起冰塊舔，越舔越冷、發抖、變藍，冰塊一下罩住他（「小偷在冰裡」唸在這裡）；警犬敲敲冰塊，小偷從裡面敲回兩下，冰裂成兩半，
//     兩個對看一眼，一起大笑（不是處罰）。
//   豆：袋口滾出三顆紅豆停在中間（鏡頭推近），小偷張大嘴一顆一顆接住（「紅豆」唸在這裡），再把整袋倒進嘴裡；肚子咕嚕咕嚕，
//     先蹲、肚子鼓起來——噗！一大團屁把他噴上天（「飛上天」對到他往上衝），越過警犬頭頂，只剩兩隻腳掛在畫面上緣亂踢；警犬抬頭看、捏著鼻子閃開，小偷掉下來坐著頭暈；
//     警犬走回來伸手，小偷睜眼站穩，兩個互看一眼一起大笑。
//   飯：警犬往後一跳讓出位子；小偷站在鍋子右邊，彎腰把嘴湊到飯邊吃三口；鍋裡的飯一口比一口低，他橫條紋的肚子（疊上去的一顆球）
//     一口比一口大、往下鼓成圓球，上半身被頂得一口比一口高、雙手一直按在肚子上緣（臉、腳、尾巴都不變）；退開來按著肚子停半拍，
//     打一個大嗝，把自己震得往後翻一圈（鏡頭往右跟），咚地坐在地上，頭暈一下，再摸摸肚子。
// 聲音：踮腳 tap、咬空 clink、哨子 blip、咻 whoosh、急煞 slide、落地 bonk、吞 gulp、肚子 rumble、屁 deflate、冰 crack、嗝 hic。
//
// 站位（接戲靠這幾個數字）：警犬 size D 38、小偷 size C 48，都站在地上（gy）。警犬一律翻面朝右（看著小偷），小偷朝左。
// W1（等「叫＿來」）：警犬 DX 60 tired，小偷 TX 130 snicker（C 表，背著布袋，肉在袋裡）；中間 x 75～120 空著，左邊 x 12～45 空著。
// E1（鹿的結尾＝cry 的開頭）：警犬 EX 98 drool 抱著肉，小偷 TX2 136 bow（A 表），打開的布袋放在兩人中間的地上 SACK_DOWN（x 116）。
// W2（等「給他吃＿」）：警犬 GX 72 reach（伸出手掌：給你），小偷 KX 126 peek（看著警犬，布袋踢飛了）；中間 x 100 是東西掉下來的地方。
// 鏡頭：整本固定在 WC（兩個人與中間的空地都在）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 大白天的街上：暖黃的天、淺褐色的人行道 */
const BG = { top: '#FFCF86', bottom: '#FFF0CF', floor: '#CDB48C', scenery: 'city' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)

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

// —— 鏡頭
const MID = { x: 80, y: 45 }
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 整條街（x 11～157）：警犬、小偷、中間的空地都在 */
const WC: Frame = { z: 1.1, c: { x: 84, y: 46 } }
/** 小偷被屁噴上天：退成全景，看得到他往上飛 */
const WIDE: Frame = { z: 1.02, c: { x: 82, y: 45 } }

// —— 警犬（翻面朝右）
const D = 38
const DG = gy(D)
const DX = 60
const EX = 98
const GX = 72
const P = (pose: string) => `hero:sheriff/${pose}`
const dog = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'dog', emoji: P(pose), x, y: DG, size: D, flip: true, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dog', do: 'swap', emoji: P(pose) })
const dm = (at: number, dur: number, x: number, y = DG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'dog', do: 'moveTo', to: { x, y }, ...more })

// —— 小偷（朝左）
const C = 48
const CG = gy(C)
const TX = 130
const KX = 126
const B = (pose: string) => `hero:burglar/${pose}`
const cat = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'cat', emoji: B(pose), x, y: CG, size: C, ...more })
const cs = (at: number, pose: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: B(pose) })
const cm = (at: number, dur: number, x: number, y = CG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'cat', do: 'moveTo', to: { x, y }, ...more })
/** 背上布袋的位置（C 表的布袋在圖的右半邊） */
const sackOf = (x: number): Vec => ({ x: r1(x + 0.2 * C), y: r1(CG - 2) })
/** 還肉時他把布袋從背上卸下來，放在兩人中間的地上（自己退一步到 TX2） */
const SACK = 24
const SACK_DOWN: Vec = { x: 116, y: gy(SACK) }
const TX2 = 136
/**
 * 肉從打開的布袋（sack-empty）裡露出來：直的肉（轉 90 度，骨頭朝上）先畫在布袋後面往上冒，袋口以下被布袋擋住。
 * 肉轉 90 度以後內容偏在中心的左邊（肉在圖的 v 0.42～0.96），所以 x 往右挪 5，肉才在袋口正中間
 */
const IN_X = r1(SACK_DOWN.x + 5)
/**
 * 飯：圓肚子是疊在小偷肚子上的一顆球（西瓜去掉蒂、轉 90 度、染成黑白，就是他橫條紋的衣服鼓起來），一口比一口大、往下往前鼓；
 * 前面再疊一層小偷的上半身（chest，切在手的下緣），雙手就按在肚子上緣；肚子越大，上半身被頂得越高。
 * 臉、腳、尾巴都是原本的圖，不會被拉寬（第二輪退修：拆圖拉寬會連腳、尾巴、鬍子一起拉長；第三輪退修：橫著鼓像游泳圈，改成往下鼓的圓球）。
 */
const BELLY_EMOJI = 'prop:watermelon'
const BELLY_TINT = 'grayscale(1) contrast(1.9) brightness(1.2)'
/**
 * 浮著的道具轉了 90 度（pivot center）以後，畫面上的中心＝(x, y + 0.42·size·(1 − sy))，sy＝scale ÷ stretch。
 * beltY 反過來算：要讓肚子的中心落在畫面上的 vy，actor 的 y 要放哪裡。
 */
const BELLY_SIZE = 34
const beltY = (vy: number, sy: number) => r1(vy - 0.42 * BELLY_SIZE * (1 - sy))
/** 前面那層上半身切在哪裡（eat 的雙手在 v 0.74～0.81，切在手的下緣，雙手才會按在肚子上） */
const CHEST_CUT = 0.81

// —— 肉（props-9 meat，橫的，內容在圖的 v 0.42～0.96）
const M = 26
const meatActor = (more: Partial<Actor> = {}): Actor => ({ id: 'meat', emoji: 'prop:meat', x: DX, y: DG, size: M, float: true, hidden: true, ...more })
/** 他手上的肉：舉在頭上（lift）、抱在胸前（drool）、送到嘴前（yawn） */
const overhead = (x: number, y = DG): Vec => ({ x: r1(x + 2), y: r1(y - 0.4 * D - 0.46 * M) })
const atChest = (x: number, y = DG): Vec => ({ x: r1(x + 0.26 * D), y: r1(y + 0.06 * D) })
const atMouth = (x: number, y = DG): Vec => ({ x: r1(x + 0.42 * D), y: r1(y - 0.24 * D) })

// —— 鹿（props-33：deer 站好、deer-happy 抬腳、deer-shock 四腳離地＝跑），翻面朝右
const DE = 52
const DEG = gy(DE)
const DEX = 34
/** 坐在鹿背上的他（jump 是兩腳往前縮的坐姿；鹿背在鹿圖的 v 0.6） */
// 坐在鹿屁股那一側（往左挪半個頭），鹿頭與鹿臉從起跑到急煞都露在他右邊
const onDeer = (x: number): Vec => ({ x: r1(x - 9), y: r1(DEG + 0.1 * DE - 0.459 * D + 4) })

// —— 龜（props-5 turtle／turtle-shell），翻面朝右
const TU = 34
const TUG = gy(TU)
const TU0 = 34
const onShell = (x: number): Vec => ({ x: r1(x - 3), y: r1(TUG + 0.03 * TU - 0.459 * D + 3) })

// —— 蝴蝶（props-6 butterfly；停著是 props-45 butterfly-side）
const BF = 13

// —— 吃的東西（都掉在 FOOD_X）
const FOOD_X = 100
const ICE = 28
const BEAN = 28
/** 從袋口滾出來的一顆紅豆（🫘 是三顆，只畫下面那一顆） */
const BEAN1 = 16
const BEAN_Y = 69.5
/** 豆的那一頁：袋子掉在 BEAN_SX（袋口朝右），紅豆從 BEAN_X0 滾出來 */
const BEAN_SX = 90
const BEAN_X0 = 100
const RICE = 32

/** 全部的角色（陣列順序＝繪製順序：鹿、龜在他後面；肉、蝴蝶、冰在前面） */
const CAST = (dogActor: Actor, catActor: Actor, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  { id: 'tt', emoji: 'prop:turtle', x: -20, y: TUG, size: TU, flip: true, hidden: true, ...extra.tt },
  { id: 'deer', emoji: 'prop:deer-shock', x: -30, y: DEG, size: DE, flip: true, hidden: true, ...extra.deer },
  { id: 'sack', emoji: 'prop:sack-empty', ...sackOf(TX), size: SACK, hidden: true, ...extra.sack },
  catActor,
  { id: 'beans', emoji: 'prop:bean-sack', x: FOOD_X, y: -30, size: BEAN, flip: true, hidden: true, ...extra.beans },
  ...[1, 2, 3].map((i): Actor => ({ id: `b${i}`, emoji: '🫘', x: BEAN_X0, y: BEAN_Y, size: BEAN1, float: true, half: 'bottom', cut: 0.52, hidden: true })),
  { id: 'rice', emoji: 'prop:rice-pot', x: FOOD_X, y: -30, size: RICE, hidden: true, ...extra.rice },
  // 飯：圓肚子疊在小偷身上、畫在鍋子前面
  { id: 'belly', emoji: BELLY_EMOJI, x: KX, y: CG, size: BELLY_SIZE, float: true, tint: BELLY_TINT, half: 'bottom', cut: 0.14, pivot: 'center', hidden: true, ...extra.belly },
  // 飯的上半身：浮著（以腳底為支點轉、不自動抬支點），翻滾時才能跟肚子繞同一點轉
  { id: 'chest', emoji: B('eat'), x: KX, y: CG, size: C, float: true, half: 'top', cut: CHEST_CUT, hidden: true },
  dogActor,
  meatActor(extra.meat),
  { id: 'bone', emoji: 'prop:bone', ...atMouth(GX), size: 22, float: true, hidden: true, ...extra.bone },
  { id: 'ice', emoji: 'prop:ice', x: FOOD_X, y: -30, size: ICE, hidden: true, ...extra.ice },
  { id: 'ice2', emoji: 'prop:ice', x: KX, y: gy(ICE), size: ICE, half: 'right', hidden: true },
  { id: 'bf', emoji: 'prop:butterfly', x: 100, y: -10, size: BF, float: true, hidden: true, ...extra.bf },
]
const W1 = (): Actor[] => CAST(dog('tired', DX), cat('snicker', TX))
const E1 = (): Actor[] => CAST(dog('drool', EX), cat('bow', TX2), { meat: { ...atChest(EX), hidden: false }, sack: { ...SACK_DOWN, hidden: false } })
const W2 = (): Actor[] => CAST(dog('reach', GX), cat('peek', KX))

/** 吹哨子：鼓起臉、哨聲 */
const whistle = (b: Bag, at: number) => {
  b.m(ds(at, 'whistle'), { at, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.25 })
  b.f({ at: r2(at + 0.05), kind: 'pop', actor: 'dog', emoji: '🎵', dur: 0.45, dx: 9, dy: 8 })
  b.s(at, 'blip')
}
/** 東西從天上咚一聲掉下來（亮相） */
const dropIn = (b: Bag, at: number, id: string, y: number, x = FOOD_X) => {
  b.m({ at, actor: id, do: 'enter', from: { x, y: -30 }, dur: 0.01 }, { at: r2(at + 0.01), actor: id, do: 'moveTo', to: { x, y }, dur: 0.3, ease: 'in' })
  b.m({ at: r2(at + 0.31), actor: id, do: 'squash', amount: 0.2, dur: 0.25 })
  b.c({ at: r2(at + 0.31), dur: 0.25, do: 'shake', amount: 0.5 })
  b.f({ at: r2(at + 0.31), kind: 'puff', x, y: 74, n: 4, dur: 0.4 })
  b.s(r2(at + 0.31), 'bonk')
  return r2(at + 0.31)
}

const scenes: Scenes = {
  // 警犬要吃肉了！好大的肉！——他把一大塊肉舉在頭上走進來，肉一閃一閃、變大一下；放下來抱在胸前，眼睛發亮流口水
  meat: (() => {
    const b = new Bag()
    const START_X = 30
    // 第一格就站在畫面裡（整塊肉、撐著肉的兩隻手都看得到），搖搖晃晃走到中間
    b.m(ds(0, 'lift'))
    b.m(dm(0.05, 0.85, DX), { at: 0.05, actor: 'meat', do: 'moveTo', to: overhead(DX), dur: 0.85 })
    for (let at = 0.1, i = 0; at < 1.05; at = r2(at + 0.25), i++) {
      b.m({ at, actor: 'meat', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.24 }, { at, actor: 'dog', do: 'tilt', amount: i % 2 ? -4 : 4, dur: 0.24 })
    }
    // 站好、肉顛一下（好大的肉）
    b.m({ at: 1.15, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 }, { at: 1.15, actor: 'meat', do: 'hop', amount: 3, dur: 0.3 })
    const BIG = 1.85
    b.m({ at: BIG, actor: 'meat', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' }, { at: BIG, actor: 'dog', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: BIG, kind: 'burst', actor: 'meat', emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.s(BIG, 'clink')
    // 放下來抱在胸前，流口水
    const HUG = 2.6
    b.m(ds(HUG, 'drool'), { at: HUG, actor: 'meat', do: 'moveTo', to: atChest(DX), dur: 0.25, ease: 'out' }, { at: HUG, actor: 'meat', do: 'scaleTo', amount: 0.8, dur: 0.25 })
    b.f({ at: r2(HUG + 0.2), kind: 'pop', actor: 'dog', emoji: '💧', dur: 0.5, dx: 4, dy: 3 })
    b.m({ at: 3.1, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.25 }, { at: 3.1, actor: 'meat', do: 'hop', amount: 2.5, dur: 0.25 })
    b.m({ at: 3.55, actor: 'dog', do: 'tilt', amount: 6, dur: 0.35 }, { at: 3.55, actor: 'meat', do: 'tilt', amount: 6, dur: 0.35 })
    b.s(3.1, 'gulp')
    b.say(0.4, '警犬要吃肉了！好大的肉！')
    return scene({
      duration: 4.1, bg: BG,
      actors: CAST(dog('lift', START_X), cat('sack', 190, { hidden: true }), { meat: { ...overhead(START_X), hidden: false } }),
      ...b.out(), camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 小偷來了！他偷了肉！——他閉眼張大嘴要咬；小偷背著布袋踮腳溜進來，一把抓走肉、塞進布袋；他咬到空氣（喀！）；
  // 小偷跑到右邊回頭比 V，他氣得跳腳、吹哨子
  grab: (() => {
    const b = new Bag()
    // 閉眼張大嘴，慢慢湊過去
    b.m(ds(0.15, 'yawn'), { at: 0.15, actor: 'meat', do: 'moveTo', to: atMouth(DX), dur: 0.3 })
    b.m({ at: 0.5, actor: 'dog', do: 'tilt', amount: 6, dur: 0.5 }, { at: 1.0, actor: 'dog', do: 'tilt', amount: 6, dur: 0.4 })
    // 小偷踮腳溜進來
    const IN = 0.2
    const SN = 3
    for (let i = 0; i < SN; i++) {
      const at = r2(IN + i * 0.25)
      b.m(cm(at, 0.22, r1(175 - ((175 - 104) * (i + 1)) / SN)), { at, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
      b.s(r2(at + 0.2), 'tap')
    }
    b.m({ at: IN, actor: 'cat', do: 'enter', from: { x: 175, y: CG }, dur: 0.01 })
    // 一把抓走（grab 的手在圖的 u 0.15、v 0.6～0.83）
    const GRAB = 1.15
    const reachX = r1(atMouth(DX).x + 0.35 * C)
    b.m(cs(r2(GRAB - 0.1), 'grab'), cm(r2(GRAB - 0.1), 0.1, reachX, CG, { ease: 'in' }))
    b.s(GRAB, 'whoosh')
    // 肉跟著手走，塞進布袋
    const RUN = r2(GRAB + 0.15)
    b.m(cs(RUN, 'getaway'), { at: RUN, actor: 'cat', do: 'flip' }, cm(RUN, 0.45, TX, CG, { ease: 'out' }))
    b.m({ at: GRAB, actor: 'meat', do: 'moveTo', to: { x: r1(reachX + 4), y: r1(CG + 2) }, dur: 0.15 },
      { at: RUN, actor: 'meat', do: 'moveTo', to: { x: r1(TX - 10), y: r1(CG - 6) }, dur: 0.35, ease: 'out' },
      { at: r2(RUN + 0.35), actor: 'meat', do: 'vanish', dur: 0.15 })
    b.f({ at: r2(RUN + 0.45), kind: 'burst', x: r1(TX - 10), y: r1(CG - 4), emoji: 'prop:smoke', n: 1, scale: 0.8, dur: 0.35 })
    b.s(r2(RUN + 0.45), 'poof')
    // 咬到空氣
    const CHOMP = 1.45
    b.m({ at: CHOMP, actor: 'dog', do: 'squash', amount: 0.18, dur: 0.22 }, { at: CHOMP, actor: 'dog', do: 'tilt', amount: 10, dur: 0.22 })
    b.f({ at: CHOMP, kind: 'burst', x: atMouth(DX).x, y: r1(atMouth(DX).y + 4), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.s(CHOMP, 'clink')
    b.m(ds(r2(CHOMP + 0.3), 'surprised'), { at: r2(CHOMP + 0.3), actor: 'dog', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: r2(CHOMP + 0.32), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.45, dx: 7, dy: 8 })
    // 小偷回頭比 V
    const V = 2.2
    b.m({ at: V, actor: 'cat', do: 'flip' }, cs(V, 'show'), { at: V, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(V + 0.05), kind: 'burst', actor: 'cat', emoji: '✨', n: 4, scale: 0.7, dur: 0.45 })
    b.m(ds(2.45, 'angry'), { at: 2.45, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 2.5, kind: 'pop', actor: 'dog', emoji: '💢', dur: 0.4, dx: 7, dy: 8 })
    whistle(b, 3.0)
    b.m({ at: 3.3, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    b.m({ at: 3.45, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.25 })
    b.s(3.45, 'blip')
    b.say(0.45, '小偷來了！他偷了肉！')
    return scene({
      duration: 3.85, bg: BG,
      actors: CAST(dog('drool', DX), cat('sack', 190, { hidden: true }), { meat: { ...atChest(DX), hidden: false } }),
      ...b.out(), camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 警犬跑，跑不快！小偷好快！——他拚命跑過去（好慢、滿頭汗）；小偷咻地從他後面繞到左邊；他回頭再跑，小偷又咻地繞回右邊；
  // 他停下來喘、吐舌頭，小偷摀嘴偷笑（W1）
  run: (() => {
    const b = new Bag()
    // 跑過去：腳很忙，人很慢
    b.m(ds(0.1, 'dash'), dm(0.1, 1.2, 94, DG, { ease: 'linear' }))
    for (let at = 0.15, i = 0; at < 1.3; at = r2(at + 0.2), i++) b.f({ at, kind: 'puff', actor: 'dog', n: 2, dur: 0.3 })
    b.f({ at: 0.7, kind: 'sweat', actor: 'dog', dur: 0.7 })
    b.m(cs(0.3, 'snicker'), { at: 0.6, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    // 小偷咻地繞到左邊（從他後面過去）
    const Z1 = 1.25
    b.m(cs(Z1, 'getaway'), cm(Z1, 0.3, 34, CG, { ease: 'in' }))
    b.s(Z1, 'whoosh')
    b.m(cs(r2(Z1 + 0.32), 'snicker'), { at: r2(Z1 + 0.32), actor: 'cat', do: 'flip' })
    b.f({ at: r2(Z1 + 0.32), kind: 'burst', x: 42, y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.1, dur: 0.4 })
    b.m(ds(r2(Z1 + 0.15), 'surprised'), { at: r2(Z1 + 0.15), actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    b.f({ at: r2(Z1 + 0.2), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.4, dx: 7, dy: 8 })
    // 回頭再跑
    const BACK = 1.85
    b.m({ at: BACK, actor: 'dog', do: 'flip' }, ds(BACK, 'dash'), dm(BACK, 1.45, DX, DG, { ease: 'linear' }))
    for (let at = BACK, i = 0; at < BACK + 1.45; at = r2(at + 0.2), i++) b.f({ at, kind: 'puff', actor: 'dog', n: 2, dur: 0.3 })
    // 小偷又咻地繞回右邊
    const Z2 = 3.0
    b.m(cs(Z2, 'getaway'), cm(Z2, 0.3, TX, CG, { ease: 'in' }))
    b.s(Z2, 'whoosh')
    b.m(cs(r2(Z2 + 0.32), 'snicker'), { at: r2(Z2 + 0.32), actor: 'cat', do: 'flip' })
    b.f({ at: r2(Z2 + 0.32), kind: 'burst', x: r1(TX + 10), y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.1, dur: 0.4 })
    // 喘到吐舌頭（轉回來朝右看著小偷）
    const PANT = 3.35
    b.m({ at: PANT, actor: 'dog', do: 'flip' }, ds(PANT, 'tired'), { at: PANT, actor: 'dog', do: 'squash', amount: 0.12, dur: 0.25 })
    b.f({ at: r2(PANT + 0.1), kind: 'sweat', actor: 'dog', dur: 0.9 })
    for (let at = r2(PANT + 0.35); at < 4.0; at = r2(at + 0.3)) b.m({ at, actor: 'dog', do: 'squash', amount: 0.07, dur: 0.28 })
    b.m({ at: 3.7, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 }, { at: 4.0, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.2 })
    b.say(0.3, '警犬跑，跑不快！小偷好快！')
    return scene({ duration: 4.25, bg: BG, actors: CAST(dog('whistle', DX), cat('show', TX)), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是鹿！鹿跑好快！小偷不跑了！——小鹿從左邊跳進來，在他身後的空地亮相；他跳上鹿背（坐鹿屁股那邊），鹿一路衝到小偷面前急煞；
  // 他在鹿背上對著小偷吹哨子，一道聲波打到小偷，小偷毛都豎起來、雙手舉高；他跳下來敬禮，鹿跳走；
  // 小偷看看布袋，布袋掉下來，他低頭把肉遞回來，警犬接住抱著（E1）
  'ride:鹿': (() => {
    const b = new Bag()
    b.m({ at: 0.05, actor: 'deer', do: 'enter', from: { x: -20, y: r1(DEG - 6) }, dur: 0.01 },
      { at: 0.06, actor: 'deer', do: 'moveTo', to: { x: DEX, y: DEG }, dur: 0.35, arc: 10, ease: 'linear' })
    b.m({ at: 0.42, actor: 'deer', do: 'swap', emoji: 'prop:deer-happy' })
    b.f({ at: 0.45, kind: 'burst', actor: 'deer', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.s(0.06, 'whoosh')
    b.m({ at: 0.8, actor: 'deer', do: 'hop', amount: 2, dur: 0.25 })
    b.m(ds(0.45, 'surprised'), { at: 0.45, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    b.m(ds(0.85, 'happy'))
    // 跳上鹿背
    const ON = 1.1
    b.m(ds(ON, 'jump'), dm(ON, 0.35, onDeer(DEX).x, onDeer(DEX).y, { arc: 10 }))
    b.m({ at: r2(ON + 0.35), actor: 'deer', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(ON, 'boing')
    // 一路衝過去
    const GO = 1.6
    const STOP = 104
    const GDUR = 0.55
    b.m({ at: GO, actor: 'deer', do: 'swap', emoji: 'prop:deer-shock' },
      { at: GO, actor: 'deer', do: 'moveTo', to: { x: STOP, y: DEG }, dur: GDUR, ease: 'in', anticipate: 3 },
      dm(GO, GDUR, onDeer(STOP).x, onDeer(STOP).y, { ease: 'in', anticipate: 3 }))
    for (let at = GO, i = 0; at < GO + GDUR; at = r2(at + 0.12), i++) {
      b.m({ at, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.11 }, { at, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.11 })
    }
    b.s(GO, 'whoosh')
    b.m(cs(r2(GO + 0.2), 'lookup'), { at: r2(GO + 0.2), actor: 'cat', do: 'hop', amount: 2, dur: 0.2 })
    // 急煞
    const BRAKE = r2(GO + GDUR)
    b.m({ at: BRAKE, actor: 'deer', do: 'swap', emoji: 'prop:deer' }, { at: BRAKE, actor: 'deer', do: 'tilt', amount: -8, dur: 0.3 },
      { at: BRAKE, actor: 'dog', do: 'tilt', amount: 12, dur: 0.3 })
    b.f({ at: BRAKE, kind: 'burst', x: r1(STOP - 16), y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.3, dur: 0.45 })
    b.s(BRAKE, 'slide')
    b.m(cs(r2(BRAKE + 0.05), 'surprised'))
    // 對著小偷吹哨子：聲波打到小偷的臉
    const BLOW = r2(BRAKE + 0.4)
    whistle(b, BLOW)
    b.f({ at: r2(BLOW + 0.05), kind: 'burst', x: r1(TX - 14), y: r1(CG - 8), emoji: 'prop:shout-wave', n: 1, scale: 0.9, dur: 0.45 })
    b.c({ at: r2(BLOW + 0.1), dur: 0.3, do: 'shake', amount: 0.5 })
    const UP = r2(BLOW + 0.15)
    b.m(cs(UP, 'freeze'), { at: UP, actor: 'cat', do: 'hop', amount: 5, dur: 0.3 })
    for (let at = r2(UP + 0.3); at < UP + 1.4; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.11 })
    // 跳下來敬禮；鹿開心地跳走（第二輪退修：吹完哨馬上跳下來，把時間留給還肉）
    const DOWN = r2(UP + 0.35)
    b.m(ds(DOWN, 'jump'), dm(DOWN, 0.3, EX, DG, { arc: 5 }), ds(r2(DOWN + 0.3), 'salute'))
    b.s(r2(DOWN + 0.3), 'tap')
    b.m({ at: r2(DOWN + 0.2), actor: 'deer', do: 'flip' }, { at: r2(DOWN + 0.2), actor: 'deer', do: 'swap', emoji: 'prop:deer-happy' },
      { at: r2(DOWN + 0.35), actor: 'deer', do: 'moveTo', to: { x: -30, y: DEG }, dur: 0.6, ease: 'in', arc: 6 })
    b.s(r2(DOWN + 0.35), 'whoosh')
    // 還肉，一步一步演：小偷先把布袋從背上卸下來，放在兩人中間（自己退一步）……
    const OFF = r2(DOWN + 0.3)
    b.m(cs(OFF, 'bow'), cm(OFF, 0.3, TX2))
    b.m({ at: OFF, actor: 'sack', do: 'enter', from: sackOf(TX), dur: 0.01 }, { at: OFF, actor: 'sack', do: 'swap', emoji: 'prop:sack' },
      { at: r2(OFF + 0.01), actor: 'sack', do: 'moveTo', to: SACK_DOWN, dur: 0.35, arc: 8, ease: 'in' })
    b.m({ at: r2(OFF + 0.36), actor: 'sack', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(r2(OFF + 0.36), 'plop')
    b.f({ at: r2(OFF + 0.1), kind: 'sweat', actor: 'cat', dur: 0.6 })
    // ……低頭打開袋口……
    const OPEN = r2(OFF + 0.55)
    b.m({ at: OPEN, actor: 'sack', do: 'swap', emoji: 'prop:sack-empty' }, { at: OPEN, actor: 'sack', do: 'squash', amount: 0.12, dur: 0.2 },
      { at: OPEN, actor: 'cat', do: 'tilt', amount: -10, dur: 1.0 })
    b.s(OPEN, 'poof')
    // ……骨頭先從袋口冒出來（肉在布袋後面往上升，袋口以下被擋住）……
    const PEEK = r2(OPEN + 0.25)
    b.m({ at: PEEK, actor: 'meatIn', do: 'enter', from: { x: IN_X, y: 76 }, dur: 0.01 }, { at: r2(PEEK - 0.05), actor: 'meatIn', do: 'rotateTo', amount: 90, dur: 0.01, pivot: 'center' },
      { at: r2(PEEK + 0.01), actor: 'meatIn', do: 'moveTo', to: { x: IN_X, y: 70 }, dur: 0.25, ease: 'out' },
      { at: r2(PEEK + 0.3), actor: 'meatIn', do: 'shake', amount: 0.5, dur: 0.2 })
    b.s(PEEK, 'boing')
    b.m(ds(r2(PEEK + 0.1), 'surprised'), { at: r2(PEEK + 0.1), actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(PEEK + 0.15), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.4, dx: 7, dy: 8 })
    // ……整塊肉抽出來（抽出袋口的那一下換成畫在前面的肉），轉成橫的捧在手上……
    const PULL = r2(PEEK + 0.5)
    const UP_Y = 58
    b.m({ at: PULL, actor: 'meatIn', do: 'moveTo', to: { x: IN_X, y: 66 }, dur: 0.12, ease: 'in' }, { at: r2(PULL + 0.12), actor: 'meatIn', do: 'vanish', dur: 0.01 })
    b.m({ at: r2(PULL + 0.12), actor: 'meat', do: 'enter', from: { x: IN_X, y: 66 }, dur: 0.01 }, { at: r2(PULL + 0.05), actor: 'meat', do: 'rotateTo', amount: 90, dur: 0.01, pivot: 'center' },
      { at: r2(PULL + 0.13), actor: 'meat', do: 'moveTo', to: { x: IN_X, y: UP_Y }, dur: 0.1, ease: 'out' })
    b.s(PULL, 'whoosh')
    const HANDS = { x: r1(TX2 - 0.3 * C), y: r1(CG + 0.08 * C) }
    const HOLD = r2(PULL + 0.25)
    b.m({ at: HOLD, actor: 'meat', do: 'rotateTo', amount: -90, dur: 0.3, pivot: 'center' }, { at: HOLD, actor: 'meat', do: 'moveTo', to: HANDS, dur: 0.3, arc: 4 })
    b.f({ at: r2(HOLD + 0.3), kind: 'burst', actor: 'meat', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    // ……低著頭遞過去……
    const OFFER = r2(HOLD + 0.45)
    b.m({ at: OFFER, actor: 'cat', do: 'tilt', amount: -8, dur: 0.45 }, { at: OFFER, actor: 'meat', do: 'moveTo', to: { x: r1(HANDS.x - 5), y: HANDS.y }, dur: 0.2 })
    // ……警犬伸手接住、抱在胸前
    const TAKE = r2(OFFER + 0.3)
    b.m(ds(TAKE, 'reach'), { at: r2(TAKE + 0.1), actor: 'meat', do: 'moveTo', to: atChest(EX), dur: 0.3, ease: 'out' })
    b.m(ds(r2(TAKE + 0.4), 'drool'), { at: r2(TAKE + 0.4), actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(TAKE + 0.45), kind: 'pop', actor: 'dog', emoji: '💧', dur: 0.45, dx: 4, dy: 3 })
    b.s(r2(TAKE + 0.4), 'clink')
    b.say(0.35, '是鹿！鹿跑好快！小偷不跑了！')
    // 袋子裡的那塊肉畫在布袋後面（插在 sack 前面）
    const actors = CAST(dog('tired', DX), cat('snicker', TX), { meat: { x: IN_X, y: 66 } })
    // 只畫肉的左半（轉 90 度以後是上半截，骨頭朝上），切口一直藏在布袋後面
    actors.splice(actors.findIndex((a) => a.id === 'sack'), 0, { id: 'meatIn', emoji: 'prop:meat', x: IN_X, y: 76, size: M, float: true, half: 'left', hidden: true })
    return scene({ duration: r2(TAKE + 1.0), bg: BG, actors, ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是龜！好慢！小偷回來笑他！——烏龜爬進來，他坐上龜殼；龜一步一步好慢，他指著前面急得跳腳；小偷吹著口哨走回來，
  // 在他面前偷笑；龜嚇得縮進殼裡，他滾下來趴著；小偷走回去，龜殼從他屁股旁探出來、停一下，再咻地滑走，他爬起來（W1）
  'ride:龜': (() => {
    const b = new Bag()
    b.m({ at: 0.05, actor: 'tt', do: 'enter', from: { x: -20, y: TUG }, dur: 0.01 }, { at: 0.06, actor: 'tt', do: 'moveTo', to: { x: TU0, y: TUG }, dur: 0.45, ease: 'out' })
    b.m({ at: 0.6, actor: 'tt', do: 'hop', amount: 2, dur: 0.25 })
    b.m(ds(0.45, 'surprised'), { at: 0.45, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 }, ds(0.85, 'happy'))
    // 坐上龜殼
    const ON = 1.0
    b.m(ds(ON, 'jump'), dm(ON, 0.35, onShell(TU0).x, onShell(TU0).y, { arc: 9 }))
    b.m({ at: r2(ON + 0.35), actor: 'tt', do: 'squash', amount: 0.25, dur: 0.25 })
    b.s(r2(ON + 0.35), 'plop')
    // 一步、一步，好慢
    const GO = 1.35
    const STEP = 0.45
    let x = TU0
    for (let i = 0; i < 4; i++) {
      const at = r2(GO + i * STEP)
      x = r1(x + 2.5)
      b.m({ at, actor: 'tt', do: 'moveTo', to: { x, y: TUG }, dur: 0.35 }, dm(at, 0.35, onShell(x).x, onShell(x).y))
      b.m({ at, actor: 'tt', do: 'hop', amount: 1, dur: 0.35 })
      b.s(at, 'tap')
    }
    b.f({ at: 1.7, kind: 'sweat', actor: 'tt', dur: 1.0 })
    b.m(ds(1.6, 'point'), { at: 1.6, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ds(2.2, 'stomp'), { at: 2.2, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 }, { at: 2.5, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 })
    // 小偷吹著口哨走回來，在他面前偷笑
    const WALK = 1.7
    const NEAR = 80
    b.m(cs(WALK, 'whistle'), cm(WALK, 0.9, NEAR))
    const LAUGH = 2.7
    b.m(cs(LAUGH, 'snicker'), { at: LAUGH, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = r2(LAUGH + 0.3); at < LAUGH + 0.9; at = r2(at + 0.15)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.14 })
    b.f({ at: r2(LAUGH + 0.1), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    b.m(ds(r2(LAUGH + 0.2), 'angry'))
    // 龜嚇得縮進殼裡，他滾下來趴著
    const HIDE = 3.4
    const SHELL_X = r1(x + 0.074 * TU)
    b.m({ at: HIDE, actor: 'tt', do: 'swap', emoji: 'prop:turtle-shell' }, { at: HIDE, actor: 'tt', do: 'moveTo', to: { x: SHELL_X, y: TUG }, dur: 0.01 },
      { at: HIDE, actor: 'tt', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(HIDE, 'plop')
    b.m(ds(r2(HIDE + 0.05), 'surprised'), dm(r2(HIDE + 0.05), 0.35, r1(x + 10), DG, { arc: 6 }), ds(r2(HIDE + 0.4), 'flat'))
    b.f({ at: r2(HIDE + 0.42), kind: 'puff', actor: 'dog', n: 4, dur: 0.4 })
    b.s(r2(HIDE + 0.4), 'bonk')
    // 小偷吹著口哨走回去；龜殼咻地滑走
    const AWAY = r2(HIDE - 0.05)
    b.m({ at: AWAY, actor: 'cat', do: 'flip' }, cs(AWAY, 'whistle'), cm(AWAY, 0.9, TX))
    b.m({ at: r2(AWAY + 0.9), actor: 'cat', do: 'flip' }, cs(r2(AWAY + 0.9), 'snicker'))
    // 龜殼先從他屁股旁邊探出來，停一下……再咻地滑走（全段最快的一下）
    const PEEK = r2(HIDE + 0.6)
    b.m({ at: PEEK, actor: 'tt', do: 'moveTo', to: { x: 31, y: TUG }, dur: 0.15, ease: 'out' }, { at: r2(PEEK + 0.15), actor: 'tt', do: 'squash', amount: 0.12, dur: 0.15 })
    b.s(PEEK, 'slide')
    const ZIP = r2(PEEK + 0.4)
    b.m({ at: ZIP, actor: 'tt', do: 'moveTo', to: { x: -25, y: TUG }, dur: 0.22, ease: 'in' })
    b.f({ at: r2(ZIP + 0.05), kind: 'burst', x: 26, y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.0, dur: 0.35 })
    b.s(ZIP, 'whoosh')
    // 他爬起來，喘
    const UP = r2(HIDE + 1.3)
    b.m(ds(UP, 'tired'), dm(UP, 0.6, DX), { at: UP, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(UP + 0.65), kind: 'sweat', actor: 'dog', dur: 0.6 })
    b.m({ at: r2(UP + 0.5), actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 })
    b.say(0.4, '是龜！好慢！小偷回來笑他！')
    return scene({ duration: r2(UP + 1.15), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是蝶！好小！警犬飛不高！——小蝴蝶飛進來，在他鼻尖前張著翅膀停住（好小）、再繞著他的頭飛上去；抓著他的帽子拚命拍翅膀，他離地一點點好開心
  // （「飛不高」就落在他腳剛離地的時候）；蝴蝶沒力一鬆手，他咚地趴下，蝴蝶停在他鼻子上——哈啾！蝴蝶被噴走；他爬起來喘（W1）
  'ride:蝶': (() => {
    const b = new Bag()
    b.m({ at: 0.05, actor: 'bf', do: 'enter', from: { x: 120, y: -8 }, dur: 0.01 }, { at: 0.06, actor: 'bf', do: 'moveTo', to: { x: 86, y: 34 }, dur: 0.35, ease: 'out' })
    // 飛到他鼻尖前面，張著翅膀停住（不拍）：好小的蝴蝶就在他臉前面（「好小」唸在這裡）
    const NOSE_HOV = { x: r1(DX + 15), y: r1(DG - 8) }
    const STILL = 0.75
    const GO_UP = 1.6
    b.m({ at: 0.42, actor: 'bf', do: 'moveTo', to: NOSE_HOV, dur: 0.3, ease: 'out' })
    b.m({ at: 1.0, actor: 'bf', do: 'hop', amount: 0.8, dur: 0.5 })
    b.m(ds(0.5, 'surprised'), { at: 0.5, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 })
    b.f({ at: r2(STILL + 0.05), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.45, dx: 7, dy: 8 })
    b.m(ds(1.3, 'happy'), { at: 1.3, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    // 再繞著他的頭飛上去
    const LOOP: Vec[] = [{ x: 80, y: 40 }, { x: 70, y: 30 }]
    LOOP.forEach((to, i) => b.m({ at: r2(GO_UP + i * 0.26), actor: 'bf', do: 'moveTo', to, dur: 0.25, ease: 'inOut' }))
    // 抓住帽子
    const HAT = { x: r1(DX + 1), y: r1(DG - 0.46 * D - 6) }
    const GRAB = 2.45
    for (let at = 0.4, i = 0; at < GRAB + 1.0; at = r2(at + 0.1), i++) {
      if (at > STILL - 0.05 && at < GO_UP - 0.05) continue
      b.m({ at, actor: 'bf', do: 'squash', amount: i % 2 ? -0.16 : 0.16, dur: 0.09 })
    }
    b.m({ at: r2(GRAB - 0.3), actor: 'bf', do: 'moveTo', to: HAT, dur: 0.3, arc: 4 })
    b.m(ds(GRAB, 'jump'))
    // 拚命拍：他離地一點點（腳剛離地＝「飛不高」）
    const LIFT = r2(GRAB + 0.1)
    const HIGH = 6
    b.m(dm(LIFT, 0.7, DX, r1(DG - HIGH), { ease: 'out' }), { at: LIFT, actor: 'bf', do: 'moveTo', to: { x: HAT.x, y: r1(HAT.y - HIGH) }, dur: 0.7, ease: 'out' })
    b.f({ at: r2(LIFT + 0.25), kind: 'sweat', actor: 'bf', dur: 0.7 })
    b.f({ at: r2(LIFT + 0.1), kind: 'burst', actor: 'dog', emoji: '✨', n: 4, scale: 0.7, dur: 0.5 })
    b.f({ at: r2(LIFT + 0.05), kind: 'puff', actor: 'dog', n: 3, dur: 0.35 })
    b.s(LIFT, 'whoosh')
    for (let at = r2(LIFT + 0.4); at < LIFT + 0.9; at = r2(at + 0.1)) b.m({ at, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.09 })
    // 一鬆手：咚
    const DROP = r2(LIFT + 0.9)
    b.m({ at: DROP, actor: 'bf', do: 'moveTo', to: { x: r1(HAT.x + 8), y: r1(HAT.y - 12) }, dur: 0.3, ease: 'out' })
    b.m(ds(DROP, 'surprised'), dm(DROP, 0.12, DX, DG, { ease: 'in' }), ds(r2(DROP + 0.12), 'flat'))
    b.f({ at: r2(DROP + 0.12), kind: 'puff', actor: 'dog', n: 4, dur: 0.4 })
    b.c({ at: r2(DROP + 0.12), dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(r2(DROP + 0.12), 'bonk')
    // 蝴蝶停在他鼻子上（flat 的臉在圖的 u 0.3、v 0.82，翻面後在右邊）
    const NOSE = { x: r1(DX + 0.24 * D), y: r1(DG + 0.2 * D) }
    const LAND = r2(DROP + 0.5)
    b.m({ at: LAND, actor: 'bf', do: 'moveTo', to: NOSE, dur: 0.3, arc: 3 }, { at: r2(LAND + 0.3), actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
      { at: r2(LAND + 0.3), actor: 'bf', do: 'scaleTo', amount: 0.7, dur: 0.01 })
    b.m({ at: r2(LAND + 0.5), actor: 'dog', do: 'shake', amount: 0.6, dur: 0.3 })
    const ACHOO = r2(LAND + 0.8)
    b.c(frame(r2(LAND + 0.2), 0.3, { z: 1.5, c: { x: r1(NOSE.x - 4), y: r1(NOSE.y - 12) } }), frame(r2(ACHOO - 0.05), 0.3, WC))
    // 哈啾！
    b.m(ds(ACHOO, 'sneeze'), { at: ACHOO, actor: 'dog', do: 'squash', amount: -0.1, dur: 0.2 })
    b.s(ACHOO, 'achoo')
    b.m({ at: ACHOO, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' }, { at: ACHOO, actor: 'bf', do: 'scaleTo', amount: r2(1 / 0.7), dur: 0.01 },
      { at: ACHOO, actor: 'bf', do: 'moveTo', to: { x: 128, y: 6 }, dur: 0.9, ease: 'out' }, { at: ACHOO, actor: 'bf', do: 'spin', times: 3, dur: 0.9, pivot: 'center' },
      { at: r2(ACHOO + 0.9), actor: 'bf', do: 'moveTo', to: { x: 175, y: -15 }, dur: 0.3, ease: 'in' }, { at: r2(ACHOO + 1.2), actor: 'bf', do: 'vanish', dur: 0.01 })
    // 小偷一直在偷笑
    b.m({ at: 1.3, actor: 'cat', do: 'hop', amount: 2, dur: 0.25 })
    b.m({ at: r2(DROP + 0.2), actor: 'cat', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(DROP + 0.25), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    for (let at = r2(DROP + 0.5); at < DROP + 1.0; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.11 })
    // 爬起來喘
    const UP = r2(ACHOO + 0.65)
    b.m(ds(UP, 'tired'), { at: UP, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(UP + 0.1), kind: 'sweat', actor: 'dog', dur: 0.6 })
    b.m({ at: r2(UP - 0.05), actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.35, '是蝶！好小！警犬飛不高！')
    return scene({ duration: r2(UP + 0.65), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 警犬吃了肉。小偷哭了，他也好餓！——他抱著肉往後跳開、一口吞下，只剩骨頭丟掉；小偷把面前的空布袋踢飛、大哭；
  // 肚子咕嚕叫，他摀著肚子；警犬彎下腰看他的肚子（又咕嚕一聲），站直了跟小偷對看一眼，再伸出手掌（給你，W2）
  cry: (() => {
    const b = new Bag()
    // 抱著肉往後跳開（這是我的！）
    const HOP = 0.15
    b.m(dm(HOP, 0.35, GX, DG, { arc: 7 }), { at: HOP, actor: 'meat', do: 'moveTo', to: atChest(GX), dur: 0.35, arc: 7 })
    // 一口吞下
    const BITE = 0.75
    b.m(ds(BITE, 'yawn'), { at: BITE, actor: 'meat', do: 'moveTo', to: atMouth(GX), dur: 0.15 })
    const GULP = 1.0
    b.m({ at: GULP, actor: 'meat', do: 'vanish', dur: 0.05 }, ds(GULP, 'full'), { at: GULP, actor: 'dog', do: 'squash', amount: 0.15, dur: 0.25 })
    b.m({ at: GULP, actor: 'bone', do: 'enter', from: atMouth(GX), dur: 0.01 })
    b.s(GULP, 'gulp')
    b.f({ at: r2(GULP + 0.05), kind: 'burst', actor: 'dog', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    // 骨頭丟掉
    b.m({ at: r2(GULP + 0.35), actor: 'bone', do: 'moveTo', to: { x: -10, y: 20 }, dur: 0.5, arc: 10, ease: 'linear' },
      { at: r2(GULP + 0.35), actor: 'bone', do: 'spin', times: 2, dur: 0.5, pivot: 'center' })
    b.s(r2(GULP + 0.35), 'whoosh')
    // 小偷低著頭；把地上的空布袋踢走，大哭
    b.m({ at: 0.5, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    const KICK = 1.45
    b.m(cs(KICK, 'kick'))
    b.m({ at: r2(KICK + 0.1), actor: 'sack', do: 'moveTo', to: { x: 104, y: -30 }, dur: 0.45, ease: 'out' },
      { at: r2(KICK + 0.1), actor: 'sack', do: 'spin', times: 1, dur: 0.45, pivot: 'center' })
    b.s(r2(KICK + 0.1), 'bonk')
    const CRY = 1.85
    b.m(cs(CRY, 'cry'), cm(CRY, 0.3, KX))
    b.f({ at: r2(CRY + 0.3), kind: 'burst', actor: 'cat', emoji: '💦', n: 5, scale: 0.8, dur: 0.5, dy: 6 })
    for (let at = r2(CRY + 0.35); at < CRY + 0.8; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.11 })
    // 肚子咕嚕叫：摀著肚子，想著肉
    const BELLY = { x: r1(KX - 0.04 * C), y: r1(CG + 0.12 * C) }
    const HUNGRY = 2.7
    b.m(cs(HUNGRY, 'hungry'), { at: HUNGRY, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 }, { at: r2(HUNGRY + 0.3), actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 })
    b.s(HUNGRY, 'rumble')
    b.f({ at: HUNGRY, kind: 'burst', ...BELLY, emoji: '💢', n: 3, scale: 1.1, dur: 0.6 })
    b.f({ at: r2(HUNGRY + 0.05), kind: 'bubble', actor: 'cat', emoji: 'prop:meat', scale: 1.6, dur: 1.0, dx: -8, dy: 9 })
    b.m(ds(2.3, 'surprised'), { at: 2.3, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 })
    // 警犬彎下腰看他的肚子：肚子又咕嚕一聲
    const PEEK = 3.35
    b.m(ds(PEEK, 'bow'), dm(PEEK, 0.3, r1(GX + 6), DG))
    const RUMBLE2 = r2(PEEK + 0.35)
    b.m({ at: RUMBLE2, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 })
    b.s(RUMBLE2, 'rumble')
    b.f({ at: RUMBLE2, kind: 'burst', ...BELLY, emoji: '💢', n: 3, scale: 1.2, dur: 0.6 })
    b.f({ at: r2(RUMBLE2 + 0.1), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.4, dx: 8, dy: 4 })
    // 站直了，跟小偷對看一眼（不笑）……
    const LOOK = r2(RUMBLE2 + 0.45)
    b.m(ds(LOOK, 'think'), dm(LOOK, 0.25, GX, DG), { at: r2(LOOK + 0.1), actor: 'dog', do: 'tilt', amount: 6, dur: 0.4 })
    b.m(cs(r2(LOOK + 0.1), 'peek'), { at: r2(LOOK + 0.15), actor: 'cat', do: 'tilt', amount: -6, dur: 0.4 })
    // ……再伸出手掌（給你）
    const OPEN = r2(LOOK + 0.55)
    b.m(ds(OPEN, 'reach'), { at: OPEN, actor: 'dog', do: 'squash', amount: 0.06, dur: 0.2 })
    b.f({ at: r2(OPEN + 0.1), kind: 'pop', actor: 'dog', emoji: '❤️', dur: 0.5, dx: 7, dy: 8 })
    b.s(OPEN, 'blip')
    // 小偷眼睛一亮，輕輕跳一下（W2，等「給他吃＿」）
    b.m({ at: r2(OPEN + 0.35), actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    b.say(0.4, '警犬吃了肉。小偷哭了，他也好餓！')
    return scene({ duration: r2(OPEN + 0.75), bg: BG, actors: E1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是冰！好冷！小偷在冰裡！——一大塊冰咚地掉下來；小偷開心地抱起來舔，越舔越冷、發抖、變藍，冰塊一下罩住他；
  // 警犬走過去敲敲冰塊，小偷從裡面敲回兩下，冰裂成兩半，兩個對看一眼，一起大笑
  'give:冰': (() => {
    const b = new Bag()
    const ICE_Y = gy(ICE)
    dropIn(b, 0.05, 'ice', ICE_Y)
    b.m(ds(0.45, 'surprised'), cs(0.45, 'surprised'), { at: 0.45, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 抱起來舔
    const HOLD = 0.8
    const HELD = { x: r1(KX - 0.4 * C), y: r1(CG + 0.2 * C) }
    b.m(cs(HOLD, 'heave'), { at: HOLD, actor: 'ice', do: 'moveTo', to: HELD, dur: 0.25, ease: 'out' })
    for (const at of [1.05, 1.25]) {
      b.m({ at, actor: 'cat', do: 'tilt', amount: -8, dur: 0.18 }, { at, actor: 'ice', do: 'shake', amount: 0.5, dur: 0.18 })
      b.s(at, 'gulp')
    }
    // 好冷：發抖、變藍
    const COLD = 1.45
    b.m(cs(COLD, 'scared'), { at: COLD, actor: 'ice', do: 'moveTo', to: { x: r1(KX - 22), y: ICE_Y }, dur: 0.2, ease: 'in' })
    b.m({ at: COLD, actor: 'cat', do: 'tint', filter: 'saturate(0.6) brightness(1.15)' })
    for (let at = COLD; at < 2.2; at = r2(at + 0.1)) b.m({ at, actor: 'cat', do: 'shake', amount: 1, dur: 0.09 })
    b.f({ at: r2(COLD + 0.05), kind: 'pop', actor: 'cat', emoji: '🥶', dur: 0.5, dx: -4, dy: 9 })
    // 冰塊一下罩住他
    const FREEZE = 2.2
    b.m({ at: FREEZE, actor: 'ice', do: 'moveTo', to: { x: KX, y: ICE_Y }, dur: 0.15, arc: 6 },
      { at: FREEZE, actor: 'ice', do: 'scaleTo', amount: 1.55, dur: 0.15 },
      { at: FREEZE, actor: 'ice', do: 'tint', filter: 'opacity(0.72)' },
      cs(FREEZE, 'surprised'), { at: FREEZE, actor: 'cat', do: 'tint', filter: 'saturate(0.4) brightness(1.2) hue-rotate(10deg)' })
    b.m({ at: r2(FREEZE + 0.15), actor: 'ice', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(FREEZE + 0.15), kind: 'burst', actor: 'ice', emoji: '❄️', n: 6, scale: 0.9, dur: 0.6 })
    b.s(r2(FREEZE + 0.15), 'crack')
    // 警犬走過去敲敲冰塊
    const KNOCK = 2.9
    b.m(ds(r2(KNOCK - 0.5), 'walk'), dm(r2(KNOCK - 0.5), 0.45, 90), ds(KNOCK, 'reach'))
    for (const at of [KNOCK, r2(KNOCK + 0.25)]) {
      b.m({ at, actor: 'dog', do: 'tilt', amount: 8, dur: 0.15 }, { at, actor: 'ice', do: 'shake', amount: 0.5, dur: 0.15 })
      b.s(at, 'tap')
    }
    // 小偷從裡面敲回兩下
    const BACK = r2(KNOCK + 0.75)
    b.m(cs(r2(BACK - 0.1), 'push'), ds(r2(BACK - 0.1), 'surprised'))
    for (const at of [BACK, r2(BACK + 0.25)]) {
      b.m({ at, actor: 'cat', do: 'tilt', amount: -8, dur: 0.15 }, { at, actor: 'ice', do: 'shake', amount: 0.7, dur: 0.15 })
      b.f({ at, kind: 'burst', x: r1(KX - 15), y: r1(CG - 2), emoji: '💥', n: 1, scale: 0.8, dur: 0.25 })
      b.s(at, 'tap')
    }
    // 冰裂成兩半，往兩邊倒開、碎掉
    const CRACK = r2(BACK + 0.6)
    const BIG = 1.55
    b.m({ at: CRACK, actor: 'ice', do: 'swap', emoji: 'prop:ice', half: 'left' },
      { at: CRACK, actor: 'ice2', do: 'enter', from: { x: KX, y: ICE_Y }, dur: 0.01 }, { at: CRACK, actor: 'ice2', do: 'scaleTo', amount: BIG, dur: 0.01 },
      { at: CRACK, actor: 'ice2', do: 'tint', filter: 'opacity(0.72)' })
    b.s(CRACK, 'crack')
    b.c({ at: CRACK, dur: 0.25, do: 'shake', amount: 0.6 })
    b.m({ at: r2(CRACK + 0.1), actor: 'ice', do: 'moveTo', to: { x: r1(KX - 7), y: ICE_Y }, dur: 0.3, ease: 'out' }, { at: r2(CRACK + 0.1), actor: 'ice', do: 'rotateTo', amount: -18, dur: 0.3 },
      { at: r2(CRACK + 0.1), actor: 'ice2', do: 'moveTo', to: { x: r1(KX + 1), y: ICE_Y }, dur: 0.3, ease: 'out' }, { at: r2(CRACK + 0.1), actor: 'ice2', do: 'rotateTo', amount: 18, dur: 0.3 })
    b.m({ at: r2(CRACK + 0.35), actor: 'ice', do: 'vanish', dur: 0.2 }, { at: r2(CRACK + 0.35), actor: 'ice2', do: 'vanish', dur: 0.2 })
    b.f({ at: r2(CRACK + 0.35), kind: 'burst', x: KX, y: r1(CG + 4), emoji: '❄️', n: 7, scale: 0.9, dur: 0.5 })
    b.m(cs(r2(CRACK + 0.1), 'surprised'), { at: r2(CRACK + 0.1), actor: 'cat', do: 'tint', filter: '' }, { at: r2(CRACK + 0.1), actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: r2(CRACK + 0.1), actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    // 兩個對看一眼……
    const LOOK = r2(CRACK + 0.55)
    b.m({ at: LOOK, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.25 }, { at: LOOK, actor: 'dog', do: 'tilt', amount: 6, dur: 0.3 }, { at: LOOK, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    // ……一起大笑
    const LAUGH = r2(LOOK + 0.45)
    b.m(ds(LAUGH, 'laugh'), cs(LAUGH, 'laugh'), { at: LAUGH, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 }, { at: LAUGH, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(LAUGH + 0.05), kind: 'pop', actor: 'dog', emoji: '😆', dur: 0.6, dx: 6, dy: 4 }, { at: r2(LAUGH + 0.05), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    b.s(LAUGH, 'cheer')
    for (let at = r2(LAUGH + 0.3); at < LAUGH + 0.8; at = r2(at + 0.15)) {
      b.m({ at, actor: 'dog', do: 'shake', amount: 0.6, dur: 0.14 }, { at, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.14 })
    }
    b.say(0.7, '是冰！好冷！小偷在冰裡！')
    return scene({ duration: r2(LAUGH + 0.95), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是紅豆！好大的屁！小偷飛上天了！——一大袋紅豆咚地掉下來（袋口朝小偷），兩個人往後一跳；三顆紅豆從袋口滾出來停在中間
  // （鏡頭推近）；小偷張大嘴一顆一顆接住（「紅豆」唸在這裡），再把整袋倒進嘴裡；肚子咕嚕咕嚕，先蹲、肚子鼓起來——噗！一大團屁把他噴上天
  // （「飛上天」對到他往上衝），整個人越過警犬頭頂，只剩兩隻腳掛在畫面上緣亂踢；警犬抬頭看、捏著鼻子閃開，小偷掉下來坐著頭暈；
  // 警犬走回來伸手，小偷睜開眼、站穩，兩個互看一眼，一起大笑
  'give:豆': (() => {
    const b = new Bag()
    const BY = gy(BEAN)
    dropIn(b, 0.05, 'beans', BY, BEAN_SX)
    // 兩個人嚇得往後一跳，讓出中間
    const DX2 = 62
    const CX2 = 138
    b.m(ds(0.45, 'surprised'), dm(0.45, 0.25, DX2, DG, { arc: 4 }), cs(0.45, 'surprised'), cm(0.45, 0.25, CX2, CG, { arc: 4 }))
    // 三顆紅豆從袋口滾出來，停在中間
    const ROLL = 0.75
    const STOPS = [110, 116, 122]
    STOPS.forEach((x, i) => {
      const at = r2(ROLL + i * 0.12)
      const id = `b${i + 1}`
      b.m({ at, actor: id, do: 'enter', from: { x: BEAN_X0, y: BEAN_Y }, dur: 0.01 }, { at: r2(at + 0.01), actor: id, do: 'moveTo', to: { x, y: BEAN_Y }, dur: 0.35, ease: 'out' },
        { at: r2(at + 0.01), actor: id, do: 'hop', amount: 2, dur: 0.17 }, { at: r2(at + 0.18), actor: id, do: 'hop', amount: 1, dur: 0.15 })
      b.s(r2(at + 0.3), 'tap')
    })
    const PAUSE = 1.2
    b.c(frame(r2(ROLL + 0.1), 0.35, { z: 1.25, c: { x: 102, y: 58 } }))
    b.m(cs(PAUSE, 'surprised'), { at: PAUSE, actor: 'cat', do: 'tilt', amount: -8, dur: 0.3 })
    // 張大嘴，一顆一顆接住
    const MOUTH = { x: r1(CX2 - 0.1 * C), y: r1(CG - 0.04 * C) }
    const CATCH = 2.15
    b.m(cs(r2(CATCH - 0.15), 'drool'))
    STOPS.forEach((_, i) => {
      const at = r2(CATCH + i * 0.22)
      const id = `b${i + 1}`
      b.m({ at, actor: id, do: 'moveTo', to: MOUTH, dur: 0.18, arc: 8, ease: 'in' }, { at: r2(at + 0.18), actor: id, do: 'vanish', dur: 0.02 })
      b.m({ at: r2(at + 0.18), actor: 'cat', do: 'squash', amount: -0.06, dur: 0.15 })
      b.s(r2(at + 0.18), 'gulp')
    })
    b.c(frame(r2(CATCH + 0.6), 0.3, WC))
    // 整袋倒進嘴裡
    const POUR = 2.9
    const OVER = { x: r1(CX2 - 6), y: r1(CG - 0.45 * C) }
    b.m(cs(POUR, 'heave'), { at: POUR, actor: 'beans', do: 'moveTo', to: OVER, dur: 0.2, ease: 'out' }, { at: POUR, actor: 'beans', do: 'rotateTo', amount: 60, dur: 0.2, pivot: 'center' })
    for (const at of [3.15, 3.35]) {
      b.f({ at, kind: 'burst', x: r1(CX2 - 8), y: r1(CG - 0.2 * C), emoji: '🫘', n: 4, scale: 0.6, dur: 0.3 })
      b.m({ at, actor: 'cat', do: 'squash', amount: -0.06, dur: 0.18 })
      b.s(at, 'gulp')
    }
    b.m({ at: 3.5, actor: 'beans', do: 'moveTo', to: { x: 180, y: 10 }, dur: 0.4, arc: 8, ease: 'linear' }, { at: 3.5, actor: 'beans', do: 'spin', times: 1, dur: 0.4, pivot: 'center' })
    b.m(ds(2.9, 'giggle'))
    // 肚子咕嚕咕嚕
    const RUMBLE = 3.55
    b.m(cs(RUMBLE, 'scared'))
    for (let at = RUMBLE; at < RUMBLE + 0.4; at = r2(at + 0.1)) b.m({ at, actor: 'cat', do: 'shake', amount: 1, dur: 0.09 })
    b.s(RUMBLE, 'rumble')
    b.f({ at: r2(RUMBLE + 0.05), kind: 'sweat', actor: 'cat', dur: 0.4 })
    // 起飛拉長成半秒：先蹲下去……肚子鼓起來……噗！
    const CROUCH = 3.85
    b.m({ at: CROUCH, actor: 'cat', do: 'squash', amount: 0.25, dur: 0.3 })
    const PUFF = 4.0
    const PUFF_S = 1.12
    b.m(cs(PUFF, 'surprised'), { at: PUFF, actor: 'cat', do: 'scaleTo', amount: PUFF_S, dur: 0.15, ease: 'back' }, { at: PUFF, actor: 'cat', do: 'stretchTo', amount: 1.15, dur: 0.15, ease: 'back' })
    b.s(PUFF, 'rumble')
    const FART = 4.2
    b.f({ at: FART, kind: 'burst', x: r1(CX2 - 4), y: 64, emoji: 'prop:fart-cloud', n: 1, scale: 2.4, dur: 1.4 })
    b.s(FART, 'deflate')
    b.c({ at: FART, dur: 0.3, do: 'shake', amount: 0.7 }, frame(r2(FART - 0.15), 0.3, WIDE))
    b.m({ at: FART, actor: 'cat', do: 'scaleTo', amount: r2(1 / PUFF_S), dur: 0.1 }, { at: FART, actor: 'cat', do: 'stretchTo', amount: r2(1 / 1.15), dur: 0.1 })
    // ……整個人往上衝（「飛上天」唸在這一拍），越過警犬的頭頂；只剩兩隻腳掛在畫面上緣亂踢
    const HANG = { x: r1(DX2 + 4), y: -5 }
    const MIDAIR = { x: 104, y: 22 }
    b.m(cs(FART, 'dangle'), cm(FART, 0.3, MIDAIR.x, MIDAIR.y, { ease: 'out' }), cm(r2(FART + 0.3), 0.3, HANG.x, HANG.y, { ease: 'inOut', arc: 4 }))
    b.s(r2(FART + 0.05), 'whoosh')
    const HUNG = r2(FART + 0.6)
    for (let at = HUNG; at < HUNG + 0.7; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 1, dur: 0.11 })
    // 警犬先抬頭看……再捏著鼻子閃開
    const UPLOOK = HUNG
    b.m(ds(UPLOOK, 'surprised'), { at: UPLOOK, actor: 'dog', do: 'tilt', amount: -10, dur: 0.4 })
    b.f({ at: r2(UPLOOK + 0.05), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.4, dx: 8, dy: 6 })
    const DODGE = r2(UPLOOK + 0.45)
    b.m(ds(DODGE, 'stinky'), dm(r2(DODGE + 0.1), 0.3, 36, DG, { ease: 'out' }))
    b.f({ at: r2(DODGE + 0.1), kind: 'stink', actor: 'dog', dur: 1.0 })
    // 掉下來，坐著頭暈
    const DROP = r2(DODGE + 0.35)
    b.m(cs(DROP, 'dizzy'), cm(DROP, 0.3, HANG.x, CG, { ease: 'in' }))
    b.c({ at: r2(DROP + 0.3), dur: 0.3, do: 'shake', amount: 0.6 }, frame(r2(DROP + 0.2), 0.4, WC))
    b.s(r2(DROP + 0.3), 'bonk')
    b.f({ at: r2(DROP + 0.35), kind: 'dizzy', actor: 'cat', dur: 0.9 })
    // 警犬走回來伸手……
    const HAND = r2(DROP + 0.35)
    b.m(ds(HAND, 'walk'), dm(HAND, 0.3, 44, DG), ds(r2(HAND + 0.3), 'reach'))
    // ……小偷睜開眼、站穩
    const STAND = r2(HAND + 0.35)
    b.m(cs(STAND, 'surprised'), { at: STAND, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(STAND + 0.05), kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.35, dx: -4, dy: 6 })
    // 兩個互看一眼，一起大笑
    const LOOK = r2(STAND + 0.35)
    b.m({ at: LOOK, actor: 'dog', do: 'tilt', amount: 6, dur: 0.3 }, { at: LOOK, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    const LAUGH = r2(LOOK + 0.35)
    b.m(ds(LAUGH, 'laugh'), cs(LAUGH, 'laugh'), { at: LAUGH, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 }, { at: LAUGH, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(LAUGH + 0.05), kind: 'pop', actor: 'dog', emoji: '😆', dur: 0.6, dx: 6, dy: 4 }, { at: r2(LAUGH + 0.05), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    b.s(LAUGH, 'cheer')
    for (let at = r2(LAUGH + 0.3); at < LAUGH + 0.8; at = r2(at + 0.15)) {
      b.m({ at, actor: 'dog', do: 'shake', amount: 0.6, dur: 0.14 }, { at, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.14 })
    }
    // 「是紅豆」唸在他一顆一顆接紅豆的時候，「飛上天」（音檔 2.5 秒處）對到他往上衝的那一拍（FART + 0.1）
    b.say(1.9, '是紅豆！好大的屁！小偷飛上天了！')
    return scene({ duration: r2(LAUGH + 0.75), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是飯！好多飯！小偷的肚子好大！——一大鍋白飯咚地掉下來（警犬往後一跳讓出位子）；小偷走到鍋子右邊，彎腰把嘴湊到飯邊，大口吃三口：
  // 鍋裡的飯一口比一口低，他的肚子一口比一口大、往下鼓成一顆圓球，上半身被肚子頂得一口比一口高（雙手一直按在肚子上緣）；
  // 退開來按著大肚子停半拍；打一個大嗝，把自己震得往後翻一圈（鏡頭往右跟），咚地坐在地上，頭暈一下，再摸摸肚子
  'give:飯': (() => {
    const b = new Bag()
    const RY = gy(RICE)
    const POT_X = 90
    dropIn(b, 0.05, 'rice', RY, POT_X)
    b.f({ at: 0.4, kind: 'burst', actor: 'rice', emoji: 'prop:popcorn', n: 6, scale: 0.45, dur: 0.5 })
    // 警犬往後一跳，讓出鍋子左邊
    const DOGX = 58
    b.m(ds(0.45, 'surprised'), dm(0.45, 0.25, DOGX, DG, { arc: 4 }), cs(0.45, 'surprised'), { at: 0.45, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 走到鍋子右邊（嘴在飯邊，整張臉在鍋沿上面）
    const WALK = 0.8
    const EATX = 111
    b.m(cs(WALK, 'walk'), cm(WALK, 0.3, EATX), cs(r2(WALK + 0.3), 'eat'))
    // 肚子的四個階段：直徑 DIA（圓的，不壓扁）。肚子的底一直停在腳上面（BOT），往下、往前鼓；
    // 上半身（chest）被肚子頂高，雙手（eat 的手在 v 0.74～0.81，中心在小偷 y 下面 13）一直按在肚子的上緣
    const DIA = [10.5, 16, 20.5, 25]
    const BOT = 20
    /** 西瓜轉了 90 度看起來偏高：橫向拉寬一點（stretch 0.9），才是一顆圓球 */
    const WIDEN = 0.9
    const sOf = (i: number) => r2(DIA[i] / 28)
    const syOf = (i: number) => r2(sOf(i) / WIDEN)
    const raise = (i: number) => r1(Math.max(0, WIDEN * DIA[i] - (BOT - 11)))
    const bxOf = (x: number, i: number) => r1(x + 1 - 0.3 * (DIA[i] - DIA[0]))
    const byOf = (i: number) => r1(CG + BOT - (WIDEN * DIA[i]) / 2)
    // 小偷本人只留下半截（腳），上半截由 chest 畫在肚子前面：兩層的接縫藏在肚子後面
    const ON = 1.15
    b.m({ at: ON, actor: 'cat', do: 'swap', emoji: B('eat'), half: 'bottom', cut: CHEST_CUT }, { at: ON, actor: 'cat', do: 'squash', amount: 0.04, dur: 0.15 })
    // enter 是從 from 走到「目前的位置」：先把 chest 搬到 EATX 再出場
    b.m({ at: ON, actor: 'chest', do: 'moveTo', to: { x: EATX, y: CG }, dur: 0.01 }, { at: ON, actor: 'chest', do: 'enter', from: { x: EATX, y: CG }, dur: 0.01 },
      { at: ON, actor: 'chest', do: 'squash', amount: 0.04, dur: 0.15 },
      { at: ON, actor: 'belly', do: 'moveTo', to: { x: bxOf(EATX, 0), y: beltY(byOf(0), syOf(0)) }, dur: 0.01 },
      { at: ON, actor: 'belly', do: 'enter', from: { x: bxOf(EATX, 0), y: beltY(byOf(0), syOf(0)) }, dur: 0.01 },
      { at: ON, actor: 'belly', do: 'rotateTo', amount: 90, dur: 0.01, pivot: 'center' },
      { at: ON, actor: 'belly', do: 'scaleTo', amount: sOf(0), dur: 0.01 }, { at: ON, actor: 'belly', do: 'stretchTo', amount: WIDEN, dur: 0.01 })
    // 彎腰吃三口：飯一口比一口低，肚子一口比一口大、上半身一口比一口高
    const BITES = [1.2, 1.75, 2.3]
    const CUTS = [0.32, 0.42, 0.52]
    BITES.forEach((at, i) => {
      b.m({ at, actor: 'chest', do: 'tilt', amount: -(14 + 4 * i), dur: 0.4 })
      b.m({ at: r2(at + 0.15), actor: 'rice', do: 'swap', emoji: 'prop:rice-pot', half: 'bottom', cut: CUTS[i] }, { at: r2(at + 0.15), actor: 'rice', do: 'shake', amount: 0.6, dur: 0.15 })
      b.f({ at: r2(at + 0.15), kind: 'burst', x: r1(POT_X + 8), y: r1(RY - 8), emoji: 'prop:popcorn', n: 5, scale: 0.45, dur: 0.35 })
      b.s(r2(at + 0.3), 'gulp')
      const g = r2(at + 0.4)
      b.m({ at: g, actor: 'belly', do: 'scaleTo', amount: r2(sOf(i + 1) / sOf(i)), dur: 0.2, ease: 'back' },
        { at: g, actor: 'belly', do: 'moveTo', to: { x: bxOf(EATX, i + 1), y: beltY(byOf(i + 1), syOf(i + 1)) }, dur: 0.2, ease: 'back' },
        { at: g, actor: 'chest', do: 'moveTo', to: { x: EATX, y: r1(CG - raise(i + 1)) }, dur: 0.2, ease: 'back' })
      b.f({ at: r2(g + 0.1), kind: 'burst', x: bxOf(EATX, i + 1), y: byOf(i + 1), emoji: '✨', n: 3 + i, scale: 0.6 + 0.15 * i, dur: 0.4 })
      b.s(g, 'boing')
    })
    const LAST = DIA.length - 1
    b.m(ds(1.5, 'giggle'))
    // 退開來，雙手按著大肚子；停半拍
    const BACKOFF = 2.95
    const BACK_X = 116
    const R3 = raise(LAST)
    b.m(cm(BACKOFF, 0.3, BACK_X), { at: BACKOFF, actor: 'chest', do: 'moveTo', to: { x: BACK_X, y: r1(CG - R3) }, dur: 0.3 },
      { at: BACKOFF, actor: 'belly', do: 'moveTo', to: { x: bxOf(BACK_X, LAST), y: beltY(byOf(LAST), syOf(LAST)) }, dur: 0.3 })
    const PAT = r2(BACKOFF + 0.35)
    b.m({ at: PAT, actor: 'belly', do: 'squash', amount: 0.1, dur: 0.25 }, { at: PAT, actor: 'chest', do: 'hop', amount: 1.5, dur: 0.25 })
    b.s(PAT, 'boing')
    b.m(ds(3.1, 'point'), { at: 3.1, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    b.f({ at: 3.15, kind: 'pop', actor: 'dog', emoji: '😮', dur: 0.5, dx: 7, dy: 8 })
    // 打一個大嗝……
    const HIC = 3.85
    for (const id of ['cat', 'chest', 'belly']) b.m({ at: HIC, actor: id, do: 'hop', amount: 4, dur: 0.25 })
    b.f({ at: HIC, kind: 'burst', x: r1(BACK_X - 8), y: r1(CG - R3 - 2), emoji: '💨', n: 1, scale: 0.8, dur: 0.4 })
    b.s(HIC, 'hic')
    // ……把自己震得往後翻一圈：三層都繞著肚子的中心轉（鏡頭往右跟，整圈都在畫面裡）
    const ROLL = r2(HIC + 0.3)
    const N = 10
    const STEP = 0.07
    const LAND_X = 128
    const P0 = { x: bxOf(BACK_X, LAST), y: byOf(LAST) }
    const SHIFT = LAND_X - BACK_X
    /** 翻到頭朝下的時候頭還在地面上：整個人先被嗝震上去 */
    const HIGH = 30
    // 翻滾時腳縮起來（下半截先收掉，落地再換成坐著的腳）；肚子以自己的中心轉，上半身（float）以腳底為支點轉，
    // 把上半身的腳底對準肚子的中心，兩層就繞同一點轉、一起走同一條弧線（各自繞圈的話引擎會依速度拉伸，兩層會裂開）
    const HIP = r1(0.42 * C)
    b.m({ at: HIC, actor: 'chest', do: 'moveTo', to: { x: P0.x, y: r1(P0.y - HIP) }, dur: 0.25 })
    b.m({ at: ROLL, actor: 'cat', do: 'vanish', dur: 0.06 })
    b.m({ at: ROLL, actor: 'chest', do: 'rotateTo', amount: 360, dur: r2(N * STEP), ease: 'linear' },
      { at: ROLL, actor: 'belly', do: 'rotateTo', amount: 360, dur: r2(N * STEP), ease: 'linear', pivot: 'center' })
    const P1 = { x: r1(P0.x + SHIFT), y: P0.y }
    b.m({ at: ROLL, actor: 'chest', do: 'moveTo', to: { x: P1.x, y: r1(P1.y - HIP) }, dur: r2(N * STEP), ease: 'linear', arc: HIGH },
      { at: ROLL, actor: 'belly', do: 'moveTo', to: { x: P1.x, y: beltY(P1.y, syOf(LAST)) }, dur: r2(N * STEP), ease: 'linear', arc: HIGH })
    b.s(ROLL, 'whoosh')
    b.c(frame(r2(ROLL - 0.1), 0.6, { z: 1.25, c: { x: 96, y: 52 } }))
    // 咚！坐在地上（腳換成坐著的 full），頭暈一下
    const LAND = r2(ROLL + N * STEP)
    // 坐著：腳伸到肚子前面（full 的腳往前挪），肚子坐在大腿上（往上一點），看得出他是坐在地上
    const SIT = 4
    b.m({ at: r2(LAND - 0.03), actor: 'cat', do: 'moveTo', to: { x: r1(LAND_X - 7), y: CG }, dur: 0.01 },
      { at: LAND, actor: 'cat', do: 'enter', from: { x: r1(LAND_X - 7), y: CG }, dur: 0.01 },
      { at: LAND, actor: 'cat', do: 'swap', emoji: B('full'), half: 'bottom', cut: 0.8 },
      { at: LAND, actor: 'belly', do: 'moveTo', to: { x: r1(P0.x + SHIFT + 1), y: beltY(r1(P0.y - SIT), syOf(LAST)) }, dur: 0.12 },
      { at: LAND, actor: 'chest', do: 'moveTo', to: { x: LAND_X, y: r1(CG - R3 - SIT) }, dur: 0.12 })
    for (const id of ['cat', 'chest', 'belly']) b.m({ at: LAND, actor: id, do: 'squash', amount: 0.15, dur: 0.25 })
    b.c({ at: LAND, dur: 0.3, do: 'shake', amount: 0.6 })
    b.f({ at: LAND, kind: 'puff', x: LAND_X, y: 74, n: 5, dur: 0.45 })
    b.s(LAND, 'bonk')
    b.f({ at: r2(LAND + 0.1), kind: 'dizzy', actor: 'cat', dur: 0.6 })
    b.m(ds(r2(ROLL + 0.2), 'laugh'), { at: r2(ROLL + 0.2), actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = r2(ROLL + 0.5); at < ROLL + 1.0; at = r2(at + 0.15)) b.m({ at, actor: 'dog', do: 'shake', amount: 0.6, dur: 0.14 })
    // 坐起來摸摸肚子：上半身左右晃、肚子跟著抖，好滿足
    const RUB = r2(LAND + 0.75)
    for (let i = 0; i < 3; i++) {
      const at = r2(RUB + i * 0.28)
      b.m({ at, actor: 'chest', do: 'tilt', amount: i % 2 ? 5 : -5, dur: 0.26 }, { at, actor: 'belly', do: 'squash', amount: 0.06, dur: 0.26 })
    }
    b.f({ at: r2(RUB + 0.1), kind: 'pop', actor: 'cat', emoji: '😋', dur: 0.8, dx: -6, dy: 2 })
    b.s(RUB, 'boing')
    b.say(0.4, '是飯！好多飯！小偷的肚子好大！')
    return scene({ duration: r2(RUB + 1.1), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),
}

export default scenes
