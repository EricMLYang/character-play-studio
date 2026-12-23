import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小偷要過河：小偷（hero:burglar）的第二本故事。大白天的河邊（暖黃的天、綠草地，藍灰色的他和藍色的河都跳得出來）。
//
// 舞台（2026-12-06 退修重排：原本只有一條藍色水帶，像水窪、跨一步就過去）：從旁邊看一條河的切面——
// 左右各一塊高高的土堤（props-62 bank，右岸 flip），土堤上面是草地；中間一大段又寬又深的河水（props-61 river-side，擠窄拉高），
// 河水後面墊著河底的濕泥巴（props-62 riverbed，牛把水喝光時露出來）。他站左岸、魚躺在右岸的水邊，鏡頭整段固定，
// 遮住字也指得出「他從左岸出發、在右岸上岸」。陣列裡排在河水前面的角色，掉進河裡就只露上半身。
//
// 好大的魚！：大魚從河裡跳出來，撲通落在右岸的水邊一跳一跳；他從左邊踮腳溜進來，看見魚，流口水、偷笑。
// 魚在河那頭，他過不去：他走到左岸邊，伸腳一碰水——好冰，跳回來抖；生氣、哭，托著下巴想（W1）。
// 叫＿來（有目標；三個都在一秒內出現）：
//   龜：咕嚕咕嚕，大烏龜從河裡冒出來對他笑；他跳上龜殼（ride），龜轉身從左岸游到右岸（鏡頭不動），他跳上右岸、雙腳落地停半拍。
//   蜂：小蜜蜂先在天上側身停一下（唸「是蜂」），飛去抓他的頭巾拚命拍，拉不起來；氣起來繞到屁股後面——叮！
//     他摀著屁股彈上天（stung，鏡頭先退一點，筋斗整個在畫面裡）、撲通掉在河中間亂揮（flail），濕答答爬回左岸噴一口水（wet）。
//   牛：乳牛從右岸衝進河裡，低頭大口喝（cow-drink），河水越來越低、露出河底、牛肚子越來越大（cow-full）；
//     他走下河底，早半步停下來得意地抬腳，牛鼓著腮看他一眼——噗，一道水柱（cow-spray）把他噴回左岸，河又滿了；牛不好意思地爬上右岸走掉。
// 小偷抱起大魚：龜沉回水裡；他嘿咻抱起比他還大的魚（carry），跳一下；魚猛甩，差點脫手，他撲上去抱回來（W2）。
// ＿要他的魚（都可以，三個結局都收在 E：魚回到河裡不見了，他坐在右岸頭暈）：
//   燕：燕子先在空空的天上側身停一下（唸「是燕子」），俯衝下來抓住魚往上拉（swallow-carry）；他抓著不放（tug），連他一起拉上天（dangle）、
//     在河上面亂踢；燕子沒力了一放，魚撲通掉回河裡，他咚一聲摔回右岸。
//   豹：豹從左岸衝進來急煞（整隻在畫面裡），一跳跳過河；他抱著魚往右跑（runhold），豹追過來一撲，他從豹頭上跳回河邊；
//     豹急煞（揚起灰塵雲）、轉身再衝，他往上一跳，豹從他腳下衝過去、煞不住掉進河裡；魚也被甩進河裡。豹濕答答爬上左岸走掉。
//   蛇：花花的蛇從河裡冒出來（整條先露出來），一下把魚整條纏住（snake-wrap）；他抓著魚跟蛇拔河，一步一步換姿勢（tug、heave、scared、angry）——
//     魚像肥皂一樣咻地滑出去跳進河裡，他一屁股坐下；蛇在他和河中間把自己打成蝴蝶結頭暈（snake-knot），兩個一起暈，蛇再跳回河裡。
// 回馬槍（魚回河裡了！魚親了他一下！）：魚從右岸邊的水裡探頭，跳起來在他臉上親一下（fish-pucker，小小的唇印），撲通跳回去；
//   他臉紅通通、眼睛變愛心（blush），偷笑。
// 聲音：踮腳 tap、碰水 splash、冒出來 bubble、跳上去 boing、划水 splash、蜂 whoosh、叮 bonk、喝 gulp、噴 splash、跑 whoosh、撲通 splash、拔河 slide、滑出去 poof、親 blip。
//
// 站位（接戲靠這幾個數字）：土堤頂 BT 56，他（size S 48）站在土堤上 y CG；朝右（flip）。
// W1（等「叫＿來」）：他在左岸 BX 擺 ponder，魚躺在右岸水邊 FX。
// W2（等「＿要他的魚」）：他在右岸 CX 擺 carry 抱著魚（魚在 heldFish(CX)）。
// E（三個結局的結尾＝最後一頁的開頭）：他在右岸 EX 擺 dizzy（朝右），魚在河底看不見。
// 鏡頭：整本固定在 WC（兩岸與整條河都在）；只有燕子把他拉上天時往上看、蜂把他彈上天時退一點、豹追到右邊時往右看。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 大白天的河邊：暖黃的天、綠草地 */
const BG = { top: '#FFD27F', bottom: '#FFF0C8', floor: '#86BF4E', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)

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

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 整條河與兩岸（x 6～146）：他佔畫面高度五成多 */
const WC: Frame = { z: 1.1, c: { x: 76, y: 45 } }
/** 往右看（x 20～160）：豹在右岸追他 */
const RC: Frame = { z: 1.1, c: { x: 87, y: 45 } }
/** 被燕子拉上天：退成全景，看得到燕子上面的天和他的腳離水多高 */
const SKY: Frame = { z: 0.95, c: { x: 80, y: 45 } }
/** 被蜂叮得彈上天：退成全景，筋斗不會被上緣切掉 */
const WIDE: Frame = { z: 1.02, c: { x: 80, y: 45 } }

// —— 河岸：從旁邊看的一塊土堤（草面在圖的 v 0.17；右邊 u 0.72 以後是往下的土坡）
const BT = 56
const KS = 70
const KY = r1(BT + (0.5 - 0.17) * KS)
/** 左岸（坡在右邊）、右岸（flip，坡在左邊）；外面再各墊一塊，鏡頭往旁邊看也不會露出切口 */
const BANKS: Actor[] = [
  { id: 'bankL2', emoji: 'prop:bank-open', x: -2, y: KY, size: KS },
  { id: 'bankR2', emoji: 'prop:bank-open', x: 144, y: KY, size: KS, flip: true },
  // 用外側沒有描邊的 bank-open，不然兩塊接起來地上會有一條直直的黑線
  { id: 'bankL', emoji: 'prop:bank-open', x: 28, y: KY, size: KS },
  { id: 'bankR', emoji: 'prop:bank-open', x: 114, y: KY, size: KS, flip: true },
]
/** 站在土堤上：腳底的高度 */
const FL = BT + 1
const onBank = (size: number) => r1(FL - 0.461 * size)

// —— 河水：props-61 river-side（寬扁，內容在 v 0.732～0.961），擠窄成 RW 倍寬、拉高；河底在 92
const RS = 97
const RX = 71
const RY = r1(92 - 0.461 * RS)
const RW = 0.74
/** 水面的高度（兩岸之間 x 42～100 看得到水） */
const WATER = r1(92 - (0.229 * RS) / RW)
const river = (): Actor => ({ id: 'river', emoji: 'prop:river-side', x: RX, y: RY, size: RS })
/** 河水變淺成 h 倍高（寬度不變）：scaleTo √h ＋ stretchTo 1／√h 同時做 */
const riverLevel = (at: number, dur: number, h: number): Move[] => [
  { at, dur, actor: 'river', do: 'scaleTo', amount: r2(Math.sqrt(h)), ease: 'linear' },
  { at, dur, actor: 'river', do: 'stretchTo', amount: r2(1 / Math.sqrt(h)), ease: 'linear' },
]
/** 每段一開始：把河擠窄、拉高 */
const RIVER0: Move = { at: 0, dur: 0, actor: 'river', do: 'stretchTo', amount: RW }
/** 河底的濕泥巴（墊在河水後面，水被喝光才看得到） */
const bed = (): Actor => ({ id: 'bed', emoji: 'prop:riverbed', x: RX, y: r1(92 - 0.457 * 74), size: 74 })

// —— 小偷：朝右（flip）
const S = 48
/** 站在土堤上（hero 的腳底在 y＋0.459×size） */
const CG = r1(FL - 0.459 * S)
const BX = 32
const LX = 104
const CX = 112
const EX = 112
const B = (pose: string) => `hero:burglar/${pose}`
const cat = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'cat', emoji: B(pose), x, y: CG, size: S, flip: true, ...more })
const cs = (at: number, pose: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: B(pose) })
const cm = (at: number, dur: number, x: number, y = CG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'cat', do: 'moveTo', to: { x, y }, ...more })
/** 踮腳走（一步一小跳、嗒一聲） */
const tiptoe = (b: Bag, t0: number, x0: number, x1: number, n: number, gap = 0.26, hop = 1.8) => {
  for (let i = 0; i < n; i++) {
    const at = r2(t0 + i * gap)
    b.m(cm(at, r2(gap - 0.03), r1(x0 + ((x1 - x0) * (i + 1)) / n)), { at, actor: 'cat', do: 'hop', amount: hop, dur: r2(gap - 0.03) })
    b.s(r2(at + gap - 0.05), 'tap')
  }
  return r2(t0 + n * gap)
}

// —— 魚（props-53 fish，頭朝左；親親、跳起來是 props-61）：躺在右岸的水邊，頭朝河
const FS = 34
const FX = 128
const FY = onBank(FS)
const fish = (more: Partial<Actor> = {}): Actor => ({ id: 'fish', emoji: 'prop:fish', x: FX, y: FY, size: FS, ...more })
const fs = (at: number, pose: string): Move => ({ at, actor: 'fish', do: 'swap', emoji: `prop:${pose}` })
/** 抱在懷裡的魚（carry 的手臂圈在圖的 u 0.28、v 0.55，朝右翻過來；魚放低一點，才不會蓋住他的臉） */
const heldFish = (x: number, y = CG): Vec => ({ x: r1(x + 0.28 * S), y: r1(y + 0.23 * S - 0.2 * FS) })
/** 魚在岸上跳一下，甩出水珠（剛從河裡出來，濕濕的） */
const flop = (b: Bag, at: number, k = 1) => {
  b.m({ at, actor: 'fish', do: 'hop', amount: 4 * k, dur: 0.32 }, { at, actor: 'fish', do: 'tilt', amount: 18 * k, dur: 0.32 })
  b.f({ at: r2(at + 0.05), kind: 'burst', actor: 'fish', emoji: '💦', n: 3, scale: 0.6, dur: 0.35 })
  b.s(at, 'plop')
}
/** 撲通：一大朵水花 */
const splash = (b: Bag, at: number, x: number, scale = 1) => {
  b.f({ at, kind: 'burst', x, y: r1(WATER - 3), emoji: 'prop:splash', n: 1, scale: 2.4 * scale, dur: 0.5 })
  b.f({ at: r2(at + 0.03), kind: 'burst', x, y: r1(WATER - 5), emoji: '💦', n: 6, scale: 0.9 * scale, dur: 0.55 })
  b.s(at, 'splash')
}

// —— 龜（props-5 turtle，頭朝左；殼在圖的右半邊）：泡在河裡，殼露出水面
const TS = 40
const TY = r1(70 - 0.461 * TS)
const T0 = 62
const T1 = 90
const turtle = (more: Partial<Actor> = {}): Actor => ({ id: 'tt', emoji: 'prop:turtle', x: T0, y: r1(TY + 24), size: TS, hidden: true, ...more })
/** 騎在龜殼上的他（ride 的屁股在圖的 v 0.75） */
const RIDE_Y = r1(TY - 0.16 * TS + 6 - 0.25 * S)

// —— 蜂（props-6 bee、bee-sting；props-61 bee-carry）
const BS = 22
const bee = (): Actor => ({ id: 'bee', emoji: 'prop:bee', x: 180, y: 10, size: BS, float: true, hidden: true })

// —— 牛（props-40 cow 跑來；喝水、脹大、噴水是 props-61）
const COS = 36
const COX = 86
/** 站在右岸上 */
const COB = onBank(COS)
/** 在右岸側身煞住亮相的位置（站在魚前面） */
const COB_X = 96
/** 站在河裡（腳泡在水裡） */
const COY = r1(76 - 0.461 * COS)
const cow = (): Actor => ({ id: 'cow', emoji: 'prop:cow', x: 190, y: COB, size: COS, hidden: true })

// —— 燕（props-13 swallow；props-61 swallow-carry）
const WS = 24
const swallow = (): Actor => ({ id: 'sw', emoji: 'prop:swallow', x: 190, y: -10, size: WS, float: true, hidden: true })

// —— 豹（props-35）：從左岸進來
const LS = 34
const LB = onBank(LS)
const leo = (): Actor => ({ id: 'leo', emoji: 'prop:leopard-run', x: -30, y: LB, size: LS, hidden: true })
const ls = (at: number, pose: string): Move => ({ at, actor: 'leo', do: 'swap', emoji: `prop:${pose}` })

// —— 蛇（props-36 snake-flower、snake-wrap；props-61 snake-knot）：從河裡冒出來（排在河水後面，整條都看得到）
const NS = 34
const snake = (): Actor => ({ id: 'sn', emoji: 'prop:snake-flower', x: 84, y: r1(WATER + 4 - 0.461 * NS), size: NS, hidden: true })

/** 全部的角色（陣列順序＝繪製順序：掉進河裡的排在河水前面；土堤蓋住河水的兩端） */
const CAST = (catActor: Actor, fishActor: Actor, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  bed(),
  { ...turtle(), ...extra.tt },
  { ...leo(), ...extra.leo },
  catActor,
  fishActor,
  { ...cow(), ...extra.cow },
  river(),
  ...BANKS,
  { ...snake(), ...extra.sn },
  { ...bee(), ...extra.bee },
  { ...swallow(), ...extra.sw },
]
const W1 = (): Actor[] => CAST(cat('ponder', BX), fish())
const W2 = (): Actor[] => CAST(cat('carry', CX), fish({ ...heldFish(CX), float: true }))
const E = (): Actor[] => CAST(cat('dizzy', EX), fish({ x: 74, y: 96, hidden: true }))

const scenes: Scenes = {
  // 好大的魚！小偷好想要！——大魚從河裡跳出來，撲通落在右岸水邊一跳一跳；他從左邊踮腳溜進來，一看，嚇一跳（❗），想著魚流口水、偷笑
  fish: (() => {
    const b = new Bag()
    b.m(RIVER0)
    splash(b, 0.15, 84, 0.8)
    b.m({ at: 0.15, actor: 'fish', do: 'enter', from: { x: 84, y: 80 }, dur: 0.01 }, fs(0.15, 'fish-jump'),
      { at: 0.16, actor: 'fish', do: 'moveTo', to: { x: FX, y: FY }, dur: 0.6, arc: 12, ease: 'linear' })
    b.m(fs(0.76, 'fish'), { at: 0.76, actor: 'fish', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(0.76, 'plop')
    flop(b, 1.05)
    const IN = tiptoe(b, 0.3, -14, BX, 5)
    b.m(cs(IN, 'surprised'), { at: IN, actor: 'cat', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: r2(IN + 0.02), kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.45, dx: 6, dy: 9 })
    flop(b, r2(IN + 0.3), 1.3)
    b.f({ at: r2(IN + 0.35), kind: 'burst', actor: 'fish', emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    // 想著魚、流口水
    b.m(cs(r2(IN + 0.7), 'happy'), { at: r2(IN + 0.7), actor: 'cat', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(IN + 0.75), kind: 'bubble', actor: 'cat', emoji: 'prop:fish', scale: 1.4, dur: 1.3, dx: 13, dy: 16 })
    b.s(r2(IN + 0.7), 'gulp')
    // 伸手搆
    b.m(cs(r2(IN + 1.6), 'reach'), { at: r2(IN + 1.6), actor: 'cat', do: 'tilt', amount: 8, dur: 0.4 })
    flop(b, r2(IN + 1.9))
    b.m({ at: r2(IN + 2.2), actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 })
    // 口水流下來、再縮著肩偷笑（不要停在伸手的樣子）
    b.m(cs(r2(IN + 2.5), 'drool'), { at: r2(IN + 2.5), actor: 'cat', do: 'squash', amount: 0.08, dur: 0.2 })
    b.f({ at: r2(IN + 2.55), kind: 'pop', actor: 'cat', emoji: '💧', dur: 0.5, dx: 8, dy: 9 })
    b.m(cs(r2(IN + 3.05), 'giggle'), { at: r2(IN + 3.05), actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.say(r2(IN + 0.6), '好大的魚！小偷好想要！')
    return scene({ duration: r2(IN + 3.7), bg: BG, actors: CAST(cat('sneak', -14), fish({ hidden: true })), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 魚在河那頭，他過不去！——他走到左岸邊，伸腳一碰水：好冰！跳回來抱著自己抖；魚在那頭跳一下；他生氣、哭，托著下巴想（W1）
  river: (() => {
    const b = new Bag()
    b.m(RIVER0)
    b.m(cs(0.1, 'walk'), cm(0.1, 0.6, 42))
    b.m(cs(0.75, 'sneak'), { at: 0.75, actor: 'cat', do: 'tilt', amount: 10, dur: 0.4 })
    b.f({ at: 1.0, kind: 'burst', x: 49, y: r1(WATER), emoji: '💦', n: 5, scale: 0.9, dur: 0.45 })
    b.s(1.0, 'splash')
    // 好冰！跳回來抖
    b.m(cs(1.1, 'scared'), cm(1.1, 0.3, BX, CG, { arc: 5, ease: 'out' }))
    for (let at = 1.4, i = 0; at < 2.3; at = r2(at + 0.15), i++) b.m({ at, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.14 })
    b.f({ at: 1.45, kind: 'sweat', actor: 'cat', dur: 0.8 })
    b.s(1.1, 'boing')
    flop(b, 2.0, 1.2)
    b.m(cs(2.4, 'angry'), { at: 2.4, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: 2.85, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 }, { at: 2.85, actor: 'cat', do: 'shake', amount: 1, dur: 0.3 })
    b.f({ at: 2.9, kind: 'pop', actor: 'cat', emoji: '💢', dur: 0.4, dx: 6, dy: 9 })
    b.m(cs(3.35, 'cry'), { at: 3.35, actor: 'cat', do: 'squash', amount: 0.1, dur: 0.2 })
    flop(b, 3.2)
    b.m(cs(3.85, 'ponder'), { at: 3.85, actor: 'cat', do: 'tilt', amount: -6, dur: 0.4 })
    b.f({ at: 3.9, kind: 'bubble', actor: 'cat', emoji: '❓', dur: 0.7, dx: 9, dy: 9 })
    b.say(1.4, '魚在河那頭，他過不去！')
    return scene({ duration: 4.6, bg: BG, actors: CAST(cat('giggle', BX), fish()), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是龜！龜和小偷過河了！——咕嚕咕嚕，大烏龜從左岸邊的水裡冒出來對他笑（龜殼整個露出來時唸「是龜」）；他跳上龜殼，
  // 龜轉身從左岸一路游到右岸，龜頭碰到右岸的草（鏡頭不動）；他跨一小步上岸，雙腳落地停半拍，再歡呼
  'cross:龜': (() => {
    const b = new Bag()
    b.m(RIVER0)
    b.f({ at: 0.05, kind: 'burst', x: T0, y: r1(WATER + 2), emoji: '🫧', n: 5, scale: 0.8, dur: 0.5 })
    b.s(0.05, 'bubble')
    b.m({ at: 0.15, actor: 'tt', do: 'enter', from: { x: T0, y: r1(TY + 24) }, dur: 0.01 },
      { at: 0.2, actor: 'tt', do: 'moveTo', to: { x: T0, y: TY }, dur: 0.4, ease: 'back' })
    splash(b, 0.4, T0, 0.7)
    b.m({ at: 0.75, actor: 'tt', do: 'hop', amount: 2, dur: 0.3 })
    b.m(cs(0.7, 'surprised'), { at: 0.7, actor: 'cat', do: 'hop', amount: 3, dur: 0.22 })
    b.m(cs(1.2, 'happy'), { at: 1.2, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.2 })
    // 跳上龜殼
    const ON = 1.45
    const shell0 = r1(T0 + 0.15 * TS)
    b.m(cm(ON, 0.4, shell0, RIDE_Y, { arc: 9 }), cs(r2(ON + 0.35), 'ride'))
    b.m({ at: r2(ON + 0.4), actor: 'tt', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(ON, 'boing')
    // 龜轉身（頭朝右），從左岸一路游到右岸
    const TURN = 2.0
    const shell = (x: number) => r1(x - 0.15 * TS)
    b.m({ at: TURN, actor: 'tt', do: 'flip' }, cm(TURN, 0.2, shell(T0), RIDE_Y))
    const GO = 2.2
    const DUR = 1.7
    b.m({ at: GO, actor: 'tt', do: 'moveTo', to: { x: T1, y: TY }, dur: DUR, ease: 'inOut' }, cm(GO, DUR, shell(T1), RIDE_Y, { ease: 'inOut' }))
    for (let at = GO, i = 0; at < GO + DUR - 0.1; at = r2(at + 0.34), i++) {
      b.m({ at, actor: 'tt', do: 'hop', amount: 1.2, dur: 0.32 }, { at, actor: 'cat', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.32 })
      b.f({ at, kind: 'puff', x: r1(T0 + ((T1 - T0) * (at - GO)) / DUR - 16), y: r1(WATER + 1), emoji: '💦', n: 2, dur: 0.4 })
      if (i % 2 === 0) b.s(at, 'splash')
    }
    // 龜頭碰到岸：咚一下
    const BUMP = r2(GO + DUR)
    b.m({ at: BUMP, actor: 'tt', do: 'squash', amount: 0.12, dur: 0.2 })
    b.s(BUMP, 'tap')
    // 跨一小步上岸，雙腳落地停半拍，再歡呼
    const OFF = r2(BUMP + 0.15)
    b.m(cs(OFF, 'walk'), cm(OFF, 0.3, LX, CG, { arc: 4 }), cs(r2(OFF + 0.3), 'surprised'))
    b.m({ at: r2(OFF + 0.3), actor: 'cat', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(r2(OFF + 0.3), 'tap')
    b.m(cs(r2(OFF + 0.8), 'happy'), { at: r2(OFF + 0.8), actor: 'cat', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(OFF + 0.85), kind: 'burst', actor: 'cat', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.s(r2(OFF + 0.8), 'cheer')
    b.m({ at: r2(OFF + 0.5), actor: 'tt', do: 'hop', amount: 2, dur: 0.3 })
    b.say(0.9, '是龜！龜和小偷過河了！')
    return scene({ duration: r2(OFF + 1.25), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是蜂！小偷飛上天了！在河裡了！——小蜜蜂先在天上側身停一下；飛去抓住他的頭巾拚命拍，他才離地一點點；蜂氣起來繞到屁股後面，叮！
  // 他摀著屁股彈上天、撲通掉在河中間亂揮；爬回左岸濕答答噴一口水，蜂偷笑飛走（回到 W1）
  'cross:蜂': (() => {
    const b = new Bag()
    b.m(RIVER0)
    // 先在空空的天上側身停一下（唸「是蜂」，等「蜂」唸完才飛向頭巾）
    const HOV = { x: 62, y: 24 }
    b.m({ at: 0.1, actor: 'bee', do: 'enter', from: { x: 130, y: 8 }, dur: 0.01 },
      { at: 0.1, actor: 'bee', do: 'moveTo', to: HOV, dur: 0.35, ease: 'out' })
    b.s(0.1, 'whoosh')
    for (const at of [0.45, 0.7, 0.95]) b.m({ at, actor: 'bee', do: 'hop', amount: 1.5, dur: 0.24 })
    b.m(cs(0.5, 'surprised'), { at: 0.5, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 想幫忙：抓住頭巾往上拉，頭巾被拉尖、他踮起腳（還以為要飛了，好開心）
    const HEAD = { x: r1(BX - 9), y: r1(CG - 0.22 * S) }
    const PULL = 1.3
    b.m({ at: r2(PULL - 0.25), actor: 'bee', do: 'moveTo', to: HEAD, dur: 0.25, arc: 4, ease: 'in' }, { at: PULL, actor: 'bee', do: 'swap', emoji: 'prop:bee-carry' })
    b.m(cs(PULL, 'surprised'), cm(PULL, 0.4, BX, r1(CG - 4), { ease: 'out' }), { at: PULL, actor: 'bee', do: 'moveTo', to: { x: HEAD.x, y: r1(HEAD.y - 4) }, dur: 0.4, ease: 'out' })
    b.m({ at: PULL, actor: 'cat', do: 'squash', amount: -0.1, dur: 0.4 })
    b.m(cs(r2(PULL + 0.2), 'happy'))
    for (let at = PULL, i = 0; at < PULL + 0.5; at = r2(at + 0.1), i++) b.m({ at, actor: 'bee', do: 'squash', amount: i % 2 ? -0.12 : 0.12, dur: 0.09 })
    b.f({ at: r2(PULL + 0.1), kind: 'sweat', actor: 'bee', dur: 0.45 })
    // 蜂沒力了一鬆手：他兩腳啪一聲落地，停一拍
    const DROP = r2(PULL + 0.5)
    b.m({ at: DROP, actor: 'bee', do: 'swap', emoji: 'prop:bee' }, { at: DROP, actor: 'bee', do: 'moveTo', to: { x: r1(HEAD.x - 8), y: r1(HEAD.y - 4) }, dur: 0.2, ease: 'out' })
    b.m(cm(DROP, 0.08, BX, CG, { ease: 'in' }), { at: r2(DROP + 0.08), actor: 'cat', do: 'squash', amount: 0.18, dur: 0.2 })
    b.s(r2(DROP + 0.08), 'tap')
    b.m(cs(r2(DROP + 0.15), 'angry'))
    b.f({ at: r2(DROP + 0.2), kind: 'pop', actor: 'cat', emoji: '💢', dur: 0.35, dx: 6, dy: 9 })
    // 蜂氣起來，繞到屁股後面
    const BUTT = { x: r1(BX - 0.3 * S), y: r1(CG + 0.15 * S) }
    b.m({ at: r2(DROP + 0.2), actor: 'bee', do: 'swap', emoji: 'prop:bee-sting' }, { at: r2(DROP + 0.2), actor: 'bee', do: 'moveTo', to: BUTT, dur: 0.25, arc: 5 })
    b.f({ at: r2(DROP + 0.2), kind: 'pop', actor: 'bee', emoji: '💢', dur: 0.3 })
    const STING = r2(DROP + 0.55)
    b.m({ at: r2(STING - 0.1), actor: 'bee', do: 'moveTo', to: { x: r1(BUTT.x + 4), y: BUTT.y }, dur: 0.1, ease: 'in' })
    b.f({ at: STING, kind: 'burst', x: r1(BX - 0.15 * S), y: r1(CG + 0.15 * S), emoji: '💥', n: 1, scale: 1.1, dur: 0.35 })
    b.s(STING, 'bonk')
    // 彈上天（鏡頭先退一點）、撲通掉進河中間
    const LAND = r2(STING + 0.85)
    const SWIM = { x: 68, y: r1(WATER - 0.1 * S) }
    b.c(frame(r2(STING - 0.25), 0.3, WIDE))
    b.m(cs(STING, 'stung'), cm(STING, LAND - STING, SWIM.x, SWIM.y, { arc: 14, ease: 'linear' }))
    b.m({ at: STING, actor: 'cat', do: 'spin', times: 1, dur: 0.7, pivot: 'center' })
    b.c({ at: STING, dur: 0.3, do: 'shake', amount: 0.6 })
    splash(b, LAND, SWIM.x)
    b.c(frame(r2(LAND + 0.1), 0.4, WC))
    b.m(cs(LAND, 'flail'))
    for (let at = LAND, i = 0; at < LAND + 0.9; at = r2(at + 0.15), i++) b.m({ at, actor: 'cat', do: 'tilt', amount: i % 2 ? -9 : 9, dur: 0.14 })
    b.f({ at: r2(LAND + 0.2), kind: 'burst', actor: 'cat', emoji: '💦', n: 5, scale: 0.8, dur: 0.6 })
    // 蜂偷笑飛走
    b.m({ at: r2(STING + 0.3), actor: 'bee', do: 'swap', emoji: 'prop:bee' }, { at: r2(LAND + 0.3), actor: 'bee', do: 'moveTo', to: { x: 175, y: 8 }, dur: 0.9, ease: 'in' })
    b.f({ at: r2(STING + 0.4), kind: 'pop', actor: 'bee', emoji: '😆', dur: 0.6 })
    // 爬回左岸，濕答答
    const BACK = r2(LAND + 0.95)
    b.m(cm(BACK, 0.5, BX, CG, { arc: 7 }), cs(r2(BACK + 0.45), 'wet'))
    b.f({ at: r2(BACK + 0.5), kind: 'blow', actor: 'cat', to: { x: 52, y: r1(CG - 4) }, emoji: '💦', dur: 0.5 })
    b.s(r2(BACK + 0.5), 'splash')
    b.m({ at: r2(BACK + 0.95), actor: 'cat', do: 'squash', amount: 0.1, dur: 0.15 })
    b.m(cs(r2(BACK + 1.2), 'ponder'), { at: r2(BACK + 1.2), actor: 'cat', do: 'tilt', amount: -6, dur: 0.35 })
    b.say(0.4, '是蜂！小偷飛上天了！在河裡了！')
    return scene({ duration: r2(BACK + 1.85), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是牛！牛喝光了河水！——乳牛從右岸衝進來，側身煞住（整頭牛亮相半秒），咚地跳進河裡，低頭大口喝，河水越來越低、露出河底、肚子越來越大；
  // 他走下河底，早半步停下來得意地抬腳；牛鼓著腮看他一眼——噗，一道水柱把他噴回左岸，河又滿了；牛不好意思地爬上右岸走掉（回到 W1）
  'cross:牛': (() => {
    const b = new Bag()
    b.m(RIVER0)
    // 衝進來、側身煞住亮相
    b.m({ at: 0.05, actor: 'cow', do: 'enter', from: { x: 175, y: COB }, dur: 0.01 },
      { at: 0.05, actor: 'cow', do: 'moveTo', to: { x: COB_X, y: COB }, dur: 0.35, ease: 'out' })
    for (let at = 0.05; at < 0.35; at = r2(at + 0.12)) b.m({ at, actor: 'cow', do: 'hop', amount: 2, dur: 0.11 })
    b.f({ at: 0.38, kind: 'burst', x: r1(COB_X + 18), y: r1(FL - 4), emoji: 'prop:dust-dash', n: 1, scale: 1.3, dur: 0.4 })
    b.m({ at: 0.4, actor: 'cow', do: 'squash', amount: 0.12, dur: 0.2 })
    b.s(0.05, 'rumble')
    b.s(0.4, 'slide')
    b.m(cs(0.5, 'surprised'), { at: 0.5, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    b.m({ at: 0.75, actor: 'cow', do: 'tilt', amount: -6, dur: 0.25 })
    // 咚地跳進河裡
    const JUMP = 1.0
    b.m({ at: JUMP, actor: 'cow', do: 'moveTo', to: { x: COX, y: COY }, dur: 0.35, arc: 10, ease: 'linear' })
    splash(b, r2(JUMP + 0.33), COX, 0.8)
    // 大口喝：咕嚕咕嚕，河越來越低、肚子越來越大
    const DRINK = 1.45
    const FULL = 2.9
    b.m({ at: DRINK, actor: 'cow', do: 'swap', emoji: 'prop:cow-drink' })
    for (let at = r2(DRINK + 0.1), i = 0; at < FULL - 0.1; at = r2(at + 0.3), i++) {
      b.m({ at, actor: 'cow', do: 'squash', amount: -0.08, dur: 0.26 })
      b.s(at, 'gulp')
    }
    b.m(riverLevel(DRINK, FULL - DRINK, 0.12))
    b.m({ at: DRINK, actor: 'cow', do: 'scaleTo', amount: 1.12, dur: FULL - DRINK, ease: 'linear' })
    b.m(cs(2.1, 'happy'), { at: 2.1, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: FULL, actor: 'cow', do: 'swap', emoji: 'prop:cow-full' }, { at: FULL, actor: 'cow', do: 'scaleTo', amount: 1.08, dur: 0.25, ease: 'back' })
    // 他走下河底，早半步停下來，得意地抬腳
    const DOWN = { x: 48, y: r1(CG + 14) }
    b.m(cs(2.75, 'walk'), cm(2.75, 0.5, DOWN.x, DOWN.y))
    b.m(cs(3.3, 'smug'), { at: 3.3, actor: 'cat', do: 'tilt', amount: -10, dur: 0.35 }, { at: 3.3, actor: 'cat', do: 'hop', amount: 2, dur: 0.3 })
    // 牛鼓著腮看他一眼，憋不住
    b.m({ at: 3.35, actor: 'cow', do: 'scaleTo', amount: 1.05, dur: 0.2, ease: 'back' })
    for (let at = 3.45; at < 3.85; at = r2(at + 0.1)) b.m({ at, actor: 'cow', do: 'shake', amount: 0.8, dur: 0.09 })
    b.f({ at: 3.45, kind: 'sweat', actor: 'cow', dur: 0.45 })
    b.m(cs(3.65, 'surprised'))
    b.f({ at: 3.65, kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.3, dx: 6, dy: 9 })
    const SPRAY = 3.9
    b.m({ at: SPRAY, actor: 'cow', do: 'swap', emoji: 'prop:cow-spray' }, { at: SPRAY, actor: 'cow', do: 'scaleTo', amount: r2(1 / 1.05 / 1.08), dur: 0.6 })
    // 三拍：水柱打到胸口 → 他往後折 → 飛回左岸
    const CHEST = { x: r1(DOWN.x + 3), y: r1(DOWN.y + 2) }
    b.f({ at: SPRAY, kind: 'blow', actor: 'cow', to: CHEST, emoji: '💦', n: 6, dur: 0.3 })
    b.s(SPRAY, 'splash')
    const HIT = r2(SPRAY + 0.2)
    b.f({ at: HIT, kind: 'burst', x: CHEST.x, y: CHEST.y, emoji: '💦', n: 8, scale: 1.2, dur: 0.6 })
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 0.6 })
    b.m(cs(HIT, 'flail'), { at: HIT, actor: 'cat', do: 'tilt', amount: -20, dur: 0.3 }, { at: HIT, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 },
      cm(HIT, 0.25, r1(DOWN.x - 3), DOWN.y))
    const FLY = r2(HIT + 0.3)
    b.m(cm(FLY, 0.5, BX, CG, { ease: 'out', arc: 8 }))
    b.s(FLY, 'whoosh')
    b.m(riverLevel(FLY, 0.6, 1 / 0.12))
    const WET = r2(FLY + 0.6)
    b.m(cs(WET, 'wet'), { at: WET, actor: 'cat', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(WET + 0.15), kind: 'blow', actor: 'cat', to: { x: 52, y: r1(CG - 4) }, emoji: '💦', dur: 0.5 })
    b.m({ at: r2(WET - 0.1), actor: 'cow', do: 'swap', emoji: 'prop:cow' }, { at: r2(WET - 0.1), actor: 'cow', do: 'scaleTo', amount: r2(1 / 1.12), dur: 0.3 })
    b.f({ at: WET, kind: 'pop', actor: 'cow', emoji: '😅', dur: 0.5 })
    b.m({ at: r2(WET + 0.35), actor: 'cow', do: 'flip' }, { at: r2(WET + 0.45), actor: 'cow', do: 'moveTo', to: { x: 185, y: COB }, dur: 0.7, arc: 24, ease: 'linear' })
    b.s(r2(WET + 0.45), 'splash')
    b.m({ at: r2(WET + 0.75), actor: 'cat', do: 'squash', amount: 0.1, dur: 0.15 })
    b.m(cs(r2(WET + 1.0), 'ponder'), { at: r2(WET + 1.0), actor: 'cat', do: 'tilt', amount: -6, dur: 0.35 })
    b.say(0.45, '是牛！牛喝光了河水！')
    return scene({ duration: r2(WET + 1.65), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 小偷抱起大魚！好開心！——龜沉回水裡；他嘿咻抱起比他還大的魚，跳一下；魚猛甩，差點脫手，他撲上去抱回來（W2）
  got: (() => {
    const b = new Bag()
    b.m(RIVER0)
    b.m({ at: 0.2, actor: 'tt', do: 'hop', amount: 2.5, dur: 0.3 }, { at: 0.6, actor: 'tt', do: 'moveTo', to: { x: T1, y: r1(TY + 24) }, dur: 0.6, ease: 'in' })
    b.f({ at: 1.0, kind: 'burst', x: T1, y: r1(WATER + 1), emoji: '🫧', n: 4, scale: 0.7, dur: 0.5 })
    b.m({ at: 1.2, actor: 'tt', do: 'vanish', dur: 0.01 })
    b.s(1.0, 'bubble')
    b.m(cs(0.2, 'walk'), cm(0.2, 0.4, CX))
    // 嘿咻抱起來
    b.m(cs(0.65, 'heave'), { at: 0.65, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.35 })
    const H = heldFish(CX)
    b.m({ at: 1.05, actor: 'fish', do: 'moveTo', to: H, dur: 0.25, ease: 'back' }, cs(1.05, 'carry'))
    b.m({ at: 1.05, actor: 'cat', do: 'hop', amount: 4, dur: 0.3 }, { at: 1.05, actor: 'fish', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: 1.1, kind: 'burst', actor: 'cat', emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.s(1.05, 'cheer')
    // 開心得跳一下
    b.m({ at: 1.75, actor: 'cat', do: 'hop', amount: 5, dur: 0.35 }, { at: 1.75, actor: 'fish', do: 'hop', amount: 5, dur: 0.35 })
    // 魚猛甩：往上一彈、差點脫手
    const THRASH = 2.3
    b.m(fs(THRASH, 'fish-jump'), { at: THRASH, actor: 'fish', do: 'moveTo', to: { x: r1(H.x - 4), y: r1(H.y - 14) }, dur: 0.25, ease: 'out' },
      { at: THRASH, actor: 'fish', do: 'tilt', amount: 25, dur: 0.25 })
    b.f({ at: THRASH, kind: 'burst', actor: 'fish', emoji: '💦', n: 5, scale: 0.8, dur: 0.45 })
    b.s(THRASH, 'plop')
    b.m(cs(THRASH, 'flail'), { at: THRASH, actor: 'cat', do: 'tilt', amount: -12, dur: 0.3 })
    b.f({ at: r2(THRASH + 0.05), kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.4, dx: 6, dy: 9 })
    // 往下掉，他撲上去接住
    const SLIP = r2(THRASH + 0.3)
    b.m({ at: SLIP, actor: 'fish', do: 'moveTo', to: { x: r1(H.x + 2), y: r1(H.y + 6) }, dur: 0.25, ease: 'in' }, { at: SLIP, actor: 'fish', do: 'tilt', amount: -20, dur: 0.25 })
    b.m(cs(SLIP, 'reach'), cm(SLIP, 0.25, r1(CX + 2), CG))
    b.f({ at: r2(SLIP + 0.1), kind: 'sweat', actor: 'cat', dur: 0.6 })
    // 抱回來
    const BACK = r2(SLIP + 0.4)
    b.m(fs(BACK, 'fish'), cs(BACK, 'heave'), cm(BACK, 0.3, CX, CG), { at: BACK, actor: 'fish', do: 'moveTo', to: H, dur: 0.3, ease: 'out' })
    b.s(BACK, 'slide')
    b.m(cs(r2(BACK + 0.4), 'carry'), { at: r2(BACK + 0.4), actor: 'cat', do: 'squash', amount: 0.1, dur: 0.2 })
    b.m({ at: r2(BACK + 0.75), actor: 'cat', do: 'tilt', amount: -6, dur: 0.35 }, { at: r2(BACK + 0.75), actor: 'fish', do: 'tilt', amount: 8, dur: 0.35 })
    b.say(1.15, '小偷抱起大魚！好開心！')
    return scene({
      duration: r2(BACK + 1.4),
      bg: BG,
      actors: CAST(cat('happy', LX), fish(), { tt: { x: T1, y: TY, flip: true, hidden: false } }),
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是燕子！他和魚飛上天了！——燕子先在空空的天上側身停一下；俯衝下來抓住魚往上拉；他抓著不放，連他一起拉上天，腳在河上面亂踢；
  // 燕子沒力了一放，魚撲通掉回河裡，他咚一聲摔回右岸（E）
  'rob:燕': (() => {
    const b = new Bag()
    b.m(RIVER0)
    const H = heldFish(CX)
    // 先在天上側身停一下（唸「是燕子」）
    const HOV = { x: 66, y: 24 }
    b.m({ at: 0.05, actor: 'sw', do: 'enter', from: { x: 175, y: 2 }, dur: 0.01 },
      { at: 0.05, actor: 'sw', do: 'moveTo', to: HOV, dur: 0.35, ease: 'out' })
    b.s(0.05, 'whoosh')
    for (const at of [0.4, 0.65]) b.m({ at, actor: 'sw', do: 'hop', amount: 1.5, dur: 0.24 })
    b.m({ at: 0.45, actor: 'cat', do: 'tilt', amount: -10, dur: 0.4 }, { at: 0.45, actor: 'fish', do: 'tilt', amount: -6, dur: 0.4 })
    // 俯衝下來抓住魚
    const GRIP = { x: r1(H.x + 2), y: r1(H.y - 0.4 * WS) }
    // 往右衝下來抓魚：先翻面，抓住了再轉回來
    b.m({ at: 0.86, actor: 'sw', do: 'flip' }, { at: 1.2, actor: 'sw', do: 'flip' })
    b.m({ at: 0.9, actor: 'sw', do: 'moveTo', to: GRIP, dur: 0.3, ease: 'in' }, { at: 1.2, actor: 'sw', do: 'swap', emoji: 'prop:swallow-carry' })
    b.s(0.9, 'whoosh')
    b.m(cs(1.2, 'surprised'))
    b.f({ at: 1.2, kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.35, dx: 6, dy: 9 })
    // 拔一下：燕子往上拉、他往下拉
    b.m(cs(1.35, 'tug'))
    b.m({ at: 1.35, actor: 'sw', do: 'moveTo', to: { x: GRIP.x, y: r1(GRIP.y - 5) }, dur: 0.2 }, { at: 1.35, actor: 'fish', do: 'moveTo', to: { x: H.x, y: r1(H.y - 5) }, dur: 0.2 })
    b.m({ at: 1.55, actor: 'sw', do: 'moveTo', to: GRIP, dur: 0.15 }, { at: 1.55, actor: 'fish', do: 'moveTo', to: H, dur: 0.15 })
    b.s(1.35, 'slide')
    for (let at = 1.2, i = 0; at < 3.4; at = r2(at + 0.1), i++) b.m({ at, actor: 'sw', do: 'squash', amount: i % 2 ? -0.1 : 0.1, dur: 0.09 })
    // 連他一起拉上天，往左飄到河上面
    const UP = 1.75
    const TOP = 2.85
    const SKYX = 80
    /** 吊在天上的魚：他雙手抓著魚肚下緣（dangle 的拳頭在圖的 v 0.26，魚肚在魚的 y＋5），腳要在水面上面 */
    const SKYF = { x: SKYX, y: r1(WATER - 3 - 0.459 * S - 16.5) }
    b.m(cs(UP, 'dangle'))
    b.m({ at: UP, actor: 'sw', do: 'moveTo', to: { x: r1(SKYX + 2), y: r1(SKYF.y - 0.4 * WS) }, dur: TOP - UP, ease: 'inOut' },
      { at: UP, actor: 'fish', do: 'moveTo', to: SKYF, dur: TOP - UP, ease: 'inOut' },
      cm(UP, TOP - UP, SKYX, r1(SKYF.y + 16.5), { ease: 'inOut' }))
    for (let at = UP, i = 0; at < 3.35; at = r2(at + 0.16), i++) b.m({ at, actor: 'cat', do: 'tilt', amount: i % 2 ? -3 : 3, dur: 0.15 })
    b.s(UP, 'whoosh')
    b.c(frame(UP, 0.8, SKY))
    // 燕子沒力了
    b.f({ at: 2.85, kind: 'sweat', actor: 'sw', dur: 0.55 })
    b.m({ at: 2.9, actor: 'sw', do: 'shake', amount: 1, dur: 0.4 })
    const DROP = 3.4
    b.m({ at: DROP, actor: 'sw', do: 'flip' }, { at: DROP, actor: 'sw', do: 'swap', emoji: 'prop:swallow' }, { at: DROP, actor: 'sw', do: 'moveTo', to: { x: 180, y: -15 }, dur: 0.9, ease: 'in' })
    // 先張開手 → 魚才掉進河 → 他才摔回右岸
    b.m(cs(DROP, 'flail'))
    b.m(fs(r2(DROP + 0.1), 'fish-jump'), { at: r2(DROP + 0.1), actor: 'fish', do: 'moveTo', to: { x: 70, y: 96 }, dur: 0.55, ease: 'in' })
    splash(b, r2(DROP + 0.52), 70)
    b.m({ at: r2(DROP + 0.7), actor: 'fish', do: 'vanish', dur: 0.01 })
    b.m(cm(r2(DROP + 0.15), 0.5, EX, CG, { ease: 'in', arc: 3 }))
    const THUD = r2(DROP + 0.65)
    b.m(cs(THUD, 'dizzy'))
    b.c({ at: THUD, dur: 0.3, do: 'shake', amount: 0.8 }, frame(r2(DROP + 0.1), 0.6, WC))
    b.f({ at: r2(THUD + 0.05), kind: 'dizzy', actor: 'cat', dur: 1.0 })
    b.s(THUD, 'bonk')
    // 坐在地上了，腳還在空中踢兩下（以為自己還在天上）
    for (const k of [0.45, 0.85]) {
      b.m(cs(r2(THUD + k), 'flail'), { at: r2(THUD + k), actor: 'cat', do: 'hop', amount: 2, dur: 0.18 }, cs(r2(THUD + k + 0.2), 'dizzy'))
      b.s(r2(THUD + k), 'whoosh')
    }
    b.m({ at: r2(THUD + 1.15), actor: 'cat', do: 'tilt', amount: 8, dur: 0.35 })
    b.say(0.35, '是燕子！他和魚飛上天了！')
    return scene({ duration: r2(THUD + 1.55), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是豹！小偷一跳，豹在河裡了！——豹從左岸衝進來急煞，一跳跳過河；他抱著魚往右跑，豹追過來一撲，他從豹頭上跳回河邊；
  // 豹急煞、轉身再衝，他往上一跳，豹從他腳下衝過去、煞不住掉進河裡；魚也甩進河裡。豹濕答答爬上左岸走掉（E）
  'rob:豹': (() => {
    const b = new Bag()
    b.m(RIVER0)
    /** 他抱著魚移動：朝右魚在右手邊，朝左魚在左手邊 */
    const held = (at: number, dur: number, x: number, right: boolean, more: Partial<Move> = {}): Move[] => {
      const h = heldFish(x)
      const fx = right ? h : { x: r1(x - 0.28 * S), y: h.y }
      return [cm(at, dur, x, CG, more), { at, dur, actor: 'fish', do: 'moveTo', to: fx, ...more }]
    }
    const turn = (at: number): Move[] => [{ at, actor: 'cat', do: 'flip' }, { at, actor: 'fish', do: 'flip' }]
    b.c(frame(0, 0.4, RC))
    // 豹從左岸衝進來急煞（整隻在畫面裡）
    // 豹的圖都朝左：從左岸往右衝要先翻面
    b.m({ at: 0.04, actor: 'leo', do: 'flip' }, { at: 0.05, actor: 'leo', do: 'enter', from: { x: -20, y: LB }, dur: 0.01 },
      { at: 0.05, actor: 'leo', do: 'moveTo', to: { x: 34, y: LB }, dur: 0.4, ease: 'out' })
    b.m(ls(0.45, 'leopard-brake'))
    b.f({ at: 0.45, kind: 'burst', x: 26, y: r1(FL - 4), emoji: 'prop:dust-dash', n: 1, scale: 1.4, dur: 0.4 })
    b.s(0.05, 'whoosh')
    b.m(cs(0.5, 'surprised'), { at: 0.5, actor: 'cat', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 0.5, kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.4, dx: 6, dy: 9 })
    // 一跳跳過河
    const LEAP = 0.95
    b.m(ls(LEAP, 'leopard-run'), { at: LEAP, actor: 'leo', do: 'moveTo', to: { x: 104, y: LB }, dur: 0.5, arc: 16, ease: 'linear' })
    b.s(LEAP, 'whoosh')
    // 他抱著魚往右跑
    b.m(cs(1.0, 'runhold'), held(1.0, 0.45, 120, true, { ease: 'out' }))
    b.f({ at: 1.0, kind: 'puff', actor: 'cat', n: 3, dur: 0.35 })
    b.f({ at: 1.3, kind: 'sweat', actor: 'cat', dur: 0.5 })
    // 豹撲過來，他從豹頭上跳回河邊
    b.m({ at: 1.5, actor: 'leo', do: 'moveTo', to: { x: 112, y: LB }, dur: 0.2, ease: 'in' })
    b.m(turn(1.55), cs(1.55, 'jump'), held(1.55, 0.45, 100, false, { arc: 7 }))
    b.s(1.55, 'boing')
    // 豹急煞、轉身
    b.m(ls(1.7, 'leopard-brake'), { at: 1.7, actor: 'leo', do: 'moveTo', to: { x: 126, y: LB }, dur: 0.3, ease: 'out' })
    b.f({ at: 1.75, kind: 'burst', x: 140, y: r1(FL - 4), emoji: 'prop:dust-dash', n: 1, scale: 1.4, dur: 0.45 })
    b.s(1.7, 'slide')
    b.m(cs(2.0, 'runhold'))
    b.m({ at: 2.1, actor: 'leo', do: 'flip' }, ls(2.15, 'leopard-run'))
    // 再衝：他往上一跳，豹從他腳下衝過去、煞不住掉進河裡
    const DASH = 2.2
    b.m({ at: DASH, actor: 'leo', do: 'moveTo', to: { x: 100, y: LB }, dur: 0.3, ease: 'in' },
      { at: r2(DASH + 0.3), actor: 'leo', do: 'moveTo', to: { x: 78, y: r1(LB + 16) }, dur: 0.3, arc: 6, ease: 'in' })
    b.s(DASH, 'whoosh')
    const HOP = r2(DASH + 0.15)
    b.m(cs(HOP, 'flail'), cm(HOP, 0.3, 100, r1(CG - 6), { ease: 'out' }))
    // 魚被甩出去
    b.m(fs(HOP, 'fish-jump'), { at: HOP, actor: 'fish', do: 'moveTo', to: { x: 66, y: 96 }, dur: 0.65, arc: 16, ease: 'linear' },
      { at: HOP, actor: 'fish', do: 'spin', times: 1, dur: 0.6, pivot: 'center' })
    splash(b, r2(DASH + 0.6), 78)
    splash(b, r2(HOP + 0.55), 62, 0.7)
    b.m({ at: r2(HOP + 0.65), actor: 'fish', do: 'vanish', dur: 0.01 })
    b.c({ at: r2(DASH + 0.6), dur: 0.3, do: 'shake', amount: 0.6 })
    // 他落回右岸，坐著頭暈
    const SIT = r2(HOP + 0.65)
    b.m(cm(r2(HOP + 0.3), 0.35, EX, CG, { ease: 'in' }), turn(r2(HOP + 0.3)), cs(SIT, 'dizzy'))
    b.f({ at: r2(SIT + 0.05), kind: 'dizzy', actor: 'cat', dur: 1.4 })
    b.s(SIT, 'bonk')
    // 豹濕答答冒出來發抖，爬上左岸走掉
    const WET = r2(DASH + 0.9)
    b.m(ls(WET, 'leopard-wet'), { at: WET, actor: 'leo', do: 'moveTo', to: { x: 74, y: r1(LB + 10) }, dur: 0.3, ease: 'out' })
    for (let at = r2(WET + 0.3); at < WET + 0.8; at = r2(at + 0.12)) b.m({ at, actor: 'leo', do: 'shake', amount: 0.8, dur: 0.11 })
    b.m({ at: r2(WET + 0.8), actor: 'leo', do: 'moveTo', to: { x: 36, y: LB }, dur: 0.35, arc: 6 },
      { at: r2(WET + 1.15), actor: 'leo', do: 'moveTo', to: { x: -25, y: LB }, dur: 0.5, ease: 'in' })
    b.s(r2(WET + 0.8), 'splash')
    b.m({ at: r2(WET + 0.9), actor: 'cat', do: 'tilt', amount: 8, dur: 0.35 }, { at: r2(WET + 1.4), actor: 'cat', do: 'tilt', amount: -8, dur: 0.35 })
    b.c(frame(r2(WET + 0.9), 0.6, WC))
    b.say(0.6, '是豹！小偷一跳，豹在河裡了！')
    return scene({ duration: r2(WET + 1.75), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是蛇！蛇把魚包起來了！——花花的蛇從河裡冒出來（整條先露出來），一下把魚整條纏住；他抓著魚跟蛇拔河，一步一步換姿勢——
  // 魚像肥皂一樣咻地滑出去跳進河裡，他一屁股坐下；蛇在他和河中間把自己打成蝴蝶結頭暈，兩個一起暈半拍，蛇再跳回河裡（E）
  'rob:蛇': (() => {
    const b = new Bag()
    b.m(RIVER0)
    const H = heldFish(CX)
    const SN0 = { x: 84, y: r1(WATER + 4 - 0.461 * NS) }
    b.f({ at: 0.1, kind: 'burst', x: SN0.x, y: r1(WATER + 1), emoji: '🫧', n: 4, scale: 0.7, dur: 0.4 })
    b.s(0.1, 'bubble')
    splash(b, 0.3, SN0.x, 0.7)
    b.m({ at: 0.3, actor: 'sn', do: 'enter', from: { x: SN0.x, y: r1(SN0.y + 10) }, dur: 0.01 },
      { at: 0.31, actor: 'sn', do: 'moveTo', to: SN0, dur: 0.3, ease: 'back' })
    for (let at = 0.65, i = 0; at < 1.1; at = r2(at + 0.15), i++) b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.14 })
    b.m(cs(0.55, 'surprised'))
    b.f({ at: 0.6, kind: 'pop', actor: 'cat', emoji: '❗', dur: 0.4, dx: 6, dy: 9 })
    // 他轉身面向河（魚換到左手邊，橫在他和蛇中間）；蛇一下纏住魚身中間，魚頭和他拉魚的手都露在外面
    /** 他雙手（tug 的拳頭在圖的 u 0.25、v 0.62）抓著魚尾，魚頭朝河 */
    const HL = (dx = 0): Vec => ({ x: r1(CX - 25 + dx), y: r1(CG + 5) })
    b.m({ at: 0.9, actor: 'cat', do: 'flip' }, cs(0.9, 'tug'), { at: 0.9, actor: 'fish', do: 'moveTo', to: HL(), dur: 0.2 })
    const WRAP = 1.1
    /** 蛇圈住魚身中間，蛇頭伸在魚頭的左上方 */
    const SW = (dx: number): Vec => ({ x: r1(HL(dx).x - 5), y: r1(HL(dx).y - 2) })
    b.m({ at: WRAP, actor: 'sn', do: 'moveTo', to: SW(0), dur: 0.25, arc: 6 },
      { at: r2(WRAP + 0.25), actor: 'sn', do: 'swap', emoji: 'prop:snake-wrap' }, { at: r2(WRAP + 0.25), actor: 'sn', do: 'scaleTo', amount: 0.75, dur: 0.01 })
    b.f({ at: r2(WRAP + 0.25), kind: 'burst', actor: 'sn', emoji: '💫', n: 5, scale: 0.8, dur: 0.5 })
    b.s(r2(WRAP + 0.25), 'boing')
    // 拔河兩下：先是蛇把他往河邊拖（腳底一路擦出灰），再是他嘿咻一拉，把蛇拉上草地
    const DRAG = 1.6
    const dragTo = (at: number, dur: number, dx: number): Move[] => [cm(at, dur, r1(CX + dx)),
      { at, dur, actor: 'fish', do: 'moveTo', to: HL(dx) }, { at, dur, actor: 'sn', do: 'moveTo', to: SW(dx) }]
    b.m(cs(DRAG, 'scared'), dragTo(DRAG, 0.45, -12), { at: DRAG, actor: 'cat', do: 'tilt', amount: -14, dur: 0.45 })
    for (const at of [1.65, 1.8, 1.95]) b.f({ at, kind: 'puff', actor: 'cat', n: 2, dur: 0.3 })
    b.s(DRAG, 'slide')
    b.f({ at: 1.9, kind: 'sweat', actor: 'cat', dur: 0.9 })
    for (let at = 2.1; at < 2.4; at = r2(at + 0.1)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.09 })
    const HEAVE = 2.4
    b.m(cs(HEAVE, 'heave'), dragTo(HEAVE, 0.3, 4), { at: HEAVE, actor: 'cat', do: 'tilt', amount: 14, dur: 0.3 })
    b.f({ at: r2(HEAVE + 0.3), kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.35 })
    b.s(HEAVE, 'slide')
    // 咻！魚滑出去跳進河裡；他往後一屁股坐下（又轉回朝右）
    const POP = 2.95
    b.m(fs(POP, 'fish-jump'), { at: POP, actor: 'fish', do: 'moveTo', to: { x: 66, y: 96 }, dur: 0.75, arc: 26, ease: 'linear' })
    b.m({ at: POP, actor: 'fish', do: 'spin', times: 1, dur: 0.7, pivot: 'center' })
    b.s(POP, 'poof')
    splash(b, r2(POP + 0.7), 66)
    b.m({ at: r2(POP + 0.8), actor: 'fish', do: 'vanish', dur: 0.01 })
    b.m(cs(POP, 'surprised'), cm(POP, 0.3, EX, CG, { ease: 'out' }), { at: r2(POP + 0.3), actor: 'cat', do: 'flip' }, cs(r2(POP + 0.3), 'dizzy'))
    b.s(r2(POP + 0.3), 'bonk')
    b.f({ at: r2(POP + 0.35), kind: 'dizzy', actor: 'cat', dur: 1.2 })
    // 蛇在他和河中間把自己打成蝴蝶結，兩個一起暈
    const KX = 92
    b.m({ at: r2(POP + 0.05), actor: 'sn', do: 'moveTo', to: { x: KX, y: r1(FL - 0.461 * NS * 0.9) }, dur: 0.4, ease: 'out' },
      { at: r2(POP + 0.05), actor: 'sn', do: 'spin', times: 2, dur: 0.45, pivot: 'center' },
      { at: r2(POP + 0.5), actor: 'sn', do: 'swap', emoji: 'prop:snake-knot' }, { at: r2(POP + 0.5), actor: 'sn', do: 'scaleTo', amount: r2(0.9 / 0.75), dur: 0.01 })
    b.m({ at: r2(POP + 0.5), actor: 'sn', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(r2(POP + 0.5), 'poof')
    b.m({ at: r2(POP + 0.9), actor: 'sn', do: 'tilt', amount: -10, dur: 0.35 }, { at: r2(POP + 0.9), actor: 'cat', do: 'tilt', amount: 8, dur: 0.35 })
    // 蛇一跳一跳回河裡
    const AWAY = r2(POP + 1.35)
    b.m({ at: AWAY, actor: 'sn', do: 'moveTo', to: { x: 76, y: r1(WATER - 6) }, dur: 0.35, arc: 10, ease: 'in' })
    splash(b, r2(AWAY + 0.33), 76, 0.8)
    b.m({ at: r2(AWAY + 0.35), actor: 'sn', do: 'vanish', dur: 0.01 })
    b.m({ at: r2(AWAY + 0.45), actor: 'cat', do: 'tilt', amount: -8, dur: 0.35 })
    b.say(0.65, '是蛇！蛇把魚包起來了！')
    return scene({ duration: r2(AWAY + 0.95), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 魚回河裡了！魚親了他一下！——魚從右岸邊的水裡探出頭來；他轉頭一看，魚跳起來在他臉上親一下（小小的唇印），撲通跳回去；
  // 他臉紅通通、眼睛變愛心，再偷笑
  end: (() => {
    const b = new Bag()
    b.m(RIVER0)
    b.m({ at: 0.3, actor: 'cat', do: 'tilt', amount: -8, dur: 0.35 }, cs(0.6, 'cry'))
    b.f({ at: 0.4, kind: 'burst', x: 80, y: r1(WATER + 1), emoji: '🫧', n: 4, scale: 0.7, dur: 0.5 })
    b.s(0.4, 'bubble')
    // 探出頭、游到岸邊
    const PEEK = { x: 80, y: r1(WATER - 3) }
    b.m({ at: 0.5, actor: 'fish', do: 'enter', from: { x: 80, y: 96 }, dur: 0.01 }, fs(0.5, 'fish'),
      { at: 0.55, actor: 'fish', do: 'rotateTo', amount: -30, dur: 0.01 }, { at: 0.55, actor: 'fish', do: 'flip' },
      { at: 0.55, actor: 'fish', do: 'moveTo', to: PEEK, dur: 0.4, ease: 'back' })
    b.m({ at: 1.0, actor: 'fish', do: 'moveTo', to: { x: 90, y: PEEK.y }, dur: 0.6 }, { at: 1.0, actor: 'fish', do: 'rotateTo', amount: 30, dur: 0.3 })
    b.m(cs(1.3, 'surprised'), { at: 1.3, actor: 'cat', do: 'flip' })
    // 跳起來親一下
    const FACE = { x: r1(EX - 0.12 * S), y: r1(CG - 0.2 * S) }
    const KISS = 2.3
    /** 魚停在他臉的河那一邊，只有嘟起來的嘴碰到臉頰（看得到他睜大的眼睛） */
    const KISSAT = { x: r1(FACE.x - 15), y: r1(FACE.y + 3) }
    b.m(fs(1.65, 'fish-jump'), { at: 1.65, actor: 'fish', do: 'moveTo', to: KISSAT, dur: 0.6, arc: 10, ease: 'out' })
    b.m(fs(r2(KISS - 0.1), 'fish-pucker'), { at: r2(KISS - 0.1), actor: 'fish', do: 'squash', amount: 0.15, dur: 0.2 })
    b.f({ at: r2(KISS + 0.05), kind: 'burst', x: r1(FACE.x - 3), y: r1(FACE.y + 5), emoji: 'prop:kiss-lips', n: 1, scale: 0.55, dur: 0.45 })
    b.f({ at: r2(KISS + 0.1), kind: 'burst', actor: 'cat', emoji: '💕', n: 5, scale: 0.7, dur: 0.6, dy: 9 })
    b.s(KISS, 'blip')
    // 撲通跳回去
    b.m(fs(r2(KISS + 0.3), 'fish-jump'), { at: r2(KISS + 0.3), actor: 'fish', do: 'moveTo', to: { x: 80, y: 96 }, dur: 0.6, arc: 10, ease: 'in' })
    splash(b, r2(KISS + 0.85), 80, 0.8)
    // 愣住一下 → 臉紅通通、眼睛變愛心 → 摀著嘴偷笑
    b.m(cs(r2(KISS + 0.3), 'surprised'), { at: r2(KISS + 0.3), actor: 'cat', do: 'squash', amount: -0.08, dur: 0.2 })
    b.m(cs(r2(KISS + 0.85), 'blush'), { at: r2(KISS + 0.85), actor: 'cat', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(KISS + 0.9), kind: 'zzz', actor: 'cat', emoji: '💗', dur: 1.2, dx: 3 })
    b.m({ at: r2(KISS + 1.1), actor: 'cat', do: 'tilt', amount: 8, dur: 0.33 })
    b.m(cs(r2(KISS + 1.5), 'giggle'), { at: r2(KISS + 1.5), actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.6, '魚回河裡了！魚親了他一下！')
    return scene({ duration: r2(KISS + 2.05), bg: BG, actors: E(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),
}

export default scenes
