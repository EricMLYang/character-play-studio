import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小偷摸到什麼：小偷（hero:burglar）的第一本故事。晚上，他扛著空空的布袋溜進一間好黑的屋子要偷東西；太黑了看不見，只能伸手用摸的——
// 他摸到的每一樣，都是一隻睡著的大怪獸的一部分。大怪獸全部用 props-57、props-58 的道具圖（舊的 hero:monster 有兩張角是半透明的，在深色房間裡角會不見）。
// 「黑」不把畫面壓暗（不用 lights、不染黑）：房間是深藍的夜色、角色照常亮；看不見是他瞇著眼（G 表 grope）伸手亂摸、撞到椅子、頭上冒問號，
// 東西要等他摸到才在黑裡一格一格淡出來（tint 的 opacity 一步一步加），他離開了再淡回去（fadeIn／fadeOut）。
// 晚上來了：他肩上甩著空布袋（sneaksack）踮腳溜進來，左看右看，把布袋丟在地上，摀嘴偷笑、想著金幣。
// 裡面好黑：他瞇起眼睛伸手摸，撞上一張椅子（椅子這時才淡出來）一屁股坐下、頭暈；爬起來摸到椅子，把它推開，椅子滑進黑暗裡不見了（W1）。
// 他摸到了＿（全部都要；三種笑法：腿是扛、臉是噴、口是吞；摸到的東西一秒內淡出來、佔畫面一大半）：
//   腿：一根紫色毛毛的大柱子淡出來，他以為是寶貝（想著鑽石），抱住用力扛——扛不動；腳趾一踢，把他彈飛、一屁股坐在地上（回到 W1）。
//   臉：一大團軟軟的毛淡出來，他以為是大枕頭，抱著蹭臉——大怪獸鼻子癢，啊、啊、哈啾！他被噴飛、扁成大字形貼在牆上，慢慢滑下來（回到 W1）。
//   口：一個黑黑的大山洞淡出來（大怪獸張著嘴打呼），他以為裡面有寶貝，踮腳走進去——嘴巴一閉，臉頰鼓一鼓，舌頭一伸把他吐出來，全身口水（回到 W1）。
// 是大怪獸：他再往前摸到一團毛，抬頭——鏡頭往後拉，整隻大怪獸坐在那裡打呼；牠伸懶腰、睜開眼睛、站起來大叫，他嚇到跳起來、抖個不停；大怪獸彎下腰好奇地看他（W2）。
// 大怪獸說，好＿（都可以，結尾都是 E：大怪獸坐著抱著睡著的他）：
//   喝：大怪獸吐舌頭好渴，他咻地跑出去提一桶水回來，大怪獸舉起來一口喝光：好喝！再來！他跑得一趟比一趟快，大怪獸喝到肚子像水球、打一個大嗝把他吹倒，
//     迷迷糊糊伸手把累癱的他撈過去抱著睡。
//   夢：大怪獸打個大哈欠，迷迷糊糊伸手把他撈過去當娃娃抱著搖；他偷偷溜下來踮腳逃，被撈回去；再逃快一點，又被撈回去；他累了，也睡了。
//   冷：大怪獸冷到發抖、頭上結霜，一把抓起他當被子蓋在肚子上——太小了：拉上去蓋臉，腳就結冰；拉下去蓋腳，頭就結冰、打一個大噴嚏；
//     越拉越快，最後乾脆把他整個抱在懷裡（冒愛心），不冷了，睡著。
// 回馬槍（早上了，小偷什麼都沒偷到）：天亮了，他醒來跳下去，跑去看布袋——空的，抖一抖什麼都沒有，大哭；大怪獸醒來開心地跳過來，
//   一把把他塞進他自己的布袋（insack），抱在懷裡搖、捧著肚子大笑——被偷走的是他。
// 聲音：踮腳 tap、撞到 bonk、跌坐 plop、推椅子 slide、扛 deflate、被彈 boing、臉抽 bubble→噴嚏 achoo、貼牆 bonk、滑下 slide、吞 gulp、吐 splash、
//   打呼 bubble、站起來 rumble、提水 whoosh、喝 gulp、打嗝 hic、抱 boing、結冰 clink。
//
// 站位（接戲靠這幾個數字）：小偷 size 40（S），朝右（flip）；W1（等「他摸到了＿」）：他在 BX 擺 grope，房間右邊空的（黑），鏡頭 W1。
// 摸到的東西都在他右邊：腿 LEG、臉 FACE、口 MOUTH（各自是另一個角色，淡出來、演完淡回去）。
// W2（等「大怪獸說，好＿」）：大怪獸 MX 站著彎腰好奇地看（monster-peer），他在 W2X 擺 scared（朝右）。鏡頭 W2。
// E（三個結局的結尾＝最後一頁的開頭）：大怪獸 monster-hug 坐在 MX，他 sleep 躺在牠懷裡（HELD_SLEEP）。
// props-57、props-58 的大怪獸畫成同一個比例（坐著的都是頭頂在圖的 v 0.13、屁股在 0.96），同樣的 size 換來換去不用補大小。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 晚上沒開燈的房間：深藍的牆、深色木地板（藍灰色的小偷靠白條紋、奶油白跳出來；紫色的大怪獸比牆亮） */
const BG = { top: '#141B3E', bottom: '#33467A', floor: '#5E4636', scenery: 'room' as const }
/** 早上：暖黃的牆 */
const BG_DAY = { top: '#FFD79A', bottom: '#FFF0D2', floor: '#C49468', scenery: 'room' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues) }
  }
}

/** 換道具圖的姿勢（大怪獸的臉、嘴巴這些各自是一個角色） */
const poser = (id: string) => (at: number, pose: string): Move => ({ at, actor: id, do: 'swap', emoji: `prop:${pose}` })

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 剛進門：他在左邊（佔畫面高度快五成） */
const IN: Frame = { z: 1.45, c: { x: 54, y: 53 } }
/** W1：他在左邊、右邊是黑黑的房間（摸到的東西會在那裡淡出來） */
const W1C: Frame = { z: 1.45, c: { x: 72, y: 53 } }
/** 摸到大東西：退一點，他和那個東西都在 */
const NEAR: Frame = { z: 1.2, c: { x: 88, y: 50 } }
/** W2／E：大怪獸和他都在（大怪獸佔畫面高度八成） */
const W2C: Frame = { z: 1.15, c: { x: 90, y: 46 } }
/** 早上：連左邊地上的布袋都看得到 */
const DAYC: Frame = { z: 1.08, c: { x: 84, y: 45 } }

// —— 小偷：朝右（flip）
const S = 40
const G = gy(S)
const BX = 58
const W2X = 56
const B = (pose: string) => `hero:burglar/${pose}`
const cat = (pose: string, x = BX, more: Partial<Actor> = {}): Actor => ({ id: 'cat', emoji: B(pose), x, y: G, size: S, flip: true, ...more })
const cs = (at: number, pose: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: B(pose) })
/** 踮腳走（自己寫步伐：一步一小跳、嗒一聲） */
const tiptoe = (b: Bag, t0: number, x0: number, x1: number, n: number, gap = 0.28, hop = 1.8) => {
  for (let i = 0; i < n; i++) {
    const at = r2(t0 + i * gap)
    b.m({ at, actor: 'cat', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / n), y: G }, dur: r2(gap - 0.03) },
      { at, actor: 'cat', do: 'hop', amount: hop, dur: r2(gap - 0.03) })
    b.s(r2(at + gap - 0.05), 'tap')
  }
  return r2(t0 + n * gap)
}
/** 摸黑：兩手一左一右亂揮（身體左右歪） */
const grope = (b: Bag, t0: number, t1: number, amount = 7) => {
  for (let at = t0, i = 0; at < t1 - 0.1; at = r2(at + 0.3), i++) b.m({ at, actor: 'cat', do: 'tilt', amount: i % 2 ? -amount : amount, dur: 0.28 })
}

// —— 黑：東西摸到才淡出來
const OPA = [0.15, 0.35, 0.6, 0.85]
/** 在 p 淡出來（一格一格加 opacity，像在黑裡慢慢看清楚） */
const fadeIn = (id: string, t0: number, p: Vec, gap = 0.08): Move[] => [
  { at: t0, actor: id, do: 'enter', from: p, dur: 0.01 },
  ...OPA.map((o, i): Move => ({ at: r2(t0 + 0.01 + i * gap), actor: id, do: 'tint', filter: `opacity(${o})` })),
  { at: r2(t0 + 0.01 + OPA.length * gap), actor: id, do: 'tint', filter: '' },
]
/** 淡回黑暗裡，再收掉 */
const fadeOut = (id: string, t0: number, gap = 0.08): Move[] => [
  ...[...OPA].reverse().map((o, i): Move => ({ at: r2(t0 + i * gap), actor: id, do: 'tint', filter: `opacity(${o})` })),
  { at: r2(t0 + OPA.length * gap), actor: id, do: 'vanish', dur: 0.01 },
]

// —— 房間：窗戶（外面是月亮）、丟在地上的空布袋
/** 用道具窗戶（背景自己畫的那扇是白天的藍天，看到 prop:window 就不畫） */
const WIN: Vec = { x: 30, y: 31 }
const win = (day = false): Actor => ({ id: 'win', emoji: day ? 'prop:window-dawn' : 'prop:window-open', ...WIN, size: sizeFor(26), float: true, tint: day ? '' : 'brightness(0.6) saturate(0.7)' })
/** 天亮了：鏤空的窗框蓋在太陽前面，太陽才像在窗外 */
const pane = (): Actor => ({ id: 'pane', emoji: 'prop:window-frame', ...WIN, size: sizeFor(26), float: true })
const moon = (day = false): Actor => ({ id: 'moon', emoji: day ? '☀️' : '🌙', x: day ? r1(WIN.x + 3.7) : WIN.x, y: r1(WIN.y - (day ? 4.4 : 1)), size: sizeFor(day ? 6 : 8), float: true, pivot: 'center' })
const SACK: Vec = { x: 24, y: gy(16) }
const sack = (more: Partial<Actor> = {}): Actor => ({ id: 'sack', emoji: 'prop:sack-empty', ...SACK, size: 16, ...more })
const ROOM = (day = false): Actor[] => [win(day), moon(day), ...(day ? [pane()] : []), sack()]

// —— 大怪獸（props-57、props-58）
const MS = 84
const MX = 114
const MY = gy(MS)
const mon = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'mon', emoji: `prop:${pose}`, x: MX, y: MY, size: MS, ...more })
/** 換大怪獸的姿勢 */
const ms = poser('mon')
/** 打噴嚏那張整隻往右偏了 0.09（頭往右下偏 0.17、0.08）：換圖的同一刻往左挪 */
const SNEEZE_DX = r1(-0.09 * MS)
/** 大怪獸圖上 (u, v) 那一點（坐著的 props-57 那幾張，size MS） */
const onMon = (u: number, v: number, x = MX): Vec => ({ x: r1(x + (u - 0.5) * MS), y: r1(MY + (v - 0.5) * MS) })
/** 被大怪獸抱在肚子前面（站著的姿勢圖：身體中心在圖的 v 0.6） */
const HELD = (() => { const p = onMon(0.47, 0.64); return { x: p.x, y: r1(p.y - 0.1 * S) } })()
/** 在大怪獸懷裡睡（sleep 躺著，內容中心在圖的 u 0.53、v 0.69；頭在左邊，不翻面） */
const HELD_SLEEP = (() => { const p = onMon(0.47, 0.66); return { x: r1(p.x - 0.03 * S), y: r1(p.y - 0.19 * S) } })()
/** E：大怪獸抱著睡著的他 */
const E_ACTORS = (day = false): Actor[] => [...ROOM(day), mon('monster-hug'), cat('sleep', HELD_SLEEP.x, { y: HELD_SLEEP.y, flip: false, float: true })]
/** W2：大怪獸站著彎腰好奇看他，他嚇得發抖 */
const W2_ACTORS = (): Actor[] => [...ROOM(), mon('monster-peer'), cat('scared', W2X)]
/** 一直在抖（W2 等著的樣子：每 0.3 秒抖一下） */
const tremble = (b: Bag, t0: number, t1: number) => {
  for (let at = t0; at < t1 - 0.1; at = r2(at + 0.3)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.26 })
}
/** 睡著的大怪獸一吸一吐 */
const breathe = (b: Bag, t0: number, t1: number, id = 'mon', gap = 0.7) => {
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + gap), i++) b.m({ at, actor: id, do: 'squash', amount: i % 2 ? 0.04 : -0.05, dur: r2(gap - 0.05) })
}

const scenes: Scenes = {
  // 小偷晚上來了！——深藍的房間、窗外一彎月亮。他肩上甩著空布袋，從左邊（第一格就在畫面邊上）踮腳溜進來（一步一嗒），停下來左看、右看，
  // 把空布袋丟在地上（啪），摀著嘴偷笑、腦袋裡想著金幣，再踮腳往房間裡走一步
  come: (() => {
    const b = new Bag()
    const IN_X = 40
    tiptoe(b, 0.08, 4, IN_X, 4, 0.3, 2.2)
    // 左看、右看
    b.m(
      { at: 1.35, actor: 'cat', do: 'flip' },
      { at: 1.35, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.2 },
      { at: 1.8, actor: 'cat', do: 'flip' },
      { at: 1.8, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.f({ at: 1.4, kind: 'pop', actor: 'cat', emoji: '❓', scale: 0.7, dur: 0.4 }, { at: 1.85, kind: 'pop', actor: 'cat', emoji: '❓', scale: 0.7, dur: 0.4 })
    // 丟下空布袋
    const DROP = 2.3
    b.m(
      cs(DROP, 'sneak'),
      { at: DROP, actor: 'sack', do: 'enter', from: { x: r1(IN_X - 8), y: r1(SACK.y - 16) }, dur: 0.01 },
      { at: r2(DROP + 0.01), actor: 'sack', do: 'moveTo', to: SACK, arc: 6, dur: 0.3, ease: 'in' },
      { at: r2(DROP + 0.01), actor: 'sack', do: 'spin', times: -1, dur: 0.3, pivot: 'center' },
      { at: r2(DROP + 0.31), actor: 'sack', do: 'squash', amount: 0.2, dur: 0.2 },
    )
    b.f({ at: r2(DROP + 0.31), kind: 'puff', x: SACK.x, y: 77, dur: 0.35 })
    b.s(DROP, 'whoosh').s(r2(DROP + 0.31), 'plop')
    // 摀嘴偷笑，想著金幣
    b.m(
      cs(2.75, 'laugh'),
      { at: 2.75, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.4 },
      { at: 2.95, actor: 'cat', do: 'tilt', amount: 9, dur: 0.25 },
      { at: 3.2, actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 },
      { at: 3.2, actor: 'cat', do: 'tilt', amount: -9, dur: 0.25 },
      { at: 3.5, actor: 'cat', do: 'tilt', amount: 6, dur: 0.25 },
      { at: 3.55, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.35 },
      { at: 3.75, actor: 'cat', do: 'tilt', amount: 0, dur: 0.2 },
    )
    b.f({ at: 2.8, kind: 'bubble', actor: 'cat', emoji: '🪙', scale: 1.3, dur: 1.2 })
    b.s(2.8, 'bubble')
    // 再踮腳往裡面走一步
    b.m(cs(4.0, 'sneak'))
    tiptoe(b, 4.05, IN_X, 46, 1, 0.32, 2.2)
    b.m({ at: 4.5, actor: 'cat', do: 'squash', amount: -0.06, dur: 0.25 })
    b.say(0.75, '小偷晚上來了！')
    return scene({
      duration: 4.85,
      bg: BG,
      actors: [...ROOM().map((a) => (a.id === 'sack' ? { ...a, hidden: true } : a)), cat('sneaksack', 4)],
      ...b.out(),
      camera: [start(IN), ...b.out().camera],
    })
  })(),

  // 裡面好黑，他看不見！——他瞇起眼睛（grope）伸手往前摸，頭上冒問號；砰！撞上一張椅子（椅子這時才淡出來），往後一屁股坐下、頭暈；
  // 爬起來摸摸椅子，把它推開——椅子滑進黑暗裡淡掉；他再往前摸，站好（W1）
  dark: (() => {
    const b = new Bag()
    const CH: Vec = { x: 72, y: gy(26) }
    b.m(cs(0.2, 'grope'))
    b.f({ at: 0.25, kind: 'pop', actor: 'cat', emoji: '❓', scale: 0.8, dur: 0.6 })
    tiptoe(b, 0.3, 46, 53, 2, 0.32, 1.6)
    grope(b, 0.3, 0.95)
    // 砰！撞到椅子
    const BUMP = 1.05
    b.m(fadeIn('chair', 0.9, CH, 0.04))
    b.m(
      { at: BUMP, actor: 'cat', do: 'squash', amount: 0.15, dur: 0.15 },
      { at: BUMP, actor: 'chair', do: 'tilt', amount: 9, dur: 0.35 },
      cs(r2(BUMP + 0.05), 'surprised'),
      { at: r2(BUMP + 0.05), actor: 'cat', do: 'moveTo', to: { x: 44, y: G }, arc: 5, dur: 0.35, ease: 'out' },
      cs(r2(BUMP + 0.4), 'dizzy'),
    )
    b.f(
      { at: BUMP, kind: 'burst', x: 63, y: 52, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
      { at: r2(BUMP + 0.45), kind: 'dizzy', actor: 'cat', scale: 0.8, dur: 0.9 },
    )
    b.c({ at: BUMP, dur: 0.25, do: 'shake', amount: 0.9 })
    b.s(BUMP, 'bonk').s(r2(BUMP + 0.4), 'plop')
    // 坐在地上甩甩頭
    b.m({ at: 1.75, actor: 'cat', do: 'tilt', amount: 12, dur: 0.2 }, { at: 1.95, actor: 'cat', do: 'tilt', amount: -12, dur: 0.2 }, { at: 2.15, actor: 'cat', do: 'tilt', amount: 0, dur: 0.15 })
    b.s(1.75, 'blip')
    // 爬起來，摸到椅子，推開
    b.m(
      cs(2.3, 'grope'),
      { at: 2.3, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    )
    tiptoe(b, 2.55, 44, 52, 1, 0.35, 1.6)
    b.m(
      { at: 3.0, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.15 },
      { at: 3.0, actor: 'chair', do: 'shake', amount: 0.4, dur: 0.2 },
      { at: 3.2, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.15 },
    )
    b.f({ at: 3.05, kind: 'pop', actor: 'cat', emoji: '❓', scale: 0.8, dur: 0.45 })
    const PUSH = 3.55
    b.m(
      cs(PUSH, 'push'),
      { at: PUSH, actor: 'cat', do: 'moveTo', to: { x: BX, y: G }, dur: 0.5, ease: 'out' },
      { at: PUSH, actor: 'chair', do: 'moveTo', to: { x: 96, y: CH.y }, dur: 0.6, ease: 'out' },
      fadeOut('chair', r2(PUSH + 0.3), 0.07),
      cs(4.15, 'grope'),
    )
    b.s(PUSH, 'slide')
    grope(b, 4.2, 4.8, 6)
    b.c(frame(PUSH, 0.8, W1C))
    b.say(0.5, '裡面好黑，他看不見！')
    return scene({
      duration: 4.85,
      bg: BG,
      actors: [...ROOM(), { id: 'chair', emoji: 'prop:chair', ...CH, size: 26, hidden: true }, cat('sneak', 46)],
      ...b.out(),
      camera: [start(IN), ...b.out().camera],
    })
  })(),

  // 是腿！好大的腿！——他往前摸，一根紫色毛毛的大柱子在黑裡淡出來；他拍一拍，想著鑽石（是寶貝！），抱住用力扛（G 表 heave）——
  // 腿被抬起來一點點（腳掌離地）——砰地掉回去壓到他的腳，他抱著腳跳、哭；再抱一次、更用力，腳趾動一動……一踢，把他彈上天轉一圈、
// 一屁股坐在地上頭暈；柱子淡回黑暗裡，他爬起來摸回原位（W1）
  'touch:腿': (() => {
    const b = new Bag()
    const LS = 100
    const LEG: Vec = { x: 97, y: gy(LS) }
    tiptoe(b, 0.08, BX, 62, 1, 0.3, 1.6)
    b.m(fadeIn('leg', 0.25, LEG))
    b.c(frame(0.25, 0.5, NEAR))
    // 拍一拍：是寶貝！
    b.m(
      { at: 0.65, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      { at: 0.85, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      cs(1.05, 'smug'),
      { at: 1.05, actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 },
    )
    b.f({ at: 0.7, kind: 'pop', actor: 'cat', emoji: '❓', scale: 1.1, dur: 0.4 }, { at: 1.1, kind: 'bubble', actor: 'cat', emoji: '💎', scale: 1.3, dur: 0.75 })
    b.s(0.65, 'tap').s(0.85, 'tap').s(1.1, 'clink')
    // 抱住用力扛
    const HEAVE = 1.85
    b.m(cs(HEAVE, 'heave'), { at: HEAVE, actor: 'cat', do: 'moveTo', to: { x: 60, y: G }, dur: 0.15 },
      { at: 1.95, actor: 'cat', do: 'squash', amount: -0.1, dur: 0.2 }, { at: 2.0, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.15 })
    b.s(1.95, 'deflate')
    // 腿被抬起來一點點：腳掌離地，他也跟著離地
    const LIFT = 2.05
    b.m(
      // 腿不是 float，moveTo 會被放回地上：用 hop 抬起來、落下去（落地自己會壓扁一下）
      { at: LIFT, actor: 'leg', do: 'hop', amount: 18, dur: 0.55 },
      { at: LIFT, actor: 'cat', do: 'moveTo', to: { x: 60, y: r1(G - 15) }, dur: 0.2, ease: 'out' },
    )
    b.f({ at: r2(LIFT + 0.1), kind: 'sweat', actor: 'cat', scale: 0.9, dur: 0.4 }, { at: r2(LIFT + 0.2), kind: 'pop', actor: 'cat', emoji: '😆', scale: 0.9, dur: 0.3 })
    // 砰！掉回去壓到他的腳：抱著腳跳、哭
    const DROP = 2.5
    b.m(
      { at: DROP, actor: 'cat', do: 'moveTo', to: { x: 56, y: G }, dur: 0.1, ease: 'in' },
      cs(r2(DROP + 0.1), 'cry'),
      { at: r2(DROP + 0.12), actor: 'cat', do: 'hop', amount: 4, dur: 0.22 },
      { at: r2(DROP + 0.36), actor: 'cat', do: 'hop', amount: 3, dur: 0.2 },
    )
    b.f({ at: r2(DROP + 0.1), kind: 'burst', x: 64, y: 75, emoji: '💥', n: 1, scale: 1.0, dur: 0.3 })
    b.c({ at: r2(DROP + 0.1), dur: 0.2, do: 'shake', amount: 0.7 })
    b.s(r2(DROP + 0.1), 'bonk')
    // 再抱一次，更用力（臉更紅、汗噴出來）
    const AGAIN = 3.0
    b.m(
      cs(AGAIN, 'heave'), { at: AGAIN, actor: 'cat', do: 'moveTo', to: { x: 60, y: G }, dur: 0.12 },
      { at: r2(AGAIN + 0.1), actor: 'cat', do: 'squash', amount: -0.13, dur: 0.3 },
      { at: r2(AGAIN + 0.1), actor: 'cat', do: 'shake', amount: 1.1, dur: 0.35 },
    )
    b.f({ at: r2(AGAIN + 0.1), kind: 'burst', actor: 'cat', emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.s(r2(AGAIN + 0.1), 'deflate')
    // 腳趾動一動……
    b.m(
      { at: 3.3, actor: 'leg', do: 'squash', amount: 0.06, dur: 0.12 },
      { at: 3.42, actor: 'leg', do: 'squash', amount: -0.05, dur: 0.1 },
    )
    b.f({ at: 3.3, kind: 'pop', actor: 'cat', emoji: '❗', scale: 1.0, dur: 0.3 })
    // 踢！
    const KICK = 3.55
    b.m(
      { at: KICK, actor: 'leg', do: 'tilt', amount: 8, dur: 0.3, pivot: 'center' },
      cs(KICK, 'surprised'),
      { at: KICK, actor: 'cat', do: 'moveTo', to: { x: 38, y: G }, arc: 24, dur: 0.6, ease: 'linear' },
      { at: KICK, actor: 'cat', do: 'spin', times: -1, dur: 0.6, pivot: 'center' },
      cs(r2(KICK + 0.6), 'dizzy'),
      { at: r2(KICK + 0.75), actor: 'cat', do: 'tilt', amount: 8, dur: 0.4 },
      { at: r2(KICK + 1.15), actor: 'cat', do: 'tilt', amount: -6, dur: 0.35 },
    )
    b.f(
      { at: KICK, kind: 'burst', x: 74, y: 68, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
      { at: r2(KICK + 0.65), kind: 'dizzy', actor: 'cat', scale: 0.8, dur: 0.9 },
    )
    b.c({ at: KICK, dur: 0.25, do: 'shake', amount: 0.8 })
    b.s(KICK, 'boing').s(r2(KICK + 0.6), 'plop')
    // 柱子淡回黑暗裡；他爬起來摸回原位（W1）
    const BACK = 4.85
    b.m(
      fadeOut('leg', 4.65),
      cs(BACK, 'grope'),
      { at: BACK, actor: 'cat', do: 'tilt', amount: 0, dur: 0.1 },
      { at: BACK, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    )
    tiptoe(b, 5.0, 38, BX, 2, 0.26, 1.6)
    b.c(frame(4.65, 0.6, W1C))
    b.m({ at: 5.65, actor: 'cat', do: 'tilt', amount: 6, dur: 0.28 })
    b.say(1.0, '是腿！好大的腿！')
    return scene({
      duration: 6.15,
      bg: BG,
      actors: [...ROOM(), { id: 'leg', emoji: 'prop:monster-leg', ...LEG, size: LS, hidden: true }, cat('grope')],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),

  // 是臉！好大的臉！——一大團軟軟的紫色毛淡出來（大怪獸睡著的臉，大到只看得到一半）；他摸一摸，想著床（🛏️），拍一拍，整個人跳上去趴著睡——
  // 臉頰被壓凹下去再彈回來；大怪獸的鼻子抽一下、再抽一下（鼻子那邊冒 👃）、吸一大口氣……哈啾！噴嚏把他噴飛，扁成大字形（G 表 splat）貼在牆上，慢慢滑下來坐在地上頭暈；
  // 臉淡回黑暗裡，他爬起來摸回原位（W1）
  'touch:臉': (() => {
    const b = new Bag()
    const FZ = 150
    /** 臉（monster-hug）：毛的左緣（圖的 u 0.16）在 x 74、眼睛（v 0.34）在 y 30 */
    const FACE: Vec = { x: r1(74 + 0.34 * FZ), y: r1(30 + 0.16 * FZ) }
    /** 打噴嚏那張的臉往右下偏了（u 多 0.17、v 多 0.08）：換圖的同一刻往左上挪，臉才在同一個地方 */
    const SNZ: Vec = { x: r1(FACE.x - 0.17 * FZ), y: r1(FACE.y - 0.08 * FZ) }
    const fp = poser('face')
    tiptoe(b, 0.08, BX, 62, 1, 0.3, 1.6)
    b.m(fadeIn('face', 0.25, FACE))
    b.c(frame(0.25, 0.5, NEAR))
    breathe(b, 0.6, 1.9, 'face', 0.8)
    b.f({ at: 0.5, kind: 'zzz', x: r1(FACE.x - 4), y: 14, dur: 1.4 })
    // 摸一摸：好軟，是枕頭！
    b.m(
      { at: 0.65, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      { at: 0.85, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
    )
    b.f({ at: 0.7, kind: 'pop', actor: 'cat', emoji: '❓', scale: 1.1, dur: 0.4 }, { at: 1.05, kind: 'bubble', actor: 'cat', emoji: '🛏️', scale: 1.8, dur: 0.75 })
    b.s(0.65, 'tap').s(1.1, 'blip')
    // 好軟，是枕頭！拍一拍
    b.m(cs(1.8, 'smug'), { at: 1.8, actor: 'cat', do: 'moveTo', to: { x: 64, y: G }, dur: 0.15 })
    for (const at of [1.95, 2.1]) b.m({ at, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.12 }, { at, actor: 'face', do: 'squash', amount: 0.03, dur: 0.12 })
    b.s(1.95, 'tap').s(2.1, 'tap')
    // 整個人跳上去趴著睡：臉頰被壓凹下去、再彈回來
    const LIE: Vec = { x: 86, y: r1(48 - 0.19 * S) }
    b.m(cs(2.25, 'happy'), { at: 2.25, actor: 'cat', do: 'moveTo', to: LIE, arc: 8, dur: 0.28 }, cs(2.53, 'sleep'))
    b.m(
      { at: 2.53, actor: 'face', do: 'squash', amount: 0.1, dur: 0.18 },
      { at: 2.53, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.18 },
      { at: 2.72, actor: 'face', do: 'squash', amount: -0.06, dur: 0.18 },
      { at: 2.72, actor: 'cat', do: 'hop', amount: 3, dur: 0.22 },
    )
    b.f({ at: 2.6, kind: 'zzz', actor: 'cat', dur: 0.7 })
    b.s(2.53, 'plop').s(2.72, 'boing')
    // 鼻子抽一下、再一下、吸一大口氣……（鼻子那邊冒 👃，一次比一次大）
    const NOSE: Vec = { x: r1(FACE.x - 0.05 * FZ - 6), y: r1(FACE.y - 0.08 * FZ + 6) }
    b.m(
      { at: 2.95, actor: 'face', do: 'squash', amount: 0.05, dur: 0.12 },
      { at: 3.15, actor: 'face', do: 'squash', amount: 0.06, dur: 0.12 },
      cs(3.2, 'surprised'),
      { at: 3.35, actor: 'face', do: 'squash', amount: -0.09, dur: 0.3 },
    )
    b.f({ at: 2.95, kind: 'pop', ...NOSE, emoji: '👃', scale: 1.6, dur: 0.18 }, { at: 3.15, kind: 'pop', ...NOSE, emoji: '👃', scale: 2.1, dur: 0.4 })
    b.s(2.95, 'bubble').s(3.15, 'bubble')
    // 哈啾！
    const ACHOO = 3.6
    b.m(
      fp(ACHOO, 'monster-sneeze'),
      { at: ACHOO, actor: 'face', do: 'moveTo', to: SNZ, dur: 0.01 },
      { at: ACHOO, actor: 'face', do: 'squash', amount: 0.1, dur: 0.25 },
      { at: r2(ACHOO + 0.02), actor: 'cat', do: 'moveTo', to: { x: 36, y: 40 }, dur: 0.25, ease: 'out' },
      { at: r2(ACHOO + 0.02), actor: 'cat', do: 'spin', times: -1, dur: 0.25, pivot: 'center' },
      cs(r2(ACHOO + 0.27), 'splat'),
      { at: r2(ACHOO + 0.27), actor: 'cat', do: 'squash', amount: 0.2, dur: 0.2 },
    )
    b.f(
      { at: ACHOO, kind: 'blow', actor: 'face', dx: -40, dy: 0, to: { x: 30, y: 44 }, dur: 0.4 },
      { at: r2(ACHOO + 0.27), kind: 'burst', x: 36, y: 34, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
    )
    b.c({ at: ACHOO, dur: 0.35, do: 'shake', amount: 1.3 })
    b.s(ACHOO, 'achoo').s(r2(ACHOO + 0.27), 'bonk')
    // 貼在牆上……慢慢滑下來
    b.m(
      fp(4.1, 'monster-hug'),
      { at: 4.1, actor: 'face', do: 'moveTo', to: FACE, dur: 0.01 },
      { at: 4.2, actor: 'cat', do: 'moveTo', to: { x: 36, y: G }, dur: 0.6, ease: 'in' },
      cs(4.8, 'dizzy'),
    )
    b.f({ at: 4.85, kind: 'dizzy', actor: 'cat', scale: 0.8, dur: 0.6 })
    b.s(4.2, 'slide').s(4.8, 'plop')
    // 臉淡回黑暗裡；他爬起來摸回原位（W1）
    b.m(
      fadeOut('face', 4.85),
      cs(5.3, 'grope'),
      { at: 5.3, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    )
    tiptoe(b, 5.45, 36, BX, 2, 0.26, 1.6)
    b.c(frame(4.85, 0.6, W1C))
    b.m({ at: 6.1, actor: 'cat', do: 'tilt', amount: 6, dur: 0.28 })
    b.say(1.0, '是臉！好大的臉！')
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [...ROOM(), { id: 'face', emoji: 'prop:monster-hug', ...FACE, size: FZ, hidden: true, float: true }, cat('grope')],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),

  // 是口！好大的口！——一個黑黑的大山洞淡出來：大怪獸張著大嘴在打呼（嘴巴底就在地上，比他還高）；他想著鑽石，踮腳走進去——
  // 嘴巴一閉（吞！），臉頰鼓一鼓、嚼一嚼；舌頭一伸（monster-lick）把他吐出來，他全身滴口水（G 表 slimed）一屁股滑出去；
  // 抖一抖甩掉口水，嘴巴淡回黑暗裡，他摸回原位（W1）
  'touch:口': (() => {
    const b = new Bag()
    const MZ = 140
    /** 嘴巴（monster-snore 的嘴在圖的 u 0.31～0.62、v 0.47～0.67）：下嘴唇在地上 y 76.5，嘴巴左邊在 x 88 */
    const MO: Vec = { x: r1(88 + 0.19 * MZ), y: r1(76.5 - 0.17 * MZ) }
    /** 下嘴唇以下（畫在他前面一層：走進嘴巴裡腳被嘴唇擋住） */
    const LIP = 0.665
    const INSIDE: Vec = { x: r1(MO.x - 0.03 * MZ), y: G }
    const mp = poser('mouth')
    tiptoe(b, 0.08, BX, 62, 1, 0.3, 1.6)
    b.m(fadeIn('mouth', 0.25, MO), fadeIn('lip', 0.25, MO))
    b.c(frame(0.25, 0.5, NEAR))
    // 打呼：嘴巴一張一縮
    for (let at = 0.6, i = 0; at < 2.3; at = r2(at + 0.55), i++) b.m({ at, actor: 'mouth', do: 'squash', amount: i % 2 ? 0.035 : -0.035, dur: 0.5 }, { at, actor: 'lip', do: 'squash', amount: i % 2 ? 0.035 : -0.035, dur: 0.5 })
    b.f({ at: 0.55, kind: 'zzz', x: r1(MO.x + 4), y: 14, dur: 1.6 })
    b.s(0.6, 'bubble').s(1.7, 'bubble')
    // 摸一摸：是山洞！裡面有寶貝！
    b.m(
      { at: 0.65, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      cs(1.1, 'laugh'),
      { at: 1.1, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.f({ at: 0.7, kind: 'pop', actor: 'cat', emoji: '❓', scale: 1.1, dur: 0.4 }, { at: 1.15, kind: 'bubble', actor: 'cat', emoji: '💎', scale: 1.3, dur: 0.7 })
    b.s(1.15, 'clink')
    // 踮腳走進嘴巴裡
    b.m(cs(1.9, 'sneak'))
    tiptoe(b, 1.95, 62, INSIDE.x, 3, 0.22, 2)
    // 吞！嘴巴一閉，他不見了
    const GULP = 2.75
    b.m(
      mp(GULP, 'monster-hug'),
      { at: GULP, actor: 'mouth', do: 'squash', amount: 0.08, dur: 0.2 },
      { at: GULP, actor: 'lip', do: 'vanish', dur: 0.01 },
      { at: GULP, actor: 'cat', do: 'vanish', dur: 0.01 },
      // 臉頰鼓一鼓、嚼一嚼（左歪右歪，看得出在嚼）
      { at: 3.0, actor: 'mouth', do: 'squash', amount: -0.09, dur: 0.22 },
      { at: 3.0, actor: 'mouth', do: 'tilt', amount: -5, dur: 0.24 },
      { at: 3.25, actor: 'mouth', do: 'squash', amount: 0.07, dur: 0.2 },
      { at: 3.25, actor: 'mouth', do: 'tilt', amount: 5, dur: 0.22 },
      { at: 3.45, actor: 'mouth', do: 'squash', amount: -0.09, dur: 0.22 },
      { at: 3.45, actor: 'mouth', do: 'tilt', amount: -4, dur: 0.24 },
    )
    b.f({ at: 3.05, kind: 'pop', actor: 'mouth', emoji: '❓', scale: 1.0, dur: 0.6 })
    b.s(GULP, 'gulp').s(3.25, 'tap').s(3.45, 'tap')
    // 呸！舌頭一伸，把他吐出來：全身口水
    const SPIT = 3.75
    const LAND: Vec = { x: 40, y: G }
    b.m(
      mp(SPIT, 'monster-lick'),
      { at: SPIT, actor: 'cat', do: 'enter', from: { x: r1(MO.x - 0.2 * MZ), y: 62 }, dur: 0.01 },
      cs(SPIT, 'slimed'),
      { at: r2(SPIT + 0.01), actor: 'cat', do: 'moveTo', to: LAND, arc: 14, dur: 0.45, ease: 'out' },
      { at: r2(SPIT + 0.46), actor: 'cat', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: r2(SPIT + 0.5), actor: 'puddle', do: 'pop', dur: 0.15 },
      // 抖一抖甩掉口水
      { at: 4.55, actor: 'cat', do: 'shake', amount: 1.0, dur: 0.4 },
      mp(4.5, 'monster-snore'),
    )
    b.f(
      { at: r2(SPIT + 0.05), kind: 'burst', x: r1(MO.x - 0.2 * MZ), y: 60, emoji: '💦', n: 5, scale: 0.7, dur: 0.45 },
      { at: 4.6, kind: 'burst', actor: 'cat', dy: 10, emoji: '💧', n: 6, scale: 0.6, dur: 0.45 },
    )
    b.c({ at: SPIT, dur: 0.25, do: 'shake', amount: 0.8 })
    b.s(SPIT, 'splash').s(r2(SPIT + 0.46), 'slide')
    // 嘴巴淡回黑暗裡，他摸回原位（W1）
    b.m(
      fadeOut('mouth', 4.85),
      { at: 4.95, actor: 'puddle', do: 'vanish', dur: 0.2 },
      cs(5.05, 'grope'),
    )
    tiptoe(b, 5.1, 40, BX, 2, 0.26, 1.6)
    b.c(frame(4.85, 0.6, W1C))
    b.m({ at: 5.75, actor: 'cat', do: 'tilt', amount: 6, dur: 0.28 })
    b.say(1.0, '是口！好大的口！')
    return scene({
      duration: 6.25,
      bg: BG,
      actors: [
        ...ROOM(),
        { id: 'mouth', emoji: 'prop:monster-snore', ...MO, size: MZ, hidden: true },
        { id: 'puddle', emoji: 'prop:puddle', x: 40, y: gy(20), size: 20, hidden: true },
        cat('grope'),
        { id: 'lip', emoji: 'prop:monster-snore', ...MO, size: MZ, hidden: true, half: 'bottom', cut: LIP },
      ],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),
  // 是大怪獸！大怪獸起來了！——他再往前摸，一大片紫色的毛淡出來；他拍一拍、抬頭看——鏡頭往後拉，整隻大怪獸坐在那裡張嘴打呼；
  // 牠伸個懶腰打哈欠、睜開眼睛嚇一跳，轟地站起來舉手大叫；他嚇得跳起來往後退，抖個不停；大怪獸彎下腰好奇地看他（W2）
  wake: (() => {
    const b = new Bag()
    tiptoe(b, 0.08, BX, 64, 1, 0.3, 1.6)
    b.m(fadeIn('mon', 0.2, { x: MX, y: MY }))
    b.m(
      { at: 0.55, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      { at: 0.75, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.14 },
      cs(0.95, 'surprised'),
      { at: 0.95, actor: 'cat', do: 'hop', amount: 1.5, dur: 0.2 },
    )
    b.f({ at: 0.6, kind: 'pop', actor: 'cat', emoji: '❓', scale: 1.0, dur: 0.4 }, { at: 0.45, kind: 'zzz', actor: 'mon', dur: 1.4 })
    b.s(0.55, 'tap').s(0.75, 'tap').s(1.0, 'bubble')
    breathe(b, 0.35, 1.8)
    b.c(frame(0.9, 0.9, W2C))
    // 伸懶腰、打哈欠
    b.m(
      ms(1.85, 'monster-yawn'),
      { at: 1.85, actor: 'mon', do: 'squash', amount: -0.08, dur: 0.45 },
      cs(1.9, 'scared'),
      { at: 1.9, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.s(1.85, 'blip')
    // 睜開眼睛
    b.m(
      ms(2.5, 'monster-wake'),
      { at: 2.5, actor: 'mon', do: 'hop', amount: 2, dur: 0.2 },
      cs(2.55, 'cry'),
      { at: 2.55, actor: 'cat', do: 'moveTo', to: { x: 61, y: G }, dur: 0.2 },
    )
    b.f({ at: 2.5, kind: 'pop', actor: 'mon', emoji: '❗', scale: 1.4, dur: 0.45 })
    b.s(2.5, 'blip')
    // 轟！站起來大叫
    const UP = 3.1
    b.m(
      ms(UP, 'monster-stand'),
      { at: UP, actor: 'mon', do: 'squash', amount: -0.12, dur: 0.3 },
      cs(r2(UP + 0.05), 'scared'),
      { at: r2(UP + 0.05), actor: 'cat', do: 'hop', amount: 8, dur: 0.35 },
      // 吼——（舉著手抖）
      { at: r2(UP + 0.4), actor: 'mon', do: 'shake', amount: 0.8, dur: 0.4 },
      { at: r2(UP + 0.4), actor: 'mon', do: 'squash', amount: 0.05, dur: 0.3 },
      { at: r2(UP + 0.05), actor: 'cat', do: 'moveTo', to: { x: W2X, y: G }, dur: 0.35 },
    )
    b.f({ at: UP, kind: 'puff', x: MX, y: 77, dur: 0.45 }, { at: r2(UP + 0.05), kind: 'line', actor: 'cat', dur: 0.4 })
    b.c({ at: UP, dur: 0.45, do: 'shake', amount: 1.3 })
    b.s(UP, 'rumble')
    // 彎下腰，好奇地看他（W2）
    b.m(ms(3.9, 'monster-peer'), { at: 3.9, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.25 })
    b.f({ at: 3.95, kind: 'pop', actor: 'mon', emoji: '✨', scale: 0.9, dur: 0.4 })
    tremble(b, 3.55, 4.75)
    b.say(1.0, '是大怪獸！大怪獸起來了！')
    return scene({
      duration: 4.75,
      bg: BG,
      actors: [...ROOM(), mon('monster-snore', { hidden: true }), cat('grope')],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),

  // 好喝！再來，再來！——大怪獸吐著舌頭好渴；他咻地跑出去提一桶水回來，大怪獸舉起來一口喝光：好喝！再來！
  // 他跑得一趟比一趟快、喘得一趟比一趟厲害；大怪獸喝到肚子像一顆大水球，打一個大嗝把他吹倒，再迷迷糊糊伸手把累癱的他撈過去抱著睡（E）
  'want:喝': (() => {
    const b = new Bag()
    b.m(ms(0.2, 'monster-thirsty'), { at: 0.2, actor: 'mon', do: 'shake', amount: 0.5, dur: 0.35 }, cs(0.25, 'surprised'))
    b.f({ at: 0.25, kind: 'sweat', actor: 'mon', scale: 1.1, dur: 0.5 })
    b.s(0.2, 'deflate')
    /** 跑出去提一桶水回來：out 秒出去、back 秒回來 */
    const fetch = (t0: number, out: number, back: number, pose: string) => {
      b.m(
        { at: t0, actor: 'cat', do: 'flip' }, cs(t0, 'walk'),
        { at: t0, actor: 'cat', do: 'moveTo', to: { x: -16, y: G }, dur: out, ease: 'in' },
        { at: r2(t0 + out), actor: 'cat', do: 'flip' }, cs(r2(t0 + out), 'bucket'),
        { at: r2(t0 + out), actor: 'cat', do: 'moveTo', to: { x: 78, y: G }, dur: back, ease: 'out' },
        cs(r2(t0 + out + back), pose),
      )
      b.f({ at: t0, kind: 'puff', actor: 'cat', dur: 0.3 })
      b.s(t0, 'whoosh').s(r2(t0 + out), 'whoosh')
      return r2(t0 + out + back)
    }
    /** 舉起來一口喝光 */
    const drink = (at: number) => {
      b.m(ms(at, 'monster-drink'), { at, actor: 'mon', do: 'squash', amount: -0.06, dur: 0.25 }, { at: r2(at + 0.3), actor: 'mon', do: 'squash', amount: 0.05, dur: 0.2 })
      b.f({ at, kind: 'burst', x: r1(MX - 0.2 * MS), y: 25, emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
      b.s(r2(at + 0.05), 'gulp').s(r2(at + 0.35), 'gulp')
    }
    drink(fetch(0.55, 0.35, 0.4, 'happy'))
    b.m({ at: 1.4, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 }, { at: 1.85, actor: 'cat', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 1.85, kind: 'pop', actor: 'cat', emoji: '❗', scale: 0.9, dur: 0.35 })
    // 再來！
    b.m(ms(2.1, 'monster-thirsty'), { at: 2.1, actor: 'mon', do: 'hop', amount: 2, dur: 0.2 }, cs(2.15, 'surprised'))
    drink(fetch(2.35, 0.25, 0.28, 'tired'))
    b.f({ at: 2.95, kind: 'sweat', actor: 'cat', dur: 0.5 })
    b.m(ms(3.5, 'monster-thirsty'), { at: 3.5, actor: 'mon', do: 'hop', amount: 2, dur: 0.2 }, cs(3.55, 'surprised'))
    drink(fetch(3.65, 0.2, 0.2, 'tired'))
    b.m({ at: 4.1, actor: 'cat', do: 'squash', amount: 0.1, dur: 0.2 }, { at: 4.35, actor: 'cat', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: 4.1, kind: 'sweat', actor: 'cat', scale: 1.1, dur: 0.6 })
    // 肚子像一顆大水球
    b.m(ms(4.6, 'monster-full'), { at: 4.6, actor: 'mon', do: 'squash', amount: 0.12, dur: 0.3 })
    b.s(4.6, 'boing')
    // 嗝！把他吹倒
    const HIC = 5.15
    b.m(
      ms(HIC, 'monster-burp'),
      { at: HIC, actor: 'mon', do: 'squash', amount: -0.08, dur: 0.25 },
      cs(r2(HIC + 0.05), 'dizzy'),
      { at: r2(HIC + 0.05), actor: 'cat', do: 'moveTo', to: { x: 68, y: G }, dur: 0.25, ease: 'out' },
      { at: r2(HIC + 0.05), actor: 'cat', do: 'tilt', amount: -10, dur: 0.3 },
    )
    b.f({ at: HIC, kind: 'blow', actor: 'mon', dx: -30, dy: -10, to: { x: 60, y: 50 }, dur: 0.4 })
    b.c({ at: HIC, dur: 0.3, do: 'shake', amount: 0.9 })
    b.s(HIC, 'hic')
    // 迷迷糊糊伸手撈過去抱著睡（E）
    const GRAB = 5.75
    b.m(
      ms(GRAB, 'monster-grab'),
      { at: r2(GRAB + 0.2), actor: 'cat', do: 'flip' }, cs(r2(GRAB + 0.2), 'sleep'),
      { at: r2(GRAB + 0.2), actor: 'cat', do: 'moveTo', to: HELD_SLEEP, arc: 8, dur: 0.35 },
      ms(r2(GRAB + 0.55), 'monster-hug'),
      { at: r2(GRAB + 0.55), actor: 'mon', do: 'squash', amount: 0.06, dur: 0.2 },
    )
    b.f({ at: r2(GRAB + 0.7), kind: 'zzz', actor: 'mon', dur: 0.8 })
    b.s(r2(GRAB + 0.55), 'boing')
    breathe(b, 6.55, 7.1)
    b.say(1.4, '好喝！再來，再來！')
    return scene({ duration: 7.1, bg: BG, actors: W2_ACTORS(), ...b.out(), camera: [start(W2C), ...b.out().camera] })
  })(),

  // 是好夢！他在夢裡抱小偷！——大怪獸打一個大哈欠，閉上眼睛睡著了，頭上冒出一個大大的夢泡泡：夢裡抱著一隻小熊娃娃。
  // 牠閉著眼睛身子一歪，把旁邊的他撈過去抱住——泡泡裡的小熊「啵」一聲變成小偷（冒愛心）：牠夢到在抱小偷。
  // 他偷偷溜下來踮腳逃，被閉著眼睛撈回去；再逃快一點，又被撈回去；他只好放棄，也睡了（E）。大怪獸從頭到尾閉著眼睛（yawn、hug，不用睜眼的 grab）
  'want:夢': (() => {
    const b = new Bag()
    /** 夢的泡泡是角色（💭 翻面，小圓點朝右下指著大怪獸的頭），裡面的小熊、小偷也是角色：效果的泡泡裡東西太小、換不了 */
    const DC: Vec = { x: 74, y: 21 }
    const DREAM: Actor[] = [
      { id: 'dream', emoji: '💭', x: DC.x, y: r1(DC.y + 0.07 * 40), size: 40, flip: true, float: true, hidden: true },
      { id: 'teddy', emoji: '🧸', ...DC, size: sizeFor(14), float: true, hidden: true },
      { id: 'dcat', emoji: B('scared'), x: DC.x, y: r1(DC.y - 0.1 * sizeFor(26)), size: sizeFor(26), flip: true, float: true, hidden: true },
    ]
    b.m(ms(0.15, 'monster-yawn'), { at: 0.15, actor: 'mon', do: 'squash', amount: -0.08, dur: 0.35 }, cs(0.2, 'surprised'))
    b.s(0.15, 'blip')
    // 閉上眼睛睡著，夢到抱小熊
    b.m(ms(0.55, 'monster-hug'), { at: 0.55, actor: 'mon', do: 'squash', amount: 0.06, dur: 0.2 })
    b.m({ at: 0.6, actor: 'dream', do: 'pop', dur: 0.2 }, { at: 0.7, actor: 'teddy', do: 'pop', dur: 0.2 })
    b.f({ at: 0.65, kind: 'zzz', actor: 'mon', dx: 10, dur: 1.0 })
    b.s(0.6, 'bubble')
    // 泡泡一直輕輕地鼓一鼓
    for (let at = 1.0, i = 0; at < 5.6; at = r2(at + 0.5), i++) b.m({ at, actor: 'dream', do: 'squash', amount: i % 2 ? 0.04 : -0.04, dur: 0.45 })
    b.m({ at: 0.85, actor: 'mon', do: 'tilt', amount: 4, dur: 0.3 }, { at: 0.85, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    /** 閉著眼睛撈回去：身子往左一歪，他飛過去，抱住 */
    const scoop = (at: number, pose: string, dur = 0.28) => {
      b.m(
        { at, actor: 'mon', do: 'tilt', amount: -10, dur: 0.15 },
        cs(r2(at + 0.05), 'surprised'),
        { at: r2(at + 0.05), actor: 'cat', do: 'moveTo', to: HELD, arc: 8, dur },
        { at: r2(at + 0.05 + dur), actor: 'mon', do: 'tilt', amount: 0, dur: 0.15 },
        { at: r2(at + 0.05 + dur), actor: 'mon', do: 'squash', amount: 0.07, dur: 0.2 },
        cs(r2(at + 0.05 + dur), pose),
        { at: r2(at + 0.05 + dur), actor: 'cat', do: 'squash', amount: 0.15, dur: 0.2 },
      )
      b.f({ at: r2(at + 0.1 + dur), kind: 'burst', ...DC, emoji: '💕', n: 3, scale: 0.7, dur: 0.5 })
      b.m({ at: r2(at + 0.1 + dur), actor: 'dcat', do: 'squash', amount: 0.12, dur: 0.2 })
      b.s(r2(at + 0.05 + dur), 'boing')
      return r2(at + 0.05 + dur)
    }
    b.m({ at: 1.2, actor: 'cat', do: 'flip' })
    scoop(1.2, 'scared')
    // 泡泡裡的小熊「啵」變成小偷
    b.m({ at: 1.72, actor: 'teddy', do: 'vanish', dur: 0.05 }, { at: 1.75, actor: 'dcat', do: 'pop', dur: 0.2 })
    b.f({ at: 1.8, kind: 'burst', ...DC, emoji: '💕', n: 4, scale: 0.7, dur: 0.5 })
    b.s(1.72, 'blip')
    // 他也睡著了，夢的泡泡收起來（接下一頁）
    b.m({ at: 5.7, actor: 'dcat', do: 'vanish', dur: 0.2 }, { at: 5.75, actor: 'dream', do: 'vanish', dur: 0.2 })
    // 抱著搖啊搖
    for (const [i, at] of [1.95, 2.25].entries()) {
      const amount = i % 2 ? -5 : 5
      b.m({ at, actor: 'mon', do: 'tilt', amount, dur: 0.28 }, { at, actor: 'cat', do: 'tilt', amount, dur: 0.28 })
    }
    // 偷偷溜下來踮腳逃
    b.m(cs(2.55, 'sneak'), { at: 2.55, actor: 'cat', do: 'tilt', amount: 0, dur: 0.1 }, { at: 2.55, actor: 'mon', do: 'tilt', amount: 0, dur: 0.1 },
      { at: 2.55, actor: 'cat', do: 'moveTo', to: { x: 84, y: G }, dur: 0.25, ease: 'in' })
    tiptoe(b, 2.8, 84, 70, 2, 0.22, 1.8)
    let t = scoop(3.25, 'cry')
    b.f({ at: r2(t + 0.1), kind: 'sweat', actor: 'cat', dur: 0.5 })
    // 再逃快一點
    b.m(cs(4.0, 'sneak'), { at: 4.0, actor: 'cat', do: 'moveTo', to: { x: 84, y: G }, dur: 0.18, ease: 'in' }, cs(4.18, 'walk'), { at: 4.18, actor: 'cat', do: 'moveTo', to: { x: 62, y: G }, dur: 0.3 })
    b.s(4.18, 'whoosh')
    t = scoop(4.5, 'tired', 0.24)
    // 他只好也睡了（E）
    b.m({ at: r2(t + 0.25), actor: 'cat', do: 'tilt', amount: -8, dur: 0.3 }, cs(5.35, 'sleep'), { at: 5.35, actor: 'cat', do: 'tilt', amount: 0, dur: 0.1 },
      { at: 5.35, actor: 'cat', do: 'moveTo', to: HELD_SLEEP, dur: 0.15 })
    b.f({ at: 5.4, kind: 'zzz', actor: 'mon', dur: 0.8 })
    breathe(b, 5.5, 6.15)
    b.say(1.55, '是好夢！他在夢裡抱小偷！')
    return scene({ duration: 6.15, bg: BG, actors: [...W2_ACTORS(), ...DREAM], ...b.out(), camera: [start(W2C), ...b.out().camera] })
  })(),

  // 小偷太小了！腳好冷！——大怪獸冷得發抖，一把抓起他當被子蓋在身上——他蓋在胸口，底下兩隻大腳丫露在外面，腳邊一直冒大顆 ❄️、腳丫抖個不停（這時唸「腳好冷」）；
  // 牠把他整個拉下去蓋住腳——這下頭頂角上冒 ❄️、打一個大噴嚏；再拉上去、拉下來，像拉一條太短的被子，越拉越快，最後乾脆把他整個抱在懷裡，不冷了，睡著（E）
  'want:冷': (() => {
    const b = new Bag()
    b.m(ms(0.2, 'monster-cold'), { at: 0.2, actor: 'mon', do: 'shake', amount: 0.8, dur: 0.4 }, cs(0.25, 'surprised'))
    b.f({ at: 0.25, kind: 'burst', actor: 'mon', emoji: '❄️', n: 4, scale: 0.7, dur: 0.45 })
    b.s(0.2, 'clink')
    /** 蓋上面（胸口）、蓋下面（整個趴在兩隻腳丫上）：上下差將近 30 */
    const UP: Vec = { x: HELD.x, y: r1(HELD.y - 11) }
    const DOWN: Vec = { x: HELD.x, y: 66 }
    const FEET: Vec = { x: MX, y: 74 }
    const HEAD: Vec = { x: r1(MX + 6), y: 16 }
    /** 沒蓋到的地方冷：腳邊（或頭上）冒大顆雪花、大怪獸抖 */
    const cold = (at: number, p: Vec) => {
      b.f({ at, kind: 'burst', ...p, emoji: '❄️', n: 4, scale: 2.2, dur: 0.45 })
      // 冷的那一頭再釘一顆大雪花（腳那邊兩隻腳丫各一顆）：pop 畫在錨點右上 (6, −6)
      const spots = p === FEET ? [{ x: r1(MX - 20), y: 76 }, { x: r1(MX + 8), y: 76 }] : [{ x: r1(p.x - 6), y: r1(p.y + 6) }]
      for (const q of spots) b.f({ at, kind: 'pop', ...q, emoji: '❄️', scale: 1.5, dur: 0.4 })
      b.m({ at, actor: 'mon', do: 'shake', amount: 0.9, dur: 0.3 })
      b.s(at, 'clink')
    }
    // 一把抓起他，蓋在胸口
    b.m(
      ms(0.6, 'monster-grab'),
      { at: 0.75, actor: 'cat', do: 'flip' }, cs(0.75, 'splat'),
      { at: 0.75, actor: 'cat', do: 'moveTo', to: UP, arc: 8, dur: 0.28 },
      ms(1.03, 'monster-cold'),
      { at: 1.03, actor: 'cat', do: 'squash', amount: 0.15, dur: 0.2 },
    )
    b.s(1.03, 'plop')
    // 蓋不到腳：腳邊一直冒雪花、發抖（唸「腳好冷」）
    for (const at of [1.25, 1.65, 2.05]) cold(at, FEET)
    b.f({ at: 1.3, kind: 'pop', x: r1(MX - 22), y: 66, emoji: '🥶', scale: 1.8, dur: 0.9 })
    /** 拉被子：一把拉到 to，到了另一邊冷 */
    const pull = (at: number, dur: number, to: Vec, p: Vec) => {
      b.m({ at, actor: 'cat', do: 'moveTo', to, dur, ease: 'inOut' }, { at, actor: 'mon', do: 'squash', amount: to === DOWN ? 0.05 : -0.05, dur })
      b.s(at, 'whoosh')
      cold(r2(at + dur + 0.05), p)
    }
    pull(2.35, 0.3, DOWN, HEAD)
    // 頭冷到打一個大噴嚏
    const ACHOO = 2.95
    b.m(
      ms(ACHOO, 'monster-sneeze'),
      { at: ACHOO, actor: 'mon', do: 'moveTo', to: { x: r1(MX + SNEEZE_DX), y: MY }, dur: 0.01 },
      { at: ACHOO, actor: 'mon', do: 'squash', amount: 0.1, dur: 0.25 },
      { at: ACHOO, actor: 'cat', do: 'shake', amount: 1, dur: 0.3 },
      ms(3.35, 'monster-cold'),
      { at: 3.35, actor: 'mon', do: 'moveTo', to: { x: MX, y: MY }, dur: 0.01 },
    )
    b.c({ at: ACHOO, dur: 0.3, do: 'shake', amount: 0.9 })
    b.s(ACHOO, 'achoo')
    // 越拉越快
    pull(3.45, 0.22, UP, FEET)
    pull(3.95, 0.18, DOWN, HEAD)
    pull(4.35, 0.15, UP, FEET)
    // 乾脆整個抱在懷裡，睡著（E）
    const HUG = 4.75
    b.m(
      ms(HUG, 'monster-hug'),
      { at: HUG, actor: 'mon', do: 'squash', amount: 0.07, dur: 0.2 },
      cs(HUG, 'sleep'),
      { at: HUG, actor: 'cat', do: 'moveTo', to: HELD_SLEEP, dur: 0.2 },
    )
    b.f({ at: r2(HUG + 0.1), kind: 'burst', actor: 'mon', dy: 10, emoji: '💕', n: 3, scale: 0.6, dur: 0.5 }, { at: r2(HUG + 0.45), kind: 'zzz', actor: 'mon', dur: 0.8 })
    b.s(HUG, 'boing')
    breathe(b, 5.05, 5.7)
    b.say(1.3, '小偷太小了！腳好冷！')
    return scene({ duration: 5.7, bg: BG, actors: W2_ACTORS(), ...b.out(), camera: [start(W2C), ...b.out().camera] })
  })(),

  // 早上了，小偷什麼都沒偷到！——天亮了，他醒來嚇一跳、跳下去，跑去看他的布袋：倒過來抖一抖——空的，什麼都沒有，大哭；
  // 大怪獸醒來，開心地蹦蹦跳過來，一把把他塞進他自己的布袋（insack），抱在懷裡搖——被偷走的是他
  end: (() => {
    const b = new Bag()
    b.m(cs(0.2, 'surprised'), { at: 0.2, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 0.2, kind: 'pop', actor: 'cat', emoji: '❗', scale: 1.0, dur: 0.4 })
    b.s(0.2, 'blip')
    // 跳下去，跑去看布袋
    b.m(
      { at: 0.55, actor: 'cat', do: 'moveTo', to: { x: 82, y: G }, arc: 10, dur: 0.35 },
      cs(0.9, 'walk'),
      { at: 0.9, actor: 'cat', do: 'moveTo', to: { x: 36, y: G }, dur: 0.5 },
      cs(1.45, 'reach'),
    )
    b.s(0.9, 'plop').s(0.95, 'whoosh')
    b.c(frame(0.6, 0.9, DAYC))
    // 倒過來抖一抖：空的
    b.m(
      { at: 1.6, actor: 'sack', do: 'moveTo', to: { x: 30, y: r1(SACK.y - 8) }, dur: 0.2 },
      { at: 1.6, actor: 'sack', do: 'tilt', amount: 160, dur: 0.25, pivot: 'center' },
      { at: 1.9, actor: 'sack', do: 'shake', amount: 1, dur: 0.4 },
      { at: 2.35, actor: 'sack', do: 'tilt', amount: 0, dur: 0.2, pivot: 'center' },
      { at: 2.35, actor: 'sack', do: 'moveTo', to: SACK, dur: 0.2 },
      cs(2.55, 'cry'),
      { at: 2.6, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.4 },
    )
    b.f({ at: 2.0, kind: 'pop', actor: 'sack', emoji: '❓', scale: 1.0, dur: 0.45 }, { at: 2.6, kind: 'burst', actor: 'cat', emoji: '💧', n: 3, scale: 0.5, dur: 0.5 })
    b.s(1.9, 'deflate')
    // 大怪獸醒來，蹦蹦跳過來
    b.m(
      ms(1.0, 'monster-wake'),
      ms(1.95, 'monster-stand'),
      { at: 2.3, actor: 'mon', do: 'moveTo', to: { x: 88, y: MY }, dur: 0.38 },
      { at: 2.3, actor: 'mon', do: 'hop', amount: 4, dur: 0.38 },
      { at: 2.75, actor: 'mon', do: 'moveTo', to: { x: 66, y: MY }, dur: 0.38 },
      { at: 2.75, actor: 'mon', do: 'hop', amount: 4, dur: 0.38 },
      ms(3.2, 'monster-peer'),
      cs(3.2, 'surprised'),
    )
    b.f({ at: 3.2, kind: 'pop', actor: 'cat', emoji: '❗', scale: 1.0, dur: 0.4 })
    b.s(2.68, 'rumble').s(3.13, 'rumble')
    // 塞進他自己的布袋，抱著搖
    const BAG = 3.6
    const IN: Vec = { x: r1(66 - 0.03 * MS), y: r1(MY + 0.14 * MS - 0.15 * S) }
    b.m(
      cs(BAG, 'insack'),
      { at: BAG, actor: 'sack', do: 'vanish', dur: 0.01 },
      ms(r2(BAG + 0.2), 'monster-hug'),
      { at: r2(BAG + 0.2), actor: 'cat', do: 'moveTo', to: IN, arc: 8, dur: 0.3 },
    )
    b.f({ at: BAG, kind: 'puff', actor: 'cat', dur: 0.4 })
    b.s(BAG, 'poof')
    for (const [i, at] of [4.15, 4.5, 4.85].entries()) {
      const amount = i % 2 ? -6 : 6
      b.m({ at, actor: 'mon', do: 'tilt', amount, dur: 0.33 }, { at, actor: 'cat', do: 'tilt', amount, dur: 0.33 })
    }
    b.f({ at: 4.15, kind: 'burst', actor: 'mon', dy: 10, emoji: '💕', n: 4, scale: 0.55, dur: 0.6 })
    b.m(ms(5.2, 'monster-laugh'), { at: 5.2, actor: 'mon', do: 'hop', amount: 2, dur: 0.25 }, { at: 5.25, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.4 })
    b.s(5.2, 'boing')
    b.say(1.5, '早上了，小偷什麼都沒偷到！')
    return scene({ duration: 5.9, bg: BG_DAY, actors: E_ACTORS(true), ...b.out(), camera: [start(W2C), ...b.out().camera] })
  })(),
}

export default scenes
