import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 樹上的大果：兔子女孩（hero:bunny，故事裡叫「小兔」）的第二本。晴天的果園，右邊一棵好高的蘋果樹，
// 樹冠最左邊的枝尖上掛著一顆好大的紅果子（3D 🍎，調得紅一點）。
//
// 樹上有一個好大的果！——小兔一蹦一蹦跳進來，抬頭看到大果（✨、一閃），流口水，踮腳伸手。
// 小兔跳，跳，跳！跳不到！——蹲低、跳；蹲低、跳得更高；第三下更高；最後蹲到最低全力一跳（leap），手指就差那麼一點點，
//   鏡頭推近那一點點的空隙，大果晃一晃像在笑她；她掉下來一屁股跌坐，鏡頭推近她，爬起來喘（W1）。
// ＿來了（有目標；三個都在一秒內出現、先在左邊的空地亮相）：
//   猴：小猴子跳進來，跑到樹下、手腳並用爬上樹幹，倒掛在大果旁邊的枝上；一手摘下大果往下丟，小兔舉起雙手接住，
//     重得膝蓋一軟、冒汗、晃一晃，再用力撐住；猴盪到低一點的枝上，用力一晃樹，滿樹的果子嘩啦啦掉下來，在樹下堆成一堆（E1）。
//   蛇：花花的蛇從左邊溜進來，從她身後溜到樹下，沿著樹幹往上爬，伸長身子去搆大果——尾巴一滑，蛇頭往下看，
//     小兔張開手想接，下一拍整條掉下來，反把小兔纏成一捆，蛇還冒愛心（蛇抱了小兔）；鬆開以後蛇溜走，小兔頭暈，再回到喘（W1）。
//   蜂：蜜蜂飛進來，抱住大果的底下拚命往下拉（鏡頭推近大果與蜂：果子被拉長、蜂滿頭汗），拉三下拉不下來；一失手，蜂往後摔、
//     回頭看到小兔的屁股，往後退——屁股對屁股碰扁、停一格——兩個一起彈開：小兔咻地飛起來（對「飛」）、轉著圈，掉下來趴著；
//     蜂暈頭、醒來偷笑飛走，她爬起來喘（W1）。
// 好多好多果！大家來吃！——小兔把大果舉到左邊，放在小花旁邊（留給自己；之後吃東西的頁都看得到它），跳回來，那堆果子閃一閃，她對右邊招手（W2）。
// 給＿吃（全部都要；誰吃掉幾顆，樹上的猴子就再丟幾顆下來補回那一堆）：
//   熊：熊走進來，拿起最上面那顆一口吞下，往後一倒就睡（頭倒在右邊，睡臉不被果子擋）、打呼；猴丟一顆果下來打在熊頭上，熊嚇醒逃走，
//     那顆果彈回那堆上面。
//   牛：乳牛衝進來，在那堆果右邊煞住（畫在果堆前面，角、鼻口、鈴鐺都看得到），停一下才低頭張大嘴一吸，整堆果子咻咻咻全飛進嘴裡，肚子撐圓、打嗝，搖搖擺擺走掉；猴一顆一顆丟回來。
//   蟲：毛毛蟲從天上掉下來，停在兔耳與那堆果中間的藍天前揮手亮相；一跳兩跳跳上那堆果子最上面，鑽進最上面那顆（鏡頭推近到兩倍），果子抖個不停，
//     咔滋咔滋——果子上多了一個洞，牠的上半身從洞裡探出來揮手（蟲畫在洞後面）；鏡頭拉回，整顆果子帶著牠一跳一跳往遠處的山坡跳走、越來越小，猴再丟一顆補上。
// 大家都吃了。小兔也要吃大果！——猴從樹上跳下來，把那堆果子一顆一顆塞進嘴裡吃光（吃得好開心，不笑她）；小兔走去舉起她的大果，流口水、張大嘴……果子抖了一下。
// 大果裡都是蟲！小兔的肚子叫了！——一隻、兩隻、三隻、四隻毛毛蟲從大果裡探出頭來，第四隻最高，連猴都嚇一跳；
//   小兔放下果子往後跳，肚子咕嚕咕嚕叫——蟲聽到了一起縮回洞裡，再探出一隻偷看；牠托著一小塊果遞過來，小兔伸手接住、看一看，再一口吃掉，兩個一起笑。
// 聲音：跳 boing、跌 bonk、亮相 clink、丟 whoosh、果子落地 plop、吞 gulp、打呼 zzz、嗝 hic、咔滋 crack、肚子 rumble。
//
// 站位（接戲靠這幾個數字）：小兔 size S 46、一律翻面朝右（看著樹）。樹 x TRX 134、size 124（樹冠左緣約 x 80）。大果 APPLE (72, 13)。
// W1（等「＿來了」）：小兔 BX 62 tired，大果在枝上（在鏡頭外）；左邊 x 25～45 空著（幫手在那裡亮相）。
// E1（猴的結尾＝many 的開頭）：小兔 BX 雙手把大果舉在頭上，猴倒掛在 MH2，樹下一堆果子（PILE，最上面是 p5）。
// W2（等「給＿吃」）：小兔 WX 64 wave，大果放在 BIG_DOWN（x 41 的地上、小花 FLOWER 的右邊，一直看得到），猴倒掛在 MH2，那堆果子在 PX 106；吃的動物從右邊來。
// 鏡頭（2026-12-07 退修：小兔要佔畫面高一半以上）：等著的樣子都推近小兔（FW1、FB2、FC2）；
//   要看大果的時候（大果在枝上、跳、爬上樹、被戳上天）才拉遠到 FT，演完再推回來。大果一進畫面就整顆都在。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 晴天的果園：藍天、嫩綠的草地 */
const BG = { top: '#69BDF2', bottom: '#DDF2FF', floor: '#8CCB5E', scenery: 'hills' as const }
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
/** 視野上緣 top、下緣 bottom、中心 x：換成鏡頭 */
const view = (top: number, bottom: number, cx: number): Frame => ({ z: r2(90 / (bottom - top)), c: { x: cx, y: r1((top + bottom) / 2) } })
/** 拉遠：大果、樹幹、小兔都在（大果整顆，小兔還有畫面一半） */
const FT = view(0, 83, 82)
/** 等「＿來了」：推近小兔（大果在鏡頭外面），左邊留空地給幫手亮相 */
const FW1 = view(33, 88, 74)
/** 等「給＿吃」：小兔、那堆果、右邊吃的動物、樹上的猴 */
const FB2 = view(14, 84, 97)
/** 最後兩頁：小兔與大果在左邊、猴在那堆果旁邊 */
const FC2 = view(10, 84, 66)

// —— 小兔（翻面朝右）
const S = 46
const BY = gy(S)
const BX = 62
const WX = 64
const P = (pose: string) => `hero:bunny/${pose}`
const bunny = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'bunny', emoji: P(pose), x, y: BY, size: S, flip: true, ...more })
const bs = (at: number, pose: string): Move => ({ at, actor: 'bunny', do: 'swap', emoji: P(pose) })
const bm = (at: number, dur: number, x: number, y = BY, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'bunny', do: 'moveTo', to: { x, y }, ...more })
/** 舉在頭上的大果（lift／jump：雙手舉高，果子在手上面，不擋臉） */
const overhead = (x: number): Vec => ({ x: r1(x + 1), y: r1(BY - 0.66 * S) })
/** 送到嘴邊（eat，朝左：果子貼在嘴的左邊，不蓋住臉） */
const atMouth = (x: number): Vec => ({ x: r1(x - 0.47 * S), y: r1(BY - 0.08 * S) })
/** 隱身的角色先移到 p，再在 at 出現（enter 會走向角色「當下」的位置，所以先搬過去） */
const show = (at: number, id: string, p: Vec): Move[] => [
  { at: r2(Math.max(0, at - 0.02)), actor: id, do: 'moveTo', to: p, dur: 0.01 },
  { at, actor: id, do: 'enter', from: p, dur: 0.01 },
]

// —— 樹（props-7 tree，沒有果子：整棵樹上只有那一顆大果）：樹冠左緣在畫面頂端約 x 80、左下角約 (90, 31)；樹幹在 x 126～142
const TRX = 134
const TS = 124
const TRUNK_X = 124

// —— 大果（3D 🍎，size 18 → 畫出來約 23；3D 圖偏粉紅，調紅一點）
const RED = 'hue-rotate(12deg) saturate(1.35)'
const AS = 18
const APPLE: Vec = { x: 72, y: 13 }
const BIG_DOWN: Vec = { x: 41, y: 65 }
/** 大果放在這朵小花的右邊（many 放、bite 拿都在這裡）；花一直開在草地上，吃東西的那幾頁鏡頭只看得到大果 */
const FLOWER: Vec = { x: 21, y: gy(9) }

// —— 那堆果（3D 🍎，size 11 → 約 14.3；三、二、一疊起來，最上面是 p5）
const PX = 106
const PS = 11
const PG = gy(PS)
const PILE: Vec[] = [
  { x: PX - 12, y: PG }, { x: PX, y: PG }, { x: PX + 12, y: PG },
  { x: PX - 6, y: r1(PG - 11) }, { x: PX + 6, y: r1(PG - 11) },
  { x: PX, y: r1(PG - 22) },
]
const TOP = PILE[5]

// —— 猴（props-5 monkey、props-49 monkey-*；size 28 → 約 31）：先倒掛在大果旁邊（MH），搖樹以後盪到低一點的枝上（MH2）
const MS = 28
const MG = gy(MS)
const MH: Vec = { x: 88, y: 18 }
const MHAND: Vec = { x: MH.x, y: r1(MH.y + 12) }
const MH2: Vec = { x: 115, y: 29 }
/** 倒掛時手的位置（monkey-tail 的手在圖的最下面） */
const MHAND2: Vec = { x: MH2.x, y: r1(MH2.y + 12) }
const M = (pose: string) => `prop:${pose}`

// —— 蛇（props-36 snake-flower／snake-wrap）
const SN = 34
const SNG = gy(SN)
/** 纏住小兔的那一捆：只蓋住身體與腿，不蓋臉 */
const WRAP: Vec = { x: r1(BX - 1), y: r1(BY + 0.145 * S) }

// —— 蜂（props-6 bee／bee-sting、props-46 bee-carry），飛的
const BE = 15

// —— 吃的動物（從右邊來）
const BEARX = 126
const COWX = 130
const BEAR = 50
const COW = 50
const CAT = 21

/** 全部的角色（陣列順序＝繪製順序） */
const CAST = (b: Actor, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  { id: 'hang', emoji: '🍎', ...APPLE, size: AS, float: true, tint: RED, ...extra.hang },
  { id: 'tree', emoji: 'prop:tree', x: TRX, y: gy(TS), size: TS, ...extra.tree },
  { id: 'mk', emoji: M('monkey'), x: -20, y: MG, size: MS, hidden: true, ...extra.mk },
  { id: 'snake', emoji: 'prop:snake-flower', x: -20, y: SNG, size: SN, hidden: true, ...extra.snake },
  { id: 'bear', emoji: 'prop:bear', x: 185, y: gy(BEAR), size: BEAR, hidden: true, ...extra.bear },
  { id: 'cat', emoji: 'prop:caterpillar', x: 110, y: 20, size: CAT, hidden: true, ...extra.cat },
  { id: 'flower', emoji: '🌼', ...FLOWER, size: 9, ...extra.flower },
  ...PILE.map((p, i): Actor => ({ id: `p${i}`, emoji: '🍎', x: p.x, y: p.y, size: PS, hidden: true, tint: RED, ...extra[`p${i}`] })),
  { id: 'cow', emoji: 'prop:cow', x: 185, y: gy(COW), size: COW, hidden: true, ...extra.cow },
  { id: 'wh', emoji: 'prop:caterpillar-wave', x: TOP.x, y: TOP.y, size: 12, float: true, hidden: true, ...extra.wh },
  { id: 'hole', emoji: '🕳️', x: TOP.x, y: TOP.y, size: 9, float: true, hidden: true, ...extra.hole },
  b,
  ...[1, 2, 3, 4].map((i): Actor => ({ id: `w${i}`, emoji: 'prop:caterpillar-wave', x: 40, y: 60, size: 13, float: true, hidden: true, ...extra[`w${i}`] })),
  { id: 'big', emoji: '🍎', ...APPLE, size: AS, float: true, hidden: true, tint: RED, ...extra.big },
  { id: 'wrap', emoji: 'prop:snake-wrap', ...WRAP, size: r1(0.58 * S), float: true, hidden: true, ...extra.wrap },
  { id: 'bee', emoji: 'prop:bee', x: 180, y: 10, size: BE, float: true, hidden: true, ...extra.bee },
  { id: 'bit', emoji: '🍎', x: 40, y: 60, size: 8, float: true, hidden: true, tint: RED, ...extra.bit },
]
const pileShown = (): Partial<Record<string, Partial<Actor>>> => Object.fromEntries(PILE.map((_, i) => [`p${i}`, { hidden: false }]))
const W1 = (): Actor[] => CAST(bunny('tired', BX))
const E1 = (): Actor[] => CAST(bunny('lift', BX), { ...pileShown(), mk: { emoji: M('monkey-tail'), ...MH2, hidden: false }, hang: { hidden: true }, big: { ...overhead(BX), hidden: false } })
const W2 = (more: Partial<Record<string, Partial<Actor>>> = {}): Actor[] =>
  CAST(bunny('wave', WX), { ...pileShown(), mk: { emoji: M('monkey-tail'), ...MH2, hidden: false }, hang: { hidden: true }, big: { ...BIG_DOWN, hidden: false }, ...more })

/** 猴從手上丟一顆果，落在那堆的第 i 個位置 */
const refill = (b: Bag, at: number, i: number) => {
  const id = `p${i}`
  b.m(show(at, id, MHAND2), { at: r2(at + 0.01), actor: id, do: 'moveTo', to: PILE[i], dur: 0.32, arc: 6, ease: 'in' })
  b.m({ at: r2(at + 0.33), actor: id, do: 'squash', amount: 0.2, dur: 0.18 })
  b.m({ at, actor: 'mk', do: 'tilt', amount: i % 2 ? 10 : -10, dur: 0.2 })
  b.s(r2(at + 0.33), 'plop')
}

const scenes: Scenes = {
  // 樹上有一個好大的果！——小兔一蹦一蹦跳進來，抬頭看到大果：大果一閃、變大一下；她流口水，踮腳伸手
  tree: (() => {
    const b = new Bag()
    b.m(bm(0.05, 0.4, 40, BY, { arc: 7 }), bm(0.45, 0.4, BX, BY, { arc: 7 }))
    b.s(0.05, 'boing')
    b.s(0.45, 'boing')
    // 抬頭看到
    const SEE = 0.95
    b.m(bs(SEE, 'surprised'), { at: SEE, actor: 'bunny', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: r2(SEE + 0.05), kind: 'pop', x: 50, y: 34, emoji: '❗', dur: 0.45 })
    b.f({ at: SEE, kind: 'burst', ...APPLE, emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: SEE, actor: 'hang', do: 'tilt', amount: 10, dur: 0.4 })
    // 好大的果！（「果」2.15 亮）
    const BIG = 2.05
    b.m({ at: BIG, actor: 'hang', do: 'scaleTo', amount: 1.2, dur: 0.25, ease: 'back' }, { at: r2(BIG + 0.5), actor: 'hang', do: 'scaleTo', amount: r2(1 / 1.2), dur: 0.3 })
    b.f({ at: BIG, kind: 'burst', ...APPLE, emoji: '✨', n: 7, scale: 1, dur: 0.6 })
    b.s(BIG, 'clink')
    b.m(bs(1.5, 'drool'))
    b.f({ at: 1.6, kind: 'pop', actor: 'bunny', emoji: '💧', dur: 0.5, dx: -4, dy: 3 })
    b.m({ at: 1.75, actor: 'bunny', do: 'hop', amount: 2, dur: 0.22 })
    // 踮腳伸手
    b.m(bs(2.7, 'reach'), { at: 2.7, actor: 'bunny', do: 'stretchTo', amount: 0.94, dur: 0.2 })
    for (let at = 2.9; at < 3.2; at = r2(at + 0.1)) b.m({ at, actor: 'bunny', do: 'shake', amount: 0.5, dur: 0.09 })
    b.m({ at: 3.2, actor: 'bunny', do: 'stretchTo', amount: r2(1 / 0.94), dur: 0.1 }, bs(3.25, 'jump'), { at: 3.25, actor: 'bunny', do: 'hop', amount: 3, dur: 0.22 })
    b.s(3.25, 'boing')
    b.say(0.5, '樹上有一個好大的果！')
    return scene({ duration: 3.7, bg: BG, actors: CAST(bunny('happy', 10)), ...b.out(), camera: [start(FT), ...b.out().camera] })
  })(),

  // 小兔跳，跳，跳！跳不到！——三下一次比一次高（跟著三個「跳」），最後全力一跳：手指就差一點點；跌坐，鏡頭推近，爬起來喘（W1）
  jump: (() => {
    const b = new Bag()
    const hops = [{ at: 0.7, h: 5 }, { at: 1.2, h: 7 }, { at: 1.72, h: 8.5 }]
    for (const [i, j] of hops.entries()) {
      b.m(bs(r2(j.at - 0.2), 'ready'), { at: r2(j.at - 0.2), actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.18 })
      b.m(bs(j.at, 'jump'), { at: j.at, actor: 'bunny', do: 'hop', amount: j.h, dur: 0.42 })
      b.s(j.at, 'boing')
      if (i === 2) b.f({ at: r2(j.at + 0.25), kind: 'sweat', actor: 'bunny', dur: 0.5 })
    }
    // 全力一跳：蹲到最低
    const LOW = 2.15
    b.m(bs(LOW, 'ready'), { at: LOW, actor: 'bunny', do: 'squash', amount: 0.22, dur: 0.3 })
    b.f({ at: LOW, kind: 'puff', actor: 'bunny', n: 3, dur: 0.3 })
    const LEAP = 2.45
    /** 最高點：右手（翻面後）在大果正下方，指尖離果底只差一點點 */
    const PEAK = { x: 53, y: 33.5 }
    b.m(bs(LEAP, 'leap'), bm(LEAP, 0.3, PEAK.x, PEAK.y, { ease: 'out' }), bs(r2(LEAP + 0.2), 'jump'))
    b.s(LEAP, 'boing')
    b.f({ at: LEAP, kind: 'puff', actor: 'bunny', n: 5, dur: 0.4 })
    // 差一點點：鏡頭推近空隙、大果晃一晃
    const TOPT = r2(LEAP + 0.3)
    b.c(frame(r2(TOPT - 0.1), 0.2, view(0, 80, 62)))
    b.m({ at: r2(TOPT + 0.05), actor: 'bunny', do: 'shake', amount: 0.4, dur: 0.3 })
    b.m({ at: r2(TOPT + 0.1), actor: 'hang', do: 'tilt', amount: 12, dur: 0.4 })
    // 掉下來，一屁股跌坐（鏡頭跟著下來、推近她）
    const DOWN = r2(TOPT + 0.45)
    b.m(bs(DOWN, 'surprised'), bm(DOWN, 0.22, BX, BY, { ease: 'in' }), bs(r2(DOWN + 0.22), 'fall'))
    b.c(frame(r2(DOWN - 0.05), 0.3, FW1))
    b.c({ at: r2(DOWN + 0.22), dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(r2(DOWN + 0.22), 'bonk')
    b.f({ at: r2(DOWN + 0.3), kind: 'dizzy', actor: 'bunny', dur: 0.8 })
    // 爬起來喘
    const UP = r2(DOWN + 0.95)
    b.m(bs(UP, 'tired'), { at: UP, actor: 'bunny', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(UP + 0.1), kind: 'sweat', actor: 'bunny', dur: 0.5 })
    b.m({ at: r2(UP + 0.3), actor: 'bunny', do: 'squash', amount: 0.07, dur: 0.25 })
    b.say(0.3, '小兔跳，跳，跳！跳不到！')
    return scene({ duration: r2(UP + 0.55), bg: BG, actors: CAST(bunny('jump', BX)), ...b.out(), camera: [start(FT), ...b.out().camera] })
  })(),

  // 是猴！猴爬上樹，把果丟下來了！——小猴子跳進來，跑到樹下爬上去，倒掛在大果旁邊；摘下大果往下丟，小兔雙手接住，
  // 重得膝蓋一軟、晃一晃，再撐住；猴盪到低一點的枝上晃樹，好多果子掉下來堆成一堆（E1）
  'help:猴': (() => {
    const b = new Bag()
    b.m(show(0.05, 'mk', { x: -15, y: r1(MG - 8) }), { at: 0.06, actor: 'mk', do: 'moveTo', to: { x: 38, y: MG }, dur: 0.35, arc: 10, ease: 'linear' })
    b.s(0.06, 'whoosh')
    b.f({ at: 0.45, kind: 'burst', actor: 'mk', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: 0.6, actor: 'mk', do: 'hop', amount: 3, dur: 0.25 })
    b.m(bs(0.45, 'surprised'), { at: 0.45, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 }, bs(0.95, 'happy'))
    // 跑到樹下（從她後面過去）；鏡頭拉遠，看得到樹與大果
    const RUN = 0.9
    b.m({ at: RUN, actor: 'mk', do: 'flip' }, { at: RUN, actor: 'mk', do: 'moveTo', to: { x: TRUNK_X, y: MG }, dur: 0.4, ease: 'in' })
    b.s(RUN, 'whoosh')
    b.c(frame(RUN, 0.45, FT))
    // 爬上樹幹：手一上一下
    const CLIMB = 1.35
    b.m({ at: CLIMB, actor: 'mk', do: 'swap', emoji: M('monkey-lift') })
    const steps = [50, 40, 30]
    for (const [i, y] of steps.entries()) {
      const at = r2(CLIMB + i * 0.2)
      b.m({ at, actor: 'mk', do: 'moveTo', to: { x: TRUNK_X, y }, dur: 0.18 }, { at, actor: 'mk', do: 'tilt', amount: i % 2 ? 8 : -8, dur: 0.18 })
      b.s(at, 'tap')
    }
    // 倒掛在大果旁邊
    const HANG = 2.0
    b.m({ at: HANG, actor: 'mk', do: 'swap', emoji: M('monkey-tail') }, { at: HANG, actor: 'mk', do: 'moveTo', to: MH, dur: 0.3, arc: 5 })
    b.m({ at: r2(HANG + 0.3), actor: 'mk', do: 'tilt', amount: 10, dur: 0.3 })
    b.s(HANG, 'boing')
    // 摘下來、丟（「丟」2.75 亮）
    const PICK = 2.45
    b.m({ at: PICK, actor: 'hang', do: 'vanish', dur: 0.01 }, ...show(PICK, 'big', APPLE),
      { at: r2(PICK + 0.01), actor: 'big', do: 'moveTo', to: MHAND, dur: 0.15 })
    b.s(PICK, 'tap')
    const THROW = 2.7
    const HANDS = overhead(BX)
    b.m({ at: THROW, actor: 'mk', do: 'tilt', amount: -14, dur: 0.25 }, { at: THROW, actor: 'big', do: 'moveTo', to: HANDS, dur: 0.3, ease: 'in', arc: 8 })
    b.s(THROW, 'whoosh')
    b.m(bs(r2(THROW + 0.05), 'lift'), { at: r2(THROW + 0.05), actor: 'bunny', do: 'hop', amount: 1.5, dur: 0.15 })
    // 接住：鏡頭推回她身上
    const CATCH = r2(THROW + 0.3)
    b.c(frame(r2(CATCH - 0.1), 0.35, view(12, 84, 80)))
    b.m({ at: CATCH, actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.3 }, { at: CATCH, actor: 'big', do: 'hop', amount: r1(-S * 0.12 * 0.86), dur: 0.3 })
    b.s(CATCH, 'plop')
    // 好重！膝蓋一軟、整個人往下沉、冒汗……
    const SAG = r2(CATCH + 0.35)
    b.m({ at: SAG, actor: 'bunny', do: 'squash', amount: 0.24, dur: 0.55 }, { at: SAG, actor: 'big', do: 'hop', amount: r1(-S * 0.24 * 0.86), dur: 0.55 })
    for (let at = r2(SAG + 0.1); at < SAG + 0.5; at = r2(at + 0.09)) b.m({ at, actor: 'bunny', do: 'shake', amount: 0.6, dur: 0.08 }, { at, actor: 'big', do: 'shake', amount: 0.6, dur: 0.08 })
    b.f({ at: r2(SAG + 0.05), kind: 'sweat', actor: 'bunny', dur: 0.7 })
    b.f({ at: r2(SAG + 0.15), kind: 'pop', x: r1(BX - 14), y: 44, emoji: '💦', dur: 0.45 })
    b.s(SAG, 'slide')
    // ……再用力撐住，開心地跳一下
    const HOLD = r2(SAG + 0.6)
    b.m({ at: HOLD, actor: 'bunny', do: 'hop', amount: 3, dur: 0.25 }, { at: HOLD, actor: 'big', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(HOLD + 0.1), kind: 'burst', x: r1(BX - 12), y: 24, emoji: '💕', n: 4, scale: 0.7, dur: 0.5 })
    b.s(HOLD, 'boing')
    // 猴盪到低一點的枝上，晃樹：好多果掉下來
    b.m({ at: r2(CATCH + 0.2), actor: 'mk', do: 'moveTo', to: MH2, dur: 0.35, arc: 4 })
    const SHAKE = r2(HOLD + 0.35)
    for (let at = SHAKE, i = 0; at < SHAKE + 0.7; at = r2(at + 0.14), i++) {
      b.m({ at, actor: 'mk', do: 'tilt', amount: i % 2 ? 16 : -16, dur: 0.13 }, { at, actor: 'tree', do: 'tilt', amount: i % 2 ? 1.2 : -1.2, dur: 0.13 })
    }
    b.c({ at: SHAKE, dur: 0.7, do: 'shake', amount: 0.5 })
    b.s(SHAKE, 'rumble')
    const FROM: Vec[] = [{ x: 100, y: 4 }, { x: 118, y: 0 }, { x: 140, y: 8 }, { x: 108, y: 14 }, { x: 132, y: 12 }, { x: 120, y: 6 }]
    for (const [i, p] of PILE.entries()) {
      const at = r2(SHAKE + 0.1 + i * 0.1)
      b.m(show(at, `p${i}`, FROM[i]), { at: r2(at + 0.01), actor: `p${i}`, do: 'moveTo', to: p, dur: 0.35, ease: 'in' })
      b.m({ at: r2(at + 0.36), actor: `p${i}`, do: 'squash', amount: 0.2, dur: 0.18 })
      b.s(r2(at + 0.36), 'plop')
    }
    for (const at of [r2(SHAKE + 0.5), r2(SHAKE + 0.95)]) b.m({ at, actor: 'bunny', do: 'hop', amount: 3, dur: 0.25 }, { at, actor: 'big', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(SHAKE + 0.45), kind: 'pop', x: r1(BX + 14), y: 40, emoji: '❗', dur: 0.4 })
    b.f({ at: r2(SHAKE + 0.9), kind: 'burst', x: PX, y: 60, emoji: '✨', n: 6, scale: 0.9, dur: 0.5 })
    b.m({ at: r2(SHAKE + 1.1), actor: 'mk', do: 'tilt', amount: 10, dur: 0.3 })
    b.say(0.35, '是猴！猴爬上樹，把果丟下來了！')
    return scene({ duration: r2(SHAKE + 1.5), bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是蛇！蛇爬不上去，抱了小兔！——花花的蛇溜進來，從她後面溜到樹下，沿著樹幹往上爬，伸長身子搆大果；尾巴一滑，蛇頭往下看，
  // 小兔張手想接，下一拍整條掉下來，反把小兔纏成一捆（蛇冒愛心）；鬆開以後蛇溜走，小兔頭暈晃一晃，再回到喘（W1）
  'help:蛇': (() => {
    const b = new Bag()
    const wiggle = (from: number, to: number) => { for (let at = from, i = 0; at < to; at = r2(at + 0.1), i++) b.m({ at, actor: 'snake', do: 'tilt', amount: i % 2 ? 8 : -8, dur: 0.1 }) }
    b.m(show(0.05, 'snake', { x: -15, y: SNG }), { at: 0.06, actor: 'snake', do: 'moveTo', to: { x: 38, y: SNG }, dur: 0.35, ease: 'out' })
    wiggle(0.06, 0.4)
    b.s(0.06, 'slide')
    b.f({ at: 0.45, kind: 'burst', actor: 'snake', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: 0.5, actor: 'snake', do: 'hop', amount: 3, dur: 0.25 })
    b.m(bs(0.45, 'surprised'), { at: 0.45, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 }, bs(0.95, 'point'))
    // 溜到樹下（從她後面）；鏡頭拉遠
    const GO = 0.85
    // 蛇的圖朝左：往右溜要翻面，到了樹上再轉回來探頭
    b.m({ at: 0.04, actor: 'snake', do: 'flip' }, { at: r2(GO + 0.45), actor: 'snake', do: 'flip' })
    b.m({ at: GO, actor: 'snake', do: 'moveTo', to: { x: 120, y: SNG }, dur: 0.45, ease: 'in' })
    wiggle(GO, r2(GO + 0.45))
    b.s(GO, 'slide')
    b.c(frame(GO, 0.45, FT))
    // 沿著樹幹往上爬（「爬」1.33 亮）
    const UP = 1.25
    for (const [i, y] of [56, 46, 36].entries()) {
      const at = r2(UP + i * 0.15)
      b.m({ at, actor: 'snake', do: 'moveTo', to: { x: 120, y }, dur: 0.14 }, { at, actor: 'snake', do: 'squash', amount: i % 2 ? 0.12 : -0.12, dur: 0.14 })
    }
    // 伸長身子搆大果：往左歪、拉長、冒汗（「不上去」1.6～2.1）
    const REACH = 1.7
    b.m({ at: REACH, actor: 'snake', do: 'rotateTo', amount: -40, dur: 0.25 }, { at: REACH, actor: 'snake', do: 'stretchTo', amount: 0.8, dur: 0.25 },
      { at: REACH, actor: 'snake', do: 'moveTo', to: { x: 112, y: 32 }, dur: 0.25 })
    b.f({ at: 1.8, kind: 'sweat', actor: 'snake', dur: 0.45 })
    for (let at = 1.95; at < 2.05; at = r2(at + 0.05)) b.m({ at, actor: 'snake', do: 'shake', amount: 0.8, dur: 0.05 })
    // 尾巴一滑：整條往下溜一截（❗），蛇頭轉過來往下看
    const SLIP = 2.05
    b.m({ at: SLIP, actor: 'snake', do: 'rotateTo', amount: 0, dur: 0.12 }, { at: SLIP, actor: 'snake', do: 'stretchTo', amount: 1.25, dur: 0.12 },
      { at: SLIP, actor: 'snake', do: 'moveTo', to: { x: 116, y: 44 }, dur: 0.12, ease: 'in' })
    b.f({ at: SLIP, kind: 'pop', x: 110, y: 26, emoji: '❗', dur: 0.35 })
    b.s(SLIP, 'slide')
    b.m({ at: 2.2, actor: 'snake', do: 'rotateTo', amount: 30, dur: 0.12 })
    // 小兔張開手想接
    b.m(bs(2.15, 'hug'), { at: 2.15, actor: 'bunny', do: 'hop', amount: 2, dur: 0.2 })
    // 掉下來，反被抱住（「抱」2.58 亮）；鏡頭推回她身上
    const FALL = 2.33
    b.m({ at: FALL, actor: 'snake', do: 'rotateTo', amount: 40, dur: 0.2 }, { at: FALL, actor: 'snake', do: 'moveTo', to: { x: r1(BX + 5), y: r1(BY - 11) }, dur: 0.22, arc: 6, ease: 'in' })
    b.s(FALL, 'whoosh')
    b.c(frame(FALL, 0.3, FW1))
    const WRAPT = r2(FALL + 0.22)
    b.m({ at: WRAPT, actor: 'snake', do: 'vanish', dur: 0.01 }, { at: WRAPT, actor: 'wrap', do: 'pop', dur: 0.2 })
    b.m(bs(WRAPT, 'surprised'), { at: WRAPT, actor: 'bunny', do: 'squash', amount: -0.1, dur: 0.25 })
    b.s(WRAPT, 'plop')
    b.c({ at: WRAPT, dur: 0.25, do: 'shake', amount: 0.5 })
    // 抱緊緊：一下、兩下，蛇冒愛心，小兔臉都紅了
    for (const at of [3.0, 3.4]) {
      b.m({ at, actor: 'wrap', do: 'squash', amount: 0.12, dur: 0.25 }, { at, actor: 'bunny', do: 'squash', amount: -0.1, dur: 0.25 })
      b.s(at, 'tap')
    }
    b.f({ at: 2.95, kind: 'burst', x: r1(WRAP.x - 12), y: 50, emoji: '💕', n: 4, scale: 0.7, dur: 0.6 })
    b.f({ at: 3.1, kind: 'sweat', actor: 'bunny', dur: 0.6 })
    // 鬆開，蛇溜走；小兔頭暈晃一晃
    const LET = 3.85
    b.m({ at: LET, actor: 'wrap', do: 'vanish', dur: 0.05 }, { at: r2(LET - 0.04), actor: 'snake', do: 'stretchTo', amount: 0.8, dur: 0.01 })
    b.m(show(LET, 'snake', { x: r1(BX - 20), y: SNG }), { at: r2(LET + 0.05), actor: 'snake', do: 'moveTo', to: { x: -25, y: SNG }, dur: 0.5, ease: 'in' })
    wiggle(r2(LET + 0.05), r2(LET + 0.55))
    b.f({ at: r2(LET + 0.1), kind: 'pop', actor: 'snake', emoji: '💕', dur: 0.4, dy: 4 })
    b.s(LET, 'slide')
    b.m(bs(LET, 'dizzy'), { at: LET, actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.2 })
    for (const [i, at] of [4.05, 4.3, 4.55].entries()) b.m({ at, actor: 'bunny', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.24 })
    b.f({ at: r2(LET + 0.2), kind: 'dizzy', actor: 'bunny', dur: 0.8 })
    const BACK = r2(LET + 1.0)
    b.m(bs(BACK, 'tired'), { at: BACK, actor: 'bunny', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(BACK + 0.1), kind: 'sweat', actor: 'bunny', dur: 0.5 })
    b.say(0.35, '是蛇！蛇爬不上去，抱了小兔！')
    return scene({ duration: r2(BACK + 0.6), bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 是蜂！拉不下來！小兔飛起來了！——蜜蜂飛進來，抱住大果的底下拚命往下拉（鏡頭推近大果與蜂：果子被拉長、蜂滿頭汗），拉不下來；
  // 一失手，蜂往後摔；回頭看到小兔的屁股，往後退——屁股對屁股碰扁、停一格——兩個一起彈開，小兔轉著圈飛上天、掉下來趴著；
  // 蜂偷笑飛走，她爬起來喘（W1）
  'help:蜂': (() => {
    const b = new Bag()
    const flap = (from: number, to: number) => { for (let at = from, i = 0; at < to; at = r2(at + 0.1), i++) b.m({ at, actor: 'bee', do: 'squash', amount: i % 2 ? -0.1 : 0.1, dur: 0.09 }) }
    // 蜂面朝右飛進來（往右飛，頭在前面）
    b.m({ at: 0.04, actor: 'bee', do: 'flip' }, show(0.05, 'bee', { x: -12, y: 30 }), { at: 0.06, actor: 'bee', do: 'moveTo', to: { x: 36, y: 40 }, dur: 0.35, ease: 'out' })
    flap(0.06, 0.9)
    b.s(0.06, 'whoosh')
    b.f({ at: 0.45, kind: 'burst', actor: 'bee', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: 0.45, actor: 'bee', do: 'hop', amount: 2.5, dur: 0.3 })
    b.m(bs(0.45, 'surprised'), { at: 0.45, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 }, bs(0.95, 'point'))
    // 飛上去抱住大果的底下往下拉（「拉」1.01 亮）：鏡頭推近大果與蜂；兩下拉不動，第三下用盡全力
    const GRAB = 0.8
    const ON = { x: r1(APPLE.x + 1), y: r1(APPLE.y + 13) }
    b.m({ at: GRAB, actor: 'bee', do: 'moveTo', to: ON, dur: 0.25, ease: 'out' }, { at: r2(GRAB + 0.25), actor: 'bee', do: 'swap', emoji: 'prop:bee-carry' })
    b.c(frame(GRAB, 0.35, view(0, 58, 74)))
    flap(r2(GRAB + 0.25), 2.05)
    for (const [i, at] of [1.1, 1.45].entries()) {
      const d = 3 + i
      b.m({ at, actor: 'bee', do: 'moveTo', to: { x: ON.x, y: r1(ON.y + d) }, dur: 0.22, ease: 'out' }, { at, actor: 'hang', do: 'moveTo', to: { x: APPLE.x, y: r1(APPLE.y + d) }, dur: 0.22, ease: 'out' },
        { at, actor: 'hang', do: 'stretchTo', amount: 0.86, dur: 0.22, ease: 'out' })
      b.m({ at: r2(at + 0.22), actor: 'bee', do: 'moveTo', to: ON, dur: 0.1, ease: 'in' }, { at: r2(at + 0.22), actor: 'hang', do: 'moveTo', to: APPLE, dur: 0.1, ease: 'in' },
        { at: r2(at + 0.22), actor: 'hang', do: 'stretchTo', amount: r2(1 / 0.86), dur: 0.1, ease: 'in' })
      b.s(r2(at + 0.22), 'boing')
    }
    b.f({ at: 1.3, kind: 'sweat', x: r1(ON.x + 5), y: r1(ON.y - 5), dur: 0.7 })
    b.m(bs(1.4, 'drool'))
    const HARD = 1.8
    b.m({ at: HARD, actor: 'bee', do: 'moveTo', to: { x: ON.x, y: r1(ON.y + 7) }, dur: 0.25, ease: 'out' }, { at: HARD, actor: 'hang', do: 'moveTo', to: { x: APPLE.x, y: r1(APPLE.y + 6) }, dur: 0.25, ease: 'out' },
      { at: HARD, actor: 'hang', do: 'stretchTo', amount: 0.78, dur: 0.25, ease: 'out' })
    for (let at = 2.0, i = 0; at < 2.1; at = r2(at + 0.05), i++) b.m({ at, actor: 'bee', do: 'shake', amount: 0.8, dur: 0.05 })
    // 一失手：大果彈回去，蜂往後摔（還是面朝右）；鏡頭拉開，框住小兔與蜂
    const SLIP = 2.1
    b.m({ at: SLIP, actor: 'hang', do: 'moveTo', to: APPLE, dur: 0.1, ease: 'in' }, { at: SLIP, actor: 'hang', do: 'stretchTo', amount: r2(1 / 0.78), dur: 0.1, ease: 'in' },
      { at: r2(SLIP + 0.1), actor: 'hang', do: 'tilt', amount: 14, dur: 0.4 })
    b.s(SLIP, 'boing')
    b.c(frame(r2(SLIP - 0.05), 0.25, view(10, 88, 62)))
    const BACK = { x: 34, y: 46 }
    b.m({ at: SLIP, actor: 'bee', do: 'swap', emoji: 'prop:bee-sting' }, { at: SLIP, actor: 'bee', do: 'moveTo', to: BACK, dur: 0.18, ease: 'out', arc: 4 })
    b.m({ at: SLIP, actor: 'bee', do: 'spin', times: 1, dur: 0.18, pivot: 'center' })
    b.s(SLIP, 'whoosh')
    // 回頭：蜂轉身、看到小兔的屁股（❗）（「小兔」2.18）
    const LOOK = 2.32
    b.m({ at: LOOK, actor: 'bee', do: 'flip' }, { at: LOOK, actor: 'bee', do: 'hop', amount: 2, dur: 0.15 })
    b.f({ at: r2(LOOK + 0.02), kind: 'pop', x: BACK.x, y: r1(BACK.y - 11), emoji: '❗', dur: 0.3 })
    // 往後退、屁股對屁股碰上：兩個都壓扁，停一格
    const BUTT = { x: r1(BX - 0.25 * S), y: r1(BY + 0.12 * S) }
    const AT = { x: r1(BUTT.x - 9), y: r1(BUTT.y - 5) }
    b.m({ at: r2(LOOK + 0.12), actor: 'bee', do: 'moveTo', to: AT, dur: 0.16, ease: 'in' })
    const BUMP = r2(LOOK + 0.28)
    b.s(BUMP, 'bonk')
    b.m(bs(BUMP, 'surprised'), { at: BUMP, actor: 'bunny', do: 'squash', amount: 0.16, dur: 0.34 }, { at: BUMP, actor: 'bee', do: 'squash', amount: 0.3, dur: 0.34 })
    b.f({ at: BUMP, kind: 'puff', ...BUTT, n: 3, dur: 0.3 })
    // 一起彈開（「飛」2.67 亮）：小兔咻地飛上天、轉著圈；蜂往左下彈開、暈頭
    const FLY = r2(BUMP + 0.3)
    b.m(bs(FLY, 'flee'), bm(FLY, 0.45, 46, 41, { ease: 'out' }), { at: FLY, actor: 'bunny', do: 'spin', times: 2, dur: 0.75, pivot: 'center' })
    b.s(FLY, 'whoosh')
    b.m({ at: r2(FLY + 0.3), actor: 'hang', do: 'tilt', amount: -14, dur: 0.4 })
    b.m({ at: FLY, actor: 'bee', do: 'swap', emoji: 'prop:bee-dizzy' }, { at: r2(FLY + 0.02), actor: 'bee', do: 'moveTo', to: { x: 30, y: 54 }, dur: 0.3, arc: 6, ease: 'out' })
    b.f({ at: r2(FLY + 0.3), kind: 'dizzy', actor: 'bee', dur: 0.8 })
    flap(r2(FLY + 0.35), 4.9)
    // 掉下來趴著；鏡頭推回她身上
    const DROP = r2(FLY + 0.75)
    b.m(bs(DROP, 'surprised'), bm(DROP, 0.25, BX, BY, { ease: 'in' }), bs(r2(DROP + 0.25), 'flat'))
    b.c({ at: r2(DROP + 0.25), dur: 0.25, do: 'shake', amount: 0.5 }, frame(r2(DROP + 0.05), 0.35, FW1))
    b.s(r2(DROP + 0.25), 'bonk')
    b.f({ at: r2(DROP + 0.3), kind: 'puff', actor: 'bunny', n: 4, dur: 0.4 })
    // 蜂偷笑飛走
    b.m({ at: r2(DROP + 0.3), actor: 'bee', do: 'swap', emoji: 'prop:bee' })
    b.f({ at: r2(DROP + 0.35), kind: 'pop', actor: 'bee', emoji: '😆', dur: 0.5, dy: 6 })
    b.m({ at: r2(DROP + 0.4), actor: 'bee', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(DROP + 0.75), actor: 'bee', do: 'moveTo', to: { x: -20, y: 30 }, dur: 0.45, ease: 'in' })
    // 爬起來喘
    const UP = r2(DROP + 1.0)
    b.m(bs(UP, 'tired'), { at: UP, actor: 'bunny', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(UP + 0.1), kind: 'sweat', actor: 'bunny', dur: 0.5 })
    b.say(0.35, '是蜂！拉不下來！小兔飛起來了！')
    return scene({ duration: r2(UP + 0.55), bg: BG, actors: W1(), ...b.out(), camera: [start(FW1), ...b.out().camera] })
  })(),

  // 好多好多果！大家來吃！——小兔舉著大果走到左邊放好（留給自己），跳回來，那堆果閃一閃，她對右邊招手（W2）
  many: (() => {
    const b = new Bag()
    const LEFT = 52
    b.m({ at: 0.15, actor: 'bunny', do: 'flip' }, bm(0.15, 0.45, LEFT, BY, { arc: 3 }), { at: 0.15, actor: 'big', do: 'moveTo', to: overhead(LEFT), dur: 0.45, arc: 3 })
    b.c(frame(0.15, 0.45, view(12, 84, 66)))
    const PUT = 0.65
    b.m(bs(PUT, 'reach'), { at: PUT, actor: 'big', do: 'moveTo', to: BIG_DOWN, dur: 0.22, ease: 'in' }, { at: PUT, actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.2 })
    b.s(r2(PUT + 0.22), 'plop')
    b.m({ at: 0.95, actor: 'bunny', do: 'tilt', amount: -6, dur: 0.2 }, { at: 0.95, actor: 'big', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: 0.95, kind: 'burst', x: r1((BIG_DOWN.x + FLOWER.x) / 2), y: 58, emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    b.m({ at: 1.0, actor: 'flower', do: 'tilt', amount: 12, dur: 0.3 })
    // 跳回來，那堆果閃一閃（「果」1.28 亮）
    const BACK = 1.3
    b.m({ at: BACK, actor: 'bunny', do: 'flip' }, bs(BACK, 'happy'), bm(BACK, 0.35, WX, BY, { arc: 6 }))
    b.c(frame(r2(BACK + 0.05), 0.45, FB2))
    b.s(BACK, 'boing')
    b.f({ at: 1.4, kind: 'burst', x: PX, y: 60, emoji: '✨', n: 7, scale: 1, dur: 0.6 })
    for (const [i] of PILE.entries()) b.m({ at: r2(1.4 + i * 0.05), actor: `p${i}`, do: 'hop', amount: 2.5, dur: 0.2 })
    b.s(1.4, 'clink')
    // 大家來吃！（1.69 起）
    const WAVE = 1.7
    b.m(bs(WAVE, 'wave'), { at: WAVE, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    b.f({ at: r2(WAVE + 0.1), kind: 'pop', actor: 'bunny', emoji: '🎵', dur: 0.5, dx: 6, dy: 8 })
    b.m({ at: 2.2, actor: 'bunny', do: 'tilt', amount: 8, dur: 0.25 }, { at: 2.55, actor: 'bunny', do: 'tilt', amount: -8, dur: 0.25 })
    b.m({ at: 2.4, actor: 'mk', do: 'tilt', amount: 12, dur: 0.3 })
    b.m({ at: 2.95, actor: 'bunny', do: 'hop', amount: 2, dur: 0.22 })
    b.say(0.3, '好多好多果！大家來吃！')
    return scene({ duration: 3.35, bg: BG, actors: E1(), ...b.out(), camera: [start(view(12, 84, 80)), ...b.out().camera] })
  })(),

  // 是熊！熊吃了一個，就睡了！——熊走進來，拿起最上面那顆一口吞下，晃一晃，往後一倒就睡、打呼；
  // 猴丟一顆果下來打在熊頭上，熊嚇醒逃走，那顆果彈回那堆上面（W2）
  'eat:熊': (() => {
    const b = new Bag()
    const BG_ = gy(BEAR)
    b.m(show(0.05, 'bear', { x: 185, y: BG_ }), { at: 0.06, actor: 'bear', do: 'moveTo', to: { x: BEARX, y: BG_ }, dur: 0.42, ease: 'out' })
    b.f({ at: 0.5, kind: 'burst', actor: 'bear', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: 0.55, actor: 'bear', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: 0.5, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    // 拿起最上面那顆，一口吞下（「吃」1.25、「一個」1.74）
    const MOUTH = { x: r1(BEARX - 11), y: 52 }
    b.m({ at: 0.95, actor: 'p5', do: 'moveTo', to: MOUTH, dur: 0.35, arc: 8 })
    b.s(0.95, 'whoosh')
    for (let at = 1.35, i = 0; at < 1.75; at = r2(at + 0.1), i++) b.m({ at, actor: 'bear', do: 'squash', amount: i % 2 ? -0.06 : 0.06, dur: 0.09 }, { at, actor: 'p5', do: 'shake', amount: 0.6, dur: 0.09 })
    const GULP = 1.8
    b.m({ at: GULP, actor: 'p5', do: 'vanish', dur: 0.05 }, { at: GULP, actor: 'bear', do: 'squash', amount: 0.12, dur: 0.22 })
    b.s(GULP, 'gulp')
    b.f({ at: r2(GULP + 0.05), kind: 'pop', actor: 'bear', emoji: '😋', dur: 0.45, dx: -4, dy: 6 })
    // 晃一晃，往後一倒就睡（頭倒在右邊，離那堆果遠遠的，睡臉看得清楚）（「睡」2.64 亮）
    b.m({ at: 2.1, actor: 'bear', do: 'tilt', amount: 8, dur: 0.3 })
    const SLEEP = 2.45
    b.m({ at: SLEEP, actor: 'bear', do: 'swap', emoji: 'prop:bear-sleep' }, { at: SLEEP, actor: 'bear', do: 'flip' }, { at: SLEEP, actor: 'bear', do: 'squash', amount: 0.15, dur: 0.25 })
    b.c({ at: SLEEP, dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(SLEEP, 'bonk')
    b.f({ at: r2(SLEEP + 0.05), kind: 'puff', actor: 'bear', n: 4, dur: 0.4 })
    b.f({ at: r2(SLEEP + 0.2), kind: 'zzz', x: r1(BEARX + 8), y: 50, dur: 1.2, scale: 1.3 })
    for (const at of [2.9, 3.4]) b.m({ at, actor: 'bear', do: 'squash', amount: -0.08, dur: 0.35 })
    b.m(bs(2.6, 'surprised'), bs(3.0, 'laugh'))
    // 猴丟一顆果打在熊頭上（翻面的 bear-sleep 頭在右邊）
    const HEAD = { x: r1(BEARX + 13), y: 63 }
    const TOSS = 3.35
    b.m(show(TOSS, 'p5', MHAND2), { at: r2(TOSS + 0.01), actor: 'p5', do: 'moveTo', to: HEAD, dur: 0.38, arc: 10, ease: 'in' })
    b.m({ at: TOSS, actor: 'mk', do: 'tilt', amount: -12, dur: 0.22 })
    b.s(TOSS, 'whoosh')
    const HIT = r2(TOSS + 0.39)
    b.f({ at: HIT, kind: 'burst', x: HEAD.x, y: r1(HEAD.y - 3), emoji: '💥', n: 1, scale: 0.6, dur: 0.3 })
    b.s(HIT, 'bonk')
    b.m({ at: HIT, actor: 'p5', do: 'moveTo', to: TOP, dur: 0.4, arc: 10 })
    b.m({ at: r2(HIT + 0.4), actor: 'p5', do: 'squash', amount: 0.2, dur: 0.18 })
    b.s(r2(HIT + 0.4), 'plop')
    // 熊嚇醒，逃走
    b.m({ at: r2(HIT + 0.05), actor: 'bear', do: 'swap', emoji: 'prop:bear-roar' }, { at: r2(HIT + 0.05), actor: 'bear', do: 'hop', amount: 6, dur: 0.3 })
    b.f({ at: r2(HIT + 0.1), kind: 'pop', x: BEARX, y: 34, emoji: '❗', dur: 0.4 })
    const RUN = r2(HIT + 0.45)
    b.m({ at: RUN, actor: 'bear', do: 'swap', emoji: 'prop:bear' }, { at: RUN, actor: 'bear', do: 'moveTo', to: { x: 195, y: BG_ }, dur: 0.55, ease: 'in' })
    b.s(RUN, 'whoosh')
    b.m({ at: r2(HIT + 0.2), actor: 'bunny', do: 'hop', amount: 3, dur: 0.25 })
    b.m(bs(r2(RUN + 0.45), 'wave'), { at: r2(RUN + 0.45), actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    b.say(0.35, '是熊！熊吃了一個，就睡了！')
    return scene({ duration: r2(RUN + 0.95), bg: BG, actors: W2(), ...b.out(), camera: [start(FB2), ...b.out().camera] })
  })(),

  // 是牛！牛一口吃光光！——乳牛衝進來急煞，低頭張大嘴一吸，整堆果咻咻咻全飛進嘴裡，肚子撐圓、打嗝，
  // 搖搖擺擺走掉；猴一顆一顆丟回來（W2）
  'eat:牛': (() => {
    const b = new Bag()
    const CG = gy(COW)
    b.m(show(0.03, 'cow', { x: 180, y: CG }), { at: 0.04, actor: 'cow', do: 'moveTo', to: { x: COWX, y: CG }, dur: 0.24, ease: 'out' })
    b.s(0.04, 'whoosh')
    const BRAKE = 0.28
    b.m({ at: BRAKE, actor: 'cow', do: 'tilt', amount: -6, dur: 0.22 })
    b.f({ at: BRAKE, kind: 'burst', x: r1(COWX + 18), y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.2, dur: 0.4 })
    b.s(BRAKE, 'slide')
    b.f({ at: 0.5, kind: 'burst', actor: 'cow', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.m({ at: 0.6, actor: 'cow', do: 'hop', amount: 2.5, dur: 0.25 })
    b.m(bs(0.5, 'surprised'), { at: 0.5, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    // 停一下才低頭，張大嘴一吸（「一口」1.32）
    const SUCK = 1.08
    b.m({ at: SUCK, actor: 'cow', do: 'swap', emoji: 'prop:cow-drink' })
    const MOUTH = { x: r1(COWX - 21), y: 68 }
    for (const [k, i] of [5, 4, 3, 2, 1, 0].entries()) {
      const at = r2(SUCK + 0.25 + k * 0.07)
      b.m({ at, actor: `p${i}`, do: 'moveTo', to: MOUTH, dur: 0.16, ease: 'in' }, { at: r2(at + 0.16), actor: `p${i}`, do: 'vanish', dur: 0.04 })
    }
    b.f({ at: r2(SUCK + 0.25), kind: 'blow', x: r1(PX - 14), y: 64, to: MOUTH, dur: 0.6 })
    b.s(r2(SUCK + 0.25), 'whoosh')
    // 吃光光：肚子撐圓、打嗝（「吃光光」1.84）
    const FULL = 1.9
    b.m({ at: FULL, actor: 'cow', do: 'swap', emoji: 'prop:cow-full' }, { at: FULL, actor: 'cow', do: 'scaleTo', amount: 1.08, dur: 0.25, ease: 'back' })
    b.s(FULL, 'gulp')
    b.m(bs(FULL, 'surprised'), { at: FULL, actor: 'bunny', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: r2(FULL + 0.1), kind: 'sweat', actor: 'bunny', dur: 0.6 })
    for (const at of [2.25, 2.6]) {
      b.m({ at, actor: 'cow', do: 'hop', amount: 3, dur: 0.22 })
      b.s(at, 'hic')
    }
    // 搖搖擺擺走掉
    const AWAY = 2.85
    b.m({ at: AWAY, actor: 'cow', do: 'flip' }, { at: AWAY, actor: 'cow', do: 'moveTo', to: { x: 205, y: CG }, dur: 1.3, ease: 'in' })
    for (let at = AWAY, i = 0; at < AWAY + 1.3; at = r2(at + 0.22), i++) b.m({ at, actor: 'cow', do: 'tilt', amount: i % 2 ? 6 : -6, dur: 0.21 })
    // 猴一顆一顆丟回來
    for (const [k, i] of [0, 1, 2, 3, 4, 5].entries()) refill(b, r2(2.9 + k * 0.2), i)
    b.m(bs(3.0, 'laugh'))
    const OK = 4.3
    b.m(bs(OK, 'wave'), { at: OK, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    b.say(0.35, '是牛！牛一口吃光光！')
    return scene({ duration: r2(OK + 0.55), bg: BG, actors: W2(), ...b.out(), camera: [start(FB2), ...b.out().camera] })
  })(),

  // 是蟲！蟲在果裡吃了一個洞！——毛毛蟲從天上掉下來，停在藍天前揮手；一跳兩跳跳上那堆果最上面，鑽進去（鏡頭推近到兩倍），
  // 果子抖個不停、咔滋咔滋；果子上多了一個洞，牠的上半身從洞裡探出來揮手（蟲畫在洞後面）；鏡頭拉回，整顆果子帶著牠往遠處的山坡一跳一跳走掉，猴再丟一顆補上（W2）
  'eat:蟲': (() => {
    const b = new Bag()
    const SKY = { x: 88, y: 27 }
    const SIT = { x: r1(TOP.x + 2), y: r1(TOP.y - 10) }
    // 從樹上掉下來，停在兔耳與那堆果中間的藍天前面揮手（「蟲」0.57 亮）
    b.m(show(0.05, 'cat', { x: SKY.x, y: -8 }), { at: 0.06, actor: 'cat', do: 'moveTo', to: SKY, dur: 0.25, ease: 'in' },
      { at: 0.31, actor: 'cat', do: 'swap', emoji: 'prop:caterpillar-wave' }, { at: 0.31, actor: 'cat', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(0.31, 'boing')
    b.f({ at: 0.35, kind: 'burst', x: SKY.x, y: SKY.y, emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    for (const [i, at] of [0.5, 0.7, 0.9].entries()) b.m({ at, actor: 'cat', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.18 })
    b.m({ at: 0.45, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    // 一跳、兩跳，跳到那堆果最上面（「果」1.40）
    const CRAWL = 1.0
    const MIDW = { x: 97, y: 33 }
    b.m({ at: CRAWL, actor: 'cat', do: 'moveTo', to: MIDW, dur: 0.18, arc: 4 }, { at: r2(CRAWL + 0.18), actor: 'cat', do: 'swap', emoji: 'prop:caterpillar' },
      { at: r2(CRAWL + 0.18), actor: 'cat', do: 'moveTo', to: SIT, dur: 0.18, arc: 6 })
    for (const at of [CRAWL, r2(CRAWL + 0.18)]) b.s(at, 'boing')
    b.m({ at: r2(CRAWL + 0.36), actor: 'cat', do: 'squash', amount: 0.2, dur: 0.15 })
    // 鑽進去（蟲畫在果子後面）（「果裡」1.40～1.62）：鏡頭推近到兩倍
    const DIG = 1.4
    b.c(frame(1.3, 0.35, view(19, 77, 92)))
    b.m({ at: DIG, actor: 'cat', do: 'moveTo', to: { x: TOP.x, y: r1(TOP.y - 2) }, dur: 0.3 }, { at: DIG, actor: 'cat', do: 'scaleTo', amount: 0.5, dur: 0.3 },
      { at: r2(DIG + 0.3), actor: 'cat', do: 'vanish', dur: 0.05 })
    b.s(DIG, 'slide')
    // 咔滋咔滋（「吃了」1.85）
    for (let at = 1.75, i = 0; at < 2.45; at = r2(at + 0.1), i++) b.m({ at, actor: 'p5', do: 'shake', amount: 0.8, dur: 0.09 })
    for (const at of [1.8, 2.05, 2.3]) {
      b.s(at, 'crack')
      b.f({ at, kind: 'burst', x: TOP.x, y: r1(TOP.y - 5), emoji: 'prop:popcorn', n: 4, scale: 0.35, dur: 0.3 })
    }
    b.m(bs(1.8, 'surprised'))
    // 一個洞，探頭揮手（「洞」2.74）
    const HOLE = 2.47
    const holeAt = (p: Vec, k = 1): Vec => ({ x: r1(p.x - 1 * k), y: r1(p.y - 6 * k) })
    /** 蟲畫在洞的後面：只有上半身從洞口冒出來 */
    const headAt = (p: Vec, k = 1): Vec => ({ x: r1(p.x - 1 * k), y: r1(p.y - 11 * k) })
    b.m(show(HOLE, 'hole', holeAt(TOP)), { at: HOLE, actor: 'hole', do: 'pop', dur: 0.2 })
    b.s(HOLE, 'poof')
    b.m(show(r2(HOLE + 0.25), 'wh', headAt(TOP)), { at: r2(HOLE + 0.25), actor: 'wh', do: 'pop', dur: 0.2 })
    b.s(r2(HOLE + 0.25), 'blip')
    for (let at = r2(HOLE + 0.5), i = 0; at < HOLE + 1.1; at = r2(at + 0.18), i++) b.m({ at, actor: 'wh', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.17 })
    b.m(bs(r2(HOLE + 0.4), 'laugh'))
    // 鏡頭拉回；果子帶著牠往遠處的山坡（她和那堆果中間的後面）一跳一跳走掉，越來越小
    const GO = 3.6
    b.c(frame(3.4, 0.4, FB2))
    const path: Vec[] = [{ x: 93, y: 52 }, { x: 86, y: 47 }, { x: 80, y: 43 }]
    let k = 1
    for (const [i, p] of path.entries()) {
      const at = r2(GO + i * 0.3)
      const dur = 0.28
      k *= 0.75
      b.m({ at, actor: 'p5', do: 'moveTo', to: p, dur, arc: 6 }, { at, actor: 'hole', do: 'moveTo', to: holeAt(p, k), dur, arc: 6 }, { at, actor: 'wh', do: 'moveTo', to: headAt(p, k), dur, arc: 6 })
      for (const id of ['p5', 'hole', 'wh']) b.m({ at, actor: id, do: 'scaleTo', amount: 0.75, dur })
      b.s(r2(at + dur), 'tap')
    }
    const GONE = r2(GO + 0.9)
    for (const id of ['p5', 'hole', 'wh']) b.m({ at: GONE, actor: id, do: 'vanish', dur: 0.15 })
    // 猴補一顆
    refill(b, 4.65, 5)
    const OK = 5.05
    b.m(bs(OK, 'wave'), { at: OK, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    b.say(0.35, '是蟲！蟲在果裡吃了一個洞！')
    return scene({ duration: r2(OK + 0.55), bg: BG, actors: W2(), ...b.out(), camera: [start(FB2), ...b.out().camera] })
  })(),

  // 大家都吃了。小兔也要吃大果！——猴從樹上跳下來，把那堆果一顆一顆塞進嘴裡吃光；小兔轉身走到她的大果旁，流口水，
  // 把大果舉起來，張大嘴……果子抖了一下
  bite: (() => {
    const b = new Bag()
    // 猴跳下來吃光那堆（「大家都吃了」0.3～1.4）
    const MDOWN = 0.15
    const MSPOT = { x: 116, y: MG }
    b.m({ at: MDOWN, actor: 'mk', do: 'swap', emoji: M('monkey-ride') }, { at: MDOWN, actor: 'mk', do: 'moveTo', to: MSPOT, dur: 0.35, arc: 6, ease: 'in' })
    b.m({ at: r2(MDOWN + 0.35), actor: 'mk', do: 'swap', emoji: M('monkey') })
    b.s(r2(MDOWN + 0.35), 'plop')
    const MOUTH = { x: 112, y: 56 }
    for (const [k, i] of [5, 4, 3, 2, 1, 0].entries()) {
      const at = r2(0.6 + k * 0.15)
      b.m({ at, actor: `p${i}`, do: 'moveTo', to: MOUTH, dur: 0.12, arc: 4 }, { at: r2(at + 0.12), actor: `p${i}`, do: 'vanish', dur: 0.03 })
      b.m({ at: r2(at + 0.12), actor: 'mk', do: 'squash', amount: i % 2 ? 0.1 : -0.1, dur: 0.12 })
      if (k % 2 === 0) b.s(r2(at + 0.12), 'gulp')
    }
    b.m({ at: 1.55, actor: 'mk', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 1.6, kind: 'pop', actor: 'mk', emoji: '😋', dur: 0.5, dy: 6 })
    b.m({ at: 3.2, actor: 'mk', do: 'hop', amount: 2, dur: 0.22 })
    b.m(bs(0.7, 'surprised'), { at: 0.7, actor: 'bunny', do: 'hop', amount: 2, dur: 0.22 })
    b.f({ at: 0.75, kind: 'pop', actor: 'bunny', emoji: '❗', dur: 0.4, dx: 7, dy: 8 })
    // 小兔轉身去拿大果（「小兔也要吃大果」1.58～2.93）
    const TURN = 1.4
    const AX = 58
    b.m({ at: TURN, actor: 'bunny', do: 'flip' }, bs(TURN, 'walk'), bm(TURN, 0.4, AX))
    b.c(frame(1.4, 0.5, FC2))
    b.m(bs(1.85, 'drool'), { at: 1.85, actor: 'bunny', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 1.9, kind: 'pop', actor: 'bunny', emoji: '💧', dur: 0.45, dx: -4, dy: 3 })
    // 舉起來（「吃」2.48）、送到嘴邊張大嘴（「大果」2.71）
    const PICK = 2.2
    b.m(bs(PICK, 'lift'), { at: PICK, actor: 'big', do: 'moveTo', to: overhead(AX), dur: 0.25, ease: 'out' }, { at: PICK, actor: 'bunny', do: 'squash', amount: -0.08, dur: 0.2 })
    b.s(PICK, 'whoosh')
    const EAT = 2.65
    b.m(bs(EAT, 'eat'), { at: EAT, actor: 'big', do: 'moveTo', to: atMouth(AX), dur: 0.2, ease: 'in' }, { at: EAT, actor: 'bunny', do: 'squash', amount: 0.08, dur: 0.2 })
    // 果子抖了一下
    const WIG = 3.15
    b.m({ at: WIG, actor: 'big', do: 'shake', amount: 1, dur: 0.3 })
    b.f({ at: WIG, kind: 'pop', x: atMouth(AX).x, y: 36, emoji: '❓', dur: 0.5 })
    b.s(WIG, 'tap')
    b.m(bs(r2(WIG + 0.2), 'surprised'))
    b.say(0.3, '大家都吃了。小兔也要吃大果！')
    return scene({ duration: 3.85, bg: BG, actors: W2(), ...b.out(), camera: [start(FB2), ...b.out().camera] })
  })(),

  // 大果裡都是蟲！小兔的肚子叫了！——一隻、兩隻、三隻、四隻毛毛蟲從大果裡探出頭來，第四隻最高、把那堆果旁邊的猴也嚇一跳；
  // 小兔把果子放下、往後跳；她的肚子咕嚕咕嚕叫——蟲聽到了，一起縮回洞裡；再探出一隻偷看，跟小兔對看，
  // 牠托著一小塊果遞過來，她伸手接住、看一看，再一口吃掉，兩個一起笑
  end: (() => {
    const b = new Bag()
    const AX = 58
    const A0 = atMouth(AX)
    const MSPOT = { x: 116, y: MG }
    // 從果子後面冒出來：探出頭的位置（相對大果；都在果子的上面與左邊，不蓋到她的臉）
    const OUT: Vec[] = [{ x: -7, y: -8 }, { x: -2, y: -16 }, { x: 6, y: -17 }, { x: 12, y: -23 }]
    const pops = [0.4, 0.65, 0.9, 1.15]
    for (const [i, at] of pops.entries()) {
      const id = `w${i + 1}`
      b.m(show(at, id, A0), { at: r2(at + 0.01), actor: id, do: 'moveTo', to: { x: r1(A0.x + OUT[i].x), y: r1(A0.y + OUT[i].y) }, dur: 0.18, ease: 'back' })
      b.s(at, 'blip')
      b.m({ at, actor: 'big', do: 'squash', amount: 0.1, dur: 0.15 })
    }
    b.m({ at: 1.15, actor: 'w4', do: 'scaleTo', amount: 1.3, dur: 0.2, ease: 'back' })
    b.m(bs(0.45, 'surprised'), { at: 0.45, actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 })
    b.f({ at: 0.5, kind: 'pop', x: r1(AX + 8), y: 30, emoji: '❗', dur: 0.4 })
    // 第四隻探得最高——連猴都嚇一跳（「蟲」1.34）
    const SCARE = 1.3
    b.m({ at: SCARE, actor: 'mk', do: 'hop', amount: 7, dur: 0.35 }, { at: r2(SCARE + 0.35), actor: 'mk', do: 'squash', amount: 0.15, dur: 0.2 })
    b.f({ at: SCARE, kind: 'pop', x: MSPOT.x, y: 42, emoji: '❗', dur: 0.45 })
    b.f({ at: r2(SCARE + 0.4), kind: 'sweat', actor: 'mk', dur: 0.6 })
    b.s(SCARE, 'boing')
    // 小兔把果子放在地上，往後一跳（「小兔」1.69）
    const DOWN = 1.55
    const GROUND = BIG_DOWN
    const AWAY = 71
    b.m({ at: DOWN, actor: 'big', do: 'moveTo', to: GROUND, dur: 0.25, ease: 'in' })
    for (const [i, o] of OUT.entries()) b.m({ at: DOWN, actor: `w${i + 1}`, do: 'moveTo', to: { x: r1(GROUND.x + o.x), y: r1(GROUND.y + o.y) }, dur: 0.25, ease: 'in' })
    b.s(r2(DOWN + 0.25), 'plop')
    b.m(bs(DOWN, 'scared'), bm(DOWN, 0.3, AWAY, BY, { arc: 5 }))
    for (let at = 1.85, i = 0; at < 2.75; at = r2(at + 0.2), i++) {
      for (const k of [1, 2, 3, 4]) b.m({ at: r2(at + k * 0.03), actor: `w${k}`, do: 'tilt', amount: (i + k) % 2 ? -12 : 12, dur: 0.18 })
    }
    // 肚子咕嚕咕嚕叫（「肚子」2.31、「叫」2.72）
    const HUNGRY = 2.15
    b.m(bs(HUNGRY, 'hungry'), { at: HUNGRY, actor: 'bunny', do: 'squash', amount: 0.1, dur: 0.2 })
    for (const at of [2.35, 2.6]) {
      b.m({ at, actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.2 })
      b.s(at, 'rumble')
    }
    b.c({ at: 2.35, dur: 0.45, do: 'shake', amount: 0.35 })
    // 蟲聽到了：一起縮回洞裡
    const HIDE = 2.8
    b.f({ at: HIDE, kind: 'pop', x: r1(GROUND.x + 2), y: 36, emoji: '❗', dur: 0.4 })
    for (const k of [1, 2, 3, 4]) {
      const at = r2(HIDE + (k - 1) * 0.05)
      b.m({ at, actor: `w${k}`, do: 'moveTo', to: GROUND, dur: 0.14, ease: 'in' }, { at: r2(at + 0.12), actor: `w${k}`, do: 'vanish', dur: 0.03 })
    }
    b.s(HIDE, 'slide')
    b.m({ at: r2(HIDE + 0.2), actor: 'big', do: 'squash', amount: 0.15, dur: 0.2 })
    b.m(bs(r2(HIDE + 0.1), 'surprised'))
    // 再探出一隻偷看，跟小兔對看
    const PEEK = 3.25
    const PEEKAT = { x: r1(GROUND.x + 7), y: r1(GROUND.y - 13) }
    b.m(show(PEEK, 'w1', GROUND), { at: r2(PEEK + 0.01), actor: 'w1', do: 'moveTo', to: PEEKAT, dur: 0.3, ease: 'out' })
    b.m({ at: r2(PEEK + 0.35), actor: 'w1', do: 'tilt', amount: 14, dur: 0.3 })
    b.m(bs(3.35, 'ponder'), { at: 3.35, actor: 'bunny', do: 'tilt', amount: -8, dur: 0.3 })
    // 牠托著一小塊果遞過來；小兔伸手接住，看一看（停一拍），再一口吃掉
    const GIVE = 3.7
    const HELD = { x: r1(PEEKAT.x + 4), y: r1(PEEKAT.y - 3) }
    b.m(show(GIVE, 'bit', HELD), { at: GIVE, actor: 'bit', do: 'pop', dur: 0.2 }, { at: GIVE, actor: 'w1', do: 'tilt', amount: -16, dur: 0.3 })
    b.s(GIVE, 'blip')
    const TAKE = 3.95
    const HAND = { x: r1(AWAY - 0.38 * S), y: r1(BY - 0.15 * S) }
    b.m(bs(TAKE, 'reach'), { at: TAKE, actor: 'bit', do: 'moveTo', to: HAND, dur: 0.15 })
    b.s(TAKE, 'tap')
    b.m({ at: r2(TAKE + 0.2), actor: 'bunny', do: 'tilt', amount: -6, dur: 0.3 }, { at: r2(TAKE + 0.2), actor: 'bit', do: 'hop', amount: 1.5, dur: 0.3 })
    const MOUTH = { x: r1(AWAY - 0.21 * S), y: r1(BY - 0.18 * S) }
    const BITE = r2(TAKE + 0.55)
    b.m(bs(BITE, 'eat'), { at: BITE, actor: 'bit', do: 'moveTo', to: MOUTH, dur: 0.12 }, { at: r2(BITE + 0.12), actor: 'bit', do: 'vanish', dur: 0.05 },
      { at: r2(BITE + 0.12), actor: 'bunny', do: 'squash', amount: 0.1, dur: 0.2 })
    b.s(r2(BITE + 0.12), 'gulp')
    // 兩個一起笑
    const LAUGH = r2(BITE + 0.4)
    b.m(bs(LAUGH, 'laugh'), { at: LAUGH, actor: 'bunny', do: 'hop', amount: 3, dur: 0.25 }, { at: LAUGH, actor: 'w1', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(LAUGH + 0.05), kind: 'burst', x: 52, y: 40, emoji: '💕', n: 4, scale: 0.7, dur: 0.6 })
    b.m({ at: r2(LAUGH + 0.35), actor: 'bunny', do: 'hop', amount: 2.5, dur: 0.22 }, { at: r2(LAUGH + 0.35), actor: 'w1', do: 'tilt', amount: 14, dur: 0.22 })
    b.m({ at: r2(LAUGH + 0.2), actor: 'mk', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.3, '大果裡都是蟲！小兔的肚子叫了！')
    return scene({
      duration: r2(LAUGH + 0.75), bg: BG,
      actors: CAST(bunny('surprised', AX, { flip: false }), { mk: { emoji: M('monkey'), ...MSPOT, hidden: false }, hang: { hidden: true }, big: { ...A0, hidden: false } }),
      ...b.out(), camera: [start(FC2), ...b.out().camera],
    })
  })(),
}

export default scenes
