import { scene } from '../scene'
import type { Actor, Clip, Fx, Move, Vec } from '../../anim/clip'
import { arcWave } from '../../anim/shape'
import type { Scenes } from './index'

// 人馬機器人大戰怪獸：森林裡一扇門，怪獸（年獸那一套 prop:nian）從右邊走來、一屁股坐在門口；小龍（hero:dino）從門後面擠出來，坐在旁邊。
// 一隻蝴蝶想飛過去，兩個一起吼，蝴蝶嚇跑——這扇門誰都過不去。
// 人馬機器人從天上飛下來，碰！落地擺好姿勢；怪獸、小龍嚇一跳，又吼回去，人馬跺腳不認輸，兩邊瞪來瞪去。
// 打小龍：人馬一陣連環踢、連環掌，小龍卻像在被按摩，舒服到打哈欠、往後一靠打呼；人馬跳到最高用力一踩，小龍打呼更大聲。
//   人馬哭著戳一下，小龍醒了，人馬嚇得跳回原位。
// 打怪獸：人馬先倒退助跑，飛越小龍，整隻撞進怪獸的大肚子——陷進毛裡推不動，怪獸翻白眼、坐得更直，肚子一彈，人馬轉著圈飛回去、趴在地上。
// 楊捷睿拿著一根大鳥毛跑來，先搔人馬的腰，人馬笑到發抖：有了！人馬鞠躬讓路，楊捷睿走到前面。
// 摸鼻子：楊捷睿踮腳走進兩個守門的中間，怪獸好奇低頭聞——鳥毛搔在大紅鼻子上，鼻子一抽一抽，「哈…哈…」，
//   怪獸笑到整隻跳上天轉一圈，把楊捷睿震得一屁股坐回去；怪獸落地還在笑。
// 摸腳：楊捷睿蹲下去搔小龍的腳丫，腳丫一直扭，小龍笑到往後一翻、頭下腳上，腳在空中亂踢，再滾回來坐好還在笑。
// 最後楊捷睿再舉起鳥毛，怪獸、小龍嚇得跑掉；人馬和楊捷睿大笑著跑過門，又從門後面探頭揮手。
//
// 站位（每一頁都一樣，接戲靠這幾個數字）：門 x 148；怪獸 x 122（size 50，圖朝左＝面向來的人）；小龍 x 76 坐著（dino/dizzy 那張是坐姿）。
// W1（等他選「打＿」）：人馬 x 44 站著（flip 面向右）。兩個選項開頭、結尾都是這個樣子。
// W2（等他選「摸摸＿」）：人馬 x 28 指著前面（point），楊捷睿 x 50 舉著鳥毛（know）。兩個選項結尾也回到這個站位（姿勢換成大笑），接最後一頁。
// 畫的順序：小龍、怪獸在門的前面（小龍從門後、怪獸後面擠出來）；人馬、楊捷睿在最前面。最後一頁人馬、楊捷睿要「跑過門」，門改畫在他們前面。
type Cue = Clip['cues'][number]
type Cam = NonNullable<Clip['camera']>[number]
const BG = { top: '#b7ddf5', bottom: '#fff2cd', floor: '#a6cd94', scenery: 'forest' as const }

const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

const HS = 29
const HG = gy(HS)
const HX = 44
const HX2 = 28
const YS = 23
const YG = gy(YS)
const YX = 50
const DS = 25
const DG = gy(DS)
const DX = 76
const NS = 50
const NG = gy(NS)
const NX = 122
const DOOR_X = 148

/** 怪獸圖上的一點（u、v 是圖的幾分之幾）在舞台上的位置：站在 x、朝左 */
const pt = (x: number, u: number, v: number): Vec => ({ x: +(x + (u - 0.5) * NS).toFixed(1), y: +(NG + (v - 0.5) * NS).toFixed(1) })
const mouthRoar = (x: number) => pt(x, 0.36, 0.66)
const RING = '#FFD23A'

const H = (pose: string) => `hero:flyking/${pose}`
const Y = (pose: string) => `hero:yang/${pose}`
const D = (pose: string) => `hero:dino/${pose}`
const N = (pose: string) => (pose === 'nian' ? 'prop:nian' : `prop:nian-${pose}`)
const hs = (at: number, pose: string): Move => ({ at, actor: 'horse', do: 'swap', emoji: H(pose) })
const ys = (at: number, pose: string): Move => ({ at, actor: 'boy', do: 'swap', emoji: Y(pose) })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dino', do: 'swap', emoji: D(pose) })
const ns = (at: number, pose: string): Move => ({ at, actor: 'beast', do: 'swap', emoji: N(pose) })

const door: Actor = { id: 'door', emoji: '🚪', x: DOOR_X, y: gy(36), size: 36 }
const dino = (pose = 'dizzy', x = DX, more: Partial<Actor> = {}): Actor => ({ id: 'dino', emoji: D(pose), x, y: DG, size: DS, ...more })
const beast = (pose = 'nian', x = NX, more: Partial<Actor> = {}): Actor => ({ id: 'beast', emoji: N(pose), x, y: NG, size: NS, ...more })
const horse = (pose = 'idle', x = HX, more: Partial<Actor> = {}): Actor => ({ id: 'horse', emoji: H(pose), x, y: HG, size: HS, flip: true, ...more })
const boy = (pose = 'know', x = YX, more: Partial<Actor> = {}): Actor => ({ id: 'boy', emoji: Y(pose), x, y: YG, size: YS, flip: true, ...more })
/** 鳥毛舉在楊捷睿（know、面向右）舉起來的那隻手上 */
const FS = 12
const featherUp = (x: number): Vec => ({ x: x + 7, y: 46 })
/** 搔鼻子時鳥毛的位置（轉 45 度、羽毛尖朝右，碰到怪獸低頭時的紅鼻子）；搔腳時（轉 90 度、羽毛尖朝右下）碰到小龍的腳丫 */
const NOSE_FEATHER: Vec = { x: 94.5, y: 53.5 }
const FOOT_FEATHER: Vec = { x: 66, y: 69 }
/** 小龍坐姿那張圖，腳丫在最下面兩成：搔腳時拆成上身跟腳兩截，腳丫才能自己扭 */
const TOE_CUT = 0.8
const feather = (at: Vec = featherUp(YX), more: Partial<Actor> = {}): Actor => ({ id: 'feather', emoji: 'prop:feather', ...at, size: FS, float: true, pivot: 'center', ...more })
const guards = (d = dino(), b = beast()) => [d, b, door]

/** 吼的聲波：以嘴巴為中心、一圈一圈往左的「(」弧 */
function rings(at: number, c: Vec, radii: number[], width: number, dur: number): Fx[] {
  return radii.map((r, i) => arcWave(at + i * 0.06, dur, c, -1, r, width * (1 - 0.3 * (i / Math.max(1, radii.length - 1))), RING))
}

/** 怪獸是道具圖，引擎不會幫他做等待的小動作：給幾個時間點，輪流歪頭、喘口氣 */
const idleBeast = (times: number[]): Move[] => times.flatMap((at, i): Move[] => i % 2
  ? [{ at, actor: 'beast', do: 'squash', amount: -0.06, dur: 0.5 }]
  : [{ at, actor: 'beast', do: 'tilt', amount: i % 4 ? 4 : -4, dur: 0.6 }])
/** 道具圖走路：等速移動，一步一小跳 */
const trot = (at: number, actor: string, to: Vec, dur: number, steps: number, h = 2.2): Move[] => [
  { at, actor, do: 'moveTo', to, dur, ease: 'linear' },
  ...Array.from({ length: steps }, (_, i): Move => ({ at: +(at + (dur / steps) * i).toFixed(2), actor, do: 'hop', amount: h, dur: +(dur / steps).toFixed(2) })),
]
/** 鳥毛抖來抖去（搔癢）：每 0.15 秒左右歪一次 */
const wiggle = (t0: number, t1: number, amount = 28): Move[] => {
  const out: Move[] = []
  for (let t = t0, i = 0; t < t1 - 0.05; t += 0.15, i++) out.push({ at: +t.toFixed(2), actor: 'feather', do: 'tilt', amount: i % 2 ? -amount : amount, dur: 0.15 })
  return out
}

/** 換頁時鏡頭不跳：每一段開頭、結尾都定在（幾乎）全景，中間交給自動取景 */
const holdWide = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.02, to: { x: 80, y: 45 } })
const release = (at: number, dur = 0.6): Cam => ({ at, dur, do: 'zoom', amount: 1 })
const START = holdWide(-0.3, 0.01)
const frame = (duration: number, rel = 0.4): Cam[] => [START, release(rel), holdWide(duration - 0.8, 0.5)]

const scenes: Scenes = {
  // 怪獸和小龍坐在門口。——怪獸一步一跳走來、一屁股坐下；小龍從門後面擠出來坐旁邊；蝴蝶想飛過去，兩個一起吼，蝴蝶嚇跑
  arena: scene({
    duration: 5.6,
    bg: BG,
    actors: [
      dino('idle', DX, { hidden: true }),
      beast('nian', 176),
      door,
      { id: 'fly', emoji: 'prop:butterfly-side', x: -10, y: 40, size: 11, float: true, flip: true },
    ],
    moves: [
      // 門後面有人：門先抖兩下
      { at: 0, actor: 'door', do: 'shake', amount: 0.8, dur: 0.25 },
      { at: 0.3, actor: 'door', do: 'shake', amount: 0.8, dur: 0.25 },
      ...trot(0, 'beast', { x: NX, y: NG }, 1.1, 4, 2.5),
      // 一屁股坐下
      { at: 1.15, actor: 'beast', do: 'squash', amount: 0.3, dur: 0.35 },
      { at: 1.6, actor: 'beast', do: 'tilt', amount: -5, dur: 0.5 },
      // 小龍從門後面（怪獸後面）擠出來，坐到旁邊
      { at: 0.9, actor: 'dino', do: 'enter', from: { x: DOOR_X, y: DG }, dur: 1.0 },
      ds(2.0, 'dizzy'),
      { at: 2.0, actor: 'dino', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 2.5, actor: 'beast', do: 'squash', amount: -0.08, dur: 0.4 },
      { at: 2.6, actor: 'dino', do: 'hop', amount: 2, dur: 0.3 },
      // 蝴蝶飄過來，想從門上面過去
      { at: 2.6, actor: 'fly', do: 'moveTo', to: { x: 92, y: 30 }, dur: 1.1 },
      ...[0, 1, 2, 3].map((i): Move => ({ at: +(2.6 + 0.27 * i).toFixed(2), actor: 'fly', do: 'hop', amount: 3, dur: 0.27 })),
      // 吼！
      { at: 3.4, actor: 'beast', do: 'squash', amount: -0.15, dur: 0.3 },
      ns(3.7, 'roar'),
      { at: 3.7, actor: 'beast', do: 'shake', amount: 0.8, dur: 0.6 },
      ds(3.75, 'roar'),
      { at: 3.75, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.8, actor: 'fly', do: 'flip' },
      { at: 3.8, actor: 'fly', do: 'moveTo', to: { x: -16, y: 16 }, dur: 0.7, ease: 'in' },
      { at: 3.8, actor: 'fly', do: 'spin', times: 2, dur: 0.7 },
      // 坐回去，得意
      ns(4.4, 'nian'),
      ds(4.45, 'dizzy'),
      { at: 4.8, actor: 'beast', do: 'hop', amount: 2, dur: 0.3 },
      { at: 5.0, actor: 'dino', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      { at: 1.15, kind: 'puff', actor: 'beast', n: 5, dur: 0.5 },
      { at: 2.0, kind: 'puff', actor: 'dino', dur: 0.45 },
      { at: 3.4, kind: 'pop', actor: 'fly', emoji: '🎵', dur: 0.5 },
      ...rings(3.72, mouthRoar(NX), [6, 12, 18, 24], 2.4, 0.5),
      { at: 3.85, kind: 'pop', actor: 'fly', emoji: '❗', dur: 0.6 },
      { at: 4.5, kind: 'pop', actor: 'beast', emoji: '😤', dx: -8, dur: 1.0 },
      { at: 4.6, kind: 'pop', actor: 'dino', emoji: '😤', dur: 0.9 },
    ],
    camera: [...frame(5.6), { at: 1.15, dur: 0.3, do: 'shake', amount: 0.6 }, { at: 3.7, dur: 0.5, do: 'shake', amount: 0.8 }],
    cues: [
      ...[0, 2].map((i): Cue => ({ at: +(0.1 + 0.25 * i).toFixed(2), sfx: 'tap' })),
      { at: 1.15, sfx: 'plop' },
      { at: 1.5, say: '怪獸和小龍坐在門口。' },
      { at: 2.0, sfx: 'plop' },
      { at: 3.7, sfx: 'rumble' },
      { at: 3.85, sfx: 'whoosh' },
    ],
  }),

  // 人馬機器人來了！——從天上斜斜飛下來，碰！落地擺姿勢；兩個守門的嚇一跳、又吼回去；人馬跺腳不認輸，兩邊瞪出火花（W1）
  charge: scene({
    duration: 5.0,
    bg: BG,
    actors: [...guards(), horse('dash', HX, { hidden: true })],
    moves: [
      { at: 0.05, actor: 'horse', do: 'enter', from: { x: -14, y: 22 }, dur: 0.65, ease: 'in' },
      { at: 0.05, actor: 'dino', do: 'tilt', amount: 8, dur: 0.5 },
      hs(0.7, 'stomp'),
      { at: 0.7, actor: 'horse', do: 'squash', amount: 0.35, dur: 0.3 },
      // 嚇一跳
      ns(0.75, 'shock'),
      { at: 0.75, actor: 'beast', do: 'hop', amount: 7, dur: 0.4 },
      ds(0.8, 'surprised'),
      { at: 0.8, actor: 'dino', do: 'hop', amount: 5, dur: 0.35 },
      hs(1.15, 'point'),
      { at: 1.15, actor: 'horse', do: 'tilt', amount: -6, dur: 0.5 },
      ns(1.55, 'nian'),
      ds(1.6, 'dizzy'),
      // 吼回去，人馬被吹得往後仰
      { at: 1.9, actor: 'beast', do: 'squash', amount: -0.15, dur: 0.3 },
      ns(2.2, 'roar'),
      { at: 2.2, actor: 'beast', do: 'shake', amount: 0.8, dur: 0.6 },
      ds(2.25, 'roar'),
      { at: 2.25, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 },
      hs(2.3, 'duck'),
      { at: 2.3, actor: 'horse', do: 'shake', amount: 0.6, dur: 0.5 },
      ns(2.9, 'nian'),
      ds(2.95, 'dizzy'),
      // 不認輸：跺腳
      hs(3.0, 'stomp'),
      { at: 3.05, actor: 'horse', do: 'hop', amount: 4, dur: 0.3 },
      { at: 3.4, actor: 'horse', do: 'hop', amount: 4, dur: 0.3 },
      { at: 3.3, actor: 'beast', do: 'squash', amount: -0.1, dur: 0.4 },
      hs(4.2, 'idle'),
    ],
    fx: [
      { at: 0.05, kind: 'pop', actor: 'dino', emoji: '❓', dur: 0.6 },
      { at: 0.7, kind: 'puff', actor: 'horse', n: 6, dur: 0.5 },
      { at: 0.75, kind: 'burst', actor: 'horse', emoji: '✨', n: 8, dy: 8, dur: 0.7 },
      { at: 0.8, kind: 'pop', actor: 'beast', emoji: '❗', dx: -8, dur: 0.7 },
      { at: 0.85, kind: 'sweat', actor: 'dino', dur: 0.7 },
      ...rings(2.22, mouthRoar(NX), [6, 12, 18, 24, 30], 2.6, 0.55),
      { at: 3.05, kind: 'pop', actor: 'horse', emoji: '💢', dur: 1.0 },
      { at: 3.3, kind: 'burst', x: 84, y: 44, emoji: '⚡', n: 1, dur: 0.4, scale: 1.6 },
      { at: 3.75, kind: 'burst', x: 88, y: 42, emoji: '⚡', n: 1, dur: 0.4, scale: 1.6 },
      { at: 3.5, kind: 'pop', actor: 'dino', emoji: '😤', dur: 0.9 },
      { at: 3.4, kind: 'pop', actor: 'beast', emoji: '😤', dx: -8, dur: 1.0 },
    ],
    camera: [...frame(5.0, 0.3), { at: 0.7, dur: 0.4, do: 'shake', amount: 1.3 }, { at: 2.2, dur: 0.5, do: 'shake', amount: 0.8 }],
    cues: [
      { at: 0.05, sfx: 'whoosh' },
      { at: 0.7, sfx: 'bonk' },
      { at: 0.95, say: '人馬機器人來了！' },
      { at: 2.2, sfx: 'rumble' },
      { at: 3.05, sfx: 'tap' },
      { at: 3.3, sfx: 'laser' },
    ],
  }),

  // 他打小龍，小龍睡了！——連環踢、連環掌，小龍卻像被按摩，舒服到打哈欠、往後一靠打呼；人馬跳最高用力一踩，小龍打呼更大聲。
  // 人馬哭著戳一下，小龍醒來，人馬嚇得跳回原位（回到 W1）
  'duel:龍': scene({
    duration: 6.3,
    bg: BG,
    actors: [...guards(), horse()],
    moves: [
      hs(0.05, 'stomp'),
      { at: 0.05, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 0.4, actor: 'horse', do: 'squash', amount: -0.25, dur: 0.25 },
      // 連環踢、連環掌：一下一下打在小龍身上
      hs(0.6, 'kick'),
      { at: 0.6, actor: 'horse', do: 'moveTo', to: { x: 54, y: HG }, dur: 0.18, ease: 'in' },
      ...[0.8, 1.1, 1.4, 1.7, 2.0].flatMap((at, i): Move[] => [
        hs(at - 0.05, i % 2 ? 'push' : 'kick'),
        { at, actor: 'dino', do: 'squash', amount: 0.12, dur: 0.2 },
      ]),
      // 好舒服……
      { at: 1.2, actor: 'dino', do: 'tilt', amount: 7, dur: 0.5 },
      { at: 1.7, actor: 'dino', do: 'tilt', amount: -7, dur: 0.5 },
      ds(2.2, 'roar'),
      { at: 2.2, actor: 'dino', do: 'squash', amount: -0.2, dur: 0.6 },
      hs(2.25, 'surprised'),
      { at: 2.25, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      // 往後一靠，閉上眼睡著（坐姿圖整個放平會像倒栽，只仰一點）
      ds(2.85, 'doze'),
      { at: 2.9, actor: 'dino', do: 'rotateTo', amount: 28, dur: 0.45 },
      ...[3.5, 4.1, 4.7].map((at): Move => ({ at, actor: 'dino', do: 'squash', amount: 0.08, dur: 0.5 })),
      // 用最大的力氣：跳到最高，轉一圈，踩下去
      hs(3.1, 'angry'),
      { at: 3.1, actor: 'horse', do: 'squash', amount: -0.3, dur: 0.3 },
      hs(3.4, 'jump'),
      { at: 3.4, actor: 'horse', do: 'hop', amount: 16, dur: 0.6 },
      { at: 3.4, actor: 'horse', do: 'spin', times: 1, dur: 0.6, pivot: 'center' },
      hs(3.95, 'stomp'),
      { at: 4.05, actor: 'dino', do: 'squash', amount: 0.15, dur: 0.3 },
      // 沒用：哭
      hs(4.5, 'cry'),
      { at: 4.5, actor: 'horse', do: 'shake', amount: 0.6, dur: 0.5 },
      // 戳一下，小龍醒來，人馬嚇得跳回去
      hs(5.0, 'reach'),
      { at: 5.0, actor: 'horse', do: 'moveTo', to: { x: 56, y: HG }, dur: 0.15 },
      ds(5.2, 'dizzy'),
      { at: 5.2, actor: 'dino', do: 'rotateTo', amount: -28, dur: 0.3 },
      { at: 5.2, actor: 'dino', do: 'hop', amount: 4, dur: 0.35 },
      hs(5.3, 'scared'),
      { at: 5.3, actor: 'horse', do: 'moveTo', to: { x: HX, y: HG }, arc: 4, dur: 0.4, ease: 'out' },
      hs(5.8, 'idle'),
      { at: 5.75, actor: 'dino', do: 'shake', amount: 0.6, dur: 0.4 },
      // 怪獸在旁邊偷笑
      { at: 4.3, actor: 'beast', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.65, actor: 'beast', do: 'hop', amount: 3, dur: 0.3 },
      ...idleBeast([0.6, 2.0, 3.4, 5.4]),
    ],
    fx: [
      { at: 0.05, kind: 'pop', actor: 'horse', emoji: '💢', dur: 0.8 },
      { at: 0.1, kind: 'pop', actor: 'dino', emoji: '❗', dur: 0.7 },
      ...[0.8, 1.1, 1.4, 1.7, 2.0].map((at): Fx => ({ at, kind: 'burst', actor: 'dino', emoji: '💥', n: 1, dx: -6, dy: 10, dur: 0.25, scale: 0.6 })),
      { at: 1.2, kind: 'pop', actor: 'dino', emoji: '😌', dur: 1.0 },
      { at: 2.2, kind: 'pop', actor: 'dino', emoji: '🥱', dur: 0.8 },
      { at: 2.35, kind: 'pop', actor: 'horse', emoji: '❓', dur: 0.8 },
      { at: 3.0, kind: 'zzz', actor: 'dino', dur: 2.2, scale: 1.5 },
      { at: 4.35, kind: 'pop', actor: 'beast', emoji: '😆', dx: -8, dur: 0.9 },
      { at: 5.8, kind: 'sweat', actor: 'horse', dur: 0.5 },
      { at: 4.0, kind: 'burst', actor: 'dino', emoji: '💥', n: 1, dy: 6, dur: 0.4, scale: 1.4 },
      { at: 4.15, kind: 'burst', actor: 'dino', emoji: '💤', n: 6, dur: 0.8 },
      { at: 4.55, kind: 'sweat', actor: 'horse', dur: 0.7 },
      { at: 5.25, kind: 'pop', actor: 'dino', emoji: '❗', dur: 0.6 },
    ],
    camera: [
      ...frame(6.3, 0.3),
      ...[0.8, 1.4, 2.0].map((at): Cam => ({ at, dur: 0.15, do: 'shake', amount: 0.3 })),
      { at: 3.95, dur: 0.35, do: 'punch', amount: 0.06, to: { x: 66, y: 60 } },
      { at: 3.95, dur: 0.4, do: 'shake', amount: 1.3 },
    ],
    cues: [
      ...[0.8, 1.1, 1.4, 1.7, 2.0].map((at): Cue => ({ at, sfx: 'tap' })),
      { at: 1.3, say: '他打小龍，小龍睡了！' },
      { at: 3.4, sfx: 'whoosh' },
      { at: 3.95, sfx: 'bonk' },
      { at: 5.15, sfx: 'tap' },
      { at: 5.3, sfx: 'boing' },
    ],
  }),

  // 怪獸坐好，他飛回去了！——倒退助跑、飛越小龍、整隻撞進怪獸的大肚子：陷在毛裡推不動，怪獸翻白眼坐得更直；
  // 肚子一彈，人馬轉著圈飛回去、趴在地上冒星星，小龍偷笑；人馬爬起來走回原位（回到 W1）
  'duel:獸': scene({
    duration: 6.3,
    bg: BG,
    actors: [...guards(), horse()],
    moves: [
      hs(0.05, 'point'),
      { at: 0.05, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      // 倒退助跑
      hs(0.5, 'walk'),
      { at: 0.5, actor: 'horse', do: 'moveTo', to: { x: 25, y: HG }, dur: 0.6 },
      hs(1.15, 'dash'),
      { at: 1.15, actor: 'horse', do: 'squash', amount: -0.25, dur: 0.3 },
      // 飛越小龍，撞進肚子
      { at: 1.45, actor: 'horse', do: 'moveTo', to: { x: 94, y: HG }, arc: 16, dur: 0.45, ease: 'in' },
      hs(1.9, 'push'),
      { at: 1.9, actor: 'horse', do: 'squash', amount: 0.35, dur: 0.25 },
      { at: 1.9, actor: 'beast', do: 'squash', amount: 0.18, dur: 0.35 },
      { at: 2.15, actor: 'horse', do: 'shake', amount: 0.8, dur: 0.6 },
      // 坐好：挺直一下，動也不動
      { at: 2.3, actor: 'beast', do: 'squash', amount: -0.1, dur: 0.4 },
      // 肚子一彈
      { at: 2.8, actor: 'beast', do: 'squash', amount: 0.22, dur: 0.18 },
      hs(2.85, 'slip'),
      { at: 2.85, actor: 'horse', do: 'moveTo', to: { x: 24, y: HG }, arc: 32, dur: 0.9, ease: 'out' },
      { at: 2.85, actor: 'horse', do: 'spin', times: -2, dur: 0.9, pivot: 'center' },
      hs(3.75, 'flat'),
      // 小龍偷笑
      { at: 3.9, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.25, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 },
      // 怪獸拍拍肚子
      { at: 4.0, actor: 'beast', do: 'tilt', amount: -5, dur: 0.5 },
      { at: 4.5, actor: 'beast', do: 'hop', amount: 2, dur: 0.3 },
      // 爬起來走回去
      hs(4.6, 'dizzy'),
      hs(5.2, 'walk'),
      { at: 5.2, actor: 'horse', do: 'moveTo', to: { x: HX, y: HG }, dur: 0.7 },
      hs(5.9, 'idle'),
      { at: 6.0, actor: 'dino', do: 'hop', amount: 2, dur: 0.25 },
      ...idleBeast([0.6, 5.3]),
    ],
    fx: [
      { at: 0.05, kind: 'pop', actor: 'horse', emoji: '💢', dur: 0.9 },
      { at: 0.4, kind: 'pop', actor: 'beast', emoji: '😑', dx: -8, dur: 0.8 },
      { at: 1.9, kind: 'puff', actor: 'beast', n: 5, dur: 0.4 },
      { at: 2.2, kind: 'sweat', actor: 'horse', dur: 0.7 },
      { at: 2.3, kind: 'pop', actor: 'beast', emoji: '😑', dx: -8, dur: 1.0 },
      { at: 3.75, kind: 'puff', actor: 'horse', n: 5, dur: 0.5 },
      { at: 3.8, kind: 'dizzy', actor: 'horse', dur: 1.6 },
      { at: 3.95, kind: 'pop', actor: 'dino', emoji: '😆', dur: 0.9 },
    ],
    camera: [
      ...frame(6.3, 0.3),
      // 助跑那一段整個舞台都要看得到（跑多遠、要飛越誰）
      holdWide(0.45, 0.4),
      release(1.9, 0.4),
      { at: 1.9, dur: 0.35, do: 'punch', amount: 0.06, to: { x: 100, y: 52 } },
      { at: 3.75, dur: 0.35, do: 'shake', amount: 1.2 },
    ],
    cues: [
      { at: 1.45, sfx: 'whoosh' },
      { at: 1.9, sfx: 'boing' },
      { at: 1.95, say: '怪獸坐好，他飛回去了！' },
      { at: 2.8, sfx: 'boing' },
      { at: 2.85, sfx: 'whoosh' },
      { at: 3.75, sfx: 'bonk' },
      { at: 4.25, sfx: 'boing' },
      { at: 4.8, sfx: 'tap' },
    ],
  }),

  // 楊捷睿來了，手上有根鳥毛！——跑進來舉起一根大鳥毛；先搔人馬的腰，人馬笑到發抖：有了！人馬鞠躬讓路，楊捷睿走到前面（W2）
  idea: scene({
    duration: 6.4,
    bg: BG,
    actors: [...guards(), horse(), boy('dash', 24, { hidden: true }), feather(featherUp(24), { hidden: true })],
    moves: [
      { at: 0.1, actor: 'boy', do: 'enter', from: { x: -16, y: YG }, dur: 0.7, ease: 'out' },
      ys(0.8, 'know'),
      { at: 0.85, actor: 'feather', do: 'pop', dur: 0.3 },
      { at: 1.2, actor: 'feather', do: 'tilt', amount: 18, dur: 0.3 },
      { at: 1.5, actor: 'feather', do: 'tilt', amount: -18, dur: 0.3 },
      // 人馬轉頭看
      { at: 1.0, actor: 'horse', do: 'flip' },
      { at: 1.0, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      // 搔人馬的腰
      ys(1.85, 'reach'),
      { at: 1.85, actor: 'feather', do: 'moveTo', to: { x: 36, y: 68 }, dur: 0.25 },
      { at: 1.85, actor: 'feather', do: 'rotateTo', amount: 45, dur: 0.25 },
      ...wiggle(2.1, 3.1),
      hs(2.15, 'giggle'),
      { at: 2.15, actor: 'horse', do: 'shake', amount: 0.9, dur: 0.9 },
      hs(2.9, 'laugh'),
      { at: 2.9, actor: 'horse', do: 'hop', amount: 5, dur: 0.4 },
      // 有了！
      ys(3.3, 'know'),
      { at: 3.3, actor: 'feather', do: 'moveTo', to: featherUp(24), dur: 0.25 },
      { at: 3.3, actor: 'feather', do: 'rotateTo', amount: -45, dur: 0.25 },
      hs(3.5, 'know'),
      { at: 3.5, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.75, actor: 'beast', do: 'tilt', amount: 6, dur: 0.5 },
      { at: 3.8, actor: 'dino', do: 'tilt', amount: -6, dur: 0.5 },
      // 鞠躬讓路，楊捷睿走到前面
      { at: 4.2, actor: 'horse', do: 'flip' },
      hs(4.2, 'walk'),
      { at: 4.2, actor: 'horse', do: 'moveTo', to: { x: HX2, y: HG }, dur: 0.6 },
      ys(4.2, 'walk'),
      { at: 4.2, actor: 'boy', do: 'moveTo', to: { x: YX, y: YG }, dur: 0.7 },
      { at: 4.2, actor: 'feather', do: 'moveTo', to: featherUp(YX), dur: 0.7 },
      hs(4.85, 'bow'),
      ys(4.95, 'know'),
      { at: 5.0, actor: 'boy', do: 'hop', amount: 2, dur: 0.25 },
      hs(5.6, 'point'),
      ...idleBeast([0.5, 2.0, 5.0]),
    ],
    fx: [
      { at: 0.85, kind: 'burst', actor: 'feather', emoji: '✨', n: 8, dur: 0.7 },
      { at: 1.05, kind: 'pop', actor: 'horse', emoji: '❓', dur: 0.7 },
      { at: 2.95, kind: 'burst', actor: 'horse', emoji: '😂', n: 5, dur: 0.7 },
      { at: 3.5, kind: 'pop', actor: 'horse', emoji: '💡', dur: 1.0 },
      { at: 3.85, kind: 'pop', actor: 'beast', emoji: '❓', dx: -8, dur: 0.8 },
    ],
    camera: frame(6.4, 0.3),
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 0.85, sfx: 'blip' },
      { at: 0.95, say: '楊捷睿來了，手上有根鳥毛！' },
      { at: 1.25, sfx: 'tap' },
      { at: 2.1, sfx: 'plop' },
      { at: 2.9, sfx: 'boing' },
      { at: 3.5, sfx: 'blip' },
      { at: 5.25, sfx: 'tap' },
    ],
  }),

  // 摸摸鼻子，怪獸笑到跳起來！——楊捷睿踮腳走到兩個守門的中間，怪獸低頭聞；鳥毛搔在大紅鼻子上，鼻子一抽一抽，「哈……哈……」，
  // 怪獸笑到跳上天轉一圈，把楊捷睿震得一屁股坐回去；怪獸落地還在笑，大家都笑了
  'tickle:鼻': scene({
    duration: 5.6,
    bg: BG,
    actors: [...guards(), horse('point', HX2), boy(), feather()],
    moves: [
      ys(0.05, 'sneak'),
      { at: 0.05, actor: 'boy', do: 'moveTo', to: { x: 92, y: YG }, dur: 0.85 },
      { at: 0.05, actor: 'feather', do: 'moveTo', to: featherUp(92), dur: 0.85 },
      // 怪獸好奇，低頭過來聞
      { at: 0.7, actor: 'beast', do: 'moveTo', to: { x: 116, y: NG }, dur: 0.4 },
      { at: 0.7, actor: 'beast', do: 'rotateTo', amount: -8, dur: 0.4 },
      ys(0.95, 'know'),
      { at: 0.95, actor: 'feather', do: 'moveTo', to: NOSE_FEATHER, dur: 0.2 },
      { at: 0.95, actor: 'feather', do: 'rotateTo', amount: 45, dur: 0.2 },
      ...wiggle(1.15, 2.3, 18),
      // 鼻子一抽一抽
      ...[1.3, 1.6, 1.9].map((at): Move => ({ at, actor: 'beast', do: 'squash', amount: -0.08, dur: 0.18 })),
      // 哈……哈……（吸氣拉長）
      ns(2.25, 'shock'),
      { at: 2.25, actor: 'beast', do: 'squash', amount: -0.25, dur: 0.55 },
      { at: 2.3, actor: 'beast', do: 'rotateTo', amount: 8, dur: 0.3 },
      // 笑到跳起來
      ns(2.85, 'nian'),
      { at: 2.85, actor: 'beast', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.8 },
      { at: 2.85, actor: 'beast', do: 'hop', amount: 14, dur: 0.8 },
      { at: 2.85, actor: 'beast', do: 'spin', times: 1, dur: 0.8, pivot: 'center' },
      // 楊捷睿被震得一屁股坐回去，鳥毛飛上天再飄回手上
      ys(2.9, 'fall'),
      { at: 2.9, actor: 'boy', do: 'moveTo', to: { x: YX, y: YG }, arc: 8, dur: 0.5, ease: 'out' },
      { at: 2.9, actor: 'feather', do: 'moveTo', to: { x: 70, y: 24 }, dur: 0.5, ease: 'out' },
      { at: 2.9, actor: 'feather', do: 'spin', times: 2, dur: 1.0 },
      { at: 2.9, actor: 'feather', do: 'rotateTo', amount: -45, dur: 1.0 },
      { at: 3.4, actor: 'feather', do: 'moveTo', to: featherUp(YX), dur: 1.2 },
      // 落地還在笑
      ...[3.75, 4.1, 4.45, 4.8].map((at, i): Move => ({ at, actor: 'beast', do: 'hop', amount: 6 - i, dur: 0.33 })),
      { at: 3.75, actor: 'beast', do: 'shake', amount: 1.0, dur: 1.3 },
      { at: 5.1, actor: 'beast', do: 'tilt', amount: -6, dur: 0.45 },
      // 小龍也被嚇到，又跟著笑
      ds(2.9, 'surprised'),
      { at: 2.9, actor: 'dino', do: 'hop', amount: 4, dur: 0.3 },
      ds(3.6, 'dizzy'),
      { at: 4.2, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 },
      ys(3.85, 'laugh'),
      { at: 3.95, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.35, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      ys(4.7, 'know'),
      hs(3.0, 'laugh'),
      { at: 3.2, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 3.7, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      hs(4.9, 'point'),
    ],
    fx: [
      { at: 1.15, kind: 'pop', x: 100, y: 36, emoji: '👃', dur: 1.1 },
      { at: 2.3, kind: 'sweat', actor: 'boy', dur: 0.6 },
      { at: 2.85, kind: 'burst', actor: 'beast', emoji: '🤣', n: 8, dur: 1.0 },
      { at: 2.9, kind: 'puff', actor: 'beast', n: 6, dur: 0.5 },
      { at: 3.65, kind: 'puff', actor: 'beast', n: 6, dur: 0.5 },
      { at: 3.8, kind: 'pop', actor: 'beast', emoji: '😂', dx: -8, dur: 1.4 },
      { at: 4.25, kind: 'pop', actor: 'dino', emoji: '😆', dur: 0.8 },
      { at: 4.3, kind: 'burst', actor: 'beast', emoji: '😂', n: 5, dur: 0.8 },
    ],
    camera: [
      START,
      { at: 0.95, dur: 0.4, do: 'zoom', amount: 2.0, to: { x: 106, y: 48 } },
      holdWide(2.8, 0.3),
      { at: 3.65, dur: 0.4, do: 'shake', amount: 1.4 },
      { at: 3.7, dur: 0.35, do: 'punch', amount: 0.05, to: { x: 110, y: 50 } },
      release(4.0, 0.4),
      holdWide(4.8, 0.5),
    ],
    cues: [
      { at: 1.15, say: '摸摸鼻子，怪獸笑到跳起來！' },
      { at: 2.25, sfx: 'bubble' },
      { at: 2.85, sfx: 'boing' },
      { at: 3.65, sfx: 'bonk' },
      { at: 3.95, sfx: 'cheer' },
      { at: 4.6, sfx: 'plop' },
    ],
  }),

  // 摸摸小腳，小龍笑到頭下腳上！——楊捷睿蹲下去搔小龍的腳丫（小龍拆成上身跟腳兩截，腳丫自己扭來扭去）；
  // 小龍笑到往後一翻、頭下腳上，腳在空中亂踢，鳥毛追上去再搔；最後滾回來坐好還在笑
  'tickle:腳': scene({
    duration: 5.6,
    bg: BG,
    actors: [
      dino(),
      dino('dizzy', DX, { id: 'toes', half: 'bottom', cut: TOE_CUT, hidden: true }),
      beast(), door, horse('point', HX2), boy(), feather(),
    ],
    moves: [
      ys(0.05, 'reach'),
      { at: 0.05, actor: 'feather', do: 'moveTo', to: FOOT_FEATHER, dur: 0.45 },
      { at: 0.05, actor: 'feather', do: 'rotateTo', amount: 90, dur: 0.45 },
      ...wiggle(0.5, 2.2, 30),
      // 鳥毛碰到腳的那一刻拆成兩截（看起來還是同一隻）
      { at: 0.5, actor: 'dino', do: 'swap', emoji: D('dizzy'), half: 'top', cut: TOE_CUT },
      { at: 0.5, actor: 'toes', do: 'pop', dur: 0.01 },
      // 腳丫扭來扭去，身體憋笑發抖
      ...[0.6, 0.9, 1.2, 1.5, 1.8].flatMap((at, i): Move[] => [
        { at, actor: 'toes', do: 'shake', amount: 1.2, dur: 0.28 },
        { at, actor: 'toes', do: 'hop', amount: i % 2 ? 1.2 : 0.6, dur: 0.28 },
      ]),
      { at: 1.0, actor: 'dino', do: 'shake', amount: 0.5, dur: 1.2 },
      // 笑到往後一翻，頭下腳上
      { at: 2.15, actor: 'dino', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 2.15, actor: 'toes', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 2.4, actor: 'toes', do: 'vanish', dur: 0.01 },
      { at: 2.4, actor: 'dino', do: 'swap', emoji: D('happy'), half: 'whole' },
      { at: 2.4, actor: 'dino', do: 'rotateTo', amount: 180, dur: 0.5, pivot: 'center' },
      { at: 2.4, actor: 'dino', do: 'hop', amount: 8, dur: 0.5 },
      // 腳在空中亂踢，鳥毛追上去
      { at: 2.9, actor: 'feather', do: 'moveTo', to: { x: 74, y: 44 }, dur: 0.3 },
      { at: 2.9, actor: 'feather', do: 'rotateTo', amount: -90, dur: 0.3 },
      ys(2.9, 'know'),
      ...wiggle(3.2, 4.2, 32),
      ...[2.95, 3.25, 3.55, 3.85].map((at, i): Move => ({ at, actor: 'dino', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.3, pivot: 'center' })),
      ...[2.95, 3.55].map((at): Move => ({ at, actor: 'dino', do: 'hop', amount: 3, dur: 0.3 })),
      // 滾回來坐好，還在笑
      { at: 4.2, actor: 'feather', do: 'moveTo', to: featherUp(YX), dur: 0.4 },
      { at: 4.2, actor: 'dino', do: 'rotateTo', amount: 180, dur: 0.45, pivot: 'center' },
      { at: 4.2, actor: 'dino', do: 'hop', amount: 6, dur: 0.45 },
      ds(4.65, 'dizzy'),
      { at: 5.0, actor: 'dino', do: 'hop', amount: 2, dur: 0.3 },
      ys(4.25, 'laugh'),
      { at: 4.6, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      ys(5.0, 'know'),
      hs(2.5, 'laugh'),
      { at: 2.7, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 3.3, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      hs(5.0, 'point'),
      // 怪獸看呆了
      { at: 2.6, actor: 'beast', do: 'hop', amount: 3, dur: 0.3 },
      ...idleBeast([0.6, 1.9, 4.0, 5.1]),
    ],
    fx: [
      { at: 0.9, kind: 'sweat', actor: 'dino', dur: 0.7 },
      { at: 1.5, kind: 'pop', actor: 'dino', emoji: '😆', dur: 0.8 },
      { at: 2.4, kind: 'burst', actor: 'dino', emoji: '🤣', n: 8, dur: 0.9 },
      { at: 3.2, kind: 'pop', actor: 'dino', emoji: '😂', dx: 12, dy: 24, dur: 1.0 },
      { at: 2.6, kind: 'pop', actor: 'beast', emoji: '😮', dx: -8, dur: 1.0 },
      { at: 4.65, kind: 'puff', actor: 'dino', dur: 0.4 },
      { at: 4.7, kind: 'burst', actor: 'dino', emoji: '😆', n: 5, dur: 0.8 },
    ],
    camera: [
      START,
      { at: 0.3, dur: 0.5, do: 'zoom', amount: 2.2, to: { x: 66, y: 70 } },
      { at: 2.3, dur: 0.4, do: 'zoom', amount: 1.5, to: { x: 72, y: 46 } },
      { at: 2.9, dur: 0.3, do: 'punch', amount: 0.05, to: { x: 76, y: 48 } },
      release(4.2, 0.4),
      holdWide(4.8, 0.5),
    ],
    cues: [
      { at: 0.5, sfx: 'blip' },
      { at: 0.9, say: '摸摸小腳，小龍笑到頭下腳上！' },
      { at: 2.4, sfx: 'boing' },
      { at: 2.95, sfx: 'boing' },
      { at: 3.55, sfx: 'boing' },
      { at: 4.2, sfx: 'boing' },
      { at: 4.65, sfx: 'cheer' },
    ],
  }),

  // 怪獸跑了！他們大笑跑過門！——楊捷睿再舉起鳥毛一揮，怪獸、小龍嚇得往右邊逃走；人馬和楊捷睿大笑，衝過門，又從門後面探頭揮手
  win: scene({
    duration: 6.0,
    bg: BG,
    actors: [dino(), beast(), horse('point', HX2), boy(), feather(), door],
    moves: [
      { at: 0.1, actor: 'feather', do: 'tilt', amount: 30, dur: 0.25 },
      { at: 0.35, actor: 'feather', do: 'tilt', amount: -30, dur: 0.25 },
      { at: 0.1, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      // 不要再搔了！
      ns(0.3, 'shock'),
      { at: 0.3, actor: 'beast', do: 'hop', amount: 8, dur: 0.4 },
      ds(0.35, 'surprised'),
      { at: 0.35, actor: 'dino', do: 'hop', amount: 5, dur: 0.35 },
      ns(0.8, 'flee'),
      { at: 0.8, actor: 'beast', do: 'flip' },
      ...trot(0.8, 'beast', { x: 196, y: NG }, 0.8, 4, 3),
      { at: 0.95, actor: 'dino', do: 'flip' },
      { at: 0.95, actor: 'dino', do: 'moveTo', to: { x: 190, y: DG }, dur: 1.0, ease: 'in', anticipate: 3 },
      // 大笑
      ys(1.7, 'laugh'),
      hs(1.7, 'laugh'),
      { at: 1.8, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      { at: 1.95, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 2.25, actor: 'boy', do: 'hop', amount: 4, dur: 0.35 },
      { at: 2.4, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      // 跑過門（門畫在他們前面：跑到門後面就看不見了）
      ys(2.9, 'dash'),
      hs(2.9, 'dash'),
      { at: 2.9, actor: 'boy', do: 'moveTo', to: { x: 150, y: YG }, dur: 1.0, ease: 'in' },
      { at: 2.9, actor: 'feather', do: 'moveTo', to: featherUp(150), dur: 1.0, ease: 'in' },
      { at: 3.0, actor: 'horse', do: 'moveTo', to: { x: 150, y: HG }, dur: 1.1, ease: 'in' },
      { at: 3.9, actor: 'boy', do: 'vanish', dur: 0.1 },
      { at: 3.9, actor: 'feather', do: 'vanish', dur: 0.1 },
      { at: 4.1, actor: 'horse', do: 'vanish', dur: 0.1 },
      { at: 4.2, actor: 'door', do: 'shake', amount: 1, dur: 0.4 },
      // 從門後面探出來揮手
      ys(4.5, 'wave'),
      { at: 4.5, actor: 'boy', do: 'flip' },
      // 從門後面探出來，再跑回前面
      { at: 4.5, actor: 'boy', do: 'moveTo', to: { x: 148, y: YG }, dur: 0.01 },
      { at: 4.5, actor: 'boy', do: 'pop', dur: 0.05 },
      { at: 4.55, actor: 'boy', do: 'moveTo', to: { x: 128, y: YG }, arc: 4, dur: 0.4, ease: 'out' },
      hs(4.75, 'wave'),
      { at: 4.75, actor: 'horse', do: 'flip' },
      { at: 4.75, actor: 'horse', do: 'moveTo', to: { x: 148, y: HG }, dur: 0.01 },
      { at: 4.75, actor: 'horse', do: 'pop', dur: 0.05 },
      { at: 4.8, actor: 'horse', do: 'moveTo', to: { x: 104, y: HG }, arc: 6, dur: 0.45, ease: 'out' },
      { at: 4.85, actor: 'boy', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 5.3, actor: 'horse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 5.25, actor: 'boy', do: 'tilt', amount: 8, dur: 0.4 },
      { at: 5.7, actor: 'horse', do: 'hop', amount: 4, dur: 0.3 },
    ],
    fx: [
      { at: 0.1, kind: 'swoosh', actor: 'feather', to: { x: 120, y: 45 }, n: 10, color: '#FFFFFF', width: 2, dur: 0.3 },
      { at: 0.35, kind: 'pop', actor: 'beast', emoji: '❗', dx: -8, dur: 0.6 },
      { at: 0.4, kind: 'sweat', actor: 'dino', dur: 0.6 },
      { at: 0.85, kind: 'burst', actor: 'beast', emoji: '💧', n: 5, dur: 0.6 },
      { at: 4.2, kind: 'burst', actor: 'door', emoji: '🎉', n: 8, dur: 1.0 },
      { at: 4.25, kind: 'burst', actor: 'door', emoji: '✨', n: 6, dy: 10, dur: 0.9 },
      { at: 5.0, kind: 'burst', x: 116, y: 42, emoji: '⭐', n: 8, dur: 1.0 },
    ],
    camera: frame(6.0, 0.3),
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 0.3, sfx: 'boing' },
      { at: 0.8, say: '怪獸跑了！他們大笑跑過門！' },
      { at: 0.85, sfx: 'bubble' },
      { at: 1.8, sfx: 'boing' },
      { at: 2.9, sfx: 'whoosh' },
      { at: 4.2, sfx: 'cheer' },
      { at: 4.8, sfx: 'whoosh' },
    ],
  }),
}

export default scenes
