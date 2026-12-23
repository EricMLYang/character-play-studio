import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import { rope } from '../../anim/shape'
import type { Scenes } from './index'

// 大魚哭了：大魚（hero:shark）牙不好，一抽一抽地哭、大顆眼淚一顆一顆掉，牙那裡一直閃⚡；小鼠（hero:mouse）走過來，大魚張開大嘴，小鼠站在嘴前往裡看。
// 牙裡有蟲：一隻大蟲在嘴裡抱著糖啃，糖一口一口變小，大魚每被咬一口就痛得抖；小鼠揮手趕，蟲抱著剩下的糖飛走。
// 牙裡有蜂：一隻蜜蜂卡在嘴裡，小鼠伸手一碰——螫！小鼠轉著圈跳上天、大哭，蜜蜂哼著歌飛走。
// 牙裡有龜：一隻烏龜在嘴裡睡覺，小鼠抓住龜殼往外拉三下，烏龜被拉長又彈回去，大魚每一下都痛得抖；烏龜越睡越香（zzz 越來越大），小鼠手一滑跌倒；烏龜醒來自己爬走。
// 用車拉牙：一條繩子從牙接到小車，車一衝，繩子一繃——拖走的是整隻大魚（連小鼠一起被推著跑）；兩個轉著圈暈暈地滑回來，嘴又張開。
// 用機器人拉牙：機器人飛下來，一拉——力氣太大，大魚被甩一圈，一顆好大的牙飛出來，機器人抱住。
// 最後：好大的牙！大魚笑了——一顆糖掉下來，大魚一口吃掉，小鼠氣得跺腳。
//
// 站位（接戲靠這幾個數字）：大魚 x 106（size 44，朝左，嘴在左邊，嘴的中央 MOUTH）；小鼠站在嘴前 MOUSE_AT（size 13，flip 朝右往嘴裡看）。
// W（兩頁選字都在等的樣子）：大魚 chomp（張大嘴）、小鼠在嘴前 idle，鏡頭定在 CLOSE（2 倍，嘴巴在畫面中間偏右）。
// 三個「牙裡有」與「用車拉」演完都回到 W；牙裡的東西放在 IN_MOUTH，跟小鼠不重疊。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
const BG = { top: '#8FD3F4', bottom: '#D8F1FF', floor: '#F2DDA4', scenery: 'ocean' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

// —— 大魚
const SS = 44
const SX = 106
const SY = gy(SS)
const K = (pose: string) => `hero:shark/${pose}`
const ks = (at: number, pose: string): Move => ({ at, actor: 'shark', do: 'swap', emoji: K(pose) })
const shark = (pose = 'chomp', more: Partial<Actor> = {}): Actor => ({ id: 'shark', emoji: K(pose), x: SX, y: SY, size: SS, ...more })
/** 大魚的眼睛下面（眼淚從這裡掉） */
const EYE = { x: SX - 3, y: 54 }
/** 張開的嘴的中央（牙裡的東西放這裡；繩子綁這裡） */
const IN_MOUTH: Vec = { x: 94, y: 60 }

// —— 小鼠：站在嘴前（下唇前面），往嘴裡看
const MS = 13
const MOUSE_AT: Vec = { x: 76, y: 63 }
const M = (pose: string) => `hero:mouse/${pose}`
const ms = (at: number, pose: string): Move => ({ at, actor: 'mouse', do: 'swap', emoji: M(pose) })
const mouse = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'mouse', emoji: M(pose), ...MOUSE_AT, size: MS, flip: true, float: true, ...more })

// —— 鏡頭：W 定在 CLOSE（2 倍，中心偏左一點，嘴巴落在畫面中間偏右）
const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const CLOSE = (at: number, dur = 0.4): Cam => zoom(at, dur, 2.0, 88, 56)
const WIDE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.02, 80, 45)
const closeFrame = (duration: number): Cam[] => [CLOSE(-0.3, 0.01), CLOSE(duration - 0.8)]

/** 大魚痛：牙那裡閃一下⚡、整隻抖一下 */
const ouch = (times: number[]): { moves: Move[]; fx: Fx[] } => ({
  moves: times.map((at): Move => ({ at, actor: 'shark', do: 'shake', amount: 0.8, dur: 0.3 })),
  fx: times.map((at): Fx => ({ at, kind: 'pop', x: IN_MOUTH.x + 4, y: IN_MOUTH.y - 7, emoji: '⚡', scale: 0.9, dur: 0.4 })),
})

const waiting = (): Actor[] => [shark(), mouse()]

const scenes: Scenes = {
  // 大魚哭了！牙不好！——大魚一抽一抽地哭、大顆眼淚一顆一顆掉，牙那裡閃⚡；小鼠走過來，大魚張開大嘴，小鼠站到嘴前往裡看（W）
  cry: scene({
    duration: 6.2,
    bg: BG,
    actors: [shark('idle'), mouse('walk', { x: 34, y: gy(18), size: 18 })],
    moves: [
      // 一抽一抽
      ...[0.2, 0.7, 1.2, 1.7, 2.2].map((at): Move => ({ at, actor: 'shark', do: 'squash', amount: 0.12, dur: 0.3 })),
      ...ouch([0.45, 1.45]).moves,
      { at: 0.1, actor: 'mouse', do: 'moveTo', to: { x: 62, y: gy(18) }, dur: 1.3 },
      ms(1.4, 'surprised'),
      ms(2.2, 'point'),
      // 張開大嘴
      ks(2.7, 'chomp'),
      { at: 2.7, actor: 'shark', do: 'squash', amount: -0.15, dur: 0.3 },
      ms(3.2, 'walk'),
      { at: 3.2, actor: 'mouse', do: 'moveTo', to: MOUSE_AT, arc: 4, dur: 0.6 },
      { at: 3.2, actor: 'mouse', do: 'scaleTo', amount: MS / 18, dur: 0.6 },
      ms(3.85, 'peek'),
      { at: 4.3, actor: 'mouse', do: 'tilt', amount: 10, dur: 0.5 },
      ...ouch([4.6]).moves,
      { at: 5.0, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
      ms(5.5, 'idle'),
    ],
    fx: [
      // 大顆眼淚，一顆一顆掉
      ...[0.2, 0.6, 1.0, 1.4, 1.8, 2.2, 2.6].map((at, i): Fx => ({ at, kind: 'pop', x: EYE.x + (i % 2 ? 3 : -3), y: EYE.y + 4, emoji: '💧', scale: 1.4, dur: 0.5 })),
      ...[0.4, 1.2, 2.0].map((at): Fx => ({ at, kind: 'burst', ...EYE, emoji: '💧', n: 3, scale: 1.2, dur: 0.6 })),
      ...ouch([0.45, 1.45, 4.6]).fx,
      { at: 1.45, kind: 'pop', actor: 'mouse', emoji: '❗', dur: 0.6 },
      { at: 3.9, kind: 'pop', x: MOUSE_AT.x, y: 50, emoji: '❓', dur: 0.8 },
    ],
    camera: [zoom(-0.3, 0.01, 1.5, 86, 52), CLOSE(2.6, 0.7), CLOSE(5.4)],
    cues: [
      { at: 0.2, sfx: 'bonk' },
      { at: 0.6, say: '大魚哭了！牙不好！' },
      { at: 1.2, sfx: 'bubble' },
      { at: 2, sfx: 'bubble' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.2, sfx: 'tap' },
      { at: 3.9, sfx: 'blip' },
      { at: 5.3, sfx: 'tap' },
    ],
  }),

  // 是蟲！蟲在吃糖！——一隻大蟲在嘴裡抱著糖啃，糖一口一口變小，大魚每被咬一口就痛得抖；小鼠揮手趕，蟲抱著剩下的糖飛走（回到 W）
  'in:蟲': scene({
    duration: 6.2,
    bg: BG,
    actors: [
      ...waiting(),
      { id: 'bug', emoji: 'prop:caterpillar', x: IN_MOUTH.x + 3, y: IN_MOUTH.y - 1, size: 13, float: true, hidden: true },
      { id: 'candy', emoji: '🍬', x: IN_MOUTH.x - 4, y: IN_MOUTH.y + 1, size: 10, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.15, actor: 'bug', do: 'pop', dur: 0.25 },
      { at: 0.3, actor: 'candy', do: 'pop', dur: 0.25 },
      ms(0.4, 'surprised'),
      // 啃一口、糖小一點、大魚痛一下
      ...[1.0, 1.6, 2.2, 2.8].flatMap((at, i): Move[] => [
        { at, actor: 'bug', do: 'squash', amount: 0.3, dur: 0.25 },
        { at: at + 0.1, actor: 'candy', do: 'scaleTo', amount: [0.8, 0.8, 0.75, 0.75][i], dur: 0.15 },
      ]),
      ...ouch([1.1, 1.7, 2.3, 2.9]).moves,
      ms(1.8, 'scared'),
      // 趕走
      ms(3.4, 'angry'),
      { at: 3.4, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(3.8, 'wave'),
      { at: 3.8, actor: 'mouse', do: 'shake', amount: 0.8, dur: 0.5 },
      { at: 4.0, actor: 'bug', do: 'hop', amount: 3, dur: 0.25 },
      { at: 4.3, actor: 'bug', do: 'moveTo', to: { x: 84, y: 36 }, arc: 6, dur: 0.6 },
      { at: 4.3, actor: 'candy', do: 'moveTo', to: { x: 80, y: 37 }, arc: 6, dur: 0.6 },
      { at: 4.9, actor: 'bug', do: 'vanish', dur: 0.1 },
      { at: 4.9, actor: 'candy', do: 'vanish', dur: 0.1 },
      ms(5.0, 'happy'),
      { at: 5.1, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
      ms(5.6, 'idle'),
    ],
    fx: [
      { at: 0.45, kind: 'pop', x: MOUSE_AT.x, y: 52, emoji: '❗', dur: 0.5 },
      ...ouch([1.1, 1.7, 2.3, 2.9]).fx,
      ...[1.05, 1.65, 2.25, 2.85].map((at): Fx => ({ at, kind: 'burst', x: IN_MOUTH.x - 3, y: IN_MOUTH.y, emoji: '✨', n: 3, scale: 0.5, dur: 0.35 })),
      { at: 4.9, kind: 'puff', x: 82, y: 37, dur: 0.4 },
    ],
    camera: closeFrame(6.2),
    cues: [
      { at: 0.15, sfx: 'plop' },
      { at: 0.7, say: '是蟲！蟲在吃糖！' },
      { at: 1.0, sfx: 'tap' },
      { at: 1.6, sfx: 'plop' },
      { at: 2.2, sfx: 'tap' },
      { at: 2.8, sfx: 'plop' },
      { at: 3.8, sfx: 'whoosh' },
      { at: 4.9, sfx: 'plop' },
    ],
  }),

  // 是蜂！小鼠大叫！——一隻蜜蜂卡在嘴裡，小鼠伸手一碰，螫！轉著圈跳上天、大哭；蜜蜂哼著歌飛走（回到 W）
  'in:蜂': scene({
    duration: 6.2,
    bg: BG,
    actors: [...waiting(), { id: 'bee', emoji: 'prop:bee', x: IN_MOUTH.x + 2, y: IN_MOUTH.y - 1, size: 13, float: true, hidden: true }],
    moves: [
      { at: 0.15, actor: 'bee', do: 'pop', dur: 0.25 },
      ...[0.5, 0.9, 1.3].map((at): Move => ({ at, actor: 'bee', do: 'shake', amount: 0.6, dur: 0.3 })),
      ms(0.4, 'surprised'),
      // 伸手碰
      ms(1.5, 'reach'),
      { at: 1.5, actor: 'mouse', do: 'moveTo', to: { x: MOUSE_AT.x + 4, y: MOUSE_AT.y }, dur: 0.3 },
      // 螫！
      { at: 1.9, actor: 'bee', do: 'swap', emoji: 'prop:bee-sting' },
      { at: 1.9, actor: 'bee', do: 'moveTo', to: { x: MOUSE_AT.x + 12, y: MOUSE_AT.y + 1 }, dur: 0.15, ease: 'in' },
      ms(2.05, 'scared'),
      { at: 2.05, actor: 'mouse', do: 'hop', amount: 16, dur: 0.7 },
      { at: 2.05, actor: 'mouse', do: 'spin', times: 1, dur: 0.7, pivot: 'center' },
      { at: 2.2, actor: 'bee', do: 'swap', emoji: 'prop:bee' },
      { at: 2.2, actor: 'bee', do: 'moveTo', to: { x: 82, y: 40 }, arc: 4, dur: 0.5 },
      ks(2.1, 'surprised'),
      { at: 2.75, actor: 'mouse', do: 'moveTo', to: MOUSE_AT, dur: 0.1 },
      ms(2.8, 'cry'),
      { at: 2.8, actor: 'mouse', do: 'squash', amount: 0.3, dur: 0.3 },
      { at: 3.2, actor: 'mouse', do: 'shake', amount: 0.8, dur: 0.8 },
      // 蜜蜂繞一圈得意地飛走
      { at: 2.9, actor: 'bee', do: 'moveTo', to: { x: 70, y: 44 }, arc: 4, dur: 0.6 },
      { at: 3.5, actor: 'bee', do: 'moveTo', to: { x: 40, y: 30 }, dur: 0.7 },
      { at: 4.2, actor: 'bee', do: 'vanish', dur: 0.1 },
      ks(3.4, 'chomp'),
      ms(4.4, 'angry'),
      { at: 4.4, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
      { at: 5.0, actor: 'mouse', do: 'shake', amount: 0.6, dur: 0.4 },
      { at: 5.0, actor: 'shark', do: 'squash', amount: 0.1, dur: 0.3 },
      ms(5.5, 'idle'),
    ],
    fx: [
      { at: 0.45, kind: 'pop', x: MOUSE_AT.x, y: 52, emoji: '❗', dur: 0.5 },
      { at: 2.0, kind: 'burst', x: MOUSE_AT.x + 6, y: MOUSE_AT.y, emoji: '💥', n: 1, dur: 0.4 },
      { at: 2.3, kind: 'pop', x: MOUSE_AT.x, y: 36, emoji: '❗', scale: 1.4, dur: 0.6 },
      { at: 2.9, kind: 'burst', x: MOUSE_AT.x, y: MOUSE_AT.y - 6, emoji: '💧', n: 5, dur: 0.6 },
      { at: 3.4, kind: 'burst', actor: 'bee', emoji: '🎵', n: 2, scale: 0.7, dur: 0.5 },
      { at: 4.5, kind: 'pop', x: MOUSE_AT.x - 6, y: 52, emoji: '💢', dur: 1.0 },
    ],
    camera: [...closeFrame(6.2), { at: 1.95, dur: 0.35, do: 'punch', amount: 0.1, to: { x: MOUSE_AT.x + 6, y: MOUSE_AT.y } }],
    cues: [
      { at: 0.15, sfx: 'blip' },
      { at: 1.95, sfx: 'bonk' },
      { at: 2.2, say: '是蜂！小鼠大叫！' },
      { at: 2.3, sfx: 'blip' },
      { at: 2.9, sfx: 'bubble' },
      { at: 3.5, sfx: 'whoosh' },
      { at: 4.5, sfx: 'blip' },
    ],
  }),

  // 是龜！龜在牙上睡！——一隻烏龜在嘴裡睡覺；小鼠抓住龜殼往外拉三下，烏龜被拉長又彈回去、大魚每一下都痛得抖，烏龜越睡越香；
  // 手一滑跌倒；烏龜醒來自己爬走（回到 W）
  'in:龜': scene({
    duration: 7.2,
    bg: BG,
    actors: [...waiting(), { id: 'turtle', emoji: 'prop:turtle-nap', x: IN_MOUTH.x + 2, y: IN_MOUTH.y, size: 14, float: true, hidden: true }],
    moves: [
      { at: 0.15, actor: 'turtle', do: 'pop', dur: 0.25 },
      ms(0.4, 'surprised'),
      { at: 0.9, actor: 'turtle', do: 'squash', amount: -0.1, dur: 0.5 },
      // 抓住龜殼
      ms(1.3, 'pull'),
      { at: 1.3, actor: 'mouse', do: 'moveTo', to: { x: MOUSE_AT.x + 4, y: MOUSE_AT.y }, dur: 0.25 },
      // 拉三下：往外一扯（小鼠退、烏龜被拉長往外），彈回去；大魚痛
      ...[1.7, 2.4, 3.1].flatMap((at): Move[] => [
        { at, actor: 'mouse', do: 'moveTo', to: { x: MOUSE_AT.x - 2, y: MOUSE_AT.y }, dur: 0.25, ease: 'out' },
        { at, actor: 'turtle', do: 'moveTo', to: { x: IN_MOUTH.x - 2, y: IN_MOUTH.y }, dur: 0.25, ease: 'out' },
        { at, actor: 'turtle', do: 'squash', amount: 0.3, dur: 0.5 },
        { at: at + 0.3, actor: 'mouse', do: 'moveTo', to: { x: MOUSE_AT.x + 4, y: MOUSE_AT.y }, dur: 0.2, ease: 'in' },
        { at: at + 0.3, actor: 'turtle', do: 'moveTo', to: { x: IN_MOUTH.x + 2, y: IN_MOUTH.y }, dur: 0.2, ease: 'in' },
        { at: at + 0.5, actor: 'mouse', do: 'shake', amount: 0.5, dur: 0.2 },
      ]),
      ...ouch([1.8, 2.5, 3.2]).moves,
      // 手一滑，跌一跤
      ms(3.8, 'fall'),
      { at: 3.8, actor: 'mouse', do: 'moveTo', to: { x: MOUSE_AT.x - 6, y: MOUSE_AT.y + 2 }, dur: 0.25, ease: 'out' },
      { at: 4.05, actor: 'mouse', do: 'squash', amount: 0.3, dur: 0.3 },
      ms(4.5, 'angry'),
      { at: 4.5, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
      // 烏龜醒來，打個哈欠，自己爬走
      { at: 4.9, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
      { at: 4.9, actor: 'turtle', do: 'hop', amount: 2, dur: 0.3 },
      ms(5.0, 'surprised'),
      { at: 5.3, actor: 'turtle', do: 'moveTo', to: { x: 66, y: gy(14) }, arc: 6, dur: 0.6 },
      { at: 5.9, actor: 'turtle', do: 'moveTo', to: { x: 30, y: gy(14) }, dur: 1.1, ease: 'linear' },
      { at: 7.0, actor: 'turtle', do: 'vanish', dur: 0.05 },
      { at: 5.4, actor: 'mouse', do: 'moveTo', to: MOUSE_AT, dur: 0.3 },
      ms(6.2, 'idle'),
    ],
    fx: [
      { at: 0.45, kind: 'pop', x: MOUSE_AT.x, y: 52, emoji: '❗', dur: 0.5 },
      // 越睡越香：zzz 越來越大
      { at: 0.5, kind: 'zzz', x: IN_MOUTH.x + 4, y: IN_MOUTH.y - 6, scale: 0.8, dur: 1.2 },
      { at: 1.8, kind: 'zzz', x: IN_MOUTH.x + 4, y: IN_MOUTH.y - 6, scale: 1.1, dur: 1.0 },
      { at: 2.9, kind: 'zzz', x: IN_MOUTH.x + 4, y: IN_MOUTH.y - 6, scale: 1.5, dur: 1.0 },
      { at: 3.9, kind: 'zzz', x: IN_MOUTH.x + 4, y: IN_MOUTH.y - 6, scale: 1.9, dur: 1.0 },
      ...ouch([1.8, 2.5, 3.2]).fx,
      { at: 1.9, kind: 'sweat', x: MOUSE_AT.x - 4, y: MOUSE_AT.y - 8, dur: 1.6 },
      { at: 4.05, kind: 'dizzy', x: MOUSE_AT.x - 6, y: MOUSE_AT.y - 6, dur: 0.6 },
      { at: 5.0, kind: 'pop', actor: 'turtle', emoji: '🥱', dur: 0.6 },
    ],
    camera: [...closeFrame(7.2), zoom(5.3, 0.5, 1.6, 80, 54)],
    cues: [
      { at: 0.15, sfx: 'plop' },
      { at: 0.7, say: '是龜！龜在牙上睡！' },
      { at: 1.7, sfx: 'tap' },
      { at: 2.4, sfx: 'tap' },
      { at: 3.1, sfx: 'tap' },
      { at: 3.8, sfx: 'bonk' },
      { at: 4.8, sfx: 'tap' },
      { at: 5.3, sfx: 'whoosh' },
      { at: 5.9, sfx: 'plop' },
    ],
  }),

  // 是車！車把大魚拉走了！——一條繩子從牙接到小車；車一衝，繩子一繃，拖走的是整隻大魚（小鼠被推在前面一起跑），
  // 慢慢拖過畫面；兩個轉著圈暈暈地滑回來，嘴又張開（回到 W）
  'pull:車': scene({
    duration: 7.4,
    bg: BG,
    actors: [
      ...waiting(),
      { id: 'car', emoji: 'hero:car/idle', x: 40, y: gy(34), size: 34, hidden: true },
    ],
    moves: [
      { at: 0.1, actor: 'car', do: 'enter', from: { x: -20, y: gy(34) }, dur: 0.5 },
      ms(0.7, 'pull'),
      { at: 0.7, actor: 'mouse', do: 'hop', amount: 2, dur: 0.3 },
      { at: 1.1, actor: 'car', do: 'shake', amount: 0.6, dur: 0.5 },
      // 衝！繩子一繃
      { at: 1.6, actor: 'car', do: 'swap', emoji: 'hero:car/fast' },
      { at: 1.6, actor: 'car', do: 'moveTo', to: { x: 30, y: gy(34) }, dur: 0.25, ease: 'in' },
      ks(1.8, 'surprised'),
      ms(1.8, 'scared'),
      { at: 1.85, actor: 'shark', do: 'tilt', amount: -12, dur: 0.3 },
      // 慢慢拖過畫面：車在前、小鼠被推在前面、大魚在後
      { at: 2.0, actor: 'car', do: 'moveTo', to: { x: -90, y: gy(34) }, dur: 1.4, ease: 'linear' },
      { at: 2.0, actor: 'shark', do: 'moveTo', to: { x: -26, y: SY }, dur: 1.4, ease: 'linear' },
      { at: 2.0, actor: 'mouse', do: 'moveTo', to: { x: -56, y: MOUSE_AT.y }, dur: 1.4, ease: 'linear' },
      ...[2.1, 2.5, 2.9, 3.3].map((at): Move => ({ at, actor: 'shark', do: 'tilt', amount: -8, dur: 0.35 })),
      { at: 3.4, actor: 'car', do: 'vanish', dur: 0.05 },
      // 暈暈地滑回來
      ks(3.45, 'dizzy'),
      ms(3.45, 'dizzy'),
      { at: 3.45, actor: 'shark', do: 'moveTo', to: { x: SX, y: SY }, dur: 1.5, ease: 'out' },
      { at: 3.45, actor: 'mouse', do: 'moveTo', to: MOUSE_AT, dur: 1.5, ease: 'out' },
      { at: 3.45, actor: 'shark', do: 'spin', times: 1, dur: 1.5, pivot: 'center' },
      { at: 3.45, actor: 'mouse', do: 'spin', times: 1, dur: 1.5, pivot: 'center' },
      { at: 5.4, actor: 'shark', do: 'shake', amount: 0.6, dur: 0.5 },
      ks(6.0, 'chomp'),
      ms(6.3, 'idle'),
    ],
    fx: [
      // 繩子：從大魚的牙綁到車尾，本來垂垂的，車一衝就繃直抖一下（跟著兩個角色走）
      rope(0.65, 2.75, (t, where) => {
        const k = where('shark'), c = where('car')
        const a = { x: k.x + IN_MOUTH.x - SX, y: k.y + IN_MOUTH.y - SY }, b = { x: c.x + 12, y: c.y + 7 }
        const sag = t < 1.6 ? 7 : Math.max(0.4, 7 - (t - 1.6) * 40), shiver = t > 1.75 ? 0.7 * Math.sin(t * 60) * Math.max(0, 1 - (t - 1.75) * 1.5) : 0
        return [0, 0.25, 0.5, 0.75, 1].map((p) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p + (sag + shiver) * 4 * p * (1 - p) }))
      }, '#C68A4E', 1.3, { edge: '#6B4020', edgeW: 0.8, shine: '#F0C48A', grow: 0.3 }),
      { at: 1.1, kind: 'puff', x: 52, y: 70, dur: 0.5 },
      { at: 1.65, kind: 'swoosh', x: 40, y: 64, dur: 0.5 },
      { at: 1.85, kind: 'pop', x: SX, y: 34, emoji: '❗', scale: 1.3, dur: 0.5 },
      { at: 2.2, kind: 'burst', x: 70, y: 48, emoji: '💦', n: 4, dur: 0.5 },
      { at: 5.3, kind: 'dizzy', x: SX - 2, y: 40, dur: 0.9 },
      { at: 5.4, kind: 'burst', x: SX - 3, y: 54, emoji: '💧', n: 3, scale: 1.2, dur: 0.6 },
    ],
    camera: [CLOSE(-0.3, 0.01), WIDE(0.1, 0.5), CLOSE(5.6, 0.6), CLOSE(6.6)],
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 1, sfx: 'tap' },
      { at: 1.6, sfx: 'whoosh' },
      { at: 2.1, say: '是車！車把大魚拉走了！' },
      { at: 2.2, sfx: 'bubble' },
      { at: 3.45, sfx: 'slide' },
      { at: 5.4, sfx: 'bubble' },
    ],
  }),

  // 是機器人！牙下來了！——機器人飛下來抓住牙，一拉：力氣太大，大魚被甩一圈，一顆好大的牙飛出來，機器人抱住（往下走）
  'pull:機': scene({
    duration: 6.6,
    bg: BG,
    actors: [
      ...waiting(),
      { id: 'robot', emoji: 'hero:robot/fly', x: 48, y: -20, size: 24, flip: true, hidden: true },
      { id: 'tooth', emoji: '🦷', x: 86, y: 56, size: 8, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.1, actor: 'robot', do: 'enter', from: { x: 48, y: -20 }, dur: 0.01 },
      { at: 0.1, actor: 'robot', do: 'moveTo', to: { x: 48, y: gy(24) }, dur: 0.6, ease: 'out' },
      { at: 0.7, actor: 'robot', do: 'swap', emoji: 'hero:robot/idle' },
      ms(0.6, 'surprised'),
      // 小鼠跳開讓位
      ms(1.0, 'jump'),
      { at: 1.0, actor: 'mouse', do: 'moveTo', to: { x: 28, y: gy(18) }, arc: 10, dur: 0.6 },
      { at: 1.0, actor: 'mouse', do: 'scaleTo', amount: 18 / MS, dur: 0.6 },
      ms(1.6, 'point'),
      // 抓住、一拉
      { at: 1.6, actor: 'robot', do: 'moveTo', to: { x: 82, y: gy(24) }, dur: 0.35 },
      { at: 2.0, actor: 'robot', do: 'shake', amount: 0.6, dur: 0.3 },
      { at: 2.4, actor: 'robot', do: 'moveTo', to: { x: 54, y: gy(24) }, dur: 0.25, ease: 'out' },
      { at: 2.4, actor: 'tooth', do: 'pop', dur: 0.1 },
      { at: 2.4, actor: 'tooth', do: 'moveTo', to: { x: 66, y: 50 }, dur: 0.25, ease: 'out' },
      { at: 2.45, actor: 'tooth', do: 'scaleTo', amount: 2.4, dur: 0.4 },
      { at: 2.4, actor: 'shark', do: 'spin', times: 1, dur: 0.8, pivot: 'center' },
      ks(2.4, 'spin'),
      ks(3.2, 'dizzy'),
      { at: 3.2, actor: 'robot', do: 'swap', emoji: 'hero:robot/surprised' },
      ms(3.0, 'surprised'),
      // 抱住大牙
      { at: 3.7, actor: 'tooth', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
      { at: 4.3, actor: 'robot', do: 'swap', emoji: 'hero:robot/happy' },
      { at: 4.3, actor: 'robot', do: 'moveTo', to: { x: 56, y: gy(24) }, dur: 0.2 },
      { at: 4.3, actor: 'robot', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.3, actor: 'tooth', do: 'hop', amount: 3, dur: 0.3 },
      ms(4.4, 'happy'),
      { at: 4.6, actor: 'mouse', do: 'hop', amount: 4, dur: 0.35 },
      { at: 5.2, actor: 'shark', do: 'shake', amount: 0.5, dur: 0.4 },
    ],
    fx: [
      { at: 0.7, kind: 'puff', x: 48, y: 70, dur: 0.4 },
      { at: 2.45, kind: 'burst', x: 76, y: 54, emoji: '💥', n: 1, dur: 0.4 },
      { at: 2.5, kind: 'swoosh', x: SX, y: SY, dur: 0.6 },
      { at: 3.3, kind: 'dizzy', x: SX - 2, y: 40, dur: 1.2 },
      { at: 4.3, kind: 'burst', x: 66, y: 46, emoji: '✨', n: 8, dur: 0.8 },
    ],
    camera: [CLOSE(-0.3, 0.01), WIDE(0.0, 0.5), { at: 2.45, dur: 0.35, do: 'punch', amount: 0.1, to: { x: 70, y: 52 } }, zoom(3.4, 0.5, 1.25, 76, 50), zoom(5.6, 0.6, 1.2, 76, 50)],
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 1, sfx: 'whoosh' },
      { at: 1.6, sfx: 'plop' },
      { at: 2.4, sfx: 'boing' },
      { at: 3.2, say: '是機器人！牙下來了！' },
      { at: 3.7, sfx: 'whoosh' },
      { at: 4.3, sfx: 'cheer' },
    ],
  }),

  // 好大的牙！大魚笑了！——大魚醒過來，開心地跳；一顆糖掉下來，大魚一口吃掉，小鼠氣得跺腳
  end: scene({
    duration: 6.6,
    bg: BG,
    actors: [
      shark('dizzy'),
      mouse('happy', { x: 28, y: gy(18), size: 18, float: false }),
      { id: 'robot', emoji: 'hero:robot/happy', x: 56, y: gy(24), size: 24, flip: true },
      { id: 'tooth', emoji: '🦷', x: 66, y: 50, size: 19, float: true, pivot: 'center' },
      { id: 'candy', emoji: '🍬', x: 94, y: -8, size: 10, float: true, hidden: true },
    ],
    moves: [
      { at: 0.3, actor: 'tooth', do: 'squash', amount: 0.2, dur: 0.3 },
      { at: 0.3, actor: 'robot', do: 'hop', amount: 3, dur: 0.3 },
      ks(0.8, 'happy'),
      { at: 0.8, actor: 'shark', do: 'hop', amount: 4, dur: 0.4 },
      { at: 1.5, actor: 'shark', do: 'hop', amount: 3, dur: 0.35 },
      { at: 2.2, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      // 一顆糖掉下來
      { at: 2.9, actor: 'candy', do: 'enter', from: { x: 94, y: -8 }, dur: 0.01 },
      { at: 2.9, actor: 'candy', do: 'moveTo', to: { x: 94, y: 58 }, dur: 0.6, ease: 'in' },
      { at: 2.9, actor: 'candy', do: 'spin', times: 1, dur: 0.6, pivot: 'center' },
      ks(3.0, 'surprised'),
      ks(3.4, 'chomp'),
      { at: 3.5, actor: 'candy', do: 'vanish', dur: 0.05 },
      { at: 3.55, actor: 'shark', do: 'squash', amount: 0.2, dur: 0.3 },
      ks(3.9, 'happy'),
      ...[4.1, 4.4, 4.7].map((at): Move => ({ at, actor: 'shark', do: 'squash', amount: 0.12, dur: 0.25 })),
      ms(3.7, 'angry'),
      { at: 4.0, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      ms(4.5, 'stomp'),
      { at: 4.6, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.0, actor: 'robot', do: 'swap', emoji: 'hero:robot/surprised' },
      { at: 5.3, actor: 'robot', do: 'swap', emoji: 'hero:robot/happy' },
      { at: 5.4, actor: 'tooth', do: 'tilt', amount: 15, dur: 0.5 },
    ],
    fx: [
      { at: 0.35, kind: 'burst', x: 66, y: 46, emoji: '✨', n: 6, dur: 0.6 },
      { at: 1.0, kind: 'burst', x: SX - 4, y: 44, emoji: '😆', n: 3, dur: 0.8 },
      { at: 3.55, kind: 'burst', x: 94, y: 58, emoji: '✨', n: 5, dur: 0.5 },
      { at: 3.8, kind: 'pop', actor: 'mouse', emoji: '💢', dur: 1.0 },
      { at: 4.6, kind: 'pop', x: SX - 6, y: 36, emoji: '🍬', dur: 1.0 },
    ],
    camera: [zoom(-0.3, 0.01, 1.2, 76, 50), zoom(0.6, 0.5, 1.15, 78, 50), WIDE(2.7, 0.5), WIDE(5.8)],
    cues: [
      { at: 0.3, sfx: 'cheer' },
      { at: 0.8, say: '好大的牙！大魚笑了！' },
      { at: 0.8, sfx: 'boing' },
      { at: 1.5, sfx: 'boing' },
      { at: 2.2, sfx: 'boing' },
      { at: 2.9, sfx: 'whoosh' },
      { at: 3.5, sfx: 'gulp' },
      { at: 4, sfx: 'boing' },
    ],
  }),
}

export default scenes
