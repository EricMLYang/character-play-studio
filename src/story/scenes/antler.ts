import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小鹿的角：小鹿（prop:deer-*，props-33）趴著睡，一隻小鳥飛過去把他吵醒；他站起來——頭上的角好重，晃來晃去差點跌倒。
// 鏡頭推到角上：一隻小鳥把它當成樹停上去唱歌。鏡頭拉開，原來是小鹿的頭；小鹿嚇一跳，原地轉圈想看自己的頭，轉到頭暈。
// 角上有果：啵啵啵，六顆蘋果長在角上，小鹿開心流口水；猴子跑來跳上角，一顆一顆吃，小鹿越看越急。最後一顆掉下來，小鹿張嘴要接——
//   猴子撲過來搶走，小鹿咬到空氣；猴子笑著跑掉，小鹿大哭。
// 角上有燕：燕子在角上啵一聲做好一個泥巴窩，三隻小燕子張大嘴一直叫；燕子媽媽叼蟲回來，蟲沒丟準，掉在小鹿的鼻子上扭來扭去——
//   哈啾！窩被噴飛，燕子媽媽追著窩飛走。
// 大家都來了：蘋果、猴子、燕子窩一起回來，小鹿被壓得腳發抖大哭（大家都把角當成樹）。
// 去耳裡：猴子、蘋果、燕子窩一個一個縮小鑽進他的耳朵，耳朵腫得像扇子，裡面一直叫、一直癢，他憋笑憋到——砰！全部從耳朵噴出來，又掉回角上。
// 去林裡：啵啵啵，兩棵真的樹和一叢樹叢長出來（樹叢上面還伸出一些「樹枝」），猴子、蘋果、燕子窩都搬到真的樹上；小鹿好輕鬆，跳起來轉一圈。
// 那不是樹：小鹿走到樹叢旁邊趴下休息，上面的樹枝動了——樹叢一炸開，是鹿爸爸！他的角比小鹿的還大。
// 最後大家都搬到爸爸的角上；一顆蘋果掉在爸爸鼻子上，爸爸一個大噴嚏，全部又飛回小鹿的角上。爸爸大笑，小鹿也笑了。
//
// 小鹿與鹿爸爸是道具圖（不登記 PROP_ANIMALS）：角上疊了蘋果、猴子、燕子窩，引擎自動加的呼吸、小動作會讓小鹿動、上面的東西不動，
// 所以小鹿不要自動質感，小動作都自己寫；有東西在角上時只用 hop（平移），上面的東西一起 hop（grp）。
//
// 站位（接戲靠這幾個數字）：小鹿 x 86、size 54，圖朝左（看左邊）。角上的位置用 P(u, v)（圖上的比例）換成舞台座標。
// W1（等他選「角上有＿」）：小鹿站好（deer），角上什麼都沒有。「果」「燕」都要演完回到這裡。
// W2（等他選「大家去＿裡」）：小鹿被壓得大哭（deer-cry），蘋果、猴子、燕子窩在角上（哭的那張角比較低，位置用 CRY 那一組）。「耳」演完回到這裡。
// W3（「林」演完）：左邊兩棵樹（猴子、燕子窩在樹上、蘋果樹），右邊樹叢後面是只露出角的鹿爸爸；小鹿 flip 看著右邊。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
const BG = { top: '#8FCBEE', bottom: '#E4F4FA', floor: '#9DCB6E', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale） */
const eff = (size: number) => size * castScale(size)

// —— 小鹿
const D = 54
const DX = 86
const DY = gy(D)
/** 小鹿圖上的 (u, v) 換成舞台座標；flip 是面向右 */
const P = (u: number, v: number, x = DX, flip = false): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * D), y: r1(DY + (v - 0.5) * D) })
type UV = [number, number]
/** 站著（deer、deer-happy）時，蘋果掛在角尖下面 */
const AP_IDLE: UV[] = [[0.21, 0.3], [0.27, 0.23], [0.37, 0.21], [0.58, 0.2], [0.7, 0.24], [0.79, 0.32]]
/** 大哭（deer-cry）的角比較低、比較開 */
const AP_CRY: UV[] = [[0.17, 0.43], [0.27, 0.31], [0.36, 0.3], [0.6, 0.29], [0.71, 0.33], [0.81, 0.43]]
/** 猴子坐的地方（左角的分叉）、燕子窩坐的地方（右角的分叉） */
const MONKEY_IDLE: UV = [0.33, 0.33]
const MONKEY_CRY: UV = [0.3, 0.43]
const NEST_IDLE: UV = [0.63, 0.36]
const NEST_CRY: UV = [0.65, 0.45]
/** 臉：鼻子、頭頂旁邊（放符號） */
const NOSE = P(0.36, 0.57)
const HEAD = { x: DX - 25, y: 50 }

// —— 角上的東西
const AS = 6
const MS = 16
const ME = eff(MS)
const NS = 14
const NE = eff(NS)
const SS = 10
/** 腳（底）踩在 p 上的猴子、燕子窩 */
const monkeyOn = (p: Vec): Vec => ({ x: p.x, y: r1(p.y - 0.46 * ME) })
const nestOn = (p: Vec): Vec => ({ x: p.x, y: r1(p.y - 0.46 * NE) })
/** 燕子媽媽停在窩的右上方 */
const birdBy = (n: Vec): Vec => ({ x: r1(n.x + 9), y: r1(n.y - 9) })
/** 猴子的嘴（吃蘋果）：頭在上面三分之一，臉朝左 */
const mouthOf = (m: Vec): Vec => ({ x: r1(m.x - 2.5), y: r1(m.y - 0.18 * ME) })
const MG = r1(76.5 - 0.46 * ME)

const APPLES = [0, 1, 2, 3, 4, 5].map((i) => `a${i}`)
const ON_TOP = [...APPLES, 'monkey', 'nest', 'bird']

type Pose = 'idle' | 'cry'
const setOf = (pose: Pose, x = DX, flip = false) => ({
  apples: (pose === 'idle' ? AP_IDLE : AP_CRY).map(([u, v]) => P(u, v, x, flip)),
  monkey: monkeyOn(P(...(pose === 'idle' ? MONKEY_IDLE : MONKEY_CRY), x, flip)),
  nest: nestOn(P(...(pose === 'idle' ? NEST_IDLE : NEST_CRY), x, flip)),
})
const IDLE = setOf('idle')
const CRY = setOf('cry')

const deer = (pose = 'deer', more: Partial<Actor> = {}): Actor => ({ id: 'deer', emoji: `prop:${pose}`, x: DX, y: DY, size: D, ...more })
const apple = (i: number, p: Vec, more: Partial<Actor> = {}): Actor => ({ id: `a${i}`, emoji: '🍎', ...p, size: AS, float: true, pivot: 'center', ...more })
const monkey = (p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'monkey', emoji: 'prop:monkey', ...p, size: MS, float: true, ...more })
const nest = (p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'nest', emoji: 'prop:nest', ...p, size: NS, float: true, ...more })
const bird = (p: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'bird', emoji: 'prop:swallow', ...p, size: SS, float: true, ...more })
/** W2：哭著、角上滿滿的 */
const loaded = (): Actor[] => [
  deer('deer-cry'),
  monkey(CRY.monkey),
  nest(CRY.nest),
  bird(birdBy(CRY.nest)),
  ...CRY.apples.map((p, i) => apple(i, p)),
]

const ds = (at: number, pose: string, id = 'deer'): Move => ({ at, actor: id, do: 'swap', emoji: `prop:${pose}` })
/** 同一個動作給一群角色（小鹿跟角上的東西一起 hop／一起往下沉） */
const grp = (ids: string[], m: Omit<Move, 'actor'>): Move[] => ids.map((actor) => ({ ...m, actor }) as Move)
/** 一群角色各自移到新的位置（一起） */
const moveAll = (at: number, dur: number, to: Record<string, Vec>, ease: Move['ease'] = 'out'): Move[] =>
  Object.entries(to).map(([actor, p]) => ({ at, actor, do: 'moveTo', to: p, dur, ease }))
const placeOf = (s: ReturnType<typeof setOf>, withBird = true): Record<string, Vec> => ({
  ...Object.fromEntries(s.apples.map((p, i) => [`a${i}`, p])),
  monkey: s.monkey, nest: s.nest, ...(withBird ? { bird: birdBy(s.nest) } : {}),
})
/** 小鹿自己的小動作（沒有東西在角上時）：輪流歪一下、吸一口氣 */
const fidget = (times: number[], id = 'deer'): Move[] => times.map((at, i): Move => i % 2
  ? { at, actor: id, do: 'squash', amount: -0.04, dur: 0.6 }
  : { at, actor: id, do: 'tilt', amount: i % 4 ? 3 : -3, dur: 0.7 })
/** 角上有東西時的呼吸：大家一起微微上下 */
const breathe = (times: number[], ids: string[]): Move[] => times.flatMap((at) => grp(['deer', ...ids], { at, do: 'hop', amount: 0.7, dur: 0.6 }))
/** 被壓得腳發抖（一起抖，上面的東西才不會脫開） */
const tremble = (times: number[], ids: string[], amount = 0.35): Move[] => times.flatMap((at) => grp(['deer', ...ids], { at, do: 'hop', amount: -amount * 2, dur: 0.16 }))
/** 小燕子張嘴叫：窩一鼓一鼓，冒音符 */
const chirp = (times: number[], dy = 0): { moves: Move[]; fx: Fx[] } => ({
  moves: times.map((at): Move => ({ at, actor: 'nest', do: 'squash', amount: -0.15, dur: 0.22 })),
  fx: times.map((at): Fx => ({ at, kind: 'burst', actor: 'nest', emoji: '🎵', n: 3, dy: 6 + dy, scale: 0.7, dur: 0.5 })),
})
/** 走路：道具圖不會自己踩步伐，一步一個小 hop */
const steps = (id: string, at: number, dur: number, n: number, amount = 1.4): Move[] =>
  Array.from({ length: n }, (_, i): Move => ({ at: r1(at + (dur / n) * i), actor: id, do: 'hop', amount, dur: r1(dur / n) }))

// —— 鏡頭：W1、W2 的頁開頭結尾都停在 BASE（小鹿與角都在、夠大），森林以後停在全景
const BASE = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.5, to: { x: 86, y: 51 } })
const WIDE = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.02, to: { x: 80, y: 45 } })
const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const baseFrame = (duration: number): Cam[] => [BASE(-0.3, 0.01), BASE(duration - 0.8)]

// —— 林（W3）：兩棵樹、樹叢、鹿爸爸
const TS = 44
const T1 = { x: 18, y: gy(TS) }
const T2 = { x: 40, y: gy(TS) }
const CROWN = r1(gy(TS) + (0.043 - 0.5) * TS)
const NEST_T1 = nestOn({ x: 24, y: CROWN + 5 })
const MONKEY_T2 = monkeyOn({ x: 42, y: CROWN + 4 })
const tree1 = (more: Partial<Actor> = {}): Actor => ({ id: 't1', emoji: 'prop:tree', ...T1, size: TS, ...more })
const tree2 = (emoji = 'prop:apple-tree', more: Partial<Actor> = {}): Actor => ({ id: 't2', emoji, ...T2, size: TS, ...more })
const DDS = 66
const DDX = 124
const DDY = gy(DDS)
/** 爸爸圖上的 (u, v) 換成舞台座標 */
const Q = (u: number, v: number): Vec => ({ x: r1(DDX + (u - 0.5) * DDS), y: r1(DDY + (v - 0.5) * DDS) })
/** 只露出角：圖的上面 0.298（再多就會切到散開的角尖，空中飄著碎片） */
const DAD_CUT = 0.298
const dad = (more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: 'prop:deer-dad', x: DDX, y: DDY, size: DDS, half: 'top', cut: DAD_CUT, ...more })
// 要大到蓋住爸爸角的切口，不然角會飄在樹叢上面
const BUS = 64
const bush = (more: Partial<Actor> = {}): Actor => ({ id: 'bush', emoji: 'prop:bush', x: DDX, y: gy(BUS), size: BUS, ...more })
const DAD_NOSE = Q(0.33, 0.445)
/** 爸爸的角：猴子、燕子窩、蘋果的位置 */
const DAD_MONKEY = monkeyOn(Q(0.3, 0.23))
const DAD_NEST = nestOn(Q(0.7, 0.21))
const DAD_APPLES: Vec[] = ([[0.19, 0.2], [0.27, 0.12], [0.41, 0.14], [0.6, 0.12], [0.75, 0.16], [0.84, 0.25]] as UV[]).map(([u, v]) => Q(u, v))
/** 小鹿最後站的地方（面向右、看著爸爸） */
const LX = 84

const scenes: Scenes = {
  // 早上了，小鹿起來了。——小鹿趴著睡，小鳥飛過去唱歌把他吵醒；他伸懶腰站起來，頭上的角好重，晃來晃去差點跌倒
  wake: scene({
    duration: 5.4,
    bg: BG,
    actors: [
      deer('deer-sleep'),
      { id: 'tweet', emoji: 'prop:bird', x: -10, y: 20, size: 8, float: true, flip: true },
    ],
    moves: [
      { at: 0.1, actor: 'deer', do: 'squash', amount: -0.05, dur: 0.8 },
      { at: 0.3, actor: 'tweet', do: 'moveTo', to: { x: 64, y: 30 }, dur: 0.9, ease: 'out' },
      { at: 1.2, actor: 'tweet', do: 'hop', amount: 2, dur: 0.3 },
      { at: 1.6, actor: 'tweet', do: 'moveTo', to: { x: 176, y: 12 }, dur: 1.0, ease: 'in' },
      // 吵醒：抖一下、伸懶腰
      { at: 1.0, actor: 'deer', do: 'shake', amount: 0.5, dur: 0.3 },
      { at: 1.45, actor: 'deer', do: 'squash', amount: -0.15, dur: 0.4 },
      // 站起來
      ds(1.9, 'deer'),
      { at: 1.9, actor: 'deer', do: 'hop', amount: 4, dur: 0.35 },
      // 角好重：往前倒、往後倒，踉蹌兩步
      { at: 2.5, actor: 'deer', do: 'tilt', amount: -10, dur: 0.5 },
      { at: 2.5, actor: 'deer', do: 'moveTo', to: { x: DX - 6, y: DY }, dur: 0.4 },
      { at: 3.05, actor: 'deer', do: 'tilt', amount: 12, dur: 0.55 },
      { at: 3.05, actor: 'deer', do: 'moveTo', to: { x: DX + 3, y: DY }, dur: 0.45 },
      { at: 3.6, actor: 'deer', do: 'tilt', amount: -5, dur: 0.4 },
      { at: 3.6, actor: 'deer', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.35 },
      // 站穩了：得意地跳兩下
      ds(4.05, 'deer-happy'),
      { at: 4.1, actor: 'deer', do: 'hop', amount: 3.5, dur: 0.35 },
      { at: 4.55, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.3 },
      ds(5.0, 'deer'),
    ],
    fx: [
      { at: 0.1, kind: 'zzz', x: DX - 14, y: 50, dur: 1.3 },
      { at: 0.9, kind: 'burst', x: 66, y: 28, emoji: '🎵', n: 4, scale: 0.8, dur: 0.6 },
      { at: 1.0, kind: 'pop', ...HEAD, dy: 8, emoji: '❗', dur: 0.5 },
      { at: 2.0, kind: 'burst', x: DX, y: 36, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.1, kind: 'sweat', ...HEAD, dur: 0.9 },
    ],
    camera: [zoom(-0.3, 0.01, 1.5, 86, 57), zoom(1.7, 0.6, 1.45, 84, 51), BASE(3.9, 0.6), BASE(4.6)],
    cues: [
      { at: 0.5, say: '早上了，小鹿起來了。' },
      { at: 0.9, sfx: 'blip' },
      { at: 1.5, sfx: 'tap' },
      { at: 1.9, sfx: 'boing' },
      { at: 2.5, sfx: 'whoosh' },
      { at: 3.05, sfx: 'whoosh' },
      { at: 4.1, sfx: 'boing' },
    ],
  }),

  // 角好大！小鹿的頭上有樹！——鏡頭在角上，小鳥把它當成樹停上去唱歌；鏡頭拉開，是小鹿的頭。小鹿嚇一跳，轉圈想看自己的頭，轉到頭暈（W1）
  big: scene({
    duration: 6.8,
    bg: BG,
    actors: [
      deer(),
      { id: 'tweet', emoji: 'prop:bird', x: 176, y: 14, size: 8, float: true, hidden: true },
    ],
    moves: [
      { at: 0.4, actor: 'tweet', do: 'enter', from: { x: 176, y: 14 }, dur: 0.01 },
      { at: 0.45, actor: 'tweet', do: 'moveTo', to: { x: P(0.7, 0.13).x, y: P(0.7, 0.13).y }, arc: 6, dur: 0.75, ease: 'out' },
      { at: 1.25, actor: 'tweet', do: 'squash', amount: 0.25, dur: 0.2 },
      { at: 1.5, actor: 'tweet', do: 'hop', amount: 1.5, dur: 0.25 },
      // 小鹿動了：嚇一跳，小鳥飛走
      ds(2.0, 'deer-shock'),
      { at: 2.0, actor: 'deer', do: 'hop', amount: 5, dur: 0.35 },
      { at: 2.05, actor: 'tweet', do: 'moveTo', to: { x: 180, y: -6 }, dur: 0.6, ease: 'in' },
      // 轉圈想看自己的頭
      ds(2.75, 'deer'),
      // 想看自己的頭：左轉、右轉、越轉越快
      ...[2.8, 3.1, 3.38, 3.62, 3.84, 4.04].flatMap((at, i): Move[] => [
        { at, actor: 'deer', do: 'flip' },
        { at, actor: 'deer', do: 'hop', amount: 3, dur: 0.22 },
        { at, actor: 'deer', do: 'moveTo', to: { x: DX + (i % 2 ? -3 : 3), y: DY }, dur: 0.2 },
      ]),
      { at: 4.24, actor: 'deer', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.1 },
      { at: 4.2, actor: 'deer', do: 'tilt', amount: 10, dur: 0.3 },
      ds(4.3, 'deer-dizzy'),
      { at: 4.3, actor: 'deer', do: 'squash', amount: 0.15, dur: 0.3 },
      ds(5.6, 'deer'),
      { at: 5.6, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.3 },
      ...fidget([6.0]),
      { at: 4.85, actor: 'deer', do: 'tilt', amount: -6, dur: 0.7 },
    ],
    fx: [
      { at: 1.3, kind: 'burst', x: P(0.7, 0.13).x - 2, y: P(0.7, 0.13).y - 2, emoji: '🎵', n: 3, scale: 0.7, dur: 0.6 },
      { at: 2.0, kind: 'pop', ...HEAD, emoji: '❗', dur: 0.6 },
      { at: 2.1, kind: 'sweat', ...HEAD, dx: 4, dur: 0.8 },
      { at: 4.4, kind: 'dizzy', x: DX - 6, y: 50, dur: 1.2 },
    ],
    camera: [
      ...baseFrame(6.8),
      // 推到角上：只看到光禿禿的樹枝
      zoom(0.1, 0.6, 1.75, 86, 36),
      zoom(1.8, 0.4, 1.4, 86, 50),
      { at: 4.3, dur: 0.3, do: 'shake', amount: 1 },
    ],
    cues: [
      { at: 1.25, sfx: 'tap' },
      { at: 1.4, sfx: 'blip' },
      { at: 2.0, sfx: 'boing' },
      { at: 2.2, say: '角好大！小鹿的頭上有樹！' },
      { at: 2.8, sfx: 'whoosh' },
      { at: 3.38, sfx: 'whoosh' },
      { at: 3.84, sfx: 'whoosh' },
      { at: 4.3, sfx: 'slide' },
      { at: 5.9, sfx: 'tap' },
    ],
  }),

  // 角上有果：啵啵啵，六顆蘋果長在角上；猴子跑來跳上角一顆一顆吃，最後一顆小鹿張嘴要接，被猴子搶走，咬到空氣；猴子跑掉，小鹿大哭（回到 W1）
  'on:果': scene({
    duration: 7.8,
    bg: BG,
    actors: [
      deer(),
      monkey({ x: 128, y: MG }, { hidden: true }),
      ...IDLE.apples.map((p, i) => apple(i, p, { hidden: true })),
    ],
    moves: [
      ...IDLE.apples.map((_, i): Move => ({ at: r1(0.15 + 0.11 * i), actor: `a${i}`, do: 'pop', dur: 0.25 })),
      ds(0.8, 'deer-happy'),
      ...grp(['deer', ...APPLES], { at: 0.85, do: 'hop', amount: 2.5, dur: 0.35 }),
      // 猴子跑來
      { at: 1.5, actor: 'monkey', do: 'enter', from: { x: 176, y: MG }, dur: 0.55, ease: 'out' },
      ...steps('monkey', 1.5, 0.55, 3, 2),
      { at: 2.1, actor: 'monkey', do: 'squash', amount: -0.2, dur: 0.2 },
      { at: 2.25, actor: 'monkey', do: 'moveTo', to: monkeyOn(P(0.66, 0.32)), arc: 12, dur: 0.5 },
      ...grp(['deer', ...APPLES], { at: 2.75, do: 'hop', amount: -1.2, dur: 0.25 }),
      ds(2.8, 'deer'),
      // 右邊三顆：一口一顆
      ...[[3, 3.0], [4, 3.35], [5, 3.7]].flatMap(([i, at]): Move[] => [
        { at, actor: `a${i}`, do: 'moveTo', to: mouthOf(monkeyOn(P(0.66, 0.32))), dur: 0.15 },
        { at: at + 0.15, actor: `a${i}`, do: 'vanish', dur: 0.06 },
        { at: at + 0.15, actor: 'monkey', do: 'squash', amount: 0.18, dur: 0.2 },
      ]),
      // 跳到左邊，再兩顆
      { at: 4.0, actor: 'monkey', do: 'moveTo', to: monkeyOn(P(0.34, 0.33)), arc: 6, dur: 0.35 },
      ...[[2, 4.4], [1, 4.75]].flatMap(([i, at]): Move[] => [
        { at, actor: `a${i}`, do: 'moveTo', to: mouthOf(monkeyOn(P(0.34, 0.33))), dur: 0.15 },
        { at: at + 0.15, actor: `a${i}`, do: 'vanish', dur: 0.06 },
        { at: at + 0.15, actor: 'monkey', do: 'squash', amount: 0.18, dur: 0.2 },
      ]),
      // 最後一顆掉下來：小鹿張嘴要接（停一下）——猴子撲下來搶走
      { at: 5.0, actor: 'a0', do: 'moveTo', to: { x: NOSE.x - 2, y: NOSE.y - 3 }, dur: 0.4, ease: 'in' },
      ds(5.05, 'deer-happy'),
      { at: 5.4, actor: 'deer', do: 'hop', amount: 1.5, dur: 0.25 },
      { at: 5.45, actor: 'monkey', do: 'moveTo', to: { x: NOSE.x - 6, y: NOSE.y - 6 }, dur: 0.25, ease: 'in' },
      { at: 5.7, actor: 'a0', do: 'vanish', dur: 0.06 },
      ds(5.75, 'deer-shock'),
      { at: 5.75, actor: 'deer', do: 'squash', amount: 0.25, dur: 0.25 },
      { at: 5.75, actor: 'monkey', do: 'moveTo', to: { x: 50, y: MG }, arc: 8, dur: 0.45, ease: 'out' },
      { at: 6.3, actor: 'monkey', do: 'hop', amount: 3, dur: 0.3 },
      { at: 6.7, actor: 'monkey', do: 'moveTo', to: { x: -24, y: MG }, dur: 0.55, ease: 'in' },
      ...steps('monkey', 6.7, 0.55, 3, 2),
      ds(6.2, 'deer-cry'),
      { at: 6.3, actor: 'deer', do: 'shake', amount: 0.6, dur: 0.6 },
      ds(7.2, 'deer'),
      { at: 7.2, actor: 'deer', do: 'hop', amount: 1.5, dur: 0.3 },
    ],
    fx: [
      { at: 0.9, kind: 'pop', ...HEAD, emoji: '😋', dur: 1.0 },
      { at: 2.15, kind: 'pop', actor: 'monkey', emoji: '❗', dur: 0.5 },
      { at: 3.2, kind: 'sweat', ...HEAD, dur: 1.0 },
      { at: 3.75, kind: 'pop', ...HEAD, dy: 4, emoji: '😟', dur: 1.0 },
      { at: 5.75, kind: 'burst', x: NOSE.x - 4, y: NOSE.y - 2, emoji: '💨', n: 4, scale: 0.7, dur: 0.4 },
      { at: 6.3, kind: 'pop', actor: 'monkey', emoji: '😆', dur: 0.9 },
      { at: 6.3, kind: 'burst', x: NOSE.x, y: NOSE.y - 4, emoji: '💧', n: 5, dur: 0.6 },
      { at: 6.8, kind: 'burst', x: NOSE.x, y: NOSE.y - 4, emoji: '💧', n: 4, dur: 0.6 },
    ],
    camera: [
      ...baseFrame(7.8),
      zoom(0.1, 0.5, 1.55, 86, 42),
      zoom(1.4, 0.5, 1.3, 98, 50),
      zoom(2.6, 0.4, 1.55, 86, 42),
      zoom(5.0, 0.3, 1.5, 76, 48),
      { at: 5.75, dur: 0.4, do: 'shake', amount: 1.2 },
      zoom(5.95, 0.5, 1.4, 80, 50),
    ],
    cues: [
      { at: 0.15, sfx: 'poof' },
      { at: 0.5, sfx: 'blip' },
      { at: 1.0, say: '好多果！猴子來吃了！' },
      { at: 2.25, sfx: 'boing' },
      { at: 3.15, sfx: 'gulp' },
      { at: 3.5, sfx: 'gulp' },
      { at: 3.85, sfx: 'gulp' },
      { at: 4.55, sfx: 'gulp' },
      { at: 4.9, sfx: 'gulp' },
      { at: 5.75, sfx: 'clink' },
      { at: 6.3, sfx: 'splash' },
    ],
  }),

  // 角上有燕：燕子在角上啵一聲做好泥巴窩，三隻小燕子張大嘴一直叫；燕子媽媽叼蟲回來，蟲掉在小鹿的鼻子上——哈啾！窩被噴飛，媽媽追著窩飛走（回到 W1）
  'on:燕': scene({
    duration: 7.8,
    bg: BG,
    actors: [
      deer(),
      nest(IDLE.nest, { hidden: true }),
      bird(birdBy(IDLE.nest), { hidden: true }),
      { id: 'worm', emoji: 'prop:caterpillar', x: -16, y: 20, size: 6, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.1, actor: 'bird', do: 'enter', from: { x: 178, y: 16 }, dur: 0.5, ease: 'out' },
      { at: 0.55, actor: 'nest', do: 'pop', dur: 0.3 },
      ...grp(['deer', 'nest'], { at: 0.6, do: 'hop', amount: -1, dur: 0.25 }),
      ...[1.0, 1.4, 1.8].map((at): Move => ({ at, actor: 'bird', do: 'hop', amount: 1.5, dur: 0.3 })),
      ...chirp([2.3, 2.6, 2.9, 3.2]).moves,
      // 吵死了
      ds(1.9, 'deer-happy'), // 角上有鳥窩，好開心
      ...grp(['deer', 'nest', 'bird'], { at: 2.6, do: 'hop', amount: 1.5, dur: 0.25 }),
      ds(3.4, 'deer'),
      // 媽媽去抓蟲
      { at: 3.2, actor: 'bird', do: 'flip' },
      { at: 3.2, actor: 'bird', do: 'moveTo', to: { x: 180, y: 10 }, dur: 0.5, ease: 'in' },
      { at: 3.75, actor: 'bird', do: 'flip' },
      { at: 3.9, actor: 'bird', do: 'moveTo', to: { x: -16, y: 20 }, dur: 0.01 },
      { at: 3.95, actor: 'bird', do: 'flip' },
      { at: 3.95, actor: 'worm', do: 'pop', dur: 0.05 },
      { at: 4.0, actor: 'bird', do: 'moveTo', to: { x: NOSE.x - 2, y: 34 }, dur: 0.55, ease: 'out' },
      { at: 4.0, actor: 'worm', do: 'moveTo', to: { x: NOSE.x - 5, y: 36 }, dur: 0.55, ease: 'out' },
      // 蟲沒丟準：掉在鼻子上
      { at: 4.6, actor: 'worm', do: 'moveTo', to: { x: NOSE.x, y: NOSE.y - 1 }, dur: 0.3, ease: 'in' },
      { at: 4.6, actor: 'worm', do: 'rotateTo', amount: 90, dur: 0.3 },
      { at: 4.7, actor: 'bird', do: 'moveTo', to: birdBy(IDLE.nest), arc: 4, dur: 0.4 },
      { at: 4.95, actor: 'worm', do: 'shake', amount: 0.6, dur: 0.5 },
      { at: 5.0, actor: 'bird', do: 'flip' },
      // 吸氣……哈啾！
      ...grp(['deer', 'nest', 'bird'], { at: 5.2, do: 'hop', amount: 2, dur: 0.45 }),
      ds(5.65, 'deer-shock'),
      { at: 5.65, actor: 'deer', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 5.65, actor: 'nest', do: 'moveTo', to: { x: 186, y: -4 }, arc: 10, dur: 0.8, ease: 'out' },
      { at: 5.65, actor: 'nest', do: 'spin', times: 2, dur: 0.8, pivot: 'center' },
      { at: 5.65, actor: 'worm', do: 'moveTo', to: { x: -16, y: 46 }, dur: 0.5, ease: 'out' },
      { at: 5.65, actor: 'worm', do: 'spin', times: -3, dur: 0.5 },
      { at: 5.8, actor: 'bird', do: 'flip' },
      { at: 5.8, actor: 'bird', do: 'moveTo', to: { x: 196, y: -10 }, dur: 0.8, ease: 'in' },
      ds(6.4, 'deer'),
      // 甩甩頭，鬆一口氣
      { at: 6.6, actor: 'deer', do: 'shake', amount: 1.2, dur: 0.4 },
      { at: 7.1, actor: 'deer', do: 'hop', amount: 2, dur: 0.3 },
      { at: 7.4, actor: 'deer', do: 'squash', amount: -0.05, dur: 0.4 },
    ],
    fx: [
      { at: 0.55, kind: 'burst', actor: 'nest', emoji: '🟤', n: 6, dy: 6, dur: 0.5 },
      { at: 0.85, kind: 'pop', ...HEAD, emoji: '❓', dur: 0.6 },
      ...chirp([2.3, 2.6, 2.9, 3.2]).fx,
      { at: 2.6, kind: 'sweat', ...HEAD, dur: 1.0 },
      { at: 4.95, kind: 'pop', ...HEAD, dy: 6, emoji: '😖', dur: 0.7 },
      { at: 5.65, kind: 'blow', x: NOSE.x - 2, y: NOSE.y, to: { x: 30, y: 60 }, dur: 0.5 },
      { at: 6.5, kind: 'sweat', ...HEAD, dur: 0.8 },
      { at: 7.1, kind: 'blow', x: NOSE.x - 2, y: NOSE.y, to: { x: 50, y: 62 }, dur: 0.5 },
    ],
    camera: [
      ...baseFrame(7.8),
      zoom(0.2, 0.5, 1.55, 90, 42),
      zoom(3.3, 0.4, 1.2, 84, 48),
      zoom(4.4, 0.4, 1.6, 82, 50),
      { at: 5.65, dur: 0.35, do: 'shake', amount: 1.6 },
      zoom(5.9, 0.4, 1.3, 96, 48),
    ],
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 0.55, sfx: 'plop' },
      { at: 0.9, say: '燕在角上有家了！' },
      { at: 2.3, sfx: 'blip' },
      { at: 2.9, sfx: 'blip' },
      { at: 3.25, sfx: 'whoosh' },
      { at: 4.0, sfx: 'whoosh' },
      { at: 4.85, sfx: 'tap' },
      { at: 5.65, sfx: 'achoo' },
      { at: 5.8, sfx: 'whoosh' },
    ],
  }),

  // 大家都來了！小鹿好累！——蘋果啵啵啵長回來，猴子跳上左角，燕子媽媽叼著窩飛回右角；角一沉，小鹿腳發抖大哭（W2）
  back: scene({
    duration: 6.6,
    bg: BG,
    actors: [
      deer(),
      monkey(IDLE.monkey, { hidden: true }),
      nest(IDLE.nest, { hidden: true }),
      bird(birdBy(IDLE.nest), { hidden: true }),
      ...IDLE.apples.map((p, i) => apple(i, p, { hidden: true })),
    ],
    moves: [
      ...IDLE.apples.map((_, i): Move => ({ at: r1(0.15 + 0.1 * i), actor: `a${i}`, do: 'pop', dur: 0.25 })),
      { at: 0.35, actor: 'monkey', do: 'enter', from: { x: -16, y: MG }, arc: 18, dur: 0.6, ease: 'out' },
      { at: 0.5, actor: 'nest', do: 'enter', from: { x: 184, y: 4 }, dur: 0.7, ease: 'out' },
      { at: 0.5, actor: 'bird', do: 'enter', from: { x: 193, y: -5 }, dur: 0.7, ease: 'out' },
      ...grp(['deer', ...ON_TOP], { at: 0.95, do: 'hop', amount: -1, dur: 0.2 }),
      ...grp(['deer', ...ON_TOP], { at: 1.2, do: 'hop', amount: -1, dur: 0.2 }),
      // 角一沉：好重
      ds(2.4, 'deer-cry'),
      ...moveAll(2.4, 0.25, placeOf(CRY)),
      ...tremble([2.8, 3.1, 3.4, 4.6, 5.8, 6.1], ON_TOP),
      ...chirp([3.3, 4.4, 5.5], 0).moves,
      // 猴子在上面蹦蹦跳：一落下，小鹿又被壓低一下
      ...[3.6, 4.9].flatMap((at): Move[] => [
        { at, actor: 'monkey', do: 'hop', amount: 5, dur: 0.35 },
        ...grp(['deer', ...ON_TOP.filter((id) => id !== 'monkey')], { at: at + 0.33, do: 'hop', amount: -2.5, dur: 0.3 }),
        { at: at + 0.33, actor: 'monkey', do: 'hop', amount: -2.5, dur: 0.3 },
      ]),
      { at: 1.75, actor: 'deer', do: 'squash', amount: 0.07, dur: 0.6 },
    ],
    fx: [
      { at: 1.0, kind: 'pop', ...HEAD, dy: 6, emoji: '❗', dur: 0.6 },
      { at: 2.45, kind: 'burst', x: NOSE.x, y: NOSE.y - 2, emoji: '💧', n: 5, dur: 0.6 },
      { at: 2.6, kind: 'sweat', x: DX, y: 50, dur: 1.4 },
      ...chirp([3.3, 4.4, 5.5], 0).fx,
      { at: 4.0, kind: 'sweat', ...HEAD, dur: 0.8 },
      { at: 4.2, kind: 'burst', x: NOSE.x, y: NOSE.y - 2, emoji: '💧', n: 4, dur: 0.6 },
      { at: 5.0, kind: 'pop', actor: 'monkey', emoji: '😆', dur: 0.9 },
      { at: 5.4, kind: 'burst', x: NOSE.x, y: NOSE.y - 2, emoji: '💧', n: 4, dur: 0.6 },
    ],
    camera: [...baseFrame(6.6), zoom(0.6, 0.6, 1.4, 86, 46), { at: 2.4, dur: 0.4, do: 'punch', amount: 0.12, to: { x: 84, y: 52 } }],
    cues: [
      { at: 0.15, sfx: 'poof' },
      { at: 0.35, sfx: 'whoosh' },
      { at: 0.95, sfx: 'boing' },
      { at: 1.3, say: '大家都來了！小鹿好累！' },
      { at: 2.4, sfx: 'deflate' },
      { at: 3.3, sfx: 'blip' },
      { at: 3.93, sfx: 'bonk' },
      { at: 5.23, sfx: 'bonk' },
    ],
  }),

  // 去耳裡：猴子、蘋果、燕子窩一個一個縮小鑽進右耳；耳朵腫得像扇子，裡面一直叫，他憋笑憋到——砰！全部噴出來，又掉回角上（回到 W2）
  'go:耳': scene({
    duration: 8.0,
    bg: BG,
    actors: loaded(),
    moves: (() => {
      const EAR = P(0.56, 0.45)
      const into = (id: string, at: number, dur: number, k: number): Move[] => [
        { at, actor: id, do: 'scaleTo', amount: k, dur },
        { at, actor: id, do: 'moveTo', to: EAR, arc: 5, dur, ease: 'in' },
        { at: r1(at + dur), actor: id, do: 'vanish', dur: 0.06 },
      ]
      /** 噴出來：在耳朵那裡 pop（大小重來）再飛回角上 */
      const out = (id: string, at: number, to: Vec, arc: number): Move[] => [
        { at, actor: id, do: 'pop', dur: 0.15 },
        { at, actor: id, do: 'moveTo', to, arc, dur: 0.55, ease: 'out' },
      ]
      return [
        // 站起來（角上的東西跟著回到站好的高度），大家排隊往右耳鑽
        ds(0.2, 'deer'),
        ...moveAll(0.2, 0.2, placeOf(IDLE)),
        ...into('monkey', 0.5, 0.55, 0.3),
        ...APPLES.flatMap((id, i) => into(id, r1(1.0 + 0.1 * i), 0.3, 0.4)),
        ...into('nest', 1.6, 0.4, 0.3),
        ...into('bird', 1.75, 0.35, 0.3),
        ds(2.1, 'deer-shock'),
        { at: 2.1, actor: 'deer', do: 'hop', amount: 3, dur: 0.3 },
        // 耳變大了
        ds(2.7, 'deer-ear'),
        { at: 2.7, actor: 'deer', do: 'scaleTo', amount: 0.92, dur: 0.01 },
        { at: 2.7, actor: 'deer', do: 'squash', amount: -0.15, dur: 0.3 },
        // 裡面一直叫、一直癢：憋笑
        ...[3.2, 3.55, 3.9, 4.25].map((at, i): Move => ({ at, actor: 'deer', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.3 })),
        { at: 4.6, actor: 'deer', do: 'shake', amount: 0.8, dur: 0.4 },
        // 憋不住——砰！
        { at: 5.0, actor: 'deer', do: 'squash', amount: -0.12, dur: 0.3 },
        ds(5.3, 'deer-shock'),
        { at: 5.3, actor: 'deer', do: 'scaleTo', amount: 1 / 0.92, dur: 0.01 },
        ...out('monkey', 5.35, CRY.monkey, 16),
        { at: 5.35, actor: 'monkey', do: 'spin', times: 1, dur: 0.55, pivot: 'center' },
        ...APPLES.flatMap((id, i) => out(id, r1(5.35 + 0.05 * i), CRY.apples[i], 10)),
        ...out('nest', 5.45, CRY.nest, 12),
        ...out('bird', 5.5, birdBy(CRY.nest), 14),
        ds(5.95, 'deer-cry'),
        ...chirp([6.9, 7.4]).moves,
        ...tremble([6.2, 6.5, 6.8, 7.4], ON_TOP),
      ]
    })(),
    fx: [
      { at: 0.5, kind: 'pop', ...HEAD, emoji: '❓', dur: 0.8 },
      { at: 2.15, kind: 'sweat', ...HEAD, dx: 4, dur: 0.6 },
      { at: 2.7, kind: 'burst', x: P(0.66, 0.33).x, y: P(0.66, 0.33).y, emoji: '✨', n: 6, dur: 0.6 },
      // 耳朵裡在叫
      ...[3.1, 3.5, 3.9, 4.3, 4.7].map((at): Fx => ({ at, kind: 'burst', x: P(0.72, 0.3).x, y: P(0.72, 0.3).y, emoji: '🎵', n: 3, scale: 0.8, dur: 0.5 })),
      { at: 3.5, kind: 'pop', ...HEAD, emoji: '😆', dur: 1.2 },
      { at: 5.3, kind: 'burst', x: P(0.56, 0.45).x, y: P(0.56, 0.45).y, n: 1, dur: 0.4 },
      { at: 6.0, kind: 'dizzy', actor: 'monkey', dur: 1.6 },
      { at: 6.1, kind: 'burst', x: NOSE.x, y: NOSE.y - 2, emoji: '💧', n: 5, dur: 0.6 },
      { at: 7.0, kind: 'burst', x: NOSE.x, y: NOSE.y - 2, emoji: '💧', n: 4, dur: 0.6 },
      ...chirp([6.9, 7.4]).fx,
    ],
    camera: [
      ...baseFrame(8.0),
      zoom(0.3, 0.5, 1.55, 88, 44),
      zoom(2.5, 0.4, 1.6, 92, 46),
      { at: 5.3, dur: 0.4, do: 'shake', amount: 2 },
      zoom(5.4, 0.5, 1.4, 86, 48),
    ],
    cues: [
      { at: 0.5, sfx: 'whoosh' },
      { at: 1.0, sfx: 'blip' },
      { at: 1.6, say: '耳裡太多了！耳變大了！' },
      { at: 2.1, sfx: 'plop' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.2, sfx: 'blip' },
      { at: 3.9, sfx: 'blip' },
      { at: 5.3, sfx: 'poof' },
      { at: 5.9, sfx: 'bonk' },
      { at: 7, sfx: 'bubble' },
    ],
  }),

  // 去林裡：啵啵啵，兩棵真的樹和一叢樹叢長出來（上面伸出幾根「樹枝」）；猴子、蘋果、燕子窩搬到真的樹上，小鹿好輕鬆，跳起來轉一圈（W3）
  'go:林': scene({
    duration: 6.6,
    bg: BG,
    actors: [
      tree1({ hidden: true }),
      tree2('prop:tree', { hidden: true }),
      dad({ hidden: true }),
      bush({ hidden: true }),
      ...loaded(),
    ],
    moves: [
      // pop 會把大小重來，所以同一刻再縮小，接著長大
      ...([['t2', 0.2], ['t1', 0.45], ['bush', 0.7], ['dad', 0.7]] as [string, number][]).flatMap(([id, at]): Move[] => [
        { at, actor: id, do: 'pop', dur: 0.2 },
        { at, actor: id, do: 'scaleTo', amount: 0.3, dur: 0.01 },
        { at: at + 0.05, actor: id, do: 'scaleTo', amount: 1 / 0.3, dur: 0.45, ease: 'back' },
      ]),
      // 搬家
      { at: 1.5, actor: 'monkey', do: 'moveTo', to: MONKEY_T2, arc: 14, dur: 0.6 },
      ...APPLES.map((id, i): Move => ({ at: r1(1.7 + 0.08 * i), actor: id, do: 'moveTo', to: { x: 30 + 4 * i, y: 46 - (i % 2) * 6 }, arc: 10, dur: 0.5 })),
      ...APPLES.map((id, i): Move => ({ at: r1(2.2 + 0.08 * i), actor: id, do: 'vanish', dur: 0.1 })),
      { at: 2.65, actor: 't2', do: 'swap', emoji: 'prop:apple-tree' },
      { at: 1.9, actor: 'nest', do: 'moveTo', to: NEST_T1, arc: 12, dur: 0.6 },
      { at: 1.95, actor: 'bird', do: 'moveTo', to: birdBy(NEST_T1), arc: 12, dur: 0.6 },
      // 好輕！
      ds(2.4, 'deer-happy'),
      { at: 2.4, actor: 'deer', do: 'hop', amount: 6, dur: 0.45 },
      { at: 3.1, actor: 'deer', do: 'hop', amount: 9, dur: 0.6 },
      { at: 3.1, actor: 'deer', do: 'spin', times: 1, dur: 0.6, pivot: 'center' },
      { at: 3.9, actor: 'deer', do: 'hop', amount: 4, dur: 0.35 },
      ds(4.5, 'deer'),
      // 跳累了，打個哈欠；看到右邊那棵「樹」：想去那裡休息
      { at: 4.6, actor: 'deer', do: 'squash', amount: -0.12, dur: 0.6 },
      { at: 5.2, actor: 'deer', do: 'flip' },
      { at: 5.3, actor: 'deer', do: 'hop', amount: 2, dur: 0.3 },
      ...fidget([5.9]),
      { at: 4.2, actor: 'monkey', do: 'hop', amount: 3, dur: 0.3 },
      ...chirp([3.4, 4.8, 5.9]).moves,
    ],
    fx: [
      { at: 0.25, kind: 'burst', x: T2.x, y: 60, emoji: '🍃', n: 6, dur: 0.6 },
      { at: 0.5, kind: 'burst', x: T1.x + 4, y: 60, emoji: '🍃', n: 6, dur: 0.6 },
      { at: 0.75, kind: 'burst', x: DDX, y: 58, emoji: '🍃', n: 6, dur: 0.6 },
      { at: 2.7, kind: 'burst', x: T2.x, y: 46, emoji: '✨', n: 6, dur: 0.6 },
      { at: 2.5, kind: 'pop', ...HEAD, dy: -6, emoji: '😆', dur: 1.2 },
      { at: 4.65, kind: 'blow', x: NOSE.x - 2, y: NOSE.y - 2, to: { x: 56, y: 50 }, dur: 0.5 },
      { at: 4.25, kind: 'pop', actor: 'monkey', emoji: '😋', dur: 0.8 },
      ...chirp([3.4, 4.8, 5.9]).fx,
      { at: 5.45, kind: 'bubble', x: DX + 16, y: 36, emoji: '💤', dur: 1.15 },
    ],
    camera: [BASE(-0.3, 0.01), WIDE(0.3, 0.6), WIDE(5.8)],
    cues: [
      { at: 0.2, sfx: 'poof' },
      { at: 0.45, sfx: 'poof' },
      { at: 0.7, sfx: 'poof' },
      { at: 0.9, say: '好多真的樹！大家都去了！' },
      { at: 1.5, sfx: 'whoosh' },
      { at: 2.4, sfx: 'cheer' },
      { at: 3.1, sfx: 'boing' },
      { at: 3.9, sfx: 'boing' },
    ],
  }),

  // 那不是樹！是鹿爸爸！——小鹿走到樹叢旁邊趴下休息，上面的樹枝動了；樹叢一炸開，是鹿爸爸！小鹿嚇一跳，爸爸低頭蹭他，小鹿開心跳
  dad: scene({
    duration: 7.0,
    bg: BG,
    actors: [
      tree1(), tree2(),
      dad(),
      bush(),
      nest(NEST_T1), bird(birdBy(NEST_T1)),
      monkey(MONKEY_T2),
      deer('deer', { flip: true }),
    ],
    moves: [
      { at: 0.3, actor: 'deer', do: 'moveTo', to: { x: 96, y: DY }, dur: 0.8 },
      ...steps('deer', 0.3, 0.8, 3),
      ds(1.4, 'deer-sleep'),
      { at: 1.4, actor: 'deer', do: 'squash', amount: 0.1, dur: 0.3 },
      // 樹枝動了
      { at: 2.0, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.35 },
      { at: 2.5, actor: 'dad', do: 'shake', amount: 0.9, dur: 0.35 },
      { at: 2.5, actor: 'bush', do: 'shake', amount: 0.6, dur: 0.35 },
      // 樹叢炸開
      { at: 2.95, actor: 'bush', do: 'vanish', dur: 0.1 },
      { at: 2.95, actor: 'dad', do: 'swap', emoji: 'prop:deer-dad', half: 'whole' },
      { at: 2.95, actor: 'dad', do: 'hop', amount: 3, dur: 0.35 },
      ds(3.0, 'deer-shock'),
      { at: 3.0, actor: 'deer', do: 'moveTo', to: { x: LX, y: DY }, arc: 6, dur: 0.4, ease: 'out' },
      { at: 3.1, actor: 'monkey', do: 'hop', amount: 3, dur: 0.3 },
      ds(3.7, 'deer'),
      // 爸爸低頭蹭蹭他
      { at: 4.0, actor: 'dad', do: 'tilt', amount: -10, dur: 0.8 },
      ds(4.4, 'deer-happy'),
      { at: 4.4, actor: 'deer', do: 'hop', amount: 5, dur: 0.4 },
      { at: 5.0, actor: 'deer', do: 'hop', amount: 4, dur: 0.35 },
      { at: 5.3, actor: 'dad', do: 'hop', amount: 2, dur: 0.35 },
      ds(5.9, 'deer'),
      ...fidget([6.2]),
      ...chirp([1.0, 3.2, 5.6]).moves,
    ],
    fx: [
      { at: 1.6, kind: 'zzz', x: 86, y: 56, dur: 1.2 },
      { at: 2.0, kind: 'pop', x: 86, y: 54, emoji: '❓', dur: 0.6 },
      { at: 2.95, kind: 'burst', x: DDX, y: 56, emoji: '🍃', n: 12, dur: 0.8 },
      { at: 3.05, kind: 'pop', x: LX + 16, y: 40, emoji: '❗', dur: 0.6 },
      { at: 3.2, kind: 'sweat', x: LX + 18, y: 44, dur: 0.8 },
      { at: 3.15, kind: 'pop', actor: 'monkey', emoji: '❗', dur: 0.5 },
      { at: 4.5, kind: 'burst', x: 100, y: 44, emoji: '💗', n: 6, dur: 0.9 },
      ...chirp([1.0, 3.2, 5.6]).fx,
    ],
    camera: [
      WIDE(-0.3, 0.01),
      zoom(1.2, 0.6, 1.3, 104, 46),
      { at: 2.95, dur: 0.4, do: 'shake', amount: 1.4 },
      WIDE(6.2, 0.5),
    ],
    cues: [
      { at: 1.4, sfx: 'plop' },
      { at: 2.0, sfx: 'rumble' },
      { at: 2.95, sfx: 'poof' },
      { at: 3.2, say: '那不是樹！是鹿爸爸！' },
      { at: 3.4, sfx: 'plop' },
      { at: 4.4, sfx: 'cheer' },
      { at: 5, sfx: 'boing' },
      { at: 5.65, sfx: 'tap' },
    ],
  }),

  // 大家都去爸爸的角上了！——猴子、燕子窩、蘋果都搬到爸爸更大的角上，小鹿好輕鬆；一顆蘋果掉在爸爸鼻子上，
  // 爸爸一個大噴嚏，全部又飛回小鹿的角上。爸爸笑翻，小鹿愣一下，也笑了
  end: scene({
    duration: 7.8,
    bg: BG,
    actors: (() => {
      const S = setOf('idle', LX, true)
      return [
        tree1(), tree2(),
        { ...dad(), half: undefined, cut: undefined },
        deer('deer', { x: LX, flip: true }),
        nest(NEST_T1), bird(birdBy(NEST_T1)),
        monkey(MONKEY_T2),
        ...S.apples.map((_, i) => apple(i, { x: 30 + 4 * i, y: 46 - (i % 2) * 6 }, { hidden: true })),
      ]
    })(),
    moves: (() => {
      const IDL = setOf('idle', LX, true)
      const CR = setOf('cry', LX, true)
      return [
        { at: 0.3, actor: 'monkey', do: 'moveTo', to: DAD_MONKEY, arc: 22, dur: 0.8 },
        { at: 0.6, actor: 'nest', do: 'moveTo', to: DAD_NEST, arc: 14, dur: 0.8 },
        { at: 0.65, actor: 'bird', do: 'flip' }, // 往右飛先翻面，到了再轉回來
        { at: 0.65, actor: 'bird', do: 'moveTo', to: birdBy(DAD_NEST), arc: 14, dur: 0.8 },
        { at: 1.45, actor: 'bird', do: 'flip' },
        { at: 0.9, actor: 't2', do: 'swap', emoji: 'prop:tree' },
        ...APPLES.flatMap((id, i): Move[] => [
          { at: 0.9, actor: id, do: 'pop', dur: 0.15 },
          { at: r1(0.95 + 0.08 * i), actor: id, do: 'moveTo', to: DAD_APPLES[i], arc: 14, dur: 0.6 },
        ]),
        ...grp(['dad', ...ON_TOP], { at: 1.8, do: 'hop', amount: -1, dur: 0.25 }),
        // 小鹿好輕鬆
        ds(2.0, 'deer-happy'),
        { at: 2.0, actor: 'deer', do: 'hop', amount: 5, dur: 0.4 },
        { at: 2.6, actor: 'deer', do: 'hop', amount: 4, dur: 0.35 },
        ...grp(['dad', ...ON_TOP], { at: 2.4, do: 'hop', amount: 1.5, dur: 0.35 }),
        // 一顆蘋果掉在爸爸鼻子上
        { at: 3.1, actor: 'a0', do: 'moveTo', to: { x: DAD_NOSE.x, y: DAD_NOSE.y - 2 }, dur: 0.3, ease: 'in' },
        { at: 3.4, actor: 'a0', do: 'hop', amount: 2, dur: 0.25 },
        ds(3.2, 'deer'),
        // 吸氣……哈啾！
        ...grp(['dad', ...ON_TOP], { at: 3.7, do: 'hop', amount: 2.5, dur: 0.5 }),
        { at: 4.2, actor: 'dad', do: 'squash', amount: 0.2, dur: 0.3 },
        { at: 4.2, actor: 'monkey', do: 'moveTo', to: CR.monkey, arc: 12, dur: 0.6 },
        { at: 4.2, actor: 'monkey', do: 'spin', times: -1, dur: 0.6, pivot: 'center' },
        { at: 4.25, actor: 'nest', do: 'moveTo', to: CR.nest, arc: 10, dur: 0.6 },
        { at: 4.3, actor: 'bird', do: 'moveTo', to: birdBy(CR.nest), arc: 10, dur: 0.6 },
        ...APPLES.map((id, i): Move => ({ at: r1(4.2 + 0.05 * i), actor: id, do: 'moveTo', to: CR.apples[i], arc: 8, dur: 0.55 })),
        ds(4.8, 'deer-cry'),
        ...tremble([5.0, 5.3, 5.6], ON_TOP),
        // 爸爸笑翻；小鹿也笑了（角回到站好的高度）
        { at: 5.0, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 },
        { at: 5.4, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 },
        ds(6.0, 'deer-happy'),
        ...moveAll(6.0, 0.25, placeOf(IDL)),
        ...grp(['deer', ...ON_TOP], { at: 6.4, do: 'hop', amount: 3, dur: 0.35 }),
        ...grp(['deer', ...ON_TOP], { at: 6.9, do: 'hop', amount: 2.5, dur: 0.35 }),
        { at: 6.6, actor: 'dad', do: 'hop', amount: 2, dur: 0.3 },
      ]
    })(),
    fx: [
      { at: 1.7, kind: 'pop', x: Q(0.2, 0.4).x - 4, y: 30, emoji: '😎', dur: 1.0 },
      { at: 2.1, kind: 'burst', x: LX, y: 36, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.4, kind: 'pop', x: DAD_NOSE.x - 10, y: 36, emoji: '😖', dur: 0.7 },
      { at: 4.2, kind: 'blow', x: DAD_NOSE.x - 3, y: DAD_NOSE.y, to: { x: 60, y: 44 }, dur: 0.5 },
      { at: 4.85, kind: 'pop', x: LX + 18, y: 44, emoji: '😑', dur: 1.0 },
      { at: 5.1, kind: 'pop', x: Q(0.2, 0.4).x - 4, y: 30, emoji: '😆', dur: 1.2 },
      { at: 6.1, kind: 'pop', x: LX + 18, y: 44, emoji: '😆', dur: 1.2 },
      { at: 6.4, kind: 'burst', x: 100, y: 40, emoji: '💗', n: 6, dur: 0.9 },
    ],
    camera: [WIDE(-0.3, 0.01), { at: 4.2, dur: 0.35, do: 'shake', amount: 1.5 }, zoom(4.6, 0.5, 1.25, 100, 46)],
    cues: [
      { at: 0.3, sfx: 'whoosh' },
      { at: 0.9, sfx: 'poof' },
      { at: 1.4, say: '大家都去爸爸的角上了！' },
      { at: 1.4, sfx: 'plop' },
      { at: 2, sfx: 'plop' },
      { at: 2.6, sfx: 'boing' },
      { at: 3.4, sfx: 'bonk' },
      { at: 4.2, sfx: 'achoo' },
      { at: 4.85, sfx: 'bonk' },
      { at: 5.0, sfx: 'cheer' },
    ],
  }),
}

export default scenes
