import { scene } from '../scene'
import { waterJet } from '../../anim/shape'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小恐龍怕黑：小恐龍（hero:rex）的第二本。晚上在外面露營：深藍的夜空、星星、遠山和松樹剪影（night），
// 左邊一個紅色睡袋（開口朝右），右邊一棵大樹，大樹上面掛著戴睡帽的月亮。
//
// 天黑了。小恐龍要睡了。——他站在樹前跟月亮揮手；月亮打哈欠閉上眼，一朵愛睏的烏雲飄過來把月亮蓋住，
//   大樹一下子黑成剪影（天黑了）；他嚇一跳、打個哈欠，跳進睡袋睡著（S1）。
// 好黑！那是誰的眼？小恐龍好怕！——黑黑的樹上睜開一對黃黃的大眼，眨一眨；他坐起來嚇一跳，抱著自己發抖，
//   咻地縮進睡袋，只露出一雙眼睛（W1）。
// ＿來了（有目標；豹、龜演完回到 W1）：
//   月：烏雲被推開，月亮醒來笑咪咪，一道月光打在樹上——大樹亮起來，那對眼是一隻貓頭鷹的；他坐起來，笑了（E1）。
//   豹：小豹衝進來擋在他前面，對著樹上大吼，那對眼嚇得不見了；豹得意地抱胸，走進樹下的黑影——身體看不見，
//     只剩一對發光的眼和一排白牙飄過來！他尖叫縮回睡袋；豹走出黑影一臉問號，走掉；他探頭，樹上的眼又睜開了，又縮回去。
//   龜：小烏龜慢慢、慢慢爬過來，他坐起來等到打瞌睡；龜終於爬到樹下，抬頭一看，那對眼瞪大——龜縮進殼裡發抖，
//     連殼一起咻地滑走（比來的時候快好多）；他也縮回去。
// 有月光，他不怕了。他睡了。——月光再灑一下，貓頭鷹和月亮哼歌，他抱抱自己、打哈欠，躺回睡袋睡著（S2）。
// 他夢見＿（都可以）：他頭上冒出一朵夢的雲，鏡頭推進雲裡，夢裡的他站在雲上；最後鏡頭退出來，睡著的他笑。
//   糖：好大的棒棒糖跳出來，越變越大；他一口吃下去——喀！一顆大牙飛上天、掉下來。
//   鹿：一隻小鹿跳過來，他開心地跳上去坐——太重了，小鹿一屁股坐下、頭暈，他滾下來大笑。
//   象：大象舉起鼻子噴水，一道水柱把他頂上天；水停了，他掉下來落在大象頭上，一起笑。
//
// 站位（接戲靠這幾個數字）：小恐龍 size R 48，一律翻面朝右（看著樹）；他在 x 60、大樹在 x 106，鏡頭 BED 推近到兩個都在畫面裡。
// 睡袋 size 65、翻面（開口在右），右緣在 x 79；睡著的他（sleep 整張）頭露在開口右邊。
// 坐起來／縮下去：他的姿勢圖只畫上半截（half 'top'），切口一律藏在睡袋後面（陣列裡他排在睡袋前面，睡袋蓋住他）。
// S1／S2（睡著）：sleep 站在 SX。W1（縮在睡袋裡，等「＿來了」）：scared 縮到 HIDE、切口 CUT_HIDE。
// E1（月來了的結尾＝下一頁的開頭）：happy 坐在 SIT、切口 CUT_SIT；月亮笑、烏雲走了、大樹亮著、貓頭鷹閉眼笑。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 深藍的夜空，地上是暗暗的藍綠色草地 */
const BG = { top: '#0E1640', bottom: '#2C3D82', floor: '#2F5450', scenery: 'night' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)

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

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 有月亮的全景：月亮、大樹、睡袋都在 */
const SKY: Frame = { z: 1.1, c: { x: 84, y: 41 } }
/** 睡袋與樹上的眼：他露出來的部分佔畫面高一半左右，那對眼完整在右邊 */
const BED: Frame = { z: 1.7, c: { x: 79, y: 50 } }
/** 夢的雲：整朵雲撐滿畫面，下緣看得到睡著的他的頭頂（dy：整朵夢往下放，頭頂才有空間飛） */
const dreamFrame = (dy = 0): Frame => ({ z: 1.55, c: { x: 104, y: 29 + dy } })
/** 月亮整個在畫面裡、睡袋也在：月來了、他睡了、夢醒的收尾 */
const MOONF: Frame = { z: 1.2, c: { x: 84, y: 41 } }

// —— 小恐龍（一律翻面朝右）
const R = 48
const RG = gy(R)
/** 原本照 34 排的距離，跟著放大 */
const K = R / 34
const REX = (pose: string) => `hero:rex/${pose}`
/** 睡著（sleep 整張，頭在右邊） */
const SX = 78
/** 坐起來（上半截）：站的位置與切口（切口在睡袋上緣下面約 3） */
const SIT: Vec = { x: 60, y: r1(RG - 2 * K) }
const CUT_SIT = 0.67
/** 縮下去只露眼睛 */
const HIDE: Vec = { x: 60, y: r1(RG + 3) }
const CUT_HIDE = 0.5
const sleeping = (more: Partial<Actor> = {}): Actor => ({ id: 'rex', emoji: REX('sleep'), x: SX, y: RG, size: R, flip: true, ...more })
const sitting = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'rex', emoji: REX(pose), ...SIT, size: R, flip: true, half: 'top', cut: CUT_SIT, ...more })
const hidden = (): Actor => ({ id: 'rex', emoji: REX('scared'), ...HIDE, size: R, flip: true, half: 'top', cut: CUT_HIDE })
/** 坐著換表情（切口不變） */
const face = (at: number, pose: string): Move => ({ at, actor: 'rex', do: 'swap', emoji: REX(pose), half: 'top', cut: CUT_SIT })
/** 從縮著／睡著坐起來：先換成坐著的切口（切口還在睡袋後面），再往上冒 */
const sitUp = (b: Bag, at: number, pose: string) => {
  b.m({ at: r2(at - 0.02), actor: 'rex', do: 'moveTo', to: { x: SIT.x, y: r1(SIT.y + 12) }, dur: 0.01 },
    { at, actor: 'rex', do: 'swap', emoji: REX(pose), half: 'top', cut: CUT_SIT },
    { at, actor: 'rex', do: 'moveTo', to: SIT, dur: 0.18, ease: 'back' })
  b.s(at, 'boing')
}
/** 縮進睡袋只露眼睛：先往下，到了再換切口；睡袋被撞得一扁 */
const dive = (b: Bag, at: number) => {
  b.m({ at, actor: 'rex', do: 'swap', emoji: REX('scared'), half: 'top', cut: CUT_SIT },
    { at, actor: 'rex', do: 'moveTo', to: HIDE, dur: 0.14, ease: 'in' },
    { at: r2(at + 0.14), actor: 'rex', do: 'swap', emoji: REX('scared'), half: 'top', cut: CUT_HIDE },
    { at: r2(at + 0.14), actor: 'bag', do: 'squash', amount: 0.18, dur: 0.22 })
  b.s(r2(at + 0.14), 'plop')
}
/** 縮在睡袋裡發抖（他和睡袋一起抖） */
const shiver = (b: Bag, at: number, dur: number, amount = 0.7) => {
  b.m({ at, actor: 'rex', do: 'shake', amount, dur }, { at, actor: 'bag', do: 'shake', amount: r2(amount * 0.8), dur })
}
/** 躺回睡袋睡著 */
const lieDown = (b: Bag, at: number) => {
  b.m({ at, actor: 'rex', do: 'swap', emoji: REX('sleep'), half: 'whole' },
    { at, actor: 'rex', do: 'moveTo', to: { x: SX, y: RG }, dur: 0.01 },
    { at, actor: 'rex', do: 'squash', amount: 0.15, dur: 0.25 },
    { at, actor: 'bag', do: 'squash', amount: 0.1, dur: 0.25 })
  b.s(at, 'plop')
}

// —— 睡袋（翻面：開口在右）
const BAG_S = 65
const sbag = (): Actor => ({ id: 'bag', emoji: 'prop:sleeping-bag', x: 49, y: gy(BAG_S), size: BAG_S, flip: true })

// —— 大樹、樹上的貓頭鷹、那對眼
const TREE_S = 56
const tree = (dark: boolean): Actor => ({ id: 'tree', emoji: 'prop:tree', x: 106, y: gy(TREE_S), size: TREE_S, ...(dark ? { tint: DARK } : {}) })
/** 黑成剪影 */
const DARK = 'brightness(.26) saturate(.55)'
const OWL_S = 20
const OWL: Vec = { x: 105, y: 44 }
const owl = (pose: 'owl' | 'owl-shock', show: boolean): Actor => ({ id: 'owl', emoji: `prop:${pose}`, ...OWL, size: OWL_S, float: true, hidden: !show })
/** 那對眼：疊在貓頭鷹（owl-shock）的眼睛上，染成黃色 */
const EYES_S = 10.5
const EYES: Vec = (() => {
  const o = eff(OWL_S), e = eff(EYES_S)
  return { x: r1(OWL.x - 0.005 * o), y: r1(OWL.y + (0.33 - 0.5) * o - (0.72 - 0.5) * e) }
})()
const YELLOW = 'sepia(1) saturate(6) hue-rotate(-8deg) brightness(1.05)'
const eyes = (show: boolean): Actor => ({ id: 'eyes', emoji: 'prop:eyes', ...EYES, size: EYES_S, float: true, tint: YELLOW, hidden: !show })
/** 眨眼 */
const blink = (b: Bag, at: number) => {
  b.m({ at, actor: 'eyes', do: 'squash', amount: 0.85, dur: 0.16 })
  b.s(at, 'blip')
}

// —— 月亮與烏雲（月亮附近的效果都寫定點，不要掛在月亮頭上：會被畫面頂端切掉）
const MOON_S = 28
const MOON: Vec = { x: 106, y: 18 }
const moon = (pose: string): Actor => ({ id: 'moon', emoji: `prop:${pose}`, ...MOON, size: MOON_S, float: true, pivot: 'center' })
const CLOUD: Vec = { x: 106, y: 17 }
const cloud = (more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: 'prop:cloud-sleep', ...CLOUD, size: 44, float: true, ...more })

/** 天黑以後每一段都有的：月亮（被烏雲蓋著）、烏雲、黑黑的樹 */
const darkSky = (): Actor[] => [moon('moon-sleep'), cloud(), tree(true)]
/** 月亮出來以後每一段都有的 */
const moonSky = (): Actor[] => [moon('moon-happy'), tree(false), owl('owl', true)]

// —— 豹、龜
const LEO_S = 40
const LY = gy(LEO_S)
const TUR_S = 30
/** 黑影裡的豹：一對發光的眼、一排白牙（以豹站在 LX0 的臉為準） */
const LX0 = 100
const GROUP: Record<string, Vec> = (() => {
  const top = 77 - 0.92 * LEO_S
  const headY = r1(top + 0.36 * LEO_S)
  // 進黑影時豹臉朝左（頭在左半、尾巴在右半）
  const hx = r1(LX0 - 0.06 * LEO_S)
  const e = eff(11), t = eff(4.2)
  return {
    geyes: { x: hx, y: r1(headY - (0.72 - 0.5) * e) },
    t1: { x: r1(hx - t * 0.85), y: r1(headY + 6) },
    t2: { x: hx, y: r1(headY + 6) },
    t3: { x: r1(hx + t * 0.85), y: r1(headY + 6) },
  }
})()
const TY = gy(TUR_S)

// —— 夢：睡著的他頭上冒兩顆小雲、一朵大雲；夢裡的他（drex）站在雲上
const DS = 116
const DREX_S = 32
/** 雲上的地板（夢裡的人的腳底）；dy 是整朵夢往下放多少 */
const DFLOOR = 47
/** 雲上的東西：腳底踩在 floor 時的中心 y（vBottom 是圖的最下緣） */
const onCloud = (size: number, floor = DFLOOR, vBottom = 0.96) => r1(floor - (vBottom - 0.5) * eff(size))
const DREX_Y = onCloud(DREX_S)
const DREX = (pose: string) => REX(pose)
const DREX_X = 80
const dreamActors = (dy = 0): Actor[] => [
  eyes(false),
  { id: 'puff1', emoji: 'prop:nimbus', x: 90, y: 50, size: 7, float: true, hidden: true },
  { id: 'puff2', emoji: 'prop:nimbus', x: 95, y: 44, size: 11, float: true, hidden: true },
  { id: 'dream', emoji: 'prop:nimbus', x: 106, y: dy, size: DS, float: true, hidden: true, tint: 'sepia(.35) hue-rotate(205deg) saturate(1.6) brightness(1.04)' },
]
/** 冒出夢的雲、推進去，夢裡的他跳出來 */
const dreamIn = (b: Bag, dy = 0) => {
  b.m({ at: 0.1, actor: 'puff1', do: 'pop', dur: 0.15 }, { at: 0.22, actor: 'puff2', do: 'pop', dur: 0.15 }, { at: 0.34, actor: 'dream', do: 'pop', dur: 0.25 })
  b.s(0.1, 'bubble').s(0.34, 'bubble')
  b.c(frame(0.35, 0.45, dreamFrame(dy)))
  // 月亮、貓頭鷹躲在雲後面（睡帽、樹枝會從雲邊冒出來）
  b.m({ at: 0.5, actor: 'moon', do: 'vanish', dur: 0.01 }, { at: 0.5, actor: 'owl', do: 'vanish', dur: 0.01 })
  b.m({ at: 0.55, actor: 'drex', do: 'pop', dur: 0.2 })
  b.f({ at: 0.55, kind: 'burst', x: DREX_X, y: 28 + dy, emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
}
/** 三個夢一起的收尾：夢的雲縮小不見，樹上的鳥又睜開那雙黃眼；他翻個身，笑著繼續睡（回傳結束的時間） */
const dreamEnd = (b: Bag, at: number, things: string[]) => {
  b.c(frame(at, 0.45, { z: 1.4, c: { x: 82, y: 50 } }))
  for (const id of ['drex', ...things]) b.m({ at, actor: id, do: 'vanish', dur: 0.2 })
  b.m({ at, actor: 'dream', do: 'scaleTo', amount: 0.15, dur: 0.35, ease: 'in' }, { at: r2(at + 0.33), actor: 'dream', do: 'vanish', dur: 0.05 },
    { at: r2(at + 0.15), actor: 'puff2', do: 'vanish', dur: 0.15 }, { at: r2(at + 0.25), actor: 'puff1', do: 'vanish', dur: 0.15 })
  b.s(at, 'deflate')
  b.m({ at: r2(at + 0.3), actor: 'moon', do: 'pop', dur: 0.2 }, { at: r2(at + 0.3), actor: 'owl', do: 'pop', dur: 0.2 })
  // 鳥又睜開那雙黃眼
  b.m({ at: r2(at + 0.45), actor: 'eyes', do: 'pop', dur: 0.15 })
  b.s(r2(at + 0.45), 'blip')
  // 他翻個身，笑著繼續睡
  const TURN = r2(at + 0.6)
  b.m({ at: TURN, actor: 'rex', do: 'tilt', amount: -8, dur: 0.35 }, { at: TURN, actor: 'rex', do: 'squash', amount: 0.14, dur: 0.3 }, { at: TURN, actor: 'bag', do: 'squash', amount: 0.06, dur: 0.3 })
  b.f({ at: r2(TURN + 0.05), kind: 'pop', actor: 'rex', emoji: '😊', dur: 0.4, dx: 4 })
  return r2(at + 0.95)
}

const scenes: Scenes = {
  // 天黑了。小恐龍要睡了。——他站在樹前跟月亮揮手；月亮打哈欠閉上眼，愛睏的烏雲飄過來把它蓋住，大樹黑成剪影；
  // 他嚇一跳、打哈欠，跳進睡袋睡著（S1）
  night: (() => {
    const b = new Bag()
    const RX = 92
    b.m({ at: 0.15, actor: 'rex', do: 'hop', amount: 2.5, dur: 0.25 }, { at: 0.55, actor: 'rex', do: 'hop', amount: 2.5, dur: 0.25 })
    // 烏雲來了：他指著烏雲
    b.m({ at: 0.95, actor: 'rex', do: 'swap', emoji: REX('point') }, { at: 0.95, actor: 'rex', do: 'hop', amount: 2, dur: 0.2 })
    // 月亮打哈欠、閉眼
    b.m({ at: 0.5, actor: 'moon', do: 'swap', emoji: 'prop:moon-sleep' }, { at: 0.55, actor: 'moon', do: 'tilt', amount: 10, dur: 0.5 })
    b.f({ at: 0.6, kind: 'burst', x: 118, y: 6, emoji: '💤', n: 1, scale: 0.8, dur: 0.8 })
    // 烏雲飄過來蓋住月亮：天黑了
    b.m({ at: 0.65, actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 0.85, ease: 'out' })
    b.s(0.65, 'whoosh')
    const DARKEN = 1.5
    b.m({ at: DARKEN, actor: 'cloud', do: 'squash', amount: 0.12, dur: 0.25 }, { at: DARKEN, actor: 'tree', do: 'tint', filter: DARK })
    b.s(DARKEN, 'deflate')
    b.m({ at: r2(DARKEN + 0.05), actor: 'rex', do: 'swap', emoji: REX('surprised') }, { at: r2(DARKEN + 0.05), actor: 'rex', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(DARKEN + 0.05), kind: 'pop', actor: 'rex', emoji: '❗', dur: 0.5 })
    b.c(frame(1.9, 0.6, BED))
    // 打哈欠
    const YAWN = 2.3
    b.m({ at: YAWN, actor: 'rex', do: 'swap', emoji: REX('yawn') }, { at: YAWN, actor: 'rex', do: 'squash', amount: -0.1, dur: 0.4 })
    b.f({ at: r2(YAWN + 0.1), kind: 'blow', actor: 'rex', to: { x: 104, y: 40 }, n: 3, dur: 0.5 })
    // 跳進睡袋
    const JUMP = 3.05
    b.m({ at: r2(JUMP - 0.15), actor: 'rex', do: 'swap', emoji: REX('jump') }, { at: r2(JUMP - 0.15), actor: 'rex', do: 'squash', amount: 0.12, dur: 0.15 })
    // 沿弧線落進睡袋口（他排在睡袋後面，腳被睡袋蓋住），坐一下再躺下
    b.m({ at: JUMP, actor: 'rex', do: 'moveTo', to: SIT, arc: 14, dur: 0.42, ease: 'inOut' })
    b.s(JUMP, 'whoosh')
    const IN = r2(JUMP + 0.42)
    b.m(face(IN, 'happy'), { at: IN, actor: 'bag', do: 'squash', amount: 0.15, dur: 0.22 })
    b.s(IN, 'plop')
    lieDown(b, r2(IN + 0.3))
    b.f({ at: r2(JUMP + 0.6), kind: 'zzz', actor: 'rex', dur: 2.2 })
    b.m({ at: r2(JUMP + 1.1), actor: 'rex', do: 'squash', amount: 0.08, dur: 0.4 })
    b.say(1.3, '天黑了。小恐龍要睡了。')
    return scene({
      duration: r2(JUMP + 1.75),
      bg: BG,
      actors: [moon('moon-happy'), cloud({ x: 196, y: 6 }), tree(false), owl('owl', false), eyes(false),
        { id: 'rex', emoji: REX('wave'), x: RX, y: RG, size: R, flip: true }, sbag()],
      ...b.out(),
      camera: [start({ z: 1.25, c: { x: 88, y: 40 } }), ...b.out().camera],
    })
  })(),

  // 好黑！那是誰的眼？他看不見是誰！——黑黑的樹上睜開一對黃黃的大眼，眨一眨；他坐起來嚇一跳、發抖，縮進睡袋；
  // 又探頭、瞇眼往前看（看不見）——那對眼一眨，他又縮回去（W1）
  eyes: (() => {
    const b = new Bag()
    b.f({ at: 0, kind: 'zzz', actor: 'rex', dur: 0.6 })
    const OPEN = 0.3
    b.m({ at: OPEN, actor: 'eyes', do: 'pop', dur: 0.2 })
    b.s(OPEN, 'blip')
    blink(b, 0.75)
    // 他醒了，坐起來
    const WAKE = 1.1
    sitUp(b, WAKE, 'surprised')
    b.f({ at: r2(WAKE + 0.05), kind: 'pop', actor: 'rex', emoji: '❗', dur: 0.5 })
    blink(b, 1.55)
    // 好怕：發抖
    const FEAR = 1.95
    b.m(face(FEAR, 'scared'), { at: FEAR, actor: 'rex', do: 'shake', amount: 0.7, dur: 0.5 })
    b.f({ at: r2(FEAR + 0.1), kind: 'sweat', actor: 'rex' })
    dive(b, 2.55)
    // 看不見：又探頭，瞇眼往前湊
    const PEEK = 3.05
    sitUp(b, PEEK, 'peek')
    b.m({ at: 3.3, actor: 'rex', do: 'moveTo', to: { x: SIT.x + 5, y: SIT.y }, dur: 0.45 }, { at: 3.3, actor: 'rex', do: 'tilt', amount: 8, dur: 0.6 })
    b.f({ at: 3.4, kind: 'pop', actor: 'rex', emoji: '❓', dur: 0.5 })
    // 黃眼一眨
    const WINK = 3.95
    b.m({ at: WINK, actor: 'eyes', do: 'squash', amount: 0.9, dur: 0.2 }, { at: WINK, actor: 'eyes', do: 'hop', amount: 2, dur: 0.2 })
    b.s(WINK, 'blip')
    // 他又縮回去
    b.m(face(4.15, 'surprised'), { at: 4.15, actor: 'rex', do: 'squash', amount: -0.15, dur: 0.2 })
    dive(b, 4.4)
    shiver(b, 4.6, 0.6)
    b.say(0.2, '好黑！那是誰的眼？他想看一看！')
    return scene({
      duration: 5.45,
      bg: BG,
      actors: [...darkSky(), owl('owl', false), eyes(false), sleeping(), sbag()],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 月來了！有月光了！那是小鳥的眼！——烏雲被推開，月亮醒來笑咪咪（唸到「月」月亮跳一下）；月光照下來，大樹亮了，
  // 那對眼還在；唸到「鳥」才看見是一隻貓頭鷹；他坐起來看，笑了，貓頭鷹閉上眼對他笑（E1）
  'come:月': (() => {
    const b = new Bag()
    b.c(frame(0.05, 0.5, MOONF))
    b.m({ at: 0.05, actor: 'cloud', do: 'moveTo', to: { x: 205, y: 6 }, dur: 0.6, ease: 'in' })
    b.s(0.05, 'whoosh')
    const WAKE = 0.35
    b.m({ at: WAKE, actor: 'moon', do: 'swap', emoji: 'prop:moon-happy' }, { at: WAKE, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: WAKE, kind: 'burst', x: MOON.x, y: MOON.y, emoji: '✨', n: 8, dur: 0.6 })
    b.s(WAKE, 'clink')
    // 唸到「月」
    const MOONW = 1.05
    b.m({ at: MOONW, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 }, { at: MOONW, actor: 'moon', do: 'squash', amount: -0.12, dur: 0.3 })
    b.f({ at: MOONW, kind: 'burst', x: MOON.x, y: MOON.y, emoji: '✨', n: 8, scale: 1.2, dur: 0.6 })
    // 月光照下來：大樹亮了，那對眼還在
    const LIGHT = 1.35
    b.f({ at: LIGHT, kind: 'beam', actor: 'moon', n: 46, dur: 1.9 })
    b.m({ at: r2(LIGHT + 0.2), actor: 'tree', do: 'tint', filter: '' })
    b.s(LIGHT, 'blip')
    sitUp(b, 1.85, 'surprised')
    b.f({ at: 1.9, kind: 'pop', actor: 'rex', emoji: '❗', dur: 0.5 })
    // 唸到「鳥」：是貓頭鷹的眼
    const BIRD = 2.3
    b.m({ at: BIRD, actor: 'owl', do: 'pop', dur: 0.2 }, { at: r2(BIRD + 0.05), actor: 'eyes', do: 'vanish', dur: 0.05 })
    b.f({ at: BIRD, kind: 'burst', x: OWL.x, y: OWL.y, emoji: '✨', n: 8, scale: 1.2, dur: 0.6 })
    b.s(BIRD, 'boing')
    b.m({ at: 2.6, actor: 'owl', do: 'hop', amount: 3, dur: 0.3 })
    b.m(face(2.75, 'laugh'), { at: 2.75, actor: 'rex', do: 'squash', amount: -0.12, dur: 0.25 })
    b.m({ at: 3.1, actor: 'owl', do: 'swap', emoji: 'prop:owl' }, { at: 3.1, actor: 'owl', do: 'hop', amount: 2, dur: 0.25 })
    b.f({ at: 3.15, kind: 'pop', actor: 'owl', emoji: '💗', dur: 0.7 })
    b.m(face(3.4, 'happy'), { at: 3.4, actor: 'rex', do: 'squash', amount: -0.1, dur: 0.25 })
    b.m({ at: 3.7, actor: 'cloud', do: 'vanish', dur: 0.01 })
    b.say(0.9, '有月光了！那是小鳥的眼！')
    return scene({
      duration: 3.95,
      bg: BG,
      actors: [moon('moon-sleep'), cloud(), tree(true), owl('owl-shock', false), eyes(true), hidden(), sbag()],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 豹來了！是豹！好黑，只看見眼和牙！——小豹衝進來擋在他前面，對著樹上大吼，那對眼嚇得不見了；豹得意抱胸，他探出頭笑。
  // 豹往樹下的黑影裡一走：身體黑掉看不見，只剩一對發光的眼和一排白牙在原地笑，斑點尾巴最後才不見——他尖叫、縮回睡袋；
  // 同一條斑點尾巴先從黑影探出來，再露出豹的問號臉；豹走掉，他探頭，樹上的眼又睜開了，他又縮回去（W1）
  // 尾巴另外一張（prop:leopard-tail，根部是黑的）：身體融進黑影以後只剩尾巴，才能讓尾巴最後不見、最先出來
  'come:豹': (() => {
    const b = new Bag()
    const LX = 100
    /** 黑影的位置；出來的時候往右挪一點 */
    const DX = 104
    const OUTX = 0
    const L = (m: Record<string, unknown>): Move[] => [{ ...m, actor: 'leo' } as unknown as Move]
    // 衝進來（朝左）
    b.m(L({ at: 0.05, do: 'enter', from: { x: 185, y: LY }, dur: 0.45, ease: 'out' }))
    b.s(0.05, 'whoosh')
    b.m(L({ at: 0.55, do: 'hop', amount: 3, dur: 0.25 }))
    // 轉身對樹上大吼：那對眼不見了
    const ROAR = 0.8
    b.m(L({ at: ROAR, do: 'flip' }), L({ at: ROAR, do: 'swap', emoji: 'prop:leopard-yawn' }), L({ at: ROAR, do: 'shake', amount: 0.6, dur: 0.35 }))
    b.f({ at: r2(ROAR + 0.05), kind: 'blow', actor: 'leo', to: { x: EYES.x, y: r1(EYES.y + 3) }, n: 4, dur: 0.4 })
    b.s(ROAR, 'rumble')
    b.m({ at: r2(ROAR + 0.15), actor: 'eyes', do: 'shake', amount: 0.6, dur: 0.15 }, { at: r2(ROAR + 0.3), actor: 'eyes', do: 'vanish', dur: 0.12 })
    b.f({ at: r2(ROAR + 0.3), kind: 'burst', x: EYES.x, y: r1(EYES.y + 3), emoji: '💨', n: 1, scale: 0.8, dur: 0.4 })
    // 得意抱胸；他探出頭來笑
    const PROUD = 1.15
    b.m(L({ at: PROUD, do: 'flip' }), L({ at: PROUD, do: 'swap', emoji: 'prop:leopard-sit' }), L({ at: PROUD, do: 'hop', amount: 2, dur: 0.2 }))
    sitUp(b, 1.2, 'happy')
    // 走進樹下的黑影：越走越黑，身體先黑掉不見，斑點尾巴最後才不見
    const IN = 1.45
    b.m(L({ at: IN, do: 'swap', emoji: 'prop:leopard' }), L({ at: IN, do: 'flip' }), L({ at: IN, do: 'moveTo', to: { x: DX, y: LY }, dur: 0.3 }))
    b.m(L({ at: 1.55, do: 'tint', filter: 'brightness(.5)' }))
    b.m({ at: 1.72, actor: 'leot', do: 'pop', dur: 0.08 })
    b.m({ at: 1.65, actor: 'leo', do: 'tint', filter: 'brightness(.2)' }, { at: 1.75, actor: 'leo', do: 'tint', filter: 'brightness(0)' }, { at: 1.8, actor: 'leo', do: 'vanish', dur: 0.1 })
    b.m({ at: 1.9, actor: 'leot', do: 'shake', amount: 0.6, dur: 0.2 }, { at: 2.0, actor: 'leot', do: 'tint', filter: 'brightness(.15)' }, { at: 2.05, actor: 'leot', do: 'vanish', dur: 0.1 })
    // 黑裡只剩眼和牙，在原地笑
    const GLOW = 2.18
    for (const id of Object.keys(GROUP)) b.m({ at: GLOW, actor: id, do: 'pop', dur: 0.15 })
    b.s(GLOW, 'blip')
    for (const at of [2.45, 2.7, 2.95]) for (const id of ['t1', 't2', 't3']) b.m({ at, actor: id, do: 'hop', amount: 1, dur: 0.14 })
    // 他尖叫，縮回去
    const EEK = 2.35
    b.m(face(EEK, 'surprised'), { at: EEK, actor: 'rex', do: 'squash', amount: -0.25, dur: 0.22 }, { at: EEK, actor: 'rex', do: 'shake', amount: 0.8, dur: 0.25 })
    b.f({ at: EEK, kind: 'pop', actor: 'rex', emoji: '‼️', dur: 0.45 })
    b.s(EEK, 'boing')
    dive(b, 2.7)
    shiver(b, 2.9, 0.5, 1)
    // 只伸出斑點尾巴（往右邊挪開，不跟眼和牙疊在一起）
    const TAIL = 3.1
    b.m({ at: r2(TAIL - 0.01), actor: 'leot', do: 'tint', filter: '' }, { at: TAIL, actor: 'leot', do: 'pop', dur: 0.2 }, { at: r2(TAIL + 0.2), actor: 'leot', do: 'shake', amount: 0.8, dur: 0.3 })
    b.s(TAIL, 'plop')
    // 收掉眼和牙，才探出困惑的豹臉
    const FACE = 3.55
    for (const id of Object.keys(GROUP)) b.m({ at: r2(FACE - 0.1), actor: id, do: 'vanish', dur: 0.08 })
    b.m({ at: r2(FACE - 0.02), actor: 'leo', do: 'moveTo', to: { x: r1(DX + OUTX), y: LY }, dur: 0.01 }, { at: r2(FACE - 0.01), actor: 'leo', do: 'tint', filter: '' }, { at: FACE, actor: 'leo', do: 'pop', dur: 0.2 })
    b.m({ at: r2(FACE + 0.05), actor: 'leot', do: 'vanish', dur: 0.06 })
    b.f({ at: r2(FACE + 0.1), kind: 'pop', actor: 'leo', emoji: '❓', dur: 0.6 })
    b.s(FACE, 'boing')
    b.m(L({ at: r2(FACE + 0.35), do: 'tilt', amount: 12, dur: 0.35 }))
    b.f({ at: r2(FACE + 0.35), kind: 'sweat', actor: 'leo' })
    const GO = 4.05
    b.m(L({ at: GO, do: 'flip' }), L({ at: GO, do: 'moveTo', to: { x: 185, y: LY }, dur: 0.7, ease: 'in' }))
    for (const at of [GO, r2(GO + 0.22), r2(GO + 0.44)]) b.m(L({ at, do: 'hop', amount: 2, dur: 0.2 }))
    b.m(L({ at: r2(GO + 0.7), do: 'vanish', dur: 0.01 }))
    // 他探頭看——樹上的眼又睜開了，又縮回去
    sitUp(b, 4.35, 'surprised')
    b.m({ at: 4.55, actor: 'eyes', do: 'pop', dur: 0.2 })
    b.s(4.55, 'blip')
    dive(b, 4.8)
    shiver(b, 5.0, 0.45, 0.7)
    b.say(0.6, '是豹！好黑，只看見眼和牙！')
    /** 尾巴在豹身上的位置（量 leopard 圖：尾巴的範圍 u .527～.81、v .51～.832） */
    const tail: Actor = { id: 'leot', emoji: 'prop:leopard-tail', x: r1(DX + 0.166 * LEO_S), y: r1(LY + 0.172 * LEO_S), size: r1(0.36 * LEO_S), hidden: true }
    return scene({
      duration: 5.5,
      bg: BG,
      actors: [...darkSky(), owl('owl-shock', false), eyes(true), hidden(), sbag(), tail, { id: 'leo', emoji: 'prop:leopard', x: LX, y: LY, size: LEO_S, flip: true, hidden: true },
        ...Object.entries(GROUP).map(([id, v]): Actor => ({ id, emoji: id === 'geyes' ? 'prop:eyes' : '🦷', x: r1(v.x + DX - LX0), y: v.y, size: id === 'geyes' ? 11 : 4.2, float: true, hidden: true, ...(id === 'geyes' ? { tint: YELLOW } : {}) }))],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 龜來了！是龜！好慢！龜也怕黑！——小烏龜慢慢、慢慢爬過來，他探出頭等到打瞌睡；龜終於爬到樹下，抬頭一看，
  // 那對眼瞪大——龜縮進殼裡發抖，連殼一起咻地滑走（比來的時候快好多）；他也縮回去（W1）
  'come:龜': (() => {
    const b = new Bag()
    const T0 = 122
    const T1 = 96
    b.m({ at: 0.02, actor: 'tur', do: 'enter', from: { x: 156, y: TY }, dur: 0.38, ease: 'out' })
    b.s(0.05, 'plop')
    b.c(frame(0.05, 0.4, { z: 1.6, c: { x: 84, y: 50 } }))
    // 慢慢爬
    const CRAWL = 0.4
    b.m({ at: CRAWL, actor: 'tur', do: 'moveTo', to: { x: T1, y: TY }, dur: 1.7, ease: 'linear' })
    sitUp(b, 0.7, 'surprised')
    b.m(face(1.3, 'doze'), { at: 1.3, actor: 'rex', do: 'tilt', amount: 8, dur: 0.6 })
    b.f({ at: 1.4, kind: 'zzz', actor: 'rex', dur: 0.9 })
    // 到了：轉身抬頭看——那對眼瞪大
    const LOOK = 2.15
    b.m({ at: LOOK, actor: 'tur', do: 'flip' }, { at: LOOK, actor: 'tur', do: 'tilt', amount: -14, dur: 0.35 })
    b.m({ at: 2.35, actor: 'eyes', do: 'scaleTo', amount: 1.35, dur: 0.15, ease: 'back' })
    b.s(2.35, 'blip')
    // 龜縮進殼裡發抖
    const SHELL = 2.55
    b.m({ at: SHELL, actor: 'tur', do: 'swap', emoji: 'prop:turtle-shell' }, { at: SHELL, actor: 'tur', do: 'shake', amount: 0.8, dur: 0.5 })
    b.f({ at: r2(SHELL + 0.05), kind: 'sweat', actor: 'tur' })
    b.s(SHELL, 'plop')
    b.m(face(2.6, 'surprised'))
    b.f({ at: 2.6, kind: 'pop', actor: 'rex', emoji: '❗', dur: 0.45 })
    dive(b, 2.85)
    // 連殼一起咻地滑走
    const ZOOM = 3.15
    b.m({ at: ZOOM, actor: 'tur', do: 'moveTo', to: { x: 195, y: TY }, dur: 0.5, anticipate: 3, ease: 'in' }, { at: ZOOM, actor: 'tur', do: 'spin', times: 2, dur: 0.5, pivot: 'center' })
    b.f({ at: r2(ZOOM + 0.1), kind: 'burst', x: r1(T1 + 10), y: 70, emoji: '💨', n: 2, scale: 0.8, dur: 0.4 })
    b.s(ZOOM, 'whoosh')
    b.m({ at: r2(ZOOM + 0.55), actor: 'tur', do: 'vanish', dur: 0.01 })
    b.m({ at: 3.6, actor: 'eyes', do: 'scaleTo', amount: r2(1 / 1.35), dur: 0.25 })
    shiver(b, 3.1, 0.7, 0.6)
    b.c(frame(3.4, 0.4, BED))
    b.say(0.45, '是龜！好慢！龜也怕黑！')
    return scene({
      duration: 4.3,
      bg: BG,
      actors: [...darkSky(), owl('owl-shock', false), eyes(true), hidden(), sbag(),
        { id: 'tur', emoji: 'prop:turtle', x: T0, y: TY, size: TUR_S, hidden: true }],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 有月光，他不怕了。他睡了。——貓頭鷹睜開眼對他眨一下；他得意點頭（不怕了），也慢慢閉上眼、打哈欠，
  // 躺回睡袋睡著，蹭一蹭（S2）：兩個像在互道晚安
  sleep: (() => {
    const b = new Bag()
    // 鳥對他眨一下眼
    b.m({ at: 0.2, actor: 'eyes', do: 'pop', dur: 0.12 }, { at: 0.2, actor: 'owl', do: 'hop', amount: 2, dur: 0.2 }, { at: 0.6, actor: 'eyes', do: 'vanish', dur: 0.1 })
    b.s(0.2, 'blip')
    b.m({ at: 0.35, actor: 'rex', do: 'hop', amount: 1.5, dur: 0.2 })
    // 他不怕了
    b.m(face(0.85, 'smug'), { at: 0.85, actor: 'rex', do: 'squash', amount: -0.12, dur: 0.25 })
    b.f({ at: 0.9, kind: 'burst', actor: 'rex', emoji: '✨', n: 6, dur: 0.6 })
    // 慢慢閉上眼；鳥也點點頭
    b.m(face(1.45, 'doze'), { at: 1.45, actor: 'rex', do: 'tilt', amount: 8, dur: 0.6 }, { at: 1.5, actor: 'owl', do: 'tilt', amount: 8, dur: 0.5 })
    b.c(frame(1.5, 0.6, BED))
    b.m(face(2.0, 'yawn'), { at: 2.0, actor: 'rex', do: 'squash', amount: -0.1, dur: 0.35 })
    // 躺回去睡
    lieDown(b, 2.5)
    b.f({ at: 2.65, kind: 'zzz', actor: 'rex', dur: 1.1 })
    // 睡著了還蹭一蹭睡袋
    b.m({ at: 3.05, actor: 'rex', do: 'squash', amount: 0.12, dur: 0.3 }, { at: 3.05, actor: 'bag', do: 'squash', amount: 0.06, dur: 0.3 })
    b.f({ at: 3.1, kind: 'pop', actor: 'rex', emoji: '💗', dur: 0.6, dx: 4 })
    b.say(0.3, '有月光，他不怕了。他睡了。')
    return scene({
      duration: 3.75,
      bg: BG,
      actors: [...moonSky(), eyes(false), sitting('happy'), sbag()],
      ...b.out(),
      camera: [start(MOONF), ...b.out().camera],
    })
  })(),

  // 他夢見糖！是糖！好大！他吃一口，牙飛了！——頭上冒出夢的雲，好大的棒棒糖跳出來，越變越大；
  // 他流口水、跳起來吃一口——喀！一顆大牙飛上天、掉下來；他轉頭看那顆牙，愣一下，大笑
  'dream:糖': (() => {
    const b = new Bag()
    dreamIn(b)
    const CANDY: Vec = { x: 126, y: 27 }
    b.m({ at: 0.62, actor: 'candy', do: 'pop', dur: 0.25 })
    b.f({ at: 0.65, kind: 'burst', x: CANDY.x, y: CANDY.y, emoji: '✨', n: 6, dur: 0.5 })
    b.s(0.62, 'boing')
    b.m({ at: 1.2, actor: 'drex', do: 'swap', emoji: DREX('drool') }, { at: 1.2, actor: 'drex', do: 'hop', amount: 3, dur: 0.25 })
    // 好大！
    b.m({ at: 1.6, actor: 'candy', do: 'scaleTo', amount: 1.3, dur: 0.35, ease: 'back' })
    b.f({ at: 1.65, kind: 'burst', x: CANDY.x, y: r1(CANDY.y - 4), emoji: '✨', n: 8, scale: 1.2, dur: 0.5 })
    b.s(1.6, 'boing')
    // 跳起來吃一口：嘴巴咬在糖的左邊
    const BITE = 2.2
    const AT: Vec = { x: 105, y: r1(DREX_Y - 4.5) }
    b.m({ at: r2(BITE - 0.4), actor: 'drex', do: 'swap', emoji: DREX('eat') }, { at: r2(BITE - 0.35), actor: 'drex', do: 'moveTo', to: AT, arc: 6, dur: 0.35, ease: 'out' })
    b.m({ at: BITE, actor: 'candy', do: 'squash', amount: 0.15, dur: 0.2 }, { at: BITE, actor: 'drex', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: r2(BITE + 0.05), actor: 'candy', do: 'shake', amount: 0.8, dur: 0.25 })
    b.s(BITE, 'crack')
    b.c({ at: BITE, dur: 0.3, do: 'shake', amount: 0.7 })
    const mouth: Vec = { x: r1(AT.x + 0.2 * eff(DREX_S)), y: r1(AT.y - 0.1 * eff(DREX_S)) }
    b.f({ at: BITE, kind: 'burst', x: r1(mouth.x + 3), y: mouth.y, emoji: '💥', n: 1, scale: 0.9, dur: 0.35 })
    // 喀！牙飛了
    // 「飛」亮（2.55）時牙正在往上走
    const FLY = 2.4
    b.m({ at: FLY, actor: 'tooth', do: 'pop', dur: 0.01 }, { at: FLY, actor: 'tooth', do: 'moveTo', to: { x: 88, y: 17 }, dur: 0.55, ease: 'out' },
      { at: FLY, actor: 'tooth', do: 'spin', times: -2, dur: 0.95 },
      { at: r2(FLY + 0.55), actor: 'tooth', do: 'moveTo', to: { x: 78, y: r1(DFLOOR - 0.46 * eff(11)) }, dur: 0.4, ease: 'in' })
    b.m({ at: FLY, actor: 'drex', do: 'swap', emoji: DREX('surprised') }, { at: FLY, actor: 'drex', do: 'moveTo', to: { x: 102, y: DREX_Y }, dur: 0.25, ease: 'in' })
    b.s(FLY, 'whoosh')
    b.s(r2(FLY + 0.95), 'tap')
    b.m({ at: r2(FLY + 0.95), actor: 'tooth', do: 'squash', amount: 0.25, dur: 0.2 })
    // 他轉頭看牙，愣一下；摸摸嘴，張大嘴給大家看缺了一顆牙；再大笑
    b.m({ at: 3.45, actor: 'drex', do: 'flip' })
    b.f({ at: 3.5, kind: 'pop', actor: 'drex', emoji: '❗', dur: 0.45 })
    b.m({ at: 3.8, actor: 'drex', do: 'swap', emoji: DREX('ponder') }, { at: 3.8, actor: 'drex', do: 'tilt', amount: -8, dur: 0.3 })
    // 舌尖從缺牙的地方伸出來
    b.m({ at: 4.2, actor: 'drex', do: 'flip' }, { at: 4.2, actor: 'drex', do: 'swap', emoji: DREX('hot') }, { at: 4.2, actor: 'drex', do: 'squash', amount: -0.15, dur: 0.25 })
    b.s(4.2, 'boing')
    b.m({ at: 4.6, actor: 'drex', do: 'swap', emoji: DREX('laugh') }, { at: 4.6, actor: 'drex', do: 'hop', amount: 3, dur: 0.3 })
    b.m({ at: 4.95, actor: 'drex', do: 'hop', amount: 2.5, dur: 0.25 })
    const END = dreamEnd(b, 5.2, ['candy', 'tooth'])
    b.say(0.9, '是糖！好大！牙飛了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [...moonSky(), sleeping(), sbag(), ...dreamActors(),
        { id: 'candy', emoji: '🍭', ...CANDY, size: 26, float: true, pivot: 'center', hidden: true },
        { id: 'drex', emoji: DREX('happy'), x: DREX_X, y: DREX_Y, size: DREX_S, flip: true, float: true, hidden: true },
        { id: 'tooth', emoji: 'prop:big-tooth', ...mouth, size: 11, float: true, pivot: 'center', hidden: true }],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 他夢見鹿！是鹿！他坐上去，鹿坐下了！——一隻小鹿跳到雲上，他開心地跳上去坐——太重了，小鹿抖一抖，
  // 一屁股坐下、頭暈；他滾下來，也暈一下；兩個互看，鹿先笑，他再跟著笑
  'dream:鹿': (() => {
    const b = new Bag()
    dreamIn(b)
    const DS2 = 40
    const DX = 108
    const DY = onCloud(DS2)
    b.m({ at: 0.6, actor: 'deer', do: 'enter', from: { x: 170, y: r1(DY - 8) }, dur: 0.4, ease: 'out' })
    b.s(0.6, 'boing')
    b.m({ at: 1.2, actor: 'deer', do: 'hop', amount: 3, dur: 0.3 }, { at: 1.25, actor: 'drex', do: 'hop', amount: 2.5, dur: 0.25 })
    // 他跳上去坐（坐在後半截，鹿頭露在前面）
    const UP = 1.6
    const BACK: Vec = { x: r1(DX + 11), y: r1(DY + 0.1 * DS2 - 0.46 * eff(DREX_S) + 4) }
    b.m({ at: r2(UP - 0.1), actor: 'drex', do: 'swap', emoji: DREX('jump') }, { at: UP, actor: 'drex', do: 'moveTo', to: BACK, arc: 10, dur: 0.4 })
    b.s(UP, 'whoosh')
    const SIT = r2(UP + 0.4)
    b.m({ at: SIT, actor: 'drex', do: 'swap', emoji: DREX('full') }, { at: SIT, actor: 'drex', do: 'flip' }, { at: SIT, actor: 'deer', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(SIT, 'plop')
    // 太重了：抖一抖，一屁股坐下
    b.m({ at: 2.25, actor: 'deer', do: 'shake', amount: 0.7, dur: 0.5 }, { at: 2.25, actor: 'deer', do: 'swap', emoji: 'prop:deer-shock' })
    b.f({ at: 2.3, kind: 'sweat', actor: 'deer' })
    const DOWN = 2.85
    b.m({ at: DOWN, actor: 'deer', do: 'swap', emoji: 'prop:deer-dizzy' }, { at: DOWN, actor: 'deer', do: 'squash', amount: 0.3, dur: 0.3 },
      { at: DOWN, actor: 'drex', do: 'moveTo', to: { x: BACK.x, y: r1(BACK.y + 5) }, dur: 0.12, ease: 'in' })
    b.s(DOWN, 'bonk')
    b.c({ at: DOWN, dur: 0.3, do: 'shake', amount: 0.7 })
    b.f({ at: r2(DOWN + 0.15), kind: 'dizzy', actor: 'deer', dur: 1.1 })
    // 他滾下來，也暈一下
    const ROLL = 3.2
    b.m({ at: ROLL, actor: 'drex', do: 'swap', emoji: DREX('surprised') }, { at: ROLL, actor: 'drex', do: 'moveTo', to: { x: 84, y: DREX_Y }, arc: 5, dur: 0.4 },
      { at: ROLL, actor: 'drex', do: 'spin', times: -1, dur: 0.4, pivot: 'center' })
    const LAND = r2(ROLL + 0.4)
    b.s(LAND, 'plop')
    b.m({ at: LAND, actor: 'drex', do: 'swap', emoji: DREX('dizzy') }, { at: LAND, actor: 'drex', do: 'squash', amount: 0.2, dur: 0.25 })
    b.f({ at: r2(LAND + 0.05), kind: 'dizzy', actor: 'drex', dur: 0.6 })
    // 兩個互看：鹿先笑，他再跟著笑
    const LOOK = 4.0
    b.m({ at: LOOK, actor: 'drex', do: 'flip' }, { at: LOOK, actor: 'drex', do: 'swap', emoji: DREX('surprised') })
    b.m({ at: 4.15, actor: 'deer', do: 'swap', emoji: 'prop:deer-happy' }, { at: 4.15, actor: 'deer', do: 'hop', amount: 3, dur: 0.3 })
    b.s(4.15, 'boing')
    b.m({ at: 4.5, actor: 'drex', do: 'swap', emoji: DREX('laugh') }, { at: 4.5, actor: 'drex', do: 'hop', amount: 3, dur: 0.3 })
    b.m({ at: 4.85, actor: 'drex', do: 'hop', amount: 2.5, dur: 0.25 }, { at: 4.85, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.25 })
    const END = dreamEnd(b, 5.1, ['deer'])
    b.say(0.9, '是鹿！他坐上去，鹿坐下了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [...moonSky(), sleeping(), sbag(), ...dreamActors(),
        { id: 'deer', emoji: 'prop:deer-happy', x: DX, y: DY, size: DS2, float: true, hidden: true },
        { id: 'drex', emoji: DREX('happy'), x: DREX_X, y: DREX_Y, size: DREX_S, flip: true, float: true, hidden: true }],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),

  // 他夢見象！是象！象噴水，他飛上天了！——大象走到雲上，他跑過去看；大象把鼻子舉起來，往上一噴，水柱頂在他屁股下，
  // 咻地把他頂上天（這朵夢整個往下放，他飛到最高頭上還有空）；水停了，他咚地掉下來坐在雲上、頭暈，大象笑翻，他也大笑
  'dream:象': (() => {
    const b = new Bag()
    const DY = 10
    dreamIn(b, DY)
    const FLOOR = DFLOOR + DY
    const DRY = onCloud(DREX_S, FLOOR)
    const EX = 120
    const ES = 30
    /** 大象站在雲的前緣，比他低一點 */
    const EY = onCloud(ES, FLOOR + 5)
    /** 舉起來的鼻子尖（elephant-spray） */
    const TIP: Vec = { x: r1(EX - 0.13 * eff(ES)), y: r1(EY - 0.3 * eff(ES)) }
    b.m({ at: 0.6, actor: 'ele', do: 'pop', dur: 0.3 })
    b.s(0.6, 'boing')
    // 他跑過去看
    const NEAR = r1(TIP.x - 15)
    b.m({ at: 1.05, actor: 'drex', do: 'moveTo', to: { x: NEAR, y: DRY }, dur: 0.35 }, { at: 1.05, actor: 'drex', do: 'hop', amount: 2, dur: 0.35 })
    // 鼻子舉起來
    const RAISE = 1.45
    b.m({ at: RAISE, actor: 'ele', do: 'swap', emoji: 'prop:elephant-spray' }, { at: RAISE, actor: 'ele', do: 'squash', amount: -0.12, dur: 0.25 })
    b.s(RAISE, 'splash')
    // 往上一噴：水柱頂在他屁股下
    const SPRAY = 1.8
    const butt = (y: number): Vec => ({ x: r1(NEAR + 2), y: r1(y + 0.25 * eff(DREX_S)) })
    b.f(waterJet(SPRAY, 0.3, (where) => { const p = where('ele'); return { x: p.x + TIP.x - EX, y: p.y + TIP.y - EY } }, (where) => where('wpt'), 4))
    b.m({ at: SPRAY, actor: 'drex', do: 'swap', emoji: DREX('surprised') }, { at: SPRAY, actor: 'drex', do: 'squash', amount: -0.15, dur: 0.15 })
    b.f({ at: r2(SPRAY + 0.05), kind: 'burst', ...butt(DRY), emoji: '💦', n: 5, scale: 0.9, dur: 0.4 })
    // 咻地頂上去
    const LIFT = r2(SPRAY + 0.25)
    const UPY = 22
    // 「飛」亮（2.89）時他還在往上升
    b.c(frame(LIFT, 0.5, { z: 1.3, c: { x: 98, y: 36 } }))
    b.m({ at: r2(LIFT - 0.05), actor: 'drex', do: 'swap', emoji: DREX('jump') },
      { at: LIFT, actor: 'drex', do: 'moveTo', to: { x: NEAR, y: UPY }, dur: 0.9, ease: 'inOut' },
      { at: LIFT, actor: 'wpt', do: 'moveTo', to: butt(UPY), dur: 0.9, ease: 'inOut' })
    b.f(waterJet(LIFT, 1.2, (where) => { const p = where('ele'); return { x: p.x + TIP.x - EX, y: p.y + TIP.y - EY } }, (where) => where('wpt'), 4, { grow: 0 }))
    b.s(LIFT, 'whoosh')
    // 到頂了，在水柱上彈一下
    b.m({ at: r2(LIFT + 0.92), actor: 'drex', do: 'hop', amount: 2.5, dur: 0.18 })
    b.f({ at: r2(LIFT + 0.9), kind: 'burst', ...butt(UPY), emoji: '💦', n: 5, scale: 0.8, dur: 0.5 })
    // 水停了，咚地掉下來，坐在雲上頭暈
    const STOP = r2(LIFT + 1.2)
    b.m({ at: STOP, actor: 'ele', do: 'swap', emoji: 'prop:elephant' })
    b.m({ at: STOP, actor: 'wpt', do: 'vanish', dur: 0.05 })
    b.m({ at: r2(SPRAY - 0.02), actor: 'wpt', do: 'pop', dur: 0.01 })
    b.f({ at: r2(STOP + 0.05), kind: 'pop', actor: 'ele', emoji: '❓', dur: 0.5 })
    const FALL = r2(STOP + 0.15)
    b.m({ at: r2(FALL - 0.05), actor: 'drex', do: 'swap', emoji: DREX('dizzy') },
      { at: FALL, actor: 'drex', do: 'moveTo', to: { x: r1(NEAR - 6), y: DRY }, dur: 0.35, ease: 'in' })
    const LAND = r2(FALL + 0.35)
    b.m({ at: LAND, actor: 'drex', do: 'squash', amount: 0.25, dur: 0.25 })
    b.s(LAND, 'bonk')
    b.c({ at: LAND, dur: 0.3, do: 'shake', amount: 0.7 })
    b.f({ at: r2(LAND + 0.05), kind: 'dizzy', actor: 'drex', dur: 0.9 })
    // 大象笑翻，他也大笑
    b.m({ at: r2(LAND + 0.25), actor: 'ele', do: 'swap', emoji: 'prop:elephant-laugh' }, { at: r2(LAND + 0.25), actor: 'ele', do: 'hop', amount: 2, dur: 0.3 })
    b.m({ at: r2(LAND + 0.8), actor: 'drex', do: 'swap', emoji: DREX('laugh') }, { at: r2(LAND + 0.8), actor: 'drex', do: 'hop', amount: 3, dur: 0.3 })
    const END = dreamEnd(b, r2(LAND + 1.15), ['ele'])
    b.say(0.9, '是象！象噴水，他飛上天了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [...moonSky(), sleeping(), sbag(), ...dreamActors(DY),
        { id: 'ele', emoji: 'prop:elephant', x: EX, y: EY, size: ES, float: true, hidden: true },
        /** 水柱的末端（他屁股下面），跟著他往上 */
        { id: 'wpt', emoji: '💧', ...butt(DRY), size: 1, float: true, hidden: true },
        { id: 'drex', emoji: DREX('happy'), x: DREX_X, y: DRY, size: DREX_S, flip: true, float: true, hidden: true }],
      ...b.out(),
      camera: [start(BED), ...b.out().camera],
    })
  })(),
}

export default scenes
