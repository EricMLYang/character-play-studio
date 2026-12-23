import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 海龍王，生日快樂！：海龍王（hero:dragonking）的第二本故事（第一本是跟雷公比「誰最大」）。粉紅色的下午，海邊，頭上掛著彩旗。
// 蟹兵（左，朝右）送禮物、蝦兵（右，朝左）幫忙；海龍王站在右邊朝左，禮物盒放在他前面的地上。
//
// 今天是海龍王的生日：他捻著鬍鬚得意；兩個兵拉響彩炮、跳起來，氣球飄上去；他亮相；蟹兵丟來一個禮物，咚地落在他面前，他開心地跳（W1）。
// 打開看，是＿（全部都要；開頭結尾都是 W1；東西都先從盒子裡彈出來，在盒子上方的空中放大亮相半秒）：
//   星：星星飛過來啪地黏在他臉上（近景），他伸手亂摸，往後撞到蝦兵、往前絆到盒子撲倒，星星彈開飛回天上；他爬起來。
//   蝶：蝴蝶繞著他的頭飛，停在他的鼻尖（近景，蝴蝶大到看得清翅膀）；他仰頭「哈——」、再仰、憋到整顆頭鼓起來——往前一大噴，
//     蟹兵被噴得在空中翻滾、掉進海裡濺起水花（都在畫面裡）；蝴蝶還停在鼻子上，最後自己飛走；蟹兵爬起來暈暈地走回原位。
//   蛙：青蛙跳到他頭上，把金冠擠飛，金冠掉在蟹兵頭上；青蛙坐在他光光的頭頂呱呱叫，叫一下他就被壓一下；青蛙跳進海裡，蟹兵把金冠丟回來。
//   每段最後：打開的盒子噗一團煙不見，蟹兵再丟一個新的禮物過來（W1）。
// 大蛋糕來了！上面有火：蟹兵把禮物盒扛走，換頂著一個插滿蠟燭的大蛋糕走回來，放在地上；蠟燭的火一下冒起來（🔥 疊在畫好的小火上）。
// 他用力，火變大了：他憋氣、吹（angry 的嘟嘴＋💨），火歪一下彈回來、大一號；再吹一次，火大到像營火，他嚇一跳，兩個兵嚇得舉手（W2）。
// ＿來了（都可以；結尾都是 E：火沒了、蛋糕不見了，他站在原地哭，兩個兵立正）：
//   水：他背後的海捲起一道大浪，亮相半秒，撲過來——火熄了，蛋糕泡水、小魚躺在上面，他頭暈坐在地上頂著海草，兩個兵濕答答；
//     浪退回去，又一道小浪把濕蛋糕捲走；大家甩甩水，他哭了。
//   雷：雷公從左上飛來亮相，舉槌敲鼓，一道雷劈在蛋糕上——火熄了，蛋糕變黑冒煙，電還跳到他身上（毛炸開、再變焦黑），兩個兵頭上炸出黑色刺刺頭；
//     黑蛋糕垮成一堆灰，雷公不好意思地飛走；噗一團煙大家變回來，他哭了。
//   屁：他轉過身、憋紅臉，噗——一大團屁雲把火吹熄；再一吹，蛋糕飛起來糊在蟹兵臉上（近景）；蟹兵舔一舔、好吃，吃光；他轉回來看，哭了。
// 小蛋糕來了！海龍王，生日快樂：蟹兵捧著一個插一根小蠟燭的杯子蛋糕走過來，他不哭了；他輕輕一吹，火就熄了，一口吃掉；彩炮、歡呼、亮相。
// 聲音：彩炮 cheer、禮物 plop、盒子打開 poof、星星 boing、撞 bonk、噴嚏 achoo、青蛙 blip、金冠 clink、火 whoosh、吹 deflate、浪 rumble／splash、
//   雷 crack、屁 deflate／rumble、蛋糕糊臉 plop、舔 gulp。
//
// 站位（接戲靠這幾個數字）：海龍王 size 40 站在 DX、朝左；蟹兵 CRX（flip 朝右）、蝦兵 SHX；禮物盒、蛋糕都在 GX 的地上。
// W1（等「打開看，是＿」）：海龍王 happy；蓋著的禮物盒在 GX；兩個兵立正。
// W2（等「＿來了」）：海龍王 surprised；蛋糕在 GX、上面五團大火（FLAME_K2 倍）；兩個兵 scared。
// E（三個結局的結尾＝最後一頁的開頭）：海龍王 cry；沒有蛋糕、沒有火、沒有禮物盒；兩個兵立正。
// 鏡頭：整本固定在 WC（海龍王佔畫面高度一半，兩個兵都在畫面裡），近景另外寫。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 粉紅色的下午：粉紅到奶油色的天（青藍色的海龍王、橘紅的兵都襯得出來）、深藍的海 */
const BG = { top: '#F59BBE', bottom: '#FFE7C8', floor: '#2389D2', scenery: 'sea' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)
/** 地上的東西（以腳底放大）畫出來的中心 */
const groundY = (size: number) => r1(77 - 0.42 * eff(size))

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
/** 整本固定的鏡頭（x 21～143、y 15～85） */
const WC: Frame = { z: 1.3, c: { x: 82, y: 50 } }
const close = (c: Vec, z = 1.9): Frame => ({ z, c })

// —— 海龍王：朝左
const DS = 40
const DG = gy(DS)
const DX = 98
const DK = (pose: string) => `hero:dragonking/${pose}`
const dk = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'dk', emoji: DK(pose), x: DX, y: DG, size: DS, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dk', do: 'swap', emoji: DK(pose) })
/** 他圖上 (u, v) 那一點（朝左；站在 x） */
const onDk = (u: number, v: number, x = DX): Vec => ({ x: r1(x + (u - 0.5) * DS), y: r1(DG + (v - 0.5) * DS) })

// —— 兩個兵：蟹兵在左（朝右）、蝦兵在右（朝左）
const GS = 24
const GG = gy(GS)
const CRX = 40
const SHX = 125
const PR = (name: string) => `prop:${name}`
const cr = (pose = 'crab-guard', more: Partial<Actor> = {}): Actor => ({ id: 'cr', emoji: PR(pose), x: CRX, y: GG, size: GS, flip: true, ...more })
const sh = (pose = 'shrimp-guard', more: Partial<Actor> = {}): Actor => ({ id: 'sh', emoji: PR(pose), x: SHX, y: GG, size: GS, ...more })
const crs = (at: number, pose: string): Move => ({ at, actor: 'cr', do: 'swap', emoji: PR(pose) })
const shs = (at: number, pose: string): Move => ({ at, actor: 'sh', do: 'swap', emoji: PR(pose) })
/** 蟹兵頭盔頂（翻面朝右；畫出來放大過） */
const CRAB_TOP: Vec = { x: r1(CRX - 0.02 * eff(GS)), y: r1(77 - 0.86 * eff(GS)) }
/** 蟹兵的臉（兩顆大眼睛中間） */
const CRAB_FACE: Vec = { x: r1(CRX + 0.03 * eff(GS)), y: r1(77 - 0.62 * eff(GS)) }

// —— 頭上的彩旗（只是裝飾，一直掛著）
const flags = (): Actor[] => [
  { id: 'flag1', emoji: 'prop:bunting', x: 46, y: 6, size: 52, float: true },
  { id: 'flag2', emoji: 'prop:bunting', x: 112, y: 6, size: 52, float: true },
]

// —— 禮物盒（蓋著的 gift、打開的 gift-open）
const GX = 66
const GFT = 18
const GIFT_Y = gy(GFT)
const gift = (more: Partial<Actor> = {}): Actor => ({ id: 'gift', emoji: 'prop:gift', x: GX, y: GIFT_Y, size: GFT, ...more })
/** 盒口（東西從這裡彈出來） */
const BOX_TOP: Vec = { x: GX, y: r1(77 - 0.7 * eff(GFT)) }
/** 東西放大亮相的地方：盒子上方的空中（蟹兵頭上、海龍王前面都空著） */
const SHOW: Vec = { x: 64, y: 37 }
/** 亮相時放大幾倍 */
const BIG = 2.1

// —— 大蛋糕（birthday-cake：五根蠟燭上畫了小火；火熄了換成 cake、縮一點對齊）
const CK = 28
const CAKE_Y = gy(CK)
const cake = (more: Partial<Actor> = {}): Actor => ({ id: 'cake', emoji: 'prop:birthday-cake', x: GX, y: CAKE_Y, size: CK, ...more })
const CAKE_C = groundY(CK)
/** 五根蠟燭的火在 birthday-cake 圖上的位置（u、火的底 v） */
const WICKS: [number, number][] = [[0.31, 0.19], [0.415, 0.2], [0.512, 0.15], [0.61, 0.2], [0.712, 0.19]]
const FL = 4
/** 第 i 團火放大 k 倍時的中心：火的底留在燭芯上，往上長 */
const flameAt = (i: number, k: number): Vec => {
  const [u, v] = WICKS[i]
  const e = eff(CK)
  return { x: r1(GX + (u - 0.5) * e), y: r1(CAKE_C + (v - 0.5) * e - 0.42 * eff(FL) * k + 0.6) }
}
const FLAME_K1 = 1.5
const FLAME_K2 = 1.5 * 1.45 * 1.45
const flames = (k: number, hidden = false): Actor[] =>
  WICKS.map((_, i) => ({ id: `f${i}`, emoji: '🔥', ...flameAt(i, k), size: r2(FL * k), float: true, hidden }))
/** 火一直在跳（每團輪流拉長一下） */
const flicker = (b: Bag, t0: number, t1: number) => {
  for (let at = t0, j = 0; at < t1 - 0.1; at = r2(at + 0.12), j++) b.m({ at, actor: `f${j % 5}`, do: 'squash', amount: j % 2 ? -0.18 : -0.1, dur: 0.22 })
}
/** 火全部歪一邊（被吹、被屁），做完回原狀 */
const lean = (b: Bag, at: number, deg: number, dur: number) => {
  for (let i = 0; i < 5; i++) b.m({ at: r2(at + 0.02 * i), actor: `f${i}`, do: 'tilt', amount: deg, dur })
}
/** 火熄了：一團一團不見、冒煙 */
const douse = (b: Bag, at: number, k: number) => {
  for (let i = 0; i < 5; i++) {
    b.m({ at: r2(at + 0.03 * i), actor: `f${i}`, do: 'vanish', dur: 0.12 })
  }
  for (const i of [0, 2, 4]) b.f({ at: r2(at + 0.05), kind: 'burst', ...flameAt(i, k), emoji: 'prop:smoke', n: 1, scale: 0.7, dur: 0.5 })
}

// —— 金冠（props-55 的 dk-crown，size 8.5 跟他頭上的一樣大）
const CRS = 8.5
/** idle 的冠在圖的 u 0.47、v 0.15；thud 的頭頂在 u 0.52、v 0.2 */
const KING_HEAD = onDk(0.47, 0.15)
const THUD_HEAD = onDk(0.52, 0.2)

/** 噗一團煙（蓋住換圖的那一格） */
const poof = (b: Bag, at: number, p: Vec, scale = 2.2) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
}
/** 蟹兵丟一個新的禮物過來：從他的螯上冒出來，拋到 GX 落地（W1 的禮物盒） */
const toss = (b: Bag, at: number) => {
  b.m({ at, actor: 'cr', do: 'squash', amount: -0.14, dur: 0.25 }, { at, actor: 'cr', do: 'hop', amount: 2, dur: 0.25 })
  b.m(
    { at: r2(at - 0.02), actor: 'gift', do: 'swap', emoji: 'prop:gift' },
    { at: r2(at - 0.02), actor: 'gift', do: 'moveTo', to: { x: r1(CRX + 4), y: r1(CRAB_TOP.y - 4) }, dur: 0.01 },
    { at, actor: 'gift', do: 'pop', dur: 0.01 },
    { at: r2(at + 0.02), actor: 'gift', do: 'moveTo', to: { x: GX, y: GIFT_Y }, arc: 10, dur: 0.38, ease: 'in' },
    { at: r2(at + 0.02), actor: 'gift', do: 'spin', times: 1, dur: 0.38 },
  )
  b.s(at, 'whoosh').s(r2(at + 0.4), 'plop')
  return r2(at + 0.4)
}
/** 打開的盒子噗一團煙不見，再丟一個新的過來；海龍王開心地跳（回到 W1） */
const nextGift = (b: Bag, at: number) => {
  poof(b, at, { x: GX, y: r1(GIFT_Y - 2) }, 1.6)
  b.m({ at: r2(at + 0.08), actor: 'gift', do: 'vanish', dur: 0.01 })
  const LAND = toss(b, r2(at + 0.3))
  b.m(ds(LAND, 'happy'), { at: LAND, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
  b.f({ at: r2(LAND + 0.05), kind: 'burst', actor: 'dk', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
  return LAND
}
/** 盒子打開：海龍王伸手、盒子一彈換成打開的，東西 id 從盒口彈到 SHOW 放大亮相（at 是彈出來那一刻） */
const openBox = (b: Bag, at: number, id: string, big = BIG) => {
  b.m(ds(r2(at - 0.2), 'reach'))
  b.m({ at: r2(at - 0.15), actor: 'gift', do: 'squash', amount: 0.2, dur: 0.15 })
  b.m({ at, actor: 'gift', do: 'swap', emoji: 'prop:gift-open' }, { at, actor: 'gift', do: 'hop', amount: 2, dur: 0.2 })
  b.f({ at, kind: 'burst', ...BOX_TOP, emoji: '✨', n: 6, scale: 0.9, dur: 0.4 })
  b.s(at, 'poof')
  b.m(
    { at, actor: id, do: 'pop', dur: 0.01 },
    { at, actor: id, do: 'moveTo', to: SHOW, dur: 0.3, ease: 'out' },
    { at, actor: id, do: 'scaleTo', amount: big, dur: 0.3, ease: 'back' },
  )
  b.f({ at: r2(at + 0.3), kind: 'burst', ...SHOW, emoji: '✨', n: 6, scale: 1.1, dur: 0.45 })
  b.m(ds(r2(at + 0.15), 'surprised'), { at: r2(at + 0.15), actor: 'dk', do: 'hop', amount: 3, dur: 0.22 })
}

/** 地上的東西（size）要讓腳底在 feetY（例如頂在蟹兵頭上）：寫進劇本的 y（引擎會把離地高度一起放大） */
const liftY = (size: number, feetY: number) => r1(77 - (77 - feetY) / castScale(size) - 0.42 * size)
/** 蝦兵頭盔頂（朝左） */
const SH_TOP: Vec = { x: r1(SHX + 0.1 * eff(GS)), y: r1(77 - 0.86 * eff(GS)) }
/** 炸開的刺刺頭（hair-puff 下緣弧線的中間在 v 0.75）戴在 head 那一點 */
const HP = 14
const hairOn = (head: Vec): Vec => ({ x: head.x, y: r1(head.y - 0.25 * eff(HP) + 1) })
/** 蛋糕的火熄了：換成沒有蠟燭的 cake（同一刻 filter 染成泡水的、燒焦的） */
const unlit = (b: Bag, at: number, filter = '') => {
  b.m({ at, actor: 'cake', do: 'swap', emoji: 'prop:cake' }, { at, actor: 'cake', do: 'tint', filter }, { at, actor: 'cake', do: 'scaleTo', amount: 0.85, dur: 0.01 })
}
/** 火一團一團放大 k 倍（底留在燭芯上） */
const grow = (b: Bag, at: number, from: number, k: number, dur = 0.25) => {
  for (let i = 0; i < 5; i++) {
    const t = r2(at + 0.03 * i)
    b.m({ at: t, actor: `f${i}`, do: 'scaleTo', amount: k, dur, ease: 'back' }, { at: t, actor: `f${i}`, do: 'moveTo', to: flameAt(i, from * k), dur, ease: 'back' })
  }
}

/** W1：兩個兵立正、蓋著的禮物盒、開心等著的海龍王 */
const W1 = (...extra: Actor[]): Actor[] => [...flags(), gift(), cr(), sh(), dk('happy'), ...extra]
/** W2：蛋糕和大火、嚇到的海龍王、兩個兵舉手 */
const W2 = (...extra: Actor[]): Actor[] => [...flags(), cake(), ...flames(FLAME_K2), cr('crab-guard-scared'), sh('shrimp-guard-scared'), dk('surprised'), ...extra]
/** E：沒有蛋糕，他在哭 */
const E = (...extra: Actor[]): Actor[] => [...flags(), cr(), sh(), dk('cry'), ...extra]

const scenes: Scenes = {
  // 今天是海龍王的生日！——他捻著鬍鬚得意；兩個兵拉彩炮、跳起來，氣球飄上去；他亮相；蟹兵丟來一個禮物，他開心地跳（W1）
  bday: (() => {
    const b = new Bag()
    b.m(ds(0.1, 'stroke'), { at: 0.2, actor: 'dk', do: 'tilt', amount: -6, dur: 0.35 })
    b.f({ at: 0.15, kind: 'burst', actor: 'dk', emoji: '✨', n: 3, dy: -12, scale: 0.8, dur: 0.45 })
    // 彩炮！
    const POP = 0.45
    for (const [who, dx] of [['cr', 8], ['sh', -8]] as const) {
      b.m({ at: POP, actor: who, do: 'hop', amount: 5, dur: 0.3 }, { at: POP, actor: who, do: 'squash', amount: -0.15, dur: 0.3 })
      b.f({ at: POP, kind: 'burst', actor: who, emoji: '🎉', n: 1, dx, dy: -4, scale: 1.4, dur: 0.6 }, { at: r2(POP + 0.1), kind: 'burst', actor: who, emoji: '🎊', n: 5, dx, dy: -8, scale: 1.0, dur: 0.6 })
    }
    b.s(POP, 'cheer')
    // 氣球飄上去
    for (const [i, x] of [24, 52, 140].entries()) {
      b.m({ at: r2(0.6 + 0.15 * i), actor: `bal${i}`, do: 'pop', dur: 0.15 }, { at: r2(0.6 + 0.15 * i), actor: `bal${i}`, do: 'moveTo', to: { x: r1(x + (i % 2 ? 6 : -6)), y: -12 }, dur: 2.4, ease: 'in' })
    }
    // 亮相
    b.m(ds(0.85, 'show'), { at: 0.85, actor: 'dk', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: 0.9, kind: 'burst', actor: 'dk', emoji: '✨', n: 6, dy: -12, scale: 1.0, dur: 0.6 })
    b.s(0.85, 'clink')
    b.m({ at: 1.3, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, { at: 1.45, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 })
    b.m(ds(1.75, 'laugh'), { at: 1.8, actor: 'dk', do: 'squash', amount: 0.1, dur: 0.25 }, { at: 2.05, actor: 'dk', do: 'squash', amount: 0.1, dur: 0.25 })
    // 蟹兵丟來一個禮物
    const LAND = toss(b, 2.3)
    b.m(ds(LAND, 'surprised'), { at: LAND, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(LAND + 0.02), kind: 'pop', actor: 'dk', emoji: '❗', dur: 0.4, dx: -4 })
    b.m(ds(r2(LAND + 0.35), 'happy'), { at: r2(LAND + 0.35), actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
    b.s(r2(LAND + 0.35), 'cheer')
    b.say(0.5, '今天是海龍王的生日！')
    return scene({
      duration: r2(LAND + 0.95),
      bg: BG,
      actors: [
        ...flags(),
        ...[24, 52, 140].map((x, i): Actor => ({ id: `bal${i}`, emoji: '🎈', x, y: 62, size: 9, float: true, hidden: true })),
        gift({ hidden: true }), cr(), sh(), dk('smug'),
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是星星！星星在他的臉上！他看不見了！——星星從盒子裡彈出來亮相，啪地黏在他臉上（近景）；他伸手亂摸，往後撞到蝦兵、
  // 往前絆到盒子撲倒，星星彈開飛回天上；他坐起來頭暈，跳回原位；新的禮物（W1）
  'gift:星': (() => {
    const b = new Bag()
    const SS = 8
    openBox(b, 0.25, 'star')
    b.m({ at: 0.6, actor: 'star', do: 'spin', times: 1, dur: 0.4 }, { at: 0.75, actor: 'star', do: 'hop', amount: 2, dur: 0.3 })
    b.s(0.25, 'boing')
    // 啪！黏在臉上
    const HIT = 1.15
    const FACE = (x: number) => onDk(0.39, 0.3, x)
    b.m(ds(0.85, 'happy'), { at: 0.9, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.m({ at: 0.95, actor: 'star', do: 'moveTo', to: FACE(DX), dur: 0.2, ease: 'in' }, { at: 0.95, actor: 'star', do: 'scaleTo', amount: r2(1.9 / BIG), dur: 0.2 })
    b.m(ds(HIT, 'reach'), { at: HIT, actor: 'star', do: 'moveTo', to: FACE(DX), dur: 0.01 }, { at: HIT, actor: 'star', do: 'squash', amount: 0.25, dur: 0.2 })
    b.m({ at: HIT, actor: 'dk', do: 'moveTo', to: { x: 101, y: DG }, dur: 0.15, ease: 'out' }, { at: HIT, actor: 'star', do: 'moveTo', to: FACE(101), dur: 0.15, ease: 'out' })
    b.s(HIT, 'plop')
    b.c(frame(1.05, 0.2, close(onDk(0.42, 0.33), 1.9)), frame(1.85, 0.3, WC))
    b.f({ at: r2(HIT + 0.05), kind: 'burst', ...FACE(101), emoji: '✨', n: 5, scale: 0.9, dur: 0.4 })
    // 伸手亂摸：左右摸一摸，往後退，撞到蝦兵
    const walk = (at: number, x: number, dur: number, ease: Move['ease'] = 'inOut') => b.m(
      { at, actor: 'dk', do: 'moveTo', to: { x, y: DG }, dur, ease }, { at, actor: 'star', do: 'moveTo', to: FACE(x), dur, ease },
    )
    for (const [i, at] of [1.7, 1.95, 2.2].entries()) b.m({ at, actor: 'dk', do: 'tilt', amount: i % 2 ? 9 : -9, dur: 0.22 }, { at, actor: 'star', do: 'tilt', amount: i % 2 ? 9 : -9, dur: 0.22 })
    b.f({ at: 1.75, kind: 'sweat', actor: 'dk', dur: 0.6 })
    b.s(1.7, 'hic')
    walk(2.45, 109, 0.35, 'in')
    const BUMP = 2.8
    b.m(shs(BUMP, 'shrimp-guard-scared'), { at: BUMP, actor: 'sh', do: 'moveTo', to: { x: 134, y: GG }, dur: 0.2, ease: 'out' }, { at: BUMP, actor: 'sh', do: 'hop', amount: 4, dur: 0.3 })
    b.m({ at: BUMP, actor: 'dk', do: 'squash', amount: 0.12, dur: 0.2 }, { at: BUMP, actor: 'star', do: 'squash', amount: 0.12, dur: 0.2 })
    b.f({ at: BUMP, kind: 'burst', x: 119, y: 58, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.c({ at: BUMP, dur: 0.2, do: 'shake', amount: 0.6 })
    b.s(BUMP, 'bonk')
    // 往前衝，絆到盒子撲倒
    walk(3.1, 82, 0.4, 'in')
    const TRIP = 3.5
    b.m(ds(TRIP, 'flat'), { at: TRIP, actor: 'dk', do: 'moveTo', to: { x: 68, y: DG }, dur: 0.2, ease: 'out' })
    b.m({ at: TRIP, actor: 'gift', do: 'squash', amount: 0.25, dur: 0.2 })
    b.s(TRIP, 'bonk')
    b.c({ at: r2(TRIP + 0.15), dur: 0.3, do: 'shake', amount: 0.9 })
    // 星星彈開，飛回天上（閃一下）
    b.m({ at: TRIP, actor: 'star', do: 'moveTo', to: { x: 56, y: 24 }, dur: 0.35, ease: 'out' }, { at: TRIP, actor: 'star', do: 'spin', times: 2, dur: 0.7 },
      { at: r2(TRIP + 0.35), actor: 'star', do: 'moveTo', to: { x: 72, y: -14 }, dur: 0.4, ease: 'in' })
    b.f({ at: r2(TRIP + 0.6), kind: 'burst', x: 70, y: 12, emoji: '✨', n: 6, scale: 1, dur: 0.5 })
    b.s(TRIP, 'boing')
    b.m(shs(r2(TRIP + 0.1), 'shrimp-guard-giggle'), { at: r2(TRIP + 0.4), actor: 'sh', do: 'moveTo', to: { x: SHX, y: GG }, dur: 0.3 }, shs(r2(TRIP + 1.2), 'shrimp-guard'))
    b.m(crs(r2(TRIP + 0.15), 'crab-guard-giggle'), crs(r2(TRIP + 1.1), 'crab-guard'))
    // 坐起來頭暈，跳回原位
    const UP = r2(TRIP + 0.55)
    b.m(ds(UP, 'dizzy'), { at: UP, actor: 'dk', do: 'moveTo', to: { x: 82, y: DG }, dur: 0.2 })
    b.f({ at: r2(UP + 0.1), kind: 'dizzy', actor: 'dk', dur: 0.6 })
    b.m(ds(r2(UP + 0.65), 'happy'), { at: r2(UP + 0.65), actor: 'dk', do: 'moveTo', to: { x: DX, y: DG }, arc: 5, dur: 0.3 })
    const LAND = nextGift(b, r2(UP + 0.7))
    b.say(0.4, '是星星！星星在他的臉上！他看不見了！')
    return scene({
      duration: r2(LAND + 0.7),
      bg: BG,
      actors: W1({ id: 'star', emoji: 'prop:star-snack', ...BOX_TOP, size: SS, float: true, pivot: 'center', hidden: true }),
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是蝶！蝶在他鼻子上！蟹兵飛了！——蝴蝶從盒子裡飛出來亮相，繞著他的頭飛一圈，停在他的鼻尖（近景）；仰頭吸氣兩次（gape、bighead）——
  // 往前一大噴（spicy＋噴氣＋💦），蟹兵翻滾上天、掉進海裡濺起水花；蝴蝶還停在鼻子上，拍拍翅膀自己飛走；蟹兵爬回原位；新的禮物（W1）
  'gift:蝶': (() => {
    const b = new Bag()
    const BS = 8
    openBox(b, 0.25, 'bf')
    /** 拍翅膀：寬窄寬窄 */
    const flap = (t0: number, t1: number) => {
      for (let at = t0; at < t1 - 0.05; at = r2(at + 0.14)) b.m({ at, actor: 'bf', do: 'squash', amount: -0.35, dur: 0.12 })
    }
    flap(0.55, 1.5)
    b.m({ at: 0.6, actor: 'bf', do: 'hop', amount: 2, dur: 0.35 })
    b.s(0.25, 'blip')
    /** 每個姿勢的鼻尖（圖上的 u、v）：gape 仰頭張嘴「哈——」、bighead 憋到整顆頭鼓起來、spicy 閉眼張大嘴「啾！」 */
    const NOSE: Record<string, [number, number]> = { surprised: [0.24, 0.34], gape: [0.38, 0.38], bighead: [0.43, 0.37], spicy: [0.4, 0.38] }
    /** 停在鼻尖上的蝴蝶（側面、翅膀合起來）：要大到小圖上也看得出翅膀 */
    const SIDE = 11
    const perch = (pose: string): Vec => { const [u, v] = NOSE[pose]; const n = onDk(u, v); return { x: n.x, y: r1(n.y - 0.32 * eff(SIDE)) } }
    /** 他以腳底為支點往後仰 deg 度（順時針）時，停在鼻尖上的蝴蝶跟著到哪裡 */
    const FEET: Vec = { x: DX, y: 77 }
    const tipped = (p: Vec, deg: number): Vec => {
      const r = (deg * Math.PI) / 180
      const dx = p.x - FEET.x, dy = p.y - FEET.y
      return { x: r1(FEET.x + dx * Math.cos(r) - dy * Math.sin(r)), y: r1(FEET.y + dx * Math.sin(r) + dy * Math.cos(r)) }
    }
    /** 換臉（同時把蝴蝶搬到新的鼻尖；deg 是那一刻他仰了幾度） */
    const face = (at: number, pose: string, deg = 0) =>
      b.m(ds(at, pose), { at, actor: 'bf', do: 'moveTo', to: tipped(perch(pose), deg), dur: 0.01 }, { at, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.18 })
    /** 他仰（往後 +、往前 −）：身體轉、蝴蝶跟著鼻尖走、也跟著轉 */
    const tip = (at: number, pose: string, from: number, to: number, dur: number) => b.m(
      { at, actor: 'dk', do: 'rotateTo', amount: to - from, dur, ease: 'out' },
      { at, actor: 'bf', do: 'moveTo', to: tipped(perch(pose), to), dur, ease: 'out' },
      { at, actor: 'bf', do: 'rotateTo', amount: to - from, dur, ease: 'out', pivot: 'center' },
    )
    // 繞著他的頭飛一圈，停在鼻尖（一路都是大大的）
    b.m(
      { at: 0.95, actor: 'bf', do: 'moveTo', to: { x: 86, y: 30 }, dur: 0.25, ease: 'out' },
      { at: 0.95, actor: 'bf', do: 'scaleTo', amount: r2(1.4 / BIG), dur: 0.25 },
      { at: 1.2, actor: 'bf', do: 'moveTo', to: { x: 76, y: 42 }, dur: 0.2 },
    )
    const ON = 1.45
    b.m({ at: 1.4, actor: 'bf', do: 'moveTo', to: perch('surprised'), dur: 0.1, ease: 'out' })
    b.m(
      { at: ON, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
      { at: ON, actor: 'bf', do: 'scaleTo', amount: r2((SIDE / BS) / 1.4), dur: 0.01 },
      { at: ON, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.2 },
    )
    b.m(ds(1.0, 'happy'))
    face(ON, 'surprised')
    b.s(ON, 'tap')
    // 近景：蝴蝶停在鼻子上，看得清翅膀；吸氣也在近景裡
    b.c(frame(1.3, 0.25, close({ x: 88, y: 50 }, 1.9)), frame(2.3, 0.15, WC))
    // 鼻子好癢：哈——（仰頭張嘴）、哈——（再往後仰，憋到整顆頭鼓起來）
    const IN1 = 1.75
    face(IN1, 'gape')
    tip(IN1, 'gape', 0, 9, 0.25)
    b.s(IN1, 'hic')
    const IN2 = 2.05
    face(IN2, 'bighead', 9)
    tip(IN2, 'bighead', 9, 18, 0.25)
    b.f({ at: r2(IN2 + 0.05), kind: 'sweat', actor: 'dk', dur: 0.4 })
    b.s(IN2, 'hic')
    // 啾！整個人往前一大噴（蝴蝶抓緊鼻子沒掉），蟹兵被噴得翻滾上天
    const ACHOO = 2.45
    face(ACHOO, 'spicy', 18)
    tip(ACHOO, 'spicy', 18, -12, 0.12)
    b.f(
      { at: ACHOO, kind: 'blow', x: r1(perch('spicy').x - 10), y: r1(perch('spicy').y + 8), to: { x: 38, y: 48 }, dur: 0.5, scale: 1.8 },
      { at: ACHOO, kind: 'burst', x: 72, y: 50, emoji: '💦', n: 9, scale: 1.4, dur: 0.5 },
      { at: r2(ACHOO + 0.1), kind: 'burst', x: 52, y: 52, emoji: '💦', n: 6, scale: 1.1, dur: 0.45 },
    )
    b.s(ACHOO, 'achoo')
    b.c({ at: ACHOO, dur: 0.4, do: 'shake', amount: 1.2 })
    b.m({ at: ACHOO, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.35 }, { at: ACHOO, actor: 'gift', do: 'tilt', amount: -14, dur: 0.35 })
    // 蟹兵：往上翻滾、在空中轉、掉進海裡（水花在畫面裡）
    const UP = r2(ACHOO + 0.05)
    const SPLASH = r2(ACHOO + 0.9)
    const CR_SEA: Vec = { x: 45, y: r1(GG + 2) }
    b.m(crs(UP, 'crab-guard-scared'),
      { at: UP, actor: 'cr', do: 'moveTo', to: { x: 51, y: liftY(GS, 54) }, dur: 0.45, ease: 'out' },
      { at: UP, actor: 'cr', do: 'spin', times: 2, dur: 0.85, pivot: 'center' },
      { at: r2(UP + 0.45), actor: 'cr', do: 'moveTo', to: CR_SEA, dur: 0.4, ease: 'in' })
    b.f({ at: r2(UP + 0.2), kind: 'burst', actor: 'cr', emoji: '💦', n: 4, scale: 0.8, dur: 0.4 })
    b.m({ at: SPLASH, actor: 'splash', do: 'pop', dur: 0.1 }, { at: r2(SPLASH + 0.5), actor: 'splash', do: 'vanish', dur: 0.2 })
    b.f({ at: SPLASH, kind: 'burst', x: CR_SEA.x, y: 62, emoji: '💦', n: 6, scale: 1.1, dur: 0.5 })
    b.s(SPLASH, 'splash')
    b.m(crs(SPLASH, 'crab-guard-wet'), { at: SPLASH, actor: 'cr', do: 'squash', amount: 0.25, dur: 0.25 })
    b.m(shs(r2(ACHOO + 0.15), 'shrimp-guard-scared'), { at: r2(ACHOO + 0.15), actor: 'sh', do: 'hop', amount: 4, dur: 0.3 })
    // 他站直，蝴蝶還在鼻子上！拍拍翅膀，自己飛走
    tip(2.75, 'spicy', -12, 0, 0.2)
    face(2.95, 'surprised')
    b.m({ at: 2.95, actor: 'bf', do: 'squash', amount: -0.3, dur: 0.15 }, { at: 3.1, actor: 'bf', do: 'squash', amount: -0.3, dur: 0.15 })
    b.f({ at: 3.0, kind: 'pop', actor: 'dk', emoji: '❓', dur: 0.45, dx: 4 })
    const FLY = 3.35
    b.m({ at: FLY, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' }, { at: FLY, actor: 'bf', do: 'scaleTo', amount: r2(BS / SIDE), dur: 0.01 },
      { at: FLY, actor: 'bf', do: 'moveTo', to: { x: 110, y: 22 }, dur: 0.35, ease: 'out' }, { at: r2(FLY + 0.35), actor: 'bf', do: 'moveTo', to: { x: 150, y: -8 }, dur: 0.4, ease: 'in' }, { at: r2(FLY + 0.76), actor: 'bf', do: 'vanish', dur: 0.01 })
    for (let at = FLY; at < FLY + 0.75; at = r2(at + 0.12)) b.m({ at, actor: 'bf', do: 'squash', amount: -0.35, dur: 0.1 })
    b.f({ at: r2(FLY + 0.1), kind: 'burst', x: 104, y: 26, emoji: '💕', n: 2, scale: 0.7, dur: 0.4 })
    b.m(shs(3.4, 'shrimp-guard-giggle'), shs(4.3, 'shrimp-guard'))
    // 蟹兵從海裡爬起來，甩甩水、暈暈地走回原位
    const BACK = r2(SPLASH + 0.35)
    b.f({ at: r2(BACK + 0.05), kind: 'dizzy', actor: 'cr', dur: 0.6 })
    b.m({ at: r2(BACK + 0.1), actor: 'cr', do: 'shake', amount: 0.8, dur: 0.3 }, { at: r2(BACK + 0.45), actor: 'cr', do: 'moveTo', to: { x: CRX, y: GG }, dur: 0.35 })
    b.m(crs(r2(BACK + 0.85), 'crab-guard'), { at: r2(BACK + 0.85), actor: 'cr', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ds(r2(BACK + 0.1), 'laugh'), { at: r2(BACK + 0.2), actor: 'dk', do: 'squash', amount: 0.1, dur: 0.2 }, { at: r2(BACK + 0.5), actor: 'dk', do: 'squash', amount: 0.1, dur: 0.2 })
    const LAND = nextGift(b, r2(BACK + 1.0))
    b.say(0.4, '是蝶！蝶在他鼻子上！蟹兵飛了！')
    return scene({
      duration: r2(LAND + 0.7),
      bg: BG,
      actors: W1(
        { id: 'bf', emoji: 'prop:butterfly', ...BOX_TOP, size: BS, float: true, hidden: true },
        { id: 'splash', emoji: 'prop:splash', x: 45, y: gy(26), size: 26, hidden: true },
      ),
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是蛙！蛙跳到他的頭上了！——青蛙從盒子裡跳出來亮相，一跳跳到他頭上，把金冠擠飛（金冠剛好掉在蟹兵頭上，蟹兵好得意）；
  // 青蛙坐在他光光的頭頂，呱一聲他就被壓一下；青蛙跳進海裡，蟹兵把金冠丟回來，他戴上亮相；新的禮物（W1）
  'gift:蛙': (() => {
    const b = new Bag()
    const FS = 11
    const FB = 1.8
    openBox(b, 0.25, 'frog', FB)
    b.m({ at: 0.6, actor: 'frog', do: 'hop', amount: 2, dur: 0.3 }, { at: 0.9, actor: 'frog', do: 'squash', amount: -0.12, dur: 0.2 })
    b.s(0.25, 'boing')
    // 一跳跳到他頭上：擠飛金冠
    const HIT = 1.3
    /** gape／thud 光頭的頭頂：青蛙（frog，內容在圖的 v 0.25～0.96）坐在這裡 */
    const sitOn = (pose: 'gape' | 'thud'): Vec => {
      const top = pose === 'gape' ? onDk(0.46, 0.24) : onDk(0.5, 0.26)
      return { x: r1(top.x + 1), y: r1(top.y - 0.4 * eff(FS) + (pose === 'thud' ? 2 : 1)) }
    }
    b.m({ at: 1.0, actor: 'frog', do: 'moveTo', to: sitOn('thud'), arc: 12, dur: 0.3, ease: 'in' }, { at: 1.22, actor: 'frog', do: 'scaleTo', amount: r2(1 / FB), dur: 0.1 })
    b.s(1.0, 'whoosh')
    b.m({ at: HIT, actor: 'frog', do: 'swap', emoji: 'prop:frog' }, { at: HIT, actor: 'frog', do: 'squash', amount: 0.25, dur: 0.2 })
    b.m(ds(HIT, 'thud'), { at: HIT, actor: 'dk', do: 'squash', amount: 0.15, dur: 0.2 }, { at: HIT, actor: 'frog', do: 'hop', amount: -2, dur: 0.2 })
    b.c({ at: HIT, dur: 0.25, do: 'shake', amount: 0.7 })
    b.s(HIT, 'bonk')
    // 金冠飛出去，掉在蟹兵頭上
    b.m(
      { at: HIT, actor: 'crown', do: 'moveTo', to: THUD_HEAD, dur: 0.01 }, { at: HIT, actor: 'crown', do: 'pop', dur: 0.01 },
      { at: r2(HIT + 0.02), actor: 'crown', do: 'moveTo', to: CRAB_TOP, arc: 12, dur: 0.55, ease: 'linear' },
      { at: r2(HIT + 0.02), actor: 'crown', do: 'spin', times: 2, dur: 0.55 },
    )
    const CATCH = r2(HIT + 0.57)
    b.m({ at: CATCH, actor: 'crown', do: 'vanish', dur: 0.01 }, crs(CATCH, 'crab-guard-proud'), { at: CATCH, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: CATCH, kind: 'burst', actor: 'cr', emoji: '✨', n: 5, scale: 0.8, dur: 0.45 })
    b.s(CATCH, 'clink')
    // 他往上看：青蛙坐在他頭上
    b.m(ds(1.6, 'gape'), { at: 1.6, actor: 'frog', do: 'moveTo', to: sitOn('gape'), dur: 0.01 })
    b.c(frame(1.45, 0.3, close({ x: 78, y: 52 }, 1.45)), frame(2.85, 0.3, WC))
    b.f({ at: 1.65, kind: 'sweat', actor: 'dk', dur: 0.5 })
    // 呱！呱！叫一下他就被壓一下
    for (const at of [2.0, 2.45]) {
      b.m({ at, actor: 'frog', do: 'squash', amount: -0.25, dur: 0.22 }, { at: r2(at + 0.05), actor: 'frog', do: 'hop', amount: 3, dur: 0.2 })
      b.m({ at: r2(at + 0.2), actor: 'dk', do: 'squash', amount: 0.14, dur: 0.22 }, { at: r2(at + 0.25), actor: 'frog', do: 'hop', amount: -2, dur: 0.18 })
      b.f({ at, kind: 'pop', actor: 'frog', emoji: '🎵', dur: 0.4, dx: 4 })
      b.s(at, 'blip')
    }
    b.m({ at: 2.2, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 }, { at: 2.6, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 })
    b.m(shs(2.25, 'shrimp-guard-giggle'), shs(3.6, 'shrimp-guard'))
    // 青蛙跳進海裡
    const JUMP = 2.95
    b.m({ at: JUMP, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' }, { at: JUMP, actor: 'frog', do: 'moveTo', to: { x: 152, y: 70 }, arc: 14, dur: 0.5, ease: 'in' })
    b.m({ at: JUMP, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.s(JUMP, 'boing')
    b.f({ at: r2(JUMP + 0.5), kind: 'burst', x: 146, y: 72, emoji: '💦', n: 5, scale: 0.9, dur: 0.4 })
    b.s(r2(JUMP + 0.5), 'splash')
    b.m({ at: r2(JUMP + 0.5), actor: 'frog', do: 'vanish', dur: 0.01 })
    b.m(ds(r2(JUMP + 0.2), 'bald'))
    // 蟹兵把金冠丟回來，他戴上亮相
    const BACK = 3.5
    b.m(crs(BACK, 'crab-guard'), { at: BACK, actor: 'cr', do: 'squash', amount: -0.12, dur: 0.2 },
      { at: BACK, actor: 'crown', do: 'moveTo', to: CRAB_TOP, dur: 0.01 }, { at: BACK, actor: 'crown', do: 'pop', dur: 0.01 },
      { at: r2(BACK + 0.02), actor: 'crown', do: 'moveTo', to: KING_HEAD, arc: 16, dur: 0.45, ease: 'linear' },
      { at: r2(BACK + 0.02), actor: 'crown', do: 'spin', times: -2, dur: 0.45 })
    b.s(BACK, 'whoosh')
    const ON = r2(BACK + 0.47)
    b.m({ at: ON, actor: 'crown', do: 'vanish', dur: 0.01 }, ds(ON, 'show'), { at: ON, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: ON, kind: 'burst', actor: 'dk', emoji: '✨', n: 6, dy: -12, scale: 0.9, dur: 0.5 })
    b.s(ON, 'clink')
    const LAND = nextGift(b, r2(ON + 0.45))
    b.say(0.4, '是蛙！蛙跳到他的頭上了！')
    return scene({
      duration: r2(LAND + 0.7),
      bg: BG,
      actors: W1(
        { id: 'frog', emoji: 'prop:frog-jump', ...BOX_TOP, size: FS, flip: true, float: true, hidden: true },
        { id: 'crown', emoji: 'prop:dk-crown', ...THUD_HEAD, size: CRS, float: true, pivot: 'center', hidden: true },
      ),
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 大蛋糕來了！上面有火！——蟹兵把禮物盒扛在頭上走掉，換頂著一個插滿蠟燭的大蛋糕走回來（滿頭汗），放在地上；
  // 蠟燭上的火一下冒起來，他嚇一跳又好開心
  cake: (() => {
    const b = new Bag()
    // 蟹兵走到盒子旁邊，把盒子頂到頭上
    b.m({ at: 0.1, actor: 'cr', do: 'moveTo', to: { x: 52, y: GG }, dur: 0.3 })
    b.m({ at: 0.45, actor: 'gift', do: 'moveTo', to: { x: 52, y: liftY(GFT, CRAB_TOP.y + 4) }, arc: 6, dur: 0.25 })
    b.s(0.45, 'boing')
    // 轉身扛走
    b.m({ at: 0.75, actor: 'cr', do: 'flip' })
    b.m({ at: 0.8, actor: 'cr', do: 'moveTo', to: { x: -22, y: GG }, dur: 0.55, ease: 'in' }, { at: 0.8, actor: 'gift', do: 'moveTo', to: { x: -22, y: liftY(GFT, CRAB_TOP.y + 4) }, dur: 0.55, ease: 'in' })
    b.m({ at: 1.36, actor: 'gift', do: 'vanish', dur: 0.01 })
    b.m(ds(0.5, 'surprised'), { at: 0.5, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 0.55, kind: 'pop', actor: 'dk', emoji: '❓', dur: 0.4, dx: -4 })
    // 頂著大蛋糕回來
    const IN = 1.45
    const ON_HEAD = (x: number): Vec => ({ x, y: liftY(CK, CRAB_TOP.y + 4) })
    b.m({ at: IN, actor: 'cr', do: 'flip' }, { at: IN, actor: 'cr', do: 'moveTo', to: { x: 50, y: GG }, dur: 0.7, ease: 'out' })
    b.m({ at: IN, actor: 'cake', do: 'pop', dur: 0.01 }, { at: IN, actor: 'cake', do: 'moveTo', to: ON_HEAD(50), dur: 0.7, ease: 'out' })
    for (const at of [1.6, 1.85]) b.m({ at, actor: 'cake', do: 'tilt', amount: at < 1.7 ? 5 : -5, dur: 0.22 })
    b.f({ at: 1.75, kind: 'sweat', actor: 'cr', dur: 0.6 })
    b.m(ds(1.7, 'happy'), { at: 1.7, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
    b.s(1.7, 'cheer')
    // 放在地上
    const PUT = 2.25
    b.m({ at: PUT, actor: 'cr', do: 'squash', amount: 0.15, dur: 0.2 }, { at: PUT, actor: 'cake', do: 'moveTo', to: { x: GX, y: CAKE_Y }, arc: 5, dur: 0.3, ease: 'in' })
    b.s(r2(PUT + 0.3), 'plop')
    b.m({ at: r2(PUT + 0.35), actor: 'cr', do: 'moveTo', to: { x: CRX, y: GG }, dur: 0.3 })
    // 火冒起來！
    const FIRE = 2.8
    for (let i = 0; i < 5; i++) {
      const at = r2(FIRE + 0.05 * i)
      b.m({ at, actor: `f${i}`, do: 'pop', dur: 0.2 })
    }
    b.f({ at: FIRE, kind: 'burst', x: GX, y: flameAt(2, FLAME_K1).y, emoji: '✨', n: 6, scale: 0.9, dur: 0.4 })
    b.s(FIRE, 'whoosh')
    flicker(b, r2(FIRE + 0.3), 4.6)
    b.m(ds(FIRE, 'surprised'), { at: FIRE, actor: 'dk', do: 'hop', amount: 3, dur: 0.22 })
    b.m(crs(r2(FIRE + 0.05), 'crab-guard-scared'), { at: r2(FIRE + 0.05), actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, crs(r2(FIRE + 0.8), 'crab-guard'))
    b.m(shs(r2(FIRE + 0.1), 'shrimp-guard-scared'), { at: r2(FIRE + 0.1), actor: 'sh', do: 'hop', amount: 3, dur: 0.25 }, shs(r2(FIRE + 0.8), 'shrimp-guard'))
    // 好開心，準備吹
    b.m(ds(3.45, 'stroke'), { at: 3.5, actor: 'dk', do: 'tilt', amount: -6, dur: 0.35 })
    b.f({ at: 3.5, kind: 'burst', actor: 'dk', emoji: '✨', n: 3, dy: -12, scale: 0.7, dur: 0.4 })
    b.say(1.55, '大蛋糕來了！上面有火！')
    return scene({
      duration: 4.6,
      bg: BG,
      actors: [...flags(), gift(), cake({ x: -22, hidden: true }), ...flames(FLAME_K1, true), cr(), sh(), dk('happy')],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 他用力，火變大了！——他吸一口氣（漲紅臉），嘟嘴用力吹：火往旁邊一歪，彈回來，大一號；再吹一次，火大得像營火，
  // 他嚇得往後跳，兩個兵嚇得舉手（W2）
  puff: (() => {
    const b = new Bag()
    const MOUTH = onDk(0.3, 0.37)
    const blowAt = (at: number, k: number) => {
      b.m(ds(at, 'strain'), { at, actor: 'dk', do: 'squash', amount: -0.14, dur: 0.35 })
      b.s(at, 'whoosh')
      const go = r2(at + 0.4)
      b.m(ds(go, 'angry'), { at: go, actor: 'dk', do: 'moveTo', to: { x: r1(DX - 3), y: DG }, dur: 0.15 }, { at: r2(go + 0.4), actor: 'dk', do: 'moveTo', to: { x: DX, y: DG }, dur: 0.2 })
      b.f({ at: go, kind: 'blow', x: MOUTH.x, y: MOUTH.y, to: flameAt(2, k), dur: 0.4, scale: 1.2 })
      b.s(go, 'deflate')
      lean(b, r2(go + 0.1), -35, 0.35)
      return r2(go + 0.45)
    }
    // 第一次：歪一下，彈回來大一號
    const G1 = blowAt(0.1, FLAME_K1)
    grow(b, G1, FLAME_K1, 1.45)
    b.s(G1, 'whoosh')
    b.m(ds(r2(G1 + 0.1), 'surprised'), { at: r2(G1 + 0.1), actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    // 第二次：大得像營火
    const G2 = blowAt(r2(G1 + 0.35), FLAME_K1 * 1.45)
    grow(b, G2, FLAME_K1 * 1.45, 1.45, 0.3)
    b.s(G2, 'rumble')
    b.f({ at: G2, kind: 'burst', x: GX, y: flameAt(2, FLAME_K2).y, emoji: '✨', n: 6, scale: 1.1, dur: 0.4 })
    b.c({ at: G2, dur: 0.25, do: 'shake', amount: 0.6 })
    b.m(ds(r2(G2 + 0.1), 'surprised'), { at: r2(G2 + 0.1), actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(G2 + 0.15), kind: 'sweat', actor: 'dk', dur: 0.6 })
    b.m(crs(r2(G2 + 0.1), 'crab-guard-scared'), { at: r2(G2 + 0.1), actor: 'cr', do: 'hop', amount: 4, dur: 0.3 })
    b.m(shs(r2(G2 + 0.15), 'shrimp-guard-scared'), { at: r2(G2 + 0.15), actor: 'sh', do: 'hop', amount: 4, dur: 0.3 })
    flicker(b, 0.1, r2(G2 + 0.9))
    b.say(0.3, '他用力，火變大了！')
    return scene({
      duration: r2(G2 + 0.9),
      bg: BG,
      actors: [...flags(), cake(), ...flames(FLAME_K1), cr(), sh(), dk('stroke')],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是水！火沒了！大家都是水！——他背後的海捲起一道大浪，亮相；轟一聲撲過來蓋住大家——火熄了，蛋糕泡水、小魚躺在上面，
  // 他頭暈坐在地上、頭上頂著海草、頭頂噴水，兩個兵濕答答；又一道小浪過來，把濕蛋糕捲走；大家甩甩水，他哭了（E）
  'fire:水': (() => {
    const b = new Bag()
    const WS = 60
    const WY = gy(WS)
    const WX = 124
    // 他轉頭看：背後的海捲起一道大浪
    b.m(ds(0.05, 'back'), { at: 0.05, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.m({ at: 0.1, actor: 'wave', do: 'enter', from: { x: WX, y: 110 }, dur: 0.45, ease: 'out' }, { at: 0.6, actor: 'wave', do: 'shake', amount: 0.5, dur: 0.3 })
    b.s(0.1, 'rumble')
    b.m(shs(0.3, 'shrimp-guard-scared'), { at: 0.3, actor: 'sh', do: 'hop', amount: 4, dur: 0.3 })
    // 撲過來：前面那一道蓋住大家
    const CRASH = 0.95
    b.m({ at: CRASH, actor: 'wave', do: 'vanish', dur: 0.01 }, { at: CRASH, actor: 'wave2', do: 'pop', dur: 0.01 },
      { at: CRASH, actor: 'wave2', do: 'moveTo', to: { x: 60, y: r1(WY + 4) }, dur: 0.3, ease: 'in' },
      { at: r2(CRASH + 0.3), actor: 'wave2', do: 'moveTo', to: { x: 40, y: r1(WY + 40) }, dur: 0.3, ease: 'in' },
      { at: r2(CRASH + 0.6), actor: 'wave2', do: 'vanish', dur: 0.01 })
    b.s(CRASH, 'splash')
    b.c({ at: r2(CRASH + 0.2), dur: 0.35, do: 'shake', amount: 1.1 })
    // 蓋住的那一下：火熄了，大家都濕了
    const WET = r2(CRASH + 0.25)
    douse(b, WET, FLAME_K2)
    // 泡水的蛋糕：塌下來、褪色、一直滴水
    unlit(b, WET, 'saturate(.5) brightness(.95)')
    b.m({ at: WET, actor: 'cake', do: 'stretchTo', amount: 1.3, dur: 0.3, ease: 'out' })
    for (const at of [1.55, 2.05, 2.55, 3.0]) b.f({ at, kind: 'burst', x: GX, y: r1(CAKE_C + 2), emoji: '💧', n: 3, scale: 0.6, dur: 0.45 })
    b.m({ at: WET, actor: 'fish', do: 'pop', dur: 0.01 })
    b.m(ds(WET, 'dizzy'), crs(WET, 'crab-guard-wet'), shs(WET, 'shrimp-guard-wet'), { at: WET, actor: 'weed', do: 'pop', dur: 0.01 })
    for (const [x, y] of [[58, 62], [96, 58], [126, 64]]) b.f({ at: r2(WET + 0.1), kind: 'burst', x, y, emoji: '💦', n: 6, scale: 1.1, dur: 0.5 })
    b.m({ at: r2(WET + 0.15), actor: 'splash', do: 'pop', dur: 0.1 }, { at: r2(WET + 0.65), actor: 'splash', do: 'vanish', dur: 0.2 })
    // 大家都是水：小魚在蛋糕上跳、他頭上噴水、兩個兵滴水
    for (const at of [1.7, 2.15, 2.6]) b.m({ at, actor: 'fish', do: 'hop', amount: 3, dur: 0.25 }, { at, actor: 'fish', do: 'flip' })
    b.s(1.7, 'plop').s(2.6, 'plop')
    b.f({ at: 1.9, kind: 'fountain', actor: 'dk', dur: 1.0 }, { at: 1.75, kind: 'dizzy', actor: 'dk', dur: 0.9 })
    b.f({ at: 2.0, kind: 'burst', actor: 'cr', emoji: '💧', n: 4, scale: 0.6, dur: 0.5 }, { at: 2.3, kind: 'burst', actor: 'sh', emoji: '💧', n: 4, scale: 0.6, dur: 0.5 })
    b.s(1.9, 'bubble')
    b.c(frame(r2(WET - 0.05), 0.25, close({ x: 82, y: 55 }, 1.42)), frame(3.1, 0.35, WC))
    // 又一道小浪，把濕蛋糕捲走
    const SWEEP = 3.2
    const SS = 34
    b.m({ at: SWEEP, actor: 'wave3', do: 'pop', dur: 0.01 }, { at: SWEEP, actor: 'wave3', do: 'moveTo', to: { x: GX, y: gy(SS) }, dur: 0.35, ease: 'out' })
    b.s(SWEEP, 'splash')
    const AWAY = r2(SWEEP + 0.4)
    for (const id of ['wave3', 'cake', 'fish']) b.m({ at: AWAY, actor: id, do: 'moveTo', to: { x: id === 'wave3' ? 178 : 182, y: id === 'fish' ? 50 : id === 'cake' ? CAKE_Y : gy(SS) }, dur: 0.55, ease: 'in' })
    b.m({ at: r2(AWAY + 0.56), actor: 'cake', do: 'vanish', dur: 0.01 }, { at: r2(AWAY + 0.56), actor: 'fish', do: 'vanish', dur: 0.01 }, { at: r2(AWAY + 0.56), actor: 'wave3', do: 'vanish', dur: 0.01 })
    // 他站起來伸手要追，蛋糕走了，哭了
    b.m(ds(SWEEP, 'surprised'), { at: SWEEP, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 }, { at: SWEEP, actor: 'weed', do: 'moveTo', to: { x: 104, y: 76 }, dur: 0.3, ease: 'in' }, { at: r2(SWEEP + 0.3), actor: 'weed', do: 'vanish', dur: 0.1 })
    b.m(ds(r2(AWAY + 0.05), 'reach'))
    const CRY = r2(AWAY + 0.6)
    b.m(ds(CRY, 'cry'))
    for (let at = r2(CRY + 0.1); at < CRY + 0.7; at = r2(at + 0.14)) b.m({ at, actor: 'dk', do: 'shake', amount: 0.6, dur: 0.12 })
    // 兩個兵甩甩水
    const SHAKE = r2(AWAY + 0.2)
    for (const id of ['cr', 'sh']) {
      b.m({ at: SHAKE, actor: id, do: 'shake', amount: 1.2, dur: 0.35 })
      b.f({ at: SHAKE, kind: 'burst', actor: id, emoji: '💦', n: 5, scale: 0.8, dur: 0.4 })
    }
    b.m(crs(r2(SHAKE + 0.35), 'crab-guard'), shs(r2(SHAKE + 0.35), 'shrimp-guard'))
    b.say(0.5, '是水！火沒了！大家都是水！')
    /** 蛋糕上的小魚、頭上的海草 */
    const FISH = { x: r1(GX + 2), y: r1(CAKE_C - 0.2 * eff(CK)) }
    return scene({
      duration: r2(CRY + 0.75),
      bg: BG,
      actors: [
        ...flags(),
        { id: 'wave', emoji: 'prop:dk-wave', x: WX, y: WY, size: WS, flip: true, hidden: true },
        { id: 'wave3', emoji: 'prop:dk-wave', x: 180, y: gy(SS), size: SS, flip: true, hidden: true },
        cake(), ...flames(FLAME_K2),
        { id: 'fish', emoji: 'prop:fish', ...FISH, size: 8, float: true, hidden: true },
        cr('crab-guard-scared'), sh('shrimp-guard-scared'), dk('surprised'),
        { id: 'weed', emoji: '🌿', ...onDk(0.55, 0.14), size: 9, float: true, hidden: true },
        { id: 'splash', emoji: 'prop:splash', x: GX, y: gy(30), size: 30, hidden: true },
        { id: 'wave2', emoji: 'prop:dk-wave', x: WX, y: WY, size: WS, flip: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是雷公！火沒了！蛋糕變黑了！——雷公從天上飛下來，停在蛋糕左上方亮相；舉槌、往下一衝敲鼓，一道雷劈在蛋糕上——火熄了，蛋糕變黑冒煙；
  // 電還跳到他身上（龍鬚炸開、再變焦黑），兩個兵頭上炸出黑色刺刺頭。接著一拍一拍：他咳出一大團黑煙；兩個兵的刺刺頭彈一下、
  // 轉頭互看、指著對方笑；雷公笑到在空中打滾；雷公發現闖禍（抓頭冒汗），再捂著臉不好意思；黑蛋糕垮成一堆灰，雷公溜走；
  // 噗一團煙大家變回來，他哭了（E）
  // 鏡頭：整段退到 1.05 倍（海龍王還有畫面高度 47%），雷公整隻在框裡、頭頂離上緣 8 以上；雷劈下去時他往下衝，推近也框得到他
  'fire:雷': (() => {
    const b = new Bag()
    const TS = 36
    /** 停在蛋糕左上方（火的上面）；劈雷時往下衝到 TDIVE */
    const TSHOW: Vec = { x: 50, y: 28 }
    const TDIVE: Vec = { x: 54, y: 33 }
    const ts = (at: number, pose: string): Move => ({ at, actor: 'th', do: 'swap', emoji: `hero:thunder/${pose}` })
    // 從天上飛下來
    b.m({ at: 0.05, actor: 'th', do: 'enter', from: { x: 56, y: -28 }, dur: 0.4, ease: 'out' })
    b.f({ at: 0.45, kind: 'burst', ...TSHOW, emoji: '⚡', n: 5, scale: 1, dur: 0.45 })
    b.s(0.05, 'whoosh').s(0.45, 'crack')
    b.m({ at: 0.5, actor: 'th', do: 'hop', amount: 2, dur: 0.3 })
    b.m(ds(0.5, 'gape'), crs(0.5, 'crab-guard-scared'), { at: 0.5, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    // 舉槌——往下一衝，咚！雷劈下來
    b.m(ts(0.8, 'windup'), { at: 0.8, actor: 'th', do: 'moveTo', to: { x: 48, y: 27 }, dur: 0.3, ease: 'out' }, { at: 0.8, actor: 'th', do: 'squash', amount: -0.1, dur: 0.25 })
    const BANG = 1.15
    b.m(ts(BANG, 'bang'), { at: r2(BANG - 0.05), actor: 'th', do: 'moveTo', to: TDIVE, dur: 0.12, ease: 'in' }, { at: BANG, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 })
    b.f({ at: BANG, kind: 'zap', actor: 'th', target: 'cake', dur: 0.3 })
    b.s(BANG, 'crack')
    b.c({ at: BANG, dur: 0.35, do: 'shake', amount: 1.1 }, { at: r2(BANG + 0.05), dur: 0.8, do: 'punch', amount: 0.15, to: { x: 74, y: 50 } })
    const BURN = r2(BANG + 0.1)
    douse(b, BURN, FLAME_K2)
    unlit(b, BURN, 'brightness(.25) saturate(.3)')
    b.f({ at: BURN, kind: 'burst', x: GX, y: r1(CAKE_C - 6), emoji: '💥', n: 1, scale: 1.3, dur: 0.3 })
    // 電跳到他身上、兩個兵也炸毛
    const ZAP = r2(BANG + 0.2)
    b.f({ at: ZAP, kind: 'zap', actor: 'cake', target: 'dk', dur: 0.25 })
    b.m(ds(ZAP, 'frizz'), { at: ZAP, actor: 'dk', do: 'shake', amount: 1, dur: 0.4 })
    b.s(ZAP, 'laser')
    for (const [id, hid, head] of [['cr', 'hp1', CRAB_TOP], ['sh', 'hp2', SH_TOP]] as const) {
      b.m({ at: ZAP, actor: hid, do: 'pop', dur: 0.15 }, { at: ZAP, actor: id, do: 'tint', filter: 'brightness(.55)' }, { at: ZAP, actor: id, do: 'shake', amount: 0.9, dur: 0.4 })
      b.f({ at: ZAP, kind: 'burst', ...hairOn(head), emoji: '⚡', n: 3, scale: 0.6, dur: 0.35 })
    }
    b.m(crs(ZAP, 'crab-guard-scared'), shs(ZAP, 'shrimp-guard-scared'))
    b.m({ at: 1.5, actor: 'th', do: 'moveTo', to: TSHOW, dur: 0.3, ease: 'out' }, ts(1.5, 'fly'))
    b.m(ds(1.7, 'charred'))
    // 一拍：他咳出一大團黑煙
    const COUGH = 1.95
    b.m({ at: COUGH, actor: 'dk', do: 'squash', amount: 0.18, dur: 0.2 }, { at: COUGH, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(COUGH + 0.2), actor: 'dk', do: 'squash', amount: 0.12, dur: 0.18 })
    // 黑煙：染黑的煙團從嘴巴噗出來，往左上飄、變大、散掉
    b.m({ at: COUGH, actor: 'smk', do: 'pop', dur: 0.12 }, { at: COUGH, actor: 'smk', do: 'moveTo', to: { x: 78, y: 34 }, dur: 0.5, ease: 'out' },
      { at: COUGH, actor: 'smk', do: 'scaleTo', amount: 1.8, dur: 0.5, ease: 'out' }, { at: r2(COUGH + 0.55), actor: 'smk', do: 'vanish', dur: 0.2 })
    b.f({ at: r2(COUGH + 0.25), kind: 'burst', ...onDk(0.25, 0.38), emoji: '💨', n: 2, scale: 0.8, dur: 0.4 })
    b.s(COUGH, 'hic').s(r2(COUGH + 0.2), 'hic')
    // 二拍：兩個兵的刺刺頭彈一下，轉頭互看、指著對方的頭笑
    const BOING = 2.4
    for (const [id, hid] of [['cr', 'hp1'], ['sh', 'hp2']] as const) {
      b.m({ at: BOING, actor: id, do: 'hop', amount: 4, dur: 0.3 }, { at: BOING, actor: hid, do: 'hop', amount: 7, dur: 0.35 }, { at: BOING, actor: hid, do: 'squash', amount: -0.3, dur: 0.35 })
    }
    b.s(BOING, 'boing')
    b.m({ at: 2.75, actor: 'cr', do: 'tilt', amount: 12, dur: 0.35 }, { at: 2.75, actor: 'sh', do: 'tilt', amount: -12, dur: 0.35 },
      { at: 2.75, actor: 'hp1', do: 'tilt', amount: 12, dur: 0.35 }, { at: 2.75, actor: 'hp2', do: 'tilt', amount: -12, dur: 0.35 })
    b.f({ at: 2.75, kind: 'pop', actor: 'cr', emoji: '❗', dur: 0.35, dy: -6 }, { at: 2.75, kind: 'pop', actor: 'sh', emoji: '❗', dur: 0.35, dy: -6 })
    b.m(crs(2.95, 'crab-guard-giggle'), shs(2.95, 'shrimp-guard-giggle'))
    // 三拍：雷公笑到在空中打滾
    const HAHA = 2.6
    b.m(ts(HAHA, 'rolllaugh'), { at: HAHA, actor: 'th', do: 'spin', times: 1, dur: 0.5, pivot: 'center' }, { at: r2(HAHA + 0.5), actor: 'th', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(HAHA + 0.1), kind: 'burst', ...TSHOW, emoji: '💦', n: 3, scale: 0.6, dur: 0.4 })
    b.s(HAHA, 'blip')
    // 黑蛋糕冒煙、垮成一堆灰
    for (const at of [2.1, 2.6, 3.1]) b.f({ at, kind: 'burst', x: r1(GX + (at === 2.6 ? -4 : 4)), y: r1(CAKE_C - 14), emoji: 'prop:smoke', n: 1, scale: 0.8, dur: 0.5 })
    // 四拍：雷公發現闖禍（抓頭冒汗），再捂著臉不好意思
    const OOPS = 3.25
    b.m(ts(OOPS, 'oops'), { at: OOPS, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 })
    b.f({ at: r2(OOPS + 0.05), kind: 'burst', x: r1(TSHOW.x + 7), y: r1(TSHOW.y - 6), emoji: '💦', n: 1, scale: 0.7, dur: 0.5 })
    b.m(crs(r2(OOPS + 0.1), 'crab-guard-scared'), shs(r2(OOPS + 0.1), 'shrimp-guard-scared'))
    const FALL = 3.4
    b.m({ at: FALL, actor: 'cake', do: 'stretchTo', amount: 1.7, dur: 0.3, ease: 'in' })
    b.s(FALL, 'deflate')
    poof(b, r2(FALL + 0.3), { x: GX, y: 68 }, 2.2)
    b.m({ at: r2(FALL + 0.35), actor: 'cake', do: 'vanish', dur: 0.01 })
    const SHY = 3.7
    b.m(ts(SHY, 'shy'), { at: SHY, actor: 'th', do: 'tilt', amount: -10, dur: 0.3 })
    b.f({ at: r2(SHY + 0.05), kind: 'burst', x: r1(TSHOW.x + 8), y: r1(TSHOW.y - 2), emoji: '💕', n: 2, scale: 0.6, dur: 0.45 })
    // 雷公溜走（往上飛出去）
    const GO = 4.05
    b.m(ts(GO, 'fly'), { at: GO, actor: 'th', do: 'moveTo', to: { x: 40, y: -30 }, dur: 0.4, ease: 'in' })
    b.s(GO, 'whoosh')
    // 噗一團煙，大家變回來；他哭了
    const BACK = 4.2
    poof(b, BACK, onDk(0.5, 0.45), 2.6)
    b.m(ds(r2(BACK + 0.05), 'cry'))
    for (const [id, hid] of [['cr', 'hp1'], ['sh', 'hp2']] as const) {
      const p = id === 'cr' ? { x: CRX, y: 62 } : { x: SHX, y: 62 }
      poof(b, r2(BACK + 0.1), p, 1.8)
      b.m({ at: r2(BACK + 0.15), actor: hid, do: 'vanish', dur: 0.01 }, { at: r2(BACK + 0.15), actor: id, do: 'tint', filter: '' })
    }
    b.m(crs(r2(BACK + 0.15), 'crab-guard'), shs(r2(BACK + 0.15), 'shrimp-guard'))
    for (let at = r2(BACK + 0.25); at < BACK + 0.75; at = r2(at + 0.14)) b.m({ at, actor: 'dk', do: 'shake', amount: 0.6, dur: 0.12 })
    b.say(0.4, '是雷公！火沒了！蛋糕變黑了！')
    return scene({
      duration: r2(BACK + 0.8),
      bg: BG,
      actors: [
        ...W2(),
        { id: 'hp1', emoji: 'prop:hair-puff', ...hairOn(CRAB_TOP), size: HP, float: true, hidden: true },
        { id: 'hp2', emoji: 'prop:hair-puff', ...hairOn(SH_TOP), size: HP, float: true, hidden: true },
        { id: 'th', emoji: 'hero:thunder/fly', ...TSHOW, size: TS, flip: true, float: true, hidden: true },
        { id: 'smk', emoji: 'prop:smoke', ...onDk(0.3, 0.42), size: 10, float: true, hidden: true, tint: 'brightness(.3)' },
      ],
      ...b.out(),
      lights: [{ at: BANG, dur: 0.05, level: -0.45 }, { at: r2(BANG + 0.05), dur: 0.3, level: 0 }],
      camera: [start(WC), frame(0.05, 0.3, { z: 1.05, c: { x: 80, y: 43 } }), frame(4.15, 0.35, WC), ...b.out().camera],
    })
  })(),

  'fire:屁': (() => {
    const b = new Bag()
    // 轉過身，憋紅臉
    b.m({ at: 0.05, actor: 'dk', do: 'flip' }, ds(0.1, 'strain'), { at: 0.1, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    for (let at = 0.3, i = 0; at < 0.65; at = r2(at + 0.1), i++) b.m({ at, actor: 'dk', do: 'shake', amount: 0.6 + 0.2 * i, dur: 0.09 })
    b.f({ at: 0.3, kind: 'sweat', actor: 'dk', dur: 0.4 })
    // 噗——
    const TOOT = 0.7
    /** 他朝右的時候，屁股在左邊 */
    const BUTT = { x: r1(DX - 10), y: 66 }
    b.m(
      { at: TOOT, actor: 'gas', do: 'pop', dur: 0.15 },
      { at: TOOT, actor: 'gas', do: 'moveTo', to: { x: 80, y: 56 }, dur: 0.35, ease: 'out' },
      { at: TOOT, actor: 'gas', do: 'scaleTo', amount: 1.8, dur: 0.35, ease: 'out' },
    )
    b.m({ at: TOOT, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 }, ds(r2(TOOT + 0.3), 'surprised'))
    b.s(TOOT, 'deflate').s(r2(TOOT + 0.05), 'rumble')
    b.c({ at: TOOT, dur: 0.3, do: 'shake', amount: 0.8 }, { at: TOOT, dur: 0.7, do: 'punch', amount: 0.3, to: { x: 84, y: 56 } })
    b.f({ at: r2(TOOT + 0.2), kind: 'stink', actor: 'gas', dur: 1.2 })
    // 屁雲從蛋糕上面吹過去：火往左一歪，熄了，冒煙（屁雲飄到左上角散掉，蛋糕露出來）
    lean(b, r2(TOOT + 0.1), -45, 0.3)
    const OUT = r2(TOOT + 0.4)
    b.m({ at: r2(TOOT + 0.35), actor: 'gas', do: 'moveTo', to: { x: 44, y: 34 }, dur: 0.55, ease: 'inOut' },
      { at: r2(TOOT + 0.9), actor: 'gas', do: 'moveTo', to: { x: 30, y: 8 }, dur: 0.5, ease: 'in' }, { at: r2(TOOT + 0.9), actor: 'gas', do: 'scaleTo', amount: 0.5, dur: 0.5 },
      { at: r2(TOOT + 1.4), actor: 'gas', do: 'vanish', dur: 0.05 })
    douse(b, OUT, FLAME_K2)
    unlit(b, OUT)
    b.m(crs(r2(TOOT + 0.2), 'crab-guard-scared'), shs(r2(TOOT + 0.25), 'shrimp-guard-giggle'))
    // 再噗一下：蛋糕飛起來，糊在蟹兵臉上
    const GUST = 1.95
    b.m(ds(r2(GUST - 0.25), 'strain'), { at: GUST, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 },
      { at: GUST, actor: 'gas2', do: 'pop', dur: 0.12 }, { at: GUST, actor: 'gas2', do: 'moveTo', to: { x: 72, y: 56 }, dur: 0.3, ease: 'out' },
      { at: GUST, actor: 'gas2', do: 'scaleTo', amount: 1.5, dur: 0.3, ease: 'out' },
      { at: r2(GUST + 0.3), actor: 'gas2', do: 'moveTo', to: { x: 58, y: 30 }, dur: 0.5, ease: 'in' }, { at: r2(GUST + 0.3), actor: 'gas2', do: 'scaleTo', amount: 0.4, dur: 0.5 },
      { at: r2(GUST + 0.8), actor: 'gas2', do: 'vanish', dur: 0.05 })
    b.f({ at: r2(GUST + 0.1), kind: 'stink', actor: 'gas2', dur: 0.6 })
    b.s(GUST, 'deflate')
    b.m({ at: r2(GUST - 0.15), actor: 'cake', do: 'shake', amount: 0.6, dur: 0.25 })
    const FLY = r2(GUST + 0.15)
    const HIT = r2(FLY + 0.45)
    b.m({ at: FLY, actor: 'cake', do: 'moveTo', to: { x: r1(CRAB_FACE.x + 4), y: liftY(CK, CRAB_FACE.y + 14) }, arc: 8, dur: 0.45, ease: 'in' },
      { at: FLY, actor: 'cake', do: 'rotateTo', amount: -40, dur: 0.45 })
    b.s(FLY, 'whoosh')
    b.m({ at: HIT, actor: 'cake', do: 'vanish', dur: 0.01 }, { at: HIT, actor: 'cream', do: 'pop', dur: 0.12 }, crs(HIT, 'crab-guard-scared'), { at: HIT, actor: 'cr', do: 'moveTo', to: { x: r1(CRX - 3), y: GG }, dur: 0.15, ease: 'out' }, { at: HIT, actor: 'cream', do: 'moveTo', to: { x: r1(CRAB_FACE.x - 3), y: CRAB_FACE.y }, dur: 0.15, ease: 'out' })
    b.f({ at: HIT, kind: 'burst', ...CRAB_FACE, emoji: '🍓', n: 4, scale: 0.8, dur: 0.45 })
    b.s(HIT, 'plop')
    b.c(frame(r2(HIT - 0.1), 0.25, close({ x: 71, y: 57 }, 1.5)), frame(3.55, 0.35, WC))
    // 舔一舔，好吃，吃光
    b.m(crs(3.05, 'crab-guard-giggle'))
    for (const [i, at] of [3.1, 3.4, 3.7].entries()) {
      b.m({ at, actor: 'cream', do: 'scaleTo', amount: i < 2 ? 0.7 : 0.4, dur: 0.15 }, { at, actor: 'cr', do: 'squash', amount: 0.1, dur: 0.15 })
      b.s(at, 'gulp')
    }
    b.m({ at: 3.95, actor: 'cream', do: 'vanish', dur: 0.1 }, crs(3.95, 'crab-guard'), { at: 3.95, actor: 'cr', do: 'moveTo', to: { x: CRX, y: GG }, dur: 0.2 }, { at: 4.0, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 4.0, kind: 'pop', actor: 'cr', emoji: '😋', dur: 0.5 })
    // 他轉回來看——蛋糕沒了，哭了
    b.m({ at: 2.75, actor: 'dk', do: 'flip' }, ds(2.75, 'surprised'))
    b.f({ at: 2.8, kind: 'pop', actor: 'dk', emoji: '❗', dur: 0.4, dx: -4 })
    b.m(shs(3.6, 'shrimp-guard'))
    const CRY = 4.05
    b.m(ds(CRY, 'cry'))
    for (let at = r2(CRY + 0.1); at < CRY + 0.7; at = r2(at + 0.14)) b.m({ at, actor: 'dk', do: 'shake', amount: 0.6, dur: 0.12 })
    b.say(0.6, '是屁！火沒了！蛋糕飛到蟹兵臉上！')
    return scene({
      duration: r2(CRY + 0.75),
      bg: BG,
      actors: [
        ...W2(
          { id: 'gas', emoji: 'prop:fart-cloud', ...BUTT, size: 16, float: true, hidden: true },
          { id: 'gas2', emoji: 'prop:fart-cloud', ...BUTT, size: 14, float: true, hidden: true },
          { id: 'cream', emoji: 'prop:cream-splat', ...CRAB_FACE, size: 15, float: true, hidden: true },
        ),
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 小蛋糕來了！海龍王，生日快樂！——蟹兵捧著一個小杯子蛋糕（上面一小團火）走過來，他不哭了；輕輕一吹，火就熄了；
  // 他一口吃掉，好開心；兩個兵拉彩炮、氣球飄上去，他亮相
  end: (() => {
    const b = new Bag()
    for (let at = 0.05; at < 0.6; at = r2(at + 0.14)) b.m({ at, actor: 'dk', do: 'shake', amount: 0.6, dur: 0.12 })
    // 蟹兵捧著小蛋糕走過來
    const CX2 = 66
    const CUPS = 11
    const held = (x: number): Vec => ({ x: r1(x + 1), y: r1(CRAB_TOP.y - 0.42 * eff(CUPS) + 9) })
    b.m({ at: 0.15, actor: 'cr', do: 'moveTo', to: { x: CX2, y: GG }, dur: 0.6, ease: 'out' })
    b.m({ at: 0.15, actor: 'cup', do: 'pop', dur: 0.15 }, { at: 0.15, actor: 'cup', do: 'moveTo', to: held(CX2), dur: 0.6, ease: 'out' })
    b.m({ at: 0.15, actor: 'tiny', do: 'pop', dur: 0.15 }, { at: 0.15, actor: 'tiny', do: 'moveTo', to: { x: r1(CX2 + 1), y: r1(held(CX2).y - 8) }, dur: 0.6, ease: 'out' })
    b.s(0.15, 'blip')
    b.m(ds(0.75, 'surprised'), { at: 0.75, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 0.8, kind: 'pop', actor: 'dk', emoji: '❗', dur: 0.4, dx: -4 })
    b.m(ds(1.1, 'happy'), { at: 1.1, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
    // 遞到他嘴前
    const GIVE = 1.3
    const MOUTH = onDk(0.3, 0.37)
    const CUP: Vec = { x: r1(MOUTH.x - 7), y: r1(MOUTH.y + 2) }
    b.m({ at: GIVE, actor: 'cup', do: 'moveTo', to: CUP, arc: 4, dur: 0.3 }, { at: GIVE, actor: 'tiny', do: 'moveTo', to: { x: CUP.x, y: r1(CUP.y - 8) }, arc: 4, dur: 0.3 })
    b.m({ at: GIVE, actor: 'cr', do: 'squash', amount: -0.12, dur: 0.25 })
    // 輕輕一吹：熄了！
    const BLOW = 1.75
    b.m(ds(BLOW, 'angry'), { at: BLOW, actor: 'dk', do: 'squash', amount: -0.08, dur: 0.25 })
    b.f({ at: BLOW, kind: 'blow', x: MOUTH.x, y: MOUTH.y, to: { x: CUP.x, y: r1(CUP.y - 6) }, dur: 0.3 })
    b.s(BLOW, 'deflate')
    b.m({ at: r2(BLOW + 0.2), actor: 'tiny', do: 'vanish', dur: 0.12 })
    b.f({ at: r2(BLOW + 0.22), kind: 'burst', x: CUP.x, y: r1(CUP.y - 7), emoji: 'prop:smoke', n: 1, scale: 0.5, dur: 0.4 }, { at: r2(BLOW + 0.3), kind: 'burst', actor: 'dk', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    b.m({ at: 2.0, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, { at: 2.05, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 })
    // 一口吃掉
    const EAT = 2.3
    b.m(ds(EAT, 'surprised'), { at: EAT, actor: 'cup', do: 'moveTo', to: { x: r1(MOUTH.x + 1), y: MOUTH.y }, dur: 0.15, ease: 'in' }, { at: EAT, actor: 'cup', do: 'scaleTo', amount: 0.5, dur: 0.15 },
      { at: r2(EAT + 0.15), actor: 'cup', do: 'vanish', dur: 0.01 })
    b.s(r2(EAT + 0.15), 'gulp')
    b.m(ds(r2(EAT + 0.25), 'laugh'), { at: r2(EAT + 0.3), actor: 'dk', do: 'squash', amount: 0.12, dur: 0.25 })
    // 生日快樂！彩炮、氣球、亮相
    const PARTY = 2.7
    b.m(ds(PARTY, 'show'), { at: PARTY, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: PARTY, kind: 'burst', actor: 'dk', emoji: '✨', n: 6, dy: -12, scale: 1, dur: 0.6 })
    for (const [who, dx] of [['cr', 6], ['sh', -8]] as const) {
      b.m({ at: PARTY, actor: who, do: 'hop', amount: 5, dur: 0.3 }, { at: r2(PARTY + 0.45), actor: who, do: 'hop', amount: 4, dur: 0.3 })
      b.f({ at: PARTY, kind: 'burst', actor: who, emoji: '🎉', n: 1, dx, dy: -4, scale: 1.4, dur: 0.6 }, { at: r2(PARTY + 0.1), kind: 'burst', actor: who, emoji: '🎊', n: 5, dx, dy: -8, scale: 1.0, dur: 0.6 })
    }
    b.s(PARTY, 'cheer')
    for (const [i, x] of [30, 56, 140].entries()) {
      b.m({ at: r2(PARTY + 0.1 * i), actor: `bal${i}`, do: 'pop', dur: 0.15 }, { at: r2(PARTY + 0.1 * i), actor: `bal${i}`, do: 'moveTo', to: { x: r1(x + (i % 2 ? 6 : -6)), y: 4 }, dur: 1.6, ease: 'out' })
    }
    b.m(ds(3.5, 'happy'), { at: 3.5, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 }, { at: 3.95, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.3, '小蛋糕來了！海龍王，生日快樂！')
    return scene({
      duration: 4.4,
      bg: BG,
      actors: [
        ...E(),
        { id: 'cup', emoji: '🧁', ...held(CRX), size: CUPS, float: true, hidden: true },
        { id: 'tiny', emoji: '🔥', x: r1(CRX + 1), y: r1(held(CRX).y - 8), size: 4, float: true, hidden: true },
        ...[30, 56, 140].map((x, i): Actor => ({ id: `bal${i}`, emoji: '🎈', x, y: 70, size: 9, float: true, hidden: true })),
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),
}

export default scenes
