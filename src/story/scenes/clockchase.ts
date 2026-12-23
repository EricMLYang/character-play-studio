import { scene } from '../scene'
import { pressStack } from '../../anim/helpers'
import type { Actor, Clip, Fx, Move, Vec } from '../../anim/clip'
import { arcWave } from '../../anim/shape'
import type { Scenes } from './index'

// 小偷的肚子會叫：小鼠（hero:mouse）從桌上偷走大鐘，抱在肚子前躲進草叢；人馬機器人（hero:flyking）跳上火車衝鋒（hero:trainmachine，紅色的火車機器人）去追。
// 開快：一路衝過草叢、撞上磚牆，人馬整隻貼在牆上滑下來，頭上腫一個包，包越腫越大變成包子，被他自己吃掉；走回去重來（回到 W1）。
// 開慢：火車踮腳一步一步走，連蝸牛都超過他們；草叢裡傳來咕嚕咕嚕——是小鼠肚子前的鐘在響，小鼠拚命把鐘按下去、冒汗。人馬下車湊過去聽。
// 鐘大叫三聲，小鼠一聲跳一下，第三下跳到最高、鐘也飛出去：畫面停在半空中等他選誰去接。
// 馬：人馬飛身抱住小鼠，小鼠也抱住他；鐘掉在地上。車：火車張開手接住鐘，鐘變好大、整台變成大鐘車載著人馬跑一圈；小鼠沒人接，掉進草叢。
// 小鼠鞠躬說對不起，鐘自己用小腳跳回桌上；天黑了，大家打哈欠睡著。最後鐘又大叫，大家跳起來：人馬落在火車頭上，小鼠撲上桌抱住鐘，抖得跟鐘一樣。
//
// 站位（接戲靠這幾個數字）：桌子 x 18（鐘的家）、草叢 x 122、磚牆 x 150（三層，開快撞的就是它）。三個人的圖都朝左：火車、人馬要往右看都 flip。
// W0（偷完）：小鼠躲在草叢後面（x 122），只露出頭，鐘抱在肚子前、被草叢擋住。
// W1（等他選「火車開＿了」）：火車 x 50 擺衝刺姿勢，人馬坐在火車頭上（RIDE）指著前面。「快」演完回到這裡。
// W2（慢的結尾）：火車踮腳走到 x 58，人馬下車蹲在草叢前（x 92）聽。
// W3（鐘叫完、等他選「看＿接」）：小鼠跳到半空（114, 32），鐘飛到另一邊（70, 18），畫面停在這一刻。
// E（兩個「接」的結尾、下一頁開頭）：火車 x 58、鐘在地上 x 76、人馬 x 90、小鼠 x 107 站在草叢前面。
type Cue = Clip['cues'][number]
type Cam = NonNullable<Clip['camera']>[number]
const BG = { top: '#bce4f8', bottom: '#fff1d5', floor: '#e0ba91', scenery: 'city' as const }
/** 天黑時掛在天上的月亮（左上，不擋到樓） */
const moon = (hidden = false): Actor => ({ id: 'moon', emoji: '🌙', x: 118, y: 14, size: 11, float: true, hidden })
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

const TS = 30
const TG = gy(TS)
const TX = 50
const TX2 = 58
const HS = 22
const HG = gy(HS)
/** 人馬坐在火車頭上（腳踩在頭盔上，不蓋到火車的臉） */
const RIDE = 47
const HX2 = 92
const MS = 20
const MG = gy(MS)
const MX = 122
const CS = 8
/** 鐘抱在小鼠肚子前：比小鼠的 y 低這麼多 */
const BELLY = 4
/** 鐘放在地上、放在桌上 */
const CG = gy(CS)
const HOME: Vec = { x: 18, y: 59.6 }
const CX_E = 76
const MX_E = 107
const HX_E = 90
const UP_M: Vec = { x: 114, y: 32 }
const UP_C: Vec = { x: 70, y: 18 }

const T = (pose: string) => `hero:trainmachine/${pose}`
const H = (pose: string) => `hero:flyking/${pose}`
const M = (pose: string) => `hero:mouse/${pose}`
const ts = (at: number, pose: string): Move => ({ at, actor: 'train', do: 'swap', emoji: T(pose) })
const hs = (at: number, pose: string): Move => ({ at, actor: 'horse', do: 'swap', emoji: H(pose) })
const ms = (at: number, pose: string): Move => ({ at, actor: 'mouse', do: 'swap', emoji: M(pose) })

const table: Actor = { id: 'table', emoji: 'prop:table', x: 18, y: gy(16), size: 16 }
/** 街底的磚牆：三層疊起來，比火車頭上的人馬還高（開太快會一頭撞上去） */
const WALL_STEP = 13
const wall: Actor[] = [0, 1, 2].map((i) => ({ id: `wall${i}`, emoji: 'prop:brick-wall', x: 150, y: gy(26) - WALL_STEP * i, size: 26 }))
const bush: Actor = { id: 'bush', emoji: 'prop:bush', x: MX, y: gy(12), size: 12 }
const train = (pose = 'dash', x = TX, more: Partial<Actor> = {}): Actor => ({ id: 'train', emoji: T(pose), x, y: TG, size: TS, flip: true, ...more })
const horse = (pose = 'point', x = TX, y = RIDE, more: Partial<Actor> = {}): Actor => ({ id: 'horse', emoji: H(pose), x, y, size: HS, flip: true, ...more })
const mouse = (pose = 'hungry', x = MX, y = MG, more: Partial<Actor> = {}): Actor => ({ id: 'mouse', emoji: M(pose), x, y, size: MS, ...more })
const clock = (at: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'clock', emoji: 'prop:alarm-clock', ...at, size: CS, ...more })
/** 鐘在小鼠肚子前的位置（小鼠朝右時肚子在右邊一點） */
const belly = (x: number, y = MG, right = false): Vec => ({ x: x + (right ? 1 : -1), y: y + BELLY })

/** 小鼠抱著鐘一起移動（鐘跟著肚子） */
const carry = (at: number, x: number, y: number, dur: number, right = false, ease: Move['ease'] = 'inOut'): Move[] => [
  { at, actor: 'mouse', do: 'moveTo', to: { x, y }, dur, ease },
  { at, actor: 'clock', do: 'moveTo', to: belly(x, y, right), dur, ease },
]
/** 一起跳一下（小鼠抱著鐘、人馬坐在火車上） */
const hopAll = (at: number, ids: string[], amount: number, dur: number): Move[] => ids.map((actor) => ({ at, actor, do: 'hop', amount, dur }))
/** 踮腳走：一步一小跳，抱著、坐著的一起跳 */
const tiptoe = (at: number, ids: string[], dur: number, steps: number, h = 1.6): Move[] =>
  Array.from({ length: steps }, (_, i) => hopAll(+(at + (dur / steps) * i).toFixed(2), ids, h, +(dur / steps).toFixed(2))).flat()
/** 火車載著人馬走 */
const rideTo = (at: number, x: number, dur: number, ease: Move['ease'] = 'inOut'): Move[] => [
  { at, actor: 'train', do: 'moveTo', to: { x, y: TG }, dur, ease },
  { at, actor: 'horse', do: 'moveTo', to: { x, y: RIDE }, dur, ease },
]

/** 鐘在響：兩邊一圈一圈的「(」「)」；k 越大圈越多 */
const RING = '#FFD23A'
function ringing(at: number, k = 2, dur = 0.45, width = 2.2): Fx[] {
  return [6, 10, 14].slice(0, k).flatMap((r, i) => ([-1, 1] as const).map((side) =>
    arcWave(+(at + i * 0.06).toFixed(2), dur, (w) => w('clock'), side, r, width * (1 - 0.25 * i), RING)))
}
/** 鐘響時自己抖、跳 */
const rattle = (at: number, dur: number, amount = 1): Move[] => [
  { at, actor: 'clock', do: 'shake', amount, dur },
  { at, actor: 'clock', do: 'tilt', amount: 10 * amount, dur: Math.min(dur, 0.3) },
]
/** 火車頭上冒白煙 */
const smoke = (at: number, dur: number): Fx => ({ at, dur, kind: 'zzz', actor: 'train', emoji: '☁️', dx: -18, dy: 8, scale: 1.6 })

/** 換頁時鏡頭不跳：每一段開頭、結尾都定在（幾乎）全景，中間交給自動取景 */
const holdWide = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.02, to: { x: 80, y: 45 } })
const release = (at: number, dur = 0.6): Cam => ({ at, dur, do: 'zoom', amount: 1 })
const START = holdWide(-0.3, 0.01)
const frame = (duration: number, rel = 0.4): Cam[] => [START, release(rel), holdWide(duration - 0.8, 0.5)]

const scenes: Scenes = {
  // 小鼠偷了大鐘，抱在肚子前。——小鼠踮著腳從右邊溜進來，左看右看，把桌上的鐘抱到肚子前，偷笑，再踮腳溜回草叢後面躲好（W0）
  theft: scene({
    duration: 6.4,
    bg: BG,
    actors: [table, ...wall, mouse('sneak', 34, MG, { hidden: true }), clock(HOME), bush],
    moves: [
      { at: 0.1, actor: 'mouse', do: 'enter', from: { x: 172, y: MG }, dur: 1.5, ease: 'linear' },
      ...tiptoe(0.1, ['mouse'], 1.5, 7),
      // 左看右看
      { at: 1.7, actor: 'mouse', do: 'flip' },
      { at: 2.0, actor: 'mouse', do: 'flip' },
      // 伸手，抱到肚子前
      ms(2.25, 'reach'),
      { at: 2.25, actor: 'mouse', do: 'moveTo', to: { x: 30, y: MG }, dur: 0.2 },
      { at: 2.5, actor: 'clock', do: 'moveTo', to: belly(30), arc: 3, dur: 0.25 },
      ms(2.75, 'hungry'),
      { at: 2.75, actor: 'mouse', do: 'squash', amount: 0.2, dur: 0.25 },
      // 偷笑
      ...hopAll(3.15, ['mouse', 'clock'], 3, 0.3),
      ...hopAll(3.5, ['mouse', 'clock'], 2, 0.25),
      { at: 3.1, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/smug' },
      // 轉身溜回草叢
      { at: 3.85, actor: 'mouse', do: 'flip' },
      { at: 3.85, actor: 'clock', do: 'moveTo', to: belly(30, MG, true), dur: 0.05 },
      ...carry(3.95, MX, MG, 1.4, true, 'linear'),
      ...tiptoe(3.95, ['mouse', 'clock'], 1.4, 7),
      { at: 4, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/hungry' },
      { at: 5.4, actor: 'mouse', do: 'flip' },
      { at: 5.4, actor: 'clock', do: 'moveTo', to: belly(MX), dur: 0.05 },
      { at: 5.45, actor: 'bush', do: 'shake', amount: 0.7, dur: 0.4 },
      ...hopAll(5.9, ['mouse', 'clock'], 1.5, 0.3),
      { at: 5.5, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/peek' },
      { at: 6.2, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/hungry' },
    ],
    fx: [
      { at: 1.75, kind: 'pop', actor: 'mouse', emoji: '👀', dur: 0.5 },
      { at: 2.5, kind: 'burst', actor: 'clock', emoji: '✨', n: 6, dur: 0.6 },
    ],
    camera: [...frame(6.4, 0.3), { at: 2.75, dur: 0.35, do: 'punch', amount: 0.06, to: { x: 30, y: 62 } }],
    cues: [
      { at: 0.4, sfx: 'tap' },
      { at: 1.0, sfx: 'tap' },
      { at: 1.6, sfx: 'tap' },
      { at: 2.5, sfx: 'blip' },
      { at: 2.75, say: '小鼠偷了大鐘，抱在肚子前。' },
      { at: 3.15, sfx: 'boing' },
      { at: 4.3, sfx: 'tap' },
      { at: 5.45, sfx: 'slide' },
    ],
  }),

  // 人馬機器人跳上火車！——火車冒著煙衝進來煞車；人馬跑進來，回頭一看桌上的鐘不見了；指著草叢，蹲低、跳上火車的頭（W1）
  partners: scene({
    duration: 6.0,
    bg: BG,
    actors: [table, ...wall, mouse(), clock(belly(MX)), bush, train('dash', TX, { hidden: true }), horse('dash', 30, HG, { hidden: true })],
    moves: [
      { at: 0.05, actor: 'train', do: 'enter', from: { x: -22, y: TG }, dur: 0.85, ease: 'out' },
      { at: 0.45, actor: 'horse', do: 'enter', from: { x: -16, y: HG }, dur: 0.75, ease: 'out' },
      ts(1.0, 'idle'),
      // 鐘呢？
      hs(1.25, 'surprised'),
      { at: 1.25, actor: 'horse', do: 'flip' },
      { at: 1.3, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      // 在那裡！
      { at: 1.95, actor: 'horse', do: 'flip' },
      hs(1.95, 'point'),
      { at: 2.0, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      ms(2.05, 'duck'),
      ms(2.7, 'hungry'),
      ts(2.0, 'point'),
      // 蹲低，跳上火車的頭
      hs(2.45, 'jump'),
      { at: 2.45, actor: 'horse', do: 'squash', amount: 0.25, dur: 0.25 },
      { at: 2.7, actor: 'horse', do: 'moveTo', to: { x: TX, y: RIDE }, arc: 14, dur: 0.5 },
      ts(2.7, 'surprised'),
      { at: 3.2, actor: 'train', do: 'squash', amount: 0.22, dur: 0.3 },
      ...pressStack(3.2, 0.3, 0.22, TS, ['horse']),
      hs(3.2, 'point'),
      ts(3.55, 'dash'),
      // 噗噗，準備出發
      { at: 3.9, actor: 'train', do: 'squash', amount: -0.08, dur: 0.3 },
      ...pressStack(3.9, 0.3, -0.08, TS, ['horse']),
      { at: 4.5, actor: 'train', do: 'squash', amount: -0.08, dur: 0.3 },
      ...pressStack(4.5, 0.3, -0.08, TS, ['horse']),
      { at: 4.2, actor: 'horse', do: 'tilt', amount: 6, dur: 0.4 },
      ...hopAll(4.9, ['mouse', 'clock'], 1.5, 0.3),
      { at: 4.9, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/scared' },
      { at: 5.8, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/hungry' },
    ],
    fx: [
      smoke(0.1, 1.3),
      { at: 0.9, kind: 'puff', actor: 'train', n: 5, dur: 0.45 },
      { at: 1.3, kind: 'pop', x: 14, y: 50, emoji: '❓', dur: 0.8 },
      { at: 1.35, kind: 'pop', actor: 'horse', emoji: '❗', dur: 0.6 },
      { at: 2.0, kind: 'sweat', actor: 'mouse', dur: 0.7 },
      { at: 3.2, kind: 'puff', actor: 'train', n: 5, dur: 0.45 },
      smoke(3.6, 2.4),
    ],
    camera: [...frame(6.0, 0.3), { at: 3.2, dur: 0.3, do: 'shake', amount: 0.7 }],
    cues: [
      { at: 0.05, sfx: 'whoosh' },
      { at: 0.7, sfx: 'whoosh' },
      { at: 1.3, sfx: 'blip' },
      { at: 2.25, sfx: 'tap' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.2, sfx: 'plop' },
      { at: 3.0, say: '人馬機器人跳上火車！' },
      { at: 4.2, sfx: 'tap' },
    ],
  }),

  // 太快了！人馬的頭上有個包子！——火車咻一聲衝過草叢（風把小鼠吹得縮下去），一頭撞上磚牆；人馬整隻飛出去貼在牆上、滑下來坐著，
  // 頭上腫起一個包，越腫越大，啵！變成一個包子；小鼠在草叢後面偷笑。人馬把包子吃掉，兩個走回去、人馬再跳上火車（回到 W1）
  'speed:快': scene({
    duration: 7.6,
    bg: BG,
    actors: [table, ...wall, mouse(), clock(belly(MX)), bush, train(), horse(),
      { id: 'bump', emoji: 'prop:bump', x: 136, y: 50, size: 8, hidden: true, float: true }],
    moves: [
      { at: 0.05, actor: 'train', do: 'squash', amount: -0.15, dur: 0.25 },
      hs(0.1, 'surprised'),
      ...rideTo(0.3, 122, 0.5, 'in'),
      // 風把小鼠吹得縮進草叢
      ms(0.45, 'duck'),
      { at: 0.55, actor: 'bush', do: 'shake', amount: 1.2, dur: 0.5 },
      { at: 0.55, actor: 'bush', do: 'tilt', amount: 12, dur: 0.4 },
      // 碰！火車撞牆，人馬飛出去貼在牆上
      { at: 0.8, actor: 'train', do: 'squash', amount: 0.3, dur: 0.25 },
      { at: 0.8, actor: 'horse', do: 'moveTo', to: { x: 133, y: 42 }, dur: 0.12, ease: 'in' },
      { at: 0.8, actor: 'horse', do: 'rotateTo', amount: 15, dur: 0.12 },
      { at: 0.92, actor: 'horse', do: 'shake', amount: 0.8, dur: 0.3 },
      { at: 0.95, actor: 'train', do: 'moveTo', to: { x: 96, y: TG }, dur: 0.5, ease: 'out' },
      ts(1.0, 'dizzy'),
      hs(1.2, 'slip'),
      { at: 1.25, actor: 'horse', do: 'moveTo', to: { x: 136, y: HG }, dur: 0.4, ease: 'in' },
      { at: 1.25, actor: 'horse', do: 'rotateTo', amount: -15, dur: 0.3 },
      hs(1.6, 'dizzy'),
      // 腫一個包、越腫越大
      { at: 1.75, actor: 'bump', do: 'pop', dur: 0.25 },
      { at: 2.3, actor: 'bump', do: 'scaleTo', amount: 1.3, dur: 0.25, ease: 'back' },
      { at: 2.9, actor: 'bump', do: 'scaleTo', amount: 1.3, dur: 0.25, ease: 'back' },
      // 小鼠探頭出來偷笑
      ms(1.9, 'hungry'),
      ms(2.3, 'giggle'),
      { at: 2.35, actor: 'mouse', do: 'shake', amount: 0.6, dur: 0.8 },
      // 啵！變成包子
      { at: 3.55, actor: 'bump', do: 'squash', amount: -0.3, dur: 0.15 },
      { at: 3.7, actor: 'bump', do: 'swap', emoji: 'prop:bao' },
      { at: 3.7, actor: 'bump', do: 'scaleTo', amount: 1.15, dur: 0.2, ease: 'back' },
      hs(3.8, 'surprised'),
      ms(3.6, 'hungry'),
      // 拿下來吃掉
      hs(4.35, 'eat'),
      { at: 4.35, actor: 'bump', do: 'moveTo', to: { x: 132, y: 60 }, dur: 0.25, ease: 'in' },
      { at: 4.6, actor: 'bump', do: 'vanish', dur: 0.12 },
      { at: 4.6, actor: 'horse', do: 'squash', amount: 0.2, dur: 0.25 },
      { at: 4.95, actor: 'horse', do: 'squash', amount: 0.15, dur: 0.2 },
      // 走回去，再跳上火車
      { at: 5.1, actor: 'train', do: 'flip' },
      ts(5.1, 'walk'),
      { at: 5.1, actor: 'train', do: 'moveTo', to: { x: TX, y: TG }, dur: 1.0 },
      { at: 5.1, actor: 'horse', do: 'flip' },
      hs(5.1, 'walk'),
      { at: 5.1, actor: 'horse', do: 'moveTo', to: { x: 80, y: HG }, dur: 0.85 },
      ms(5.3, 'duck'),
      hs(5.95, 'jump'),
      { at: 6.0, actor: 'horse', do: 'moveTo', to: { x: TX, y: RIDE }, arc: 12, dur: 0.5 },
      { at: 6.1, actor: 'train', do: 'flip' },
      ts(6.1, 'dash'),
      { at: 6.5, actor: 'train', do: 'squash', amount: 0.2, dur: 0.3 },
      ...pressStack(6.5, 0.3, 0.2, TS, ['horse']),
      { at: 6.5, actor: 'horse', do: 'flip' },
      hs(6.5, 'point'),
      ms(6.4, 'hungry'),
    ],
    fx: [
      { at: 0.55, kind: 'burst', actor: 'bush', emoji: '🍃', n: 7, dur: 0.7 },
      { at: 0.9, kind: 'burst', x: 138, y: 38, n: 1, dur: 0.45, scale: 1.5 },
      { at: 0.95, kind: 'burst', x: 136, y: 38, emoji: '⭐', n: 7, dur: 0.8 },
      { at: 1.0, kind: 'dizzy', actor: 'train', dur: 2.0 },
      { at: 1.75, kind: 'dizzy', actor: 'horse', dy: -6, dur: 1.6 },
      { at: 3.7, kind: 'burst', actor: 'bump', emoji: '✨', n: 7, dur: 0.7 },
      { at: 3.85, kind: 'pop', actor: 'horse', emoji: '❗', dx: -10, dur: 0.6 },
    ],
    camera: [
      START,
      { at: 0.25, dur: 0.6, do: 'zoom', amount: 1.15, to: { x: 150, y: 30 } },
      { at: 0.92, dur: 0.45, do: 'shake', amount: 1.8 },
      { at: 0.92, dur: 0.35, do: 'punch', amount: 0.07, to: { x: 132, y: 44 } },
      release(1.4, 0.4),
      { at: 2.0, dur: 0.5, do: 'zoom', amount: 1.22, to: { x: 113, y: 56 } },
      release(4.9, 0.5),
      holdWide(6.8, 0.5),
    ],
    cues: [
      { at: 0.3, sfx: 'whoosh' },
      { at: 0.8, sfx: 'bonk' },
      { at: 0.92, sfx: 'crack' },
      { at: 1.6, say: '太快了！人馬的頭上有個包子！' },
      { at: 1.75, sfx: 'boing' },
      { at: 3.7, sfx: 'poof' },
      { at: 4.6, sfx: 'gulp' },
      { at: 6, sfx: 'whoosh' },
      { at: 6.5, sfx: 'plop' },
    ],
  }),

  // 慢慢開。聽！誰的肚子在叫？——火車踮著腳一步一步走，一隻蝸牛咻地超過他們；草叢裡咕嚕一聲、又一聲（小鼠肚子前的鐘在響）。
  // 小鼠慌張地把鐘按下去、冒汗；人馬下車，踮腳湊到草叢前面豎起耳朵（W2）
  'speed:慢': scene({
    duration: 7.4,
    bg: BG,
    actors: [table, ...wall, mouse(), clock(belly(MX)), bush, train(), horse(),
      { id: 'snail', emoji: 'prop:snail', x: 178, y: gy(11), size: 11, flip: true, hidden: true }],
    moves: [
      ts(0.1, 'sneak'),
      hs(0.15, 'listen'),
      ...rideTo(0.3, TX2, 2.9, 'linear'),
      ...tiptoe(0.3, ['train', 'horse'], 2.9, 6, 1.4),
      // 蝸牛都比他們快
      { at: 0.5, actor: 'snail', do: 'enter', from: { x: -12, y: gy(11) }, dur: 2.6, ease: 'linear' },
      { at: 1.4, actor: 'horse', do: 'swap', emoji: 'hero:flyking/doubt' },
      { at: 2.2, actor: 'horse', do: 'swap', emoji: 'hero:flyking/listen' },
      { at: 3.15, actor: 'snail', do: 'vanish', dur: 0.05 },
      // 咕嚕（一）
      ...rattle(1.95, 0.4, 0.6),
      { at: 1.95, actor: 'bush', do: 'shake', amount: 0.5, dur: 0.4 },
      // 咕嚕（二）：小鼠探頭、慌張
      ...rattle(2.75, 0.5, 0.8),
      { at: 2.75, actor: 'bush', do: 'shake', amount: 0.7, dur: 0.5 },
      ms(2.85, 'scared'),
      ms(3.4, 'hungry'),
      // 人馬下車，踮腳湊過去聽
      hs(3.3, 'jump'),
      { at: 3.35, actor: 'horse', do: 'moveTo', to: { x: 80, y: HG }, arc: 6, dur: 0.45 },
      hs(3.85, 'sneak'),
      { at: 3.9, actor: 'horse', do: 'moveTo', to: { x: HX2, y: HG }, dur: 0.9, ease: 'linear' },
      ...tiptoe(3.9, ['horse'], 0.9, 4, 1.4),
      hs(4.85, 'listen'),
      ts(4.0, 'listen'),
      // 咕嚕（三）最大聲：鐘頂出草叢，小鼠拚命按下去
      ...carry(5.0, MX, MG - 6, 0.15),
      ...rattle(5.0, 0.7, 1.2),
      { at: 5.0, actor: 'bush', do: 'shake', amount: 1, dur: 0.6 },
      ms(5.0, 'scared'),
      { at: 5.1, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      ...carry(5.75, MX, MG, 0.2),
      ms(5.75, 'hungry'),
      { at: 5.8, actor: 'mouse', do: 'squash', amount: 0.2, dur: 0.3 },
      hs(6.2, 'ponder'),
      { at: 5.85, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/peek' },
      { at: 6.75, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/hungry' },
    ],
    fx: [
      { at: 0.3, kind: 'pop', actor: 'train', emoji: 'prop:turtle', dx: -20, dy: 8, dur: 1.6, scale: 1.6 },
      ...ringing(1.95, 1, 0.4, 1.6),
      { at: 2.0, kind: 'pop', actor: 'horse', emoji: '❗', dur: 0.5 },
      ...ringing(2.75, 2, 0.45, 1.8),
      { at: 2.85, kind: 'sweat', actor: 'mouse', dur: 0.8 },
      ...ringing(5.0, 2, 0.55, 2.0),
      { at: 5.05, kind: 'sweat', actor: 'mouse', dur: 1.0 },
      { at: 5.2, kind: 'pop', actor: 'horse', emoji: '👂', dx: 4, dur: 0.8 },
      { at: 6.3, kind: 'pop', actor: 'horse', emoji: '❓', dur: 0.9 },
    ],
    camera: [
      ...frame(7.4, 0.3),
      { at: 4.8, dur: 0.5, do: 'zoom', amount: 1.6, to: { x: 108, y: 80 } },
      release(6.3, 0.3),
    ],
    cues: [
      { at: 0.8, sfx: 'tap' },
      { at: 1.0, say: '慢慢開。聽！誰的肚子在叫？' },
      { at: 1.95, sfx: 'rumble' },
      { at: 2.75, sfx: 'rumble' },
      { at: 3.35, sfx: 'whoosh' },
      { at: 3.8, sfx: 'plop' },
      { at: 5.0, sfx: 'rumble' },
      { at: 5.75, sfx: 'slide' },
      { at: 6.3, sfx: 'blip' },
    ],
  }),

  // 大鐘一叫，小鼠就跳！——鐘叮鈴鈴大叫，小鼠嚇得從草叢裡跳起來，湊在旁邊聽的人馬嚇得一屁股坐倒；再叫，再跳；
  // 第三下跳到最高，鐘也從肚子前飛出去：停在半空中（W3），等他選誰去接
  ring: scene({
    duration: 4.4,
    bg: BG,
    actors: [table, ...wall, mouse(), clock(belly(MX)), bush, train('listen', TX2), horse('ponder', HX2, HG)],
    moves: [
      // 叮鈴鈴（一）
      ...rattle(0.25, 0.5, 1.2),
      ms(0.3, 'surprised'),
      ...hopAll(0.3, ['mouse', 'clock'], 14, 0.55),
      hs(0.3, 'surprised'),
      { at: 0.3, actor: 'horse', do: 'moveTo', to: { x: 88, y: HG }, dur: 0.3, ease: 'out' },
      hs(0.65, 'fall'),
      ts(0.4, 'surprised'),
      { at: 0.4, actor: 'train', do: 'hop', amount: 4, dur: 0.35 },
      // 叮鈴鈴（二）
      ...rattle(1.25, 0.5, 1.4),
      ...hopAll(1.3, ['mouse', 'clock'], 18, 0.6),
      hs(1.45, 'surprised'),
      { at: 1.5, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      // 叮鈴鈴（三）：跳到最高，鐘飛出去
      ...rattle(2.2, 0.5, 1.6),
      { at: 2.15, actor: 'mouse', do: 'squash', amount: 0.25, dur: 0.15 },
      ms(2.3, 'jump'),
      { at: 2.3, actor: 'mouse', do: 'moveTo', to: { x: UP_M.x, y: UP_M.y + 2 }, dur: 0.6, ease: 'out' },
      { at: 2.3, actor: 'clock', do: 'moveTo', to: { x: UP_C.x, y: UP_C.y + 2 }, dur: 0.7, ease: 'out' },
      { at: 2.3, actor: 'clock', do: 'spin', times: 1, dur: 0.7, pivot: 'center' },
      // 停在半空中：慢慢飄到最高點
      { at: 2.95, actor: 'mouse', do: 'moveTo', to: UP_M, dur: 1.4, ease: 'out' },
      { at: 3.05, actor: 'clock', do: 'moveTo', to: UP_C, dur: 1.3, ease: 'out' },
      ...rattle(3.1, 1.1, 1),
      ts(2.6, 'surprised'),
      hs(2.6, 'surprised'),
    ],
    fx: [
      ...ringing(0.25, 2),
      { at: 0.4, kind: 'pop', actor: 'mouse', emoji: '❗', dur: 0.5 },
      ...ringing(1.25, 3),
      { at: 1.4, kind: 'sweat', actor: 'mouse', dur: 0.6 },
      ...ringing(2.2, 3, 0.5, 2.6),
      ...ringing(3.1, 2, 0.5),
      { at: 2.7, kind: 'pop', actor: 'horse', emoji: '❗', dur: 1.2 },
      { at: 2.75, kind: 'pop', actor: 'train', emoji: '❗', dur: 1.2 },
      { at: 3.0, kind: 'sweat', actor: 'mouse', dur: 0.9 },
    ],
    camera: [...frame(4.4, 0.3), { at: 0.25, dur: 0.3, do: 'shake', amount: 0.6 }, { at: 2.2, dur: 0.4, do: 'shake', amount: 1 }],
    cues: [
      { at: 0.25, sfx: 'clink' },
      { at: 0.3, sfx: 'boing' },
      { at: 0.5, say: '大鐘一叫，小鼠就跳！' },
      { at: 1.25, sfx: 'clink' },
      { at: 2.2, sfx: 'clink' },
      { at: 2.3, sfx: 'whoosh' },
    ],
  }),

  // 人馬抱小鼠，小鼠抱人馬！——人馬蹲低、飛身撲上去，在半空中一把抱住小鼠，小鼠也抱住他，兩個一起落地、愛心冒出來；
  // 鐘沒人接，噹一聲掉在地上（E）
  'catch:馬': scene({
    duration: 5.8,
    bg: BG,
    actors: [table, ...wall, bush, train('surprised', TX2), clock(UP_C), horse('surprised', 88, HG), mouse('jump', UP_M.x, UP_M.y)],
    moves: [
      hs(0.05, 'jump'),
      { at: 0.05, actor: 'horse', do: 'squash', amount: 0.3, dur: 0.25 },
      { at: 0.3, actor: 'horse', do: 'moveTo', to: { x: 103, y: 36 }, dur: 0.35, ease: 'out' },
      hs(0.65, 'hug'),
      ms(0.65, 'hug'),
      { at: 0.65, actor: 'mouse', do: 'moveTo', to: { x: 115, y: 33 }, dur: 0.15, ease: 'out' },
      // 抱著一起落地
      { at: 0.85, actor: 'horse', do: 'moveTo', to: { x: 92, y: HG }, dur: 0.45, ease: 'in' },
      { at: 0.85, actor: 'mouse', do: 'moveTo', to: { x: 104, y: MG }, dur: 0.45, ease: 'in' },
      // 人馬抱小鼠
      { at: 1.6, actor: 'horse', do: 'squash', amount: 0.12, dur: 0.35 },
      { at: 1.6, actor: 'horse', do: 'tilt', amount: 6, dur: 0.5 },
      // 小鼠抱人馬
      { at: 2.7, actor: 'mouse', do: 'squash', amount: 0.15, dur: 0.35 },
      { at: 2.7, actor: 'mouse', do: 'tilt', amount: -8, dur: 0.5 },
      ...hopAll(3.3, ['horse', 'mouse'], 4, 0.4),
      // 鐘沒人接：掉下來
      { at: 0.4, actor: 'clock', do: 'moveTo', to: { x: CX_E, y: CG }, dur: 0.5, ease: 'in' },
      { at: 0.9, actor: 'clock', do: 'hop', amount: 4, dur: 0.3 },
      ...rattle(0.9, 0.5, 0.8),
      ts(1.0, 'surprised'),
      ts(2.0, 'happy'),
      { at: 2.1, actor: 'train', do: 'hop', amount: 3, dur: 0.3 },
      // 放開：小鼠想起自己做了壞事，往後退一步
      hs(4.2, 'happy'),
      { at: 4.2, actor: 'horse', do: 'moveTo', to: { x: HX_E, y: HG }, dur: 0.3 },
      ms(4.35, 'scared'),
      { at: 4.35, actor: 'mouse', do: 'moveTo', to: { x: MX_E, y: MG }, dur: 0.3 },
      { at: 4.7, actor: 'mouse', do: 'shake', amount: 0.6, dur: 0.5 },
    ],
    fx: [
      { at: 0.65, kind: 'burst', actor: 'mouse', emoji: '💗', n: 6, dur: 0.6 },
      { at: 1.3, kind: 'puff', actor: 'horse', n: 5, dur: 0.45 },
      ...ringing(0.9, 1, 0.4, 1.6),
      { at: 1.0, kind: 'pop', actor: 'train', emoji: '❗', dur: 0.5 },
      { at: 1.6, kind: 'burst', actor: 'horse', emoji: '💗', n: 7, dur: 0.9 },
      { at: 2.7, kind: 'burst', actor: 'mouse', emoji: '💗', n: 7, dur: 0.9 },
      { at: 4.7, kind: 'sweat', actor: 'mouse', dur: 0.7 },
    ],
    camera: [...frame(5.8, 0.2), { at: 1.3, dur: 0.3, do: 'shake', amount: 0.6 }, { at: 1.6, dur: 0.4, do: 'punch', amount: 0.05, to: { x: 98, y: 58 } }],
    cues: [
      { at: 0.3, sfx: 'whoosh' },
      { at: 0.65, sfx: 'plop' },
      { at: 0.9, sfx: 'clink' },
      { at: 1.3, say: '人馬抱小鼠，小鼠抱人馬！' },
      { at: 1.3, sfx: 'plop' },
      { at: 2.1, sfx: 'boing' },
      { at: 3.3, sfx: 'cheer' },
    ],
  }),

  // 火車接到鐘，變大鐘車！——火車張開手衝到鐘下面接住；鐘啵一聲變得好大，整台火車變成大鐘車，人馬跳上去，叮叮叮跑一圈；
  // 小鼠沒人接，掉進草叢；最後鐘變回原本的大小放在地上，人馬跳下來，小鼠從草叢走出來（E）
  'catch:車': scene({
    duration: 7.0,
    bg: BG,
    actors: [table, ...wall, mouse('jump', UP_M.x, UP_M.y), bush, train('surprised', TX2), horse('surprised', 88, HG), clock(UP_C)],
    moves: [
      // 張開手衝到鐘下面
      ts(0.05, 'hug'),
      { at: 0.05, actor: 'train', do: 'squash', amount: -0.15, dur: 0.2 },
      { at: 0.2, actor: 'train', do: 'moveTo', to: { x: UP_C.x, y: TG }, dur: 0.35, ease: 'out', anticipate: 3 },
      // 人馬嚇得跳開，讓出位置
      { at: 0.1, actor: 'horse', do: 'moveTo', to: { x: 100, y: HG }, arc: 4, dur: 0.3 },
      { at: 0.35, actor: 'clock', do: 'moveTo', to: { x: UP_C.x, y: 68 }, dur: 0.4, ease: 'in' },
      { at: 0.75, actor: 'train', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 0.75, actor: 'clock', do: 'hop', amount: 2, dur: 0.2 },
      // 小鼠沒人接，掉進草叢
      ms(0.3, 'surprised'),
      { at: 0.35, actor: 'mouse', do: 'moveTo', to: { x: MX, y: MG }, dur: 0.45, ease: 'in' },
      ms(0.8, 'dizzy'),
      { at: 0.8, actor: 'bush', do: 'squash', amount: 0.25, dur: 0.3 },
      // 變大鐘車！
      { at: 1.9, actor: 'clock', do: 'shake', amount: 0.8, dur: 0.3 },
      { at: 2.2, actor: 'clock', do: 'moveTo', to: { x: UP_C.x + 1, y: CG }, dur: 0.3, ease: 'back' },
      { at: 2.2, actor: 'clock', do: 'scaleTo', amount: 1.8, dur: 0.3, ease: 'back' },
      ts(2.2, 'happy'),
      hs(2.3, 'happy'),
      hs(2.6, 'jump'),
      { at: 2.6, actor: 'horse', do: 'moveTo', to: { x: UP_C.x, y: RIDE }, arc: 10, dur: 0.45 },
      hs(3.05, 'wave'),
      // 叮叮叮，跑一圈
      ts(3.2, 'dash'),
      ...[[3.25, 96, 0.6], [3.95, TX2, 0.9]].flatMap(([at, x, dur]): Move[] => [
        ...rideTo(at, x, dur, 'inOut'),
        { at, actor: 'clock', do: 'moveTo', to: { x: x + 1, y: CG }, dur },
      ]),
      ...tiptoe(3.25, ['train', 'horse', 'clock'], 1.6, 6, 1.6),
      ...rattle(3.3, 0.4, 0.8),
      ...rattle(4.0, 0.4, 0.8),
      ms(3.2, 'scared'),
      // 變回來，放在地上；人馬跳下來，小鼠走出草叢
      { at: 5.0, actor: 'clock', do: 'scaleTo', amount: 1 / 1.8, dur: 0.25 },
      { at: 5.0, actor: 'clock', do: 'moveTo', to: { x: CX_E, y: CG }, dur: 0.25 },
      ts(5.1, 'happy'),
      hs(5.1, 'jump'),
      { at: 5.15, actor: 'horse', do: 'moveTo', to: { x: HX_E, y: HG }, arc: 10, dur: 0.5 },
      hs(5.65, 'happy'),
      ms(5.3, 'walk'),
      { at: 5.3, actor: 'mouse', do: 'moveTo', to: { x: MX_E, y: MG }, dur: 0.6 },
      ms(5.95, 'scared'),
      { at: 6.0, actor: 'mouse', do: 'shake', amount: 0.6, dur: 0.5 },
    ],
    fx: [
      { at: 0.75, kind: 'burst', actor: 'clock', emoji: '✨', n: 6, dur: 0.6 },
      { at: 0.8, kind: 'burst', actor: 'bush', emoji: '🍃', n: 7, dur: 0.7 },
      { at: 0.9, kind: 'dizzy', actor: 'mouse', dy: 4, dur: 2.0 },
      { at: 2.2, kind: 'burst', actor: 'clock', emoji: '✨', n: 10, dur: 0.8 },
      { at: 2.2, kind: 'puff', actor: 'clock', n: 6, dur: 0.5 },
      smoke(3.2, 1.8),
      ...ringing(3.3, 2, 0.4),
      ...ringing(4.0, 2, 0.4),
      { at: 5.0, kind: 'puff', actor: 'clock', n: 5, dur: 0.4 },
      { at: 6.0, kind: 'sweat', actor: 'mouse', dur: 0.7 },
    ],
    camera: [...frame(7.0, 0.2), { at: 0.75, dur: 0.3, do: 'shake', amount: 0.5 }, { at: 2.2, dur: 0.4, do: 'punch', amount: 0.06, to: { x: 70, y: 55 } }],
    cues: [
      { at: 0.2, sfx: 'whoosh' },
      { at: 0.75, sfx: 'clink' },
      { at: 0.8, sfx: 'splash' },
      { at: 1.0, say: '火車接到鐘，變大鐘車！' },
      { at: 2.2, sfx: 'poof' },
      { at: 3.3, sfx: 'clink' },
      { at: 4.0, sfx: 'clink' },
      { at: 5.0, sfx: 'poof' },
      { at: 5.65, sfx: 'plop' },
    ],
  }),

  // 小鼠說對不起。鐘回家了，大家睡了。——小鼠鞠躬；鐘自己用小腳一步一步跳回桌上；天黑了，三個打哈欠、躺下去睡
  home: scene({
    duration: 7.0,
    bg: BG,
    actors: [table, ...wall, bush, train('happy', TX2), clock({ x: CX_E, y: CG }), horse('happy', HX_E, HG), mouse('scared', MX_E), moon(true)],
    moves: [
      ms(0.3, 'bow'),
      { at: 1.0, actor: 'horse', do: 'hop', amount: 2, dur: 0.3 },
      { at: 1.1, actor: 'train', do: 'hop', amount: 2, dur: 0.3 },
      ms(1.5, 'idle'),
      // 鐘自己跳回家
      { at: 1.6, actor: 'clock', do: 'hop', amount: 3, dur: 0.25 },
      { at: 1.85, actor: 'clock', do: 'moveTo', to: { x: 30, y: CG }, dur: 0.8, ease: 'linear' },
      ...tiptoe(1.85, ['clock'], 0.8, 5, 2.4),
      { at: 2.7, actor: 'clock', do: 'moveTo', to: HOME, arc: 8, dur: 0.4 },
      ...rattle(3.1, 0.4, 0.5),
      // 天黑了，月亮出來
      { at: 3.4, actor: 'moon', do: 'pop', dur: 0.5 },
      // 打哈欠、睡覺
      ts(3.2, 'yawn'),
      hs(3.35, 'yawn'),
      ms(3.5, 'yawn'),
      { at: 3.5, actor: 'horse', do: 'flip' },
      ts(4.0, 'sleep'),
      hs(4.15, 'sleep'),
      { at: 4.15, actor: 'horse', do: 'moveTo', to: { x: 88, y: HG }, dur: 0.2 },
      ms(4.3, 'sleep'),
      { at: 4.3, actor: 'mouse', do: 'moveTo', to: { x: 112, y: MG }, dur: 0.2 },
      { at: 5.0, actor: 'train', do: 'squash', amount: 0.06, dur: 0.6 },
      { at: 5.6, actor: 'horse', do: 'squash', amount: 0.06, dur: 0.6 },
      { at: 6.1, actor: 'mouse', do: 'squash', amount: 0.06, dur: 0.6 },
    ],
    fx: [
      { at: 0.4, kind: 'sweat', actor: 'mouse', dur: 0.9 },
      { at: 1.0, kind: 'pop', actor: 'horse', emoji: '😊', dur: 0.8 },
      { at: 3.1, kind: 'burst', actor: 'clock', emoji: '✨', n: 6, dur: 0.6 },
      { at: 4.2, kind: 'zzz', actor: 'train', dur: 2.8 },
      { at: 4.4, kind: 'zzz', actor: 'horse', dur: 2.6 },
      { at: 4.6, kind: 'zzz', actor: 'mouse', dur: 2.4 },
    ],
    lights: [{ at: 3.0, dur: 1.2, level: 0.45 }],
    camera: frame(7.0, 0.3),
    cues: [
      { at: 0.4, say: '小鼠說對不起。鐘回家了，大家睡了。' },
      ...[1.85, 2.0, 2.15, 2.3, 2.45].map((at): Cue => ({ at, sfx: 'tap' })),
      { at: 3.1, sfx: 'clink' },
    ],
  }),

  // 大鐘再叫！大家都跳起來！——半夜鐘叮鈴鈴大叫，大家翻個身還在睡；再叫一次更大聲：三個一起跳上天，
  // 人馬落在火車頭上，小鼠撲上桌子抱住鐘想讓它安靜，結果跟著鐘一起抖；大家笑成一團
  alarm: scene({
    duration: 6.4,
    bg: BG,
    actors: [table, ...wall, bush, train('sleep', TX2), clock(HOME), horse('sleep', 88, HG, { flip: false }), mouse('sleep', 112), moon()],
    moves: [
      // 叮鈴鈴（一）：翻個身，還在睡
      ...rattle(0.45, 0.6, 1),
      { at: 0.5, actor: 'train', do: 'shake', amount: 0.5, dur: 0.4 },
      { at: 0.6, actor: 'horse', do: 'shake', amount: 0.5, dur: 0.4 },
      { at: 0.7, actor: 'mouse', do: 'shake', amount: 0.5, dur: 0.4 },
      // 叮鈴鈴（二）：大家都跳起來！天也亮了
      { at: 1.5, actor: 'moon', do: 'vanish', dur: 0.25 },
      ...rattle(1.5, 1.4, 1.8),
      { at: 1.5, actor: 'clock', do: 'hop', amount: 4, dur: 0.25 },
      { at: 1.8, actor: 'clock', do: 'hop', amount: 4, dur: 0.25 },
      ms(1.6, 'surprised'),
      { at: 1.6, actor: 'mouse', do: 'hop', amount: 20, dur: 0.6 },
      { at: 1.6, actor: 'mouse', do: 'spin', times: 1, dur: 0.6, pivot: 'center' },
      hs(1.7, 'surprised'),
      { at: 1.7, actor: 'horse', do: 'flip' },
      { at: 1.7, actor: 'horse', do: 'moveTo', to: { x: TX2, y: RIDE }, arc: 20, dur: 0.75 },
      ts(1.8, 'surprised'),
      { at: 1.8, actor: 'train', do: 'hop', amount: 14, dur: 0.5 },
      { at: 2.45, actor: 'train', do: 'squash', amount: 0.2, dur: 0.25 },
      // 小鼠撲上桌抱住鐘
      ms(2.3, 'jump'),
      { at: 2.3, actor: 'mouse', do: 'moveTo', to: { x: 30, y: MG }, arc: 26, dur: 0.8 },
      ms(3.1, 'hungry'),
      { at: 3.1, actor: 'clock', do: 'moveTo', to: belly(30), dur: 0.15 },
      ...rattle(3.2, 1.6, 1.4),
      { at: 3.2, actor: 'mouse', do: 'shake', amount: 1.4, dur: 1.6 },
      ...[3.3, 3.7, 4.1, 4.5].flatMap((at) => hopAll(at, ['mouse', 'clock'], 2, 0.2)),
      // 大家笑成一團
      ts(4.0, 'laugh'),
      hs(4.1, 'laugh'),
      ...[4.3, 4.9].map((at): Move => ({ at, actor: 'train', do: 'hop', amount: 3, dur: 0.35 })),
      { at: 4.3, actor: 'horse', do: 'hop', amount: 3, dur: 0.35 },
      { at: 4.9, actor: 'horse', do: 'hop', amount: 3, dur: 0.35 },
      ms(5.0, 'laugh'),
      { at: 5.3, actor: 'mouse', do: 'hop', amount: 3, dur: 0.35 },
      { at: 5.4, actor: 'train', do: 'tilt', amount: 6, dur: 0.6 },
    ],
    fx: [
      { at: 0, kind: 'zzz', actor: 'train', dur: 0.9 },
      { at: 0, kind: 'zzz', actor: 'horse', dur: 0.9 },
      { at: 0, kind: 'zzz', actor: 'mouse', dur: 0.9 },
      ...ringing(0.45, 2),
      ...ringing(1.5, 3, 0.5, 2.8),
      ...ringing(1.9, 3, 0.5, 2.8),
      { at: 1.6, kind: 'pop', actor: 'mouse', emoji: '❗', dur: 0.5 },
      { at: 1.75, kind: 'pop', actor: 'train', emoji: '‼️', dur: 0.6 },
      ...ringing(3.2, 2),
      ...ringing(3.7, 2),
      ...ringing(4.2, 2),
      { at: 3.3, kind: 'sweat', actor: 'mouse', dur: 0.8 },
      { at: 5.0, kind: 'pop', actor: 'mouse', emoji: '😆', dur: 1.0 },
    ],
    lights: [{ at: -0.05, dur: 0.01, level: 0.45 }, { at: 1.5, dur: 0.2, level: 0 }],
    camera: [...frame(6.4, 0.3), { at: 1.5, dur: 0.5, do: 'shake', amount: 1.4 }, { at: 2.45, dur: 0.3, do: 'shake', amount: 0.8 }],
    cues: [
      { at: 0.45, sfx: 'clink' },
      { at: 1.5, sfx: 'clink' },
      { at: 1.6, sfx: 'boing' },
      { at: 1.7, say: '大鐘再叫！大家都跳起來！' },
      { at: 2.45, sfx: 'plop' },
      { at: 3.1, sfx: 'clink' },
      { at: 4.2, sfx: 'cheer' },
      { at: 4.9, sfx: 'boing' },
    ],
  }),
}

export default scenes
