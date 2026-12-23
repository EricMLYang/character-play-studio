import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 月公公下來了：晚上，月公公（prop:moon-*，戴藍白條紋睡帽的滿月）在天上打瞌睡，田裡一隻青蛙在叫。
// 頭一點一點，越點越低，一滑——嚇醒已經來不及，轉著圈掉進田裡，泥巴噴起來、青蛙嚇得跳走，月公公卡在泥巴裡大哭。
// 楊捷睿跑來，嚇一跳，托著下巴想：月公公要回天上（想法泡泡裡是月亮）。
// 用弓：一把大弓掉下來，楊捷睿有主意，月公公開心地自己跳上弓弦；楊捷睿往後拉，月公公越想越怕、冒汗——咻！射上天，
//   楊捷睿得意……安靜一下，咻——月公公從另一邊繞回來，正中楊捷睿的頭，楊捷睿被壓扁，月公公彈回泥巴裡；
//   楊捷睿坐著頭暈、頭上一個包，把弓丟掉，又回到托下巴想。
// 用竹：泥巴裡啵一聲冒出一根小竹筍，把月公公頂出泥巴；竹子一節一節往上長，越長越高，把月公公送回天上。楊捷睿跳著歡呼。
// 用岩：碰！一塊大岩掉下來，碰！再一塊疊上去，月公公跳到最上面——好高！岩搖啊搖，上面那塊連月公公一起倒下來，
//   岩壓在楊捷睿身上，月公公在岩上彈一下、又彈回泥巴裡；楊捷睿推開岩、頭暈，再一腳把底下那塊踢走，回到托下巴想。
// 回到天上以後，月公公給他吃的：嘴裡吐出一個大月餅，楊捷睿接住，一口一口吃——月公公看著那個圓圓的被咬掉，嚇得冒汗（是不是在吃我？），
//   吃完楊捷睿坐著摸肚子、打一個嗝，月公公笑翻。
// 給他玩的：月公公吹出一個氣球飄下來，楊捷睿抓住就飛起來，飛到月公公旁邊兩個一起笑；氣球碰到睡帽上的毛球，啵！破了，
//   楊捷睿在空中停一下、冒汗，一屁股摔回田裡，月公公笑到一直跳；楊捷睿也笑了，走回原位。
// 最後楊捷睿打哈欠、趴在田裡睡；月公公也睡著了，頭一點、往旁邊一滑——竹子一彎把他接住、彈回頂上，他根本沒醒。
// 跑掉的青蛙也跳回來，在旁邊一起睡。
//
// 站位（接戲靠這幾個數字）：月公公 x 108（掉下來是直直往下，送回去也是直直往上）；楊捷睿 x 60（flip 面向右）。
// 月公公是道具圖（float、pivot center），六個表情同一個比例：圓臉的身體在圖上 u 0.14～0.78、v 0.31～0.94，所以「身體中心」在 (x − 0.04E, y + 0.13E)，
// 身體底部在 y + 0.443E（E 是引擎放大後的大小）。陷在泥巴裡（moon-stuck）的月亮跟其他表情疊得剛好，只是下半截被泥巴蓋住。
// W1（等他選「用＿回天上」）：月公公 moon-stuck 卡在泥巴裡（MUD_Y）哭；楊捷睿 ponder 托下巴。「弓」「岩」演完回到這裡。
// W2（等他選「月公公給他＿的」）：竹子長好了（x BX、size 54）；月公公 moon-happy 坐在竹葉上（SKY_Y）；楊捷睿 happy。兩個禮物演完也回到這裡，接最後一頁。
type Cue = Clip['cues'][number]
type Cam = NonNullable<Clip['camera']>[number]
// 夜晚的田：天空用偏亮的藍紫（角色、竹子、岩在上面看得清楚），地是暗綠色的田
const BG = { top: '#1E2A66', bottom: '#5D6FB8', floor: '#4B6A47', scenery: 'night' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale） */
const eff = (size: number) => size * castScale(size)

/** 月公公在夜色裡要亮：淡淡的金色光暈 */
const GLOW = 'drop-shadow(0 0 1px #FFF6C8) drop-shadow(0 0 4px #FFE27A)'

const YS = 24
const YG = gy(YS)
const YX = 60
const MS = 26
const ME = eff(MS)
const MX = 108
/** 給「身體底部」的高度，換成月公公的 y */
const moonSit = (bottom: number) => r1(bottom - 0.443 * ME)
/** 給「身體中心」，換成月公公的 x、y */
const moonAt = (c: Vec): Vec => ({ x: r1(c.x + 0.042 * ME), y: r1(c.y - 0.126 * ME) })
/** 卡在泥巴裡：泥巴的底在 76.5；其他表情在同一個 y 就是坐在地上 */
const MUD_Y = r1(76.5 - 0.459 * ME)
/** 竹子：size 54 站在月公公正下方（竹竿對著月亮身體的中心）；長到 m 倍時竹葉頂端在 77 − 0.879 × 54 × m */
const BS = 54
const BX = r1(MX - 0.042 * ME)
const BY = gy(BS)
const leafTop = (m: number) => 77 - 0.879 * BS * m
/** 月公公坐在長到 m 倍的竹葉上（陷進葉子一點點） */
const onBamboo = (m: number) => moonSit(leafTop(m) + 1.5)
const SKY_Y = onBamboo(1)
/** 月公公在天上時頭頂的符號（zzz、❗、汗）直接給位置：掛在角色身上的話，引擎怕符號被畫面頂端切掉，會把整段的角色都縮回原本的大小，換頁就對不上 */
const SKY_HEAD = { x: MX + 4, y: 12 }

const Y = (pose: string) => `hero:yang/${pose}`
const M = (pose: string) => `prop:moon-${pose}`
const ys = (at: number, pose: string): Move => ({ at, actor: 'boy', do: 'swap', emoji: Y(pose) })
const ms = (at: number, pose: string): Move => ({ at, actor: 'moon', do: 'swap', emoji: M(pose) })

const boy = (pose = 'ponder', x = YX, more: Partial<Actor> = {}): Actor => ({ id: 'boy', emoji: Y(pose), x, y: YG, size: YS, flip: true, ...more })
const moon = (pose = 'stuck', y = MUD_Y, more: Partial<Actor> = {}): Actor => ({ id: 'moon', emoji: M(pose), x: MX, y, size: MS, float: true, pivot: 'center', tint: GLOW, ...more })
const bamboo = (more: Partial<Actor> = {}): Actor => ({ id: 'bamboo', emoji: 'prop:bamboo', x: BX, y: BY, size: BS, ...more })
/** 田：兩邊幾株稻子 */
const field: Actor[] = [10, 24, 142, 155].map((x, i) => ({ id: `rice${i}`, emoji: '🌾', x, y: gy(12), size: 12, tint: 'brightness(.95)' }))

/** 月公公在泥巴裡抽抽噎噎：一下一下抖 */
const sob = (times: number[], amount = 0.7): Move[] => times.map((at): Move => ({ at, actor: 'moon', do: 'shake', amount, dur: 0.45 }))
/** 月公公是道具圖，引擎不會幫他做等待的小動作：給幾個時間點，輪流歪頭、喘口氣 */
const idleMoon = (times: number[]): Move[] => times.flatMap((at, i): Move[] => i % 2
  ? [{ at, actor: 'moon', do: 'squash', amount: -0.06, dur: 0.6 }]
  : [{ at, actor: 'moon', do: 'tilt', amount: i % 4 ? 5 : -5, dur: 0.7 }])
/** 噴泥巴 */
const mud = (at: number, n = 6) => ({ at, kind: 'burst' as const, actor: 'moon', emoji: '🟤', n, dy: 10, dur: 0.6 })

/** 換頁時鏡頭不跳：每一段開頭、結尾都定在（幾乎）全景，中間交給自動取景 */
const holdWide = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.02, to: { x: 80, y: 45 } })
const release = (at: number, dur = 0.6): Cam => ({ at, dur, do: 'zoom', amount: 1 })
const START = holdWide(-0.3, 0.01)
const frame = (duration: number, rel = 0.4): Cam[] => [START, release(rel), holdWide(duration - 0.8, 0.5)]

// —— 弓：弓直立、弦在右邊；flip 以後弦在左邊（面向楊捷睿），再轉 −45 度朝右上方瞄準
const BOW_S = 30
const BOW_C: Vec = { x: 88, y: 44 }
/** 月公公搭在弓弦上（身體中心在弓的左下方）、拉滿弓再往後一點 */
const LOAD = moonAt({ x: 76, y: 56 })
const DRAWN = moonAt({ x: 72.5, y: 59.5 })
/** 繞回來砸到楊捷睿的頭（身體底部碰到頭頂） */
const HEAD_HIT = moonAt({ x: 61, y: 52 - 0.317 * ME })

// —— 岩：大岩 A 站在地上，小岩 B（float）疊在 A 上面；岩的圖上下是 v 0.217～0.961
const RX = 84
const RA = 26
const RAE = eff(RA)
const RA_TOP = 77 + (0.217 - 0.92) * RAE
const RB = 20
const RBE = eff(RB)
const RB_Y = r1(RA_TOP + 0.4 - 0.461 * RBE)
const RB_TOP = RB_Y + (0.217 - 0.5) * RBE
/** 月公公站在疊好的岩上 */
const ON_ROCKS: Vec = { x: r1(RX + 0.042 * ME), y: moonSit(RB_TOP + 0.5) }
/** B 倒下來壓在楊捷睿身上（落在地上） */
const RB_DOWN: Vec = { x: YX + 2, y: r1(76.5 - 0.461 * RBE) }
const ON_PILE: Vec = { x: r1(YX + 2 + 0.042 * ME), y: moonSit(RB_DOWN.y + (0.217 - 0.5) * RBE + 0.5) }

// —— 禮物：從月公公的左下方吐出來（在嘴巴旁邊，不蓋到臉）
const CAKE_OUT: Vec = { x: MX - 21, y: r1(SKY_Y + 12) }
const BALLOON_OUT: Vec = { x: MX - 20, y: r1(SKY_Y + 10) }
/** 楊捷睿 jump（雙手往上伸）時，氣球的線剛好在手上：給楊捷睿的 x、y */
const balloonAt = (x: number, y: number): Vec => ({ x: x + 1, y: r1(y - 26) })

const scenes: Scenes = {
  // 夜晚，月公公在天上睡。——月公公戴著睡帽在天上打呼，頭一點一點；田裡的青蛙在叫
  sleep: scene({
    duration: 5.2,
    bg: BG,
    actors: [
      ...field,
      { id: 'frog', emoji: 'prop:frog', x: 128, y: gy(10), size: 10 },
      moon('sleep', SKY_Y),
    ],
    moves: [
      { at: 0.3, actor: 'moon', do: 'squash', amount: -0.06, dur: 0.8 },
      { at: 1.0, actor: 'moon', do: 'tilt', amount: 9, dur: 0.9 },
      { at: 1.4, actor: 'frog', do: 'squash', amount: -0.2, dur: 0.3 },
      { at: 1.7, actor: 'frog', do: 'hop', amount: 2, dur: 0.3 },
      { at: 2.1, actor: 'moon', do: 'squash', amount: -0.06, dur: 0.8 },
      { at: 2.9, actor: 'moon', do: 'tilt', amount: -8, dur: 0.9 },
      { at: 3.3, actor: 'frog', do: 'squash', amount: -0.2, dur: 0.3 },
      { at: 3.6, actor: 'frog', do: 'hop', amount: 2, dur: 0.3 },
      // 點一個比較大的頭，往下沉一點又浮回來
      { at: 4.0, actor: 'moon', do: 'tilt', amount: 16, dur: 0.9 },
      { at: 4.0, actor: 'moon', do: 'hop', amount: -2.5, dur: 0.9 },
    ],
    fx: [
      { at: 0.3, kind: 'zzz', ...SKY_HEAD, dur: 4.8 },
    ],
    camera: frame(5.2),
    cues: [
      { at: 0.5, say: '夜晚，月公公在天上睡。' },
      { at: 2, sfx: 'tap' },
      { at: 2.9, sfx: 'bubble' },
      { at: 4.0, sfx: 'deflate' },
    ],
  }),

  // 月公公下來了！到田裡了！——頭越點越低、一滑，嚇醒來不及，轉著圈掉進田裡；泥巴噴起來、青蛙嚇得跳走；月公公卡在泥巴裡大哭
  fall: scene({
    duration: 5.0,
    bg: BG,
    actors: [
      ...field,
      { id: 'frog', emoji: 'prop:frog', x: 128, y: gy(10), size: 10 },
      moon('sleep', SKY_Y),
    ],
    moves: [
      { at: 0.15, actor: 'moon', do: 'tilt', amount: 12, dur: 0.6 },
      // 一滑：歪過去、往右下溜
      { at: 0.8, actor: 'moon', do: 'rotateTo', amount: 35, dur: 0.4, ease: 'in' },
      { at: 0.8, actor: 'moon', do: 'moveTo', to: { x: MX + 3, y: SKY_Y + 4 }, dur: 0.4, ease: 'in' },
      // 嚇醒
      ms(1.2, 'shock'),
      { at: 1.2, actor: 'moon', do: 'hop', amount: 3, dur: 0.25 },
      // 轉著圈掉下去
      { at: 1.5, actor: 'moon', do: 'moveTo', to: { x: MX, y: MUD_Y }, dur: 0.5, ease: 'in' },
      { at: 1.5, actor: 'moon', do: 'rotateTo', amount: 325, dur: 0.5 },
      // 噗滋！卡進泥巴
      ms(2.0, 'stuck'),
      { at: 2.0, actor: 'moon', do: 'squash', amount: 0.3, dur: 0.35 },
      // 青蛙嚇得跳走
      { at: 2.05, actor: 'frog', do: 'hop', amount: 6, dur: 0.3 },
      { at: 2.4, actor: 'frog', do: 'moveTo', to: { x: 176, y: gy(10) }, arc: 12, dur: 0.7, ease: 'in' },
      { at: 2.1, actor: 'rice2', do: 'shake', amount: 0.8, dur: 0.5 },
      { at: 2.1, actor: 'rice3', do: 'shake', amount: 0.8, dur: 0.5 },
      ...sob([2.9, 3.6, 4.3], 0.8),
    ],
    fx: [
      { at: 1.2, kind: 'pop', ...SKY_HEAD, dx: 2, dy: 4, emoji: '❗', dur: 0.6 },
      { at: 2.0, kind: 'burst', actor: 'moon', emoji: '🟤', n: 10, dy: 12, dur: 0.8 },
      { at: 2.0, kind: 'puff', actor: 'moon', n: 6, dur: 0.6 },
      { at: 2.1, kind: 'pop', actor: 'frog', emoji: '❗', dur: 0.5 },
      { at: 2.9, kind: 'burst', actor: 'moon', emoji: '💧', n: 4, dy: 4, dur: 0.6 },
      { at: 3.9, kind: 'burst', actor: 'moon', emoji: '💧', n: 4, dy: 4, dur: 0.6 },
    ],
    camera: [...frame(5.0), { at: 2.0, dur: 0.45, do: 'shake', amount: 1.8 }],
    cues: [
      { at: 1.2, sfx: 'boing' },
      { at: 1.5, sfx: 'whoosh' },
      { at: 2.0, sfx: 'splash' },
      { at: 2.15, say: '月公公下來了！到田裡了！' },
      { at: 2.4, sfx: 'boing' },
      { at: 2.9, sfx: 'bubble' },
      { at: 3.9, sfx: 'bubble' },
    ],
  }),

  // 月公公哭了。楊捷睿來了！——月公公在泥巴裡哭；楊捷睿一路跑來煞車，嚇一跳，托下巴想：要讓他回天上（W1）
  cry: scene({
    duration: 5.6,
    bg: BG,
    actors: [...field, moon(), boy('dash', YX, { hidden: true })],
    moves: [
      ...sob([0.1, 0.8, 1.5, 2.3, 3.4, 4.4], 0.9),
      { at: 1.3, actor: 'boy', do: 'enter', from: { x: -16, y: YG }, dur: 0.8, ease: 'back' },
      ys(2.15, 'surprised'),
      { at: 2.15, actor: 'boy', do: 'hop', amount: 4, dur: 0.3 },
      ys(3.1, 'ponder'),
      { at: 3.15, actor: 'boy', do: 'tilt', amount: -6, dur: 0.6 },
    ],
    fx: [
      { at: 0.2, kind: 'burst', actor: 'moon', emoji: '💧', n: 4, dy: 4, dur: 0.6 },
      { at: 1.6, kind: 'burst', actor: 'moon', emoji: '💧', n: 4, dy: 4, dur: 0.6 },
      { at: 2.2, kind: 'pop', actor: 'boy', emoji: '❗', dur: 0.6 },
      { at: 3.2, kind: 'bubble', actor: 'boy', emoji: '🌙', dur: 2.0 },
    ],
    camera: frame(5.6),
    cues: [
      { at: 0.2, sfx: 'bubble' },
      { at: 0.5, say: '月公公哭了。楊捷睿來了！' },
      { at: 1.3, sfx: 'whoosh' },
      { at: 2.15, sfx: 'boing' },
    ],
  }),

  // 用弓：大弓掉下來；月公公開心地跳上弓弦，楊捷睿往後拉，月公公越想越怕——咻！射上天。
  // 楊捷睿得意……咻——月公公從另一邊繞回來，砸在楊捷睿頭上，彈回泥巴裡；楊捷睿頭上一個包，把弓丟掉（回到 W1）
  'up:弓': scene({
    duration: 7.7,
    bg: BG,
    actors: [
      ...field,
      moon(),
      boy(),
      { id: 'bow', emoji: 'prop:bow', ...BOW_C, size: BOW_S, float: true, flip: true, pivot: 'center', hidden: true },
      { id: 'bump', emoji: 'prop:bump', x: 57, y: 55, size: 9, float: true, hidden: true },
    ],
    moves: [
      { at: 0, actor: 'bow', do: 'rotateTo', amount: -45, dur: 0.01 },
      { at: 0.2, actor: 'bow', do: 'drop', dur: 0.5 },
      ys(0.6, 'know'),
      { at: 0.6, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      // 月公公自己跳出泥巴、搭上弓弦
      ms(1.0, 'happy'),
      { at: 1.0, actor: 'moon', do: 'moveTo', to: LOAD, arc: 12, dur: 0.6 },
      { at: 1.6, actor: 'moon', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 1.6, actor: 'bow', do: 'shake', amount: 0.4, dur: 0.25 },
      // 拉弓：楊捷睿往後仰，月公公被拉到後面，越想越怕
      ys(1.8, 'pull'),
      { at: 1.8, actor: 'boy', do: 'moveTo', to: { x: YX - 4, y: YG }, dur: 0.5 },
      { at: 1.8, actor: 'moon', do: 'moveTo', to: DRAWN, dur: 0.5 },
      ms(2.0, 'shock'),
      { at: 2.3, actor: 'boy', do: 'shake', amount: 0.7, dur: 0.5 },
      { at: 2.3, actor: 'moon', do: 'shake', amount: 0.6, dur: 0.5 },
      // 咻！
      { at: 2.8, actor: 'moon', do: 'moveTo', to: { x: 190, y: -60 }, dur: 0.4, ease: 'in' },
      { at: 2.8, actor: 'moon', do: 'spin', times: 2, dur: 0.4 },
      { at: 2.8, actor: 'bow', do: 'shake', amount: 0.8, dur: 0.35 },
      ys(2.85, 'happy'),
      { at: 2.85, actor: 'boy', do: 'moveTo', to: { x: YX, y: YG }, dur: 0.25, ease: 'out' },
      ys(3.3, 'smug'),
      ys(3.85, 'surprised'),
      // 繞了一圈從左上方回來：咚！正中頭頂
      { at: 3.85, actor: 'moon', do: 'moveTo', to: { x: -14, y: 16 }, dur: 0.01 },
      { at: 3.9, actor: 'moon', do: 'moveTo', to: HEAD_HIT, arc: 10, dur: 0.55, ease: 'linear' },
      { at: 3.9, actor: 'moon', do: 'spin', times: 1, dur: 0.55 },
      ys(4.45, 'flat'),
      ms(4.45, 'dizzy'),
      { at: 4.5, actor: 'moon', do: 'moveTo', to: { x: MX, y: MUD_Y }, arc: 18, dur: 0.7, ease: 'out' },
      ms(5.2, 'stuck'),
      { at: 5.2, actor: 'moon', do: 'squash', amount: 0.25, dur: 0.3 },
      // 坐起來頭暈，頭上一個包
      ys(5.25, 'dizzy'),
      { at: 5.3, actor: 'bump', do: 'pop', dur: 0.3 },
      ...sob([5.7, 6.5, 7.2], 0.7),
      // 把弓丟掉
      ys(6.2, 'throw'),
      { at: 6.25, actor: 'bow', do: 'moveTo', to: { x: -24, y: 10 }, arc: 10, dur: 0.6, ease: 'in' },
      { at: 6.25, actor: 'bow', do: 'spin', times: -2, dur: 0.6 },
      ys(6.9, 'ponder'),
      { at: 6.9, actor: 'bump', do: 'vanish', dur: 0.3 },
    ],
    fx: [
      { at: 0.65, kind: 'pop', actor: 'boy', emoji: '💡', dur: 0.7 },
      mud(1.0),
      { at: 2.05, kind: 'sweat', actor: 'moon', dur: 0.8 },
      { at: 3.3, kind: 'burst', x: 150, y: 10, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.9, kind: 'pop', actor: 'boy', emoji: '❓', dur: 0.5 },
      { at: 4.45, kind: 'burst', actor: 'boy', n: 1, dy: 2, dur: 0.5 },
      mud(5.2),
      { at: 5.35, kind: 'dizzy', actor: 'boy', dur: 1.3 },
    ],
    camera: [
      ...frame(7.7),
      { at: 3.6, dur: 0.3, do: 'zoom', amount: 1.15, to: { x: 74, y: 48 } },
      { at: 4.45, dur: 0.4, do: 'shake', amount: 2 },
      release(5.4),
    ],
    cues: [
      { at: 0.3, sfx: 'plop' },
      { at: 1.0, sfx: 'boing' },
      { at: 2.3, sfx: 'rumble' },
      { at: 2.8, sfx: 'boing' },
      { at: 2.85, sfx: 'whoosh' },
      { at: 3.85, sfx: 'whoosh' },
      { at: 3.95, say: '月公公飛回來，打到他的頭！' },
      { at: 4.45, sfx: 'bonk' },
      { at: 5.2, sfx: 'splash' },
      { at: 6.25, sfx: 'whoosh' },
    ],
  }),

  // 用竹：泥巴裡啵一聲冒出竹筍，把月公公頂出來；竹子一節一節往上長，把月公公送回天上，楊捷睿跳著歡呼（W2）
  'up:竹': scene({
    duration: 7.0,
    bg: BG,
    actors: [...field, bamboo({ hidden: true }), moon(), boy()],
    moves: [
      // pop 會把消失過的角色大小從頭算，所以先 pop、同一刻再縮成竹筍
      { at: 0.25, actor: 'bamboo', do: 'pop', dur: 0.3 },
      { at: 0.25, actor: 'bamboo', do: 'scaleTo', amount: 0.25, dur: 0.01 },
      // 被頂出泥巴，坐在竹筍上
      ms(0.35, 'shock'),
      { at: 0.3, actor: 'moon', do: 'moveTo', to: { x: MX, y: onBamboo(0.25) }, dur: 0.3, ease: 'out' },
      ys(0.45, 'surprised'),
      { at: 0.45, actor: 'boy', do: 'hop', amount: 4, dur: 0.3 },
      // 一節一節往上長：竹子放大跟月公公往上用同一個 ease、同一段時間，月公公一直坐在竹葉上
      ...[[1.2, 0.25, 0.45, 0.5], [2.0, 0.45, 0.7, 0.5], [2.75, 0.7, 1, 0.6]].flatMap(([at, m0, m1, dur]): Move[] => [
        { at, actor: 'bamboo', do: 'scaleTo', amount: m1 / m0, dur, ease: 'back' },
        { at, actor: 'moon', do: 'moveTo', to: { x: MX, y: onBamboo(m1) }, dur, ease: 'back' },
      ]),
      ys(1.2, 'point'),
      ms(2.0, 'happy'),
      ys(3.4, 'happy'),
      { at: 3.4, actor: 'boy', do: 'hop', amount: 6, dur: 0.4 },
      { at: 4.0, actor: 'boy', do: 'hop', amount: 5, dur: 0.4 },
      { at: 3.45, actor: 'moon', do: 'hop', amount: 2, dur: 0.35 },
      { at: 4.6, actor: 'moon', do: 'hop', amount: 1.5, dur: 0.35 },
      { at: 4.6, actor: 'bamboo', do: 'squash', amount: 0.03, dur: 0.35 },
      { at: 5.4, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      ...idleMoon([5.5, 6.2]),
    ],
    fx: [
      { at: 0.25, kind: 'burst', actor: 'bamboo', emoji: '✨', n: 6, dy: 2, dur: 0.6 },
      mud(0.35),
      { at: 0.5, kind: 'pop', actor: 'boy', emoji: '❗', dur: 0.6 },
      { at: 3.35, kind: 'burst', ...SKY_HEAD, emoji: '🌟', n: 8, dy: 10, dur: 0.9 },
    ],
    camera: frame(7.0),
    cues: [
      { at: 0.25, sfx: 'poof' },
      { at: 1.2, sfx: 'boing' },
      { at: 2.0, sfx: 'boing' },
      { at: 2.75, sfx: 'boing' },
      { at: 3.3, say: '竹好高！月公公回到天上了！' },
      { at: 3.4, sfx: 'cheer' },
      { at: 4, sfx: 'boing' },
      { at: 4.95, sfx: 'tap' },
    ],
  }),

  // 用岩：碰！一塊大岩，碰！再一塊疊上去，月公公跳到最上面——好高！岩搖啊搖，上面那塊連月公公一起倒下來壓在楊捷睿身上，
  // 月公公在岩上彈一下又彈回泥巴裡；楊捷睿推開岩、頭暈，再一腳把底下那塊踢走（回到 W1）
  'up:岩': scene({
    duration: 7.4,
    bg: BG,
    actors: [
      ...field,
      { id: 'rockA', emoji: 'prop:rock', x: RX, y: gy(RA), size: RA, pivot: 'center', hidden: true },
      boy(),
      { id: 'rockB', emoji: 'prop:rock', x: RX, y: RB_Y, size: RB, float: true, pivot: 'center', hidden: true },
      moon(),
    ],
    moves: [
      { at: 0.2, actor: 'rockA', do: 'drop', dur: 0.5 },
      ys(0.45, 'surprised'),
      { at: 0.45, actor: 'boy', do: 'hop', amount: 4, dur: 0.3 },
      { at: 0.9, actor: 'rockB', do: 'drop', dur: 0.5 },
      ys(1.3, 'know'),
      { at: 1.3, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      // 月公公跳出泥巴，跳到岩的最上面
      ms(1.6, 'happy'),
      { at: 1.6, actor: 'moon', do: 'moveTo', to: ON_ROCKS, arc: 14, dur: 0.7 },
      { at: 2.3, actor: 'moon', do: 'squash', amount: 0.15, dur: 0.25 },
      ys(2.35, 'happy'),
      { at: 2.35, actor: 'boy', do: 'hop', amount: 5, dur: 0.35 },
      { at: 2.5, actor: 'moon', do: 'hop', amount: 2, dur: 0.3 },
      // 搖啊搖
      ...[2.9, 3.15, 3.4].flatMap((at, i): Move[] => [
        { at, actor: 'rockB', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.25 },
        { at, actor: 'moon', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.25 },
      ]),
      ms(3.0, 'shock'),
      ys(3.1, 'scared'),
      // 倒下來：B 壓在楊捷睿身上，月公公跟著掉下來，在岩上彈一下、彈回泥巴裡
      { at: 3.6, actor: 'rockB', do: 'moveTo', to: RB_DOWN, arc: 4, dur: 0.4, ease: 'in' },
      { at: 3.6, actor: 'rockB', do: 'rotateTo', amount: -25, dur: 0.4 },
      { at: 4.0, actor: 'rockB', do: 'rotateTo', amount: 25, dur: 0.15 },
      ys(3.98, 'flat'),
      { at: 3.65, actor: 'moon', do: 'moveTo', to: ON_PILE, arc: 4, dur: 0.45, ease: 'in' },
      ms(4.1, 'dizzy'),
      { at: 4.1, actor: 'moon', do: 'squash', amount: 0.25, dur: 0.2 },
      { at: 4.2, actor: 'moon', do: 'moveTo', to: { x: MX, y: MUD_Y }, arc: 16, dur: 0.6, ease: 'out' },
      { at: 4.2, actor: 'moon', do: 'spin', times: 1, dur: 0.6 },
      ms(4.8, 'stuck'),
      { at: 4.8, actor: 'moon', do: 'squash', amount: 0.25, dur: 0.3 },
      // 底下的楊捷睿在掙扎
      { at: 4.5, actor: 'rockB', do: 'shake', amount: 0.7, dur: 0.3 },
      { at: 4.9, actor: 'rockB', do: 'shake', amount: 0.9, dur: 0.3 },
      // 推開，滾走
      ys(5.2, 'push'),
      { at: 5.25, actor: 'rockB', do: 'moveTo', to: { x: -28, y: RB_DOWN.y }, dur: 0.8, ease: 'in' },
      { at: 5.25, actor: 'rockB', do: 'rotateTo', amount: -560, dur: 0.8, ease: 'in' },
      ys(5.65, 'dizzy'),
      // 一腳把大岩踢走
      ys(6.2, 'kick'),
      { at: 6.25, actor: 'rockA', do: 'moveTo', to: { x: 196, y: gy(RA) }, dur: 0.9, ease: 'in' },
      { at: 6.25, actor: 'rockA', do: 'rotateTo', amount: 520, dur: 0.9, ease: 'in' },
      { at: 6.55, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      ys(6.75, 'ponder'),
      ...sob([5.2, 6.0, 6.9], 0.7),
    ],
    fx: [
      { at: 0.5, kind: 'pop', actor: 'boy', emoji: '❗', dur: 0.5 },
      { at: 1.35, kind: 'pop', actor: 'boy', emoji: '💡', dur: 0.6 },
      mud(1.6),
      { at: 3.05, kind: 'sweat', actor: 'moon', dur: 0.9 },
      { at: 3.15, kind: 'sweat', actor: 'boy', dur: 0.8 },
      { at: 4.0, kind: 'burst', actor: 'rockB', n: 1, dy: 2, dur: 0.5 },
      mud(4.8),
      { at: 4.5, kind: 'pop', actor: 'rockB', emoji: '😵', dur: 0.8 },
      { at: 5.7, kind: 'dizzy', actor: 'boy', dur: 0.9 },
      { at: 6.55, kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.5 },
    ],
    camera: [
      ...frame(7.4),
      { at: 0.55, dur: 0.3, do: 'shake', amount: 1.2 },
      { at: 1.25, dur: 0.3, do: 'shake', amount: 1 },
      { at: 4.0, dur: 0.4, do: 'shake', amount: 2 },
    ],
    cues: [
      { at: 0.55, sfx: 'bonk' },
      { at: 1.25, sfx: 'bonk' },
      { at: 1.6, sfx: 'boing' },
      { at: 2.6, say: '岩好高！岩都下來了！' },
      { at: 2.9, sfx: 'rumble' },
      { at: 4.0, sfx: 'bonk' },
      { at: 4.8, sfx: 'splash' },
      { at: 5.25, sfx: 'slide' },
      { at: 6.25, sfx: 'whoosh' },
    ],
  }),

  // 月公公給他吃的：嘴裡吐出一個大月餅，楊捷睿接住，一口一口吃——月公公看著那個圓圓的被咬掉，嚇得冒汗；
  // 吃完坐著摸肚子、打一個嗝，月公公笑翻（回到 W2）
  'gift:吃': scene({
    duration: 6.6,
    bg: BG,
    actors: [
      ...field,
      bamboo(),
      moon('happy', SKY_Y),
      boy('happy'),
      { id: 'cake', emoji: 'prop:mooncake', ...CAKE_OUT, size: 16, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.15, actor: 'moon', do: 'squash', amount: -0.15, dur: 0.3 },
      { at: 0.3, actor: 'cake', do: 'pop', dur: 0.25 },
      { at: 0.5, actor: 'cake', do: 'moveTo', to: { x: 72, y: 67 }, arc: 10, dur: 0.6, ease: 'in' },
      { at: 0.5, actor: 'cake', do: 'spin', times: 1, dur: 0.6 },
      ys(0.4, 'hug'),
      // 接住：好重
      { at: 1.1, actor: 'boy', do: 'squash', amount: 0.2, dur: 0.3 },
      { at: 1.1, actor: 'cake', do: 'hop', amount: -1.5, dur: 0.3 },
      ys(1.4, 'drool'),
      // 一口、兩口、三口
      ys(2.0, 'eat'),
      { at: 2.0, actor: 'cake', do: 'moveTo', to: { x: 71, y: 62 }, dur: 0.2 },
      { at: 2.2, actor: 'cake', do: 'scaleTo', amount: 0.75, dur: 0.1 },
      { at: 2.2, actor: 'boy', do: 'squash', amount: 0.15, dur: 0.2 },
      ms(2.25, 'shock'),
      { at: 2.25, actor: 'moon', do: 'hop', amount: 3, dur: 0.25 },
      { at: 2.7, actor: 'cake', do: 'scaleTo', amount: 0.6, dur: 0.1 },
      { at: 2.7, actor: 'boy', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: 2.75, actor: 'moon', do: 'shake', amount: 0.8, dur: 0.4 },
      { at: 3.2, actor: 'cake', do: 'vanish', dur: 0.12 },
      { at: 3.2, actor: 'boy', do: 'squash', amount: 0.2, dur: 0.25 },
      ys(3.5, 'full'),
      ms(3.7, 'happy'),
      { at: 3.7, actor: 'moon', do: 'hop', amount: 2, dur: 0.3 },
      // 嗝！
      { at: 4.5, actor: 'boy', do: 'hop', amount: 3, dur: 0.25 },
      { at: 4.6, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.95, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      ys(5.4, 'happy'),
      { at: 5.45, actor: 'boy', do: 'hop', amount: 3, dur: 0.3 },
      ...idleMoon([5.8]),
    ],
    fx: [
      { at: 0.3, kind: 'burst', ...CAKE_OUT, emoji: '✨', n: 6, dur: 0.6 },
      { at: 1.45, kind: 'burst', actor: 'cake', emoji: '✨', n: 5, dur: 0.6 },
      { at: 2.2, kind: 'burst', actor: 'cake', emoji: '🟤', n: 5, dur: 0.5 },
      { at: 2.3, kind: 'sweat', ...SKY_HEAD, dy: 4, dur: 1.2 },
      { at: 2.7, kind: 'burst', actor: 'cake', emoji: '🟤', n: 5, dur: 0.5 },
      { at: 3.2, kind: 'burst', actor: 'boy', emoji: '🟤', n: 5, dx: 6, dy: 8, dur: 0.5 },
      { at: 4.5, kind: 'burst', actor: 'boy', emoji: '💨', n: 3, dx: 6, dy: 8, dur: 0.6 },
      { at: 4.65, kind: 'pop', ...SKY_HEAD, dy: 4, emoji: '😆', dur: 1.0 },
    ],
    camera: frame(6.6),
    cues: [
      { at: 0.3, sfx: 'poof' },
      { at: 1.1, sfx: 'plop' },
      { at: 1.4, say: '是月餅！好好吃！' },
      { at: 1.45, sfx: 'clink' },
      { at: 2.2, sfx: 'gulp' },
      { at: 2.7, sfx: 'gulp' },
      { at: 3.2, sfx: 'gulp' },
      { at: 4.5, sfx: 'hic' },
    ],
  }),

  // 月公公給他玩的：吹出一個氣球飄下來，楊捷睿抓住就飛起來，飛到月公公旁邊；氣球碰到睡帽的毛球，啵！
  // 楊捷睿在空中停一下，一屁股摔回田裡，月公公笑到一直跳；楊捷睿也笑了，走回原位（回到 W2）
  'gift:玩': scene({
    duration: 7.4,
    bg: BG,
    actors: [
      ...field,
      bamboo(),
      moon('happy', SKY_Y),
      boy('happy'),
      { id: 'balloon', emoji: '🎈', ...BALLOON_OUT, size: 12, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.15, actor: 'moon', do: 'squash', amount: -0.15, dur: 0.3 },
      { at: 0.3, actor: 'balloon', do: 'pop', dur: 0.3 },
      { at: 0.55, actor: 'balloon', do: 'moveTo', to: balloonAt(YX, YG), dur: 0.9, ease: 'out' },
      { at: 0.6, actor: 'balloon', do: 'tilt', amount: 12, dur: 0.4 },
      { at: 1.0, actor: 'balloon', do: 'tilt', amount: -12, dur: 0.4 },
      ys(0.5, 'reach'),
      // 抓住，飛起來
      ys(1.4, 'jump'),
      { at: 1.4, actor: 'boy', do: 'hop', amount: 2, dur: 0.2 },
      { at: 1.65, actor: 'boy', do: 'moveTo', to: { x: 84, y: 40 }, dur: 1.3 },
      { at: 1.65, actor: 'balloon', do: 'moveTo', to: balloonAt(84, 40), dur: 1.3 },
      ...[2.2, 2.6, 3.0].map((at, i): Move => ({ at, actor: 'boy', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.4 })),
      { at: 2.95, actor: 'moon', do: 'hop', amount: 2, dur: 0.3 },
      // 氣球飄到睡帽的毛球上：啵！
      { at: 3.2, actor: 'balloon', do: 'moveTo', to: { x: 103, y: 10 }, dur: 0.3, ease: 'in' },
      { at: 3.5, actor: 'balloon', do: 'vanish', dur: 0.1 },
      ys(3.5, 'surprised'),
      // 在空中停一下……掉下去
      { at: 3.9, actor: 'boy', do: 'moveTo', to: { x: 84, y: YG }, dur: 0.45, ease: 'in' },
      ys(4.35, 'fall'),
      ms(4.5, 'happy'),
      { at: 4.55, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.9, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      { at: 5.25, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
      ys(5.1, 'laugh'),
      // 走回原位
      { at: 5.9, actor: 'boy', do: 'flip' },
      ys(5.9, 'walk'),
      { at: 5.9, actor: 'boy', do: 'moveTo', to: { x: YX, y: YG }, dur: 0.7 },
      { at: 6.6, actor: 'boy', do: 'flip' },
      ys(6.6, 'happy'),
    ],
    fx: [
      { at: 0.3, kind: 'burst', ...BALLOON_OUT, emoji: '✨', n: 5, dur: 0.5 },
      { at: 0.55, kind: 'pop', actor: 'boy', emoji: '❗', dur: 0.6 },
      { at: 3.5, kind: 'burst', x: 104, y: 11, n: 1, dur: 0.4 },
      { at: 3.55, kind: 'sweat', actor: 'boy', dur: 0.6 },
      { at: 4.35, kind: 'puff', actor: 'boy', n: 6, dur: 0.5 },
      { at: 4.6, kind: 'pop', ...SKY_HEAD, dy: 4, emoji: '😆', dur: 1.2 },
    ],
    // 飛起來到摔回田裡：鏡頭定住，月公公的頭跟地上都在畫面裡（自動取景會跟著氣球把月公公的帽子或摔下來的楊捷睿切掉）
    camera: [
      ...frame(7.4),
      { at: 1.3, dur: 0.4, do: 'zoom', amount: 1.02, to: { x: 84, y: 45 } },
      { at: 4.35, dur: 0.35, do: 'shake', amount: 1.5 },
      release(4.9),
    ],
    cues: [
      { at: 0.3, sfx: 'poof' },
      { at: 1.65, sfx: 'whoosh' },
      { at: 2.0, say: '好好玩！他飛起來了！' },
      { at: 3.5, sfx: 'deflate' },
      { at: 4.35, sfx: 'bonk' },
      { at: 5.1, sfx: 'cheer' },
    ],
  }),

  // 月公公睡了。他沒有下來！——楊捷睿打哈欠、趴在田裡睡；月公公也睡著，頭一點往旁邊一滑——竹子一彎把他接住、彈回頂上，他根本沒醒
  night: scene({
    duration: 6.4,
    bg: BG,
    actors: [
      ...field,
      bamboo(),
      moon('happy', SKY_Y),
      boy('happy'),
      { id: 'frog', emoji: 'prop:frog', x: 128, y: gy(10), size: 10, hidden: true },
    ],
    moves: [
      ys(0.3, 'yawn'),
      ms(0.8, 'sleep'),
      { at: 0.8, actor: 'moon', do: 'squash', amount: -0.08, dur: 0.6 },
      ys(1.3, 'sleep'),
      { at: 1.5, actor: 'moon', do: 'tilt', amount: 10, dur: 0.5 },
      // 一滑……慢慢歪、越滑越快，從竹葉上溜下去
      { at: 2.0, actor: 'moon', do: 'rotateTo', amount: 25, dur: 0.6, ease: 'in' },
      { at: 2.0, actor: 'moon', do: 'moveTo', to: { x: MX + 6, y: SKY_Y + 5 }, dur: 0.6, ease: 'in' },
      { at: 2.6, actor: 'moon', do: 'rotateTo', amount: 30, dur: 0.3, ease: 'in' },
      { at: 2.6, actor: 'moon', do: 'moveTo', to: { x: MX + 13, y: SKY_Y + 4 }, dur: 0.3, ease: 'in' },
      // 竹子一彎跟過去接住他，嘎吱撐一下，再一彈把他送回頂上
      { at: 2.6, actor: 'bamboo', do: 'rotateTo', amount: 14, dur: 0.3, ease: 'out' },
      { at: 2.95, actor: 'bamboo', do: 'shake', amount: 0.5, dur: 0.3 },
      { at: 3.25, actor: 'bamboo', do: 'rotateTo', amount: -14, dur: 0.7, ease: 'elastic' },
      { at: 3.25, actor: 'moon', do: 'moveTo', to: { x: MX, y: SKY_Y }, dur: 0.5, ease: 'back' },
      { at: 3.25, actor: 'moon', do: 'rotateTo', amount: -55, dur: 0.5, ease: 'back' },
      ...idleMoon([4.3, 5.2]),
      { at: 4.6, actor: 'boy', do: 'squash', amount: 0.05, dur: 0.8 },
      // 青蛙也回來了，在旁邊一起睡
      { at: 4.0, actor: 'frog', do: 'enter', from: { x: 176, y: gy(10) }, dur: 0.8, ease: 'out' },
      ...[0, 1, 2].map((i): Move => ({ at: +(4.0 + 0.27 * i).toFixed(2), actor: 'frog', do: 'hop', amount: 3, dur: 0.27 })),
      { at: 5.0, actor: 'frog', do: 'swap', emoji: 'prop:frog-sleep' },
      { at: 5.0, actor: 'frog', do: 'squash', amount: 0.15, dur: 0.4 },
    ],
    fx: [
      { at: 0.35, kind: 'blow', actor: 'boy', to: { x: 80, y: 50 }, dur: 0.6 },
      { at: 1.0, kind: 'zzz', ...SKY_HEAD, dur: 5.4 },
      { at: 1.5, kind: 'zzz', actor: 'boy', dur: 4.9 },
      { at: 3.3, kind: 'burst', x: BX + 4, y: 36, emoji: '🍃', n: 5, dur: 0.7 },
      { at: 5.2, kind: 'zzz', actor: 'frog', dur: 1.2 },
    ],
    camera: [...frame(6.4), { at: 2.9, dur: 0.6, do: 'punch', amount: 1.12, to: { x: MX + 6, y: 32 } }],
    cues: [
      { at: 0.35, sfx: 'whoosh' },
      { at: 1.1, say: '月公公睡了。他沒有下來！' },
      { at: 2.0, sfx: 'slide' },
      { at: 2.95, sfx: 'rumble' },
      { at: 3.25, sfx: 'boing' },
      { at: 4.3, sfx: 'whoosh' },
    ],
  }),
}

export default scenes
