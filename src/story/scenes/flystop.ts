import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import { tongue } from '../../anim/shape'
import type { Scenes } from './index'

// 飛龍飛太快：飛龍（hero:flydragon）的第一本故事。藍天、綠草地的小山丘，左邊一棵大樹（整本都在同一個地方，大樹是天上有多高的參照）。
//
// 飛龍好愛飛！他飛好快！：他站在草地上，指著天、蹦一下，咻地衝上天；從右到左、從左到右兩次咻地飛過（樹被風吹得晃、花被吹歪），
//   再從右邊進來翻一個大筋斗，朝大樹飛去。
// 可是他慢不下來！：他看到大樹，翅膀往前撐開拚命煞車——煞不住，啪！撞扁在樹上，貼著樹幹慢慢滑到地上，坐著頭暈，一片葉子飄到頭上。
// 他飛來飛去，下不來了！：他甩掉葉子、氣鼓鼓地再飛起來，往右下俯衝想降落，一碰到地就像打水漂一樣彈、彈、彈，又彈回天上；
//   掉頭回來，在半空一路煞車、一路大哭（W1）。
// 快！＿來接他（有目標；三個都先在空的地方亮相半秒，再去做事）：
//   雲：笑咪咪的白雲飄進來、鼓成一大朵擋在他前面，他一頭衝進雲裡（只露出頭），雲被撞扁往後退、又彈回來把他托起來——
//     他第一次停下來了，坐在雲上，雲開心地把他彈一彈（P1）。
//   蛙：青蛙跳到草地上，舌頭咻地黏住他的腳；他一衝，青蛙被拉上天，張開手腳像風箏一樣甩在後面；舌頭一鬆，青蛙啪地扁在地上，
//     彈回來頭暈、跳走；他繞一圈回到 W1。
//   蜂：小蜜蜂抱住他的尾巴往後拉——真的拉回來一點點！他一衝，蜜蜂被拖著甩來甩去，最後被甩飛、轉著圈掉在花上頭暈；他繞一圈回到 W1。
// 慢慢飛，慢慢飛，他睡了！：雲載著他慢慢飄（一隻蝴蝶都飛得比他們快），他站在雲上閉著眼睛搖啊搖、打瞌睡，點頭點太大力，翻下雲去，
//   醒過來大哭，頭下腳上（W2）。
// 下面是＿（都可以，這是最後一頁，三個結局各一張貼紙；東西先在他下面冒出來亮相，他才掉下去；最後都是他自己停在半空比讚亮相）：
//   河：撲通掉進河裡；咕嚕咕嚕冒泡泡，他從水裡冒出來，頭上頂著一條魚；魚在他頭上跳，跳回河裡噴他一臉水；他飛起來比讚、身上滴水。
//   田：一頭栽進田裡，頭在土堆裡，只剩屁屁、兩隻腳和尾巴在外面亂踢（鏡頭推近）；雲笑翻；他啵一聲拔出來，一身土、頭上長一棵小苗。
//   沙：栽進沙堆，沙子噴起來，沙堆鼓起來（頂上露出他的護目鏡）；沙堆底下長出兩隻腳，沙山自己跑來跑去；他從沙山頂上衝出來，抖一抖。
// 聲音：咻 whoosh、煞車 slide、撞 bonk、彈 boing、舌頭 slide、撲通 splash、泡泡 bubble、栽進土裡 bonk、拔出來 poof、跑 tap、歡呼 cheer。
//
// 站位（接戲靠這幾個數字）：飛龍 size S 44（站姿高約 37），全程朝左（看右邊才 flip）。
// W1（等「＿來接他」）：他在 W1 擺 brake 一邊煞車一邊抖。
// P1（雲接到他＝「慢慢飛」的開頭）：雲（CLOUD_K 倍）在 CL1，他擺 happy 坐在雲上（SIT1）。
// W2（等「下面是＿」）：他在 W2 擺 plunge 頭下腳上，雲在 CL2；東西都冒在他正下方（x＝X）。
// 鏡頭：整本都自己寫 zoom；第一頁 F1、撞樹 FT、之後都是 FN（天上有樹頂、太陽與背景的雲當參照，地上的東西也在畫面裡）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 晴天的小山丘：藍天、綠草地（他是黃色的、雲是白色的，都跳得出來） */
const BG = { top: '#3D8FE0', bottom: '#BFE6FF', floor: '#7DBE5A', scenery: 'hills' as const }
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
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at: r2(at), sfx }); return this }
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
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 第一頁：他站的草地、右半邊的天，左邊露出半棵樹 */
const F1: Frame = { z: 1.25, c: { x: 94, y: 47 } }
/** 撞樹：往左看，整棵樹在畫面裡 */
const FT: Frame = { z: 1.3, c: { x: 66, y: 46 } }
/** 之後都用這個：樹頂、太陽、背景的雲、地上的東西都在（x 11～157、y 1～83） */
const FN: Frame = { z: 1.1, c: { x: 84, y: 42 } }

// —— 大樹、兩朵花（整本都在）
const TS = 66
const TX = 22
const TY = r1(77 - 0.42 * TS)
const SCENERY = (): Actor[] => [
  { id: 'tree', emoji: 'prop:tree', x: TX, y: TY, size: TS },
  { id: 'fl1', emoji: '🌷', x: 58, y: r1(77 - 0.42 * 9), size: 9 },
  { id: 'fl2', emoji: '🌼', x: 140, y: r1(77 - 0.42 * 9), size: 9 },
]

// —— 飛龍：朝左（看右邊才 flip）。fly 的身體在圖的下半（身體中心約 y＋0.21×S）
const S = 44
const G = r1(77 - 0.42 * S)
const F = (pose: string) => `hero:flydragon/${pose}`
const ds = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at: r2(at), actor: 'fd', do: 'swap', emoji: F(pose), ...more })
const dm = (at: number, dur: number, x: number, y: number, more: Partial<Move> = {}): Move => ({ at: r2(at), dur: r2(dur), actor: 'fd', do: 'moveTo', to: { x: r1(x), y: r1(y) }, ...more })
const dflip = (at: number): Move => ({ at: r2(at), actor: 'fd', do: 'flip' })
/** 瞬間移到 (x, y)（畫面外重新進場用） */
const djump = (at: number, x: number, y: number): Move => dm(at, 0.01, x, y)
/** 手寫的效果與動作 */
const mv = (at: number, actor: string, d: Move['do'], more: Partial<Move> = {}): Move => ({ at: r2(at), actor, do: d, ...more } as Move)

/** W1：在半空一邊煞車一邊哭（等「快！＿來接他！」）。太陽在畫面右上（約 x 123），他要在太陽左邊 */
const W1: Vec = { x: 94, y: 32 }
/** 煞車時的腳（brake 圖的腳在 u 0.25、v 0.83） */
const FOOT1: Vec = { x: r1(W1.x - 0.25 * S), y: r1(W1.y + 0.33 * S) }

// —— 雲（props-15 cloud-happy；寬扁，內容在 v 0.312～0.959）：float，不會被引擎放大
const CS = 40
/** 接到他以後的大小（接的那一下鼓到 CATCH_K） */
const CLOUD_K = 1.2
const CATCH_K = 1.4
const CL1: Vec = { x: 60, y: 52 }
/** 雲頂（放大 k 倍、在 y） */
const cloudTop = (y: number, k = CLOUD_K) => r1(y - (0.5 - 0.312) * CS * k)
/** 坐在雲上（happy：屁股約在圖的 v 0.83） */
const SIT1: Vec = { x: CL1.x, y: r1(cloudTop(CL1.y) + 3 - 0.33 * S) }
/** 站在雲上（smug：腳底在圖的 v 0.96） */
const standOn = (c: Vec): Vec => ({ x: c.x, y: r1(cloudTop(c.y) + 3 - 0.46 * S) })
const CL2: Vec = { x: 84, y: 52 }
/** W2：從雲上翻下來，頭下腳上（等「下面是＿」） */
const W2: Vec = { x: 100, y: 30 }
/** 東西冒出來的地方（他的正下方） */
const X = W2.x
/** 下面冒出東西時，雲嚇一跳退到左上（讓出位置） */
const CL3: Vec = { x: 50, y: 36 }
const cloud = (more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: 'prop:cloud-happy', x: 48, y: 26, size: CS, float: true, hidden: true, ...more })
const cm = (at: number, dur: number, x: number, y: number, more: Partial<Move> = {}): Move => mv(at, 'cloud', 'moveTo', { dur: r2(dur), to: { x: r1(x), y: r1(y) }, ...more })

// —— 青蛙（props-4 frog、frog-jump、props-52 frog-freeze、props-38 frog-flat）：朝右（flip）看他
const FGS = 24
const FGX = 64
const FGY = r1(77 - 0.42 * FGS)
const frog = (): Actor => ({ id: 'frog', emoji: 'prop:frog', x: FGX, y: FGY, size: FGS, flip: true, hidden: true })
const TONGUE = '#FF6F91'

// —— 蜜蜂（props-6 bee、props-61 bee-carry、props-46 bee-dizzy）：朝左，在天上飛（float）
const BS = 18
const bee = (): Actor => ({ id: 'bee', emoji: 'prop:bee', x: 56, y: 28, size: BS, float: true, hidden: true })

// —— 葉子（props-32 leaf）：撞樹時飄下來，落在他頭上
const leaf = (): Actor => ({ id: 'leaf', emoji: 'prop:leaf', x: 30, y: 30, size: 12, float: true, hidden: true })
// —— 蝴蝶：慢慢飛的時候從他們旁邊超過去
const fly = (): Actor => ({ id: 'bf', emoji: 'prop:butterfly-side', x: 20, y: 30, size: 11, float: true, hidden: true })
// —— 打哈欠／睡覺的大符號（🥱、💤）：跟著他的頭
const nz = (): Actor => ({ id: 'nz', emoji: '🥱', x: 80, y: 10, size: 12, float: true, hidden: true })

// —— 河（props-61 river-side，寬扁，內容在 v 0.732～0.961）：擠窄、拉高成一大片水，底部在 86
const RS = 84
const RW = 0.78
const RY = r1(86 - 0.461 * RS)
/** 水面 */
const WATER = r1(86 - (0.229 * RS) / RW)
const river = (): Actor => ({ id: 'river', emoji: 'prop:river-side', x: X, y: RY, size: RS, float: true, hidden: true })
// —— 魚（props-53 fish，頭朝左，內容在 v 0.43～0.961）：float，引擎會放大成 FISH_EFF
const FS = 20
const FISH_EFF = FS * (1 + 0.3 * Math.min(1, Math.max(0, (34 - FS) / 16)))
const fish = (): Actor => ({ id: 'fish', emoji: 'prop:fish', x: X, y: 80, size: FS, float: true, hidden: true })

// —— 田（props-41 field，寬扁，內容在 v 0.365～0.961）：壓扁成 FIELD_W 倍寬，底部在 86；栽進去的地方堆一堆土（props-38 dirt）
const FDS = 56
const FIELD_W = 1.25
const field = (): Actor => ({ id: 'field', emoji: 'prop:field', x: X, y: r1(86 - 0.461 * FDS), size: FDS, float: true, hidden: true })
/** 土堆（寬扁，內容在 v 0.449～0.961）：蓋住他的頭 */
const DTS = 22
/** 他插進土裡的切口（在土堆裡） */
const SOIL = 68
const dirt = (): Actor => ({ id: 'dirt', emoji: 'prop:dirt', x: X, y: r1(SOIL + 6 - 0.461 * DTS), size: DTS, float: true, hidden: true })
/** 小苗（長在他頭上） */
const sprout = (): Actor => ({ id: 'sprout', emoji: '🌱', x: X, y: 10, size: 10, float: true, hidden: true })

// —— 沙堆（props-44 sand-pile，內容在 v 0.176～0.961，插一支紅色小鏟子）：底部在 80
const SDS = 44
const SDY = r1(80 - 0.461 * SDS)
const sand = (): Actor => ({ id: 'sand', emoji: 'prop:sand-pile', x: X, y: SDY, size: SDS, float: true, hidden: true })

/**
 * 全部的角色（陣列順序＝繪製順序）：蜜蜂、田畫在他後面；雲畫在他前面（衝進雲裡只露頭）；
 * 河、土堆、沙堆畫在他前面（掉進去就看不到）
 */
const CAST = (fd: Partial<Actor>, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  ...SCENERY(),
  { ...field(), ...extra.field },
  { ...frog(), ...extra.frog },
  { ...bee(), ...extra.bee },
  { id: 'fd', emoji: F('idle'), x: 100, y: G, size: S, ...fd },
  { ...fish(), ...extra.fish },
  { ...cloud(), ...extra.cloud },
  { ...river(), ...extra.river },
  { ...dirt(), ...extra.dirt },
  { ...sand(), ...extra.sand },
  { ...sprout(), ...extra.sprout },
  { ...leaf(), ...extra.leaf },
  { ...fly(), ...extra.bf },
  { ...nz(), ...extra.nz },
]
const atW1 = (): Actor[] => CAST({ emoji: F('brake'), x: W1.x, y: W1.y })
const atP1 = (): Actor[] => CAST({ emoji: F('happy'), x: SIT1.x, y: SIT1.y }, { cloud: { x: CL1.x, y: CL1.y, hidden: false } })
const atW2 = (): Actor[] => CAST({ emoji: F('plunge'), x: W2.x, y: W2.y }, { cloud: { x: CL2.x, y: CL2.y, hidden: false } })
/** 雲一開始就是 CLOUD_K 倍 */
const CLOUD0: Move = mv(0, 'cloud', 'scaleTo', { amount: CLOUD_K, dur: 0 })

/** 在等的時候一直煞車、抖（W1） */
const braking = (b: Bag, at: number, dur: number) => {
  for (let t = at, i = 0; t < at + dur - 0.05; t = r2(t + 0.3), i++) {
    b.m(mv(t, 'fd', 'shake', { amount: 0.7, dur: 0.28 }))
    if (i % 2 === 0) b.m(mv(t, 'fd', 'tilt', { amount: -4, dur: 0.55 }))
  }
}
/** 從右邊飛回來，煞車煞到 W1（回到「等著的樣子」）；回傳停住的時間 */
const backToW1 = (b: Bag, at: number) => {
  b.m(ds(at, 'fly'), djump(at, 205, W1.y - 2), dm(at + 0.05, 0.4, W1.x + 22, W1.y, { ease: 'linear' }))
  b.s(at + 0.05, 'whoosh')
  const BR = r2(at + 0.45)
  b.m(ds(BR, 'brake'), dm(BR, 0.45, W1.x, W1.y, { ease: 'out' }))
  b.f({ at: BR, kind: 'sweat', actor: 'fd', dur: 0.6 })
  b.s(BR, 'slide')
  braking(b, BR, 0.6)
  return r2(BR + 0.45)
}
/** 下面冒出東西：他在半空頭下腳上抖、冒汗（還沒掉）；雲嚇一跳退到左上 */
const hang = (b: Bag, to: Vec = CL3) => {
  b.m(CLOUD0)
  for (let t = 0.1; t < 0.8; t = r2(t + 0.15)) b.m(mv(t, 'fd', 'shake', { amount: 0.8, dur: 0.14 }))
  b.f({ at: 0.2, kind: 'sweat', actor: 'fd', dur: 0.5 })
  b.m(mv(0.12, 'cloud', 'hop', { amount: 3, dur: 0.2 }), cm(0.15, 0.4, to.x, to.y, { ease: 'out' }))
  b.f({ at: 0.15, kind: 'pop', actor: 'cloud', emoji: '❗', dur: 0.45 })
}
/** 結尾：他自己停在半空，比讚亮相；雲跟著跳。回傳亮相的時間 */
const showOff = (b: Bag, at: number, extra: string[] = []) => {
  b.m(ds(at, 'show'), mv(at, 'fd', 'scaleTo', { amount: 1.06, dur: 0.3, ease: 'back' }))
  b.f({ at: r2(at + 0.05), kind: 'burst', actor: 'fd', emoji: '✨', n: 8, dur: 0.7, dy: 4, scale: 1.1 })
  b.s(at, 'cheer')
  b.m(mv(r2(at + 0.35), 'cloud', 'hop', { amount: 3, dur: 0.3 }), mv(r2(at + 0.35), 'cloud', 'squash', { amount: 0.1, dur: 0.3 }))
  for (const id of ['fd', ...extra]) b.m(mv(r2(at + 0.6), id, 'hop', { amount: 2.5, dur: 0.3 }))
  return at
}

const scenes: Scenes = {
  // 飛龍好愛飛！他飛好快！——他站在草地上指著天，蹦一下，咻地衝上天；從右到左、從左到右咻咻飛過（樹晃、花歪），
  // 再從右邊進來翻一個大筋斗，朝左邊的大樹飛去（下一頁接著飛）
  zoom: (() => {
    const b = new Bag()
    b.m(ds(0.15, 'point'), mv(0.15, 'fd', 'tilt', { amount: -6, dur: 0.35 }))
    b.m(ds(0.55, 'happy'), mv(0.55, 'fd', 'hop', { amount: 5, dur: 0.32 }))
    b.f({ at: 0.6, kind: 'burst', actor: 'fd', emoji: '✨', n: 6, dur: 0.5, scale: 0.9 })
    b.s(0.55, 'boing')
    // 咻地衝上天
    b.m(ds(0.95, 'climb'), mv(0.95, 'fd', 'squash', { amount: -0.15, dur: 0.15 }), dm(1.0, 0.33, 116, -40, { ease: 'in', anticipate: 3 }))
    b.f({ at: 1.0, kind: 'puff', x: 100, y: 76, n: 5, dur: 0.45 })
    b.s(1.0, 'whoosh')
    // 第一次：從右到左（高），樹被風吹得晃
    b.m(ds(1.35, 'fly'), djump(1.35, 185, 22), dm(1.36, 0.45, -12, 22, { ease: 'linear' }))
    b.s(1.36, 'whoosh')
    b.m(mv(1.62, 'fl1', 'tilt', { amount: -14, dur: 0.4 }))
    b.m(mv(1.7, 'tree', 'tilt', { amount: -6, dur: 0.45 }), mv(1.7, 'tree', 'shake', { amount: 0.6, dur: 0.3 }))
    b.f({ at: 1.74, kind: 'burst', x: 30, y: 30, emoji: '🍃', n: 6, dur: 0.6 })
    // 第二次：從左到右（低），花被吹歪
    b.m(dflip(1.82), djump(1.82, -12, 46), dm(1.83, 0.37, 150, 46, { ease: 'linear' }))
    b.s(1.83, 'whoosh')
    b.m(mv(1.98, 'fl1', 'tilt', { amount: 16, dur: 0.4 }), mv(2.15, 'fl2', 'tilt', { amount: 16, dur: 0.4 }))
    b.f({ at: 1.99, kind: 'puff', x: 60, y: 76, n: 3, dur: 0.35 }, { at: 2.16, kind: 'puff', x: 138, y: 76, n: 3, dur: 0.35 })
    // 不出畫面：在右邊掉頭翻一個大筋斗，朝大樹飛去
    b.m(dflip(2.2), dm(2.2, 0.55, 112, 48, { arc: 10, ease: 'linear' }), mv(2.2, 'fd', 'rotateTo', { amount: 360, dur: 0.55, pivot: 'center', ease: 'linear' }))
    b.f({ at: 2.42, kind: 'burst', x: 130, y: 36, emoji: '✨', n: 6, dur: 0.5 })
    b.s(2.2, 'boing')
    b.m(dm(2.75, 0.97, 84, 31, { ease: 'linear' }))
    b.say(0.45, '飛龍好愛飛！他飛好快！')
    return scene({ duration: 3.72, bg: BG, actors: CAST({ x: 100, y: G }), ...b.out(), camera: [start(F1), ...b.out().camera] })
  })(),

  // 可是他慢不下來！——他看到大樹，翅膀往前撐開拚命煞車，煞不住；啪！撞扁在樹上，貼著樹幹慢慢滑到地上，坐著頭暈；
  // 一片葉子從樹上飄下來，落在他頭上
  tree: (() => {
    const b = new Bag()
    b.c(frame(0, 0.4, FT))
    const BR = 0.02
    b.m(ds(BR, 'brake'), dm(BR, 0.45, 44, 35, { ease: 'linear' }))
    for (let t = BR; t < BR + 0.45; t = r2(t + 0.09)) b.m(mv(t, 'fd', 'shake', { amount: 1, dur: 0.08 }))
    b.f({ at: BR, kind: 'sweat', actor: 'fd', dur: 0.45 })
    b.s(BR, 'slide')
    // 啪！撞扁在樹上
    const HIT = r2(BR + 0.45)
    const SPLAT = { x: 40, y: 36 }
    b.m(ds(HIT, 'splat'), dm(HIT, 0.04, SPLAT.x, SPLAT.y))
    b.m(mv(HIT, 'tree', 'shake', { amount: 1.2, dur: 0.4 }), mv(HIT, 'tree', 'tilt', { amount: -6, dur: 0.45 }))
    b.f({ at: HIT, kind: 'burst', x: 34, y: 28, emoji: '💥', n: 1, dur: 0.3, scale: 1.2 })
    b.f({ at: r2(HIT + 0.03), kind: 'burst', x: 30, y: 30, emoji: '🍃', n: 8, dur: 0.8, scale: 1.1 })
    b.c({ at: HIT, dur: 0.3, do: 'punch', amount: 0.06, to: SPLAT }, { at: HIT, dur: 0.35, do: 'shake', amount: 0.9 })
    b.s(HIT, 'bonk')
    b.s(r2(HIT + 0.03), 'crack')
    // 貼著樹幹慢慢滑下來
    const SLIDE = r2(HIT + 0.45)
    b.m(dm(SLIDE, 0.75, SPLAT.x, G, { ease: 'in' }))
    for (let t = SLIDE, i = 0; t < SLIDE + 0.7; t = r2(t + 0.18), i++) b.m(mv(t, 'fd', 'squash', { amount: i % 2 ? 0.06 : -0.06, dur: 0.16 }))
    b.s(SLIDE, 'slide')
    const DOWN = r2(SLIDE + 0.75)
    b.m(mv(DOWN, 'fd', 'squash', { amount: 0.18, dur: 0.22 }))
    b.f({ at: DOWN, kind: 'puff', x: SPLAT.x, y: 77, n: 4, dur: 0.4 })
    b.s(DOWN, 'plop')
    // 坐著頭暈；一片葉子從樹上飄下來，落在他頭上（dizzy 的頭頂約在 y−0.38×S）
    b.m(ds(r2(DOWN + 0.15), 'dizzy'), mv(r2(DOWN + 0.3), 'fd', 'tilt', { amount: -7, dur: 0.4 }))
    b.f({ at: r2(DOWN + 0.15), kind: 'dizzy', actor: 'fd', dur: 1.0 })
    const LEAF0 = r2(HIT + 0.3)
    const ON_HEAD = { x: r1(SPLAT.x - 3), y: r1(G - 0.38 * S - 4) }
    b.m(mv(LEAF0, 'leaf', 'enter', { from: { x: 26, y: 24 }, dur: 0.01 }))
    const sway = [{ x: 46, y: 22 }, { x: 30, y: 28 }, { x: 44, y: 32 }, ON_HEAD]
    const LAND = r2(DOWN + 0.45)
    const step = r2((LAND - LEAF0) / sway.length)
    sway.forEach((p, i) => b.m(mv(r2(LEAF0 + i * step), 'leaf', 'moveTo', { to: p, dur: step, ease: 'inOut' }), mv(r2(LEAF0 + i * step), 'leaf', 'rotateTo', { amount: i % 2 ? -40 : 40, dur: step, pivot: 'center' })))
    b.m(mv(LAND, 'leaf', 'squash', { amount: 0.2, dur: 0.15 }))
    b.s(LAND, 'tap')
    b.m(mv(r2(LAND + 0.05), 'fd', 'hop', { amount: -1, dur: 0.15 }))
    b.say(0.2, '可是他慢不下來！')
    return scene({ duration: r2(LAND + 0.45), bg: BG, actors: CAST({ emoji: F('fly'), x: 84, y: 31 }), ...b.out(), camera: [start(F1), ...b.out().camera] })
  })(),

  // 他飛來飛去，下不來了！——他甩掉頭上的葉子、氣鼓鼓地再飛起來，往右下俯衝想降落，一碰到地就像打水漂：彈、彈、彈，又彈回天上；
  // 掉頭回來，在半空一路煞車、一路大哭（W1）
  round: (() => {
    const b = new Bag()
    const X0 = 40
    b.c(frame(0.55, 0.6, FN))
    // 甩掉葉子
    b.m(mv(0.1, 'fd', 'shake', { amount: 1.2, dur: 0.3 }))
    b.m(mv(0.12, 'leaf', 'moveTo', { to: { x: 22, y: 50 }, dur: 0.35, arc: 6 }), mv(0.12, 'leaf', 'rotateTo', { amount: -120, dur: 0.35, pivot: 'center' }), mv(0.4, 'leaf', 'vanish', { dur: 0.1 }))
    b.m(ds(0.35, 'angry'), mv(0.35, 'fd', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: 0.4, kind: 'pop', actor: 'fd', emoji: '💢', dur: 0.35 })
    // 飛起來（往右上）
    b.m(dflip(0.7), ds(0.7, 'climb'), mv(0.7, 'fd', 'squash', { amount: -0.15, dur: 0.12 }), dm(0.75, 0.35, 82, 10, { ease: 'in', anticipate: 3 }))
    b.f({ at: 0.75, kind: 'puff', x: X0, y: 77, n: 4, dur: 0.4 })
    b.s(0.75, 'whoosh')
    // 往右下俯衝，想降落
    b.m(ds(1.1, 'fly'), mv(1.1, 'fd', 'rotateTo', { amount: 22, dur: 0.15, pivot: 'center' }), dm(1.1, 0.3, 78, 58, { ease: 'in' }))
    // 打水漂：每碰一下地都壓扁貼地、噴一團土，再彈起來，一次比一次高
    const LOW = 58
    const HOPS = [
      { at: 1.4, x: 78, to: 98, arc: 10, dur: 0.28 },
      { at: 1.75, x: 98, to: 116, arc: 20, dur: 0.35 },
    ]
    const bump = (at: number, x: number) => {
      b.m(mv(at, 'fd', 'squash', { amount: 0.32, dur: 0.16 }), mv(at, 'fd', 'rotateTo', { amount: at === 1.4 ? -22 : 0, dur: 0.05, pivot: 'center' }))
      b.f({ at, kind: 'puff', x, y: 76, n: 7, dur: 0.45, scale: 1.4 })
      b.f({ at, kind: 'burst', x, y: 72, emoji: 'prop:dirt', n: 1, scale: 0.9, dur: 0.3 })
      b.c({ at, dur: 0.15, do: 'shake', amount: 0.4 })
      b.s(at, 'boing')
    }
    for (const h of HOPS) {
      bump(h.at, h.x)
      b.m(dm(r2(h.at + 0.07), h.dur, h.to, LOW, { arc: h.arc, ease: 'linear' }))
    }
    // 第三下彈回天上
    const C3 = 2.17
    bump(C3, 116)
    b.m(mv(r2(C3 + 0.07), 'fd', 'rotateTo', { amount: -24, dur: 0.12, pivot: 'center' }), dm(r2(C3 + 0.07), 0.35, 122, 24, { ease: 'out' }))
    b.s(r2(C3 + 0.07), 'whoosh')
    // 掉頭，一路煞車、一路大哭
    const TURN = 2.62
    b.m(mv(TURN, 'fd', 'rotateTo', { amount: 24, dur: 0.12, pivot: 'center' }), dflip(TURN), ds(TURN, 'brake'))
    b.m(dm(TURN, 0.75, W1.x, W1.y, { ease: 'out' }))
    b.f({ at: TURN, kind: 'sweat', actor: 'fd', dur: 0.8 })
    b.s(TURN, 'slide')
    // 半路哭出來（cry），停住前又換回煞車
    b.m(ds(2.8, 'cry'), mv(2.8, 'fd', 'hop', { amount: 2, dur: 0.2 }), ds(3.22, 'brake'))
    b.s(2.75, 'hic')
    braking(b, TURN, 1.35)
    b.say(1.0, '他飛來飛去，下不來了！')
    return scene({ duration: 3.97, bg: BG, actors: CAST({ emoji: F('dizzy'), x: X0, y: G }, { leaf: { x: 37, y: r1(G - 0.38 * S - 4), hidden: false } }), ...b.out(), camera: [start(FT), ...b.out().camera] })
  })(),

  // 是雲！雲接到他了！——笑咪咪的白雲飄進來（在空的地方亮相、彈兩下），一下鼓成一大朵擋在他前面；他一頭衝進雲裡（只露出頭和手），
  // 雲被撞扁、往後退，又彈回來把他托起來——他第一次停下來了，坐在雲上；雲開心地把他彈一彈（P1）
  'catch:雲': (() => {
    const b = new Bag()
    b.m(mv(0.05, 'cloud', 'enter', { from: { x: 20, y: -20 }, dur: 0.35, ease: 'out' }))
    b.s(0.05, 'whoosh')
    for (const at of [0.45, 0.7]) b.m(mv(at, 'cloud', 'hop', { amount: 2.5, dur: 0.22 }))
    b.f({ at: 0.42, kind: 'burst', actor: 'cloud', emoji: '✨', n: 5, dur: 0.5, scale: 0.8 })
    braking(b, 0.05, 0.85)
    // 鼓成一大朵，擋在他前面
    const BIG = 0.92
    b.m(cm(BIG, 0.3, 64, 44, { ease: 'out' }), mv(BIG, 'cloud', 'scaleTo', { amount: CATCH_K, dur: 0.3, ease: 'out' }))
    b.s(BIG, 'bubble')
    // 他衝進雲裡：只露出頭和手（雲被撞扁：底不動、頂往下 → 頂在 HIT_TOP）
    b.m(dm(0.95, 0.25, 74, 36, { ease: 'in' }))
    const HIT = 1.2
    const SQ = 1.3
    const HIT_C = { x: 58, y: 46 }
    const HIT_TOP = HIT_C.y + 0.459 * CS * CATCH_K - (0.647 * CS * CATCH_K) / SQ
    b.m(ds(HIT, 'surprised'), dm(HIT, 0.2, 58, r1(HIT_TOP + 1.5 - 0.05 * S), { ease: 'out' }))
    b.m(mv(HIT, 'cloud', 'stretchTo', { amount: SQ, dur: 0.2, ease: 'out' }), cm(HIT, 0.2, HIT_C.x, HIT_C.y, { ease: 'out' }))
    b.f({ at: HIT, kind: 'puff', x: 82, y: 46, n: 6, dur: 0.45 })
    b.c({ at: HIT, dur: 0.3, do: 'punch', amount: 0.05, to: { x: 62, y: 44 } })
    b.s(HIT, 'boing')
    // 雲彈回來，把他托起來、坐在雲上
    const BOUNCE = 1.5
    b.m(mv(BOUNCE, 'cloud', 'stretchTo', { amount: r2(1 / SQ), dur: 0.35, ease: 'out' }), mv(BOUNCE, 'cloud', 'scaleTo', { amount: r2(CLOUD_K / CATCH_K), dur: 0.35, ease: 'out' }),
      cm(BOUNCE, 0.35, CL1.x, CL1.y, { ease: 'out' }))
    b.m(ds(BOUNCE, 'happy'), dm(BOUNCE, 0.4, SIT1.x, SIT1.y, { arc: 10 }))
    b.s(BOUNCE, 'boing')
    const SAT = r2(BOUNCE + 0.4)
    b.m(mv(SAT, 'fd', 'squash', { amount: 0.15, dur: 0.2 }), mv(SAT, 'cloud', 'squash', { amount: 0.15, dur: 0.25 }))
    b.f({ at: SAT, kind: 'burst', actor: 'fd', emoji: '✨', n: 7, dur: 0.6, scale: 1, dy: 4 })
    b.s(SAT, 'cheer')
    // 雲開心地把他彈一彈：他停下來了！
    for (const [i, at] of [2.35, 2.85].entries()) {
      b.m(mv(at, 'cloud', 'squash', { amount: 0.2, dur: 0.2 }), mv(r2(at + 0.1), 'fd', 'hop', { amount: 6 - 2 * i, dur: 0.35 }), mv(r2(at + 0.1), 'cloud', 'hop', { amount: 2, dur: 0.3 }))
      b.s(at, 'boing')
    }
    b.m(ds(2.4, 'laugh'), mv(2.55, 'fd', 'tilt', { amount: 8, dur: 0.35 }), ds(2.95, 'happy'))
    b.f({ at: 2.45, kind: 'burst', actor: 'cloud', emoji: '💗', n: 4, dur: 0.6, scale: 0.8, dy: -4 })
    b.say(0.3, '是雲！雲接到他了！')
    return scene({ duration: 3.4, bg: BG, actors: atW1(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 是蛙！蛙也飛上天了！——青蛙跳到草地上（亮相、呱一下），舌頭咻地黏住他的腳；他一衝，青蛙被拉上天，張開手腳像風箏一樣甩在後面；
  // 舌頭一鬆，青蛙啪地扁在地上，彈回來頭暈、跳走；他繞一圈從右邊回來，又在煞車（W1）
  'catch:蛙': (() => {
    const b = new Bag()
    // 青蛙從畫面下面跳上來（不經過綠色的樹冠），在空草地上亮相
    b.m(mv(0.05, 'frog', 'swap', { emoji: 'prop:frog-jump' }), mv(0.05, 'frog', 'enter', { from: { x: FGX + 14, y: 100 }, dur: 0.4, arc: 6 }))
    b.m(mv(0.45, 'frog', 'swap', { emoji: 'prop:frog' }), mv(0.45, 'frog', 'squash', { amount: 0.15, dur: 0.2 }))
    b.s(0.45, 'plop')
    braking(b, 0.05, 0.5)
    // 他往下看：咦？青蛙蹲低、瞄準、鼓起嘴
    b.m(ds(0.6, 'surprised'), mv(0.6, 'fd', 'tilt', { amount: -8, dur: 0.4 }))
    b.f({ at: 0.62, kind: 'pop', actor: 'fd', emoji: '❓', dur: 0.4 })
    b.m(mv(0.65, 'frog', 'tilt', { amount: -12, dur: 0.3 }), mv(0.7, 'frog', 'squash', { amount: 0.25, dur: 0.4 }))
    b.m(mv(0.85, 'frog', 'scaleTo', { amount: 1.18, dur: 0.2, ease: 'back' }))
    b.s(0.85, 'bubble')
    b.m(ds(0.98, 'brake'))
    braking(b, 0.98, 0.15)
    // 舌頭咻地黏住他的腳
    const LICK = 1.1
    b.m(mv(LICK, 'frog', 'scaleTo', { amount: r2(1 / 1.18), dur: 0.1 }), mv(LICK, 'frog', 'squash', { amount: -0.15, dur: 0.2 }))
    b.f(tongue(LICK, 0.5, (w) => { const p = w('frog'); return { x: p.x + 3, y: p.y - 3 } }, FOOT1, 1.7, TONGUE))
    b.s(LICK, 'slide')
    b.f({ at: 1.22, kind: 'burst', x: FOOT1.x, y: FOOT1.y, emoji: '✨', n: 4, dur: 0.35, scale: 0.6 })
    b.f({ at: 1.25, kind: 'pop', actor: 'fd', emoji: '❗', dur: 0.35 })
    // 他一衝：青蛙被拉上天
    const YANK = 1.5
    /** 他平飛時的腳（fly 圖的腳在 u 0.62、v 0.85；朝右要翻面） */
    const footR = { dx: r1(-0.12 * S), dy: r1(0.35 * S) }
    const footL = { dx: r1(0.12 * S), dy: r1(0.35 * S) }
    b.m(dflip(YANK), ds(YANK, 'fly'), dm(YANK, 0.45, 128, 18, { ease: 'in' }))
    b.s(YANK, 'whoosh')
    b.m(mv(r2(YANK + 0.05), 'frog', 'swap', { emoji: 'prop:frog-freeze' }), mv(r2(YANK + 0.05), 'frog', 'scaleTo', { amount: 0.85, dur: 0.01 }))
    b.m(mv(r2(YANK + 0.05), 'frog', 'moveTo', { to: { x: 104, y: 32 }, dur: 0.45, ease: 'in' }))
    b.f({ at: r2(YANK + 0.1), kind: 'sweat', actor: 'frog', dur: 1.3 })
    // 甩一大圈：他在前面，青蛙像風箏甩在後面
    const LOOP = [
      { at: 1.95, fd: { x: 90, y: 8 }, frog: { x: 140, y: 26 }, dur: 0.35 },
      { at: 2.3, fd: { x: 52, y: 18 }, frog: { x: 102, y: 12 }, dur: 0.35 },
      { at: 2.65, fd: { x: 20, y: 30 }, frog: { x: 70, y: 24 }, dur: 0.3 },
    ]
    b.m(dflip(1.95))
    for (const [i, l] of LOOP.entries()) {
      b.m(dm(l.at, l.dur, l.fd.x, l.fd.y, { ease: 'linear' }), mv(l.at, 'frog', 'moveTo', { to: l.frog, dur: l.dur, ease: 'linear' }))
      b.m(mv(l.at, 'frog', 'tilt', { amount: i % 2 ? -18 : 18, dur: l.dur }))
    }
    const mouth = (w: (id: string) => Vec) => { const p = w('frog'); return { x: p.x, y: p.y - 1 } }
    b.f(tongue(r2(YANK - 0.02), 0.5, mouth, (w) => { const p = w('fd'); return { x: p.x + footR.dx, y: p.y + footR.dy } }, 1.7, TONGUE))
    b.f(tongue(1.92, 1.03, mouth, (w) => { const p = w('fd'); return { x: p.x + footL.dx, y: p.y + footL.dy } }, 1.7, TONGUE))
    b.s(2.3, 'whoosh')
    // 舌頭一鬆：青蛙啪地扁在地上
    const LET = 2.95
    b.m(dm(LET, 0.35, -45, 30, { ease: 'linear' }))
    b.m(mv(LET, 'frog', 'moveTo', { to: { x: 62, y: FGY }, dur: 0.35, ease: 'in' }))
    b.s(LET, 'boing')
    const FLAT = r2(LET + 0.35)
    b.m(mv(FLAT, 'frog', 'swap', { emoji: 'prop:frog-flat' }), mv(FLAT, 'frog', 'squash', { amount: 0.2, dur: 0.2 }))
    b.c({ at: FLAT, dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(FLAT, 'plop')
    // 彈回來，頭暈，跳走
    const UP = r2(FLAT + 0.35)
    b.m(mv(UP, 'frog', 'swap', { emoji: 'prop:frog' }), mv(UP, 'frog', 'scaleTo', { amount: r2(1 / 0.85), dur: 0.01 }), mv(UP, 'frog', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: r2(UP + 0.05), kind: 'dizzy', actor: 'frog', dur: 0.6 })
    b.s(UP, 'boing')
    const GO = r2(UP + 0.65)
    b.m(mv(GO, 'frog', 'swap', { emoji: 'prop:frog-jump' }), mv(GO, 'frog', 'flip'), mv(GO, 'frog', 'moveTo', { to: { x: -25, y: 50 }, dur: 0.45, arc: 10 }))
    b.s(GO, 'plop')
    // 他繞一圈，從右邊回來，又在煞車
    const BACK = backToW1(b, r2(UP - 0.1))
    braking(b, BACK, 0.5)
    b.say(0.3, '是蛙！蛙也飛上天了！')
    return scene({ duration: r2(Math.max(BACK + 0.45, GO + 0.5)), bg: BG, actors: atW1(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 是蜂！蜂太小了，拉不回來！——小蜜蜂在空的地方亮相、彈兩下，飛到他後面抱住尾巴往後拉，真的把他拉回來一點點；
  // 他一衝，蜜蜂被拖著甩來甩去，最後被甩飛、轉著圈掉在花上頭暈；他繞一圈從右邊回來，又在煞車（W1）；蜜蜂醒來飛走
  'catch:蜂': (() => {
    const b = new Bag()
    b.m(mv(0.05, 'bee', 'enter', { from: { x: 18, y: -12 }, dur: 0.35, ease: 'out' }))
    b.s(0.05, 'whoosh')
    for (const at of [0.45, 0.7]) b.m(mv(at, 'bee', 'hop', { amount: 2, dur: 0.22 }))
    braking(b, 0.05, 0.85)
    // 他又往前飛；蜜蜂飛到後面抱住尾巴（fly 圖的心形尾巴尖在 u 0.8、v 0.8）
    b.m(ds(0.9, 'fly'))
    const TAIL = { x: r1(W1.x + 0.3 * S + 7), y: r1(W1.y + 0.3 * S - 1) }
    b.m(mv(0.95, 'bee', 'flip'), mv(0.95, 'bee', 'moveTo', { to: TAIL, dur: 0.3, arc: 8 }))
    const GRAB = 1.25
    b.m(mv(GRAB, 'bee', 'swap', { emoji: 'prop:bee-carry' }), mv(GRAB, 'bee', 'squash', { amount: 0.15, dur: 0.15 }))
    b.s(GRAB, 'tap')
    // 往後拉：真的拉回來一點點
    b.m(mv(1.32, 'bee', 'moveTo', { to: { x: r1(TAIL.x + 6), y: TAIL.y }, dur: 0.4, ease: 'out' }), dm(1.32, 0.4, W1.x + 6, W1.y, { ease: 'out' }))
    for (let t = 1.3, i = 0; t < 2.9; t = r2(t + 0.08), i++) b.m(mv(t, 'bee', 'squash', { amount: i % 2 ? -0.12 : 0.12, dur: 0.07 }))
    b.f({ at: 1.35, kind: 'sweat', actor: 'bee', dur: 1.2 })
    b.f({ at: 1.4, kind: 'pop', actor: 'fd', emoji: '❓', dur: 0.35 })
    b.s(1.32, 'slide')
    // 他一衝：蜜蜂被拖著甩來甩去
    const DASH = 1.78
    const PATH = [
      { at: DASH, fd: { x: 42, y: 24 }, bee: { x: 74, y: 37 }, dur: 0.38 },
      { at: r2(DASH + 0.38), fd: { x: 96, y: 10 }, bee: { x: 68, y: 20 }, dur: 0.34, flip: true },
      { at: r2(DASH + 0.72), fd: { x: 140, y: 40 }, bee: { x: 108, y: 44 }, dur: 0.3 },
    ]
    for (const p of PATH) {
      if (p.flip) b.m(dflip(p.at))
      b.m(dm(p.at, p.dur, p.fd.x, p.fd.y, { ease: p.at === DASH ? 'in' : 'linear' }), mv(p.at, 'bee', 'moveTo', { to: p.bee, dur: p.dur, ease: 'linear' }))
    }
    b.m(mv(DASH, 'bee', 'stretchTo', { amount: 1.3, dur: 0.2 }), mv(r2(DASH + 0.38), 'bee', 'rotateTo', { amount: -200, dur: 0.64, pivot: 'center' }))
    b.s(DASH, 'whoosh')
    // 甩飛：轉著圈掉在花上
    const FLING = r2(DASH + 1.02)
    const FLOWER = { x: 140, y: 58 }
    b.m(mv(FLING, 'bee', 'swap', { emoji: 'prop:bee-dizzy' }), mv(FLING, 'bee', 'stretchTo', { amount: r2(1 / 1.3), dur: 0.1 }),
      mv(FLING, 'bee', 'moveTo', { to: FLOWER, dur: 0.55, arc: 4, ease: 'in' }), mv(FLING, 'bee', 'rotateTo', { amount: 200, dur: 0.55, pivot: 'center' }))
    b.m(dm(FLING, 0.3, 210, 30, { ease: 'linear' }))
    b.s(FLING, 'boing')
    const LAND = r2(FLING + 0.55)
    b.m(mv(LAND, 'bee', 'squash', { amount: 0.2, dur: 0.2 }), mv(LAND, 'fl2', 'squash', { amount: 0.25, dur: 0.25 }))
    b.f({ at: r2(LAND + 0.05), kind: 'dizzy', actor: 'bee', dur: 0.9 })
    b.s(LAND, 'plop')
    // 他從右邊回來，又在煞車；蜜蜂醒來飛走
    b.m(dflip(r2(LAND - 0.2)))
    const BACK = backToW1(b, r2(LAND - 0.2))
    const AWAY = r2(LAND + 0.6)
    b.m(mv(AWAY, 'bee', 'swap', { emoji: 'prop:bee' }), mv(AWAY, 'bee', 'shake', { amount: 1, dur: 0.2 }), mv(r2(AWAY + 0.2), 'bee', 'moveTo', { to: { x: 180, y: -12 }, dur: 0.5, ease: 'in' }))
    braking(b, BACK, 0.6)
    b.say(0.3, '是蜂！蜂太小了，拉不回來！')
    return scene({ duration: r2(Math.max(BACK + 0.5, AWAY + 0.7)), bg: BG, actors: atW1(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 慢慢飛，慢慢飛，他睡了！——雲載著他慢慢飄，他站起來閉著眼睛，搖啊搖；一隻蝴蝶都飛得比他們快；他打瞌睡，點頭點太大力，
  // 翻下雲去，醒過來大哭，頭下腳上（W2）
  nap: (() => {
    const b = new Bag()
    b.m(CLOUD0)
    // 雲真的在飄：從左往右慢慢飄（後面拖著小雲絲），一上一下
    const GO = 0.4
    const END = 3.0
    b.m(cm(GO, END - GO, CL2.x, CL2.y, { ease: 'linear' }))
    for (const t of [0.1, 0.9, 1.7, 2.5]) b.m(mv(t, 'cloud', 'hop', { amount: 1.5, dur: 0.75 }))
    for (let t = 0.5, i = 0; t < END; t = r2(t + 0.45), i++) {
      const cx = CL1.x + ((CL2.x - CL1.x) * (t - GO)) / (END - GO)
      b.f({ at: t, kind: 'puff', x: r1(cx - 30), y: r1(CL1.y + (i % 2 ? 4 : -2)), n: 2, dur: 0.5 })
    }
    // 站起來，跟著雲一起飄
    const ST0 = standOn(CL1)
    const ST1 = standOn(CL2)
    b.m(ds(0.35, 'idle'), dm(0.3, 0.1, ST0.x, ST0.y), dm(GO, END - GO, ST1.x, ST1.y, { ease: 'linear' }))
    // 頭旁邊的大符號（🥱／💤）跟著他飄
    const ZD = { x: 17, y: -0.3 * S }
    b.m(mv(0, 'nz', 'moveTo', { to: { x: r1(ST0.x + ZD.x), y: r1(ST0.y + ZD.y) }, dur: 0.01 }),
      mv(GO, 'nz', 'moveTo', { to: { x: r1(ST1.x + ZD.x), y: r1(ST1.y + ZD.y) }, dur: END - GO, ease: 'linear' }))
    // 一、打哈欠
    b.m(ds(0.7, 'yawn'), mv(0.7, 'fd', 'squash', { amount: -0.14, dur: 0.45 }), mv(0.7, 'nz', 'pop', { dur: 0.2 }), mv(1.05, 'nz', 'vanish', { dur: 0.1 }))
    b.s(0.7, 'blip')
    // 二、點頭點一下……驚醒
    b.m(ds(1.15, 'doze'), mv(1.15, 'fd', 'rotateTo', { amount: 22, dur: 0.25, pivot: 'center', ease: 'in' }))
    b.m(mv(1.15, 'nz', 'swap', { emoji: '💤' }), mv(1.2, 'nz', 'pop', { dur: 0.2 }))
    const WAKE = 1.45
    b.m(ds(WAKE, 'surprised'), mv(WAKE, 'fd', 'rotateTo', { amount: -22, dur: 0.08, pivot: 'center' }), mv(WAKE, 'fd', 'hop', { amount: 4, dur: 0.22 }), mv(WAKE, 'nz', 'vanish', { dur: 0.05 }))
    b.f({ at: WAKE, kind: 'pop', actor: 'fd', emoji: '❗', dur: 0.35 })
    b.s(WAKE, 'boing')
    // 一隻蝴蝶從後面超過他們（比雲快多了）
    b.m(mv(1.0, 'bf', 'enter', { from: { x: 8, y: 64 }, dur: 0.01 }), mv(1.0, 'bf', 'moveTo', { to: { x: 150, y: 48 }, dur: 1.5, ease: 'linear' }))
    for (let t = 1.0; t < 2.5; t = r2(t + 0.2)) b.m(mv(t, 'bf', 'hop', { amount: 2.5, dur: 0.19 }))
    b.m(mv(2.5, 'bf', 'vanish', { dur: 0.1 }))
    // 三、再點頭，頭垂下去，睡著了（💤 變大）
    b.m(ds(1.85, 'doze'), mv(1.95, 'fd', 'rotateTo', { amount: 30, dur: 0.45, pivot: 'center', ease: 'in' }))
    b.m(mv(2.1, 'nz', 'pop', { dur: 0.2 }), mv(2.3, 'nz', 'scaleTo', { amount: 1.7, dur: 0.35, ease: 'back' }))
    for (const t of [2.7, 3.0]) b.m(mv(t, 'nz', 'squash', { amount: 0.15, dur: 0.25 }))
    b.f({ at: 2.2, kind: 'zzz', actor: 'fd', dur: 1.0, dx: 14, dy: 10 })
    b.s(2.2, 'bubble')
    b.m(mv(2.55, 'fd', 'rotateTo', { amount: 15, dur: 0.4, pivot: 'center' }))
    // 頭垂太低，翻下雲去
    const TIP = 3.0
    b.m(mv(TIP, 'fd', 'rotateTo', { amount: 35, dur: 0.3, ease: 'in', pivot: 'center' }))
    const OFF = r2(TIP + 0.3)
    b.m(ds(OFF, 'plunge'), mv(OFF, 'fd', 'rotateTo', { amount: -80, dur: 0.01, pivot: 'center' }), dm(OFF, 0.35, W2.x, W2.y, { arc: 5, ease: 'out' }))
    b.m(mv(OFF, 'nz', 'vanish', { dur: 0.1 }))
    b.f({ at: r2(OFF + 0.05), kind: 'pop', actor: 'fd', emoji: '❗', dur: 0.4, dx: -12, dy: 30 })
    b.s(OFF, 'whoosh')
    b.m(mv(OFF, 'cloud', 'hop', { amount: 3, dur: 0.25 }))
    b.f({ at: r2(OFF + 0.05), kind: 'sweat', actor: 'cloud', dur: 0.6 })
    const W = r2(OFF + 0.35)
    for (let t = W; t < W + 0.6; t = r2(t + 0.15)) b.m(mv(t, 'fd', 'shake', { amount: 0.8, dur: 0.14 }))
    b.s(W, 'hic')
    b.say(0.3, '慢慢飛，慢慢飛，他睡了！')
    return scene({ duration: r2(W + 0.6), bg: BG, actors: atP1(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 是河！他的頭上有魚！——他下面冒出一大片河水（亮相）；撲通掉進去，水花好大；咕嚕咕嚕冒泡泡，他從水裡冒出來，頭上頂著一條魚；
  // 魚在他頭上跳、跳回河裡噴他一臉水；他笑，飛起來自己停在半空比讚，身上滴水；雲在旁邊開心地跳
  'land:河': (() => {
    const b = new Bag()
    b.m(mv(0, 'river', 'stretchTo', { amount: RW, dur: 0 }))
    hang(b)
    b.m(mv(0.1, 'river', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'burst', x: X, y: WATER, emoji: '💦', n: 5, dur: 0.45, scale: 0.8 })
    b.s(0.1, 'splash')
    // 撲通
    const FALL = 0.8
    b.m(dm(FALL, 0.32, X, 102, { ease: 'in' }))
    const IN = r2(FALL + 0.22)
    b.f({ at: IN, kind: 'burst', x: X, y: r1(WATER - 6), emoji: 'prop:splash', n: 1, scale: 3.2, dur: 0.6 })
    b.f({ at: r2(IN + 0.03), kind: 'burst', x: X, y: r1(WATER - 8), emoji: '💦', n: 8, scale: 1.2, dur: 0.6 })
    b.c({ at: IN, dur: 0.3, do: 'shake', amount: 0.7 })
    b.s(IN, 'splash')
    // 咕嚕咕嚕
    b.m(ds(r2(IN + 0.1), 'surprised'), dm(r2(IN + 0.35), 0.01, X, 96))
    for (const t of [1.3, 1.48]) b.f({ at: t, kind: 'burst', x: X, y: r1(WATER + 1), emoji: '🫧', n: 4, scale: 0.9, dur: 0.4 })
    b.s(1.3, 'bubble')
    // 冒出來，頭上頂著一條魚（surprised 的胸口在 y＋0.05×S、頭頂在 y−0.42×S）
    const UP = 1.6
    const HEAD = { x: X, y: r1(WATER + 1 - 0.05 * S) }
    const FISH = { x: r1(X + 1), y: r1(HEAD.y - 0.42 * S + 2.5 - 0.461 * FISH_EFF) }
    b.m(dm(UP, 0.28, HEAD.x, HEAD.y, { ease: 'back' }))
    b.m(mv(UP, 'fish', 'enter', { from: { x: FISH.x, y: r1(FISH.y + 36) }, dur: 0.01 }), mv(UP, 'fish', 'moveTo', { to: FISH, dur: 0.28, ease: 'back' }))
    b.f({ at: UP, kind: 'burst', x: X, y: r1(WATER - 3), emoji: '💦', n: 6, scale: 1, dur: 0.5 })
    b.s(UP, 'splash')
    // 魚在頭上跳一跳
    for (const [i, t] of [1.95, 2.35].entries()) {
      b.m(mv(t, 'fish', 'hop', { amount: 3 + i, dur: 0.3 }), mv(t, 'fish', 'tilt', { amount: i ? -16 : 16, dur: 0.3 }))
      b.f({ at: r2(t + 0.05), kind: 'burst', actor: 'fish', emoji: '💦', n: 3, scale: 0.5, dur: 0.35 })
      b.s(t, 'plop')
    }
    b.m(mv(2.05, 'fd', 'hop', { amount: 1.5, dur: 0.2 }))
    b.m(ds(2.55, 'laugh'), mv(2.55, 'fd', 'hop', { amount: 2, dur: 0.25 }))
    // 魚跳回河裡，噴他一臉水
    const JUMP = 2.85
    b.m(mv(JUMP, 'fish', 'swap', { emoji: 'prop:fish-jump' }), mv(JUMP, 'fish', 'moveTo', { to: { x: r1(X - 20), y: r1(WATER + 18) }, dur: 0.42, arc: 12, ease: 'linear' }))
    b.s(JUMP, 'boing')
    const SPL = r2(JUMP + 0.34)
    b.f({ at: SPL, kind: 'burst', x: r1(X - 20), y: r1(WATER - 4), emoji: 'prop:splash', n: 1, scale: 1.8, dur: 0.45 })
    b.f({ at: r2(SPL + 0.06), kind: 'burst', actor: 'fd', emoji: '💦', n: 6, scale: 0.9, dur: 0.5, dy: 6 })
    b.m(ds(r2(SPL + 0.06), 'surprised'), mv(r2(SPL + 0.06), 'fd', 'shake', { amount: 1, dur: 0.3 }))
    b.m(mv(r2(SPL + 0.1), 'fish', 'vanish', { dur: 0.05 }))
    b.s(SPL, 'splash')
    b.f({ at: r2(SPL + 0.1), kind: 'pop', actor: 'cloud', emoji: '😆', dur: 0.7, dx: 18, dy: 10 })
    b.m(mv(r2(SPL + 0.1), 'cloud', 'hop', { amount: 3, dur: 0.3 }))
    // 飛起來，自己停在半空比讚，身上滴水
    const FLY = r2(SPL + 0.55)
    b.m(ds(FLY, 'climb'), dm(FLY, 0.4, X, 34, { ease: 'out' }))
    b.f({ at: FLY, kind: 'burst', x: X, y: r1(WATER - 3), emoji: '💦', n: 6, scale: 1, dur: 0.5 })
    b.s(FLY, 'whoosh')
    const SHOW = showOff(b, r2(FLY + 0.45))
    for (const t of [SHOW, r2(SHOW + 0.4)]) b.f({ at: t, kind: 'burst', actor: 'fd', emoji: '💧', n: 4, scale: 0.6, dur: 0.45, dy: 22 })
    b.say(0.35, '是河！他的頭上有魚！')
    return scene({ duration: r2(SHOW + 1.0), bg: BG, actors: atW2(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 是田！只看到他的屁屁！——他下面冒出一塊田（亮相）；他一頭栽進去，頭埋在土堆裡，只剩屁屁、兩隻腳和尾巴在外面亂踢（鏡頭推近）；
  // 雲笑翻；他用力一拔，啵！拔出來飛到半空，一身土、頭上長一棵小苗；笑一笑，自己停在半空比讚
  'land:田': (() => {
    const b = new Bag()
    b.m(mv(0, 'field', 'stretchTo', { amount: FIELD_W, dur: 0 }))
    hang(b)
    b.m(mv(0.1, 'field', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'puff', x: X, y: 80, n: 5, dur: 0.4 })
    b.s(0.1, 'plop')
    // 一頭栽進去：只畫上半截（屁屁、腳、尾巴），切口藏在土堆裡
    const FALL = 0.8
    const CUT = 0.56
    const STUCK = { x: X, y: r1(SOIL - (CUT - 0.5) * S) }
    b.m(dm(FALL, 0.3, STUCK.x, STUCK.y, { ease: 'in' }))
    const IN = r2(FALL + 0.3)
    b.m(ds(IN, 'plunge', { half: 'top', cut: CUT }))
    b.m(mv(IN, 'dirt', 'pop', { dur: 0.2 }))
    b.f({ at: IN, kind: 'burst', x: X, y: 66, emoji: 'prop:dirt', n: 1, scale: 1.4, dur: 0.4 })
    b.f({ at: r2(IN + 0.03), kind: 'burst', x: X, y: 64, emoji: '🌱', n: 5, scale: 0.8, dur: 0.55 })
    b.c({ at: IN, dur: 0.3, do: 'shake', amount: 0.7 })
    b.m(mv(IN, 'field', 'squash', { amount: 0.12, dur: 0.2 }))
    b.s(IN, 'bonk')
    // 鏡頭推近：屁屁、腳、尾巴在外面亂踢
    const NEAR: Frame = { z: 1.5, c: { x: 88, y: 52 } }
    b.c(frame(r2(IN + 0.1), 0.4, NEAR), frame(2.55, 0.4, FN))
    for (const [i, t] of [1.45, 1.75, 2.05, 2.35].entries()) {
      b.m(mv(t, 'fd', 'squash', { amount: i % 2 ? 0.12 : -0.12, dur: 0.14 }))
      b.f({ at: t, kind: 'puff', x: X + (i % 2 ? 12 : -12), y: 64, n: 3, dur: 0.3 })
    }
    for (let t = r2(IN + 0.2), i = 0; t < 2.75; t = r2(t + 0.16), i++) b.m(mv(t, 'fd', 'tilt', { amount: i % 2 ? -9 : 9, dur: 0.15 }))
    for (const t of [1.45, 1.75, 2.05, 2.35]) b.s(t, 'tap')
    b.m(mv(1.5, 'cloud', 'hop', { amount: 3, dur: 0.3 }))
    b.f({ at: 1.55, kind: 'pop', actor: 'cloud', emoji: '😆', dur: 1.0, dx: 18, dy: 10 })
    for (let t = 1.85; t < 2.6; t = r2(t + 0.12)) b.m(mv(t, 'cloud', 'shake', { amount: 0.6, dur: 0.11 }))
    // 用力一拔，啵！
    const PULL = 2.75
    b.m(mv(PULL, 'fd', 'squash', { amount: -0.15, dur: 0.25 }), mv(PULL, 'dirt', 'shake', { amount: 1, dur: 0.25 }))
    const POP = r2(PULL + 0.25)
    const UP = { x: X, y: 36 }
    b.m(ds(POP, 'surprised', { half: 'whole' }), mv(POP, 'fd', 'tint', { filter: 'sepia(0.45) brightness(0.92)' }), dm(POP, 0.35, UP.x, UP.y, { ease: 'out' }))
    b.f({ at: POP, kind: 'burst', x: X, y: 64, emoji: 'prop:dirt', n: 1, scale: 1.1, dur: 0.4 })
    b.f({ at: POP, kind: 'puff', x: X, y: 66, n: 6, dur: 0.45 })
    b.m(mv(POP, 'dirt', 'squash', { amount: 0.2, dur: 0.25 }))
    b.s(POP, 'poof')
    // 頭上長一棵小苗（surprised 的頭頂在 y−0.42×S；小苗跟著他動）
    const SP = (y: number, k = 1) => ({ x: r1(X - 1), y: r1(y - 0.42 * S * k - 4) })
    b.m(mv(POP, 'sprout', 'enter', { from: SP(STUCK.y + 30), dur: 0.01 }), mv(POP, 'sprout', 'moveTo', { to: SP(UP.y), dur: 0.35, ease: 'out' }))
    b.m(mv(r2(POP + 0.4), 'sprout', 'scaleTo', { amount: 1.3, dur: 0.25, ease: 'back' }))
    // 笑一笑，比讚
    const LAUGH = r2(POP + 0.6)
    b.m(ds(LAUGH, 'laugh'), mv(LAUGH, 'fd', 'hop', { amount: 2, dur: 0.25 }), mv(LAUGH, 'sprout', 'hop', { amount: 2, dur: 0.25 }))
    b.m(mv(r2(LAUGH + 0.2), 'sprout', 'tilt', { amount: 20, dur: 0.4 }))
    const SHOW = showOff(b, r2(LAUGH + 0.55), ['sprout'])
    b.m(mv(SHOW, 'sprout', 'moveTo', { to: SP(UP.y, 1.06), dur: 0.3, ease: 'back' }))
    b.say(0.35, '是田！只看到他的屁屁！')
    return scene({ duration: r2(SHOW + 1.0), bg: BG, actors: atW2(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),

  // 是沙！沙山跑起來了！——他下面冒出一堆沙（亮相）；他栽進去，沙子噴起來、沙堆鼓起來，頂上露出他的護目鏡；
  // 沙堆底下長出兩隻腳，沙山自己跑來跑去；他從沙山頂上衝出來，抖一抖，沙子飛滿天，自己停在半空比讚
  'land:沙': (() => {
    const b = new Bag()
    hang(b)
    b.m(mv(0.1, 'sand', 'pop', { dur: 0.3 }))
    b.f({ at: 0.15, kind: 'puff', x: X, y: 80, n: 5, dur: 0.4 })
    b.s(0.1, 'plop')
    // 栽進去：沙子噴起來，沙堆鼓起來（他畫在沙堆後面）
    const FALL = 0.8
    b.m(dm(FALL, 0.3, X, 74, { ease: 'in' }))
    const IN = r2(FALL + 0.26)
    b.f({ at: IN, kind: 'puff', x: X, y: 46, n: 8, dur: 0.6, scale: 1.4 })
    b.m(mv(IN, 'sand', 'scaleTo', { amount: 1.25, dur: 0.3, ease: 'back' }), mv(IN, 'sand', 'squash', { amount: 0.2, dur: 0.25 }))
    b.c({ at: IN, dur: 0.3, do: 'shake', amount: 0.6 })
    b.s(IN, 'poof')
    // 沙堆底下長出兩隻腳（沙堆抬高，露出他的腳）
    const LEGS = r2(IN + 0.35)
    /** 鼓起來的沙堆底抬到 66，露出他的兩條腿 */
    const SY = r1(66 - 0.461 * SDS * 1.25)
    b.m(ds(LEGS, 'walk'), dm(LEGS, 0.15, X, G))
    b.m(mv(LEGS, 'sand', 'moveTo', { to: { x: X, y: SY }, dur: 0.15, ease: 'out' }))
    b.m(mv(r2(LEGS + 0.15), 'sand', 'hop', { amount: 3, dur: 0.22 }), mv(r2(LEGS + 0.15), 'fd', 'hop', { amount: 3, dur: 0.22 }))
    b.f({ at: r2(LEGS + 0.15), kind: 'pop', actor: 'sand', emoji: '❗', dur: 0.4 })
    b.s(r2(LEGS + 0.15), 'boing')
    // 沙山跑起來：往左、往右、再回來（他和沙堆一起一步一跳）
    const RUN = [
      { at: r2(LEGS + 0.45), x: 84, dur: 0.38 },
      { at: r2(LEGS + 0.83), x: 124, dur: 0.5, flip: true },
      { at: r2(LEGS + 1.33), x: X, dur: 0.3, flip: true },
    ]
    for (const r of RUN) {
      if (r.flip) b.m(dflip(r.at), mv(r.at, 'sand', 'flip'))
      b.m(dm(r.at, r.dur, r.x, G, { ease: 'linear' }), mv(r.at, 'sand', 'moveTo', { to: { x: r.x, y: SY }, dur: r.dur, ease: 'linear' }))
      for (let t = r.at; t < r.at + r.dur - 0.05; t = r2(t + 0.12)) {
        b.m(mv(t, 'fd', 'hop', { amount: 1.8, dur: 0.11 }), mv(t, 'sand', 'hop', { amount: 1.8, dur: 0.11 }))
        b.s(t, 'tap')
      }
    }
    b.m(mv(r2(LEGS + 0.6), 'cloud', 'hop', { amount: 3, dur: 0.3 }))
    b.f({ at: r2(LEGS + 0.65), kind: 'pop', actor: 'cloud', emoji: '😆', dur: 1.0, dx: 18, dy: 10 })
    for (let t = r2(LEGS + 0.9); t < LEGS + 1.6; t = r2(t + 0.12)) b.m(mv(t, 'cloud', 'shake', { amount: 0.6, dur: 0.11 }))
    // 從沙山頂上衝出來
    const OUT = r2(LEGS + 1.8)
    b.m(ds(OUT, 'climb'), dm(OUT, 0.38, X, 34, { ease: 'out' }))
    b.m(mv(OUT, 'sand', 'moveTo', { to: { x: X, y: SDY }, dur: 0.15, ease: 'in' }), mv(OUT, 'sand', 'scaleTo', { amount: 0.8, dur: 0.3 }), mv(OUT, 'sand', 'squash', { amount: 0.2, dur: 0.25 }))
    b.f({ at: OUT, kind: 'puff', x: X, y: 44, n: 8, dur: 0.55, scale: 1.3 })
    b.s(OUT, 'whoosh')
    // 抖一抖：沙子飛滿天
    const SHAKE = r2(OUT + 0.45)
    b.m(ds(SHAKE, 'surprised'))
    for (let t = SHAKE, i = 0; t < SHAKE + 0.45; t = r2(t + 0.08), i++) b.m(mv(t, 'fd', 'tilt', { amount: i % 2 ? -12 : 12, dur: 0.07 }))
    b.f({ at: r2(SHAKE + 0.05), kind: 'puff', actor: 'fd', n: 8, dur: 0.5, scale: 1.2, dy: 14 })
    b.s(SHAKE, 'slide')
    const SHOW = showOff(b, r2(SHAKE + 0.55))
    b.say(0.35, '是沙！沙山跑起來了！')
    return scene({ duration: r2(SHOW + 1.0), bg: BG, actors: atW2(), ...b.out(), camera: [start(FN), ...b.out().camera] })
  })(),
}

export default scenes
