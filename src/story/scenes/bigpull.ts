import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'
import { smooth } from '../../anim/shape'

// 拉不起來的菜：大力士（hero:strongman）的第三本。第一本「門打不開」在家門口、第二本「大力士怕什麼」在馬戲團；這本在田裡，骨架是公版民間故事「拔蘿蔔」。
// 田裡有一個好大的菜（露在土外面的是一大叢葉子，跟他差不多高），他什麼都舉得起來，就是拉不起來。
// 田裡有一個好大的菜：他大搖大擺走進田裡，看到那叢葉子嚇一跳，指著它哈哈笑、秀二頭肌，蹲下去抓住（F）。
// 拉不起來：拉（往後仰，葉子被拉長）→ 彈回去 → 再拉（臉漲紅、仰得更後面）→ 改成雙手舉過頭往上拔 → 手一滑，往後飛出去坐在地上；
//   爬起來氣得跺腳，走回去抓住葉子（W1：pull 抓著葉子，一直一下一下地拉）。
// 蟹：螃蟹橫著走進來，找不到地方抓——一鉗夾住他的屁屁！他痛得跳到半天高，螃蟹還掛在屁屁上晃；落地再跳一下，螃蟹被甩下來四腳朝天，
//   翻回來橫著溜走（回到 W1）。
// 兔：兔子女孩跳進來抓住他的屁屁幫忙拉，一聞到葉子就流口水，跳到他頭上，不拉，一口吃掉一大塊葉子；葉子啵一聲又長回來，她再吃、又長回來，
//   她吃到肚子圓滾滾，從他頭上滾下來、一路滾出畫面（回到 W1）。
// 獅：獅子走進來幫忙拉，拉兩下深吸一口氣，大吼一聲「加油」——葉子嚇得全部垂下來發抖，咻一聲鑽回土裡！他拉了個空，往後倒壓在獅子身上；
//   葉子偷偷冒出一點點、左看右看，啵一聲整叢長回來；獅子不好意思地走掉（回到 W1）。
// 大家一起拉：兔子、獅子、螃蟹跑回來排成一串（兔子抓他的屁屁、獅子抓兔子、螃蟹夾著獅子的尾巴吊在半空），
//   一步一步：一起往後仰、葉子被拉高一點 → 彈回去大家往前撲 → 一起歪向右邊 → 再歪向左邊 → 蹲低，地上裂開了 → 他乾脆用牙咬住葉子，地一直在抖（ALLEND）。
// 金：啵！葉子飛走，土裡跳出一根金子做的大蘿蔔；大家往後倒成一堆，眼睛都亮了，金幣噴出來；他終於輕輕鬆鬆把它舉過頭、單手轉一轉，
//   往我們（讀故事的人）丟過來；大家站好（E）。
// 牙：啵！葉子飛走，土裡跳出一顆超大的牙；大家往後倒成一堆、看傻了；地底下的大怪獸摸著臉冒出來——搖了好久的蛀牙終於掉了，一點都不痛了！
//   他跳出來把大力士抱到擠扁，撿起他的牙，揮揮手跳回洞裡（E）。
// 髮：地一直抖，葉子越升越高——下面是一顆石頭頭！那叢葉子是地底下石頭人的頭髮，他被拉得站起來，大力士抓著頭髮被吊到半空；
//   大家往後倒；石頭人往上看、伸懶腰、甩甩頭，大力士掉下來；石頭人哈哈笑、打個哈欠，沉回洞裡睡覺（E）。
// 回馬槍：洞裡又冒出一叢更大的葉子！大家看呆了；他秀一下二頭肌、走過去抓住，大家又排成一串，再拉一次。
// 聲音：拉 whoosh、彈回去 boing、夾屁屁 crack、跳 slide、吃 gulp、長回來 boing、吼 rumble、鑽回土裡 slide、地裂 rumble＋crack、
//   啵 poof、金子 clink、牙 boing、抱 bubble、跳回洞 plop、睡 deflate。
//
// 站位（接戲靠這幾個數字）：大力士 size 40（S，跟前兩本一樣），W1 抓著葉子拉在 SX（葉子在他左邊，他朝左、往右後仰）。
// 葉子、土堆、裂縫、洞都在 VX（float，以中心放大，位置用 seat 算）。兔子、螃蟹是 float（畫出來的大小 BD、CD），獅子 size 34 站在地上。
// 一串（CH）：大力士 pull 在 SX、兔子抓他的屁屁、獅子抓兔子、螃蟹夾著獅子的尾巴吊在半空。
// E（三個結局的結尾＝最後一頁的開頭）：洞在 VX，大力士站在 SE，兔子、獅子、螃蟹在 E_BUN、E_LION、E_CRAB（都朝左），葉子、土堆、裂縫都不在。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
/** 晴天的菜田：淺藍天、咖啡色的土；石頭人（灰）、大怪獸（紫）、螃蟹（紅）在這個底上都看得清楚 */
const BG = { top: '#7FC6EE', bottom: '#E3F4FF', floor: '#B07E4E', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的東西，底部（圖的 v 0.961）落在地上 */
const FY = 78.4
/** float 的圖：底部落在 p 時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number): Vec => ({ x: r1(p.x), y: r1(p.y - 0.461 * d) })
const ground = (x: number, d: number): Vec => seat({ x, y: FY }, d)
/** 圖上 (u, v) 那一點（中心 c、顯示大小 d；flip＝朝右） */
const uvAt = (c: Vec, d: number, u: number, v: number, flip = false): Vec => ({ x: r1(c.x + (flip ? 0.5 - u : u - 0.5) * d), y: r1(c.y + (v - 0.5) * d) })

// —— 大力士
const S = 40
const G = gy(S)
const H = (pose: string) => `hero:strongman/${pose}`
const ss = (at: number, pose: string): Move => ({ at, actor: 'sm', do: 'swap', emoji: H(pose) })
const smAt = (x: number, pose = 'pull', more: Partial<Actor> = {}): Actor => ({ id: 'sm', emoji: H(pose), x, y: G, size: S, ...more })
/** 臉越來越紅 */
const RED = ['saturate(1.35) hue-rotate(-7deg)', 'saturate(1.8) hue-rotate(-13deg)', 'saturate(2.3) hue-rotate(-18deg) brightness(0.95)']
const tint = (at: number, filter: string, actor = 'sm'): Move => ({ at, actor, do: 'tint', filter })

// —— 葉子、土堆、裂縫、洞（都在 VX）
const VX = 52
const LD = 48
const LEAF0 = ground(VX, LD)
const leaf = (more: Partial<Actor> = {}): Actor => ({ id: 'leaf', emoji: 'prop:veg-leaves', ...LEAF0, size: sizeFor(LD), float: true, ...more })
const ls = (at: number, emoji: string): Move => ({ at, actor: 'leaf', do: 'swap', emoji: `prop:${emoji}` })
const MD = 21
const mound = (more: Partial<Actor> = {}): Actor => ({ id: 'mound', emoji: 'prop:dirt', ...seat({ x: VX, y: FY + 0.8 }, MD), size: sizeFor(MD), float: true, ...more })
const KD = 36
const crack = (more: Partial<Actor> = {}): Actor => ({ id: 'crack', emoji: 'prop:ground-crack', ...seat({ x: VX, y: FY + 1.5 }, KD), size: sizeFor(KD), float: true, hidden: true, ...more })
const HD = 34
const HOLE = seat({ x: VX, y: FY + 1.5 }, HD)
const hole = (more: Partial<Actor> = {}): Actor => ({ id: 'hole', emoji: 'prop:hole', ...HOLE, size: sizeFor(HD), float: true, ...more })
/** 洞口那條線（洞的深色橢圓中間偏下）：從洞裡冒出來的東西只畫這條線以上 */
const HOLE_Y = r1(HOLE.y + (0.83 - 0.5) * HD)
/** 石頭人比洞還寬：他冒出來時洞口的土被擠翻起來，一圈堆在他前面（蓋住身體在地面那條切口）。t0 開始堆、t1 收平，sink 開始往下沉 */
const dirtRing = (t0: number, t1: number, sink: number): Fx => ({ at: t0, dur: t1 - t0, kind: 'shape', draw: (t) => {
  const up = Math.min(1, (t - t0) / 0.3), down = t < sink ? 1 : Math.max(0, 1 - (t - sink) / (t1 - sink))
  const k = up * (0.35 + 0.65 * down), W = 29 * (0.72 + 0.28 * k), H = 5.2 * k, y = HOLE_Y + 2.2
  // 上緣一團一團鼓起來，兩邊慢慢變低
  const top = Array.from({ length: 41 }, (_, i) => {
    const q = i / 40, edge = Math.sin(Math.PI * q) ** 0.45
    return { x: VX + (q * 2 - 1) * W, y: y - H * edge * (0.72 + 0.28 * Math.abs(Math.sin(q * 25 + 0.6))) }
  })
  const bottom = Array.from({ length: 15 }, (_, i) => ({ x: VX + (1 - (i / 14) * 2) * W, y: y + 1.6 * Math.sin((Math.PI * i) / 14) }))
  const crumbs = [-0.8, -0.52, -0.22, 0.12, 0.44, 0.74].map((q, i) => `M${r1(VX + q * W)} ${r1(y - H * 0.35 + (i % 2) * 0.9)}q.9 -.8 1.8 0`).join('')
  return [
    { d: `${smooth([...top, ...bottom])}Z`, fill: '#B5703A', fill2: '#7E4A22', y0: y - H, y1: y + 1.6, stroke: '#3B1F0C', sw: 0.7 },
    { d: crumbs, stroke: '#5E3516', sw: 0.5, o: 0.8 },
  ]
} })

/**
 * 從洞裡冒出來／沉回去：只畫上面一截（half top），切口一直在洞口 HOLE_Y。
 * 一步一步移動、每一步換一次切的高度（同一張圖換 cut 不會觸發「換姿勢彈一下」）。d 是畫出來的大小
 */
const rise = (id: string, emoji: string, d: number, x: number, y0: number, y1: number, t0: number, t1: number, steps = 8): Move[] => {
  const out: Move[] = []
  const dt = r2((t1 - t0) / steps)
  for (let i = 1; i <= steps; i++) {
    const at = r2(t0 + dt * (i - 1))
    const y = r1(y0 + ((y1 - y0) * i) / steps)
    const yy = y1 < y0 ? y : r1(y0 + ((y1 - y0) * (i - 1)) / steps)
    out.push({ at, actor: id, do: 'swap', emoji, half: 'top', cut: +clamp(0.5 + (HOLE_Y - yy) / d, 0.02, 1).toFixed(3) })
    out.push({ at, actor: id, do: 'moveTo', to: { x, y }, dur: dt, ease: 'linear' })
  }
  return out
}

// —— 三個朋友
const BD = 24
const BS = sizeFor(BD)
const B = (pose: string) => `hero:bunny/${pose}`
const bs = (at: number, pose: string): Move => ({ at, actor: 'bun', do: 'swap', emoji: B(pose) })
const bun = (p: Vec, pose = 'pull', more: Partial<Actor> = {}): Actor => ({ id: 'bun', emoji: B(pose), ...p, size: BS, float: true, ...more })
const LS = 34
const LG = gy(LS)
const lion = (x: number, pose = 'lion-pull', more: Partial<Actor> = {}): Actor => ({ id: 'lion', emoji: `prop:${pose}`, x, y: LG, size: LS, ...more })
const lns = (at: number, pose: string): Move => ({ at, actor: 'lion', do: 'swap', emoji: `prop:${pose}` })
const CD = 20
const CS = sizeFor(CD)
const crab = (p: Vec, pose = 'crab-pinch', more: Partial<Actor> = {}): Actor => ({ id: 'crab', emoji: `prop:${pose}`, ...p, size: CS, float: true, pivot: 'center', ...more })
const cs = (at: number, pose: string): Move => ({ at, actor: 'crab', do: 'swap', emoji: `prop:${pose}` })

// —— W1：他抓著葉子拉（pull 的拳頭在圖的 u 0.12、v 0.5，抓在葉子中間）
const SX = r1(VX + 0.38 * S)
const HOME: Vec = { x: SX, y: G }
/** 他的屁屁（pull 往右後仰，屁股在 u 0.78、v 0.78） */
const BUTT: Vec = { x: r1(SX + 0.27 * S), y: r1(G + 0.2 * S) }
// —— 一串（CH）：兔子的手（pull 的手在 u 0.18、v 0.45）抓他的屁屁；獅子的前腳（lion-pull 的 u 0.04、v 0.58）抓兔子的背（u 0.85、v 0.4）；
//    螃蟹的螯尖（crab-pinch 的 u 0.04、v 0.64）夾獅子的尾巴尖（lion-pull 的 u 0.96、v 0.5），整隻吊在半空
const CH_BUN = ground(r1(BUTT.x + 0.32 * BD), BD)
const CH_LION = r1(CH_BUN.x + 0.35 * BD + 0.46 * LS)
const TAIL: Vec = { x: r1(CH_LION + 0.46 * LS), y: r1(LG) }
/** 螃蟹夾著 p 那一點（螯在左邊）時的中心 */
const pinchAt = (p: Vec): Vec => ({ x: r1(p.x + 0.46 * CD), y: r1(p.y - 0.14 * CD) })
const CH_CRAB = pinchAt(TAIL)
// —— E
const SE = 76
const E_BUN = 95
const E_LION = 113
const E_CRAB = 131

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** 他一個人拉（W1）：葉子＋他＋右邊進來的人 */
const SOLO: Frame = { z: 1.5, c: { x: 80, y: 56 } }
/** 一整串（CH）與 E */
const CHAIN: Frame = { z: 1.32, c: { x: 87, y: 52 } }
const start = (f: Frame) => frame(-0.3, 0, f)

/** 背景的小菜苗（田）：前後兩排，不動 */
const SPROUTS: Actor[] = [
  [14, 72.5], [28, 73], [104, 72.5], [124, 73], [146, 72.5], [8, 76.5], [96, 77], [150, 77],
].map(([x, y], i) => ({ id: `sp${i}`, emoji: '🌱', x, y, size: 6 }))
/** 一大聲：畫面震＋💥＋揚塵 */
const thud = (at: number, p: Vec, amount = 1): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at, kind: 'burst', ...p, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 }, { at, kind: 'puff', x: p.x, y: 77, dur: 0.45 }],
  camera: [{ at, dur: 0.3, do: 'shake', amount }],
})
/** 抖：一下一下抖 */
const shiver = (id: string, t0: number, t1: number, amount = 0.5, gap = 0.3): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.1; at = r2(at + gap)) out.push({ at: r2(at), actor: id, do: 'shake', amount, dur: r2(Math.min(gap - 0.04, t1 - at)) })
  return out
}
/** 一下一下地拉：往後仰（tilt 正的是頭往右＝往後）、葉子跟著往右彎一點 */
const tug = (t0: number, t1: number, ids: string[] = ['sm'], amount = 7, gap = 0.5): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + gap), i++) {
    const d = r2(Math.min(gap - 0.05, t1 - at))
    for (const id of ids) out.push({ at: r2(at), actor: id, do: 'tilt', amount: id === 'leaf' ? amount * 0.8 : amount, dur: d })
    out.push({ at: r2(at), actor: 'leaf', do: 'stretchTo', amount: 0.94, dur: r2(d / 2) }, { at: r2(at + d / 2), actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.94).toFixed(4), dur: r2(d / 2) })
  }
  return out
}
/** W1 的整個舞台（後 → 前）：菜苗、葉子、土堆、他 */
const W1 = (extra: Actor[] = [], hero: Actor = smAt(SX)): Actor[] => [...SPROUTS, leaf(), mound(), hero, ...extra]

// —— 大家一起拉的結尾（ALLEND）：葉子被拉高、拉長，地上裂開，他用牙咬著葉子
const LEAF_UP: Vec = { x: LEAF0.x, y: r1(LEAF0.y - 3) }
const LEAF_STRETCH = 0.86
/** bite 的牙在 u 0.14、v 0.42：咬在葉子中間偏上 */
const BITE_X = SX
const ALLEND = (): Actor[] => [
  ...SPROUTS,
  hole({ hidden: true }),
  crack({ hidden: false }),
  leaf({ ...LEAF_UP }),
  mound(),
  smAt(BITE_X, 'bite', { tint: RED[2] }),
  bun(CH_BUN, 'pull'),
  lion(CH_LION, 'lion-pull'),
  crab(CH_CRAB, 'crab-pinch'),
]
const stretchNow = (amount: number): Move => ({ at: 0, actor: 'leaf', do: 'stretchTo', amount, dur: 0 })

/** E 的整個舞台：洞、他、三個朋友 */
const E_ACTORS = (): Actor[] => [...SPROUTS, hole(), smAt(SE, 'flex'), bun(ground(E_BUN, BD), 'happy'), lion(E_LION, 'lion'), crab(ground(E_CRAB, CD), 'crab')]
/** 結局的最後：大家在 E 站好，一直有小動作到最後一格 */
const endIdle = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.2; at = r2(at + 0.45), i++) {
    out.push({ at: r2(at), actor: 'sm', do: 'tilt', amount: i % 2 ? 9 : -9, dur: 0.4 })
    if (i % 2) out.push({ at: r2(at), actor: 'sm', do: 'hop', amount: 2.5, dur: 0.3 })
    out.push({ at: r2(at + 0.1), actor: 'bun', do: 'hop', amount: 3.5, dur: 0.3 })
    out.push({ at: r2(at + 0.2), actor: 'crab', do: 'hop', amount: 2.5, dur: 0.25 })
    out.push({ at: r2(at + 0.05), actor: 'lion', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.4 })
  }
  return out
}

/**
 * 啵！一串往後倒成一堆（三個結局的開頭共用，倒的樣子一樣、起來的時間各自寫）：
 * 他往後飛、坐在地上（dizzy 在 PILE_SM）；兔子跌坐、獅子縮成一團、螃蟹四腳朝天。
 */
const PILE_SM = 82
const PILE_BUN = ground(98, BD)
const PILE_LION = 116
const PILE_CRAB = ground(133, CD)
const tumble = (t: number, withSm = true): Move[] => [
  ...(withSm ? [
    tint(t, ''),
    ss(t, 'surprised'),
    { at: t, actor: 'sm', do: 'moveTo', to: { x: PILE_SM, y: G }, arc: 6, dur: 0.35, ease: 'out' },
    { at: t, actor: 'sm', do: 'rotateTo', amount: 25, dur: 0.2 },
    { at: r2(t + 0.2), actor: 'sm', do: 'rotateTo', amount: -25, dur: 0.15 },
    ss(r2(t + 0.35), 'dizzy'),
  ] as Move[] : []),
  bs(r2(t + 0.05), 'surprised'),
  { at: r2(t + 0.05), actor: 'bun', do: 'moveTo', to: PILE_BUN, arc: 6, dur: 0.35, ease: 'out' },
  bs(r2(t + 0.4), 'fall'),
  lns(r2(t + 0.1), 'lion-scared'),
  { at: r2(t + 0.1), actor: 'lion', do: 'moveTo', to: { x: PILE_LION, y: LG }, arc: 4, dur: 0.35, ease: 'out' },
  cs(r2(t + 0.1), 'crab'),
  { at: r2(t + 0.1), actor: 'crab', do: 'moveTo', to: PILE_CRAB, arc: 8, dur: 0.45, ease: 'out' },
  { at: r2(t + 0.1), actor: 'crab', do: 'rotateTo', amount: 180, dur: 0.45 },
  ...shiver('crab', r2(t + 0.6), r2(t + 1.4), 0.6, 0.2),
]
/** 倒成一堆以後起來，走到 E 站好 */
const getUp = (t: number): Move[] => [
  bs(t, 'surprised'),
  { at: t, actor: 'bun', do: 'moveTo', to: ground(E_BUN, BD), dur: 0.3 },
  { at: r2(t + 0.1), actor: 'crab', do: 'rotateTo', amount: -180, dur: 0.3 },
  { at: r2(t + 0.1), actor: 'crab', do: 'hop', amount: 4, dur: 0.3 },
  { at: r2(t + 0.4), actor: 'crab', do: 'moveTo', to: ground(E_CRAB, CD), dur: 0.25 },
  lns(r2(t + 0.15), 'lion'),
  { at: r2(t + 0.2), actor: 'lion', do: 'moveTo', to: { x: E_LION, y: LG }, dur: 0.3 },
]

/** 啵！土堆、裂縫不見，洞出現，土塊噴出來 */
const popOpen = (t: number): { moves: Move[]; fx: Fx[]; camera: Cam[] } => ({
  moves: [
    { at: t, actor: 'crack', do: 'vanish', dur: 0.08 },
    { at: t, actor: 'mound', do: 'vanish', dur: 0.08 },
    { at: t, actor: 'hole', do: 'enter', from: HOLE, dur: 0.01 },
  ],
  fx: [
    { at: t, kind: 'burst', x: VX, y: 70, emoji: 'prop:clod', n: 8, scale: 0.9, dur: 0.6 },
    { at: t, kind: 'puff', x: VX, y: 76, dur: 0.5 },
    { at: t, kind: 'burst', x: VX, y: 62, emoji: '💥', n: 1, scale: 1.2, dur: 0.3 },
  ],
  camera: [{ at: t, dur: 0.35, do: 'shake', amount: 1.4 }],
})

const scenes: Scenes = {
  // 田裡有一個好大的菜！——他大搖大擺走進田裡，看到那叢比他還寬的葉子嚇一跳，指著它哈哈笑、秀二頭肌，走過去蹲下抓住（F）
  field: scene({
    duration: 5.2,
    bg: BG,
    actors: [...SPROUTS, leaf(), mound(), smAt(150, 'walk', { hidden: true })],
    moves: [
      { at: 0, actor: 'sm', do: 'enter', from: { x: 150, y: G }, dur: 0.01 },
      { at: 0.02, actor: 'sm', do: 'moveTo', to: { x: 96, y: G }, dur: 0.9, ease: 'out' },
      { at: 0.3, actor: 'leaf', do: 'tilt', amount: -5, dur: 0.6 },
      // 嚇一跳
      ss(1.0, 'surprised'),
      { at: 1.0, actor: 'sm', do: 'hop', amount: 4, dur: 0.3 },
      { at: 1.1, actor: 'leaf', do: 'tilt', amount: 6, dur: 0.5 },
      // 指著它
      ss(1.7, 'point'),
      { at: 1.75, actor: 'sm', do: 'tilt', amount: 6, dur: 0.3 },
      // 哈哈笑：這有什麼
      ss(2.4, 'laugh'),
      { at: 2.45, actor: 'sm', do: 'shake', amount: 0.6, dur: 0.5 },
      // 秀二頭肌
      ss(3.0, 'flex'),
      { at: 3.0, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
      { at: 3.4, actor: 'leaf', do: 'tilt', amount: -6, dur: 0.5 },
      // 走過去、蹲下抓住
      ss(3.7, 'walk'),
      { at: 3.7, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.6 },
      ss(4.35, 'squat'),
      { at: 4.35, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 4.7, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
      { at: 4.95, actor: 'sm', do: 'tilt', amount: 5, dur: 0.3 },
      { at: 4.95, actor: 'leaf', do: 'tilt', amount: 4, dur: 0.3 },
    ],
    fx: [
      { at: 1.0, kind: 'pop', x: 98, y: 36, emoji: '❗', scale: 0.7, dur: 0.6 },
      { at: 1.3, kind: 'burst', x: VX, y: 44, emoji: '✨', n: 5, scale: 0.6, dur: 0.7 },
      { at: 2.5, kind: 'burst', x: 104, y: 38, emoji: '😆', n: 2, scale: 0.5, dur: 0.6 },
      { at: 3.05, kind: 'burst', x: 88, y: 40, emoji: '💪', n: 2, scale: 0.6, dur: 0.6 },
      { at: 4.4, kind: 'puff', x: SX, y: 77, dur: 0.4 },
    ],
    camera: [start({ z: 1.35, c: { x: 84, y: 54 } }), frame(3.6, 0.6, SOLO)],
    cues: [
      { at: 1.0, sfx: 'blip' },
      { at: 1.2, say: '田裡有一個好大的菜！' },
      { at: 2.4, sfx: 'bubble' },
      { at: 3.0, sfx: 'blip' },
      { at: 4.35, sfx: 'tap' },
    ],
  }),

  // 大力士拉，拉，拉！拉不起來！——拉（往後仰、葉子被拉長）→ 彈回去 → 再拉（臉漲紅）→ 改成雙手舉過頭往上拔 → 手一滑，往後飛出去坐在地上；
  // 爬起來氣得跺腳，走回去抓住葉子（W1）
  pull: (() => {
    /** strain 的雙手在 u 0.5、v 0.205：抓在葉子頂上 */
    const LIFT: Vec = { x: r1(VX + 6), y: G }
    const SIT: Vec = { x: 104, y: G }
    const fall = thud(3.05, { x: 104, y: 72 }, 1.0)
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [...SPROUTS, leaf(), mound(), smAt(SX, 'squat')],
      moves: [
        // 拉！
        ss(0.3, 'pull'),
        { at: 0.3, actor: 'sm', do: 'rotateTo', amount: 10, dur: 0.35, ease: 'out' },
        { at: 0.3, actor: 'leaf', do: 'stretchTo', amount: 0.82, dur: 0.35, ease: 'out' },
        { at: 0.3, actor: 'leaf', do: 'rotateTo', amount: 8, dur: 0.35, ease: 'out' },
        // 彈回去，往前撲
        { at: 0.85, actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.82).toFixed(4), dur: 0.35, ease: 'elastic' },
        { at: 0.85, actor: 'leaf', do: 'rotateTo', amount: -8, dur: 0.35, ease: 'elastic' },
        { at: 0.85, actor: 'sm', do: 'rotateTo', amount: -16, dur: 0.15, ease: 'in' },
        ss(0.85, 'surprised'),
        { at: 1.05, actor: 'sm', do: 'rotateTo', amount: 6, dur: 0.2 },
        // 再拉！臉漲紅，仰得更後面
        ss(1.35, 'pull'),
        tint(1.35, RED[0]),
        { at: 1.35, actor: 'sm', do: 'rotateTo', amount: 18, dur: 0.35, ease: 'out' },
        { at: 1.35, actor: 'sm', do: 'moveTo', to: { x: r1(SX + 3), y: G }, dur: 0.35 },
        { at: 1.35, actor: 'leaf', do: 'stretchTo', amount: 0.75, dur: 0.35, ease: 'out' },
        { at: 1.35, actor: 'leaf', do: 'rotateTo', amount: 14, dur: 0.35, ease: 'out' },
        tint(1.65, RED[1]),
        ...shiver('sm', 1.7, 2.05, 0.7, 0.17),
        { at: 2.05, actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.75).toFixed(4), dur: 0.3, ease: 'elastic' },
        { at: 2.05, actor: 'leaf', do: 'rotateTo', amount: -14, dur: 0.3, ease: 'elastic' },
        { at: 2.05, actor: 'sm', do: 'rotateTo', amount: -18, dur: 0.15 },
        // 改成雙手舉過頭，往上拔
        ss(2.15, 'strain'),
        tint(2.15, RED[2]),
        { at: 2.15, actor: 'sm', do: 'moveTo', to: LIFT, dur: 0.15 },
        { at: 2.3, actor: 'leaf', do: 'moveTo', to: { x: LEAF0.x, y: r1(LEAF0.y - 3) }, dur: 0.3 },
        { at: 2.3, actor: 'leaf', do: 'stretchTo', amount: 0.85, dur: 0.3 },
        ...shiver('sm', 2.3, 2.85, 0.9, 0.14),
        { at: 2.3, actor: 'sm', do: 'hop', amount: -1.5, dur: 0.5 },
        // 手一滑：往後飛出去，坐在地上
        tint(2.85, ''),
        ss(2.85, 'surprised'),
        { at: 2.85, actor: 'leaf', do: 'moveTo', to: LEAF0, dur: 0.35, ease: 'elastic' },
        { at: 2.85, actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.85).toFixed(4), dur: 0.35, ease: 'elastic' },
        { at: 2.85, actor: 'sm', do: 'moveTo', to: SIT, arc: 10, dur: 0.2, ease: 'out' },
        { at: 2.85, actor: 'sm', do: 'spin', times: -1, dur: 0.2, pivot: 'center' },
        ss(3.05, 'dizzy'),
        { at: 3.3, actor: 'leaf', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 3.3, actor: 'sm', do: 'tilt', amount: 10, dur: 0.3 },
        { at: 3.6, actor: 'sm', do: 'tilt', amount: -10, dur: 0.3 },
        // 爬起來，氣得跺腳
        ss(4.0, 'angry'),
        { at: 4.0, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        { at: 4.3, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        // 走回去抓住（W1）
        ss(4.65, 'walk'),
        { at: 4.65, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.55 },
        ss(5.25, 'pull'),
        { at: 5.25, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.2 },
        ...tug(5.5, 6.6),
      ],
      fx: [
        { at: 0.35, kind: 'burst', x: r1(VX + 2), y: 46, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 1.4, kind: 'sweat', x: r1(SX + 9), y: 42, scale: 0.7, dur: 0.6 },
        { at: 2.2, kind: 'burst', x: r1(LIFT.x), y: 34, emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.85, kind: 'burst', x: r1(VX + 6), y: 46, emoji: '🍃', n: 4, scale: 0.5, dur: 0.5 },
        ...fall.fx,
        { at: 3.15, kind: 'dizzy', x: SIT.x, y: 46, dur: 0.85 },
        { at: 4.0, kind: 'burst', x: 112, y: 42, emoji: '💢', n: 1, scale: 0.6, dur: 0.6 },
        { at: 4.05, kind: 'puff', x: 104, y: 77, dur: 0.4 },
        { at: 4.35, kind: 'puff', x: 104, y: 77, dur: 0.4 },
      ],
      camera: [start(SOLO), ...fall.camera, frame(2.9, 0.4, { z: 1.4, c: { x: 86, y: 56 } }), frame(4.7, 0.5, SOLO)],
      cues: [
        { at: 0.3, sfx: 'whoosh' },
        { at: 0.4, say: '大力士拉，拉，拉！拉不起來！' },
        { at: 0.85, sfx: 'boing' },
        { at: 1.35, sfx: 'whoosh' },
        { at: 2.05, sfx: 'boing' },
        { at: 2.85, sfx: 'slide' },
        { at: 3.05, sfx: 'bonk' },
        { at: 4.0, sfx: 'tap' },
        { at: 4.3, sfx: 'tap' },
      ],
    })
  })(),

  // 是蟹！蟹拉他的屁屁！——螃蟹橫著走進來，找不到地方抓——一鉗夾住他的屁屁！他痛得跳到半天高，螃蟹還掛在屁屁上晃；
  // 落地再跳一下，螃蟹被甩下來四腳朝天，翻回來橫著溜走（回到 W1）
  'help:蟹': (() => {
    const C0 = ground(108, CD)
    /** 螯尖（crab-pinch 的 u 0.05、v 0.6）夾在屁屁上 */
    const PINCH = pinchAt(BUTT)
    const UP: Vec = { x: r1(SX + 4), y: r1(G - 24) }
    /** eek 抱著自己縮起來，屁屁在 u 0.62、v 0.88：螃蟹掛在那裡（相對於他的位置） */
    const hang = (p: Vec): Vec => pinchAt({ x: r1(p.x + 0.06 * S), y: r1(p.y + 0.19 * S) })
    const LAND: Vec = { x: r1(SX + 8), y: G }
    const UP2: Vec = { x: r1(SX + 14), y: r1(G - 12) }
    const LAND2: Vec = { x: r1(SX + 4), y: G }
    const FLIP = ground(112, CD)
    return scene({
      duration: 6.6,
      bg: BG,
      actors: W1([crab({ ...ground(170, CD) }, 'crab-walk', { hidden: true })]),
      moves: [
        { at: 0.04, actor: 'crab', do: 'enter', from: ground(170, CD), dur: 0.01 },
        ...tug(0, 1.4),
        // 螃蟹橫著走進來
        { at: 0.05, actor: 'crab', do: 'moveTo', to: C0, dur: 0.7, ease: 'out' },
        ...[0.05, 0.2, 0.35, 0.5].map((at): Move => ({ at, actor: 'crab', do: 'hop', amount: 1.5, dur: 0.14 })),
        cs(0.8, 'crab'),
        { at: 0.8, actor: 'crab', do: 'hop', amount: 3, dur: 0.25 },
        { at: 0.95, actor: 'crab', do: 'tilt', amount: 12, dur: 0.25 },
        // 夾！
        cs(1.25, 'crab-pinch'),
        { at: 1.25, actor: 'crab', do: 'moveTo', to: PINCH, dur: 0.12, ease: 'in' },
        ss(1.4, 'surprised'),
        { at: 1.4, actor: 'sm', do: 'shake', amount: 0.8, dur: 0.2 },
        // 他痛得跳到半天高，螃蟹掛在屁屁上
        ss(1.6, 'eek'),
        { at: 1.6, actor: 'sm', do: 'moveTo', to: UP, dur: 0.35, ease: 'out' },
        { at: 1.6, actor: 'crab', do: 'moveTo', to: hang(UP), dur: 0.35, ease: 'out' },
        { at: 1.6, actor: 'leaf', do: 'tilt', amount: -10, dur: 0.6 },
        ...shiver('sm', 1.95, 2.35, 0.8, 0.13),
        { at: 1.95, actor: 'crab', do: 'tilt', amount: 25, dur: 0.2 },
        { at: 2.15, actor: 'crab', do: 'tilt', amount: -25, dur: 0.2 },
        // 落地，再跳一下
        { at: 2.35, actor: 'sm', do: 'moveTo', to: LAND, dur: 0.25, ease: 'in' },
        { at: 2.35, actor: 'crab', do: 'moveTo', to: hang(LAND), dur: 0.25, ease: 'in' },
        ss(2.6, 'cry'),
        { at: 2.85, actor: 'sm', do: 'moveTo', to: UP2, arc: 4, dur: 0.25, ease: 'out' },
        { at: 2.85, actor: 'crab', do: 'moveTo', to: hang(UP2), arc: 4, dur: 0.25, ease: 'out' },
        ss(2.85, 'eek'),
        { at: 3.1, actor: 'sm', do: 'moveTo', to: LAND2, dur: 0.25, ease: 'in' },
        // 螃蟹被甩下來，四腳朝天
        cs(3.1, 'crab'),
        { at: 3.1, actor: 'crab', do: 'moveTo', to: FLIP, arc: 12, dur: 0.45, ease: 'out' },
        { at: 3.1, actor: 'crab', do: 'rotateTo', amount: 180, dur: 0.45 },
        ...shiver('crab', 3.6, 4.3, 0.7, 0.15),
        ss(3.35, 'cry'),
        { at: 3.4, actor: 'sm', do: 'shake', amount: 0.6, dur: 0.5 },
        ss(3.95, 'angry'),
        { at: 3.95, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 翻回來，橫著溜走
        { at: 4.35, actor: 'crab', do: 'rotateTo', amount: -180, dur: 0.25 },
        { at: 4.35, actor: 'crab', do: 'hop', amount: 4, dur: 0.25 },
        cs(4.6, 'crab-walk'),
        { at: 4.65, actor: 'crab', do: 'moveTo', to: ground(175, CD), dur: 0.6, ease: 'in' },
        ...[4.65, 4.8, 4.95, 5.1].map((at): Move => ({ at, actor: 'crab', do: 'hop', amount: 1.5, dur: 0.14 })),
        // 抓回葉子（W1）
        ss(4.6, 'walk'),
        { at: 4.6, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.3 },
        ss(5.0, 'pull'),
        { at: 5.0, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.2 },
        ...tug(5.25, 6.6),
      ],
      fx: [
        { at: 0.95, kind: 'pop', x: r1(C0.x + 2), y: r1(C0.y - 12), emoji: '❓', scale: 0.6, dur: 0.35 },
        { at: 1.38, kind: 'burst', ...BUTT, emoji: '💥', n: 1, scale: 0.8, dur: 0.35 },
        { at: 1.65, kind: 'burst', x: r1(UP.x), y: r1(UP.y - 16), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.7, kind: 'pop', x: r1(UP.x - 12), y: r1(UP.y - 14), emoji: '😱', scale: 0.6, dur: 0.6 },
        { at: 2.6, kind: 'burst', x: LAND.x, y: 44, emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        { at: 3.55, kind: 'puff', x: FLIP.x, y: 77, dur: 0.4 },
        { at: 3.6, kind: 'dizzy', x: FLIP.x, y: 62, scale: 0.6, dur: 0.7 },
        { at: 4.0, kind: 'burst', x: r1(SX + 12), y: 40, emoji: '💢', n: 1, scale: 0.6, dur: 0.5 },
        { at: 4.65, kind: 'puff', x: 120, y: 77, dur: 0.4 },
      ],
      camera: [start(SOLO), frame(0.2, 0.5, { z: 1.45, c: { x: 88, y: 55 } }), frame(1.55, 0.35, { z: 1.3, c: { x: 84, y: 50 } }), frame(3.2, 0.5, { z: 1.45, c: { x: 88, y: 55 } }), frame(5.0, 0.5, SOLO),
        { at: 1.5, dur: 0.3, do: 'shake', amount: 0.8 }],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 0.4, sfx: 'tap' },
        { at: 1.1, sfx: 'blip' },
        { at: 1.38, sfx: 'crack' },
        { at: 1.55, say: '是蟹！蟹拉他的屁屁！' },
        { at: 1.6, sfx: 'slide' },
        { at: 2.6, sfx: 'plop' },
        { at: 3.1, sfx: 'boing' },
        { at: 3.55, sfx: 'plop' },
        { at: 4.65, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是兔！兔子不拉，吃葉子！——兔子女孩跳進來抓住他的屁屁幫忙拉，一聞到葉子就流口水，跳到他頭上，一口吃掉一大塊；
  // 葉子啵一聲又長回來，她再吃、又長回來；她吃到肚子圓滾滾，從他頭上滾下來、一路滾出畫面（回到 W1）
  'help:兔': (() => {
    /** 站在他頭上（pull 的頭頂在 u 0.62、v 0.22；gape 的頭頂在 v 0.15） */
    const ONHEAD = seat({ x: r1(SX + 0.175 * S), y: r1(G - 0.27 * S) }, BD)
    const ONGAPE = seat({ x: r1(SX + 0.027 * S), y: r1(G - 0.33 * S) }, BD)
    return scene({
      duration: 7.0,
      bg: BG,
      actors: W1([bun(ground(170, BD), 'leap', { hidden: true })]),
      moves: [
        { at: 0.04, actor: 'bun', do: 'enter', from: ground(170, BD), dur: 0.01 },
        ...tug(0, 0.8),
        // 跳進來，抓住他的屁屁
        { at: 0.05, actor: 'bun', do: 'moveTo', to: CH_BUN, arc: 16, dur: 0.55, ease: 'out' },
        bs(0.6, 'pull'),
        ...tug(0.75, 1.75, ['sm', 'bun'], 6, 0.45),
        // 聞到葉子……流口水
        bs(1.75, 'drool'),
        { at: 1.75, actor: 'bun', do: 'hop', amount: 2, dur: 0.2 },
        // 跳到他頭上
        bs(2.1, 'leap'),
        { at: 2.1, actor: 'bun', do: 'moveTo', to: ONHEAD, arc: 10, dur: 0.35, ease: 'out' },
        { at: 2.45, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.2 },
        // 吃！
        bs(2.6, 'eat'),
        ls(2.65, 'veg-leaves-bite'),
        { at: 2.65, actor: 'bun', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 2.9, actor: 'bun', do: 'squash', amount: 0.15, dur: 0.2 },
        // 他抬頭一看
        ss(3.15, 'gape'),
        { at: 3.55, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 4.05, actor: 'sm', do: 'tilt', amount: 6, dur: 0.3 },
        { at: 4.4, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 3.15, actor: 'bun', do: 'moveTo', to: ONGAPE, dur: 0.15 },
        // 葉子啵一聲長回來
        ls(3.5, 'veg-leaves'),
        { at: 3.5, actor: 'leaf', do: 'squash', amount: -0.25, dur: 0.35 },
        bs(3.6, 'drool'),
        { at: 3.6, actor: 'bun', do: 'hop', amount: 3, dur: 0.25 },
        // 再吃、又長回來
        bs(3.95, 'eat'),
        ls(4.0, 'veg-leaves-bite'),
        { at: 4.0, actor: 'bun', do: 'squash', amount: 0.15, dur: 0.2 },
        ls(4.4, 'veg-leaves'),
        { at: 4.4, actor: 'leaf', do: 'squash', amount: -0.25, dur: 0.35 },
        // 吃到肚子圓滾滾：太重了，滾下來
        bs(4.6, 'full'),
        { at: 4.6, actor: 'bun', do: 'stretchTo', amount: 1.25, dur: 0.25, ease: 'back' },
        ss(4.65, 'squeeze'),
        { at: 4.65, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.3 },
        { at: 4.95, actor: 'bun', do: 'moveTo', to: ground(100, BD), arc: 6, dur: 0.35, ease: 'in' },
        { at: 4.95, actor: 'bun', do: 'spin', times: 1, dur: 0.35, pivot: 'center' },
        { at: 5.3, actor: 'bun', do: 'moveTo', to: ground(178, BD), dur: 0.8, ease: 'in' },
        { at: 5.3, actor: 'bun', do: 'rotateTo', amount: 720, dur: 0.8, ease: 'in', pivot: 'center' },
        // 拍額頭，抓回葉子（W1）
        ss(5.2, 'facepalm'),
        { at: 5.25, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.4 },
        ss(5.85, 'pull'),
        { at: 5.85, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.2 },
        ...tug(6.1, 7.0),
      ],
      fx: [
        { at: 0.6, kind: 'puff', x: CH_BUN.x, y: 77, dur: 0.35 },
        { at: 1.8, kind: 'burst', x: r1(CH_BUN.x), y: 52, emoji: '✨', n: 4, scale: 0.5, dur: 0.5 },
        { at: 2.65, kind: 'burst', x: r1(VX + 12), y: 46, emoji: '🍃', n: 5, scale: 0.6, dur: 0.55 },
        { at: 3.15, kind: 'pop', x: r1(SX - 12), y: 40, emoji: '❗', scale: 0.6, dur: 0.5 },
        { at: 3.5, kind: 'burst', x: r1(VX + 10), y: 44, emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 4.0, kind: 'burst', x: r1(VX + 12), y: 46, emoji: '🍃', n: 5, scale: 0.6, dur: 0.55 },
        { at: 4.4, kind: 'burst', x: r1(VX + 10), y: 44, emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 4.7, kind: 'burst', x: r1(ONGAPE.x + 6), y: r1(ONGAPE.y - 10), emoji: '😋', n: 1, scale: 0.6, dur: 0.6 },
        { at: 5.3, kind: 'puff', x: 100, y: 77, dur: 0.4 },
        { at: 5.25, kind: 'sweat', x: r1(SX + 6), y: 40, scale: 0.7, dur: 0.6 },
      ],
      camera: [start(SOLO), frame(0.2, 0.5, { z: 1.45, c: { x: 86, y: 54 } }), frame(2.0, 0.4, { z: 1.42, c: { x: 78, y: 47 } }), frame(4.9, 0.5, { z: 1.45, c: { x: 88, y: 55 } }), frame(5.8, 0.5, SOLO)],
      cues: [
        { at: 0.05, sfx: 'whoosh' },
        { at: 0.6, sfx: 'plop' },
        { at: 1.35, say: '是兔！兔子不拉，吃葉子！' },
        { at: 2.1, sfx: 'boing' },
        { at: 2.65, sfx: 'gulp' },
        { at: 3.5, sfx: 'boing' },
        { at: 4.0, sfx: 'gulp' },
        { at: 4.4, sfx: 'boing' },
        { at: 4.65, sfx: 'deflate' },
        { at: 5.3, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是獅！獅子大叫，菜不見了！——獅子走進來幫忙拉，拉兩下深吸一口氣，大吼一聲加油——葉子嚇得全部垂下來發抖，咻一聲鑽回土裡！
  // 他拉了個空，往後倒壓在獅子身上；葉子偷偷冒出一點點、左看右看，啵一聲整叢長回來；獅子不好意思地走掉（回到 W1）
  'help:獅': (() => {
    const LX = r1(BUTT.x + 0.45 * LS - 2)
    const DOWN: Vec = { x: LEAF0.x, y: r1(LEAF0.y + LD * 0.8) }
    const PEEK: Vec = { x: LEAF0.x, y: r1(LEAF0.y + LD * 0.48) }
    const ONLION: Vec = { x: r1(LX - 11), y: G }
    const fall = thud(3.25, { x: LX, y: 66 }, 1.1)
    /** 一開始葉子是整張（cut 1 就是整張），沉下去時改成只畫上面一截 */
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [...SPROUTS, leaf({ half: 'top', cut: 1 }), mound(), lion(175, 'lion', { hidden: true }), smAt(SX)],
      moves: [
        { at: 0.04, actor: 'lion', do: 'enter', from: { x: 175, y: LG }, dur: 0.01 },
        ...tug(0, 1.0),
        // 獅子走進來，幫忙拉
        { at: 0.05, actor: 'lion', do: 'moveTo', to: { x: LX, y: LG }, dur: 0.75, ease: 'out' },
        lns(0.85, 'lion-pull'),
        ...tug(0.9, 1.8, ['sm', 'lion'], 6, 0.45),
        // 深吸一口氣……吼！
        lns(1.8, 'lion'),
        { at: 1.8, actor: 'lion', do: 'squash', amount: -0.15, dur: 0.3 },
        lns(2.1, 'lion-roar'),
        { at: 2.1, actor: 'lion', do: 'shake', amount: 0.6, dur: 0.6 },
        ss(2.15, 'surprised'),
        { at: 2.15, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
        // 葉子嚇壞了，垂下來發抖
        ls(2.25, 'veg-leaves-droop'),
        ...shiver('leaf', 2.3, 2.75, 0.8, 0.12),
        // 咻一聲鑽回土裡
        ...rise('leaf', 'prop:veg-leaves-droop', LD, LEAF0.x, LEAF0.y, DOWN.y, 2.8, 3.05, 5),
        // 他拉了個空，往後倒、壓在獅子身上
        ss(3.0, 'pull'),
        { at: 3.0, actor: 'sm', do: 'moveTo', to: ONLION, dur: 0.25, ease: 'in' },
        { at: 3.0, actor: 'sm', do: 'rotateTo', amount: 30, dur: 0.25, ease: 'in' },
        lns(3.25, 'lion-scared'),
        { at: 3.25, actor: 'lion', do: 'squash', amount: 0.3, dur: 0.3 },
        ss(3.4, 'dizzy'),
        { at: 3.4, actor: 'sm', do: 'rotateTo', amount: -30, dur: 0.2 },
        { at: 3.8, actor: 'sm', do: 'tilt', amount: 9, dur: 0.3 },
        { at: 4.1, actor: 'sm', do: 'tilt', amount: -9, dur: 0.3 },
        { at: 3.9, actor: 'lion', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 4.4, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
        // 葉子偷偷冒出一點點，左看右看
        ...rise('leaf', 'prop:veg-leaves', LD, LEAF0.x, DOWN.y, PEEK.y, 3.9, 4.2, 4),
        { at: 4.25, actor: 'leaf', do: 'tilt', amount: -10, dur: 0.3 },
        { at: 4.55, actor: 'leaf', do: 'tilt', amount: 10, dur: 0.3 },
        // 啵！整叢長回來
        ...rise('leaf', 'prop:veg-leaves', LD, LEAF0.x, PEEK.y, LEAF0.y, 4.9, 5.1, 4),
        { at: 5.15, actor: 'leaf', do: 'swap', emoji: 'prop:veg-leaves', half: 'top', cut: 1 },
        { at: 5.12, actor: 'leaf', do: 'squash', amount: -0.2, dur: 0.3 },
        // 獅子不好意思地走掉
        lns(4.5, 'lion'),
        { at: 4.6, actor: 'lion', do: 'flip' },
        { at: 4.65, actor: 'lion', do: 'moveTo', to: { x: 178, y: LG }, dur: 0.9, ease: 'in' },
        // 他爬起來，抓回葉子（W1）
        ss(4.6, 'angry'),
        { at: 4.6, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        ss(5.25, 'walk'),
        { at: 5.25, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.45 },
        ss(5.75, 'pull'),
        { at: 5.75, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.2 },
        ...tug(6.0, 6.9),
      ],
      fx: [
        { at: 1.85, kind: 'burst', x: r1(LX - 14), y: 56, emoji: '💨', n: 2, scale: 0.5, dur: 0.3 },
        { at: 2.15, kind: 'burst', x: r1(LX - 18), y: 54, emoji: 'prop:shout-wave', n: 1, scale: 1.0, dur: 0.6 },
        { at: 2.3, kind: 'burst', x: VX, y: 50, emoji: '💦', n: 5, scale: 0.6, dur: 0.5 },
        { at: 2.85, kind: 'burst', x: VX, y: 74, emoji: '🟤', n: 5, scale: 0.5, dur: 0.4 },
        ...fall.fx,
        { at: 3.45, kind: 'dizzy', x: ONLION.x, y: 44, dur: 0.9 },
        { at: 3.5, kind: 'sweat', x: r1(LX + 8), y: 54, scale: 0.6, dur: 0.7 },
        { at: 4.25, kind: 'pop', x: r1(VX), y: 54, emoji: '❓', scale: 0.5, dur: 0.5 },
        { at: 5.1, kind: 'burst', x: VX, y: 48, emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 4.7, kind: 'burst', x: r1(LX + 4), y: 50, emoji: '😳', n: 1, scale: 0.5, dur: 0.6 },
      ],
      camera: [start(SOLO), frame(0.2, 0.5, { z: 1.4, c: { x: 86, y: 55 } }), frame(2.2, 0.5, { z: 1.4, c: { x: 82, y: 55 } }), { at: 2.1, dur: 0.5, do: 'shake', amount: 1.0 }, ...fall.camera, frame(5.4, 0.5, SOLO)],
      cues: [
        { at: 0.3, sfx: 'tap' },
        { at: 1.4, say: '是獅！獅子大叫，菜不見了！' },
        { at: 2.1, sfx: 'rumble' },
        { at: 2.8, sfx: 'slide' },
        { at: 3.25, sfx: 'bonk' },
        { at: 4.25, sfx: 'blip' },
        { at: 4.9, sfx: 'boing' },
        { at: 5.25, sfx: 'tap' },
      ],
    })
  })(),

  // 大家一起拉！拉，拉，拉！——兔子、獅子、螃蟹跑回來排成一串（兔子抓他的屁屁、獅子抓兔子、螃蟹夾著獅子的尾巴吊在半空）；
  // 一步一步：一起往後仰、葉子被拉高一點 → 彈回去大家往前撲 → 一起歪向右邊 → 再歪向左邊 → 蹲低、用力一拉，地上裂開了 →
  // 他乾脆用牙咬住葉子 → 一串被拖得往前滑、兔子腳一滑、獅子吼一聲再拉 → 地一直在抖（ALLEND）
  all: (() => {
    const CREW = ['sm', 'bun', 'lion', 'crab'] as const
    const P: Record<(typeof CREW)[number], Vec> = { sm: HOME, bun: CH_BUN, lion: { x: CH_LION, y: LG }, crab: CH_CRAB }
    /** 一串一起往右（正）或往左挪 dx（從一串原本的位置算） */
    const shift = (at: number, dx: number, dur: number, ease: Move['ease'] = 'inOut'): Move[] =>
      CREW.map((id, i): Move => ({ at: r2(at + i * 0.03), actor: id, do: 'moveTo', to: { x: r1(P[id].x + dx), y: P[id].y }, dur, ease }))
    /** 一起往後仰（正）或往前撲（負）：rotateTo 會累加 */
    const lean = (at: number, amount: number, dur: number, ease: Move['ease'] = 'out'): Move[] =>
      (['sm', 'bun', 'lion'] as const).map((id, i): Move => ({ at: r2(at + i * 0.04), actor: id, do: 'rotateTo', amount, dur, ease }))
    const poses = (at: number, sm: string, bun: string, lion: string): Move[] => [ss(at, sm), bs(r2(at + 0.04), bun), lns(r2(at + 0.08), lion)]
    const clods = (at: number, n = 4, scale = 0.6): Fx => ({ at, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n, scale, dur: 0.5 })
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        ...SPROUTS, crack(), leaf(), mound(), smAt(SX),
        bun(ground(178, BD), 'leap', { hidden: true }), lion(182, 'lion', { hidden: true }), crab(ground(176, CD), 'crab-walk', { hidden: true }),
      ],
      moves: [
        { at: 0.04, actor: 'bun', do: 'enter', from: ground(178, BD), dur: 0.01 },
        { at: 0.1, actor: 'lion', do: 'enter', from: { x: 182, y: LG }, dur: 0.01 },
        { at: 0.2, actor: 'crab', do: 'enter', from: ground(176, CD), dur: 0.01 },
        ...tug(0, 1.15),
        // 大家跑回來排好
        { at: 0.05, actor: 'bun', do: 'moveTo', to: CH_BUN, arc: 16, dur: 0.5, ease: 'out' },
        bs(0.55, 'pull'),
        { at: 0.12, actor: 'lion', do: 'moveTo', to: { x: CH_LION, y: LG }, dur: 0.75, ease: 'out' },
        lns(0.88, 'lion-pull'),
        { at: 0.25, actor: 'crab', do: 'moveTo', to: ground(150, CD), dur: 0.55, ease: 'out' },
        ...[0.25, 0.4, 0.55].map((at): Move => ({ at, actor: 'crab', do: 'hop', amount: 1.5, dur: 0.14 })),
        cs(0.95, 'crab-pinch'),
        { at: 0.95, actor: 'crab', do: 'moveTo', to: CH_CRAB, arc: 4, dur: 0.22, ease: 'out' },
        // 一：一起往後仰，葉子被拉高一點
        ...lean(1.25, 10, 0.3),
        ...shift(1.25, 3, 0.3),
        tint(1.25, RED[0]),
        { at: 1.25, actor: 'leaf', do: 'stretchTo', amount: 0.85, dur: 0.3, ease: 'out' },
        { at: 1.25, actor: 'leaf', do: 'moveTo', to: { x: LEAF0.x, y: r1(LEAF0.y - 2.5) }, dur: 0.3, ease: 'out' },
        // 彈回去，大家往前撲
        { at: 1.8, actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.85).toFixed(4), dur: 0.35, ease: 'elastic' },
        { at: 1.8, actor: 'leaf', do: 'moveTo', to: LEAF0, dur: 0.3, ease: 'elastic' },
        ...lean(1.8, -22, 0.15, 'in'),
        ...shift(1.8, -4, 0.15, 'in'),
        ...poses(1.8, 'surprised', 'surprised', 'lion'),
        { at: 1.85, actor: 'crab', do: 'tilt', amount: -25, dur: 0.3 },
        // 站穩、抓好
        ...lean(2.15, 12, 0.2),
        ...shift(2.15, 0, 0.2),
        ...poses(2.15, 'pull', 'pull', 'lion-pull'),
        // 二：一起歪向右邊（葉子也被拉彎）
        ...lean(2.45, 14, 0.3),
        ...shift(2.45, 4, 0.3),
        { at: 2.45, actor: 'leaf', do: 'rotateTo', amount: 16, dur: 0.3 },
        { at: 2.45, actor: 'leaf', do: 'stretchTo', amount: 0.88, dur: 0.3 },
        { at: 2.5, actor: 'crab', do: 'tilt', amount: 25, dur: 0.35 },
        // 三：再歪向左邊
        ...lean(2.95, -28, 0.35),
        ...shift(2.95, -4, 0.35),
        { at: 2.95, actor: 'leaf', do: 'rotateTo', amount: -32, dur: 0.35 },
        { at: 3.0, actor: 'crab', do: 'tilt', amount: -25, dur: 0.35 },
        tint(2.95, RED[1]),
        // 站直
        ...lean(3.45, 14, 0.2),
        ...shift(3.45, 0, 0.2),
        { at: 3.45, actor: 'leaf', do: 'rotateTo', amount: 16, dur: 0.2 },
        { at: 3.45, actor: 'leaf', do: 'stretchTo', amount: +(1 / 0.88).toFixed(4), dur: 0.2 },
        // 四：蹲低……用力一拉！地上裂開了
        ss(3.7, 'squat'),
        ...CREW.map((id, i): Move => ({ at: r2(3.7 + i * 0.03), actor: id, do: 'squash', amount: 0.22, dur: 0.3 })),
        ss(4.0, 'pull'),
        ...lean(4.0, 10, 0.25),
        { at: 4.0, actor: 'crack', do: 'pop', dur: 0.2 },
        { at: 4.0, actor: 'leaf', do: 'moveTo', to: LEAF_UP, dur: 0.3, ease: 'out' },
        { at: 4.0, actor: 'leaf', do: 'stretchTo', amount: LEAF_STRETCH, dur: 0.3, ease: 'out' },
        // 五：他乾脆用牙咬住葉子；獅子吼一聲
        ss(4.6, 'bite'),
        tint(4.6, RED[2]),
        ...lean(4.6, -10, 0.2),
        lns(4.65, 'lion-roar'),
        lns(5.1, 'lion-pull'),
        ...shiver('sm', 4.8, 5.6, 0.6, 0.2),
        ...shiver('bun', 4.85, 5.6, 0.5, 0.2),
        // 六：一串被拖得往前滑一步，兔子腳一滑
        ...shift(5.6, -4, 0.18, 'in'),
        bs(5.6, 'surprised'),
        { at: 5.6, actor: 'bun', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.65, actor: 'leaf', do: 'hop', amount: 2.5, dur: 0.3 },
        ss(5.6, 'pull'),
        // 七：再拉回來，咬住，地一直在抖
        ...shift(6.05, 0, 0.25, 'out'),
        bs(6.05, 'pull'),
        ss(6.3, 'bite'),
        ...shiver('sm', 6.35, 7.2, 0.6, 0.18),
        ...shiver('bun', 6.3, 7.2, 0.5, 0.2),
        ...shiver('lion', 6.1, 7.2, 0.5, 0.22),
        ...[6.1, 6.5, 6.9].map((at, i): Move => ({ at, actor: 'crab', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.3 })),
        { at: 6.75, actor: 'bun', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.6, actor: 'lion', do: 'squash', amount: 0.12, dur: 0.3 },
        ...[4.4, 4.9, 5.3, 6.2, 6.6, 6.95].map((at, i): Move => ({ at, actor: 'leaf', do: 'hop', amount: i === 4 ? 2.5 : 1.2, dur: 0.18 })),
        ...[4.3, 4.9, 5.5, 6.4, 6.9].map((at): Move => ({ at, actor: 'crack', do: 'shake', amount: 0.6, dur: 0.25 })),
      ],
      fx: [
        { at: 0.55, kind: 'puff', x: CH_BUN.x, y: 77, dur: 0.35 },
        { at: 1.3, kind: 'burst', x: r1(VX + 4), y: 40, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 1.85, kind: 'burst', x: r1(SX - 6), y: 40, emoji: '❗', n: 1, scale: 0.6, dur: 0.4 },
        { at: 2.5, kind: 'sweat', x: r1(SX + 10), y: 40, scale: 0.7, dur: 0.6 },
        { at: 3.0, kind: 'burst', x: r1(CH_LION), y: 46, emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        clods(4.0, 7, 0.8),
        { at: 4.0, kind: 'puff', x: VX, y: 77, dur: 0.5 },
        { at: 4.65, kind: 'burst', x: r1(CH_LION - 16), y: 54, emoji: 'prop:shout-wave', n: 1, scale: 0.8, dur: 0.45 },
        clods(4.9, 3),
        clods(5.6, 4),
        { at: 5.65, kind: 'burst', x: CH_BUN.x, y: 52, emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        clods(6.3, 3),
        { at: 6.5, kind: 'sweat', x: r1(SX + 10), y: 40, scale: 0.7, dur: 0.6 },
        clods(6.9, 3),
      ],
      camera: [start(SOLO), frame(0.15, 0.7, CHAIN), { at: 4.0, dur: 0.4, do: 'shake', amount: 1.0 }, { at: 5.6, dur: 0.3, do: 'shake', amount: 0.6 }, { at: 6.6, dur: 0.6, do: 'shake', amount: 0.4 }],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 0.6, sfx: 'plop' },
        { at: 0.95, sfx: 'tap' },
        { at: 1.05, say: '大家一起拉！拉，拉，拉！' },
        { at: 1.25, sfx: 'whoosh' },
        { at: 1.8, sfx: 'boing' },
        { at: 2.45, sfx: 'whoosh' },
        { at: 2.95, sfx: 'whoosh' },
        { at: 4.0, sfx: 'crack' },
        { at: 4.05, sfx: 'rumble' },
        { at: 4.65, sfx: 'rumble' },
        { at: 5.6, sfx: 'slide' },
        { at: 6.3, sfx: 'rumble' },
      ],
    })
  })(),

  // 是金！好大好大的金！——啵！葉子飛走，土裡跳出一根金子做的大蘿蔔；大家往後倒成一堆，眼睛都亮了，金幣噴出來、下金幣雨；
  // 他終於輕輕鬆鬆把它舉過頭、換單手轉一轉，往我們（讀故事的人）丟過來；大家站好（E）
  'under:金': (() => {
    const GD = 30
    const GOLD_UP: Vec = { x: VX, y: 30 }
    const GOLD_LAND = ground(26, GD)
    const LIFTX = 30
    /** easy 的雙手在 u 0.5、v 0.205：金蘿蔔橫著放在手上（橫過來以後厚 0.46 × GD） */
    const OVER: Vec = { x: LIFTX, y: r1(G + (0.205 - 0.5) * S - 0.23 * GD) }
    /** press 的手掌在 u 0.28、v 0.2（他轉過來朝右，左右反過來） */
    const PALM: Vec = { x: r1(LIFTX - (0.28 - 0.5) * S), y: r1(G + (0.2 - 0.5) * S - 0.23 * GD) }
    const pop = popOpen(0.15)
    const stars = (at: number): Fx[] => [
      { at, kind: 'pop', x: PILE_SM, y: 38, emoji: '🤩', scale: 1.0, dur: 0.9 },
      { at: r2(at + 0.08), kind: 'pop', x: PILE_BUN.x, y: 50, emoji: '🤩', scale: 0.85, dur: 0.9 },
      { at: r2(at + 0.16), kind: 'pop', x: PILE_LION, y: 44, emoji: '🤩', scale: 0.85, dur: 0.9 },
      { at: r2(at + 0.24), kind: 'pop', x: PILE_CRAB.x, y: 56, emoji: '🤩', scale: 0.8, dur: 0.9 },
    ]
    return scene({
      duration: 6.35,
      bg: BG,
      actors: [
        ...SPROUTS, hole({ hidden: true }), crack({ hidden: false }),
        { id: 'gold', emoji: 'prop:gold-radish', ...GOLD_UP, size: sizeFor(GD), float: true, pivot: 'center', hidden: true },
        leaf({ ...LEAF_UP }), mound(), smAt(SX, 'bite', { tint: RED[2] }),
        bun(CH_BUN, 'pull'), lion(CH_LION, 'lion-pull'), crab(CH_CRAB, 'crab-pinch'),
      ],
      moves: [
        stretchNow(LEAF_STRETCH),
        ...pop.moves,
        // 葉子飛走，金蘿蔔跳出來、轉一圈落在地上
        { at: 0.15, actor: 'leaf', do: 'moveTo', to: { x: 110, y: -40 }, arc: 8, dur: 0.6, ease: 'out' },
        { at: 0.15, actor: 'leaf', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
        { at: 0.75, actor: 'leaf', do: 'vanish', dur: 0.05 },
        { at: 0.15, actor: 'gold', do: 'enter', from: { x: VX, y: 84 }, dur: 0.35, ease: 'out' },
        { at: 0.15, actor: 'gold', do: 'spin', times: 1, dur: 0.75 },
        { at: 0.55, actor: 'gold', do: 'moveTo', to: GOLD_LAND, dur: 0.38, ease: 'in' },
        // 大家往後倒成一堆
        ...tumble(0.2),
        // 眼睛都亮了：跳起來
        ss(1.15, 'happy'),
        { at: 1.15, actor: 'sm', do: 'hop', amount: 4, dur: 0.3 },
        bs(1.2, 'drool'),
        { at: 1.2, actor: 'bun', do: 'hop', amount: 4, dur: 0.3 },
        lns(1.25, 'lion'),
        { at: 1.25, actor: 'lion', do: 'hop', amount: 3, dur: 0.3 },
        { at: 1.3, actor: 'crab', do: 'rotateTo', amount: -180, dur: 0.3 },
        { at: 1.3, actor: 'crab', do: 'hop', amount: 4, dur: 0.3 },
        { at: 1.0, actor: 'gold', do: 'tilt', amount: -6, dur: 0.4 },
        // 他走過去、蹲下、舉過頭（橫著放在手上）
        ss(1.95, 'walk'),
        { at: 1.95, actor: 'sm', do: 'moveTo', to: { x: LIFTX, y: G }, dur: 0.45 },
        ss(2.45, 'squat'),
        ss(2.85, 'easy'),
        { at: 2.85, actor: 'gold', do: 'moveTo', to: OVER, arc: 4, dur: 0.3, ease: 'out' },
        { at: 2.85, actor: 'gold', do: 'rotateTo', amount: 90, dur: 0.3 },
        ...[3.2, 3.55].flatMap((at): Move[] => [{ at, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 }, { at, actor: 'gold', do: 'hop', amount: 3, dur: 0.3 }]),
        { at: 3.3, actor: 'gold', do: 'tilt', amount: 8, dur: 0.4 },
        // 大家拍手
        bs(3.2, 'happy'),
        ...[3.25, 3.65].map((at): Move => ({ at, actor: 'bun', do: 'hop', amount: 4, dur: 0.3 })),
        lns(3.25, 'lion-roar'),
        lns(3.75, 'lion'),
        ...[3.3, 3.7].map((at): Move => ({ at, actor: 'crab', do: 'hop', amount: 3, dur: 0.28 })),
        // 換單手，轉一轉
        ss(3.8, 'press'),
        { at: 3.8, actor: 'sm', do: 'flip' },
        { at: 3.8, actor: 'gold', do: 'moveTo', to: PALM, dur: 0.15 },
        { at: 3.95, actor: 'gold', do: 'spin', times: 2, dur: 0.6 },
        // 丟給你！
        { at: 4.65, actor: 'gold', do: 'moveTo', to: { x: 80, y: 74 }, dur: 0.45, ease: 'in' },
        { at: 4.65, actor: 'gold', do: 'scaleTo', amount: 3.4, dur: 0.45, ease: 'in' },
        { at: 4.65, actor: 'gold', do: 'spin', times: 1, dur: 0.45 },
        { at: 5.1, actor: 'gold', do: 'vanish', dur: 0.08 },
        ss(4.7, 'show'),
        { at: 4.7, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
        // 大家站好（E）
        ...getUp(4.0).filter((m) => m.do !== 'rotateTo' && !(m.actor === 'crab' && m.do === 'hop' && m.at < 4.3)),
        bs(4.0, 'happy'),
        lns(4.15, 'lion'),
        ss(5.4, 'walk'),
        { at: 5.4, actor: 'sm', do: 'moveTo', to: { x: SE, y: G }, dur: 0.45 },
        { at: 5.9, actor: 'sm', do: 'flip' },
        ss(5.9, 'flex'),
        { at: 5.9, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        bs(5.5, 'happy'),
        ...endIdle(5.95, 6.35),
      ],
      fx: [
        ...pop.fx,
        { at: 0.45, kind: 'fountain', x: VX, y: 70, emoji: '🪙', n: 9, dur: 1.4 },
        { at: 0.95, kind: 'burst', x: GOLD_LAND.x, y: r1(GOLD_LAND.y - 4), emoji: '✨', n: 8, scale: 0.8, dur: 0.7 },
        ...stars(1.15),
        { at: 1.5, kind: 'burst', x: 96, y: 50, emoji: '🪙', n: 6, scale: 0.9, dur: 0.8 },
        { at: 2.1, kind: 'burst', x: GOLD_LAND.x, y: 54, emoji: '✨', n: 6, scale: 0.8, dur: 0.7 },
        { at: 2.9, kind: 'burst', x: OVER.x, y: r1(OVER.y - 4), emoji: '✨', n: 7, scale: 0.7, dur: 0.6 },
        { at: 3.3, kind: 'burst', x: E_BUN, y: 50, emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 4.0, kind: 'burst', x: PALM.x, y: r1(PALM.y - 4), emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: 5.1, kind: 'burst', x: 80, y: 46, emoji: '✨', n: 12, scale: 1.4, dur: 0.8 },
        { at: 5.15, kind: 'burst', x: 80, y: 46, emoji: '🪙', n: 8, scale: 1.2, dur: 0.8 },
        { at: 5.95, kind: 'burst', x: r1(SE - 6), y: 40, emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
      ],
      camera: [start(CHAIN), ...pop.camera, frame(0.2, 0.5, { z: 1.2, c: { x: 78, y: 48 } }), frame(1.9, 0.6, { z: 1.18, c: { x: 77, y: 48 } }), { at: 5.1, dur: 0.4, do: 'shake', amount: 0.8 }, frame(5.4, 0.6, CHAIN)],
      cues: [
        { at: 0.15, sfx: 'poof' },
        { at: 0.95, sfx: 'clink' },
        { at: 1.2, say: '是金！好大好大的金！' },
        { at: 1.5, sfx: 'clink' },
        { at: 2.85, sfx: 'whoosh' },
        { at: 3.25, sfx: 'cheer' },
        { at: 3.95, sfx: 'clink' },
        { at: 4.65, sfx: 'whoosh' },
        { at: 5.1, sfx: 'cheer' },
      ],
    })
  })(),

  // 是牙！大怪獸的牙！——啵！葉子飛走，土裡跳出一顆超大的牙；大家往後倒成一堆、看傻了；地底下的大怪獸摸著臉冒出來——
  // 搖了好久的蛀牙終於掉了，一點都不痛了！他跳出來把大力士抱到擠扁，撿起他的牙舉高高，揮揮手跳回洞裡（E）
  'under:牙': (() => {
    const TD = 26
    const TOOTH_UP: Vec = { x: VX, y: 30 }
    const TOOTH_LAND = ground(32, TD)
    const MOD = 46
    const MON = (pose: string) => `hero:monster/${pose}`
    /** 從洞裡冒出頭和胸口（surprised 的頭頂在 v 0.04，露到 v 0.55） */
    const MON_DOWN = r1(HOLE_Y + 0.5 * MOD + 2)
    const MON_UP = r1(HOLE_Y - 0.15 * MOD)
    const MON_OUT = ground(64, MOD)
    const MON_HUG = ground(74, MOD)
    const MON_TOOTH = ground(40, MOD)
    /** 牙抱在胸前（畫在大怪獸前面一層） */
    const OVERHEAD = (c: Vec): Vec => ({ x: r1(c.x - 2), y: r1(c.y + 0.12 * MOD) })
    const INHOLE: Vec = { x: VX, y: r1(HOLE_Y - 0.15 * MOD) }
    const pop = popOpen(0.15)
    return scene({
      duration: 6.75,
      bg: BG,
      actors: [
        ...SPROUTS, hole({ hidden: true }), crack({ hidden: false }),
        { id: 'mon', emoji: MON('surprised'), x: VX, y: MON_DOWN, size: MOD, float: true, hidden: true, half: 'top', cut: 0.02 },
        { id: 'tooth', emoji: 'prop:big-tooth', ...TOOTH_UP, size: sizeFor(TD), float: true, pivot: 'center', hidden: true },
        leaf({ ...LEAF_UP }), mound(), smAt(SX, 'bite', { tint: RED[2] }),
        bun(CH_BUN, 'pull'), lion(CH_LION, 'lion-pull'), crab(CH_CRAB, 'crab-pinch'),
      ],
      moves: [
        stretchNow(LEAF_STRETCH),
        ...pop.moves,
        // 大力士：看傻了 → 嚇得往後跳 → 指著它
        { at: 1.6, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        ss(2.05, 'surprised'),
        { at: 2.05, actor: 'sm', do: 'moveTo', to: { x: r1(PILE_SM + 4), y: G }, arc: 3, dur: 0.25 },
        ss(2.5, 'point'),
        { at: 2.5, actor: 'sm', do: 'tilt', amount: -6, dur: 0.3 },
        // 葉子飛走，大牙跳出來、轉一圈落在地上
        { at: 0.15, actor: 'leaf', do: 'moveTo', to: { x: 30, y: -40 }, arc: 8, dur: 0.6, ease: 'out' },
        { at: 0.15, actor: 'leaf', do: 'spin', times: -2, dur: 0.6, pivot: 'center' },
        { at: 0.75, actor: 'leaf', do: 'vanish', dur: 0.05 },
        { at: 0.15, actor: 'tooth', do: 'enter', from: { x: VX, y: 84 }, dur: 0.35, ease: 'out' },
        { at: 0.15, actor: 'tooth', do: 'spin', times: -1, dur: 0.75 },
        { at: 0.55, actor: 'tooth', do: 'moveTo', to: TOOTH_LAND, dur: 0.38, ease: 'in' },
        ...tumble(0.2),
        // 看傻了
        ss(1.1, 'gape'),
        bs(1.15, 'surprised'),
        lns(1.2, 'lion'),
        { at: 1.25, actor: 'crab', do: 'rotateTo', amount: -180, dur: 0.3 },
        { at: 1.25, actor: 'crab', do: 'hop', amount: 4, dur: 0.3 },
        // 地底下冒出大怪獸，摸著臉
        { at: 1.3, actor: 'hole', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 1.45, actor: 'mon', do: 'enter', from: { x: VX, y: MON_DOWN }, dur: 0.01 },
        ...rise('mon', MON('surprised'), MOD, VX, MON_DOWN, MON_UP, 1.45, 1.85, 8),
        ...shiver('mon', 1.95, 2.4, 0.5, 0.15),
        // 看看那顆牙……咧嘴一笑：不痛了！
        { at: 2.4, actor: 'mon', do: 'tilt', amount: -10, dur: 0.35 },
        { at: 2.8, actor: 'mon', do: 'swap', emoji: MON('happy'), half: 'whole' },
        { at: 2.8, actor: 'mon', do: 'moveTo', to: MON_OUT, arc: 12, dur: 0.45, ease: 'inOut' },
        // 抱住大力士，抱到擠扁
        { at: 3.35, actor: 'mon', do: 'moveTo', to: MON_HUG, dur: 0.2, ease: 'out' },
        ss(3.5, 'squeeze'),
        { at: 3.5, actor: 'sm', do: 'moveTo', to: { x: r1(MON_HUG.x + 6), y: G }, dur: 0.15 },
        ...shiver('sm', 3.6, 4.4, 0.6, 0.16),
        { at: 3.55, actor: 'mon', do: 'squash', amount: 0.12, dur: 0.3 },
        { at: 3.95, actor: 'mon', do: 'squash', amount: 0.12, dur: 0.3 },
        // 放開，去撿他的牙、舉高高
        ss(4.45, 'happy'),
        { at: 4.45, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 4.45, actor: 'mon', do: 'moveTo', to: MON_TOOTH, dur: 0.4 },
        { at: 4.9, actor: 'tooth', do: 'moveTo', to: OVERHEAD(MON_TOOTH), arc: 4, dur: 0.25, ease: 'out' },
        { at: 5.15, actor: 'mon', do: 'hop', amount: 3, dur: 0.3 },
        { at: 5.15, actor: 'tooth', do: 'hop', amount: 3, dur: 0.3 },
        // 揮揮手，跳回洞裡
        { at: 5.5, actor: 'mon', do: 'moveTo', to: INHOLE, arc: 10, dur: 0.35, ease: 'inOut' },
        { at: 5.5, actor: 'tooth', do: 'moveTo', to: OVERHEAD(INHOLE), arc: 10, dur: 0.35, ease: 'inOut' },
        ...rise('mon', MON('happy'), MOD, VX, INHOLE.y, r1(INHOLE.y + 0.95 * MOD), 5.85, 6.25, 6),
        ...rise('tooth', 'prop:big-tooth', TD, VX, OVERHEAD(INHOLE).y, r1(OVERHEAD(INHOLE).y + 0.95 * MOD), 5.85, 6.25, 6),
        { at: 6.25, actor: 'mon', do: 'vanish', dur: 0.05 },
        { at: 6.25, actor: 'tooth', do: 'vanish', dur: 0.05 },
        // 大家站好（E）
        ...getUp(4.5).filter((m) => m.do !== 'rotateTo' && !(m.actor === 'crab' && m.do === 'hop' && m.at < 4.8)),
        bs(4.5, 'laugh'),
        bs(5.6, 'happy'),
        ss(5.6, 'walk'),
        { at: 5.6, actor: 'sm', do: 'moveTo', to: { x: SE, y: G }, dur: 0.3 },
        ss(6.0, 'laugh'),
        ss(6.3, 'flex'),
        { at: 6.3, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        ...endIdle(6.35, 6.75),
      ],
      fx: [
        ...pop.fx,
        { at: 0.95, kind: 'burst', x: TOOTH_LAND.x, y: r1(TOOTH_LAND.y - 4), emoji: '✨', n: 6, scale: 0.7, dur: 0.6 },
        { at: 1.15, kind: 'pop', x: PILE_SM, y: 38, emoji: '❓', scale: 0.6, dur: 0.6 },
        { at: 1.3, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.0, kind: 'burst', x: r1(VX + 14), y: 52, emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        { at: 2.45, kind: 'pop', x: r1(VX - 6), y: 44, emoji: '❗', scale: 0.6, dur: 0.5 },
        { at: 2.85, kind: 'burst', x: r1(VX), y: 40, emoji: '😁', n: 1, scale: 0.7, dur: 0.6 },
        { at: 3.55, kind: 'burst', x: r1(MON_HUG.x + 2), y: 40, emoji: '💕', n: 5, scale: 0.7, dur: 0.8 },
        { at: 4.0, kind: 'burst', x: r1(MON_HUG.x + 2), y: 38, emoji: '💖', n: 4, scale: 0.6, dur: 0.6 },
        { at: 5.2, kind: 'burst', x: MON_TOOTH.x, y: r1(OVERHEAD(MON_TOOTH).y - 6), emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: 5.25, kind: 'pop', x: r1(MON_TOOTH.x + 18), y: 36, emoji: '👋', scale: 0.6, dur: 0.6 },
        { at: 6.25, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 4, scale: 0.6, dur: 0.5 },
        { at: 6.35, kind: 'pop', x: VX, y: 66, emoji: '👋', scale: 0.6, dur: 0.7 },
      ],
      camera: [start(CHAIN), ...pop.camera, frame(0.2, 0.5, { z: 1.24, c: { x: 80, y: 50 } }), { at: 3.5, dur: 0.3, do: 'shake', amount: 0.6 }, frame(5.7, 0.6, CHAIN)],
      cues: [
        { at: 0.15, sfx: 'poof' },
        { at: 0.95, sfx: 'boing' },
        { at: 1.35, sfx: 'rumble' },
        { at: 1.9, say: '是牙！大怪獸的牙！' },
        { at: 2.8, sfx: 'whoosh' },
        { at: 3.5, sfx: 'bubble' },
        { at: 4.9, sfx: 'blip' },
        { at: 5.5, sfx: 'whoosh' },
        { at: 6.2, sfx: 'plop' },
      ],
    })
  })(),

  // 是頭髮！是石頭人的頭髮！——地一直抖，葉子越升越高，下面是一顆石頭頭：那叢葉子是地底下石頭人的頭髮！
  // 他被拉得站起來，大力士抓著頭髮被吊到半空，大家往後倒；石頭人往上看、抓抓頭、伸懶腰、甩甩頭，大力士掉下來；
  // 石頭人哈哈笑、打個哈欠，沉回洞裡睡覺（E）
  'under:髮': (() => {
    const GOD = 60
    const GOL = (pose: string) => `hero:golem/${pose}`
    /** 石頭人的頭頂（圖的 v 0.09）在 TOP：露出頭和肩膀 */
    const TOP = 48
    const GOL_UP = r1(TOP + 0.41 * GOD)
    const GOL_DOWN = r1(HOLE_Y + 0.5 * GOD + 2)
    /** 葉子（頭髮）的底壓在頭頂下面一點 */
    const HAIR: Vec = { x: VX, y: r1(TOP + 3 - 0.459 * LD) }
    /** 他雙手（strain 的 u 0.5、v 0.21）抓著頭髮的右邊 */
    const HANG: Vec = { x: r1(VX + 24), y: r1(HAIR.y - 1 + 0.29 * S) }
    const FALL: Vec = { x: 86, y: G }
    const sinkBy = 54
    const fall = thud(4.05, { x: 86, y: 72 }, 1.0)
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        ...SPROUTS, hole({ hidden: true }), crack({ hidden: false }),
        { id: 'gol', emoji: GOL('idle'), x: VX, y: GOL_DOWN, size: GOD, float: true, hidden: true, half: 'top', cut: 0.02 },
        leaf({ ...LEAF_UP, half: 'top', cut: 1 }), mound(), smAt(SX, 'bite', { tint: RED[2] }),
        bun(CH_BUN, 'pull'), lion(CH_LION, 'lion-pull'), crab(CH_CRAB, 'crab-pinch'),
      ],
      moves: [
        stretchNow(LEAF_STRETCH),
        // 地一直抖，葉子往上跳一下
        { at: 0.15, actor: 'leaf', do: 'hop', amount: 3, dur: 0.25 },
        { at: 0.15, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.15, actor: 'crack', do: 'shake', amount: 0.8, dur: 0.3 },
        // 土堆炸開，洞出現；石頭頭頂著葉子升上來
        { at: 0.45, actor: 'crack', do: 'vanish', dur: 0.08 },
        { at: 0.45, actor: 'mound', do: 'vanish', dur: 0.08 },
        { at: 0.45, actor: 'hole', do: 'enter', from: HOLE, dur: 0.01 },
        { at: 0.5, actor: 'gol', do: 'enter', from: { x: VX, y: GOL_DOWN }, dur: 0.01 },
        ...rise('gol', GOL('idle'), GOD, VX, GOL_DOWN, GOL_UP, 0.5, 1.3, 10),
        { at: 0.5, actor: 'leaf', do: 'moveTo', to: HAIR, dur: 0.8, ease: 'linear' },
        { at: 0.5, actor: 'leaf', do: 'stretchTo', amount: +(1 / LEAF_STRETCH).toFixed(4), dur: 0.3 },
        // 他抓著頭髮被吊上去
        tint(0.5, ''),
        ss(0.5, 'strain'),
        { at: 0.5, actor: 'sm', do: 'moveTo', to: HANG, dur: 0.8, ease: 'linear' },
        ...tumble(0.5, false),
        // 石頭人睜大眼睛
        { at: 1.35, actor: 'gol', do: 'swap', emoji: GOL('surprised') },
        { at: 1.35, actor: 'leaf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.35, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 大力士吊著亂踢
        ...shiver('sm', 1.6, 2.5, 0.9, 0.15),
        { at: 1.6, actor: 'sm', do: 'tilt', amount: 10, dur: 0.45 },
        { at: 2.05, actor: 'sm', do: 'tilt', amount: -10, dur: 0.45 },
        // 往上看、抓抓頭（抓到頭髮）
        { at: 2.2, actor: 'gol', do: 'swap', emoji: GOL('peer') },
        { at: 2.3, actor: 'leaf', do: 'tilt', amount: 6, dur: 0.3 },
        ss(2.5, 'eek'),
        { at: 2.5, actor: 'sm', do: 'moveTo', to: { x: HANG.x, y: r1(HANG.y + 2) }, dur: 0.1 },
        ss(2.75, 'strain'),
        { at: 2.75, actor: 'sm', do: 'moveTo', to: HANG, dur: 0.1 },
        // 伸懶腰
        { at: 3.0, actor: 'gol', do: 'swap', emoji: GOL('yawn') },
        { at: 3.0, actor: 'gol', do: 'squash', amount: -0.12, dur: 0.4 },
        { at: 3.0, actor: 'leaf', do: 'hop', amount: 3, dur: 0.4 },
        { at: 3.0, actor: 'sm', do: 'hop', amount: 3, dur: 0.4 },
        // 甩甩頭：大力士被甩來甩去，掉下來
        { at: 3.45, actor: 'gol', do: 'swap', emoji: GOL('idle') },
        ...[3.45, 3.65, 3.85].map((at, i): Move => ({ at, actor: 'leaf', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.2 })),
        ...[3.45, 3.65, 3.85].map((at, i): Move => ({ at, actor: 'gol', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.2 })),
        ...[3.45, 3.65].map((at, i): Move => ({ at, actor: 'sm', do: 'tilt', amount: i % 2 ? -20 : 20, dur: 0.2 })),
        ss(3.8, 'eek'),
        { at: 3.8, actor: 'sm', do: 'moveTo', to: FALL, arc: 3, dur: 0.25, ease: 'in' },
        ss(4.05, 'flat'),
        ss(4.5, 'dizzy'),
        // 石頭人哈哈笑、打個哈欠，沉回洞裡睡覺（頭髮跟著頭一起沉下去）
        { at: 4.2, actor: 'gol', do: 'swap', emoji: GOL('laugh') },
        { at: 4.25, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.5 },
        { at: 4.25, actor: 'leaf', do: 'shake', amount: 0.6, dur: 0.5 },
        { at: 4.9, actor: 'gol', do: 'swap', emoji: GOL('yawn') },
        { at: 5.2, actor: 'gol', do: 'swap', emoji: GOL('idle') },
        ...rise('gol', GOL('idle'), GOD, VX, GOL_UP, r1(GOL_UP + sinkBy), 5.3, 6.1, 10),
        ...rise('leaf', 'prop:veg-leaves', LD, VX, HAIR.y, r1(HAIR.y + sinkBy), 5.3, 6.1, 10),
        { at: 6.15, actor: 'gol', do: 'vanish', dur: 0.05 },
        { at: 6.15, actor: 'leaf', do: 'vanish', dur: 0.05 },
        // 大家站好（E）
        ...getUp(4.6),
        ss(5.2, 'surprised'),
        ss(5.6, 'walk'),
        { at: 5.6, actor: 'sm', do: 'moveTo', to: { x: SE, y: G }, dur: 0.3 },
        ss(6.0, 'facepalm'),
        bs(5.7, 'giggle'),
        bs(6.25, 'happy'),
        ss(6.35, 'flex'),
        { at: 6.35, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        ...endIdle(6.4, 6.8),
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 4, scale: 0.6, dur: 0.5 },
        { at: 0.45, kind: 'burst', x: VX, y: 70, emoji: 'prop:clod', n: 8, scale: 0.9, dur: 0.6 },
        { at: 0.45, kind: 'puff', x: VX, y: 76, dur: 0.5 },
        dirtRing(0.95, 6.05, 5.4),
        { at: 1.35, kind: 'pop', x: r1(VX - 16), y: 46, emoji: '❗', scale: 0.7, dur: 0.6 },
        { at: 1.7, kind: 'burst', x: HANG.x, y: r1(HANG.y + 16), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.25, kind: 'pop', x: r1(VX - 16), y: 46, emoji: '❓', scale: 0.6, dur: 0.6 },
        { at: 3.05, kind: 'burst', x: r1(VX - 14), y: 50, emoji: '💨', n: 3, scale: 0.6, dur: 0.5 },
        ...fall.fx,
        { at: 4.55, kind: 'dizzy', x: FALL.x, y: 46, dur: 0.6 },
        { at: 4.3, kind: 'burst', x: r1(VX - 14), y: 50, emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
        { at: 6.1, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 3, scale: 0.5, dur: 0.5 },
        { at: 6.2, kind: 'zzz', x: VX, y: 70, emoji: '💤', dur: 1.5 },
        { at: 6.1, kind: 'sweat', x: r1(SE + 6), y: 40, scale: 0.7, dur: 0.6 },
      ],
      camera: [start(CHAIN), { at: 0.15, dur: 0.6, do: 'shake', amount: 0.8 }, frame(0.45, 0.8, { z: 1.2, c: { x: 82, y: 46 } }), ...fall.camera, frame(5.2, 0.8, CHAIN)],
      cues: [
        { at: 0.15, sfx: 'rumble' },
        { at: 0.45, sfx: 'poof' },
        { at: 1.35, sfx: 'blip' },
        { at: 1.4, say: '是頭髮！是石頭人的頭髮！' },
        { at: 3.0, sfx: 'deflate' },
        { at: 3.45, sfx: 'whoosh' },
        { at: 4.05, sfx: 'bonk' },
        { at: 4.25, sfx: 'bubble' },
        { at: 5.3, sfx: 'slide' },
        { at: 6.2, sfx: 'deflate' },
      ],
    })
  })(),

  // 洞裡也有一個！大家再拉！——洞裡又冒出一叢更大的葉子！大家看呆了；他秀一下二頭肌、走過去抓住，大家又排成一串，再拉一次
  end: (() => {
    const BIG = 60
    const BIG0 = ground(VX, BIG)
    const BIG_DOWN: Vec = { x: VX, y: r1(BIG0.y + 0.9 * BIG) }
    const CREW = ['sm', 'bun', 'lion', 'crab'] as const
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        ...SPROUTS, hole(),
        { id: 'leaf', emoji: 'prop:veg-leaves', ...BIG_DOWN, size: BIG, float: true, hidden: true, half: 'top', cut: 0.02 },
        mound({ hidden: true }),
        smAt(SE, 'flex'), bun(ground(E_BUN, BD), 'happy'), lion(E_LION, 'lion'), crab(ground(E_CRAB, CD), 'crab'),
      ],
      moves: [
        ...endIdle(0, 0.4),
        // 洞在抖……
        { at: 0.3, actor: 'hole', do: 'shake', amount: 0.8, dur: 0.3 },
        ss(0.35, 'surprised'),
        // 啵！一叢更大的葉子冒出來
        { at: 0.6, actor: 'leaf', do: 'enter', from: BIG_DOWN, dur: 0.01 },
        ...rise('leaf', 'prop:veg-leaves', BIG, VX, BIG_DOWN.y, BIG0.y, 0.6, 0.9, 6),
        { at: 0.95, actor: 'leaf', do: 'swap', emoji: 'prop:veg-leaves', half: 'whole' },
        { at: 0.92, actor: 'leaf', do: 'squash', amount: -0.25, dur: 0.35 },
        { at: 0.9, actor: 'hole', do: 'vanish', dur: 0.08 },
        { at: 0.9, actor: 'mound', do: 'pop', dur: 0.2 },
        // 大家看呆了
        ss(1.0, 'gape'),
        bs(1.05, 'surprised'),
        lns(1.1, 'lion-scared'),
        { at: 1.1, actor: 'crab', do: 'hop', amount: 5, dur: 0.3 },
        { at: 1.05, actor: 'bun', do: 'hop', amount: 4, dur: 0.3 },
        { at: 1.6, actor: 'leaf', do: 'tilt', amount: -5, dur: 0.5 },
        { at: 1.45, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 1.5, actor: 'lion', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 1.55, actor: 'bun', do: 'hop', amount: 3, dur: 0.25 },
        // 他秀一下二頭肌：再來！
        ss(1.9, 'flex'),
        { at: 1.9, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
        ss(2.3, 'show'),
        bs(2.3, 'happy'),
        lns(2.3, 'lion'),
        ...[2.35, 2.7].map((at): Move => ({ at, actor: 'bun', do: 'hop', amount: 3, dur: 0.28 })),
        { at: 2.4, actor: 'crab', do: 'hop', amount: 3, dur: 0.28 },
        // 走過去抓住；大家排好
        ss(2.8, 'walk'),
        { at: 2.8, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.35 },
        ss(3.15, 'pull'),
        bs(3.0, 'leap'),
        { at: 3.0, actor: 'bun', do: 'moveTo', to: CH_BUN, arc: 6, dur: 0.35, ease: 'out' },
        bs(3.35, 'pull'),
        { at: 3.1, actor: 'lion', do: 'moveTo', to: { x: CH_LION, y: LG }, dur: 0.35 },
        lns(3.45, 'lion-pull'),
        cs(3.3, 'crab-pinch'),
        { at: 3.3, actor: 'crab', do: 'moveTo', to: CH_CRAB, arc: 6, dur: 0.3, ease: 'out' },
        // 拉！拉！拉！
        ...[3.7, 4.3, 4.9, 5.5, 6.1, 6.7].flatMap((at, i): Move[] => {
          const back = i % 2 === 0
          return [
            ...CREW.slice(0, 3).map((id, j): Move => ({ at: r2(at + j * 0.04), actor: id, do: 'rotateTo', amount: back ? 12 : -12, dur: 0.3, ease: back ? 'out' : 'in' })),
            ...CREW.map((id, j): Move => ({ at: r2(at + j * 0.03), actor: id, do: 'moveTo', to: { x: r1((id === 'sm' ? HOME.x : id === 'bun' ? CH_BUN.x : id === 'lion' ? CH_LION : CH_CRAB.x) + (back ? 3 : 0)), y: id === 'sm' ? G : id === 'bun' ? CH_BUN.y : id === 'lion' ? LG : CH_CRAB.y }, dur: 0.3 })),
            { at, actor: 'leaf', do: 'stretchTo', amount: back ? 0.86 : +(1 / 0.86).toFixed(4), dur: 0.3, ease: back ? 'out' : 'elastic' },
          ]
        }),
        ss(4.3, 'bite'),
        tint(4.3, RED[1]),
        bs(4.9, 'surprised'),
        bs(5.5, 'pull'),
        lns(5.5, 'lion-roar'),
        lns(6.1, 'lion-pull'),
        ss(5.5, 'pull'),
        tint(5.5, RED[2]),
        ss(6.7, 'bite'),
        ...shiver('sm', 6.75, 7.2, 0.6, 0.15),
        ...[4.0, 4.6, 5.2, 5.8, 6.4, 7.0].map((at, i): Move => ({ at, actor: 'crab', do: 'tilt', amount: i % 2 ? -20 : 20, dur: 0.25 })),
      ],
      fx: [
        { at: 0.3, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 3, scale: 0.5, dur: 0.4 },
        { at: 0.6, kind: 'burst', x: VX, y: 70, emoji: 'prop:clod', n: 8, scale: 0.9, dur: 0.6 },
        { at: 0.62, kind: 'puff', x: VX, y: 76, dur: 0.5 },
        { at: 0.95, kind: 'burst', x: VX, y: 36, emoji: '✨', n: 8, scale: 0.8, dur: 0.7 },
        { at: 1.05, kind: 'pop', x: r1(SE + 2), y: 36, emoji: '😲', scale: 0.6, dur: 0.6 },
        { at: 1.95, kind: 'burst', x: r1(SE - 8), y: 40, emoji: '💪', n: 2, scale: 0.6, dur: 0.6 },
        { at: 3.7, kind: 'burst', x: r1(VX + 6), y: 34, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 4.95, kind: 'sweat', x: r1(SX + 10), y: 40, scale: 0.7, dur: 0.6 },
        { at: 6.1, kind: 'burst', x: VX, y: 72, emoji: 'prop:clod', n: 4, scale: 0.6, dur: 0.5 },
      ],
      camera: [start(CHAIN), frame(0.5, 0.5, { z: 1.3, c: { x: 86, y: 51 } }), { at: 0.6, dur: 0.35, do: 'shake', amount: 1.2 }, { at: 6.1, dur: 0.4, do: 'shake', amount: 0.6 }],
      cues: [
        { at: 0.3, sfx: 'rumble' },
        { at: 0.6, sfx: 'poof' },
        { at: 0.95, sfx: 'boing' },
        { at: 1.1, say: '洞裡也有一個！大家再拉！' },
        { at: 1.9, sfx: 'blip' },
        { at: 2.35, sfx: 'cheer' },
        { at: 3.15, sfx: 'tap' },
        { at: 3.7, sfx: 'whoosh' },
        { at: 4.3, sfx: 'boing' },
        { at: 4.9, sfx: 'whoosh' },
        { at: 5.5, sfx: 'rumble' },
        { at: 6.1, sfx: 'whoosh' },
      ],
    })
  })(),
}

export default scenes
