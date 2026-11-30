import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 大腳怪的大腳：大腳怪（hero:bigfoot）的腳太大，走路又不看下面，一直踩到東西。大腳是這本的明星，鏡頭與道具都圍著那雙腳。
// 腳好大：他咚咚咚走進來，每一步地都在震；小鼠站在他腳邊還沒有一根腳趾大，他抬起一隻大腳亮給你看，一跺，小鼠被震飛、逃走。
// 走來走去：他抬頭吹口哨，往左走、轉身往右走、再轉回來，每一步都震得香菇跳起來；最後一步「啾」一聲——腳下有東西（W1）。
// 腳下有蛙：抬起腳，一隻青蛙被踩成一張餅；啵一聲彈回來，一跳跳到他的鼻子上，搖頭、跳、伸手抓都甩不掉；青蛙眨眨眼自己跳走（回到 W1）。
// 腳下有星：抬起腳，一顆燙得發紅的星星；他抱著腳單腳跳來跳去，一跳——另一隻腳又踩到星星上！換腳再跳；星星咻一聲飛回天上（回到 W1）。
// 腳下有龜：抬起腳，一隻烏龜縮進殼裡；他一屁股坐上去，烏龜伸出腳載著他咻一聲跑出畫面，繞一圈從另一邊衝回來、緊急煞車，
//   他飛出去一屁股坐在地上；烏龜慢慢走掉（回到 W1）。
// 腳好累、黑黑的：他累得搖搖晃晃、一屁股坐下，兩個大腳底朝前，一坨一坨黑泥巴黏上去，冒臭氣、蒼蠅繞一繞飛走（W2）。
// 去河裡洗（對的）：一條河啵一聲出現，他把腳伸進去，泥巴洗掉，三條小金魚跳起來親他的腳底；他癢到躺下去大腳朝天亂踢、笑出眼淚，
//   爬起來亮出乾淨的大腳底；河變小不見。
// 去茶裡洗：一大碗熱茶出現在腳下，兩隻大腳泡進去，先很舒服……好燙！整隻咻一聲跳上天，天上叮一顆星；茶碗不見，他掉下來一屁股坐回原地，腳還是黑的、冒煙（回到 W2）。
// 去土裡洗：一大堆土把他的腳埋起來，一個澆水壺飛來澆水，土上長出小芽、開出花；他用力拔，啵一聲跳出來，腳趾上還頂著花，花掉下來，腳一樣黑（回到 W2）。
// 他知道了：想一想，抬腳看腳下，轉身踮著腳、低著頭慢慢走；一隻青蛙跳到前面，他小心地一大步跨過去，好得意。
// 回馬槍：他還是低著頭走——砰！一頭撞上大樹，葉子掉下來，他坐在地上頭上腫一個包；那隻青蛙又跳到他的鼻子上，他自己也笑了。
//
// 站位（接戲靠這幾個數字）：大腳怪 size 36（他把格子站滿）、站在 x 88（BX，朝左）。大樹一直在右邊 x 142（最後一頁撞的那一棵）。
// W1（等「腳下有＿」）：surprised 站在 BX，什麼都沒有。W2（等「大腳去＿裡洗一洗」）：dizzy 坐在 BX，兩個腳底黏著三坨黑泥巴（MUDS）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
const BG = { top: '#A8DDF2', bottom: '#F3FAE6', floor: '#A9D46E', scenery: 'forest' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

// —— 大腳怪
const S = 36
const G = gy(S)
const BX = 88
const B = (pose: string) => `hero:bigfoot/${pose}`
const bs = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'bf', do: 'swap', emoji: B(pose), ...more })
const bf = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'bf', emoji: B(pose), x: BX, y: G, size: S, ...more })
/** 大腳怪圖上 (u, v) 那一點在舞台上的位置（他站在 x、y；flip 時左右反過來） */
const on = (x: number, y: number, u: number, v: number, flip = false): Vec => ({ x: +(x + (flip ? 0.5 - u : u - 0.5) * S).toFixed(1), y: +(y + (v - 0.5) * S).toFixed(1) })
/**
 * 站在別人身上的小東西（青蛙坐在鼻子上）：引擎會把小角色放大、離地高度也跟著放大（castScale），
 * 要讓它的腳底真的落在 feet 這個高度，劇本裡的 y 要先除回去
 */
const perch = (x: number, feet: number, size: number): Vec => ({ x, y: +(77 - (77 - feet) / castScale(size) - 0.42 * size).toFixed(1) })
/** 抬起腳以後退到這裡（腳下的東西露出來，在 STEP） */
const BACK = BX + 6
/** 被踩到的東西：原本在他左腳底下 */
const STEP = BX - 16

// —— 一直都在的布景：右邊的大樹（最後一頁撞的那一棵）、左邊的香菇和小花（他走路時被震得跳起來）
const TREE: Actor = { id: 'tree', emoji: 'prop:tree', x: 142, y: gy(58), size: 58 }
const DECO: Actor[] = [
  TREE,
  { id: 'mush', emoji: '🍄', x: 26, y: gy(9), size: 9 },
  { id: 'daisy', emoji: '🌼', x: 40, y: gy(7), size: 7 },
]

/** 大腳一踩：地一震、揚一團灰、香菇小花跳起來 */
function thumps(times: number[], xs: number[], amount = 0.7) {
  const moves: Move[] = times.flatMap((at): Move[] => [
    { at, actor: 'mush', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: at + 0.03, actor: 'daisy', do: 'hop', amount: 2, dur: 0.2 },
  ])
  const fx: Fx[] = times.map((at, i): Fx => ({ at, kind: 'puff', x: xs[i], y: 76, dur: 0.45 }))
  const camera: Cam[] = times.map((at): Cam => ({ at, dur: 0.15, do: 'shake', amount }))
  const cues: Cue[] = times.map((at): Cue => ({ at, sfx: 'bonk' }))
  return { moves, fx, camera, cues }
}

// —— W2：坐著（dizzy，兩個大腳底朝前），腳底黏著黑泥巴
/** dizzy 坐在 BX 時三坨泥巴的位置：左腳底、右腳底、左腳趾 */
const MUD_AT: [number, number][] = [[0.225, 0.83], [0.566, 0.86], [0.22, 0.7]]
const MUD_SIZE = [10, 10, 6]
const MUD_TINT = 'brightness(0.55)'
/** 泥巴圖的內容中心在 v 0.695：要讓中心落在 p，y 往上提 0.195 × size */
const mudPos = (i: number, x = BX, y = G): Vec => {
  const p = on(x, y, ...MUD_AT[i])
  return { x: p.x, y: +(p.y - 0.195 * MUD_SIZE[i]).toFixed(1) }
}
const MUDS = (more: Partial<Actor> = {}): Actor[] =>
  MUD_AT.map((_, i): Actor => ({ id: `mud${i}`, emoji: 'prop:mud', ...mudPos(i), size: MUD_SIZE[i], float: true, tint: MUD_TINT, ...more }))
const mudsOff = (at: number): Move[] => MUD_AT.map((_, i): Move => ({ at, actor: `mud${i}`, do: 'vanish', dur: 0.08 }))
const mudsOn = (at: number): Move[] => MUD_AT.map((_, i): Move => ({ at: +(at + i * 0.12).toFixed(2), actor: `mud${i}`, do: 'pop', dur: 0.2 }))
/** 腳底冒臭氣（W2 等著的樣子） */
const stinky = (at: number, dur: number): Fx[] => [
  { at, kind: 'stink', x: BX - 12, y: 72, dur },
]

const scenes: Scenes = {
  // 大腳怪的腳好大好大！——他咚咚咚從右邊走進來，每一步地都在震；小鼠站在他腳邊還沒有一根腳趾大，
  // 他抬起一隻大腳亮給你看，一跺，小鼠被震飛、逃走；他害羞地拿圍巾遮臉
  big: (() => {
    const steps = thumps([0.45, 0.85, 1.25, 1.65], [148, 132, 116, 104], 0.9)
    const MS = 14
    const MY = gy(MS)
    return scene({
      duration: 5.8,
      bg: BG,
      actors: [
        ...DECO,
        { id: 'mouse', emoji: 'hero:mouse/idle', x: 66, y: MY, size: MS, flip: true },
        bf('walk', { x: 180 }),
      ],
      moves: [
        { at: 0.05, actor: 'bf', do: 'moveTo', to: { x: 98, y: G }, dur: 1.6, ease: 'out' },
        ...steps.moves,
        // 小鼠每一步都被震得跳一下
        ...[0.45, 0.85, 1.25, 1.65].map((at): Move => ({ at: at + 0.02, actor: 'mouse', do: 'hop', amount: 3, dur: 0.2 })),
        { at: 0.5, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/surprised' },
        bs(1.7, 'idle'),
        // 小鼠跑到腳邊比一比：還沒有一根腳趾大
        { at: 1.9, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/walk' },
        { at: 1.9, actor: 'mouse', do: 'moveTo', to: { x: 76, y: MY }, dur: 0.5 },
        { at: 2.4, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/surprised' },
        // 抬起一隻大腳亮給你看
        bs(2.5, 'show'),
        { at: 2.5, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 2.9, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/scared' },
        { at: 2.9, actor: 'mouse', do: 'shake', amount: 0.8, dur: 0.6 },
        // 一跺！小鼠被震飛
        { at: 3.55, actor: 'bf', do: 'squash', amount: -0.15, dur: 0.2 },
        bs(3.75, 'stomp'),
        { at: 3.75, actor: 'bf', do: 'squash', amount: 0.2, dur: 0.25 },
        { at: 3.78, actor: 'mouse', do: 'hop', amount: 12, dur: 0.5 },
        { at: 3.78, actor: 'mouse', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
        { at: 3.78, actor: 'mush', do: 'hop', amount: 4, dur: 0.3 },
        { at: 3.8, actor: 'daisy', do: 'hop', amount: 3, dur: 0.3 },
        { at: 4.3, actor: 'mouse', do: 'swap', emoji: 'hero:mouse/flee' },
        { at: 4.35, actor: 'mouse', do: 'moveTo', to: { x: -20, y: MY }, dur: 0.8, ease: 'in' },
        // 嚇到人了：害羞地拿圍巾遮臉
        bs(4.5, 'blush'),
        { at: 4.6, actor: 'bf', do: 'tilt', amount: -6, dur: 0.5 },
        { at: 5.2, actor: 'bf', do: 'tilt', amount: 5, dur: 0.5 },
      ],
      fx: [
        ...steps.fx,
        { at: 0.5, kind: 'pop', actor: 'mouse', emoji: '❗', dur: 0.6 },
        { at: 2.55, kind: 'burst', actor: 'bf', emoji: '✨', n: 8, dy: -4, dur: 0.8 },
        { at: 2.95, kind: 'sweat', actor: 'mouse', dur: 0.7 },
        { at: 3.75, kind: 'puff', x: 86, y: 75, dur: 0.5 },
        { at: 3.75, kind: 'puff', x: 106, y: 75, dur: 0.5 },
        { at: 4.4, kind: 'pop', actor: 'mouse', emoji: '😱', dur: 0.7 },
        { at: 4.7, kind: 'burst', actor: 'bf', emoji: '💗', n: 4, dur: 0.7 },
      ],
      camera: [
        ...steps.camera,
        { at: 2.5, dur: 0.35, do: 'punch', amount: 0.08, to: { x: 90, y: 56 } },
        { at: 3.75, dur: 0.4, do: 'shake', amount: 1.8 },
      ],
      cues: [
        ...steps.cues,
        { at: 1.9, say: '大腳怪的腳好大好大！' },
        { at: 2.5, sfx: 'boing' },
        { at: 3.75, sfx: 'bonk' },
        { at: 4.35, sfx: 'whoosh' },
      ],
    })
  })(),

  // 他走來走去，不看下面。——抬頭吹口哨，往左走、轉身往右走、再轉回來，每一步都震得香菇跳起來；
  // 最後一步「啾」一聲：腳下有東西！愣住、歪頭（W1）
  walk: (() => {
    const t1 = [0.75, 1.2, 1.65]
    const t2 = [2.3, 2.8, 3.3]
    const t3 = [3.95]
    const steps = thumps([...t1, ...t2, ...t3], [80, 66, 52, 72, 88, 104, 82])
    return scene({
      duration: 6.2,
      bg: BG,
      actors: [...DECO, bf('blush', { x: 98 })],
      moves: [
        bs(0.2, 'walk'),
        { at: 0.3, actor: 'bf', do: 'moveTo', to: { x: 56, y: G }, dur: 1.4, ease: 'linear' },
        ...steps.moves,
        // 轉身往右走
        { at: 1.75, actor: 'bf', do: 'flip' },
        { at: 1.85, actor: 'bf', do: 'moveTo', to: { x: 104, y: G }, dur: 1.45, ease: 'linear' },
        // 再轉回來：最後一步踩下去——啾！
        { at: 3.35, actor: 'bf', do: 'flip' },
        { at: 3.45, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.5, ease: 'out' },
        bs(4.15, 'surprised'),
        { at: 4.15, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        { at: 4.7, actor: 'bf', do: 'tilt', amount: -8, dur: 0.5 },
        { at: 5.4, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.4 },
      ],
      fx: [
        ...steps.fx,
        // 不看下面：抬頭吹口哨
        { at: 0.5, kind: 'zzz', actor: 'bf', emoji: '🎵', dx: -6, dur: 1.4 },
        { at: 2.1, kind: 'zzz', actor: 'bf', emoji: '🎶', dx: 6, dur: 1.3 },
        { at: 3.95, kind: 'burst', x: STEP, y: 74, emoji: '💫', n: 4, scale: 0.8, dur: 0.5 },
        { at: 4.2, kind: 'pop', actor: 'bf', emoji: '❓', dur: 1.6 },
      ],
      camera: [...steps.camera],
      cues: [
        ...steps.cues,
        { at: 0.5, say: '他走來走去，不看下面。' },
        { at: 4.0, sfx: 'deflate' },
        { at: 4.15, sfx: 'boing' },
      ],
    })
  })(),

  // 是蛙！蛙跳到他的鼻子上！——抬起腳，一隻青蛙被踩成一張餅；啵一聲彈回來，一跳跳到他的鼻子上，
  // 搖頭、跳、伸手抓都甩不掉；青蛙眨眨眼，自己跳走（回到 W1）
  'step:蛙': (() => {
    const F = 13
    const NOSE = on(BACK, G, 0.406, 0.344)
    /** 青蛙坐在鼻子上：腳底壓在嘴巴那裡，身體蓋住鼻子和眼睛 */
    const ON_NOSE = perch(NOSE.x, NOSE.y + 6, F)
    const shakeBoth = (at: number, amount: number, dur: number): Move[] => [
      { at, actor: 'bf', do: 'shake', amount, dur },
      { at, actor: 'frog', do: 'shake', amount, dur },
    ]
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        ...DECO,
        bf('surprised'),
        { id: 'frog', emoji: 'prop:frog-flat', x: STEP, y: gy(F), size: F, hidden: true },
      ],
      moves: [
        // 抬起腳，往後退一步：腳下是一張青蛙餅
        bs(0.1, 'sole'),
        { at: 0.1, actor: 'bf', do: 'moveTo', to: { x: BACK, y: G }, dur: 0.25, ease: 'out' },
        { at: 0.15, actor: 'frog', do: 'pop', dur: 0.2 },
        bs(0.6, 'surprised'),
        { at: 0.6, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        // 青蛙餅抖一抖……啵！彈回來
        { at: 0.9, actor: 'frog', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 1.3, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
        { at: 1.3, actor: 'frog', do: 'squash', amount: -0.35, dur: 0.3 },
        // 一跳跳到鼻子上
        { at: 1.6, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 1.6, actor: 'frog', do: 'moveTo', to: ON_NOSE, arc: 12, dur: 0.45, ease: 'out' },
        { at: 2.05, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
        { at: 2.05, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 2.05, actor: 'bf', do: 'tilt', amount: 8, dur: 0.35 },
        // 搖頭甩：甩不掉
        bs(2.5, 'angry'),
        ...shakeBoth(2.55, 1.6, 0.6),
        // 跳起來甩：青蛙跟著一起跳
        { at: 3.25, actor: 'bf', do: 'hop', amount: 6, dur: 0.4 },
        { at: 3.25, actor: 'frog', do: 'hop', amount: 6, dur: 0.4 },
        // 伸手抓：青蛙一跳閃開又坐回去
        bs(3.8, 'reach'),
        { at: 3.85, actor: 'frog', do: 'hop', amount: 7, dur: 0.4 },
        { at: 4.3, actor: 'frog', do: 'swap', emoji: 'prop:frog-wink' },
        { at: 4.3, actor: 'frog', do: 'scaleTo', amount: 0.79, dur: 0.01 },
        bs(4.35, 'cry'),
        // 青蛙自己跳走
        { at: 4.9, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 4.9, actor: 'frog', do: 'scaleTo', amount: 1 / 0.79, dur: 0.01 },
        { at: 4.9, actor: 'frog', do: 'moveTo', to: { x: 52, y: gy(F) }, arc: 10, dur: 0.45 },
        { at: 5.4, actor: 'frog', do: 'moveTo', to: { x: 14, y: gy(F) }, arc: 8, dur: 0.4 },
        { at: 5.8, actor: 'frog', do: 'vanish', dur: 0.1 },
        bs(5.0, 'surprised'),
        { at: 5.1, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.35 },
        { at: 5.7, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.35 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: STEP, y: 70, emoji: '💫', n: 4, scale: 0.8, dur: 0.5 },
        { at: 0.6, kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.6 },
        { at: 1.3, kind: 'burst', x: STEP, y: 68, emoji: '✨', n: 6, dur: 0.5 },
        { at: 2.05, kind: 'burst', ...ON_NOSE, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.6, kind: 'sweat', actor: 'bf', dx: 8, dur: 0.8 },
        { at: 4.3, kind: 'burst', x: ON_NOSE.x - 6, y: ON_NOSE.y - 4, emoji: '💗', n: 3, scale: 0.7, dur: 0.6 },
        { at: 5.25, kind: 'sweat', actor: 'bf', dur: 0.7 },
      ],
      camera: [
        { at: 2.05, dur: 0.3, do: 'punch', amount: 0.08, to: { x: NOSE.x, y: NOSE.y } },
      ],
      cues: [
        { at: 0.15, sfx: 'deflate' },
        { at: 0.5, say: '是蛙！蛙跳到他的鼻子上！' },
        { at: 1.3, sfx: 'boing' },
        { at: 2.05, sfx: 'plop' },
        { at: 2.55, sfx: 'slide' },
        { at: 3.25, sfx: 'boing' },
        { at: 3.85, sfx: 'whoosh' },
        { at: 4.9, sfx: 'boing' },
      ],
    })
  })(),

  // 是星！好熱！好熱！——抬起腳，一顆燙得發紅的星星；他抱著腳單腳跳來跳去，一跳——另一隻腳又踩到星星上！
  // 換腳再跳；星星咻一聲飛回天上（回到 W1）
  'step:星': (() => {
    const SZ = 15
    const SY = gy(SZ)
    /** 抱腳單腳跳：每一跳落在 xs[i]，flip 是換抱另一隻腳 */
    const hops = (t0: number, xs: number[], gap = 0.4): Move[] => xs.flatMap((x, i): Move[] => [
      { at: +(t0 + i * gap).toFixed(2), actor: 'bf', do: 'moveTo', to: { x, y: G }, dur: gap - 0.02 },
      { at: +(t0 + i * gap).toFixed(2), actor: 'bf', do: 'hop', amount: 6, dur: gap - 0.02 },
    ])
    const h1 = [0.5, 0.9, 1.3, 1.7]
    const h2 = [3.05, 3.45, 3.85]
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        ...DECO,
        bf('surprised'),
        { id: 'star', emoji: 'prop:star-hot', x: STEP, y: SY, size: SZ, hidden: true, pivot: 'center' },
      ],
      moves: [
        bs(0.1, 'sole'),
        { at: 0.1, actor: 'bf', do: 'moveTo', to: { x: BACK, y: G }, dur: 0.25, ease: 'out' },
        { at: 0.15, actor: 'star', do: 'pop', dur: 0.25 },
        { at: 0.6, actor: 'star', do: 'squash', amount: -0.15, dur: 0.4 },
        // 好燙！抱著腳單腳跳
        bs(0.45, 'ouch'),
        ...hops(0.5, [102, 108, 100, 92]),
        { at: 1.2, actor: 'star', do: 'squash', amount: -0.12, dur: 0.4 },
        // 一跳……另一隻腳正好又踩在星星上
        bs(2.1, 'surprised'),
        { at: 2.1, actor: 'bf', do: 'moveTo', to: { x: STEP - 8, y: G }, arc: 7, dur: 0.4 },
        { at: 2.5, actor: 'star', do: 'squash', amount: 0.35, dur: 0.3 },
        { at: 2.5, actor: 'bf', do: 'squash', amount: 0.2, dur: 0.2 },
        // 換抱另一隻腳，往回跳
        { at: 2.7, actor: 'bf', do: 'flip' },
        bs(2.7, 'ouch'),
        { at: 2.7, actor: 'bf', do: 'hop', amount: 14, dur: 0.35 },
        ...hops(3.05, [STEP + 12, 92, 100]),
        // 星星受不了，咻一聲飛回天上
        { at: 4.3, actor: 'star', do: 'hop', amount: 3, dur: 0.2 },
        { at: 4.5, actor: 'star', do: 'moveTo', to: { x: STEP - 10, y: -24 }, dur: 0.6, ease: 'in' },
        { at: 4.5, actor: 'star', do: 'spin', times: 2, dur: 0.6 },
        { at: 5.15, actor: 'star', do: 'vanish', dur: 0.05 },
        { at: 4.35, actor: 'bf', do: 'flip' },
        bs(4.35, 'surprised'),
        { at: 5.3, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.35 },
        { at: 5.8, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.35 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: STEP, y: 66, emoji: '✨', n: 6, dur: 0.6 },
        { at: 0.2, kind: 'burst', ...on(BACK, G, 0.25, 0.45), emoji: '🔥', n: 3, scale: 0.8, dur: 0.5 },
        // 抱著的那隻腳一直冒煙
        ...[0.55, 0.95, 1.35, 1.75].map((at): Fx => ({ at, kind: 'puff', actor: 'bf', dx: -9, dy: 14, dur: 0.4 })),
        ...[0.9, 1.7].map((at): Fx => ({ at, kind: 'pop', x: STEP, y: 56, emoji: '♨️', scale: 0.9, dur: 0.6 })),
        { at: 2.5, kind: 'burst', x: STEP, y: 70, emoji: '💥', n: 1, dur: 0.35 },
        { at: 2.55, kind: 'burst', x: STEP, y: 68, emoji: '🔥', n: 5, dur: 0.6 },
        { at: 2.6, kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.5 },
        ...[3.1, 3.5, 3.9].map((at): Fx => ({ at, kind: 'puff', actor: 'bf', dx: 9, dy: 14, dur: 0.4 })),
        { at: 4.5, kind: 'burst', x: STEP, y: 60, emoji: '✨', n: 8, dur: 0.7 },
        { at: 4.6, kind: 'pop', actor: 'bf', emoji: '😮‍💨', dx: -8, dur: 0.9 },
        { at: 5.5, kind: 'sweat', actor: 'bf', dur: 0.7 },
      ],
      camera: [
        { at: 2.5, dur: 0.35, do: 'punch', amount: 0.08, to: { x: STEP, y: 62 } },
        { at: 2.5, dur: 0.3, do: 'shake', amount: 1.2 },
      ],
      cues: [
        { at: 0.15, sfx: 'blip' },
        { at: 0.45, sfx: 'boing' },
        { at: 0.5, say: '是星！好熱！好熱！' },
        ...[0.9, 1.3, 1.7].map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 2.5, sfx: 'bonk' },
        { at: 2.7, sfx: 'boing' },
        ...[3.45, 3.85].map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 4.5, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是龜！他坐在龜上跑了！——抬起腳，一隻烏龜縮進殼裡；他一屁股坐上去，烏龜伸出腳載著他咻一聲跑出畫面，
  // 繞一圈從另一邊衝回來、緊急煞車，他飛出去一屁股坐在地上；烏龜慢慢走掉（回到 W1）
  'step:龜': (() => {
    const T = 22
    const TY = gy(T)
    const SHELL = STEP + 0.074 * T
    /** 坐在殼上：happy 的屁股（圖的 v 0.8）壓在殼頂 */
    const SIT_SHELL: Vec = { x: SHELL + 2, y: +(TY + (0.42 - 0.5) * T - 0.3 * S).toFixed(1) }
    const SIT_LEGS: Vec = { x: SIT_SHELL.x, y: +(SIT_SHELL.y - 1.6).toFixed(1) }
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        ...DECO,
        bf('surprised'),
        { id: 'turtle', emoji: 'prop:turtle', x: STEP, y: TY, size: T, hidden: true },
      ],
      moves: [
        bs(0.1, 'sole'),
        { at: 0.1, actor: 'bf', do: 'moveTo', to: { x: BACK, y: G }, dur: 0.25, ease: 'out' },
        { at: 0.15, actor: 'turtle', do: 'pop', dur: 0.2 },
        // 縮進殼裡
        { at: 0.55, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
        { at: 0.55, actor: 'turtle', do: 'moveTo', to: { x: SHELL, y: TY }, dur: 0.01 },
        bs(0.6, 'surprised'),
        { at: 0.9, actor: 'bf', do: 'tilt', amount: -10, dur: 0.4 },
        // 一屁股坐上去
        bs(1.25, 'happy'),
        { at: 1.25, actor: 'bf', do: 'moveTo', to: SIT_SHELL, arc: 6, dur: 0.35 },
        { at: 1.6, actor: 'turtle', do: 'squash', amount: 0.25, dur: 0.25 },
        // 烏龜伸出腳——咻！載著他跑出畫面
        { at: 1.95, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
        { at: 1.95, actor: 'turtle', do: 'moveTo', to: { x: STEP, y: TY }, dur: 0.01 },
        { at: 1.95, actor: 'bf', do: 'moveTo', to: SIT_LEGS, dur: 0.1 },
        { at: 2.3, actor: 'turtle', do: 'moveTo', to: { x: -40, y: TY }, dur: 0.6, ease: 'in', anticipate: 3 },
        { at: 2.3, actor: 'bf', do: 'moveTo', to: { x: -40 + (SIT_LEGS.x - STEP), y: SIT_LEGS.y }, arc: 1, dur: 0.6, ease: 'in', anticipate: 3 },
        // 風把香菇和小花吹得東倒西歪
        { at: 2.75, actor: 'daisy', do: 'tilt', amount: -25, dur: 0.6 },
        { at: 2.8, actor: 'mush', do: 'tilt', amount: -20, dur: 0.6 },
        // 繞一圈，從右邊衝回來、緊急煞車
        { at: 2.95, actor: 'turtle', do: 'moveTo', to: { x: 200, y: TY }, dur: 0.01 },
        { at: 2.95, actor: 'bf', do: 'moveTo', to: { x: 200 + (SIT_LEGS.x - STEP), y: SIT_LEGS.y }, dur: 0.01 },
        { at: 3.0, actor: 'turtle', do: 'moveTo', to: { x: 108, y: TY }, dur: 0.85, ease: 'out' },
        { at: 3.0, actor: 'bf', do: 'moveTo', to: { x: 108 + (SIT_LEGS.x - STEP), y: SIT_LEGS.y }, arc: 1, dur: 0.85, ease: 'out' },
        { at: 3.85, actor: 'turtle', do: 'squash', amount: 0.3, dur: 0.3 },
        // 他飛出去，一屁股坐在地上
        { at: 3.85, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, arc: 10, dur: 0.5, ease: 'out' },
        { at: 3.85, actor: 'bf', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
        bs(4.35, 'dizzy'),
        // 烏龜轉身，慢慢走掉
        { at: 4.6, actor: 'turtle', do: 'flip' },
        { at: 4.7, actor: 'turtle', do: 'moveTo', to: { x: 186, y: TY }, dur: 1.7, ease: 'linear' },
        bs(5.6, 'surprised'),
        { at: 5.6, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.0, actor: 'bf', do: 'tilt', amount: -6, dur: 0.4 },
        { at: 6.3, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.35 },
      ],
      fx: [
        { at: 0.2, kind: 'pop', actor: 'turtle', emoji: '💢', dur: 0.6 },
        { at: 0.6, kind: 'pop', actor: 'bf', emoji: '❓', dur: 0.6 },
        { at: 1.95, kind: 'pop', actor: 'turtle', emoji: '💢', dx: -6, dur: 0.6 },
        { at: 2.3, kind: 'pop', actor: 'bf', emoji: '😆', dx: -8, dur: 0.6 },
        ...[2.35, 2.45, 2.55, 2.65].map((at, i): Fx => ({ at, kind: 'puff', x: STEP - 8 - i * 16, y: 74, dur: 0.5 })),
        ...[3.05, 3.2, 3.35, 3.5].map((at, i): Fx => ({ at, kind: 'puff', x: 150 - i * 12, y: 74, dur: 0.5 })),
        { at: 2.95, kind: 'pop', x: 70, y: 40, emoji: '❗', dur: 0.4 },
        { at: 3.85, kind: 'puff', x: 104, y: 74, dur: 0.5 },
        { at: 4.4, kind: 'dizzy', actor: 'bf', dy: 6, dur: 1.2 },
        { at: 4.7, kind: 'pop', actor: 'turtle', emoji: '😤', dur: 0.8 },
      ],
      camera: [
        { at: 2.2, dur: 0.4, do: 'zoom', amount: 1.15, to: { x: 80, y: 50 } },
        { at: 4.35, dur: 0.3, do: 'shake', amount: 1.4 },
        { at: 4.6, dur: 0.5, do: 'zoom', amount: 1.3, to: { x: 92, y: 54 } },
      ],
      cues: [
        { at: 0.15, sfx: 'plop' },
        { at: 0.55, sfx: 'tap' },
        { at: 0.6, say: '是龜！他坐在龜上跑了！' },
        { at: 1.6, sfx: 'plop' },
        { at: 2.3, sfx: 'whoosh' },
        { at: 3.0, sfx: 'whoosh' },
        { at: 3.85, sfx: 'slide' },
        { at: 4.35, sfx: 'bonk' },
      ],
    })
  })(),

  // 他的大腳好累，黑黑的。——拖著腳一屁股坐下，兩個大腳底朝前，一坨一坨黑泥巴黏上去，冒臭氣、蒼蠅繞一繞飛走（W2）
  dirty: scene({
    duration: 5.8,
    bg: BG,
    actors: [...DECO, bf('surprised'), ...MUDS({ hidden: true }), { id: 'fly', emoji: '🪰', x: BX - 22, y: 58, size: 5, float: true, hidden: true }],
    moves: [
      // 累得搖搖晃晃、腰垮下去
      { at: 0.15, actor: 'bf', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 0.4, actor: 'bf', do: 'squash', amount: 0.18, dur: 0.3 },
      // 一屁股坐下
      bs(0.7, 'dizzy'),
      { at: 0.7, actor: 'bf', do: 'squash', amount: 0.3, dur: 0.3 },
      // 腳底黏上黑泥巴
      ...mudsOn(1.35),
      // 蒼蠅繞一繞，飛走
      { at: 2.2, actor: 'fly', do: 'pop', dur: 0.2 },
      ...[2.4, 2.9, 3.4, 3.9, 4.4].map((at, i): Move => ({ at, actor: 'fly', do: 'moveTo', to: { x: BX - 22 + (i % 2 ? 22 : 0), y: i % 2 ? 62 : 58 }, arc: 4, dur: 0.48 })),
      { at: 4.9, actor: 'fly', do: 'moveTo', to: { x: 30, y: 56 }, dur: 0.5 },
      { at: 5.4, actor: 'fly', do: 'vanish', dur: 0.1 },
      { at: 3.2, actor: 'bf', do: 'squash', amount: 0.1, dur: 0.5 },
      { at: 4.3, actor: 'bf', do: 'tilt', amount: 5, dur: 0.6 },
      { at: 5.3, actor: 'bf', do: 'squash', amount: 0.08, dur: 0.4 },
    ],
    fx: [
      { at: 0.7, kind: 'puff', x: BX - 10, y: 75, dur: 0.5 },
      { at: 0.75, kind: 'puff', x: BX + 10, y: 75, dur: 0.5 },
      { at: 0.3, kind: 'sweat', actor: 'bf', dur: 0.6 },
      ...[1.35, 1.47, 1.59].map((at, i): Fx => ({ at, kind: 'burst', ...mudPos(i), emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 })),
      ...stinky(2.0, 3.6),
      { at: 2.7, kind: 'pop', actor: 'bf', emoji: '😮‍💨', dx: -10, dur: 1.2 },
      { at: 4.6, kind: 'sweat', actor: 'bf', dur: 0.8 },
    ],
    camera: [
      { at: 0.7, dur: 0.3, do: 'shake', amount: 1 },
      { at: 1.8, dur: 0.35, do: 'punch', amount: 0.08, to: { x: BX - 4, y: 70 } },
    ],
    cues: [
      { at: 0.3, say: '他的大腳好累，黑黑的。' },
      { at: 0.7, sfx: 'plop' },
      ...[1.35, 1.47, 1.59].map((at): Cue => ({ at, sfx: 'plop' })),
      { at: 2.2, sfx: 'blip' },
    ],
  }),
  // 是河！小魚親他的腳！——一條河啵一聲出現，他坐到河邊把大腳伸進去，泥巴洗掉；三條小金魚跳起來親他的腳底，
  // 他癢到躺下去大腳朝天亂踢、笑出眼淚；爬起來亮出乾淨的大腳底，河變小不見（往下走）
  'wash:河': (() => {
    const RX = 62
    const RS = 46
    const SX = 76
    /** happy 坐在 SX 時，三坨泥巴跟著換到的位置（左腳底、右腳底、左腳趾） */
    const HAPPY_MUD: [number, number][] = [[0.225, 0.75], [0.7, 0.83], [0.2, 0.62]]
    const mudTo = (i: number): Vec => { const p = on(SX, G, ...HAPPY_MUD[i]); return { x: p.x, y: +(p.y - 0.195 * MUD_SIZE[i]).toFixed(1) } }
    const LSOLE = on(SX, G, 0.225, 0.75)
    const RSOLE = on(SX, G, 0.7, 0.83)
    /** 一條魚：從河裡 from 跳起來、親 to、再跳回河裡 */
    const kiss = (id: string, at: number, from: Vec, to: Vec): Move[] => [
      { at, actor: id, do: 'moveTo', to: from, dur: 0.01 },
      { at, actor: id, do: 'pop', dur: 0.15 },
      { at: at + 0.02, actor: id, do: 'moveTo', to: { x: to.x - 6, y: to.y - 1 }, arc: 9, dur: 0.33, ease: 'out' },
      { at: at + 0.4, actor: id, do: 'squash', amount: -0.25, dur: 0.2 },
      { at: at + 0.65, actor: id, do: 'moveTo', to: { x: from.x + 4, y: from.y + 2 }, arc: 7, dur: 0.3, ease: 'in' },
      { at: at + 0.95, actor: id, do: 'vanish', dur: 0.08 },
    ]
    const fish = (id: string): Actor => ({ id, emoji: 'prop:fish-kiss', x: 50, y: 74, size: 9, flip: true, float: true, hidden: true })
    const kisses: [string, number, Vec, Vec][] = [
      ['f0', 1.3, { x: 50, y: 74 }, LSOLE],
      ['f1', 1.75, { x: 58, y: 76 }, RSOLE],
      ['f2', 2.2, { x: 46, y: 72 }, { x: LSOLE.x, y: LSOLE.y - 3 }],
      ['f0', 3.1, { x: 50, y: 75 }, { x: LSOLE.x + 1, y: LSOLE.y + 2 }],
      ['f1', 3.6, { x: 56, y: 76 }, { x: RSOLE.x - 2, y: RSOLE.y }],
    ]
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        ...DECO,
        { id: 'river', emoji: 'prop:river', x: RX, y: gy(RS), size: RS, hidden: true },
        bf('dizzy'),
        ...MUDS(),
        fish('f0'), fish('f1'), fish('f2'),
      ],
      moves: [
        { at: 0.1, actor: 'river', do: 'pop', dur: 0.3 },
        // 坐到河邊，大腳伸進水裡
        bs(0.35, 'happy'),
        { at: 0.35, actor: 'bf', do: 'hop', amount: 4, dur: 0.3 },
        ...MUD_AT.map((_, i): Move => ({ at: 0.35, actor: `mud${i}`, do: 'hop', amount: 4, dur: 0.3 })),
        { at: 0.5, actor: 'bf', do: 'moveTo', to: { x: SX, y: G }, arc: 5, dur: 0.35 },
        ...MUD_AT.map((_, i): Move => ({ at: 0.5, actor: `mud${i}`, do: 'moveTo', to: mudTo(i), arc: 5, dur: 0.35 })),
        // 泥巴洗掉
        ...MUD_AT.flatMap((_, i): Move[] => [
          { at: 1.0 + i * 0.15, actor: `mud${i}`, do: 'scaleTo', amount: 0.5, dur: 0.4 },
          { at: 1.45 + i * 0.15, actor: `mud${i}`, do: 'vanish', dur: 0.15 },
        ]),
        // 小魚跳起來親腳底：一親他就抖一下
        ...kisses.flatMap(([id, at, from, to]) => kiss(id, at, from, to)),
        ...[1.7, 2.15, 2.6].map((at): Move => ({ at, actor: 'bf', do: 'shake', amount: 0.9, dur: 0.3 })),
        // 癢到躺下去，大腳朝天亂踢、笑翻
        bs(2.75, 'tickle'),
        { at: 2.75, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        { at: 3.0, actor: 'bf', do: 'shake', amount: 1.0, dur: 1.2 },
        { at: 3.1, actor: 'bf', do: 'tilt', amount: -10, dur: 0.4 },
        { at: 3.6, actor: 'bf', do: 'tilt', amount: 10, dur: 0.4 },
        // 爬起來，亮出乾淨的大腳底
        bs(4.35, 'happy'),
        { at: 4.35, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        bs(4.8, 'show'),
        { at: 4.8, actor: 'bf', do: 'squash', amount: -0.15, dur: 0.3 },
        // 河變小、不見
        { at: 5.3, actor: 'river', do: 'scaleTo', amount: 0.05, dur: 0.45, ease: 'in' },
        { at: 5.75, actor: 'river', do: 'vanish', dur: 0.05 },
        { at: 5.9, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: RX, y: 64, emoji: '🌊', n: 5, dur: 0.6 },
        { at: 0.85, kind: 'burst', x: SX - 6, y: 70, emoji: '💦', n: 7, dur: 0.6 },
        ...[1.05, 1.2, 1.35].map((at, i): Fx => ({ at, kind: 'burst', ...mudTo(i), emoji: '🫧', n: 4, scale: 0.6, dur: 0.6 })),
        ...kisses.map(([, at, , to]): Fx => ({ at: at + 0.38, kind: 'burst', x: to.x - 2, y: to.y - 3, emoji: '💗', n: 3, scale: 0.6, dur: 0.5 })),
        { at: 1.75, kind: 'pop', actor: 'bf', emoji: '😆', dx: -10, dur: 0.8 },
        { at: 2.8, kind: 'burst', actor: 'bf', emoji: '🎵', n: 4, dy: 4, dur: 0.8 },
        { at: 3.5, kind: 'burst', actor: 'bf', emoji: '😆', n: 3, dy: 4, dur: 0.8 },
        { at: 4.85, kind: 'burst', ...on(SX, G, 0.2, 0.55), emoji: '✨', n: 8, dur: 0.8 },
        { at: 5.35, kind: 'burst', x: RX, y: 70, emoji: '💧', n: 6, dur: 0.6 },
      ],
      camera: [
        { at: 4.8, dur: 0.35, do: 'punch', amount: 0.07, to: on(SX, G, 0.2, 0.55) },
      ],
      cues: [
        { at: 0.1, sfx: 'splash' },
        { at: 0.5, say: '是河！小魚親他的腳！' },
        { at: 0.85, sfx: 'splash' },
        ...kisses.map(([, at]): Cue => ({ at: at + 0.38, sfx: 'blip' })),
        { at: 2.75, sfx: 'hic' },
        { at: 4.8, sfx: 'cheer' },
        { at: 5.3, sfx: 'bubble' },
      ],
    })
  })(),

  // 是茶！他跳到天上了！——一大碗熱茶啵一聲出現在他腳下（旁邊一杯茶當提示），兩隻大腳泡進去：先很舒服……
  // 熱氣越冒越大、他越來越燙（嚇一跳 → 燙到哭），咻一聲跳出畫面上緣，天上叮一顆星；掉回來一屁股坐回原地，
  // 茶碗、茶杯噗一聲不見，腳還是黑的、冒煙（回到 W2）。
  // 鏡頭：起跳前拉成全景（看得到茶碗也看得到天空），他只離開畫面約 0.5 秒；落地後再推回 W2 自動取景的位置
  'wash:茶': (() => {
    const TS = 28
    const TX = BX - 4
    /** 茶碗壓寬一點當泡腳盆：碗口蓋住坐著的兩個腳底，茶色和茶葉還看得清楚 */
    const FLAT = 1.2
    const CUP = 20
    const CX = TX - 28
    /** 碗上面的熱氣：一陣比一陣大（越來越燙） */
    const STEAM = [0.5, 0.85, 1.2, 1.45, 1.7, 1.9]
    const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
    return scene({
      duration: 5.8,
      bg: BG,
      actors: [
        ...DECO,
        bf('dizzy'),
        ...MUDS(),
        { id: 'cup', emoji: 'prop:tea', x: CX, y: gy(CUP), size: CUP, hidden: true },
        { id: 'tea', emoji: 'prop:tea-bowl', x: TX, y: gy(TS), size: TS, hidden: true },
      ],
      moves: [
        { at: 0.1, actor: 'tea', do: 'pop', dur: 0.3 },
        { at: 0.1, actor: 'tea', do: 'stretchTo', amount: FLAT, dur: 0.01 },
        { at: 0.25, actor: 'cup', do: 'pop', dur: 0.3 },
        ...mudsOff(0.12),
        // 泡腳：先很舒服
        bs(0.45, 'happy'),
        { at: 0.45, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        bs(0.95, 'smug'),
        { at: 1.0, actor: 'bf', do: 'tilt', amount: -6, dur: 0.4 },
        // ……咦？好燙！
        bs(1.35, 'surprised'),
        { at: 1.35, actor: 'bf', do: 'hop', amount: 3, dur: 0.2 },
        { at: 1.4, actor: 'tea', do: 'shake', amount: 0.5, dur: 0.6 },
        // 燙到哭、抖
        bs(1.65, 'cry'),
        { at: 1.65, actor: 'bf', do: 'shake', amount: 1.3, dur: 0.35 },
        // 咻！跳出畫面上緣
        { at: 2.0, actor: 'bf', do: 'squash', amount: 0.25, dur: 0.12 },
        bs(2.1, 'ouch'),
        { at: 2.1, actor: 'bf', do: 'moveTo', to: { x: BX, y: -30 }, dur: 0.4, ease: 'in' },
        { at: 2.1, actor: 'tea', do: 'squash', amount: 0.25, dur: 0.3 },
        { at: 2.3, actor: 'cup', do: 'hop', amount: 3, dur: 0.25 },
        { at: 2.55, actor: 'tea', do: 'shake', amount: 0.5, dur: 0.3 },
        // 掉回來：茶碗、茶杯噗一聲不見，他一屁股坐回原地
        bs(2.8, 'dizzy'),
        { at: 2.85, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.4, ease: 'in' },
        { at: 2.95, actor: 'tea', do: 'vanish', dur: 0.2 },
        { at: 3.0, actor: 'cup', do: 'vanish', dur: 0.2 },
        { at: 3.25, actor: 'bf', do: 'squash', amount: 0.35, dur: 0.35 },
        ...mudsOn(3.35),
        { at: 4.4, actor: 'bf', do: 'tilt', amount: -6, dur: 0.5 },
        { at: 5.1, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.4 },
      ],
      fx: [
        { at: 0.12, kind: 'burst', x: TX, y: 64, emoji: '💦', n: 7, dur: 0.6 },
        { at: 0.6, kind: 'pop', actor: 'bf', emoji: '😊', dx: -10, dur: 0.5 },
        // 熱氣一陣比一陣大
        ...STEAM.map((at, i): Fx => ({ at, kind: 'pop', x: TX + (i % 2 ? 8 : -8), y: 58, emoji: '♨️', scale: 0.9 + i * 0.25, dur: 0.5 })),
        ...STEAM.map((at, i): Fx => ({ at: at + 0.1, kind: 'puff', x: TX + (i % 2 ? -6 : 6), y: 62, scale: 1 + i * 0.3, dur: 0.5 })),
        { at: 0.7, kind: 'pop', x: CX, y: 54, emoji: '♨️', scale: 0.8, dur: 0.6 },
        { at: 1.4, kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.4 },
        { at: 1.6, kind: 'burst', x: TX, y: 64, emoji: '🫧', n: 6, dur: 0.5 },
        { at: 1.7, kind: 'pop', actor: 'bf', emoji: '🥵', dx: -12, scale: 1.3, dur: 0.4 },
        { at: 2.1, kind: 'burst', x: TX, y: 62, emoji: '💦', n: 8, dur: 0.6 },
        // 天上叮一下
        { at: 2.45, kind: 'pop', x: BX, y: 14, emoji: '🌟', scale: 1.8, dur: 0.55 },
        { at: 2.5, kind: 'burst', x: BX, y: 14, emoji: '✨', n: 6, dur: 0.5 },
        { at: 2.95, kind: 'burst', x: TX, y: 66, emoji: '💨', n: 6, dur: 0.5 },
        { at: 3.25, kind: 'puff', x: BX - 10, y: 75, dur: 0.5 },
        { at: 3.3, kind: 'puff', x: BX + 10, y: 75, dur: 0.5 },
        { at: 3.45, kind: 'dizzy', actor: 'bf', dy: 6, dur: 1.2 },
        // 腳還在冒煙
        ...[3.8, 4.4, 5.0].map((at, i): Fx => ({ at, kind: 'puff', ...on(BX, G, i % 2 ? 0.57 : 0.23, 0.78), dur: 0.5 })),
        { at: 4.8, kind: 'sweat', actor: 'bf', dur: 0.7 },
      ],
      camera: [
        // 起跳前拉成全景：茶碗在下面、天空在上面
        zoom(1.75, 0.35, 1.05, 80, 0),
        { at: 2.1, dur: 0.3, do: 'shake', amount: 1.2 },
        { at: 3.25, dur: 0.35, do: 'shake', amount: 1.6 },
        // 落地後推回 W2 的構圖（跟自動取景在這一格的位置一樣，下一段接得上）
        zoom(3.75, 0.7, 1.6, 47, 81),
      ],
      cues: [
        { at: 0.1, sfx: 'splash' },
        { at: 0.6, sfx: 'bubble' },
        { at: 1.0, say: '是茶！他跳到天上了！' },
        { at: 1.6, sfx: 'bubble' },
        { at: 2.1, sfx: 'whoosh' },
        { at: 2.45, sfx: 'blip' },
        { at: 2.95, sfx: 'poof' },
        { at: 3.25, sfx: 'bonk' },
      ],
    })
  })(),

  // 是土！他的腳開花了！——一大堆土把他的腳埋起來，一個澆水壺飛來澆水，土上長出小芽、開出三朵花；
  // 他用力拔，啵一聲跳出來，腳趾上還頂著花；花掉下來，腳一樣黑（回到 W2）
  'wash:土': (() => {
    const DS = 30
    const DX = BX - 3
    /** 土堆壓寬壓扁：只埋到腳（坐著的腳底在 y 66～79） */
    const FLAT = 1.3
    const UP = 14
    /** 三朵花：長在土上的位置、跳出來時頂在腳趾上的位置（happy 跳起來／dizzy 坐回去） */
    const BLOOMS = ['🌷', '🌼', '🌸']
    const SPROUT: Vec[] = [{ x: DX - 10, y: 66 }, { x: DX - 1, y: 64 }, { x: DX + 9, y: 66 }]
    const TOE_UV: [number, number][] = [[0.15, 0.66], [0.3, 0.64], [0.6, 0.72]]
    const toe = (i: number, dy = 0): Vec => { const p = on(BX, G, ...TOE_UV[i]); return { x: p.x, y: +(p.y - 3 + dy).toFixed(1) } }
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        ...DECO,
        bf('dizzy'),
        ...MUDS(),
        { id: 'dirt', emoji: 'prop:dirt', x: DX, y: gy(DS), size: DS, hidden: true },
        ...SPROUT.map((p, i): Actor => ({ id: `fl${i}`, emoji: '🌱', ...p, size: 5, float: true, hidden: true })),
        { id: 'can', emoji: 'prop:watering-can', x: 150, y: 6, size: 16, float: true, hidden: true },
      ],
      moves: [
        { at: 0.1, actor: 'dirt', do: 'pop', dur: 0.3 },
        { at: 0.1, actor: 'dirt', do: 'stretchTo', amount: FLAT, dur: 0.01 },
        ...mudsOff(0.15),
        bs(0.35, 'surprised'),
        { at: 0.35, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        // 澆水壺飛來澆水
        { at: 0.5, actor: 'can', do: 'pop', dur: 0.1 },
        { at: 0.5, actor: 'can', do: 'moveTo', to: { x: 106, y: 36 }, dur: 0.45, ease: 'out' },
        { at: 0.95, actor: 'can', do: 'rotateTo', amount: -30, dur: 0.25 },
        { at: 1.2, actor: 'can', do: 'shake', amount: 0.4, dur: 0.8 },
        // 長出小芽，開花
        ...SPROUT.map((_, i): Move => ({ at: 1.25 + i * 0.12, actor: `fl${i}`, do: 'pop', dur: 0.2 })),
        ...BLOOMS.flatMap((emoji, i): Move[] => [
          { at: 1.7 + i * 0.2, actor: `fl${i}`, do: 'swap', emoji },
          { at: 1.7 + i * 0.2, actor: `fl${i}`, do: 'scaleTo', amount: 1.3, dur: 0.25, ease: 'back' },
        ]),
        { at: 2.2, actor: 'can', do: 'rotateTo', amount: 30, dur: 0.2 },
        { at: 2.4, actor: 'can', do: 'moveTo', to: { x: 175, y: 0 }, dur: 0.5, ease: 'in' },
        { at: 2.95, actor: 'can', do: 'vanish', dur: 0.05 },
        bs(2.3, 'blush'),
        // 用力拔：拔不出來
        bs(3.0, 'angry'),
        { at: 3.0, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 3.45, actor: 'bf', do: 'shake', amount: 1.2, dur: 0.45 },
        { at: 3.45, actor: 'dirt', do: 'shake', amount: 0.6, dur: 0.45 },
        { at: 3.95, actor: 'bf', do: 'squash', amount: 0.2, dur: 0.2 },
        // 啵！跳出來，腳趾上頂著花
        { at: 4.15, actor: 'dirt', do: 'vanish', dur: 0.1 },
        bs(4.15, 'happy'),
        { at: 4.15, actor: 'bf', do: 'moveTo', to: { x: BX, y: G - UP }, dur: 0.3, ease: 'out' },
        ...BLOOMS.map((_, i): Move => ({ at: 4.15, actor: `fl${i}`, do: 'moveTo', to: toe(i, -UP), dur: 0.3, ease: 'out' })),
        // 一屁股坐回去
        bs(4.6, 'dizzy'),
        { at: 4.6, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.3, ease: 'in' },
        ...BLOOMS.map((_, i): Move => ({ at: 4.6, actor: `fl${i}`, do: 'moveTo', to: toe(i), dur: 0.3, ease: 'in' })),
        { at: 4.9, actor: 'bf', do: 'squash', amount: 0.3, dur: 0.3 },
        ...mudsOn(5.0),
        // 花掉下來
        ...BLOOMS.flatMap((_, i): Move[] => [
          { at: 5.2 + i * 0.1, actor: `fl${i}`, do: 'moveTo', to: { x: toe(i).x + (i - 1) * 8, y: 80 }, arc: 4, dur: 0.45, ease: 'in' },
          { at: 5.2 + i * 0.1, actor: `fl${i}`, do: 'spin', times: 1, dur: 0.45 },
          { at: 5.65 + i * 0.1, actor: `fl${i}`, do: 'vanish', dur: 0.1 },
        ]),
      ],
      fx: [
        { at: 0.1, kind: 'burst', x: DX, y: 64, emoji: '🟤', n: 8, dur: 0.6 },
        { at: 0.4, kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.5 },
        { at: 1.0, kind: 'rain', x: DX + 2, y: 44, emoji: '💧', n: 6, dur: 1.1 },
        ...[1.7, 1.9, 2.1].map((at, i): Fx => ({ at, kind: 'burst', ...SPROUT[i], emoji: '✨', n: 4, scale: 0.5, dur: 0.4 })),
        { at: 2.35, kind: 'burst', actor: 'bf', emoji: '💗', n: 3, dur: 0.6 },
        { at: 3.1, kind: 'sweat', actor: 'bf', dur: 0.8 },
        { at: 4.15, kind: 'burst', x: DX, y: 66, emoji: '🟤', n: 10, dur: 0.7 },
        { at: 4.15, kind: 'puff', x: DX, y: 72, dur: 0.5 },
        { at: 4.9, kind: 'puff', x: BX - 10, y: 75, dur: 0.5 },
        { at: 5.3, kind: 'pop', actor: 'bf', emoji: '😮‍💨', dx: -10, dur: 0.9 },
      ],
      camera: [
        { at: 4.15, dur: 0.3, do: 'punch', amount: 0.07, to: { x: BX, y: 58 } },
        { at: 4.9, dur: 0.3, do: 'shake', amount: 1.2 },
      ],
      cues: [
        { at: 0.1, sfx: 'rumble' },
        { at: 0.5, say: '是土！他的腳開花了！' },
        { at: 1.0, sfx: 'splash' },
        ...[1.7, 1.9, 2.1].map((at): Cue => ({ at, sfx: 'blip' })),
        { at: 3.45, sfx: 'rumble' },
        { at: 4.15, sfx: 'boing' },
        { at: 4.9, sfx: 'plop' },
      ],
    })
  })(),

  // 他知道了，要看下面！——想一想（💡），抬起腳看腳下，轉身踮著腳、低著頭慢慢往右走；
  // 一隻青蛙跳到前面，他小心地一大步跨過去，好得意
  know: (() => {
    const F = 13
    const FY = gy(F)
    const OVER = 104
    return scene({
      duration: 5.4,
      bg: BG,
      actors: [
        ...DECO,
        bf('show', { x: 76 }),
        { id: 'frog', emoji: 'prop:frog', x: 172, y: FY, size: F, hidden: true },
      ],
      moves: [
        bs(0.2, 'ponder'),
        { at: 0.2, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.9, actor: 'bf', do: 'tilt', amount: -6, dur: 0.4 },
        // 抬腳看腳下
        bs(1.4, 'sole'),
        // 轉身，踮著腳慢慢走
        bs(1.95, 'tiptoe'),
        { at: 1.95, actor: 'bf', do: 'flip' },
        { at: 2.05, actor: 'bf', do: 'moveTo', to: { x: 79, y: G }, dur: 0.4 },
        { at: 2.05, actor: 'bf', do: 'hop', amount: 2, dur: 0.4 },
        { at: 2.5, actor: 'bf', do: 'moveTo', to: { x: 82, y: G }, dur: 0.4 },
        { at: 2.5, actor: 'bf', do: 'hop', amount: 2, dur: 0.4 },
        // 青蛙跳到前面
        { at: 1.9, actor: 'frog', do: 'pop', dur: 0.05 },
        { at: 1.9, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 1.9, actor: 'frog', do: 'moveTo', to: { x: 140, y: FY }, arc: 8, dur: 0.4 },
        { at: 2.35, actor: 'frog', do: 'moveTo', to: { x: 98, y: FY }, arc: 8, dur: 0.4 },
        { at: 2.75, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
        { at: 3.0, actor: 'bf', do: 'hop', amount: 2, dur: 0.2 },
        // 小心地一大步跨過去
        { at: 3.35, actor: 'bf', do: 'moveTo', to: { x: OVER, y: G }, arc: 12, dur: 0.6 },
        { at: 3.6, actor: 'frog', do: 'squash', amount: 0.2, dur: 0.3 },
        { at: 3.95, actor: 'bf', do: 'squash', amount: 0.1, dur: 0.2 },
        bs(4.2, 'smug'),
        { at: 4.2, actor: 'frog', do: 'swap', emoji: 'prop:frog-wink' },
        { at: 4.2, actor: 'frog', do: 'scaleTo', amount: 0.79, dur: 0.01 },
        { at: 4.25, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        bs(4.75, 'tiptoe'),
      ],
      fx: [
        { at: 0.45, kind: 'pop', actor: 'bf', emoji: '💡', dx: -14, dy: 8, scale: 1.5, dur: 1.0 },
        { at: 1.45, kind: 'pop', x: 60, y: 66, emoji: '👀', dur: 0.6 },
        { at: 2.8, kind: 'pop', actor: 'bf', emoji: '❗', dur: 0.5 },
        { at: 2.75, kind: 'puff', x: 98, y: 74, dur: 0.4 },
        { at: 3.95, kind: 'puff', x: OVER, y: 76, dur: 0.4 },
        { at: 4.25, kind: 'burst', actor: 'bf', emoji: '✨', n: 5, dur: 0.6 },
        { at: 4.4, kind: 'burst', actor: 'frog', emoji: '💗', n: 2, scale: 0.6, dur: 0.5 },
        { at: 4.8, kind: 'pop', x: OVER + 18, y: 68, emoji: '👀', dur: 0.6 },
      ],
      camera: [],
      cues: [
        { at: 0.45, sfx: 'blip' },
        { at: 0.6, say: '他知道了，要看下面！' },
        { at: 2.05, sfx: 'tap' },
        { at: 2.5, sfx: 'tap' },
        { at: 2.75, sfx: 'plop' },
        { at: 3.35, sfx: 'whoosh' },
        { at: 3.95, sfx: 'tap' },
      ],
    })
  })(),

  // 他沒看前面。是樹！——他還是低著頭、踮著腳往前走——砰！一頭撞上大樹，葉子掉下來，他坐在地上頭上腫一個包；
  // 那隻青蛙又跳到他的鼻子上，他自己也笑了
  end: (() => {
    const F = 13
    const FY = gy(F)
    const SIT = 106
    /** 坐著（dizzy，朝右）時鼻子的位置；laugh 站起來鼻子高一點 */
    const NOSE = on(SIT, G, 0.453, 0.4, true)
    const NOSE_UP = on(SIT, G, 0.5, 0.34, true)
    const onNose = (n: Vec): Vec => perch(n.x, n.y + 6, F)
    const HEAD = on(SIT, G, 0.5, 0.14, true)
    return scene({
      duration: 5.8,
      bg: BG,
      actors: [
        ...DECO,
        bf('tiptoe', { x: 104, flip: true }),
        // know 結尾青蛙是 frog-wink 縮成 0.79 倍（跟 frog 不同張表）：這裡直接用縮好的大小
        { id: 'frog', emoji: 'prop:frog-wink', x: 98, y: gy(F * 0.79), size: +(F * 0.79).toFixed(2) },
        { id: 'bump', emoji: 'prop:bump', ...HEAD, size: 7, float: true, hidden: true },
      ],
      moves: [
        // 低著頭，踮腳往前走
        { at: 0.2, actor: 'bf', do: 'moveTo', to: { x: 110, y: G }, dur: 0.4 },
        { at: 0.2, actor: 'bf', do: 'hop', amount: 2, dur: 0.4 },
        { at: 0.7, actor: 'bf', do: 'moveTo', to: { x: 116, y: G }, dur: 0.4 },
        { at: 0.7, actor: 'bf', do: 'hop', amount: 2, dur: 0.4 },
        // 砰！
        { at: 1.2, actor: 'bf', do: 'moveTo', to: { x: 124, y: G }, dur: 0.12, ease: 'in' },
        bs(1.32, 'surprised'),
        { at: 1.32, actor: 'bf', do: 'squash', amount: -0.2, dur: 0.2 },
        { at: 1.32, actor: 'tree', do: 'shake', amount: 1.2, dur: 0.5 },
        // 彈回來，一屁股坐下
        { at: 1.5, actor: 'bf', do: 'moveTo', to: { x: SIT, y: G }, arc: 6, dur: 0.45, ease: 'out' },
        bs(1.95, 'dizzy'),
        { at: 1.95, actor: 'bf', do: 'squash', amount: 0.3, dur: 0.3 },
        { at: 2.05, actor: 'bump', do: 'pop', dur: 0.25 },
        { at: 2.05, actor: 'bump', do: 'scaleTo', amount: 1.3, dur: 0.3, ease: 'back' },
        // 青蛙又跳到他的鼻子上
        { at: 1.5, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
        { at: 1.5, actor: 'frog', do: 'scaleTo', amount: 1 / 0.79, dur: 0.01 },
        { at: 1.5, actor: 'frog', do: 'moveTo', to: { x: 86, y: FY }, arc: 6, dur: 0.35 },
        { at: 2.6, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 2.6, actor: 'frog', do: 'moveTo', to: onNose(NOSE), arc: 12, dur: 0.45, ease: 'out' },
        { at: 3.05, actor: 'frog', do: 'swap', emoji: 'prop:frog-wink' },
        { at: 3.05, actor: 'frog', do: 'scaleTo', amount: 0.79, dur: 0.01 },
        { at: 3.05, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.25 },
        // 他自己也笑了
        bs(3.6, 'laugh'),
        { at: 3.6, actor: 'frog', do: 'moveTo', to: onNose(NOSE_UP), dur: 0.15 },
        { at: 3.6, actor: 'bump', do: 'moveTo', to: on(SIT, G, 0.5, 0.06, true), dur: 0.15 },
        ...[4.1, 4.7, 5.3].flatMap((at): Move[] => [
          { at, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 },
          { at, actor: 'frog', do: 'hop', amount: 3, dur: 0.3 },
          { at, actor: 'bump', do: 'hop', amount: 3, dur: 0.3 },
        ]),
      ],
      fx: [
        { at: 0.3, kind: 'pop', x: 124, y: 68, emoji: '👀', dur: 0.8 },
        { at: 1.32, kind: 'burst', x: 134, y: 48, emoji: '💥', n: 1, dur: 0.4 },
        { at: 1.4, kind: 'rain', x: 140, y: 14, emoji: '🍃', n: 8, dur: 1.4 },
        { at: 2.0, kind: 'dizzy', actor: 'bf', dy: 4, dur: 1.4 },
        { at: 1.95, kind: 'puff', x: SIT - 8, y: 75, dur: 0.5 },
        { at: 3.05, kind: 'burst', ...onNose(NOSE), emoji: '💗', n: 3, scale: 0.7, dur: 0.6 },
        { at: 3.7, kind: 'burst', actor: 'bf', emoji: '😆', n: 3, dur: 0.8 },
        { at: 4.7, kind: 'burst', actor: 'bf', emoji: '🎵', n: 4, dur: 0.8 },
      ],
      camera: [
        { at: 1.32, dur: 0.3, do: 'punch', amount: 0.1, to: { x: 130, y: 50 } },
        { at: 1.32, dur: 0.4, do: 'shake', amount: 2 },
      ],
      cues: [
        { at: 0.3, say: '他沒看前面。是樹！' },
        { at: 0.2, sfx: 'tap' },
        { at: 0.7, sfx: 'tap' },
        { at: 1.32, sfx: 'bonk' },
        { at: 1.95, sfx: 'plop' },
        { at: 2.6, sfx: 'boing' },
        { at: 3.6, sfx: 'cheer' },
      ],
    })
  })(),
}

export default scenes
