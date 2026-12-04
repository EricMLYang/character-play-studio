// 演的是字面意思：雪＋人——雪堆成的人。雪人怕熱：把營火吹熄吹得很得意，最後一大口熱氣把自己融成一攤水，再被一顆一顆雪球堆回來（hero:snowy，自家畫的原創造型，不是任何作品的角色）。
import type { Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：雪人熱得受不了，深吸一大口氣把營火吹熄——越吹火越大，最後一口吸進的是熱氣，自己融成一攤水。
// 小骷髏冷得發抖、一直往營火裡加柴；雪人一直熱得冒汗、一直吸一大口氣把火吹熄。
// 同一個「火一燒起來雪人就冒汗 → 深吸一口氣 → 呼！火熄了 → 小骷髏冷到發抖、雪人張開雙手好涼快」做三次，火一次比一次大、他吸得一次比一次大口：
// 第一次一小堆營火，輕輕一吹就熄，小骷髏抖一下；
// 第二次小骷髏丟一根柴進去、火大一號，雪人用力一吹，連小骷髏都被冷風吹得跌坐、冷到發抖，雪人得意大笑；
// 第三次前停一拍：小骷髏氣得跺腳，扛來一大捆柴丟進去，轟——火堆變成一座小山；雪人嚇得抱住桶子，想一想，硬著頭皮往前站、吸一口超大的氣……
// 反轉：吸進去的是大火的熱氣！他整個人漲紅、像燒開的水壺「嗶——」，頭上的桶子被蒸氣頂飛，嘩地融成一攤水——
// 水流過去「嘶——」，大火反而被他澆熄了。小骷髏愣一下，捏兩顆雪球丟過去，一大一小疊在水窪上，噗！雪人又堆回來，比讚亮相：「雪人」。
const S = 38 // 雪人的 size（refFill 0.97：站姿高約 0.88 × size）
const G = 77 - 0.42 * S
const SX = 110 // 前兩次站的地方
const SX3 = 100 // 第三次往前站一步
const J = 26 // 小骷髏
const JG = 77 - 0.42 * J
const JX = 36
const JX2 = 30 // 第二次被冷風吹得往後跌坐
const JX3 = 44 // 最後走近一點看水窪
const FX = 68 // 營火
const CF = 19 // 一小堆營火（campfire／campfire-out 同一個比例）
const BF = 38 // 大營火（bonfire／bonfire-out 同一個比例）
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
/** 雪人圖上的一點（u、v 是 512 畫布上的比例）換成舞台座標；x 是他站的地方 */
const on = (x: number, u: number, v: number): Vec => ({ x: x + (u - 0.5) * S, y: 77 + (v - 0.92) * S })
/** 小骷髏翻面（面向右）時，丟東西那隻手的位置 */
const HAND = (x: number): Vec => ({ x: x + 0.3 * J, y: JG - 0.4 * J })
/** 火焰的中心（營火 size c 在 FX） */
const flame = (c: number): Vec => ({ x: FX, y: 77 - 0.42 * c - 0.1 * c })

/** 營火一閃一閃（每 0.3 秒擠一下），from～to 之間 */
function flicker(actor: string, from: number, to: number, k = 0.06): Move[] {
  const out: Move[] = []
  for (let t = from; t < to - 0.2; t += 0.3) out.push({ at: t, actor, do: 'squash', amount: -k, dur: 0.28 })
  return out
}

/**
 * 主軸：深吸一口氣 → 呼！把火吹熄。k 是第幾次（0、1），越後面吸得越大口、吹得越用力。
 * at 是開始吸氣，回傳吹熄的那一刻 out。
 */
function puff(at: number, k: number, fire: string, c: number) {
  const big = 1.05 + 0.05 * k // 吸氣脹一圈
  const BLOW = at + 0.35 + 0.1 * k
  const OUT = BLOW + 0.18
  const mouth = on(SX, 0.3, 0.45)
  const moves: Move[] = [
    { at, actor: 'sn', do: 'swap', emoji: 'hero:snowy/inhale' },
    { at, actor: 'sn', do: 'scaleTo', amount: big, dur: 0.3, ease: 'out' },
    { at: at + 0.05, actor: 'sn', do: 'shake', amount: 0.25 + 0.2 * k, dur: BLOW - at - 0.08 },
    { at: BLOW, actor: 'sn', do: 'swap', emoji: 'hero:snowy/blow' },
    { at: BLOW, actor: 'sn', do: 'scaleTo', amount: 1 / big, dur: 0.25, ease: 'out' },
    { at: BLOW, actor: 'sn', do: 'moveTo', to: { x: SX + 2 + 2 * k, y: G }, dur: 0.12, ease: 'out' }, // 吹的反作用力往後退
    { at: OUT, actor: fire, do: 'swap', emoji: 'prop:campfire-out' },
    { at: OUT, actor: fire, do: 'squash', amount: 0.2, dur: 0.2 },
    { at: OUT + 0.3, actor: 'sn', do: 'moveTo', to: { x: SX, y: G }, dur: 0.2 },
  ]
  return {
    moves,
    fx: [
      { at: BLOW, dur: 0.35, kind: 'blow' as const, x: mouth.x, y: mouth.y, to: flame(c), n: 4 + 2 * k, scale: 1.2 + 0.4 * k },
      { at: OUT, kind: 'burst' as const, x: FX, y: flame(c).y, emoji: '💨', n: 4 + 2 * k, dur: 0.5, scale: 0.9 + 0.3 * k },
      { at: OUT + 0.05, kind: 'burst' as const, x: FX - 14, y: JG - 6, emoji: '❄️', n: 3 + 3 * k, dur: 0.6, scale: 0.8 + 0.3 * k },
    ],
    camera: [{ at: BLOW, dur: 0.25, do: 'shake' as const, amount: 0.4 + 0.5 * k }],
    cues: [
      { at, sfx: 'gulp' as const },
      { at: BLOW, sfx: 'whoosh' as const },
      { at: OUT, sfx: 'poof' as const },
    ],
    out: OUT,
  }
}

/** 吹熄以後：小骷髏冷到發抖（k 越大抖得越兇），雪人張開雙手好涼快 */
function relief(at: number, k: number): Move[] {
  return [
    { at, actor: 'j', do: 'swap', emoji: 'hero:jerry/cold' },
    { at, actor: 'j', do: 'shake', amount: 0.5 + 0.4 * k, dur: 0.8 },
    { at: at + 0.2, actor: 'sn', do: 'swap', emoji: 'hero:snowy/chill' },
    { at: at + 0.2, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 },
    { at: at + 0.5, actor: 'sn', do: 'tilt', amount: -6, dur: 0.4 },
  ]
}

/** 小骷髏丟一樣東西（木柴、雪球）進去：從手上沿著拋物線飛到 to */
function toss(at: number, actor: string, from: Vec, to: Vec, dur: number, arc: number): Move[] {
  return [
    { at: at - 0.2, actor: 'j', do: 'swap', emoji: 'hero:jerry/throw' },
    { at: at - 0.2, actor: 'j', do: 'squash', amount: -0.1, dur: 0.2 },
    { at: at - 0.01, actor, do: 'moveTo', to: from, dur: 0.01 },
    { at, actor, do: 'pop', dur: 0.08 },
    { at, actor, do: 'moveTo', to, dur, arc, ease: 'linear' },
    { at, actor, do: 'spin', times: 1, dur },
  ]
}

// ① 開場：小一堆營火，小骷髏伸手烤火，雪人熱到冒汗
const P1 = 0.5
const p1 = puff(P1, 0, 'fire', CF)
const R1 = p1.out + 0.05
// ② 第二次：丟一根柴，火大一號
const LOG = R1 + 0.8 // 柴丟出去
const LIT2 = LOG + 0.3 // 柴掉進去，火又燒起來、大一號
const C2 = CF * 1.35
const P2 = LIT2 + 0.45
const p2 = puff(P2, 1, 'fire', C2)
const R2 = p2.out + 0.05
const LAUGH2 = R2 + 0.5
// ③ 第三次：一大捆柴，火變成一座小山
const STOMP = LAUGH2 + 0.45
const LIFT = STOMP + 0.3
const BUNDLE = LIFT + 0.45 // 丟出去
const BOOM = BUNDLE + 0.3 // 轟！大營火
const PANIC = BOOM + 0.05
const DECIDE = PANIC + 0.55 // 停一拍：想一想，硬著頭皮
const STEP = DECIDE + 0.4 // 往前站一步
const SUCK = STEP + 0.35 // 吸一口超大的氣（吸進來的是熱氣）
const BIG = 1.2
const STEAM = SUCK + 0.75 // 漲紅、像水壺
const POP = STEAM + 0.35 // 桶子被頂飛
const MELT = POP + 0.05
const PUDDLE = MELT + 0.35
const SPREAD = PUDDLE + 0.1 // 水流過去
const HISS = SPREAD + 0.3 // 嘶——大火熄了
const BUCKET_DOWN = HISS + 0.2
// ④ 小骷髏把他堆回來
const LOOK = HISS + 0.35
const BALL1 = LOOK + 0.5
const BALL2 = BALL1 + 0.45
const SHOW = BALL2 + 0.45
const PX = SX3 - 7 // 攤開的水窪中心
const HEAD3 = on(SX3, 0.5, 0.12) // 桶子原本的位置
const BUCKET_REST: Vec = { x: SX3 + 16, y: 77 - 0.42 * 10 }
const B1 = 22 // 大雪球
const B2 = 15 // 小雪球
const B1_ON: Vec = { x: PX + 2, y: 77 - 0.42 * B1 }
const B2_ON: Vec = { x: PX + 2, y: B1_ON.y - 0.42 * B1 - 0.2 * B2 }

export default scene({
  duration: SHOW + 1.4,
  bg: { top: '#121842', bottom: '#B4567A', floor: '#7F86C6', scenery: 'night' },
  actors: [
    { id: 'tent', emoji: 'prop:tent', x: 12, y: 77 - 0.42 * 30, size: 30, tint: 'brightness(0.85)' },
    { id: 'pile', emoji: 'prop:snow-pile', x: 146, y: 77 - 0.42 * 22, size: 22, tint: 'brightness(0.92)' },
    { id: 'fire', emoji: 'prop:campfire', x: FX, y: 77 - 0.42 * CF, size: CF },
    { id: 'big', emoji: 'prop:bonfire', x: FX, y: 77 - 0.42 * BF, size: BF, hidden: true },
    { id: 'j', emoji: 'hero:jerry/reach', x: JX, y: JG, size: J, flip: true },
    { id: 'sn', emoji: 'hero:snowy/hot', x: SX, y: G, size: S },
    { id: 'log', emoji: 'prop:log', x: HAND(JX).x, y: HAND(JX).y, size: 9, hidden: true, float: true, pivot: 'center' },
    { id: 'bundle', emoji: 'prop:log-bundle', x: JX, y: JG - 0.62 * J, size: 15, hidden: true, float: true, pivot: 'center' },
    { id: 'bk', emoji: 'prop:snowy-bucket', x: HEAD3.x, y: HEAD3.y, size: 10, hidden: true, float: true, pivot: 'center' },
    { id: 'b1', emoji: 'prop:snowball', x: HAND(JX3).x, y: HAND(JX3).y, size: B1, hidden: true, float: true, pivot: 'center' },
    { id: 'b2', emoji: 'prop:snowball', x: HAND(JX3).x, y: HAND(JX3).y, size: B2, hidden: true, float: true, pivot: 'center' },
  ],
  moves: [
    // ① 營火劈啪燒；小骷髏伸手烤火，雪人熱到冒汗搧風、軟軟地往下垂
    ...flicker('fire', 0, p1.out),
    { at: 0.1, actor: 'sn', do: 'tilt', amount: 5, dur: 0.35 },
    { at: 0.15, actor: 'j', do: 'hop', amount: 1.5, dur: 0.2 },
    ...p1.moves,
    ...relief(R1, 0),

    // ② 小骷髏丟一根柴進去：火又燒起來、大一號
    ...toss(LOG, 'log', HAND(JX), { x: FX, y: 66 }, 0.3, 10),
    { at: LIT2, actor: 'log', do: 'vanish', dur: 0.05 },
    { at: LIT2, actor: 'fire', do: 'swap', emoji: 'prop:campfire' },
    { at: LIT2, actor: 'fire', do: 'scaleTo', amount: C2 / CF, dur: 0.25, ease: 'back' },
    { at: LIT2 + 0.05, actor: 'j', do: 'swap', emoji: 'hero:jerry/happy' },
    ...flicker('fire', LIT2 + 0.3, p2.out, 0.08),
    { at: LIT2 + 0.05, actor: 'sn', do: 'swap', emoji: 'hero:snowy/hot' },
    { at: LIT2 + 0.05, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 },
    ...p2.moves,
    ...relief(R2, 1),
    // 這次冷風連小骷髏都吹得往後跌坐
    { at: R2 - 0.02, actor: 'j', do: 'swap', emoji: 'hero:jerry/fall' },
    { at: R2 - 0.02, actor: 'j', do: 'moveTo', to: { x: JX2, y: JG }, dur: 0.25, ease: 'out' },
    { at: R2 + 0.3, actor: 'j', do: 'swap', emoji: 'hero:jerry/cold' },
    { at: LAUGH2, actor: 'sn', do: 'swap', emoji: 'hero:snowy/laugh' },
    { at: LAUGH2, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 },
    { at: LAUGH2 + 0.25, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 },

    // ③ 停一拍：小骷髏氣得跺腳，扛來一大捆柴
    { at: STOMP, actor: 'j', do: 'swap', emoji: 'hero:jerry/stomp' },
    { at: STOMP, actor: 'j', do: 'hop', amount: 2.5, dur: 0.18 },
    { at: STOMP, actor: 'j', do: 'moveTo', to: { x: JX, y: JG }, dur: 0.25 },
    { at: LIFT, actor: 'j', do: 'swap', emoji: 'hero:jerry/lift' },
    { at: LIFT - 0.01, actor: 'bundle', do: 'moveTo', to: { x: JX, y: JG - 0.62 * J }, dur: 0.01 },
    { at: LIFT, actor: 'bundle', do: 'pop', dur: 0.15 },
    { at: LIFT + 0.05, actor: 'j', do: 'shake', amount: 0.4, dur: BUNDLE - LIFT - 0.25 },
    { at: LIFT + 0.05, actor: 'bundle', do: 'shake', amount: 0.4, dur: BUNDLE - LIFT - 0.25 },
    // 嘿——丟進去
    { at: BUNDLE - 0.2, actor: 'j', do: 'swap', emoji: 'hero:jerry/throw' },
    { at: BUNDLE, actor: 'bundle', do: 'moveTo', to: { x: FX, y: 66 }, dur: 0.3, arc: 8, ease: 'linear' },
    { at: BUNDLE, actor: 'bundle', do: 'spin', times: 1, dur: 0.3 },
    { at: BOOM, actor: 'bundle', do: 'vanish', dur: 0.05 },
    // 轟！火堆變成一座小山
    { at: BOOM, actor: 'fire', do: 'vanish', dur: 0.05 },
    { at: BOOM, actor: 'big', do: 'pop', dur: 0.3 },
    { at: BOOM + 0.05, actor: 'j', do: 'swap', emoji: 'hero:jerry/happy' },
    { at: BOOM + 0.05, actor: 'j', do: 'hop', amount: 3, dur: 0.25 },
    ...flicker('big', BOOM + 0.35, HISS, 0.07),
    // 雪人嚇得抱住桶子往後縮
    { at: PANIC, actor: 'sn', do: 'swap', emoji: 'hero:snowy/panic' },
    { at: PANIC, actor: 'sn', do: 'hop', amount: 4, dur: 0.25 },
    { at: PANIC, actor: 'sn', do: 'moveTo', to: { x: SX + 5, y: G }, dur: 0.25, ease: 'out' },
    { at: PANIC + 0.25, actor: 'sn', do: 'shake', amount: 0.5, dur: DECIDE - PANIC - 0.25 },
    // 想一想……硬著頭皮，往前站一步
    { at: DECIDE, actor: 'sn', do: 'swap', emoji: 'hero:snowy/angry' },
    { at: DECIDE, actor: 'sn', do: 'hop', amount: 2, dur: 0.18 },
    { at: STEP, actor: 'sn', do: 'swap', emoji: 'hero:snowy/walk' },
    { at: STEP, actor: 'sn', do: 'moveTo', to: { x: SX3, y: G }, dur: 0.3 },
    { at: DECIDE + 0.1, actor: 'j', do: 'swap', emoji: 'hero:jerry/hug' },

    // 吸一口超大的氣——吸進去的是大火的熱氣
    { at: SUCK, actor: 'sn', do: 'swap', emoji: 'hero:snowy/inhale' },
    { at: SUCK, actor: 'sn', do: 'scaleTo', amount: BIG, dur: STEAM - SUCK, ease: 'out' },
    { at: SUCK + 0.05, actor: 'sn', do: 'shake', amount: 0.5, dur: STEAM - SUCK - 0.05 },
    { at: SUCK, actor: 'big', do: 'stretchTo', amount: 1.15, dur: 0.4 },
    // 漲紅、像燒開的水壺
    { at: STEAM, actor: 'sn', do: 'swap', emoji: 'hero:snowy/steam' },
    { at: STEAM, actor: 'sn', do: 'shake', amount: 0.8, dur: POP - STEAM },
    // 桶子被頂飛，整個人嘩地融下去
    { at: POP, actor: 'bk', do: 'moveTo', to: on(SX3, 0.5, 0.05), dur: 0.01 },
    { at: POP, actor: 'bk', do: 'pop', dur: 0.05 },
    { at: POP + 0.01, actor: 'bk', do: 'moveTo', to: { x: SX3 + 12, y: 27 }, dur: 0.4, ease: 'out' },
    { at: POP + 0.01, actor: 'bk', do: 'spin', times: 2, dur: 0.85 },
    { at: POP + 0.42, actor: 'bk', do: 'moveTo', to: BUCKET_REST, dur: BUCKET_DOWN - POP - 0.42, ease: 'in' },
    { at: MELT, actor: 'sn', do: 'swap', emoji: 'hero:snowy/melt' },
    { at: MELT, actor: 'sn', do: 'scaleTo', amount: 1 / BIG, dur: 0.2 },
    { at: PUDDLE, actor: 'sn', do: 'swap', emoji: 'hero:snowy/puddle' },
    // 水流過去，大火反而被他澆熄了
    { at: SPREAD, actor: 'sn', do: 'stretchTo', amount: 1.35, dur: 0.3, ease: 'out' },
    { at: SPREAD, actor: 'sn', do: 'moveTo', to: { x: PX, y: G }, dur: 0.3, ease: 'out' },
    { at: HISS, actor: 'big', do: 'swap', emoji: 'prop:bonfire-out' },
    { at: HISS, actor: 'big', do: 'stretchTo', amount: 1 / 1.15, dur: 0.2 },
    { at: HISS, actor: 'big', do: 'squash', amount: 0.15, dur: 0.25 },
    { at: HISS + 0.05, actor: 'j', do: 'swap', emoji: 'hero:jerry/surprised' },
    { at: HISS + 0.05, actor: 'j', do: 'hop', amount: 3, dur: 0.2 },
    { at: BUCKET_DOWN, actor: 'bk', do: 'squash', amount: 0.25, dur: 0.15 },
    { at: BUCKET_DOWN + 0.2, actor: 'sn', do: 'shake', amount: 0.3, dur: 0.4 },

    // ④ 小骷髏走過去看，捏兩顆雪球丟過去：一大、一小，疊在水窪上
    { at: LOOK, actor: 'j', do: 'swap', emoji: 'hero:jerry/walk' },
    { at: LOOK, actor: 'j', do: 'moveTo', to: { x: JX3, y: JG }, dur: 0.35 },
    ...toss(BALL1, 'b1', HAND(JX3), B1_ON, 0.35, 12),
    { at: BALL1 + 0.35, actor: 'b1', do: 'squash', amount: 0.2, dur: 0.15 },
    ...toss(BALL2, 'b2', HAND(JX3), B2_ON, 0.35, 10),
    { at: BALL2 + 0.35, actor: 'b2', do: 'squash', amount: 0.2, dur: 0.15 },
    { at: BALL2 + 0.35, actor: 'b1', do: 'squash', amount: 0.1, dur: 0.15 },
    // 噗！雪人堆回來了，比讚亮相
    { at: SHOW, actor: 'b1', do: 'vanish', dur: 0.05 },
    { at: SHOW, actor: 'b2', do: 'vanish', dur: 0.05 },
    { at: SHOW, actor: 'bk', do: 'vanish', dur: 0.05 },
    // 蒸氣散了，只剩熄掉的火堆（不跟亮相搶畫面）
    { at: SHOW, actor: 'big', do: 'swap', emoji: 'prop:campfire-out' },
    { at: SHOW, actor: 'sn', do: 'swap', emoji: 'hero:snowy/show' },
    { at: SHOW, actor: 'sn', do: 'stretchTo', amount: 1 / 1.35, dur: 0.01 },
    { at: SHOW, actor: 'sn', do: 'scaleTo', amount: 1.1, dur: 0.3, ease: 'back' },
    { at: SHOW, actor: 'sn', do: 'moveTo', to: { x: SX3 - 4, y: G }, dur: 0.01 },
    { at: SHOW + 0.05, actor: 'j', do: 'swap', emoji: 'hero:jerry/happy' },
    { at: SHOW + 0.5, actor: 'j', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 0.85, actor: 'sn', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 1.1, actor: 'j', do: 'hop', amount: 3, dur: 0.25 },
  ],
  fx: [
    { at: 0.05, kind: 'sweat', actor: 'sn', dur: 0.5 },
    ...p1.fx,
    { at: LIT2, kind: 'burst', x: FX, y: 62, emoji: '✨', n: 5, dur: 0.5, scale: 0.9 },
    { at: LIT2 + 0.1, kind: 'sweat', actor: 'sn', dur: 0.5 },
    { at: LIT2 + 0.2, kind: 'burst', actor: 'sn', emoji: '💨', n: 2, dx: 3, dy: 2, dur: 0.45, scale: 0.7 },
    ...p2.fx,
    { at: R2 + 0.1, kind: 'puff', actor: 'j', n: 5, dur: 0.4 },
    { at: STOMP + 0.1, kind: 'puff', actor: 'j', n: 4, dur: 0.35 },
    // 轟！
    { at: BOOM, kind: 'burst', x: FX, y: 50, emoji: '✨', n: 8, dur: 0.6, scale: 1.2 },
    { at: BOOM, kind: 'puff', x: FX, y: 76, n: 8, dur: 0.5 },
    { at: PANIC + 0.1, kind: 'sweat', actor: 'sn', dur: 0.5 },
    // 吸進來的是熱氣：一串煙從大火飄進他嘴裡
    { at: SUCK, dur: STEAM - SUCK, kind: 'blow', x: FX + 6, y: 50, to: on(SX3, 0.12, 0.5), n: 5, scale: 1.1 },
    // 嗶——桶子底下噴蒸氣
    { at: STEAM + 0.05, kind: 'burst', actor: 'sn', emoji: '💨', n: 4, dy: -2, dur: 0.35, scale: 1.1 },
    { at: POP, kind: 'burst', x: SX3, y: 40, emoji: '💨', n: 6, dur: 0.5, scale: 1.4 },
    { at: MELT, kind: 'burst', x: SX3, y: 70, emoji: '💧', n: 6, dur: 0.5, scale: 1 },
    { at: HISS, kind: 'burst', x: FX, y: 48, emoji: '💨', n: 8, dur: 0.7, scale: 1.4 },
    { at: BUCKET_DOWN, kind: 'burst', x: BUCKET_REST.x, y: 72, emoji: '💧', n: 4, dur: 0.4, scale: 0.8 },
    { at: BALL2 + 0.35, kind: 'puff', x: PX, y: 76, n: 6, dur: 0.4 },
    // 亮相：雪花和星星往上噴（不蓋到臉）
    { at: SHOW, kind: 'burst', x: SX3 - 4, y: 22, emoji: '❄️', n: 8, dur: 0.8, scale: 1.2 },
    { at: SHOW + 0.05, kind: 'burst', actor: 'sn', emoji: '✨', n: 8, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'sn', emoji: '🎉', n: 6, dy: -16, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.35, to: aim({ x: 74, y: 52 }, 1.35) },
    ...p1.camera,
    { at: LIT2, dur: 0.25, do: 'punch', amount: 0.05, to: { x: FX, y: 64 } },
    ...p2.camera,
    { at: R2, dur: 0.3, do: 'shake', amount: 0.6 },
    // 轟！
    { at: BOOM, dur: 0.35, do: 'punch', amount: 0.08, to: { x: FX, y: 55 } },
    { at: BOOM, dur: 0.4, do: 'shake', amount: 1.4 },
    // 停一拍到吸氣：推近一點（小骷髏、大火、雪人都在畫面裡）
    { at: DECIDE - 0.1, dur: 0.6, do: 'zoom', amount: 1.45, to: aim({ x: 80, y: 52 }, 1.45) },
    { at: POP, dur: 0.3, do: 'punch', amount: 0.04, to: { x: 84, y: 55 } },
    { at: POP, dur: 0.4, do: 'shake', amount: 1.2 },
    // 水流過去、火熄了：退一點，整堆火和水窪都看得到
    { at: SPREAD, dur: 0.4, do: 'zoom', amount: 1.35, to: aim({ x: 78, y: 54 }, 1.35) },
    { at: HISS, dur: 0.35, do: 'shake', amount: 0.8 },
    // 亮相
    { at: SHOW, dur: 0.4, do: 'zoom', amount: 1.45, to: aim({ x: 82, y: 50 }, 1.45) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.8 },
  ],
  lights: [
    { at: BOOM, dur: 0.05, level: -0.3 },
    { at: BOOM + 0.05, dur: 0.35, level: 0 },
    { at: SHOW, dur: 0.05, level: -0.25 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    ...p1.cues,
    { at: R1 + 0.2, sfx: 'blip' },
    { at: LOG - 0.2, sfx: 'whoosh' },
    { at: LIT2, sfx: 'crack' },
    ...p2.cues,
    { at: R2, sfx: 'plop' },
    { at: LAUGH2, sfx: 'hic' },
    { at: STOMP, sfx: 'bonk' },
    { at: BUNDLE, sfx: 'whoosh' },
    { at: BOOM, sfx: 'rumble' },
    { at: BOOM + 0.05, sfx: 'crack' },
    { at: PANIC, sfx: 'boing' },
    { at: SUCK, sfx: 'gulp' },
    { at: STEAM, sfx: 'laser' },
    { at: POP, sfx: 'boing' },
    { at: MELT, sfx: 'deflate' },
    { at: PUDDLE, sfx: 'splash' },
    { at: HISS, sfx: 'slide' },
    { at: BUCKET_DOWN, sfx: 'clink' },
    { at: BALL1 + 0.35, sfx: 'plop' },
    { at: BALL2 + 0.35, sfx: 'plop' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.15, say: '雪人' },
  ],
})
