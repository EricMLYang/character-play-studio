import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import { dots, taper } from '../../anim/shape'
import type { Scenes } from './index'

// 石頭人睡了：石頭人（hero:golem）的第二本。第一本「頭飛走了」是打噴嚏把頭噴飛；這本他從頭到尾都在睡（H 表「睡覺」九格）。
// 他縮成一顆長青苔的圓石睡著，閉著眼睛就是一顆大石頭——大家一個一個跑來把他當石頭用，他都沒起來，只在睡夢裡反應。
// 睡了：森林裡，他伸個懶腰打大哈欠、坐下來揉眼睛、縮成一顆圓石，閉上眼睛；一片葉子飄下來停在他頭上，他打一個呼嚕把葉子吹走（W0）。
// 鹿：小鹿走過來聞一聞，把他當磨角石，低頭用角蹭來蹭去——他睡夢中咯咯笑、整顆一直抖；小鹿以為「石頭會笑」，嚇得跳起來、翻成四腳朝天，
//   頭暈坐起來，一溜煙跑掉（回到 W0）。
// 蜂：三隻蜜蜂飛來，在他頭上繞圈圈，啵一聲蓋好一個蜂窩；蜂蜜流到嘴邊，他睡夢中伸舌頭一直舔，越舔越開心；
//   蜜蜂氣得螫他——叮！針彎掉了（他是石頭），那隻蜜蜂暈著掉下去；另外兩隻只好把蜂窩抬走，暈的那隻搖搖晃晃跟在後面（回到 W0）。
// 王：小國王大搖大擺走過來，用權杖敲一敲，一屁股坐上去發號施令；他打呼越打越大，一個超大的呼嚕把國王連人帶皇冠彈上天——
//   國王倒栽蔥插進草叢、兩隻腳亂踢，皇冠叮一聲掉在石頭人頭上（他睡夢中笑了）；國王爬出來氣呼呼搶回皇冠，大步走掉（回到 W0）。
// 大家都說他是石頭：小鹿從左邊、國王從右邊、兩隻蜜蜂從天上一起來，聞一聞、坐上去、點點頭——是石頭！大家想一起把石頭推回家，推不動；
//   他一個呼嚕，大家全被彈開跌坐；爬起來站好（W1）。
// 雨（對的）：一朵烏雲飄過來下雨，雨澆在他頭上——頭頂的小芽啵一聲長高、再長高，開出一朵大黃花，蜜蜂飛過去圍著花轉；
//   一大滴雨打在他臉上，他坐起來揉眼睛，烏雲笑著飄走（往下走）。
// 光：太陽從樹縫露臉，一道光照在他臉上，他皺眉伸手遮眼睛；小鹿、國王、蜜蜂都跑進光裡曬太陽，他翻個身——滾到他們身上，
//   大家全被壓在他下面，只剩角、腳、權杖露在外面；太陽走了，他滾回去，大家扁扁地彈起來、頭暈，回到原位（回到 W1）。
// 葉：葉子一片一片落下來，越堆越高，把他埋成一座葉子山——石頭不見了！國王找來找去；小鹿跳進葉子堆玩；葉子山跟著呼嚕一鼓一鼓，
//   哈啾！葉子全噴飛，小鹿也被噴起來，他還在睡（回到 W1）。
// 他起來了：他站起來伸懶腰、走兩步——大家嚇得跳起來「石頭會走！」，一個一個變成灰灰的石頭，一動也不動：小鹿僵在半空、咚一聲倒在地上，蜜蜂掉在地上。
// 回馬槍：他走到國王面前歪頭看一看，敲一敲（叮叮，是石頭），打個哈欠，轉身一屁股坐在國王身上，又睡著了；國王被壓扁、冒汗，還是不敢動。
// 聲音：打呼 deflate、咯咯笑 bubble、角蹭 slide、舔 gulp、叮（螫、敲石頭）clink、彈上天 boing、插進草叢 bonk、長高 pop／boing、開花 poof、
//   變石頭 crack、哈啾 achoo。
//
// 站位（接戲靠這幾個數字）：石頭人 size 42（S），圓石睡覺（sleep、nap-*）的中心在 HOME。W0（等「＿來了」）只有他在睡，鏡頭 W0。
// W1（等「＿下來了」）：他在 HOME 睡；小鹿 DX1（左邊、朝右）、國王 KX1（右邊、朝左、戴皇冠）、兩隻蜜蜂飄在 BEE1、BEE2，鏡頭 W1。
// 頭上的東西（鼻涕泡、蜂窩、皇冠、花）都是另外的 float 角色：他壓扁、跳起來時用 stack() 一起動，換姿勢時移到新姿勢的頭頂（TOP）。
// 國王的皇冠是另外一個角色（crown），跟著國王的頭（KHEAD）走；國王四張都是光頭。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
/** 樹林裡：淡綠的天、深一點的草地，灰藍色的石頭人跟金黃的光、雨都看得清楚 */
const BG = { top: '#5DB088', bottom: '#DDF0CB', floor: '#72AE4E', scenery: 'forest' as const }
/** 背景的太陽不畫（「光」那一段的太陽是道具） */
const NOSUN: Actor = { id: 'nosun', emoji: 'prop:sun-happy', x: -60, y: -60, size: 4, float: true, hidden: true }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的圖（內容的底在圖的 v 0.961）：底部落在 p（再往下沉 sink）時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number, sink = 0): Vec => ({ x: r1(p.x), y: r1(p.y + sink - 0.461 * d) })
/** 地上（腳底畫在這裡） */
const FLOOR_Y = 78.4

// —— 石頭人
const S = 42
const G = gy(S)
const GX = 72
const HOME: Vec = { x: GX, y: G }
const GOL = (pose: string) => `hero:golem/${pose}`
const gol = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'gol', emoji: GOL(pose), ...HOME, size: S, ...more })
/** 石頭人圖上 (u, v) 那一點在舞台上的位置（他站在 p；flip＝朝右時左右反過來） */
const on = (p: Vec, u: number, v: number, flip = false): Vec => ({ x: r1(p.x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(p.y + (v - 0.5) * S) })
/** 頭頂（小芽冒出來的地方）在圖上的位置：圓石是青苔頂上，站著、坐著是頭那顆石頭的頂（切好的圖量的） */
const TOP: Record<string, [number, number]> = {
  sleep: [0.52, 0.3], 'nap-giggle': [0.52, 0.3], 'nap-lick': [0.52, 0.3], 'nap-snore': [0.52, 0.3], 'nap-frown': [0.54, 0.3],
  wake: [0.533, 0.18], yawn: [0.638, 0.145], peer: [0.364, 0.18], 'sit-sleep': [0.583, 0.155], walk: [0.555, 0.15], idle: [0.522, 0.13],
}
const topOf = (pose: string, p: Vec = HOME) => on(p, ...TOP[pose])
/** 圓石的嘴（鼻涕泡掛在嘴邊、蜂蜜流到這裡） */
const MOUTH = on(HOME, 0.36, 0.63)
/** 他被壓扁 k（負的是拉高）時，圖上 v 那一點往下沉多少（squash 以腳底為準：高 ×(1 − 0.86k)） */
const sinkAt = (v: number, k: number) => r2((0.961 - v) * S * 0.86 * k)
/** 他壓扁（或拉高）一下，頭上的東西一起沉（或一起抬） */
const squashG = (at: number, dur: number, k: number, items: [string, number][] = []): Move[] => [
  { at, actor: 'gol', do: 'squash', amount: k, dur },
  ...items.map(([id, v]): Move => ({ at, actor: id, do: 'hop', amount: -sinkAt(v, k), dur })),
]
/** 他跳一下，頭上的東西一起跳 */
const hopG = (at: number, amount: number, dur: number, ids: string[] = []): Move[] => ['gol', ...ids].map((actor): Move => ({ at, actor, do: 'hop', amount, dur }))
/** 換姿勢：同一刻寫一個很小的壓扁（引擎就不另外彈一下，頭上的東西才不會脫開） */
const gs = (at: number, pose: string, items: [string, number][] = []): Move[] => [
  { at, actor: 'gol', do: 'swap', emoji: GOL(pose) },
  ...squashG(at, 0.2, 0.04, items),
]
/** 睡覺的呼吸：每 period 秒吸一口（拉高一點）再吐出來，頭上的東西跟著起伏；鼻涕泡吐氣時變大、吸氣時變小 */
const breathe = (t0: number, t1: number, items: [string, number][] = [], bub = true, period = 1.25, k = -0.05): Move[] => {
  const out: Move[] = []
  for (let at = t0; at + period <= t1 + 0.01; at = r2(at + period)) {
    out.push(...squashG(r2(at), r2(period - 0.05), k, items))
    if (bub) out.push(
      { at: r2(at + 0.1), actor: 'bub', do: 'scaleTo', amount: 1.7, dur: r2(period / 2 - 0.1) },
      { at: r2(at + period / 2 + 0.05), actor: 'bub', do: 'scaleTo', amount: r2(1 / 1.7), dur: r2(period / 2 - 0.1) },
    )
  }
  return out
}
/** 鼻涕泡（🫧，float）：掛在嘴的左邊 */
const BUBD = 9
const BUB: Vec = { x: r1(MOUTH.x - 4.5), y: r1(MOUTH.y - 1) }
const bub = (more: Partial<Actor> = {}): Actor => ({ id: 'bub', emoji: '🫧', ...BUB, size: sizeFor(BUBD), float: true, ...more })
const BUBV = 0.6
/** 頭上冒 💤 */
const zzz = (times: number[], p: Vec = topOf('sleep')): Fx[] => times.map((at): Fx => ({ at, kind: 'zzz', x: r1(p.x - 16), y: r1(p.y + 2), emoji: '💤', dur: 1.5 }))
/** 發抖：一下一下抖 */
const shiver = (id: string, t0: number, t1: number, amount = 0.5, gap = 0.4): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.12; at = r1(at + gap)) out.push({ at: r1(at), actor: id, do: 'shake', amount, dur: r1(Math.min(gap - 0.05, t1 - at)) })
  return out
}
const tint = (at: number, actor: string, filter: string): Move => ({ at, actor, do: 'tint', filter })
/** 變成石頭：灰灰的 */
const STONE = ['grayscale(0.55) brightness(1.02)', 'grayscale(1) brightness(1.08) contrast(0.9)']

// —— 布景：左邊一棵大樹、右邊一叢草（國王倒栽蔥插進去的那一叢）、地上的香菇
const TREE: Actor = { id: 'tree', emoji: 'prop:tree', x: 16, y: gy(70), size: 70 }
const BUSHX = 124
const BUSH: Actor = { id: 'bush', emoji: 'prop:bush', x: BUSHX, y: gy(30), size: 30 }
const MUSH: Actor = { id: 'mush', emoji: '🍄', x: 50, y: gy(7), size: 7 }

// —— 小鹿（props-33，不是 float：站在地上；size 28 會被放大成 DE）
const DS = 32
const DE = r2(DS * castScale(DS))
const DY = gy(DS)
const DX1 = 42
/** 小鹿變成石頭、以中心轉 -90 度側躺在地上時的位置 */
const DOWN: Vec = { x: 46, y: 68.3 }
const deer = (pose = 'deer', more: Partial<Actor> = {}): Actor => ({ id: 'deer', emoji: `prop:${pose}`, x: DX1, y: DY, size: DS, flip: true, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'deer', do: 'swap', emoji: `prop:${pose}` })
/** 小鹿小跑步：一步一小跳 */
const trot = (t0: number, fromX: number, toX: number, steps: number, gap = 0.17, id = 'deer', y = DY): Move[] => Array.from({ length: steps }, (_, i): Move[] => {
  const at = r2(t0 + i * gap)
  return [
    { at, actor: id, do: 'moveTo', to: { x: r1(fromX + ((toX - fromX) * (i + 1)) / steps), y }, dur: r2(gap - 0.02) },
    { at, actor: id, do: 'hop', amount: 1.8, dur: r2(gap - 0.02) },
  ]
}).flat()

// —— 小國王（props-46，float）：畫出來 KE 那麼大；四張都光頭，皇冠是另外一個角色
const KE = 26
const KS = sizeFor(KE)
const KX1 = 110
/** 國王的頭頂（皇冠的底放這裡）在圖上的位置 */
const KHEAD: Record<string, [number, number]> = { king: [0.53, 0.125], 'king-sit': [0.6, 0.185], 'king-shock': [0.585, 0.215] }
/** 國王站在地上 x 的中心 */
const kingGround = (x: number) => seat({ x, y: FLOOR_Y }, KE)
const K1 = kingGround(KX1)
const kingA = (pose = 'king', c: Vec = K1, more: Partial<Actor> = {}): Actor => ({ id: 'king', emoji: `prop:${pose}`, ...c, size: KS, float: true, ...more })
// —— 皇冠（float，畫出來 CE 那麼大）
const CE = 11
const CS = sizeFor(CE)
const headOf = (c: Vec, pose: string, flip = false): Vec => {
  const [u, v] = KHEAD[pose]
  return { x: r1(c.x + (flip ? 0.5 - u : u - 0.5) * KE), y: r1(c.y + (v - 0.5) * KE) }
}
const crownOn = (c: Vec, pose = 'king', flip = false) => seat(headOf(c, pose, flip), CE, 1.6)
const crownA = (at: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'crown', emoji: 'prop:crown', ...at, size: CS, float: true, ...more })
/** 國王（和頭上的皇冠）一起移動 */
const kMove = (at: number, dur: number, c: Vec, pose: string, more: Partial<Move> = {}, flip = false): Move[] => [
  { at, actor: 'king', do: 'moveTo', to: c, dur, ...more },
  { at, actor: 'crown', do: 'moveTo', to: crownOn(c, pose, flip), dur, ...more },
]
/** 國王換姿勢：皇冠移到新姿勢的頭上 */
const kSwap = (at: number, pose: string, c: Vec, flip = false): Move[] => [
  { at, actor: 'king', do: 'swap', emoji: `prop:${pose}` },
  { at, actor: 'king', do: 'squash', amount: 0.05, dur: 0.15 },
  { at, actor: 'crown', do: 'moveTo', to: crownOn(c, pose, flip), dur: 0.08 },
]
const kHop = (at: number, amount: number, dur: number): Move[] => ['king', 'crown'].map((actor): Move => ({ at, actor, do: 'hop', amount, dur }))
/** 國王大步走：一步一小跳，皇冠跟著 */
const kWalk = (t0: number, fromX: number, toX: number, steps: number, gap = 0.2, pose = 'king', flip = false): Move[] => Array.from({ length: steps }, (_, i): Move[] => {
  const at = r2(t0 + i * gap)
  const c = kingGround(r1(fromX + ((toX - fromX) * (i + 1)) / steps))
  return [...kMove(at, r2(gap - 0.02), c, pose, {}, flip), ...kHop(at, 1.6, r2(gap - 0.02))]
}).flat()

// —— 蜜蜂（props-6，float）
const BE = 9
const BS = sizeFor(BE)
const BEE1: Vec = { x: 92, y: 40 }
const BEE2: Vec = { x: 110, y: 36 }
const bee = (id: string, at: Vec, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:bee', ...at, size: BS, float: true, ...more })
const bs = (at: number, id: string, pose: string): Move => ({ at, actor: id, do: 'swap', emoji: `prop:${pose}` })
/** 蜜蜂飛著：一上一下 */
const buzz = (id: string, t0: number, t1: number, amount = 1.4, gap = 0.36): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.15; at = r2(at + gap)) out.push({ at: r2(at), actor: id, do: 'hop', amount, dur: r2(gap - 0.02) })
  return out
}

// —— 頭上的花（props-46 的 sprout-tall → flower-big，同一個比例；莖的底在圖的 u 0.5、v 0.957）
const FE = 22
const FS = sizeFor(FE)
const flowerAt = (pose: string, p: Vec = HOME) => seat(topOf(pose, p), FE, 1.2)
const flower = (pose: string, p: Vec = HOME, more: Partial<Actor> = {}): Actor => ({ id: 'fl', emoji: 'prop:flower-big', ...flowerAt(pose, p), size: FS, float: true, ...more })

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** W0：只有他（這顆石頭佔畫面一半以上） */
const W0: Frame = { z: 1.75, c: { x: 78, y: 58 } }
/** W1：左邊小鹿、中間他、右邊國王 */
const W1: Frame = { z: 1.62, c: { x: 78, y: 55 } }
/** W2：他坐起來、頭上開了大花以後（往上留出花的位置） */
const W2: Frame = { z: 1.35, c: { x: 80, y: 49 } }
const START0 = frame(-0.3, 0, W0)
const START1 = frame(-0.3, 0, W1)

/** 布景（後 → 前）：藏起來的太陽、大樹、香菇 */
const BACK = (): Actor[] => [NOSUN, TREE, MUSH]
/** 一大聲：畫面震＋💥 */
const thud = (at: number, p: Vec, amount = 1, scale = 0.8): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at, kind: 'burst', ...p, emoji: '💥', n: 1, scale, dur: 0.3 }],
  camera: [{ at, dur: 0.3, do: 'shake', amount }],
})
/** W0 的頭上：只有鼻涕泡 */
const BUBI: [string, number][] = [['bub', BUBV]]
/** W1：大家（後 → 前）：布景、草叢、國王＋皇冠、他＋鼻涕泡、小鹿、兩隻蜜蜂 */
const W1A = (): Actor[] => [...BACK(), BUSH, kingA(), crownA(crownOn(K1)), gol('sleep'), bub(), deer(), bee('b1', BEE1, { flip: true }), bee('b2', BEE2)]

const scenes: Scenes = {
  // 石頭人在森林裡睡了。——他伸懶腰打個大哈欠、坐下來揉眼睛，縮成一顆圓石，閉上眼睛（看起來就是一顆長青苔的大石頭）；
  // 鼻涕泡一大一小、💤；一片葉子飄下來停在他頭上，他打一個呼嚕把葉子吹上去，葉子轉一圈飄走（W0）
  nap: (() => {
    const LEAF0: Vec = { x: 40, y: 12 }
    const LEAFD = 8
    const ONTOP = seat(topOf('sleep'), LEAFD, 1)
    const LEAFI: [string, number][] = [['bub', BUBV], ['leaf', 0.3]]
    return scene({
      duration: 7.4,
      bg: BG,
      actors: [...BACK(), BUSH, gol('idle'), bub({ hidden: true }), { id: 'leaf', emoji: 'prop:maple-leaf', ...LEAF0, size: sizeFor(LEAFD), float: true, hidden: true }],
      moves: [
        // 伸懶腰、打大哈欠
        ...gs(0.15, 'yawn'),
        { at: 0.2, actor: 'gol', do: 'squash', amount: -0.1, dur: 0.6 },
        { at: 0.85, actor: 'gol', do: 'tilt', amount: -5, dur: 0.3 },
        // 坐下來揉眼睛
        ...gs(1.15, 'wake'),
        { at: 1.15, actor: 'gol', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: 1.5, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.4 },
        // 縮成一顆圓石
        ...gs(2.0, 'ball'),
        ...hopG(2.0, 3, 0.3),
        { at: 2.3, actor: 'gol', do: 'squash', amount: 0.14, dur: 0.22 },
        // 閉上眼睛，睡著了
        ...gs(2.65, 'sleep'),
        { at: 2.95, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(3.0, 4.25, BUBI),
        ...breathe(4.25, 4.8, LEAFI, false, 0.55),
        ...breathe(5.3, 6.0, LEAFI, false, 0.7),
        // 一片葉子飄下來，停在他頭上
        { at: 3.35, actor: 'leaf', do: 'pop', dur: 0.15 },
        { at: 3.35, actor: 'leaf', do: 'moveTo', to: { x: 58, y: 28 }, dur: 0.5 },
        { at: 3.85, actor: 'leaf', do: 'moveTo', to: { x: r1(ONTOP.x - 4), y: r1(ONTOP.y - 4) }, dur: 0.45 },
        { at: 3.35, actor: 'leaf', do: 'tilt', amount: 35, dur: 0.5 },
        { at: 3.85, actor: 'leaf', do: 'tilt', amount: -35, dur: 0.45 },
        { at: 4.3, actor: 'leaf', do: 'moveTo', to: ONTOP, dur: 0.2, ease: 'out' },
        // 呼嚕：葉子被吹起來一下、又落回來
        ...gs(4.8, 'nap-snore', BUBI),
        { at: 4.8, actor: 'bub', do: 'vanish', dur: 0.15 },
        { at: 4.85, actor: 'leaf', do: 'hop', amount: 7, dur: 0.45 },
        { at: 4.85, actor: 'leaf', do: 'tilt', amount: 40, dur: 0.45 },
        ...gs(5.25, 'sleep'),
        { at: 5.45, actor: 'gol', do: 'tilt', amount: 4, dur: 0.4 },
        // 呼——嚕！這次葉子被吹上天、轉兩圈、飄走
        ...gs(6.0, 'nap-snore'),
        ...squashG(6.0, 0.35, -0.08, [['leaf', 0.3]]),
        { at: 6.05, actor: 'leaf', do: 'moveTo', to: { x: 56, y: 36 }, dur: 0.4, ease: 'out' },
        { at: 6.05, actor: 'leaf', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
        { at: 6.45, actor: 'leaf', do: 'moveTo', to: { x: 34, y: 46 }, dur: 0.7 },
        { at: 6.45, actor: 'leaf', do: 'tilt', amount: 40, dur: 0.7 },
        { at: 7.1, actor: 'leaf', do: 'vanish', dur: 0.15 },
        ...gs(6.6, 'sleep'),
        { at: 6.75, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(6.8, 7.4, BUBI, true, 0.6),
      ],
      fx: [
        { at: 0.25, kind: 'burst', ...on(HOME, 0.3, 0.2), emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
        { at: 1.55, kind: 'pop', ...on(HOME, 0.7, 0.05), emoji: '💤', scale: 0.7, dur: 0.6 },
        { at: 2.05, kind: 'puff', x: GX, y: 76, dur: 0.45 },
        ...zzz([2.9, 5.3]),
        { at: 4.85, kind: 'blow', actor: 'gol', dx: -8, dy: 16, to: { x: 56, y: 34 }, n: 2, dur: 0.4 },
        { at: 6.05, kind: 'blow', actor: 'gol', dx: -8, dy: 16, to: { x: 50, y: 36 }, n: 4, scale: 1.3, dur: 0.5 },
        ...zzz([6.7]),
      ],
      camera: [frame(-0.3, 0, { z: 1.6, c: { x: 78, y: 54 } }), frame(1.9, 0.8, W0)],
      cues: [
        { at: 0.2, sfx: 'deflate' },
        { at: 1.2, sfx: 'plop' },
        { at: 2.0, sfx: 'boing' },
        { at: 2.75, say: '石頭人在森林裡睡了。' },
        { at: 4.3, sfx: 'tap' },
        { at: 4.8, sfx: 'deflate' },
        { at: 6.0, sfx: 'deflate' },
        { at: 6.1, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是小鹿！石頭會笑！——小鹿從右邊小跑步過來，低頭聞一聞，把他當磨角石，角在他頭上蹭來蹭去；他睡夢中咯咯笑、整顆一直抖；
  // 小鹿嚇得跳起來，在空中翻過去，四腳朝天插在地上踢腳；頭暈坐起來，一溜煙往右跑掉；他打個呼嚕又睡了（回到 W0）
  'come:鹿': (() => {
    /** 蹭角的位置：小鹿朝左，角剛好碰到圓石的右上 */
    const RUBX = 98
    const UPX = 100
    /** 倒過來（以中心轉 180 度）以後角朝下：往下移一點，角尖剛好插在地上 */
    const UPY = r1(DY + 6)
    const rubs = [1.45, 1.75, 2.05, 2.35]
    return scene({
      duration: 6.85,
      bg: BG,
      actors: [...BACK(), BUSH, gol('sleep'), bub(), deer('deer', { x: 160, flip: false, hidden: true })],
      moves: [
        ...breathe(0, 1.25, BUBI),
        // 小鹿小跑步過來
        { at: 0.05, actor: 'deer', do: 'enter', from: { x: 160, y: DY }, dur: 0.01 },
        ...trot(0.08, 160, 108, 5, 0.15),
        // 低頭聞一聞
        { at: 0.95, actor: 'deer', do: 'tilt', amount: -12, dur: 0.35 },
        // 把他當磨角石：低頭、角蹭來蹭去
        { at: 1.3, actor: 'deer', do: 'moveTo', to: { x: RUBX, y: DY }, dur: 0.15 },
        { at: 1.3, actor: 'deer', do: 'rotateTo', amount: -20, dur: 0.15 },
        ...rubs.flatMap((at, i): Move[] => [
          { at, actor: 'deer', do: 'moveTo', to: { x: i % 2 ? RUBX : RUBX + 3, y: r1(DY - (i % 2 ? 0 : 1.5)) }, dur: 0.28 },
          { at, actor: 'deer', do: 'tilt', amount: i % 2 ? 4 : -4, dur: 0.28 },
        ]),
        // 他睡夢中咯咯笑，越笑越抖
        { at: 1.45, actor: 'bub', do: 'vanish', dur: 0.12 },
        ...gs(1.5, 'nap-giggle'),
        { at: 1.6, actor: 'gol', do: 'shake', amount: 0.7, dur: 0.35 },
        { at: 1.95, actor: 'gol', do: 'shake', amount: 1.0, dur: 0.35 },
        { at: 2.3, actor: 'gol', do: 'shake', amount: 1.4, dur: 0.4 },
        ...hopG(1.8, 1.5, 0.2),
        ...hopG(2.15, 2, 0.2),
        ...hopG(2.5, 2.5, 0.2),
        // 小鹿嚇一跳：石頭會笑！跳起來、在空中翻過去、四腳朝天插在地上
        { at: 2.65, actor: 'deer', do: 'rotateTo', amount: 20, dur: 0.12 },
        ds(2.7, 'deer-shock'),
        { at: 2.7, actor: 'deer', do: 'moveTo', to: { x: RUBX + 4, y: DY }, dur: 0.15 },
        { at: 2.85, actor: 'deer', do: 'moveTo', to: { x: UPX, y: UPY }, arc: 16, dur: 0.6, ease: 'linear' },
        { at: 2.95, actor: 'deer', do: 'rotateTo', amount: 180, dur: 0.45, pivot: 'center' },
        ...shiver('deer', 3.5, 4.5, 0.9, 0.22),
        // 他：笑完了，咂咂嘴、打個呼嚕
        ...gs(3.0, 'sleep'),
        ...gs(3.75, 'nap-snore'),
        ...breathe(3.8, 5.05, [], false),
        // 小鹿翻回來，頭暈坐著
        { at: 4.55, actor: 'deer', do: 'rotateTo', amount: -180, dur: 0.3, pivot: 'center' },
        { at: 4.55, actor: 'deer', do: 'moveTo', to: { x: UPX, y: DY }, arc: 6, dur: 0.3 },
        ds(4.85, 'deer-dizzy'),
        // 看他一眼……一溜煙跑掉
        ds(5.55, 'deer-shock'),
        { at: 5.55, actor: 'deer', do: 'hop', amount: 3, dur: 0.2 },
        { at: 5.75, actor: 'deer', do: 'flip' },
        ...trot(5.8, UPX, 178, 5, 0.14),
        { at: 6.5, actor: 'deer', do: 'vanish', dur: 0.05 },
        ...gs(5.05, 'sleep'),
        { at: 5.3, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(5.35, 6.85, BUBI, true, 0.75),
      ],
      fx: [
        { at: 0.95, kind: 'pop', x: 100, y: 52, emoji: '❓', scale: 0.6, dur: 0.45 },
        ...rubs.map((at): Fx => ({ at, kind: 'burst', ...on(HOME, 0.78, 0.38), emoji: '✨', n: 3, scale: 0.4, dur: 0.3 })),
        { at: 1.7, kind: 'burst', ...on(HOME, 0.2, 0.3), emoji: '🎵', n: 2, scale: 0.6, dur: 0.6 },
        { at: 2.35, kind: 'burst', ...on(HOME, 0.15, 0.35), emoji: '🎶', n: 3, scale: 0.7, dur: 0.6 },
        { at: 2.7, kind: 'pop', x: 106, y: 46, emoji: '❗', scale: 0.9, dur: 0.55 },
        { at: 2.75, kind: 'burst', x: 112, y: 54, emoji: '💦', n: 3, scale: 0.5, dur: 0.45 },
        ...thud(3.45, { x: UPX - 4, y: 72 }, 0.9, 0.7).fx,
        { at: 3.5, kind: 'puff', x: UPX, y: 77, dur: 0.45 },
        { at: 3.6, kind: 'dizzy', x: UPX, y: 58, dur: 0.95 },
        ...zzz([3.9]),
        { at: 4.9, kind: 'dizzy', x: UPX - 4, y: 52, dur: 0.6 },
        { at: 5.55, kind: 'pop', x: 108, y: 50, emoji: '😱', scale: 0.7, dur: 0.55 },
        { at: 5.85, kind: 'puff', x: 124, y: 77, dur: 0.4 },
        ...zzz([5.6]),
      ],
      camera: [START0, frame(0.15, 0.6, { z: 1.6, c: { x: 88, y: 56 } }), ...thud(3.45, { x: UPX, y: 72 }, 0.9).camera, frame(6.0, 0.7, W0)],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 0.95, sfx: 'blip' },
        { at: 1.45, sfx: 'slide' },
        { at: 1.6, sfx: 'bubble' },
        { at: 2.05, sfx: 'slide' },
        { at: 2.3, sfx: 'bubble' },
        { at: 2.7, say: '是小鹿！石頭會笑！' },
        { at: 3.45, sfx: 'bonk' },
        { at: 3.8, sfx: 'deflate' },
        { at: 5.8, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是蜂！蜂的家在他頭上！——三隻蜜蜂從左上飛來，在他頭上繞一圈，啵一聲蓋好一個蜂窩；蜂蜜流到嘴邊，他睡夢中伸舌頭舔、再舔，好甜；
  // 蜜蜂氣得要螫他——叮！針彎了（他是石頭），那隻蜜蜂暈著轉圈掉下去；他咂咂嘴打呼；另外兩隻把蜂窩抬走，暈的那隻搖搖晃晃跟在後面（回到 W0）
  'come:蜂': (() => {
    const HE = 18
    /** 蜂窩：碗的下緣（v 0.76）坐在青苔頂上，四道蜂蜜垂到額頭 */
    const HIVE: Vec = { x: r1(topOf('sleep').x), y: r1(topOf('sleep').y + 1.8 - (0.76 - 0.5) * HE) }
    const HIVEI: [string, number][] = [['hive', 0.3], ['bub', BUBV]]
    /** 蜂窩洞口 */
    const HOLE: Vec = { x: r1(HIVE.x + 0.5), y: r1(HIVE.y + 0.12 * HE) }
    /** 被螫的地方（臉頰） */
    const CHEEK = on(HOME, 0.26, 0.52)
    const around: Vec[] = [{ x: 52, y: 36 }, { x: 74, y: 26 }, { x: 94, y: 38 }]
    return scene({
      duration: 7.25,
      bg: BG,
      actors: [
        ...BACK(), BUSH, gol('sleep'), bub(),
        { id: 'hive', emoji: 'prop:hive-drip', ...HIVE, size: sizeFor(HE), float: true, hidden: true },
        bee('b1', { x: 20, y: 20 }, { hidden: true, flip: true }), bee('b2', { x: 14, y: 30 }, { hidden: true, flip: true }), bee('b3', { x: 26, y: 12 }, { hidden: true, flip: true }),
      ],
      moves: [
        // 三隻蜜蜂飛來
        ...['b1', 'b2', 'b3'].map((id, i): Move => ({ at: r2(0.05 + i * 0.08), actor: id, do: 'pop', dur: 0.15 })),
        ...['b1', 'b2', 'b3'].map((id, i): Move => ({ at: r2(0.1 + i * 0.08), actor: id, do: 'moveTo', to: around[i], dur: 0.5, ease: 'out' })),
        ...buzz('b1', 0.7, 1.2), ...buzz('b2', 0.75, 1.2), ...buzz('b3', 0.8, 1.2),
        // 在他頭上繞一圈
        { at: 1.0, actor: 'b1', do: 'moveTo', to: { x: 74, y: 30 }, dur: 0.3 },
        { at: 1.0, actor: 'b2', do: 'moveTo', to: { x: 90, y: 40 }, dur: 0.3 },
        { at: 1.0, actor: 'b3', do: 'moveTo', to: { x: 56, y: 40 }, dur: 0.3 },
        // 啵！蜂窩蓋好了
        { at: 1.3, actor: 'hive', do: 'pop', dur: 0.3 },
        ...squashG(1.35, 0.25, 0.08, HIVEI),
        { at: 1.4, actor: 'b1', do: 'moveTo', to: { x: 62, y: 34 }, dur: 0.3 },
        { at: 1.4, actor: 'b3', do: 'moveTo', to: { x: 50, y: 44 }, dur: 0.3 },
        // 一隻鑽進洞口又出來
        { at: 1.45, actor: 'b2', do: 'moveTo', to: HOLE, dur: 0.35 },
        { at: 1.75, actor: 'b2', do: 'scaleTo', amount: 0.2, dur: 0.15 },
        { at: 2.15, actor: 'b2', do: 'scaleTo', amount: 5, dur: 0.15 },
        { at: 2.2, actor: 'b2', do: 'moveTo', to: { x: 92, y: 36 }, dur: 0.35 },
        ...buzz('b1', 1.75, 3.6), ...buzz('b3', 1.8, 3.6), ...buzz('b2', 2.6, 3.6),
        ...breathe(0, 1.25, BUBI),
        // 蜂蜜流到嘴邊：他伸舌頭舔、再舔
        { at: 2.2, actor: 'bub', do: 'vanish', dur: 0.12 },
        ...gs(2.4, 'nap-lick', HIVEI),
        { at: 2.45, actor: 'gol', do: 'tilt', amount: -4, dur: 0.3 },
        ...gs(2.8, 'sleep', HIVEI),
        ...gs(3.05, 'nap-lick', HIVEI),
        { at: 3.1, actor: 'gol', do: 'tilt', amount: -6, dur: 0.35 },
        ...hopG(3.15, 1.5, 0.25, ['hive']),
        // 蜜蜂生氣了
        bs(3.55, 'b1', 'bee-sting'), bs(3.6, 'b2', 'bee-sting'), bs(3.65, 'b3', 'bee-sting'),
        ...gs(3.55, 'sleep', HIVEI),
        // 一隻往後縮、衝過去螫——叮！
        { at: 3.7, actor: 'b3', do: 'moveTo', to: { x: 40, y: 40 }, dur: 0.3, ease: 'out' },
        { at: 4.05, actor: 'b3', do: 'moveTo', to: { x: r1(CHEEK.x - 3), y: r1(CHEEK.y - 1) }, dur: 0.15, ease: 'in' },
        bs(4.2, 'b3', 'bee-dizzy'),
        // 針彎了，暈著轉圈掉下去
        { at: 4.25, actor: 'b3', do: 'moveTo', to: { x: 46, y: 46 }, dur: 0.25, ease: 'out' },
        { at: 4.5, actor: 'b3', do: 'moveTo', to: seat({ x: 46, y: FLOOR_Y }, BE), dur: 0.4, ease: 'in' },
        { at: 4.25, actor: 'b3', do: 'spin', times: -1, dur: 0.6, pivot: 'center' },
        // 他咂咂嘴，打個呼嚕
        ...gs(4.4, 'nap-snore', HIVEI),
        ...breathe(4.45, 5.7, HIVEI, false),
        // 另外兩隻把蜂窩抬走（慢慢抬、穿過畫面往左上飛走）
        { at: 4.95, actor: 'b1', do: 'moveTo', to: { x: r1(HIVE.x - 9), y: r1(HIVE.y + 1) }, dur: 0.3 },
        { at: 4.95, actor: 'b2', do: 'moveTo', to: { x: r1(HIVE.x + 9), y: r1(HIVE.y + 1) }, dur: 0.3 },
        bs(5.2, 'b1', 'bee'), bs(5.2, 'b2', 'bee'),
        ...[[5.3, 0, -9], [5.75, -14, -12], [6.2, -34, -14], [6.65, -62, -20]].flatMap(([at, dx, dy], i): Move[] => [
          { at, actor: 'hive', do: 'moveTo', to: { x: r1(HIVE.x + dx), y: r1(HIVE.y + dy) }, dur: 0.42, ease: i === 3 ? 'in' : 'inOut' },
          { at, actor: 'b1', do: 'moveTo', to: { x: r1(HIVE.x + dx - 9), y: r1(HIVE.y + dy + 1) }, dur: 0.42, ease: i === 3 ? 'in' : 'inOut' },
          { at, actor: 'b2', do: 'moveTo', to: { x: r1(HIVE.x + dx + 9), y: r1(HIVE.y + dy + 1) }, dur: 0.42, ease: i === 3 ? 'in' : 'inOut' },
          { at, actor: 'hive', do: 'tilt', amount: i % 2 ? 6 : -6, dur: 0.4 },
        ]),
        // 暈的那隻搖搖晃晃跟在後面
        { at: 5.55, actor: 'b3', do: 'moveTo', to: { x: 40, y: 54 }, dur: 0.45 },
        { at: 5.55, actor: 'b3', do: 'tilt', amount: 25, dur: 0.45 },
        { at: 6.0, actor: 'b3', do: 'moveTo', to: { x: 30, y: 42 }, dur: 0.45 },
        { at: 6.0, actor: 'b3', do: 'tilt', amount: -25, dur: 0.45 },
        { at: 6.45, actor: 'b3', do: 'moveTo', to: { x: 18, y: 36 }, dur: 0.4 },
        { at: 6.45, actor: 'b3', do: 'tilt', amount: 25, dur: 0.4 },
        { at: 6.85, actor: 'b3', do: 'moveTo', to: { x: -12, y: 24 }, dur: 0.3, ease: 'in' },
        ...['hive', 'b1', 'b2', 'b3'].map((id): Move => ({ at: 7.12, actor: id, do: 'vanish', dur: 0.05 })),
        // 他再舔一下嘴（蜂蜜沒了），又睡了
        ...gs(5.7, 'nap-lick'),
        { at: 5.75, actor: 'gol', do: 'tilt', amount: -5, dur: 0.3 },
        ...gs(6.1, 'sleep'),
        { at: 6.3, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(6.35, 7.25, BUBI, true, 0.9),
      ],
      fx: [
        { at: 0.15, kind: 'pop', x: 20, y: 26, emoji: '🎵', scale: 0.5, dur: 0.5 },
        { at: 1.3, kind: 'burst', ...HIVE, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 1.32, kind: 'burst', ...HIVE, emoji: '💨', n: 4, scale: 0.7, dur: 0.45 },
        // 蜂蜜流下來
        // 蜂蜜從蜂窩邊慢慢流下來，貼著臉彎彎的，最下面一滴圓圓的
        { at: 1.95, kind: 'shape', dur: 1.5, draw: (t, where) => {
          const h = where('hive'), a = { x: h.x - 7, y: h.y + 6 }, b = { x: r1(MOUTH.x - 1), y: r1(MOUTH.y - 1) }
          const go = Math.min(1, (t - 1.95) / 0.7), o = Math.min(1, (3.45 - t) / 0.15)
          const at = (p: number) => ({ x: a.x + (b.x - a.x) * p - 1.6 * Math.sin(Math.PI * p), y: a.y + (b.y - a.y) * p })
          const d = taper([0, 0.25, 0.5, 0.75, 1].map((p) => at(p * go)), 2.4, 1.1), drop = dots([{ ...at(go), r: 1.3 }])
          return [{ d, stroke: '#9A5B06', sw: 0.9, o }, { d: drop, stroke: '#9A5B06', sw: 0.9, o }, { d, fill: '#FBB81C', o }, { d: drop, fill: '#FBB81C', o }]
        } },
        { at: 2.5, kind: 'burst', ...on(HOME, 0.18, 0.45), emoji: '😋', n: 1, scale: 0.6, dur: 0.5 },
        { at: 3.15, kind: 'burst', ...on(HOME, 0.18, 0.42), emoji: '💕', n: 3, scale: 0.5, dur: 0.55 },
        { at: 3.55, kind: 'pop', x: 84, y: 30, emoji: '💢', scale: 0.7, dur: 0.6 },
        { at: 4.2, kind: 'burst', ...CHEEK, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 4.22, kind: 'burst', ...CHEEK, emoji: '✨', n: 4, scale: 0.45, dur: 0.4 },
        ...zzz([4.6]),
        { at: 4.95, kind: 'puff', x: 46, y: 78, dur: 0.4 },
        { at: 5.0, kind: 'pop', x: 46, y: 64, emoji: '💫', scale: 0.6, dur: 0.7 },
        ...zzz([6.3]),
      ],
      camera: [START0, frame(0.05, 0.4, { z: 1.5, c: { x: 74, y: 53 } }), { at: 4.2, dur: 0.3, do: 'punch', amount: 0.08, to: CHEEK }, { at: 4.2, dur: 0.25, do: 'shake', amount: 0.6 }, frame(6.6, 0.6, W0)],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 1.3, sfx: 'poof' },
        { at: 1.45, say: '是蜂！蜂的家在他頭上！' },
        { at: 2.5, sfx: 'gulp' },
        { at: 3.1, sfx: 'gulp' },
        { at: 3.55, sfx: 'hic' },
        { at: 4.2, sfx: 'clink' },
        { at: 4.45, sfx: 'deflate' },
        { at: 4.95, sfx: 'plop' },
        { at: 5.35, sfx: 'whoosh' },
        { at: 5.8, sfx: 'gulp' },
      ],
    })
  })(),

  // 是大王！大王飛上天了！——小國王從左邊大搖大擺走過來，用權杖敲一敲，跳上去坐在他頭上發號施令；他的呼嚕越打越大，
  // 一個超大的呼嚕把國王彈上天，皇冠也飛了；國王倒栽蔥插進右邊的草叢、兩隻腳亂踢；皇冠叮一聲掉在石頭人頭上，他睡夢中笑了；
  // 國王爬出來氣呼呼地走過去搶回皇冠，戴好，大步走進草叢後面（回到 W0）
  'come:王': (() => {
    const IN = 44
    const KIN = kingGround(IN)
    /** 坐在圓石頂上（king-sit 的屁股在 v 0.86） */
    const SIT: Vec = { x: r1(GX + 1), y: r1(topOf('sleep').y + 2 - (0.86 - 0.5) * KE) }
    const SITI: [string, number][] = [['king', 0.3], ['crown', 0.3], ['bub', BUBV]]
    const SKY_K: Vec = { x: 104, y: -30 }
    const SKY_C: Vec = { x: 64, y: -24 }
    /** 插在草叢裡：倒過來的頭（圖的底）埋進草叢中間 */
    const PLUNGE: Vec = { x: BUSHX, y: r1(68 - 0.3 * KE) }
    const OUT = kingGround(BUSHX - 16)
    const NEAR = kingGround(GX + 22)
    const CROWN_TOP = seat(topOf('sleep'), CE, 2)
    const CROWNI: [string, number][] = [['crown', 0.3], ['bub', BUBV]]
    const AWAY = 176
    return scene({
      duration: 7.9,
      bg: BG,
      actors: [...BACK(), gol('sleep'), bub(), kingA('king', kingGround(8), { hidden: true, flip: true }), crownA(crownOn(kingGround(8), 'king', true), { hidden: true }), BUSH],
      moves: [
        ...breathe(0, 1.25, BUBI),
        // 大搖大擺走過來
        { at: 0.05, actor: 'king', do: 'pop', dur: 0.05 },
        { at: 0.05, actor: 'crown', do: 'pop', dur: 0.05 },
        ...kWalk(0.1, 8, IN, 5, 0.17, 'king', true),
        // 用權杖敲一敲石頭
        { at: 1.0, actor: 'king', do: 'tilt', amount: 10, dur: 0.2 },
        { at: 1.0, actor: 'crown', do: 'moveTo', to: { x: r1(crownOn(KIN, 'king', true).x + 1.5), y: crownOn(KIN, 'king', true).y }, dur: 0.1 },
        { at: 1.2, actor: 'crown', do: 'moveTo', to: crownOn(KIN, 'king', true), dur: 0.1 },
        { at: 1.25, actor: 'king', do: 'tilt', amount: 10, dur: 0.2 },
        // 跳上去坐好，下命令
        ...kSwap(1.55, 'king-sit', KIN, true),
        ...kMove(1.6, 0.35, SIT, 'king-sit', { arc: 10, ease: 'out' }, true),
        ...squashG(1.95, 0.25, 0.1, SITI),
        ...kHop(2.25, 1.5, 0.2),
        // 呼嚕越打越大：國王跟著一上一下
        ...squashG(2.3, 0.5, -0.07, SITI),
        { at: 2.35, actor: 'king', do: 'tilt', amount: -8, dur: 0.45 },
        { at: 2.75, actor: 'bub', do: 'vanish', dur: 0.1 },
        ...gs(2.8, 'nap-snore', [['king', 0.3], ['crown', 0.3]]),
        ...squashG(2.85, 0.5, -0.13, [['king', 0.3], ['crown', 0.3]]),
        // 呼——嚕！國王和皇冠一起彈上天
        ...squashG(3.35, 0.25, 0.18),
        ...hopG(3.45, 4, 0.3),
        ...kSwap(3.38, 'king-shock', SIT, true),
        { at: 3.42, actor: 'king', do: 'moveTo', to: SKY_K, dur: 0.5, ease: 'in' },
        { at: 3.42, actor: 'king', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
        { at: 3.42, actor: 'crown', do: 'moveTo', to: SKY_C, dur: 0.55, ease: 'in' },
        { at: 3.42, actor: 'crown', do: 'spin', times: -2, dur: 0.55, pivot: 'center' },
        // 倒栽蔥插進草叢
        { at: 3.95, actor: 'king', do: 'swap', emoji: 'prop:king-plunge' },
        { at: 3.95, actor: 'king', do: 'moveTo', to: { x: PLUNGE.x, y: -20 }, dur: 0.05 },
        { at: 4.0, actor: 'king', do: 'moveTo', to: PLUNGE, dur: 0.35, ease: 'in' },
        { at: 4.35, actor: 'bush', do: 'squash', amount: 0.2, dur: 0.3 },
        { at: 4.35, actor: 'bush', do: 'shake', amount: 1, dur: 0.4 },
        ...shiver('king', 4.45, 5.6, 0.8, 0.2),
        // 皇冠掉在他頭上，他睡夢中笑了
        { at: 4.4, actor: 'crown', do: 'moveTo', to: { x: CROWN_TOP.x, y: -18 }, dur: 0.05 },
        { at: 4.45, actor: 'crown', do: 'moveTo', to: CROWN_TOP, dur: 0.4, ease: 'bounce' },
        ...gs(4.95, 'nap-giggle', CROWNI),
        { at: 5.0, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 5.0, actor: 'crown', do: 'shake', amount: 0.6, dur: 0.4 },
        ...gs(5.45, 'sleep', CROWNI),
        // 國王從草叢爬出來，氣呼呼地走過去搶回皇冠
        { at: 5.6, actor: 'king', do: 'swap', emoji: 'prop:king' },
        { at: 5.6, actor: 'king', do: 'flip' },
        { at: 5.6, actor: 'king', do: 'moveTo', to: OUT, arc: 6, dur: 0.3, ease: 'out' },
        { at: 5.95, actor: 'king', do: 'shake', amount: 0.8, dur: 0.3 },
        ...Array.from({ length: 3 }, (_, i): Move[] => {
          const at = r2(6.25 + i * 0.15)
          return [
            { at, actor: 'king', do: 'moveTo', to: kingGround(r1(OUT.x + ((NEAR.x - OUT.x) * (i + 1)) / 3)), dur: 0.13 },
            { at, actor: 'king', do: 'hop', amount: 1.6, dur: 0.13 },
          ]
        }).flat(),
        ...kSwap(6.75, 'king-sit', NEAR),
        { at: 6.75, actor: 'crown', do: 'moveTo', to: crownOn(NEAR, 'king-sit'), arc: 4, dur: 0.25 },
        ...gs(6.8, 'nap-frown'),
        ...kSwap(7.1, 'king', NEAR, true),
        { at: 7.1, actor: 'king', do: 'flip' },
        ...kWalk(7.2, NEAR.x, AWAY, 4, 0.17, 'king', true),
        ...gs(7.35, 'sleep'),
        { at: 7.55, actor: 'bub', do: 'pop', dur: 0.2 },
      ],
      fx: [
        { at: 1.0, kind: 'burst', ...on(HOME, 0.14, 0.42), emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.25, kind: 'burst', ...on(HOME, 0.14, 0.42), emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.95, kind: 'puff', x: GX, y: 78, dur: 0.4 },
        { at: 2.2, kind: 'pop', x: r1(SIT.x + 8), y: r1(SIT.y - 10), emoji: '❗', scale: 0.8, dur: 0.5 },
        { at: 2.4, kind: 'blow', actor: 'gol', dx: -8, dy: 18, to: { x: 42, y: 44 }, n: 3, dur: 0.45 },
        { at: 2.9, kind: 'sweat', x: r1(SIT.x + 2), y: r1(SIT.y - 10), dur: 0.5 },
        { at: 3.38, kind: 'blow', actor: 'gol', dx: -8, dy: 18, to: { x: 64, y: 22 }, n: 4, scale: 1.4, dur: 0.5 },
        { at: 3.4, kind: 'burst', x: r1(SIT.x), y: r1(SIT.y + 6), emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: 3.85, kind: 'pop', x: 96, y: 26, emoji: '🌟', scale: 1.1, dur: 0.4 },
        { at: 4.35, kind: 'burst', x: BUSHX, y: 62, emoji: '🍃', n: 6, scale: 0.7, dur: 0.6 },
        { at: 4.35, kind: 'burst', x: BUSHX, y: 58, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 4.85, kind: 'burst', ...CROWN_TOP, emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 5.6, kind: 'burst', x: BUSHX, y: 62, emoji: '🍃', n: 4, scale: 0.6, dur: 0.5 },
        { at: 5.95, kind: 'pop', x: r1(OUT.x - 2), y: r1(OUT.y - 14), emoji: '💢', scale: 0.7, dur: 0.6 },
        { at: 6.85, kind: 'burst', x: r1(NEAR.x - 6), y: 44, emoji: '✨', n: 3, scale: 0.4, dur: 0.35 },
      ],
      camera: [
        START0,
        frame(0.05, 0.5, { z: 1.5, c: { x: 84, y: 54 } }),
        { at: 3.4, dur: 0.3, do: 'shake', amount: 0.8 },
        { at: 4.35, dur: 0.3, do: 'shake', amount: 0.9 },
        frame(7.3, 0.5, W0),
      ],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 1.0, sfx: 'tap' },
        { at: 1.25, sfx: 'tap' },
        { at: 1.95, sfx: 'plop' },
        { at: 2.2, say: '是大王！大王飛上天了！' },
        { at: 2.85, sfx: 'deflate' },
        { at: 3.38, sfx: 'boing' },
        { at: 4.35, sfx: 'bonk' },
        { at: 4.85, sfx: 'clink' },
        { at: 5.0, sfx: 'bubble' },
        { at: 6.8, sfx: 'blip' },
      ],
    })
  })(),

  // 大家都說，他是石頭！——小鹿從左邊、國王從右邊、兩隻蜜蜂從天上一起來：小鹿聞一聞、國王用權杖敲一敲、一隻蜜蜂停在他頭頂的小芽上，
  // 大家一起點頭——是石頭！小鹿從左邊推、國王從右邊推（兩個推來推去，石頭一動也不動），滿頭大汗；他打一個大呼嚕，兩個都被彈開跌坐，
  // 蜜蜂也被吹得轉圈；爬起來、回到原位，看看對方、看看石頭（W1）
  stone: (() => {
    const PUSHD = 50
    const PUSHK = kingGround(98)
    const ONSPROUT = seat(topOf('sleep'), BE, 1)
    const BACKD = DX1 - 7
    const BACKK = kingGround(KX1 + 3)
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...BACK(), BUSH, kingA('king', kingGround(150), { hidden: true }), crownA(crownOn(kingGround(150)), { hidden: true }), gol('sleep'), bub(),
        deer('deer', { x: -14, hidden: true }), bee('b1', { x: 70, y: 10 }, { hidden: true }), bee('b2', { x: 120, y: 12 }, { hidden: true }),
      ],
      moves: [
        ...breathe(0, 2.5, BUBI),
        // 大家一起來
        { at: 0.05, actor: 'deer', do: 'enter', from: { x: -14, y: DY }, dur: 0.01 },
        ...trot(0.08, -14, DX1, 5, 0.15),
        { at: 0.1, actor: 'king', do: 'pop', dur: 0.05 },
        { at: 0.1, actor: 'crown', do: 'pop', dur: 0.05 },
        ...kWalk(0.15, 150, KX1, 4, 0.19),
        { at: 0.1, actor: 'b1', do: 'pop', dur: 0.1 },
        { at: 0.15, actor: 'b2', do: 'pop', dur: 0.1 },
        { at: 0.1, actor: 'b1', do: 'moveTo', to: BEE1, dur: 0.6, ease: 'out' },
        { at: 0.15, actor: 'b2', do: 'moveTo', to: BEE2, dur: 0.6, ease: 'out' },
        ...buzz('b2', 0.8, 2.6),
        // 小鹿聞一聞、國王敲一敲、蜜蜂停在小芽上
        { at: 0.95, actor: 'deer', do: 'moveTo', to: { x: DX1 + 4, y: DY }, dur: 0.25 },
        { at: 1.0, actor: 'deer', do: 'tilt', amount: 14, dur: 0.4 },
        { at: 1.25, actor: 'deer', do: 'moveTo', to: { x: DX1, y: DY }, dur: 0.25 },
        { at: 1.05, actor: 'king', do: 'tilt', amount: -10, dur: 0.2 },
        { at: 1.3, actor: 'king', do: 'tilt', amount: -10, dur: 0.2 },
        { at: 1.0, actor: 'b1', do: 'moveTo', to: ONSPROUT, dur: 0.35, ease: 'out' },
        // 是石頭！大家一起點頭
        ds(1.7, 'deer-happy'),
        { at: 1.75, actor: 'deer', do: 'hop', amount: 3, dur: 0.25 },
        { at: 2.05, actor: 'deer', do: 'hop', amount: 3, dur: 0.25 },
        ...kHop(1.75, 2.5, 0.25),
        ...kHop(2.05, 2.5, 0.25),
        { at: 1.8, actor: 'b1', do: 'hop', amount: 2, dur: 0.2 },
        { at: 2.1, actor: 'b1', do: 'hop', amount: 2, dur: 0.2 },
        // 推回家：小鹿從左邊推、國王從右邊推，推來推去
        ds(2.55, 'deer'),
        { at: 2.6, actor: 'deer', do: 'moveTo', to: { x: PUSHD, y: DY }, dur: 0.25 },
        { at: 2.6, actor: 'deer', do: 'rotateTo', amount: 16, dur: 0.25 },
        ...kMove(2.6, 0.25, PUSHK, 'king'),
        { at: 2.6, actor: 'king', do: 'rotateTo', amount: -14, dur: 0.25 },
        { at: 2.6, actor: 'crown', do: 'rotateTo', amount: -14, dur: 0.25 },
        { at: 2.5, actor: 'b1', do: 'moveTo', to: { x: 76, y: 38 }, dur: 0.3 },
        { at: 2.6, actor: 'b2', do: 'moveTo', to: { x: 86, y: 36 }, dur: 0.3 },
        ...[3.0, 3.45, 3.9].flatMap((at, i): Move[] => [
          { at, actor: 'deer', do: 'moveTo', to: { x: r1(PUSHD + (i % 2 ? -1.5 : 1.5)), y: DY }, dur: 0.4 },
          { at, actor: 'king', do: 'moveTo', to: { x: r1(PUSHK.x + (i % 2 ? -1.5 : 1.5)), y: PUSHK.y }, dur: 0.4 },
          { at, actor: 'crown', do: 'moveTo', to: { x: r1(crownOn(PUSHK, 'king').x + (i % 2 ? -1.5 : 1.5) - 2.5), y: r1(crownOn(PUSHK, 'king').y + 0.5) }, dur: 0.4 },
          { at, actor: 'gol', do: 'shake', amount: 0.4, dur: 0.35 },
          { at, actor: 'deer', do: 'shake', amount: 0.5, dur: 0.35 },
        ]),
        ...buzz('b1', 2.9, 4.3), ...buzz('b2', 2.95, 4.3),
        // 他打一個大呼嚕：兩個都被彈開跌坐，蜜蜂被吹得轉圈
        { at: 4.3, actor: 'bub', do: 'vanish', dur: 0.1 },
        ...gs(4.35, 'nap-snore'),
        ...squashG(4.35, 0.35, -0.14),
        ...hopG(4.4, 2.5, 0.25),
        { at: 4.45, actor: 'deer', do: 'rotateTo', amount: -16, dur: 0.2 },
        { at: 4.45, actor: 'deer', do: 'moveTo', to: { x: BACKD, y: DY }, arc: 4, dur: 0.3, ease: 'out' },
        ds(4.75, 'deer-dizzy'),
        { at: 4.45, actor: 'king', do: 'rotateTo', amount: 14, dur: 0.2 },
        { at: 4.45, actor: 'crown', do: 'rotateTo', amount: 14, dur: 0.2 },
        ...kSwap(4.45, 'king-shock', PUSHK),
        ...kMove(4.47, 0.3, BACKK, 'king-shock', { arc: 4, ease: 'out' }),
        { at: 4.45, actor: 'b1', do: 'moveTo', to: { x: 62, y: 30 }, dur: 0.4, ease: 'out' },
        { at: 4.45, actor: 'b1', do: 'spin', times: -1, dur: 0.4, pivot: 'center' },
        { at: 4.45, actor: 'b2', do: 'moveTo', to: { x: 100, y: 28 }, dur: 0.4, ease: 'out' },
        { at: 4.45, actor: 'b2', do: 'spin', times: 1, dur: 0.4, pivot: 'center' },
        ...gs(5.0, 'sleep'),
        { at: 5.25, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(5.3, 7.0, BUBI, true, 0.85),
        // 爬起來，回到原位
        ds(5.45, 'deer'),
        { at: 5.5, actor: 'deer', do: 'moveTo', to: { x: DX1, y: DY }, dur: 0.35 },
        ...kSwap(5.5, 'king', BACKK),
        ...kMove(5.6, 0.35, K1, 'king'),
        { at: 5.0, actor: 'b1', do: 'moveTo', to: BEE1, dur: 0.6 },
        { at: 5.1, actor: 'b2', do: 'moveTo', to: BEE2, dur: 0.6 },
        ...buzz('b1', 5.7, 7.0), ...buzz('b2', 5.8, 7.0),
        // 看看對方、看看石頭
        { at: 6.0, actor: 'deer', do: 'tilt', amount: -10, dur: 0.4 },
        { at: 6.1, actor: 'king', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 6.5, actor: 'deer', do: 'tilt', amount: 10, dur: 0.4 },
        ...kHop(6.6, 1.5, 0.25),
      ],
      fx: [
        { at: 1.05, kind: 'burst', ...on(HOME, 0.86, 0.45), emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.3, kind: 'burst', ...on(HOME, 0.86, 0.45), emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.75, kind: 'pop', x: 40, y: 50, emoji: '👍', scale: 0.7, dur: 0.6 },
        { at: 1.8, kind: 'pop', x: 100, y: 40, emoji: '👍', scale: 0.7, dur: 0.6 },
        { at: 3.1, kind: 'sweat', x: 46, y: 52, dur: 0.7 },
        { at: 3.3, kind: 'sweat', x: 98, y: 50, dur: 0.7 },
        { at: 3.8, kind: 'burst', x: 72, y: 40, emoji: '💦', n: 4, scale: 0.5, dur: 0.45 },
        { at: 4.4, kind: 'burst', ...on(HOME, 0.2, 0.62), emoji: '💨', n: 4, scale: 0.9, dur: 0.5 },
        { at: 4.75, kind: 'dizzy', x: BACKD, y: 56, dur: 0.7 },
        { at: 4.75, kind: 'dizzy', x: BACKK.x, y: 52, dur: 0.7 },
        { at: 6.05, kind: 'pop', x: 40, y: 48, emoji: '❓', scale: 0.6, dur: 0.55 },
        { at: 6.15, kind: 'pop', x: 104, y: 42, emoji: '❓', scale: 0.6, dur: 0.55 },
        ...zzz([5.4]),
      ],
      camera: [START0, frame(0.1, 0.7, W1), { at: 4.4, dur: 0.3, do: 'shake', amount: 0.7 }],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 1.05, sfx: 'tap' },
        { at: 1.3, sfx: 'tap' },
        { at: 1.75, say: '大家都說，他是石頭！' },
        { at: 2.65, sfx: 'rumble' },
        { at: 3.45, sfx: 'rumble' },
        { at: 4.35, sfx: 'deflate' },
        { at: 4.45, sfx: 'boing' },
        { at: 5.6, sfx: 'tap' },
      ],
    })
  })(),

  // 是雨！他的頭上開花了！——一朵烏雲飄過來，嘩啦啦下雨，國王抱頭、小鹿甩水；雨澆在他頭上——啵！小芽長高、再長高，開出一朵大黃花，
  // 他睡夢中笑了，蜜蜂飛過去圍著花轉，小鹿、國王看呆了；一大滴雨打在他臉上，他坐起來揉眼睛，烏雲笑著飄走（往下走）
  'sky:雨': (() => {
    const CE2 = 30
    const CLOUD: Vec = { x: GX + 2, y: 24 }
    /** 開花前，烏雲往左飄一點（把天空讓給花），繼續下在小鹿頭上 */
    const CLOUD2: Vec = { x: 46, y: 25 }
    /** 花（還是芽）長到 k 倍時的中心：莖的底留在頭頂 */
    const grow = (k: number): Vec => ({ x: flowerAt('sleep').x, y: r1(topOf('sleep').y + 1.2 - 0.461 * FE * k) })
    const FLI: [string, number][] = [['fl', 0.3], ['bub', BUBV]]
    const WAKE: Vec = flowerAt('wake')
    const FB1: Vec = { x: r1(WAKE.x - 12), y: r1(WAKE.y - 4) }
    const FB2: Vec = { x: r1(WAKE.x + 12), y: r1(WAKE.y - 2) }
    const rains = [0.35, 0.75, 1.15, 1.55, 1.95, 2.35]
    const rains2 = [2.75, 3.15, 3.55, 3.95]
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [
        ...BACK(), BUSH, kingA(), crownA(crownOn(K1)), gol('sleep'), bub(),
        { id: 'fl', emoji: 'prop:sprout-tall', ...flowerAt('sleep'), size: FS, float: true, hidden: true },
        deer(), bee('b1', BEE1), bee('b2', BEE2),
        { id: 'cloud', emoji: 'prop:cloud-dark', ...CLOUD, size: sizeFor(CE2), float: true, hidden: true },
      ],
      moves: [
        // 烏雲飄過來，下雨了
        { at: 0.05, actor: 'cloud', do: 'enter', from: { x: -20, y: 16 }, dur: 0.45, ease: 'out' },
        { at: 0.55, actor: 'cloud', do: 'shake', amount: 0.5, dur: 0.4 },
        { at: 2.4, actor: 'cloud', do: 'moveTo', to: CLOUD2, dur: 0.45 },
        { at: 2.95, actor: 'deer', do: 'shake', amount: 1.2, dur: 0.4 },
        { at: 3.7, actor: 'deer', do: 'shake', amount: 1.2, dur: 0.4 },
        ...breathe(0, 1.25, BUBI),
        // 國王抱頭（皇冠會濕）、小鹿甩水、蜜蜂躲到國王後面
        ...kSwap(0.6, 'king-shock', K1),
        ...kHop(0.65, 2.5, 0.25),
        ...shiver('king', 0.9, 2.6, 0.5, 0.35),
        { at: 0.7, actor: 'deer', do: 'shake', amount: 1.2, dur: 0.5 },
        { at: 1.4, actor: 'deer', do: 'shake', amount: 1.2, dur: 0.5 },
        { at: 0.6, actor: 'b1', do: 'moveTo', to: { x: 116, y: 48 }, dur: 0.35 },
        { at: 0.65, actor: 'b2', do: 'moveTo', to: { x: 126, y: 44 }, dur: 0.35 },
        ...buzz('b1', 1.0, 3.0), ...buzz('b2', 1.05, 3.0),
        // 雨澆在他頭上——啵！小芽長高、再長高
        { at: 1.1, actor: 'fl', do: 'pop', dur: 0.2 },
        { at: 1.1, actor: 'fl', do: 'scaleTo', amount: 0.35, dur: 0.01 },
        { at: 1.1, actor: 'fl', do: 'moveTo', to: grow(0.35), dur: 0.01 },
        { at: 1.7, actor: 'fl', do: 'scaleTo', amount: r2(0.65 / 0.35), dur: 0.25, ease: 'back' },
        { at: 1.7, actor: 'fl', do: 'moveTo', to: grow(0.65), dur: 0.25, ease: 'back' },
        { at: 2.3, actor: 'fl', do: 'scaleTo', amount: r2(1 / 0.65), dur: 0.25, ease: 'back' },
        { at: 2.3, actor: 'fl', do: 'moveTo', to: grow(1), dur: 0.25, ease: 'back' },
        ...breathe(1.25, 2.9, FLI, true, 0.8),
        // 開花了！
        { at: 2.95, actor: 'fl', do: 'swap', emoji: 'prop:flower-big' },
        { at: 2.95, actor: 'fl', do: 'squash', amount: -0.2, dur: 0.3 },
        { at: 3.0, actor: 'bub', do: 'vanish', dur: 0.12 },
        ...gs(3.1, 'nap-giggle', [['fl', 0.3]]),
        { at: 3.2, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.4 },
        { at: 3.2, actor: 'fl', do: 'shake', amount: 0.5, dur: 0.4 },
        ...gs(3.65, 'sleep', [['fl', 0.3]]),
        { at: 3.35, actor: 'fl', do: 'tilt', amount: 8, dur: 0.5 },
        // 蜜蜂飛過去圍著花轉；小鹿、國王看呆了
        { at: 3.15, actor: 'b1', do: 'moveTo', to: { x: r1(grow(1).x - 12), y: r1(grow(1).y - 4) }, dur: 0.4 },
        { at: 3.2, actor: 'b2', do: 'moveTo', to: { x: r1(grow(1).x + 12), y: r1(grow(1).y - 2) }, dur: 0.4 },
        ...buzz('b1', 3.6, 4.2), ...buzz('b2', 3.65, 4.2),
        ds(3.2, 'deer-happy'),
        { at: 3.25, actor: 'deer', do: 'hop', amount: 3, dur: 0.3 },
        ...kSwap(3.3, 'king', K1),
        { at: 3.4, actor: 'king', do: 'tilt', amount: -6, dur: 0.5 },
        // 一大滴雨打在他臉上——他坐起來揉眼睛
        { at: 3.95, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.2 },
        ...gs(4.2, 'wake', [['fl', 0.3]]),
        ...hopG(4.2, 3, 0.25),
        { at: 4.2, actor: 'fl', do: 'moveTo', to: WAKE, dur: 0.25, ease: 'out' },
        { at: 4.2, actor: 'b1', do: 'moveTo', to: FB1, dur: 0.25 },
        { at: 4.2, actor: 'b2', do: 'moveTo', to: FB2, dur: 0.25 },
        { at: 4.65, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.45 },
        { at: 5.4, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.45 },
        ...[4.7, 5.3, 5.9].flatMap((at, i): Move[] => [
          { at, actor: 'fl', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.55 },
          { at, actor: 'gol', do: 'tilt', amount: i % 2 ? -2 : 2, dur: 0.55 },
        ]),
        ...buzz('b1', 4.5, 6.6), ...buzz('b2', 4.6, 6.6),
        { at: 4.8, actor: 'b1', do: 'moveTo', to: { x: FB1.x, y: r1(FB1.y - 5) }, dur: 0.5 },
        { at: 5.3, actor: 'b1', do: 'moveTo', to: FB1, dur: 0.5 },
        { at: 5.5, actor: 'b2', do: 'moveTo', to: { x: FB2.x, y: r1(FB2.y - 5) }, dur: 0.5 },
        { at: 6.0, actor: 'b2', do: 'moveTo', to: FB2, dur: 0.5 },
        // 烏雲笑著飄走
        { at: 4.4, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-happy' },
        { at: 4.45, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
        { at: 4.8, actor: 'cloud', do: 'moveTo', to: { x: -34, y: 12 }, dur: 1.0, ease: 'in' },
        // 小鹿、國王還在看花
        { at: 5.0, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 5.7, actor: 'deer', do: 'tilt', amount: 8, dur: 0.5 },
        { at: 5.4, actor: 'king', do: 'tilt', amount: 6, dur: 0.5 },
        ...kHop(6.1, 1.5, 0.25),
      ],
      fx: [
        ...rains.flatMap((at, i): Fx[] => [
          { at, kind: 'rain', x: r1(GX - 8 + (i % 2) * 6), y: 32, emoji: '💧', n: 7, dur: 0.9 },
          { at: r2(at + 0.2), kind: 'rain', x: r1(GX + 12 - (i % 2) * 6), y: 32, emoji: '💧', n: 6, dur: 0.9 },
          { at: r2(at + 0.1), kind: 'rain', x: r1(GX - 26), y: 30, emoji: '💧', n: 4, dur: 0.9 },
        ]),
        ...rains2.flatMap((at, i): Fx[] => [
          { at, kind: 'rain', x: r1(CLOUD2.x - 4 + (i % 2) * 6), y: 26, emoji: '💧', n: 7, dur: 0.9 },
          { at: r2(at + 0.2), kind: 'rain', x: r1(CLOUD2.x + 8), y: 26, emoji: '💧', n: 5, dur: 0.9 },
        ]),
        // 花瓣上的一大滴雨，滴到他臉上
        { at: 3.75, kind: 'rain', x: r1(grow(1).x - 2), y: r1(grow(1).y - 2), emoji: '💧', n: 2, dur: 0.5 },
        { at: 0.6, kind: 'sweat', x: r1(K1.x + 2), y: r1(K1.y - 14), dur: 0.6 },
        { at: 0.9, kind: 'burst', ...topOf('sleep'), emoji: '💦', n: 4, scale: 0.5, dur: 0.4 },
        { at: 1.1, kind: 'burst', ...topOf('sleep'), emoji: '✨', n: 4, scale: 0.4, dur: 0.4 },
        { at: 1.7, kind: 'burst', x: grow(0.65).x, y: grow(0.65).y, emoji: '✨', n: 4, scale: 0.45, dur: 0.4 },
        { at: 2.3, kind: 'burst', x: grow(1).x, y: grow(1).y, emoji: '✨', n: 5, scale: 0.5, dur: 0.4 },
        { at: 2.95, kind: 'burst', x: grow(1).x, y: r1(grow(1).y - 4), emoji: '✨', n: 8, scale: 0.8, dur: 0.6 },
        { at: 3.0, kind: 'burst', x: grow(1).x, y: r1(grow(1).y - 4), emoji: '🌼', n: 5, scale: 0.6, dur: 0.6 },
        { at: 3.4, kind: 'burst', x: 40, y: 50, emoji: '💕', n: 3, scale: 0.45, dur: 0.5 },
        { at: 3.9, kind: 'pop', ...on(HOME, 0.3, 0.45), emoji: '💧', scale: 0.9, dur: 0.4 },
        { at: 4.25, kind: 'pop', ...on(HOME, 0.7, 0.12), emoji: '❓', scale: 0.6, dur: 0.6 },
        { at: 4.5, kind: 'burst', x: CLOUD2.x, y: CLOUD2.y, emoji: '✨', n: 4, scale: 0.5, dur: 0.4 },
        { at: 5.3, kind: 'burst', x: WAKE.x, y: r1(WAKE.y - 6), emoji: '💕', n: 3, scale: 0.45, dur: 0.6 },
        { at: 6.0, kind: 'burst', x: WAKE.x, y: r1(WAKE.y - 6), emoji: '✨', n: 3, scale: 0.45, dur: 0.5 },
      ],
      camera: [START1, frame(0.05, 0.45, W2), { at: 2.95, dur: 0.35, do: 'punch', amount: 0.08, to: grow(1) }],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 0.4, sfx: 'splash' },
        { at: 1.1, sfx: 'blip' },
        { at: 1.5, say: '是雨！他的頭上開花了！' },
        { at: 1.7, sfx: 'boing' },
        { at: 2.3, sfx: 'boing' },
        { at: 2.95, sfx: 'poof' },
        { at: 3.1, sfx: 'cheer' },
        { at: 3.9, sfx: 'splash' },
        { at: 4.2, sfx: 'plop' },
        { at: 4.45, sfx: 'blip' },
      ],
    })
  })(),

  // 是光！大家都在他下面！——太陽從樹縫露臉，一道光照在他臉上，他皺眉伸手遮眼睛；小鹿從他頭上跳過去、趴在光裡曬太陽，國王閉眼抬頭曬，蜜蜂在光裡跳舞；
  // 他越睡越不舒服，翻個身——咕嚕滾到右邊，壓在大家身上：小鹿、國王、蜜蜂全扁扁地壓在他下面，只剩角、腳、權杖露出來；
  // 太陽嚇一跳躲起來，他舒服地打呼，滾回原位；大家扁扁地彈起來、頭暈，再回到原位（回到 W1）
  'sky:光': (() => {
    const SUNE = 18
    const SUN: Vec = { x: 82, y: 27 }
    const BASKD = 94
    const BASKK = kingGround(115)
    /** 滾過去壓在大家身上 */
    const ROLL: Vec = { x: 104, y: r1(G - 5) }
    const W = 1.5
    /** 國王被壓扁 w 倍時，頭頂在哪（stretchTo 以圖的底為準：寬 ×w、高 ÷w） */
    const flatHead = (c: Vec, pose: string, w: number): Vec => {
      const [u, v] = KHEAD[pose]
      return { x: r1(c.x + (u - 0.5) * KE * w), y: r1(c.y + 0.5 * KE - ((1 - v) * KE) / w) }
    }
    const BE1: Vec = { x: 88, y: 50 }
    const BE2: Vec = { x: 104, y: 46 }
    return scene({
      duration: 7.3,
      bg: BG,
      actors: [
        { ...NOSUN }, { id: 'sun', emoji: 'prop:sun-happy', ...SUN, size: sizeFor(SUNE), float: true, hidden: true }, TREE, MUSH,
        BUSH, kingA(), crownA(crownOn(K1)), deer(), bee('b1', BEE1), bee('b2', BEE2), gol('sleep', { pivot: 'center' }), bub(),
      ],
      moves: [
        // 太陽露臉，一道光照下來
        { at: 0.05, actor: 'sun', do: 'pop', dur: 0.3 },
        { at: 0.4, actor: 'sun', do: 'hop', amount: 1.5, dur: 0.3 },
        ...breathe(0, 0.6, BUBI, false, 0.55),
        // 他皺眉、伸手遮眼睛
        { at: 0.6, actor: 'bub', do: 'vanish', dur: 0.1 },
        ...gs(0.65, 'nap-frown'),
        { at: 0.7, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.35 },
        // 大家跑進光裡曬太陽：小鹿從他頭上跳過去
        ds(0.8, 'deer-happy'),
        { at: 0.85, actor: 'deer', do: 'moveTo', to: { x: BASKD, y: DY }, arc: 30, dur: 0.6, ease: 'linear' },
        ds(1.5, 'deer-sleep'),
        ...kWalk(0.9, KX1, BASKK.x, 3, 0.17),
        { at: 1.5, actor: 'king', do: 'tilt', amount: 5, dur: 0.6 },
        { at: 0.85, actor: 'b1', do: 'moveTo', to: BE1, dur: 0.45 },
        { at: 0.9, actor: 'b2', do: 'moveTo', to: BE2, dur: 0.45 },
        ...[1.4, 1.8, 2.2].flatMap((at, i): Move[] => [
          { at, actor: 'b1', do: 'moveTo', to: { x: r1(BE1.x + (i % 2 ? -3 : 3)), y: r1(BE1.y - (i % 2 ? 0 : 3)) }, dur: 0.36 },
          { at, actor: 'b2', do: 'moveTo', to: { x: r1(BE2.x + (i % 2 ? 3 : -3)), y: r1(BE2.y - (i % 2 ? 3 : 0)) }, dur: 0.36 },
        ]),
        // 他越睡越不舒服……
        { at: 1.6, actor: 'gol', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 2.15, actor: 'gol', do: 'shake', amount: 1.1, dur: 0.35 },
        // 翻個身——咕嚕滾到右邊，壓在大家身上
        ...gs(2.55, 'sleep'),
        { at: 2.6, actor: 'gol', do: 'moveTo', to: ROLL, arc: 6, dur: 0.45, ease: 'in' },
        { at: 2.6, actor: 'gol', do: 'rotateTo', amount: 360, dur: 0.45, ease: 'in', pivot: 'center' },
        { at: 3.05, actor: 'deer', do: 'stretchTo', amount: W, dur: 0.1 },
        ...kSwap(3.02, 'king-shock', BASKK),
        { at: 3.05, actor: 'king', do: 'stretchTo', amount: W, dur: 0.1 },
        { at: 3.05, actor: 'crown', do: 'moveTo', to: seat(flatHead(BASKK, 'king-shock', W), CE, 1.6), dur: 0.1 },
        { at: 3.05, actor: 'b1', do: 'moveTo', to: seat({ x: 92, y: FLOOR_Y }, BE), dur: 0.12, ease: 'in' },
        { at: 3.05, actor: 'b2', do: 'moveTo', to: seat({ x: 110, y: FLOOR_Y }, BE), dur: 0.12, ease: 'in' },
        { at: 3.1, actor: 'b1', do: 'stretchTo', amount: 1.6, dur: 0.1 },
        { at: 3.1, actor: 'b2', do: 'stretchTo', amount: 1.6, dur: 0.1 },
        { at: 3.05, actor: 'gol', do: 'squash', amount: 0.15, dur: 0.25 },
        // 他舒服地打呼；底下的大家在發抖
        ...gs(3.4, 'nap-snore'),
        ...breathe(3.45, 4.7, [], false, 0.62),
        ...shiver('deer', 3.4, 4.9, 0.6, 0.25),
        ...shiver('king', 3.5, 4.9, 0.6, 0.25),
        ...shiver('crown', 3.5, 4.9, 0.6, 0.25),
        // 太陽嚇一跳，躲起來
        { at: 3.3, actor: 'sun', do: 'swap', emoji: 'prop:sun-shock' },
        { at: 3.35, actor: 'sun', do: 'hop', amount: 2, dur: 0.25 },
        { at: 4.3, actor: 'sun', do: 'moveTo', to: { x: SUN.x, y: -14 }, dur: 0.4, ease: 'in' },
        // 滾回原位
        ...gs(4.75, 'sleep'),
        { at: 4.8, actor: 'gol', do: 'moveTo', to: HOME, arc: 4, dur: 0.5 },
        { at: 4.8, actor: 'gol', do: 'rotateTo', amount: -360, dur: 0.5, pivot: 'center' },
        { at: 5.45, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(5.5, 7.3, BUBI, true, 0.9),
        // 大家扁扁地彈起來，頭暈
        { at: 5.25, actor: 'deer', do: 'stretchTo', amount: r2(1 / W), dur: 0.3, ease: 'back' },
        ds(5.25, 'deer-dizzy'),
        { at: 5.3, actor: 'king', do: 'stretchTo', amount: r2(1 / W), dur: 0.3, ease: 'back' },
        { at: 5.3, actor: 'crown', do: 'moveTo', to: crownOn(BASKK, 'king-shock'), dur: 0.3, ease: 'back' },
        { at: 5.3, actor: 'b1', do: 'stretchTo', amount: r2(1 / 1.6), dur: 0.25, ease: 'back' },
        { at: 5.3, actor: 'b2', do: 'stretchTo', amount: r2(1 / 1.6), dur: 0.25, ease: 'back' },
        bs(5.3, 'b1', 'bee-dizzy'), bs(5.3, 'b2', 'bee-dizzy'),
        { at: 5.4, actor: 'b1', do: 'moveTo', to: { x: 86, y: 52 }, dur: 0.4, ease: 'out' },
        { at: 5.45, actor: 'b2', do: 'moveTo', to: { x: 108, y: 50 }, dur: 0.4, ease: 'out' },
        // 回到原位：小鹿再從他頭上跳回去
        ds(6.05, 'deer'),
        { at: 6.1, actor: 'deer', do: 'moveTo', to: { x: DX1, y: DY }, arc: 30, dur: 0.6, ease: 'linear' },
        ...kSwap(6.0, 'king', BASKK),
        ...kWalk(6.1, BASKK.x, KX1, 3, 0.17),
        bs(6.0, 'b1', 'bee'), bs(6.0, 'b2', 'bee'),
        { at: 6.1, actor: 'b1', do: 'moveTo', to: BEE1, dur: 0.5 },
        { at: 6.15, actor: 'b2', do: 'moveTo', to: BEE2, dur: 0.5 },
        ...buzz('b1', 6.7, 7.3), ...buzz('b2', 6.75, 7.3),
        { at: 6.8, actor: 'deer', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 6.85, actor: 'king', do: 'tilt', amount: 6, dur: 0.4 },
      ],
      fx: [
        { at: 0.25, dur: 4.25, kind: 'beam', actor: 'sun', n: 40 },
        { at: 0.3, kind: 'burst', ...SUN, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 0.75, kind: 'pop', ...on(HOME, 0.62, 0.18), emoji: '💢', scale: 0.6, dur: 0.5 },
        { at: 1.5, kind: 'burst', x: BASKD, y: 66, emoji: '✨', n: 4, scale: 0.45, dur: 0.5 },
        { at: 1.7, kind: 'burst', x: BASKK.x, y: 52, emoji: '✨', n: 4, scale: 0.45, dur: 0.5 },
        { at: 2.2, kind: 'pop', ...on(HOME, 0.62, 0.18), emoji: '💢', scale: 0.8, dur: 0.45 },
        ...thud(3.05, { x: ROLL.x, y: 70 }, 1.1, 0.9).fx,
        { at: 3.1, kind: 'puff', x: ROLL.x, y: 78, dur: 0.45 },
        { at: 3.4, kind: 'pop', x: 118, y: 56, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: 3.6, kind: 'burst', x: 102, y: 72, emoji: '💦', n: 4, scale: 0.5, dur: 0.5 },
        { at: 4.1, kind: 'burst', x: 90, y: 74, emoji: '💦', n: 3, scale: 0.45, dur: 0.5 },
        ...zzz([3.5]),
        { at: 5.35, kind: 'dizzy', x: BASKD, y: 58, dur: 0.75 },
        { at: 5.4, kind: 'dizzy', x: BASKK.x, y: 52, dur: 0.7 },
        ...zzz([6.3]),
      ],
      camera: [START1, frame(0.05, 0.4, { z: 1.4, c: { x: 80, y: 50 } }), ...thud(3.05, { x: ROLL.x, y: 70 }).camera, frame(5.9, 0.6, W1)],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.65, sfx: 'hic' },
        { at: 0.9, sfx: 'whoosh' },
        { at: 1.3, say: '是光！大家都在他下面！' },
        { at: 2.6, sfx: 'rumble' },
        { at: 3.05, sfx: 'bonk' },
        { at: 3.4, sfx: 'deflate' },
        { at: 4.8, sfx: 'rumble' },
        { at: 5.3, sfx: 'boing' },
        { at: 6.1, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是葉！石頭不見了！——葉子一片一片落下來，越堆越高，把他埋成一座葉子山：石頭不見了！國王找來找去、蜜蜂繞著葉子山找；
  // 小鹿開心地跳進葉子山，只剩一對角露在上面，又跳出來、再跳進去；葉子山跟著呼嚕一鼓一鼓——哈啾！葉子全噴飛，小鹿也被噴回去，
  // 他還在睡；大家拍拍身上的葉子，回到原位（回到 W1）
  'sky:葉': (() => {
    const PS = 57
    const PW = 0.76
    const pileA: Actor = { id: 'pile', emoji: 'prop:leaf-pile', x: GX, y: gy(PS), size: PS, hidden: true }
    /** 跳進葉子山：只剩角露在上面 */
    const DIVE: Vec = { x: r1(GX + 2), y: r1(DY - 13) }
    const leaves = [0.05, 0.4, 0.75, 1.1, 1.45, 1.8]
    const LEAFD = 8
    const LS = sizeFor(LEAFD)
    const onCrown = seat(headOf(K1, 'king'), LEAFD, -2.2)
    return scene({
      duration: 7.3,
      bg: BG,
      actors: [
        ...BACK(), BUSH, kingA(), crownA(crownOn(K1)), gol('sleep'), bub(), deer(), pileA, bee('b1', BEE1), bee('b2', BEE2),
        { id: 'l1', emoji: 'prop:maple-leaf', x: 64, y: 14, size: LS, float: true, hidden: true },
        { id: 'l2', emoji: 'prop:maple-leaf', x: 112, y: 12, size: LS, float: true, hidden: true },
      ],
      moves: [
        ...breathe(0, 1.6, BUBI, true, 0.8),
        // 葉子落下來（兩片大的一路飄下來）
        { at: 0.05, actor: 'l1', do: 'pop', dur: 0.15 },
        { at: 0.05, actor: 'l1', do: 'moveTo', to: { x: 56, y: 36 }, dur: 0.5 },
        { at: 0.05, actor: 'l1', do: 'tilt', amount: 30, dur: 0.5 },
        { at: 0.55, actor: 'l1', do: 'moveTo', to: { x: 70, y: 52 }, dur: 0.5 },
        { at: 0.55, actor: 'l1', do: 'tilt', amount: -30, dur: 0.5 },
        { at: 1.05, actor: 'l1', do: 'vanish', dur: 0.1 },
        { at: 0.3, actor: 'l2', do: 'pop', dur: 0.15 },
        { at: 0.3, actor: 'l2', do: 'moveTo', to: { x: 98, y: 32 }, dur: 0.5 },
        { at: 0.3, actor: 'l2', do: 'tilt', amount: -30, dur: 0.5 },
        { at: 0.8, actor: 'l2', do: 'moveTo', to: onCrown, dur: 0.45 },
        { at: 0.8, actor: 'l2', do: 'tilt', amount: 30, dur: 0.45 },
        // 越堆越高
        { at: 0.45, actor: 'pile', do: 'pop', dur: 0.2 },
        { at: 0.45, actor: 'pile', do: 'stretchTo', amount: PW, dur: 0.01 },
        { at: 0.45, actor: 'pile', do: 'scaleTo', amount: 0.4, dur: 0.01 },
        { at: 0.95, actor: 'pile', do: 'scaleTo', amount: 1.6, dur: 0.25, ease: 'back' },
        { at: 1.4, actor: 'pile', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' },
        { at: 1.85, actor: 'pile', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' },
        { at: 1.7, actor: 'bub', do: 'vanish', dur: 0.1 },
        // 石頭不見了！國王找來找去（頭上頂著一片葉子）、蜜蜂繞著找
        ...kSwap(1.3, 'king-shock', K1),
        { at: 1.3, actor: 'l2', do: 'moveTo', to: seat(headOf(K1, 'king-shock'), LEAFD, -2.2), dur: 0.08 },
        ...kHop(1.35, 2.5, 0.25),
        { at: 1.35, actor: 'l2', do: 'hop', amount: 2.5, dur: 0.25 },
        ...kSwap(2.3, 'king', K1),
        { at: 2.3, actor: 'l2', do: 'moveTo', to: onCrown, dur: 0.08 },
        { at: 2.45, actor: 'king', do: 'tilt', amount: -8, dur: 0.4 },
        { at: 2.9, actor: 'king', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 1.6, actor: 'b1', do: 'moveTo', to: { x: 56, y: 44 }, dur: 0.5 },
        { at: 1.6, actor: 'b2', do: 'moveTo', to: { x: 88, y: 40 }, dur: 0.5 },
        { at: 2.15, actor: 'b1', do: 'moveTo', to: { x: 72, y: 36 }, dur: 0.5 },
        { at: 2.15, actor: 'b2', do: 'moveTo', to: { x: 58, y: 48 }, dur: 0.5 },
        { at: 2.7, actor: 'b1', do: 'moveTo', to: BEE1, dur: 0.5 },
        { at: 2.7, actor: 'b2', do: 'moveTo', to: BEE2, dur: 0.5 },
        ...buzz('b1', 3.2, 4.9), ...buzz('b2', 3.25, 4.9),
        // 小鹿跳進葉子山，只剩角；跳出來，再跳進去
        ds(2.55, 'deer-happy'),
        { at: 2.6, actor: 'deer', do: 'moveTo', to: DIVE, arc: 16, dur: 0.45, ease: 'linear' },
        { at: 3.05, actor: 'pile', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 3.4, actor: 'deer', do: 'shake', amount: 1, dur: 0.35 },
        { at: 3.75, actor: 'deer', do: 'hop', amount: 12, dur: 0.5 },
        { at: 4.2, actor: 'pile', do: 'squash', amount: 0.15, dur: 0.25 },
        // 葉子山跟著呼嚕一鼓一鼓
        ...[4.35, 4.85].flatMap((at): Move[] => [
          { at, actor: 'pile', do: 'squash', amount: -0.12, dur: 0.45 },
        ]),
        { at: 4.35, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.45 },
        // 葉子山會呼吸？小鹿探出頭來看
        ds(4.8, 'deer-shock'),
        { at: 4.85, actor: 'deer', do: 'hop', amount: 11, dur: 0.55 },
        // 哈——啾！葉子全噴飛，小鹿也被噴回去
        { at: 5.3, actor: 'pile', do: 'shake', amount: 1.4, dur: 0.3 },
        { at: 5.6, actor: 'pile', do: 'scaleTo', amount: 1.35, dur: 0.2 },
        { at: 5.6, actor: 'pile', do: 'vanish', dur: 0.25 },
        ...gs(5.6, 'nap-snore'),
        ...squashG(5.6, 0.3, -0.12),
        { at: 5.62, actor: 'deer', do: 'moveTo', to: { x: DX1, y: DY }, arc: 14, dur: 0.5, ease: 'out' },
        { at: 5.62, actor: 'deer', do: 'spin', times: -1, dur: 0.5, pivot: 'center' },
        ds(6.1, 'deer-dizzy'),
        ...kSwap(5.65, 'king-shock', K1),
        { at: 5.65, actor: 'l2', do: 'moveTo', to: { x: 140, y: 30 }, dur: 0.5, ease: 'out' },
        { at: 5.65, actor: 'l2', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
        { at: 6.15, actor: 'l2', do: 'vanish', dur: 0.1 },
        { at: 5.65, actor: 'b1', do: 'moveTo', to: { x: 102, y: 24 }, dur: 0.4, ease: 'out' },
        { at: 5.65, actor: 'b2', do: 'moveTo', to: { x: 122, y: 30 }, dur: 0.4, ease: 'out' },
        // 他還在睡；大家回到原位
        ...gs(6.15, 'sleep'),
        { at: 6.35, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breathe(6.4, 7.3, BUBI, true, 0.85),
        ds(6.65, 'deer'),
        { at: 6.7, actor: 'deer', do: 'shake', amount: 1, dur: 0.4 },
        ...kSwap(6.5, 'king', K1),
        { at: 6.9, actor: 'king', do: 'tilt', amount: 6, dur: 0.4 },
        { at: 6.1, actor: 'b1', do: 'moveTo', to: BEE1, dur: 0.5 },
        { at: 6.15, actor: 'b2', do: 'moveTo', to: BEE2, dur: 0.5 },
        ...buzz('b1', 6.65, 7.3), ...buzz('b2', 6.7, 7.3),
      ],
      fx: [
        ...leaves.flatMap((at, i): Fx[] => [
          { at, kind: 'rain', x: r1(GX - 4 + (i % 2) * 8), y: 30, emoji: '🍂', n: 6, dur: 0.9 },
          { at: r2(at + 0.15), kind: 'rain', x: r1(GX - 30 + (i % 3) * 4), y: 32, emoji: '🍁', n: 4, dur: 0.9 },
          { at: r2(at + 0.25), kind: 'rain', x: r1(GX + 32), y: 30, emoji: '🍂', n: 4, dur: 0.9 },
        ]),
        { at: 0.95, kind: 'burst', x: GX, y: 66, emoji: '🍂', n: 4, scale: 0.5, dur: 0.4 },
        { at: 1.4, kind: 'burst', x: GX, y: 58, emoji: '🍂', n: 4, scale: 0.5, dur: 0.4 },
        { at: 1.85, kind: 'burst', x: GX, y: 50, emoji: '🍂', n: 5, scale: 0.6, dur: 0.45 },
        { at: 2.3, kind: 'pop', x: r1(K1.x - 6), y: r1(K1.y - 18), emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: 2.85, kind: 'pop', x: r1(K1.x - 6), y: r1(K1.y - 18), emoji: '❓', scale: 0.8, dur: 0.5 },
        { at: 3.05, kind: 'burst', x: GX, y: 48, emoji: '🍂', n: 7, scale: 0.7, dur: 0.5 },
        { at: 3.75, kind: 'burst', x: GX, y: 46, emoji: '🍂', n: 5, scale: 0.6, dur: 0.45 },
        { at: 4.2, kind: 'burst', x: GX, y: 48, emoji: '🍂', n: 6, scale: 0.6, dur: 0.45 },
        { at: 4.4, kind: 'burst', x: GX, y: 42, emoji: '🍂', n: 3, scale: 0.45, dur: 0.4 },
        { at: 4.9, kind: 'burst', x: GX, y: 42, emoji: '🍂', n: 3, scale: 0.45, dur: 0.4 },
        { at: 4.4, kind: 'zzz', x: r1(GX - 14), y: 44, emoji: '💤', dur: 1.0 },
        { at: 4.9, kind: 'pop', x: r1(GX + 6), y: 34, emoji: '❓', scale: 0.7, dur: 0.5 },
        { at: 5.6, kind: 'burst', x: GX, y: 58, emoji: '🍂', n: 12, scale: 1.4, dur: 0.6 },
        { at: 5.62, kind: 'burst', x: GX, y: 54, emoji: '🍁', n: 8, scale: 1.2, dur: 0.6 },
        { at: 5.6, kind: 'blow', actor: 'gol', dx: -8, dy: 18, to: { x: 40, y: 50 }, n: 4, scale: 1.3, dur: 0.45 },
        { at: 6.15, kind: 'dizzy', x: DX1, y: 56, dur: 0.6 },
        ...zzz([6.5]),
      ],
      camera: [START1, frame(0.05, 0.4, { z: 1.5, c: { x: 74, y: 52 } }), { at: 5.6, dur: 0.35, do: 'shake', amount: 1.1 }, frame(6.3, 0.6, W1)],
      cues: [
        { at: 0.1, sfx: 'slide' },
        { at: 0.95, sfx: 'tap' },
        { at: 1.4, sfx: 'tap' },
        { at: 1.85, sfx: 'tap' },
        { at: 1.9, say: '是葉！石頭不見了！' },
        { at: 3.05, sfx: 'splash' },
        { at: 3.75, sfx: 'boing' },
        { at: 4.2, sfx: 'splash' },
        { at: 4.4, sfx: 'deflate' },
        { at: 5.3, sfx: 'hic' },
        { at: 5.6, sfx: 'achoo' },
        { at: 6.1, sfx: 'plop' },
      ],
    })
  })(),

  // 他起來了！石頭會走！——他站起來伸個大懶腰、咚、咚地走兩步；大家嚇一跳跳起來：石頭會走！一個一個變成灰灰的石頭，一動也不動：
  // 小鹿僵在半空、直直地倒在地上，蜜蜂叮叮掉在地上，國王嚇得跌坐；他搔搔頭看看小鹿，轉過去看看國王（這些石頭哪來的？）
  up: (() => {
    const FROM = flowerAt('wake')
    const WALK = { x: 80, y: G }
    const STEP = (x: number): Vec => ({ x, y: G })
    const DUP: Vec = { x: DX1, y: r1(DY - 8) }
    /** 小鹿僵著往後倒：轉 90 度，側躺在地上 */
    const FB1 = { x: r1(FROM.x - 12), y: r1(FROM.y - 4) }
    const FB2 = { x: r1(FROM.x + 12), y: r1(FROM.y - 2) }
    const BEE_G1 = seat({ x: 56, y: FLOOR_Y }, BE)
    const BEE_G2 = seat({ x: 98, y: FLOOR_Y }, BE)
    return scene({
      duration: 6.2,
      bg: BG,
      actors: [
        ...BACK(), BUSH, kingA(), crownA(crownOn(K1)), gol('wake'), { id: 'fl', emoji: 'prop:flower-big', ...FROM, size: FS, float: true },
        deer('deer-happy'), bee('b1', FB1), bee('b2', FB2),
      ],
      moves: [
        ...buzz('b1', 0, 0.4), ...buzz('b2', 0.05, 0.4),
        // 站起來，伸個大懶腰
        ...gs(0.2, 'yawn', [['fl', 0.15]]),
        { at: 0.2, actor: 'fl', do: 'moveTo', to: flowerAt('yawn'), dur: 0.2, ease: 'out' },
        ...squashG(0.25, 0.6, -0.12, [['fl', 0.15]]),
        { at: 0.3, actor: 'b1', do: 'moveTo', to: { x: 52, y: 30 }, dur: 0.35, ease: 'out' },
        { at: 0.3, actor: 'b2', do: 'moveTo', to: { x: 98, y: 28 }, dur: 0.35, ease: 'out' },
        // 咚、咚地走兩步
        ...gs(1.0, 'walk', [['fl', 0.15]]),
        { at: 1.0, actor: 'fl', do: 'moveTo', to: flowerAt('walk'), dur: 0.1 },
        ...[1.15, 1.55].flatMap((at, i): Move[] => {
          const p = STEP(r1(GX + ((WALK.x - GX) * (i + 1)) / 2))
          return [
            { at, actor: 'gol', do: 'moveTo', to: p, arc: 1, dur: 0.35 },
            { at, actor: 'fl', do: 'moveTo', to: flowerAt('walk', p), dur: 0.35 },
            ...hopG(at, 3, 0.35, ['fl']),
          ]
        }),
        // 大家嚇一跳：石頭會走！
        ds(1.35, 'deer-shock'),
        { at: 1.35, actor: 'deer', do: 'moveTo', to: DUP, dur: 0.2, ease: 'out' },
        ...kSwap(1.4, 'king-shock', K1),
        ...kHop(1.4, 4, 0.3),
        bs(1.45, 'b1', 'bee-sting'), bs(1.45, 'b2', 'bee-sting'),
        { at: 1.45, actor: 'b1', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.5, actor: 'b2', do: 'hop', amount: 3, dur: 0.25 },
        ...gs(1.95, 'idle', [['fl', 0.15]]),
        { at: 1.95, actor: 'fl', do: 'moveTo', to: flowerAt('idle', WALK), dur: 0.1 },
        // 一個一個變成石頭
        tint(2.3, 'deer', STONE[0]), tint(2.45, 'deer', STONE[1]),
        tint(2.5, 'king', STONE[0]), tint(2.65, 'king', STONE[1]),
        tint(2.5, 'crown', STONE[0]), tint(2.65, 'crown', STONE[1]),
        tint(2.7, 'b1', STONE[0]), tint(2.8, 'b1', STONE[1]),
        tint(2.75, 'b2', STONE[0]), tint(2.85, 'b2', STONE[1]),
        // 蜜蜂叮叮掉在地上
        { at: 3.0, actor: 'b1', do: 'moveTo', to: BEE_G1, dur: 0.35, ease: 'bounce' },
        { at: 3.15, actor: 'b2', do: 'moveTo', to: BEE_G2, dur: 0.35, ease: 'bounce' },
        // 小鹿直直地倒在地上
        { at: 3.35, actor: 'deer', do: 'moveTo', to: { x: DX1, y: DY }, dur: 0.15, ease: 'in' },
        { at: 3.55, actor: 'deer', do: 'rotateTo', amount: -90, dur: 0.35, ease: 'in', pivot: 'center' },
        { at: 3.55, actor: 'deer', do: 'moveTo', to: DOWN, dur: 0.35, ease: 'in' },
        // 他：咦？搔搔頭看看小鹿
        ...gs(3.7, 'peer', [['fl', 0.15]]),
        { at: 3.7, actor: 'fl', do: 'moveTo', to: flowerAt('peer', WALK), dur: 0.12 },
        { at: 3.85, actor: 'gol', do: 'tilt', amount: -6, dur: 0.5 },
        { at: 3.85, actor: 'fl', do: 'tilt', amount: -8, dur: 0.5 },
        { at: 4.45, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.35 },
        // 轉過去看看國王
        { at: 4.7, actor: 'gol', do: 'flip' },
        { at: 4.7, actor: 'fl', do: 'moveTo', to: seat(on(WALK, 1 - TOP.peer[0], TOP.peer[1]), FE, 1.2), dur: 0.12 },
        ...hopG(4.7, 2, 0.2, ['fl']),
        { at: 5.05, actor: 'gol', do: 'tilt', amount: 6, dur: 0.5 },
        { at: 5.05, actor: 'fl', do: 'tilt', amount: 8, dur: 0.5 },
        { at: 5.65, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.35 },
        { at: 5.7, actor: 'fl', do: 'tilt', amount: -6, dur: 0.45 },
      ],
      fx: [
        { at: 0.3, kind: 'burst', ...on(HOME, 0.4, 0.18), emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
        { at: 1.5, kind: 'puff', x: r1(GX + 4), y: 78, dur: 0.4 },
        { at: 1.9, kind: 'puff', x: WALK.x, y: 78, dur: 0.4 },
        { at: 1.4, kind: 'pop', x: r1(DX1 - 4), y: 44, emoji: '❗', scale: 0.9, dur: 0.6 },
        { at: 1.45, kind: 'pop', x: r1(K1.x - 6), y: 38, emoji: '❗', scale: 0.9, dur: 0.6 },
        { at: 1.6, kind: 'burst', x: r1(K1.x), y: 48, emoji: '💦', n: 3, scale: 0.5, dur: 0.45 },
        { at: 2.3, kind: 'burst', x: DX1, y: 52, emoji: '✨', n: 4, scale: 0.45, dur: 0.4 },
        { at: 2.5, kind: 'burst', x: K1.x, y: 54, emoji: '✨', n: 4, scale: 0.45, dur: 0.4 },
        { at: 2.75, kind: 'burst', x: 76, y: 32, emoji: '✨', n: 4, scale: 0.4, dur: 0.4 },
        { at: 3.3, kind: 'burst', ...BEE_G1, emoji: '✨', n: 3, scale: 0.35, dur: 0.3 },
        { at: 3.45, kind: 'burst', ...BEE_G2, emoji: '✨', n: 3, scale: 0.35, dur: 0.3 },
        ...thud(3.9, { x: DOWN.x, y: 72 }, 0.8, 0.6).fx,
        { at: 3.95, kind: 'puff', x: DOWN.x, y: 78, dur: 0.45 },
        { at: 4.0, kind: 'pop', ...on(WALK, 0.25, 0.08), emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: 4.6, kind: 'sweat', x: r1(K1.x + 2), y: 40, dur: 0.6 },
        { at: 5.0, kind: 'pop', ...on(WALK, 0.8, 0.08), emoji: '❓', scale: 0.8, dur: 0.6 },
        { at: 5.5, kind: 'sweat', x: r1(K1.x + 2), y: 40, dur: 0.6 },
      ],
      camera: [frame(-0.3, 0, W2), { at: 1.15, dur: 0.2, do: 'shake', amount: 0.5 }, { at: 1.55, dur: 0.2, do: 'shake', amount: 0.5 }, ...thud(3.9, { x: DX1, y: 72 }, 0.8).camera],
      cues: [
        { at: 0.25, sfx: 'deflate' },
        { at: 1.15, sfx: 'bonk' },
        { at: 1.4, say: '他起來了！石頭會走！' },
        { at: 1.55, sfx: 'bonk' },
        { at: 2.3, sfx: 'crack' },
        { at: 2.5, sfx: 'crack' },
        { at: 2.75, sfx: 'crack' },
        { at: 3.3, sfx: 'clink' },
        { at: 3.45, sfx: 'clink' },
        { at: 3.9, sfx: 'bonk' },
        { at: 4.0, sfx: 'blip' },
        { at: 5.0, sfx: 'blip' },
      ],
    })
  })(),

  // 大家呆了！他坐上去睡了。——他走到國王面前，歪頭看一看、伸手敲一敲（叮、叮，是石頭），國王冒汗也不敢動；他打一個大哈欠，
  // 轉過身一屁股坐在國王身上——國王被壓扁，皇冠彈起來掉在他頭上；他又睡著了，鼻涕泡越吹越大，每打一次呼嚕國王就被壓扁一下；
  // 啵！鼻涕泡破了，變成石頭的小鹿、蜜蜂嚇得抖一下，又一動也不動
  end: (() => {
    const START = { x: 80, y: G }
    const FROM = seat(on(START, TOP.peer[0], TOP.peer[1], true), FE, 1.2)
    const NEARK = { x: 84, y: G }
    const SQ = 1.4
    /** 坐在被壓扁的國王身上（sit-sleep 的屁股在 v 0.86） */
    const kingTop = r1(K1.y + 0.5 * KE - ((1 - 0.06) * KE) / SQ)
    const SEAT: Vec = { x: r1(K1.x - 2), y: r1(kingTop + 3 - (0.86 - 0.5) * S) }
    const CROWN_SIT = seat(topOf('sit-sleep', SEAT), CE, 2.2)
    const FL_SIT = flowerAt('sit-sleep', SEAT)
    const SITI: [string, number][] = [['fl', 0.15], ['crown', 0.15], ['bub', 0.3]]
    /** 坐著睡的嘴（鼻涕泡掛在左邊） */
    const SBUB = on(SEAT, 0.42, 0.31)
    const BIG = [1.35, 1.35, 1.3]
    const breaths = [3.75, 4.5, 5.25]
    /** 國王扁扁的頭從他屁股左邊擠出來（只畫 king-shock 的上半截，切口貼在地上） */
    const KPX = r1(SEAT.x - 24)
    const KPY = r1(FLOOR_Y + 1 - (0.52 - 0.5) * KE)
    const B1G = seat({ x: 56, y: FLOOR_Y }, BE)
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [
        ...BACK(), BUSH,
        kingA('king-shock', K1, { tint: STONE[1] }),
        gol('peer', { ...START, flip: true }), { id: 'fl', emoji: 'prop:flower-big', ...FROM, size: FS, float: true },
        crownA(crownOn(K1, 'king-shock'), { tint: STONE[1] }),
        bub({ ...SBUB, hidden: true }),
        { id: 'khead', emoji: 'prop:king-shock', x: KPX, y: KPY, size: KS, float: true, half: 'top', cut: 0.52, hidden: true, tint: STONE[1] },
        deer('deer-shock', { ...DOWN, tint: STONE[1] }),
        bee('b1', seat({ x: 56, y: FLOOR_Y }, BE), { tint: STONE[1] }), bee('b2', seat({ x: 98, y: FLOOR_Y }, BE), { tint: STONE[1] }),
      ],
      moves: [
        { at: 0, actor: 'deer', do: 'rotateTo', amount: -90, dur: 0, pivot: 'center' },
        // 走到國王面前
        ...[0.1, 0.4].flatMap((at, i): Move[] => {
          const p = { x: r1(START.x + ((NEARK.x - START.x) * (i + 1)) / 2), y: G }
          return [
            { at, actor: 'gol', do: 'moveTo', to: p, arc: 1, dur: 0.28 },
            { at, actor: 'fl', do: 'moveTo', to: seat(on(p, TOP.peer[0], TOP.peer[1], true), FE, 1.2), dur: 0.28 },
            ...hopG(at, 2.5, 0.28, ['fl']),
          ]
        }),
        // 歪頭看一看、伸手敲一敲：叮、叮
        { at: 0.75, actor: 'gol', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 0.75, actor: 'fl', do: 'tilt', amount: 10, dur: 0.4 },
        ...gs(1.15, 'reach', [['fl', 0.15]]),
        { at: 1.15, actor: 'fl', do: 'moveTo', to: seat(on(NEARK, 0.49, 0.11, true), FE, 1.2), dur: 0.1 },
        ...[1.3, 1.6].flatMap((at): Move[] => [
          { at, actor: 'gol', do: 'moveTo', to: { x: NEARK.x + 2.5, y: G }, dur: 0.1 },
          { at, actor: 'fl', do: 'moveTo', to: seat(on({ x: NEARK.x + 2.5, y: G }, 0.49, 0.11, true), FE, 1.2), dur: 0.1 },
          { at: r2(at + 0.12), actor: 'gol', do: 'moveTo', to: NEARK, dur: 0.12 },
          { at: r2(at + 0.12), actor: 'fl', do: 'moveTo', to: seat(on(NEARK, 0.49, 0.11, true), FE, 1.2), dur: 0.12 },
          { at: r2(at + 0.08), actor: 'crown', do: 'shake', amount: 0.4, dur: 0.2 },
        ]),
        // 打一個大哈欠
        ...gs(1.95, 'yawn', [['fl', 0.15]]),
        { at: 1.95, actor: 'fl', do: 'moveTo', to: seat(on(NEARK, TOP.yawn[0], TOP.yawn[1], true), FE, 1.2), dur: 0.12 },
        ...squashG(2.0, 0.45, -0.1, [['fl', 0.15]]),
        // 轉過身，一屁股坐在國王身上
        { at: 2.5, actor: 'gol', do: 'flip' },
        ...gs(2.55, 'sit-sleep', [['fl', 0.15]]),
        { at: 2.55, actor: 'gol', do: 'moveTo', to: SEAT, arc: 7, dur: 0.35, ease: 'in' },
        { at: 2.55, actor: 'fl', do: 'moveTo', to: FL_SIT, arc: 7, dur: 0.35, ease: 'in' },
        { at: 2.9, actor: 'king', do: 'stretchTo', amount: SQ, dur: 0.12 },
        { at: 2.9, actor: 'gol', do: 'squash', amount: 0.12, dur: 0.25 },
        ...shiver('king', 3.0, 3.5, 0.6, 0.15),
        // 皇冠彈起來（變回金色），掉在他頭上
        tint(2.9, 'crown', ''),
        { at: 2.9, actor: 'crown', do: 'moveTo', to: { x: r1(K1.x + 16), y: 30 }, dur: 0.3, ease: 'out' },
        { at: 2.9, actor: 'crown', do: 'spin', times: 1, dur: 0.55, pivot: 'center' },
        { at: 3.2, actor: 'crown', do: 'moveTo', to: CROWN_SIT, dur: 0.3, ease: 'bounce' },
        // 又睡著了：鼻涕泡越吹越大，每打一次呼嚕，國王就被壓扁一下
        { at: 3.55, actor: 'bub', do: 'pop', dur: 0.25 },
        ...breaths.flatMap((at, i): Move[] => [
          ...squashG(at, 0.65, 0.06, SITI),
          { at: r2(at + 0.05), actor: 'king', do: 'squash', amount: 0.12, dur: 0.55 },
          { at: r2(at + 0.3), actor: 'bub', do: 'scaleTo', amount: BIG[i], dur: 0.4 },
          { at: r2(at + 0.1), actor: 'fl', do: 'tilt', amount: i % 2 ? -6 : 6, dur: 0.6 },
        ]),
        // 國王扁扁的頭從左邊擠出來，灰灰的、冒汗，呼嚕一來又被壓扁一下
        { at: 3.65, actor: 'khead', do: 'pop', dur: 0.25 },
        { at: 3.65, actor: 'khead', do: 'stretchTo', amount: 1.12, dur: 0.01 },
        ...shiver('khead', 3.95, 4.45, 0.5, 0.15),
        { at: 4.55, actor: 'khead', do: 'squash', amount: 0.25, dur: 0.45 },
        ...shiver('khead', 5.0, 5.25, 0.5, 0.12),
        { at: 5.3, actor: 'khead', do: 'squash', amount: 0.25, dur: 0.45 },
        ...shiver('king', 4.0, 4.4, 0.4, 0.2),
        ...shiver('king', 4.75, 5.15, 0.4, 0.2),
        // 變成石頭的小鹿偷偷變回來、想溜——呼嚕！立刻又變灰不動
        tint(4.05, 'deer', ''),
        { at: 4.1, actor: 'deer', do: 'moveTo', to: { x: r1(DOWN.x - 4), y: DOWN.y }, dur: 0.35 },
        tint(4.55, 'deer', STONE[1]),
        { at: 4.55, actor: 'deer', do: 'shake', amount: 0.8, dur: 0.25 },
        // 蜜蜂也試一次：飛起來一點——呼嚕！又變灰掉回地上
        tint(4.85, 'b1', ''),
        { at: 4.9, actor: 'b1', do: 'moveTo', to: { x: 60, y: r1(B1G.y - 7) }, dur: 0.35, ease: 'out' },
        tint(5.3, 'b1', STONE[1]),
        { at: 5.32, actor: 'b1', do: 'moveTo', to: B1G, dur: 0.3, ease: 'bounce' },
        // 啵！鼻涕泡破了：變成石頭的大家嚇得抖一下，又一動也不動
        { at: 5.95, actor: 'bub', do: 'scaleTo', amount: 1.15, dur: 0.15 },
        { at: 6.1, actor: 'bub', do: 'vanish', dur: 0.1 },
        { at: 6.15, actor: 'deer', do: 'shake', amount: 0.8, dur: 0.3 },
        { at: 6.15, actor: 'b1', do: 'hop', amount: 2, dur: 0.2 },
        { at: 6.2, actor: 'b2', do: 'hop', amount: 2, dur: 0.2 },
        { at: 6.15, actor: 'king', do: 'shake', amount: 0.8, dur: 0.3 },
        ...squashG(6.15, 0.4, 0.05, [['fl', 0.15], ['crown', 0.15]]),
        { at: 6.15, actor: 'khead', do: 'shake', amount: 0.8, dur: 0.3 },
        { at: 6.4, actor: 'gol', do: 'tilt', amount: 3, dur: 0.45 },
        { at: 6.4, actor: 'fl', do: 'tilt', amount: 6, dur: 0.45 },
        ...shiver('khead', 6.5, 6.9, 0.4, 0.12),
      ],
      fx: [
        { at: 0.8, kind: 'pop', ...on(NEARK, 0.25, 0.05), emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: 1.38, kind: 'burst', x: r1(K1.x - 2), y: 54, emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.68, kind: 'burst', x: r1(K1.x - 2), y: 54, emoji: '✨', n: 3, scale: 0.4, dur: 0.3 },
        { at: 1.5, kind: 'sweat', x: r1(K1.x + 2), y: 46, dur: 0.6 },
        { at: 2.0, kind: 'burst', ...on(NEARK, 0.4, 0.18), emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
        ...thud(2.9, { x: K1.x, y: 68 }, 0.9, 0.7).fx,
        { at: 2.95, kind: 'puff', x: K1.x, y: 78, dur: 0.45 },
        { at: 3.0, kind: 'burst', x: r1(K1.x + 16), y: 70, emoji: '💦', n: 4, scale: 0.5, dur: 0.45 },
        { at: 3.5, kind: 'burst', ...CROWN_SIT, emoji: '✨', n: 4, scale: 0.45, dur: 0.4 },
        ...zzz([3.6, 5.0], { x: r1(SEAT.x + 26), y: r1(SEAT.y - 14) }),
        { at: 4.0, kind: 'sweat', x: r1(KPX + 2), y: 64, dur: 0.6 },
        { at: 4.75, kind: 'sweat', x: r1(KPX + 2), y: 64, dur: 0.6 },
        { at: 4.15, kind: 'pop', x: r1(DOWN.x - 8), y: 56, emoji: '👀', scale: 0.6, dur: 0.4 },
        { at: 4.55, kind: 'pop', x: r1(DOWN.x - 8), y: 56, emoji: '💦', scale: 0.6, dur: 0.4 },
        { at: 5.32, kind: 'burst', x: 56, y: 74, emoji: '✨', n: 3, scale: 0.35, dur: 0.3 },
        { at: 6.5, kind: 'sweat', x: r1(KPX + 2), y: 64, dur: 0.4 },
        { at: 6.1, kind: 'burst', ...SBUB, emoji: '✨', n: 6, scale: 0.6, dur: 0.4 },
        { at: 6.15, kind: 'burst', x: DOWN.x, y: 60, emoji: '💦', n: 3, scale: 0.45, dur: 0.4 },
      ],
      camera: [frame(-0.3, 0, W2), frame(2.55, 0.6, { z: W2.z, c: { x: 92, y: W2.c.y } }), { at: 2.9, dur: 0.3, do: 'shake', amount: 0.9 }],
      cues: [
        { at: 0.1, sfx: 'bonk' },
        { at: 0.4, sfx: 'bonk' },
        { at: 1.2, say: '大家呆了！他坐上去睡了。' },
        { at: 1.38, sfx: 'clink' },
        { at: 1.68, sfx: 'clink' },
        { at: 2.0, sfx: 'deflate' },
        { at: 2.9, sfx: 'bonk' },
        { at: 3.5, sfx: 'clink' },
        { at: 3.75, sfx: 'deflate' },
        { at: 4.5, sfx: 'hic' },
        { at: 4.55, sfx: 'crack' },
        { at: 5.3, sfx: 'crack' },
        { at: 5.45, sfx: 'clink' },
        { at: 5.25, sfx: 'deflate' },
        { at: 6.1, sfx: 'poof' },
      ],
    })
  })(),
}

export default scenes
