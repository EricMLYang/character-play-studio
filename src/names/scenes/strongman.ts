// 演的是字面意思：大力＋士——力氣好大的人。老派馬戲團的大力士，什麼都舉得起來，卻被一根羽毛壓扁（hero:strongman，自家畫的原創造型，不是任何作品的角色）。
import { castScale, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'
import { pressStack } from '../../anim/helpers'

// 主軸笑點（一句話）：大力士單手把東西舉過頭給大家看，天上掉下來的東西一次比一次重，他一次比一次輕鬆——最後一根羽毛就把他壓扁了。
// 同一個「天上咻地掉下一樣東西 → 咚！疊在他舉著的那一疊上面 → 他動都不動」做三次，只有東西越來越大、他越來越不當一回事：
// 開場他先秀二頭肌、深蹲抓槓，單手把大槓鈴舉過頭（第一次：槓鈴）；
// 一台汽車掉下來疊在槓鈴上，咚！他動都不動、還挑眉（第二次：汽車）；
// 一頭大象掉下來站在車頂，咚咚！畫面震得最兇，他乾脆換兩手撐著、張大嘴打哈欠（第三次：大象）。
// 停一拍：一根小小的羽毛從天上左右飄啊飄，輕輕落在大象頭上——他的臉一下子漲紅、小短腿抖個不停……啪！整個人被壓扁在地上，槓鈴壓成 V 字。
// 反轉：忍者小老鼠走過來，一隻拳頭就把槓鈴、汽車、大象（連羽毛）一整疊舉起來，輕鬆走開；
// 大力士彈起來看到小老鼠，嚇得跳起來抱住自己（他最怕老鼠）——馬上又挺胸，硬要秀雙手二頭肌亮相：「大力士」。
const S = 40 // 大力士的 size（refFill 0.88：站姿身高約佔圖的八成，size 40 時高約 32）
const X = 96 // 他一直站在這裡
const G = 77 - 0.42 * S // 站在地上的 y
/** 大力士圖上的一點（u、v 是 512 畫布上的比例）換成舞台座標 */
const on = (u: number, v: number): Vec => ({ x: X + (u - 0.5) * S, y: 77 + (v - 0.92) * S })
const P = 24 // 槓鈴（barbell 與 barbell-bent 同一個比例）
const C = 20 // 汽車
const E = 17 // 大象
const F = 9 // 羽毛（再小在全景裡看不到）
const M = 17 // 小老鼠
/** 引擎會把小角色放大（castScale）：疊東西要照畫出來的大小算。槓鈴、車、大象都 float（以中心放大，位置才算得準） */
const eff = (size: number) => size * castScale(size)
const Pe = eff(P)
const Ce = eff(C)
const Ee = eff(E)
const Me = eff(M)
const MG = 77 - 0.42 * M

// 疊起來的位置：槓鈴（actor 的 y）定了，車和大象照圖的內容範圍（src/anim/props.ts）一層一層往上疊
/** 槓鈴的鐵槓在圖的 v 0.79：鐵槓放在 y 上時，槓鈴的 actor y */
const barOn = (y: number) => y - 0.29 * Pe
/** 槓鈴（直的）兩顆鐵球的頂 */
const ballTop = (by: number) => by + (0.623 - 0.5) * Pe
/** 壓彎的槓鈴：V 的尖在 y 上時的 actor y；兩顆鐵球的頂 */
const bentOn = (y: number) => y - 0.461 * Pe
const bentTop = (by: number) => by + (0.447 - 0.5) * Pe
/** 車輪踩在 y 上的車；大象踩在車頂上 */
const carOn = (y: number) => y - 0.461 * Ce + 0.5
const roofOf = (cy: number) => cy + (0.332 - 0.5) * Ce
const eleOn = (y: number) => y - 0.461 * Ee + 0.6
/** 大象頭頂（羽毛落的地方，圖的 u 0.37、v 0.2） */
const headOf = (ex: number, ey: number): Vec => ({ x: ex + (0.37 - 0.5) * Ee, y: ey + (0.2 - 0.5) * Ee - 0.25 * eff(F) })

type Stack = { x: number; bar: number; car: number; ele: number }
/** 直的槓鈴：鐵槓在 (x, y) */
function straight(x: number, y: number): Stack {
  const bar = barOn(y)
  const car = carOn(ballTop(bar))
  return { x, bar, car, ele: eleOn(roofOf(car)) }
}
/** 壓彎的槓鈴：V 的尖在 (x, y) */
function bent(x: number, y: number): Stack {
  const bar = bentOn(y)
  const car = carOn(bentTop(bar))
  return { x, bar, car, ele: eleOn(roofOf(car)) }
}
/** 一整疊一起移動（槓鈴、車、大象，羽毛另外跟） */
function carry(at: number, s: Stack, dur: number, ease: Move['ease'] = 'inOut'): Move[] {
  return [
    { at, actor: 'bar', do: 'moveTo', to: { x: s.x, y: s.bar }, dur, ease },
    { at, actor: 'car', do: 'moveTo', to: { x: s.x, y: s.car }, dur, ease },
    { at, actor: 'ele', do: 'moveTo', to: { x: s.x, y: s.ele }, dur, ease },
  ]
}

const PALM1 = on(0.28, 0.2) // 單手（press）托著的手掌
const PALM2 = on(0.5, 0.205) // 雙手（easy／strain）撐著的中間
const ON_FLOOR = { x: X - 1, y: 73.2 } // 地上的槓鈴（鐵球踩地，鐵槓在他深蹲的拳頭高度）
const ONE = straight(PALM1.x, PALM1.y)
const TWO = straight(PALM2.x, PALM2.y)
const FLAT = bent(X + 2, 77 + (0.71 - 0.92) * S) // 壓扁在地上：V 的尖壓在他背上
const MX1 = X + 6 // 小老鼠伸拳的地方（面向左、沒翻面時，拳頭在圖的 u 0.29、v 0.17）
const FIST = (mx: number): Vec => ({ x: mx + (0.29 - 0.5) * Me, y: 77 + (0.19 - 0.92) * Me })
const MX2 = 54 // 小老鼠扛著一整疊走到這裡
const LIFTED = (mx: number) => bent(FIST(mx).x, FIST(mx).y - 0.5)
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸：一樣東西從天上「咻」地掉下來（fall 秒），「咚」地疊上去。k 是第幾次（0 汽車、1 大象）：越後面越重、震得越兇。
 * 他每次都只被壓得往下沉一點點就彈回來（pressStack 讓上面那疊一起沉）。
 */
function thud(p: number, k: number, ids: string[]) {
  const moves: Move[] = [
    { at: p, actor: 'sm', do: 'squash', amount: 0.05 + 0.03 * k, dur: 0.22 },
    ...pressStack(p, 0.22, 0.05 + 0.03 * k, S, ids),
  ]
  return {
    moves,
    fx: [
      { at: p, kind: 'puff' as const, x: X, y: 76, n: 4 + 4 * k, dur: 0.45 + 0.1 * k },
      { at: p, kind: 'burst' as const, actor: ids[ids.length - 1], emoji: '💥', n: 1, dur: 0.3, scale: 0.8 + 0.4 * k },
    ],
    camera: [
      { at: p, dur: 0.3, do: 'shake' as const, amount: 0.8 + 0.7 * k },
      { at: p, dur: 0.3, do: 'punch' as const, amount: 0.04 + 0.03 * k, to: { x: X, y: 40 } },
    ],
    cues: [{ at: p, sfx: 'bonk' as const }, { at: p + 0.05, sfx: 'rumble' as const }],
  }
}

const FLEX = 0.12 // 開場秀二頭肌
const SQUAT = 0.95 // 深蹲抓槓
const LIFT = 1.35 // 單手舉過頭
const DROP1 = 2.75 // 汽車咚
const DROP2 = 4.2 // 大象咚
const YAWN = 4.6 // 換兩手、打哈欠
const FEATHER = 5.4 // 羽毛出現
const LAND = 6.55 // 羽毛落在大象頭上
const STRAIN = 6.85 // 臉漲紅、腿發抖
const CRUSH = 7.45 // 啪！壓扁
const MOUSE = 8.0 // 小老鼠走進來
const RAISE = 8.85 // 一隻拳頭舉起一整疊
const WALK = 9.1 // 扛著走開
const POP = 9.55 // 大力士彈起來
const EEK = 9.85 // 看到老鼠嚇一跳
const SHOW = 10.45 // 硬要亮相
const t1 = thud(DROP1, 0, ['bar', 'car'])
const t2 = thud(DROP2, 1, ['bar', 'car', 'ele'])
const HEAD1 = headOf(TWO.x, TWO.ele)
const HEAD2 = headOf(FLAT.x, FLAT.ele)
const HEAD3 = (mx: number) => headOf(LIFTED(mx).x, LIFTED(mx).ele)

export default scene({
  duration: SHOW + 1.4,
  bg: { top: '#5C4FA8', bottom: '#F9C98B', floor: '#D9A066', scenery: 'track' },
  actors: [
    { id: 'tent', emoji: 'prop:circus-tent', x: 143, y: 77 - 0.42 * 36, size: 36 },
    { id: 'drum', emoji: 'prop:circus-drum', x: 20, y: 77 - 0.42 * 18, size: 18 },
    { id: 'flags', emoji: 'prop:bunting', x: 122, y: 14, size: 30, float: true },
    { id: 'sm', emoji: 'hero:strongman/idle', x: X, y: G, size: S },
    { id: 'mouse', emoji: 'hero:mouse/walk', x: -14, y: MG, size: M, flip: true },
    { id: 'bar', emoji: 'prop:barbell', x: ON_FLOOR.x, y: barOn(ON_FLOOR.y), size: P, float: true },
    { id: 'car', emoji: 'prop:car-blue', x: ONE.x, y: -24, size: C, float: true },
    { id: 'ele', emoji: 'prop:elephant', x: ONE.x, y: -30, size: E, float: true },
    { id: 'fe', emoji: 'prop:feather', x: 76, y: -8, size: F, float: true, pivot: 'center' },
  ],
  moves: [
    // ① 開場：秀二頭肌、眨眼，再換手臂秀一次
    { at: FLEX, actor: 'sm', do: 'swap', emoji: 'hero:strongman/flex' },
    { at: FLEX, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
    { at: FLEX + 0.45, actor: 'sm', do: 'tilt', amount: -6, dur: 0.3 },
    // 深蹲抓槓：蓄力
    { at: SQUAT, actor: 'sm', do: 'swap', emoji: 'hero:strongman/squat' },
    { at: SQUAT + 0.1, actor: 'sm', do: 'shake', amount: 0.4, dur: LIFT - SQUAT - 0.12 },
    // 嘿！單手舉過頭，一點都不吃力
    { at: LIFT, actor: 'sm', do: 'swap', emoji: 'hero:strongman/press' },
    { at: LIFT, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
    { at: LIFT, actor: 'bar', do: 'moveTo', to: { x: ONE.x, y: ONE.bar }, dur: 0.2, ease: 'out' },
    { at: LIFT + 0.45, actor: 'bar', do: 'hop', amount: 4, dur: 0.3 }, // 輕輕拋一下再接住
    { at: LIFT + 0.95, actor: 'bar', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: DROP1 - 0.45, actor: 'car', do: 'shake', amount: 0.3, dur: 0.1 },

    // ② 第一次：汽車從天上咻地掉下來，疊在槓鈴上
    { at: DROP1 - 0.3, actor: 'car', do: 'moveTo', to: { x: ONE.x, y: ONE.car }, dur: 0.3, ease: 'in' },
    ...t1.moves,
    // 動都不動，還挑眉
    { at: DROP1 + 0.35, actor: 'sm', do: 'tilt', amount: 5, dur: 0.3 },
    { at: DROP1 + 0.75, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
    { at: DROP1 + 0.75, actor: 'bar', do: 'hop', amount: 1.5, dur: 0.2 },
    { at: DROP1 + 0.75, actor: 'car', do: 'hop', amount: 1.5, dur: 0.2 },

    // ③ 第二次：大象掉下來站在車頂
    { at: DROP2 - 0.35, actor: 'ele', do: 'moveTo', to: { x: ONE.x, y: ONE.ele }, dur: 0.35, ease: 'in' },
    ...t2.moves,
    { at: DROP2 + 0.05, actor: 'ele', do: 'squash', amount: 0.15, dur: 0.25 },
    // 換兩手撐著，張大嘴打哈欠
    { at: YAWN, actor: 'sm', do: 'swap', emoji: 'hero:strongman/easy' },
    ...carry(YAWN, TWO, 0.2, 'out'),
    { at: YAWN + 0.3, actor: 'sm', do: 'tilt', amount: -4, dur: 0.6 },

    // 停一拍：一根小羽毛從天上左右飄下來
    { at: FEATHER, actor: 'fe', do: 'moveTo', to: { x: 104, y: 1 }, dur: 0.4, ease: 'inOut' },
    { at: FEATHER, actor: 'fe', do: 'tilt', amount: 25, dur: 0.4 },
    { at: FEATHER + 0.4, actor: 'fe', do: 'moveTo', to: { x: 84, y: 3.5 }, dur: 0.4, ease: 'inOut' },
    { at: FEATHER + 0.4, actor: 'fe', do: 'tilt', amount: -25, dur: 0.4 },
    { at: FEATHER + 0.8, actor: 'fe', do: 'moveTo', to: HEAD1, dur: LAND - FEATHER - 0.8, ease: 'out' },
    { at: FEATHER + 0.8, actor: 'fe', do: 'tilt', amount: 15, dur: LAND - FEATHER - 0.8 },
    { at: LAND, actor: 'ele', do: 'squash', amount: 0.04, dur: 0.15 },
    // 等羽毛的時候：大象抬頭看、他還在打哈欠晃來晃去
    { at: FEATHER + 0.2, actor: 'ele', do: 'tilt', amount: -10, dur: 0.5 },
    { at: FEATHER + 0.75, actor: 'ele', do: 'tilt', amount: 8, dur: 0.5 },
    { at: FEATHER + 0.1, actor: 'sm', do: 'tilt', amount: 4, dur: 0.5 },
    { at: FEATHER + 0.7, actor: 'sm', do: 'tilt', amount: -4, dur: 0.5 },
    { at: LAND + 0.05, actor: 'sm', do: 'hop', amount: -1, dur: 0.2 },
    // 臉一下子漲紅、小短腿抖個不停，一整疊跟著往下沉
    { at: STRAIN, actor: 'sm', do: 'swap', emoji: 'hero:strongman/strain' },
    { at: STRAIN + 0.05, actor: 'sm', do: 'shake', amount: 0.6, dur: CRUSH - STRAIN - 0.05 },
    ...pressStack(STRAIN + 0.05, CRUSH - STRAIN - 0.05, 0.03, S, ['bar', 'car', 'ele', 'fe']),
    { at: STRAIN + 0.05, actor: 'ele', do: 'shake', amount: 0.3, dur: CRUSH - STRAIN - 0.05 },

    // ④ 啪！整個人被壓扁，槓鈴壓成 V 字
    { at: CRUSH, actor: 'sm', do: 'swap', emoji: 'hero:strongman/crushed' },
    { at: CRUSH, actor: 'bar', do: 'swap', emoji: 'prop:barbell-bent' },
    ...carry(CRUSH, FLAT, 0.12, 'in'),
    { at: CRUSH, actor: 'fe', do: 'moveTo', to: { x: HEAD2.x - 6, y: HEAD2.y - 10 }, dur: 0.25, ease: 'out' },
    { at: CRUSH + 0.25, actor: 'fe', do: 'moveTo', to: HEAD2, dur: 0.45, ease: 'inOut' },
    { at: CRUSH + 0.25, actor: 'fe', do: 'tilt', amount: -20, dur: 0.45 },
    { at: CRUSH + 0.12, actor: 'ele', do: 'squash', amount: 0.15, dur: 0.25 },
    { at: CRUSH + 0.15, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.35 },
    { at: MOUSE - 0.05, actor: 'sm', do: 'shake', amount: 0.3, dur: 0.25 },

    // ⑤ 反轉：小老鼠走過來，一隻拳頭把一整疊舉起來
    { at: MOUSE, actor: 'mouse', do: 'moveTo', to: { x: MX1, y: MG }, dur: 0.7, ease: 'out' },
    { at: MOUSE + 0.75, actor: 'mouse', do: 'tilt', amount: -8, dur: 0.25 },
    { at: RAISE - 0.05, actor: 'mouse', do: 'flip' }, // 轉回面向左（等一下往左走），伸拳那隻手在左上
    { at: RAISE, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/know' },
    ...carry(RAISE, LIFTED(MX1), 0.18, 'back'),
    { at: RAISE, actor: 'fe', do: 'moveTo', to: HEAD3(MX1), dur: 0.18, ease: 'back' },
    // 輕輕鬆鬆扛著走開
    { at: WALK, actor: 'mouse', do: 'moveTo', to: { x: MX2, y: MG }, dur: 0.6, ease: 'inOut' },
    ...carry(WALK, LIFTED(MX2), 0.6),
    { at: WALK, actor: 'fe', do: 'moveTo', to: HEAD3(MX2), dur: 0.6 },
    // 大力士彈起來……看到小老鼠，嚇得跳起來抱住自己
    { at: POP, actor: 'sm', do: 'swap', emoji: 'hero:strongman/surprised' },
    { at: POP, actor: 'sm', do: 'hop', amount: 4, dur: 0.25 },
    { at: EEK, actor: 'sm', do: 'swap', emoji: 'hero:strongman/eek' },
    { at: EEK, actor: 'sm', do: 'hop', amount: 7, dur: 0.4 },
    { at: EEK + 0.05, actor: 'sm', do: 'shake', amount: 0.6, dur: 0.45 },
    { at: EEK + 0.15, actor: 'mouse', do: 'tilt', amount: 8, dur: 0.3 },
    // 馬上挺胸，硬要秀雙手二頭肌
    { at: SHOW, actor: 'sm', do: 'swap', emoji: 'hero:strongman/show' },
    { at: SHOW, actor: 'sm', do: 'scaleTo', amount: 1.1, dur: 0.3, ease: 'back' },
    { at: SHOW + 0.5, actor: 'mouse', do: 'hop', amount: 2, dur: 0.22 },
    { at: SHOW + 0.5, actor: 'bar', do: 'hop', amount: 2, dur: 0.22 },
    { at: SHOW + 0.5, actor: 'car', do: 'hop', amount: 2, dur: 0.22 },
    { at: SHOW + 0.5, actor: 'ele', do: 'hop', amount: 2, dur: 0.22 },
    { at: SHOW + 0.5, actor: 'fe', do: 'hop', amount: 2, dur: 0.22 },
    { at: SHOW + 0.8, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 1.1, actor: 'fe', do: 'tilt', amount: 20, dur: 0.3 },
  ],
  fx: [
    { at: FLEX + 0.05, kind: 'burst', actor: 'sm', emoji: '✨', n: 5, dx: -0.25 * S, dy: -4, dur: 0.6, scale: 0.9 },
    { at: SQUAT + 0.2, kind: 'sweat', actor: 'sm', dur: 0.4 },
    { at: LIFT, kind: 'puff', x: X, y: 76, n: 5, dur: 0.45 },
    { at: LIFT + 0.05, kind: 'burst', actor: 'bar', emoji: '✨', n: 4, dur: 0.5, scale: 0.8 },
    ...t1.fx,
    ...t2.fx,
    { at: YAWN + 0.15, kind: 'zzz', actor: 'sm', emoji: '💨', dur: 0.6 },
    { at: STRAIN + 0.1, kind: 'sweat', actor: 'sm', dur: 0.6 },
    { at: CRUSH, kind: 'burst', x: X - 12, y: 66, emoji: '💥', n: 1, dur: 0.35, scale: 1.6 },
    { at: CRUSH + 0.05, kind: 'puff', x: X, y: 76, n: 12, dur: 0.7 },
    { at: CRUSH + 0.2, kind: 'burst', x: X - 14, y: 66, emoji: '⭐', n: 4, dur: 0.7, scale: 0.8 },
    { at: RAISE, kind: 'burst', actor: 'mouse', emoji: '✨', n: 4, dx: -4, dy: -6, dur: 0.5, scale: 0.7 },
    { at: SHOW + 0.05, kind: 'burst', actor: 'sm', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.4 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'sm', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.3 },
  ],
  camera: [
    // 開場推近：他和地上的槓鈴
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.45, to: aim({ x: X - 2, y: 52 }, 1.45) },
    { at: LIFT, dur: 0.3, do: 'punch', amount: 0.05, to: { x: X, y: 50 } },
    // 舉起來以後退一點，留位置給天上掉下來的東西
    { at: LIFT + 0.6, dur: 0.6, do: 'zoom', amount: 1.22, to: aim({ x: 90, y: 47 }, 1.22) },
    ...t1.camera,
    // 大象之前退到全景，整疊都在畫面裡
    { at: DROP2 - 0.6, dur: 0.4, do: 'zoom', amount: 1.05, to: aim({ x: 88, y: 45 }, 1.05) },
    ...t2.camera,
    // 停一拍：推近大象頭頂，看羽毛飄下來（他打哈欠的臉也在畫面裡）
    { at: FEATHER - 0.1, dur: 0.6, do: 'zoom', amount: 1.35, to: aim({ x: 90, y: 34 }, 1.35) },
    // 臉漲紅、腿發抖：退回來，整個人和整疊都看得到
    { at: STRAIN, dur: 0.35, do: 'zoom', amount: 1.06, to: aim({ x: 90, y: 45 }, 1.06) },
    { at: CRUSH, dur: 0.35, do: 'punch', amount: 0.1, to: { x: X, y: 70 } },
    { at: CRUSH, dur: 0.45, do: 'shake', amount: 2 },
    // 小老鼠進來：退一點、往左看得到他
    { at: MOUSE, dur: 0.6, do: 'zoom', amount: 1.12, to: aim({ x: 82, y: 46 }, 1.12) },
    // 扛起來要走了：再退一點，舉高的那一疊不被切到
    { at: WALK, dur: 0.5, do: 'zoom', amount: 1.04, to: aim({ x: 80, y: 45 }, 1.04) },
    { at: EEK, dur: 0.3, do: 'shake', amount: 0.6 },
    // 亮相：小老鼠和那一整疊、大力士都在畫面裡
    { at: SHOW, dur: 0.45, do: 'zoom', amount: 1.03, to: aim({ x: 80, y: 45 }, 1.03) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.8 },
  ],
  lights: [
    { at: CRUSH, dur: 0.05, level: -0.35 },
    { at: CRUSH + 0.05, dur: 0.35, level: 0 },
    { at: SHOW, dur: 0.05, level: -0.25 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    { at: FLEX, sfx: 'boing' },
    { at: FLEX + 0.45, sfx: 'blip' },
    { at: SQUAT, sfx: 'whoosh' },
    { at: LIFT, sfx: 'clink' },
    { at: LIFT + 0.45, sfx: 'tap' },
    { at: DROP1 - 0.3, sfx: 'whoosh' },
    ...t1.cues,
    { at: DROP1 + 0.35, sfx: 'blip' },
    { at: DROP2 - 0.35, sfx: 'whoosh' },
    ...t2.cues,
    { at: YAWN + 0.1, sfx: 'deflate' },
    { at: FEATHER, sfx: 'blip' },
    { at: LAND, sfx: 'tap' },
    { at: STRAIN, sfx: 'rumble' },
    { at: CRUSH, sfx: 'crack' },
    { at: CRUSH + 0.05, sfx: 'bonk' },
    { at: RAISE, sfx: 'boing' },
    { at: POP, sfx: 'plop' },
    { at: EEK, sfx: 'hic' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.15, say: '大力士' },
  ],
})
