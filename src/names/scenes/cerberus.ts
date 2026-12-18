// 演的是本尊：希臘神話裡守著大門的三頭犬——一個身體、三顆頭（hero:cerberus，照神話的文字自己畫的 Q 版三頭小狗寶寶，不照任何改編作品）。
import { castScale, type Cue, type Fx, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：三頭犬守著神殿大門，貓小偷想溜進去——三頭犬一撲過去要咬，三顆頭卻各想各的（中間要咬、左邊在睡、右邊想追蝴蝶），身體被扯來扯去，怎麼咬都咬不到。
// 同一個「中間那顆頭一瞪 → 撲過去咬（咻——喀！）」做三次，只有結果越來越慘：
// 第一次：撲出去一點點就被另外兩顆頭扯回來，一屁股坐地頭昏、左右晃；小偷摀嘴偷笑，踮腳再靠近一步。
// 第二次：撲得更遠，被扯得飛起來在半空翻一圈，啪地趴扁，蝴蝶也嚇飛了；小偷笑得跳起來，又靠近一步。
// 第三次前停一拍：三頭犬跳起來，三顆頭一起瞪著小偷、一步一步壓低逼過去，小偷一步一步往後退……偷笑，從布袋裡掏出一根綁紅緞帶的大骨頭。
// 三顆頭第一次意見一致：眼睛全變成星星！小偷把骨頭往後一丟，三頭犬咻地衝過去，正面把擋路的小偷撞上天（他從牠頭上翻過去，跌坐在門那一邊）；
// 三張嘴一起咬住骨頭——然後三顆頭搶起來：中間那顆往左扯、身體被拉回去往右扯、三顆一起坐下來啃……砰！三條脖子打結成麻花，骨頭飛走了。小偷在旁邊搓手偷笑。
// 反轉：小偷吹著口哨大搖大擺走向大門——打結的三頭犬晃一晃、倒下來縮成一顆大毛球，一路滾過去把小偷撞飛，
// 小偷在天上轉一圈，剛好掉進自己的布袋；毛球啵地彈開，三顆頭一起大笑亮相，站定了才唸「三頭犬」。
const S = 46 // 三頭犬的 size（refFill 0.82：站姿高約 0.754 × size ≈ 34.7、寬約 0.79 × size）
const G = 77 - 0.42 * S // 站在地上的 y（腳底在圖的 v 0.961）
const H = (pose: string) => `hero:cerberus/${pose}`
const DX = 110 // 守門的位置（大門正前方）

const SB = 40 // 小偷（refFill 0.79：站姿高約 0.72 × size ≈ 29）
const GB = 77 - 0.42 * SB
const T = (pose: string) => `hero:burglar/${pose}`

// 神殿大門（props-65 temple-gate：門口在圖的 u 0.365～0.635、v 0.36～0.815）
const GS = 76
const GX = 118
// 圓柱（props-65 column），在左邊，搶骨頭那一段的背景
const CS = 56
const CX = 24
// 大骨頭（props-65 big-bone：骨頭在圖的 u 0.05～0.95、v 0.45～0.92，中線在 v 0.685；紅蝴蝶結在 u 0.26～0.73）。
// 骨頭給 float：小東西整支會自動放大（castScale），float 的以中心放大，位置才算得準（不然會整根往上跑）
const BS = 15
const BSE = BS * castScale(BS) // 實際畫出來的大小（約 20）
/** 骨頭圖上 (u, v) 那一點，轉了 deg 度以後，要落在 at：骨頭圖的中心要放哪裡 */
function boneAt(at: Vec, u: number, v: number, deg: number): Vec {
  const r = (deg * Math.PI) / 180
  const dx = (u - 0.5) * BSE
  const dy = (v - 0.5) * BSE
  return { x: at.x - (dx * Math.cos(r) - dy * Math.sin(r)), y: at.y - (dx * Math.sin(r) + dy * Math.cos(r)) }
}
const DOG3 = 40 // 撲過去咬住骨頭時三頭犬的 x
// 搶骨頭時骨頭在哪裡（量過圖的嘴：骨頭擺在嘴上、不蓋住眼睛）
/** chomp：三張嘴在 u 0.23、0.38、0.54（v 0.66、0.61、0.685）：骨頭橫著，上緣咬在三張嘴的正中間，左右兩端各給左右兩顆頭咬 */
const boneChomp = (x: number) => boneAt({ x: x + (0.385 - 0.5) * S, y: G + (0.65 - 0.5) * S }, 0.5, 0.45, 0)
/** tug 朝左：中間那顆的嘴在 u 0.37、v 0.565；咬住右邊那顆骨頭頭旁邊的桿子，骨頭往左上翹（右端低、轉 20 度） */
const TUG_DEG = 20
const boneTugL = (x: number) => boneAt({ x: x + (0.37 - 0.5) * S, y: G + (0.565 - 0.5) * S }, 0.76, 0.685, TUG_DEG)
/** tug 翻面朝右：嘴在 u 0.63，咬住左邊那顆骨頭頭旁邊，骨頭往右上翹 */
const boneTugR = (x: number) => boneAt({ x: x + (0.63 - 0.5) * S, y: G + (0.565 - 0.5) * S }, 0.24, 0.685, -TUG_DEG)
/** gnaw：坐著兩隻前腳捧在 u 0.3～0.68、下巴在 v 0.5：骨頭橫著捧在下巴底下（v 0.58），紅蝴蝶結蓋在項圈上、不蓋臉 */
const boneGnaw = (x: number) => boneAt({ x: x - 0.01 * S, y: G + (0.58 - 0.5) * S }, 0.5, 0.685, 0)
// 縮成毛球（ball：球心在圖的 u 0.494、v 0.603，直徑約 0.73 × size）
const BALL_D = 0.73 * S
// 球心比圖的中心低 0.103 × size：以圖的中心轉，轉半圈球就浮起來兩倍高，滾的路線要一路往下抵掉
// （左右的晃動不抵：抵了速度忽快忽慢，播放器會順著速度把球拉成蛋形）
const BALL_OFF = 0.103 * S
// 蝴蝶（右邊那顆傻笑頭想追的東西），在右邊那顆頭的右上方飛；要大到總覽上看得出是蝴蝶
const BF = 16
const BF_AT: Vec = { x: 130, y: 34 }

const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸：中間那顆頭一瞪 → 撲過去咬：咻——喀！
 * k 是第幾次（0、1、2）：前兩次是三顆頭往三個方向扯的 tug（中間咬、左邊睡、右邊想追蝴蝶），
 * 第三次是看到骨頭三顆頭一起眼睛變星星（drool）、一起衝過去的 chomp。wind 是瞪完到撲出去隔多久。
 */
function lunge(at: number, k: number, fromX: number, toX: number, wind: number) {
  const go = at + wind
  const run = [0.14, 0.16, 0.42][k]
  const bite = go + run
  const moves: Move[] = [
    { at, actor: 'dog', do: 'swap', emoji: H(k === 2 ? 'drool' : 'angry') },
    { at, actor: 'dog', do: 'hop', amount: 2 + k, dur: 0.2 },
    { at: go, actor: 'dog', do: 'swap', emoji: H(k === 2 ? 'chomp' : 'tug') },
    // 第三次是貼著地衝（才撞得到小偷）：不先往後縮、不跳
    { at: go, actor: 'dog', do: 'moveTo', to: { x: toX, y: G }, dur: run, ease: k === 2 ? 'in' : 'out', anticipate: k === 2 ? 0 : 2 + k, arc: [0, 3, 0][k] },
  ]
  const fx: Fx[] = [{ at: go + 0.02, kind: 'puff', x: fromX + 0.3 * S, y: 76, n: 3 + 2 * k, dur: 0.35 }]
  const cues: Cue[] = [
    { at, sfx: k === 2 ? 'gulp' : 'blip' },
    { at: go, sfx: 'whoosh' },
    { at: bite, sfx: 'clink' },
  ]
  return { moves, fx, cues, go, bite, run }
}

/**
 * 沿著 fn(p)（p 從 0 到 1）走的路線，切成 n 段很短的直線 moveTo。
 * 邊轉邊移動的角色用這個：一段超過 6 格引擎會自動加「身體往前歪」，配上旋轉會把圖斜拉成橢圓。
 */
function path(actor: string, t0: number, t1: number, n: number, fn: (p: number) => Vec): Move[] {
  const d = (t1 - t0) / n
  return Array.from({ length: n }, (_, i) => ({ at: t0 + i * d, actor, do: 'moveTo' as const, to: fn((i + 1) / n), dur: d, ease: 'linear' as const }))
}
const lerp = (a: number, b: number, p: number) => a + (b - a) * p

/** 蝴蝶拍翅膀：一下一下變窄（squash 負的是拉高變窄） */
function flutter(from: number, to: number): Move[] {
  const out: Move[] = []
  for (let t = from; t < to; t += 0.16) out.push({ at: t, actor: 'bf', do: 'squash', amount: -0.35, dur: 0.12 })
  return out
}

// ① 出場：三頭犬坐在神殿大門前守門（中間裝兇、左邊打瞌睡、右邊吐舌頭看蝴蝶），小偷背著布袋踮腳溜進來
// ② 第一次
const l1 = lunge(0.95, 0, DX, DX - 14, 0.32)
const YANK1 = l1.bite + 0.02
const SIT1 = YANK1 + 0.26
const STEP1 = SIT1 + 0.42
// ③ 第二次
const UP2 = STEP1 + 0.36
const l2 = lunge(UP2, 1, DX + 6, DX - 26, 0.3)
const SPIN2 = l2.bite + 0.02
const FLAT2 = SPIN2 + 0.62
const STEP2 = FLAT2 + 0.36
const DX2 = DX + 4 // 轉完停的位置
// ④ 停一拍：跳起來、三顆頭一起瞪，一步一步壓低逼過去，小偷一步一步往後退 → 掏出骨頭 → 三顆頭一起眼睛變星星 → 往後一丟
const UP3 = STEP2 + 0.28
const ADV1 = UP3 + 0.3 // 往前踏一步
const LOW = UP3 + 0.55 // 壓低身體
const ADV2 = UP3 + 0.72 // 再踏一步
const ADV3 = UP3 + 0.95 // 再往前蹭一點
const IDEA = UP3 + 1.06
const BONE_UP = UP3 + 1.22
const DXA = DX2 - 10 // 逼到這裡
const TX = 72 // 小偷原本停的地方
const TX2 = TX - 10 // 被逼退到這裡
const THROW = BONE_UP + 0.5
const l3 = lunge(BONE_UP + 0.08, 2, DXA, DOG3, THROW + 0.12 - (BONE_UP + 0.08))
// 衝過去的路上正面撞到小偷：chomp 的左緣（x − 0.451 × size）碰到小偷的右緣（scared 翻面朝右：x + 0.281 × SB）
const GAP = DXA - (TX2 + 0.281 * SB + 0.451 * S)
const CONTACT = l3.go + l3.run * Math.cbrt(GAP / (DXA - DOG3)) // ease 'in' 是 p³
const LAND_T = CONTACT + 0.36
const FLY_H = 18 // 被撞上天多高
const TX3 = 86 // 小偷從牠頭上翻過去，跌坐在這裡（門那一邊，離搶骨頭的地方遠一點）
// 搶骨頭：chomp 一起咬住 → tug 往左扯 → 翻面 tug 往右扯 → gnaw 三顆一起坐下來啃 → 砰！打結
const BITE = l3.bite
const PULL1 = BITE + 0.32
const PULL2 = BITE + 0.62
const CHEW = BITE + 0.92
const KNOT = BITE + 1.25
const BONE_HAND: Vec = { x: TX2 + 0.32 * SB, y: GB - 12 } // 舉在小偷頭的右上方
// ⑤ 反轉：小偷大搖大擺走向大門，打結的三頭犬倒下來縮成毛球滾過去
const STROLL = KNOT + 0.3
const STROLL_TO = 110
const TOPPLE = KNOT + 0.65
const ROLL = TOPPLE + 0.12
const ROLL_X = STROLL_TO - 0.273 * SB - BALL_D / 2 - 1 // 毛球碰到小偷背後時的球心 x
const STRIKE = ROLL + 0.6
const SACK_X = 119
const LAND_SACK = STRIKE + 0.5
const SHOW = STRIKE + 0.25
const SHOW_X = ROLL_X - 2
const SHOW_K = 1.1
// 亮相放大是以圖的中心放大：往上挪一點，腳才不會陷進地板
const SHOW_Y = G - 0.461 * S * (SHOW_K - 1)
// 亮相站定、鏡頭推到最近（STRIKE + 0.65）那一刻才唸名字；唸完（1.34 秒）再停 0.8 秒
const SAY = STRIKE + 0.7

export default scene({
  duration: Math.round((SAY + 1.34 + 0.8) * 100) / 100,
  bg: { top: '#3E95E0', bottom: '#CBE9FF', floor: '#E4C489', scenery: 'hills' },
  actors: [
    { id: 'col', emoji: 'prop:column', x: CX, y: 77 - 0.42 * CS, size: CS },
    { id: 'gate', emoji: 'prop:temple-gate', x: GX, y: 77 - 0.42 * GS, size: GS },
    { id: 'thief', emoji: T('sneaksack'), x: -16, y: GB, size: SB, flip: true },
    { id: 'dog', emoji: H('guard'), x: DX, y: G, size: S },
    { id: 'bone', emoji: 'prop:big-bone', x: 0, y: 0, size: BS, hidden: true, float: true, pivot: 'center' },
    { id: 'bf', emoji: 'prop:butterfly', x: 168, y: 18, size: BF, float: true },
  ],
  moves: [
    // ① 小偷踮腳溜進來；三頭犬挺胸守門，蝴蝶飛到右邊那顆頭前面
    { at: 0.05, actor: 'thief', do: 'moveTo', to: { x: 54, y: GB }, dur: 0.95, ease: 'out' },
    { at: 0.12, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.35 },
    { at: 0.5, actor: 'dog', do: 'tilt', amount: 4, dur: 0.4 },
    { at: 0.05, actor: 'bf', do: 'moveTo', to: BF_AT, dur: 0.75, arc: -6 },
    { at: 0.85, actor: 'bf', do: 'moveTo', to: { x: BF_AT.x - 5, y: BF_AT.y + 5 }, dur: 0.45, arc: 3 },
    ...flutter(0.05, 3.3),

    // ② 第一次：中間那顆頭一瞪、撲過去——被另外兩顆扯回來，一屁股坐地，頭昏得左右晃
    { at: l1.go - 0.18, actor: 'thief', do: 'swap', emoji: T('freeze') },
    { at: l1.go - 0.18, actor: 'thief', do: 'shake', amount: 0.5, dur: 0.5 },
    ...l1.moves,
    { at: l1.go, actor: 'bf', do: 'moveTo', to: { x: 122, y: 38 }, dur: 0.2 }, // 右邊那顆頭往右上看的就是牠
    { at: YANK1, actor: 'dog', do: 'moveTo', to: { x: DX + 6, y: G }, dur: 0.24, ease: 'out' },
    { at: YANK1, actor: 'dog', do: 'shake', amount: 0.8, dur: 0.3 },
    { at: YANK1, actor: 'bf', do: 'moveTo', to: { x: BF_AT.x + 6, y: BF_AT.y - 6 }, dur: 0.3 },
    { at: SIT1, actor: 'dog', do: 'swap', emoji: H('dizzy') },
    { at: SIT1 + 0.12, actor: 'dog', do: 'tilt', amount: -8, dur: 0.3 },
    { at: SIT1 + 0.42, actor: 'dog', do: 'tilt', amount: 7, dur: 0.3 },
    { at: STEP1 + 0.08, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 },
    { at: SIT1 + 0.08, actor: 'thief', do: 'swap', emoji: T('snicker') },
    { at: SIT1 + 0.1, actor: 'thief', do: 'hop', amount: 2, dur: 0.18 },
    { at: SIT1 + 0.22, actor: 'thief', do: 'tilt', amount: 6, dur: 0.22 },
    // 踮腳再靠近一步；蝴蝶又飄回右邊那顆頭前面
    { at: STEP1, actor: 'thief', do: 'swap', emoji: T('sneaksack') },
    { at: STEP1, actor: 'thief', do: 'moveTo', to: { x: 63, y: GB }, dur: 0.34 },
    { at: STEP1, actor: 'bf', do: 'moveTo', to: BF_AT, dur: 0.55, arc: 4 },

    // ③ 第二次：撲得更遠——被扯得飛起來在半空翻一圈，啪地趴扁，蝴蝶嚇飛了
    { at: UP2, actor: 'thief', do: 'swap', emoji: T('whistle') },
    ...l2.moves,
    { at: l2.go, actor: 'bf', do: 'moveTo', to: { x: 118, y: 36 }, dur: 0.2 },
    { at: l2.go, actor: 'thief', do: 'swap', emoji: T('freeze') },
    { at: l2.go, actor: 'thief', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: SPIN2, actor: 'dog', do: 'rotateTo', amount: 360, dur: FLAT2 - SPIN2, ease: 'linear', pivot: 'center' },
    // 跳的高度寫在路線裡：hop 會被後面才開始的 moveTo 蓋掉
    ...path('dog', SPIN2, FLAT2, 16, (p) => ({ x: lerp(DX - 26, DX2, p), y: G - 44 * p * (1 - p) })),
    { at: SPIN2, actor: 'bf', do: 'moveTo', to: { x: 175, y: -12 }, dur: 0.6, ease: 'in' },
    { at: FLAT2, actor: 'dog', do: 'swap', emoji: H('flat') },
    { at: FLAT2, actor: 'dog', do: 'squash', amount: 0.17, dur: 0.16 },
    { at: FLAT2 + 0.16, actor: 'dog', do: 'hop', amount: 1.8, dur: 0.22 },
    { at: FLAT2 + 0.38, actor: 'dog', do: 'squash', amount: 0.07, dur: 0.2 },
    { at: FLAT2 + 0.1, actor: 'thief', do: 'swap', emoji: T('snicker') },
    { at: FLAT2 + 0.1, actor: 'thief', do: 'hop', amount: 3, dur: 0.2 },
    { at: FLAT2 + 0.3, actor: 'thief', do: 'hop', amount: 2, dur: 0.16 },
    { at: STEP2, actor: 'thief', do: 'swap', emoji: T('sneaksack') },
    { at: STEP2, actor: 'thief', do: 'moveTo', to: { x: TX, y: GB }, dur: 0.28 },

    // ④ 停一拍：三頭犬跳起來，三顆頭一起瞪——往前踏一步、壓低、再踏一步；小偷被逼得一步一步往後退
    { at: UP3, actor: 'dog', do: 'swap', emoji: H('angry') },
    { at: UP3, actor: 'dog', do: 'hop', amount: 4, dur: 0.24 },
    { at: ADV1, actor: 'dog', do: 'moveTo', to: { x: DX2 - 5, y: G }, dur: 0.22, ease: 'out' },
    { at: LOW, actor: 'dog', do: 'swap', emoji: H('sneak') },
    { at: ADV2, actor: 'dog', do: 'moveTo', to: { x: DXA + 3, y: G }, dur: 0.2, ease: 'out' },
    { at: ADV3, actor: 'dog', do: 'moveTo', to: { x: DXA, y: G }, dur: 0.18, ease: 'out' },
    { at: ADV3, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.25 }, // 再壓低一點：要撲了
    { at: ADV3 + 0.2, actor: 'dog', do: 'shake', amount: 0.4, dur: BONE_UP - ADV3 - 0.12 },
    { at: UP3 + 0.05, actor: 'thief', do: 'swap', emoji: T('freeze') },
    { at: UP3 + 0.05, actor: 'thief', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: ADV1 + 0.04, actor: 'thief', do: 'moveTo', to: { x: TX - 5, y: GB }, dur: 0.22, ease: 'out' },
    { at: LOW, actor: 'thief', do: 'swap', emoji: T('scared') },
    { at: ADV2 + 0.04, actor: 'thief', do: 'moveTo', to: { x: TX2 + 3, y: GB }, dur: 0.2, ease: 'out' },
    { at: ADV3 + 0.03, actor: 'thief', do: 'moveTo', to: { x: TX2, y: GB }, dur: 0.18, ease: 'out' },
    { at: IDEA, actor: 'thief', do: 'swap', emoji: T('snicker') },
    { at: IDEA, actor: 'thief', do: 'tilt', amount: 6, dur: 0.2 },
    // show 那張舉起來的手在圖的 u 0.2、v 0.45（翻面朝右）：骨頭舉在手上、頭的右上方，緊緊貼在三頭犬的鼻子前面
    { at: BONE_UP, actor: 'thief', do: 'swap', emoji: T('show') },
    { at: BONE_UP, actor: 'bone', do: 'moveTo', to: BONE_HAND, dur: 0.01 },
    { at: BONE_UP + 0.01, actor: 'bone', do: 'pop', dur: 0.28 },
    { at: BONE_UP + 0.28, actor: 'bone', do: 'tilt', amount: 12, dur: 0.2 },
    { at: BONE_UP + 0.28, actor: 'thief', do: 'tilt', amount: -4, dur: 0.2 },
    ...l3.moves.slice(0, 2), // 三顆頭眼睛一起變成星星
    { at: BONE_UP + 0.3, actor: 'dog', do: 'shake', amount: 0.5, dur: THROW - BONE_UP - 0.3 },
    // 往後一丟——回頭一看，三頭犬衝過來了
    { at: THROW, actor: 'thief', do: 'flip' },
    { at: THROW, actor: 'bone', do: 'moveTo', to: boneChomp(DOG3), dur: BITE - THROW, arc: 16, ease: 'linear' },
    { at: THROW, actor: 'bone', do: 'rotateTo', amount: -720, dur: BITE - THROW, ease: 'linear' },
    { at: THROW + 0.15, actor: 'thief', do: 'flip' },
    { at: THROW + 0.15, actor: 'thief', do: 'swap', emoji: T('scared') },
    ...l3.moves.slice(2),
    // 碰！正面撞上：小偷被撞上天、從牠頭上翻過去，跌坐在門那一邊（轉著飛的用短路線，才不會被拉歪）
    { at: CONTACT, actor: 'thief', do: 'swap', emoji: T('flail') },
    // 一撞就往上彈（高度先衝上去）：下一格就看得到他飛在頭上，不是被身體穿過去
    ...path('thief', CONTACT, LAND_T, 8, (p) => ({ x: lerp(TX2, TX3, p), y: GB - FLY_H * Math.sqrt(Math.sin(Math.PI * p)) })),
    { at: CONTACT, actor: 'thief', do: 'spin', dur: LAND_T - CONTACT, ease: 'linear', pivot: 'center' },
    { at: LAND_T, actor: 'thief', do: 'swap', emoji: T('dizzy') },
    { at: LAND_T, actor: 'thief', do: 'flip' }, // 轉過來看三頭犬
    // 搶骨頭：三張嘴一起咬住（chomp）
    { at: BITE, actor: 'dog', do: 'shake', amount: 0.8, dur: 0.25 },
    // 中間那顆往左上扯，身體被拉回來（tug）
    { at: PULL1, actor: 'dog', do: 'swap', emoji: H('tug') },
    { at: PULL1, actor: 'dog', do: 'moveTo', to: { x: DOG3 + 4, y: G }, dur: 0.12, ease: 'back' },
    { at: PULL1, actor: 'dog', do: 'shake', amount: 1, dur: 0.28 },
    { at: PULL1, actor: 'bone', do: 'moveTo', to: boneTugL(DOG3 + 4), dur: 0.08 },
    { at: PULL1, actor: 'bone', do: 'rotateTo', amount: TUG_DEG, dur: 0.08 }, // rotateTo 是再多轉幾度（累加）
    { at: PULL1 + 0.08, actor: 'bone', do: 'shake', amount: 1.2, dur: 0.2 },
    // 整隻被扯得轉過去，換往右扯（翻面的 tug）
    { at: PULL2, actor: 'dog', do: 'flip' },
    { at: PULL2, actor: 'dog', do: 'moveTo', to: { x: DOG3 - 2, y: G }, dur: 0.12, ease: 'back' },
    { at: PULL2, actor: 'dog', do: 'shake', amount: 1, dur: 0.28 },
    { at: PULL2, actor: 'bone', do: 'moveTo', to: boneTugR(DOG3 - 2), dur: 0.08 },
    { at: PULL2, actor: 'bone', do: 'rotateTo', amount: -2 * TUG_DEG, dur: 0.08 },
    { at: PULL2 + 0.08, actor: 'bone', do: 'shake', amount: 1.2, dur: 0.2 },
    // 三顆一起坐下來、搶著啃（gnaw）
    { at: CHEW, actor: 'dog', do: 'flip' },
    { at: CHEW, actor: 'dog', do: 'swap', emoji: H('gnaw') },
    { at: CHEW, actor: 'dog', do: 'moveTo', to: { x: DOG3, y: G }, dur: 0.1 },
    { at: CHEW, actor: 'bone', do: 'moveTo', to: boneGnaw(DOG3), dur: 0.08 },
    { at: CHEW, actor: 'bone', do: 'rotateTo', amount: TUG_DEG, dur: 0.08 },
    { at: CHEW + 0.1, actor: 'dog', do: 'shake', amount: 1.4, dur: KNOT - CHEW - 0.1 },
    { at: CHEW + 0.1, actor: 'bone', do: 'shake', amount: 1.4, dur: KNOT - CHEW - 0.1 },
    { at: CHEW + 0.12, actor: 'dog', do: 'tilt', amount: 8, dur: 0.14 },
    // 小偷在旁邊搓手偷笑
    { at: BITE + 0.55, actor: 'thief', do: 'swap', emoji: T('laugh') },
    { at: BITE + 0.55, actor: 'thief', do: 'shake', amount: 0.5, dur: 0.35 },
    { at: BITE + 0.95, actor: 'thief', do: 'swap', emoji: T('snicker') },
    { at: BITE + 0.95, actor: 'thief', do: 'hop', amount: 1.5, dur: 0.18 },
    // 砰！三條脖子打結，骨頭從煙裡飛走了
    { at: KNOT, actor: 'dog', do: 'swap', emoji: H('knot') },
    { at: KNOT, actor: 'bone', do: 'moveTo', to: { x: -14, y: 6 }, dur: 0.4, ease: 'out' },
    { at: KNOT, actor: 'bone', do: 'rotateTo', amount: -540, dur: 0.4 },
    { at: KNOT + 0.08, actor: 'thief', do: 'swap', emoji: T('laugh') },
    { at: KNOT + 0.08, actor: 'thief', do: 'hop', amount: 2, dur: 0.2 },

    // ⑤ 反轉：小偷吹著口哨大搖大擺走向大門……打結的三頭犬晃一晃、倒下來縮成毛球，一路滾過去
    { at: STROLL, actor: 'thief', do: 'flip' },
    { at: STROLL, actor: 'thief', do: 'swap', emoji: T('whistle') },
    { at: STROLL, actor: 'thief', do: 'moveTo', to: { x: STROLL_TO, y: GB }, dur: STRIKE - STROLL - 0.05, ease: 'out' },
    { at: KNOT + 0.25, actor: 'dog', do: 'tilt', amount: 8, dur: 0.2 },
    { at: KNOT + 0.45, actor: 'dog', do: 'tilt', amount: -8, dur: 0.2 },
    { at: TOPPLE, actor: 'dog', do: 'swap', emoji: H('ball') },
    { at: TOPPLE, actor: 'dog', do: 'squash', amount: 0.15, dur: 0.12 },
    ...path('dog', ROLL, STRIKE, 10, (p) => {
      const th = 2 * Math.PI * p // 跟 spin 一樣等速轉一圈
      return { x: lerp(DOG3, ROLL_X, p), y: G + BALL_OFF * (1 - Math.cos(th)) }
    }),
    { at: ROLL, actor: 'dog', do: 'spin', dur: STRIKE - ROLL, ease: 'linear', pivot: 'center' },
    // 碰！小偷被撞上天、轉一圈，掉進自己的布袋
    { at: STRIKE, actor: 'thief', do: 'swap', emoji: T('splat') },
    ...path('thief', STRIKE, LAND_SACK, 6, (p) => ({ x: lerp(STROLL_TO, SACK_X, p), y: GB - 14 * Math.sin(Math.PI * p) })),
    { at: STRIKE, actor: 'thief', do: 'spin', dur: LAND_SACK - STRIKE, ease: 'linear', pivot: 'center' },
    { at: LAND_SACK, actor: 'thief', do: 'swap', emoji: T('insack') },
    { at: LAND_SACK, actor: 'thief', do: 'flip' },
    // 布袋裡的小偷：晃一下、抖一下、探一下頭
    { at: LAND_SACK + 0.4, actor: 'thief', do: 'tilt', amount: 8, dur: 0.4 },
    { at: SAY + 1.0, actor: 'thief', do: 'shake', amount: 0.6, dur: 0.3 },
    { at: SAY + 1.65, actor: 'thief', do: 'hop', amount: 1.5, dur: 0.2 },
    // 毛球彈回來一點，啵地彈開：三顆頭一起大笑亮相
    { at: STRIKE, actor: 'dog', do: 'moveTo', to: { x: SHOW_X, y: G }, dur: 0.2, ease: 'out', arc: 3 },
    { at: SHOW, actor: 'dog', do: 'swap', emoji: H('show') },
    { at: SHOW, actor: 'dog', do: 'scaleTo', amount: SHOW_K, dur: 0.3, ease: 'back' },
    { at: SHOW, actor: 'dog', do: 'moveTo', to: { x: SHOW_X, y: SHOW_Y }, dur: 0.3, ease: 'back' },
    // 站著亮相也一直有小動作（每一拍不超過 0.5 秒沒動）
    { at: SAY + 0.45, actor: 'dog', do: 'tilt', amount: -5, dur: 0.35 },
    { at: SAY + 0.95, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: SAY + 1.4, actor: 'dog', do: 'tilt', amount: 4, dur: 0.35 },
    { at: SAY + 1.85, actor: 'dog', do: 'squash', amount: 0.06, dur: 0.25 },
  ],
  fx: [
    { at: 0.2, kind: 'zzz', actor: 'dog', dx: -12, dur: 0.75 },
    ...l1.fx,
    { at: l1.go, kind: 'zzz', actor: 'dog', dx: -16, dy: 8, dur: 0.4 },
    { at: SIT1, kind: 'dizzy', actor: 'dog', dur: STEP1 - SIT1 + 0.3 },
    ...l2.fx,
    { at: l2.go, kind: 'zzz', actor: 'dog', dx: -16, dy: 8, dur: 0.4 },
    { at: FLAT2, kind: 'puff', actor: 'dog', n: 6, dur: 0.45 },
    { at: FLAT2 + 0.05, kind: 'dizzy', actor: 'dog', dur: UP3 - FLAT2 - 0.05 },
    { at: ADV1, kind: 'puff', x: DX2 - 5 - 0.3 * S, y: 76, n: 3, dur: 0.3 },
    { at: ADV2, kind: 'puff', x: DXA - 0.3 * S, y: 76, n: 3, dur: 0.3 },
    { at: LOW, kind: 'sweat', actor: 'thief', dur: 0.45 },
    { at: BONE_UP, kind: 'burst', ...BONE_HAND, emoji: '✨', n: 6, dur: 0.45, scale: 0.9 },
    ...l3.fx,
    { at: CONTACT, kind: 'burst', x: TX2 + 0.281 * SB, y: GB - 2, emoji: '💥', n: 1, dur: 0.25, scale: 1.1 },
    { at: LAND_T, kind: 'puff', x: TX3, y: 76, n: 4, dur: 0.35 },
    { at: LAND_T, kind: 'dizzy', actor: 'thief', dur: BITE + 0.55 - LAND_T },
    { at: BITE, kind: 'puff', x: DOG3, y: 76, n: 5, dur: 0.4 },
    { at: CHEW, kind: 'puff', x: DOG3, y: 76, n: 6, dur: 0.4 },
    { at: KNOT - 0.04, kind: 'burst', actor: 'dog', emoji: 'prop:smoke', n: 1, dur: 0.35, scale: 2.6 },
    { at: STRIKE, kind: 'burst', x: ROLL_X + BALL_D / 2, y: G - 2, emoji: '💥', n: 1, dur: 0.3, scale: 1.4 },
    { at: LAND_SACK, kind: 'puff', x: SACK_X, y: 76, n: 5, dur: 0.4 },
    { at: SHOW + 0.05, kind: 'burst', actor: 'dog', emoji: '✨', n: 10, dy: -12, dur: 0.9, scale: 1.4 },
    { at: SHOW + 0.35, kind: 'burst', actor: 'dog', emoji: '🎉', n: 7, dy: -14, dur: 0.9, scale: 1.3 },
    // 亮相停住時星星一閃一閃
    { at: SAY + 0.7, kind: 'burst', actor: 'dog', emoji: '✨', n: 4, dy: -10, dur: 0.6, scale: 1 },
    { at: SAY + 1.5, kind: 'burst', actor: 'dog', emoji: '✨', n: 4, dy: -10, dur: 0.6, scale: 1 },
  ],
  camera: [
    // ① 神殿大門、守門的三頭犬、溜進來的小偷
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.18, to: aim({ x: 80, y: 47 }, 1.18) },
    // ②③ 推近：小偷和三頭犬
    { at: 0.85, dur: 0.35, do: 'zoom', amount: 1.39, to: aim({ x: 94, y: 52 }, 1.39) },
    { at: l1.bite, dur: 0.25, do: 'punch', amount: 0.05, to: { x: DX - 16, y: 56 } },
    { at: SIT1, dur: 0.25, do: 'shake', amount: 0.5 },
    { at: l2.go, dur: 0.32, do: 'zoom', amount: 1.33, to: aim({ x: 89, y: 49 }, 1.33) },
    { at: FLAT2, dur: 0.18, do: 'shake', amount: 0.65 },
    // ④ 停一拍：一步一步逼過去，推近一點
    { at: UP3, dur: 0.35, do: 'zoom', amount: 1.6, to: aim({ x: 90, y: 55 }, 1.6) },
    // 丟骨頭、衝過去撞飛小偷：退開，整段都在畫面裡
    { at: THROW - 0.05, dur: 0.35, do: 'zoom', amount: 1.4, to: aim({ x: 72, y: 52 }, 1.4) },
    { at: CONTACT, dur: 0.2, do: 'shake', amount: 0.8 },
    // 搶骨頭：一咬住就推近，三頭犬佔畫面一半以上，旁邊看得到搓手偷笑的小偷（小偷這時已經快落地，不會被畫面頂端切掉）
    { at: BITE - 0.02, dur: 0.22, do: 'zoom', amount: 1.6, to: aim({ x: 58, y: 56 }, 1.6) },
    { at: BITE, dur: 0.2, do: 'punch', amount: 0.05, to: { x: DOG3, y: 60 } },
    { at: KNOT, dur: 0.35, do: 'shake', amount: 0.9 },
    // ⑤ 小偷走向大門、毛球滾過去
    { at: KNOT + 0.2, dur: 0.45, do: 'zoom', amount: 1.28, to: aim({ x: 72, y: 52 }, 1.28) },
    // 毛球滾過去：鏡頭跟著往右帶一點
    { at: ROLL, dur: STRIKE - ROLL, do: 'zoom', amount: 1.28, to: aim({ x: 80, y: 52 }, 1.28) },
    { at: STRIKE, dur: 0.3, do: 'punch', amount: 0.08, to: { x: STROLL_TO - 6, y: 58 } },
    { at: STRIKE, dur: 0.4, do: 'shake', amount: 1.4 },
    // 亮相：推到三頭犬和布袋，推完才唸名字
    { at: STRIKE + 0.25, dur: 0.4, do: 'zoom', amount: 1.55, to: aim({ x: 98, y: 54 }, 1.55) },
  ],
  lights: [
    { at: STRIKE, dur: 0.05, level: -0.25 },
    { at: STRIKE + 0.05, dur: 0.3, level: 0 },
    { at: SHOW, dur: 0.05, level: -0.25 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    { at: 0.1, sfx: 'tap' },
    { at: 0.5, sfx: 'tap' },
    ...l1.cues,
    { at: YANK1, sfx: 'boing' },
    { at: SIT1, sfx: 'plop' },
    { at: STEP1, sfx: 'tap' },
    { at: UP2, sfx: 'toot' },
    ...l2.cues,
    { at: SPIN2, sfx: 'boing' },
    { at: FLAT2, sfx: 'bonk' },
    { at: FLAT2 + 0.38, sfx: 'tap' },
    { at: STEP2, sfx: 'tap' },
    { at: UP3, sfx: 'boing' },
    { at: ADV1, sfx: 'tap' },
    { at: ADV2, sfx: 'tap' },
    { at: BONE_UP, sfx: 'poof' },
    ...l3.cues,
    { at: THROW, sfx: 'whoosh' },
    { at: CONTACT, sfx: 'bonk' },
    { at: LAND_T, sfx: 'plop' },
    { at: PULL1, sfx: 'boing' },
    { at: PULL2, sfx: 'boing' },
    { at: CHEW, sfx: 'rumble' },
    { at: KNOT, sfx: 'poof' },
    { at: STROLL, sfx: 'toot' },
    { at: TOPPLE, sfx: 'boing' },
    { at: ROLL, sfx: 'rumble' },
    { at: STRIKE, sfx: 'bonk' },
    { at: LAND_SACK, sfx: 'plop' },
    { at: SHOW, sfx: 'cheer' },
    { at: SAY, say: '三頭犬' },
  ],
})
