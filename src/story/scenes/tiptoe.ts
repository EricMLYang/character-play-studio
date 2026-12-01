import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 晚上想喝水：大腳怪（hero:bigfoot）的第二本。晚上，爸爸、媽媽、楊捷睿在森林裡露營，大家都睡了；大腳怪就睡在營地旁邊的大樹下。
// 他半夜口渴醒來，要走過營地去河邊喝水——可是他的腳太大，一踮腳就「咚！」地一震。這本的明星是「聲音」：每一種走法的聲音都不一樣
// （大腳 bonk＋rumble 地震、媽媽的噓 whoosh＋deflate、膝蓋 tap 叩叩叩、屁 deflate＋rumble、倒立的小手 tap 輕輕的、喝水 gulp、打嗝 hic＋rumble）。
// 大家都睡了：鏡頭從營火邊的楊捷睿、媽媽的帳篷、睡袋裡的爸爸一路滑到樹下睡覺的大腳怪，每個人頭上都冒 zzz；大腳怪翻個身醒來，吐舌頭好渴。
// 他的腳好大：他比「噓」、踮起大腳走一步——咚！整個營地跳起來；他僵住，再試一次——咚！更大聲，他趕快蹲下來遮住眼睛（只藏得住頭，大腳露在外面，W1）。
// 爸起來了：爸爸閉著眼睛夢遊，連人帶睡袋一跳一跳跳過來，把大腳怪的大腳當枕頭睡下去，打呼、夢到漢堡；睡飽了又一跳一跳跳回去（回到 W1）。
// 媽起來了：媽媽從帳篷啵一聲出來，鼓起臉「噓——！」一陣大風把他吹得滑出去撞到樹；她自己嚇一跳，摀著嘴踮腳縮回帳篷（回到 W1）。
// 燕起來了：樹上的燕子窩掉在他頭上，三隻小燕子張大嘴吱吱叫，把他當媽媽；他害羞地拿圍巾遮臉，燕媽媽飛來把窩叼回樹上（回到 W1）。
// 他好怕：他抱著自己發抖，抬起大腳看一看、搖搖頭，對你比「噓」，托著下巴想（W2）。
// 用手走（對的）：倒立！小手走路一點聲音都沒有，一雙大腳在天上晃，經過營火時差點倒下去，一路走到河邊，翻下來對你比「噓」。
// 用膝走：跪著走，叩、叩、叩，膝蓋越來越紅、臉越來越紅，忍不住「啊——！」爸爸媽媽都跳起來，他衝回去躲好；大家又睡了（回到 W2）。
// 用屁走：坐下來用力……噗——！一大團黃綠色的屁把他往前推；爸爸媽媽捏著鼻子跳起來，他害羞地走回去（回到 W2）。
// 到河了：跪在河邊捧水喝，咕嚕、咕嚕、咕嚕，肚子越喝越圓。
// 回馬槍：嗝——！好大的一個嗝，爸爸媽媽跳起來、貓頭鷹嚇醒、燕子全飛起來、營火被吹熄；鏡頭轉回楊捷睿——他翻個身，繼續睡。
//
// 站位（接戲靠這幾個數字）：大腳怪 size 36（S）。W1、W2 都站在 BX（朝左）：W1 是 hide（蹲著遮眼、一雙大腳底朝前），W2 是 ponder。
// 營地由左到右：河 RX、楊捷睿的睡袋 YX、營火 FX（後排）、媽媽的帳篷 MX（後排）、爸爸的睡袋 DX、大腳怪 BX、他的大樹 TX（樹上有燕子窩和貓頭鷹）。
// 睡著的人是主角的 sleep（趴著、頭在左），睡袋（prop:sleeping-bag）蓋在身體上面一層；爸爸站起來時換成另一個直立的睡袋（sack），像套著布袋跳。
// 鏡頭每一段都自己寫：營地右半邊是 NEAR（他佔畫面高度六成），左半邊（河、楊捷睿）是 RIVER；不讓自動取景追著飛走的東西跑。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 晚上的森林：深藍的天、月亮星星、暗綠的草地 */
const BG = { top: '#18215C', bottom: '#4B5BA6', floor: '#3E5E46', scenery: 'night' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 引擎把 34 以下的角色放大（castScale）：地上的以腳底為準，這是畫出來的大小 */
const E = (size: number) => size * castScale(size)
/** 要畫出來 eff 那麼大的 float 小東西，劇本要寫多大 */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的道具（內容的底在圖的 v 0.961）：底部落在 p（再往下沉 sink）時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number, sink = 0): Vec => ({ x: r1(p.x), y: r1(p.y + sink - 0.461 * d) })

// —— 大腳怪
const S = 36
const G = gy(S)
const BX = 131
/** 第一頁他睡在樹下的位置 */
const SLEEPX = BX - 4
const B = (pose: string) => `hero:bigfoot/${pose}`
const bs = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'bf', do: 'swap', emoji: B(pose), ...more })
const bf = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'bf', emoji: B(pose), x: BX, y: G, size: S, ...more })
/** 大腳怪圖上 (u, v) 那一點在舞台上的位置（他站在 x、y；flip 時左右反過來） */
const on = (x: number, y: number, u: number, v: number, flip = false): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(y + (v - 0.5) * S) })
/** 頭頂（燕子窩放的地方）：各姿勢量過切好的圖 */
const TOP: Record<string, [number, number]> = { hide: [0.54, 0.1], surprised: [0.54, 0.05], blush: [0.52, 0.05], scared: [0.54, 0.05] }
const headTop = (pose: string, x = BX) => on(x, G, ...TOP[pose])
/** 踮腳偷偷走：一步一小跳（自己寫步伐，引擎就不另外踩） */
const tiptoe = (t0: number, x0: number, x1: number, steps: number, gap = 0.3): Move[] => Array.from({ length: steps }, (_, i): Move[] => [
  { at: r1(t0 + i * gap), actor: 'bf', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / steps), y: G }, dur: r1(gap - 0.02) },
  { at: r1(t0 + i * gap), actor: 'bf', do: 'hop', amount: 2, dur: r1(gap - 0.02) },
]).flat()

// —— 營地（由左到右）
const RX = 24
const RS = 40
const TX = 138
const TS = 60
const FX = 76
const FS = 13
const MX = 90
const MS = 26
/** 後排（帳篷、營火）的腳底往上提一點，看起來在後面 */
const BACK = 4
const river = (): Actor => ({ id: 'river', emoji: 'prop:river', x: RX, y: gy(RS), size: RS })
const tree = (): Actor => ({ id: 'tree', emoji: 'prop:tree', x: TX, y: gy(TS), size: TS, tint: 'brightness(0.8)' })
const tent = (): Actor => ({ id: 'tent', emoji: 'prop:tent', x: MX, y: gy(MS) - BACK, size: MS })
const fire = (emoji = 'prop:campfire'): Actor => ({ id: 'fire', emoji, x: FX, y: gy(FS) - BACK, size: FS })

// —— 燕子窩（在大樹樹冠的左下角）、貓頭鷹（樹冠右上）
const ND = 13
const NS = sizeFor(ND)
const NEST_HOME = seat({ x: 120, y: 41 }, ND)
const nest = (more: Partial<Actor> = {}): Actor => ({ id: 'nest', emoji: 'prop:nest', ...NEST_HOME, size: NS, float: true, ...more })
/** 窩坐在某個姿勢的頭頂 */
const nestOn = (pose: string, x = BX) => seat(headTop(pose, x), ND, 2.5)
const OD = 12
const OWL: Vec = { x: 142, y: 32 }
const owl = (emoji = 'prop:owl'): Actor => ({ id: 'owl', emoji, ...OWL, size: sizeFor(OD), float: true })

// —— 一家人：楊捷睿（最左邊、河旁邊）、爸爸（大腳怪左邊），都趴在睡袋裡；媽媽在帳篷裡（mom 平常藏著，出來時站在帳篷前面）
const YS = 20
const YX = 58
const YE = E(YS)
const DS = 28
const DX = 101
const DY = gy(DS)
const DE = E(DS)
const MOMS = 26
const MOMX = 82
const MOMY = gy(MOMS)
const BAG = 'prop:sleeping-bag'
/** 睡袋的袋口（圖的 u 0.04）放在肩膀（趴著的人圖的 u 0.45），袋子往腳那邊蓋過去 */
const bagFor = (x: number, e: number, bagS: number): number => r1(x + (0.45 - 0.5) * e + 0.46 * E(bagS))
const YBS = 19
const DBS = 16
const yang = (): Actor => ({ id: 'yang', emoji: 'hero:yang/sleep', x: YX, y: gy(YS), size: YS })
const ybag = (): Actor => ({ id: 'ybag', emoji: BAG, x: bagFor(YX, YE, YBS), y: gy(YBS), size: YBS, tint: 'hue-rotate(45deg) brightness(1.15)' })
const dad = (pose = 'sleep', more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: `hero:eric/${pose}`, x: DX, y: DY, size: DS, ...more })
const dbag = (more: Partial<Actor> = {}): Actor => ({ id: 'dbag', emoji: BAG, x: bagFor(DX, DE, DBS), y: gy(DBS), size: DBS, ...more })
/** 爸爸站起來時套在腳上的睡袋：另一個小一點的睡袋轉直（袋口朝上），float、以中心轉 */
const SACK_D = 21
const SACK_S = sizeFor(SACK_D)
/** 直立的睡袋：圖的中心要放在哪裡，袋子才剛好套住站在 x 的爸爸的腿（轉 90 度後，內容在圖中心左邊 0.28 × 大小） */
const sackAt = (x: number): Vec => ({ x: r1(x + 0.28 * SACK_D), y: r1(78.5 - 0.46 * SACK_D) })
const sack = (): Actor => ({ id: 'sack', emoji: BAG, ...sackAt(DX), size: SACK_S, float: true, pivot: 'center', hidden: true })
const SACK_UP: Move = { at: 0, actor: 'sack', do: 'rotateTo', amount: 90, dur: 0 }
const mom = (pose = 'surprised', more: Partial<Actor> = {}): Actor => ({ id: 'mom', emoji: `hero:three/${pose}`, x: MOMX, y: MOMY, size: MOMS, hidden: true, ...more })

/** 一整個營地（陣列順序＝前後：河、樹、窩、貓頭鷹、帳篷、營火在最後面，大腳怪走在睡覺的人後面）。
 * water：同一張河的圖再疊一層在大腳怪前面（喝水、打嗝那兩頁他坐在河裡，水蓋住下半身；河被喝淺時兩層一起壓扁） */
const camp = (hero: Actor, o: { dad?: Actor; mom?: Actor; nest?: Actor; owl?: Actor; fire?: Actor; extra?: Actor[]; front?: Actor[]; water?: Partial<Actor> } = {}): Actor[] => [
  river(), tree(), o.nest ?? nest(), o.owl ?? owl(), tent(), o.fire ?? fire(), o.mom ?? mom(), ...(o.extra ?? []),
  hero, yang(), ybag(), o.dad ?? dad(), dbag(), sack(), ...(o.water ? [{ ...river(), id: 'water', y: gy(RS) + WATER_DY, ...o.water }] : []), ...(o.front ?? []),
]

/** 睡著的人一起一伏（壓扁一點點再回來） */
const breathe = (id: string, t0: number, t1: number, period = 1.3, amount = 0.05): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.3; at = r1(at + period)) out.push({ at: r1(at), actor: id, do: 'squash', amount, dur: r1(Math.min(period * 0.8, t1 - at)) })
  return out
}
/** 營火一閃一閃 */
const flicker = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.2; at = r1(at + 0.45), i++) out.push({ at, actor: 'fire', do: 'squash', amount: i % 2 ? -0.08 : 0.05, dur: 0.4 })
  return out
}
/** 睡著的一家人＋貓頭鷹：呼吸、zzz（t0～t1 整段都在動） */
const sleepers = (t0: number, t1: number, who: { yang?: boolean; dad?: boolean; tent?: boolean; owl?: boolean } = {}) => {
  const w = { yang: true, dad: true, tent: true, owl: true, ...who }
  const moves: Move[] = [
    ...(w.yang ? [...breathe('yang', t0, t1, 1.4), ...breathe('ybag', t0, t1, 1.4)] : []),
    ...(w.dad ? [...breathe('dad', r1(t0 + 0.4), t1, 1.25), ...breathe('dbag', r1(t0 + 0.4), t1, 1.25)] : []),
    ...(w.tent ? breathe('tent', r1(t0 + 0.2), t1, 1.6, 0.03) : []),
    ...(w.owl ? breathe('owl', r1(t0 + 0.7), t1, 1.5, 0.06) : []),
  ]
  const d = r1(t1 - t0)
  const fx: Fx[] = [
    ...(w.yang ? [{ at: t0, kind: 'zzz', actor: 'yang', dx: -6, dy: 4, dur: d } as Fx] : []),
    ...(w.dad ? [{ at: r1(t0 + 0.3), kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: r1(d - 0.3) } as Fx] : []),
    ...(w.tent ? [{ at: r1(t0 + 0.6), kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: r1(d - 0.6) } as Fx] : []),
    ...(w.owl ? [{ at: r1(t0 + 0.9), kind: 'zzz', actor: 'owl', dx: -3, dy: 2, scale: 0.7, dur: r1(d - 0.9) } as Fx] : []),
  ]
  return { moves, fx }
}
/** 大腳一踩：咚！整個營地跳起來 */
const thump = (at: number, power: number, x = BX): { moves: Move[]; fx: Fx[]; camera: Cam[]; cues: Cue[] } => ({
  moves: [
    { at, actor: 'bf', do: 'squash', amount: r1(0.18 * power), dur: 0.3 },
    // 整個營地被震得離地跳起來（第二步更高）
    ...['tent', 'fire', 'dad', 'dbag', 'yang', 'ybag'].map((actor, i): Move => ({ at: r1(at + 0.03 * (i % 3)), actor, do: 'hop', amount: r1(5 * power), dur: 0.4 })),
    { at, actor: 'nest', do: 'hop', amount: r1(5 * power), dur: 0.4 },
    { at: r1(at + 0.03), actor: 'owl', do: 'hop', amount: r1(4 * power), dur: 0.4 },
    { at, actor: 'tree', do: 'shake', amount: r1(1 * power), dur: 0.5 },
  ],
  fx: [
    { at, kind: 'puff', ...on(x, G, 0.3, 0.97), scale: r1(1.2 * power), dur: 0.6 },
    { at, kind: 'puff', ...on(x, G, 0.72, 0.97), scale: r1(1.2 * power), dur: 0.6 },
    // 腳下一圈衝擊：💥 加一圈 💫
    { at, kind: 'burst', ...on(x, G, 0.5, 0.95), emoji: '💥', n: 1, scale: r1(1.1 * power), dur: 0.35 },
    { at: r1(at + 0.05), kind: 'burst', ...on(x, G, 0.5, 0.9), emoji: '💫', n: Math.round(4 * power), scale: 0.8, dur: 0.6 },
    { at: r1(at + 0.05), kind: 'burst', x: FX, y: 56, emoji: '✨', n: 6, scale: 0.7, dur: 0.6 },
  ],
  camera: [{ at, dur: 0.45, do: 'shake', amount: r1(1.5 * power) }],
  cues: [{ at, sfx: 'bonk' }, { at: r1(at + 0.08), sfx: 'rumble' }],
})

/** 爸爸套著睡袋跳起來（站在 DX，姿勢 pose）／躺回睡袋裡 */
const dadUp = (at: number, pose: string): Move[] => [
  { at, actor: 'dbag', do: 'vanish', dur: 0.06 },
  { at, actor: 'dad', do: 'swap', emoji: `hero:eric/${pose}` },
  { at, actor: 'sack', do: 'moveTo', to: sackAt(DX), dur: 0.01 },
  { at, actor: 'sack', do: 'pop', dur: 0.12 },
  { at, actor: 'dad', do: 'hop', amount: 5, dur: 0.3 },
  { at, actor: 'sack', do: 'hop', amount: 5, dur: 0.3 },
]
const dadDown = (at: number): Move[] => [
  { at, actor: 'dad', do: 'swap', emoji: 'hero:eric/sleep' },
  { at, actor: 'sack', do: 'vanish', dur: 0.06 },
  { at, actor: 'dbag', do: 'pop', dur: 0.15 },
  { at: r1(at + 0.12), actor: 'dad', do: 'squash', amount: 0.12, dur: 0.25 },
]
/** 媽媽拉開帳篷跳出來（站在帳篷前面 MOMX）／縮回帳篷（藏起來以後回到 MOMX 等下一次） */
const momOut = (at: number, pose: string): Move[] => [
  { at: r1(at - 0.25), actor: 'tent', do: 'shake', amount: 0.7, dur: 0.3 },
  { at, actor: 'mom', do: 'swap', emoji: `hero:three/${pose}` },
  { at, actor: 'mom', do: 'pop', dur: 0.25 },
  { at, actor: 'mom', do: 'hop', amount: 4, dur: 0.3 },
]
const momIn = (at: number): Move[] => [
  { at, actor: 'mom', do: 'moveTo', to: { x: MX, y: MOMY }, dur: 0.35 },
  { at: r1(at + 0.25), actor: 'mom', do: 'vanish', dur: 0.2 },
  { at: r1(at + 0.5), actor: 'mom', do: 'moveTo', to: { x: MOMX, y: MOMY }, dur: 0.01 },
  { at: r1(at + 0.5), actor: 'tent', do: 'shake', amount: 0.6, dur: 0.3 },
]
/** 河邊：倒立走到這裡翻下來站好（河的右岸）；喝水時再跳進河裡（SWIMX） */
const DRINKX = 34
/** 喝水：每一口肚子寬一點（stretchTo 累乘），喝 8 口；下一頁一開始就是這麼寬，打嗝時換成圓肚子的 burp 再縮回來 */
const BELLY_STEP = 1.02
const BELLY = +(BELLY_STEP ** 8).toFixed(4)
/** 河被喝得越來越淺：每一下壓扁一點（stretchTo 累乘），喝 4 下；下一頁一開始就是這麼扁 */
const RIVER_STEP = 1.09
/** 喝水時整隻也一口一口變大一點（scaleTo 累乘，跟 BELLY_STEP 一樣：高度不變、只有變寬），8 口 */
const FAT_STEP = BELLY_STEP
const FAT = +(FAT_STEP ** 8).toFixed(4)
/** 疊在前面那層河往下放一點：只蓋到他的膝蓋（像坐在淺淺的河裡），河被喝淺時看得到水位往下降 */
const WATER_DY = 7
/** 他跳進河裡、坐在水裡喝的位置 */
const SWIMX = 28
const RIVER_LOW = +(RIVER_STEP ** 4).toFixed(4)

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
/** 營地右半邊：大腳怪、爸爸、媽媽的帳篷、大樹（等著的時候一律是這個） */
const NEAR: Frame = { z: 1.6, c: { x: 98, y: 51 } }
/** 營地左半邊：河、楊捷睿、營火、帳篷 */
const RIVER: Frame = { z: 1.6, c: { x: 62, y: 51 } }
/** 第一格：睡在河邊的楊捷睿（近） */
const YANGF: Frame = { z: 2.2, c: { x: 58, y: 58 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START = frame(-0.3, 0, NEAR)

const scenes: Scenes = {
  // 晚上，天好黑。大家都睡了。——鏡頭從河邊、楊捷睿、營火、媽媽的帳篷一路滑到右邊，爸爸在睡袋裡、貓頭鷹在樹上，都在冒 zzz；
  // 最後停在樹下側躺打呼的大腳怪（頭朝樹、大腳朝營地）。他的大腳動一動、翻個身醒來，吐著舌頭摸喉嚨：好渴
  night: (() => {
    const z = sleepers(0, 7.0)
    return scene({
      duration: 7.0,
      bg: BG,
      actors: camp(bf('sleep', { x: SLEEPX, flip: true })),
      moves: [
        ...z.moves,
        ...flicker(0.1, 7.0),
        ...breathe('bf', 0.2, 4.4, 1.1, 0.07),
        // 大腳動一動
        { at: 3.7, actor: 'bf', do: 'tilt', amount: -3, dur: 0.4 },
        { at: 4.3, actor: 'bf', do: 'shake', amount: 0.5, dur: 0.35 },
        // 醒來：好渴
        bs(4.75, 'thirsty'),
        { at: 4.75, actor: 'bf', do: 'flip' },
        { at: 4.75, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 },
        { at: 5.3, actor: 'bf', do: 'squash', amount: -0.08, dur: 0.35 },
        { at: 5.75, actor: 'bf', do: 'squash', amount: -0.08, dur: 0.35 },
        { at: 6.2, actor: 'bf', do: 'tilt', amount: -5, dur: 0.5 },
      ],
      fx: [
        ...z.fx,
        { at: 0.2, kind: 'zzz', actor: 'bf', dx: 4, dy: 8, dur: 4.4 },
        ...[0.7, 1.9, 3.1].map((at): Fx => ({ at, kind: 'burst', x: FX, y: 57, emoji: '✨', n: 3, scale: 0.5, dur: 0.6 })),
        { at: 4.8, kind: 'sweat', actor: 'bf', dur: 0.7 },
        { at: 5.3, kind: 'bubble', actor: 'bf', emoji: '💧', dx: -24, dur: 1.6 },
      ],
      camera: [frame(-0.3, 0, YANGF), frame(1.3, 1.4, RIVER), frame(2.9, 1.5, NEAR)],
      cues: [
        { at: 0.4, say: '晚上，天好黑。大家都睡了。' },
        { at: 1.0, sfx: 'crack' },
        { at: 2.2, sfx: 'blip' },
        { at: 4.75, sfx: 'boing' },
        { at: 5.3, sfx: 'hic' },
        { at: 6.0, sfx: 'gulp' },
      ],
    })
  })(),

  // 大腳怪想喝水。他的腳好大！——他對你比「噓」，踮起大腳走一步……咚！整個營地都跳起來；他僵住不敢動，再試一次——咚！更大聲，
  // 他趕快蹲下來遮住眼睛（只藏得住頭，大腳露在外面，W1）；帳篷動了一下，有人要起來了
  step: (() => {
    const z = sleepers(0, 5.9)
    /** 第一步踩在 X1、第二步 X2；第二下嚇得跳回樹下（BX）蹲好 */
    const X1 = SLEEPX - 3
    const X2 = SLEEPX - 6
    const k1 = thump(2.0, 1.3, X1)
    const k2 = thump(4.5, 2, X2)
    return scene({
      duration: 5.9,
      bg: BG,
      actors: camp(bf('thirsty', { x: SLEEPX })),
      moves: [
        ...z.moves,
        ...flicker(0.1, 5.9),
        bs(0.2, 'shh'),
        { at: 0.2, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.6, actor: 'bf', do: 'tilt', amount: -4, dur: 0.4 },
        // 踮起大腳，小心地走一步……
        bs(1.05, 'tiptoe'),
        { at: 1.1, actor: 'bf', do: 'squash', amount: -0.1, dur: 0.35 },
        { at: 1.15, actor: 'bf', do: 'moveTo', to: { x: X1, y: G }, dur: 0.85, ease: 'inOut' },
        { at: 1.15, actor: 'bf', do: 'hop', amount: 4, dur: 0.85 },
        // 咚！
        ...k1.moves,
        bs(2.15, 'freeze'),
        { at: 2.5, actor: 'bf', do: 'shake', amount: 0.4, dur: 0.6 },
        { at: 2.7, actor: 'dbag', do: 'shake', amount: 0.5, dur: 0.3 },
        { at: 2.7, actor: 'dad', do: 'shake', amount: 0.5, dur: 0.3 },
        // 噓……再試一次
        bs(3.25, 'shh'),
        { at: 3.3, actor: 'bf', do: 'tilt', amount: 4, dur: 0.4 },
        bs(3.85, 'tiptoe'),
        { at: 3.9, actor: 'bf', do: 'squash', amount: -0.12, dur: 0.4 },
        { at: 4.0, actor: 'bf', do: 'hop', amount: 3, dur: 0.5 },
        { at: 4.0, actor: 'bf', do: 'moveTo', to: { x: X2, y: G }, dur: 0.5 },
        // 咚！！更大聲：趕快蹲下來遮住眼睛
        ...k2.moves,
        bs(4.6, 'hide'),
        { at: 4.6, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, arc: 4, dur: 0.3, ease: 'out' },
        // 從指縫偷看一眼：帳篷在動！趕快再遮回去、發抖
        bs(5.0, 'surprised'),
        { at: 5.0, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 4.95, actor: 'tent', do: 'shake', amount: 0.6, dur: 0.35 },
        bs(5.3, 'hide'),
        { at: 5.3, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: 5.5, actor: 'dbag', do: 'shake', amount: 0.5, dur: 0.3 },
        { at: 5.55, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.35 },
      ],
      fx: [
        ...z.fx,
        ...k1.fx,
        ...k2.fx,
        { at: 2.2, kind: 'pop', actor: 'bf', emoji: '❗', dx: -16, dur: 0.6 },
        { at: 2.4, kind: 'sweat', actor: 'bf', dur: 0.8 },
        { at: 4.6, kind: 'pop', actor: 'bf', emoji: '‼️', dx: -18, dur: 0.7 },
        { at: 5.05, kind: 'pop', actor: 'bf', emoji: '❗', dx: -16, dur: 0.3 },
        { at: 5.35, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.55 },
        { at: 4.55, kind: 'rain', x: 121, y: 30, emoji: '🍃', n: 4, dur: 1.0 },
      ],
      camera: [START, ...k1.camera, ...k2.camera, { at: 4.5, dur: 0.35, do: 'punch', amount: 0.05, to: on(BX, G, 0.5, 0.8) }],
      cues: [
        { at: 0.2, sfx: 'blip' },
        { at: 0.3, say: '大腳怪想喝水。他的腳好大！' },
        ...k1.cues,
        { at: 3.25, sfx: 'blip' },
        ...k2.cues,
        { at: 4.95, sfx: 'slide' },
      ],
    })
  })(),

  // 是爸爸！爸爸睡在大腳上！——爸爸閉著眼睛站起來（夢遊），連人帶睡袋一跳一跳跳過來，咚一聲把大腳怪的大腳當枕頭睡下去；
  // 大腳怪嚇得發抖、腳趾癢得動來動去，爸爸打呼、夢到漢堡；睡飽了又站起來，一跳一跳跳回去躺好（回到 W1）
  'wake:爸': (() => {
    const z = sleepers(0, 7.4, { dad: false })
    /** 枕頭：大腳怪 hide 的左腳底（圖的 u 0.3、v 0.77）；爸爸翻過來（頭在右）躺，頭（圖的 u 0.27）靠在上面 */
    const SOLE = on(BX, G, 0.3, 0.77)
    const PILLOW: Vec = { x: r1(SOLE.x - (0.5 - 0.27) * DE), y: r1(DY - 2.5) }
    /** 套著睡袋一跳一跳：dad 和 sack 一起移、一起跳 */
    const hopTo = (at: number, x: number, dur = 0.34): Move[] => [
      { at, actor: 'dad', do: 'moveTo', to: { x, y: DY }, dur },
      { at, actor: 'dad', do: 'hop', amount: 5, dur },
      { at, actor: 'sack', do: 'moveTo', to: sackAt(x), dur },
      { at, actor: 'sack', do: 'hop', amount: 5, dur },
    ]
    /** 躺在枕頭上時，睡袋橫著（翻過來，袋口在右）蓋在身上：袋口對著翻過來的肩膀（圖的 u 0.45） */
    const LIE_SACK: Vec = { x: r1(PILLOW.x + 0.05 * DE - 0.46 * SACK_D), y: r1(78.5 - 0.46 * SACK_D) }
    const X1 = 101.5
    const X2 = 107
    const X3 = 112
    /** 站起來（套著直立的睡袋）／躺下去（睡袋轉回來橫的蓋在身上） */
    const standUp = (at: number, x: number): Move[] => [
      { at, actor: 'dad', do: 'swap', emoji: 'hero:eric/doze' },
      { at, actor: 'dad', do: 'moveTo', to: { x, y: DY }, dur: 0.01 },
      { at, actor: 'sack', do: 'moveTo', to: sackAt(x), dur: 0.01 },
      { at, actor: 'sack', do: 'pop', dur: 0.12 },
    ]
    return scene({
      duration: 7.4,
      bg: BG,
      actors: camp(bf('hide'), { front: [] }),
      moves: [
        SACK_UP,
        ...z.moves,
        ...flicker(0.1, 7.4),
        // 睡袋動一動……爸爸閉著眼睛站起來（睡袋還套在腳上）
        { at: 0.1, actor: 'dbag', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 0.1, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 0.45, actor: 'dbag', do: 'vanish', dur: 0.06 },
        ...standUp(0.45, DX),
        { at: 0.45, actor: 'dad', do: 'flip' },
        { at: 0.45, actor: 'dad', do: 'squash', amount: -0.12, dur: 0.3 },
        { at: 0.75, actor: 'dad', do: 'tilt', amount: 7, dur: 0.5 },
        { at: 0.6, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.5 },
        // 一跳、一跳、一跳
        ...hopTo(1.15, X1),
        ...hopTo(1.55, X2),
        ...hopTo(1.95, X3),
        { at: 2.3, actor: 'dad', do: 'tilt', amount: -6, dur: 0.3 },
        // 咚！把大腳當枕頭睡下去
        { at: 2.6, actor: 'dad', do: 'swap', emoji: 'hero:eric/sleep' },
        { at: 2.6, actor: 'dad', do: 'moveTo', to: PILLOW, dur: 0.2, ease: 'in' },
        // 睡袋跟著倒下來，橫著蓋在身上（袋口在右邊、頭那邊）
        { at: 2.6, actor: 'sack', do: 'rotateTo', amount: -90, dur: 0.2, ease: 'in' },
        { at: 2.6, actor: 'sack', do: 'flip' },
        { at: 2.6, actor: 'sack', do: 'moveTo', to: LIE_SACK, dur: 0.2, ease: 'in' },
        { at: 2.8, actor: 'sack', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 2.8, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: 2.8, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.25 },
        // 大腳怪嚇得發抖；爸爸打呼
        { at: 3.15, actor: 'bf', do: 'shake', amount: 0.9, dur: 0.6 },
        ...breathe('dad', 3.3, 6.0, 0.9, 0.1),
        // 腳趾好癢：腳動一下，爸爸跟著彈一下，還在睡
        { at: 4.3, actor: 'bf', do: 'tilt', amount: 4, dur: 0.3 },
        { at: 4.32, actor: 'dad', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 4.9, actor: 'bf', do: 'tilt', amount: -4, dur: 0.3 },
        { at: 4.92, actor: 'dad', do: 'hop', amount: 2.5, dur: 0.3 },
        // 睡飽了：站起來，一跳一跳跳回去
        { at: 5.45, actor: 'dad', do: 'swap', emoji: 'hero:eric/doze' },
        { at: 5.45, actor: 'dad', do: 'moveTo', to: { x: X3 + 2, y: DY }, dur: 0.01 },
        { at: 5.45, actor: 'dad', do: 'flip' },
        { at: 5.45, actor: 'sack', do: 'rotateTo', amount: 90, dur: 0.15 },
        { at: 5.45, actor: 'sack', do: 'flip' },
        { at: 5.45, actor: 'sack', do: 'moveTo', to: sackAt(X3 + 2), dur: 0.15 },
        ...hopTo(5.75, X2 - 2, 0.3),
        ...hopTo(6.1, DX + 2, 0.3),
        { at: 6.5, actor: 'dad', do: 'swap', emoji: 'hero:eric/sleep' },
        { at: 6.5, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.12 },
        { at: 6.5, actor: 'sack', do: 'vanish', dur: 0.06 },
        { at: 6.5, actor: 'dbag', do: 'pop', dur: 0.15 },
        { at: 6.62, actor: 'dad', do: 'squash', amount: 0.12, dur: 0.25 },
        // 呼：大腳怪鬆一口氣
        { at: 6.75, actor: 'bf', do: 'squash', amount: 0.1, dur: 0.4 },
        { at: 7.1, actor: 'bf', do: 'shake', amount: 0.3, dur: 0.25 },
      ],
      fx: [
        ...z.fx,
        { at: 0.5, kind: 'zzz', actor: 'dad', dx: -10, dy: 2, dur: 2.1 },
        { at: 0.7, kind: 'pop', actor: 'bf', emoji: '😱', dx: -18, dy: 6, dur: 0.7 },
        { at: 1.5, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.8 },
        { at: 2.8, kind: 'burst', ...SOLE, emoji: '💫', n: 4, scale: 0.6, dur: 0.5 },
        { at: 3.0, kind: 'zzz', actor: 'dad', dx: 4, dy: -2, scale: 1.4, dur: 2.4 },
        { at: 3.5, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.8 },
        { at: 3.9, kind: 'bubble', actor: 'dad', emoji: '🍔', dx: -20, dy: 2, dur: 1.3 },
        { at: 4.3, kind: 'burst', ...on(BX, G, 0.2, 0.62), emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        { at: 4.9, kind: 'burst', ...on(BX, G, 0.2, 0.62), emoji: '💦', n: 3, scale: 0.5, dur: 0.4 },
        { at: 5.5, kind: 'zzz', actor: 'dad', dx: -10, dy: 2, dur: 1.9 },
        { at: 6.8, kind: 'pop', actor: 'bf', emoji: '😮‍💨', dx: -18, dy: 6, dur: 0.6 },
      ],
      camera: [START, { at: 2.8, dur: 0.35, do: 'punch', amount: 0.06, to: SOLE }],
      cues: [
        { at: 0.1, sfx: 'slide' },
        { at: 1.15, sfx: 'boing' },
        { at: 1.55, sfx: 'boing' },
        { at: 1.95, sfx: 'boing' },
        { at: 1.6, say: '是爸爸！爸爸睡在大腳上！' },
        { at: 2.8, sfx: 'plop' },
        { at: 3.9, sfx: 'bubble' },
        { at: 4.3, sfx: 'hic' },
        { at: 5.75, sfx: 'boing' },
        { at: 6.1, sfx: 'boing' },
        { at: 6.62, sfx: 'plop' },
      ],
    })
  })(),

  // 是媽媽！媽媽把他叫飛了！——帳篷拉鍊一響，媽媽啵一聲跳出來、叉著腰；她看到那雙大腳，吸一大口氣——「噓——！」
  // 一陣大風把大腳怪吹得飛起來、砰一聲撞到樹，坐在地上頭暈；媽媽嚇一跳，摀著嘴踮腳縮回帳篷。他爬起來踮腳走回去蹲好（回到 W1）
  'wake:媽': (() => {
    const z = sleepers(0, 5.9, { tent: false })
    /** 被吹到大樹前面 */
    const HIT = TX - 2
    return scene({
      duration: 5.9,
      bg: BG,
      actors: camp(bf('hide'), { mom: mom('angry', { flip: true }) }),
      moves: [
        ...z.moves,
        ...flicker(0.1, 5.9),
        // 拉鍊一響，媽媽跳出來，叉著腰
        { at: 0.1, actor: 'tent', do: 'shake', amount: 0.7, dur: 0.3 },
        { at: 0.35, actor: 'mom', do: 'pop', dur: 0.25 },
        { at: 0.35, actor: 'mom', do: 'hop', amount: 4, dur: 0.3 },
        { at: 0.8, actor: 'mom', do: 'tilt', amount: 5, dur: 0.35 },
        { at: 0.6, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.4 },
        // 吸一大口氣……
        { at: 1.1, actor: 'mom', do: 'swap', emoji: 'hero:three/blow' },
        { at: 1.1, actor: 'mom', do: 'squash', amount: -0.22, dur: 0.45 },
        // 噓——！大腳怪被吹得飛起來，撞到樹
        { at: 1.55, actor: 'mom', do: 'squash', amount: 0.12, dur: 0.6 },
        { at: 1.55, actor: 'mom', do: 'shake', amount: 0.5, dur: 0.6 },
        { at: 1.6, actor: 'bf', do: 'moveTo', to: { x: HIT, y: G }, arc: 9, dur: 0.5, ease: 'out' },
        { at: 1.6, actor: 'bf', do: 'tilt', amount: 14, dur: 0.5 },
        { at: 1.65, actor: 'dbag', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 1.65, actor: 'dad', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 1.7, actor: 'fire', do: 'tilt', amount: 18, dur: 0.5 },
        { at: 2.1, actor: 'tree', do: 'shake', amount: 1.2, dur: 0.4 },
        { at: 2.1, actor: 'nest', do: 'hop', amount: 3, dur: 0.3 },
        { at: 2.12, actor: 'owl', do: 'hop', amount: 3, dur: 0.3 },
        bs(2.15, 'dizzy'),
        { at: 2.15, actor: 'bf', do: 'squash', amount: 0.2, dur: 0.3 },
        // 媽媽嚇一跳：自己比他還大聲！摀著嘴
        { at: 2.45, actor: 'mom', do: 'swap', emoji: 'hero:three/surprised' },
        { at: 2.45, actor: 'mom', do: 'hop', amount: 3, dur: 0.25 },
        { at: 2.95, actor: 'mom', do: 'swap', emoji: 'hero:three/giggle' },
        { at: 3.0, actor: 'mom', do: 'shake', amount: 0.5, dur: 0.4 },
        // 踮腳縮回帳篷
        { at: 3.55, actor: 'mom', do: 'swap', emoji: 'hero:three/sneak' },
        { at: 3.55, actor: 'mom', do: 'flip' },
        { at: 3.6, actor: 'mom', do: 'moveTo', to: { x: MX, y: MOMY }, dur: 0.4 },
        { at: 3.85, actor: 'mom', do: 'vanish', dur: 0.2 },
        { at: 4.1, actor: 'mom', do: 'swap', emoji: 'hero:three/angry' },
        { at: 4.1, actor: 'mom', do: 'moveTo', to: { x: MOMX, y: MOMY }, dur: 0.01 },
        { at: 4.1, actor: 'mom', do: 'flip' },
        { at: 4.15, actor: 'tent', do: 'shake', amount: 0.6, dur: 0.3 },
        ...breathe('tent', 4.6, 5.9, 1.4, 0.03),
        // 大腳怪爬起來，踮著腳走回去蹲好
        bs(3.2, 'surprised'),
        { at: 3.2, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        bs(3.95, 'tiptoe'),
        ...tiptoe(4.0, HIT, BX, 3),
        bs(5.0, 'hide'),
        { at: 5.0, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        // 撞到的頭還在痛：揉一揉（偷偷抬頭一下又縮回去），大腳趾抖一抖
        { at: 5.25, actor: 'bf', do: 'tilt', amount: 6, dur: 0.25 },
        { at: 5.5, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 5.65, actor: 'bf', do: 'tilt', amount: -5, dur: 0.25 },
      ],
      fx: [
        ...z.fx,
        { at: 0.4, kind: 'pop', actor: 'mom', emoji: '💢', dx: -2, dur: 0.6 },
        { at: 1.55, kind: 'blow', actor: 'mom', target: 'bf', n: 6, scale: 1.6, dur: 0.75 },
        { at: 1.6, kind: 'rain', x: 104, y: 40, emoji: '🍃', n: 3, dur: 0.8 },
        { at: 2.1, kind: 'burst', x: HIT + 6, y: 50, emoji: '💥', n: 1, dur: 0.35 },
        { at: 2.15, kind: 'rain', x: 118, y: 30, emoji: '🍃', n: 5, dur: 1.0 },
        { at: 2.35, kind: 'dizzy', actor: 'bf', dy: 6, dur: 0.9 },
        { at: 2.5, kind: 'pop', actor: 'mom', emoji: '❗', dur: 0.5 },
        { at: 3.0, kind: 'sweat', actor: 'mom', dur: 0.7 },
        { at: 5.3, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.8 },
        { at: 4.4, kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: 1.5 },
        { at: 5.25, kind: 'burst', ...on(BX, G, 0.55, 0.12), emoji: '💫', n: 3, scale: 0.6, dur: 0.6 },
      ],
      camera: [START, { at: 2.1, dur: 0.35, do: 'shake', amount: 1.5 }],
      cues: [
        { at: 0.1, sfx: 'slide' },
        { at: 0.35, sfx: 'poof' },
        { at: 1.1, sfx: 'bubble' },
        { at: 1.55, sfx: 'whoosh' },
        { at: 1.6, sfx: 'deflate' },
        { at: 1.7, say: '是媽媽！媽媽把他叫飛了！' },
        { at: 2.1, sfx: 'bonk' },
        { at: 3.0, sfx: 'hic' },
        { at: 4.15, sfx: 'slide' },
        ...[4.3, 4.6, 4.9].map((at): Cue => ({ at, sfx: 'tap' })),
      ],
    })
  })(),

  // 是燕子！小燕子叫他媽媽！——樹又抖了一下，燕子窩咚一聲掉在他頭上；三隻小燕子張大嘴吱吱叫，把他當媽媽，
  // 他害羞地拿圍巾遮臉；燕媽媽飛來，把窩叼回樹上，帶著小燕子回家；他鬆一口氣，又蹲好（回到 W1）
  'wake:燕': (() => {
    const z = sleepers(0, 6.5, { owl: false })
    const SW = 15
    const SWS = sizeFor(SW)
    /** 燕媽媽停在窩的上面一點 */
    const above = (p: Vec): Vec => ({ x: r1(p.x - 2), y: r1(p.y - 8) })
    const chirp = (times: number[]): Move[] => times.map((at): Move => ({ at, actor: 'nest', do: 'hop', amount: 1.5, dur: 0.18 }))
    return scene({
      duration: 6.5,
      bg: BG,
      actors: camp(bf('hide'), {
        extra: [{ id: 'swallow', emoji: 'prop:swallow', x: -12, y: 26, size: SWS, float: true, flip: true, hidden: true }],
      }),
      moves: [
        ...z.moves,
        ...flicker(0.1, 6.5),
        ...breathe('owl', 0.3, 6.5, 1.5, 0.06),
        // 樹又抖一下……窩掉下來，咚！掉在頭上
        { at: 0.1, actor: 'tree', do: 'shake', amount: 0.8, dur: 0.35 },
        { at: 0.15, actor: 'nest', do: 'tilt', amount: -12, dur: 0.3 },
        { at: 0.45, actor: 'nest', do: 'moveTo', to: nestOn('hide'), dur: 0.35, ease: 'in' },
        { at: 0.8, actor: 'nest', do: 'squash', amount: 0.2, dur: 0.2 },
        { at: 0.8, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.3 },
        // 吱吱吱：張大嘴叫媽媽
        ...chirp([1.1, 1.35, 1.6, 1.85, 2.1]),
        // 他偷看一下（頭抬起來，窩跟著上去）
        bs(1.3, 'surprised'),
        { at: 1.3, actor: 'nest', do: 'moveTo', to: nestOn('surprised'), dur: 0.08 },
        { at: 1.7, actor: 'bf', do: 'shake', amount: 0.4, dur: 0.4 },
        { at: 1.7, actor: 'nest', do: 'shake', amount: 0.4, dur: 0.4 },
        // 被叫媽媽：害羞地拿圍巾遮臉
        bs(2.4, 'blush'),
        { at: 2.4, actor: 'nest', do: 'moveTo', to: nestOn('blush'), dur: 0.08 },
        { at: 2.6, actor: 'bf', do: 'tilt', amount: -5, dur: 0.5 },
        { at: 2.6, actor: 'nest', do: 'tilt', amount: -5, dur: 0.5 },
        ...chirp([2.8, 3.05, 3.3]),
        // 燕媽媽飛來
        { at: 3.0, actor: 'swallow', do: 'pop', dur: 0.1 },
        { at: 3.0, actor: 'swallow', do: 'moveTo', to: above(nestOn('blush')), arc: 6, dur: 0.7, ease: 'out' },
        bs(3.65, 'surprised'),
        { at: 3.65, actor: 'nest', do: 'moveTo', to: nestOn('surprised'), dur: 0.08 },
        { at: 3.75, actor: 'swallow', do: 'hop', amount: 2, dur: 0.25 },
        // 把窩叼回樹上
        { at: 4.05, actor: 'swallow', do: 'moveTo', to: above(NEST_HOME), dur: 0.7 },
        { at: 4.05, actor: 'nest', do: 'moveTo', to: NEST_HOME, dur: 0.7 },
        { at: 4.05, actor: 'swallow', do: 'hop', amount: 2, dur: 0.35 },
        { at: 4.4, actor: 'swallow', do: 'hop', amount: 2, dur: 0.35 },
        { at: 4.8, actor: 'nest', do: 'squash', amount: 0.15, dur: 0.2 },
        ...chirp([5.0, 5.25]),
        // 燕媽媽飛走
        { at: 5.3, actor: 'swallow', do: 'flip' },
        { at: 5.35, actor: 'swallow', do: 'moveTo', to: { x: 60, y: 10 }, dur: 0.7, ease: 'in' },
        { at: 6.0, actor: 'swallow', do: 'vanish', dur: 0.05 },
        // 呼……又蹲好
        bs(4.85, 'smug'),
        { at: 4.85, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        bs(5.6, 'hide'),
        { at: 5.6, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        // 從指縫偷看樹上：小燕子還在對他叫，嚇得又遮回去
        bs(5.85, 'surprised'),
        { at: 5.85, actor: 'bf', do: 'tilt', amount: 6, dur: 0.3 },
        ...chirp([5.85, 6.05]),
        bs(6.2, 'hide'),
        { at: 6.2, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.3 },
      ],
      fx: [
        ...z.fx,
        { at: 0.82, kind: 'burst', ...headTop('hide'), emoji: '💫', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.15, kind: 'burst', x: headTop('hide').x, y: 34, emoji: '🎶', n: 3, scale: 0.6, dur: 0.6 },
        { at: 1.9, kind: 'burst', x: headTop('surprised').x, y: 32, emoji: '💗', n: 3, scale: 0.6, dur: 0.6 },
        { at: 1.4, kind: 'pop', actor: 'bf', emoji: '❗', dx: -18, dur: 0.5 },
        { at: 2.5, kind: 'burst', actor: 'bf', emoji: '💗', n: 4, dy: 8, dur: 0.8 },
        { at: 3.0, kind: 'burst', x: headTop('blush').x, y: 32, emoji: '🎶', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.7, kind: 'pop', actor: 'swallow', emoji: '💢', dx: -12, dy: 8, dur: 0.6 },
        { at: 5.0, kind: 'burst', x: NEST_HOME.x, y: NEST_HOME.y - 8, emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
        { at: 5.0, kind: 'pop', actor: 'bf', emoji: '😮‍💨', dx: -18, dy: 10, dur: 0.6 },
        { at: 5.85, kind: 'burst', x: NEST_HOME.x, y: NEST_HOME.y - 8, emoji: '💗', n: 3, scale: 0.6, dur: 0.5 },
        { at: 6.2, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.3 },
        { at: 0.6, kind: 'zzz', actor: 'owl', dx: -3, dy: 2, scale: 0.7, dur: 5.9 },
      ],
      camera: [START, { at: 0.8, dur: 0.3, do: 'punch', amount: 0.05, to: headTop('hide') }],
      cues: [
        { at: 0.1, sfx: 'rumble' },
        { at: 0.8, sfx: 'plop' },
        ...[1.1, 1.6, 2.1, 2.8, 3.3, 5.85].map((at): Cue => ({ at, sfx: 'blip' })),
        { at: 1.3, say: '是燕子！小燕子叫他媽媽！' },
        { at: 3.0, sfx: 'whoosh' },
        { at: 4.05, sfx: 'whoosh' },
        { at: 4.8, sfx: 'plop' },
        { at: 5.35, sfx: 'whoosh' },
      ],
    })
  })(),

  // 他好怕。不能用腳走！——他從手指縫偷看，抱著自己發抖；抬起一隻大腳看一看，搖搖頭（這雙腳不行）；
  // 轉過來對你比「噓」，托著下巴想（W2）。鏡頭在抬腳那一下推近，想的時候退回 NEAR
  think: (() => {
    const z = sleepers(0, 6.0)
    return scene({
      duration: 6.0,
      bg: BG,
      actors: camp(bf('hide')),
      moves: [
        ...z.moves,
        ...flicker(0.1, 6.0),
        bs(0.2, 'scared'),
        { at: 0.2, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.45, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.9 },
        // 抬起大腳看一看……搖搖頭
        bs(1.45, 'sole'),
        { at: 1.5, actor: 'bf', do: 'tilt', amount: -6, dur: 0.4 },
        { at: 2.0, actor: 'bf', do: 'tilt', amount: 9, dur: 0.25 },
        { at: 2.25, actor: 'bf', do: 'tilt', amount: -9, dur: 0.25 },
        { at: 2.5, actor: 'bf', do: 'tilt', amount: 9, dur: 0.25 },
        // 噓——（對你）
        bs(2.95, 'shh'),
        { at: 2.95, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.3, actor: 'bf', do: 'tilt', amount: 4, dur: 0.4 },
        // 托著下巴想
        bs(3.95, 'ponder'),
        { at: 4.5, actor: 'bf', do: 'tilt', amount: 5, dur: 0.5 },
        { at: 5.2, actor: 'bf', do: 'tilt', amount: -4, dur: 0.5 },
      ],
      fx: [
        ...z.fx,
        { at: 0.3, kind: 'sweat', actor: 'bf', dur: 0.8 },
        { at: 0.5, kind: 'pop', actor: 'bf', emoji: '😖', dx: -18, dur: 0.8 },
        { at: 1.55, kind: 'burst', ...on(BX, G, 0.25, 0.4), emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.0, kind: 'pop', ...on(BX, G, 0.25, 0.3), emoji: '❌', scale: 1.2, dur: 0.8 },
        { at: 4.0, kind: 'bubble', actor: 'bf', emoji: '❓', dx: -24, dur: 1.9 },
      ],
      camera: [START, frame(1.3, 0.5, { z: 1.85, c: { x: 103, y: 53 } }), frame(3.4, 0.8, NEAR)],
      cues: [
        { at: 0.2, sfx: 'hic' },
        { at: 0.35, say: '他好怕。不能用腳走！' },
        { at: 1.45, sfx: 'blip' },
        { at: 2.0, sfx: 'bonk' },
        { at: 2.95, sfx: 'slide' },
        { at: 4.0, sfx: 'bubble' },
      ],
    })
  })(),

  // 是手！手好小，大家都在睡。——💡！他一個翻身倒立起來，用小小的手走路，一點聲音都沒有；一雙大腳在天上晃，
  // 經過爸爸、媽媽的帳篷，走到營火上面差點倒下去，晃回來；經過楊捷睿，一路走到河邊，翻下來站好，對你比「噓」（往下走）
  'walk:手': (() => {
    const z = sleepers(0, 7.6)
    const T0 = 1.1
    const T1 = 6.1
    /** 他在 t 時的位置（等速往左走） */
    const xAt = (t: number) => r1(BX - 2 + ((DRINKX - BX + 2) * (t - T0)) / (T1 - T0))
    /** 倒立走的那條路：比地面高一點（在睡覺的人後面） */
    const LANE = r1(G - 7)
    return scene({
      duration: 7.6,
      bg: BG,
      actors: camp(bf('ponder')),
      moves: [
        ...z.moves,
        ...flicker(0.1, 7.6),
        { at: 0.1, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        // 一個翻身，倒立
        { at: 0.4, actor: 'bf', do: 'squash', amount: 0.2, dur: 0.25 },
        bs(0.65, 'handstand'),
        { at: 0.65, actor: 'bf', do: 'hop', amount: 7, dur: 0.4 },
        { at: 0.65, actor: 'bf', do: 'spin', times: 1, dur: 0.4, pivot: 'center' },
        // 用手走：一路往左（走在睡覺的人後面一點，臉不會疊在爸爸、楊捷睿的臉上）
        { at: 0.95, actor: 'bf', do: 'moveTo', to: { x: BX - 2, y: LANE }, dur: 0.15 },
        { at: T0, actor: 'bf', do: 'moveTo', to: { x: DRINKX, y: LANE }, dur: r1(T1 - T0), ease: 'linear' },
        // 大腳在天上晃
        ...[1.3, 1.8, 2.3, 2.8, 3.3, 3.8].map((at, i): Move => ({ at, actor: 'bf', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.45 })),
        // 走到營火上面：差點倒下去
        { at: 4.25, actor: 'bf', do: 'tilt', amount: -16, dur: 0.4 },
        { at: 4.65, actor: 'bf', do: 'tilt', amount: 14, dur: 0.4 },
        ...[5.15, 5.65].map((at, i): Move => ({ at, actor: 'bf', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.45 })),
        // 到河邊：翻下來站好
        { at: 6.1, actor: 'bf', do: 'moveTo', to: { x: DRINKX, y: G }, dur: 0.4 },
        { at: 6.1, actor: 'bf', do: 'hop', amount: 7, dur: 0.4 },
        { at: 6.1, actor: 'bf', do: 'spin', times: -1, dur: 0.4, pivot: 'center' },
        bs(6.3, 'happy'),
        bs(6.8, 'shh'),
        { at: 6.8, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 7.2, actor: 'bf', do: 'tilt', amount: 4, dur: 0.35 },
      ],
      fx: [
        ...z.fx,
        { at: 0.1, kind: 'pop', actor: 'bf', emoji: '💡', dx: -18, scale: 1.2, dur: 0.6 },
        { at: 0.7, kind: 'burst', actor: 'bf', emoji: '✨', n: 6, dy: 6, dur: 0.6 },
        { at: 4.3, kind: 'sweat', actor: 'bf', dy: 14, dur: 0.7 },
        { at: 4.25, kind: 'pop', x: xAt(4.3), y: 40, emoji: '❗', dur: 0.5 },
        { at: 6.35, kind: 'burst', actor: 'bf', emoji: '✨', n: 6, dur: 0.6 },
        { at: 6.4, kind: 'burst', x: 22, y: 66, emoji: '💧', n: 4, scale: 0.7, dur: 0.6 },
      ],
      camera: [START, frame(1.6, 2.4, { z: 1.6, c: { x: 82, y: 51 } }), frame(4.0, 2.2, RIVER)],
      cues: [
        { at: 0.1, sfx: 'blip' },
        { at: 0.65, sfx: 'whoosh' },
        { at: 1.2, say: '是手！手好小，大家都在睡。' },
        { at: 4.25, sfx: 'slide' },
        { at: 6.1, sfx: 'whoosh' },
        { at: 6.5, sfx: 'plop' },
        { at: 6.8, sfx: 'blip' },
      ],
    })
  })(),

  // 是膝！膝好紅！他大叫了！——他跪下來用膝蓋走：叩、叩、叩，一步比一步痛、臉越來越紅；憋住……憋不住：「啊——！」
  // 爸爸連人帶睡袋跳起來、媽媽從帳篷跳出來，他一溜煙衝回原地躲好；爸爸媽媽東看西看、打個哈欠又睡了，他偷偷站起來想（回到 W2）
  'walk:膝': (() => {
    const z = sleepers(0, 6.7, { dad: false, tent: false })
    const steps = [0.55, 1.05, 1.55]
    const KX = BX - 15
    return scene({
      duration: 6.7,
      bg: BG,
      actors: camp(bf('ponder'), { mom: mom('surprised', { flip: true }) }),
      moves: [
        SACK_UP,
        ...z.moves,
        ...flicker(0.1, 6.7),
        ...breathe('dad', 0.2, 2.6, 1.25),
        ...breathe('dbag', 0.2, 2.6, 1.25),
        ...breathe('tent', 0.2, 2.4, 1.5, 0.03),
        // 跪下來，用膝蓋走：叩、叩、叩
        bs(0.15, 'kneel'),
        { at: 0.15, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        ...steps.flatMap((at, i): Move[] => [
          { at, actor: 'bf', do: 'moveTo', to: { x: BX - 5 * (i + 1), y: G }, dur: 0.3 },
          { at, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.3 },
          { at: r1(at + 0.3), actor: 'bf', do: 'shake', amount: 0.3 + 0.3 * i, dur: 0.3 },
        ]),
        // 憋住……
        { at: 2.0, actor: 'bf', do: 'squash', amount: -0.15, dur: 0.45 },
        { at: 2.0, actor: 'bf', do: 'shake', amount: 1.2, dur: 0.45 },
        // 啊——！
        bs(2.5, 'cry'),
        { at: 2.5, actor: 'bf', do: 'hop', amount: 6, dur: 0.35 },
        // 大家都跳起來了
        ...dadUp(2.65, 'surprised'),
        { at: 2.65, actor: 'dad', do: 'flip' },
        ...momOut(2.75, 'surprised'),
        { at: 2.6, actor: 'tree', do: 'shake', amount: 0.8, dur: 0.35 },
        { at: 2.62, actor: 'nest', do: 'hop', amount: 3, dur: 0.3 },
        { at: 2.65, actor: 'owl', do: 'hop', amount: 3, dur: 0.3 },
        { at: 2.6, actor: 'yang', do: 'hop', amount: 2, dur: 0.25 },
        { at: 2.6, actor: 'ybag', do: 'hop', amount: 2, dur: 0.25 },
        // 一溜煙衝回原地躲好
        bs(2.85, 'hide'),
        { at: 2.85, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.25, ease: 'out' },
        { at: 3.35, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.6 },
        // 爸爸媽媽東看西看……打個哈欠，又睡了
        { at: 3.4, actor: 'dad', do: 'flip' },
        { at: 3.55, actor: 'mom', do: 'flip' },
        { at: 3.9, actor: 'dad', do: 'flip' },
        { at: 4.1, actor: 'mom', do: 'flip' },
        { at: 4.3, actor: 'dad', do: 'swap', emoji: 'hero:eric/yawn' },
        { at: 4.4, actor: 'mom', do: 'swap', emoji: 'hero:three/yawn' },
        { at: 4.35, actor: 'dad', do: 'flip' },
        ...dadDown(4.95),
        { at: 4.85, actor: 'mom', do: 'flip' },
        ...momIn(4.9),
        ...breathe('dad', 5.3, 6.7, 1.25),
        ...breathe('dbag', 5.3, 6.7, 1.25),
        ...breathe('tent', 5.6, 6.7, 1.5, 0.03),
        // 他偷偷站起來：還是要想別的辦法
        bs(5.75, 'ponder'),
        { at: 5.75, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        // 💡 用膝……？摸摸膝蓋，搖頭：不要了
        { at: 6.0, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 6.3, actor: 'bf', do: 'tilt', amount: -8, dur: 0.2 },
        { at: 6.5, actor: 'bf', do: 'tilt', amount: 8, dur: 0.2 },
      ],
      fx: [
        ...z.fx,
        { at: 0.2, kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: 2.4 },
        { at: 0.3, kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: 2.3 },
        ...steps.map((at, i): Fx => ({ at: r1(at + 0.28), kind: 'burst', ...on(BX - 5 * (i + 1), G, 0.38, 0.94), emoji: '💥', n: 1, scale: 0.35 + 0.15 * i, dur: 0.3 })),
        { at: 1.6, kind: 'sweat', actor: 'bf', dx: -4, dy: 4, dur: 0.7 },
        { at: 2.05, kind: 'pop', actor: 'bf', emoji: '🥵', dx: -18, dur: 0.5 },
        { at: 2.5, kind: 'burst', actor: 'bf', emoji: '❗', n: 6, dy: 6, scale: 1.2, dur: 0.7 },
        { at: 2.75, kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.6 },
        { at: 2.85, kind: 'pop', actor: 'mom', emoji: '❗', dur: 0.6 },
        { at: 3.6, kind: 'pop', actor: 'dad', emoji: '❓', dur: 0.7 },
        { at: 3.7, kind: 'pop', actor: 'mom', emoji: '❓', dur: 0.7 },
        { at: 4.0, kind: 'sweat', actor: 'bf', dx: -4, dy: 6, dur: 0.8 },
        { at: 5.3, kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: 1.4 },
        { at: 5.6, kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: 1.1 },
        { at: 5.95, kind: 'bubble', actor: 'bf', emoji: '🦵', dx: -24, dur: 0.75 },
        { at: 6.3, kind: 'pop', ...on(BX, G, 0.3, 0.3), emoji: '❌', dur: 0.4 },
      ],
      camera: [START, { at: 2.5, dur: 0.45, do: 'shake', amount: 1.8 }, { at: 2.5, dur: 0.4, do: 'punch', amount: 0.06, to: on(KX, G, 0.5, 0.3) }],
      cues: [
        { at: 0.15, sfx: 'tap' },
        ...steps.map((at): Cue => ({ at: r1(at + 0.28), sfx: 'tap' })),
        { at: 0.6, say: '是膝！膝好紅！他大叫了！' },
        { at: 2.0, sfx: 'hic' },
        { at: 2.5, sfx: 'boing' },
        { at: 2.55, sfx: 'rumble' },
        { at: 2.85, sfx: 'whoosh' },
        { at: 4.95, sfx: 'plop' },
        { at: 5.4, sfx: 'slide' },
      ],
    })
  })(),

  // 是屁！屁把他推走了！——他坐下來、憋氣用力……噗——！一大團黃綠色的屁把他像火箭一樣推上天，噗、噗、噗沒氣了，咚一聲掉回原地；
  // 屁飄過去，爸爸連人帶睡袋跳起來捏鼻子、媽媽從帳篷跳出來捏鼻子；他害羞地拿圍巾遮臉；屁飄走，大家又睡了（回到 W2）
  'walk:屁': (() => {
    const z = sleepers(0, 5.5, { dad: false, tent: false })
    const UP: Vec = { x: BX - 10, y: 45 }
    const CD = 26
    const CLOUD = seat({ x: BX + 4, y: 78 }, CD)
    return scene({
      duration: 5.5,
      bg: BG,
      actors: camp(bf('ponder'), {
        mom: mom('stinky', { flip: true }),
        extra: [{ id: 'fart', emoji: 'prop:fart-cloud', ...CLOUD, size: sizeFor(CD), float: true, hidden: true }],
      }),
      moves: [
        SACK_UP,
        ...z.moves,
        ...flicker(0.1, 5.5),
        ...breathe('dad', 0.2, 2.2, 1.25),
        ...breathe('dbag', 0.2, 2.2, 1.25),
        ...breathe('tent', 0.2, 2.2, 1.5, 0.03),
        // 坐下來，憋氣用力……
        bs(0.15, 'wiggle'),
        { at: 0.15, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 0.55, actor: 'bf', do: 'squash', amount: -0.12, dur: 0.4 },
        { at: 0.55, actor: 'bf', do: 'shake', amount: 0.7, dur: 0.4 },
        // 噗——！像火箭一樣往上推
        bs(0.95, 'scoot'),
        { at: 0.95, actor: 'fart', do: 'pop', dur: 0.2 },
        { at: 0.95, actor: 'bf', do: 'moveTo', to: UP, dur: 0.55, ease: 'out' },
        { at: 1.15, actor: 'fart', do: 'scaleTo', amount: 1.5, dur: 0.8 },
        { at: 1.5, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.4 },
        // 噗、噗……沒氣了：咚一聲掉回原地
        bs(1.9, 'surprised'),
        { at: 2.0, actor: 'bf', do: 'moveTo', to: { x: BX, y: G }, dur: 0.3, ease: 'in' },
        bs(2.3, 'dizzy'),
        { at: 2.3, actor: 'bf', do: 'squash', amount: 0.25, dur: 0.3 },
        // 屁飄過去：爸爸媽媽捏著鼻子跳起來
        { at: 1.9, actor: 'fart', do: 'moveTo', to: { x: 104, y: CLOUD.y - 4 }, dur: 1.6 },
        ...dadUp(2.45, 'stinky'),
        { at: 2.45, actor: 'dad', do: 'flip' },
        ...momOut(2.6, 'stinky'),
        { at: 2.9, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.5 },
        { at: 2.9, actor: 'sack', do: 'shake', amount: 0.6, dur: 0.5 },
        { at: 3.0, actor: 'mom', do: 'shake', amount: 0.6, dur: 0.5 },
        // 好丟臉：拿圍巾遮臉
        bs(3.1, 'blush'),
        { at: 3.1, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.5, actor: 'bf', do: 'tilt', amount: -6, dur: 0.5 },
        // 屁飄走，大家又睡了
        { at: 3.6, actor: 'fart', do: 'moveTo', to: { x: 60, y: 20 }, dur: 1.0, ease: 'in' },
        { at: 4.3, actor: 'fart', do: 'vanish', dur: 0.3 },
        { at: 3.85, actor: 'dad', do: 'flip' },
        ...dadDown(3.9),
        { at: 3.95, actor: 'mom', do: 'flip' },
        ...momIn(4.0),
        ...breathe('dad', 4.3, 5.5, 1.25),
        ...breathe('dbag', 4.3, 5.5, 1.25),
        ...breathe('tent', 4.7, 5.5, 1.5, 0.03),
        bs(4.6, 'ponder'),
        { at: 4.6, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        // 回頭看看自己的屁股……噗一小聲，嚇一跳，趕快轉回來裝沒事
        { at: 4.85, actor: 'bf', do: 'flip' },
        { at: 5.05, actor: 'bf', do: 'hop', amount: 2.5, dur: 0.2 },
        { at: 5.25, actor: 'bf', do: 'flip' },
        { at: 5.25, actor: 'bf', do: 'tilt', amount: 5, dur: 0.25 },
      ],
      fx: [
        ...z.fx,
        { at: 0.2, kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: 2.2 },
        { at: 0.3, kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: 2.0 },
        { at: 0.6, kind: 'pop', actor: 'bf', emoji: '😤', dx: -18, dur: 0.4 },
        { at: 0.95, kind: 'burst', ...on(BX, G, 0.85, 0.85), emoji: '💨', n: 5, dur: 0.5 },
        ...[1.1, 1.3, 1.5].map((at, i): Fx => ({ at, kind: 'puff', x: r1(BX - 2 * i), y: 76 - 10 * i, dur: 0.45 })),
        { at: 1.6, kind: 'stink', actor: 'fart', dur: 2.4 },
        { at: 2.4, kind: 'dizzy', actor: 'bf', dy: 6, dur: 0.7 },
        { at: 2.6, kind: 'pop', actor: 'dad', emoji: '🤢', dur: 0.8 },
        { at: 2.75, kind: 'pop', actor: 'mom', emoji: '🤢', dur: 0.8 },
        { at: 3.15, kind: 'burst', actor: 'bf', emoji: '💗', n: 3, dy: 8, dur: 0.6 },
        { at: 4.4, kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: 1.1 },
        { at: 4.7, kind: 'zzz', actor: 'tent', dx: -2, dy: 2, dur: 0.8 },
        { at: 5.0, kind: 'puff', ...on(BX, G, 0.8, 0.9), dur: 0.4 },
        { at: 5.05, kind: 'pop', actor: 'bf', emoji: '😳', dx: -16, dur: 0.4 },
        { at: 5.25, kind: 'sweat', actor: 'bf', dx: -4, dy: 4, dur: 0.25 },
      ],
      camera: [START, { at: 0.95, dur: 0.35, do: 'shake', amount: 1.4 }, { at: 2.3, dur: 0.3, do: 'shake', amount: 1.4 }],
      cues: [
        { at: 0.15, sfx: 'plop' },
        { at: 0.55, sfx: 'hic' },
        { at: 0.95, sfx: 'deflate' },
        { at: 1.0, sfx: 'rumble' },
        { at: 1.0, say: '是屁！屁把他推走了！' },
        { at: 2.3, sfx: 'bonk' },
        { at: 2.6, sfx: 'poof' },
        { at: 3.6, sfx: 'whoosh' },
        { at: 3.95, sfx: 'plop' },
        { at: 5.0, sfx: 'deflate' },
      ],
    })
  })(),

  // 到河了！他喝了好多水。——他看到河好開心，跪在河邊雙手捧水喝：咕嚕、咕嚕、咕嚕……肚子越喝越圓；
  // 抬頭「啊——」好舒服，又低下頭繼續喝。鏡頭定在 RIVER（河、他、睡在旁邊的楊捷睿）
  drink: (() => {
    const z = sleepers(0, 6.2)
    const gulps = [1.15, 1.6, 2.05, 2.5, 2.95, 4.35, 4.8, 5.25]
    /** 河水降一截的那幾口 */
    const lows = [1.6, 2.5, 4.35, 5.25]
    const FISH: Vec = { x: 14, y: 70 }
    return scene({
      duration: 6.2,
      bg: BG,
      actors: camp(bf('shh', { x: DRINKX }), { water: { hidden: true }, front: [{ id: 'fish', emoji: '🐟', ...FISH, size: 9, float: true, hidden: true }] }),
      moves: [
        ...z.moves,
        ...flicker(0.1, 6.2),
        bs(0.2, 'happy'),
        { at: 0.2, actor: 'bf', do: 'hop', amount: 3, dur: 0.3 },
        // 撲通跳進河裡，坐在水裡捧水喝：每一口肚子大一圈，一口比一口用力
        { at: 0.45, actor: 'bf', do: 'moveTo', to: { x: SWIMX, y: G }, arc: 6, dur: 0.3 },
        bs(0.7, 'drink'),
        { at: 0.72, actor: 'water', do: 'pop', dur: 0.02 },
        { at: 0.75, actor: 'bf', do: 'squash', amount: 0.12, dur: 0.25 },
        ...gulps.flatMap((at, i): Move[] => [
          { at, actor: 'bf', do: 'squash', amount: r1(0.06 + 0.02 * i), dur: 0.3 },
          { at, actor: 'bf', do: 'stretchTo', amount: BELLY_STEP, dur: 0.25, ease: 'back' },
          { at, actor: 'bf', do: 'scaleTo', amount: FAT_STEP, dur: 0.25 },
        ]),
        // 河水一截一截降下去
        ...lows.flatMap((at): Move[] => ['river', 'water'].map((actor): Move => ({ at, actor, do: 'stretchTo', amount: RIVER_STEP, dur: 0.3 }))),
        // 啊——好舒服（肚子圓圓的往後一仰）
        bs(3.4, 'happy'),
        { at: 3.4, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.7, actor: 'bf', do: 'tilt', amount: -8, dur: 0.4 },
        bs(4.15, 'drink'),
        // 水淺到一條魚露出來，傻眼地看著他，跳回剩下的水裡
        { at: 4.45, actor: 'fish', do: 'pop', dur: 0.2 },
        { at: 4.7, actor: 'fish', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.0, actor: 'fish', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 5.45, actor: 'fish', do: 'moveTo', to: { x: 12, y: 76 }, arc: 5, dur: 0.3 },
        { at: 5.75, actor: 'fish', do: 'vanish', dur: 0.1 },
        { at: 5.7, actor: 'bf', do: 'tilt', amount: 6, dur: 0.4 },
      ],
      fx: [
        ...z.fx,
        { at: 0.25, kind: 'burst', actor: 'bf', emoji: '✨', n: 5, dur: 0.6 },
        { at: 0.72, kind: 'burst', x: SWIMX, y: 62, emoji: '💦', n: 7, dur: 0.6 },
        ...gulps.map((at, i): Fx => ({ at, kind: 'burst', ...on(SWIMX, G, 0.5, 0.42), emoji: '💧', n: 2 + (i >> 1), scale: r1(0.5 + 0.08 * i), dur: 0.35 })),
        ...lows.map((at): Fx => ({ at, kind: 'burst', x: 16, y: 68, emoji: '🫧', n: 3, scale: 0.6, dur: 0.4 })),
        { at: 3.45, kind: 'pop', actor: 'bf', emoji: '😋', dx: -14, dy: 4, dur: 0.7 },
        { at: 4.6, kind: 'pop', actor: 'fish', emoji: '❓', dur: 0.8 },
      ],
      camera: [frame(-0.3, 0, RIVER), { at: 3.4, dur: 0.35, do: 'punch', amount: 0.05, to: on(SWIMX, G, 0.5, 0.5) }],
      cues: [
        { at: 0.2, sfx: 'blip' },
        { at: 0.72, sfx: 'splash' },
        { at: 0.8, say: '到河了！他喝了好多水。' },
        ...gulps.map((at): Cue => ({ at, sfx: 'gulp' })),
        ...lows.slice(1).map((at): Cue => ({ at: r1(at + 0.1), sfx: 'bubble' })),
        { at: 3.4, sfx: 'hic' },
        { at: 4.45, sfx: 'plop' },
        { at: 5.45, sfx: 'splash' },
      ],
    })
  })(),

  // 大家都起來了！楊捷睿沒有。——他最後再喝一口……打一個小嗝……嗝——！好大的一個嗝，整座森林都在震：
  // 鏡頭往右一甩——爸爸連人帶睡袋跳起來、媽媽從帳篷跳出來、貓頭鷹嚇醒、燕子全飛起來、營火被吹熄；
  // 鏡頭甩回來——楊捷睿還在睡，咂咂嘴、翻個身，繼續睡。大腳怪害羞地看看他，對你比「噓」
  end: (() => {
    /** 翻身：楊捷睿翻過來（頭在右）往右挪一點，睡袋翻過來（袋口在右）蓋在身上，才不會蓋到河邊大腳怪的腳 */
    const TURN_X = YX + 11
    const flipBag = r1(TURN_X + 0.05 * YE - 0.46 * E(YBS))
    /** 這一頁媽媽站得右邊一點，讓出位置給翻身的楊捷睿 */
    const MOM_END = MOMX + 4
    /** 最後的特寫：楊捷睿和河邊的大腳怪 */
    const YANG_END: Frame = { z: 1.95, c: { x: 58, y: 57 } }
    const SW = 13
    const bird = (id: string, x: number, y: number): Actor => ({ id, emoji: 'prop:swallow', x, y, size: sizeFor(SW), float: true, hidden: true })
    return scene({
      duration: 7.0,
      bg: BG,
      actors: camp(bf('drink', { x: SWIMX }), {
        water: {},
        mom: mom('surprised', { x: MOM_END }),
        front: [bird('sw1', 118, 38), bird('sw2', 124, 42)],
      }),
      moves: [
        SACK_UP,
        { at: 0, actor: 'bf', do: 'stretchTo', amount: BELLY, dur: 0 },
        { at: 0, actor: 'bf', do: 'scaleTo', amount: FAT, dur: 0 },
        { at: 0, actor: 'river', do: 'stretchTo', amount: RIVER_LOW, dur: 0 },
        { at: 0, actor: 'water', do: 'stretchTo', amount: RIVER_LOW, dur: 0 },
        ...breathe('yang', 0.1, 7.0, 1.4),
        ...breathe('ybag', 0.1, 7.0, 1.4),
        ...breathe('dad', 0.2, 1.1, 1.0),
        ...breathe('dbag', 0.2, 1.1, 1.0),
        ...flicker(0.1, 1.1),
        // 最後一口……嗝（小的）
        { at: 0.15, actor: 'bf', do: 'squash', amount: 0.07, dur: 0.3 },
        { at: 0.6, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.25 },
        { at: 0.6, actor: 'bf', do: 'hop', amount: 2, dur: 0.2 },
        // 嗝——！
        bs(1.0, 'burp'),
        { at: 1.0, actor: 'bf', do: 'stretchTo', amount: +(1 / BELLY).toFixed(4), dur: 0.15 },
        { at: 1.0, actor: 'bf', do: 'scaleTo', amount: +(1 / FAT).toFixed(4), dur: 0.15 },
        { at: 1.0, actor: 'bf', do: 'squash', amount: -0.15, dur: 0.35 },
        { at: 1.02, actor: 'yang', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.02, actor: 'ybag', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.05, actor: 'tree', do: 'shake', amount: 1.4, dur: 0.6 },
        { at: 1.05, actor: 'tent', do: 'shake', amount: 1.0, dur: 0.5 },
        // 營火被吹熄
        { at: 1.15, actor: 'fire', do: 'swap', emoji: 'prop:campfire-out' },
        // 大家都起來了：爸爸、媽媽、貓頭鷹、燕子
        ...dadUp(1.3, 'surprised'),
        ...momOut(1.45, 'surprised'),
        { at: 1.55, actor: 'owl', do: 'swap', emoji: 'prop:owl-shock' },
        { at: 1.55, actor: 'owl', do: 'hop', amount: 4, dur: 0.3 },
        { at: 1.5, actor: 'nest', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.6, actor: 'sw1', do: 'pop', dur: 0.1 },
        { at: 1.6, actor: 'sw1', do: 'moveTo', to: { x: 60, y: 12 }, dur: 0.9, ease: 'in' },
        { at: 1.7, actor: 'sw2', do: 'pop', dur: 0.1 },
        { at: 1.7, actor: 'sw2', do: 'moveTo', to: { x: 76, y: 6 }, dur: 0.9, ease: 'in' },
        { at: 1.9, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 1.9, actor: 'sack', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 2.0, actor: 'mom', do: 'hop', amount: 2, dur: 0.25 },
        // 鏡頭甩回來：楊捷睿……還在睡。咂咂嘴，翻個身
        bs(2.2, 'blush'),
        { at: 2.2, actor: 'bf', do: 'squash', amount: 0.1, dur: 0.25 },
        { at: 3.2, actor: 'yang', do: 'squash', amount: 0.1, dur: 0.3 },
        { at: 3.65, actor: 'yang', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 3.65, actor: 'ybag', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 3.8, actor: 'yang', do: 'flip' },
        { at: 3.65, actor: 'yang', do: 'moveTo', to: { x: TURN_X, y: gy(YS) }, dur: 0.3 },
        { at: 3.8, actor: 'ybag', do: 'flip' },
        { at: 3.65, actor: 'ybag', do: 'moveTo', to: { x: flipBag, y: gy(YBS) }, dur: 0.3 },
        // 媽媽看看楊捷睿，摀著嘴偷笑
        { at: 4.4, actor: 'mom', do: 'swap', emoji: 'hero:three/giggle' },
        { at: 4.5, actor: 'mom', do: 'shake', amount: 0.5, dur: 0.6 },
        // 大腳怪看看他……對你比「噓」
        { at: 4.3, actor: 'bf', do: 'tilt', amount: 6, dur: 0.5 },
        bs(4.85, 'shh'),
        { at: 4.85, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
        // 收尾：楊捷睿在夢裡「噓——」回他一聲，他嚇得僵住；媽媽笑出來，營火自己又燒起來
        { at: 5.4, actor: 'yang', do: 'hop', amount: 2, dur: 0.25 },
        { at: 5.4, actor: 'ybag', do: 'hop', amount: 2, dur: 0.25 },
        bs(5.55, 'freeze'),
        { at: 5.55, actor: 'bf', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.6, actor: 'mom', do: 'swap', emoji: 'hero:three/laugh' },
        { at: 5.65, actor: 'mom', do: 'shake', amount: 0.6, dur: 0.6 },
        { at: 5.85, actor: 'bf', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 6.1, actor: 'fire', do: 'swap', emoji: 'prop:campfire' },
        { at: 6.1, actor: 'fire', do: 'squash', amount: -0.2, dur: 0.3 },
        ...flicker(6.45, 7.0),
        bs(6.35, 'blush'),
        { at: 6.4, actor: 'bf', do: 'tilt', amount: -6, dur: 0.4 },
        { at: 6.6, actor: 'mom', do: 'hop', amount: 1.5, dur: 0.25 },
      ],
      fx: [
        { at: 0.1, kind: 'zzz', actor: 'yang', dx: -6, dy: 4, dur: 6.9 },
        { at: 0.15, kind: 'zzz', actor: 'dad', dx: -8, dy: 4, dur: 0.95 },
        { at: 0.6, kind: 'pop', actor: 'bf', emoji: '❗', dx: -16, dur: 0.35 },
        { at: 1.0, kind: 'burst', ...on(SWIMX, G, 0.15, 0.3), emoji: '💨', n: 7, scale: 1.3, dur: 0.7 },
        { at: 1.15, kind: 'puff', x: FX, y: 70, dur: 0.6 },
        { at: 1.3, kind: 'burst', x: 118, y: 28, emoji: '🐦', n: 6, scale: 0.9, dur: 0.9 },
        { at: 1.35, kind: 'rain', x: 118, y: 30, emoji: '🍃', n: 5, dur: 1.0 },
        { at: 1.4, kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.6 },
        { at: 1.55, kind: 'pop', actor: 'mom', emoji: '❗', dur: 0.6 },
        { at: 2.25, kind: 'sweat', actor: 'bf', dx: -2, dy: 4, dur: 0.7 },
        { at: 3.2, kind: 'pop', actor: 'yang', emoji: '😋', dx: -14, dy: 6, dur: 0.7 },
        { at: 4.0, kind: 'burst', actor: 'yang', emoji: '💤', n: 3, dy: 2, dur: 0.8 },
        { at: 4.4, kind: 'pop', actor: 'bf', emoji: '😳', dx: 10, dy: 4, dur: 0.4 },
        { at: 5.4, kind: 'bubble', actor: 'yang', emoji: '🤫', dx: -8, dy: 4, dur: 0.9 },
        { at: 5.6, kind: 'pop', actor: 'bf', emoji: '❗', dx: -16, dur: 0.4 },
        { at: 5.9, kind: 'sweat', actor: 'bf', dx: -2, dy: 4, dur: 0.6 },
        { at: 6.1, kind: 'burst', x: FX, y: 60, emoji: '✨', n: 5, scale: 0.7, dur: 0.6 },
      ],
      camera: [
        frame(-0.3, 0, RIVER),
        { at: 1.0, dur: 0.5, do: 'shake', amount: 2.0 },
        // 往右一甩：大家都起來了
        frame(1.15, 0.45, NEAR),
        // 甩回來：楊捷睿還在睡
        frame(2.45, 0.6, YANG_END),
      ],
      cues: [
        { at: 0.15, sfx: 'gulp' },
        { at: 0.6, sfx: 'hic' },
        { at: 1.0, sfx: 'rumble' },
        { at: 1.05, sfx: 'hic' },
        { at: 1.3, sfx: 'boing' },
        { at: 1.45, sfx: 'poof' },
        { at: 1.6, sfx: 'whoosh' },
        { at: 1.6, say: '大家都起來了！楊捷睿沒有。' },
        { at: 3.8, sfx: 'slide' },
        { at: 4.85, sfx: 'blip' },
        { at: 5.4, sfx: 'deflate' },
        { at: 5.55, sfx: 'boing' },
        { at: 6.1, sfx: 'crack' },
      ],
    })
  })(),
}

export default scenes
