import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 大怪獸抱抱：大怪獸（hero:monster）走進草地，想和正在玩的小鴨、青蛙、烏龜一起玩。
// 他吸一大口氣大聲說你好——一陣大風，大家嚇得往左邊逃光，只有小鼠（hero:mouse）被吹得毛都亂了還站著。他好難過。
// 小鼠走過去揮手，比一根手指：我有辦法（W1）。
// 心：啵！他手上冒出一顆大愛心，越長越大，大家從左邊探頭、跑回來圍著抱他，他害羞到整隻變粉紅；大家回到原位（往下走）。
// 聞：他蹲下去、噗——放一個屁，一團煙把小鼠臭到變臉、整隻吹上天轉圈；大怪獸自己也被屁推得跳起來。
//   小鼠從天上掉下來趴扁、頭暈，爬起來捏鼻子，再比一根手指（回到 W1）。
// 想飛高高：鳥飛過去，大家在地上跳、想飛也飛不起來；小鼠指著大怪獸的角（W2）。
// 上：大家一個一個跳到他頭上，他把身體拉得好長好長，大家坐在角上像在雲裡，鳥從旁邊飛過；再縮回來，大家還在頭上（往下走）。
// 尖：小鼠和青蛙一屁股坐到兩支角尖上——砰！刺到屁股，咻地飛出畫面；小鴨和烏龜沒學乖也跳上去，也飛走。
//   大家一個一個從天上掉下來、趴的趴、縮進殼的縮進殼，頭暈；爬起來回原位（回到 W2）。
// 愛：大家從頭上溜下來，貼在他兩邊抱他，愛心一直冒，他又整隻變粉紅。
// 抱：他高興地張開手回抱——太大力了，大家被抱成扁扁的；他嚇一跳放開，大家彈回來頭暈，再一起笑。
//
// 站位（接戲靠這幾個數字）：大怪獸 x 102、size 44（比大家大兩倍多）；小鼠 x 64；烏龜 28、青蛙 40、小鴨 52（面向右）。
// W1（等他選「給大家＿」）：只有大怪獸 idle 和小鼠 know。W2（等他選「大家坐在他的角＿」）：大家都在地上原位，小鼠 point。
// 變粉紅：另一隻同位置、加了 tint 的大怪獸（monp），換的那一刻 vanish／pop。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
/** 晴天的草地 */
const BG = { top: '#8FD3FF', bottom: '#DDF4FF', floor: '#8CCB6A', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)

// —— 大怪獸
const MS = 44
const MX = 102
const MY = gy(MS)
/** 大怪獸圖上的 (u, v) 換成舞台座標（k 是放大／拉長的倍率：寬 kx、高 ky） */
const mp = (u: number, v: number, kx = 1, ky = 1): Vec => ({ x: r1(MX + (u - 0.5) * MS * kx), y: r1(77 + (v - 0.92) * MS * ky) })
const M = (pose: string) => `hero:monster/${pose}`
const PINK = 'hue-rotate(55deg) saturate(1.5) brightness(1.08)'
const mon = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'mon', emoji: M(pose), x: MX, y: MY, size: MS, ...more })
const monp = (pose = 'happy', more: Partial<Actor> = {}): Actor => ({ id: 'monp', emoji: M(pose), x: MX, y: MY, size: MS, tint: PINK, hidden: true, ...more })
const ms = (at: number, pose: string, id = 'mon'): Move => ({ at, actor: id, do: 'swap', emoji: M(pose) })
/** 變粉紅／變回來 */
const toPink = (at: number): Move[] => [{ at, actor: 'mon', do: 'vanish', dur: 0.05 }, { at, actor: 'monp', do: 'pop', dur: 0.2 }]
const toPurple = (at: number): Move[] => [{ at, actor: 'monp', do: 'vanish', dur: 0.05 }, { at, actor: 'mon', do: 'pop', dur: 0.2 }]
/** 頭頂（放符號） */
const HEAD = { x: MX + 12, y: 32 }
/** 兩支角尖（stuffed 那張；idle 只看得到左邊那支） */
const HORN_L = mp(0.31, 0.06)
const HORN_R = mp(0.65, 0.06)

// —— 小鼠與大家（都面向右）
const OS = 15
const OX = 64
const OY = gy(OS)
const O = (pose: string) => `hero:mouse/${pose}`
const os = (at: number, pose: string): Move => ({ at, actor: 'mouse', do: 'swap', emoji: O(pose) })
const mouse = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'mouse', emoji: O(pose), x: OX, y: OY, size: OS, flip: true, ...more })
const FR = [
  { id: 'turtle', emoji: 'prop:turtle', size: 15, x: 28 },
  { id: 'frog', emoji: 'prop:frog', size: 17, x: 40 },
  { id: 'duck', emoji: 'prop:duckling', size: 12, x: 52 },
]
const home = (id: string): Vec => {
  if (id === 'mouse') return { x: OX, y: OY }
  const f = FR.find((g) => g.id === id)!
  return { x: f.x, y: gy(f.size) }
}
const friends = (more: Partial<Actor> = {}): Actor[] => FR.map((f) => ({ id: f.id, emoji: f.emoji, x: f.x, y: gy(f.size), size: f.size, flip: true, ...more }))
const ALL = ['turtle', 'frog', 'duck', 'mouse']

// —— 頭上：大家坐的位置（大怪獸頭頂的弧線，腳底的 y）
const ON_HEAD: Record<string, { u: number; v: number }> = {
  turtle: { u: 0.1, v: 0.26 },
  mouse: { u: 0.36, v: 0.12 },
  duck: { u: 0.62, v: 0.12 },
  frog: { u: 0.9, v: 0.26 },
}
const onHead = (id: string, kx = 1, ky = 1): Vec => mp(ON_HEAD[id].u, ON_HEAD[id].v, kx, ky)
/** 拉長的倍率（stretchTo 0.7：寬 0.7、高 1／0.7） */
const SK = 0.7

// —— 抱：貼在他兩邊（左邊兩個面向右、右邊兩個面向左）
const HUG: Record<string, number> = { turtle: MX - 36, mouse: MX - 22, duck: MX + 22, frog: MX + 30 }
const hugAt = (id: string): Vec => ({ x: HUG[id], y: home(id).y })

// —— 難過：整隻垂下去（stretchTo：寬一點、矮一點）；頭上一朵下雨的烏雲；眼淚從兩眼輪流掉
const DROOP = 1.12
const CLOUD = { x: MX + 2, y: 33 }
const cloud = (more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: 'prop:cloud-dark', ...CLOUD, size: 20, float: true, ...more })
const TEARS = [3.6, 4.0, 4.4, 4.8, 5.2, 5.6, 6.0].map((at, i) => ({ id: `tear${i}`, at, side: i % 2 ? 1 : -1 }))
/** 眼淚從哪隻眼睛掉（oops 的眼睛，垂下去以後的位置） */
const tearFrom = (t: { side: number }): Vec => ({ x: r1(MX + t.side * 5), y: r1(77 + (0.32 - 0.92) * MS / DROOP) })

// —— 聞：煙停在小鼠鼻子前面，一抽一抽吸進去；吸完整隻變綠（另一隻加了 tint 的小鼠 mouseg）
const GREEN = 'sepia(0.7) hue-rotate(55deg) saturate(2.4)'
const NOSE: Vec = { x: OX + 5, y: 63 }
const GAS_AT: Vec = { x: OX + 16, y: 62 }
const SNIFF = [1.5, 1.85, 2.2]

// —— 抱扁：大家被圈到他肚子前面（畫在他前面），擠扁（寬、矮）；放開時再壓成紙片
const FRONT: Record<string, number> = { turtle: MX - 14, mouse: MX - 5, duck: MX + 4, frog: MX + 13 }
const front = (id: string): Vec => ({ x: FRONT[id], y: 66 })
const SQ = 1.7
const PAPER = 1.9
/** 放開時紙片先往兩邊彈開（壓得很薄、低過他的嘴，不蓋住他的臉） */
const FLING: Record<string, number> = { turtle: MX - 44, mouse: MX - 27, duck: MX + 26, frog: MX + 44 }

// —— 鏡頭
const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const BASE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.2, 80, 52)
const fixed = (): Cam[] => [BASE(-0.3, 0.01)]

const scenes: Scenes = {
  // 大怪獸想和大家玩。——大家在草地上跳來跳去；大怪獸從右邊走進來，張開手好想加入
  hi: scene({
    duration: 5.2,
    bg: BG,
    actors: [...friends({ flip: false }), mouse('idle'), mon('idle', { x: 186 })],
    moves: [
      ...[0.2, 0.9, 1.6, 2.3].flatMap((at, i): Move[] => [
        { at, actor: FR[i % 3].id, do: 'hop', amount: 5, dur: 0.4 },
        { at: r1(at + 0.35), actor: FR[(i + 1) % 3].id, do: 'hop', amount: 4, dur: 0.35 },
      ]),
      { at: 0.1, actor: 'mon', do: 'moveTo', to: { x: MX, y: MY }, dur: 1.3, ease: 'out' },
      ms(1.5, 'happy'),
      { at: 1.6, actor: 'mon', do: 'hop', amount: 4, dur: 0.4 },
      { at: 2.6, actor: 'mon', do: 'hop', amount: 3, dur: 0.35 },
      { at: 2.0, actor: 'mouse', do: 'tilt', amount: 6, dur: 0.5 },
      ms(3.4, 'idle'),
      { at: 3.6, actor: 'mon', do: 'squash', amount: -0.08, dur: 0.5 },
      { at: 4.2, actor: 'mon', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      { at: 1.4, kind: 'puff', actor: 'mon', dur: 0.5 },
      { at: 1.8, kind: 'bubble', x: MX - 6, y: 34, emoji: '⚽', scale: 1.3, dur: 1.6 },
      { at: 3.6, kind: 'pop', ...HEAD, emoji: '💕', dur: 1.0 },
    ],
    camera: fixed(),
    cues: [
      { at: 0.2, sfx: 'boing' },
      { at: 0.9, sfx: 'boing' },
      { at: 1.4, sfx: 'rumble' },
      { at: 1.6, say: '大怪獸想和大家玩。' },
      { at: 2.3, sfx: 'boing' },
      { at: 4.5, sfx: 'tap' },
    ],
  }),

  // 他說你好！大家都跑了！——吸一大口氣、大聲說你好：一陣大風，大家嚇得逃出畫面，只有小鼠被吹得抖抖抖還站著（冒 ❗）。
  // 他整隻垂下去，一朵下雨的烏雲飄到他頭上，大顆眼淚一顆一顆掉，慢慢左右搖；小鼠歪頭看他。烏雲留到下一頁
  run: scene({
    duration: 7.0,
    bg: BG,
    actors: [
      ...friends({ flip: false }),
      mouse('idle'),
      mon('idle'),
      ...TEARS.map((t) => ({ id: t.id, emoji: '💧', ...tearFrom(t), size: 6, float: true, hidden: true })),
      cloud({ hidden: true }),
    ],
    moves: [
      // 吸氣
      { at: 0.2, actor: 'mon', do: 'squash', amount: -0.15, dur: 0.6 },
      ...FR.map((f, i): Move => ({ at: r1(0.3 + 0.1 * i), actor: f.id, do: 'flip' })),
      // 你好！
      ms(0.85, 'roar'),
      { at: 0.85, actor: 'mon', do: 'shake', amount: 0.8, dur: 0.8 },
      ...FR.map((f, i): Move => ({ at: r1(0.95 + 0.05 * i), actor: f.id, do: 'hop', amount: 7, dur: 0.35 })),
      os(0.9, 'hold'),
      { at: 0.9, actor: 'mouse', do: 'shake', amount: 0.8, dur: 1.1 },
      { at: 0.95, actor: 'mouse', do: 'tilt', amount: -10, dur: 1.0 },
      // 大家都跑了
      ...FR.map((f, i): Move => ({ at: r1(1.5 + 0.08 * i), actor: f.id, do: 'flip' })),
      ...FR.map((f, i): Move => ({ at: r1(1.55 + 0.08 * i), actor: f.id, do: 'moveTo', to: { x: -24, y: gy(f.size) }, dur: 0.7, ease: 'in', anticipate: 3 })),
      // 小鼠還站著
      os(2.2, 'surprised'),
      { at: 2.25, actor: 'mouse', do: 'hop', amount: 4, dur: 0.3 },
      // 好難過：整隻垂下去
      ms(2.4, 'surprised'),
      { at: 2.4, actor: 'mon', do: 'tilt', amount: -8, dur: 0.7 },
      { at: 2.9, actor: 'mon', do: 'stretchTo', amount: DROOP, dur: 0.7, ease: 'out' },
      // 烏雲飄過來，下雨在他頭上
      { at: 2.7, actor: 'cloud', do: 'enter', from: { x: 186, y: CLOUD.y - 4 }, dur: 0.8, ease: 'out' },
      ...[3.6, 4.6, 5.6].map((at): Move => ({ at, actor: 'cloud', do: 'hop', amount: 1, dur: 0.4 })),
      // 眼淚一顆一顆掉
      ...TEARS.flatMap((t): Move[] => [
        { at: t.at, actor: t.id, do: 'pop', dur: 0.1 },
        { at: r1(t.at + 0.1), actor: t.id, do: 'moveTo', to: { x: tearFrom(t).x, y: 73 }, dur: 0.45, ease: 'in' },
        { at: r1(t.at + 0.55), actor: t.id, do: 'vanish', dur: 0.05 },
      ]),
      // 慢慢左右搖、嘆氣
      { at: 3.5, actor: 'mon', do: 'tilt', amount: -5, dur: 0.9 },
      { at: 4.5, actor: 'mon', do: 'tilt', amount: 5, dur: 0.9 },
      { at: 5.1, actor: 'mon', do: 'squash', amount: 0.08, dur: 0.5 },
      { at: 5.6, actor: 'mon', do: 'tilt', amount: -4, dur: 0.8 },
      // 小鼠歪頭看他
      os(3.4, 'idle'),
      { at: 3.8, actor: 'mouse', do: 'tilt', amount: 8, dur: 0.6 },
      os(4.8, 'ponder'),
      { at: 5.9, actor: 'mouse', do: 'tilt', amount: 6, dur: 0.6 },
      // 吸鼻子，抬一點頭
      { at: 6.3, actor: 'mon', do: 'stretchTo', amount: 1 / DROOP, dur: 0.5, ease: 'inOut' },
    ],
    fx: [
      { at: 0.9, kind: 'blow', x: MX - 12, y: 54, to: { x: 20, y: 56 }, dur: 1.0 },
      { at: 1.0, kind: 'blow', x: MX - 12, y: 60, to: { x: 20, y: 66 }, dur: 0.9 },
      ...FR.map((f, i): Fx => ({ at: r1(1.0 + 0.05 * i), kind: 'pop', x: f.x, y: 56, emoji: '❗', dur: 0.5 })),
      { at: 1.2, kind: 'sweat', x: OX, y: 52, dur: 0.6 },
      { at: 2.25, kind: 'pop', x: OX, y: 48, emoji: '❗', dur: 0.8 },
      ...[3.4, 3.9, 4.4, 4.9, 5.4, 5.9, 6.3].map((at): Fx => ({ at, kind: 'rain', x: CLOUD.x, y: CLOUD.y + 2, n: 5, dur: 0.9 })),
      { at: 4.0, kind: 'pop', x: OX, y: 48, emoji: '❓', dur: 0.8 },
      { at: 5.0, kind: 'pop', x: OX - 2, y: 48, emoji: '🥺', dur: 1.2 },
    ],
    camera: [...fixed(), { at: 0.85, dur: 0.6, do: 'shake', amount: 1.4 }, zoom(2.8, 0.8, 1.35, 90, 52)],
    cues: [
      { at: 0.85, sfx: 'rumble' },
      { at: 0.9, say: '他說你好！大家都跑了！' },
      { at: 1.55, sfx: 'whoosh' },
      { at: 2.25, sfx: 'blip' },
      { at: 3, sfx: 'whoosh' },
      { at: 3.4, sfx: 'splash' },
      { at: 4.15, sfx: 'plop' },
      { at: 4.95, sfx: 'plop' },
      { at: 5.75, sfx: 'plop' },
    ],
  }),

  // 只有小鼠沒有跑。——烏雲還在下，小鼠走過去揮手；大怪獸一看，嚇一跳，烏雲也嚇跑了；小鼠比一根手指：我有辦法（W1）
  mouse: scene({
    duration: 4.8,
    bg: BG,
    actors: [mouse('ponder'), mon('surprised'), cloud()],
    moves: [
      os(0.3, 'wave'),
      { at: 0.35, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 0.8, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(1.3, 'oops'),
      { at: 1.3, actor: 'mon', do: 'hop', amount: 4, dur: 0.35 },
      // 烏雲也嚇一跳，跑了
      { at: 1.4, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-scared' },
      { at: 1.4, actor: 'cloud', do: 'hop', amount: 3, dur: 0.3 },
      { at: 1.8, actor: 'cloud', do: 'moveTo', to: { x: 190, y: CLOUD.y - 6 }, dur: 0.6, ease: 'in' },
      ms(2.4, 'idle'),
      { at: 2.5, actor: 'mon', do: 'tilt', amount: -6, dur: 0.6 },
      os(3.0, 'know'),
      { at: 3.0, actor: 'mouse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 3.7, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.4 },
      { at: 3.9, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      { at: 0, kind: 'rain', x: CLOUD.x, y: CLOUD.y + 2, n: 8, dur: 0.9 },
      { at: 0.6, kind: 'rain', x: CLOUD.x, y: CLOUD.y + 2, n: 6, dur: 0.8 },
      { at: 0.4, kind: 'pop', x: OX, y: 48, emoji: '👋', dur: 0.9 },
      { at: 1.35, kind: 'pop', ...HEAD, emoji: '❗', dur: 0.7 },
      { at: 3.05, kind: 'pop', x: OX, y: 46, emoji: '💡', dur: 1.4 },
    ],
    camera: [zoom(-0.3, 0.01, 1.35, 90, 52), BASE(1.6, 0.6)],
    cues: [
      { at: 0.6, say: '只有小鼠沒有跑。' },
      { at: 1.3, sfx: 'boing' },
      { at: 1.8, sfx: 'whoosh' },
      { at: 3.0, sfx: 'blip' },
    ],
  }),

  // 一個大大的心！大家都來了！——啵！他手上冒出一顆愛心、越長越大；大家從左邊探頭、跑回來圍著抱他，他害羞到整隻變粉紅；大家回到原位
  'give:心': scene({
    duration: 7.6,
    bg: BG,
    actors: [
      ...friends({ x: -24, hidden: true }),
      mouse('know'),
      mon('idle'),
      monp('happy'),
      { id: 'heart', emoji: '❤️', x: MX - 6, y: 36, size: 10, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.2, actor: 'heart', do: 'pop', dur: 0.2 },
      ms(0.2, 'happy'),
      { at: 0.3, actor: 'heart', do: 'moveTo', to: { x: MX - 6, y: 30 }, dur: 0.6, ease: 'out' },
      { at: 0.3, actor: 'heart', do: 'scaleTo', amount: 2, dur: 0.6, ease: 'back' },
      ...[1.0, 1.5, 2.0, 2.5].map((at): Move => ({ at, actor: 'heart', do: 'squash', amount: 0.12, dur: 0.25 })),
      os(0.5, 'happy'),
      // 大家跑回來
      ...FR.flatMap((f, i): Move[] => [
        { at: r1(1.35 + 0.15 * i), actor: f.id, do: 'enter', from: { x: -24, y: gy(f.size) }, dur: 0.01 },
        { at: r1(1.4 + 0.15 * i), actor: f.id, do: 'moveTo', to: home(f.id), dur: 0.7, ease: 'out' },
      ]),
      // 愛心啵一聲散開，大家圍上去抱他
      { at: 3.0, actor: 'heart', do: 'vanish', dur: 0.1 },
      ...ALL.map((id, i): Move => ({ at: r1(3.1 + 0.08 * i), actor: id, do: 'moveTo', to: hugAt(id), arc: 6, dur: 0.45 })),
      ...['duck', 'frog'].map((id): Move => ({ at: 3.6, actor: id, do: 'flip' })),
      os(3.6, 'hug'),
      ...toPink(3.9),
      { at: 4.3, actor: 'monp', do: 'shake', amount: 0.7, dur: 0.6 },
      { at: 5.0, actor: 'monp', do: 'squash', amount: 0.1, dur: 0.4 },
      // 回到原位
      ...['duck', 'frog'].map((id): Move => ({ at: 5.6, actor: id, do: 'flip' })),
      ...ALL.map((id, i): Move => ({ at: r1(5.6 + 0.06 * i), actor: id, do: 'moveTo', to: home(id), arc: 4, dur: 0.5 })),
      os(5.7, 'happy'),
      ...toPurple(6.4),
      ms(6.4, 'happy'),
      { at: 6.9, actor: 'mon', do: 'hop', amount: 3, dur: 0.3 },
    ],
    fx: [
      { at: 0.2, kind: 'burst', x: MX - 6, y: 32, emoji: '✨', n: 8, dur: 0.7 },
      ...FR.map((f, i): Fx => ({ at: r1(2.0 + 0.15 * i), kind: 'pop', x: f.x, y: 56, emoji: '💕', dur: 0.6 })),
      { at: 3.0, kind: 'burst', x: MX - 6, y: 34, emoji: '💗', n: 10, dur: 0.9 },
      { at: 4.0, kind: 'burst', x: MX, y: 44, emoji: '💕', n: 8, dur: 1.0 },
      { at: 4.2, kind: 'pop', ...HEAD, emoji: '☺️', dur: 1.2 },
      { at: 6.4, kind: 'burst', x: MX, y: 50, emoji: '✨', n: 6, dur: 0.6 },
    ],
    camera: [...fixed(), zoom(3.0, 0.5, 1.35, MX - 6, 54), BASE(5.4, 0.5)],
    cues: [
      { at: 0.2, sfx: 'poof' },
      { at: 0.5, say: '一個大大的心！大家都來了！' },
      { at: 1.55, sfx: 'whoosh' },
      { at: 3.0, sfx: 'cheer' },
      { at: 3.55, sfx: 'plop' },
      { at: 3.9, sfx: 'blip' },
      { at: 5.75, sfx: 'whoosh' },
      { at: 6.4, sfx: 'clink' },
      { at: 6.9, sfx: 'boing' },
    ],
  }),

  // 小鼠聞到他的屁！飛走了！——他蹲下去，噗！一團煙，他自己被推得跳起來。鏡頭推近小鼠：他湊過去，鼻子一抽一抽把那團煙吸進去，
  // 停一拍……整隻變綠、眼睛轉圈，再被臭到轉著圈飛上天。大怪獸抬頭目送、捂臉，又偷偷放一個小的；小鼠從天上掉下來趴扁、頭暈，
  // 爬起來捏鼻子，再比一根手指（回到 W1）
  'give:聞': scene({
    duration: 8.0,
    bg: BG,
    actors: [
      mouse('know'),
      mouse('stinky', { id: 'mouseg', tint: GREEN, hidden: true }),
      mon('idle'),
      { id: 'gas', emoji: 'prop:smoke', x: MX - 18, y: 72, size: 16, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      // 蹲下去用力
      ms(0.2, 'oops'),
      { at: 0.2, actor: 'mon', do: 'squash', amount: 0.18, dur: 0.6 },
      { at: 0.5, actor: 'mon', do: 'shake', amount: 0.6, dur: 0.3 },
      // 噗！一團煙飄向小鼠
      ms(0.85, 'surprised'),
      { at: 0.85, actor: 'mon', do: 'hop', amount: 8, dur: 0.45 },
      { at: 0.85, actor: 'gas', do: 'pop', dur: 0.2 },
      { at: 0.95, actor: 'gas', do: 'moveTo', to: GAS_AT, dur: 0.8, ease: 'out' },
      // 湊過去聞：鼻子一抽一抽，把煙吸進去
      os(1.1, 'listen'),
      { at: 1.1, actor: 'mouse', do: 'tilt', amount: 6, dur: 0.5 },
      ...SNIFF.flatMap((at, i): Move[] => [
        { at, actor: 'mouse', do: 'squash', amount: -0.08, dur: 0.2 },
        { at, actor: 'gas', do: 'scaleTo', amount: 0.75, dur: 0.2 },
        { at, actor: 'gas', do: 'moveTo', to: { x: r1(GAS_AT.x - 2.5 * (i + 1)), y: r1(GAS_AT.y + 0.6 * (i + 1)) }, dur: 0.2 },
      ]),
      { at: 2.5, actor: 'gas', do: 'moveTo', to: NOSE, dur: 0.15, ease: 'in' },
      { at: 2.5, actor: 'gas', do: 'scaleTo', amount: 0.3, dur: 0.15 },
      { at: 2.65, actor: 'gas', do: 'vanish', dur: 0.05 },
      os(2.55, 'drool'),
      // 停一拍……變綠、眼睛轉圈
      { at: 3.2, actor: 'mouse', do: 'moveTo', to: { x: OX, y: -40 }, dur: 0.01 },
      { at: 3.2, actor: 'mouseg', do: 'pop', dur: 0.15 },
      { at: 3.3, actor: 'mouseg', do: 'shake', amount: 1, dur: 0.5 },
      { at: 3.8, actor: 'mouseg', do: 'swap', emoji: O('dizzy') },
      // 被臭到飛上天
      { at: 4.3, actor: 'mouseg', do: 'swap', emoji: O('slip') },
      { at: 4.3, actor: 'mouseg', do: 'moveTo', to: { x: 24, y: -24 }, arc: 10, dur: 0.8, ease: 'in' },
      { at: 4.3, actor: 'mouseg', do: 'spin', times: 2, dur: 0.8, pivot: 'center' },
      { at: 5.1, actor: 'mouseg', do: 'vanish', dur: 0.05 },
      // 大怪獸抬頭目送、捂臉，又偷偷放一個小的
      { at: 4.5, actor: 'mon', do: 'tilt', amount: -8, dur: 0.8 },
      ms(5.1, 'oops'),
      { at: 4.95, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.3 },
      { at: 5.2, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.3 },
      // 掉下來，趴扁
      os(5.45, 'fall'),
      { at: 5.45, actor: 'mouse', do: 'moveTo', to: { x: OX, y: -20 }, dur: 0.01 },
      { at: 5.5, actor: 'mouse', do: 'moveTo', to: { x: OX, y: OY }, dur: 0.45, ease: 'in' },
      os(5.95, 'flat'),
      ms(5.95, 'surprised'),
      { at: 5.95, actor: 'mon', do: 'hop', amount: 3, dur: 0.3 },
      // 爬起來捏鼻子，再比一根手指
      os(6.4, 'stinky'),
      { at: 6.4, actor: 'mouse', do: 'shake', amount: 0.6, dur: 0.4 },
      ms(6.6, 'oops'),
      os(7.1, 'know'),
      { at: 7.1, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(7.4, 'idle'),
      { at: 7.3, actor: 'mon', do: 'hop', amount: 2, dur: 0.3 },
      { at: 7.65, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.3 },
      { at: 7.5, actor: 'mouse', do: 'tilt', amount: 5, dur: 0.4 },
    ],
    fx: [
      { at: 0.5, kind: 'sweat', ...HEAD, dur: 0.5 },
      { at: 0.85, kind: 'burst', x: MX - 16, y: 68, emoji: 'prop:smoke', n: 1, scale: 1.8, dur: 0.6 },
      { at: 0.9, kind: 'stink', actor: 'gas', dur: 1.6 },
      // 嗅嗅：吸氣的線從煙飛進鼻子
      ...SNIFF.map((at, i): Fx => ({ at, kind: 'blow', x: r1(GAS_AT.x - 2.5 * i), y: GAS_AT.y, to: NOSE, n: 3, dur: 0.3 })),
      { at: 1.5, kind: 'pop', x: OX - 11, y: 57, emoji: '👃', scale: 1.6, dur: 1.2 },
      { at: 2.7, kind: 'pop', x: OX + 11, y: 55, emoji: '❓', dur: 0.5 },
      { at: 3.25, kind: 'pop', x: OX + 11, y: 58, emoji: '🤢', scale: 1.3, dur: 1.0 },
      { at: 3.3, kind: 'stink', x: OX, y: 58, dur: 1.0 },
      { at: 3.85, kind: 'dizzy', x: OX, y: 60, dur: 0.6 },
      { at: 4.3, kind: 'burst', x: OX, y: 66, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.6 },
      { at: 4.7, kind: 'pop', ...HEAD, emoji: '😳', dur: 0.8 },
      { at: 5.2, kind: 'burst', x: MX - 16, y: 68, emoji: 'prop:smoke', n: 1, scale: 1.4, dur: 0.7 },
      { at: 5.25, kind: 'stink', x: MX - 16, y: 62, dur: 0.9 },
      { at: 5.25, kind: 'pop', ...HEAD, emoji: '😅', dur: 0.8 },
      { at: 5.95, kind: 'burst', x: OX, y: 70, n: 1, dur: 0.4 },
      { at: 6.05, kind: 'dizzy', x: OX, y: 62, dur: 0.9 },
      { at: 7.15, kind: 'pop', x: OX, y: 46, emoji: '💡', dur: 0.8 },
    ],
    camera: [
      ...fixed(),
      { at: 0.85, dur: 0.4, do: 'shake', amount: 1.4 },
      zoom(1.0, 0.4, 1.7, 92, 85),
      zoom(4.15, 0.3, 1.05, 80, 45),
      BASE(5.35, 0.4),
      { at: 5.95, dur: 0.3, do: 'shake', amount: 1 },
    ],
    cues: [
      { at: 0.85, sfx: 'deflate' },
      { at: 1.5, sfx: 'blip' },
      { at: 1.85, sfx: 'whoosh' },
      { at: 1.9, say: '小鼠聞到他的屁！飛走了！' },
      { at: 2.7, sfx: 'blip' },
      { at: 3.2, sfx: 'poof' },
      { at: 4.3, sfx: 'whoosh' },
      { at: 5.2, sfx: 'deflate' },
      { at: 5.55, sfx: 'whoosh' },
      { at: 5.95, sfx: 'plop' },
    ],
  }),

  // 大家都想飛高高！——鳥從天上飛過，大家在地上一直跳、想飛也飛不起來；小鼠指著大怪獸的角（W2）
  want: scene({
    duration: 5.4,
    bg: BG,
    actors: [
      ...friends(),
      mouse('happy'),
      mon('happy'),
      { id: 'bird', emoji: 'prop:bird', x: -12, y: 26, size: 8, float: true, flip: true, hidden: true },
    ],
    moves: [
      { at: 0.2, actor: 'bird', do: 'enter', from: { x: -12, y: 26 }, dur: 0.01 },
      { at: 0.25, actor: 'bird', do: 'moveTo', to: { x: 180, y: 20 }, dur: 2.6, ease: 'linear' },
      ...[1.0, 1.7].flatMap((t): Move[] => FR.map((f, i): Move => ({ at: r1(t + 0.12 * i), actor: f.id, do: 'hop', amount: 7 + i, dur: 0.4 }))),
      { at: 1.2, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
      { at: 2.3, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
      os(1.0, 'jump'),
      { at: 1.0, actor: 'mouse', do: 'hop', amount: 7, dur: 0.4 },
      os(2.4, 'think'),
      ms(2.6, 'idle'),
      os(3.3, 'point'),
      { at: 3.3, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.9, actor: 'mon', do: 'tilt', amount: 6, dur: 0.6 },
    ],
    fx: [
      ...FR.map((f, i): Fx => ({ at: r1(2.3 + 0.1 * i), kind: 'sweat', x: f.x, y: 60, dur: 0.5 })),
      { at: 3.35, kind: 'pop', x: OX, y: 46, emoji: '💡', dur: 0.8 },
      { at: 3.6, kind: 'pop', x: HORN_L.x, y: HORN_L.y - 5, emoji: '❗', dur: 1.2 },
    ],
    camera: fixed(),
    cues: [
      { at: 1.0, sfx: 'boing' },
      { at: 1.1, say: '大家都想飛高高！' },
      { at: 1.7, sfx: 'boing' },
      { at: 3.3, sfx: 'blip' },
    ],
  }),

  // 坐在角上，好高好高！——大家一個一個跳到他頭上；他把身體拉得好長，大家在雲裡，鳥從旁邊飛過；再縮回來，大家還在頭上
  'sit:上': scene({
    duration: 7.6,
    bg: BG,
    actors: [
      ...friends(),
      mouse('point'),
      mon('idle'),
      { id: 'bird', emoji: 'prop:bird', x: -12, y: 20, size: 8, float: true, flip: true, hidden: true },
    ],
    moves: [
      ms(0.15, 'happy'),
      { at: 0.15, actor: 'mon', do: 'squash', amount: 0.15, dur: 0.4 },
      ...ALL.map((id, i): Move => ({ at: r1(0.2 + 0.2 * i), actor: id, do: 'moveTo', to: onHead(id), arc: 14, dur: 0.5 })),
      ...['duck', 'frog'].map((id): Move => ({ at: 1.2, actor: id, do: 'flip' })),
      os(1.0, 'happy'),
      // 拉長！
      { at: 1.6, actor: 'mon', do: 'stretchTo', amount: SK, dur: 0.9, ease: 'back' },
      ...ALL.map((id): Move => ({ at: 1.6, actor: id, do: 'moveTo', to: onHead(id, SK, 1 / SK), dur: 0.9, ease: 'back' })),
      { at: 2.6, actor: 'bird', do: 'enter', from: { x: -12, y: 22 }, dur: 0.01 },
      { at: 2.65, actor: 'bird', do: 'moveTo', to: { x: 180, y: 18 }, dur: 2.2, ease: 'linear' },
      ...ALL.map((id, i): Move => ({ at: r1(3.0 + 0.15 * i), actor: id, do: 'hop', amount: 3, dur: 0.3 })),
      ...ALL.map((id, i): Move => ({ at: r1(4.0 + 0.15 * i), actor: id, do: 'hop', amount: 3, dur: 0.3 })),
      { at: 4.2, actor: 'mon', do: 'tilt', amount: 4, dur: 0.8 },
      // 縮回來，大家還在頭上
      { at: 5.5, actor: 'mon', do: 'stretchTo', amount: 1 / SK, dur: 0.6, ease: 'inOut' },
      ...ALL.map((id): Move => ({ at: 5.5, actor: id, do: 'moveTo', to: onHead(id), dur: 0.6, ease: 'inOut' })),
      { at: 6.4, actor: 'mon', do: 'hop', amount: 2, dur: 0.3 },
      { at: 6.8, actor: 'mon', do: 'squash', amount: -0.05, dur: 0.7 },
      { at: 6.95, actor: 'mouse', do: 'hop', amount: 2, dur: 0.35 },
    ],
    fx: [
      { at: 1.0, kind: 'burst', x: MX, y: 40, emoji: '✨', n: 6, dur: 0.6 },
      { at: 2.0, kind: 'burst', x: MX, y: 16, emoji: '☁️', n: 5, scale: 1.2, dur: 1.6 },
      { at: 2.8, kind: 'pop', x: MX - 18, y: 14, emoji: '😆', dur: 1.2 },
      { at: 3.4, kind: 'burst', x: MX, y: 16, emoji: '⭐', n: 8, dur: 1.0 },
    ],
    camera: [...fixed(), zoom(1.5, 0.8, 1.05, 80, 45), BASE(5.4, 0.7)],
    cues: [
      { at: 0.2, sfx: 'boing' },
      { at: 0.7, sfx: 'plop' },
      { at: 1.6, sfx: 'slide' },
      { at: 1.9, say: '坐在角上，好高好高！' },
      { at: 3.0, sfx: 'cheer' },
      { at: 3.4, sfx: 'clink' },
      { at: 4, sfx: 'boing' },
      { at: 6.7, sfx: 'tap' },
      { at: 7.3, sfx: 'tap' },
    ],
  }),

  // 角尖好尖！大家都飛上天了！——鏡頭推近兩支角尖，一閃。小鼠跳上他的頭，用手指碰一下角尖——刺到，縮手；
  // 一退，一屁股坐到角尖上，砰！和同時跳上另一支角尖的青蛙一起咻地飛出畫面；小鴨和烏龜沒學乖也跳上去，也飛走。
  // 大怪獸抬頭找、天上一閃一閃，他舉手想接，大家一個一個掉下來都沒接到；爬起來回原位（回到 W2）
  'sit:尖': scene({
    duration: 8.0,
    bg: BG,
    actors: [...friends(), mouse('point'), mon('idle')],
    moves: [
      // 他低頭亮出兩支角（stuffed 這張兩支角最清楚）
      ms(0.1, 'stuffed'),
      { at: 0.1, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.3 },
      // 小鼠跳上頭，轉過去看角尖
      os(0.2, 'jump'),
      { at: 0.2, actor: 'mouse', do: 'moveTo', to: onHead('mouse'), arc: 14, dur: 0.5 },
      { at: 0.75, actor: 'mouse', do: 'flip' },
      os(0.75, 'point'),
      // 碰一下：刺到，縮手
      { at: 1.15, actor: 'mouse', do: 'moveTo', to: { x: r1(onHead('mouse').x - 1.5), y: onHead('mouse').y }, dur: 0.15 },
      os(1.35, 'hold'),
      { at: 1.35, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 1.35, actor: 'mouse', do: 'moveTo', to: onHead('mouse'), dur: 0.2 },
      // 一退……坐到角尖上；青蛙同時跳上另一支
      os(1.9, 'slip'),
      { at: 1.9, actor: 'mouse', do: 'moveTo', to: HORN_L, dur: 0.25, ease: 'in' },
      { at: 1.65, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
      { at: 1.65, actor: 'frog', do: 'moveTo', to: HORN_R, arc: 18, dur: 0.5 },
      { at: 2.15, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
      // 砰！刺到，飛出去
      os(2.15, 'scared'),
      { at: 2.2, actor: 'mouse', do: 'moveTo', to: { x: HORN_L.x - 6, y: -30 }, dur: 0.7, ease: 'in' },
      { at: 2.2, actor: 'frog', do: 'moveTo', to: { x: HORN_R.x + 6, y: -30 }, dur: 0.7, ease: 'in' },
      { at: 2.15, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.3 },
      // 小鴨、烏龜也跳上去
      { at: 2.95, actor: 'duck', do: 'moveTo', to: HORN_L, arc: 16, dur: 0.5 },
      { at: 3.0, actor: 'turtle', do: 'moveTo', to: HORN_R, arc: 22, dur: 0.5 },
      { at: 3.5, actor: 'duck', do: 'moveTo', to: { x: HORN_L.x - 4, y: -30 }, dur: 0.5, ease: 'out' },
      { at: 3.5, actor: 'turtle', do: 'moveTo', to: { x: HORN_R.x + 4, y: -30 }, dur: 0.5, ease: 'out' },
      { at: 3.5, actor: 'turtle', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
      { at: 3.5, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.3 },
      ms(3.6, 'surprised'),
      // 抬頭找，舉手想接
      ms(4.0, 'oops'),
      { at: 4.0, actor: 'mon', do: 'tilt', amount: -7, dur: 0.6 },
      { at: 4.6, actor: 'mon', do: 'tilt', amount: 7, dur: 0.6 },
      ms(4.3, 'happy'),
      // 一個一個掉下來，都沒接到
      ...ALL.flatMap((id, i): Move[] => {
        const at = r1(4.6 + 0.32 * i)
        return [
          { at, actor: id, do: 'moveTo', to: { x: home(id).x, y: -24 }, dur: 0.01 },
          { at: r1(at + 0.02), actor: id, do: 'moveTo', to: home(id), dur: 0.4, ease: 'in' },
        ]
      }),
      { at: 4.6, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
      { at: 4.9, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
      { at: 5.4, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
      { at: 5.25, actor: 'duck', do: 'swap', emoji: 'prop:duckling-dizzy' },
      { at: 5.56, actor: 'mouse', do: 'flip' },
      os(5.56, 'fall'),
      os(6.0, 'flat'),
      ...[5.05, 5.35, 5.65, 6.0].map((at): Move => ({ at, actor: 'mon', do: 'hop', amount: 2, dur: 0.25 })),
      ms(6.0, 'surprised'),
      // 爬起來，回原位
      { at: 6.5, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
      { at: 6.6, actor: 'duck', do: 'swap', emoji: 'prop:duckling' },
      os(6.7, 'point'),
      { at: 6.7, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(7.1, 'idle'),
      { at: 7.5, actor: 'frog', do: 'hop', amount: 2, dur: 0.3 },
      { at: 7.65, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.3 },
    ],
    fx: [
      // 角尖一閃：是尖的
      { at: 0.45, kind: 'burst', x: HORN_L.x, y: HORN_L.y - 1, emoji: '✨', n: 5, scale: 0.7, dur: 0.6 },
      { at: 0.45, kind: 'burst', x: HORN_R.x, y: HORN_R.y - 1, emoji: '✨', n: 5, scale: 0.7, dur: 0.6 },
      { at: 1.3, kind: 'burst', x: HORN_L.x, y: HORN_L.y, n: 1, scale: 0.5, dur: 0.3 },
      { at: 1.4, kind: 'pop', x: onHead('mouse').x, y: onHead('mouse').y - 17, emoji: '❗', dur: 0.6 },
      { at: 1.5, kind: 'sweat', x: onHead('mouse').x, y: onHead('mouse').y - 14, dur: 0.5 },
      { at: 2.1, kind: 'burst', x: HORN_L.x, y: HORN_L.y + 1, n: 1, dur: 0.4 },
      { at: 2.1, kind: 'burst', x: HORN_R.x, y: HORN_R.y + 1, n: 1, dur: 0.4 },
      { at: 3.45, kind: 'burst', x: HORN_L.x, y: HORN_L.y + 1, n: 1, dur: 0.4 },
      { at: 3.45, kind: 'burst', x: HORN_R.x, y: HORN_R.y + 1, n: 1, dur: 0.4 },
      { at: 4.0, kind: 'pop', ...HEAD, emoji: '❓', dur: 0.7 },
      // 天上一閃一閃
      { at: 4.3, kind: 'burst', x: 40, y: 12, emoji: '⭐', n: 4, scale: 0.8, dur: 0.6 },
      { at: 4.6, kind: 'burst', x: 66, y: 10, emoji: '⭐', n: 4, scale: 0.8, dur: 0.6 },
      { at: 5.02, kind: 'burst', x: 28, y: 70, n: 1, dur: 0.35 },
      { at: 6.0, kind: 'burst', x: OX, y: 70, n: 1, dur: 0.35 },
      { at: 5.7, kind: 'dizzy', x: 46, y: 58, dur: 1.0 },
      { at: 6.1, kind: 'dizzy', x: OX, y: 62, dur: 0.9 },
      { at: 6.2, kind: 'pop', ...HEAD, emoji: '😅', dur: 1.0 },
    ],
    camera: [
      ...fixed(),
      zoom(0.1, 0.5, 1.7, MX - 2, 44),
      zoom(2.2, 0.4, 1.05, 80, 45),
      zoom(2.85, 0.3, 1.6, MX, 44),
      zoom(3.55, 0.4, 1.05, 80, 45),
      BASE(6.2, 0.5),
    ],
    cues: [
      { at: 0.45, sfx: 'clink' },
      { at: 1.2, say: '角尖好尖！大家都飛上天了！' },
      { at: 1.3, sfx: 'tap' },
      { at: 2.1, sfx: 'bonk' },
      { at: 2.2, sfx: 'whoosh' },
      { at: 3.45, sfx: 'bonk' },
      { at: 3.55, sfx: 'whoosh' },
      { at: 4.65, sfx: 'whoosh' },
      { at: 5.02, sfx: 'plop' },
      { at: 6.0, sfx: 'plop' },
    ],
  }),

  // 大家都愛大怪獸！——大家從頭上溜下來，貼在他兩邊抱他，愛心一直冒，他又整隻變粉紅
  hug: scene({
    duration: 5.4,
    bg: BG,
    actors: [
      ...friends().map((a) => ({ ...a, ...onHead(a.id), flip: a.id === 'turtle' })),
      mouse('happy', { ...onHead('mouse') }),
      mon('idle'),
      monp('happy'),
    ],
    moves: [
      ...ALL.map((id, i): Move => ({ at: r1(0.2 + 0.12 * i), actor: id, do: 'moveTo', to: hugAt(id), arc: 8, dur: 0.5 })),
      os(0.8, 'hug'),
      ...toPink(1.3),
      { at: 1.8, actor: 'monp', do: 'shake', amount: 0.6, dur: 0.6 },
      ...ALL.map((id, i): Move => ({ at: r1(2.6 + 0.1 * i), actor: id, do: 'hop', amount: 2, dur: 0.3 })),
      { at: 2.4, actor: 'monp', do: 'hop', amount: 3, dur: 0.35 },
      { at: 3.4, actor: 'monp', do: 'squash', amount: 0.08, dur: 0.4 },
      { at: 4.2, actor: 'monp', do: 'tilt', amount: 5, dur: 0.6 },
    ],
    fx: [
      { at: 1.0, kind: 'burst', x: MX, y: 32, emoji: '💕', n: 10, dur: 1.0 },
      { at: 1.5, kind: 'pop', ...HEAD, emoji: '☺️', dur: 1.3 },
      { at: 2.6, kind: 'bubble', x: MX - 10, y: 34, emoji: '💗', scale: 1.3, dur: 2.0 },
      { at: 3.5, kind: 'burst', x: MX, y: 30, emoji: '💕', n: 8, dur: 1.0 },
    ],
    camera: [zoom(-0.3, 0.01, 1.05, 80, 45), zoom(0.3, 0.6, 1.3, MX, 54)],
    cues: [
      { at: 0.2, sfx: 'slide' },
      { at: 0.7, sfx: 'plop' },
      { at: 1.1, say: '大家都愛大怪獸！' },
      { at: 1.3, sfx: 'blip' },
      { at: 2.4, sfx: 'boing' },
      { at: 2.9, sfx: 'tap' },
    ],
  }),

  // 他抱大家，太大力了！——他張開手，把大家圈到肚子前面（大家畫在他前面）抱緊：整團被擠扁、眼睛凸出來、冒汗，
  // 他閉著眼幸福地左右搖；發現不對，嚇一跳放開——大家像紙片一樣飄下來，再啵一聲彈回原形，頭暈，最後一起笑
  end: scene({
    duration: 7.6,
    bg: BG,
    actors: [
      mon('happy', { hidden: true }),
      monp('happy', { hidden: false }),
      ...friends().map((a) => ({ ...a, ...hugAt(a.id), flip: a.id === 'turtle' })),
      mouse('hug', { ...hugAt('mouse') }),
    ],
    moves: [
      { at: 0.2, actor: 'monp', do: 'squash', amount: -0.12, dur: 0.4 },
      // 抱！大家被圈到肚子前面
      ...ALL.map((id): Move => ({ at: 0.6, actor: id, do: 'moveTo', to: front(id), dur: 0.3, ease: 'in' })),
      { at: 0.9, actor: 'monp', do: 'swap', emoji: M('stuffed') },
      { at: 0.9, actor: 'monp', do: 'squash', amount: 0.12, dur: 0.4 },
      // 擠扁
      ...ALL.map((id): Move => ({ at: 0.95, actor: id, do: 'stretchTo', amount: SQ, dur: 0.15 })),
      os(0.95, 'hold'),
      { at: 0.95, actor: 'duck', do: 'swap', emoji: 'prop:duckling-shock' },
      // 幸福地左右搖（大家跟著晃）
      ...[[1.3, -6, -2], [2.0, 6, 2], [2.7, -5, -1.5]].flatMap(([at, deg, dx]): Move[] => [
        { at, actor: 'monp', do: 'tilt', amount: deg, dur: 0.65 },
        ...ALL.map((id): Move => ({ at, actor: id, do: 'moveTo', to: { x: r1(front(id).x + dx), y: front(id).y }, dur: 0.3 })),
      ]),
      ...ALL.map((id, i): Move => ({ at: r1(1.4 + 0.1 * i), actor: id, do: 'shake', amount: 0.8, dur: 1.4 })),
      // 發現不對，放開
      ...toPurple(3.4),
      ms(3.4, 'surprised'),
      { at: 3.4, actor: 'mon', do: 'hop', amount: 4, dur: 0.35 },
      // 大家像紙片一樣飄下來
      ...ALL.map((id): Move => ({ at: 3.5, actor: id, do: 'stretchTo', amount: PAPER / SQ, dur: 0.15 })),
      os(3.5, 'flat'),
      ...ALL.map((id): Move => ({ at: 3.55, actor: id, do: 'moveTo', to: { x: FLING[id], y: 63 }, dur: 0.35, ease: 'out' })),
      ...ALL.map((id): Move => ({ at: 3.9, actor: id, do: 'moveTo', to: hugAt(id), dur: 1.1, ease: 'linear' })),
      ...ALL.flatMap((id, i): Move[] => [
        { at: 3.9, actor: id, do: 'tilt', amount: i % 2 ? 18 : -18, dur: 0.55 },
        { at: 4.45, actor: id, do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.55 },
      ]),
      // 啵！彈回原形
      ...ALL.map((id): Move => ({ at: 5.05, actor: id, do: 'stretchTo', amount: 1 / PAPER, dur: 0.4, ease: 'elastic' })),
      os(5.05, 'dizzy'),
      { at: 5.05, actor: 'duck', do: 'swap', emoji: 'prop:duckling-dizzy' },
      ms(5.2, 'oops'),
      // 一起笑
      os(6.0, 'laugh'),
      { at: 6.0, actor: 'duck', do: 'swap', emoji: 'prop:duckling' },
      ms(6.1, 'happy'),
      ...ALL.map((id, i): Move => ({ at: r1(6.2 + 0.1 * i), actor: id, do: 'hop', amount: 4, dur: 0.35 })),
      { at: 6.3, actor: 'mon', do: 'hop', amount: 4, dur: 0.4 },
    ],
    fx: [
      { at: 0.95, kind: 'burst', x: MX, y: 62, n: 1, dur: 0.4 },
      { at: 1.1, kind: 'pop', x: MX - 28, y: 52, emoji: '😵', dur: 2.0 },
      { at: 1.2, kind: 'pop', x: MX + 28, y: 52, emoji: '😖', dur: 1.9 },
      { at: 1.3, kind: 'pop', ...HEAD, emoji: '☺️', dur: 1.8 },
      { at: 1.5, kind: 'sweat', x: MX - 22, y: 60, dur: 0.7 },
      { at: 2.2, kind: 'sweat', x: MX + 22, y: 60, dur: 0.7 },
      { at: 1.8, kind: 'burst', x: MX + 10, y: 30, emoji: '💕', n: 6, dur: 0.8 },
      { at: 2.8, kind: 'burst', x: MX - 10, y: 30, emoji: '💕', n: 6, dur: 0.8 },
      { at: 3.45, kind: 'pop', ...HEAD, emoji: '❗', dur: 0.6 },
      { at: 5.1, kind: 'burst', x: MX - 28, y: 62, emoji: '✨', n: 5, dur: 0.5 },
      { at: 5.1, kind: 'burst', x: MX + 26, y: 62, emoji: '✨', n: 5, dur: 0.5 },
      { at: 5.3, kind: 'dizzy', x: MX - 26, y: 60, dur: 0.8 },
      { at: 5.3, kind: 'dizzy', x: MX + 26, y: 60, dur: 0.8 },
      { at: 5.3, kind: 'sweat', ...HEAD, dur: 0.6 },
      { at: 6.2, kind: 'burst', x: MX, y: 34, emoji: '💕', n: 8, dur: 1.0 },
      { at: 6.3, kind: 'pop', x: MX - 26, y: 50, emoji: '😆', dur: 1.1 },
    ],
    camera: [zoom(-0.3, 0.01, 1.3, MX, 54), zoom(0.6, 0.4, 1.55, MX, 56), { at: 0.95, dur: 0.35, do: 'punch', amount: 0.12 }, zoom(3.4, 0.4, 1.3, MX, 54)],
    cues: [
      { at: 0.95, sfx: 'crack' },
      { at: 1.1, say: '他抱大家，太大力了！' },
      { at: 3.4, sfx: 'boing' },
      { at: 3.55, sfx: 'whoosh' },
      { at: 5.05, sfx: 'boing' },
      { at: 6.1, sfx: 'cheer' },
      { at: 6.5, sfx: 'boing' },
    ],
  }),
}


export default scenes
