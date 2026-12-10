// 演的是字面意思：熊＋貓——長得像熊、又有一點像貓的熊貓。大熊說他是熊、小貓說他是貓，都叫他過來；可是熊貓超愛睡，走沒兩步就睡著、縮成一顆黑白球滾過去（hero:sleepanda，自家畫的原創造型，不是任何作品的熊貓）。
import { castScale, type Camera, type Cue, type Fx, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：熊貓在哪裡都睡得著——誰叫他，他就開心地走過去，走到一半站著睡著，縮成一顆黑白球滾過去把對方撞翻。
// 同一個「有人叫他 → 他開心地走過去 → 站著睡著、頭一點一點 → 縮成一顆球滾出去，砰！」做三次，只有滾得越來越快、撞得越來越慘：
// 第一次：小貓叫他，他滾過去把小貓撞得飛起來——小貓落地坐好、舔舔手掌，假裝什麼事都沒發生；他醒來揉眼睛。
// 第二次：大熊張開手叫他，他滾得更快，把大熊整隻撞得往後翻倒；他坐在地上頭昏。
// 第三次前停一拍：大熊、小貓同時叫他，他左看右看……打一個超大的哈欠——兩個都僵住了；他的頭一點、一點、一點……
// 砰！最大的一次：球先撞上大熊的肚子、像彈珠一樣彈回來，從小貓底下滾過去（小貓飛上天），一路撞進竹林。
// 反轉：竹林一晃，掉下一根竹子敲在他頭上——叫也叫不醒、撞也撞不醒的熊貓，一聞到竹子眼睛馬上變成星星，第一次醒得清清楚楚，撲上去抱著竹子啃；
// 啃完跳到大熊和小貓中間（熊＋貓），比讚亮相：「熊貓」。
const S = 36 // 熊貓的 size（refFill 0.97：站姿高約 0.86 × size ≈ 31）
const G = 77 - 0.42 * S // 站在地上的 y
const R = 0.34 * S // 縮成球時的半徑（ball 圖寬 u 0.18～0.86）
const H = (pose: string) => `hero:sleepanda/${pose}`
// —— 大熊（props-4／props-64 的棕熊，同一個比例可以 swap；站姿只佔畫布高的 0.86、寬 u 0.2～0.8）
const B = 46
const BG = 77 - 0.42 * B
const BX = 42
const BEAR_R = BX + 0.3 * B // 大熊的右緣（球撞上的地方）
// —— 小貓（props 的灰虎斑貓 cat／cat-push／cat-sit，朝左）
const C = 30
const Ce = C * castScale(C)
const CG = 77 - 0.42 * C
const CX = 118
const CAT_L = CX - 0.45 * Ce // 小貓的左緣
// —— 竹林（bamboo-clump，內容 u 0.15～0.85）與掉下來的那一根竹子（bamboo）
const BC = 56
const BCX = 150
const BAMBOO_L = BCX - 0.35 * BC
const ST = 30
const ST_G = 77 - 0.42 * ST
// —— 站位
const X0 = 74 // 一開始站的地方
const HIT1 = CAT_L - R + 2 // 第一次滾到小貓
const HIT2 = BEAR_R + R - 2 // 第二次滾到大熊
const END = BAMBOO_L - R + 3 // 第三次一路滾進竹林
const MUNCH_X = END - 12 // 撲上去抱著竹子啃
const SHOW_X = 88
const CAT_END = 142 // 第三次小貓飛上天、落在竹林前面
/** doze 圖自帶的鼻涕泡泡（朝右時 x 反過來）：中心在 x − 0.255 × S、y + BUB.y；長大時往鼻子外面長 */
const BUB: Vec = { x: 0.255 * S, y: 2 }
const BUB_DX = 4.8
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸：站著睡著 → 頭一點一點 → 縮成一顆球滾出去，砰！
 * at 是睡著的那一刻，k 是第幾次（0、1、2）：第三次頭點得最多下（停一拍）。從 from 滾到 to（dir 是方向），回傳縮成球的 tip 與撞上的 hit。
 */
function nodOff(at: number, k: number, from: number, to: number, roll: number, punchTo: Vec = { x: to, y: G }) {
  const nods = [2, 2, 3][k]
  const gap = [0.3, 0.27, 0.32][k]
  const grow = [1.3, 1.38, 1.43][k]
  const tip = at + 0.1 + nods * gap
  const hit = tip + roll
  const dir = Math.sign(to - from)
  const face = dir // 他面向要滾過去的那一邊
  const turns = Math.max(1, Math.round(Math.abs(to - from) / 25))
  const moves: Move[] = [
    { at, actor: 'pd', do: 'swap', emoji: H('doze') },
    // 鼻涕泡泡：疊在 doze 圖自帶的泡泡上，頭每點一下就大一圈
    { at, actor: 'bub', do: 'moveTo', to: { x: from + face * BUB.x, y: G + BUB.y }, dur: 0.01 },
    { at: at + 0.02, actor: 'bub', do: 'pop', dur: 0.15 },
  ]
  for (let i = 0; i < nods; i++) {
    moves.push({ at: at + 0.08 + i * gap, actor: 'pd', do: 'tilt', amount: 9 + 2 * i, dur: gap * 0.9 })
    moves.push({ at: at + 0.12 + i * gap, actor: 'bub', do: 'scaleTo', amount: grow, dur: gap * 0.6, ease: 'out' })
    moves.push({ at: at + 0.12 + i * gap, actor: 'bub', do: 'moveTo', to: { x: from + face * (BUB.x + BUB_DX * (grow ** (i + 1) - 1)), y: G + BUB.y }, dur: gap * 0.6, ease: 'out' })
  }
  moves.push(
    // 啵！泡泡破掉，整個縮起來變成一顆黑白球
    { at: tip, actor: 'bub', do: 'vanish', dur: 0.05 },
    { at: tip + 0.06, actor: 'bub', do: 'scaleTo', amount: 1 / grow ** nods, dur: 0.01 },
    { at: tip, actor: 'pd', do: 'swap', emoji: H('ball') },
    { at: tip, actor: 'pd', do: 'moveTo', to: { x: to, y: G }, dur: roll, ease: 'in', arc: 1.5 },
    { at: tip, actor: 'pd', do: 'rotateTo', amount: dir * 360 * turns, dur: roll, ease: 'in', pivot: 'center' },
  )
  const fx: Fx[] = [
    { at: at + 0.15, kind: 'zzz', actor: 'pd', dur: tip - at - 0.15, dx: 6, dy: -2 },
    { at: tip, kind: 'burst', x: from + face * (BUB.x + BUB_DX * (grow ** nods - 1)), y: G + BUB.y, emoji: '💦', n: 5 + 2 * k, dur: 0.35, scale: 0.7 + 0.2 * k },
    { at: hit, kind: 'burst', x: to + dir * R, y: G - 2, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 + 0.35 * k },
    { at: hit, kind: 'puff', x: to, y: 76, n: 4 + 3 * k, dur: 0.4 },
  ]
  const cues: Cue[] = [
    { at: tip, sfx: 'bubble' },
    { at: tip + 0.08, sfx: 'slide' },
    { at: hit, sfx: 'bonk' },
  ]
  const camera: Camera[] = [
    { at: hit, dur: 0.3, do: 'punch', amount: 0.05 + 0.03 * k, to: punchTo },
    { at: hit, dur: 0.3 + 0.08 * k, do: 'shake', amount: 0.8 + 0.5 * k },
  ]
  return { moves, fx, cues, camera, tip, hit }
}

// ① 走進來、打一個大哈欠
const WALK = 0.05
const YAWN = 0.7
// ② 第一次：小貓叫他
const CALL1 = 1.1
const GO1 = 1.22
const n1 = nodOff(1.68, 0, X0 + 6, HIT1, 0.34, aim({ x: 112, y: 55 }, 1.7)) // punch 用同一個定點：畫面不往左偏，大熊不會露半隻
const LAND1 = n1.hit + 0.42 // 小貓落地、舔手掌
const WAKE1 = n1.hit + 0.32
// ③ 第二次：大熊叫他
const CALL2 = WAKE1 + 0.42
const GO2 = CALL2 + 0.1
const n2 = nodOff(GO2 + 0.46, 1, HIT1 - 10, HIT2, 0.28)
const DIZZY2 = n2.hit + 0.3
const UP2 = n2.hit + 0.62 // 大熊爬起來
// ④ 停一拍：兩個一起叫他
const STAND3 = DIZZY2 + 0.3
const CALL3 = STAND3 + 0.5
const LOOK_R = CALL3 + 0.2
const LOOK_L = LOOK_R + 0.22
const YAWN3 = LOOK_L + 0.22
const FREEZE = YAWN3 + 0.12
const n3 = nodOff(YAWN3 + 0.4, 2, X0, HIT2 - 5, 0.2)
// 撞到大熊的肚子彈回來、一路滾進竹林（小貓飛上天）
const RICO = 0.45
const BAM = n3.hit + RICO
const CAT_UP = n3.hit + RICO * ((CAT_L - R - HIT2) / (END - HIT2))
// ⑤ 反轉：竹子掉下來敲他的頭 → 一聞到竹子就醒
const DROP = BAM + 0.12
const BONK = DROP + 0.28
const AWAKE = BONK + 0.12
const GRAB = AWAKE + 0.35
const BITES = [GRAB + 0.13, GRAB + 0.34, GRAB + 0.55]
const SHOW = GRAB + 1.05

export default scene({
  duration: Math.round((SHOW + 1.2) * 100) / 100,
  bg: { top: '#4C9BE0', bottom: '#CFEBFF', floor: '#8CC860', scenery: 'hills' },
  actors: [
    { id: 'clump', emoji: 'prop:bamboo-clump', x: BCX, y: 77 - 0.42 * BC, size: BC },
    { id: 'bear', emoji: 'prop:bear', x: BX, y: BG, size: B, flip: true },
    { id: 'cat', emoji: 'prop:cat', x: CX, y: CG, size: C },
    { id: 'pd', emoji: H('walk'), x: 16, y: G, size: S, flip: true, pivot: 'center' },
    { id: 'bub', emoji: '🔵', x: X0, y: G, size: 7, hidden: true, float: true, tint: 'saturate(.55) brightness(1.75) opacity(.6)' },
    { id: 'stalk', emoji: 'prop:bamboo', x: END - 6, y: 8, size: ST, hidden: true, pivot: 'center' },
  ],
  moves: [
    // ① 走進來、打一個大哈欠（大熊對他揮揮手）
    { at: WALK, actor: 'pd', do: 'moveTo', to: { x: X0, y: G }, dur: YAWN - WALK - 0.05, ease: 'out' },
    { at: 0.3, actor: 'bear', do: 'swap', emoji: 'prop:bear-wave' },
    { at: YAWN, actor: 'pd', do: 'swap', emoji: H('yawn') },
    { at: YAWN, actor: 'pd', do: 'squash', amount: -0.12, dur: 0.4 },
    { at: YAWN + 0.3, actor: 'bear', do: 'swap', emoji: 'prop:bear' },
    // ② 第一次：小貓舉起手掌「喵～過來」，他開心地走過去……走到一半睡著，滾過去
    { at: CALL1, actor: 'cat', do: 'swap', emoji: 'prop:cat-push' },
    { at: CALL1, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    { at: GO1, actor: 'pd', do: 'swap', emoji: H('happy') },
    { at: GO1, actor: 'pd', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: GO1 + 0.25, actor: 'pd', do: 'swap', emoji: H('walk') },
    { at: GO1 + 0.25, actor: 'pd', do: 'moveTo', to: { x: X0 + 6, y: G }, dur: 0.22 },
    ...n1.moves,
    // 砰！小貓被撞得飛起來，落地坐好舔手掌（假裝什麼事都沒發生）
    { at: n1.hit, actor: 'cat', do: 'moveTo', to: { x: CX + 6, y: CG }, dur: LAND1 - n1.hit, arc: 9, ease: 'out' },
    { at: n1.hit, actor: 'cat', do: 'rotateTo', amount: 360, dur: LAND1 - n1.hit, pivot: 'center' },
    { at: LAND1, actor: 'cat', do: 'swap', emoji: 'prop:cat-sit' },
    { at: n1.hit, actor: 'pd', do: 'moveTo', to: { x: HIT1 - 5, y: G }, dur: 0.3, ease: 'out', arc: 3 },
    // 他醒來揉眼睛（迷迷糊糊）
    { at: WAKE1, actor: 'pd', do: 'swap', emoji: H('wake') },
    // ③ 第二次：大熊張開雙手「來熊這邊」
    { at: CALL2 + 0.2, actor: 'bear', do: 'swap', emoji: 'prop:bear-give' }, // 鏡頭轉過去才伸手，手不會先探進畫面邊
    { at: CALL2 + 0.2, actor: 'bear', do: 'hop', amount: 2, dur: 0.2 },
    { at: CALL2, actor: 'cat', do: 'swap', emoji: 'prop:cat' },
    { at: CALL2, actor: 'cat', do: 'moveTo', to: { x: CX, y: CG }, dur: 0.3 },
    { at: GO2, actor: 'pd', do: 'flip' },
    { at: GO2, actor: 'pd', do: 'swap', emoji: H('happy') },
    { at: GO2, actor: 'pd', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: GO2 + 0.25, actor: 'pd', do: 'swap', emoji: H('walk') },
    { at: GO2 + 0.25, actor: 'pd', do: 'moveTo', to: { x: HIT1 - 10, y: G }, dur: 0.22 },
    ...n2.moves,
    // 砰！大熊整隻往後翻倒
    { at: n2.hit, actor: 'bear', do: 'swap', emoji: 'prop:bear-shock' },
    { at: n2.hit, actor: 'bear', do: 'rotateTo', amount: -72, dur: 0.22, ease: 'out' },
    { at: n2.hit, actor: 'pd', do: 'moveTo', to: { x: HIT2 + 8, y: G }, dur: 0.32, ease: 'out', arc: 6 },
    { at: DIZZY2, actor: 'pd', do: 'swap', emoji: H('dizzy') },
    { at: UP2, actor: 'bear', do: 'rotateTo', amount: 72, dur: 0.3, ease: 'back' },
    { at: UP2 + 0.3, actor: 'bear', do: 'swap', emoji: 'prop:bear' },
    // ④ 停一拍：站起來，大熊和小貓同時叫他——左看右看
    { at: STAND3, actor: 'pd', do: 'swap', emoji: H('idle') },
    { at: STAND3, actor: 'pd', do: 'moveTo', to: { x: X0, y: G }, dur: 0.25 },
    { at: CALL3, actor: 'bear', do: 'swap', emoji: 'prop:bear-give' },
    { at: CALL3, actor: 'bear', do: 'hop', amount: 2, dur: 0.2 },
    { at: CALL3, actor: 'cat', do: 'swap', emoji: 'prop:cat-push' },
    { at: CALL3, actor: 'cat', do: 'hop', amount: 2, dur: 0.2 },
    // 站起來頭一點、差點又睡著——大熊、小貓一叫，嚇醒跳一下
    { at: STAND3 + 0.25, actor: 'pd', do: 'tilt', amount: 14, dur: CALL3 - STAND3 - 0.25 },
    { at: CALL3 + 0.22, actor: 'bear', do: 'swap', emoji: 'prop:bear-wave' },
    { at: CALL3 + 0.22, actor: 'bear', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: CALL3 + 0.45, actor: 'bear', do: 'swap', emoji: 'prop:bear-give' },
    { at: CALL3 + 0.3, actor: 'cat', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: CALL3 - 0.05, actor: 'pd', do: 'swap', emoji: H('surprised') },
    { at: CALL3 - 0.05, actor: 'pd', do: 'hop', amount: 3.5, dur: 0.2 },
    { at: LOOK_R, actor: 'pd', do: 'flip' },
    { at: LOOK_R, actor: 'pd', do: 'hop', amount: 1.8, dur: 0.16 },
    { at: LOOK_L, actor: 'pd', do: 'flip' },
    { at: LOOK_L, actor: 'pd', do: 'hop', amount: 1.8, dur: 0.16 },
    // 打一個超大的哈欠——兩個都僵住了
    { at: YAWN3, actor: 'pd', do: 'swap', emoji: H('yawn') },
    { at: YAWN3, actor: 'pd', do: 'squash', amount: -0.14, dur: 0.4 },
    { at: FREEZE, actor: 'bear', do: 'swap', emoji: 'prop:bear-shock' },
    { at: FREEZE, actor: 'bear', do: 'shake', amount: 0.5, dur: n3.tip - FREEZE },
    { at: FREEZE, actor: 'cat', do: 'swap', emoji: 'prop:cat' },
    { at: FREEZE, actor: 'cat', do: 'shake', amount: 0.5, dur: n3.tip - FREEZE },
    // 兩個都踮著腳、慢慢往後退
    { at: FREEZE + 0.15, actor: 'bear', do: 'moveTo', to: { x: BX - 5, y: BG }, dur: n3.tip - FREEZE - 0.2 },
    { at: FREEZE + 0.15, actor: 'cat', do: 'moveTo', to: { x: CX + 5, y: CG }, dur: n3.tip - FREEZE - 0.2 },
    ...n3.moves,
    // 砰！撞在大熊圓圓的肚子上（肚子一扁），像彈珠一樣彈回來，一路往右滾
    { at: n3.hit, actor: 'bear', do: 'squash', amount: 0.28, dur: 0.25 },
    { at: n3.hit, actor: 'bear', do: 'tilt', amount: -10, dur: 0.35 },
    { at: n3.hit, actor: 'pd', do: 'moveTo', to: { x: END, y: G }, dur: RICO, ease: 'linear', arc: 2 },
    { at: n3.hit, actor: 'pd', do: 'rotateTo', amount: 720, dur: RICO, ease: 'linear', pivot: 'center' },
    // 小貓被他從底下滾過去，整隻飛上天
    { at: CAT_UP, actor: 'cat', do: 'swap', emoji: 'prop:cat-push' },
    { at: CAT_UP, actor: 'cat', do: 'moveTo', to: { x: CAT_END, y: CG }, dur: 0.7, arc: 26, ease: 'linear' },
    { at: CAT_UP, actor: 'cat', do: 'rotateTo', amount: 720, dur: 0.7, pivot: 'center' },
    { at: CAT_UP + 0.7, actor: 'cat', do: 'swap', emoji: 'prop:cat-sit' },
    // 咚！一路撞進竹林
    { at: BAM, actor: 'clump', do: 'shake', amount: 1.6, dur: 0.4 },
    { at: BAM, actor: 'clump', do: 'tilt', amount: 6, dur: 0.4 },
    { at: BAM, actor: 'pd', do: 'moveTo', to: { x: END - 3, y: G }, dur: 0.2, ease: 'out' },
    // ⑤ 反轉：掉下一根竹子，敲在他頭上
    { at: DROP, actor: 'stalk', do: 'pop', dur: 0.05 },
    { at: DROP, actor: 'stalk', do: 'moveTo', to: { x: END - 6, y: G - 10 }, dur: BONK - DROP, ease: 'in' },
    { at: DROP, actor: 'stalk', do: 'rotateTo', amount: -70, dur: BONK - DROP },
    { at: BONK, actor: 'stalk', do: 'moveTo', to: { x: MUNCH_X - 14, y: ST_G }, dur: 0.3, arc: 6, ease: 'out' },
    { at: BONK, actor: 'stalk', do: 'rotateTo', amount: 70, dur: 0.3 },
    { at: BONK, actor: 'pd', do: 'squash', amount: 0.25, dur: 0.15 },
    // 一聞到竹子，眼睛變成星星——第一次醒得清清楚楚，撲上去
    { at: AWAKE, actor: 'pd', do: 'swap', emoji: H('pounce') },
    { at: AWAKE, actor: 'pd', do: 'hop', amount: 4, dur: 0.25 },
    { at: AWAKE + 0.2, actor: 'pd', do: 'moveTo', to: { x: MUNCH_X, y: G }, dur: GRAB - AWAKE - 0.2, arc: 5 },
    // 抱著竹子啃，一口一口變短
    { at: GRAB, actor: 'pd', do: 'swap', emoji: H('munch') },
    { at: GRAB, actor: 'stalk', do: 'moveTo', to: { x: MUNCH_X - 0.1 * S, y: ST_G - 2 }, dur: 0.08 },
    { at: GRAB, actor: 'stalk', do: 'rotateTo', amount: -14, dur: 0.08 },
    ...BITES.flatMap((t, i): Move[] => [
      { at: t, actor: 'pd', do: 'squash', amount: 0.08, dur: 0.16 },
      { at: t, actor: 'stalk', do: 'scaleTo', amount: 0.82, dur: 0.1 },
      { at: t, actor: 'stalk', do: 'moveTo', to: { x: MUNCH_X - 0.1 * S, y: ST_G - 2 + 2.2 * (i + 1) }, dur: 0.1 },
    ]),
    // 最後一口：整根吃光
    { at: BITES[2] + 0.12, actor: 'stalk', do: 'vanish', dur: 0.1 },
    // 大熊爬起來、小貓走過來，看著他
    { at: GRAB + 0.3, actor: 'bear', do: 'swap', emoji: 'prop:bear' },
    { at: GRAB + 0.3, actor: 'bear', do: 'moveTo', to: { x: BX + 8, y: BG }, dur: 0.5 },
    // 跳到大熊和小貓中間，比讚亮相
    { at: SHOW - 0.3, actor: 'pd', do: 'swap', emoji: H('happy') },
    { at: SHOW - 0.3, actor: 'pd', do: 'moveTo', to: { x: SHOW_X, y: G }, dur: 0.3, arc: 10 },
    { at: SHOW, actor: 'pd', do: 'swap', emoji: H('show') },
    { at: SHOW, actor: 'bear', do: 'swap', emoji: 'prop:bear-laugh' },
    { at: SHOW, actor: 'cat', do: 'swap', emoji: 'prop:cat' },
    { at: SHOW, actor: 'cat', do: 'moveTo', to: { x: SHOW_X + 30, y: CG }, dur: 0.3 },
    { at: SHOW + 0.7, actor: 'pd', do: 'hop', amount: 1.5, dur: 0.25 },
  ],
  fx: [
    ...n1.fx,
    ...n2.fx,
    { at: n2.hit + 0.05, kind: 'burst', actor: 'bear', emoji: '⭐', n: 5, dy: -4, dur: 0.6 },
    { at: DIZZY2, kind: 'dizzy', actor: 'pd', dur: 0.5 },
    ...n3.fx,
    { at: n3.hit + 0.05, kind: 'burst', actor: 'bear', emoji: '⭐', n: 6, dy: -4, dur: 0.6 },
    { at: BAM, kind: 'burst', x: END + R, y: G - 4, emoji: '💥', n: 1, dur: 0.35, scale: 1.8 },
    { at: BAM + 0.02, kind: 'burst', x: BCX - 6, y: 30, emoji: '🍃', n: 9, dur: 0.8, scale: 1.3 },
    { at: BONK, kind: 'burst', actor: 'pd', emoji: '💫', n: 1, dy: -2, dur: 0.25 },
    { at: AWAKE, kind: 'burst', actor: 'pd', emoji: '✨', n: 6, dy: -6, dur: 0.5 },
    { at: BITES[2] + 0.12, kind: 'burst', x: MUNCH_X - 0.1 * S, y: G - 8, emoji: '🍃', n: 5, dur: 0.45, scale: 0.8 },
    { at: SHOW + 0.05, kind: 'burst', actor: 'pd', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.35, kind: 'burst', actor: 'pd', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    // ① 走進來、第一次（他和小貓）
    // 開場：大熊、熊貓、小貓都在畫面裡（熊、熊貓、貓）
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.35, to: aim({ x: 80, y: 53 }, 1.35) },
    // （大熊整隻出鏡：畫面左緣要在大熊右緣（含描邊約 x 60）的右邊）
    { at: CALL1, dur: 0.45, do: 'zoom', amount: 1.7, to: aim({ x: 112, y: 55 }, 1.7) },
    ...n1.camera,
    // ② 第二次（他和大熊）
    { at: CALL2 - 0.1, dur: 0.45, do: 'zoom', amount: 1.4, to: aim({ x: 58, y: 54 }, 1.4) },
    ...n2.camera,
    // ③ 停一拍：大熊、他、小貓都在畫面裡
    { at: STAND3, dur: 0.45, do: 'zoom', amount: 1.4, to: aim({ x: 78, y: 53 }, 1.4) },
    // 頭一點、一點、一點：鏡頭慢慢推近
    { at: FREEZE, dur: n3.tip - FREEZE - 0.05, do: 'zoom', amount: 1.75, to: aim({ x: 62, y: 55 }, 1.75) }, // 大熊（被撞的對象）整隻在畫面裡
    // 撞上大熊的肚子、彈回來一路滾進竹林：退到全景一點
    { at: n3.tip - 0.05, dur: 0.22, do: 'zoom', amount: 1.15, to: aim({ x: 80, y: 50 }, 1.15) },
    ...n3.camera,
    { at: BAM, dur: 0.35, do: 'shake', amount: 1.5 },
    { at: BAM, dur: 0.3, do: 'punch', amount: 0.08, to: { x: END, y: G } },
    // 竹子敲頭、醒來、抱著啃：推近
    { at: BAM + 0.15, dur: 0.4, do: 'zoom', amount: 1.8, to: aim({ x: MUNCH_X + 2, y: 56 }, 1.8) },
    // 亮相：熊、熊貓、貓
    { at: SHOW - 0.35, dur: 0.4, do: 'zoom', amount: 1.5, to: aim({ x: SHOW_X, y: 53 }, 1.5) },
  ],
  lights: [
    { at: AWAKE, dur: 0.05, level: -0.15 },
    { at: AWAKE + 0.05, dur: 0.3, level: 0 },
  ],
  cues: [
    { at: WALK, sfx: 'tap' },
    { at: YAWN, sfx: 'deflate' },
    { at: CALL1, sfx: 'blip' },
    { at: GO1, sfx: 'boing' },
    ...n1.cues,
    { at: LAND1, sfx: 'plop' },
    { at: CALL2, sfx: 'blip' },
    ...n2.cues,
    { at: n2.hit + 0.05, sfx: 'crack' },
    { at: CALL3, sfx: 'blip' },
    { at: YAWN3, sfx: 'deflate' },
    ...n3.cues,
    { at: CAT_UP, sfx: 'whoosh' },
    { at: BAM, sfx: 'crack' },
    { at: BAM + 0.03, sfx: 'rumble' },
    { at: BONK, sfx: 'tap' },
    { at: AWAKE, sfx: 'blip' },
    ...BITES.map((t): Cue => ({ at: t, sfx: 'crack' })),
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '熊貓' },
  ],
})
