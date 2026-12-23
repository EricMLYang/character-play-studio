import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 忍者爬上去：忍者（hero:shinobi）的第二本故事（第一本是「忍者最會忍」）。同一個白天暖黃的竹籬笆院子，多了一棵好高好細的樹（tall-tree）：
// 樹幹光溜溜、只有最上面一小團葉子，一眼就看得出「好高、爬不上去」。
// 忍者的球飛到樹上了：他抱著球往上丟一下、接住；再用力一丟——丟太高，球卡在樹頂的葉子裡，他傻眼、指著上面。
// 好高！他跳，跳不上去：他走到樹下跳三下，一次比一次高，手還差一大截；抱著樹幹爬兩步，咻地滑下來，一屁股坐地，站起來又指著球（W1）。
// 爬上＿（有目標；三樣東西都先在空的地方亮相，才去幫他）：
//   竹：他腳下的土裂開，冒出一根竹筍把他頂開；竹筍變成一叢粗竹子（bamboo-clump），他跳上最高那根的竿頂，竹子一節一節變高，把他頂到樹頂，一把抱住球（E1）。
//   蛇：一條花花的蛇從左邊游過來，站起來、拉得又細又高，像一根竿子貼著樹幹；他抱著蛇一步一步爬上去，真的快到了——
//     他的手搔到蛇的下巴，蛇笑到扭來扭去，整根軟掉；他和蛇一起掉下來，他趴在地上，蛇在他背上打成一個蝴蝶結、頭暈；蛇解開溜走，他站起來（回到 W1）。
//   牛：一頭乳牛從右邊走進來，走到樹下；他爬上牛背、踮腳伸手，指尖碰到球、球晃了一下；牛看見右邊的草，轉身走過去吃——
//     他還站在半空中，往下一看，咚！趴在地上；牛低頭吃草、吃完走掉，他站起來（回到 W1）。
// 他有球了！汪汪也想要：竹子縮回地下，把他放回地上，他高舉著球得意；汪汪從右邊跑進來，眼睛變星星、想著那顆球，
//   趴低屁股翹高「來玩嘛」、汪汪叫；他抱緊球發抖（W2）。
// 忍者變＿（都可以；三個結局都收在 E：他變回來坐在地上頭暈，汪汪坐在右邊，球在汪汪腳前面）：
//   木：砰！變成一根木頭，臉在左邊、黃圍巾在右邊；汪汪聞一聞，咬住木頭右端，皺眉往後拉、後腿蹬地揚灰（木頭只動一點點），
//     再用力——木頭被一路拖過去一大段；汪汪鬆口、一屁股跌坐；砰！他變回來頭暈，球從煙裡滾出來，汪汪去坐好。
//   岩：砰！變成一顆大岩石，只露兩顆大眼睛；汪汪聞一聞，跳上去坐好、扭一扭屁股；岩石憋到發紅、抖、抖——
//     噗！左邊噴出一大團屁，岩石往右跳、汪汪被衝上天，轉一圈掉下來；砰！他變回來頭暈。
//   葉：砰！變成一片大葉子，只露兩顆大眼睛；汪汪聞一聞；一陣風從左邊來，葉子飄呀飄，一路飄到樹頂，卡在剛才卡球的地方；
//     汪汪跑到樹下對著上面叫；葉子左右擺著落下來，砰！他變回來頭暈。
// 回馬槍（他們一起玩球！球飛到樹上了！）：汪汪用鼻子把球推過去，他醒過來撿起球，輕輕丟給汪汪；汪汪跳起來用頭一頂——
//   球咻地飛回樹頂卡住；兩個一起抬頭傻眼，他笑一笑，又指著樹上。
// 聲音：丟 whoosh、卡在樹上 bonk、接住 tap、跳 boing、滑下來 slide、竹筍 crack、竹子變高 boing、抓到 cheer、蛇 whoosh、搔癢 hic、
//   掉下來 bonk、牛 tap、吃草 gulp、汪汪 hic、變身 poof、咬 crack、拖 slide、坐 plop、屁 deflate、風 whoosh。
//
// 站位（接戲靠這幾個數字）：忍者 size S 40（不放大），朝左；樹在 TX、球卡在 BALL_T。
// W1（等「爬上＿」）：忍者 point 站在 WX，球在樹上，鏡頭 CW。
// E1（竹演完＝「他有球了」的開頭）：竹子（BX，竿頂在 HX）頂著忍者 happy，球在他的左拳，鏡頭 TOPF。
// W2（等「忍者變＿」）：忍者 scared 站在 HX、翻面朝右、球抱在胸口；汪汪 puppy-bow 在 PX2；鏡頭 C2。
// E（三個結局＝最後一頁的開頭）：忍者 dizzy 坐在 EX（沒翻面）；汪汪 puppy-sit 在 PXE；球在 BE；鏡頭 C2。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 白天暖黃的院子（跟「忍者最會忍」同一個院子） */
const BG = { top: '#FFD98A', bottom: '#FFF1CF', floor: '#D7AE6E', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)
const FLOOR = 74
/** 地上的角色內容的底（腳）實際畫在這個高度附近 */
const GROUND_LINE = 77.5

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
/** 樹頂的球到地上的他都在：樹在畫面四成的地方，球離上緣還有空，他佔畫面五成多（球在樹上的那幾頁） */
const CW: Frame = { z: 1.4, c: { x: 74, y: 48 } }
/** 站在竹子頂上：他和球 */
const TOPF: Frame = { z: 1.35, c: { x: 76, y: 45 } }
/** 地上：他和汪汪，樹頂的球也完整在畫面裡（引擎會把定點夾在畫好的背景裡：畫面右緣最多到 150 左右） */
const C2: Frame = { z: 1.3, c: { x: 88, y: 46 } }

// —— 角色圖上 (u, v) 那一點在舞台上的位置（跟引擎同一個畫法：畫布的 v 0.92 對到腳底 y + 0.42 size，
// 地上的腳底是 77；離地的高度照引擎一起放大 castScale 倍）。f 是「踩的高度」：地上是 74，墊高 d 就是 74 − d
const onGround = (x: number, size: number, u: number, v: number, flip = false, f = FLOOR): Vec => {
  const e = eff(size)
  return { x: r1(x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(77 - (FLOOR - f) * castScale(size) + (v - 0.92) * e) }
}
/** 踩的高度是 f 時的 y */
const standY = (size: number, f = FLOOR) => r1(gy(size) - (FLOOR - f))
/** 要讓腳底（內容的底 v 0.961）剛好踩在舞台上 y 那一點：踩的高度 f */
const feetOn = (y: number, size: number) => r1(FLOOR - (77 + 0.041 * eff(size) - y) / castScale(size))
/** happy 是跳起來的樣子，腳縮起來：站在東西上面時往下放這麼多，腳才碰得到 */
const HAPPY_DROP = 3

// —— 忍者：朝左（看著樹）
const S = 40
const NI = (pose: string) => `hero:shinobi/${pose}`
const ni = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'ni', emoji: NI(pose), x, y: gy(S), size: S, ...more })
const ns = (at: number, pose: string): Move => ({ at, actor: 'ni', do: 'swap', emoji: NI(pose) })
/** 開場站的地方 */
const NX = 88
/** W1：指著樹上的球 */
const WX = 84
/** W2：抱著球、朝右看著汪汪 */
const HX = 78
/** E：坐在地上頭暈 */
const EX = 104
/** happy 的左拳在圖的 u 0.2、v 0.27；reach 伸出去的手在 u 0.13、v 0.57；scared 抱在胸口 u 0.45、v 0.6 */
const FIST: [number, number] = [0.2, 0.27]
const HAND: [number, number] = [0.13, 0.57]
const CHEST: [number, number] = [0.45, 0.6]

// —— 樹：好高好細，只有樹頂一小團葉子（tall-tree：內容在 u 0.38～0.62，樹頂葉子在 v 0.04～0.23）
const TS = 68
const TX = 60
const tree = (): Actor => ({ id: 'tree', emoji: 'prop:tall-tree', x: TX, y: gy(TS), size: TS })

// —— 球（⚽，float：以中心放大）
const BS = 7
const BALL_E = eff(BS)
/** 卡在樹頂葉子的右邊 */
const BALL_T: Vec = { x: 66, y: 25 }
/** 球在地上 */
const ballFloor = (x: number): Vec => ({ x, y: r1(GROUND_LINE - BALL_E / 2) })
const ball = (p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'ball', emoji: '⚽', ...p, size: BS, float: true, pivot: 'center', ...more })
/** 球卡進樹頂：葉子抖、葉片噴出來、咚一聲 */
const stuck = (b: Bag, at: number) => {
  b.m({ at, actor: 'tree', do: 'tilt', amount: 2, dur: 0.3 }, { at, actor: 'ball', do: 'squash', amount: 0.25, dur: 0.2 })
  b.f({ at, kind: 'burst', x: BALL_T.x, y: BALL_T.y, emoji: '🍃', n: 5, scale: 0.7, dur: 0.5 })
  b.s(at, 'bonk')
  b.c({ at, dur: 0.2, do: 'shake', amount: 0.3 })
}

// —— 籬笆（退後一點）
const FENCE_TINT = 'saturate(0.35) brightness(1.12)'
const FENCES: Actor[] = [18, 57, 96, 135, 174].map((x, i): Actor => ({ id: `f${i}`, emoji: 'prop:bamboo-fence', x, y: gy(42), size: 42, tint: FENCE_TINT }))

// —— 汪汪（props-45、56：朝左；不踩步伐、不做小動作）
const P = 28
const PE = eff(P)
const PG = gy(P)
const PX2 = 116
const PXE = 128
/** 球在汪汪的前腳前面 */
const BE: Vec = ballFloor(r1(PXE - 0.4 * PE))
const dog = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'dog', emoji: `prop:${pose}`, x, y: PG, size: P, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dog', do: 'swap', emoji: `prop:${pose}` })
/** 搖尾巴（身體左右歪） */
const wag = (b: Bag, t0: number, t1: number, k = 5) => {
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + 0.3), i++) b.m({ at, actor: 'dog', do: 'tilt', amount: i % 2 ? -k : k, dur: 0.28 })
}
/** 小跑步：一步一跳 */
const trot = (b: Bag, at: number, x: number, dur: number, y = PG) => {
  b.m({ at, actor: 'dog', do: 'moveTo', to: { x, y }, dur, ease: 'out' })
  const n = Math.max(1, Math.round(dur / 0.15))
  for (let i = 0; i < n; i++) b.m({ at: r2(at + (i * dur) / n), actor: 'dog', do: 'hop', amount: 2.2, dur: r2((dur / n) * 0.95) })
}
/** 汪！一聲 */
const bark = (b: Bag, at: number) => {
  b.m({ at, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 })
  b.s(at, 'hic')
}

/** 砰！一大團白煙蓋住換圖的那一格 */
const poof = (b: Bag, at: number, p: Vec, scale = 3.6) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.f({ at: r2(at + 0.02), kind: 'burst', x: p.x, y: p.y, emoji: '✨', n: 7, scale: 1.1, dur: 0.55 })
  b.s(at, 'poof')
}
/** 變回來：煙裡坐著頭暈的他，球從煙裡彈出來滾到汪汪前面 */
const backToE = (b: Bag, at: number) => {
  poof(b, at, { x: EX, y: 58 })
  b.m(ns(at, 'dizzy'), { at, actor: 'ni', do: 'pop', dur: 0.01 }, { at, actor: 'ni', do: 'moveTo', to: { x: EX, y: gy(S) }, dur: 0.01 })
  b.f({ at: r2(at + 0.3), kind: 'dizzy', actor: 'ni', dur: 0.9 })
  b.m({ at, actor: 'ball', do: 'moveTo', to: { x: EX, y: 56 }, dur: 0.01 }, { at, actor: 'ball', do: 'pop', dur: 0.01 },
    { at: r2(at + 0.05), actor: 'ball', do: 'moveTo', to: BE, dur: 0.5, arc: 10, ease: 'linear' }, { at: r2(at + 0.05), actor: 'ball', do: 'rotateTo', amount: 360, dur: 0.5 })
  b.s(r2(at + 0.55), 'boing')
  b.m({ at: r2(at + 0.55), actor: 'ball', do: 'hop', amount: 2, dur: 0.2 })
}

// —— 竹子（bamboo-clump：一叢三根粗竹子，最高那根的竿頂在圖的 u 0.37、v 0.12；從腳底往上長）
/** 竹子最高那根的竿頂（葉子下面）在圖的 u、v */
const BAM_TOP_U = 0.37
const BAM_TOP_V = 0.12
/** 竹子最後多大：他 happy 站在最高那根的竿頂，左拳剛好在球上（拳頭在腳的高度往上 23） */
const BAM = r1((77 - (BALL_T.y + 23 + 3 + 0.041 * S - HAPPY_DROP)) / (0.92 - BAM_TOP_V))
/** 竹子畫得粗一點：寬變 BAM_W 倍（宣告的 size 是 BAM × √BAM_W，再 stretchTo √BAM_W，高度剛好是 BAM） */
const BAM_W = 2.2
const BW = r1(BAM * Math.sqrt(BAM_W))
const fatBam = (at: number): Move => ({ at, actor: 'bam', do: 'stretchTo', amount: Math.sqrt(BAM_W), dur: 0.01 })
/** 竹子長完時，竿頂正好在 HX（他拿到球的地方） */
const BX = r1(HX + (0.5 - BAM_TOP_U) * BAM * BAM_W)
/** 竹子縮放成 k 倍時，竿頂的 x */
const bamX = (k: number) => r1(BX - (0.5 - BAM_TOP_U) * BAM * BAM_W * k)
/** 竹子縮放成 k 倍時，站在竿頂的他踩的高度（宣告的 size 夠大，引擎不放大；縮放從腳底） */
const bamTop = (k: number, happy = true) => r1(feetOn(77 - (0.92 - BAM_TOP_V) * BAM * k, S) + (happy ? HAPPY_DROP : 0))
/** 竹子一開始（剛冒出來）多大 */
const BAM0 = 25

// —— W1、W2、E 的角色
const W1 = (...extra: Actor[]): Actor[] => [...FENCES, tree(), ...extra, ni('point', WX), ball(BALL_T)]
const scaredBall = () => onGround(HX, S, ...CHEST, true)
const W2 = (...extra: Actor[]): Actor[] => [...FENCES, tree(), ...extra, dog('puppy-bow', PX2), ni('scared', HX, { flip: true }), ball(scaredBall())]
const E = (...extra: Actor[]): Actor[] => [...FENCES, tree(), ...extra, dog('puppy-sit', PXE), ni('dizzy', EX), ball(BE)]

const scenes: Scenes = {
  // 忍者的球飛到樹上了！——他伸手拿著球，往上丟一下、接住；蹲低用力一丟——丟太高，球咻地卡進樹頂的葉子裡；
  // 他落地傻眼，伸手指著樹上（W1 的指）
  toss: (() => {
    const b = new Bag()
    const hand = (x: number) => onGround(x, S, ...HAND)
    const fist = (x: number) => onGround(x, S, ...FIST)
    // 往上丟一下、接住
    b.m(ns(0.15, 'happy'), { at: 0.15, actor: 'ni', do: 'hop', amount: 3, dur: 0.3 })
    b.m({ at: 0.15, actor: 'ball', do: 'moveTo', to: { x: fist(NX).x, y: 32 }, dur: 0.35, ease: 'out' }, { at: 0.15, actor: 'ball', do: 'spin', times: 1, dur: 0.7, pivot: 'center' },
      { at: 0.5, actor: 'ball', do: 'moveTo', to: hand(NX), dur: 0.35, ease: 'in' })
    b.m(ns(0.85, 'reach'), { at: 0.85, actor: 'ni', do: 'squash', amount: 0.1, dur: 0.2 })
    b.s(0.15, 'whoosh').s(0.85, 'tap')
    // 蹲低、用力一丟：丟太高，球飛到樹頂
    b.m({ at: 1.05, actor: 'ni', do: 'squash', amount: 0.16, dur: 0.2 })
    const UP = 1.2
    b.m(ns(UP, 'happy'), { at: UP, actor: 'ni', do: 'hop', amount: 6, dur: 0.45 })
    b.m({ at: UP, actor: 'ball', do: 'moveTo', to: BALL_T, dur: 0.5, arc: 4, ease: 'out' }, { at: UP, actor: 'ball', do: 'spin', times: 2, dur: 0.5, pivot: 'center' })
    b.s(UP, 'whoosh')
    stuck(b, r2(UP + 0.5))
    // 傻眼，指著上面
    b.m(ns(1.85, 'surprised'), { at: 1.85, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: 1.88, kind: 'pop', actor: 'ni', emoji: '❗', scale: 0.8, dur: 0.4 })
    b.m(ns(2.3, 'point'), { at: 2.3, actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    // 球在上面晃一晃（下不來），他氣得跳腳，再指著它
    b.m({ at: 2.6, actor: 'ball', do: 'tilt', amount: 15, dur: 0.3 })
    b.m(ns(2.7, 'stomp'), { at: 2.7, actor: 'ni', do: 'hop', amount: 3.5, dur: 0.22 }, { at: 2.95, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: 2.72, kind: 'puff', actor: 'ni', n: 3, dur: 0.35 })
    b.s(2.9, 'bonk')
    b.m(ns(3.15, 'point'), { at: 3.15, actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.say(1.05, '忍者的球飛到樹上了！')
    return scene({
      duration: 3.7,
      bg: BG,
      actors: [...FENCES, tree(), ni('reach', NX), ball(hand(NX))],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 好高！他跳，跳不上去！——他走到球的下面，跳一下、再跳、第三下跳最高，拳頭還差一大截；抱住樹幹往上爬兩步，
  // 咻地滑下來，一屁股坐地；站起來走回來，又指著球（W1）
  high: (() => {
    const b = new Bag()
    /** 拳頭正好在球的下面 */
    const JX = r1(BALL_T.x + 12)
    b.m(ns(0.15, 'walk'), { at: 0.15, actor: 'ni', do: 'moveTo', to: { x: JX, y: gy(S) }, dur: 0.6, ease: 'out' })
    // 跳三下，一次比一次高
    const jumps: [number, number][] = [[0.85, 7], [1.4, 10], [2.0, 13]]
    for (const [at, h] of jumps) {
      b.m(ns(at, 'happy'), { at: r2(at - 0.12), actor: 'ni', do: 'squash', amount: 0.12, dur: 0.12 }, { at, actor: 'ni', do: 'hop', amount: h, dur: r2(0.3 + h * 0.015) })
      b.s(at, 'boing')
    }
    b.f({ at: 1.95, kind: 'pop', actor: 'ni', emoji: '❓', scale: 0.7, dur: 0.35, dx: 8 })
    b.f({ at: 2.55, kind: 'sweat', actor: 'ni', dur: 0.4 })
    // 抱著樹幹爬兩步
    const CLIMB = 2.7
    const HUGX = r1(TX + 7)
    b.m({ at: CLIMB, actor: 'ni', do: 'moveTo', to: { x: HUGX, y: r1(gy(S) - 5) }, dur: 0.2, ease: 'out' })
    b.m({ at: r2(CLIMB + 0.3), actor: 'ni', do: 'moveTo', to: { x: HUGX, y: r1(gy(S) - 10) }, dur: 0.2, ease: 'out' })
    b.s(CLIMB, 'tap').s(r2(CLIMB + 0.3), 'tap')
    // 咻地滑下來，一屁股坐地
    const SLIDE = r2(CLIMB + 0.65)
    b.m(ns(SLIDE, 'surprised'), { at: SLIDE, actor: 'ni', do: 'moveTo', to: { x: HUGX, y: gy(S) }, dur: 0.25, ease: 'in' })
    b.s(SLIDE, 'slide')
    const SIT = r2(SLIDE + 0.25)
    b.m(ns(SIT, 'dizzy'))
    b.s(SIT, 'bonk')
    b.f({ at: SIT, kind: 'puff', actor: 'ni', n: 4, dur: 0.4 })
    // 站起來走回來，又指著球
    const UP = r2(SIT + 0.45)
    b.m(ns(UP, 'walk'), { at: UP, actor: 'ni', do: 'moveTo', to: { x: WX, y: gy(S) }, dur: 0.35, ease: 'out' })
    // 氣得跳腳，再指著球
    const STOMP = r2(UP + 0.35)
    b.m(ns(STOMP, 'stomp'), { at: STOMP, actor: 'ni', do: 'hop', amount: 3.5, dur: 0.22 }, { at: r2(STOMP + 0.25), actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: r2(STOMP + 0.02), kind: 'puff', actor: 'ni', n: 3, dur: 0.35 })
    b.s(r2(STOMP + 0.2), 'bonk')
    const PT = r2(STOMP + 0.5)
    b.m(ns(PT, 'point'), { at: PT, actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.say(0.75, '好高！他跳，跳不上去！')
    return scene({
      duration: r2(PT + 0.6),
      bg: BG,
      actors: [...FENCES, tree(), ni('point', NX), ball(BALL_T)],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是竹子！竹子變高，他上去了！——他腳下的土裂開，冒出一根竹筍把他頂開；竹筍變成一根小竹子；他跳上竹子頂端，
  // 竹子一節一節變高，把他頂到樹頂；他的左拳一把抓住球（E1）
  'climb:竹': (() => {
    const b = new Bag()
    const K0 = BAM0 / BAM
    // 竹筍從他腳下冒出來，把他頂開
    b.f({ at: 0.1, kind: 'burst', x: BX, y: 72, emoji: 'prop:dirt', n: 4, scale: 0.6, dur: 0.45 })
    b.m({ at: 0.1, actor: 'shoot', do: 'pop', dur: 0.2 })
    b.s(0.1, 'crack')
    b.m(ns(0.12, 'surprised'), { at: 0.12, actor: 'ni', do: 'moveTo', to: { x: r1(BX + 26), y: gy(S) }, dur: 0.4, arc: 8, ease: 'out' })
    // 竹筍變成小竹子
    const SPROUT = 0.4
    b.m({ at: SPROUT, actor: 'shoot', do: 'vanish', dur: 0.01 }, { at: SPROUT, actor: 'bam', do: 'pop', dur: 0.15 },
      { at: SPROUT, actor: 'bam', do: 'scaleTo', amount: K0, dur: 0.01 }, fatBam(SPROUT))
    b.f({ at: SPROUT, kind: 'burst', x: BX, y: 60, emoji: '✨', n: 6, scale: 0.8, dur: 0.45 })
    b.s(SPROUT, 'boing')
    b.f({ at: 0.75, kind: 'pop', actor: 'ni', emoji: '❗', scale: 0.7, dur: 0.35 })
    // 跳上竹子頂端
    const ON = 1.05
    const onTop = (k: number, happy = false): Vec => ({ x: bamX(k), y: standY(S, bamTop(k, happy)) })
    b.m(ns(ON, 'happy'), { at: ON, actor: 'ni', do: 'moveTo', to: onTop(K0, true), dur: 0.35, arc: 6, ease: 'out' })
    b.s(ON, 'whoosh')
    // 一節一節變高
    const steps = [r2((BAM0 + (BAM - BAM0) / 3) / BAM), r2((BAM0 + (2 * (BAM - BAM0)) / 3) / BAM), 1]
    let k = K0
    steps.forEach((k1, i) => {
      const at = r2(1.55 + i * 0.4)
      b.m({ at, actor: 'bam', do: 'scaleTo', amount: k1 / k, dur: 0.3, ease: 'back' }, { at, actor: 'ni', do: 'moveTo', to: onTop(k1), dur: 0.3, ease: 'back' })
      b.s(at, 'boing')
      if (i === 0) b.m(ns(at, 'surprised'))
      k = k1
    })
    b.c(frame(1.5, 0.9, TOPF))
    // 到了！左拳抓住球
    const GRAB = 2.85
    b.m(ns(GRAB, 'happy'), { at: GRAB, actor: 'ni', do: 'moveTo', to: onTop(1, true), dur: 0.08 }, { at: GRAB, actor: 'ni', do: 'squash', amount: -0.08, dur: 0.2 })
    const F = onGround(HX, S, ...FIST, false, bamTop(1))
    b.m({ at: GRAB, actor: 'ball', do: 'moveTo', to: F, dur: 0.1 })
    b.f({ at: GRAB, kind: 'burst', x: F.x, y: F.y, emoji: '✨', n: 7, scale: 0.8, dur: 0.5 })
    b.s(GRAB, 'cheer')
    b.f({ at: r2(GRAB + 0.1), kind: 'burst', x: BALL_T.x, y: BALL_T.y, emoji: '🍃', n: 4, scale: 0.6, dur: 0.45 })
    // 舉著球得意地抖兩下
    for (const at of [3.3, 3.75]) {
      b.m({ at, actor: 'ni', do: 'hop', amount: 2, dur: 0.22 }, { at, actor: 'ball', do: 'hop', amount: 2, dur: 0.22 })
    }
    b.say(0.55, '是竹子！竹子變高，他上去了！')
    return scene({
      duration: 4.25,
      bg: BG,
      actors: W1(
        { id: 'bam', emoji: 'prop:bamboo-clump', x: BX, y: gy(BW), size: BW, hidden: true },
        { id: 'shoot', emoji: 'prop:bamboo-shoot', x: BX, y: gy(16), size: 16, hidden: true },
      ),
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是蛇！蛇笑了，他們都下來了！——花花的蛇從左邊游過來，站起來、拉得又細又高貼著樹幹；他抱著蛇一步一步爬上去，快到了；
  // 他的手搔到蛇的下巴，蛇笑到扭來扭去，整根軟掉；他和蛇一起掉下來，他趴地，蛇在他背上打成蝴蝶結、頭暈；蛇解開溜走，他站起來（W1）
  'climb:蛇': (() => {
    const b = new Bag()
    const SK = 36
    const SKX = 26
    /** 他在蛇的右邊，舉高的左拳碰得到蛇的下巴 */
    const CX2 = 54
    /** 拉高成幾倍（寬變 1／TALL） */
    const TALL = 1.75
    /** 單獨的蛇頭（snake-head／snake-sing，翻面朝右看著他）：蓋在拉長的蛇身頂端 */
    const HS = 15
    /** 蛇還沒站起來時，牠自己的頭（翻面：圖的 u 0.8、v 0.25） */
    const HEAD0: Vec = { x: r1(SKX + 0.3 * SK), y: r1(77 + (0.25 - 0.92) * SK) }
    /** 站起來以後蛇頭在這裡（蓋住拉長的蛇身自己的頭）：他爬到頂時，臉的左邊（兩個頭左右錯開，不疊在一起） */
    const HEAD_T: Vec = { x: r1(SKX + (0.3 * SK) / TALL), y: r1(77 + (0.25 - 0.92) * SK * TALL) }
    // 游過來（朝右）
    b.m({ at: 0.1, actor: 'sk', do: 'pop', dur: 0.01 }, { at: 0.1, actor: 'sk', do: 'moveTo', to: { x: SKX, y: gy(SK) }, dur: 0.5, ease: 'out' })
    for (const [i, at] of [0.1, 0.27, 0.44].entries()) b.m({ at, actor: 'sk', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.16 })
    b.s(0.1, 'whoosh')
    b.m(ns(0.45, 'surprised'), { at: 0.45, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    // 站起來、拉得又細又高，頭抬到他頭的左邊
    const RISE = 0.75
    b.m({ at: RISE, actor: 'sk', do: 'stretchTo', amount: r2(1 / TALL), dur: 0.4, ease: 'back' })
    b.m({ at: RISE, actor: 'skh', do: 'pop', dur: 0.01 }, { at: RISE, actor: 'skh', do: 'moveTo', to: HEAD_T, dur: 0.4, ease: 'back' })
    b.s(RISE, 'boing')
    // 抓著蛇一步一步爬上去
    const feet = [68, 63, 58]
    const CL = 1.15
    feet.forEach((f, i) => {
      const at = r2(CL + i * 0.25)
      b.m({ at, actor: 'ni', do: 'moveTo', to: { x: CX2, y: standY(S, f) }, dur: 0.2, ease: 'out' }, { at, actor: 'ni', do: 'squash', amount: -0.08, dur: 0.18 })
      b.m({ at, actor: 'skh', do: 'squash', amount: 0.08, dur: 0.18 })
      b.s(at, 'tap')
    })
    b.m(ns(CL, 'happy'))
    b.c(frame(1.2, 0.6, { z: 1.4, c: { x: 64, y: 48 } }))
    // 左手搔到蛇的下巴：蛇笑到扭來扭去（他跟著晃）
    const TICKLE = 2.0
    b.m({ at: TICKLE, actor: 'skh', do: 'swap', emoji: 'prop:snake-sing' })
    b.f({ at: r2(TICKLE + 0.05), kind: 'pop', x: r1(HEAD_T.x - 13), y: r1(HEAD_T.y + 4), emoji: '😆', scale: 1.0, dur: 0.6 })
    for (let at = TICKLE, i = 0; at < TICKLE + 0.6; at = r2(at + 0.12), i++) {
      const k = i % 2 ? -1 : 1
      b.m({ at, actor: 'sk', do: 'tilt', amount: 3 * k, dur: 0.11 }, { at, actor: 'skh', do: 'tilt', amount: 14 * k, dur: 0.11 },
        { at, actor: 'ni', do: 'tilt', amount: 4 * k, dur: 0.11 })
    }
    b.s(TICKLE, 'hic').s(r2(TICKLE + 0.25), 'hic').s(r2(TICKLE + 0.5), 'hic')
    b.m(ns(r2(TICKLE + 0.35), 'surprised'))
    b.f({ at: r2(TICKLE + 0.4), kind: 'sweat', actor: 'ni', dur: 0.4 })
    // 整根軟掉，一起掉下來
    const DROP = r2(TICKLE + 0.7)
    b.m({ at: DROP, actor: 'sk', do: 'stretchTo', amount: TALL, dur: 0.25, ease: 'in' })
    b.m({ at: DROP, actor: 'skh', do: 'moveTo', to: HEAD0, dur: 0.25, ease: 'in' })
    b.m({ at: DROP, actor: 'ni', do: 'moveTo', to: { x: CX2, y: gy(S) }, dur: 0.28, ease: 'in' })
    b.s(DROP, 'whoosh')
    const FLAT = r2(DROP + 0.28)
    b.m(ns(FLAT, 'flat'))
    b.s(FLAT, 'bonk')
    b.c({ at: FLAT, dur: 0.25, do: 'shake', amount: 0.6 }, frame(r2(FLAT - 0.1), 0.4, CW))
    // 蛇在他背上打成蝴蝶結、頭暈
    const KNOT = r2(FLAT + 0.1)
    b.m({ at: KNOT, actor: 'skh', do: 'vanish', dur: 0.01 })
    b.m({ at: KNOT, actor: 'sk', do: 'swap', emoji: 'prop:snake-knot' }, { at: KNOT, actor: 'sk', do: 'flip' },
      { at: KNOT, actor: 'sk', do: 'moveTo', to: { x: CX2, y: standY(SK, feetOn(67, SK)) }, dur: 0.2, ease: 'out' })
    b.f({ at: KNOT, kind: 'burst', x: CX2, y: 60, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.35 })
    b.s(KNOT, 'poof')
    // 蛇解開，溜走
    const OFF = r2(KNOT + 0.85)
    b.m({ at: OFF, actor: 'sk', do: 'swap', emoji: 'prop:snake-flower' }, { at: OFF, actor: 'sk', do: 'moveTo', to: { x: r1(SKX - 6), y: gy(SK) }, dur: 0.15 },
      { at: r2(OFF + 0.2), actor: 'sk', do: 'moveTo', to: { x: -30, y: gy(SK) }, dur: 0.55, ease: 'in' })
    b.s(r2(OFF + 0.2), 'whoosh')
    // 他站起來，走回來指著球
    const UP = r2(OFF + 0.35)
    b.m(ns(UP, 'dizzy'), { at: UP, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    const BACK = r2(UP + 0.4)
    b.m(ns(BACK, 'walk'), { at: BACK, actor: 'ni', do: 'moveTo', to: { x: WX, y: gy(S) }, dur: 0.4, ease: 'out' })
    // 往右走要翻面，站定再轉回來
    b.m({ at: BACK, actor: 'ni', do: 'flip' }, { at: r2(BACK + 0.39), actor: 'ni', do: 'flip' })
    b.m(ns(r2(BACK + 0.4), 'point'), { at: r2(BACK + 0.45), actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.say(1.1, '是蛇！蛇笑了，他們都下來了！')
    return scene({
      duration: r2(BACK + 1.05),
      bg: BG,
      actors: W1({ id: 'sk', emoji: 'prop:snake-flower', x: -20, y: gy(SK), size: SK, flip: true, hidden: true },
        { id: 'skh', emoji: 'prop:snake-head', ...HEAD0, size: HS, float: true, flip: true, hidden: true }),
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是牛！牛去吃草了，他下來了！——乳牛從右邊走進來、停一下，再走到樹下；他爬上牛背、踮腳伸手，指尖碰到球、球晃一下；
  // 牛看見右邊冒出來的草，轉身走過去吃——他還站在半空中，往下一看，咚！趴地；牛吃完走掉，他站起來（W1）
  'climb:牛': (() => {
    const b = new Bag()
    const CS = 38
    const CX = 72
    const CG = gy(CS)
    /** 牛走路：一步一頓 */
    const plod = (t0: number, x0: number, x1: number, n: number, gap = 0.2) => {
      for (let i = 0; i < n; i++) {
        const at = r2(t0 + i * gap)
        b.m({ at, actor: 'cow', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / n), y: CG }, dur: r2(gap - 0.02), ease: 'linear' },
          { at, actor: 'cow', do: 'hop', amount: 1.5, dur: r2(gap - 0.02) })
        b.s(r2(at + gap - 0.04), 'tap')
      }
      return r2(t0 + n * gap)
    }
    // 走進來，停一下（右邊空的地方）
    b.m({ at: 0.1, actor: 'cow', do: 'pop', dur: 0.01 })
    plod(0.1, 190, 118, 3, 0.15)
    b.m({ at: 0.6, actor: 'cow', do: 'tilt', amount: 6, dur: 0.3 })
    b.m(ns(0.55, 'surprised'), { at: 0.55, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    // 走到樹下
    plod(0.95, 118, CX, 4, 0.18)
    // 他爬上牛背
    const BACK = onGround(CX, CS, 0.5, 0.3)
    /** 拳頭正好在球的下面 */
    const HX0 = r1(BALL_T.x + 12)
    const UP = 1.75
    b.m(ns(UP, 'happy'), { at: UP, actor: 'ni', do: 'moveTo', to: { x: HX0, y: standY(S, feetOn(BACK.y, S) + HAPPY_DROP) }, dur: 0.35, arc: 6, ease: 'out' })
    b.s(UP, 'whoosh')
    b.m({ at: r2(UP + 0.35), actor: 'cow', do: 'squash', amount: 0.08, dur: 0.2 })
    b.c(frame(1.7, 0.5, { z: 1.25, c: { x: 78, y: 43 } }))
    // 踮腳伸手：一跳，指尖碰到球，球晃一下
    const TOUCH = 2.3
    b.m({ at: r2(TOUCH - 0.15), actor: 'ni', do: 'squash', amount: 0.1, dur: 0.12 }, { at: TOUCH, actor: 'ni', do: 'hop', amount: 9, dur: 0.36 })
    b.m({ at: r2(TOUCH + 0.17), actor: 'ball', do: 'tilt', amount: 20, dur: 0.35 }, { at: r2(TOUCH + 0.17), actor: 'ball', do: 'hop', amount: 1.5, dur: 0.2 })
    b.s(r2(TOUCH + 0.17), 'tap')
    // 牛看見草
    const GRASS: Vec = { x: 122, y: gy(13) }
    b.m({ at: 2.2, actor: 'grass', do: 'pop', dur: 0.25 })
    const SEE = 2.55
    b.f({ at: SEE, kind: 'pop', actor: 'cow', emoji: '❤️', scale: 0.9, dur: 0.45, dx: -22, dy: 6 })
    b.s(SEE, 'blip')
    // 轉身走過去吃：他還站在半空中
    const GO = 2.85
    b.m({ at: GO, actor: 'cow', do: 'flip' })
    const AT_GRASS = plod(GO, CX, 108, 3, 0.17)
    b.m({ at: AT_GRASS, actor: 'cow', do: 'swap', emoji: 'prop:cow-drink' })
    for (let at = r2(AT_GRASS + 0.1), i = 0; at < AT_GRASS + 1.3; at = r2(at + 0.25), i++) {
      b.m({ at, actor: 'cow', do: 'squash', amount: i % 2 ? -0.05 : 0.07, dur: 0.22 })
      if (i % 2 === 0) b.s(at, 'gulp')
    }
    b.m({ at: r2(AT_GRASS + 1.1), actor: 'grass', do: 'scaleTo', amount: 0.2, dur: 0.3 }, { at: r2(AT_GRASS + 1.4), actor: 'grass', do: 'vanish', dur: 0.01 })
    // 往下一看——咚！
    const LOOK = r2(GO + 0.45)
    b.m(ns(LOOK, 'surprised'), { at: LOOK, actor: 'ni', do: 'shake', amount: 0.6, dur: 0.3 })
    b.f({ at: LOOK, kind: 'sweat', actor: 'ni', dur: 0.4 })
    const FALL = r2(LOOK + 0.4)
    b.m({ at: FALL, actor: 'ni', do: 'moveTo', to: { x: HX0, y: gy(S) }, dur: 0.28, ease: 'in' })
    const FLAT = r2(FALL + 0.28)
    b.m(ns(FLAT, 'flat'))
    b.s(FLAT, 'bonk')
    b.c({ at: FLAT, dur: 0.25, do: 'shake', amount: 0.6 }, frame(r2(FLAT - 0.15), 0.45, CW))
    // 牛吃完走掉；他站起來，走回來指著球
    const LEAVE = r2(AT_GRASS + 1.45)
    plod(LEAVE, 108, 200, 4, 0.16)
    const STAND = r2(FLAT + 0.55)
    b.m(ns(STAND, 'dizzy'), { at: STAND, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(STAND + 0.05), kind: 'dizzy', actor: 'ni', dur: 0.5 })
    const BACKW = r2(STAND + 0.5)
    b.m(ns(BACKW, 'walk'), { at: BACKW, actor: 'ni', do: 'moveTo', to: { x: WX, y: gy(S) }, dur: 0.25, ease: 'out' })
    b.m(ns(r2(BACKW + 0.25), 'point'), { at: r2(BACKW + 0.3), actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.say(1.4, '是牛！牛去吃草了，他下來了！')
    return scene({
      duration: Math.max(r2(BACKW + 0.95), r2(LEAVE + 0.75)),
      bg: BG,
      actors: W1(
        { id: 'grass', emoji: '🌿', ...GRASS, size: 13, hidden: true },
        { id: 'cow', emoji: 'prop:cow-full', x: 190, y: CG, size: CS, hidden: true },
      ),
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 他有球了！汪汪也想要！——竹子縮回地下，把他放回地上；他高舉著球得意；汪汪從右邊跑進來，眼睛變星星、想著那顆球；
  // 他轉過去、抱緊球；汪汪趴低屁股翹高「來玩嘛」、汪汪叫，他發抖（W2）
  got: (() => {
    const b = new Bag()
    // 竹子縮回地下，他跟著下來
    b.m(fatBam(0))
    const DOWN = 0.1
    const KEND = 0.04
    b.m({ at: DOWN, actor: 'bam', do: 'scaleTo', amount: KEND, dur: 0.6, ease: 'inOut' },
      { at: DOWN, actor: 'ni', do: 'moveTo', to: { x: HX, y: standY(S, bamTop(KEND)) }, dur: 0.6, ease: 'inOut' },
      { at: DOWN, actor: 'ball', do: 'moveTo', to: onGround(HX, S, ...FIST, false, bamTop(KEND)), dur: 0.6, ease: 'inOut' })
    b.s(DOWN, 'slide')
    const LAND = r2(DOWN + 0.6)
    b.m({ at: LAND, actor: 'bam', do: 'vanish', dur: 0.01 }, { at: LAND, actor: 'ni', do: 'moveTo', to: { x: HX, y: gy(S) }, dur: 0.05 },
      { at: LAND, actor: 'ball', do: 'moveTo', to: onGround(HX, S, ...FIST), dur: 0.05 })
    b.f({ at: LAND, kind: 'puff', actor: 'ni', n: 4, dur: 0.4 })
    b.c(frame(0.15, 0.7, C2))
    // 舉著球得意
    const YAY = r2(LAND + 0.1)
    b.m({ at: YAY, actor: 'ni', do: 'hop', amount: 4, dur: 0.3 }, { at: YAY, actor: 'ball', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: YAY, kind: 'burst', actor: 'ni', emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    b.s(YAY, 'cheer')
    // 汪汪跑進來
    const RUN = 1.35
    b.m({ at: RUN, actor: 'dog', do: 'pop', dur: 0.01 })
    trot(b, RUN, PX2, 0.5)
    const STOP = r2(RUN + 0.5)
    b.m(ds(STOP, 'puppy-drool'), { at: STOP, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(STOP + 0.1), kind: 'bubble', actor: 'dog', emoji: '⚽', scale: 1.2, dur: 1.0, dx: 4 })
    b.s(STOP, 'blip')
    // 他轉過去，抱緊球
    const TURN = r2(STOP + 0.25)
    b.m({ at: TURN, actor: 'ni', do: 'flip' }, ns(TURN, 'surprised'), { at: TURN, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 },
      { at: TURN, actor: 'ball', do: 'moveTo', to: onGround(HX, S, ...FIST, true), dur: 0.05 })
    b.f({ at: r2(TURN + 0.02), kind: 'pop', actor: 'ni', emoji: '❗', scale: 0.7, dur: 0.35 })
    const HUG = r2(TURN + 0.45)
    b.m(ns(HUG, 'scared'), { at: HUG, actor: 'ball', do: 'moveTo', to: scaredBall(), dur: 0.15, ease: 'out' })
    b.f({ at: r2(HUG + 0.1), kind: 'sweat', actor: 'ni', dur: 0.5 })
    // 來玩嘛！
    const BOW = r2(HUG + 0.2)
    b.m(ds(BOW, 'puppy-bow'))
    bark(b, r2(BOW + 0.05))
    wag(b, r2(BOW + 0.3), r2(BOW + 1.0), 6)
    bark(b, r2(BOW + 0.75))
    b.say(0.8, '他有球了！汪汪也想要！')
    return scene({
      duration: Math.max(r2(BOW + 1.1), 3.75),
      bg: BG,
      actors: [...FENCES, tree(), { id: 'bam', emoji: 'prop:bamboo-clump', x: BX, y: gy(BW), size: BW }, dog('puppy-run', 178, { hidden: true }),
        { ...ni('happy', HX), y: standY(S, bamTop(1)) }, ball(onGround(HX, S, ...FIST, false, bamTop(1)))],
      ...b.out(),
      camera: [start(TOPF), ...b.out().camera],
    })
  })(),

  // 是木頭！汪汪把木頭拉走了！——砰！他變成一根木頭（臉在左、黃圍巾在右）；汪汪聞一聞，咬住木頭的右端；
  // 往後拉：皺眉用力、後腿蹬地揚起灰（木頭只動一點點），再用力——木頭被一路拖過去一大段；汪汪鬆口、一屁股跌坐；
  // 砰！他變回來頭暈，球從煙裡彈出來，汪汪坐好（E）
  'hide:木': (() => {
    const b = new Bag()
    const JUTSU = 0.15
    b.m(ns(0.05, 'sign'))
    poof(b, JUTSU, { x: HX, y: 58 })
    b.m(ns(JUTSU, 'log'), { at: JUTSU, actor: 'ni', do: 'flip' }, { at: JUTSU, actor: 'ball', do: 'vanish', dur: 0.01 })
    /** log 右端的木頭切面在圖的 u 0.9、v 0.75（汪汪咬這裡） */
    const end = (x: number) => onGround(x, S, 0.9, 0.75)
    /** 汪汪的嘴對著木頭右端時，汪汪站的位置 */
    const biteX = (x: number) => r1(end(x).x + 0.25 * PE)
    b.f({ at: 0.55, kind: 'sweat', actor: 'ni', dx: -12, dy: 10, dur: 0.5 })
    // 汪汪聞一聞
    b.m(ds(0.4, 'puppy-sniff'))
    trot(b, 0.4, r1(biteX(HX) + 3), 0.35)
    b.m({ at: 0.85, actor: 'dog', do: 'squash', amount: 0.08, dur: 0.2 })
    b.s(0.85, 'bubble')
    // 一口咬住
    const BITE = 1.1
    b.m(ds(BITE, 'puppy-bark'), { at: BITE, actor: 'dog', do: 'moveTo', to: { x: biteX(HX), y: PG }, dur: 0.1 })
    b.s(BITE, 'crack')
    b.f({ at: r2(BITE + 0.05), kind: 'pop', actor: 'ni', emoji: '❗', dx: -12, dy: 8, scale: 0.7, dur: 0.35 })
    // 皺眉用力往後拉、後腿蹬地揚灰：木頭只動一點點（兩下）
    let lx = HX
    const heave = (at: number, dx: number) => {
      lx = r1(lx + dx)
      b.m(ds(at, 'puppy-grumpy'), { at, actor: 'dog', do: 'moveTo', to: { x: biteX(lx), y: PG }, dur: 0.25, ease: 'out', anticipate: 1.5 },
        { at, actor: 'dog', do: 'tilt', amount: -16, dur: 0.4 }, { at, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.3 },
        { at, actor: 'ni', do: 'moveTo', to: { x: lx, y: gy(S) }, dur: 0.25, ease: 'out' }, { at, actor: 'ni', do: 'tilt', amount: 5, dur: 0.25 })
      b.f({ at: r2(at + 0.05), kind: 'burst', x: r1(biteX(lx) + 0.35 * PE), y: 74, emoji: 'prop:dirt', n: 5, scale: 0.9, dur: 0.45 })
      b.s(at, 'slide')
    }
    heave(1.5, 3)
    heave(1.95, 3)
    // 再用力——木頭一路被拖過去
    const DRAG = 2.4
    const DRAG_D = 0.45
    lx = EX
    b.m(ds(DRAG, 'puppy-bark'), { at: DRAG, actor: 'dog', do: 'moveTo', to: { x: biteX(EX), y: PG }, dur: DRAG_D, ease: 'out' },
      { at: DRAG, actor: 'ni', do: 'moveTo', to: { x: EX, y: gy(S) }, dur: DRAG_D, ease: 'out' })
    for (let i = 0; i < 3; i++) {
      const at = r2(DRAG + i * 0.13)
      b.m({ at, actor: 'ni', do: 'hop', amount: 1.5, dur: 0.12 }, { at, actor: 'dog', do: 'hop', amount: 1.5, dur: 0.12 })
      b.f({ at, kind: 'puff', x: r1(HX + 6 + i * 9), y: 75, n: 3, dur: 0.4 })
    }
    b.s(DRAG, 'whoosh').s(r2(DRAG + 0.1), 'slide')
    // 鬆口，一屁股跌坐
    const PLOP = r2(DRAG + DRAG_D)
    b.m(ds(PLOP, 'puppy-shock'), { at: PLOP, actor: 'dog', do: 'moveTo', to: { x: r1(PXE + 4), y: PG }, dur: 0.2, arc: 4, ease: 'out' },
      { at: PLOP, actor: 'dog', do: 'tilt', amount: -20, dur: 0.35 })
    b.s(r2(PLOP + 0.2), 'plop')
    b.f({ at: r2(PLOP + 0.2), kind: 'puff', actor: 'dog', n: 4, dur: 0.4 })
    // 砰！變回來
    backToE(b, r2(PLOP + 0.35))
    const SIT = r2(PLOP + 0.75)
    b.m(ds(SIT, 'puppy-sit'), { at: SIT, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 }, { at: SIT, actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, dur: 0.2 })
    wag(b, r2(SIT + 0.25), r2(SIT + 0.85), 4)
    b.say(0.55, '是木頭！汪汪把木頭拉走了！')
    return scene({
      duration: r2(SIT + 0.85),
      bg: BG,
      actors: W2(),
      ...b.out(),
      camera: [start(C2), ...b.out().camera],
    })
  })(),

  // 是岩石！汪汪坐上去，屁來了！——砰！他變成一顆大岩石，只露兩顆大眼睛；汪汪聞一聞，跳上去坐好、扭一扭；
  // 岩石憋到發紅、抖——噗！左邊噴出一大團屁，岩石往右跳、汪汪被衝上天，轉一圈掉下來；砰！他變回來頭暈（E）
  'hide:岩': (() => {
    const b = new Bag()
    const RS = 30
    const RE = eff(RS)
    const ES = 12
    const EE = eff(ES)
    /** 岩石在 x 時，兩顆眼睛（eyes 的內容中心在 v 0.72）的位置 */
    const eyesOn = (x: number, dx = 0): Vec => ({ x: r1(x + dx), y: r1(onGround(x, RS, 0.5, 0.55).y - (0.72 - 0.5) * EE) })
    const JUTSU = 0.15
    b.m(ns(0.05, 'sign'))
    poof(b, JUTSU, { x: HX, y: 58 })
    b.m({ at: JUTSU, actor: 'ni', do: 'vanish', dur: 0.01 }, { at: JUTSU, actor: 'ball', do: 'vanish', dur: 0.01 },
      { at: JUTSU, actor: 'rock', do: 'pop', dur: 0.01 }, { at: JUTSU, actor: 'eyes', do: 'pop', dur: 0.01 })
    // 眼睛左看右看
    b.m({ at: 0.55, actor: 'eyes', do: 'moveTo', to: eyesOn(HX, -1.5), dur: 0.12 }, { at: 0.8, actor: 'eyes', do: 'moveTo', to: eyesOn(HX, 1.5), dur: 0.12 })
    // 汪汪聞一聞
    b.m(ds(0.45, 'puppy-sniff'))
    const SNIFFX = r1(HX + 0.46 * RE + 0.25 * PE)
    trot(b, 0.45, SNIFFX, 0.4)
    for (const at of [0.95, 1.2]) b.m({ at, actor: 'dog', do: 'squash', amount: 0.08, dur: 0.2 })
    b.s(0.95, 'bubble')
    b.f({ at: 1.05, kind: 'sweat', actor: 'rock', dx: -4, dur: 0.45 })
    // 跳上去坐好
    const TOP = feetOn(onGround(HX, RS, 0.5, 0.27).y, P)
    const JUMP = 1.55
    b.m(ds(JUMP, 'puppy'), { at: JUMP, actor: 'dog', do: 'moveTo', to: { x: r1(HX + 2), y: standY(P, TOP) }, dur: 0.35, arc: 8, ease: 'out' })
    b.s(JUMP, 'whoosh')
    const SAT = r2(JUMP + 0.35)
    b.m(ds(SAT, 'puppy-sit'), { at: SAT, actor: 'rock', do: 'squash', amount: 0.14, dur: 0.25 }, { at: SAT, actor: 'eyes', do: 'scaleTo', amount: 1.3, dur: 0.15, ease: 'back' },
      { at: SAT, actor: 'eyes', do: 'moveTo', to: { x: eyesOn(HX).x, y: r1(eyesOn(HX).y + 1) }, dur: 0.15 })
    b.s(SAT, 'plop')
    // 扭一扭屁股
    for (const [i, at] of [2.15, 2.4, 2.65].entries()) b.m({ at, actor: 'dog', do: 'tilt', amount: i % 2 ? -9 : 9, dur: 0.22 })
    // 憋到發紅、抖
    const RED = 2.7
    b.m({ at: RED, actor: 'rock', do: 'tint', filter: 'sepia(0.5) saturate(3) hue-rotate(-30deg)' })
    for (let at = RED, i = 0; at < RED + 0.75; at = r2(at + 0.1), i++) {
      const a = 0.3 + i * 0.07
      b.m({ at, actor: 'rock', do: 'shake', amount: a, dur: 0.09 }, { at, actor: 'eyes', do: 'shake', amount: a, dur: 0.09 }, { at, actor: 'dog', do: 'shake', amount: a, dur: 0.09 })
    }
    b.f({ at: RED, kind: 'sweat', actor: 'rock', dx: -4, dur: 0.6 })
    // 噗！
    const PFF = 3.5
    b.f({ at: PFF, kind: 'burst', x: r1(HX - 0.45 * RE - 4), y: 66, emoji: 'prop:fart-cloud', n: 1, scale: 2.6, dur: 0.8 })
    b.f({ at: r2(PFF + 0.05), kind: 'stink', x: r1(HX - 0.45 * RE - 4), y: 62, dur: 0.8 })
    b.s(PFF, 'deflate')
    b.c({ at: PFF, dur: 0.3, do: 'shake', amount: 0.8 })
    b.m({ at: PFF, actor: 'rock', do: 'tint', filter: '' })
    b.m({ at: PFF, actor: 'rock', do: 'moveTo', to: { x: EX, y: gy(RS) }, dur: 0.4, arc: 8, ease: 'out' },
      { at: PFF, actor: 'eyes', do: 'moveTo', to: eyesOn(EX), dur: 0.4, arc: 8, ease: 'out' }, { at: PFF, actor: 'eyes', do: 'scaleTo', amount: r2(1 / 1.3), dur: 0.2 })
    b.m(ds(PFF, 'puppy-shock'), { at: PFF, actor: 'dog', do: 'moveTo', to: { x: 114, y: 30 }, dur: 0.4, ease: 'out' }, { at: PFF, actor: 'dog', do: 'spin', times: 1, dur: 0.75, pivot: 'center' })
    b.s(PFF, 'whoosh')
    const DOWN = r2(PFF + 0.42)
    b.m({ at: DOWN, actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, dur: 0.35, ease: 'in' })
    b.s(r2(DOWN + 0.35), 'bonk')
    b.f({ at: r2(DOWN + 0.38), kind: 'dizzy', actor: 'dog', dur: 0.6 })
    // 砰！變回來
    const BACK = r2(PFF + 0.6)
    b.m({ at: BACK, actor: 'rock', do: 'vanish', dur: 0.01 }, { at: BACK, actor: 'eyes', do: 'vanish', dur: 0.01 }, { at: BACK, actor: 'ni', do: 'flip' })
    backToE(b, BACK)
    const SIT = r2(DOWN + 0.6)
    b.m(ds(SIT, 'puppy-sit'), { at: SIT, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    wag(b, r2(SIT + 0.25), r2(SIT + 0.85), 4)
    b.say(0.55, '是岩石！汪汪坐上去，屁來了！')
    return scene({
      duration: r2(SIT + 0.85),
      bg: BG,
      actors: W2(
        { id: 'rock', emoji: 'prop:rock', x: HX, y: gy(RS), size: RS, hidden: true },
      ).concat([{ id: 'eyes', emoji: 'prop:eyes', ...eyesOn(HX), size: ES, float: true, hidden: true }]),
      ...b.out(),
      camera: [start(C2), ...b.out().camera],
    })
  })(),

  // 是葉子！風來了，他飛到樹上了！——砰！他變成一片大葉子，只露兩顆大眼睛；汪汪聞一聞；一陣風從左邊來，
  // 葉子飄呀飄，一路飄到樹頂，卡在剛才卡球的地方；汪汪跑到樹下對著上面叫；葉子左右擺著落下來，砰！他變回來頭暈（E）
  'hide:葉': (() => {
    const b = new Bag()
    const LS = 30
    const LE = eff(LS)
    const ES = 11
    const EE = eff(ES)
    /** 葉子（float）中心在 p 時，眼睛放在葉子的 u 0.5、v 0.45 */
    const eyesOn = (p: Vec): Vec => ({ x: p.x, y: r1(p.y - 0.05 * LE - (0.72 - 0.5) * EE) })
    const L0: Vec = { x: HX, y: r1(GROUND_LINE - (0.959 - 0.5) * LE) }
    const leafTo = (at: number, p: Vec, dur: number, rot: number, ease: Move['ease'] = 'inOut') => {
      b.m({ at, actor: 'leaf', do: 'moveTo', to: p, dur, ease }, { at, actor: 'leaf', do: 'rotateTo', amount: rot, dur },
        { at, actor: 'eyes', do: 'moveTo', to: eyesOn(p), dur, ease })
    }
    const JUTSU = 0.15
    b.m(ns(0.05, 'sign'))
    poof(b, JUTSU, { x: HX, y: 58 })
    b.m({ at: JUTSU, actor: 'ni', do: 'vanish', dur: 0.01 }, { at: JUTSU, actor: 'ball', do: 'vanish', dur: 0.01 },
      { at: JUTSU, actor: 'leaf', do: 'pop', dur: 0.01 }, { at: JUTSU, actor: 'eyes', do: 'pop', dur: 0.01 })
    // 汪汪聞一聞
    b.m(ds(0.45, 'puppy-sniff'))
    trot(b, 0.45, r1(HX + 0.3 * LE + 0.25 * PE), 0.4)
    for (const at of [0.95, 1.2]) b.m({ at, actor: 'dog', do: 'squash', amount: 0.08, dur: 0.2 })
    b.s(0.95, 'bubble')
    b.f({ at: 1.0, kind: 'sweat', actor: 'leaf', dx: -4, dur: 0.45 })
    // 一陣風從左邊來
    const WIND = 1.45
    b.f({ at: WIND, kind: 'blow', x: 42, y: 50, to: { x: HX, y: 56 }, dur: 0.7, scale: 1.8 })
    b.f({ at: r2(WIND + 0.05), kind: 'burst', x: 52, y: 52, emoji: '🍂', n: 6, scale: 1.4, dur: 0.6 })
    b.f({ at: r2(WIND + 0.3), kind: 'burst', x: 70, y: 46, emoji: '🍃', n: 5, scale: 1.2, dur: 0.6 })
    b.s(WIND, 'whoosh')
    b.m(ds(r2(WIND + 0.2), 'puppy-shock'), { at: r2(WIND + 0.2), actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    // 飄呀飄，一路飄到樹頂
    b.c(frame(1.6, 0.6, { z: 1.3, c: { x: 80, y: 44 } }))
    const path: [Vec, number][] = [[{ x: 94, y: 48 }, 25], [{ x: 74, y: 38 }, -20], [{ x: 88, y: 32 }, 20], [{ x: BALL_T.x, y: 29 }, -10]]
    let rot = 0
    path.forEach(([p, r], i) => {
      leafTo(r2(1.65 + i * 0.35), p, 0.33, r - rot)
      rot = r
    })
    const STUCK = r2(1.65 + path.length * 0.35)
    b.m({ at: STUCK, actor: 'tree', do: 'tilt', amount: 2, dur: 0.3 })
    b.f({ at: STUCK, kind: 'burst', x: BALL_T.x, y: 22, emoji: '🍃', n: 5, scale: 0.7, dur: 0.5 })
    b.s(STUCK, 'bonk')
    // 汪汪跑到樹下對著上面叫
    b.m(ds(r2(STUCK - 0.4), 'puppy-bark'))
    trot(b, r2(STUCK - 0.4), 92, 0.35)
    bark(b, r2(STUCK + 0.1))
    bark(b, r2(STUCK + 0.45))
    // 左右擺著落下來
    const FALL = r2(STUCK + 0.6)
    const down: [Vec, number][] = [[{ x: 82, y: 32 }, 25], [{ x: 70, y: 46 }, -20], [{ x: EX, y: L0.y }, 0]]
    down.forEach(([p, r], i) => {
      leafTo(r2(FALL + i * 0.32), p, 0.3, r - rot)
      rot = r
    })
    b.c(frame(r2(FALL + 0.4), 0.5, C2))
    const LAND = r2(FALL + down.length * 0.32)
    b.m({ at: LAND, actor: 'leaf', do: 'vanish', dur: 0.01 }, { at: LAND, actor: 'eyes', do: 'vanish', dur: 0.01 }, { at: LAND, actor: 'ni', do: 'flip' })
    backToE(b, LAND)
    b.m(ds(r2(LAND + 0.1), 'puppy-sit'), { at: r2(LAND + 0.1), actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, dur: 0.35, arc: 3, ease: 'out' })
    wag(b, r2(LAND + 0.5), r2(LAND + 1.0), 4)
    b.say(0.6, '是葉子！風來了，他飛到樹上了！')
    return scene({
      duration: r2(LAND + 1.0),
      bg: BG,
      actors: W2().concat([
        { id: 'leaf', emoji: 'prop:leaf', ...L0, size: LS, float: true, pivot: 'center', hidden: true },
        { id: 'eyes', emoji: 'prop:eyes', ...eyesOn(L0), size: ES, float: true, hidden: true },
      ]),
      ...b.out(),
      camera: [start(C2), ...b.out().camera],
    })
  })(),

  // 他們一起玩球！球飛到樹上了！——汪汪用鼻子把球推過去；他醒過來、轉過去撿起球，輕輕丟給汪汪；汪汪跳起來用頭一頂——
  // 球咻地飛回樹頂卡住；兩個一起抬頭傻眼，他笑一笑，又指著樹上
  end: (() => {
    const b = new Bag()
    // 汪汪用鼻子推球
    b.m(ds(0.15, 'puppy-sniff'), { at: 0.15, actor: 'dog', do: 'moveTo', to: { x: r1(PXE - 4), y: PG }, dur: 0.25, ease: 'out' })
    const NEAR = ballFloor(r1(EX + 10))
    b.m({ at: 0.35, actor: 'ball', do: 'moveTo', to: NEAR, dur: 0.4, ease: 'out' }, { at: 0.35, actor: 'ball', do: 'rotateTo', amount: -300, dur: 0.4 })
    b.s(0.35, 'tap')
    // 他醒過來，轉過去撿起球
    const WAKE = 0.75
    b.m({ at: WAKE, actor: 'ni', do: 'flip' }, ns(WAKE, 'happy'), { at: WAKE, actor: 'ni', do: 'hop', amount: 3, dur: 0.25 })
    b.s(WAKE, 'blip')
    const PICK = 1.1
    const hand = onGround(EX, S, ...HAND, true)
    b.m(ns(PICK, 'reach'), { at: PICK, actor: 'ball', do: 'moveTo', to: hand, dur: 0.15, ease: 'out' })
    // 汪汪：來玩嘛
    b.m(ds(1.1, 'puppy-bow'))
    bark(b, 1.2)
    // 輕輕丟給汪汪
    const TOSS = 1.55
    const MEET: Vec = { x: r1(PXE - 6), y: 36 }
    b.m(ns(TOSS, 'happy'), { at: TOSS, actor: 'ni', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: TOSS, actor: 'ball', do: 'moveTo', to: MEET, dur: 0.4, arc: 6, ease: 'out' }, { at: TOSS, actor: 'ball', do: 'spin', times: 1, dur: 0.4, pivot: 'center' })
    b.s(TOSS, 'whoosh')
    // 汪汪跳起來用頭一頂
    const LEAP = 1.7
    const HEADBUTT = r2(TOSS + 0.4)
    b.m(ds(LEAP, 'puppy-run'), { at: LEAP, actor: 'dog', do: 'moveTo', to: { x: r1(MEET.x + 0.25 * PE), y: r1(MEET.y + 0.35 * PE) }, dur: 0.25, ease: 'out' })
    b.s(HEADBUTT, 'boing')
    b.f({ at: HEADBUTT, kind: 'burst', x: MEET.x, y: MEET.y, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.m({ at: HEADBUTT, actor: 'ball', do: 'moveTo', to: BALL_T, dur: 0.5, ease: 'out', arc: 6 }, { at: HEADBUTT, actor: 'ball', do: 'spin', times: 2, dur: 0.5, pivot: 'center' })
    stuck(b, r2(HEADBUTT + 0.5))
    b.m({ at: r2(HEADBUTT + 0.1), actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, dur: 0.3, ease: 'in' })
    // 一起抬頭傻眼
    const LOOK = r2(HEADBUTT + 0.6)
    b.m(ds(LOOK, 'puppy-shock'), { at: LOOK, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    b.m({ at: LOOK, actor: 'ni', do: 'flip' }, ns(LOOK, 'surprised'), { at: LOOK, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: r2(LOOK + 0.05), kind: 'pop', actor: 'ni', emoji: '❗', scale: 0.7, dur: 0.4 }, { at: r2(LOOK + 0.05), kind: 'pop', actor: 'dog', emoji: '❓', scale: 0.7, dur: 0.4 })
    // 他笑一笑，又指著樹上；汪汪汪汪叫
    const LAUGH = r2(LOOK + 0.6)
    b.m(ns(LAUGH, 'laugh'))
    for (let at = LAUGH, i = 0; at < LAUGH + 0.5; at = r2(at + 0.12), i++) b.m({ at, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.11 })
    const POINT = r2(LAUGH + 0.55)
    b.m(ns(POINT, 'point'), { at: POINT, actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.m(ds(POINT, 'puppy-bark'))
    bark(b, r2(POINT + 0.1))
    bark(b, r2(POINT + 0.5))
    b.say(0.9, '他們一起玩球！球飛到樹上了！')
    return scene({
      duration: Math.max(r2(POINT + 0.9), 4.6),
      bg: BG,
      actors: E(),
      ...b.out(),
      camera: [start(C2), ...b.out().camera],
    })
  })(),
}

export default scenes
