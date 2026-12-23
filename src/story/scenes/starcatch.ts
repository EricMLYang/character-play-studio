import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import { pressStack } from '../../anim/helpers'
import type { Scenes } from './index'

// 飛龍和星星：飛龍（hero:flydragon）的第二本故事（第一本是「飛龍飛太快」，那本的撞樹、雲接住、掉進河田沙這裡都不再用）。
// 晚上，楊捷睿家的院子：左邊一間小房子、右邊一棵細細高高的樹、一顆小石頭；天上一顆小星星（props-39 star-snack）一閃一閃，右上角月公公（props-31）在睡覺。
//
// 晚上，楊捷睿想要天上的星星：他指著星星、眼睛變成星星（drool），走過去踮腳伸手（lift 拉長）、跳、跳更高——差好遠，氣得跺腳。
// 飛龍來了！楊捷睿坐上去！：天上一個小黃點（飛龍縮成 0.25 倍）俯衝下來，翅膀往前撐開煞車（brake），從楊捷睿頭上擦過去（他蹲下抱頭），
//   肚子貼地（ride）滑過院子才停；他轉頭對楊捷睿眨眼，楊捷睿跳起來、從他頭上跳過去，坐上他的背。
// 他們飛上天，好高好高！：飛龍蹲一下、咻地飛起來（鏡頭跟著往上），房子、樹、石頭往下掉出畫面，一大片雲從上面穿過他們、鋪在他們下面，
//   月公公和星星迎面下來、越來越大，旁邊多了一朵笑咪咪的白雲（W1：楊捷睿指著星星）。
// 把＿拉下來（有目標；三個都已經在天上，唸到誰，那一個先跳一下、鏡頭推過去）：
//   星（對的）：小星星一閃，飛龍飛上去，楊捷睿雙手圍住小小一顆星星，用力一拉——好輕，一下就到手裡（拉太輕鬆，他往後一仰），
//     抱在懷裡（laugh 的兩手抱在肚子前面）飛回原處，星星蹭他、冒愛心，開心地跳（E1：他抱著星星）。
//   月（幫倒忙）：飛龍飛到月公公旁邊，楊捷睿抱住月公公拉，拉一下不動、拉兩下拉過來又彈回去，月公公醒來嚇一跳；第三下真的拉下來了——
//     月公公一翻身整顆壓在他們身上，他雙手頂著，飛龍被壓扁（flat），拍翅膀也沒用，一截一截沉到雲上（他嚇到、哭出來）；月公公頭暈暈地滾下來飄回去睡，他們彈回原形再飛上來（W1）。
//   雲（幫倒忙）：飛龍轉身飛到白雲旁邊，楊捷睿抱住白雲往後拉，雲被拉得好長好長（雲冒汗），一滑手，雲啪地彈回去；
//     雲大哭（cloud-cry），飄到楊捷睿頭上下大雨，他也哭；雲哭完飄回去，他甩甩水，飛回原處（W1）。
// 回家了！飛龍慢不下來，星星飛走了！：往下飛，雲和月公公往上退，房子從下面升回來；飛龍肚子著地滑過院子，一路慢不下來，
//   鼻子撞到石頭才一下子停住（石頭飛出去），星星從楊捷睿懷裡飛出去，在半空轉（W2：楊捷睿指著星星）。
// 星星飛到＿上了（都可以，三個結局各一張貼紙）：
//   頭：星星咚地落在飛龍的頭上；楊捷睿跳下來，飛龍站起來找星星——左看右看、越轉越快，星星一直跟著他的頭；轉到頭暈坐下，頭上的星星還在，楊捷睿笑翻。
//   糖：院子裡冒出一支大棒棒糖，星星落在糖上；楊捷睿跳下來，飛龍流口水走過去一口連糖帶星星吃掉；肚子裡的星星一閃一閃，每閃一下打一個嗝、嘴裡冒小星星，最後得意地亮相。
//   蛋：院子裡冒出一顆大蛋，星星落在蛋上、鑽進去；蛋發亮、搖一搖、啪地裂開，蛋殼的上半飛走，一顆一顆小星星跳出來，跳到楊捷睿頭上、飛龍頭上、地上、蛋殼邊，大家一起跳。
// 聲音：閃 clink、跳 boing、跺腳 tap、咻 whoosh、煞車 slide、著地 plop、撞石頭 bonk、拉 slide、哭 hic、雨 splash、吞 gulp、嗝 hic、蛋裂 crack、小星星 blip、歡呼 cheer。
//
// 站位（接戲靠這幾個數字）：飛龍 size S 44、楊捷睿 size YS 38。楊捷睿騎在飛龍背上：只畫上半身（half top，切在 CUT），
//   排在飛龍前面一層（畫在飛龍後面），腰藏在飛龍的背後面；位置一律用 seat() 從飛龍的位置算（朝右在左邊 RDX、朝左在右邊），兩個一起動（Pair）。
// W1（等「把＿拉下來」）：天上，飛龍在 PW1 朝右擺 ride、楊捷睿 point；星星 STAR_SKY、月公公 MOON_SKY、白雲 CLOUD_SKY，下面一排雲 BANKS。鏡頭 FS。
// E1（星的結尾＝home 的開頭）：同 W1 的位置，楊捷睿 laugh、星星抱在懷裡（chestOf()）。
// W2（等「星星飛到＿上了」）：院子，飛龍在 PW2 朝右擺 ride、楊捷睿 point；星星在 STAR_W2 的半空；石頭飛走了。鏡頭 GF。
// 鏡頭：整本都自己寫 zoom。地上用 GF（房子、星星、楊捷睿都在，看得到地板），天上用 FS（地平線的山被下面那排雲蓋住，看不到地板）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: string }>['sfx']

/** 深藍的夜空：黃色的飛龍、紅外套的楊捷睿、淡黃的月公公都跳得出來。背景的月亮不畫（每一段都有 prop:moon-* 的角色） */
const BG = { top: '#0A1240', bottom: '#2D3C8A', floor: '#1E3D45', scenery: 'night' as const }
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

/** 站在 y、大小 size 的角色，圖上 v 那一點在舞台上的高度 */
const imgY = (y: number, size: number, v: number) => r1(y + 0.42 * size + (v - 0.92) * size)

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at: r2(at), dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 地上：房子、天上的星星、院子（x 24～148、y 12～82） */
const GF: Frame = { z: 1.3, c: { x: 86, y: 47 } }
/** 天上：月公公、白雲、星星、下面那排雲（x 23～141、y 3～69；地平線的山被雲蓋住） */
const FS: Frame = { z: 1.35, c: { x: 82, y: 36 } }

// —— 飛龍：朝左（看右邊才 flip）
const S = 44
const GD = r1(77 - 0.42 * S)
const F = (pose: string) => `hero:flydragon/${pose}`
const ds = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'fd', 'swap', { emoji: F(pose), ...more })

// —— 楊捷睿：朝左（看右邊才 flip）
const YS = 38
const GY = r1(77 - 0.42 * YS)
const Y = (pose: string) => `hero:yang/${pose}`
const ys = (at: number, pose: string, more: Partial<Move> = {}): Move => mv(at, 'yang', 'swap', { emoji: Y(pose), ...more })
/** 騎在背上只畫到腰下面一點（切口藏在飛龍的背後面） */
const CUT = 0.78
/** ride 的背在圖的 u 0.6、v 0.62：楊捷睿（腰在 v 0.72）坐在那裡 */
const RDX = 5.2
const RDY = -2.1
const seat = (p: Vec, right: boolean): Vec => ({ x: r1(p.x + (right ? -RDX : RDX)), y: r1(p.y + RDY) })
/** 騎著時用的姿勢（只畫上半身） */
const rideAs = (at: number, pose: string): Move => ys(at, pose, { half: 'top', cut: CUT })
/** ride 的背離地多高（壓扁時背上的人跟著沉） */
const BACK_H = 15

/** 抱在懷裡的星星（laugh 的兩手抱在肚子前面，v 0.65）：回傳星星 actor 的位置 */
const chestOf = (p: Vec, right: boolean): Vec => { const s = seat(p, right); return { x: r1(s.x + (right ? 1 : -1)), y: starY(r1(s.y + 4.5), STAR_SMALL) } }

/** 飛龍載著楊捷睿：兩個一起動（還抱著星星時星星也一起） */
class Pair {
  b: Bag
  p: Vec
  right: boolean
  held: boolean
  constructor(b: Bag, p: Vec, right: boolean, held = false) { this.b = b; this.p = p; this.right = right; this.held = held }
  to(at: number, dur: number, p: Vec, more: Partial<Move> = {}) {
    this.b.m(to(at, 'fd', dur, p, more), to(at, 'yang', dur, seat(p, this.right), more))
    if (this.held) this.b.m(to(at, 'star', dur, chestOf(p, this.right), more))
    this.p = p
    return this
  }
  private ids() { return ['fd', 'yang', ...(this.held ? ['star'] : [])] }
  hop(at: number, amount: number, dur: number) { this.b.m(...this.ids().map((id) => mv(at, id, 'hop', { amount, dur }))); return this }
  shake(at: number, amount: number, dur: number) { this.b.m(...this.ids().map((id) => mv(at, id, 'shake', { amount, dur }))); return this }
  /** 飛龍壓扁：背上的人（與星星）跟著沉 */
  squash(at: number, dur: number, amount: number) {
    this.b.m(mv(at, 'fd', 'squash', { amount, dur }), ...pressStack(r2(at), dur, amount, BACK_H, this.ids().slice(1)))
    return this
  }
  /** 一起轉身：楊捷睿滑到背的另一邊 */
  flip(at: number, dur = 0.15) {
    this.right = !this.right
    this.b.m(mv(at, 'fd', 'flip'), mv(at, 'yang', 'flip'), to(at, 'yang', dur, seat(this.p, this.right)))
    if (this.held) this.b.m(to(at, 'star', dur, chestOf(this.p, this.right)))
    return this
  }
  /** 在天上拍翅膀：一上一下（兩個一起，騎的人不會飄開） */
  flap(t0: number, t1: number, amount = 1.3, period = 0.5) {
    for (let t = t0; t < t1 - 0.1; t = r2(t + period)) this.hop(t, amount, r2(Math.min(period - 0.04, t1 - t)))
    return this
  }
}

// 小東西一律宣告成 size 34（引擎不會自動放大：自動放大的倍率每一段不一樣，換頁時大小會跳），每一段的第 0 秒再 scaleTo 縮成要的大小（base()）。
const BIG = 34
// —— 星星（props-39 star-snack，內容在 v 0.113～0.961）：畫出來 13；k 是再縮放的倍率（以腳底為準）
const ST_B = r2(13 / BIG)
/** 星星的中心在 c、縮放 k 倍時，actor 的 y */
const starY = (cy: number, k = 1) => r1(cy - 0.42 * BIG + (0.92 - 0.537) * 13 * k)
/** 地上看：小小的、高高的 */
const STAR_K0 = 0.75
/** 拉下來以後（抱在懷裡）的星星：再縮成 0.6 倍，明顯比楊捷睿的頭小 */
const STAR_SMALL = 0.6
const STAR_GROUND: Vec = { x: 82, y: 21 }
const STAR_SKY: Vec = { x: 88, y: 11 }

// —— 月公公（props-31，內容在 v 0.146～0.961）：size 42、float、以中心轉；地上看是 MOON_K0 倍、在右上角
const MS = 42
const MOON_K0 = 0.4
const moonY = (cy: number, k = 1) => r1(cy + (0.92 - 0.553) * MS * k - 0.42 * MS)
const MOON_GROUND: Vec = { x: 124, y: 23 }
const MOON_SKY: Vec = { x: 121, y: 27 }

// —— 白雲（props-15 cloud-happy，內容在 v 0.312～0.959）：size 34、float；哭的時候換 cloud-cry（往下移 0.225 × size 雲身才在原地）
const CS = 34
const cloudY = (cy: number) => r1(cy - 0.42 * CS + (0.92 - 0.635) * CS)
const CLOUD_SKY: Vec = { x: 40, y: 31 }
const CRY_DY = r1(0.225 * CS)

// —— 下面那排雲（props-39 cloud-snack，沒有臉）：飛上天時從上面穿過他們、鋪在下面，蓋住地平線的山
const BANK_S = 60
const BANKS: Vec[] = [{ x: 24, y: 64 }, { x: 62, y: 66 }, { x: 100, y: 63 }, { x: 138, y: 65 }]
const BANK_TINT = 'brightness(.82) saturate(.7)'

// —— 院子：房子、細高的樹、石頭（飛上天時往下掉出畫面 UPOFF）
const HOUSE: Vec = { x: 32, y: r1(77 - 0.42 * 56) }
const TREE: Vec = { x: 141, y: r1(77 - 0.42 * 70) }
const ROCK: Vec = { x: 130, y: r1(77 - 0.42 * BIG) }
const ROCK_B = 0.5
/** 天上的小星星、蛋裡的小星星：畫出來 8 */
const SMALL_B = r2(8 / BIG)
/** 小星星的中心在 cy 時 actor 的 y */
const smallY = (cy: number) => r1(cy - 0.42 * BIG + (0.92 - 0.537) * 8)
/** 吃下去的星星在肚子裡發光：畫出來 12 */
const GLOW_D = 12
const GLOW_B = r2(GLOW_D / BIG)
/** 肚子裡的星星（star-snack）的中心在 cy 時 actor 的 y */
const glowY = (cy: number) => r1(cy - 0.42 * BIG + (0.92 - 0.537) * GLOW_D)
const UPOFF = 85
const GROUND_IDS: [string, Vec][] = [['house', HOUSE], ['tree', TREE], ['rock', ROCK]]

// —— 站位
/** W1：天上，飛龍朝右 */
const PW1: Vec = { x: 80, y: 41 }
/** W2：院子，飛龍朝右，鼻子剛撞到石頭 */
const PW2: Vec = { x: 103, y: GD }
/** W2 的星星：在他們右上方的半空 */
const STAR_W2: Vec = { x: 107, y: 26 }
/** 第二題的東西冒出來的地方（房子與飛龍中間） */
const SPOT = 68

// —— 第二題的道具
/** 星星飛進去以後蛋變成金色；裂開的兩半要同一個顏色 */
const EGG_GLOW = 'brightness(1.35) saturate(1.3)'
/** 大蛋（props egg，內容在 v 0.041～0.961）；裂開時切成上下兩半（切口播放器會畫成鋸齒），裂縫在 v 0.42 */
const EGG_S = 40
const EGG_CUT = 0.42
/** 大棒棒糖 🍭：跟飛龍一樣高；翻面後糖的圓盤在 u 0.61、v 0.37 */
const CANDY_S = 44
const BABIES = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7']
/** 大蛋放在這裡（比 SPOT 右一點，不要疊到房子） */
const EGG_X = 73

type Over = Partial<Record<string, Partial<Actor>>>
/** 全部的角色（陣列順序＝繪製順序）：楊捷睿排在飛龍前面（畫在後面，騎著時腰藏在飛龍背後）；星星畫在最前面（抱在懷裡） */
const CAST = (o: Over = {}): Actor[] => {
  const a: Actor[] = [
    { id: 'tree', emoji: 'prop:tall-tree', x: TREE.x, y: TREE.y, size: 70 },
    { id: 'house', emoji: 'prop:house', x: HOUSE.x, y: HOUSE.y, size: 56 },
    { id: 'moon', emoji: 'prop:moon-sleep', x: MOON_GROUND.x, y: moonY(MOON_GROUND.y, MOON_K0), size: MS, float: true, pivot: 'center' },
    { id: 'cloud', emoji: 'prop:cloud-happy', x: CLOUD_SKY.x, y: cloudY(CLOUD_SKY.y), size: CS, float: true, hidden: true },
    { id: 's1', emoji: 'prop:star-snack', x: 60, y: smallY(8), size: BIG, float: true, hidden: true, pivot: 'center' },
    { id: 's2', emoji: 'prop:star-snack', x: 104, y: smallY(6), size: BIG, float: true, hidden: true, pivot: 'center' },
    ...BANKS.map((p, i): Actor => ({ id: `bank${i}`, emoji: 'prop:cloud-snack', x: p.x, y: p.y, size: BANK_S, float: true, hidden: true, tint: BANK_TINT, flip: i % 2 === 1 })),
    { id: 'rock', emoji: 'prop:rock', x: ROCK.x, y: ROCK.y, size: BIG, pivot: 'center' },
    { id: 'candy', emoji: '🍭', x: SPOT, y: r1(77 - 0.42 * CANDY_S), size: CANDY_S, flip: true, hidden: true },
    { id: 'egg', emoji: 'prop:egg', x: EGG_X, y: r1(77 - 0.42 * EGG_S), size: EGG_S, hidden: true },
    { id: 'eggbot', emoji: 'prop:egg', x: EGG_X, y: r1(77 - 0.42 * EGG_S), size: EGG_S, hidden: true, tint: EGG_GLOW, half: 'bottom', cut: EGG_CUT },
    { id: 'eggtop', emoji: 'prop:egg', x: EGG_X, y: r1(77 - 0.42 * EGG_S), size: EGG_S, hidden: true, tint: EGG_GLOW, half: 'top', cut: EGG_CUT, pivot: 'center' },
    { id: 'yang', emoji: Y('idle'), x: 104, y: GY, size: YS },
    { id: 'fd', emoji: F('fly'), x: 134, y: 24, size: S, hidden: true },
    /** 咬下去那一刻的棒棒糖：畫在飛龍前面（塞在嘴裡看得到） */
    { id: 'candyF', emoji: '🍭', x: SPOT, y: r1(77 - 0.42 * CANDY_S), size: CANDY_S, flip: true, hidden: true },
    { id: 'glow', emoji: 'prop:star-snack', x: 80, y: 50, size: BIG, float: true, hidden: true, pivot: 'center' },
    { id: 'star', emoji: 'prop:star-snack', x: STAR_GROUND.x, y: starY(STAR_GROUND.y, STAR_K0), size: BIG, float: true, pivot: 'center' },
    ...BABIES.map((id): Actor => ({ id, emoji: 'prop:star-snack', x: SPOT, y: smallY(60), size: BIG, float: true, hidden: true, pivot: 'center' })),
  ]
  return a.map((x) => ({ ...x, ...o[x.id] }))
}
/** 天上的布景都在定位（W1 之後的每一段） */
const SKY: Over = {
  moon: { y: moonY(MOON_SKY.y), x: MOON_SKY.x },
  cloud: { hidden: false },
  s1: { hidden: false },
  s2: { hidden: false },
  ...Object.fromEntries(BANKS.map((_, i) => [`bank${i}`, { hidden: false }])),
  ...Object.fromEntries(GROUND_IDS.map(([id, p]) => [id, { y: r1(p.y + UPOFF) }])),
}
/** 騎在背上的兩個人 */
const riding = (p: Vec, right: boolean, pose: string, yangMore: Partial<Actor> = {}): Over => ({
  fd: { emoji: F('ride'), x: p.x, y: p.y, hidden: false, flip: right },
  yang: { emoji: Y(pose), ...seat(p, right), flip: right, half: 'top', cut: CUT, ...yangMore },
})
const atW1 = (o: Over = {}) => CAST({ ...SKY, ...riding(PW1, true, 'point', { float: true }), star: { x: STAR_SKY.x, y: starY(STAR_SKY.y) }, ...o })
const atE1 = () => CAST({ ...SKY, ...riding(PW1, true, 'laugh', { float: true }), star: { ...chestOf(PW1, true) } })
const atW2 = () => CAST({ ...riding(PW2, true, 'point'), rock: { hidden: true }, star: { x: STAR_W2.x, y: starY(STAR_W2.y) } })

/** 立刻縮成 k 倍（出場的同一刻也要再寫一次：重新出場的角色大小從頭算） */
const sized = (at: number, id: string, k: number): Move => mv(at, id, 'scaleTo', { amount: k, dur: 0 })
/** 每一段的第 0 秒：小東西縮成要的大小；ground 是在地上看（月公公、星星都小） */
const base = (b: Bag, ground = { moon: false, star: false }) => b.m(
  sized(0, 'star', r2(ST_B * (ground.star ? STAR_K0 : 1))), sized(0, 'rock', ROCK_B), sized(0, 's1', SMALL_B), sized(0, 's2', SMALL_B),
  ...(ground.moon ? [sized(0, 'moon', MOON_K0)] : []),
)
const groundScale = (b: Bag) => base(b, { moon: true, star: true })
/** 一閃：星星放大一下、冒星光 */
const twinkle = (b: Bag, at: number, id = 'star', big = 1.4) => {
  b.m(mv(at, id, 'scaleTo', { amount: big, dur: 0.15, ease: 'out' }), mv(r2(at + 0.15), id, 'scaleTo', { amount: r2(1 / big), dur: 0.25 }))
  b.f({ at, kind: 'burst', actor: id, emoji: '✨', n: 5, dur: 0.5, scale: 0.7, dy: 6 })
  b.s(at, 'clink')
}
/** 月公公睡覺：一直冒 zzz、慢慢晃 */
const moonSleeps = (b: Bag, t0: number, t1: number) => {
  for (let t = t0, i = 0; t < t1 - 0.3; t = r2(t + 1.2), i++) {
    b.f({ at: t, kind: 'zzz', actor: 'moon', dur: Math.min(1.2, r2(t1 - t)), dx: 8, dy: 4 })
    b.m(mv(t, 'moon', 'tilt', { amount: i % 2 ? -5 : 5, dur: 1.1 }))
  }
}
/** 白雲笑咪咪地一上一下 */
const cloudBobs = (b: Bag, t0: number, t1: number) => {
  for (let t = t0; t < t1 - 0.3; t = r2(t + 0.9)) b.m(mv(t, 'cloud', 'hop', { amount: 1.2, dur: 0.85 }))
}

const scenes: Scenes = {
  // 晚上，楊捷睿想要天上的星星。——他指著天上那顆星星，眼睛變成星星；走過去踮腳伸手，跳、跳更高，差好遠，氣得跺腳
  night: (() => {
    const b = new Bag()
    groundScale(b)
    twinkle(b, 0.1)
    b.m(ys(0.35, 'point'), mv(0.35, 'yang', 'tilt', { amount: -6, dur: 0.35 }))
    b.m(ys(0.95, 'drool'), mv(0.95, 'yang', 'hop', { amount: 2.5, dur: 0.25 }))
    b.f({ at: 1.0, kind: 'burst', actor: 'yang', emoji: '✨', n: 4, dur: 0.5, scale: 0.7, dy: 10 })
    twinkle(b, 1.35)
    // 走到星星下面，踮腳伸手（拉長）
    b.m(ys(1.55, 'walk'), to(1.55, 'yang', 0.35, { x: 92, y: GY }))
    b.m(ys(1.95, 'lift'), mv(1.95, 'yang', 'stretchTo', { amount: 0.86, dur: 0.2, ease: 'out' }))
    for (let t = 2.0; t < 2.35; t = r2(t + 0.08)) b.m(mv(t, 'yang', 'shake', { amount: 0.6, dur: 0.07 }))
    b.f({ at: 2.0, kind: 'sweat', actor: 'yang', dur: 0.4 })
    // 跳、跳更高
    b.m(mv(2.35, 'yang', 'stretchTo', { amount: r2(1 / 0.86), dur: 0.08 }), ys(2.4, 'jump'), mv(2.4, 'yang', 'hop', { amount: 9, dur: 0.4 }))
    b.s(2.4, 'boing')
    b.m(mv(2.85, 'yang', 'squash', { amount: -0.12, dur: 0.1 }), mv(2.9, 'yang', 'hop', { amount: 14, dur: 0.5 }))
    b.s(2.9, 'boing')
    b.m(mv(2.9, 'star', 'tilt', { amount: 20, dur: 0.5, pivot: 'center' }))
    // 差好遠：氣得跺腳 → 垮下來嘆一口氣 → 又抬頭指著星星
    b.m(ys(3.4, 'stomp'), mv(3.4, 'yang', 'squash', { amount: 0.15, dur: 0.15 }), mv(3.4, 'yang', 'tilt', { amount: -8, dur: 0.3 }))
    b.f({ at: 3.4, kind: 'puff', actor: 'yang', n: 3, dur: 0.35 })
    b.s(3.4, 'tap')
    b.m(ys(3.7, 'tired'), mv(3.7, 'yang', 'squash', { amount: 0.18, dur: 0.3 }))
    b.f({ at: 3.75, kind: 'puff', x: 86, y: 52, n: 2, dur: 0.4, scale: 0.7 })
    b.s(3.7, 'deflate')
    b.m(ys(4.0, 'point'), mv(4.0, 'yang', 'hop', { amount: 2.5, dur: 0.22 }), mv(4.0, 'yang', 'tilt', { amount: -6, dur: 0.3 }))
    moonSleeps(b, 0.3, 4.3)
    b.say(0.3, '晚上，楊捷睿想要天上的星星。')
    return scene({ duration: 4.3, bg: BG, actors: CAST(), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),

  // 飛龍來了！楊捷睿坐上去！——天上一個小黃點俯衝下來，翅膀往前撐開煞車，從楊捷睿頭上擦過去，肚子貼地滑過院子；
  // 他轉頭眨眼，楊捷睿跳起來、從他頭上跳過去，坐上他的背
  ride: (() => {
    const b = new Bag()
    groundScale(b)
    // 遠遠的天上一個小黃點
    const FAR: Vec = { x: 134, y: 24 }
    b.m(mv(0.05, 'fd', 'pop', { dur: 0.15 }), sized(0.05, 'fd', 0.25))
    b.f({ at: 0.08, kind: 'burst', x: FAR.x - 4, y: FAR.y + 8, emoji: '✨', n: 4, dur: 0.4, scale: 0.6 })
    b.s(0.05, 'clink')
    b.m(mv(0.1, 'fd', 'shake', { amount: 0.5, dur: 0.35 }))
    b.m(mv(0.25, 'yang', 'flip'), ys(0.25, 'surprised'), mv(0.25, 'yang', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: 0.28, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    // 俯衝、煞車，從他頭上擦過去
    b.m(mv(0.5, 'fd', 'scaleTo', { amount: 4, dur: 0.35, ease: 'in' }), to(0.5, 'fd', 0.35, { x: 114, y: 46 }, { ease: 'in' }))
    b.s(0.5, 'whoosh')
    b.m(ds(0.85, 'brake'), to(0.85, 'fd', 0.3, { x: 90, y: 50 }, { ease: 'linear' }))
    for (let t = 0.85; t < 1.15; t = r2(t + 0.08)) b.m(mv(t, 'fd', 'shake', { amount: 1, dur: 0.07 }))
    b.f({ at: 0.85, kind: 'sweat', actor: 'fd', dur: 0.4 })
    b.s(0.85, 'slide')
    b.m(ys(0.8, 'duck'), mv(0.8, 'yang', 'squash', { amount: 0.1, dur: 0.2 }))
    // 肚子貼地，滑過院子
    const TOUCH = 1.27
    b.m(ds(1.15, 'ride'), to(1.15, 'fd', 0.12, { x: 84, y: GD }, { ease: 'in' }))
    b.m(mv(TOUCH, 'fd', 'squash', { amount: 0.3, dur: 0.22 }))
    b.f({ at: TOUCH, kind: 'puff', x: 84, y: 76, n: 7, dur: 0.5, scale: 1.4 })
    b.c({ at: TOUCH, dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(TOUCH, 'plop')
    const STOP = 66
    b.m(to(1.32, 'fd', 0.65, { x: STOP, y: GD }, { ease: 'out', arc: 1 }))
    for (const [i, t] of [1.35, 1.5, 1.65, 1.8].entries()) b.f({ at: t, kind: 'puff', x: r1(84 - (t - 1.32) * 26 + 18), y: 76, n: 3, dur: 0.4, scale: 1.2 - 0.15 * i })
    b.s(1.32, 'slide')
    b.m(mv(1.97, 'fd', 'hop', { amount: 1.5, dur: 0.2 }))
    b.f({ at: 1.97, kind: 'sweat', actor: 'fd', dur: 0.4 })
    b.m(ys(1.3, 'surprised'), mv(1.35, 'yang', 'flip'), mv(1.35, 'yang', 'hop', { amount: 1.5, dur: 0.2 }))
    // 嚇一跳倒退一步，再探頭看
    b.m(ys(1.6, 'scared'), to(1.6, 'yang', 0.2, { x: 97, y: GY }, { arc: 2 }))
    b.m(ys(1.95, 'peek'), to(1.95, 'yang', 0.2, { x: 94, y: GY }, { arc: 1 }))
    // 轉頭對他眨眼；他跳起來、從飛龍頭上跳過去，坐上背
    b.m(mv(2.15, 'fd', 'flip'), mv(2.15, 'fd', 'hop', { amount: 2, dur: 0.22 }))
    b.s(2.15, 'blip')
    b.m(ys(2.35, 'happy'), mv(2.35, 'yang', 'hop', { amount: 3, dur: 0.25 }))
    b.s(2.35, 'boing')
    const ON = seat({ x: STOP, y: GD }, true)
    const JUMP = 2.75
    b.m(ys(JUMP, 'jump'), mv(JUMP, 'yang', 'flip'), to(JUMP, 'yang', 0.45, ON, { arc: 14 }))
    b.s(JUMP, 'whoosh')
    const LAND = r2(JUMP + 0.45)
    b.m(rideAs(LAND, 'happy'), mv(LAND, 'fd', 'squash', { amount: 0.15, dur: 0.2 }), ...pressStack(LAND, 0.2, 0.15, BACK_H, ['yang']))
    b.f({ at: LAND, kind: 'burst', actor: 'yang', emoji: '✨', n: 6, dur: 0.55, scale: 0.9, dy: 6 })
    b.s(LAND, 'boing')
    new Pair(b, { x: STOP, y: GD }, true).hop(3.55, 2.5, 0.3)
    b.m(rideAs(3.6, 'point'), mv(3.6, 'yang', 'tilt', { amount: -6, dur: 0.35 }))
    moonSleeps(b, 0.3, 4.0)
    b.say(0.35, '飛龍來了！楊捷睿坐上去！')
    return scene({ duration: 4.0, bg: BG, actors: CAST({ yang: { emoji: Y('point'), x: 92 } }), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),

  // 他們飛上天，好高好高！——飛龍蹲一下、咻地飛起來，房子、樹、石頭往下掉出畫面；一排雲從上面穿過他們、鋪在下面；
  // 月公公、星星迎面下來越來越大，白雲飄過來（W1：楊捷睿指著星星）
  up: (() => {
    const b = new Bag()
    groundScale(b)
    const P0 = { x: 66, y: GD }
    const pr = new Pair(b, P0, true)
    pr.squash(0.1, 0.22, 0.2)
    pr.to(0.3, 0.6, { x: 80, y: 40 }, { ease: 'out' })
    b.f({ at: 0.32, kind: 'puff', x: 66, y: 76, n: 7, dur: 0.5, scale: 1.4 })
    b.s(0.3, 'whoosh')
    b.c(frame(0.35, 0.7, FS))
    // 地上的東西往下掉出畫面（他們在往上飛）
    for (const [id, p] of GROUND_IDS) b.m(to(0.45, id, 1.3, { x: p.x, y: p.y + UPOFF }, { ease: 'in' }))
    // 一排雲從上面穿過他們，鋪在下面
    BANKS.forEach((p, i) => b.m(mv(r2(0.9 + 0.12 * i), `bank${i}`, 'enter', { from: { x: p.x, y: -45 }, dur: 1.0, ease: 'out' })))
    b.s(1.0, 'whoosh')
    // 月公公、星星迎面下來、越來越大；白雲、小星星飄進來
    b.m(to(1.2, 'moon', 1.2, { x: MOON_SKY.x, y: moonY(MOON_SKY.y) }, { ease: 'out' }), mv(1.2, 'moon', 'scaleTo', { amount: r2(1 / MOON_K0), dur: 1.2, ease: 'out' }))
    b.m(to(1.2, 'star', 1.2, { x: STAR_SKY.x, y: starY(STAR_SKY.y) }, { ease: 'out' }), mv(1.2, 'star', 'scaleTo', { amount: r2(1 / STAR_K0), dur: 1.2, ease: 'out' }))
    b.m(mv(1.5, 'cloud', 'enter', { from: { x: CLOUD_SKY.x, y: -30 }, dur: 0.9, ease: 'out' }))
    b.m(mv(1.7, 's1', 'enter', { from: { x: 60, y: -15 }, dur: 0.7, ease: 'out' }), sized(1.7, 's1', SMALL_B))
    b.m(mv(1.9, 's2', 'enter', { from: { x: 104, y: -15 }, dur: 0.7, ease: 'out' }), sized(1.9, 's2', SMALL_B))
    pr.flap(0.95, 2.6)
    b.m(rideAs(1.0, 'laugh'))
    twinkle(b, 2.45)
    b.m(rideAs(2.5, 'point'))
    pr.to(2.6, 0.4, PW1)
    b.m(rideAs(3.0, 'happy'), rideAs(3.35, 'point'))
    pr.hop(3.0, 3, 0.3)
    pr.flap(3.35, 3.75)
    moonSleeps(b, 2.4, 3.75)
    cloudBobs(b, 2.4, 3.75)
    b.say(0.5, '他們飛上天，好高好高！')
    return scene({ duration: 3.75, bg: BG, actors: CAST({ ...riding(P0, true, 'point', { float: true }) }), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),

  // 是星！星好小，一拉就下來了！——小星星一閃，飛龍飛上去，楊捷睿雙手舉高圍住星星（好小一顆）；用力一拉——太輕鬆了，
  // 星星一下就到他手裡，他往後一仰；抱在懷裡飛回原處，星星蹭他、冒愛心，開心地跳（E1）
  'grab:星': (() => {
    const b = new Bag()
    base(b)
    const pr = new Pair(b, PW1, true)
    twinkle(b, 0.05, 'star', 1.5)
    b.c({ at: 0.05, dur: 0.35, do: 'punch', amount: 0.06, to: STAR_SKY })
    pr.flap(0.05, 0.5)
    // 飛上去，雙手舉高圍住星星（lift 的手在 v 0.12，頭頂在 v 0.2）；靠近了才看出來：星星好小，比他的頭還小
    const UP = { x: r1(STAR_SKY.x + RDX), y: r1(STAR_SKY.y + 22 - RDY) }
    pr.to(0.5, 0.45, UP)
    b.m(mv(0.5, 'star', 'scaleTo', { amount: STAR_SMALL, dur: 0.4, ease: 'out' }), to(0.5, 'star', 0.4, { x: STAR_SKY.x, y: starY(STAR_SKY.y + 2, STAR_SMALL) }, { ease: 'out' }))
    b.m(rideAs(0.6, 'lift'))
    b.s(0.5, 'whoosh')
    b.f({ at: 0.95, kind: 'burst', actor: 'star', emoji: '✨', n: 4, dur: 0.35, scale: 0.5, dy: 4 })
    b.s(0.95, 'tap')
    // 好小一顆：在他的兩隻大手中間一閃一閃
    b.c(frame(1.0, 0.4, { z: 1.6, c: { x: 88, y: 26 } }))
    twinkle(b, 1.3, 'star', 1.25)
    pr.flap(1.0, 2.0, 1, 0.45)
    // 用力一拉：太輕鬆了，一下就到手裡，他往後一仰
    const PULL = 2.0
    const sUp = seat(UP, true)
    b.m(rideAs(PULL, 'pull'), to(PULL, 'star', 0.15, { x: r1(sUp.x + 8.4), y: starY(r1(sUp.y + 3.8), STAR_SMALL) }, { ease: 'out' }))
    b.m(mv(PULL, 'yang', 'tilt', { amount: -16, dur: 0.45 }))
    b.f({ at: PULL, kind: 'burst', x: STAR_SKY.x, y: STAR_SKY.y, emoji: '✨', n: 6, dur: 0.5, scale: 0.8 })
    b.s(PULL, 'poof')
    pr.hop(r2(PULL + 0.05), -2.5, 0.3)
    b.c(frame(2.1, 0.45, FS))
    // 抱在懷裡飛回原處，星星蹭他
    pr.held = true
    const DOWN = 2.35
    b.m(rideAs(DOWN, 'laugh'))
    pr.to(DOWN, 0.45, PW1)
    b.s(DOWN, 'whoosh')
    b.m(mv(2.6, 'star', 'tilt', { amount: 18, dur: 0.25 }))
    b.f({ at: 2.6, kind: 'burst', actor: 'star', emoji: '💗', n: 4, dur: 0.5, scale: 0.7, dy: 4 })
    b.s(2.6, 'blip')
    // 舉高給飛龍看；飛龍抬頭往後看，開心地跳
    const SHOW = 2.9
    const sW = seat(PW1, true)
    b.m(rideAs(SHOW, 'lift'), to(SHOW, 'star', 0.15, { x: sW.x, y: starY(r1(sW.y - 20.5), STAR_SMALL) }, { ease: 'out' }))
    twinkle(b, r2(SHOW + 0.1), 'star', 1.4)
    b.m(mv(3.15, 'fd', 'tilt', { amount: -14, dur: 0.4 }), mv(3.15, 'fd', 'hop', { amount: 3, dur: 0.3 }))
    b.f({ at: 3.2, kind: 'burst', actor: 'fd', emoji: '💗', n: 4, dur: 0.5, scale: 0.8, dy: -6 })
    b.s(3.15, 'boing')
    // 抱回懷裡，一起歡呼
    const HUG = 3.55
    b.m(rideAs(HUG, 'laugh'), to(HUG, 'star', 0.15, chestOf(PW1, true)))
    pr.hop(r2(HUG + 0.05), 4, 0.35)
    b.f({ at: HUG, kind: 'burst', actor: 'fd', emoji: '✨', n: 8, dur: 0.6, scale: 1.1, dy: -4 })
    b.s(HUG, 'cheer')
    pr.flap(3.95, 4.35, 1.3, 0.4)
    moonSleeps(b, 0.2, 4.35)
    cloudBobs(b, 0.2, 4.35)
    b.say(0.35, '是星！星好小，一拉就下來了！')
    return scene({ duration: 4.35, bg: BG, actors: atW1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是月！月太大了，飛龍飛不起來了！——飛龍飛到月公公旁邊，楊捷睿抱住月公公拉：拉一下不動；拉兩下拉過來一點又彈回去，月公公醒來嚇一跳；
  // 第三下往下拉，月公公真的下來了——一翻身整顆壓在他們身上，楊捷睿雙手頂著，飛龍被壓扁（flat），拍翅膀也沒用，一直往下沉，
  // 三個一起沉到雲下面不見；月公公頭暈暈地自己飄回去睡，他們再飛上來（W1）
  'grab:月': (() => {
    const b = new Bag()
    base(b)
    const pr = new Pair(b, PW1, true)
    // 唸到「月」：月公公動一下，鏡頭推過去
    b.m(mv(0.05, 'moon', 'hop', { amount: 2.5, dur: 0.3 }), mv(0.05, 'moon', 'tilt', { amount: 8, dur: 0.35 }))
    b.f({ at: 0.05, kind: 'zzz', actor: 'moon', dur: 0.8, dx: 8, dy: 4 })
    b.c({ at: 0.05, dur: 0.45, do: 'punch', amount: 0.08, to: MOON_SKY })
    pr.flap(0.05, 0.5)
    // 飛過去，抱住月公公的邊（hug 的右手在胸口右邊 15.2）
    const AT = { x: 97, y: 33.1 }
    pr.to(0.5, 0.4, AT)
    b.m(rideAs(0.55, 'hug'))
    b.s(0.5, 'whoosh')
    b.f({ at: 0.92, kind: 'burst', x: 106, y: 31, emoji: '✨', n: 3, dur: 0.3, scale: 0.5 })
    // 拉一下：不動
    const T1 = 1.0
    pr.to(T1, 0.22, { x: AT.x - 3, y: AT.y }, { ease: 'out' })
    b.m(mv(T1, 'yang', 'tilt', { amount: -10, dur: 0.4 }))
    b.m(to(T1, 'moon', 0.22, { x: MOON_SKY.x - 2, y: moonY(MOON_SKY.y) }, { ease: 'out' }), mv(T1, 'moon', 'stretchTo', { amount: 1.07, dur: 0.22, ease: 'out' }))
    pr.to(r2(T1 + 0.25), 0.15, AT, { ease: 'in' })
    b.m(to(r2(T1 + 0.25), 'moon', 0.15, { x: MOON_SKY.x, y: moonY(MOON_SKY.y) }), mv(r2(T1 + 0.25), 'moon', 'stretchTo', { amount: r2(1 / 1.07), dur: 0.15 }))
    b.f({ at: r2(T1 + 0.05), kind: 'sweat', actor: 'yang', dur: 0.35 })
    b.s(T1, 'slide')
    // 拉兩下：拉過來一點，又彈回去；月公公醒來嚇一跳
    const T2 = 1.45
    const PULLED = { x: AT.x - 7, y: AT.y }
    b.m(rideAs(T2, 'pull'))
    pr.to(T2, 0.25, PULLED, { ease: 'out' })
    b.m(to(T2, 'moon', 0.25, { x: r1(MOON_SKY.x - 13), y: moonY(MOON_SKY.y + 2) }, { ease: 'out' }), mv(T2, 'moon', 'stretchTo', { amount: 1.1, dur: 0.25, ease: 'out' }))
    b.f({ at: r2(T2 + 0.05), kind: 'sweat', actor: 'yang', dur: 0.4 })
    b.s(T2, 'slide')
    const SNAP = 1.75
    b.m(to(SNAP, 'moon', 0.25, { x: MOON_SKY.x, y: moonY(MOON_SKY.y) }, { ease: 'back' }), mv(SNAP, 'moon', 'stretchTo', { amount: r2(1 / 1.1), dur: 0.25, ease: 'back' }))
    b.m(mv(SNAP, 'moon', 'swap', { emoji: 'prop:moon-shock' }))
    b.f({ at: r2(SNAP + 0.05), kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.4, dx: -8 })
    b.s(SNAP, 'boing')
    b.m(rideAs(SNAP, 'hug'))
    pr.to(SNAP, 0.2, AT, { ease: 'back' })
    // 拉三下：往下拉，月公公真的下來了
    const T3 = 2.1
    const LOW = { x: 88, y: 44 }
    b.m(rideAs(T3, 'pull'))
    pr.to(T3, 0.3, LOW, { ease: 'out' })
    b.m(to(T3, 'moon', 0.3, { x: r1(MOON_SKY.x - 9), y: moonY(MOON_SKY.y + 11) }, { ease: 'out' }))
    b.f({ at: T3, kind: 'burst', x: 106, y: 36, emoji: '✨', n: 5, dur: 0.4, scale: 0.7 })
    b.s(T3, 'poof')
    b.m(rideAs(2.4, 'happy'))
    b.c(frame(2.3, 0.45, { z: 1.15, c: { x: 84, y: 41 } }))
    // 一翻身整顆壓在他們身上：他雙手頂著，飛龍被壓扁
    const ROLL = 2.55
    const HIT = 2.85
    const PRESS = { x: 84, y: 58 }
    /** 他雙手頂著的月公公（lift 的手在 v 0.12；背上的人壓扁時多沉 2） */
    const moonOn = (p: Vec) => { const s = seat(p, true); return { x: s.x, y: r1(s.y + 2 - 14.4 + 1.3 - 0.42 * MS) } }
    b.m(to(ROLL, 'moon', r2(HIT - ROLL), moonOn(PRESS), { arc: 10, ease: 'in' }), mv(ROLL, 'moon', 'rotateTo', { amount: -360, dur: r2(HIT - ROLL) }))
    b.m(rideAs(ROLL, 'lift'))
    pr.to(ROLL, r2(HIT - ROLL), { x: PRESS.x, y: PRESS.y - 6 })
    pr.to(HIT, 0.12, PRESS, { ease: 'in' })
    b.m(ds(HIT, 'flat'), mv(HIT, 'fd', 'stretchTo', { amount: 1.2, dur: 0.12 }), to(HIT, 'yang', 0.12, { x: seat(PRESS, true).x, y: r1(seat(PRESS, true).y + 2) }))
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 0.8 })
    b.f({ at: HIT, kind: 'burst', x: 80, y: 46, emoji: '💥', n: 1, dur: 0.3, scale: 1 })
    b.f({ at: r2(HIT + 0.05), kind: 'sweat', actor: 'moon', dur: 0.9 }, { at: r2(HIT + 0.05), kind: 'sweat', actor: 'yang', dur: 0.9 })
    b.s(HIT, 'bonk')
    // 拍翅膀也沒用：一拍一拍換樣子——用力往上一下，又沉一截（他腿軟、哭出來）
    const sinkTo = (at: number, y: number, dur = 0.25) => {
      const p = { x: PRESS.x, y }
      b.m(to(at, 'fd', dur, p, { ease: 'in' }), to(at, 'yang', dur, { x: seat(p, true).x, y: r1(seat(p, true).y + 2) }, { ease: 'in' }), to(at, 'moon', dur, moonOn(p), { ease: 'in' }))
    }
    const UP1 = 3.1
    for (const id of ['fd', 'yang', 'moon']) b.m(mv(UP1, id, 'hop', { amount: 4, dur: 0.2 }))
    b.m(mv(UP1, 'fd', 'stretchTo', { amount: r2(1 / 1.2), dur: 0.1 }), mv(r2(UP1 + 0.2), 'fd', 'stretchTo', { amount: 1.25, dur: 0.1 }))
    b.f({ at: UP1, kind: 'puff', x: PRESS.x + 8, y: 68, n: 4, dur: 0.35 })
    b.s(UP1, 'whoosh')
    sinkTo(3.35, PRESS.y + 3)
    b.m(rideAs(3.35, 'scared'))
    b.s(3.35, 'deflate')
    sinkTo(3.6, PRESS.y + 6)
    b.m(rideAs(3.6, 'cry'), mv(3.6, 'moon', 'squash', { amount: 0.08, dur: 0.2 }))
    b.f({ at: 3.62, kind: 'puff', x: PRESS.x, y: 72, n: 6, dur: 0.45, scale: 1.3 })
    b.s(3.6, 'deflate')
    for (let t = r2(HIT + 0.15); t < 3.8; t = r2(t + 0.09)) b.m(mv(t, 'yang', 'shake', { amount: 0.5, dur: 0.08 }))
    // 月公公頭暈暈地滾下來、自己飄回去睡
    const BACK = 3.85
    b.m(mv(BACK, 'moon', 'swap', { emoji: 'prop:moon-dizzy' }), mv(BACK, 'moon', 'rotateTo', { amount: 360, dur: 0.45 }))
    b.m(to(BACK, 'moon', 0.4, { x: 112, y: moonY(46) }, { arc: 8, ease: 'out' }), to(r2(BACK + 0.45), 'moon', 0.5, { x: MOON_SKY.x, y: moonY(MOON_SKY.y) }, { ease: 'inOut' }))
    b.f({ at: r2(BACK + 0.1), kind: 'dizzy', actor: 'moon', dur: 0.9 })
    b.s(BACK, 'boing')
    b.c(frame(r2(BACK + 0.4), 0.5, FS))
    b.m(mv(r2(BACK + 1.1), 'moon', 'swap', { emoji: 'prop:moon-sleep' }))
    // 他們壓扁在雲上，彈回原形，再飛上來（回到 W1）
    const RET = r2(BACK + 0.15)
    b.m(ds(RET, 'ride'), mv(RET, 'fd', 'stretchTo', { amount: r2(1 / 1.25), dur: 0.15 }), rideAs(RET, 'surprised'))
    b.f({ at: RET, kind: 'sweat', actor: 'fd', dur: 0.6 })
    b.s(RET, 'boing')
    pr.p = { x: PRESS.x, y: PRESS.y + 6 }
    pr.to(r2(RET + 0.35), 0.45, PW1, { ease: 'out' })
    b.m(rideAs(r2(RET + 0.85), 'point'))
    const END = r2(RET + 1.45)
    pr.flap(r2(RET + 0.8), END)
    moonSleeps(b, r2(BACK + 1.1), END)
    cloudBobs(b, 0.2, END)
    b.say(0.35, '是月！月太大了，飛龍飛不起來了！')
    return scene({ duration: END, bg: BG, actors: atW1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是雲！雲哭了，他的頭上都是雨！——飛龍轉身飛到白雲旁邊，楊捷睿抱住白雲往後拉，雲被拉得好長好長（雲冒汗），一滑手雲彈回去；
  // 雲大哭，飄到楊捷睿頭上下大雨，他也哭；雲哭完從上面飄回去，他甩甩水，飛回原處（W1）
  'grab:雲': (() => {
    const b = new Bag()
    base(b)
    const pr = new Pair(b, PW1, true)
    // 唸到「雲」：白雲跳一下，鏡頭推過去
    b.m(mv(0.05, 'cloud', 'hop', { amount: 3, dur: 0.3 }), mv(0.05, 'cloud', 'squash', { amount: 0.12, dur: 0.3 }))
    b.f({ at: 0.08, kind: 'burst', actor: 'cloud', emoji: '✨', n: 5, dur: 0.45, scale: 0.8, dy: 8 })
    b.c({ at: 0.05, dur: 0.45, do: 'punch', amount: 0.08, to: CLOUD_SKY })
    b.s(0.05, 'boing')
    pr.flap(0.05, 0.45)
    // 轉身飛過去，抱住雲（朝左：hug 的左手在胸口左邊 15.2）
    pr.flip(0.45)
    const AT = { x: 64, y: 38.1 }
    pr.to(0.5, 0.4, AT)
    b.m(rideAs(0.55, 'hug'))
    b.s(0.5, 'whoosh')
    // 往後拉：雲被拉得好長好長（pull 的拳頭在胸口左邊 8.4、下面 3.8；雲的右緣跟著拳頭）
    const cloudTo = (at: number, dur: number, fistX: number, w: number, wNow: number, cx: number) => {
      b.m(mv(at, 'cloud', 'stretchTo', { amount: r2(w / wNow), dur, ease: 'out' }), to(at, 'cloud', dur, { x: cx, y: cloudY(CLOUD_SKY.y) }, { ease: 'out' }))
      return r2((fistX - cx) / (0.445 * CS))
    }
    const PULL = 1.0
    const P1 = { x: 72, y: 38.1 }
    b.m(rideAs(PULL, 'pull'))
    pr.to(PULL, 0.5, P1, { ease: 'out' })
    const w1 = r2((seat(P1, false).x - 6 - 42) / (0.445 * CS))
    cloudTo(PULL, 0.5, seat(P1, false).x - 6, w1, 1, 42)
    b.f({ at: PULL, kind: 'sweat', actor: 'cloud', dur: 1.0 }, { at: r2(PULL + 0.1), kind: 'sweat', actor: 'yang', dur: 0.8 })
    b.s(PULL, 'slide')
    const MORE = 1.55
    const P2 = { x: 80, y: 38.1 }
    pr.to(MORE, 0.4, P2, { ease: 'out' })
    const w2 = r2((seat(P2, false).x - 6 - 44) / (0.445 * CS))
    cloudTo(MORE, 0.4, seat(P2, false).x - 6, w2, w1, 44)
    for (let t = MORE; t < MORE + 0.4; t = r2(t + 0.08)) b.m(mv(t, 'yang', 'shake', { amount: 0.5, dur: 0.07 }))
    b.s(MORE, 'slide')
    // 一滑手：雲啪地彈回去，他們往後彈
    const SNAP = 2.0
    b.m(mv(SNAP, 'cloud', 'stretchTo', { amount: r2(1 / w2), dur: 0.45, ease: 'elastic' }), to(SNAP, 'cloud', 0.3, { x: CLOUD_SKY.x, y: cloudY(CLOUD_SKY.y) }, { ease: 'out' }))
    b.m(rideAs(SNAP, 'surprised'), mv(SNAP, 'yang', 'tilt', { amount: 12, dur: 0.3 }))
    pr.to(SNAP, 0.2, { x: 90, y: 40 }, { ease: 'out' })
    b.s(SNAP, 'boing')
    // 雲大哭，飄到他頭上下大雨
    const CRY = 2.4
    const RAINP = { x: 90, y: 54 }
    b.m(mv(CRY, 'cloud', 'swap', { emoji: 'prop:cloud-cry' }), to(CRY, 'cloud', 0.01, { x: CLOUD_SKY.x, y: cloudY(CLOUD_SKY.y) + CRY_DY }))
    for (let t = CRY; t < CRY + 0.4; t = r2(t + 0.08)) b.m(mv(t, 'cloud', 'shake', { amount: 0.8, dur: 0.07 }))
    b.s(CRY, 'hic')
    b.c(frame(2.5, 0.5, { z: 1.15, c: { x: 84, y: 42 } }))
    pr.to(2.5, 0.5, RAINP)
    const OVER = seat(RAINP, false)
    /** 雲身（cloud-cry 的雲身在圖的 v 0.094～0.6）的下緣在他頭上面 9 */
    const CLOUD_OVER = { x: OVER.x, y: r1(OVER.y - 17.5 - 9 - 0.42 * CS - (0.6 - 0.92) * CS) }
    b.m(to(2.6, 'cloud', 0.45, CLOUD_OVER, { ease: 'out' }))
    const RAIN = 3.05
    for (const t of [RAIN, 3.45, 3.85]) {
      b.f({ at: t, kind: 'rain', x: OVER.x, y: r1(CLOUD_OVER.y + 0.42 * CS + (0.6 - 0.92) * CS - 2), emoji: '💧', n: 8, dur: 0.75 })
      b.f({ at: r2(t + 0.3), kind: 'burst', actor: 'yang', emoji: '💦', n: 3, dur: 0.35, scale: 0.6, dy: 4 })
      b.m(mv(t, 'cloud', 'squash', { amount: 0.1, dur: 0.3 }))
      b.s(t, 'splash')
    }
    b.m(rideAs(3.2, 'cry'))
    pr.hop(3.25, 1.5, 0.3)
    // 哭完了：雲從上面飄回去，他甩甩水，飛回原處
    const DONE = 4.25
    b.m(mv(DONE, 'cloud', 'swap', { emoji: 'prop:cloud-happy' }), to(DONE, 'cloud', 0.5, { x: CLOUD_SKY.x, y: cloudY(CLOUD_SKY.y) }, { ease: 'inOut', arc: 6 }))
    b.m(rideAs(DONE, 'surprised'))
    for (let t = DONE, i = 0; t < DONE + 0.3; t = r2(t + 0.06), i++) b.m(mv(t, 'yang', 'tilt', { amount: i % 2 ? -9 : 9, dur: 0.05 }))
    b.f({ at: r2(DONE + 0.02), kind: 'burst', actor: 'yang', emoji: '💦', n: 6, dur: 0.45, scale: 0.8, dy: 6 })
    b.s(DONE, 'slide')
    const BACK = 4.6
    b.c(frame(BACK, 0.45, FS))
    pr.flip(BACK)
    pr.to(BACK, 0.4, PW1, { ease: 'out' })
    b.m(rideAs(r2(BACK + 0.45), 'point'))
    const END = r2(BACK + 1.05)
    pr.flap(r2(BACK + 0.45), END)
    moonSleeps(b, 0.3, END)
    b.say(0.35, '是雲！雲哭了，他的頭上都是雨！')
    return scene({ duration: END, bg: BG, actors: atW1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 回家了！飛龍慢不下來，星星飛走了！——往下飛，雲和月公公往上退，房子從下面升回來；肚子著地滑過院子，一路慢不下來，
  // 鼻子撞到石頭才一下子停住（石頭飛出去），星星從楊捷睿懷裡飛出去，在半空轉（W2）
  home: (() => {
    const b = new Bag()
    base(b)
    b.m(sized(0, 'star', STAR_SMALL))
    const pr = new Pair(b, PW1, true, true)
    // 往下飛：天上的東西往上退，地上的東西升回來
    pr.to(0.15, 0.45, { x: 70, y: 34 }, { ease: 'out' })
    BANKS.forEach((p, i) => b.m(to(r2(0.45 + 0.08 * i), `bank${i}`, 0.9, { x: p.x, y: -55 }, { ease: 'in' }), mv(r2(1.4 + 0.08 * i), `bank${i}`, 'vanish', { dur: 0.01 })))
    b.m(to(0.4, 'moon', 1.1, { x: MOON_GROUND.x, y: moonY(MOON_GROUND.y, MOON_K0) }, { ease: 'out' }), mv(0.4, 'moon', 'scaleTo', { amount: MOON_K0, dur: 1.1, ease: 'out' }))
    b.m(to(0.4, 'cloud', 0.8, { x: CLOUD_SKY.x, y: -40 }, { ease: 'in' }), mv(1.25, 'cloud', 'vanish', { dur: 0.01 }))
    for (const id of ['s1', 's2']) b.m(mv(0.45, id, 'vanish', { dur: 0.6 }))
    for (const [id, p] of GROUND_IDS) b.m(to(0.5, id, 1.0, p, { ease: 'out' }))
    b.c(frame(0.55, 0.8, GF))
    b.s(0.6, 'whoosh')
    // 衝下來，肚子著地
    pr.to(0.6, 0.65, { x: 42, y: 50 }, { ease: 'in' })
    pr.to(1.25, 0.2, { x: 52, y: GD }, { ease: 'in' })
    const TOUCH = 1.45
    pr.squash(TOUCH, 0.22, 0.3)
    b.f({ at: TOUCH, kind: 'puff', x: 52, y: 76, n: 7, dur: 0.5, scale: 1.4 })
    b.c({ at: TOUCH, dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(TOUCH, 'plop')
    // 一路慢不下來
    const SKID = 1.5
    const HIT = 2.5
    pr.to(SKID, r2(HIT - SKID), PW2, { ease: 'linear', arc: 1 })
    for (let t = SKID + 0.05, i = 0; t < HIT; t = r2(t + 0.15), i++) {
      const x = 52 + ((PW2.x - 52) * (t - SKID)) / (HIT - SKID)
      b.f({ at: t, kind: 'puff', x: r1(x - 18), y: 76, n: 3, dur: 0.4, scale: 1.2 })
    }
    b.s(SKID, 'slide')
    b.m(rideAs(1.55, 'surprised'))
    b.f({ at: 1.6, kind: 'sweat', actor: 'fd', dur: 0.8 }, { at: 1.7, kind: 'sweat', actor: 'yang', dur: 0.7 })
    // 鼻子撞到石頭，一下子停住；石頭飛出去，星星從懷裡飛出去
    b.m(mv(HIT, 'fd', 'squash', { amount: -0.18, dur: 0.2 }), mv(HIT, 'yang', 'tilt', { amount: 14, dur: 0.35 }))
    b.f({ at: HIT, kind: 'burst', x: 121, y: 66, emoji: '💥', n: 1, dur: 0.3, scale: 1.1 })
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 0.8 })
    b.s(HIT, 'bonk')
    b.m(to(r2(HIT + 0.02), 'rock', 0.5, { x: 172, y: 40 }, { arc: 12, ease: 'out' }), mv(r2(HIT + 0.02), 'rock', 'rotateTo', { amount: 400, dur: 0.5 }), mv(r2(HIT + 0.55), 'rock', 'vanish', { dur: 0.01 }))
    pr.held = false
    const FLY = r2(HIT + 0.05)
    b.m(to(FLY, 'star', 0.55, { x: STAR_W2.x, y: starY(STAR_W2.y) }, { ease: 'out' }), mv(FLY, 'star', 'rotateTo', { amount: 720, dur: 0.7, ease: 'out' }), mv(FLY, 'star', 'scaleTo', { amount: r2(1 / STAR_SMALL), dur: 0.55, ease: 'out' }))
    b.f({ at: FLY, kind: 'burst', actor: 'star', emoji: '✨', n: 5, dur: 0.45, scale: 0.7 })
    b.s(FLY, 'boing')
    b.m(rideAs(r2(HIT + 0.1), 'surprised'))
    b.f({ at: r2(HIT + 0.15), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    // 星星在半空轉；他指著星星
    // 一拍一拍：伸手搆（搆不到）→ 飛龍抬頭看、冒汗 → 他指著星星，兩個一起跳一下
    const pw = new Pair(b, PW2, true)
    b.m(rideAs(3.1, 'reach'), mv(3.1, 'yang', 'hop', { amount: 3, dur: 0.25 }))
    b.m(mv(3.45, 'fd', 'tilt', { amount: -12, dur: 0.4 }), rideAs(3.45, 'surprised'))
    b.f({ at: 3.45, kind: 'sweat', actor: 'fd', dur: 0.4 })
    b.m(rideAs(3.8, 'point'), mv(3.8, 'yang', 'tilt', { amount: -8, dur: 0.3 }))
    pw.hop(4.1, 2.5, 0.3)
    for (const [i, t] of [3.2, 3.75, 4.2].entries()) b.m(mv(t, 'star', 'hop', { amount: 1.5, dur: 0.5 }), mv(t, 'star', 'tilt', { amount: i % 2 ? -12 : 12, dur: 0.5 }))
    b.f({ at: 3.75, kind: 'burst', actor: 'star', emoji: '✨', n: 4, dur: 0.45, scale: 0.6, dy: 6 })
    moonSleeps(b, 1.6, 4.65)
    b.say(0.3, '回家了！飛龍慢不下來，星星飛走了！')
    return scene({ duration: 4.65, bg: BG, actors: atE1(), ...b.out(), camera: [start(FS), ...b.out().camera] })
  })(),

  // 是頭！飛龍看不到頭上的星星！——星星咚地落在飛龍的頭上；楊捷睿跳下來指著他的頭，飛龍站起來找星星：抬頭想、跳起來看，
  // 左看右看越轉越快，星星一直黏在他頭上；轉到頭暈坐下，頭上的星星還在，楊捷睿笑翻
  'land:頭': (() => {
    const b = new Bag()
    base(b, { moon: true, star: false })
    const XD = PW2.x
    // 星星咚地落在飛龍的頭上（ride 的頭頂在 u 0.3、v 0.46）
    const ON_RIDE = { x: r1(XD + 10), y: r1(imgY(GD, S, 0.46) - 3.5) }
    b.m(to(0.1, 'star', 0.4, { x: ON_RIDE.x, y: starY(ON_RIDE.y) }, { ease: 'in', arc: 5 }), mv(0.1, 'star', 'rotateTo', { amount: -360, dur: 0.4 }))
    b.c(frame(0.1, 0.4, { z: 1.6, c: { x: 104, y: 50 } }))
    b.s(0.1, 'whoosh')
    const LAND = 0.5
    b.m(mv(LAND, 'fd', 'squash', { amount: 0.18, dur: 0.22 }), mv(LAND, 'star', 'squash', { amount: 0.25, dur: 0.22 }), ...pressStack(LAND, 0.22, 0.18, BACK_H, ['yang']))
    b.f({ at: LAND, kind: 'burst', actor: 'star', emoji: '✨', n: 6, dur: 0.5, scale: 0.8, dy: 4 })
    b.s(LAND, 'plop')
    b.m(rideAs(0.55, 'surprised'), mv(0.55, 'yang', 'hop', { amount: 2, dur: 0.2 }))
    twinkle(b, 0.9, 'star', 1.3)
    // 楊捷睿跳下來，指著飛龍的頭
    const OFF = 1.1
    const YX = 78
    b.m(ys(OFF, 'jump', { half: 'whole' }), to(OFF, 'yang', 0.4, { x: YX, y: GY }, { arc: 10 }))
    b.s(OFF, 'whoosh')
    b.c(frame(1.1, 0.45, { z: 1.45, c: { x: 94, y: 50 } }))
    b.m(ys(r2(OFF + 0.4), 'laugh'), mv(r2(OFF + 0.4), 'yang', 'squash', { amount: 0.12, dur: 0.18 }))
    b.f({ at: r2(OFF + 0.4), kind: 'puff', x: YX, y: 76, n: 3, dur: 0.35 })
    // 楊捷睿一拍換一個樣子：指 → 摀嘴偷笑 → 笑到彎腰 → 指 → 摀嘴 → 笑
    b.m(ys(1.75, 'point'), mv(1.75, 'yang', 'hop', { amount: 2, dur: 0.2 }))
    b.m(ys(2.1, 'giggle'), mv(2.1, 'yang', 'shake', { amount: 0.6, dur: 0.25 }))
    b.m(ys(2.45, 'laugh'), mv(2.45, 'yang', 'tilt', { amount: 16, dur: 0.35 }), mv(2.45, 'yang', 'squash', { amount: 0.15, dur: 0.3 }))
    b.m(ys(2.85, 'point'), mv(2.85, 'yang', 'hop', { amount: 2.5, dur: 0.2 }))
    b.m(ys(3.2, 'giggle'), mv(3.2, 'yang', 'hop', { amount: 1.5, dur: 0.2 }))
    b.m(ys(3.5, 'laugh'), mv(3.5, 'yang', 'tilt', { amount: -14, dur: 0.3 }))
    // 飛龍站起來（朝右），星星跟著頭上去
    let right = true
    /** 站著的頭頂（idle／surprised 的頭頂在 u 0.4、v 0.107；dizzy 在 u 0.45、v 0.166） */
    const onHead = (dizzy = false, dx = 0) => ({ x: r1(XD + (right ? 1 : -1) * ((dizzy ? 2.2 : 3.5) + dx)), y: starY(r1(imgY(GD, S, dizzy ? 0.166 : 0.107) - 4.5)) })
    const STAND = 1.4
    b.m(ds(STAND, 'surprised'), to(STAND, 'star', 0.12, onHead(), { ease: 'out' }))
    b.s(STAND, 'boing')
    // 抬頭往上看：星星在頭頂，跟著頭往後一點，還是看不到
    b.m(ds(1.65, 'think'), mv(1.65, 'fd', 'hop', { amount: 1.5, dur: 0.2 }), to(1.65, 'star', 0.15, onHead(false, -2.5)))
    b.f({ at: 1.7, kind: 'pop', actor: 'fd', emoji: '❓', dur: 0.4 })
    // 轉身看後面
    right = !right
    b.m(mv(1.95, 'fd', 'flip'), ds(1.95, 'surprised'), to(1.95, 'star', 0.06, onHead()), mv(1.95, 'fd', 'hop', { amount: 2, dur: 0.18 }), mv(1.95, 'star', 'hop', { amount: 2, dur: 0.18 }))
    b.s(1.95, 'slide')
    // 跳起來看：星星也跟著跳
    b.m(ds(2.25, 'angry'), mv(2.25, 'fd', 'hop', { amount: 7, dur: 0.35 }), mv(2.25, 'star', 'hop', { amount: 7, dur: 0.35 }))
    b.f({ at: 2.6, kind: 'puff', x: XD, y: 76, n: 4, dur: 0.35 })
    b.s(2.25, 'boing')
    // 原地追著自己的頭轉圈，越轉越快
    const turns = [2.65, 2.85, 3.02, 3.17, 3.3, 3.41, 3.5, 3.58, 3.65, 3.71]
    turns.forEach((t, i) => {
      right = !right
      b.m(mv(t, 'fd', 'flip'), ds(t, i % 2 ? 'angry' : 'surprised'), to(t, 'star', 0.04, onHead()), mv(t, 'fd', 'hop', { amount: 1.5, dur: 0.1 }), mv(t, 'star', 'hop', { amount: 1.5, dur: 0.1 }))
      if (i % 2 === 0) b.f({ at: t, kind: 'puff', x: r1(XD + (right ? -10 : 10)), y: 76, n: 2, dur: 0.3 })
    })
    b.s(2.65, 'slide')
    b.f({ at: 2.9, kind: 'sweat', actor: 'fd', dur: 0.8 })
    // 頭暈坐下：頭上的星星還在
    const SIT = 3.8
    b.m(ds(SIT, 'dizzy'), to(SIT, 'star', 0.1, onHead(true)), mv(SIT, 'fd', 'squash', { amount: 0.15, dur: 0.2 }))
    b.f({ at: SIT, kind: 'puff', x: XD, y: 76, n: 5, dur: 0.45, scale: 1.2 }, { at: r2(SIT + 0.1), kind: 'dizzy', actor: 'fd', dur: 1.3 })
    b.s(SIT, 'plop')
    twinkle(b, 4.2, 'star', 1.35)
    b.m(ys(SIT, 'giggle'), mv(SIT, 'yang', 'hop', { amount: 3, dur: 0.25 }), mv(4.25, 'yang', 'hop', { amount: 3, dur: 0.25 }), ys(4.5, 'laugh'), mv(4.65, 'yang', 'hop', { amount: 3, dur: 0.25 }))
    b.s(SIT, 'cheer')
    moonSleeps(b, 0.3, 5.0)
    b.say(0.3, '是頭！飛龍看不到頭上的星星！')
    return scene({ duration: 5.0, bg: BG, actors: atW2(), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),

  // 是糖！飛龍吃了星星，肚子一閃一閃！——院子裡冒出一支大棒棒糖，星星落在糖上，變成一支星星糖；楊捷睿跳下來，飛龍流口水走過去，
  // 一口連糖帶星星吃掉；肚子裡一閃一閃，每閃一下打一個嗝、嘴裡冒小星星，最後得意地亮相
  'land:糖': (() => {
    const b = new Bag()
    base(b, { moon: true, star: false })
    const DISC = { x: r1(SPOT + 0.11 * CANDY_S), y: r1(imgY(77 - 0.42 * CANDY_S, CANDY_S, 0.37)) }
    b.m(mv(0.1, 'candy', 'pop', { dur: 0.2 }))
    b.f({ at: 0.12, kind: 'burst', actor: 'candy', emoji: '✨', n: 6, dur: 0.5, scale: 0.9, dy: 10 })
    b.s(0.1, 'boing')
    b.c(frame(0.1, 0.4, { z: 1.45, c: { x: 88, y: 50 } }))
    // 星星落在糖上
    const LAND = 0.85
    b.m(to(0.45, 'star', 0.4, { x: DISC.x, y: starY(DISC.y) }, { ease: 'in', arc: 8 }), mv(0.45, 'star', 'rotateTo', { amount: -360, dur: 0.4 }))
    b.s(0.45, 'whoosh')
    b.m(mv(LAND, 'candy', 'squash', { amount: 0.12, dur: 0.2 }), mv(LAND, 'star', 'squash', { amount: 0.2, dur: 0.2 }))
    b.f({ at: LAND, kind: 'burst', actor: 'star', emoji: '✨', n: 5, dur: 0.45, scale: 0.7, dy: 3 })
    b.s(LAND, 'clink')
    b.m(rideAs(0.6, 'surprised'))
    // 飛龍流口水；楊捷睿跳下來（到右邊）
    b.m(ds(1.1, 'drool'), mv(1.1, 'fd', 'hop', { amount: 2, dur: 0.22 }))
    const OFF = 1.25
    const YX = 128
    b.m(ys(OFF, 'jump', { half: 'whole' }), to(OFF, 'yang', 0.4, { x: YX, y: GY }, { arc: 12 }))
    b.s(OFF, 'whoosh')
    b.m(ys(r2(OFF + 0.4), 'surprised'), mv(r2(OFF + 0.4), 'yang', 'flip'), mv(r2(OFF + 0.4), 'yang', 'squash', { amount: 0.12, dur: 0.18 }))
    b.f({ at: r2(OFF + 0.4), kind: 'puff', x: YX, y: 76, n: 3, dur: 0.35 })
    // 走過去，一口吃掉
    const XE = 90
    b.m(mv(1.45, 'fd', 'flip'), ds(1.45, 'walk'), to(1.5, 'fd', 0.4, { x: XE, y: GD }))
    const EAT = 1.95
    /** 朝左站著、張大嘴（eat）的嘴（u 0.45、v 0.4） */
    const MOUTH = { x: r1(XE - 0.05 * S), y: r1(imgY(GD, S, 0.4)) }
    // 大口咬：嘴張到最大，糖的圓盤整顆塞進嘴裡（還看得到糖），喀滋一聲碎屑噴出來
    b.m(ds(EAT, 'eat'), mv(EAT, 'fd', 'hop', { amount: 1.5, dur: 0.15 }), mv(EAT, 'fd', 'stretchTo', { amount: 1.08, dur: 0.15 }))
    /** 糖的圓盤（u 0.61、v 0.37）在 m、縮成 k 倍時，candy actor 的位置（以腳底縮放） */
    const candyAt = (m: Vec, k: number): Vec => ({ x: r1(m.x - 0.11 * CANDY_S * k), y: r1(m.y - 0.42 * CANDY_S + 0.55 * CANDY_S * k) })
    const BITE_K = 0.5
    const C0 = { x: SPOT, y: r1(77 - 0.42 * CANDY_S) }
    b.m(mv(EAT, 'candy', 'vanish', { dur: 0.01 }), mv(EAT, 'candyF', 'pop', { dur: 0.01 }), to(EAT, 'candyF', 0.01, C0))
    b.m(to(r2(EAT + 0.02), 'candyF', 0.18, candyAt(MOUTH, BITE_K), { ease: 'in' }), mv(r2(EAT + 0.02), 'candyF', 'scaleTo', { amount: BITE_K, dur: 0.18, ease: 'in' }))
    b.m(to(EAT, 'star', 0.2, { x: MOUTH.x, y: starY(MOUTH.y, BITE_K) }, { ease: 'in' }), mv(EAT, 'star', 'scaleTo', { amount: BITE_K, dur: 0.2, ease: 'in' }))
    const CRUNCH = 2.2
    b.m(mv(CRUNCH, 'fd', 'squash', { amount: 0.12, dur: 0.15 }), mv(CRUNCH, 'candyF', 'shake', { amount: 1, dur: 0.15 }))
    b.f({ at: CRUNCH, kind: 'burst', x: MOUTH.x, y: MOUTH.y, emoji: '🍬', n: 6, dur: 0.45, scale: 0.6 }, { at: CRUNCH, kind: 'burst', x: MOUTH.x, y: MOUTH.y, emoji: '✨', n: 5, dur: 0.4, scale: 0.6 })
    b.c({ at: CRUNCH, dur: 0.2, do: 'shake', amount: 0.4 })
    b.s(CRUNCH, 'crack')
    // 整支吸進去：臉頰鼓起來（橫向撐大），咕嚕吞下去
    const IN = 2.35
    b.m(to(IN, 'candyF', 0.12, candyAt(MOUTH, BITE_K * 0.15), { ease: 'in' }), mv(IN, 'candyF', 'scaleTo', { amount: 0.15, dur: 0.12, ease: 'in' }), mv(r2(IN + 0.12), 'candyF', 'vanish', { dur: 0.01 }))
    b.m(mv(IN, 'star', 'scaleTo', { amount: 0.2, dur: 0.12, ease: 'in' }), mv(r2(IN + 0.12), 'star', 'vanish', { dur: 0.01 }))
    const PUFF = 2.45
    b.m(ds(PUFF, 'smug'), mv(PUFF, 'fd', 'stretchTo', { amount: 1.1, dur: 0.12, ease: 'out' }), mv(PUFF, 'fd', 'squash', { amount: 0.08, dur: 0.25 }))
    b.s(PUFF, 'blip')
    const GULP = 2.75
    b.m(mv(GULP, 'fd', 'stretchTo', { amount: r2(1 / (1.08 * 1.1)), dur: 0.12 }), mv(GULP, 'fd', 'hop', { amount: 2, dur: 0.2 }))
    b.s(GULP, 'gulp')
    // 肚子一閃一閃：每閃一下打一個嗝，嘴裡冒小星星
    const BELLY = { x: r1(XE - 2.2), y: r1(imgY(GD, S, 0.62)) }
    b.m(mv(2.85, 'glow', 'pop', { dur: 0.15 }), sized(2.85, 'glow', GLOW_B), to(2.85, 'glow', 0.01, { x: BELLY.x, y: glowY(BELLY.y) }))
    const poses = ['surprised', 'giggle', 'surprised', 'show']
    for (const [i, t] of [2.95, 3.35, 3.75, 4.15].entries()) {
      b.m(mv(t, 'glow', 'scaleTo', { amount: 1.7, dur: 0.1, ease: 'out' }), mv(r2(t + 0.1), 'glow', 'scaleTo', { amount: r2(1 / 1.7), dur: 0.25 }))
      b.m(mv(t, 'fd', 'tint', { filter: 'brightness(1.45)' }), mv(r2(t + 0.18), 'fd', 'tint', { filter: '' }))
      b.m(ds(t, poses[i]), mv(t, 'fd', 'hop', { amount: 2.5, dur: 0.2 }), mv(t, 'glow', 'hop', { amount: 2.5, dur: 0.2 }))
      b.f({ at: r2(t + 0.05), kind: 'burst', x: MOUTH.x, y: MOUTH.y, emoji: '⭐', n: 3, dur: 0.45, scale: 0.6 })
      b.f({ at: t, kind: 'burst', x: BELLY.x, y: BELLY.y, emoji: '✨', n: 6, dur: 0.4, scale: 0.8 })
      b.s(t, 'hic')
    }
    b.m(ys(2.25, 'surprised'), mv(2.25, 'yang', 'hop', { amount: 2, dur: 0.2 }), ys(2.95, 'point'), ys(3.5, 'laugh'), mv(3.5, 'yang', 'hop', { amount: 3, dur: 0.25 }), mv(3.9, 'yang', 'hop', { amount: 3, dur: 0.25 }), ys(4.3, 'giggle'), mv(4.35, 'yang', 'hop', { amount: 3, dur: 0.25 }))
    for (const t of [4.55, 4.9]) b.m(mv(t, 'glow', 'scaleTo', { amount: 1.4, dur: 0.1 }), mv(r2(t + 0.1), 'glow', 'scaleTo', { amount: r2(1 / 1.4), dur: 0.2 }))
    b.f({ at: 4.55, kind: 'burst', actor: 'fd', emoji: '✨', n: 6, dur: 0.6, scale: 1 })
    b.m(mv(4.75, 'fd', 'hop', { amount: 2, dur: 0.25 }), mv(4.75, 'glow', 'hop', { amount: 2, dur: 0.25 }))
    moonSleeps(b, 0.3, 5.2)
    b.say(0.3, '是糖！飛龍吃了星星，肚子一閃一閃！')
    return scene({ duration: 5.2, bg: BG, actors: atW2(), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),

  // 是蛋！蛋裡有好多小星星！——院子裡冒出一顆大蛋，星星落在蛋上、鑽進蛋裡；蛋發亮、搖一搖，啪地裂開，蛋殼的上半飛走，
  // 一顆一顆小星星跳出來，跳到楊捷睿頭上、飛龍頭上、地上、蛋殼邊，大家一起跳
  'land:蛋': (() => {
    const b = new Bag()
    base(b, { moon: true, star: false })
    const EY = r1(77 - 0.42 * EGG_S)
    const TOP = { x: EGG_X, y: r1(imgY(EY, EGG_S, 0.041) - 4) }
    b.m(mv(0.1, 'egg', 'pop', { dur: 0.2 }))
    b.f({ at: 0.12, kind: 'burst', actor: 'egg', emoji: '✨', n: 6, dur: 0.5, scale: 0.9, dy: 8 })
    b.s(0.1, 'boing')
    b.c(frame(0.1, 0.4, { z: 1.45, c: { x: 86, y: 50 } }))
    // 星星落在蛋上，他們轉過來看
    const LAND = 0.85
    b.m(to(0.45, 'star', 0.4, { x: TOP.x, y: starY(TOP.y) }, { ease: 'in', arc: 8 }), mv(0.45, 'star', 'rotateTo', { amount: -360, dur: 0.4 }))
    b.s(0.45, 'whoosh')
    b.m(mv(LAND, 'egg', 'squash', { amount: 0.1, dur: 0.2 }), mv(LAND, 'star', 'squash', { amount: 0.2, dur: 0.2 }))
    b.f({ at: LAND, kind: 'burst', actor: 'star', emoji: '✨', n: 5, dur: 0.45, scale: 0.7, dy: 3 })
    b.s(LAND, 'clink')
    const pr = new Pair(b, PW2, true)
    pr.flip(0.6)
    b.m(rideAs(0.6, 'surprised'))
    // 星星鑽進蛋裡；蛋發亮、搖一搖
    const IN = 1.15
    b.m(to(IN, 'star', 0.3, { x: TOP.x, y: starY(TOP.y + 8, 0.3) }, { ease: 'in' }), mv(IN, 'star', 'scaleTo', { amount: 0.3, dur: 0.3, ease: 'in' }), mv(r2(IN + 0.3), 'star', 'vanish', { dur: 0.01 }))
    b.s(IN, 'gulp')
    b.m(mv(r2(IN + 0.3), 'egg', 'tint', { filter: EGG_GLOW }), mv(r2(IN + 0.3), 'egg', 'hop', { amount: 2, dur: 0.2 }))
    b.f({ at: r2(IN + 0.3), kind: 'burst', actor: 'egg', emoji: '✨', n: 5, dur: 0.5, scale: 0.7 })
    b.m(rideAs(1.5, 'hug'))
    for (const [i, t] of [1.6, 1.78, 1.94, 2.08].entries()) {
      b.m(mv(t, 'egg', 'tilt', { amount: i % 2 ? -12 : 12, dur: 0.16 }))
      b.s(t, 'tap')
    }
    // 啪地裂開：蛋殼的上半飛走
    const CRACK = 2.25
    b.m(mv(CRACK, 'egg', 'vanish', { dur: 0.01 }), mv(CRACK, 'eggbot', 'pop', { dur: 0.01 }), mv(CRACK, 'eggtop', 'pop', { dur: 0.01 }))
    b.m(to(r2(CRACK + 0.05), 'eggtop', 0.6, { x: 40, y: -30 }, { arc: 10, ease: 'out' }), mv(r2(CRACK + 0.05), 'eggtop', 'rotateTo', { amount: -400, dur: 0.6 }), mv(r2(CRACK + 0.65), 'eggtop', 'vanish', { dur: 0.01 }))
    b.f({ at: CRACK, kind: 'burst', x: EGG_X, y: r1(imgY(EY, EGG_S, EGG_CUT)), emoji: '✨', n: 8, dur: 0.55, scale: 1 })
    b.c({ at: CRACK, dur: 0.25, do: 'shake', amount: 0.5 }, frame(r2(CRACK - 0.15), 0.35, { z: 1.7, c: { x: 82, y: 52 } }), frame(3.3, 0.45, { z: 1.45, c: { x: 86, y: 50 } }))
    b.s(CRACK, 'crack')
    b.m(rideAs(CRACK, 'surprised'), mv(CRACK, 'yang', 'hop', { amount: 2, dur: 0.2 }))
    // 小星星一顆一顆跳出來
    const RIM = { x: EGG_X, y: r1(imgY(EY, EGG_S, EGG_CUT)) }
    const yHead = seat(PW2, false)
    const spots: Vec[] = [
      { x: r1(yHead.x + 1), y: r1(imgY(yHead.y, YS, 0.04) - 3) },
      { x: r1(PW2.x - 0.2 * S), y: r1(imgY(GD, S, 0.46) - 3) },
      { x: 46, y: 73 },
      { x: 57, y: 73 },
      { x: r1(EGG_X - 7), y: r1(RIM.y - 3) },
      { x: r1(EGG_X + 7), y: r1(RIM.y - 2) },
      { x: 88, y: 73 },
    ]
    BABIES.forEach((id, i) => {
      const t = r2(2.4 + 0.11 * i)
      b.m(mv(t, id, 'pop', { dur: 0.08 }), sized(t, id, SMALL_B), to(t, id, 0.01, { x: RIM.x, y: smallY(RIM.y) }))
      b.m(to(r2(t + 0.02), id, 0.4, { x: spots[i].x, y: smallY(spots[i].y) }, { arc: 14 + 3 * (i % 3), ease: 'out' }), mv(r2(t + 0.02), id, 'rotateTo', { amount: i % 2 ? 360 : -360, dur: 0.4 }))
      b.s(t, 'blip')
    })
    b.m(rideAs(2.6, 'laugh'))
    // 大家一起跳
    for (const [i, t] of [3.4, 3.85, 4.3].entries()) {
      pr.hop(t, 3, 0.3)
      for (const [j, id] of BABIES.entries()) b.m(mv(r2(t + (j < 2 ? 0 : 0.08 * j)), id, 'hop', { amount: j < 2 ? 3 : 4, dur: 0.3 }))
      b.s(t, i === 1 ? 'cheer' : 'blip')
    }
    b.m(rideAs(3.85, 'happy'))
    b.f({ at: 3.4, kind: 'burst', x: RIM.x, y: RIM.y, emoji: '✨', n: 5, dur: 0.5, scale: 0.7 })
    b.m(mv(4.6, 'eggbot', 'hop', { amount: 1.5, dur: 0.2 }))
    moonSleeps(b, 0.3, 5.0)
    b.say(0.3, '是蛋！蛋裡有好多小星星！')
    return scene({ duration: 5.0, bg: BG, actors: atW2(), ...b.out(), camera: [start(GF), ...b.out().camera] })
  })(),
}

export default scenes
