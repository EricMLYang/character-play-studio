import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 大腳怪在這裡：大腳怪（hero:bigfoot）的第三本。第一本「大腳怪的大腳」一直踩到東西、第二本「晚上想喝水」半夜腳步太大聲；
// 這本是白天在花園玩「你看不到我」——他太大了，藏在什麼後面都藏不住。笑點是「他以為藏好了，其實大家都看得到」，每一種藏不住的樣子都不一樣。
// 大家不看了：楊捷睿、小豬、兔子女孩蹲下來遮住眼睛數數（叩、叩、叩）；大腳怪踮著腳到處看，蹲在一朵小花後面——小花只到他的腳趾（W1）。
// 他在門後面：一扇門啵一聲冒出來，他打開門走進去、把門拉上——砰！門撞到他的大腳又彈開；抬起一隻腳再拉——砰！撞到另一隻；
//   他蹲下來，門終於關上了，一雙大腳底整個露在門外面；大家回頭一看，笑翻了。他紅著臉出來，門不見了（回到 W1）。
// 他在竹子後面：地上冒出一顆竹筍、咻地長成一根竹子，他躲到後面——竹子只遮得住他的鼻子；他憋氣、變瘦變高，還是比竹子胖，
//   憋不住「噗哈」，變得比原來還圓，把竹子彈得晃來晃去，葉子掉滿地；竹子縮回土裡（回到 W1）。
// 他在書後面：天上掉下一本小繪本，他接住、遮在臉上（還拿反了：鴨子頭下腳上），以為大家看不到他；大家走過來，
//   小豬拿放大鏡從書的上面探頭，他把書放下來——四隻眼睛對看！他嚇得把書丟上天，書倒蓋在他頭上像一頂小屋頂（回到 W1）。
// 大腳怪不見了？他在後面：他想到一個好地方，踮腳走到大家後面蹲好；大家數完、往前看、東找西找，就是不往後看（W2）。
// 用鼻（對的）：小豬的鼻子動一動，大腳的味道從後面飄過來；他轉身一路聞、聞到大腳底——好癢！大腳怪笑到躺下去、大腳朝天亂踢，被找到了。
// 用耳：大家把手放在耳朵旁邊往前聽；他在後面憋氣憋到臉紅，憋不住「噗——」一口氣把大家吹得往前飄、葉子亂飛，大家抬頭看天：是風啊（回到 W2）。
// 用腦：大家用力想，頭上冒出一顆大腦，想到通紅冒煙，大家熱得一直搧風；他在後面抬起大腳幫大家搧涼，大家好舒服，還是沒回頭（回到 W2）。
// 大腳怪不看了：換他遮住眼睛數一、二、三，大家偷偷笑、踮腳蹲到他的大腳後面。
// 回馬槍：他張開眼睛，看左邊、看右邊、看天上、回頭看，往前走幾步——大家跟著他的大腳一起走，他就是沒看腳下。
//
// 站位（接戲靠這幾個數字）：大腳怪 size 36（S）。三個朋友 size 18（FS），楊捷睿 YX、小豬 PX、兔子女孩 NX，一朵小花在 FLX。
// W1（等「他在＿後面」）：朋友蹲著遮眼（peek）數數，大腳怪 ponder 站在 BX。W2（等「大家快用＿」）：朋友站著往左看
//   （楊捷睿 ponder、小豬 think、兔子 ponder），大腳怪 hide 蹲在他們後面 BX2。
// 每一段的鏡頭都自己寫（W1 是 NEAR、W2 是 BACK），不讓自動取景追著飛起來的書、竹子跑。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 白天的花園：藍天、小丘、綠草地 */
const BG = { top: '#7CC6EE', bottom: '#E4F5FF', floor: '#93CC66', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
/** 要畫出來 eff 那麼大的 float 小東西，劇本要寫多大（引擎會把 34 以下的放大） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}

// —— 大腳怪
const S = 36
const G = gy(S)
const BX = 104
const BX2 = 95
const B = (pose: string) => `hero:bigfoot/${pose}`
const bs = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'bf', do: 'swap', emoji: B(pose), ...more })
const bf = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'bf', emoji: B(pose), x: BX, y: G, size: S, ...more })
/** 大腳怪圖上 (u, v) 那一點在舞台上的位置（他站在 x、y；flip 時左右反過來） */
const on = (x: number, y: number, u: number, v: number, flip = false): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(y + (v - 0.5) * S) })
/** 踮腳走：一步一小跳（自己寫步伐，引擎就不另外踩） */
const tiptoe = (t0: number, x0: number, x1: number, steps: number, gap = 0.3): Move[] => Array.from({ length: steps }, (_, i): Move[] => [
  { at: r2(t0 + i * gap), actor: 'bf', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / steps), y: G }, dur: r2(gap - 0.02) },
  { at: r2(t0 + i * gap), actor: 'bf', do: 'hop', amount: 2, dur: r2(gap - 0.02) },
]).flat()

// —— 三個朋友（找他的人）
const FS = 18
const FY = gy(FS)
const YX = 46
const PX = 59
const NX = 72
type Who = 'yang' | 'pig' | 'bun'
const HERO: Record<Who, string> = { yang: 'yang', pig: 'pig', bun: 'bunny' }
const HOME: Record<Who, number> = { yang: YX, pig: PX, bun: NX }
const fr = (who: Who, pose: string, more: Partial<Actor> = {}): Actor => ({ id: who, emoji: `hero:${HERO[who]}/${pose}`, x: HOME[who], y: FY, size: FS, ...more })
const fs = (at: number, who: Who, pose: string): Move => ({ at, actor: who, do: 'swap', emoji: `hero:${HERO[who]}/${pose}` })
const fto = (at: number, who: Who, x: number, dur: number, ease: Move['ease'] = 'inOut'): Move => ({ at, actor: who, do: 'moveTo', to: { x, y: FY }, dur, ease })
const ALL: Who[] = ['yang', 'pig', 'bun']
/** W1：三個人蹲著遮眼睛數數 */
const counting = (): Actor[] => ALL.map((w) => fr(w, 'peek'))
/** W2：站著往左看、東找西找 */
const W2_POSE: Record<Who, string> = { yang: 'ponder', pig: 'think', bun: 'ponder' }
const searching = (): Actor[] => ALL.map((w) => fr(w, W2_POSE[w]))
/** 數數：每個人輪流點一下頭（叩），t0～t1 一直在數 */
const count = (t0: number, t1: number, gap = 0.55): { moves: Move[]; cues: Cue[] } => {
  const moves: Move[] = []
  const cues: Cue[] = []
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + gap), i++) {
    const who = ALL[i % 3]
    moves.push({ at, actor: who, do: 'hop', amount: 1.4, dur: 0.2 })
    cues.push({ at, sfx: 'tap' })
  }
  return { moves, cues }
}
/** 數完：站起來、轉身看右邊（大腳怪那邊） */
const standLook = (t: number, poses: Record<Who, string>): Move[] => ALL.flatMap((w, i): Move[] => [
  fs(r2(t + 0.08 * i), w, poses[w]),
  { at: r2(t + 0.08 * i), actor: w, do: 'flip' },
  { at: r2(t + 0.08 * i), actor: w, do: 'hop', amount: 3, dur: 0.28 },
])
/** 再來一次：蹲回去遮眼睛（轉回來） */
const crouchBack = (t: number): Move[] => ALL.flatMap((w, i): Move[] => [
  fs(r2(t + 0.1 * i), w, 'peek'),
  { at: r2(t + 0.1 * i), actor: w, do: 'flip' },
  { at: r2(t + 0.1 * i), actor: w, do: 'squash', amount: 0.15, dur: 0.25 },
])

/** 找到了（「用鼻」的結尾、turn 的開頭）：三個人轉過來朝右，小豬的鼻子貼著他的大腳底 */
const F_YANG = 48
const F_BUN = 62
const F_PIG = 76
/** 蹲在他的大腳後面（turn 的結尾、end 的開頭）：小豬在左腳後、楊捷睿在右腳後、兔子在楊捷睿後面（耳朵冒出來） */
const T_YANG = 111
const T_PIG = 78
const T_BUN = 120
const T_AT: Record<Who, number> = { yang: T_YANG, pig: T_PIG, bun: T_BUN }

// —— 一朵小花（第一頁他蹲在它後面；之後一直開在那裡）
const FLX = 86
const flower = (): Actor => ({ id: 'flower', emoji: '🌼', x: FLX, y: gy(8), size: 8 })

// —— 門（prop:door-frame／door-frame-open 同一個比例）：打開的那張門框偏右 0.074 × 大小，swap 時一起往左挪才對齊
const OX = 124
const DS = 48
const DY = gy(DS)
const OPEN_X = r1(OX - 0.074 * DS)
const door = (): Actor => ({ id: 'door', emoji: 'prop:door-frame', x: OX, y: DY, size: DS, hidden: true })
const doorShut = (at: number): Move[] => [
  { at, actor: 'door', do: 'swap', emoji: 'prop:door-frame' },
  { at, actor: 'door', do: 'moveTo', to: { x: OX, y: DY }, dur: 0.01 },
]
const doorOpen = (at: number): Move[] => [
  { at, actor: 'door', do: 'swap', emoji: 'prop:door-frame-open' },
  { at, actor: 'door', do: 'moveTo', to: { x: OPEN_X, y: DY }, dur: 0.01 },
]
/** 門外的大腳：同一張大腳怪的圖只畫下面一截，疊在門的前面（他在門裡面、腳伸出來）；跟 bf 同一個位置、同一個姿勢 */
const FEET_CUT: Record<string, number> = { idle: 0.73, reach: 0.73, ouch: 0.73, sole: 0.73, hide: 0.5, blush: 0.73 }
const feet = (): Actor => ({ id: 'ft', emoji: B('idle'), x: OX, y: G, size: S, hidden: true, half: 'bottom', cut: FEET_CUT.idle })
/** 他跟門外的大腳一起動（換姿勢時大腳那層換成同一個姿勢的下面一截） */
const both = (m: Move): Move[] => [m, { ...m, actor: 'ft', ...(m.do === 'swap' ? { half: 'bottom' as const, cut: FEET_CUT[m.emoji!.split('/')[1]] } : {}) }]

// —— 竹子：竹竿在圖的 u 0.51（很細，只有 0.07 × 大小）
const BMX = 120
const BMS = 56
const BM0 = 0.12

// —— 小繪本（prop:picture-book，內容在圖的 v 0.18～0.96，中心比圖的中心低 0.07 × 大小）
const BKE = 12
const BKS = sizeFor(BKE)
/** 拿在臉前面（blush 的眼睛在圖的 u 0.55、v 0.27） */
const BOOK_FACE: Vec = { x: on(BX, G, 0.55, 0.3).x, y: r1(on(BX, G, 0.55, 0.3).y - 0.07 * BKE) }
/** 倒過來蓋在頭頂上像一頂小屋頂（blush 的頭頂在 v 0.05；轉 180 度以後內容在圖的 v 0.04～0.82） */
const BOOK_ROOF: Vec = { x: BX, y: r1(on(BX, G, 0.5, 0.14).y - (0.816 - 0.5) * BKE) }

// —— 大腦（想太多那一顆）：飄在三個人的頭上面
const BRE = 18
const BRAIN: Vec = { x: 60, y: 41 }

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** W1：三個朋友在左、大腳怪在右，右邊留給冒出來的門、竹子 */
const NEAR: Frame = { z: 1.6, c: { x: 87, y: 52 } }
/** W2：朋友在左邊往左看，大腳怪蹲在他們後面 */
const BACK: Frame = { z: 1.7, c: { x: 74, y: 53 } }
/** 門、竹子在最右邊時，大家回頭看的那一刻：朋友和門都要在畫面裡 */
const WIDE: Frame = { z: 1.5, c: { x: 90, y: 50 } }
/** 找到了：大家圍著他 */
const FOUND: Frame = { z: 1.8, c: { x: 78, y: 54 } }
/** 大家蹲在他的大腳後面（turn、end） */
const FEET: Frame = { z: 1.9, c: { x: 96, y: 55 } }
const START = frame(-0.3, 0, NEAR)
const START2 = frame(-0.3, 0, BACK)

/** 大腳怪等著的時候的小動作（看左邊、看右邊），t0 之後每 gap 一下 */
const fidget = (t0: number, t1: number, id = 'bf', gap = 0.6): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.25; at = r2(at + gap), i++) out.push({ at, actor: id, do: 'tilt', amount: i % 2 ? -4 : 4, dur: 0.3 })
  return out
}

const scenes: Scenes = {
  // 大家不看了，大腳怪快走！——三個朋友蹲下來遮住眼睛數數；大腳怪興奮地跳一下，左看右看，踮腳跑去蹲在一朵小花後面——
  // 小花只到他的腳趾頭；他偷看一下、嚇一跳，又踮腳跑回來，托著下巴想：要在什麼後面？（W1）
  play: (() => {
    const c = count(1.1, 6.4)
    const HX = FLX + 4
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [...ALL.map((w) => fr(w, 'idle', { flip: true })), bf('laugh'), flower()],
      moves: [
        // 大家看他一眼，蹲下來遮住眼睛
        { at: 0.15, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 },
        ...ALL.flatMap((w, i): Move[] => [
          { at: r2(0.15 + 0.1 * i), actor: w, do: 'hop', amount: 2.5, dur: 0.25 },
          fs(r2(0.5 + 0.12 * i), w, 'peek'),
          { at: r2(0.5 + 0.12 * i), actor: w, do: 'flip' },
          { at: r2(0.5 + 0.12 * i), actor: w, do: 'squash', amount: 0.2, dur: 0.25 },
        ]),
        ...c.moves,
        // 快走！左看右看
        bs(1.0, 'surprised'),
        { at: 1.0, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.35, actor: 'bf', do: 'flip' },
        { at: 1.65, actor: 'bf', do: 'flip' },
        // 踮腳跑到小花那裡，蹲下來遮住眼睛
        bs(1.9, 'tiptoe'),
        ...tiptoe(1.95, BX, HX, 3, 0.25),
        bs(2.75, 'hide'),
        { at: 2.75, actor: 'bf', do: 'squash', amount: 0.18, dur: 0.25 },
        { at: 2.8, actor: 'flower', do: 'tilt', amount: 12, dur: 0.4 },
        // 他以為藏好了：得意地晃一晃，小花被他的呼吸吹得一直晃
        { at: 2.95, actor: 'bf', do: 'squash', amount: -0.05, dur: 0.3 },
        { at: 3.1, actor: 'flower', do: 'tilt', amount: -14, dur: 0.3 },
        { at: 3.2, actor: 'bf', do: 'shake', amount: 0.4, dur: 0.35 },
        { at: 3.35, actor: 'flower', do: 'tilt', amount: 12, dur: 0.25 },
        // 偷看一下：小花好小！
        bs(3.6, 'surprised'),
        { at: 3.6, actor: 'bf', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 3.65, actor: 'flower', do: 'hop', amount: 2, dur: 0.25 },
        // 踮腳跑回來，托著下巴想
        { at: 4.15, actor: 'bf', do: 'flip' },
        bs(4.15, 'tiptoe'),
        ...tiptoe(4.2, HX, BX, 3, 0.25),
        { at: 4.95, actor: 'bf', do: 'flip' },
        bs(4.95, 'ponder'),
        ...fidget(5.35, 6.4),
      ],
      fx: [
        { at: 0.2, kind: 'pop', actor: 'bf', emoji: '😆', dx: -14, dur: 0.7 },
        { at: 1.05, kind: 'pop', actor: 'bf', emoji: '❗', dx: -14, dur: 0.5 },
        { at: 2.85, kind: 'pop', actor: 'bf', emoji: '😊', dx: -14, dur: 0.7 },
        { at: 3.0, kind: 'blow', actor: 'bf', dx: -2, dy: 2, to: { x: FLX, y: 70 }, n: 3, scale: 0.6, dur: 0.5 },
        { at: 3.65, kind: 'pop', actor: 'bf', emoji: '‼️', dx: -14, dur: 0.6 },
        { at: 3.7, kind: 'burst', x: FLX, y: 70, emoji: '✨', n: 4, scale: 0.5, dur: 0.5 },
        { at: 3.85, kind: 'sweat', actor: 'bf', dur: 0.7 },
        { at: 5.0, kind: 'pop', actor: 'bf', emoji: '❓', dx: -14, dur: 1.2 },
        { at: 5.4, kind: 'sweat', actor: 'bf', dur: 0.8 },
      ],
      camera: [START, { at: 3.6, dur: 0.3, do: 'punch', amount: 0.06, to: { x: FLX, y: 66 } }],
      cues: [
        { at: 0.15, sfx: 'boing' },
        { at: 0.6, say: '大家不看了，大腳怪快走！' },
        ...c.cues,
        { at: 2.75, sfx: 'plop' },
        { at: 3.6, sfx: 'boing' },
      ],
    })
  })(),

  // 是門！大腳在門外！——一扇門啵一聲冒出來，他開心地打開門走進去、把門拉上——砰！門撞到他的大腳彈開，他抱著腳跳；
  // 抬起一隻腳再拉——砰！撞到另一隻；他蹲下來遮住眼睛，門終於關上了：一雙大腳底整個露在門外面，腳趾還在動。
  // 大家數完回頭一看，指著門笑翻；他紅著臉開門出來，門啵一聲不見，他踮腳走回來、托著下巴想（回到 W1）
  'hide:門': (() => {
    const c1 = count(0.3, 4.3)
    const c2 = count(6.25, 7.0)
    const SOLES = on(OX, G, 0.5, 0.8)
    const DOORF: Frame = { z: 1.9, c: { x: 115, y: 54 } }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [...counting(), bf('ponder'), flower(), door(), feet()],
      moves: [
        ...c1.moves,
        // 啵！一扇門
        { at: 0.15, actor: 'door', do: 'pop', dur: 0.3 },
        { at: 0.5, actor: 'door', do: 'squash', amount: 0.1, dur: 0.25 },
        bs(0.2, 'surprised'),
        { at: 0.2, actor: 'bf', do: 'hop', amount: 3, dur: 0.28 },
        bs(0.6, 'laugh'),
        { at: 0.6, actor: 'bf', do: 'hop', amount: 3.5, dur: 0.3 },
        // 打開門、走進去
        { at: 0.95, actor: 'bf', do: 'flip' },
        bs(0.95, 'reach'),
        { at: 0.95, actor: 'bf', do: 'moveTo', to: { x: 113, y: G }, dur: 0.3 },
        ...doorOpen(1.3),
        { at: 1.3, actor: 'door', do: 'shake', amount: 0.4, dur: 0.25 },
        bs(1.45, 'tiptoe'),
        { at: 1.45, actor: 'bf', do: 'moveTo', to: { x: OX, y: G }, dur: 0.4 },
        { at: 1.45, actor: 'bf', do: 'hop', amount: 2, dur: 0.4 },
        // 轉過來站好：從這裡開始，門外那雙大腳（ft）跟他一起動
        { at: 1.9, actor: 'bf', do: 'flip' },
        bs(1.9, 'idle'),
        { at: 1.95, actor: 'ft', do: 'pop', dur: 0.01 },
        // 拉門——砰！撞到大腳，門彈開，抱著腳跳
        ...both(bs(2.1, 'reach')),
        ...both({ at: 2.1, actor: 'bf', do: 'squash', amount: -0.06, dur: 0.15 }),
        ...doorShut(2.25),
        { at: 2.25, actor: 'door', do: 'shake', amount: 0.6, dur: 0.2 },
        ...doorOpen(2.38),
        ...both(bs(2.3, 'ouch')),
        ...both({ at: 2.3, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 }),
        ...both({ at: 2.62, actor: 'bf', do: 'hop', amount: 2.5, dur: 0.25 }),
        // 抬起一隻腳再拉——砰！撞到另一隻
        ...both(bs(2.9, 'sole')),
        ...both({ at: 2.95, actor: 'bf', do: 'squash', amount: -0.05, dur: 0.2 }),
        ...doorShut(3.2),
        { at: 3.2, actor: 'door', do: 'shake', amount: 0.7, dur: 0.2 },
        ...doorOpen(3.33),
        ...both(bs(3.25, 'ouch')),
        ...both({ at: 3.25, actor: 'bf', do: 'hop', amount: 4, dur: 0.32 }),
        ...both({ at: 3.6, actor: 'bf', do: 'hop', amount: 2.5, dur: 0.25 }),
        // 蹲下來遮住眼睛——門關上了！一雙大腳底露在外面
        ...both(bs(3.9, 'hide')),
        ...both({ at: 3.9, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 }),
        ...doorShut(4.1),
        { at: 4.1, actor: 'door', do: 'squash', amount: 0.08, dur: 0.2 },
        ...both({ at: 4.3, actor: 'bf', do: 'squash', amount: 0.06, dur: 0.3 }),
        // 腳趾動一動（他以為藏好了）
        ...[4.7, 5.0, 5.3].map((at, i): Move => ({ at, actor: 'ft', do: 'tilt', amount: i % 2 ? -4 : 4, dur: 0.25 })),
        // 大家數完回頭一看：門外有大腳！
        ...standLook(4.4, { yang: 'point', pig: 'giggle', bun: 'laugh' }),
        { at: 4.95, actor: 'yang', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 5.0, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 5.1, actor: 'bun', do: 'hop', amount: 3, dur: 0.28 },
        // 他紅著臉開門出來，門不見了
        ...doorOpen(5.55),
        ...both(bs(5.55, 'blush')),
        ...both({ at: 5.55, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 }),
        { at: 5.9, actor: 'door', do: 'vanish', dur: 0.2 },
        { at: 5.9, actor: 'ft', do: 'vanish', dur: 0.05 },
        bs(5.95, 'tiptoe'),
        ...tiptoe(6.0, OX, BX, 2, 0.28),
        ...crouchBack(5.95),
        bs(6.6, 'ponder'),
        { at: 6.65, actor: 'bf', do: 'tilt', amount: 4, dur: 0.3 },
        ...c2.moves,
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: OX, y: 50, emoji: '✨', n: 8, dur: 0.6 },
        { at: 0.2, kind: 'pop', actor: 'bf', emoji: '❗', dx: -14, dur: 0.5 },
        { at: 2.25, kind: 'burst', ...on(OX, G, 0.35, 0.92), emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 3.2, kind: 'burst', ...on(OX, G, 0.62, 0.92), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
        { at: 3.3, kind: 'burst', ...on(OX, G, 0.6, 0.85), emoji: '💫', n: 4, scale: 0.6, dur: 0.5 },
        { at: 4.1, kind: 'burst', x: OX, y: 40, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: 4.75, kind: 'burst', ...SOLES, emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        { at: 4.6, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.5 },
        { at: 4.8, kind: 'pop', actor: 'bun', emoji: '😆', dur: 1.0 },
        { at: 5.6, kind: 'sweat', actor: 'bf', dx: -2, dur: 0.7 },
        { at: 5.9, kind: 'burst', x: OX, y: 50, emoji: '✨', n: 6, scale: 0.7, dur: 0.5 },
      ],
      camera: [START, frame(0.9, 0.5, DOORF), { at: 2.25, dur: 0.2, do: 'shake', amount: 0.8 }, { at: 3.2, dur: 0.2, do: 'shake', amount: 1 },
        frame(4.2, 0.6, WIDE), { at: 4.2, dur: 0.35, do: 'punch', amount: 0.05, to: SOLES }, frame(6.0, 0.6, NEAR)],
      cues: [
        ...c1.cues,
        { at: 0.15, sfx: 'poof' },
        { at: 1.3, sfx: 'slide' },
        { at: 2.25, sfx: 'bonk' },
        { at: 3.2, sfx: 'bonk' },
        { at: 4.1, sfx: 'plop' },
        { at: 4.2, say: '是門！大腳在門外！' },
        { at: 4.95, sfx: 'cheer' },
        { at: 5.9, sfx: 'poof' },
        ...c2.cues,
      ],
    })
  })(),

  // 是竹子！竹子太瘦了！——地上冒出一顆竹筍、咻地長成一根竹子；他踮腳躲到後面、閉著眼睛好得意——竹子只遮得住他的鼻子。
  // 他發現自己露在兩邊，憋一口氣、整隻變瘦變高，臉都紅了，還是比竹子胖；憋不住「噗哈」——變得比原來還圓，竹子被彈得晃來晃去、葉子亂飛。
  // 大家回頭一看笑翻；他紅著臉縮回原來的大小，竹子縮回土裡，他踮腳走回來（回到 W1）
  'hide:竹': (() => {
    const c1 = count(0.3, 4.0)
    const c2 = count(5.75, 6.2)
    const RED = 'sepia(0.2) saturate(1.45) hue-rotate(-10deg)'
    const RED2 = 'sepia(0.32) saturate(1.75) hue-rotate(-14deg)'
    const k1 = 0.78
    const k2 = 0.85
    const FAT = 1.25
    const BAMF: Frame = { z: 1.7, c: { x: 112, y: 50 } }
    return scene({
      duration: 6.2,
      bg: BG,
      actors: [...counting(), bf('ponder'), flower(),
        { id: 'shoot', emoji: 'prop:bamboo-shoot', x: BMX, y: gy(10), size: 10, hidden: true },
        { id: 'bam', emoji: 'prop:bamboo', x: BMX, y: gy(BMS), size: BMS, hidden: true }],
      moves: [
        ...c1.moves,
        // 冒出竹筍，咻地長成竹子
        { at: 0.1, actor: 'shoot', do: 'pop', dur: 0.25 },
        { at: 0.35, actor: 'shoot', do: 'shake', amount: 0.6, dur: 0.25 },
        { at: 0.6, actor: 'shoot', do: 'vanish', dur: 0.08 },
        // pop 會把大小重設成 1：先 pop、同一刻縮小，再長大
        { at: 0.6, actor: 'bam', do: 'pop', dur: 0.01 },
        { at: 0.6, actor: 'bam', do: 'scaleTo', amount: BM0, dur: 0.01 },
        { at: 0.62, actor: 'bam', do: 'scaleTo', amount: r2(1 / BM0), dur: 0.45, ease: 'back' },
        bs(0.15, 'surprised'),
        { at: 0.15, actor: 'bf', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 0.7, actor: 'bf', do: 'hop', amount: 3, dur: 0.28 },
        bs(1.05, 'laugh'),
        // 踮腳躲到竹子後面，閉著眼睛好得意
        { at: 1.25, actor: 'bf', do: 'flip' },
        bs(1.25, 'tiptoe'),
        ...tiptoe(1.3, BX, BMX, 2, 0.25),
        { at: 1.82, actor: 'bf', do: 'flip' },
        bs(1.82, 'smug'),
        { at: 2.1, actor: 'bf', do: 'tilt', amount: 4, dur: 0.3 },
        // 發現兩邊都露出來：憋氣變瘦
        bs(2.45, 'surprised'),
        { at: 2.45, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        bs(2.8, 'angry'),
        { at: 2.8, actor: 'bf', do: 'stretchTo', amount: k1, dur: 0.4, ease: 'out' },
        { at: 2.8, actor: 'bf', do: 'tint', filter: RED },
        { at: 3.25, actor: 'bf', do: 'stretchTo', amount: k2, dur: 0.35, ease: 'out' },
        { at: 3.25, actor: 'bf', do: 'tint', filter: RED2 },
        { at: 3.3, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.4 },
        { at: 3.7, actor: 'bf', do: 'shake', amount: 0.9, dur: 0.3 },
        // 噗哈——！變得比原來還圓，竹子被彈得晃來晃去
        bs(4.0, 'surprised'),
        { at: 4.0, actor: 'bf', do: 'stretchTo', amount: r2(FAT / (k1 * k2)), dur: 0.45, ease: 'elastic' },
        { at: 4.0, actor: 'bf', do: 'tint', filter: '' },
        { at: 4.02, actor: 'bam', do: 'tilt', amount: 24, dur: 0.7 },
        { at: 4.72, actor: 'bam', do: 'tilt', amount: -10, dur: 0.4 },
        // 大家回頭看：笑翻
        ...standLook(4.05, { yang: 'laugh', pig: 'point', bun: 'giggle' }),
        { at: 4.55, actor: 'yang', do: 'hop', amount: 3, dur: 0.28 },
        { at: 4.65, actor: 'bun', do: 'shake', amount: 0.5, dur: 0.4 },
        // 紅著臉縮回來，竹子縮回土裡，踮腳走回去
        bs(4.6, 'blush'),
        { at: 4.6, actor: 'bf', do: 'stretchTo', amount: r2(1 / FAT), dur: 0.3 },
        { at: 5.0, actor: 'bam', do: 'scaleTo', amount: 0.1, dur: 0.35, ease: 'in' },
        { at: 5.32, actor: 'bam', do: 'vanish', dur: 0.05 },
        bs(5.05, 'tiptoe'),
        ...tiptoe(5.1, BMX, BX, 2, 0.26),
        ...crouchBack(5.15),
        bs(5.65, 'ponder'),
        { at: 5.7, actor: 'bf', do: 'tilt', amount: -4, dur: 0.3 },
        ...c2.moves,
      ],
      fx: [
        { at: 0.1, kind: 'puff', x: BMX, y: 76, dur: 0.4 },
        { at: 0.6, kind: 'burst', x: BMX, y: 40, emoji: '🍃', n: 6, dur: 0.6 },
        { at: 0.2, kind: 'pop', actor: 'bf', emoji: '❗', dx: -14, dur: 0.5 },
        { at: 2.5, kind: 'pop', actor: 'bf', emoji: '❓', dx: -14, dur: 0.5 },
        { at: 3.3, kind: 'sweat', actor: 'bf', dur: 0.7 },
        { at: 4.0, kind: 'burst', actor: 'bf', emoji: '💨', n: 6, dy: 4, dur: 0.6 },
        { at: 4.05, kind: 'rain', x: BMX, y: 24, emoji: '🍃', n: 7, dur: 1.0 },
        { at: 4.6, kind: 'sweat', actor: 'bf', dx: -2, dur: 0.7 },
        { at: 4.3, kind: 'pop', actor: 'yang', emoji: '😆', dur: 0.9 },
        { at: 5.0, kind: 'puff', x: BMX, y: 76, dur: 0.4 },
      ],
      camera: [START, frame(1.2, 0.6, BAMF), { at: 4.0, dur: 0.3, do: 'shake', amount: 1 }, { at: 4.0, dur: 0.35, do: 'punch', amount: 0.05, to: on(BMX, G, 0.5, 0.5) },
        frame(4.3, 0.6, WIDE), frame(5.3, 0.5, NEAR)],
      cues: [
        ...c1.cues,
        { at: 0.1, sfx: 'plop' },
        { at: 0.6, sfx: 'whoosh' },
        { at: 1.85, say: '是竹子！竹子太瘦了！' },
        { at: 2.8, sfx: 'gulp' },
        { at: 3.7, sfx: 'rumble' },
        { at: 4.0, sfx: 'deflate' },
        { at: 4.05, sfx: 'boing' },
        { at: 4.5, sfx: 'cheer' },
        { at: 5.0, sfx: 'slide' },
        ...c2.cues,
      ],
    })
  })(),

  // 是書！書好小，他好大！——天上轉著掉下一本小繪本，他伸手接住、遮在臉上（還拿反了，鴨子頭下腳上），好得意；
  // 書只遮得住眼睛，整隻大腳怪都露在外面。大家數完一看、偷偷走過來，小豬拿放大鏡從書的上面探頭——他把書放下來：四隻眼睛對看！
  // 他嚇一跳，書飛上天、倒蓋在他頭上像一頂小屋頂；大家笑翻。書不見了，大家走回去蹲好（回到 W1）
  'hide:書': (() => {
    const c1 = count(0.3, 2.3)
    const c2 = count(6.35, 7.0)
    const FACE: Frame = { z: 2.4, c: { x: BX, y: 54 } }
    const PIGX = 86
    /** 他左腳的腳趾上（idle 類站姿的腳背在圖的 v 0.8 左右） */
    const PIG_UP: Vec = { x: 94, y: r1(FY - 7) }
    const sync = (at: number, amount: number, dur: number): Move[] => [
      { at, actor: 'bf', do: 'hop', amount, dur },
      { at, actor: 'book', do: 'hop', amount, dur },
    ]
    return scene({
      duration: 7.0,
      bg: BG,
      // 小豬要站到他的腳趾上：這一段大腳怪畫在三個朋友後面
      actors: [bf('ponder'), ...counting(), flower(),
        { id: 'book', emoji: 'prop:picture-book', x: BOOK_FACE.x, y: 18, size: BKS, float: true, pivot: 'center', hidden: true }],
      moves: [
        ...c1.moves,
        // 天上掉下一本書，轉呀轉
        { at: 0.1, actor: 'book', do: 'pop', dur: 0.15 },
        { at: 0.12, actor: 'book', do: 'moveTo', to: BOOK_FACE, dur: 0.5, ease: 'in' },
        { at: 0.12, actor: 'book', do: 'rotateTo', amount: 540, dur: 0.5 },
        bs(0.12, 'surprised'),
        { at: 0.12, actor: 'bf', do: 'hop', amount: 2, dur: 0.22 },
        bs(0.4, 'reach'),
        // 接住、遮在臉上（拿反了）
        bs(0.62, 'blush'),
        { at: 0.62, actor: 'bf', do: 'squash', amount: 0.1, dur: 0.2 },
        ...sync(1.0, 1.6, 0.25),
        ...sync(1.6, 1.3, 0.22),
        { at: 2.1, actor: 'book', do: 'tilt', amount: 6, dur: 0.3 },
        // 大家數完一看，偷偷走過來
        ...standLook(2.35, { yang: 'surprised', pig: 'surprised', bun: 'surprised' }),
        fs(2.85, 'yang', 'giggle'),
        fs(2.85, 'bun', 'giggle'),
        { at: 3.0, actor: 'bun', do: 'shake', amount: 0.5, dur: 0.4 },
        fs(2.8, 'pig', 'sneak'),
        fto(2.8, 'pig', PIGX, 0.75),
        fto(2.9, 'yang', 54, 0.5),
        ...sync(2.6, 1.2, 0.22),
        // 小豬拿放大鏡從書的上面探頭
        // 小豬跳上他的大腳趾，拿放大鏡從書的上面探頭
        { at: 3.55, actor: 'pig', do: 'moveTo', to: { x: PIG_UP.x, y: PIG_UP.y }, dur: 0.35, arc: 5 },
        fs(3.65, 'pig', 'think'),
        { at: 3.95, actor: 'pig', do: 'tilt', amount: -6, dur: 0.3 },
        // 他把書放下來：四隻眼睛對看！
        { at: 4.15, actor: 'book', do: 'moveTo', to: { x: BOOK_FACE.x, y: r1(BOOK_FACE.y + 8) }, dur: 0.15 },
        bs(4.25, 'surprised'),
        { at: 4.25, actor: 'bf', do: 'hop', amount: 4, dur: 0.3 },
        fs(4.3, 'pig', 'surprised'),
        { at: 4.3, actor: 'pig', do: 'moveTo', to: { x: PIGX - 5, y: FY }, dur: 0.25, arc: 4, ease: 'out' },
        // 書飛上天，倒蓋在頭上
        { at: 4.3, actor: 'book', do: 'moveTo', to: { x: BX + 4, y: 26 }, dur: 0.3, ease: 'out' },
        { at: 4.3, actor: 'book', do: 'rotateTo', amount: 360, dur: 0.55 },
        { at: 4.6, actor: 'book', do: 'moveTo', to: BOOK_ROOF, dur: 0.25, ease: 'in' },
        bs(4.85, 'blush'),
        { at: 4.85, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: 4.85, actor: 'book', do: 'squash', amount: 0.15, dur: 0.25 },
        // 大家笑翻
        fs(4.7, 'yang', 'laugh'),
        fs(4.75, 'pig', 'laugh'),
        fs(4.8, 'bun', 'laugh'),
        { at: 4.95, actor: 'yang', do: 'hop', amount: 3, dur: 0.28 },
        { at: 5.05, actor: 'bun', do: 'hop', amount: 3, dur: 0.28 },
        ...sync(5.15, 1, 0.2),
        // 書不見了，大家走回去蹲好
        { at: 5.55, actor: 'book', do: 'vanish', dur: 0.15 },
        { at: 5.6, actor: 'pig', do: 'flip' },
        fs(5.6, 'pig', 'walk'),
        fto(5.6, 'pig', PX, 0.6),
        { at: 5.65, actor: 'yang', do: 'flip' },
        fto(5.65, 'yang', YX, 0.35),
        ...ALL.flatMap((w, i): Move[] => [
          fs(r2(6.2 + 0.05 * i), w, 'peek'),
          // 小豬、楊捷睿走回去時已經轉回來了，只有兔子還朝右
          ...(w === 'bun' ? [{ at: r2(6.2 + 0.05 * i), actor: w, do: 'flip' } as Move] : []),
          { at: r2(6.2 + 0.05 * i), actor: w, do: 'squash', amount: 0.15, dur: 0.25 },
        ]),
        bs(5.7, 'ponder'),
        { at: 6.1, actor: 'bf', do: 'tilt', amount: 4, dur: 0.3 },
        { at: 6.65, actor: 'bf', do: 'tilt', amount: -4, dur: 0.3 },
        ...c2.moves,
      ],
      fx: [
        { at: 0.15, kind: 'pop', actor: 'bf', emoji: '❗', dx: -14, dur: 0.45 },
        { at: 0.62, kind: 'burst', ...BOOK_FACE, emoji: '✨', n: 5, scale: 0.5, dur: 0.4 },
        { at: 1.3, kind: 'pop', actor: 'bf', emoji: '😊', dx: 14, dy: 4, dur: 1.0 },
        { at: 3.0, kind: 'pop', actor: 'yang', emoji: '🤭', dur: 0.9 },
        { at: 3.7, kind: 'pop', actor: 'pig', emoji: '❓', dur: 0.5 },
        { at: 4.25, kind: 'pop', actor: 'bf', emoji: '‼️', dx: 14, dur: 0.6 },
        { at: 4.3, kind: 'pop', actor: 'pig', emoji: '❗', dur: 0.5 },
        { at: 4.85, kind: 'burst', ...BOOK_ROOF, emoji: '💫', n: 4, scale: 0.5, dur: 0.5 },
        { at: 4.95, kind: 'sweat', actor: 'bf', dx: 4, dur: 0.7 },
        { at: 5.55, kind: 'burst', ...BOOK_ROOF, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
      ],
      camera: [START, frame(0.45, 0.4, FACE), frame(1.9, 0.6, NEAR), { at: 4.25, dur: 0.3, do: 'punch', amount: 0.06, to: { x: 97, y: 54 } }],
      cues: [
        ...c1.cues,
        { at: 0.12, sfx: 'whoosh' },
        { at: 0.62, sfx: 'plop' },
        { at: 1.0, say: '是書！書好小，他好大！' },
        { at: 2.8, sfx: 'tap' },
        { at: 3.6, sfx: 'boing' },
        { at: 4.25, sfx: 'bonk' },
        { at: 4.3, sfx: 'whoosh' },
        { at: 4.85, sfx: 'plop' },
        { at: 4.95, sfx: 'cheer' },
        { at: 5.55, sfx: 'poof' },
        ...c2.cues,
      ],
    })
  })(),

  // 大腳怪不見了？他在後面！——他托著下巴想、想到好地方（💡），踮著腳走到大家後面蹲下來遮住眼睛；大家數完站起來往前看、東找西找——
  // 他就蹲在大家後面；他從指縫偷看一眼、趕快遮回去，大腳趾緊張得動來動去（W2）
  behind: (() => {
    const c = count(0.2, 1.9)
    return scene({
      duration: 5.4,
      bg: BG,
      actors: [...counting(), bf('ponder'), flower()],
      moves: [
        ...c.moves,
        { at: 0.25, actor: 'bf', do: 'tilt', amount: 5, dur: 0.3 },
        bs(0.55, 'laugh'),
        { at: 0.55, actor: 'bf', do: 'hop', amount: 3, dur: 0.28 },
        bs(0.95, 'tiptoe'),
        ...tiptoe(1.0, BX, BX2, 2, 0.28),
        bs(1.6, 'hide'),
        { at: 1.6, actor: 'bf', do: 'squash', amount: 0.18, dur: 0.25 },
        // 大家數完站起來，往前看
        ...ALL.flatMap((w, i): Move[] => [
          fs(r2(1.95 + 0.08 * i), w, 'idle'),
          { at: r2(1.95 + 0.08 * i), actor: w, do: 'hop', amount: 3, dur: 0.28 },
        ]),
        ...ALL.map((w, i): Move => fs(r2(2.3 + 0.1 * i), w, W2_POSE[w])),
        { at: 2.75, actor: 'yang', do: 'tilt', amount: -6, dur: 0.4 },
        { at: 3.05, actor: 'pig', do: 'moveTo', to: { x: PX - 2, y: FY }, dur: 0.3 },
        { at: 3.35, actor: 'bun', do: 'tilt', amount: 6, dur: 0.4 },
        { at: 3.75, actor: 'pig', do: 'moveTo', to: { x: PX, y: FY }, dur: 0.3 },
        { at: 4.25, actor: 'yang', do: 'tilt', amount: 5, dur: 0.35 },
        // 他從指縫偷看一眼，趕快遮回去
        bs(3.65, 'surprised'),
        { at: 3.65, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        bs(4.0, 'hide'),
        { at: 4.0, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.22 },
        { at: 4.45, actor: 'bf', do: 'shake', amount: 0.4, dur: 0.3 },
        // 大家繼續往前找（小豬拿放大鏡往左邊越找越遠又走回來），他再偷看一次、馬上遮回去
        { at: 4.3, actor: 'pig', do: 'moveTo', to: { x: PX - 4, y: FY }, dur: 0.35 },
        { at: 4.45, actor: 'bun', do: 'tilt', amount: -6, dur: 0.3 },
        { at: 4.65, actor: 'yang', do: 'hop', amount: 1.5, dur: 0.22 },
        { at: 4.8, actor: 'pig', do: 'moveTo', to: { x: PX, y: FY }, dur: 0.35 },
        bs(4.85, 'surprised'),
        { at: 4.85, actor: 'bf', do: 'hop', amount: 1.2, dur: 0.18 },
        bs(5.1, 'hide'),
        { at: 5.1, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.22 },
        { at: 5.0, actor: 'bun', do: 'tilt', amount: 6, dur: 0.3 },
        { at: 5.15, actor: 'yang', do: 'tilt', amount: -5, dur: 0.25 },
      ],
      fx: [
        { at: 4.9, kind: 'pop', actor: 'bf', emoji: '❗', dx: 12, dur: 0.3 },
        { at: 0.55, kind: 'pop', actor: 'bf', emoji: '💡', dx: -14, dur: 0.6 },
        ...ALL.map((w, i): Fx => ({ at: r2(2.35 + 0.1 * i), kind: 'pop', actor: w, emoji: '❓', dur: 0.8 })),
        { at: 3.7, kind: 'pop', actor: 'bf', emoji: '❗', dx: 12, dur: 0.4 },
        { at: 4.1, kind: 'sweat', actor: 'bf', dx: 4, dur: 0.7 },
        { at: 4.5, kind: 'burst', ...on(BX2, G, 0.3, 0.75), emoji: '💦', n: 3, scale: 0.45, dur: 0.4 },
      ],
      camera: [START, frame(1.0, 0.9, BACK), { at: 3.6, dur: 0.35, do: 'punch', amount: 0.06, to: on(BX2, G, 0.5, 0.5) }],
      cues: [
        ...c.cues,
        { at: 0.55, sfx: 'blip' },
        { at: 1.6, sfx: 'plop' },
        { at: 1.95, sfx: 'boing' },
        { at: 2.3, say: '大腳怪不見了？他在後面！' },
        { at: 3.65, sfx: 'boing' },
      ],
    })
  })(),

  // 是鼻！聞到大腳了！——小豬的鼻子動一動（👃），大腳的味道從後面飄過來；他轉身踮腳一路聞過去，鼻子碰到大腳底——
  // 好癢！大腳怪笑到躺下去、大腳朝天亂踢；小豬找到了，大家跑過來笑成一團，大腳怪坐起來開心地舉手（往下走）
  'find:鼻': (() => {
    const NOSE: Frame = { z: 2.1, c: { x: 64, y: 57 } }
    const SNIFF: Frame = { z: 1.9, c: { x: 80, y: 56 } }
    const sniffs = [1.0, 1.35, 1.7]
    const sx = [64, 70, F_PIG]
    return scene({
      duration: 6.0,
      bg: BG,
      // 小豬要從兔子前面走過去：這一段小豬畫在兔子前面一層
      actors: [fr('yang', W2_POSE.yang), fr('bun', W2_POSE.bun), fr('pig', W2_POSE.pig), bf('hide', { x: BX2 }), flower()],
      moves: [
        // 鼻子動一動
        ...[0.15, 0.4, 0.65].flatMap((at): Move[] => [
          { at, actor: 'pig', do: 'squash', amount: -0.08, dur: 0.18 },
        ]),
        { at: 0.5, actor: 'pig', do: 'tilt', amount: 6, dur: 0.3 },
        // 轉身，一路聞過去
        { at: 0.9, actor: 'pig', do: 'flip' },
        fs(0.9, 'pig', 'sneak'),
        ...sniffs.flatMap((at, i): Move[] => [
          { at, actor: 'pig', do: 'moveTo', to: { x: sx[i], y: FY }, dur: 0.3 },
          { at, actor: 'pig', do: 'hop', amount: 1.5, dur: 0.3 },
        ]),
        // 鼻子碰到大腳底：好癢！
        { at: 2.0, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.2 },
        { at: 2.0, actor: 'bf', do: 'shake', amount: 0.7, dur: 0.3 },
        bs(2.35, 'tickle'),
        { at: 2.35, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        ...[2.7, 3.05, 3.4, 3.75].map((at, i): Move => ({ at, actor: 'bf', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.3 })),
        ...[2.85, 3.55].map((at): Move => ({ at, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.3 })),
        fs(2.45, 'pig', 'know'),
        { at: 2.45, actor: 'pig', do: 'hop', amount: 4, dur: 0.3 },
        // 大家轉過來、跑過來笑
        ...(['yang', 'bun'] as Who[]).flatMap((w, i): Move[] => [
          { at: r2(2.6 + 0.1 * i), actor: w, do: 'flip' },
          fs(r2(2.6 + 0.1 * i), w, 'surprised'),
          { at: r2(2.6 + 0.1 * i), actor: w, do: 'hop', amount: 3, dur: 0.25 },
          fs(r2(3.0 + 0.1 * i), w, 'laugh'),
        ]),
        fto(3.1, 'yang', F_YANG, 0.4),
        fto(3.2, 'bun', F_BUN, 0.4),
        fs(3.3, 'pig', 'laugh'),
        // 坐起來開心地舉手
        bs(4.2, 'happy'),
        { at: 4.2, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 },
        fs(4.3, 'pig', 'happy'),
        ...ALL.map((w, i): Move => ({ at: r2(4.35 + 0.1 * i), actor: w, do: 'hop', amount: 3.5, dur: 0.3 })),
        { at: 4.95, actor: 'bf', do: 'tilt', amount: -5, dur: 0.35 },
        { at: 5.1, actor: 'yang', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 5.35, actor: 'bun', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 5.55, actor: 'bf', do: 'tilt', amount: 5, dur: 0.3 },
        { at: 5.6, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.25 },
        // 餘波：大腳趾還在抖、大家拍手跳
        { at: 5.25, actor: 'bf', do: 'shake', amount: 0.4, dur: 0.25 },
        { at: 5.8, actor: 'yang', do: 'hop', amount: 2.5, dur: 0.22 },
        { at: 5.85, actor: 'bf', do: 'squash', amount: 0.06, dur: 0.15 },
      ],
      fx: [
        { at: 0.1, kind: 'pop', actor: 'pig', emoji: '👃', scale: 1.5, dur: 1.0 },
        { at: 0.3, kind: 'blow', actor: 'bf', dx: -8, dy: 14, target: 'pig', emoji: 'prop:scent', n: 4, scale: 1.3, dur: 1.0 },
        { at: 1.2, kind: 'blow', actor: 'bf', dx: -8, dy: 14, target: 'pig', emoji: 'prop:scent', n: 3, scale: 1.1, dur: 0.7 },
        ...sniffs.map((at, i): Fx => ({ at: r2(at + 0.2), kind: 'burst', x: sx[i] + 8, y: 66, emoji: 'prop:scent', n: 2, scale: 0.5, dur: 0.4 })),
        { at: 2.0, kind: 'burst', ...on(BX2, G, 0.25, 0.75), emoji: '💫', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.45, kind: 'pop', actor: 'pig', emoji: '‼️', dur: 0.7 },
        { at: 2.5, kind: 'pop', actor: 'bf', emoji: '😆', dx: 12, dur: 1.5 },
        { at: 4.25, kind: 'burst', actor: 'bf', emoji: '💗', n: 8, dur: 0.9 },
      ],
      camera: [START2, frame(0.05, 0.35, NOSE), frame(1.0, 0.7, SNIFF), { at: 2.0, dur: 0.3, do: 'punch', amount: 0.05, to: on(BX2, G, 0.3, 0.75) },
        frame(2.6, 0.6, FOUND)],
      cues: [
        { at: 0.15, sfx: 'bubble' },
        { at: 0.4, sfx: 'bubble' },
        { at: 0.65, sfx: 'bubble' },
        ...sniffs.map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 2.0, sfx: 'boing' },
        { at: 2.05, say: '是鼻！聞到大腳了！' },
        { at: 2.85, sfx: 'hic' },
        { at: 3.3, sfx: 'cheer' },
        { at: 4.2, sfx: 'boing' },
      ],
    })
  })(),

  // 是耳！大家只聽到風！——兔子的長耳朵豎起來（👂），三個人把手放在耳朵旁邊往前聽；他在後面站起來憋氣，臉鼓起來、越憋越紅、一直抖——
  // 憋不住「噗——」一大口氣，把三個人吹得往前飄、葉子亂飛；大家抬頭看天：是風啊。他趕快蹲回去遮好（回到 W2）
  'find:耳': (() => {
    const EAR: Frame = { z: 2.0, c: { x: 68, y: 56 } }
    const RED = 'sepia(0.2) saturate(1.45) hue-rotate(-10deg)'
    const RED2 = 'sepia(0.32) saturate(1.75) hue-rotate(-14deg)'
    return scene({
      duration: 5.45,
      bg: BG,
      actors: [...searching(), bf('hide', { x: BX2 }), flower()],
      moves: [
        fs(0.12, 'bun', 'listen'),
        { at: 0.12, actor: 'bun', do: 'hop', amount: 2.5, dur: 0.25 },
        fs(0.4, 'yang', 'listen'),
        fs(0.55, 'pig', 'listen'),
        ...ALL.map((w, i): Move => ({ at: r2(0.7 + 0.1 * i), actor: w, do: 'tilt', amount: -5, dur: 0.4 })),
        // 他站起來憋氣：越憋越紅
        bs(0.95, 'angry'),
        { at: 0.95, actor: 'bf', do: 'squash', amount: -0.08, dur: 0.3 },
        { at: 1.05, actor: 'bf', do: 'tint', filter: RED },
        { at: 1.35, actor: 'bf', do: 'shake', amount: 0.35, dur: 0.45 },
        { at: 1.75, actor: 'bf', do: 'tint', filter: RED2 },
        { at: 1.8, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 2.2, actor: 'bf', do: 'shake', amount: 0.9, dur: 0.3 },
        { at: 1.5, actor: 'bun', do: 'tilt', amount: -6, dur: 0.35 },
        { at: 1.85, actor: 'yang', do: 'tilt', amount: -5, dur: 0.35 },
        { at: 2.1, actor: 'pig', do: 'tilt', amount: -5, dur: 0.3 },
        // 噗——！
        bs(2.5, 'surprised'),
        { at: 2.5, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 2.5, actor: 'bf', do: 'tint', filter: '' },
        ...(['bun', 'pig', 'yang'] as Who[]).flatMap((w, i): Move[] => [
          { at: r2(2.6 + 0.1 * i), actor: w, do: 'moveTo', to: { x: HOME[w] - 5, y: FY }, dur: 0.3, ease: 'out' },
          { at: r2(2.6 + 0.1 * i), actor: w, do: 'hop', amount: 3, dur: 0.3 },
          { at: r2(2.6 + 0.1 * i), actor: w, do: 'tilt', amount: -14, dur: 0.45 },
        ]),
        // 大家抬頭看天：是風啊
        fs(3.25, 'yang', 'point'),
        fs(3.35, 'pig', 'doubt'),
        fs(3.45, 'bun', 'ponder'),
        { at: 3.7, actor: 'bun', do: 'tilt', amount: 6, dur: 0.35 },
        // 他趕快蹲回去遮好
        bs(3.2, 'hide'),
        { at: 3.2, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.22 },
        { at: 3.75, actor: 'bf', do: 'shake', amount: 0.35, dur: 0.3 },
        ...ALL.map((w, i): Move => fto(r2(4.15 + 0.08 * i), w, HOME[w], 0.35)),
        ...ALL.map((w, i): Move => fs(r2(4.55 + 0.08 * i), w, W2_POSE[w])),
        { at: 4.5, actor: 'bf', do: 'tilt', amount: 3, dur: 0.3 },
        { at: 4.95, actor: 'bun', do: 'tilt', amount: 5, dur: 0.3 },
        { at: 5.0, actor: 'bf', do: 'shake', amount: 0.3, dur: 0.25 },
        { at: 4.85, actor: 'pig', do: 'tilt', amount: -5, dur: 0.3 },
        { at: 5.15, actor: 'yang', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 5.25, actor: 'bun', do: 'tilt', amount: -5, dur: 0.2 },
      ],
      fx: [
        { at: 0.12, kind: 'pop', actor: 'bun', emoji: '👂', scale: 1.5, dur: 1.0 },
        { at: 1.4, kind: 'sweat', actor: 'bf', dur: 0.7 },
        { at: 2.5, kind: 'blow', actor: 'bf', dx: -6, dy: 2, to: { x: 40, y: 56 }, n: 7, scale: 1.8, dur: 0.8 },
        { at: 2.6, kind: 'rain', x: 60, y: 36, emoji: '🍃', n: 7, dur: 1.0 },
        { at: 3.4, kind: 'pop', actor: 'yang', emoji: '🌬️', scale: 1.3, dur: 1.0 },
        { at: 3.5, kind: 'pop', actor: 'pig', emoji: '❓', dur: 0.7 },
        { at: 3.3, kind: 'sweat', actor: 'bf', dx: 4, dur: 0.7 },
      ],
      camera: [START2, frame(0.05, 0.35, EAR), frame(0.9, 0.5, BACK), { at: 2.5, dur: 0.3, do: 'shake', amount: 0.8 }],
      cues: [
        { at: 0.12, sfx: 'blip' },
        { at: 0.95, sfx: 'gulp' },
        { at: 2.2, sfx: 'rumble' },
        { at: 2.5, sfx: 'deflate' },
        { at: 2.6, sfx: 'whoosh' },
        { at: 2.75, say: '是耳！大家只聽到風！' },
        { at: 3.2, sfx: 'plop' },
      ],
    })
  })(),

  // 是腦！想一想，頭好熱！——大家頭上冒出一顆大腦（🧠），三個人用力想、想到大腦通紅冒煙，熱得滿頭汗、一直搧風；
  // 溫柔的大腳怪在後面站起來，抬起一隻大腳幫大家搧涼——呼、呼、呼，大家閉著眼睛好舒服，大腦涼下來不見了；他趕快蹲回去，大家還是沒回頭（回到 W2）
  'find:腦': (() => {
    const THINK: Frame = { z: 1.7, c: { x: 64, y: 51 } }
    const fans = [2.75, 3.15, 3.55]
    const SOLE_AT = on(BX2, G, 0.2, 0.45)
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [...searching(), bf('hide', { x: BX2 }), flower(),
        { id: 'brain', emoji: 'prop:brain', ...BRAIN, size: sizeFor(BRE), float: true, pivot: 'center', hidden: true }],
      moves: [
        { at: 0.1, actor: 'brain', do: 'pop', dur: 0.3 },
        // 用力想
        ...[0.35, 0.65, 0.95].flatMap((at, i): Move[] => ALL.map((w, j): Move => ({ at: r2(at + 0.05 * j), actor: w, do: 'squash', amount: i % 2 ? 0.08 : -0.08, dur: 0.22 }))),
        { at: 0.5, actor: 'brain', do: 'squash', amount: -0.1, dur: 0.25 },
        { at: 0.9, actor: 'brain', do: 'squash', amount: -0.14, dur: 0.25 },
        // 想到過熱
        { at: 1.25, actor: 'brain', do: 'swap', emoji: 'prop:brain-hot' },
        { at: 1.25, actor: 'brain', do: 'scaleTo', amount: 1.12, dur: 0.2 },
        { at: 1.3, actor: 'brain', do: 'shake', amount: 0.6, dur: 0.8 },
        ...ALL.flatMap((w, i): Move[] => [
          fs(r2(1.35 + 0.08 * i), w, 'hot'),
          { at: r2(1.35 + 0.08 * i), actor: w, do: 'hop', amount: 2, dur: 0.22 },
        ]),
        { at: 2.2, actor: 'brain', do: 'shake', amount: 0.8, dur: 0.5 },
        ...ALL.map((w, i): Move => ({ at: r2(1.9 + 0.12 * i), actor: w, do: 'shake', amount: 0.4, dur: 0.35 })),
        // 他偷看到，站起來抬起大腳幫大家搧風
        bs(2.15, 'surprised'),
        { at: 2.15, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        bs(2.5, 'sole'),
        ...fans.map((at): Move => ({ at, actor: 'bf', do: 'tilt', amount: -9, dur: 0.35 })),
        // 好舒服
        ...ALL.map((w, i): Move => fs(r2(3.0 + 0.1 * i), w, 'smug')),
        ...ALL.map((w, i): Move => ({ at: r2(3.4 + 0.1 * i), actor: w, do: 'tilt', amount: 5, dur: 0.35 })),
        { at: 3.6, actor: 'brain', do: 'swap', emoji: 'prop:brain' },
        { at: 3.6, actor: 'brain', do: 'scaleTo', amount: r2(1 / 1.12), dur: 0.2 },
        { at: 3.95, actor: 'brain', do: 'vanish', dur: 0.2 },
        // 趕快蹲回去；大家張開眼睛，還是往前找
        bs(4.0, 'hide'),
        { at: 4.0, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.22 },
        ...ALL.map((w, i): Move => fs(r2(4.35 + 0.1 * i), w, W2_POSE[w])),
        { at: 4.5, actor: 'bf', do: 'shake', amount: 0.3, dur: 0.25 },
        { at: 4.85, actor: 'bun', do: 'tilt', amount: 5, dur: 0.3 },
        { at: 5.0, actor: 'bf', do: 'tilt', amount: 3, dur: 0.3 },
        { at: 5.15, actor: 'pig', do: 'tilt', amount: -5, dur: 0.3 },
        { at: 5.3, actor: 'yang', do: 'hop', amount: 1.5, dur: 0.22 },
        { at: 5.35, actor: 'bf', do: 'shake', amount: 0.3, dur: 0.22 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...BRAIN, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        ...[1.3, 1.75, 2.2, 2.65].map((at): Fx => ({ at, kind: 'burst', x: BRAIN.x, y: BRAIN.y - 9, emoji: '💨', n: 3, scale: 0.6, dur: 0.45 })),
        ...ALL.map((w, i): Fx => ({ at: r2(1.45 + 0.1 * i), kind: 'sweat', actor: w, dur: 0.8 })),
        { at: 2.2, kind: 'pop', actor: 'bf', emoji: '❗', dx: 12, dur: 0.35 },
        ...fans.map((at): Fx => ({ at: r2(at + 0.1), kind: 'blow', ...{ actor: 'bf' }, dx: r1(SOLE_AT.x - BX2), dy: -2, to: { x: 58, y: 56 }, n: 4, scale: 1.4, dur: 0.5 })),
        { at: 3.3, kind: 'pop', actor: 'bun', emoji: '😌', dur: 0.8 },
        { at: 3.95, kind: 'burst', ...BRAIN, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 4.5, kind: 'pop', actor: 'yang', emoji: '❓', dur: 0.7 },
        { at: 4.1, kind: 'sweat', actor: 'bf', dx: 4, dur: 0.7 },
      ],
      camera: [START2, frame(0.05, 0.35, THINK), frame(2.1, 0.5, BACK)],
      cues: [
        { at: 0.1, sfx: 'poof' },
        { at: 0.35, sfx: 'blip' },
        { at: 0.65, sfx: 'blip' },
        { at: 0.95, sfx: 'blip' },
        { at: 1.25, sfx: 'rumble' },
        { at: 1.5, say: '是腦！想一想，頭好熱！' },
        ...fans.map((at): Cue => ({ at, sfx: 'whoosh' })),
        { at: 3.95, sfx: 'poof' },
        { at: 4.0, sfx: 'plop' },
      ],
    })
  })(),

  // 大腳怪不看了！一，二，三！——換他蹲下來遮住眼睛數數；大家摀著嘴偷笑，踮腳繞到他身後，蹲在他的大腳後面
  turn: (() => {
    const counts = [1.75, 2.35, 2.95]
    return scene({
      duration: 4.4,
      bg: BG,
      // 楊捷睿在兔子前面一層，蹲在右腳後面時臉才不會被兔子擋住
      actors: [fr('bun', 'laugh', { x: F_BUN, flip: true }), fr('pig', 'happy', { x: F_PIG, flip: true }), fr('yang', 'laugh', { x: F_YANG, flip: true }),
        bf('happy', { x: BX2 }), flower()],
      moves: [
        bs(0.2, 'hide'),
        { at: 0.2, actor: 'bf', do: 'squash', amount: 0.18, dur: 0.25 },
        ...counts.map((at): Move => ({ at, actor: 'bf', do: 'hop', amount: 1.8, dur: 0.22 })),
        { at: 3.5, actor: 'bf', do: 'tilt', amount: 4, dur: 0.3 },
        { at: 4.0, actor: 'bf', do: 'tilt', amount: -4, dur: 0.3 },
        // 偷笑，踮腳繞到他身後
        ...ALL.map((w, i): Move => fs(r2(0.5 + 0.1 * i), w, 'giggle')),
        ...ALL.map((w, i): Move => ({ at: r2(0.6 + 0.1 * i), actor: w, do: 'shake', amount: 0.4, dur: 0.3 })),
        ...ALL.map((w, i): Move => fs(r2(1.0 + 0.1 * i), w, 'sneak')),
        fto(1.0, 'yang', T_YANG, 1.15),
        fto(1.1, 'pig', T_PIG, 1.0),
        fto(1.2, 'bun', T_BUN, 1.0),
        // 蹲在他的大腳後面
        ...ALL.flatMap((w, i): Move[] => [
          fs(r2(2.25 + 0.1 * i), w, 'peek'),
          { at: r2(2.25 + 0.1 * i), actor: w, do: 'squash', amount: 0.15, dur: 0.22 },
        ]),
        ...[2.8, 3.25, 3.7, 4.1].map((at, i): Move => ({ at, actor: ALL[i % 3], do: 'shake', amount: 0.35, dur: 0.3 })),
      ],
      fx: [
        { at: 0.6, kind: 'pop', actor: 'yang', emoji: '🤭', dur: 0.8 },
        { at: 0.7, kind: 'pop', actor: 'bun', emoji: '🤭', dur: 0.8 },
        ...counts.map((at, i): Fx => ({ at, kind: 'pop', actor: 'bf', emoji: ['1️⃣', '2️⃣', '3️⃣'][i], dx: -12, dur: 0.5 })),
        { at: 3.4, kind: 'pop', actor: 'bun', emoji: '🤫', dur: 0.8 },
      ],
      camera: [frame(-0.3, 0, FOUND), frame(1.0, 1.0, FEET)],
      cues: [
        { at: 0.2, sfx: 'plop' },
        { at: 0.35, say: '大腳怪不看了！一，二，三！' },
        ...[1.05, 1.4, 1.75, 2.1].map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 2.3, sfx: 'slide' },
      ],
    })
  })(),

  // 大家都在他的大腳後面！——他還遮著眼睛，大家就蹲在他的大腳底後面，探頭偷笑；他張開眼睛：看左邊、看右邊、抬頭看天上、
  // 回頭看後面——每次他一轉頭大家就縮一下；他往前走幾步，大家也蹲著跟著走；他抓抓頭：大家去哪裡了？大家摀著嘴偷笑
  end: (() => {
    const WALK = 11
    const ducks = (at: number, amount = 0.18): Move[] => ALL.map((w, i): Move => ({ at: r2(at + 0.03 * i), actor: w, do: 'squash', amount, dur: 0.3 }))
    return scene({
      duration: 6.0,
      bg: BG,
      actors: [fr('bun', 'peek', { x: T_BUN, flip: true }), fr('pig', 'peek', { x: T_PIG, flip: true }), fr('yang', 'peek', { x: T_YANG, flip: true }),
        bf('hide', { x: BX2 }), flower()],
      moves: [
        // 他還遮著眼睛：大家在大腳底後面探頭偷笑
        ...ALL.map((w, i): Move => ({ at: r2(0.2 + 0.15 * i), actor: w, do: 'hop', amount: 2.5, dur: 0.3 })),
        { at: 0.5, actor: 'bf', do: 'tilt', amount: 3, dur: 0.3 },
        ...ALL.map((w, i): Move => ({ at: r2(0.75 + 0.12 * i), actor: w, do: 'shake', amount: 0.35, dur: 0.3 })),
        { at: 0.95, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.22 },
        // 張開眼睛
        bs(1.25, 'surprised'),
        { at: 1.25, actor: 'bf', do: 'hop', amount: 3, dur: 0.28 },
        ...ducks(1.3),
        // 看左邊、看右邊
        { at: 1.7, actor: 'bf', do: 'tilt', amount: -6, dur: 0.35 },
        { at: 2.1, actor: 'bf', do: 'flip' },
        { at: 2.1, actor: 'bf', do: 'tilt', amount: 6, dur: 0.35 },
        ...ducks(2.12),
        // 抬頭看天上
        bs(2.55, 'point'),
        { at: 2.55, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        ...ALL.map((w, i): Move => ({ at: r2(2.75 + 0.12 * i), actor: w, do: 'shake', amount: 0.35, dur: 0.3 })),
        // 回頭看後面：大家趕快縮下去
        { at: 3.15, actor: 'bf', do: 'flip' },
        bs(3.15, 'back'),
        ...ducks(3.17, 0.3),
        bs(3.6, 'ponder'),
        // 往前走幾步，大家蹲著跟著走
        bs(3.9, 'walk'),
        { at: 3.9, actor: 'bf', do: 'moveTo', to: { x: BX2 - WALK, y: G }, dur: 0.7 },
        ...ALL.flatMap((w, i): Move[] => [
          fto(r2(3.95 + 0.05 * i), w, r1(T_AT[w] - WALK), 0.65),
          { at: r2(3.95 + 0.05 * i), actor: w, do: 'hop', amount: 1.5, dur: 0.32 },
          { at: r2(4.28 + 0.05 * i), actor: w, do: 'hop', amount: 1.5, dur: 0.32 },
        ]),
        bs(4.65, 'ponder'),
        { at: 4.85, actor: 'bf', do: 'tilt', amount: 6, dur: 0.35 },
        { at: 5.35, actor: 'bf', do: 'tilt', amount: -6, dur: 0.35 },
        ...[4.75, 5.05, 5.35, 5.65].map((at, i): Move => ({ at, actor: ALL[i % 3], do: 'shake', amount: 0.35, dur: 0.28 })),
      ],
      fx: [
        { at: 0.4, kind: 'pop', actor: 'bun', emoji: '🤭', dur: 0.9 },
        { at: 1.3, kind: 'pop', actor: 'bf', emoji: '❗', dx: -12, dur: 0.4 },
        { at: 1.75, kind: 'pop', actor: 'bf', emoji: '❓', dx: -12, dur: 0.4 },
        { at: 2.15, kind: 'pop', actor: 'bf', emoji: '❓', dx: 12, dur: 0.4 },
        { at: 3.2, kind: 'sweat', actor: 'pig', dur: 0.6 },
        { at: 3.25, kind: 'sweat', actor: 'bun', dur: 0.6 },
        { at: 4.7, kind: 'pop', actor: 'bf', emoji: '❓', dx: -12, dur: 1.3 },
        { at: 5.0, kind: 'pop', actor: 'bun', emoji: '🤭', dur: 0.9 },
      ],
      camera: [frame(-0.3, 0, FEET), { at: 0.35, dur: 0.4, do: 'punch', amount: 0.07, to: { x: BX2, y: 64 } },
        frame(3.9, 0.7, { z: FEET.z, c: { x: FEET.c.x - WALK, y: FEET.c.y } })],
      cues: [
        { at: 0.3, say: '大家都在他的大腳後面！' },
        { at: 0.75, sfx: 'hic' },
        { at: 1.25, sfx: 'boing' },
        { at: 2.1, sfx: 'whoosh' },
        { at: 3.15, sfx: 'whoosh' },
        { at: 3.2, sfx: 'slide' },
        ...[3.95, 4.3].map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 5.05, sfx: 'hic' },
      ],
    })
  })(),
}

export default scenes
