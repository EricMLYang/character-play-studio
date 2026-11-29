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
/** 兩支角尖 */
const HORN_L = mp(0.27, 0.04)
const HORN_R = mp(0.75, 0.04)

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
      { at: 1.4, sfx: 'rumble' },
      { at: 1.6, say: '大怪獸想和大家玩。' },
    ],
  }),

  // 他說你好！大家都跑了！——吸一大口氣、大聲說你好：一陣大風，大家嚇得逃出畫面，只有小鼠被吹得抖抖抖還站著；他好難過
  run: scene({
    duration: 6.0,
    bg: BG,
    actors: [...friends({ flip: false }), mouse('idle'), mon('idle')],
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
      // 大家都跑了
      ...FR.map((f, i): Move => ({ at: r1(1.5 + 0.08 * i), actor: f.id, do: 'flip' })),
      ...FR.map((f, i): Move => ({ at: r1(1.55 + 0.08 * i), actor: f.id, do: 'moveTo', to: { x: -24, y: gy(f.size) }, dur: 0.7, ease: 'in', anticipate: 3 })),
      os(2.1, 'surprised'),
      // 好難過
      ms(2.4, 'oops'),
      { at: 2.6, actor: 'mon', do: 'tilt', amount: -8, dur: 1.2 },
      { at: 3.4, actor: 'mon', do: 'squash', amount: 0.08, dur: 0.6 },
      os(3.3, 'idle'),
      { at: 4.3, actor: 'mon', do: 'tilt', amount: 6, dur: 1.0 },
    ],
    fx: [
      { at: 0.9, kind: 'blow', x: MX - 12, y: 54, to: { x: 20, y: 56 }, dur: 1.0 },
      { at: 1.0, kind: 'blow', x: MX - 12, y: 60, to: { x: 20, y: 66 }, dur: 0.9 },
      ...FR.map((f, i): Fx => ({ at: r1(1.0 + 0.05 * i), kind: 'pop', x: f.x, y: 56, emoji: '❗', dur: 0.5 })),
      { at: 1.2, kind: 'sweat', x: OX, y: 52, dur: 0.6 },
      { at: 2.4, kind: 'pop', x: OX - 2, y: 50, emoji: '❓', dur: 0.8 },
      { at: 2.7, kind: 'sweat', ...HEAD, dur: 0.8 },
      { at: 3.6, kind: 'bubble', x: MX - 8, y: 34, emoji: '😢', scale: 1.3, dur: 1.8 },
    ],
    camera: [...fixed(), { at: 0.85, dur: 0.6, do: 'shake', amount: 1.4 }],
    cues: [
      { at: 0.85, sfx: 'rumble' },
      { at: 0.9, say: '他說你好！大家都跑了！' },
      { at: 1.55, sfx: 'whoosh' },
    ],
  }),

  // 只有小鼠沒有跑。——小鼠走過去揮手；大怪獸一看，嚇一跳；小鼠比一根手指：我有辦法（W1）
  mouse: scene({
    duration: 4.6,
    bg: BG,
    actors: [mouse('idle'), mon('oops')],
    moves: [
      os(0.3, 'wave'),
      { at: 0.35, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 0.8, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(1.3, 'surprised'),
      { at: 1.3, actor: 'mon', do: 'hop', amount: 4, dur: 0.35 },
      ms(2.4, 'idle'),
      { at: 2.5, actor: 'mon', do: 'tilt', amount: -6, dur: 0.6 },
      os(3.0, 'know'),
      { at: 3.0, actor: 'mouse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 3.7, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.4 },
      { at: 3.9, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      { at: 0.4, kind: 'pop', x: OX, y: 48, emoji: '👋', dur: 0.9 },
      { at: 1.35, kind: 'pop', ...HEAD, emoji: '❗', dur: 0.7 },
      { at: 3.05, kind: 'pop', x: OX, y: 46, emoji: '💡', dur: 1.4 },
    ],
    camera: fixed(),
    cues: [
      { at: 0.6, say: '只有小鼠沒有跑。' },
      { at: 1.3, sfx: 'boing' },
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
      { at: 3.0, sfx: 'cheer' },
      { at: 3.9, sfx: 'blip' },
    ],
  }),

  // 小鼠聞到他的屁！飛走了！——他蹲下去，噗！一團煙，他自己被推得跳起來；小鼠一聞，臭到變臉，整隻被吹上天轉圈；
  // 小鼠從天上掉下來趴扁、頭暈，爬起來捏鼻子，再比一根手指（回到 W1）
  'give:聞': scene({
    duration: 7.1,
    bg: BG,
    actors: [mouse('know'), mon('idle')],
    moves: [
      // 蹲下去用力
      ms(0.2, 'oops'),
      { at: 0.2, actor: 'mon', do: 'squash', amount: 0.18, dur: 0.6 },
      { at: 0.5, actor: 'mon', do: 'shake', amount: 0.6, dur: 0.3 },
      // 噗！
      ms(0.85, 'surprised'),
      { at: 0.85, actor: 'mon', do: 'hop', amount: 8, dur: 0.45 },
      // 小鼠一聞：臭！
      os(1.0, 'think'),
      { at: 1.0, actor: 'mouse', do: 'tilt', amount: 8, dur: 0.4 },
      os(1.5, 'stinky'),
      { at: 1.5, actor: 'mouse', do: 'shake', amount: 1, dur: 0.5 },
      // 吹上天
      os(2.1, 'scared'),
      { at: 2.1, actor: 'mouse', do: 'moveTo', to: { x: 24, y: -20 }, arc: 10, dur: 0.8, ease: 'in' },
      { at: 2.1, actor: 'mouse', do: 'spin', times: 2, dur: 0.8, pivot: 'center' },
      ms(2.6, 'oops'),
      { at: 2.7, actor: 'mon', do: 'tilt', amount: -6, dur: 0.6 },
      // 掉下來，趴扁
      os(3.2, 'fall'),
      { at: 3.2, actor: 'mouse', do: 'moveTo', to: { x: OX, y: -20 }, dur: 0.01 },
      { at: 3.3, actor: 'mouse', do: 'moveTo', to: { x: OX, y: OY }, dur: 0.5, ease: 'in' },
      os(3.8, 'flat'),
      { at: 3.8, actor: 'mon', do: 'hop', amount: 3, dur: 0.3 },
      ms(3.8, 'surprised'),
      // 爬起來捏鼻子，再比一根手指
      os(4.8, 'stinky'),
      ms(5.1, 'oops'),
      { at: 5.1, actor: 'mon', do: 'squash', amount: 0.08, dur: 0.4 },
      os(5.9, 'know'),
      { at: 5.9, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(6.2, 'idle'),
    ],
    fx: [
      { at: 0.5, kind: 'sweat', ...HEAD, dur: 0.5 },
      { at: 0.85, kind: 'burst', x: MX - 16, y: 70, emoji: 'prop:smoke', n: 1, scale: 2.6, dur: 1.0 },
      { at: 0.9, kind: 'stink', actor: 'mon', dur: 2.0 },
      { at: 1.0, kind: 'blow', x: MX - 18, y: 68, to: { x: OX - 4, y: 62 }, dur: 0.8 },
      { at: 1.6, kind: 'pop', x: OX, y: 46, emoji: '🤢', dur: 0.8 },
      { at: 2.1, kind: 'burst', x: OX, y: 64, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.6 },
      { at: 2.9, kind: 'pop', ...HEAD, emoji: '😳', dur: 1.0 },
      { at: 3.8, kind: 'burst', x: OX, y: 70, n: 1, dur: 0.4 },
      { at: 3.9, kind: 'dizzy', x: OX, y: 62, dur: 0.9 },
      { at: 4.3, kind: 'sweat', ...HEAD, dur: 0.6 },
      { at: 5.95, kind: 'pop', x: OX, y: 46, emoji: '💡', dur: 0.9 },
    ],
    camera: [...fixed(), { at: 0.85, dur: 0.4, do: 'shake', amount: 1.4 }, zoom(2.2, 0.5, 1.05, 80, 45), BASE(3.6, 0.4), { at: 3.8, dur: 0.3, do: 'shake', amount: 1 }],
    cues: [
      { at: 0.85, sfx: 'deflate' },
      { at: 1.3, say: '小鼠聞到他的屁！飛走了！' },
      { at: 2.1, sfx: 'whoosh' },
      { at: 3.8, sfx: 'plop' },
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
      { id: 'bird', emoji: '🐦', x: -12, y: 26, size: 8, float: true, flip: true, hidden: true },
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
      { id: 'bird', emoji: '🐦', x: -12, y: 20, size: 8, float: true, flip: true, hidden: true },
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
      { at: 1.6, sfx: 'slide' },
      { at: 1.9, say: '坐在角上，好高好高！' },
      { at: 3.0, sfx: 'cheer' },
    ],
  }),

  // 角尖好尖！大家都飛上天了！——小鼠和青蛙一屁股坐到角尖上，砰！刺到，咻地飛出畫面；小鴨和烏龜也跳上去，也飛走。
  // 大家一個一個從天上掉下來，趴的趴、縮進殼的縮進殼，頭暈；爬起來回原位（回到 W2）
  'sit:尖': scene({
    duration: 7.5,
    bg: BG,
    actors: [...friends(), mouse('point'), mon('idle')],
    moves: [
      // 小鼠、青蛙坐上角尖
      os(0.15, 'jump'),
      { at: 0.15, actor: 'mouse', do: 'moveTo', to: HORN_L, arc: 14, dur: 0.5 },
      { at: 0.2, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
      { at: 0.2, actor: 'frog', do: 'moveTo', to: HORN_R, arc: 18, dur: 0.5 },
      { at: 0.7, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
      // 砰！刺到，飛出去
      os(0.8, 'scared'),
      { at: 0.85, actor: 'mouse', do: 'moveTo', to: { x: HORN_L.x - 6, y: -30 }, dur: 0.7, ease: 'in' },
      { at: 0.85, actor: 'frog', do: 'moveTo', to: { x: HORN_R.x + 6, y: -30 }, dur: 0.7, ease: 'in' },
      ms(0.85, 'surprised'),
      { at: 0.85, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.3 },
      // 小鴨、烏龜也跳上去
      { at: 1.6, actor: 'duck', do: 'moveTo', to: HORN_L, arc: 16, dur: 0.5 },
      { at: 1.7, actor: 'turtle', do: 'moveTo', to: HORN_R, arc: 22, dur: 0.5 },
      { at: 2.2, actor: 'duck', do: 'moveTo', to: { x: HORN_L.x - 4, y: -30 }, dur: 0.5, ease: 'out' },
      { at: 2.2, actor: 'turtle', do: 'moveTo', to: { x: HORN_R.x + 4, y: -30 }, dur: 0.5, ease: 'out' },
      { at: 2.2, actor: 'turtle', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
      { at: 2.2, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.3 },
      ms(2.8, 'oops'),
      { at: 2.9, actor: 'mon', do: 'tilt', amount: -6, dur: 0.8 },
      // 一個一個掉下來
      ...ALL.flatMap((id, i): Move[] => {
        const at = r1(3.4 + 0.35 * i)
        return [
          { at, actor: id, do: 'moveTo', to: { x: home(id).x, y: -24 }, dur: 0.01 },
          { at: r1(at + 0.02), actor: id, do: 'moveTo', to: home(id), dur: 0.4, ease: 'in' },
        ]
      }),
      { at: 3.4, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
      { at: 3.75, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
      { at: 4.2, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
      { at: 4.1, actor: 'duck', do: 'swap', emoji: 'prop:duckling-dizzy' },
      os(4.45, 'flat'),
      ms(4.9, 'surprised'),
      // 爬起來，回原位
      { at: 5.9, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
      { at: 6.0, actor: 'duck', do: 'swap', emoji: 'prop:duckling' },
      os(6.1, 'point'),
      { at: 6.1, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(6.5, 'idle'),
    ],
    fx: [
      { at: 0.75, kind: 'burst', x: HORN_L.x, y: HORN_L.y + 1, n: 1, dur: 0.4 },
      { at: 0.75, kind: 'burst', x: HORN_R.x, y: HORN_R.y + 1, n: 1, dur: 0.4 },
      { at: 0.9, kind: 'pop', x: MX - 22, y: 30, emoji: '❗', dur: 0.6 },
      { at: 2.15, kind: 'burst', x: HORN_L.x, y: HORN_L.y + 1, n: 1, dur: 0.4 },
      { at: 2.15, kind: 'burst', x: HORN_R.x, y: HORN_R.y + 1, n: 1, dur: 0.4 },
      { at: 3.0, kind: 'sweat', ...HEAD, dur: 0.7 },
      { at: 3.85, kind: 'burst', x: 28, y: 70, n: 1, dur: 0.35 },
      { at: 4.85, kind: 'burst', x: OX, y: 70, n: 1, dur: 0.35 },
      { at: 4.7, kind: 'dizzy', x: 46, y: 58, dur: 1.0 },
      { at: 4.9, kind: 'dizzy', x: OX, y: 62, dur: 0.9 },
      { at: 5.0, kind: 'pop', ...HEAD, emoji: '😅', dur: 1.0 },
    ],
    camera: [...fixed(), zoom(0.3, 0.4, 1.6, MX, 44), zoom(0.95, 0.4, 1.05, 80, 45), zoom(1.5, 0.3, 1.6, MX, 44), zoom(2.3, 0.4, 1.05, 80, 45), BASE(4.6, 0.5)],
    cues: [
      { at: 0.75, sfx: 'bonk' },
      { at: 0.85, sfx: 'whoosh' },
      { at: 1.0, say: '角尖好尖！大家都飛上天了！' },
      { at: 2.15, sfx: 'bonk' },
      { at: 2.25, sfx: 'whoosh' },
      { at: 3.8, sfx: 'plop' },
      { at: 4.85, sfx: 'plop' },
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
      { at: 1.1, say: '大家都愛大怪獸！' },
      { at: 1.3, sfx: 'blip' },
    ],
  }),

  // 他抱大家，太大力了！——他張開手回抱：大家被抱成扁扁的；他嚇一跳放開，大家彈回來頭暈，再一起笑
  end: scene({
    duration: 6.8,
    bg: BG,
    actors: [
      ...friends().map((a) => ({ ...a, ...hugAt(a.id), flip: a.id === 'turtle' })),
      mouse('hug', { ...hugAt('mouse') }),
      mon('happy', { hidden: true }),
      monp('happy', { hidden: false }),
    ],
    moves: [
      { at: 0.2, actor: 'monp', do: 'squash', amount: -0.12, dur: 0.4 },
      // 抱！
      ...ALL.map((id): Move => ({ at: 0.7, actor: id, do: 'moveTo', to: { x: r1(MX + (HUG[id] - MX) * 0.55), y: home(id).y }, dur: 0.25, ease: 'in' })),
      { at: 0.75, actor: 'monp', do: 'squash', amount: 0.15, dur: 0.6 },
      ...ALL.map((id): Move => ({ at: 0.9, actor: id, do: 'stretchTo', amount: 1.7, dur: 0.2 })),
      os(0.9, 'flat'),
      { at: 1.3, actor: 'monp', do: 'tilt', amount: -8, dur: 0.5 },
      { at: 1.8, actor: 'monp', do: 'tilt', amount: 8, dur: 0.5 },
      { at: 2.3, actor: 'monp', do: 'tilt', amount: -6, dur: 0.45 },
      ...ALL.map((id, i): Move => ({ at: r1(1.4 + 0.1 * i), actor: id, do: 'shake', amount: 1, dur: 1.2 })),
      // 嚇一跳，放開
      ...toPurple(2.8),
      ms(2.8, 'surprised'),
      { at: 2.8, actor: 'mon', do: 'hop', amount: 5, dur: 0.35 },
      ...ALL.map((id): Move => ({ at: 3.0, actor: id, do: 'stretchTo', amount: 1 / 1.7, dur: 0.35, ease: 'elastic' })),
      ...ALL.map((id): Move => ({ at: 3.0, actor: id, do: 'moveTo', to: hugAt(id), arc: 6, dur: 0.4 })),
      os(3.0, 'dizzy'),
      { at: 3.0, actor: 'duck', do: 'swap', emoji: 'prop:duckling-dizzy' },
      ms(3.6, 'oops'),
      // 一起笑
      os(4.6, 'laugh'),
      { at: 4.6, actor: 'duck', do: 'swap', emoji: 'prop:duckling' },
      ms(4.7, 'happy'),
      ...ALL.map((id, i): Move => ({ at: r1(4.8 + 0.1 * i), actor: id, do: 'hop', amount: 4, dur: 0.35 })),
      { at: 5.0, actor: 'mon', do: 'hop', amount: 4, dur: 0.4 },
      ...ALL.map((id, i): Move => ({ at: r1(5.7 + 0.1 * i), actor: id, do: 'hop', amount: 3, dur: 0.3 })),
    ],
    fx: [
      { at: 0.95, kind: 'burst', x: MX, y: 66, n: 1, dur: 0.4 },
      { at: 1.2, kind: 'pop', ...HEAD, emoji: '😍', dur: 1.2 },
      { at: 1.5, kind: 'sweat', x: MX - 24, y: 62, dur: 0.6 },
      { at: 1.9, kind: 'sweat', x: MX + 24, y: 62, dur: 0.6 },
      { at: 2.2, kind: 'burst', x: MX, y: 40, emoji: '💕', n: 6, dur: 0.7 },
      { at: 2.85, kind: 'pop', ...HEAD, emoji: '❗', dur: 0.6 },
      { at: 3.4, kind: 'dizzy', x: MX - 26, y: 60, dur: 0.9 },
      { at: 3.4, kind: 'dizzy', x: MX + 26, y: 60, dur: 0.9 },
      { at: 3.7, kind: 'sweat', ...HEAD, dur: 0.7 },
      { at: 4.8, kind: 'burst', x: MX, y: 40, emoji: '💕', n: 8, dur: 1.0 },
      { at: 5.0, kind: 'pop', x: MX - 26, y: 52, emoji: '😆', dur: 1.2 },
    ],
    camera: [zoom(-0.3, 0.01, 1.3, MX, 54), { at: 0.9, dur: 0.35, do: 'punch', amount: 0.15 }],
    cues: [
      { at: 0.9, sfx: 'crack' },
      { at: 1.0, say: '他抱大家，太大力了！' },
      { at: 2.8, sfx: 'boing' },
      { at: 4.7, sfx: 'cheer' },
    ],
  }),
}

export default scenes
