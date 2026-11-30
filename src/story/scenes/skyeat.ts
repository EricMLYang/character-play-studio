import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 天馬好餓：天馬（hero:pegasus）晚上飛上天，肚子餓了，天上的東西看起來都好好吃——他真的把天上的東西吃了。
// 整本都在天上：他站在雲朋友（prop:cloud-happy，主角館名字動畫裡接住他的那朵）身上。鏡頭每一段都自己寫，不讓自動取景往天上追：
// 只有天馬、雲朋友和食物時用近的 NEAR（天馬佔畫面高度一半以上），月公公在場時用寬一點的 WIDE；要看全景的瞬間才拉遠，演完推回來。
// 飛上天：他從下面拍著小翅膀飛上來，滑過去，降落在雲朋友身上亮相，踩得雲朋友好癢。
// 肚子叫了：咕嚕咕嚕（hungry），雲朋友嚇一跳；他抬頭看天，腦袋裡一個一個冒出雲、星、月，口水流下來（W1）。
// 吃了雲：一朵軟綿綿的白雲飄過來，啊嗚一口、兩口吞下去；肚子裡轟隆打雷三下（肚子一鼓一鼓、大閃電），一打嗝吐出一朵小烏雲，在他頭上下雨、還劈他屁股一下；烏雲飄走（回到 W1）。
// 吃了星：一顆金黃的星星掉下來，喀滋喀滋好脆；肚子一閃一閃亮三下——噗！一個星星屁把他噴出畫面，從另一邊繞回來降落，最後再漏一顆小星星（回到 W1）。
// 吃了月：月公公睡著飄過來，他偷偷飛過去咬一大口，月公公少了一口、大哭著逃走；他還舔嘴巴、打個嗝（回到 W1）。
// 天黑黑的：天上的小星星一顆一顆熄掉，少了一口的月公公哭著回來、哭到一抽一抽，眼淚噴到他身上；雲朋友氣鼓鼓，他假裝吹口哨看別的地方，
//   被雲朋友頂一下，一打嗝噴出月亮屑，被月公公抓包，哭得更大聲。
// 對不起：他跪下來道歉、偷看、再跪更低（頭撞到雲朋友）兩次，想一想——想到了（W2：舉起前蹄「就是它！」）。
// 給天上一個餅（對的）：月餅啵一聲出現，他用頭一頂，月餅飛到天上，閃閃發光變成新的月；小星星回來了，月公公笑了、雲朋友也笑了，他亮相。
// 給天上一個蛋：雞蛋頂上天，搖一搖——破了！蛋殼分兩半飛走，蛋黃啪一聲掉在他頭上像頂了一個荷包蛋，月公公笑出來；他甩頭，蛋滑下去掉走（回到 W2）。
// 給天上一個球：他用頭把球頂上天，球掛不住掉下來，砸他的頭、彈到月公公、彈到雲、彈到他屁股、再砸他的頭，彈出畫面；他暈暈的（回到 W2）。
// 回馬槍：新的月是月餅……好甜！他飛過去再咬一口，月餅也少了一口；他轉頭看月公公又流口水，一步一步靠過去，月公公嚇得逃出畫面，他追出去，雲朋友嘆氣。
//
// 站位（接戲靠這幾個數字）：雲朋友 size 40 在 P；天馬 size 38 站在雲上 HOME（onCloud，朝右 flip）。月公公 size 44 在 M（右上）；被咬以後換成 props-39 的
// moon-bite-*（畫得比較大，scaleTo 0.85 才一樣大，腳底對齊，所以 y 是 MB_Y）。新的月（月餅）掛在 NEW（左上，跟月公公一左一右，白馬在中間）。
// 三顆小星星 STARS 是布景（跟被吃的星星同一張圖、小小的）：天黑黑的時候熄掉，新的月掛上去時回來。
// W1（等「他吃了＿」）：天馬 drool 站在 HOME，月公公不在畫面上，鏡頭 NEAR。W2（等「給天上一個＿」）：天馬 point 站在 HOME、月公公 moon-bite-cry 在 M、
// 雲朋友 cloud-puff、小星星熄了，鏡頭 WIDE。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Sfx = Extract<Cue, { sfx: unknown }>['sfx']
/** 深藍的夜空：白馬、淡黃的月公公都看得清楚。背景的月亮不畫（每一段都有 prop:moon-* 的角色，就算藏起來） */
const BG = { top: '#0A1036', bottom: '#3A2C6E', floor: '#26315C', scenery: 'night' as const }

// —— 天馬與雲朋友
const S = 38
const C = 40
const P: Vec = { x: 76, y: 54 }
/** 站在雲上（主角館名字動畫的 onCloud）：雲在 c 時天馬的 y */
const onCloud = (c: Vec): Vec => ({ x: c.x, y: +(c.y - 0.08 * C - 0.46 * S).toFixed(1) })
const HOME = onCloud(P)
const H = (pose: string) => `hero:pegasus/${pose}`
const ps = (at: number, pose: string): Move => ({ at, actor: 'peg', do: 'swap', emoji: H(pose) })
const peg = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'peg', emoji: H(pose), ...HOME, size: S, flip: true, ...more })
const cloud = (emoji = 'prop:cloud-happy'): Actor => ({ id: 'cloud', emoji, ...P, size: C, float: true })
const cs = (at: number, emoji: string): Move => ({ at, actor: 'cloud', do: 'swap', emoji })
/** 天馬圖上 (u, v) 那一點在舞台上的位置（站在 x、y；flip＝朝右時左右反過來） */
const on = (p: Vec, u: number, v: number, flip = true): Vec => ({ x: +(p.x + (flip ? 0.5 - u : u - 0.5) * S).toFixed(1), y: +(p.y + (v - 0.5) * S).toFixed(1) })
/** eat（張大嘴）的嘴巴：圖上 u 0.15、v 0.46 */
const mouth = (p: Vec, flip = true) => on(p, 0.15, 0.46, flip)
/** 肚子、屁股 */
const belly = (p: Vec, flip = true) => on(p, 0.5, 0.68, flip)
const butt = (p: Vec, flip = true) => on(p, 0.86, 0.6, flip)
/** 肚子鼓起來又縮回去（stretchTo 會累乘，一來一回） */
const bulge = (at: number, k = 1.15, id = 'peg'): Move[] => [
  { at, actor: id, do: 'stretchTo', amount: k, dur: 0.1, ease: 'out' },
  { at: +(at + 0.12).toFixed(2), actor: id, do: 'stretchTo', amount: +(1 / k).toFixed(4), dur: 0.18, ease: 'back' },
]

// —— 月公公與新的月
const M: Vec = { x: 122, y: 27 }
const MS = 44
const MB = 0.85
/** 被咬一口的月公公（moon-bite-*，size MS × MB）腳底跟原本一樣高 */
const MB_Y = +(M.y + 0.5 * MS * (1 - MB)).toFixed(1)
const MOON_B: Vec = { x: M.x, y: MB_Y }
const moonHidden: Actor = { id: 'moon', emoji: 'prop:moon-sleep', x: 200, y: M.y, size: MS, float: true, hidden: true }
const moonBit = (emoji = 'prop:moon-bite-cry', more: Partial<Actor> = {}): Actor => ({ id: 'moon', emoji, ...MOON_B, size: +(MS * MB).toFixed(1), float: true, ...more })
const ms = (at: number, emoji: string): Move => ({ at, actor: 'moon', do: 'swap', emoji })
const NEW: Vec = { x: 49, y: 22 }
const CAKE = 20
/** 掛在天上的月餅：flip 讓被咬的缺口在右邊（他從右邊咬） */
const cake = (more: Partial<Actor> = {}): Actor => ({ id: 'cake', emoji: 'prop:mooncake', ...NEW, size: CAKE, float: true, flip: true, ...more })
/** 月公公哭：眼淚往下掉 */
const tears = (times: number[]): Fx[] => times.map((at): Fx => ({ at, kind: 'rain', x: M.x, y: M.y + 8, emoji: '💧', n: 6, dur: 0.6 }))

// —— 布景：三顆小星星（NEAR、WIDE 都框得到，不擋戲）
const STARS: Vec[] = [{ x: 38, y: 40 }, { x: 124, y: 60 }, { x: 44, y: 64 }]
const stars = (hidden = false): Actor[] => STARS.map((p, i): Actor => ({ id: `s${i}`, emoji: 'prop:star-snack', ...p, size: 4, float: true, pivot: 'center', hidden }))
/** 小星星一顆一顆熄掉（縮小、冒一團煙） */
const starsOut = (times: number[]) => ({
  moves: times.flatMap((at, i): Move[] => [
    { at, actor: `s${i}`, do: 'scaleTo', amount: 0.1, dur: 0.18, ease: 'in' },
    { at: +(at + 0.2).toFixed(2), actor: `s${i}`, do: 'vanish', dur: 0.05 },
  ]),
  fx: times.map((at, i): Fx => ({ at: at + 0.12, kind: 'puff', ...STARS[i], dur: 0.4 })),
  cues: times.map((at): Cue => ({ at: at + 0.12, sfx: 'poof' })),
})
/** 小星星一顆一顆回來 */
const starsIn = (times: number[]) => ({
  moves: times.map((at, i): Move => ({ at, actor: `s${i}`, do: 'pop', dur: 0.25 })),
  fx: times.map((at, i): Fx => ({ at, kind: 'burst', ...STARS[i], emoji: '✨', n: 4, scale: 0.6, dur: 0.45 })),
  cues: times.map((at): Cue => ({ at, sfx: 'blip' })),
})

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: +((z * c.x - MID.x) / (z - 1)).toFixed(1), y: +((z * c.y - MID.y) / (z - 1)).toFixed(1) })
type Frame = { z: number; c: Vec }
/** 近：天馬＋雲朋友的上半＋嘴前的食物／頭上的泡泡（W1） */
const NEAR: Frame = { z: 1.6, c: { x: 82, y: 40 } }
/** 寬一點：左上的新的月到右上的月公公都在（W2） */
const WIDE: Frame = { z: 1.42, c: { x: 86, y: 34 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START_NEAR = frame(-0.3, 0, NEAR)
const START_WIDE = frame(-0.3, 0, WIDE)

/** 嚼：一下一下壓扁（臉頰在動）＋喀滋聲 */
const chew = (t0: number, times: number, sfx: Sfx | null = 'crack', gap = 0.25) => {
  const moves: Move[] = []
  const cues: Cue[] = []
  for (let i = 0; i < times; i++) {
    const at = +(t0 + i * gap).toFixed(2)
    moves.push({ at, actor: 'peg', do: 'squash', amount: 0.08, dur: gap - 0.03 })
    if (sfx) cues.push({ at, sfx })
  }
  return { moves, cues }
}

/** 給天上的東西啵一聲出現在他鼻子前（TOSS_FROM），他蹲低、用頭一頂，東西從他後面飛過去落到 NEW（排在天馬前面的陣列，畫在他後面，不蓋臉） */
const TOSS_FROM: Vec = { x: 104, y: 42 }
const toss = (t0: number, id: string): Move[] => [
  ps(t0, 'ready'),
  { at: t0 + 0.05, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.3 },
  ps(t0 + 0.4, 'happy'),
  { at: t0 + 0.4, actor: 'peg', do: 'hop', amount: 4, dur: 0.3 },
  { at: t0 + 0.4, actor: id, do: 'moveTo', to: NEW, arc: 5, dur: 0.7, ease: 'out' },
]

const scenes: Scenes = {
  // 晚上，天馬飛上天。——從下面拍著小翅膀飛上來，滑過去，降落在雲朋友身上亮相；踩得雲朋友好癢，他跟著晃
  up: (() => {
    return scene({
      duration: 5.1,
      bg: BG,
      actors: [moonHidden, ...stars(), cloud(), peg('flap', { x: 30, y: 104 })],
      moves: [
        { at: 0.15, actor: 'peg', do: 'moveTo', to: { x: 50, y: 46 }, dur: 0.9, ease: 'out' },
        { at: 0.2, actor: 'peg', do: 'shake', amount: 0.5, dur: 0.8 },
        { at: 0.3, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
        // 飛起來了：得意地滑過去
        ps(1.1, 'fly'),
        { at: 1.1, actor: 'peg', do: 'moveTo', to: { x: 92, y: 20 }, dur: 0.85, ease: 'inOut' },
        // 降落在雲上
        { at: 1.95, actor: 'peg', do: 'moveTo', to: HOME, dur: 0.4, ease: 'in' },
        ps(2.35, 'idle'),
        { at: 2.35, actor: 'cloud', do: 'squash', amount: 0.25, dur: 0.3 },
        { at: 2.35, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        // 亮相
        ps(2.7, 'show'),
        { at: 2.75, actor: 'cloud', do: 'bounce', amount: 1.5, times: 2, dur: 0.6 },
        ps(3.45, 'smug'),
        { at: 3.45, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        // 雲朋友被踩得好癢，笑得抖；他跟著晃
        { at: 3.85, actor: 'cloud', do: 'shake', amount: 1.2, dur: 0.6 },
        { at: 3.85, actor: 'peg', do: 'shake', amount: 1.0, dur: 0.6 },
        ps(4.0, 'surprised'),
        ps(4.5, 'happy'),
        { at: 4.5, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        ps(4.85, 'smug'),
        { at: 4.85, actor: 'cloud', do: 'tilt', amount: 6, dur: 0.3 },
      ],
      fx: [
        { at: 0.3, kind: 'sweat', actor: 'peg', dur: 0.6 },
        { at: 1.15, kind: 'burst', actor: 'peg', emoji: '✨', n: 5, dur: 0.6 },
        { at: 2.35, kind: 'puff', x: P.x, y: P.y - 6, dur: 0.45 },
        { at: 2.75, kind: 'burst', actor: 'peg', emoji: '✨', n: 8, dy: -4, dur: 0.8 },
        { at: 3.9, kind: 'burst', x: P.x, y: P.y + 2, emoji: '😆', n: 3, scale: 0.9, dur: 0.7 },
        { at: 4.05, kind: 'pop', actor: 'peg', emoji: '❗', dx: 10, dur: 0.4 },
        { at: 4.55, kind: 'burst', actor: 'peg', emoji: '🎵', n: 3, dur: 0.5 },
      ],
      camera: [START_WIDE, frame(2.3, 0.7, NEAR)],
      cues: [
        { at: 0.15, sfx: 'whoosh' },
        { at: 0.4, say: '晚上，天馬飛上天。' },
        { at: 0.5, sfx: 'bubble' },
        { at: 1.1, sfx: 'whoosh' },
        { at: 2.35, sfx: 'plop' },
        { at: 2.7, sfx: 'cheer' },
        { at: 3.85, sfx: 'hic' },
        { at: 4.5, sfx: 'boing' },
      ],
    })
  })(),

  // 他的肚子叫了。他好餓！——咕嚕咕嚕，雲朋友嚇一跳；抬頭看天，腦袋裡冒出雲、星、月，口水流下來（W1）
  hungry: scene({
    duration: 5.4,
    bg: BG,
    actors: [moonHidden, ...stars(), cloud(), peg('smug')],
    moves: [
      ps(0.3, 'hungry'),
      { at: 0.3, actor: 'peg', do: 'shake', amount: 0.8, dur: 0.4 },
      ...bulge(0.32, 0.9),
      { at: 0.35, actor: 'cloud', do: 'hop', amount: 3, dur: 0.3 },
      { at: 1.1, actor: 'peg', do: 'shake', amount: 1, dur: 0.4 },
      ...bulge(1.12, 0.9),
      { at: 1.15, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
      // 抬頭看天：天上的東西都好好吃
      ps(1.7, 'drool'),
      { at: 1.7, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
      { at: 2.45, actor: 'peg', do: 'tilt', amount: 5, dur: 0.4 },
      { at: 3.2, actor: 'peg', do: 'tilt', amount: -5, dur: 0.4 },
      ps(3.95, 'yum'),
      { at: 3.95, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
      ps(4.6, 'drool'),
      { at: 4.6, actor: 'peg', do: 'squash', amount: -0.08, dur: 0.3 },
      { at: 5.0, actor: 'cloud', do: 'tilt', amount: -5, dur: 0.35 },
    ],
    fx: [
      { at: 0.3, kind: 'burst', ...belly(HOME), emoji: '💫', n: 3, scale: 0.8, dur: 0.5 },
      { at: 0.4, kind: 'pop', actor: 'cloud', emoji: '❗', dx: -20, dy: 8, dur: 0.6 },
      { at: 1.1, kind: 'burst', ...belly(HOME), emoji: '💫', n: 3, scale: 0.8, dur: 0.5 },
      { at: 1.8, kind: 'bubble', actor: 'peg', emoji: '☁️', dx: 24, dy: 18, dur: 0.75, scale: 1.3 },
      { at: 2.55, kind: 'bubble', actor: 'peg', emoji: '⭐', dx: 24, dy: 18, dur: 0.75, scale: 1.3 },
      { at: 3.3, kind: 'bubble', actor: 'peg', emoji: '🌙', dx: 24, dy: 18, dur: 0.75, scale: 1.3 },
      { at: 4.65, kind: 'burst', ...mouth(HOME), emoji: '💧', n: 2, scale: 0.6, dur: 0.5 },
    ],
    camera: [START_NEAR],
    cues: [
      { at: 0.3, sfx: 'rumble' },
      { at: 0.35, say: '他的肚子叫了。他好餓！' },
      { at: 1.1, sfx: 'rumble' },
      { at: 1.8, sfx: 'blip' },
      { at: 2.55, sfx: 'blip' },
      { at: 3.3, sfx: 'blip' },
      { at: 3.95, sfx: 'gulp' },
    ],
  }),

  // 是雲！他的肚子打雷了！——白雲飄過來，啊嗚吃掉；肚子裡轟隆打雷三下（肚子一鼓一鼓、大閃電、鏡頭推近），
  // 一打嗝吐出小烏雲在他頭上下雨、劈他屁股；烏雲飄走（回到 W1）
  'eat:雲': (() => {
    const SN = 20
    const M0 = mouth(HOME)
    /** 白雲的左邊（被咬的地方）剛好在嘴前 */
    const AT: Vec = { x: +(M0.x + 11).toFixed(1), y: +(M0.y - 3).toFixed(1) }
    const RAIN = { x: HOME.x + 2, y: 16 }
    const DARK = 14
    const B0 = belly(HOME)
    const BOOM = [2.6, 2.95, 3.3]
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [
        moonHidden, ...stars(), cloud(), peg('drool'),
        { id: 'snack', emoji: 'prop:cloud-snack', x: 120, y: 24, size: SN, float: true, hidden: true },
        { id: 'dark', emoji: 'prop:cloud-dark', ...M0, size: DARK, float: true, hidden: true },
      ],
      moves: [
        { at: 0.1, actor: 'snack', do: 'pop', dur: 0.25 },
        { at: 0.25, actor: 'snack', do: 'moveTo', to: AT, dur: 0.6, ease: 'out' },
        // 啊嗚！
        ps(0.5, 'eat'),
        { at: 0.5, actor: 'peg', do: 'squash', amount: -0.1, dur: 0.3 },
        { at: 0.9, actor: 'snack', do: 'swap', emoji: 'prop:cloud-bite' },
        { at: 0.9, actor: 'snack', do: 'squash', amount: 0.2, dur: 0.25 },
        ps(1.0, 'chew'),
        ps(1.2, 'eat'),
        { at: 1.4, actor: 'snack', do: 'moveTo', to: M0, dur: 0.2, ease: 'in' },
        { at: 1.4, actor: 'snack', do: 'scaleTo', amount: 0.15, dur: 0.2, ease: 'in' },
        { at: 1.6, actor: 'snack', do: 'vanish', dur: 0.05 },
        ps(1.6, 'chew'),
        ...chew(1.65, 3, 'bubble').moves,
        ps(2.4, 'gulp'),
        // 轟隆！轟隆！轟隆！肚子一鼓一鼓
        ...BOOM.flatMap((at) => bulge(at, 1.18)),
        ps(2.6, 'surprised'),
        { at: 2.6, actor: 'peg', do: 'hop', amount: 3, dur: 0.25 },
        ps(2.95, 'scared'),
        { at: 2.95, actor: 'peg', do: 'shake', amount: 1.4, dur: 0.3 },
        ps(3.3, 'surprised'),
        { at: 3.3, actor: 'peg', do: 'hop', amount: 6, dur: 0.35 },
        { at: 2.65, actor: 'cloud', do: 'shake', amount: 1.2, dur: 0.4 },
        { at: 3.0, actor: 'cloud', do: 'hop', amount: 3, dur: 0.3 },
        { at: 3.35, actor: 'cloud', do: 'shake', amount: 1.2, dur: 0.4 },
        // 一打嗝：吐出一朵小烏雲
        ps(3.8, 'burp'),
        { at: 3.85, actor: 'dark', do: 'pop', dur: 0.15 },
        { at: 3.85, actor: 'dark', do: 'moveTo', to: RAIN, dur: 0.5, ease: 'out' },
        { at: 3.85, actor: 'dark', do: 'scaleTo', amount: 1.6, dur: 0.5, ease: 'out' },
        // 下雨了，還劈他屁股一下
        ps(4.4, 'cry'),
        { at: 4.4, actor: 'peg', do: 'squash', amount: 0.1, dur: 0.3 },
        ps(5.0, 'surprised'),
        { at: 5.0, actor: 'peg', do: 'hop', amount: 6, dur: 0.35 },
        { at: 5.05, actor: 'cloud', do: 'bounce', amount: 1.5, times: 2, dur: 0.6 },
        // 烏雲飄走
        { at: 5.45, actor: 'dark', do: 'moveTo', to: { x: 196, y: 6 }, dur: 0.8, ease: 'in' },
        { at: 6.25, actor: 'dark', do: 'vanish', dur: 0.05 },
        ps(5.55, 'cry'),
        { at: 5.6, actor: 'peg', do: 'shake', amount: 1.2, dur: 0.4 },
        ps(6.15, 'drool'),
        { at: 6.15, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.55, actor: 'cloud', do: 'tilt', amount: 5, dur: 0.3 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', x: 120, y: 24, emoji: '✨', n: 4, scale: 0.7, dur: 0.5 },
        { at: 0.9, kind: 'burst', x: AT.x - 8, y: AT.y, emoji: '☁️', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.7, kind: 'pop', actor: 'peg', emoji: '😋', dx: 16, dy: 10, dur: 0.6 },
        // 肚子裡的大閃電
        ...BOOM.flatMap((at, i): Fx[] => [
          { at, kind: 'burst', ...B0, emoji: '⚡', n: 1, scale: 2.4 - i * 0.2, dur: 0.3 },
          { at, kind: 'burst', ...B0, emoji: '⚡', n: 5, scale: 1.2, dur: 0.4 },
        ]),
        { at: 2.7, kind: 'pop', actor: 'cloud', emoji: '❗', dx: -20, dy: 8, dur: 0.6 },
        { at: 3.0, kind: 'sweat', actor: 'peg', dur: 0.6 },
        { at: 3.85, kind: 'puff', ...M0, dur: 0.4 },
        ...[4.35, 4.75, 5.15].map((at): Fx => ({ at, kind: 'rain', ...RAIN, emoji: '💧', n: 8, dur: 0.6 })),
        { at: 4.95, kind: 'zap', actor: 'dark', target: 'peg', dur: 0.3 },
        { at: 5.05, kind: 'burst', ...butt(HOME), emoji: '💥', n: 1, scale: 0.8, dur: 0.35 },
        { at: 5.65, kind: 'burst', actor: 'peg', emoji: '💦', n: 6, dur: 0.5 },
        { at: 5.25, kind: 'burst', x: P.x, y: P.y + 2, emoji: '😆', n: 2, dur: 0.6 },
      ],
      camera: [
        START_NEAR,
        { at: 0.9, dur: 0.3, do: 'punch', amount: 0.05, to: AT },
        // 打雷：推近到肚子
        frame(2.45, 0.3, { z: 2.0, c: { x: HOME.x, y: HOME.y + 4 } }),
        ...BOOM.map((at): Cam => ({ at, dur: 0.25, do: 'shake', amount: 1.3 })),
        // 吐出小烏雲：退一點，看得到他頭上的雲
        frame(3.65, 0.4, { z: 1.45, c: { x: 82, y: 35 } }),
        { at: 4.95, dur: 0.3, do: 'shake', amount: 0.9 },
        frame(5.9, 0.5, NEAR),
      ],
      lights: [
        ...BOOM.flatMap((at, i) => [{ at, dur: 0.04, level: -0.35 + i * 0.05 }, { at: at + 0.04, dur: 0.2, level: 0 }]),
        { at: 4.97, dur: 0.05, level: -0.3 },
        { at: 5.02, dur: 0.25, level: 0 },
      ],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.9, sfx: 'plop' },
        { at: 1.0, say: '是雲！他的肚子打雷了！' },
        { at: 1.45, sfx: 'gulp' },
        ...chew(1.65, 3, 'bubble').cues,
        { at: 2.4, sfx: 'gulp' },
        ...BOOM.map((at): Cue => ({ at, sfx: 'rumble' })),
        { at: 2.62, sfx: 'crack' },
        { at: 3.8, sfx: 'hic' },
        { at: 4.4, sfx: 'splash' },
        { at: 4.97, sfx: 'crack' },
        { at: 5.45, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是星！他的屁是星星！——金黃的星星掉下來，喀滋喀滋；肚子一閃一閃亮三下——噗！星星屁把他噴出畫面，繞一圈回來（回到 W1）
  'eat:星': (() => {
    const SN = 16
    const M0 = mouth(HOME)
    const AT: Vec = { x: +(M0.x + 8).toFixed(1), y: +(M0.y - 1).toFixed(1) }
    const B0 = butt(HOME)
    const BL = belly(HOME)
    const IN: Vec = { x: 46, y: 26 }
    const GLOW = [2.45, 2.75, 3.05]
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [
        moonHidden, ...stars(), cloud(), peg('drool'),
        { id: 'star', emoji: 'prop:star-snack', x: AT.x, y: -8, size: SN, float: true, hidden: true, pivot: 'center' },
      ],
      moves: [
        { at: 0.1, actor: 'star', do: 'pop', dur: 0.15 },
        { at: 0.1, actor: 'star', do: 'moveTo', to: AT, dur: 0.55, ease: 'out' },
        { at: 0.1, actor: 'star', do: 'spin', times: 1, dur: 0.55 },
        ps(0.45, 'eat'),
        { at: 0.45, actor: 'peg', do: 'squash', amount: -0.1, dur: 0.3 },
        // 喀滋！
        { at: 0.85, actor: 'star', do: 'swap', emoji: 'prop:star-bite' },
        { at: 0.85, actor: 'star', do: 'shake', amount: 0.6, dur: 0.2 },
        ps(0.95, 'chew'),
        ps(1.15, 'eat'),
        { at: 1.3, actor: 'star', do: 'moveTo', to: M0, dur: 0.18, ease: 'in' },
        { at: 1.3, actor: 'star', do: 'scaleTo', amount: 0.15, dur: 0.18, ease: 'in' },
        { at: 1.48, actor: 'star', do: 'vanish', dur: 0.05 },
        ps(1.48, 'chew'),
        ...chew(1.5, 3).moves,
        ps(2.2, 'gulp'),
        // 肚子一閃一閃：裡面有星星
        ps(2.45, 'surprised'),
        ...GLOW.flatMap((at) => [...bulge(at, 1.08), { at, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 } as Move]),
        { at: 2.8, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
        // 噗！星星屁把他噴出去
        ps(3.35, 'dash'),
        { at: 3.35, actor: 'peg', do: 'moveTo', to: { x: 200, y: 26 }, dur: 0.5, ease: 'in', anticipate: 3 },
        { at: 3.4, actor: 'cloud', do: 'shake', amount: 1, dur: 0.3 },
        { at: 3.8, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.95, actor: 'cloud', do: 'tilt', amount: 8, dur: 0.3 },
        // 從另一邊繞回來，降落在雲上
        { at: 4.0, actor: 'peg', do: 'moveTo', to: { x: -30, y: IN.y }, dur: 0.01 },
        { at: 4.02, actor: 'peg', do: 'moveTo', to: IN, dur: 0.45, ease: 'out' },
        ps(4.45, 'flap'),
        { at: 4.5, actor: 'peg', do: 'moveTo', to: HOME, dur: 0.4, ease: 'back' },
        { at: 4.9, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.3 },
        ps(4.95, 'laugh'),
        // 再漏一顆小星星
        ps(5.55, 'burp'),
        { at: 5.55, actor: 'peg', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.7, actor: 'cloud', do: 'bounce', amount: 1.2, times: 2, dur: 0.5 },
        ps(6.25, 'drool'),
        { at: 6.25, actor: 'peg', do: 'squash', amount: -0.08, dur: 0.3 },
        { at: 6.6, actor: 'cloud', do: 'tilt', amount: -4, dur: 0.25 },
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...AT, emoji: '✨', n: 5, scale: 0.7, dur: 0.5 },
        { at: 0.85, kind: 'burst', x: AT.x - 4, y: AT.y, emoji: '✨', n: 6, scale: 0.6, dur: 0.45 },
        ...[1.5, 1.75, 2.0].map((at): Fx => ({ at, kind: 'burst', ...M0, emoji: '✨', n: 3, scale: 0.5, dur: 0.3 })),
        // 肚子發光三下
        ...GLOW.flatMap((at, i): Fx[] => [
          { at, kind: 'burst', ...BL, emoji: '🌟', n: 1, scale: 1.8 + i * 0.3, dur: 0.3 },
          { at, kind: 'burst', ...BL, emoji: '✨', n: 6, scale: 0.9, dur: 0.3 },
        ]),
        { at: 2.5, kind: 'pop', actor: 'peg', emoji: '❗', dx: 8, dur: 0.4 },
        // 星星屁：噴一串，一路拖到畫面外
        { at: 3.35, kind: 'burst', ...B0, emoji: '⭐', n: 8, scale: 1.3, dur: 0.6 },
        { at: 3.35, kind: 'puff', ...B0, dur: 0.4 },
        ...[3.5, 3.6, 3.7].map((at, i): Fx => ({ at, kind: 'burst', x: 100 + i * 28, y: 30, emoji: '⭐', n: 4, scale: 0.8, dur: 0.5 })),
        { at: 3.8, kind: 'pop', actor: 'cloud', emoji: '❓', dx: -12, dy: 8, dur: 0.6 },
        ...[4.05, 4.2, 4.35].map((at, i): Fx => ({ at, kind: 'burst', x: 4 + i * 14, y: IN.y + 4, emoji: '⭐', n: 3, scale: 0.8, dur: 0.45 })),
        { at: 4.95, kind: 'burst', x: P.x, y: P.y + 2, emoji: '😆', n: 2, dur: 0.6 },
        { at: 5.55, kind: 'burst', ...B0, emoji: '⭐', n: 1, scale: 0.9, dur: 0.5 },
      ],
      camera: [
        START_NEAR,
        { at: 0.85, dur: 0.3, do: 'punch', amount: 0.05, to: AT },
        // 肚子發光：推近
        frame(2.3, 0.3, { z: 1.9, c: { x: HOME.x, y: HOME.y + 2 } }),
        // 星星屁：拉遠看他噴出去、繞一圈
        frame(3.2, 0.25, { z: 1.15, c: { x: 80, y: 40 } }),
        { at: 3.35, dur: 0.3, do: 'shake', amount: 1 },
        frame(4.9, 0.5, NEAR),
      ],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.85, sfx: 'crack' },
        { at: 1.2, say: '是星！他的屁是星星！' },
        { at: 1.3, sfx: 'gulp' },
        ...chew(1.5, 3).cues,
        { at: 2.2, sfx: 'gulp' },
        ...GLOW.map((at): Cue => ({ at, sfx: 'blip' })),
        { at: 3.35, sfx: 'deflate' },
        { at: 3.4, sfx: 'whoosh' },
        { at: 4.02, sfx: 'whoosh' },
        { at: 4.9, sfx: 'plop' },
        { at: 5.55, sfx: 'blip' },
      ],
    })
  })(),

  // 是月！月公公少了一口！——月公公睡著飄過來，他偷偷飛過去咬一大口；月公公少了一口、大哭著逃走；他舔嘴巴、打嗝（回到 W1）
  'eat:月': (() => {
    /** 咬的位置：嘴巴對到月公公的左邊 */
    const EDGE: Vec = { x: +(M.x - 0.34 * MS).toFixed(1), y: +(M.y + 0.14 * MS).toFixed(1) }
    const BITE: Vec = { x: +(EDGE.x - (0.5 - 0.15) * S).toFixed(1), y: +(EDGE.y - (0.46 - 0.5) * S).toFixed(1) }
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        { id: 'moon', emoji: 'prop:moon-sleep', x: 196, y: M.y, size: MS, float: true, hidden: true },
        ...stars(), cloud(), peg('drool'),
      ],
      moves: [
        { at: 0.05, actor: 'moon', do: 'pop', dur: 0.05 },
        { at: 0.05, actor: 'moon', do: 'moveTo', to: M, dur: 0.8, ease: 'out' },
        { at: 0.9, actor: 'moon', do: 'bounce', amount: 1, times: 1, dur: 0.4 },
        { at: 0.45, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        // 偷偷飛過去
        ps(0.8, 'fly'),
        { at: 0.8, actor: 'peg', do: 'moveTo', to: BITE, dur: 0.55, ease: 'inOut' },
        ps(1.3, 'eat'),
        { at: 1.3, actor: 'peg', do: 'squash', amount: -0.1, dur: 0.2 },
        // 啊嗚！少了一口
        ms(1.5, 'prop:moon-bite-shock'),
        { at: 1.5, actor: 'moon', do: 'scaleTo', amount: MB, dur: 0.01 },
        { at: 1.5, actor: 'moon', do: 'shake', amount: 1, dur: 0.3 },
        ps(1.6, 'chew'),
        { at: 1.6, actor: 'peg', do: 'moveTo', to: { x: BITE.x - 6, y: BITE.y }, dur: 0.2, ease: 'out' },
        ...chew(1.8, 3).moves,
        ms(2.4, 'prop:moon-bite-cry'),
        { at: 2.45, actor: 'moon', do: 'shake', amount: 0.8, dur: 0.9 },
        ps(2.6, 'gulp'),
        ps(3.0, 'yum'),
        { at: 3.0, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        // 月公公哭著逃走
        { at: 3.5, actor: 'moon', do: 'moveTo', to: { x: 196, y: -10 }, dur: 0.8, ease: 'in' },
        { at: 4.35, actor: 'moon', do: 'vanish', dur: 0.05 },
        ps(3.6, 'surprised'),
        // 飛回雲上，打個嗝
        ps(4.0, 'fly'),
        { at: 4.0, actor: 'peg', do: 'moveTo', to: HOME, dur: 0.55, ease: 'inOut' },
        { at: 4.55, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.3 },
        ps(4.7, 'burp'),
        { at: 4.7, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 5.0, actor: 'cloud', do: 'shake', amount: 0.6, dur: 0.4 },
        ps(5.5, 'drool'),
        { at: 5.5, actor: 'peg', do: 'squash', amount: -0.08, dur: 0.3 },
        { at: 5.9, actor: 'cloud', do: 'tilt', amount: -5, dur: 0.3 },
        { at: 6.1, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
      ],
      fx: [
        { at: 0.5, kind: 'zzz', actor: 'moon', emoji: '💤', dx: 8, dur: 0.9 },
        { at: 0.5, kind: 'pop', actor: 'peg', emoji: '😋', dx: 10, dur: 0.6 },
        { at: 1.5, kind: 'burst', ...EDGE, emoji: '✨', n: 6, scale: 0.7, dur: 0.45 },
        { at: 1.55, kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.6 },
        ...[1.8, 2.05, 2.3].map((at): Fx => ({ at, kind: 'burst', ...mouth({ x: BITE.x - 6, y: BITE.y }), emoji: '✨', n: 2, scale: 0.5, dur: 0.3 })),
        ...tears([2.5, 2.9, 3.3]),
        { at: 3.05, kind: 'burst', actor: 'peg', emoji: '✨', n: 4, dur: 0.5 },
        { at: 3.65, kind: 'pop', actor: 'peg', emoji: '❓', dx: 8, dur: 0.6 },
        { at: 4.7, kind: 'puff', ...mouth(HOME), dur: 0.4 },
        { at: 4.75, kind: 'burst', ...mouth(HOME), emoji: '✨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 5.05, kind: 'pop', actor: 'cloud', emoji: '😑', dx: -20, dy: 8, dur: 0.7 },
      ],
      camera: [
        START_NEAR,
        frame(0.05, 0.5, WIDE),
        // 咬下去那一刻推近：少了一口的月公公看得清楚
        frame(1.45, 0.35, { z: 1.45, c: { x: 104, y: 34 } }),
        { at: 1.5, dur: 0.3, do: 'shake', amount: 0.8 },
        frame(3.4, 0.5, WIDE),
        frame(4.55, 0.5, NEAR),
      ],
      cues: [
        { at: 0.5, sfx: 'blip' },
        { at: 0.8, sfx: 'whoosh' },
        { at: 1.5, sfx: 'crack' },
        { at: 1.55, say: '是月！月公公少了一口！' },
        ...chew(1.8, 3).cues,
        { at: 2.4, sfx: 'bubble' },
        { at: 2.6, sfx: 'gulp' },
        { at: 3.5, sfx: 'whoosh' },
        { at: 4.55, sfx: 'plop' },
        { at: 4.7, sfx: 'hic' },
      ],
    })
  })(),

  // 天黑黑的。月公公哭了。——小星星一顆一顆熄掉；少了一口的月公公哭著回來、一抽一抽，眼淚噴到他身上；雲朋友氣鼓鼓，
  // 他假裝吹口哨看別的地方，被雲朋友頂一下；一打嗝噴出月亮屑，被月公公看到，哭得更大聲；他嚇得發抖
  cry: (() => {
    const out = starsOut([0.7, 0.95, 1.2])
    const ML = mouth(HOME, false)
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [moonBit('prop:moon-bite-cry', { x: 190, y: 6, hidden: true }), ...stars(), cloud(), peg('drool')],
      moves: [
        { at: 0.1, actor: 'moon', do: 'pop', dur: 0.05 },
        { at: 0.1, actor: 'moon', do: 'moveTo', to: MOON_B, dur: 1.0, ease: 'out' },
        ps(0.6, 'surprised'),
        { at: 0.6, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        ...out.moves,
        // 雲朋友氣鼓鼓
        cs(1.6, 'prop:cloud-puff'),
        { at: 1.6, actor: 'cloud', do: 'hop', amount: 3, dur: 0.3 },
        // 月公公哭到一抽一抽，眼淚噴到他身上
        { at: 1.95, actor: 'moon', do: 'hop', amount: 3, dur: 0.22 },
        { at: 2.2, actor: 'moon', do: 'hop', amount: 3, dur: 0.22 },
        ps(2.15, 'scared'),
        { at: 2.2, actor: 'peg', do: 'shake', amount: 0.8, dur: 0.4 },
        // 假裝吹口哨，看別的地方
        { at: 2.7, actor: 'peg', do: 'flip' },
        ps(2.7, 'smug'),
        { at: 2.9, actor: 'peg', do: 'tilt', amount: -5, dur: 0.4 },
        // 雲朋友頂他一下
        { at: 3.4, actor: 'cloud', do: 'hop', amount: 5, dur: 0.3 },
        ps(3.45, 'surprised'),
        { at: 3.45, actor: 'peg', do: 'hop', amount: 6, dur: 0.35 },
        // 一打嗝：噴出月亮屑，被抓包
        ps(3.95, 'burp'),
        ms(4.15, 'prop:moon-bite-shock'),
        { at: 4.15, actor: 'moon', do: 'hop', amount: 3, dur: 0.25 },
        ms(4.55, 'prop:moon-bite-cry'),
        { at: 4.55, actor: 'moon', do: 'shake', amount: 1.4, dur: 0.6 },
        { at: 4.6, actor: 'peg', do: 'flip' },
        ps(4.6, 'scared'),
        { at: 4.65, actor: 'peg', do: 'shake', amount: 0.9, dur: 0.6 },
        { at: 5.1, actor: 'cloud', do: 'shake', amount: 0.7, dur: 0.4 },
        { at: 5.3, actor: 'moon', do: 'hop', amount: 2, dur: 0.22 },
      ],
      fx: [
        ...tears([1.1, 1.6, 3.0, 3.5, 5.0]),
        ...out.fx,
        { at: 0.65, kind: 'pop', actor: 'peg', emoji: '❗', dx: 8, dur: 0.5 },
        { at: 1.65, kind: 'pop', actor: 'cloud', emoji: '💢', dx: -20, dy: 8, dur: 0.8 },
        // 眼淚噴過來
        { at: 1.95, kind: 'blow', actor: 'moon', target: 'peg', emoji: '💧', n: 5, dur: 0.5 },
        { at: 2.2, kind: 'blow', actor: 'moon', target: 'cloud', emoji: '💦', n: 4, dur: 0.5 },
        { at: 2.3, kind: 'rain', x: HOME.x, y: HOME.y - 16, emoji: '💧', n: 6, dur: 0.5 },
        { at: 2.75, kind: 'zzz', actor: 'peg', emoji: '🎵', dx: -10, dur: 0.8 },
        { at: 3.45, kind: 'pop', actor: 'cloud', emoji: '💢', dx: -20, dy: 8, dur: 0.6 },
        { at: 3.95, kind: 'puff', ...ML, dur: 0.4 },
        { at: 3.97, kind: 'burst', ...ML, emoji: '🌕', n: 3, scale: 0.5, dur: 0.45 },
        { at: 4.2, kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.4 },
        { at: 4.55, kind: 'fountain', actor: 'moon', emoji: '💧', n: 8, dur: 0.8 },
        { at: 4.7, kind: 'sweat', actor: 'peg', dur: 0.7 },
      ],
      camera: [START_NEAR, frame(0.1, 0.7, WIDE), { at: 3.45, dur: 0.25, do: 'shake', amount: 0.6 }],
      cues: [
        { at: 0.4, say: '天黑黑的。月公公哭了。' },
        ...out.cues,
        { at: 1.6, sfx: 'poof' },
        { at: 1.95, sfx: 'bubble' },
        { at: 2.2, sfx: 'splash' },
        { at: 2.75, sfx: 'blip' },
        { at: 3.4, sfx: 'boing' },
        { at: 3.95, sfx: 'hic' },
        { at: 4.55, sfx: 'bubble' },
      ],
    })
  })(),

  // 天馬說，對不起！——跪下來道歉，偷看，再跪更低（頭撞到雲朋友）兩次；想一想……想到了（W2：舉起前蹄「就是它！」）
  sorry: (() => {
    const HEAD = on(HOME, 0.2, 0.75)
    const deeper = (at: number, k: number, drop: number): Move[] => [
      ps(at, 'bow'),
      { at, actor: 'peg', do: 'moveTo', to: { x: HOME.x, y: HOME.y + drop }, dur: 0.12, ease: 'in' },
      { at, actor: 'peg', do: 'squash', amount: k, dur: 0.3 },
      { at: at + 0.12, actor: 'cloud', do: 'squash', amount: k, dur: 0.3 },
      { at: at + 0.4, actor: 'peg', do: 'moveTo', to: HOME, dur: 0.2, ease: 'out' },
    ]
    return scene({
      duration: 5.0,
      bg: BG,
      actors: [moonBit(), ...stars(true), cloud('prop:cloud-puff'), peg('scared')],
      moves: [
        ps(0.3, 'bow'),
        { at: 0.3, actor: 'peg', do: 'squash', amount: 0.1, dur: 0.3 },
        // 偷看：還在哭
        ps(0.8, 'scared'),
        { at: 0.8, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 },
        { at: 0.9, actor: 'moon', do: 'hop', amount: 3, dur: 0.22 },
        // 再跪更低：頭撞到雲朋友
        ...deeper(1.15, 0.2, 2),
        ps(1.75, 'scared'),
        { at: 1.75, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 },
        { at: 1.85, actor: 'moon', do: 'shake', amount: 0.8, dur: 0.3 },
        ...deeper(2.1, 0.3, 3.5),
        // 想一想
        ps(2.75, 'ponder'),
        { at: 2.85, actor: 'peg', do: 'tilt', amount: 6, dur: 0.5 },
        { at: 3.0, actor: 'cloud', do: 'tilt', amount: -6, dur: 0.4 },
        // 想到了！
        ps(3.55, 'point'),
        { at: 3.55, actor: 'peg', do: 'hop', amount: 3, dur: 0.25 },
        { at: 3.65, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
        { at: 4.1, actor: 'moon', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 4.55, actor: 'peg', do: 'squash', amount: -0.06, dur: 0.3 },
        { at: 4.75, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
      ],
      fx: [
        ...tears([0.2, 1.0, 1.8, 2.6, 3.4, 4.2]),
        { at: 0.5, kind: 'sweat', actor: 'peg', dur: 0.6 },
        { at: 1.27, kind: 'burst', ...HEAD, emoji: '💫', n: 3, scale: 0.7, dur: 0.45 },
        { at: 2.22, kind: 'burst', ...HEAD, emoji: '💫', n: 4, scale: 0.8, dur: 0.5 },
        { at: 2.9, kind: 'bubble', actor: 'peg', emoji: '❓', dx: 12, dy: 14, dur: 0.6 },
        { at: 3.5, kind: 'pop', actor: 'peg', emoji: '💡', dx: 14, dy: 12, scale: 1.4, dur: 0.9 },
      ],
      camera: [START_WIDE, { at: 2.22, dur: 0.2, do: 'shake', amount: 0.5 }],
      cues: [
        { at: 0.3, sfx: 'tap' },
        { at: 0.4, say: '天馬說，對不起！' },
        { at: 1.27, sfx: 'bonk' },
        { at: 2.22, sfx: 'bonk' },
        { at: 2.75, sfx: 'tap' },
        { at: 3.5, sfx: 'blip' },
        { at: 3.55, sfx: 'boing' },
      ],
    })
  })(),

  // 是餅！天上有新的月了！——月餅啵一聲出現在他鼻子前，他用頭一頂，月餅從他背後飛到左上的天上，閃閃發光變成新的月；
  // 小星星一顆一顆回來，月公公笑了、雲朋友也笑了，他後腳站起來亮相
  'give:餅': (() => {
    const back = starsIn([2.45, 2.65, 2.85])
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [moonBit(), ...stars(true), cloud('prop:cloud-puff'), cake({ ...TOSS_FROM, hidden: true }), peg('point')],
      moves: [
        { at: 0.1, actor: 'cake', do: 'pop', dur: 0.3 },
        ...toss(0.45, 'cake'),
        { at: 0.85, actor: 'cake', do: 'spin', times: 1, dur: 0.7 },
        // 轉頭看：掛上去了
        { at: 1.1, actor: 'peg', do: 'flip' },
        ps(1.1, 'surprised'),
        { at: 1.55, actor: 'cake', do: 'squash', amount: 0.15, dur: 0.25 },
        // 閃閃發光：新的月
        { at: 1.85, actor: 'cake', do: 'flash', dur: 0.5 },
        { at: 1.9, actor: 'cake', do: 'scaleTo', amount: 1.08, dur: 0.3, ease: 'back' },
        { at: 2.45, actor: 'cake', do: 'flash', dur: 0.4 },
        ps(2.0, 'happy'),
        { at: 2.0, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        ms(2.15, 'prop:moon-bite-happy'),
        { at: 2.15, actor: 'moon', do: 'bounce', amount: 1.5, times: 2, dur: 0.6 },
        cs(2.3, 'prop:cloud-happy'),
        { at: 2.3, actor: 'cloud', do: 'bounce', amount: 1.5, times: 2, dur: 0.6 },
        ...back.moves,
        // 轉回來亮相
        { at: 3.0, actor: 'peg', do: 'flip' },
        ps(3.0, 'show'),
        { at: 3.7, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.95, actor: 'cake', do: 'squash', amount: -0.05, dur: 0.3 },
        { at: 4.3, actor: 'moon', do: 'bounce', amount: 1, times: 1, dur: 0.4 },
        { at: 4.9, actor: 'peg', do: 'tilt', amount: -4, dur: 0.35 },
        { at: 5.2, actor: 'cloud', do: 'bounce', amount: 1, times: 1, dur: 0.35 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...TOSS_FROM, emoji: '✨', n: 6, dur: 0.5 },
        { at: 1.85, kind: 'burst', ...NEW, emoji: '✨', n: 10, scale: 1.2, dur: 0.9 },
        { at: 1.9, kind: 'burst', ...NEW, emoji: '🌟', n: 1, scale: 2, dur: 0.45 },
        { at: 2.45, kind: 'burst', ...NEW, emoji: '🌟', n: 1, scale: 1.7, dur: 0.4 },
        ...back.fx,
        { at: 2.2, kind: 'burst', actor: 'moon', emoji: '😆', n: 2, dur: 0.6 },
        { at: 3.05, kind: 'burst', actor: 'peg', emoji: '✨', n: 8, dy: -4, dur: 0.8 },
        { at: 3.4, kind: 'burst', x: P.x, y: P.y + 2, emoji: '🎵', n: 3, dur: 0.6 },
        { at: 3.95, kind: 'burst', ...NEW, emoji: '✨', n: 5, dur: 0.6 },
      ],
      camera: [START_WIDE],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.3, say: '是餅！天上有新的月了！' },
        { at: 0.85, sfx: 'boing' },
        { at: 1.55, sfx: 'tap' },
        { at: 1.85, sfx: 'cheer' },
        { at: 2.15, sfx: 'boing' },
        ...back.cues,
        { at: 3.0, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是蛋！蛋黃在他的頭上！——雞蛋頂上天，搖一搖破了；蛋殼兩半飛走，蛋黃啪地掉在他頭上像頂了一個荷包蛋，月公公笑出來；
  // 他轉回來甩頭，蛋滑下去掉走（回到 W2）
  'give:蛋': (() => {
    const EGG = 16
    const SPLAT = 20
    /** 蛋黃蓋在頭頂（站在雲上朝左看天時、轉回朝右時） */
    const headTop = (flip: boolean): Vec => { const h = on(HOME, 0.36, 0.2, flip); return { x: h.x, y: +(h.y - 1).toFixed(1) } }
    const HEAD_L = headTop(false)
    /** angry 低著頭噴氣，頭頂比站著低一點 */
    const HEAD_R = { ...headTop(true), y: +(headTop(true).y + 4).toFixed(1) }
    const shell = (id: string, half: 'left' | 'right'): Actor => ({ id, emoji: 'prop:egg', ...NEW, size: EGG, float: true, hidden: true, half, pivot: 'center' })
    return scene({
      duration: 5.4,
      bg: BG,
      actors: [
        moonBit(), ...stars(true), cloud('prop:cloud-puff'),
        shell('shL', 'left'), shell('shR', 'right'),
        { id: 'egg', emoji: 'prop:egg', ...TOSS_FROM, size: EGG, float: true, hidden: true },
        peg('point'),
        { id: 'yolk', emoji: 'prop:egg-splat', ...NEW, size: SPLAT, float: true, hidden: true },
      ],
      moves: [
        { at: 0.1, actor: 'egg', do: 'pop', dur: 0.3 },
        ...toss(0.45, 'egg'),
        { at: 1.1, actor: 'peg', do: 'flip' },
        ps(1.1, 'surprised'),
        // 搖一搖……
        { at: 1.55, actor: 'egg', do: 'shake', amount: 0.8, dur: 0.45 },
        ps(1.75, 'scared'),
        // 破了！
        { at: 2.05, actor: 'egg', do: 'vanish', dur: 0.03 },
        { at: 2.05, actor: 'shL', do: 'pop', dur: 0.05 },
        { at: 2.05, actor: 'shR', do: 'pop', dur: 0.05 },
        { at: 2.07, actor: 'shL', do: 'moveTo', to: { x: 14, y: 96 }, arc: 8, dur: 0.8, ease: 'in' },
        { at: 2.07, actor: 'shL', do: 'rotateTo', amount: -300, dur: 0.8 },
        { at: 2.07, actor: 'shR', do: 'moveTo', to: { x: 46, y: 104 }, arc: 12, dur: 0.9, ease: 'in' },
        { at: 2.07, actor: 'shR', do: 'rotateTo', amount: 300, dur: 0.9 },
        { at: 2.9, actor: 'shL', do: 'vanish', dur: 0.05 },
        { at: 3.0, actor: 'shR', do: 'vanish', dur: 0.05 },
        // 蛋黃掉在他頭上
        { at: 2.05, actor: 'yolk', do: 'pop', dur: 0.08 },
        { at: 2.07, actor: 'yolk', do: 'moveTo', to: HEAD_L, dur: 0.3, ease: 'in' },
        { at: 2.37, actor: 'yolk', do: 'stretchTo', amount: 1.2, dur: 0.15 },
        { at: 2.37, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        ps(2.45, 'cry'),
        ms(2.55, 'prop:moon-bite-happy'),
        { at: 2.55, actor: 'moon', do: 'bounce', amount: 1.5, times: 3, dur: 0.9 },
        { at: 2.65, actor: 'cloud', do: 'shake', amount: 0.7, dur: 0.6 },
        // 轉回來，甩頭：蛋滑下去，掉走
        { at: 3.2, actor: 'peg', do: 'flip' },
        ps(3.2, 'angry'),
        { at: 3.2, actor: 'yolk', do: 'moveTo', to: HEAD_R, dur: 0.01 },
        { at: 3.3, actor: 'peg', do: 'shake', amount: 1.3, dur: 0.45 },
        { at: 3.3, actor: 'yolk', do: 'shake', amount: 1.3, dur: 0.45 },
        { at: 3.8, actor: 'yolk', do: 'moveTo', to: { x: HEAD_R.x + 20, y: 104 }, arc: 6, dur: 0.6, ease: 'in' },
        { at: 3.8, actor: 'yolk', do: 'rotateTo', amount: 160, dur: 0.6 },
        { at: 4.4, actor: 'yolk', do: 'vanish', dur: 0.05 },
        ms(4.15, 'prop:moon-bite-cry'),
        { at: 4.2, actor: 'moon', do: 'shake', amount: 0.6, dur: 0.4 },
        ps(4.5, 'point'),
        { at: 4.5, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 4.95, actor: 'cloud', do: 'tilt', amount: -5, dur: 0.3 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...TOSS_FROM, emoji: '✨', n: 6, dur: 0.5 },
        { at: 2.05, kind: 'burst', ...NEW, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: 2.37, kind: 'burst', ...HEAD_L, emoji: '💦', n: 5, scale: 0.7, dur: 0.45 },
        { at: 2.6, kind: 'burst', actor: 'moon', emoji: '😆', n: 3, dur: 0.7 },
        { at: 2.75, kind: 'burst', x: P.x, y: P.y + 2, emoji: '😆', n: 2, dur: 0.6 },
        { at: 3.35, kind: 'pop', actor: 'peg', emoji: '💢', dx: 10, dur: 0.6 },
        { at: 3.9, kind: 'burst', x: HEAD_R.x + 8, y: HEAD_R.y + 10, emoji: '💧', n: 3, scale: 0.6, dur: 0.4 },
      ],
      camera: [START_WIDE, { at: 2.37, dur: 0.3, do: 'punch', amount: 0.06, to: HEAD_L }],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.4, say: '是蛋！蛋黃在他的頭上！' },
        { at: 0.85, sfx: 'boing' },
        { at: 1.55, sfx: 'tap' },
        { at: 2.05, sfx: 'crack' },
        { at: 2.37, sfx: 'splash' },
        { at: 2.55, sfx: 'hic' },
        { at: 3.3, sfx: 'slide' },
        { at: 3.9, sfx: 'plop' },
      ],
    })
  })(),

  // 是球！球跳來跳去！——他用頭把球頂上天，球掛不住：砸他的頭、彈到月公公、彈到雲、彈到他屁股、再砸他的頭、彈出畫面；他暈暈的（回到 W2）
  'give:球': (() => {
    const BS = 12
    const HEAD = on(HOME, 0.36, 0.2)
    const B0 = butt(HOME)
    /** 球一路彈過的點：[到的時間, 點, 拋物線高] */
    const path: [number, Vec, number][] = [
      [1.05, NEW, 6],
      [1.6, { x: HEAD.x, y: HEAD.y - 3 }, 4],
      [2.05, { x: M.x - 14, y: M.y }, 10],
      [2.5, { x: P.x + 14, y: P.y - 6 }, 8],
      [2.9, { x: B0.x - 4, y: B0.y }, 10],
      [3.35, { x: HEAD.x, y: HEAD.y - 3 }, 10],
      [4.1, { x: 172, y: 96 }, 14],
    ]
    let prev = 0.6
    const flight: Move[] = path.flatMap(([at, to, arc]): Move[] => {
      const m: Move[] = [
        { at: prev, actor: 'ball', do: 'moveTo', to, arc, dur: +(at - prev).toFixed(2), ease: 'linear' },
        { at: prev, actor: 'ball', do: 'rotateTo', amount: 280, dur: +(at - prev).toFixed(2) },
      ]
      prev = at
      return m
    })
    return scene({
      duration: 5.4,
      bg: BG,
      actors: [
        moonBit(), ...stars(true), cloud('prop:cloud-puff'), peg('point'),
        { id: 'ball', emoji: '⚽', ...TOSS_FROM, size: BS, float: true, hidden: true, pivot: 'center' },
      ],
      moves: [
        { at: 0.1, actor: 'ball', do: 'pop', dur: 0.25 },
        { at: 0.1, actor: 'ball', do: 'moveTo', to: { x: HEAD.x + 4, y: HEAD.y - 8 }, dur: 0.4, ease: 'out' },
        ps(0.3, 'ready'),
        // 用頭一頂
        ps(0.6, 'happy'),
        { at: 0.6, actor: 'peg', do: 'hop', amount: 4, dur: 0.3 },
        ...flight,
        { at: 1.05, actor: 'ball', do: 'squash', amount: 0.2, dur: 0.15 },
        // 砸頭
        ps(1.6, 'surprised'),
        { at: 1.6, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        // 彈到月公公
        ms(2.05, 'prop:moon-bite-shock'),
        { at: 2.05, actor: 'moon', do: 'shake', amount: 1, dur: 0.3 },
        // 彈到雲
        { at: 2.5, actor: 'cloud', do: 'squash', amount: 0.25, dur: 0.3 },
        // 彈到屁股
        { at: 2.9, actor: 'peg', do: 'hop', amount: 5, dur: 0.3 },
        ps(2.9, 'scared'),
        // 又砸頭，暈了
        ps(3.35, 'dizzy'),
        { at: 3.35, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.3 },
        { at: 4.15, actor: 'ball', do: 'vanish', dur: 0.05 },
        ms(4.0, 'prop:moon-bite-cry'),
        { at: 4.05, actor: 'moon', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 4.2, actor: 'cloud', do: 'tilt', amount: -5, dur: 0.3 },
        ps(4.75, 'point'),
        { at: 4.75, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 5.1, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...TOSS_FROM, emoji: '✨', n: 5, dur: 0.5 },
        { at: 1.6, kind: 'burst', ...HEAD, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
        { at: 2.05, kind: 'burst', x: M.x - 14, y: M.y, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
        { at: 2.1, kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.5 },
        { at: 2.5, kind: 'pop', actor: 'cloud', emoji: '💢', dx: -20, dy: 8, dur: 0.6 },
        { at: 2.9, kind: 'burst', ...B0, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 3.35, kind: 'burst', ...HEAD, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: 3.5, kind: 'dizzy', actor: 'peg', dy: 6, dur: 1.2 },
      ],
      camera: [
        START_WIDE,
        { at: 1.6, dur: 0.25, do: 'shake', amount: 0.8 },
        { at: 3.35, dur: 0.3, do: 'shake', amount: 1 },
      ],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.6, sfx: 'boing' },
        { at: 0.8, say: '是球！球跳來跳去！' },
        { at: 1.6, sfx: 'bonk' },
        { at: 2.05, sfx: 'boing' },
        { at: 2.5, sfx: 'boing' },
        { at: 2.9, sfx: 'boing' },
        { at: 3.35, sfx: 'bonk' },
      ],
    })
  })(),

  // 好甜的月！他再吃一口！——新的月是月餅……他看著流口水，飛過去再咬一口，月餅也少了一口；飛回雲上，轉頭看月公公又流口水，
  // 一步一步靠過去，月公公冒汗、嚇得逃出畫面，他追出去；雲朋友嘆一口氣
  end: (() => {
    /** 咬月餅：朝左，嘴巴對到月餅的右邊 */
    const EDGE: Vec = { x: +(NEW.x + 0.42 * CAKE * 1.19).toFixed(1), y: +(NEW.y + 0.04 * CAKE).toFixed(1) }
    const BITE: Vec = { x: +(EDGE.x + (0.5 - 0.15) * S).toFixed(1), y: +(EDGE.y - (0.46 - 0.5) * S).toFixed(1) }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [moonBit('prop:moon-bite-happy'), ...stars(), cloud(), cake(), peg('show')],
      moves: [
        // 轉頭看新的月：好想吃
        { at: 0.3, actor: 'peg', do: 'flip' },
        ps(0.3, 'drool'),
        { at: 0.6, actor: 'cake', do: 'squash', amount: -0.05, dur: 0.3 },
        { at: 1.1, actor: 'peg', do: 'tilt', amount: -5, dur: 0.3 },
        ms(1.3, 'prop:moon-bite-shock'),
        { at: 1.3, actor: 'moon', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.4, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 },
        // 飛過去，啊嗚！
        ps(1.5, 'fly'),
        { at: 1.5, actor: 'peg', do: 'moveTo', to: BITE, dur: 0.45, ease: 'inOut' },
        ps(1.95, 'eat'),
        { at: 2.15, actor: 'cake', do: 'swap', emoji: 'prop:mooncake-bite' },
        { at: 2.15, actor: 'cake', do: 'shake', amount: 0.6, dur: 0.25 },
        ps(2.25, 'chew'),
        { at: 2.25, actor: 'peg', do: 'moveTo', to: { x: BITE.x + 5, y: BITE.y }, dur: 0.2, ease: 'out' },
        ...chew(2.45, 3).moves,
        cs(2.5, 'prop:cloud-puff'),
        { at: 2.5, actor: 'moon', do: 'shake', amount: 0.8, dur: 0.4 },
        ps(3.0, 'yum'),
        { at: 3.0, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        // 飛回雲上
        { at: 3.45, actor: 'peg', do: 'flip' },
        ps(3.45, 'fly'),
        { at: 3.5, actor: 'peg', do: 'moveTo', to: HOME, dur: 0.45, ease: 'inOut' },
        { at: 3.95, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.3 },
        // 轉頭看月公公……又流口水，一步一步靠過去
        ps(4.05, 'drool'),
        { at: 4.25, actor: 'moon', do: 'hop', amount: 3, dur: 0.3 },
        { at: 4.25, actor: 'moon', do: 'shake', amount: 1, dur: 0.5 },
        ps(4.55, 'sneak'),
        { at: 4.6, actor: 'peg', do: 'moveTo', to: { x: HOME.x + 5, y: HOME.y }, dur: 0.35 },
        { at: 4.75, actor: 'moon', do: 'tilt', amount: 6, dur: 0.4 },
        { at: 5.0, actor: 'peg', do: 'moveTo', to: { x: HOME.x + 10, y: HOME.y }, dur: 0.35 },
        { at: 5.05, actor: 'moon', do: 'shake', amount: 1.2, dur: 0.3 },
        // 月公公逃出畫面，他追出去
        { at: 5.4, actor: 'moon', do: 'moveTo', to: { x: 200, y: 6 }, dur: 0.6, ease: 'in', anticipate: 3 },
        { at: 6.05, actor: 'moon', do: 'vanish', dur: 0.05 },
        ps(5.55, 'dash'),
        { at: 5.6, actor: 'peg', do: 'moveTo', to: { x: 210, y: 18 }, dur: 0.6, ease: 'in', anticipate: 3 },
        // 雲朋友嘆一口氣
        { at: 6.25, actor: 'cloud', do: 'squash', amount: 0.15, dur: 0.45 },
        { at: 6.55, actor: 'cloud', do: 'tilt', amount: -8, dur: 0.4 },
        { at: 6.5, actor: 'cake', do: 'squash', amount: -0.05, dur: 0.3 },
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...NEW, emoji: '✨', n: 5, dur: 0.6 },
        { at: 0.8, kind: 'burst', x: NEW.x + 18, y: NEW.y + 10, emoji: '💧', n: 1, scale: 0.7, dur: 0.5 },
        { at: 1.35, kind: 'pop', actor: 'moon', emoji: '❗', dur: 0.5 },
        { at: 2.15, kind: 'burst', ...EDGE, emoji: '✨', n: 6, scale: 0.7, dur: 0.45 },
        { at: 2.55, kind: 'pop', actor: 'cloud', emoji: '💢', dx: -20, dy: 8, dur: 0.8 },
        { at: 3.05, kind: 'burst', actor: 'peg', emoji: '✨', n: 4, dur: 0.5 },
        { at: 4.25, kind: 'sweat', actor: 'moon', dur: 0.8 },
        { at: 4.3, kind: 'pop', actor: 'peg', emoji: '😋', dx: 10, dur: 0.7 },
        { at: 5.05, kind: 'sweat', actor: 'moon', dur: 0.5 },
        { at: 5.4, kind: 'pop', actor: 'moon', emoji: '💦', dx: -10, dur: 0.5 },
        { at: 5.6, kind: 'puff', x: HOME.x + 2, y: HOME.y + 10, dur: 0.45 },
        { at: 6.2, kind: 'burst', x: P.x - 14, y: P.y - 6, emoji: '💨', n: 3, scale: 0.9, dur: 0.6 },
        { at: 6.3, kind: 'pop', actor: 'cloud', emoji: '😮‍💨', dx: -18, dy: 6, dur: 0.7 },
        { at: 6.5, kind: 'burst', ...NEW, emoji: '✨', n: 4, scale: 0.7, dur: 0.45 },
      ],
      camera: [START_WIDE, { at: 2.15, dur: 0.35, do: 'punch', amount: 0.05, to: EDGE }],
      cues: [
        { at: 0.6, sfx: 'blip' },
        { at: 0.9, say: '好甜的月！他再吃一口！' },
        { at: 1.5, sfx: 'whoosh' },
        { at: 2.15, sfx: 'crack' },
        ...chew(2.45, 3).cues,
        { at: 3.0, sfx: 'gulp' },
        { at: 3.5, sfx: 'whoosh' },
        { at: 3.95, sfx: 'plop' },
        { at: 4.25, sfx: 'boing' },
        { at: 4.6, sfx: 'tap' },
        { at: 5.0, sfx: 'tap' },
        { at: 5.4, sfx: 'whoosh' },
        { at: 5.6, sfx: 'whoosh' },
        { at: 6.25, sfx: 'deflate' },
      ],
    })
  })(),
}

export default scenes
