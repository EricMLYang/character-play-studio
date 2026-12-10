// 演的是字面意思：山＋羊——住在山上的羊。小山羊什麼都爬得上去，最愛站在最高最尖的地方「咩——」；可是他爬上去的「石頭」「小山」都是睡著的動物，一咩就把人家吵醒（hero:climbgoat，自家畫的原創造型，不是任何作品的羊）。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：山羊看到高的就要爬上去，單腳站在最尖的頂上得意地「咩——」——結果腳底下的東西被他吵醒，把他甩下來。
// 同一個「爬上去 → 單腳站在頂上 → 吸一口氣、仰頭大叫咩」做三次，爬得一次比一次高、咩得一次比一次大聲：
// 第一次：一顆圓圓的「石頭」——是縮在殼裡的烏龜。一咩，烏龜探出頭來慢慢走開，他從殼上滑下來，一屁股坐地。
// 第二次：一座灰灰的「小山」——是坐著打瞌睡的大象。他爬到大象頭上一咩，大象嚇醒、鼻子往上一噴，把他噴飛，啪地趴在地上。
// 第三次前停一拍：他瞪著旁邊那座真的大山，低頭扒地、一頭頂過去試試看——咚！山動也不動，他自己頭昏。好，這座是真的。
// 他咻咻咻爬上山頂，單腳站好，吸一口好長的氣……（這次會不會又被甩下來？）
// 反轉：山不會醒、不會走——他最大聲的那一咩從山頂滾下來，換成烏龜被吹得翻過去、大象被吹得一屁股坐倒；
// 只有他穩穩站在最高的山頂上，單腳比讚亮相：「山羊」。
const S = 34 // 山羊的 size（refFill 0.98：站姿高約 0.9 × size ≈ 30.5）
const G = 77 - 0.42 * S // 站在地上的 y
const FOOT = 0.458 * S // 腳底在圖的 v 0.958：腳踩在 y＝Ys 時，他的 y 是 Ys − FOOT
/** 各姿勢那隻（或兩隻）腳在圖上的 u（朝左時）：單腳站在尖頂上就靠它對準 */
const FOOT_U: Record<string, number> = { perch: 0.448, bleat: 0.485, show: 0.46 }
const H = (pose: string) => `hero:climbgoat/${pose}`
/** 腳尖踩在 p 上時他的位置（flip＝朝右） */
const standOn = (p: Vec, pose: string, flip = false): Vec => ({ x: p.x + (0.5 - FOOT_U[pose]) * S * (flip ? -1 : 1), y: p.y - FOOT })

// —— 烏龜（turtle-shell 縮在殼裡、turtle 探出頭；同一個比例，殼換成烏龜 x 往左 0.074 × size）
const T = 34
const TG = 77 - 0.42 * T
const TX = 30
const TX_END = 15 // 走開以後停在這裡
const SHELL_TOP: Vec = { x: TX + 0.004 * T, y: TG + (0.414 - 0.5) * T } // 殼頂（約 y 59.8）
// —— 大象（elephant-sleep 坐著打瞌睡，props-52；醒來換 props-13 的 elephant-spray／elephant，那兩張要放大 1／0.93 倍才一樣大）
const ES = 44
const EG = 77 - 0.42 * ES
const EX = 66 // 他站上大象頭頂時要離太陽（森林背景的太陽在 x 34、y 14）夠遠
const E_UP = 1 / 0.93
// 坐著的大象頭頂（圖上 v 0.154；描邊與呼吸讓頭頂看起來再低 1.5 左右，量畫面補上）
const HEAD_TOP: Vec = { x: EX + (0.4 - 0.5) * ES, y: EG + (0.154 - 0.5) * ES + 1.5 }
// —— 大山（mountain，寬撐滿、山尖在 u 0.511、v 0.156；山腳埋到畫面下面，山才夠大）
const M = 96
// 鏡頭推近時視野右邊最多到 x 150 左右、上面最多到 y 3：山尖要在 x 125、y 36，亮相時整隻羊（連毛球）才框得住
const MX = 124
const MY = 36 + 0.344 * M
const PEAK: Vec = { x: MX + 0.011 * M, y: MY + (0.156 - 0.5) * M }
/** 山的左邊坡：圖上每一個高度 v 的左緣 u（量出來的），算出畫面上 y 那一點的坡在哪個 x */
const SLOPE: [number, number][] = [[0.156, 0.511], [0.2, 0.467], [0.3, 0.408], [0.4, 0.336], [0.5, 0.281], [0.6, 0.236], [0.7, 0.17], [0.8, 0.105]]
function slopeX(y: number) {
  const v = 0.5 + (y - MY) / M
  for (let i = 1; i < SLOPE.length; i++) {
    const [v0, u0] = SLOPE[i - 1]
    const [v1, u1] = SLOPE[i]
    if (v <= v1) return MX + (u0 + ((u1 - u0) * (v - v0)) / (v1 - v0) - 0.5) * M
  }
  return MX + (SLOPE[SLOPE.length - 1][1] - 0.5) * M
}
const ON_SLOPE = (y: number): Vec => ({ x: slopeX(y), y })
/** climb 圖翻面朝右時，後腳的蹄子在 x − 0.22 × S、y + 0.43 × S：要讓蹄子踩在坡上的 p */
const climbAt = (p: Vec): Vec => ({ x: p.x + 0.22 * S, y: p.y - 0.43 * S })
// —— 叫聲（shout-wave：三道黃色弧線，翻面後開口朝左，小的那道在右邊、貼著他的嘴）
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸：單腳站在頂上（foot 是腳尖踩的那一點）→ 吸一口氣 → 仰頭大叫「咩——」，嘴前噴出一團聲波。
 * k 是第幾次（0、1、2）：越後面吸氣越久、聲波越大。回傳大叫的那一刻 yell。
 */
function bleat(at: number, k: number, foot: Vec) {
  const inhale = at + [0.28, 0.3, 0.36][k]
  const yell = inhale + [0.22, 0.28, 0.46][k]
  const perch = standOn(foot, 'perch')
  const b = standOn(foot, 'bleat')
  const mouth: Vec = { x: b.x - 0.07 * S, y: b.y - 0.02 * S }
  const W = [11, 15, 20][k]
  const moves: Move[] = [
    { at, actor: 'gt', do: 'swap', emoji: H('perch') },
    { at, actor: 'gt', do: 'moveTo', to: perch, dur: 0.01 },
    { at: at + 0.04, actor: 'gt', do: 'squash', amount: 0.12, dur: 0.2 },
    // 吸一口氣：挺胸、身體往上拉長
    { at: inhale, actor: 'gt', do: 'squash', amount: -(0.1 + 0.04 * k), dur: yell - inhale + 0.15 },
    // 咩——
    { at: yell, actor: 'gt', do: 'swap', emoji: H('bleat') },
    { at: yell, actor: 'gt', do: 'moveTo', to: b, dur: 0.01 },
    { at: yell + 0.05, actor: 'gt', do: 'shake', amount: 0.3 + 0.25 * k, dur: 0.4 },
    { at: yell, actor: 'wv', do: 'moveTo', to: { x: mouth.x - 0.32 * W, y: mouth.y }, dur: 0.01 },
    { at: yell, actor: 'wv', do: 'scaleTo', amount: W / 10, dur: 0.01 },
    { at: yell + 0.01, actor: 'wv', do: 'pop', dur: 0.12 },
  ]
  // 第三次憋得最久：全身抖、胸口一鼓一鼓（320 寬的小圖上也看得出來在用力）
  if (k === 2) moves.push(
    { at: inhale + 0.08, actor: 'gt', do: 'shake', amount: 0.6, dur: yell - inhale - 0.1 },
    { at: inhale + 0.2, actor: 'gt', do: 'hop', amount: 1.2, dur: 0.12 },
  )
  if (k < 2) {
    moves.push(
      { at: yell + 0.05, actor: 'wv', do: 'moveTo', to: { x: mouth.x - 0.32 * W - 9 - 2 * k, y: mouth.y + 3 * k - 3 }, dur: 0.4, ease: 'out' },
      { at: yell + 0.05, actor: 'wv', do: 'scaleTo', amount: 1.5, dur: 0.4, ease: 'out' },
      { at: yell + 0.42, actor: 'wv', do: 'vanish', dur: 0.08 },
      { at: yell + 0.5, actor: 'wv', do: 'scaleTo', amount: 10 / (1.5 * W), dur: 0.01 },
    )
  }
  const fx: Fx[] = []
  const cues: Cue[] = [
    { at: inhale, sfx: 'slide' },
    { at: yell, sfx: 'hic' },
    { at: yell + 0.12, sfx: 'hic' },
  ]
  return { moves, fx, cues, yell }
}

// ① 走進來，看到一顆圓圓的「石頭」，跳上去
const WALK = 0.05
const HOP1 = 0.62
const ON1 = HOP1 + 0.3
const b1 = bleat(ON1, 0, SHELL_TOP)
// 烏龜被吵醒：探出頭、慢慢走開，他從殼上滑下來
const WAKE1 = b1.yell + 0.32
const GO1 = WAKE1 + 0.22
const DROP1 = GO1 + 0.2
const LAND1 = DROP1 + 0.2
// ② 爬上坐著打瞌睡的大象
const UP2 = LAND1 + 0.42
const CLIMB2 = UP2 + 0.28 // 一跳攀在大象耳朵上
const OVER2 = CLIMB2 + 0.3 // 一蹬跳上頭頂
const ON2 = OVER2 + 0.26
const b2 = bleat(ON2, 1, HEAD_TOP)
const WAKE2 = b2.yell + 0.32 // 大象嚇醒，鼻子往上一噴
const FLY2 = WAKE2 + 0.08
const LAND2 = FLY2 + 0.55
const FLAT_X = 92
// ③ 停一拍：瞪著大山 → 一頭頂過去試試看
const UP3 = LAND2 + 0.42
const SEE = UP3 + 0.35 // 轉身看到大山
const CHARGE = SEE + 0.48
const BUTT = CHARGE + 0.42
const BONK = BUTT + 0.16
const DAZE = BONK + 0.12
const NOD = DAZE + 0.55 // 站起來：這座是真的
const CLIMB3 = NOD + 0.3
const TOP3 = CLIMB3 + 0.62
const b3 = bleat(TOP3 + 0.12, 2, PEAK)
// 反轉：最大聲的一咩從山頂滾下來，大象、烏龜被吹倒
const HIT_E = b3.yell + 0.28
const HIT_T = b3.yell + 0.46
const SHOW = b3.yell + 0.85

const HEAD_X = standOn(HEAD_TOP, 'perch').x
const EAR: Vec = { x: EX + (0.17 - 0.5) * ES, y: EG + (0.42 - 0.5) * ES } // 大象左耳的外緣
const BUTT_X = slopeX(G + 0.1 * S) - 0.33 * S // 一頭頂到坡上（額頭在翻面後的 u 0.83、v 0.6）
const C0 = ON_SLOPE(77.5) // 從山腳開始爬
const C1 = ON_SLOPE(47) // 爬到山尖下面一點

export default scene({
  duration: Math.round((SHOW + 1.32) * 100) / 100,
  bg: { top: '#3F8EDB', bottom: '#BDE3FF', floor: '#8CC860', scenery: 'forest' },
  actors: [
    { id: 'mtn', emoji: 'prop:mountain', x: MX, y: MY, size: M, float: true },
    { id: 'el', emoji: 'prop:elephant-sleep', x: EX, y: EG, size: ES },
    { id: 'tt', emoji: 'prop:turtle-shell', x: TX, y: TG, size: T },
    { id: 'gt', emoji: H('walk'), x: -12, y: G, size: S, flip: true },
    { id: 'wv', emoji: 'prop:shout-wave', x: 40, y: 40, size: 10, hidden: true, float: true, flip: true, pivot: 'center' },
  ],
  moves: [
    // ① 走進來，看到「石頭」——跳上去，單腳站在殼頂
    { at: WALK, actor: 'gt', do: 'moveTo', to: { x: 12, y: G }, dur: HOP1 - WALK - 0.08, ease: 'out' },
    { at: HOP1 - 0.1, actor: 'gt', do: 'squash', amount: 0.2, dur: 0.12 },
    { at: HOP1, actor: 'gt', do: 'swap', emoji: H('happy') },
    { at: HOP1, actor: 'gt', do: 'moveTo', to: standOn(SHELL_TOP, 'perch', true), dur: ON1 - HOP1, arc: 10 },
    { at: ON1, actor: 'gt', do: 'flip' }, // 站上去轉過來朝左
    { at: ON1, actor: 'tt', do: 'squash', amount: 0.12, dur: 0.2 },
    ...b1.moves,
    // 烏龜被吵醒：探出頭、往左慢慢走開
    { at: WAKE1, actor: 'tt', do: 'swap', emoji: 'prop:turtle' },
    { at: WAKE1, actor: 'tt', do: 'moveTo', to: { x: TX - 0.074 * T, y: TG }, dur: 0.01 },
    { at: WAKE1, actor: 'tt', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: WAKE1, actor: 'gt', do: 'swap', emoji: H('surprised') },
    { at: WAKE1, actor: 'gt', do: 'hop', amount: 2, dur: 0.18 },
    { at: GO1, actor: 'tt', do: 'moveTo', to: { x: TX_END, y: TG }, dur: 0.6 },
    // 殼走掉了：他從殼上滑下來，一屁股坐地
    { at: DROP1, actor: 'gt', do: 'swap', emoji: H('slide') },
    { at: DROP1, actor: 'gt', do: 'moveTo', to: { x: SHELL_TOP.x + 5, y: G }, dur: LAND1 - DROP1, ease: 'in' },
    { at: LAND1, actor: 'gt', do: 'squash', amount: 0.18, dur: 0.18 },
    { at: LAND1 + 0.25, actor: 'tt', do: 'flip' }, // 烏龜回頭看他
    // ② 站起來，看到一座灰灰的「小山」——爬上去
    { at: UP2, actor: 'gt', do: 'swap', emoji: H('walk') },
    { at: UP2, actor: 'gt', do: 'flip' },
    { at: UP2, actor: 'gt', do: 'moveTo', to: { x: EAR.x - 0.33 * S - 4, y: G }, dur: CLIMB2 - UP2 - 0.04 },
    // 前腳搭上耳朵邊（climb 翻面朝右，前蹄在 x ＋ 0.33 × S、y 同高）
    { at: CLIMB2, actor: 'gt', do: 'swap', emoji: H('climb') },
    { at: CLIMB2, actor: 'gt', do: 'rotateTo', amount: -18, dur: 0.08 },
    { at: CLIMB2, actor: 'gt', do: 'moveTo', to: { x: EAR.x - 0.33 * S, y: EAR.y }, dur: 0.14, ease: 'out' },
    { at: CLIMB2 + 0.14, actor: 'el', do: 'squash', amount: 0.05, dur: 0.15 },
    { at: CLIMB2 + 0.16, actor: 'gt', do: 'moveTo', to: { x: EAR.x - 0.33 * S + 1, y: EAR.y - 3 }, dur: OVER2 - CLIMB2 - 0.18 },
    { at: OVER2 - 0.06, actor: 'gt', do: 'squash', amount: 0.15, dur: 0.08 },
    { at: OVER2, actor: 'gt', do: 'swap', emoji: H('happy') },
    { at: OVER2, actor: 'gt', do: 'rotateTo', amount: 18, dur: 0.1 },
    { at: OVER2, actor: 'gt', do: 'moveTo', to: standOn(HEAD_TOP, 'perch', true), dur: ON2 - OVER2, arc: 7 },
    { at: ON2, actor: 'gt', do: 'flip' },
    { at: ON2, actor: 'el', do: 'squash', amount: 0.06, dur: 0.2 },
    ...b2.moves,
    // 大象嚇醒：鼻子往上一噴，把他噴飛
    { at: WAKE2, actor: 'el', do: 'swap', emoji: 'prop:elephant-spray' },
    { at: WAKE2, actor: 'el', do: 'scaleTo', amount: E_UP, dur: 0.01 },
    { at: WAKE2, actor: 'el', do: 'moveTo', to: { x: EX - 3, y: EG - 1.5 }, dur: 0.01 },
    { at: WAKE2, actor: 'el', do: 'hop', amount: 2, dur: 0.18 },
    { at: FLY2, actor: 'gt', do: 'swap', emoji: H('slide') },
    { at: FLY2, actor: 'gt', do: 'moveTo', to: { x: FLAT_X, y: G }, dur: LAND2 - FLY2, arc: 14, ease: 'linear' },
    { at: FLY2, actor: 'gt', do: 'rotateTo', amount: 360, dur: LAND2 - FLY2, pivot: 'center' },
    { at: LAND2, actor: 'gt', do: 'swap', emoji: H('flat') },
    { at: LAND2 + 0.35, actor: 'el', do: 'swap', emoji: 'prop:elephant' },
    { at: LAND2 + 0.35, actor: 'el', do: 'moveTo', to: { x: EX, y: EG - 1.5 }, dur: 0.01 },
    // ③ 停一拍：爬起來，氣呼呼地轉身——看到大山
    { at: UP3, actor: 'gt', do: 'swap', emoji: H('angry') },
    { at: UP3, actor: 'gt', do: 'hop', amount: 2, dur: 0.18 },
    { at: UP3 + 0.2, actor: 'el', do: 'moveTo', to: { x: EX - 5, y: EG - 1.5 }, dur: 0.3 }, // 大象往後退一步
    { at: SEE, actor: 'gt', do: 'flip' },
    { at: SEE, actor: 'gt', do: 'swap', emoji: H('point') },
    { at: SEE, actor: 'gt', do: 'hop', amount: 2.5, dur: 0.2 },
    // 你會不會也站起來走掉？低頭扒地——一頭頂過去試試看
    { at: CHARGE, actor: 'gt', do: 'swap', emoji: H('charge') },
    { at: CHARGE, actor: 'gt', do: 'moveTo', to: { x: FLAT_X - 10, y: G }, dur: 0.2, ease: 'out' },
    { at: CHARGE + 0.08, actor: 'gt', do: 'shake', amount: 0.5, dur: BUTT - CHARGE - 0.1 },
    { at: CHARGE + 0.1, actor: 'tt', do: 'swap', emoji: 'prop:turtle-shell' }, // 烏龜嚇得縮回殼裡
    { at: CHARGE + 0.1, actor: 'tt', do: 'moveTo', to: { x: TX_END - 0.074 * T, y: TG }, dur: 0.01 },
    { at: BUTT, actor: 'gt', do: 'swap', emoji: H('headbutt') },
    { at: BUTT, actor: 'gt', do: 'moveTo', to: { x: BUTT_X, y: G }, dur: BONK - BUTT, ease: 'in' },
    // 咚！山動也不動，他自己被彈回來頭昏
    { at: BONK, actor: 'gt', do: 'squash', amount: -0.15, dur: 0.12 },
    { at: DAZE, actor: 'gt', do: 'swap', emoji: H('dizzy') },
    { at: DAZE, actor: 'gt', do: 'moveTo', to: { x: BUTT_X - 7, y: G }, dur: 0.22, ease: 'out', arc: 4 },
    { at: NOD, actor: 'gt', do: 'swap', emoji: H('smug') },
    { at: NOD, actor: 'gt', do: 'hop', amount: 2, dur: 0.16 },
    { at: NOD + 0.17, actor: 'gt', do: 'hop', amount: 1.5, dur: 0.13 },
    // 咻咻咻爬上山頂
    { at: CLIMB3, actor: 'gt', do: 'swap', emoji: H('climb') },
    { at: CLIMB3, actor: 'gt', do: 'moveTo', to: climbAt(C0), dur: 0.1 },
    { at: CLIMB3, actor: 'gt', do: 'rotateTo', amount: -16, dur: 0.1 },
    { at: CLIMB3 + 0.1, actor: 'gt', do: 'moveTo', to: climbAt(C1), dur: TOP3 - CLIMB3 - 0.22, ease: 'linear' },
    { at: TOP3 - 0.12, actor: 'gt', do: 'rotateTo', amount: 16, dur: 0.08 },
    { at: TOP3 - 0.12, actor: 'gt', do: 'swap', emoji: H('happy') },
    { at: TOP3 - 0.12, actor: 'gt', do: 'moveTo', to: standOn(PEAK, 'perch'), dur: 0.24, arc: 5 },
    { at: TOP3, actor: 'gt', do: 'flip' },
    ...b3.moves,
    // 吸一口好長好長的氣：憋得臉都紅了，一咩出去就恢復
    { at: b3.yell - 0.4, actor: 'gt', do: 'tint', filter: 'sepia(0.35) saturate(2.2) hue-rotate(-25deg) brightness(1.05)' },
    { at: b3.yell, actor: 'gt', do: 'tint', filter: '' },
    // 底下的兩個抬頭看：會不會又……
    { at: TOP3 + 0.3, actor: 'tt', do: 'swap', emoji: 'prop:turtle' },
    { at: TOP3 + 0.3, actor: 'tt', do: 'moveTo', to: { x: TX_END, y: TG }, dur: 0.01 },
    { at: TOP3 + 0.3, actor: 'tt', do: 'hop', amount: 1.5, dur: 0.16 },
    // 反轉：最大的一咩從山頂滾下來，越滾越大
    { at: b3.yell + 0.05, actor: 'wv', do: 'moveTo', to: { x: 40, y: 52 }, dur: HIT_T - b3.yell + 0.1, ease: 'linear' },
    { at: b3.yell + 0.05, actor: 'wv', do: 'scaleTo', amount: 4.2, dur: HIT_T - b3.yell + 0.1, ease: 'linear' },
    { at: b3.yell + 0.05, actor: 'wv', do: 'rotateTo', amount: -18, dur: 0.2, pivot: 'center' },
    { at: HIT_T + 0.15, actor: 'wv', do: 'vanish', dur: 0.15 },
    // 大象被吹得一屁股往後坐倒
    { at: HIT_E, actor: 'el', do: 'rotateTo', amount: -70, dur: 0.22, ease: 'out' },
    { at: HIT_E, actor: 'el', do: 'moveTo', to: { x: EX - 12, y: EG - 1.5 }, dur: 0.22, ease: 'out' },
    // 烏龜被吹得翻過去，四腳朝天
    { at: HIT_T, actor: 'tt', do: 'swap', emoji: 'prop:turtle-shell' },
    { at: HIT_T, actor: 'tt', do: 'moveTo', to: { x: TX_END - 6, y: TG }, dur: 0.3, ease: 'out', arc: 6 },
    { at: HIT_T, actor: 'tt', do: 'rotateTo', amount: -180, dur: 0.3, pivot: 'center' },
    { at: HIT_T + 0.4, actor: 'tt', do: 'tilt', amount: 8, dur: 0.5 },
    // 只有他穩穩站在最高的山頂上：單腳比讚亮相
    { at: SHOW, actor: 'gt', do: 'swap', emoji: H('show') },
    { at: SHOW, actor: 'gt', do: 'moveTo', to: standOn(PEAK, 'show'), dur: 0.01 },
    { at: SHOW + 0.75, actor: 'gt', do: 'hop', amount: 1.2, dur: 0.22 },
  ],
  fx: [
    { at: 0.2, kind: 'zzz', actor: 'el', dur: 2.6 },
    { at: LAND1, kind: 'puff', x: SHELL_TOP.x + 5, y: 76, n: 4, dur: 0.35 },
    { at: WAKE2, kind: 'burst', x: HEAD_X - 4, y: HEAD_TOP.y - 14, emoji: '💦', n: 7, dur: 0.5, scale: 1.1 },
    { at: LAND2, kind: 'puff', x: FLAT_X, y: 76, n: 6, dur: 0.45 },
    { at: LAND2, kind: 'burst', x: FLAT_X + 8, y: G + 6, emoji: '💥', n: 1, dur: 0.3, scale: 1.1 },
    { at: CHARGE + 0.05, kind: 'puff', x: FLAT_X - 18, y: 76, n: 3, dur: 0.3 },
    { at: CHARGE + 0.22, kind: 'puff', x: FLAT_X - 18, y: 76, n: 3, dur: 0.3 },
    { at: BONK, kind: 'burst', x: BUTT_X + 0.36 * S, y: G + 2, emoji: '💥', n: 1, dur: 0.3, scale: 1.3 },
    { at: DAZE + 0.05, kind: 'dizzy', actor: 'gt', dur: NOD - DAZE - 0.05 },
    { at: CLIMB3 + 0.15, kind: 'puff', x: C0.x + 3, y: 72, n: 3, dur: 0.3 },
    { at: CLIMB3 + 0.32, kind: 'puff', x: (C0.x + C1.x) / 2 + 2, y: (C0.y + C1.y) / 2, n: 3, dur: 0.3 },
    { at: TOP3 - 0.15, kind: 'puff', x: C1.x + 2, y: C1.y, n: 3, dur: 0.3 },
    { at: HIT_E, kind: 'burst', actor: 'el', emoji: '💫', n: 1, dy: 2, dur: 0.35, scale: 1.2 },
    { at: HIT_E + 0.1, kind: 'puff', x: EX - 4, y: 76, n: 6, dur: 0.45 },
    { at: HIT_T + 0.3, kind: 'puff', x: TX_END - 6, y: 76, n: 4, dur: 0.4 },
    { at: HIT_T + 0.3, kind: 'dizzy', actor: 'el', dur: 0.9 },
    // 亮相：星星、彩帶在他身邊（頭頂貼著畫面上緣，不往上噴）
    { at: SHOW + 0.05, kind: 'burst', x: PEAK.x - 4, y: PEAK.y - 16, emoji: '✨', n: 10, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.35, kind: 'burst', x: PEAK.x - 6, y: PEAK.y - 12, emoji: '🎉', n: 7, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    // ① 他和「石頭」（後面看得到睡覺的大象）
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.55, to: aim({ x: 46, y: 57 }, 1.55) },
    // 跳上殼頂：推近到他和殼（他的表情要看得出來：得意、大叫、嚇到）
    { at: HOP1 + 0.05, dur: 0.4, do: 'zoom', amount: 2.1, to: aim({ x: SHELL_TOP.x + 2, y: 47 }, 2.1) },
    { at: b1.yell, dur: 0.25, do: 'punch', amount: 0.04, to: { x: SHELL_TOP.x, y: SHELL_TOP.y - 12 } },
    // 烏龜走開、他滑下來：退一點，烏龜和他都在
    { at: GO1, dur: 0.35, do: 'zoom', amount: 1.75, to: aim({ x: 30, y: 58 }, 1.75) },
    { at: LAND1, dur: 0.25, do: 'shake', amount: 0.6 },
    // ② 大象：頭頂上面留空間
    { at: UP2 + 0.05, dur: 0.4, do: 'zoom', amount: 1.6, to: aim({ x: 52, y: 52 }, 1.6) },
    // 站上大象頭頂：推近到他和大象的頭（頭頂的毛球不切到）
    { at: OVER2, dur: 0.4, do: 'zoom', amount: 1.95, to: aim({ x: HEAD_X, y: 28.5 }, 1.95) },
    // 咩那一下再往他身上推一點：定點跟上面推近的定點一樣，畫面不會往下跳、頭不會被切掉
    { at: b2.yell, dur: 0.28, do: 'punch', amount: 0.04, to: aim({ x: HEAD_X, y: 28.5 }, 1.95) },
    // 被噴飛：退一點，整條拋物線都在畫面裡
    { at: WAKE2, dur: 0.3, do: 'zoom', amount: 1.15, to: aim({ x: 76, y: 45 }, 1.15) },
    { at: LAND2, dur: 0.3, do: 'punch', amount: 0.06, to: { x: FLAT_X, y: G + 6 } },
    { at: LAND2, dur: 0.35, do: 'shake', amount: 1.1 },
    // ③ 停一拍：他和山腳
    { at: UP3, dur: 0.4, do: 'zoom', amount: 1.55, to: aim({ x: 90, y: 56 }, 1.55) },
    // 往上看：退開看整座山（他還在畫面下面）
    { at: SEE + 0.05, dur: 0.4, do: 'zoom', amount: 1.12, to: aim({ x: 96, y: 41 }, 1.12) },
    { at: CHARGE - 0.05, dur: 0.3, do: 'zoom', amount: 1.45, to: aim({ x: 96, y: 52 }, 1.45) },
    { at: BONK, dur: 0.28, do: 'punch', amount: 0.08, to: { x: BUTT_X + 6, y: G } },
    { at: BONK, dur: 0.35, do: 'shake', amount: 1.3 },
    // 爬上山頂：整座山
    { at: CLIMB3 - 0.05, dur: 0.5, do: 'zoom', amount: 1.2, to: aim({ x: 100, y: 45 / 1.2 + 1 }, 1.2) },
    // 站上山尖、吸一口好長的氣：推近到他
    { at: TOP3 + 0.1, dur: 0.45, do: 'zoom', amount: 2, to: aim({ x: 124, y: 24.5 }, 2) },
    // 最大的一咩：一下退到全景，看得到山頂的他、底下的大象和烏龜
    { at: b3.yell - 0.02, dur: 0.22, do: 'zoom', amount: 1, to: MID },
    { at: b3.yell, dur: 0.5, do: 'shake', amount: 1.5 },
    { at: HIT_E, dur: 0.3, do: 'shake', amount: 1 },
    // 亮相：推到山頂上的他，高度過半（被吹倒的大象、烏龜剛剛在全景裡演完了）
    { at: SHOW - 0.1, dur: 0.45, do: 'zoom', amount: 2.05, to: aim({ x: 122, y: 26 }, 2.05) },
  ],
  cues: [
    { at: WALK, sfx: 'tap' },
    { at: HOP1, sfx: 'boing' },
    ...b1.cues,
    { at: WAKE1, sfx: 'blip' },
    { at: DROP1, sfx: 'slide' },
    { at: LAND1, sfx: 'plop' },
    { at: CLIMB2 + 0.12, sfx: 'tap' },
    { at: OVER2 + 0.1, sfx: 'tap' },
    ...b2.cues,
    { at: WAKE2, sfx: 'splash' },
    { at: FLY2, sfx: 'whoosh' },
    { at: LAND2, sfx: 'bonk' },
    { at: SEE, sfx: 'blip' },
    { at: CHARGE, sfx: 'tap' },
    { at: BUTT, sfx: 'whoosh' },
    { at: BONK, sfx: 'bonk' },
    { at: NOD, sfx: 'tap' },
    { at: CLIMB3 + 0.1, sfx: 'tap' },
    { at: CLIMB3 + 0.3, sfx: 'tap' },
    ...b3.cues,
    { at: b3.yell + 0.05, sfx: 'rumble' },
    { at: HIT_E, sfx: 'bonk' },
    { at: HIT_T, sfx: 'boing' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '山羊' },
  ],
})
