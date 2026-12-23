import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 爸爸去打魚：晚上的河邊，爸爸（hero:eric）拿捕蟲網（prop:net）要打大魚給楊捷睿（hero:yang）看；一條大魚跳出水面又鑽回去，爸爸指著它、得意，網子往河裡一撈——好重！
// 打到蛙：網子一拉起來是一隻青蛙，青蛙跳到爸爸頭上呱呱叫；爸爸甩頭、跳起來想把牠甩掉，青蛙跳高高又落回頭上，最後自己跳回河裡。
// 打到蛇：網子裡掛著一條蛇，蛇滑到地上，爸爸嚇得一跳跳過楊捷睿、跳上樹，在樹上發抖；蛇只是打個哈欠，游回河裡。爸爸滑下樹、跌坐，走回去再撈。
// 沒有大魚：網子拉起來是空的、只滴水，爸爸哭一下，楊捷睿幫他加油，爸爸氣鼓鼓再撈；這時一顆流星掉進河裡，河水亮起來（爸爸沒看到，楊捷睿指給我看）。
// 河裡有星：網子裡是一顆大星星，爸爸用手接——好熱！星星在他手上彈來彈去，他熱得一直跳，最後一丟，把星星丟回天上。
// 河裡有蛙：一隻青蛙跳上爸爸的頭，又一隻、又一隻疊上去，兩邊再各掛一隻；爸爸搖搖晃晃，被整疊青蛙壓扁趴在地上，青蛙坐在他背上一起叫，再一隻一隻跳回河裡。
// 最後：大魚終於跳出來——親了爸爸一下又跳回河裡，水噴了爸爸一臉；爸爸和楊捷睿笑成一團，天上的星星一閃一閃。
//
// 站位（接戲靠這幾個數字）：樹 x 16；楊捷睿 x 46（size 22，flip 看右邊）；爸爸 x 80（size 34，flip 看右邊）；河（prop:puddle）x 128。
// W（兩頁選字都在等的樣子）：爸爸 pull（使勁拉）、網子斜斜插在河裡（NET_IN，轉 60 度）、楊捷睿 idle。網子裡「有東西」：網子一抖一抖。
// 「河裡有＿」那一頁的河在發光（流星掉進去了，GLOW_POND）。四個選項開頭都是 W；蛙、蛇、多蛙演完回到 W，星演完是爸爸開心、星星在天上（接最後一頁）。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
/** 夜晚的河邊：天空用偏亮的藍紫（不用 lights 壓暗），地是暗綠色 */
const BG = { top: '#1E2A66', bottom: '#5D6FB8', floor: '#4B6A47', scenery: 'night' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale） */
const eff = (size: number) => size * castScale(size)

// —— 人
const DS = 34
const DX = 80
const DY = gy(DS)
const YS = 22
const YX = 46
const YG = gy(YS)
/** 爸爸頭頂（放符號）、頭頂的高度（青蛙坐的地方） */
const DHEAD = { x: DX + 2, y: 44 }
const HEAD_TOP = 47.5
const E = (pose: string) => `hero:eric/${pose}`
const Y = (pose: string) => `hero:yang/${pose}`
const es = (at: number, pose: string): Move => ({ at, actor: 'dad', do: 'swap', emoji: E(pose) })
const ys = (at: number, pose: string): Move => ({ at, actor: 'boy', do: 'swap', emoji: Y(pose) })
const dad = (pose = 'pull', more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: E(pose), x: DX, y: DY, size: DS, flip: true, ...more })
const boy = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'boy', emoji: Y(pose), x: YX, y: YG, size: YS, flip: true, ...more })

// —— 景
const tree: Actor = { id: 'tree', emoji: 'prop:tree', x: 16, y: gy(46), size: 46 }
const PX = 128
const pondSize = 64
const POND_GLOW = 'brightness(1.25) drop-shadow(0 0 3px #FFF6C8) drop-shadow(0 0 6px #FFE27A)'
const pond = (glow = false): Actor => ({ id: 'pond', emoji: 'prop:puddle', x: PX, y: gy(pondSize), size: pondSize, ...(glow ? { tint: POND_GLOW } : {}) })
/** 水面（東西從這裡跳出來、鑽回去） */
const WATER = { x: PX - 4, y: 68 }

// —— 網子：圖上柄在左下、網在右上（45 度）。拉起來是 0 度（網在爸爸右上方），插進河裡是轉 60 度
const NS = 30
const NET_UP: Vec = { x: 107, y: 46 }
const NET_IN: Vec = { x: 112, y: 64 }
/** 網子拉起來時，網子裡（撈到的東西在這裡） */
const IN_NET: Vec = { x: 114, y: 38 }
const net = (up = false): Actor => ({ id: 'net', emoji: 'prop:net', ...(up ? NET_UP : NET_IN), size: NS, float: true, pivot: 'center' })
/** 第 0 秒就轉好（插在河裡；dur 0 是一開始就到位） */
const netStartIn: Move = { at: 0, actor: 'net', do: 'rotateTo', amount: 60, dur: 0 }
const netUp = (at: number, dur = 0.3): Move[] => [
  { at, actor: 'net', do: 'moveTo', to: NET_UP, dur, ease: 'out' },
  { at, actor: 'net', do: 'rotateTo', amount: -60, dur, ease: 'out' },
]
const netIn = (at: number, dur = 0.35): Move[] => [
  { at, actor: 'net', do: 'moveTo', to: NET_IN, dur, ease: 'in' },
  { at, actor: 'net', do: 'rotateTo', amount: 60, dur, ease: 'in' },
]
/** 網子裡有東西在扯：網子抖、爸爸被拉得一沉 */
const tug = (times: number[]): Move[] => times.flatMap((at): Move[] => [
  { at, actor: 'net', do: 'shake', amount: 0.6, dur: 0.3 },
  { at, actor: 'dad', do: 'hop', amount: -0.8, dur: 0.3 },
])
/** 丟回天上的星星停在這裡（月亮在右上角，不要疊上去） */
const SKY_STAR: Vec = { x: 104, y: 12 }
const splash = (at: number, x = WATER.x, y = WATER.y, n = 6): Fx => ({ at, kind: 'burst', x, y, emoji: '💧', n, dur: 0.6 })

// —— 青蛙（prop:frog 是動物，會自己做小動作）
const FS = 14
const FE = eff(FS)
/** 腳踩在高度 b 上的青蛙 y */
const frogOn = (b: number) => r1(b - 0.46 * FE)
/** 疊在爸爸頭上的第 i 隻 */
const tower = (i: number): Vec => ({ x: DX + (i % 2 ? 1 : -1), y: r1(frogOn(HEAD_TOP) - i * 0.52 * FE) })
const frog = (id: string, p: Vec, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:frog', ...p, size: FS, float: true, ...more })
const fs = (at: number, id: string, pose: 'frog' | 'frog-jump'): Move => ({ at, actor: id, do: 'swap', emoji: `prop:${pose}` })
/** 呱呱叫：一鼓一鼓、冒音符 */
const croak = (id: string, times: number[]): { moves: Move[]; fx: Fx[] } => ({
  moves: times.map((at): Move => ({ at, actor: id, do: 'squash', amount: 0.2, dur: 0.22 })),
  fx: times.map((at): Fx => ({ at, kind: 'burst', actor: id, emoji: '🎵', n: 3, scale: 0.7, dur: 0.5 })),
})

// —— 鏡頭：W 停在 BASE（爸爸、網子、楊捷睿都在、夠大）
const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const BASE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.35, 88, 52)
const WIDE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.02, 80, 45)
const baseFrame = (duration: number): Cam[] => [BASE(-0.3, 0.01), BASE(duration - 0.8)]

/** W：等他選字的樣子 */
const waiting = (glow = false): Actor[] => [tree, pond(glow), boy(), dad(), net()]

const scenes: Scenes = {
  // 晚上，爸爸要打大魚！——一條大魚跳出河面又鑽回去；爸爸指著它，得意，網子往河裡一撈：好重！（W）
  go: scene({
    duration: 6.0,
    bg: BG,
    actors: [
      tree, pond(), boy(),
      dad('idle'),
      { ...net(true), x: 98, y: gy(NS) },
      { id: 'fish', emoji: 'prop:fish', x: WATER.x, y: WATER.y, size: 18, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      // 大魚跳出來又鑽回去
      { at: 0.3, actor: 'fish', do: 'pop', dur: 0.15 },
      { at: 0.3, actor: 'fish', do: 'moveTo', to: { x: 114, y: 40 }, dur: 0.45, ease: 'out' },
      { at: 0.3, actor: 'fish', do: 'rotateTo', amount: 40, dur: 0.45 },
      { at: 0.75, actor: 'fish', do: 'moveTo', to: { x: 138, y: 70 }, dur: 0.45, ease: 'in' },
      { at: 0.75, actor: 'fish', do: 'rotateTo', amount: -90, dur: 0.45 },
      { at: 1.2, actor: 'fish', do: 'vanish', dur: 0.08 },
      { at: 1.7, actor: 'fish', do: 'pop', dur: 0.15 },
      { at: 1.7, actor: 'fish', do: 'moveTo', to: { x: 120, y: 38 }, dur: 0.45, ease: 'out' },
      { at: 1.7, actor: 'fish', do: 'rotateTo', amount: 100, dur: 0.45 },
      { at: 2.15, actor: 'fish', do: 'moveTo', to: { x: 132, y: 70 }, dur: 0.4, ease: 'in' },
      { at: 2.15, actor: 'fish', do: 'rotateTo', amount: -100, dur: 0.4 },
      { at: 2.55, actor: 'fish', do: 'vanish', dur: 0.08 },
      es(0.5, 'surprised'),
      ys(0.6, 'surprised'),
      es(1.1, 'point'),
      ys(1.3, 'happy'),
      { at: 1.4, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      { at: 1.9, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      // 我來！
      es(2.4, 'smug'),
      { at: 2.5, actor: 'dad', do: 'hop', amount: 2, dur: 0.3 },
      // 拿起網子往河裡一撈
      { at: 3.0, actor: 'net', do: 'moveTo', to: NET_UP, dur: 0.2 },
      es(3.0, 'throw'),
      ...netIn(3.25, 0.3),
      es(3.55, 'pull'),
      ys(3.7, 'idle'),
      ...tug([4.0, 4.5, 5.0, 5.5]),
      { at: 4.6, actor: 'boy', do: 'swap', emoji: 'hero:yang/ponder' },
      { at: 5.5, actor: 'boy', do: 'swap', emoji: 'hero:yang/idle' },
    ],
    fx: [
      splash(0.3),
      splash(1.2, 138, 68),
      splash(1.7, 132, 68),
      splash(2.55, 132, 68),
      { at: 0.55, kind: 'pop', ...DHEAD, emoji: '❗', dur: 0.5 },
      { at: 1.4, kind: 'burst', x: YX, y: 50, emoji: '✨', n: 5, dur: 0.6 },
      splash(3.55, 120, 68, 7),
      { at: 4.1, kind: 'sweat', ...DHEAD, dur: 1.2 },
      { at: 4.6, kind: 'pop', x: 118, y: 50, emoji: '❓', dur: 0.8 },
    ],
    camera: [zoom(-0.3, 0.01, 1.3, 96, 52), BASE(2.2, 0.6), BASE(5.2)],
    cues: [
      { at: 0.3, sfx: 'splash' },
      { at: 1.2, say: '晚上，爸爸要打大魚！' },
      { at: 1.25, sfx: 'plop' },
      { at: 1.7, sfx: 'splash' },
      { at: 2.55, sfx: 'plop' },
      { at: 3.25, sfx: 'whoosh' },
      { at: 3.55, sfx: 'splash' },
      { at: 4.5, sfx: 'rumble' },
    ],
  }),

  // 打到蛙：網子裡是一隻青蛙，跳到爸爸頭上呱呱叫；爸爸甩頭、跳起來甩，青蛙跳高高又落回頭上；最後自己跳回河裡（回到 W）
  'catch:蛙': scene({
    duration: 7.4,
    bg: BG,
    actors: [...waiting(), frog('f0', IN_NET, { hidden: true })],
    moves: [
      netStartIn,
      es(0.1, 'happy'),
      ...netUp(0.1),
      { at: 0.2, actor: 'f0', do: 'pop', dur: 0.2 },
      // 跳到頭上
      fs(0.6, 'f0', 'frog-jump'),
      { at: 0.6, actor: 'f0', do: 'moveTo', to: tower(0), arc: 10, dur: 0.45 },
      fs(1.05, 'f0', 'frog'),
      { at: 1.05, actor: 'f0', do: 'squash', amount: 0.25, dur: 0.2 },
      ...netIn(0.8, 0.4),
      es(1.05, 'surprised'),
      ...croak('f0', [1.7, 2.0]).moves,
      // 甩頭
      es(2.4, 'scared'),
      { at: 2.4, actor: 'dad', do: 'shake', amount: 1.6, dur: 0.6 },
      { at: 2.4, actor: 'f0', do: 'shake', amount: 1.6, dur: 0.6 },
      ys(2.6, 'laugh'),
      // 跳起來甩：青蛙跳高高，又落回頭上
      es(3.3, 'jump'),
      { at: 3.3, actor: 'dad', do: 'hop', amount: 5, dur: 0.4 },
      { at: 3.3, actor: 'f0', do: 'hop', amount: 14, dur: 0.8 },
      { at: 3.3, actor: 'f0', do: 'spin', times: 1, dur: 0.8, pivot: 'center' },
      es(3.75, 'surprised'),
      ...croak('f0', [4.2, 4.5]).moves,
      es(4.6, 'cry'),
      // 自己跳回河裡
      fs(5.3, 'f0', 'frog-jump'),
      { at: 5.3, actor: 'f0', do: 'flip' },
      { at: 5.3, actor: 'f0', do: 'moveTo', to: WATER, arc: 12, dur: 0.55 },
      { at: 5.85, actor: 'f0', do: 'vanish', dur: 0.08 },
      ys(6.1, 'idle'),
      es(6.2, 'pull'),
      ...tug([6.6, 7.0]),
    ],
    fx: [
      { at: 0.2, kind: 'burst', x: IN_NET.x, y: IN_NET.y, emoji: '💧', n: 5, dur: 0.5 },
      { at: 1.1, kind: 'pop', x: DX - 12, y: 40, emoji: '❗', dur: 0.6 },
      ...croak('f0', [1.7, 2.0, 4.2, 4.5]).fx,
      { at: 2.5, kind: 'sweat', x: DX - 10, y: 44, dur: 1.0 },
      { at: 4.6, kind: 'burst', x: DX - 4, y: 50, emoji: '💧', n: 5, dur: 0.6 },
      splash(5.85),
    ],
    camera: [...baseFrame(7.4), zoom(0.9, 0.5, 1.5, 84, 46), { at: 1.05, dur: 0.35, do: 'punch', amount: 0.1, to: { x: DX, y: 42 } }, zoom(3.2, 0.3, 1.25, 84, 44), zoom(4.2, 0.4, 1.5, 84, 46)],
    cues: [
      { at: 0.2, sfx: 'splash' },
      { at: 0.6, sfx: 'boing' },
      { at: 1.05, sfx: 'plop' },
      { at: 1.15, say: '是蛙！蛙跳到爸爸頭上！' },
      { at: 2.4, sfx: 'whoosh' },
      { at: 3.3, sfx: 'boing' },
      { at: 4.1, sfx: 'bonk' },
      { at: 4.6, sfx: 'bubble' },
      { at: 5.85, sfx: 'splash' },
    ],
  }),

  // 打到蛇：網子裡掛著一條蛇，滑到地上；爸爸嚇得跳過楊捷睿、跳上樹發抖。蛇打個哈欠，游回河裡；爸爸滑下樹、跌坐，走回去再撈（回到 W）
  'catch:蛇': scene({
    duration: 8.0,
    bg: BG,
    actors: [...waiting(), { id: 'snake', emoji: 'prop:snake-flower', x: IN_NET.x, y: IN_NET.y + 2, size: 24, float: true, hidden: true }],
    moves: [
      netStartIn,
      es(0.1, 'happy'),
      ...netUp(0.1),
      { at: 0.2, actor: 'snake', do: 'pop', dur: 0.2 },
      { at: 0.6, actor: 'snake', do: 'moveTo', to: { x: 98, y: gy(24) }, dur: 0.35, ease: 'in' },
      es(0.6, 'surprised'),
      // 嚇得跳上樹
      es(1.0, 'flee'),
      { at: 1.0, actor: 'dad', do: 'moveTo', to: { x: 20, y: 36 }, arc: 16, dur: 0.6, ease: 'out', anticipate: 3 },
      ...netIn(1.0, 0.4),
      ys(1.05, 'surprised'),
      { at: 1.05, actor: 'boy', do: 'squash', amount: 0.2, dur: 0.3 },
      es(1.6, 'scared'),
      { at: 1.6, actor: 'tree', do: 'shake', amount: 0.6, dur: 0.4 },
      ...[2.0, 2.6, 3.2, 3.8].map((at): Move => ({ at, actor: 'dad', do: 'shake', amount: 0.8, dur: 0.4 })),
      ys(2.3, 'laugh'),
      // 蛇：看看樹上、打哈欠
      { at: 1.3, actor: 'snake', do: 'tilt', amount: -12, dur: 0.6 },
      { at: 2.0, actor: 'snake', do: 'hop', amount: 3, dur: 0.3 },
      { at: 2.4, actor: 'snake', do: 'tilt', amount: 8, dur: 0.4 },
      { at: 2.8, actor: 'snake', do: 'squash', amount: -0.3, dur: 0.8 },
      { at: 3.3, actor: 'snake', do: 'shake', amount: 0.4, dur: 0.3 },
      // 游回河裡
      { at: 3.6, actor: 'snake', do: 'flip' },
      { at: 3.6, actor: 'snake', do: 'moveTo', to: WATER, dur: 1.0, ease: 'linear' },
      ...[3.6, 3.85, 4.1, 4.35].map((at, i): Move => ({ at, actor: 'snake', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.25 })),
      { at: 4.6, actor: 'snake', do: 'vanish', dur: 0.1 },
      // 爸爸滑下樹、跌坐
      es(4.9, 'slip'),
      { at: 4.9, actor: 'dad', do: 'moveTo', to: { x: 26, y: DY }, dur: 0.4, ease: 'in' },
      es(5.3, 'fall'),
      // 走回去
      es(6.0, 'walk'),
      { at: 6.0, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.9 },
      ys(6.2, 'idle'),
      es(6.95, 'pull'),
      ...tug([7.3]),
    ],
    fx: [
      { at: 0.65, kind: 'pop', ...DHEAD, emoji: '❗', dur: 0.5 },
      { at: 1.7, kind: 'sweat', x: 28, y: 22, dur: 1.4 },
      { at: 1.35, kind: 'pop', actor: 'snake', emoji: '❓', dur: 0.6 },
      { at: 2.8, kind: 'pop', actor: 'snake', emoji: '🥱', scale: 1.5, dur: 1.0 },
      splash(4.6),
      { at: 5.35, kind: 'dizzy', x: 26, y: 56, dur: 0.8 },
    ],
    camera: [...baseFrame(8.0), { at: 0.65, dur: 0.3, do: 'punch', amount: 0.08, to: { x: 96, y: 56 } }, WIDE(0.95, 0.5), WIDE(5.8)],
    cues: [
      { at: 0.2, sfx: 'splash' },
      { at: 0.6, sfx: 'plop' },
      { at: 1.0, sfx: 'whoosh' },
      { at: 1.6, sfx: 'rumble' },
      { at: 1.7, say: '是蛇！爸爸跳上樹了！' },
      { at: 2, sfx: 'boing' },
      { at: 4.6, sfx: 'splash' },
      { at: 4.9, sfx: 'slide' },
      { at: 5.3, sfx: 'bonk' },
    ],
  }),

  // 沒有大魚。爸爸再打！——網子拉起來是空的、只滴水；爸爸哭，楊捷睿幫他加油，爸爸氣鼓鼓再撈；一顆流星掉進河裡，河亮起來（W，河在發光）
  again: scene({
    duration: 6.2,
    bg: BG,
    actors: [...waiting(), { id: 'shoot', emoji: '⭐', x: 30, y: -6, size: 11, float: true, pivot: 'center', hidden: true, tint: POND_GLOW }],
    moves: [
      netStartIn,
      es(0.2, 'happy'),
      ...netUp(0.2),
      es(0.8, 'surprised'),
      es(1.5, 'cry'),
      ...netIn(1.5, 0.35),
      { at: 1.6, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.6 },
      // 加油！
      ys(2.1, 'happy'),
      { at: 2.1, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      { at: 2.5, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      es(2.7, 'stomp'),
      { at: 2.75, actor: 'dad', do: 'hop', amount: 2, dur: 0.25 },
      es(3.4, 'pull'),
      ys(3.6, 'idle'),
      // 流星
      { at: 4.0, actor: 'shoot', do: 'enter', from: { x: 30, y: -6 }, dur: 0.01 },
      { at: 4.0, actor: 'shoot', do: 'moveTo', to: WATER, dur: 0.6, ease: 'in' },
      { at: 4.0, actor: 'shoot', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
      { at: 4.6, actor: 'shoot', do: 'vanish', dur: 0.05 },
      { at: 4.6, actor: 'pond', do: 'tint', filter: POND_GLOW },
      ys(4.7, 'point'),
      ...tug([4.9, 5.4]),
      ys(5.6, 'idle'),
    ],
    fx: [
      { at: 0.6, kind: 'burst', x: IN_NET.x, y: IN_NET.y + 4, emoji: '💧', n: 4, dur: 0.5 },
      { at: 1.0, kind: 'burst', x: IN_NET.x, y: IN_NET.y + 4, emoji: '💧', n: 3, dur: 0.5 },
      { at: 0.85, kind: 'pop', ...DHEAD, emoji: '❓', dur: 0.6 },
      { at: 1.55, kind: 'burst', x: DX - 4, y: 50, emoji: '💧', n: 5, dur: 0.6 },
      { at: 2.15, kind: 'burst', x: YX, y: 52, emoji: '✨', n: 5, dur: 0.5 },
      splash(1.85, 120, 68, 6),
      { at: 4.6, kind: 'burst', x: WATER.x, y: WATER.y - 4, emoji: '✨', n: 8, dur: 0.8 },
      { at: 4.75, kind: 'pop', actor: 'boy', emoji: '❗', dur: 0.7 },
    ],
    camera: [...baseFrame(6.2), zoom(0.5, 0.4, 1.5, 96, 46), zoom(1.9, 0.4, 1.35, 70, 52), zoom(3.8, 0.4, 1.1, 84, 45)],
    cues: [
      { at: 0.2, sfx: 'splash' },
      { at: 0.6, sfx: 'bubble' },
      { at: 0.9, say: '沒有大魚。爸爸再打！' },
      { at: 2.75, sfx: 'bonk' },
      { at: 1.85, sfx: 'splash' },
      { at: 4.0, sfx: 'whoosh' },
      { at: 4.6, sfx: 'plop' },
    ],
  }),

  // 河裡有星：網子裡是一顆大星星，爸爸用手接——好熱！星星在手上彈來彈去，爸爸熱得一直跳，一丟，把星星丟回天上（往下走）
  'river:星': scene({
    duration: 6.2,
    bg: BG,
    actors: [...waiting(true), { id: 'star', emoji: '⭐', ...IN_NET, size: 20, float: true, pivot: 'center', hidden: true, tint: POND_GLOW }],
    moves: [
      netStartIn,
      es(0.1, 'happy'),
      ...netUp(0.1),
      { at: 0.2, actor: 'star', do: 'pop', dur: 0.25 },
      { at: 0.2, actor: 'pond', do: 'tint', filter: '' },
      es(0.45, 'surprised'),
      // 接住
      es(0.9, 'hug'),
      { at: 0.9, actor: 'star', do: 'moveTo', to: { x: DX + 18, y: 56 }, arc: 4, dur: 0.35 },
      ...netIn(1.0, 0.4),
      // 好熱！彈來彈去
      es(1.3, 'hot'),
      ...[1.3, 1.75, 2.2, 2.65, 3.1].flatMap((at, i): Move[] => [
        { at, actor: 'star', do: 'hop', amount: 9, dur: 0.4 },
        { at, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 },
        { at, actor: 'star', do: 'moveTo', to: { x: DX + (i % 2 ? 20 : 16), y: 56 }, dur: 0.4 },
      ]),
      ys(1.9, 'laugh'),
      // 丟回天上
      es(3.6, 'throw'),
      { at: 3.65, actor: 'star', do: 'moveTo', to: SKY_STAR, arc: 10, dur: 0.8, ease: 'out' },
      { at: 3.65, actor: 'star', do: 'scaleTo', amount: 0.5, dur: 0.8 },
      { at: 3.65, actor: 'star', do: 'spin', times: 2, dur: 0.8, pivot: 'center' },
      es(4.4, 'happy'),
      ys(4.4, 'happy'),
      { at: 4.5, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      { at: 4.6, actor: 'dad', do: 'hop', amount: 3, dur: 0.35 },
      { at: 5.0, actor: 'star', do: 'squash', amount: 0.2, dur: 0.3 },
      { at: 5.6, actor: 'star', do: 'squash', amount: 0.2, dur: 0.3 },
    ],
    fx: [
      { at: 0.2, kind: 'burst', x: IN_NET.x, y: IN_NET.y, emoji: '✨', n: 8, dur: 0.7 },
      { at: 0.5, kind: 'pop', x: DX - 12, y: 40, emoji: '❗', dur: 0.5 },
      ...[1.35, 2.25, 3.15].map((at): Fx => ({ at, kind: 'burst', x: DX + 16, y: 58, emoji: '🔥', n: 4, scale: 0.8, dur: 0.45 })),
      { at: 1.5, kind: 'sweat', x: DX - 10, y: 44, dur: 1.6 },
      { at: 2.0, kind: 'pop', actor: 'boy', emoji: '😆', dur: 1.2 },
      { at: 4.45, kind: 'burst', x: SKY_STAR.x, y: SKY_STAR.y + 2, emoji: '✨', n: 8, dur: 0.8 },
      { at: 5.0, kind: 'burst', x: SKY_STAR.x, y: SKY_STAR.y + 2, emoji: '✨', n: 5, scale: 0.7, dur: 0.6 },
    ],
    camera: [BASE(-0.3, 0.01), zoom(0.2, 0.4, 1.45, 96, 46), zoom(1.2, 0.4, 1.5, 84, 48), WIDE(3.6, 0.6), WIDE(5.6)],
    cues: [
      { at: 0.2, sfx: 'clink' },
      { at: 1.3, say: '是星！星好熱好熱！' },
      { at: 1.35, sfx: 'tap' },
      { at: 1.75, sfx: 'boing' },
      { at: 2.2, sfx: 'tap' },
      { at: 3.1, sfx: 'tap' },
      { at: 3.65, sfx: 'whoosh' },
      { at: 4.45, sfx: 'cheer' },
    ],
  }),

  // 河裡有蛙：青蛙一隻一隻跳上爸爸的頭疊成一座塔，兩邊再各掛一隻；爸爸搖搖晃晃，被壓扁趴在地上，青蛙在他背上一起叫，再一隻一隻跳回河裡（回到 W，河在發光）
  'river:蛙': scene({
    duration: 8.0,
    bg: BG,
    actors: [
      ...waiting(true),
      ...[0, 1, 2, 3, 4].map((i) => frog(`f${i}`, i ? WATER : IN_NET, { hidden: true })),
    ],
    moves: (() => {
      // 兩邊掛的兩隻（爸爸的肩膀旁邊）
      const SIDE: Vec[] = [{ x: DX - 9, y: frogOn(58) }, { x: DX + 10, y: frogOn(58) }]
      const spot = (i: number) => (i < 3 ? tower(i) : SIDE[i - 3])
      // 壓扁以後：趴著的爸爸背上
      const FLAT: Vec[] = [70, 78, 86, 94, 62].map((x) => ({ x, y: frogOn(68) }))
      return [
        netStartIn,
        es(0.1, 'happy'),
        ...netUp(0.1),
        { at: 0.2, actor: 'f0', do: 'pop', dur: 0.2 },
        fs(0.5, 'f0', 'frog-jump'),
        { at: 0.5, actor: 'f0', do: 'moveTo', to: tower(0), arc: 10, dur: 0.4 },
        fs(0.9, 'f0', 'frog'),
        ...netIn(0.7, 0.4),
        es(0.9, 'surprised'),
        // 又一隻、又一隻
        ...[1, 2, 3, 4].flatMap((i): Move[] => {
          const at = r1(0.9 + 0.4 * i)
          return [
            { at, actor: `f${i}`, do: 'pop', dur: 0.1 },
            fs(at, `f${i}`, 'frog-jump'),
            { at, actor: `f${i}`, do: 'moveTo', to: spot(i), arc: 12, dur: 0.4 },
            fs(r1(at + 0.4), `f${i}`, 'frog'),
            { at: r1(at + 0.4), actor: 'dad', do: 'hop', amount: -1.2, dur: 0.2 },
            ...[0, 1, 2].filter((k) => k < i && k < 3).map((k): Move => ({ at: r1(at + 0.4), actor: `f${k}`, do: 'hop', amount: -1.2, dur: 0.2 })),
          ]
        }),
        es(2.0, 'scared'),
        ys(2.2, 'laugh'),
        // 搖搖晃晃
        ...[2.6, 3.0, 3.4].flatMap((at, j): Move[] => ['dad', 'f0', 'f1', 'f2', 'f3', 'f4'].map((actor): Move => ({ at, actor, do: 'moveTo', to: actor === 'dad' ? { x: DX + (j % 2 ? 2 : -2), y: DY } : { x: spot(+actor.slice(1)).x + (j % 2 ? 2 : -2), y: spot(+actor.slice(1)).y }, dur: 0.4 }))),
        // 壓扁
        es(3.9, 'flat'),
        { at: 3.9, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.1 },
        ...[0, 1, 2, 3, 4].map((i): Move => ({ at: 3.9, actor: `f${i}`, do: 'moveTo', to: FLAT[i], dur: 0.3, ease: 'in' })),
        ...croak('f1', [4.5, 5.0]).moves,
        ...croak('f3', [4.7, 5.2]).moves,
        // 一隻一隻跳回河裡
        ...[4, 3, 2, 1, 0].flatMap((i, j): Move[] => {
          const at = r1(5.5 + 0.18 * j)
          return [
            fs(at, `f${i}`, 'frog-jump'),
            { at, actor: `f${i}`, do: 'flip' },
            { at, actor: `f${i}`, do: 'moveTo', to: WATER, arc: 14, dur: 0.5 },
            { at: r1(at + 0.5), actor: `f${i}`, do: 'vanish', dur: 0.06 },
          ]
        }),
        es(6.6, 'dizzy'),
        ys(6.9, 'idle'),
        es(7.3, 'pull'),
        ...tug([7.6]),
      ]
    })(),
    fx: [
      { at: 0.2, kind: 'burst', x: IN_NET.x, y: IN_NET.y, emoji: '💧', n: 5, dur: 0.5 },
      ...[1.3, 1.7, 2.1, 2.5].map((at) => splash(at, WATER.x, WATER.y, 4)),
      { at: 1.0, kind: 'pop', x: DX - 14, y: 46, emoji: '❗', dur: 0.5 },
      { at: 2.2, kind: 'sweat', x: DX - 12, y: 46, dur: 1.6 },
      { at: 3.95, kind: 'burst', x: DX, y: 66, emoji: '💥', n: 1, dur: 0.4 },
      ...croak('f1', [4.5, 5.0]).fx,
      ...croak('f3', [4.7, 5.2]).fx,
      splash(6.0), splash(6.4),
      { at: 6.65, kind: 'dizzy', x: DX, y: 50, dur: 0.7 },
    ],
    camera: [...baseFrame(8.0), zoom(1.2, 0.6, 1.15, 86, 42), { at: 3.9, dur: 0.4, do: 'shake', amount: 1.6 }, zoom(4.0, 0.4, 1.4, 84, 54)],
    cues: [
      { at: 0.2, sfx: 'splash' },
      { at: 0.5, sfx: 'boing' },
      { at: 0.9, sfx: 'plop' },
      { at: 1.3, sfx: 'boing' },
      { at: 1.45, say: '好多蛙！都在爸爸頭上！' },
      { at: 1.7, sfx: 'bubble' },
      { at: 2.1, sfx: 'boing' },
      { at: 2.5, sfx: 'plop' },
      { at: 3.9, sfx: 'bonk' },
      { at: 5.5, sfx: 'splash' },
    ],
  }),

  // 大魚來了！大魚親爸爸！——大魚跳出來親了爸爸一下又跳回河裡，水噴了爸爸一臉；爸爸和楊捷睿笑成一團，天上的星星一閃一閃
  end: scene({
    duration: 6.8,
    bg: BG,
    actors: [
      tree, pond(), boy('happy'), dad('happy'), net(),
      { id: 'star', emoji: '⭐', ...SKY_STAR, size: 10, float: true, pivot: 'center', tint: POND_GLOW },
      { id: 'fish', emoji: 'prop:fish', x: WATER.x, y: WATER.y, size: 20, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      netStartIn,
      es(0.4, 'idle'),
      ys(0.4, 'idle'),
      { at: 0.4, actor: 'pond', do: 'shake', amount: 0.6, dur: 0.4 },
      // 大魚跳出來
      { at: 0.8, actor: 'fish', do: 'pop', dur: 0.15 },
      { at: 0.8, actor: 'fish', do: 'moveTo', to: { x: DX + 24, y: 46 }, arc: 14, dur: 0.6, ease: 'out' },
      es(1.0, 'surprised'),
      // 親一下
      { at: 1.5, actor: 'fish', do: 'moveTo', to: { x: DX + 18, y: 47 }, dur: 0.15 },
      { at: 1.65, actor: 'fish', do: 'squash', amount: 0.25, dur: 0.25 },
      { at: 1.9, actor: 'fish', do: 'moveTo', to: { x: DX + 24, y: 46 }, dur: 0.15 },
      es(1.9, 'giggle'),
      // 跳回去，水噴爸爸一臉
      { at: 2.6, actor: 'fish', do: 'moveTo', to: WATER, arc: 10, dur: 0.5, ease: 'in' },
      { at: 2.6, actor: 'fish', do: 'rotateTo', amount: -90, dur: 0.5 },
      { at: 3.1, actor: 'fish', do: 'vanish', dur: 0.06 },
      es(3.25, 'surprised'),
      { at: 3.25, actor: 'dad', do: 'shake', amount: 1, dur: 0.4 },
      ys(3.5, 'laugh'),
      es(3.9, 'laugh'),
      { at: 4.3, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.5, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 },
      // 楊捷睿跑過去，兩個抱在一起
      ys(4.9, 'hug'),
      { at: 4.9, actor: 'boy', do: 'moveTo', to: { x: DX - 14, y: YG }, dur: 0.5 },
      es(5.1, 'hug'),
      { at: 5.5, actor: 'boy', do: 'hop', amount: 2, dur: 0.3 },
      { at: 5.5, actor: 'dad', do: 'hop', amount: 1.5, dur: 0.3 },
      ...[1.2, 2.6, 4.2, 5.8].map((at): Move => ({ at, actor: 'star', do: 'squash', amount: 0.2, dur: 0.3 })),
    ],
    fx: [
      { at: 0.45, kind: 'burst', x: WATER.x, y: WATER.y - 2, emoji: '💧', n: 4, dur: 0.5 },
      splash(0.8),
      { at: 1.05, kind: 'pop', x: DX - 12, y: 40, emoji: '❗', dur: 0.5 },
      { at: 1.65, kind: 'pop', x: DX + 2, y: 42, emoji: '💋', dur: 1.0 },
      { at: 1.95, kind: 'burst', x: DX, y: 46, emoji: '💗', n: 6, dur: 0.8 },
      splash(3.1, WATER.x, WATER.y, 8),
      { at: 3.2, kind: 'burst', x: DX, y: 48, emoji: '💦', n: 7, dur: 0.6 },
      { at: 4.0, kind: 'pop', x: DX - 12, y: 40, emoji: '😆', dur: 1.2 },
      { at: 5.0, kind: 'burst', x: SKY_STAR.x, y: SKY_STAR.y + 2, emoji: '✨', n: 6, dur: 0.8 },
      { at: 5.5, kind: 'burst', x: DX - 8, y: 46, emoji: '💗', n: 6, dur: 0.9 },
    ],
    camera: [WIDE(-0.3, 0.01), zoom(0.6, 0.5, 1.45, 92, 50), { at: 1.65, dur: 0.35, do: 'punch', amount: 0.1, to: { x: DX + 4, y: 46 } }, zoom(3.4, 0.6, 1.25, 72, 50), WIDE(5.0, 0.8)],
    cues: [
      { at: 0.4, sfx: 'bubble' },
      { at: 0.8, sfx: 'splash' },
      { at: 1.0, say: '大魚來了！大魚親爸爸！' },
      { at: 1.2, sfx: 'plop' },
      { at: 1.65, sfx: 'blip' },
      { at: 2.6, sfx: 'plop' },
      { at: 3.1, sfx: 'splash' },
      { at: 3.9, sfx: 'cheer' },
      { at: 4.3, sfx: 'boing' },
    ],
  }),
}

export default scenes
