import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小豹跑好快：小豹（prop:leopard-*，props-35）咻一聲從右跑到左、再從左跑回右，旁邊的烏龜被風吹得原地轉圈；他煞車、插腰得意。
// 太快了：再跑一次就停不下來，一圈一圈繞，烏龜縮進殼裡被風吹滾走；小豹煞車煞到腳底冒煙（W1）。
// 跑到河裡：一條河啵一聲出現在前面，小豹滑進去，撲通！爬起來濕答答發抖流鼻涕，一條魚咬著他的尾巴；跳起來把魚甩回河裡（回到 W1）。
// 跑到茶裡：一大杯冒熱氣的茶出現在前面，小豹一頭栽進去，從杯口探出頭——好苦！頭暈、舌頭吐出來；跳出來，杯子消失（回到 W1）。
// 再跑，跑太快了：越跑越快，捲成一團煙，煙裡只看得到一雙眼睛（W2）。
// 變棕的：煙散開，小豹整隻咖啡色、斑點不見了；熊跑來以為是自己的小熊，一把抱走。小豹從左邊逃回來，又捲成一團煙（回到 W2）。
// 變黑的：煙散開，小豹整隻黑的；天一暗，只看得到兩顆白眼睛和一排牙齒，青蛙、猴子嚇得跳起來跑掉。燈亮，小豹愣住，又捲成一團煙（回到 W2）。
// 最後：煙散開，小豹變回黃色黑斑點，開心大跳——咻一聲又跑走，從另一邊衝回來，尾巴上又咬著一條魚。
//
// 小豹是道具圖（不登記 PROP_ANIMALS）：不會自己踩步伐、閒著也不動，小動作自己寫。圖朝左，往右跑要 flip。
// 站位：小豹 x 92、size 44。W1（等他選「跑到＿裡」）：煞車（leopard-brake）站在 x 100，前面（左邊）空著；W2（等他選「變＿的」）：x 92 一團煙（☁️）上面一雙眼睛（👀），小豹藏在煙裡。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
const BG = { top: '#7EC8F0', bottom: '#DDF2FB', floor: '#A5D36F', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

const L = 44
const LY = gy(L)
const LX = 92
const BX = 100
const lp = (pose = 'leopard', more: Partial<Actor> = {}): Actor => ({ id: 'leo', emoji: `prop:${pose}`, x: LX, y: LY, size: L, ...more })
const ls = (at: number, pose: string): Move => ({ at, actor: 'leo', do: 'swap', emoji: `prop:${pose}` })
const HEAD = (x: number): Vec => ({ x: x - 8, y: 44 })
/** 咻一聲跑過去：換成衝刺的圖，從 from 跑到 to（flip 由呼叫的人管） */
const dash = (at: number, from: number, to: number, dur = 0.4): Move[] => [
  { at, actor: 'leo', do: 'moveTo', to: { x: from, y: LY }, dur: 0.01 },
  { at: at + 0.02, actor: 'leo', do: 'moveTo', to: { x: to, y: LY }, dur, ease: 'linear' },
]
/** 跑過去留下的一串灰塵 */
const trail = (at: number, x0: number, x1: number, n = 4): Fx[] =>
  Array.from({ length: n }, (_, i): Fx => ({ at: +(at + 0.08 * i).toFixed(2), kind: 'puff', x: x0 + ((x1 - x0) * (i + 1)) / (n + 1), y: 72, dur: 0.5 }))

const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const BASE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.3, 84, 50)
const baseFrame = (duration: number): Cam[] => [BASE(-0.3, 0.01), BASE(duration - 0.8)]

// —— W2 的煙
const CLOUD: Actor = { id: 'cloud', emoji: 'prop:cloud-snack', x: LX, y: gy(40) + 2, size: 40, float: true }
const EYES: Actor = { id: 'eyes', emoji: 'prop:eyes', x: LX - 4, y: 50, size: 16, float: true }
/** 煙一鼓一鼓、眼睛左看右看（W2 等著的樣子） */
const puffing = (times: number[]): Move[] => times.flatMap((at, i): Move[] => [
  { at, actor: 'cloud', do: 'squash', amount: i % 2 ? -0.1 : 0.12, dur: 0.4 },
  { at, actor: 'cloud', do: 'shake', amount: 0.5, dur: 0.3 },
  { at: at + 0.05, actor: 'eyes', do: 'moveTo', to: { x: LX - 4 + (i % 2 ? -4 : 4), y: 52 }, dur: 0.15 },
  { at: at + 0.3, actor: 'eyes', do: 'moveTo', to: { x: LX - 4, y: 52 }, dur: 0.15 },
])
const cloudOff = (at: number): Move[] => [
  { at, actor: 'cloud', do: 'vanish', dur: 0.15 },
  { at, actor: 'eyes', do: 'vanish', dur: 0.1 },
]
const cloudOn = (at: number): Move[] => [
  { at, actor: 'cloud', do: 'pop', dur: 0.25 },
  { at: at + 0.15, actor: 'eyes', do: 'pop', dur: 0.2 },
  { at: at + 0.15, actor: 'leo', do: 'vanish', dur: 0.05 },
]
const waiting2 = (): Actor[] => [lp('leopard', { hidden: true }), { ...CLOUD }, { ...EYES }]

// —— 河、茶
const RIVER: Actor = { id: 'river', emoji: 'prop:puddle', x: 52, y: gy(56), size: 56, hidden: true }
const TEA: Actor = { id: 'tea', emoji: 'prop:tea', x: 50, y: gy(46), size: 46, hidden: true }

const scenes: Scenes = {
  // 小豹跑好快！——咻！從右跑到左、再從左跑回來，烏龜被風吹得原地轉圈；最後煞車、插腰得意
  run: scene({
    duration: 5.4,
    bg: BG,
    actors: [
      { id: 'turtle', emoji: 'prop:turtle', x: 46, y: gy(22), size: 22, flip: true, pivot: 'center' },
      lp('leopard-run', { x: 200, hidden: true }),
    ],
    moves: [
      { at: 0.3, actor: 'leo', do: 'pop', dur: 0.05 },
      ...dash(0.3, 190, -40, 0.45),
      { at: 0.55, actor: 'turtle', do: 'spin', times: 2, dur: 0.6 },
      { at: 1.2, actor: 'leo', do: 'flip' },
      ...dash(1.25, -40, 200, 0.45),
      { at: 1.5, actor: 'turtle', do: 'spin', times: -2, dur: 0.6 },
      { at: 2.0, actor: 'leo', do: 'flip' },
      // 第三次：煞車停在中間
      ...dash(2.05, 200, LX + 10, 0.3),
      ls(2.35, 'leopard-brake'),
      { at: 2.35, actor: 'leo', do: 'moveTo', to: { x: LX, y: LY }, dur: 0.3, ease: 'out' },
      ls(2.9, 'leopard'),
      { at: 3.0, actor: 'leo', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.6, actor: 'leo', do: 'tilt', amount: -4, dur: 0.5 },
      { at: 3.4, actor: 'turtle', do: 'shake', amount: 0.6, dur: 0.4 },
      { at: 4.4, actor: 'leo', do: 'squash', amount: -0.05, dur: 0.5 },
      { at: 4.95, actor: 'leo', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      ...trail(0.4, 160, 20),
      { at: 0.6, kind: 'blow', x: 70, y: 56, to: { x: 20, y: 56 }, dur: 0.4 },
      ...trail(1.3, 0, 140),
      { at: 2.35, kind: 'puff', x: LX + 6, y: 72, dur: 0.6 },
      { at: 2.45, kind: 'puff', x: LX + 14, y: 72, dur: 0.6 },
      { at: 2.0, kind: 'dizzy', actor: 'turtle', dur: 1.6 },
      { at: 3.0, kind: 'burst', x: LX, y: 40, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.8, kind: 'pop', actor: 'turtle', emoji: '😵', dur: 1.0 },
    ],
    camera: [...baseFrame(5.4), { at: 2.4, dur: 0.3, do: 'shake', amount: 0.8 }],
    cues: [
      { at: 0.3, sfx: 'whoosh' },
      { at: 0.65, sfx: 'poof' },
      { at: 1.25, sfx: 'whoosh' },
      { at: 2.05, sfx: 'whoosh' },
      { at: 2.35, sfx: 'slide' },
      { at: 3.0, say: '小豹跑好快！' },
      { at: 3, sfx: 'clink' },
    ],
  }),

  // 太快了！小豹慢不下來！——再跑：一圈一圈繞，越來越快；烏龜縮進殼裡被風吹滾走。小豹拚命煞車，腳底冒煙（W1）
  fast: scene({
    duration: 6.0,
    bg: BG,
    actors: [
      { id: 'turtle', emoji: 'prop:turtle', x: 46, y: gy(22), size: 22, flip: true, pivot: 'center' },
      lp('leopard'),
    ],
    moves: [
      { at: 0.2, actor: 'leo', do: 'squash', amount: -0.12, dur: 0.35 },
      ls(0.5, 'leopard-run'),
      { at: 0.5, actor: 'leo', do: 'moveTo', to: { x: -40, y: LY }, dur: 0.35, ease: 'in', anticipate: 4 },
      ...dash(0.95, 200, -40, 0.35),
      ...dash(1.4, 200, -40, 0.3),
      ...dash(1.8, 200, -40, 0.25),
      // 烏龜縮進殼裡，被風吹得滾走
      { at: 1.0, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
      { at: 1.5, actor: 'turtle', do: 'moveTo', to: { x: -20, y: gy(22) }, dur: 0.7, ease: 'in' },
      { at: 1.5, actor: 'turtle', do: 'rotateTo', amount: -540, dur: 0.7 },
      // 想停：煞車滑好遠
      ...dash(2.2, 200, 150, 0.15),
      ls(2.4, 'leopard-brake'),
      { at: 2.4, actor: 'leo', do: 'moveTo', to: { x: BX, y: LY }, dur: 2.0, ease: 'out' },
      { at: 2.5, actor: 'leo', do: 'shake', amount: 0.5, dur: 1.9 },
      { at: 4.6, actor: 'leo', do: 'hop', amount: 2, dur: 0.25 },
      { at: 5.1, actor: 'leo', do: 'shake', amount: 0.7, dur: 0.4 },
    ],
    fx: [
      ...trail(0.6, 90, 10, 3),
      ...trail(1.0, 160, 10),
      ...trail(1.45, 160, 10),
      ...trail(1.85, 160, 10),
      ...[2.5, 2.75, 3.0, 3.25, 3.5].map((at, i): Fx => ({ at, kind: 'puff', x: 150 - i * 11, y: 72, dur: 0.6 })),
      ...[3.8, 4.2, 4.6, 5.1].map((at): Fx => ({ at, kind: 'puff', x: BX - 4, y: 72, dur: 0.5 })),
      { at: 3.6, kind: 'pop', ...HEAD(BX), emoji: '❗', dur: 0.6 },
      { at: 4.2, kind: 'sweat', ...HEAD(BX), dur: 1.2 },
    ],
    camera: [...baseFrame(6.0), { at: 2.4, dur: 1.2, do: 'shake', amount: 0.5 }],
    cues: [
      { at: 0.5, sfx: 'whoosh' },
      { at: 1.0, sfx: 'whoosh' },
      { at: 1.4, sfx: 'whoosh' },
      { at: 1.8, sfx: 'whoosh' },
      { at: 2.4, sfx: 'slide' },
      { at: 2.6, say: '太快了！小豹慢不下來！' },
      { at: 2.75, sfx: 'poof' },
      { at: 3.6, sfx: 'blip' },
    ],
  }),

  // 是河！小豹好冷好冷！——一條河啵一聲出現在前面，小豹滑進去撲通！爬上岸濕答答發抖，一條魚咬著尾巴；跳起來把魚甩回河裡（回到 W1）
  'into:河': scene({
    duration: 7.0,
    bg: BG,
    actors: [
      { ...RIVER },
      lp('leopard-brake', { x: BX }),
      { id: 'fish', emoji: 'prop:fish', x: 52, y: 70, size: 10, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.1, actor: 'river', do: 'pop', dur: 0.25 },
      { at: 0.1, actor: 'river', do: 'stretchTo', amount: 1.6, dur: 0.01 },
      { at: 0.4, actor: 'leo', do: 'moveTo', to: { x: 56, y: LY }, dur: 0.4, ease: 'in' },
      { at: 0.8, actor: 'leo', do: 'moveTo', to: { x: 52, y: 84 }, dur: 0.2, ease: 'in' },
      { at: 0.95, actor: 'leo', do: 'vanish', dur: 0.05 },
      // 爬上來：濕答答
      ls(1.6, 'leopard-wet'),
      { at: 1.6, actor: 'leo', do: 'moveTo', to: { x: 52, y: LY }, dur: 0.01 },
      { at: 1.6, actor: 'leo', do: 'pop', dur: 0.2 },
      { at: 1.7, actor: 'leo', do: 'moveTo', to: { x: BX, y: LY }, arc: 10, dur: 0.5 },
      // 尾巴上咬著一條魚
      { at: 1.7, actor: 'fish', do: 'pop', dur: 0.1 },
      { at: 1.7, actor: 'fish', do: 'moveTo', to: { x: BX + 2, y: 72 }, arc: 10, dur: 0.5 },
      ...[2.3, 2.7, 3.1, 3.5, 3.9].flatMap((at): Move[] => [
        { at, actor: 'leo', do: 'shake', amount: 0.7, dur: 0.35 },
        { at, actor: 'fish', do: 'tilt', amount: 20, dur: 0.35 },
      ]),
      // 發現了！跳起來甩掉
      { at: 4.3, actor: 'leo', do: 'hop', amount: 8, dur: 0.45 },
      { at: 4.3, actor: 'fish', do: 'moveTo', to: { x: 52, y: 70 }, arc: 18, dur: 0.6 },
      { at: 4.3, actor: 'fish', do: 'spin', times: 2, dur: 0.6 },
      { at: 4.9, actor: 'fish', do: 'vanish', dur: 0.05 },
      { at: 5.2, actor: 'leo', do: 'shake', amount: 1.2, dur: 0.4 },
      { at: 5.8, actor: 'river', do: 'vanish', dur: 0.3 },
      ls(6.0, 'leopard-brake'),
    ],
    fx: [
      { at: 0.15, kind: 'burst', x: 52, y: 66, emoji: '🌊', n: 5, dur: 0.6 },
      { at: 0.95, kind: 'burst', x: 52, y: 66, emoji: '💦', n: 8, dur: 0.7 },
      { at: 1.1, kind: 'burst', x: 52, y: 70, emoji: '🫧', n: 4, dur: 0.6 },
      { at: 2.2, kind: 'rain', x: BX, y: 46, dur: 1.6 },
      { at: 2.6, kind: 'pop', x: BX + 14, y: 62, emoji: '😆', dur: 1.0 },
      { at: 4.3, kind: 'pop', ...HEAD(BX), emoji: '❗', dur: 0.5 },
      { at: 5.2, kind: 'burst', x: BX, y: 56, emoji: '💧', n: 8, dur: 0.6 },
      { at: 5.8, kind: 'burst', x: 52, y: 68, emoji: '💦', n: 4, dur: 0.5 },
    ],
    camera: [...baseFrame(7.0), zoom(0.1, 0.3, 1.3, 72, 50), { at: 0.95, dur: 0.3, do: 'shake', amount: 1 }, zoom(2.0, 0.5, 1.5, 96, 54), BASE(4.2)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.4, sfx: 'slide' },
      { at: 0.95, sfx: 'splash' },
      { at: 1.6, sfx: 'splash' },
      { at: 2.2, say: '是河！小豹好冷好冷！' },
      { at: 2.2, sfx: 'plop' },
      { at: 4.3, sfx: 'boing' },
      { at: 4.9, sfx: 'plop' },
      { at: 5.8, sfx: 'bubble' },
    ],
  }),

  // 是茶！小豹好苦！——一大杯冒熱氣的茶出現在前面，小豹一頭栽進去；從杯口探出頭，頭暈、舌頭吐出來；跳出來，杯子不見（回到 W1）
  'into:茶': scene({
    duration: 7.0,
    bg: BG,
    actors: [
      lp('leopard-brake', { x: BX }),
      { ...TEA },
    ],
    moves: [
      { at: 0.1, actor: 'tea', do: 'pop', dur: 0.3 },
      { at: 0.5, actor: 'leo', do: 'moveTo', to: { x: 50, y: 40 }, arc: 10, dur: 0.45, ease: 'in' },
      { at: 0.95, actor: 'leo', do: 'moveTo', to: { x: 50, y: 74 }, dur: 0.15, ease: 'in' },
      { at: 1.1, actor: 'tea', do: 'squash', amount: 0.15, dur: 0.3 },
      { at: 1.1, actor: 'leo', do: 'vanish', dur: 0.05 },
      // 從杯口探出頭：好苦！
      ls(1.6, 'leopard-dizzy'),
      { at: 1.6, actor: 'leo', do: 'moveTo', to: { x: 48, y: 50 }, dur: 0.01 },
      { at: 1.65, actor: 'leo', do: 'pop', dur: 0.2 },
      { at: 1.65, actor: 'leo', do: 'moveTo', to: { x: 48, y: 42 }, dur: 0.3, ease: 'back' },
      ...[2.4, 2.9, 3.4, 3.9].map((at, i): Move => ({ at, actor: 'leo', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.4 })),
      { at: 3.0, actor: 'tea', do: 'shake', amount: 0.4, dur: 0.3 },
      // 跳出來
      ls(4.5, 'leopard-wet'),
      { at: 4.5, actor: 'leo', do: 'moveTo', to: { x: BX, y: LY }, arc: 14, dur: 0.55 },
      { at: 5.2, actor: 'leo', do: 'shake', amount: 1, dur: 0.4 },
      { at: 5.7, actor: 'tea', do: 'vanish', dur: 0.3 },
      ls(6.0, 'leopard-brake'),
    ],
    fx: [
      { at: 0.2, kind: 'burst', x: 50, y: 40, emoji: '✨', n: 5, dur: 0.6 },
      { at: 1.1, kind: 'burst', x: 50, y: 50, emoji: '💦', n: 7, dur: 0.6 },
      { at: 2.2, kind: 'pop', x: 28, y: 30, emoji: '😝', dur: 1.4 },
      { at: 3.0, kind: 'sweat', x: 34, y: 30, dur: 1.0 },
      { at: 5.2, kind: 'burst', x: BX, y: 56, emoji: '💧', n: 6, dur: 0.6 },
    ],
    camera: [...baseFrame(7.0), zoom(0.1, 0.3, 1.3, 70, 50), zoom(1.6, 0.4, 1.6, 54, 50), BASE(4.4)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.5, sfx: 'whoosh' },
      { at: 1.1, sfx: 'splash' },
      { at: 1.8, sfx: 'bubble' },
      { at: 2.1, say: '是茶！小豹好苦！' },
      { at: 4.5, sfx: 'boing' },
      { at: 5.05, sfx: 'plop' },
      { at: 5.7, sfx: 'poof' },
    ],
  }),

  // 小豹再跑，跑太快了！——越跑越快，第三次捲成一團煙，煙裡只看得到一雙眼睛（W2）
  poof: scene({
    duration: 5.0,
    bg: BG,
    actors: [lp('leopard-brake', { x: BX }), { ...CLOUD, hidden: true }, { ...EYES, hidden: true }],
    moves: [
      ls(0.2, 'leopard-run'),
      { at: 0.2, actor: 'leo', do: 'moveTo', to: { x: -40, y: LY }, dur: 0.4, ease: 'in', anticipate: 4 },
      ...dash(0.7, 200, -40, 0.3),
      ...dash(1.1, 200, -40, 0.2),
      ...dash(1.4, 200, LX, 0.15),
      { at: 1.55, actor: 'leo', do: 'spin', times: 3, dur: 0.4, pivot: 'center' },
      ...cloudOn(1.85),
      ...puffing([2.4, 2.9, 3.4, 3.9, 4.4]),
    ],
    fx: [
      ...trail(0.3, 90, 10, 3),
      ...trail(0.75, 160, 10),
      ...trail(1.15, 160, 10),
      { at: 1.85, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
      { at: 2.0, kind: 'pop', x: LX, y: 34, emoji: '❓', dur: 1.2 },
    ],
    camera: [...baseFrame(5.0), { at: 1.85, dur: 0.35, do: 'shake', amount: 1.2 }],
    cues: [
      { at: 0.2, sfx: 'whoosh' },
      { at: 0.7, sfx: 'whoosh' },
      { at: 1.1, sfx: 'whoosh' },
      { at: 1.4, say: '小豹再跑，跑太快了！' },
      { at: 1.85, sfx: 'poof' },
    ],
  }),

  // 棕的！熊說他是小熊！——煙散開，小豹整隻咖啡色、沒有斑點；熊跑來以為是自己的小熊，抱起來就走。
  // 小豹從左邊逃回來，又捲成一團煙（回到 W2）
  'color:棕': scene({
    duration: 7.2,
    bg: BG,
    actors: [
      { id: 'bear', emoji: 'prop:bear', x: 58, y: gy(40), size: 40, flip: true, hidden: true },
      ...waiting2(),
    ],
    moves: [
      ...cloudOff(0.1),
      ls(0.1, 'leopard-brown'),
      { at: 0.1, actor: 'leo', do: 'pop', dur: 0.2 },
      { at: 0.6, actor: 'leo', do: 'tilt', amount: 6, dur: 0.5 },
      // 熊跑來：我的小熊！
      { at: 0.7, actor: 'bear', do: 'enter', from: { x: -30, y: gy(40) }, dur: 0.7, ease: 'out' },
      { at: 1.6, actor: 'bear', do: 'hop', amount: 3, dur: 0.3 },
      // 抱起來
      { at: 3.0, actor: 'bear', do: 'moveTo', to: { x: 70, y: gy(40) }, dur: 0.3 },
      { at: 3.2, actor: 'leo', do: 'moveTo', to: { x: 76, y: 50 }, dur: 0.3, ease: 'out' },
      { at: 3.2, actor: 'leo', do: 'scaleTo', amount: 0.8, dur: 0.3 },
      { at: 3.5, actor: 'leo', do: 'flip' },
      // 抱走
      { at: 3.9, actor: 'bear', do: 'flip' },
      { at: 4.0, actor: 'bear', do: 'moveTo', to: { x: -40, y: gy(40) }, dur: 0.85, ease: 'in' },
      { at: 4.0, actor: 'leo', do: 'moveTo', to: { x: -34, y: 50 }, dur: 0.85, ease: 'in' },
      { at: 4.0, actor: 'leo', do: 'shake', amount: 1, dur: 0.85 },
      // 逃回來
      { at: 4.9, actor: 'leo', do: 'scaleTo', amount: 1.25, dur: 0.01 },
      ...dash(4.9, -40, LX, 0.35),
      { at: 4.95, actor: 'leo', do: 'tilt', amount: 12, dur: 0.35 },
      ...cloudOn(5.5),
      ...puffing([6.1, 6.7]),
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
      { at: 1.5, kind: 'burst', actor: 'bear', emoji: '💗', n: 6, dur: 0.9 },
      { at: 3.3, kind: 'pop', x: 80, y: 30, emoji: '😱', dur: 0.8 },
      { at: 4.1, kind: 'burst', x: 20, y: 40, emoji: '💧', n: 5, dur: 0.6 },
      ...trail(4.95, 0, LX - 10, 3),
      { at: 5.5, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
    ],
    camera: [...baseFrame(7.2), zoom(0.6, 0.5, 1.4, 74, 50), zoom(3.8, 0.5, 1.3, 70, 50), BASE(5.0)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.7, sfx: 'whoosh' },
      { at: 1.6, say: '棕的！熊說他是小熊！' },
      { at: 1.6, sfx: 'boing' },
      { at: 3.2, sfx: 'boing' },
      { at: 4.05, sfx: 'whoosh' },
      { at: 4.9, sfx: 'whoosh' },
      { at: 5.5, sfx: 'poof' },
    ],
  }),

  // 黑的！大家只看見牙！——煙散開，小豹整隻黑的；天一暗，只看得到兩顆白眼睛和一排牙齒，青蛙、猴子嚇得跳起來跑掉。
  // 燈亮，小豹愣住，又捲成一團煙（回到 W2）
  'color:黑': scene({
    duration: 7.4,
    bg: BG,
    actors: [
      { id: 'frog', emoji: 'prop:frog', x: 58, y: gy(16), size: 16, flip: true, hidden: true },
      { id: 'monkey', emoji: 'prop:monkey', x: 38, y: gy(24), size: 24, flip: true, hidden: true },
      ...waiting2().map((a) => (a.id === 'leo' ? { ...a, top: true } : a)),
    ],
    moves: [
      ...cloudOff(0.1),
      ls(0.1, 'leopard-black'),
      { at: 0.1, actor: 'leo', do: 'pop', dur: 0.2 },
      { at: 0.3, actor: 'frog', do: 'enter', from: { x: -20, y: gy(16) }, dur: 0.7, ease: 'out' },
      { at: 0.4, actor: 'monkey', do: 'enter', from: { x: -40, y: gy(24) }, dur: 0.7, ease: 'out' },
      // 天一暗：只看見眼睛和牙
      { at: 2.0, actor: 'leo', do: 'squash', amount: -0.1, dur: 0.4 },
      { at: 2.6, actor: 'leo', do: 'hop', amount: 3, dur: 0.3 },
      { at: 2.6, actor: 'leo', do: 'scaleTo', amount: 1.2, dur: 0.3, ease: 'back' },
      // 嚇跑
      { at: 3.4, actor: 'frog', do: 'hop', amount: 8, dur: 0.4 },
      { at: 3.4, actor: 'monkey', do: 'hop', amount: 6, dur: 0.35 },
      { at: 3.9, actor: 'frog', do: 'flip' },
      { at: 3.9, actor: 'monkey', do: 'flip' },
      { at: 4.0, actor: 'frog', do: 'moveTo', to: { x: -20, y: gy(16) }, dur: 0.5, ease: 'in' },
      { at: 4.0, actor: 'monkey', do: 'moveTo', to: { x: -30, y: gy(24) }, dur: 0.6, ease: 'in' },
      { at: 4.0, actor: 'leo', do: 'scaleTo', amount: 1 / 1.2, dur: 0.3 },
      // 愣住
      { at: 4.4, actor: 'leo', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.8, actor: 'leo', do: 'tilt', amount: 8, dur: 0.6 },
      ...cloudOn(5.9),
      ...puffing([6.5, 7.0]),
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
      { at: 1.2, kind: 'pop', actor: 'monkey', emoji: '❓', dur: 0.8 },
      { at: 2.7, kind: 'burst', x: LX - 8, y: 46, emoji: '✨', n: 5, dur: 0.6 },
      { at: 3.4, kind: 'pop', actor: 'frog', emoji: '😱', dur: 0.8 },
      { at: 3.4, kind: 'pop', actor: 'monkey', emoji: '😱', dur: 0.8 },
      { at: 4.9, kind: 'pop', ...HEAD(LX), emoji: '❓', dur: 0.9 },
      { at: 5.9, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
    ],
    lights: [{ at: 1.9, dur: 0.4, level: 0.85 }, { at: 3.6, dur: 0.3, level: 0 }],
    camera: [...baseFrame(7.4), zoom(0.4, 0.5, 1.35, 72, 50), zoom(2.4, 0.4, 1.6, 88, 50), zoom(3.6, 0.4, 1.3, 70, 50), BASE(5.6)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.55, sfx: 'whoosh' },
      { at: 1.2, sfx: 'blip' },
      { at: 2.0, sfx: 'rumble' },
      { at: 2.3, say: '黑的！大家只看見牙！' },
      { at: 2.6, sfx: 'boing' },
      { at: 3.4, sfx: 'boing' },
      { at: 4.0, sfx: 'whoosh' },
      { at: 5.9, sfx: 'poof' },
    ],
  }),

  // 小豹變回來了！再跑！——煙散開，黃色黑斑點回來了，開心大跳；咻一聲又跑走，從另一邊衝回來，尾巴上又咬著一條魚
  end: scene({
    duration: 6.0,
    bg: BG,
    actors: [...waiting2(), { id: 'fish', emoji: 'prop:fish', x: 200, y: 64, size: 10, float: true, pivot: 'center', hidden: true }],
    moves: [
      ...cloudOff(0.1),
      ls(0.1, 'leopard-happy'),
      { at: 0.1, actor: 'leo', do: 'pop', dur: 0.2 },
      { at: 0.7, actor: 'leo', do: 'hop', amount: 6, dur: 0.4 },
      { at: 1.4, actor: 'leo', do: 'hop', amount: 5, dur: 0.35 },
      ls(2.3, 'leopard'),
      { at: 2.8, actor: 'leo', do: 'squash', amount: -0.12, dur: 0.3 },
      ls(3.1, 'leopard-run'),
      { at: 3.1, actor: 'leo', do: 'moveTo', to: { x: -40, y: LY }, dur: 0.35, ease: 'in', anticipate: 4 },
      // 從左邊衝回來、停在中間：尾巴上咬著一條魚，他還沒發現
      { at: 3.6, actor: 'leo', do: 'flip' },
      ...dash(3.6, -40, LX, 0.35),
      { at: 3.6, actor: 'fish', do: 'pop', dur: 0.05 },
      { at: 3.6, actor: 'fish', do: 'moveTo', to: { x: -62, y: 66 }, dur: 0.01 },
      { at: 3.62, actor: 'fish', do: 'moveTo', to: { x: LX - 20, y: 66 }, dur: 0.35, ease: 'linear' },
      ls(3.97, 'leopard'),
      { at: 4.1, actor: 'leo', do: 'hop', amount: 2, dur: 0.3 },
      ...[4.2, 4.6, 5.0, 5.4].map((at, i): Move => ({ at, actor: 'fish', do: 'tilt', amount: i % 2 ? -25 : 25, dur: 0.35 })),
      { at: 5.0, actor: 'leo', do: 'tilt', amount: 5, dur: 0.5 },
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: LX, y: 56, emoji: '💨', n: 8, dur: 0.6 },
      { at: 0.4, kind: 'burst', x: LX, y: 40, emoji: '✨', n: 8, dur: 0.7 },
      { at: 1.4, kind: 'burst', x: LX, y: 40, emoji: '💗', n: 5, dur: 0.7 },
      ...trail(3.2, 90, 10, 3),
      ...trail(3.65, 0, LX - 10, 3),
      { at: 4.0, kind: 'puff', x: LX - 6, y: 72, dur: 0.5 },
      { at: 4.3, kind: 'pop', x: LX - 26, y: 52, emoji: '😆', dur: 1.2 },
    ],
    camera: [...baseFrame(6.0), { at: 3.97, dur: 0.3, do: 'shake', amount: 0.8 }],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.6, say: '小豹變回來了！再跑！' },
      { at: 0.7, sfx: 'boing' },
      { at: 1.4, sfx: 'boing' },
      { at: 3.1, sfx: 'whoosh' },
      { at: 3.6, sfx: 'whoosh' },
      { at: 4.0, sfx: 'slide' },
      { at: 4.3, sfx: 'cheer' },
    ],
  }),
}

export default scenes
