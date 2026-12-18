// 演的是本尊：希臘神話裡力氣最大的英雄大力神（hero:hercules，照神話的文字自己畫的 Q 版小男孩英雄：獅子頭帽、比他還粗的大木棒，不照任何改編作品）。
import { castScale, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：大力神想幫一隻小獨角仙，伸一根手指頭輕輕一彈——每次都太大力。
// 同一個「伸手指、彈一下（啵嚶！）」做三次，只有結果越來越慘：
// 第一次：擋路的大石頭一彈就飛上天，變成天邊一顆星星；他得意得很，沒看到獨角仙被風吹得翻滾。
// 第二次：歪掉的圓柱快倒在獨角仙頭上，他一戳想扶正——柱子往另一邊倒，撞倒旁邊那根，兩根一起砸在神殿前，神殿晃了晃；
//         獨角仙被震得翻肚、六腳朝天，他自己也嚇得抱著木棒跳起來。
// 第三次前停一拍：最怕小蟲的他搔頭冒汗，鏡頭慢慢推近——他憋住氣、踮起腳、伸一根手指頭慢慢靠過去，全身發抖……
// 叮！輕輕一碰，獨角仙翻回來了。小力成功了！
// 反轉：他高興得跳起來，把大木棒往地上一敲——轟！地裂開，整座神殿垮了。他和獨角仙一起傻眼；
// 獨角仙飛上獅子帽，他扛著木棒比讚眨眼亮相，站定了才唸「大力神」。
// 木棒只在 C 表有：整支只用扛著木棒的那幾張（club、flick、oops、tiptoe、eek、slam、gape、show），木棒才不會一下有一下沒有。
const S = 38 // 大力神的 size（refFill 0.92：站姿高約 0.84 × size ≈ 32）
const G = 77 - 0.42 * S // 站在地上的 y（腳底在圖的 v 0.957，以圖的 v 0.92 為支點、落在 y 77）
const H = (pose: string) => `hero:hercules/${pose}`
/** 大力神圖上 (u, v) 那一點在舞台上的位置（站在 hx、放大 k 倍；放大以腳底的支點為準） */
const onHero = (hx: number, u: number, v: number, k = 1): Vec => ({ x: hx + (u - 0.5) * S * k, y: 77 - (0.92 - v) * S * k })

// 神殿（props-65 temple-gate）：左邊的背景，最後整座垮掉
const TS = 60
const TX = 36
const TY = 77 - 0.42 * TS
// 垮掉以後：神殿只畫下面一截（斷剩一截的柱子＋台階），屋頂另外一個角色（只畫上面一截）掉下來歪在斷柱上
const STUB = 0.74 // 柱子只剩台階上面短短一截
const ROOF = 0.3 // 屋頂（三角楣＋橫樑）在圖的 v 0.04～0.30
const ROOF_DROP = 0.44 * TS // 掉到台階上
const ROOF_TILT = -14 // 左邊那頭先著地（以圖的中心轉）
// 屋頂那一截在圖的中心上面約 0.33 × size：轉了 ROOF_TILT 度會往左偏，往右補回來
const ROOF_DX = -0.33 * TS * Math.sin((ROOF_TILT * Math.PI) / 180)
// 碎石塊（小一號的 prop:boulder，跟大理石一樣淺灰）：垮下來時從煙裡滾出來
const RUBBLE: [string, number, number][] = [['r1', TX - 16, 11], ['r2', TX + 4, 9], ['r3', TX + 19, 12]]

// 兩根圓柱（props-65 column：柱身在圖的 u 0.291～0.707、v 0.041～0.961）。右邊那根本來就歪向右邊，歪在獨角仙走的路上
const CS = 40
const CY = 77 - 0.42 * CS
const C1 = 64
const C2 = 82
const LEAN = 12
/**
 * 柱子以腳底為支點轉了 deg 度：引擎轉得越斜越把支點往上抬（給身體圓圓的角色用），細長的柱子躺下來會浮在半空。
 * 回傳要往下補多少，最低的那個角才剛好貼在地上。
 */
function colSink(deg: number) {
  const r = (deg * Math.PI) / 180
  const s = Math.sin(r)
  const c = Math.cos(r)
  const hw = 0.208 * CS // 柱身半寬
  const top = -(0.92 - 0.041) * CS // 從支點量：柱頂
  const bot = (0.961 - 0.92) * CS // 從支點量：柱底
  const low = Math.max(...[hw, -hw].flatMap((x) => [top, bot].map((y) => x * s + y * c)))
  return bot - (low - 0.42 * CS * Math.abs(s))
}
/** 柱子倒下：從 from 度轉到 to 度（越倒越快，ease 'in' 是 p³），高度切成短短幾段一路補，躺下時貼地 */
function topple(actor: string, x: number, at: number, dur: number, from: number, to: number): Move[] {
  const n = 8
  const ang = (p: number) => from + (to - from) * p ** 3
  return [
    { at, actor, do: 'rotateTo', amount: to - from, dur, ease: 'in' },
    ...Array.from({ length: n }, (_, i) => ({
      at: at + (i * dur) / n, actor, do: 'moveTo' as const, to: { x, y: CY + colSink(ang((i + 1) / n)) }, dur: dur / n, ease: 'linear' as const,
    })),
  ]
}

// 大石頭（props-65 boulder：石頭在圖的 v 0.18～0.96）。給 float：以中心放大、飛上天縮小才算得準
const BS = 24
const BSE = BS * castScale(BS) // 實際畫出來的大小（約 28.5）
const BX = 101
const BY = 78.4 - 0.461 * BSE // 底貼地
const STAR: Vec = { x: 58, y: 28 } // 被彈到天邊、變成一顆星星的地方

// 小獨角仙（prop:beetle，算動物：走路會踩步伐）。牠很小，引擎會自動放大（castScale），地上的以腳底為準往上長
const BUG = 14
const BUGE = BUG * castScale(BUG) // 實際畫出來的大小（約 18.2；殼在圖的 u 0.039～0.957、v 0.256～0.961）
const BUGY = 77 - 0.42 * BUG
// 翻肚：以圖的中心轉 180 度，殼在圖的下半部，轉過來會浮起來——往下補（地上的角色放大 castScale 倍，劇本的 y 要先除回去）
const BELLY = 0.217 * BUG
const BUG0 = 52 // 從神殿門口走出來
const BUG1 = 79.5 // 撞到大石頭停下來（殼的右緣碰到石頭的左緣）
const BUG_BLOWN = 68 // 被風吹回去
const BUG2 = 90 // 走到歪柱子底下，之後就在這裡翻肚
const BUG3 = 76 // 翻回來以後往後跳開（木棒敲下去的地方在牠右邊）
// 停在獅子帽上的獨角仙：另一個 float 的角色（以中心放大），位置才算得準。帽頂在圖的 (u, v)
const SEAT_SHOW: [number, number] = [0.52, 0.17] // 帽頂在 v 0.10～0.12；殼往下坐進鬃毛一點，腳踩在帽子上、不是飄在上面
const seat = (hx: number, k: number): Vec => {
  const p = onHero(hx, SEAT_SHOW[0], SEAT_SHOW[1], k)
  return { x: p.x, y: p.y - 0.461 * BUGE }
}

// 大力神站的地方（手指尖量過圖：flick 的食指在 u 0.092、v 0.55；tiptoe 往下伸的那根手指在 u 0.17、v 0.82）
const HX1 = 128 // 彈石頭：指尖剛好碰到石頭右緣
const HX2 = 108 // 戳歪柱子：指尖碰到柱子右緣
const HXB = 114 // 嚇得往後跳到這裡
const HX3 = BUG2 + 0.457 * BUGE + (0.5 - 0.17) * S - 0.5 // 踮腳伸手指：指尖碰到翻肚的獨角仙

// 時間表
// ① 出場：獨角仙從神殿門口走出來，撞到大石頭；大力神扛著大木棒大步走進來
const BONK = 0.72
const ARRIVE = 1.0
// ② 第一次：彈石頭
const FL1 = 1.3
const TWINKLE = 1.8
const WALK2 = 2.15
// ③ 第二次：戳柱子
const STEP2 = 2.42
const PK = 2.9
const C2_DUR = 0.38
const C1_AT = PK + C2_DUR * Math.cbrt((LEAN + 14) / (LEAN + 90)) // 右邊那根倒到 −14 度碰到左邊那根
const C1_DUR = 0.34
const CRASH = C1_AT + C1_DUR // 左邊那根砸在神殿前
const EEK = CRASH + 0.04
// ④ 停一拍：搔頭冒汗、吞口水 → 憋氣、踮腳、伸手指慢慢靠過去 → 叮！
const LAND = EEK + 0.45
const OOPS = LAND + 0.05
const GULP = OOPS + 0.4
const TIP = GULP + 0.2
const TAP = TIP + 1.54
// ⑤ 反轉：高興得跳起來 → 舉木棒敲地 → 神殿垮了 → 一起傻眼 → 獨角仙飛上帽子、亮相
const YAY = TAP + 0.49
const WIND = YAY + 0.62
const SLAM = WIND + 0.28
const COLLAPSE = SLAM + 0.51
const ROOF_T = 0.38
const GAPE = COLLAPSE + 0.54
const FLY = GAPE + 0.42
const SHOW = GAPE + 0.65
const SHOW_K = 1.1
const SEATED = SHOW + 0.32 // 獨角仙剛好跟著亮相放大停在帽頂
// 亮相站定、鏡頭推到最近那一刻才唸名字；唸完（「大力神」的音檔 1.0 秒）再停 0.85 秒
const SAY = SHOW + 0.5
const VOICE = 1.0

const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/** 沿著 fn(p)（p 從 0 到 1）切成 n 段很短的直線 moveTo：邊轉邊跳的東西用這個（hop 會被後面才開始的 moveTo 蓋掉） */
function path(actor: string, t0: number, t1: number, n: number, fn: (p: number) => Vec): Move[] {
  const d = (t1 - t0) / n
  return Array.from({ length: n }, (_, i) => ({ at: t0 + i * d, actor, do: 'moveTo' as const, to: fn((i + 1) / n), dur: d, ease: 'linear' as const }))
}
const lerp = (a: number, b: number, p: number) => a + (b - a) * p

/** 亮相停住時大力神與帽子上的獨角仙一起跳（兩個寫一樣的 hop，獨角仙才不會離開帽子） */
const together = (at: number, amount: number, dur: number): Move[] => [
  { at, actor: 'h', do: 'hop', amount, dur },
  { at, actor: 'bugH', do: 'hop', amount, dur },
]

export default scene({
  duration: Math.round((SAY + VOICE + 0.85) * 100) / 100,
  bg: { top: '#3654A3', bottom: '#FFCC94', floor: '#E6C691', scenery: 'hills' },
  actors: [
    { id: 'temple', emoji: 'prop:temple-gate', x: TX, y: TY, size: TS },
    { id: 'roof', emoji: 'prop:temple-gate', x: TX, y: TY, size: TS, half: 'top', cut: ROOF, hidden: true, pivot: 'center' },
    { id: 'c1', emoji: 'prop:column', x: C1, y: CY, size: CS },
    { id: 'c2', emoji: 'prop:column', x: C2, y: CY + colSink(LEAN), size: CS },
    ...RUBBLE.map(([id, x, size]) => ({ id, emoji: 'prop:boulder', x, y: 77 - 0.42 * size, size, hidden: true })),
    { id: 'crack', emoji: 'prop:ground-crack', x: 98, y: 77 - 0.42 * 30, size: 30, hidden: true },
    { id: 'rock', emoji: 'prop:boulder', x: BX, y: BY, size: BS, float: true },
    { id: 'bug', emoji: 'prop:beetle', x: BUG0, y: BUGY, size: BUG, flip: true },
    { id: 'h', emoji: H('club'), x: 176, y: G, size: S },
    { id: 'bugH', emoji: 'prop:beetle', x: BUG3, y: 77 - 0.42 * BUGE, size: BUG, float: true, hidden: true },
  ],
  moves: [
    // 右邊那根柱子一開始就歪向右邊
    { at: 0, actor: 'c2', do: 'rotateTo', amount: LEAN, dur: 0 },

    // ① 獨角仙從神殿門口走出來，咚！撞到大石頭，往後彈一下、推也推不動
    { at: 0.05, actor: 'bug', do: 'moveTo', to: { x: BUG1, y: BUGY }, dur: BONK - 0.07, ease: 'inOut' },
    { at: BONK, actor: 'bug', do: 'moveTo', to: { x: BUG1 - 2, y: BUGY }, dur: 0.16, ease: 'out', arc: 1.5 },
    { at: BONK + 0.25, actor: 'bug', do: 'shake', amount: 0.5, dur: 0.35 },
    // 大力神扛著大木棒大步走進來
    { at: 0.25, actor: 'h', do: 'moveTo', to: { x: HX1, y: G }, dur: ARRIVE - 0.25, ease: 'out' },

    // ② 第一次：看一眼石頭，伸出食指輕輕一彈——石頭飛上天，越飛越小
    { at: ARRIVE + 0.04, actor: 'h', do: 'tilt', amount: 5, dur: 0.2 },
    { at: FL1 - 0.16, actor: 'h', do: 'swap', emoji: H('flick') },
    { at: FL1 - 0.16, actor: 'h', do: 'squash', amount: -0.06, dur: 0.16 },
    { at: FL1, actor: 'h', do: 'squash', amount: 0.06, dur: 0.18 },
    { at: FL1, actor: 'rock', do: 'moveTo', to: STAR, dur: TWINKLE - FL1, ease: 'out' },
    { at: FL1, actor: 'rock', do: 'scaleTo', amount: 0.22, dur: TWINKLE - FL1, ease: 'out' },
    { at: FL1, actor: 'rock', do: 'rotateTo', amount: -420, dur: TWINKLE - FL1, ease: 'out', pivot: 'center' },
    { at: TWINKLE, actor: 'rock', do: 'vanish', dur: 0.08 },
    // 風把獨角仙吹得翻滾回去（他沒看到）
    { at: FL1 + 0.03, actor: 'bug', do: 'moveTo', to: { x: BUG_BLOWN, y: BUGY }, dur: 0.42, ease: 'out', arc: 5 },
    { at: FL1 + 0.03, actor: 'bug', do: 'spin', dur: 0.42, ease: 'out', pivot: 'center' },
    // 大力神得意地扛回木棒、跳一下：小事一樁
    { at: FL1 + 0.25, actor: 'h', do: 'swap', emoji: H('club') },
    { at: FL1 + 0.25, actor: 'h', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: FL1 + 0.55, actor: 'h', do: 'tilt', amount: -5, dur: 0.3 },
    { at: STEP2 - 0.3, actor: 'h', do: 'hop', amount: 1.5, dur: 0.2 }, // 又有事可以幫了！
    // 獨角仙甩甩頭，再往前走，走到歪柱子底下
    { at: FL1 + 0.5, actor: 'bug', do: 'shake', amount: 0.6, dur: 0.25 },
    { at: WALK2, actor: 'bug', do: 'moveTo', to: { x: BUG2, y: BUGY }, dur: 0.38 },

    // ③ 第二次：柱子嘎吱嘎吱又歪一點，快倒在獨角仙頭上——大力神走過來，伸食指戳一下想扶正
    { at: 2.3, actor: 'c2', do: 'tilt', amount: 4, dur: 0.3 },
    { at: 2.62, actor: 'c2', do: 'tilt', amount: 5, dur: 0.28 },
    { at: WALK2 + 0.42, actor: 'bug', do: 'hop', amount: 1.5, dur: 0.2 }, // 抬頭看到柱子
    { at: STEP2, actor: 'h', do: 'moveTo', to: { x: HX2, y: G }, dur: 0.3, ease: 'out' },
    { at: PK - 0.14, actor: 'h', do: 'swap', emoji: H('flick') },
    { at: PK - 0.14, actor: 'h', do: 'squash', amount: -0.06, dur: 0.14 },
    { at: PK, actor: 'h', do: 'squash', amount: 0.06, dur: 0.16 },
    // 太大力：柱子往另一邊倒，撞倒左邊那根，兩根一起砸在神殿前
    ...topple('c2', C2, PK, C2_DUR, LEAN, -90),
    ...topple('c1', C1, C1_AT, C1_DUR, 0, -90),
    { at: CRASH, actor: 'temple', do: 'shake', amount: 1.2, dur: 0.45 },
    { at: CRASH, actor: 'temple', do: 'tilt', amount: -3, dur: 0.4 },
    // 獨角仙被震得彈起來、翻肚（以中心翻半圈，跳的高度寫進路線）
    ...path('bug', CRASH, CRASH + 0.34, 6, (p) => ({ x: BUG2, y: BUGY + BELLY * p - 7 * Math.sin(Math.PI * p) })),
    { at: CRASH, actor: 'bug', do: 'rotateTo', amount: 180, dur: 0.34, pivot: 'center' },
    // 大力神也嚇得抱著木棒跳起來，往後跳開（最怕小蟲）
    { at: EEK, actor: 'h', do: 'swap', emoji: H('eek') },
    { at: EEK, actor: 'h', do: 'moveTo', to: { x: HXB, y: G }, dur: LAND - EEK, arc: 6 },

    // ④ 停一拍：翻肚的獨角仙六腳亂踢；大力神搔頭冒汗，吞一口口水
    { at: LAND + 0.1, actor: 'bug', do: 'shake', amount: 0.6, dur: 0.3 },
    { at: OOPS, actor: 'h', do: 'swap', emoji: H('oops') },
    { at: OOPS + 0.05, actor: 'h', do: 'tilt', amount: 4, dur: 0.3 },
    { at: GULP, actor: 'h', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: GULP + 0.05, actor: 'bug', do: 'shake', amount: 0.6, dur: 0.3 },
    // 手快碰到牠了，牠一掙扎，他也嚇得縮回去。等牠安靜才再伸手。
    { at: TIP, actor: 'h', do: 'swap', emoji: H('tiptoe') },
    { at: TIP, actor: 'h', do: 'moveTo', to: { x: HX3 + 1.5, y: G }, dur: 0.42, ease: 'inOut' },
    { at: TIP + 0.4, actor: 'bug', do: 'shake', amount: 0.65, dur: 0.25 },
    { at: TIP + 0.45, actor: 'h', do: 'swap', emoji: H('eek') },
    { at: TIP + 0.45, actor: 'h', do: 'moveTo', to: { x: HXB + 1, y: G }, dur: 0.26, arc: 2.6 },
    { at: TIP + 0.83, actor: 'h', do: 'swap', emoji: H('tiptoe') },
    { at: TIP + 0.83, actor: 'h', do: 'moveTo', to: { x: HX3, y: G }, dur: TAP - TIP - 0.83, ease: 'inOut' },
    // 叮！輕輕一碰——獨角仙翻回來了
    ...path('bug', TAP, TAP + 0.26, 5, (p) => ({ x: BUG2, y: BUGY + BELLY * (1 - p) - 4 * Math.sin(Math.PI * p) })),
    { at: TAP, actor: 'bug', do: 'rotateTo', amount: -180, dur: 0.26, pivot: 'center' },
    { at: TAP + 0.26, actor: 'h', do: 'tilt', amount: -4, dur: 0.22 },
    { at: TAP + 0.49, actor: 'bug', do: 'hop', amount: 3, dur: 0.24 },
    { at: TAP + 0.85, actor: 'bug', do: 'hop', amount: 3, dur: 0.24 },
    { at: TAP + 1.12, actor: 'bug', do: 'moveTo', to: { x: BUG3, y: BUGY }, dur: 0.3, arc: 3 },

    // ⑤ 反轉：小力成功了！高興得跳起來，再把大木棒舉高往地上一敲
    { at: YAY, actor: 'h', do: 'swap', emoji: H('club') },
    { at: YAY, actor: 'h', do: 'hop', amount: 4, dur: 0.3 },
    { at: YAY + 0.36, actor: 'h', do: 'hop', amount: 3, dur: 0.24 },
    { at: WIND, actor: 'h', do: 'squash', amount: -0.16, dur: 0.3 },
    { at: WIND, actor: 'h', do: 'tilt', amount: 6, dur: 0.3 },
    { at: SLAM, actor: 'h', do: 'swap', emoji: H('slam') },
    { at: SLAM, actor: 'h', do: 'squash', amount: 0.12, dur: 0.2 },
    { at: SLAM, actor: 'crack', do: 'pop', dur: 0.12 },
    { at: SLAM + 0.04, actor: 'bug', do: 'hop', amount: 4, dur: 0.28 },
    { at: SLAM + 0.1, actor: 'temple', do: 'shake', amount: 1, dur: 0.3 },
    { at: COLLAPSE - 0.2, actor: 'h', do: 'shake', amount: 0.6, dur: 0.5 }, // 地還在震
    // 轟！整座神殿垮了：柱子斷剩一截，屋頂掉下來歪在斷柱上
    { at: COLLAPSE, actor: 'temple', do: 'swap', half: 'bottom', cut: STUB },
    { at: COLLAPSE, actor: 'roof', do: 'pop', dur: 0.02 },
    ...path('roof', COLLAPSE, COLLAPSE + ROOF_T, 6, (p) => ({ x: TX + ROOF_DX * p, y: TY + ROOF_DROP * p * p })),
    ...RUBBLE.map(([actor], i): Move => ({ at: COLLAPSE + 0.08 + 0.06 * i, actor, do: 'pop', dur: 0.2 })),
    ...RUBBLE.map(([actor], i): Move => ({ at: COLLAPSE + 0.28 + 0.06 * i, actor, do: 'tilt', amount: i % 2 ? 12 : -12, dur: 0.25 })),
    { at: COLLAPSE, actor: 'roof', do: 'rotateTo', amount: ROOF_TILT, dur: ROOF_T, ease: 'in' },
    { at: COLLAPSE + ROOF_T, actor: 'roof', do: 'shake', amount: 0.8, dur: 0.25 },
    { at: COLLAPSE + 0.05, actor: 'bug', do: 'hop', amount: 2.5, dur: 0.22 },
    // 一起傻眼：大力神下巴掉下來，獨角仙轉頭看神殿
    { at: GAPE, actor: 'h', do: 'swap', emoji: H('gape') },
    { at: GAPE + 0.05, actor: 'bug', do: 'flip' },
    { at: GAPE + 0.05, actor: 'bug', do: 'hop', amount: 2, dur: 0.2 },
    { at: GAPE + 0.3, actor: 'h', do: 'squash', amount: 0.04, dur: 0.25 },
    // 獨角仙飛上獅子帽（換成 float 的那一隻接著飛，停在帽頂才算得準）
    { at: FLY, actor: 'bug', do: 'vanish', dur: 0.01 },
    { at: FLY, actor: 'bugH', do: 'enter', from: { x: BUG3, y: 77 - 0.42 * BUGE }, dur: 0.01 },
    { at: FLY + 0.01, actor: 'bugH', do: 'moveTo', to: seat(HX3, SHOW_K), dur: SEATED - FLY - 0.01, arc: 10 },
    { at: FLY + 0.01, actor: 'bugH', do: 'squash', amount: -0.25, dur: 0.15 },
    { at: FLY + 0.18, actor: 'bugH', do: 'squash', amount: -0.25, dur: 0.15 },
    // 亮相：扛著木棒比讚、跟獅子帽一起眨眼（以腳底放大，不會陷進地板）
    { at: SHOW, actor: 'h', do: 'swap', emoji: H('show') },
    { at: SHOW, actor: 'h', do: 'scaleTo', amount: SHOW_K, dur: 0.3, ease: 'back' },
    // 站著亮相也一直有小動作（每一拍不超過 0.5 秒沒動）：大力神不歪、不抖，帽子上的獨角仙才坐得住
    ...[0, 0.6, 1.2].flatMap((dt, i) => together(SAY + dt, i ? 2.2 : 2.8, 0.24)),
    ...[0.3, 0.9, 1.5].map((dt, i): Move => ({ at: SAY + dt, actor: 'bugH', do: 'tilt', amount: i % 2 ? 10 : -10, dur: 0.28 })),
  ],
  fx: [
    { at: 0.3, kind: 'puff', x: 150, y: 76, n: 3, dur: 0.3 },
    { at: BONK, kind: 'burst', x: BUG1 + 8, y: 70, emoji: '💥', n: 1, dur: 0.2, scale: 0.6 },
    { at: FL1, kind: 'burst', x: BX + 11, y: 63, emoji: '💥', n: 1, dur: 0.22, scale: 0.9 },
    { at: FL1, kind: 'puff', x: BX, y: 76, n: 5, dur: 0.4 },
    { at: FL1 + 0.45, kind: 'puff', x: BUG_BLOWN, y: 76, n: 3, dur: 0.3 },
    // 天邊一顆星星：叮！
    { at: TWINKLE - 0.02, kind: 'burst', ...STAR, emoji: '✨', n: 1, dur: 0.5, scale: 1.6 },
    { at: PK, kind: 'burst', x: HX2 - 15, y: 63, emoji: '💥', n: 1, dur: 0.2, scale: 0.8 },
    { at: PK + C2_DUR, kind: 'puff', x: C2 - 18, y: 76, n: 5, dur: 0.4 },
    { at: CRASH, kind: 'puff', x: C1 - 18, y: 76, n: 8, dur: 0.5 },
    { at: CRASH, kind: 'puff', x: TX + 12, y: 74, n: 5, dur: 0.45 },
    { at: OOPS + 0.1, kind: 'sweat', actor: 'h', dur: 0.5 },
    { at: TIP + 0.45, kind: 'sweat', actor: 'h', dur: 0.4 },
    { at: TIP + 0.94, kind: 'sweat', actor: 'h', dur: 0.4 },
    { at: TAP, kind: 'burst', x: BUG2 + 6, y: 70, emoji: '✨', n: 3, dur: 0.45, scale: 0.8 },
    { at: SLAM, kind: 'burst', x: 99, y: 73, emoji: '💥', n: 1, dur: 0.25, scale: 1.5 },
    { at: SLAM, kind: 'puff', x: 99, y: 76, n: 8, dur: 0.45 },
    // 神殿垮下來：一大團煙蓋住中間那截，石塊往外噴
    { at: COLLAPSE - 0.03, kind: 'burst', x: TX, y: 47, emoji: 'prop:smoke', n: 1, dur: 0.6, scale: 3.8 },
    { at: COLLAPSE + 0.05, kind: 'puff', x: TX, y: 76, n: 10, dur: 0.6 },
    { at: COLLAPSE + ROOF_T, kind: 'puff', x: TX, y: 62, n: 6, dur: 0.4 },
    { at: GAPE + 0.15, kind: 'sweat', actor: 'h', dur: 0.45 },
    // 亮相：星星在獨角仙飛到帽頂以前就散開；彩帶從兩旁噴，不蓋住帽子上的獨角仙
    { at: SHOW + 0.05, kind: 'burst', actor: 'h', emoji: '✨', n: 10, dy: -14, dur: 0.5, scale: 1.4 },
    { at: SHOW + 0.35, kind: 'burst', x: HX3 - 24, y: 50, emoji: '🎉', n: 4, dur: 0.8, scale: 1.2 },
    { at: SHOW + 0.4, kind: 'burst', x: HX3 + 24, y: 50, emoji: '🎉', n: 4, dur: 0.8, scale: 1.2 },
    // 亮相停住時兩旁星星一閃一閃
    { at: SAY + 0.7, kind: 'burst', x: HX3 - 22, y: 46, emoji: '✨', n: 3, dur: 0.6, scale: 1 },
    { at: SAY + 1.35, kind: 'burst', x: HX3 + 22, y: 46, emoji: '✨', n: 3, dur: 0.5, scale: 1 },
  ],
  camera: [
    // ① 神殿、兩根柱子、大石頭，獨角仙從門口走出來
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.15, to: aim({ x: 80, y: 47 }, 1.15) },
    // ② 推近：石頭、獨角仙、大力神
    { at: 0.9, dur: 0.35, do: 'zoom', amount: 1.45, to: aim({ x: 100, y: 55 }, 1.45) },
    { at: FL1, dur: 0.2, do: 'punch', amount: 0.05, to: { x: BX + 6, y: 64 } },
    // ③ 柱子倒下來：退一點，兩根柱子和神殿都在畫面裡
    { at: STEP2 - 0.1, dur: 0.4, do: 'zoom', amount: 1.38, to: aim({ x: 86, y: 54 }, 1.38) },
    { at: PK + C2_DUR, dur: 0.2, do: 'shake', amount: 0.6 },
    { at: CRASH, dur: 0.25, do: 'punch', amount: 0.06, to: { x: C1 - 10, y: 66 } },
    { at: CRASH, dur: 0.4, do: 'shake', amount: 1.1 },
    // ④ 停一拍：推近大力神和翻肚的獨角仙，踮腳那一段再慢慢推得更近
    { at: OOPS, dur: 0.4, do: 'zoom', amount: 1.6, to: aim({ x: 102, y: 59 }, 1.6) },
    { at: TIP, dur: TAP - TIP, do: 'zoom', amount: 1.94, to: aim({ x: 103, y: 59 }, 1.94) },
    { at: TAP, dur: 0.2, do: 'punch', amount: 0.03, to: { x: BUG2 + 4, y: 71 } },
    // ⑤ 高興得跳起來：退開；敲下去那一下 punch＋shake，神殿垮下來時整座都在畫面裡
    { at: YAY, dur: 0.35, do: 'zoom', amount: 1.5, to: aim({ x: 96, y: 56 }, 1.5) },
    { at: SLAM, dur: 0.25, do: 'punch', amount: 0.08, to: { x: 99, y: 72 } },
    { at: SLAM, dur: 0.45, do: 'shake', amount: 1.5 },
    { at: SLAM + 0.15, dur: 0.3, do: 'zoom', amount: 1.28, to: aim({ x: 78, y: 52 }, 1.28) },
    { at: COLLAPSE + ROOF_T, dur: 0.3, do: 'shake', amount: 0.9 },
    // 一起傻眼：推近一點
    { at: GAPE, dur: 0.4, do: 'zoom', amount: 1.3, to: aim({ x: 82, y: 53 }, 1.3) },
    // 亮相：推到大力神（旁邊看得到倒下的柱子和裂開的地），推完才唸名字
    { at: SHOW, dur: 0.4, do: 'zoom', amount: 1.52, to: aim({ x: 106, y: 53 }, 1.52) },
  ],
  lights: [
    { at: SLAM, dur: 0.05, level: -0.25 },
    { at: SLAM + 0.05, dur: 0.3, level: 0 },
  ],
  cues: [
    { at: 0.45, sfx: 'tap' },
    { at: 0.75, sfx: 'tap' },
    { at: BONK, sfx: 'tap' },
    { at: FL1, sfx: 'boing' },
    { at: FL1 + 0.04, sfx: 'whoosh' },
    { at: TWINKLE, sfx: 'clink' },
    { at: 2.32, sfx: 'crack' },
    { at: PK, sfx: 'boing' },
    { at: PK + C2_DUR, sfx: 'bonk' },
    { at: CRASH, sfx: 'rumble' },
    { at: EEK, sfx: 'slide' },
    { at: GULP, sfx: 'gulp' },
    { at: TIP + 0.45, sfx: 'slide' },
    { at: TAP, sfx: 'blip' },
    { at: YAY, sfx: 'boing' },
    { at: SLAM, sfx: 'bonk' },
    { at: SLAM + 0.02, sfx: 'crack' },
    { at: SLAM + 0.1, sfx: 'rumble' },
    { at: COLLAPSE, sfx: 'poof' },
    { at: COLLAPSE + ROOF_T, sfx: 'bonk' },
    { at: GAPE, sfx: 'deflate' },
    { at: SHOW, sfx: 'cheer' },
    { at: SAY, say: '大力神' },
  ],
})
