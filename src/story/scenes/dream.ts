import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小豬的夢：晚上，小豬（hero:pig）打著哈欠走進房間，一趴就睡在枕頭上。
// 啵！一團白煙，他到了夢裡（淡紫粉紅的星空）：醒過來東看西看，天上掉下一個大寶箱，碰！他拿放大鏡湊過去看，箱子自己抖了一下，他口水都流出來了。
// 裡面是寶：一打開，金幣寶石噴上天、像下雨一樣掉下來，堆成一座金山把他埋到只剩眼睛；他在裡面笑瞇瞇，然後整隻從金山裡跳出來，金山炸開，他開心大笑（往下走）。
// 裡面是怪：箱子抖、跳——年獸從箱子裡冒出來大吼，小豬嚇得往左邊逃出畫面、年獸追出去；兩個又從右邊跑進來（夢裡繞了一圈），
//   小豬一跳、年獸從底下衝過去；年獸從左邊再衝回來，小豬又一跳，年獸一頭撞上寶箱，頭暈，咻一聲被吸回箱子裡。小豬擦汗，又盯著寶箱流口水。
// 好老：啵！長出白鬍子、拄拐杖；啵！鬍子拖到地上、戴眼鏡、駝背。他拄著拐杖抖抖抖地往寶箱走，一隻蝸牛從後面追上來、超過他，
//   他瞇眼「蛤？」，蝸牛先爬到金子上得意；他一腳踩到自己的鬍子，整隻撲倒。啵！變回來，跳回原位。
// 好餓：肚子咕嚕叫，他抓一個金幣咬——喀！牙好痛，金幣吐回去。三朵雲飄下來，他像吃棉花糖一樣一口一朵，越吃越圓，
//   圓到飄起來；打一個嗝，像洩了氣的氣球亂飛，縮回原本的大小，頭暈落地，再開心跳起來。
// 早上：啵！回到房間，小豬還在睡，嘴巴一直咬一直咬——是枕頭，羽毛一直飛出來；他醒過來，枕頭還咬在嘴上，一甩，羽毛炸開，黏在下巴上。
// 最後：羽毛黏成一把白鬍子，他摸著「鬍子」想到夢裡的老小豬；一根羽毛搔到鼻子，哈啾！羽毛全飛走。肚子又叫了，他看著枕頭流口水，撲上去抱著又睡了。
//
// 站位（接戲靠這幾個數字）：小豬 x 70、size 30（夢裡、房間都一樣，換頁才不會跳）；寶箱 x 110。
// W1（等他選「裡面是＿」）：小豬 drool 面向右（flip），寶箱關著。「怪」演完回到這裡。
// W2（等他選「夢裡的小豬好＿」）：小豬 happy 面向右，寶箱打開（chest-open）。「老」「餓」都要演完回到這裡（兩個都要選，順序他決定）。
// 進出夢：bg 換頁才換得了，所以新的那一段第 0 秒先讓上一段留下來的東西在原位，同一刻一大團白煙（prop:smoke）「啵」一聲蓋住，煙裡把它們收掉、換上新的。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
/** 房間的夜晚：深藍的牆（不用 lights 壓暗） */
const NIGHT = { top: '#27316E', bottom: '#3D4C92', floor: '#6E5142', scenery: 'room' as const }
/** 夢：淡紫到粉紅的星空，地是雲一樣的白 */
const DREAM = { top: '#7A63D2', bottom: '#F4B2D6', floor: '#FBEFFF', scenery: 'space' as const }
/** 早上的房間（窗外是藍天） */
const DAY = { top: '#FFE2AE', bottom: '#FFF4DA', floor: '#C8956E', scenery: 'room' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale） */
const eff = (size: number) => size * castScale(size)

// —— 小豬
const PS = 30
const PE = eff(PS)
const PX = 70
const PY = gy(PS)
/** 小豬（站在地上、原圖朝左）圖上的 (u, v) 換成舞台座標；flip 是面向右 */
const pp = (u: number, v: number, x = PX, flip = false, k = 1): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * PE * k), y: r1(77 + (v - 0.92) * PE * k) })
const H = (pose: string) => `hero:pig/${pose}`
const O = (pose = '') => `prop:pig-old${pose}`
const ps = (at: number, pose: string): Move => ({ at, actor: 'pig', do: 'swap', emoji: H(pose) })
const po = (at: number, pose = ''): Move => ({ at, actor: 'pig', do: 'swap', emoji: O(pose) })
const pig = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'pig', emoji: H(pose), x: PX, y: PY, size: PS, ...more })
/** 小豬頭頂（放符號）：面向右時臉在右邊 */
const HEAD_R = { x: PX + 2, y: 44 }

// —— 寶箱
const CS = 26
const CX = 110
const CY = gy(CS)
const CE = eff(CS)
const chest = (open = false, more: Partial<Actor> = {}): Actor => ({ id: 'chest', emoji: open ? 'prop:chest-open' : 'prop:chest', x: CX, y: CY, size: CS, ...more })
/** 箱口（金幣從這裡噴） */
const MOUTH_C = { x: CX - 2, y: r1(77 + (0.42 - 0.92) * CE) }

// —— 枕頭（房間的地上，小豬趴著時臉埋在它右邊）
const LS = 14
const LX = 53
const pillow = (more: Partial<Actor> = {}): Actor => ({ id: 'pillow', emoji: 'prop:pillow', x: LX, y: gy(LS), size: LS, ...more })

/** 一大團白煙：蓋住 c 附近 w 那麼大的地方 */
const smoke = (at: number, c: Vec, w: number, dur = 0.7): Fx => ({ at, kind: 'burst', x: c.x, y: c.y, emoji: 'prop:smoke', n: 1, scale: r1(w / 11), dur })


// —— 寶：金幣寶石從箱口噴上天、落在他身上；金幣山把他埋到只剩眼睛（山頂 ≈ 眼睛的高度）
const COINS = ['🪙', '💎', '🪙', '🪙', '💎', '🪙']
const DIG_X = 88
const GS = 36

// —— 怪：年獸（prop:nian-roar，朝左）站在地上的 y；撞上寶箱的地方
const NS = 38
const NY = gy(NS)
const CRASH_X = 95
/** 道具圖不會自己踩步伐：一步一個小 hop */
const steps = (id: string, at: number, dur: number, n: number, amount = 1.4): Move[] =>
  Array.from({ length: n }, (_, i): Move => ({ at: r1(at + (dur / n) * i), actor: id, do: 'hop', amount, dur: r1(dur / n) }))

// —— 老：抖抖抖走到哪裡；蝸牛最後爬到金子上
const OLD_TO = 77
const SN = 12
const SNAIL_TOP = { x: 106, y: r1(77 + (0.2 - 0.92) * CE) }

// —— 餓：嘴巴（eat 那張，面向右）；k 是吃到第幾朵時的倍率
const MOUTH = (k: number): Vec => pp(0.5, 0.3, PX, true, k)
const KS = [1, 1.22, 1.44, 1.66]
const CLOUDS = [
  { id: 'k0', x: 84, size: 14, at: 3.0 },
  { id: 'k1', x: 92, size: 15, at: 3.55 },
  { id: 'k2', x: 100, size: 17, at: 4.1 },
]
/** 雲停在嘴巴前面等他咬 */
const cloudAt = (k: number): Vec => ({ x: r1(MOUTH(k).x + 10), y: r1(MOUTH(k).y - 2) })
/** 洩了氣亂飛的路線（最後落回原位） */
const DEFLATE: Vec[] = [{ x: 98, y: 46 }, { x: 60, y: 50 }, { x: 88, y: 42 }, { x: 54, y: 58 }]

// —— 早上：咬枕頭的節奏；醒來枕頭咬在嘴上（嘴在 surprised 那張的 (0.43, 0.47)，面向左），甩出去落在左邊地上
const CHEW = [0.7, 1.05, 1.4, 1.75, 2.1, 2.45]
const PILLOW_MOUTH: Vec = { x: r1(pp(0.43, 0.47).x - 7), y: r1(pp(0.43, 0.47).y - 2) }
const PILLOW_OFF: Vec = { x: 36, y: gy(LS) }
/** 羽毛黏成的白鬍子：下巴（surprised／ponder 面向左）一團白煙當鬍子，旁邊插幾根羽毛 */
const CHIN = pp(0.46, 0.45)
const BEARD: { emoji: string; dx: number; dy: number; size: number }[] = [
  { emoji: 'prop:smoke', dx: 0, dy: 3, size: 10 },
  { emoji: 'prop:feather', dx: -4, dy: 1, size: 5 },
  { emoji: 'prop:feather', dx: 3.5, dy: 0.5, size: 5 },
  { emoji: 'prop:feather', dx: -1, dy: 5, size: 5 },
]
const beard = (more: Partial<Actor> = {}): Actor[] => BEARD.map((b, i) => ({ id: `f${i}`, emoji: b.emoji, x: r1(CHIN.x + b.dx), y: r1(CHIN.y + b.dy), size: b.size, float: true, pivot: 'center', ...more }))
const NOSE = pp(0.36, 0.38)
/** 最後撲到枕頭上睡（趴著的臉剛好在枕頭右邊） */
const END_X = 56

// —— 鏡頭：夢裡的定格都停在 BASE（小豬和寶箱都在、夠大）
const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const BASE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.4, 92, 56)
const baseFrame = (duration: number): Cam[] => [BASE(-0.3, 0.01), BASE(duration - 0.8)]
/** 趴著睡的小豬（房間、剛進夢）的特寫 */
const BED = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.9, 62, 76)

const scenes: Scenes = {
  // 夜晚了，小豬睡了。——小豬打著哈欠走進來，伸懶腰、站著打瞌睡，一趴就睡在枕頭上
  night: scene({
    duration: 5.4,
    bg: NIGHT,
    actors: [
      // 房間的窗戶外面是藍天：劇本有 🪟 就不畫（這一扇永遠不出場）
      { id: 'nowin', emoji: '🪟', x: -40, y: 10, size: 4, hidden: true },
      pig('walk', { x: 112 }),
      pillow(),
    ],
    moves: [
      { at: 0.1, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.9 },
      ps(1.05, 'yawn'),
      { at: 1.05, actor: 'pig', do: 'squash', amount: -0.15, dur: 0.6 },
      ps(1.9, 'doze'),
      { at: 1.95, actor: 'pig', do: 'tilt', amount: -8, dur: 0.6 },
      { at: 2.5, actor: 'pig', do: 'tilt', amount: 8, dur: 0.5 },
      // 撲通：趴下去
      ps(3.0, 'sleep'),
      { at: 3.0, actor: 'pig', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 3.05, actor: 'pillow', do: 'squash', amount: 0.3, dur: 0.3 },
      { at: 4.0, actor: 'pig', do: 'squash', amount: -0.05, dur: 0.7 },
      { at: 4.8, actor: 'pig', do: 'squash', amount: -0.05, dur: 0.6 },
    ],
    fx: [
      { at: 1.2, kind: 'blow', x: 62, y: 52, to: { x: 40, y: 46 }, dur: 0.6 },
      { at: 3.05, kind: 'puff', actor: 'pillow', dur: 0.5 },
      { at: 3.4, kind: 'zzz', x: 60, y: 58, dur: 2.0 },
      // 要做夢了
      { at: 4.3, kind: 'bubble', x: 66, y: 62, emoji: '⭐', dur: 1.1 },
    ],
    camera: [zoom(-0.3, 0.01, 1.35, 84, 60), zoom(1.0, 0.6, 1.45, 72, 64), BED(2.9, 0.6)],
    cues: [
      { at: 1.1, sfx: 'whoosh' },
      { at: 3.0, sfx: 'plop' },
      { at: 2.0, say: '夜晚了，小豬睡了。' },
    ],
  }),

  // 小豬在夢裡。看！那是什麼？——啵！到了夢裡；他醒過來東看西看，天上掉下一個大寶箱，碰！
  // 他拿放大鏡湊過去看，箱子自己抖一下，他口水流出來（W1）
  in: scene({
    duration: 7.6,
    bg: DREAM,
    actors: [
      pig('sleep'),
      pillow(),
      chest(false, { y: -24, hidden: true }),
    ],
    moves: [
      { at: 0.05, actor: 'pillow', do: 'vanish', dur: 0.1 },
      { at: 0.5, actor: 'pig', do: 'squash', amount: -0.05, dur: 0.5 },
      // 醒過來：這是哪裡？
      ps(1.0, 'surprised'),
      { at: 1.0, actor: 'pig', do: 'hop', amount: 6, dur: 0.4 },
      { at: 1.6, actor: 'pig', do: 'flip' },
      { at: 1.6, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      { at: 2.1, actor: 'pig', do: 'flip' },
      { at: 2.1, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      ps(2.4, 'happy'),
      { at: 2.45, actor: 'pig', do: 'hop', amount: 4, dur: 0.35 },
      // 碰！寶箱掉下來
      { at: 2.9, actor: 'chest', do: 'enter', from: { x: CX, y: -24 }, dur: 0.01 },
      { at: 2.92, actor: 'chest', do: 'moveTo', to: { x: CX, y: CY }, dur: 0.38, ease: 'in' },
      { at: 3.3, actor: 'pig', do: 'flip' },
      ps(3.3, 'surprised'),
      { at: 3.3, actor: 'pig', do: 'hop', amount: 5, dur: 0.35 },
      // 拿放大鏡湊過去看
      ps(4.2, 'think'),
      { at: 4.2, actor: 'pig', do: 'moveTo', to: { x: 84, y: PY }, dur: 0.5 },
      { at: 4.9, actor: 'pig', do: 'tilt', amount: 6, dur: 0.4 },
      // 箱子自己抖一下：嚇得退回去
      { at: 5.4, actor: 'chest', do: 'shake', amount: 1.2, dur: 0.4 },
      { at: 5.4, actor: 'chest', do: 'hop', amount: 1.5, dur: 0.25 },
      ps(5.5, 'surprised'),
      { at: 5.5, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.35, ease: 'out' },
      // 想打開……口水流出來
      ps(6.3, 'drool'),
      { at: 6.35, actor: 'pig', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      smoke(0, { x: 64, y: 60 }, 46, 0.8),
      { at: 0.1, kind: 'burst', x: 66, y: 50, emoji: '✨', n: 8, dur: 0.8 },
      { at: 0.3, kind: 'zzz', x: 60, y: 58, dur: 0.8 },
      { at: 1.1, kind: 'pop', actor: 'pig', emoji: '❓', dur: 1.0 },
      { at: 2.5, kind: 'burst', x: 70, y: 30, emoji: '⭐', n: 6, dur: 0.8 },
      { at: 3.3, kind: 'burst', x: CX, y: 72, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.3, kind: 'puff', actor: 'chest', dur: 0.5 },
      { at: 3.35, kind: 'pop', ...HEAD_R, emoji: '❗', dur: 0.6 },
      { at: 5.45, kind: 'pop', x: 88, y: 44, emoji: '❗', dur: 0.5 },
      { at: 6.5, kind: 'burst', x: CX + 4, y: 58, emoji: '✨', n: 5, dur: 0.6 },
    ],
    camera: [BED(-0.3, 0.01), zoom(0.9, 0.6, 1.35, 72, 52), BASE(2.6, 0.4), { at: 3.3, dur: 0.35, do: 'shake', amount: 1.6 }, BASE(6.8)],
    cues: [
      { at: 0, sfx: 'poof' },
      { at: 1.0, sfx: 'boing' },
      { at: 1.6, say: '小豬在夢裡。看！那是什麼？' },
      { at: 1.85, sfx: 'tap' },
      { at: 2.45, sfx: 'boing' },
      { at: 2.95, sfx: 'whoosh' },
      { at: 3.3, sfx: 'bonk' },
      { at: 5.4, sfx: 'rumble' },
      { at: 6.5, sfx: 'clink' },
    ],
  }),

  // 是寶！好多好多金子！——一打開，金幣寶石噴上天、像下雨一樣掉下來，堆成一座金山把他埋到只剩眼睛；他在裡面笑瞇瞇，
  // 然後整隻從金山裡跳出來，金山炸開，他開心大笑（W2）
  'open:寶': scene({
    duration: 7.4,
    bg: DREAM,
    actors: [
      pig('drool', { flip: true }),
      chest(),
      ...COINS.map((c, i) => ({ id: `c${i}`, emoji: c, x: MOUTH_C.x, y: MOUTH_C.y, size: 7, float: true, pivot: 'center' as const, hidden: true })),
      { id: 'pile', emoji: 'prop:gold-pile', x: DIG_X, y: gy(GS), size: GS, hidden: true },
    ],
    moves: [
      ps(0.15, 'walk'),
      { at: 0.15, actor: 'pig', do: 'moveTo', to: { x: DIG_X, y: PY }, dur: 0.45 },
      ps(0.6, 'reach'),
      { at: 0.65, actor: 'chest', do: 'shake', amount: 0.8, dur: 0.25 },
      // 打開！
      { at: 0.9, actor: 'chest', do: 'swap', emoji: 'prop:chest-open' },
      ps(0.95, 'surprised'),
      { at: 0.95, actor: 'pig', do: 'hop', amount: 4, dur: 0.3 },
      // 金幣寶石噴上天，掉在他身上
      ...COINS.flatMap((_, i): Move[] => [
        { at: r1(1.0 + 0.08 * i), actor: `c${i}`, do: 'pop', dur: 0.1 },
        { at: r1(1.0 + 0.08 * i), actor: `c${i}`, do: 'moveTo', to: { x: DIG_X - 10 + 4 * i, y: 58 - (i % 2) * 4 }, arc: 26 + (i % 3) * 6, dur: 0.7, ease: 'in' },
        { at: r1(1.0 + 0.08 * i), actor: `c${i}`, do: 'spin', times: 2, dur: 0.7 },
        { at: r1(1.7 + 0.08 * i), actor: `c${i}`, do: 'vanish', dur: 0.08 },
      ]),
      ps(1.5, 'happy'),
      { at: 1.5, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      // 金山長出來，把他埋住（pop 會把大小重來：同一刻縮小，接著長大）
      { at: 1.75, actor: 'pile', do: 'pop', dur: 0.15 },
      { at: 1.75, actor: 'pile', do: 'scaleTo', amount: 0.35, dur: 0.01 },
      { at: 1.8, actor: 'pile', do: 'scaleTo', amount: 1 / 0.35, dur: 1.0, ease: 'out' },
      ps(2.0, 'surprised'),
      { at: 2.0, actor: 'pig', do: 'shake', amount: 0.8, dur: 0.6 },
      { at: 2.8, actor: 'pile', do: 'squash', amount: 0.12, dur: 0.3 },
      // 埋在金子裡，笑瞇瞇
      ps(3.0, 'smug'),
      { at: 3.6, actor: 'pig', do: 'hop', amount: 0.8, dur: 0.3 },
      { at: 3.9, actor: 'pile', do: 'shake', amount: 0.8, dur: 0.35 },
      { at: 3.9, actor: 'pig', do: 'shake', amount: 0.8, dur: 0.35 },
      // 跳出來！金山炸開
      { at: 4.3, actor: 'pile', do: 'squash', amount: -0.2, dur: 0.15 },
      ps(4.35, 'happy'),
      { at: 4.35, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, arc: 20, dur: 0.7 },
      { at: 4.4, actor: 'pile', do: 'vanish', dur: 0.15 },
      ps(5.2, 'laugh'),
      { at: 5.9, actor: 'pig', do: 'hop', amount: 5, dur: 0.35 },
      ps(6.3, 'happy'),
      { at: 6.35, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
    ],
    fx: [
      { at: 0.9, kind: 'burst', x: MOUTH_C.x, y: MOUTH_C.y - 4, emoji: '✨', n: 10, dur: 0.8 },
      { at: 1.0, kind: 'pop', ...HEAD_R, x: DIG_X + 2, emoji: '❗', dur: 0.5 },
      { at: 1.3, kind: 'burst', x: MOUTH_C.x, y: MOUTH_C.y - 6, emoji: '🪙', n: 8, dur: 0.7 },
      { at: 1.8, kind: 'rain', x: DIG_X, y: 26, emoji: '🪙', n: 8, dur: 0.9 },
      { at: 2.2, kind: 'rain', x: DIG_X + 4, y: 24, emoji: '💎', n: 5, dur: 0.8 },
      { at: 2.5, kind: 'rain', x: DIG_X - 4, y: 26, emoji: '🪙', n: 8, dur: 0.8 },
      { at: 2.1, kind: 'sweat', x: DIG_X, y: 48, dur: 0.6 },
      { at: 3.1, kind: 'pop', x: DIG_X, y: 46, emoji: '😆', dur: 1.0 },
      { at: 4.35, kind: 'burst', x: DIG_X, y: 64, emoji: '🪙', n: 12, dur: 0.8 },
      { at: 4.4, kind: 'burst', x: DIG_X, y: 60, emoji: '💎', n: 6, dur: 0.7 },
      { at: 5.3, kind: 'pop', ...HEAD_R, emoji: '😆', dur: 1.2 },
      { at: 5.9, kind: 'burst', x: PX + 4, y: 44, emoji: '✨', n: 8, dur: 0.8 },
    ],
    camera: [...baseFrame(7.4), zoom(1.6, 0.6, 1.55, 96, 62), BASE(4.2, 0.5), { at: 4.35, dur: 0.35, do: 'shake', amount: 1.4 }],
    cues: [
      { at: 0.9, sfx: 'poof' },
      { at: 1.0, sfx: 'clink' },
      { at: 1.1, say: '是寶！好多好多金子！' },
      { at: 1.8, sfx: 'clink' },
      { at: 2.4, sfx: 'clink' },
      { at: 4.35, sfx: 'boing' },
      { at: 4.4, sfx: 'clink' },
      { at: 5.2, sfx: 'cheer' },
      { at: 5.9, sfx: 'boing' },
    ],
  }),

  // 是怪獸！小豬快跑！——箱子抖、跳，年獸從箱子裡冒出來大吼；小豬往左逃出去、年獸追出去，兩個又從右邊跑進來（夢裡繞一圈）；
  // 小豬一跳，年獸從底下衝過去；年獸從左邊再衝回來，小豬又一跳，年獸一頭撞上寶箱，頭暈，被吸回箱子裡。小豬擦汗，又流口水（回到 W1）
  'open:怪': scene({
    duration: 7.8,
    bg: DREAM,
    actors: [
      pig('drool', { flip: true }),
      { id: 'nian', emoji: 'prop:nian-roar', x: CX + 2, y: NY + 20, size: NS, hidden: true },
      chest(),
    ],
    moves: [
      { at: 0.2, actor: 'chest', do: 'shake', amount: 1, dur: 0.4 },
      ps(0.45, 'surprised'),
      { at: 0.75, actor: 'chest', do: 'hop', amount: 3, dur: 0.25 },
      { at: 0.75, actor: 'chest', do: 'shake', amount: 1.4, dur: 0.3 },
      // 吼！從箱子後面冒出來
      { at: 1.0, actor: 'nian', do: 'pop', dur: 0.05 },
      { at: 1.0, actor: 'nian', do: 'moveTo', to: { x: CX + 2, y: NY - 10 }, dur: 0.3, ease: 'back' },
      { at: 1.0, actor: 'chest', do: 'squash', amount: 0.2, dur: 0.25 },
      ps(1.05, 'scared'),
      { at: 1.05, actor: 'pig', do: 'shake', amount: 1.2, dur: 0.5 },
      { at: 1.4, actor: 'nian', do: 'squash', amount: -0.12, dur: 0.3 },
      // 快跑！往左逃出去，年獸跳下來追
      ps(1.65, 'flee'),
      { at: 1.7, actor: 'pig', do: 'moveTo', to: { x: -26, y: PY }, dur: 0.7, ease: 'in', anticipate: 3 },
      { at: 1.75, actor: 'nian', do: 'moveTo', to: { x: 92, y: NY }, arc: 6, dur: 0.35 },
      { at: 2.15, actor: 'nian', do: 'moveTo', to: { x: -40, y: NY }, dur: 0.75, ease: 'in' },
      ...steps('nian', 2.15, 0.75, 4, 2),
      // 夢裡繞一圈：又從右邊跑進來
      { at: 2.9, actor: 'pig', do: 'moveTo', to: { x: 186, y: PY }, dur: 0.01 },
      { at: 2.95, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.5, ease: 'out' },
      { at: 3.05, actor: 'nian', do: 'moveTo', to: { x: 200, y: NY }, dur: 0.01 },
      { at: 3.1, actor: 'nian', do: 'moveTo', to: { x: -44, y: NY }, dur: 1.0, ease: 'linear' },
      ...steps('nian', 3.1, 1.0, 6, 2),
      // 一跳，年獸從底下衝過去
      ps(3.45, 'jump'),
      { at: 3.45, actor: 'pig', do: 'hop', amount: 26, dur: 0.65 },
      ps(4.1, 'surprised'),
      { at: 4.15, actor: 'pig', do: 'flip' },
      // 年獸從左邊衝回來：再跳一次——年獸撞上寶箱
      { at: 4.4, actor: 'nian', do: 'flip' },
      { at: 4.45, actor: 'nian', do: 'moveTo', to: { x: CRASH_X, y: NY }, dur: 0.6, ease: 'in' },
      ...steps('nian', 4.45, 0.6, 4, 2),
      ps(4.65, 'jump'),
      { at: 4.65, actor: 'pig', do: 'hop', amount: 26, dur: 0.65 },
      { at: 5.05, actor: 'nian', do: 'swap', emoji: 'prop:nian-dizzy' },
      { at: 5.05, actor: 'nian', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 5.05, actor: 'chest', do: 'shake', amount: 1.5, dur: 0.35 },
      { at: 5.3, actor: 'pig', do: 'flip' },
      ps(5.3, 'laugh'),
      // 咻——被吸回箱子裡
      { at: 6.0, actor: 'nian', do: 'scaleTo', amount: 0.12, dur: 0.4, ease: 'in' },
      { at: 6.0, actor: 'nian', do: 'moveTo', to: { x: CX, y: 60 }, arc: 8, dur: 0.4, ease: 'in' },
      { at: 6.0, actor: 'nian', do: 'spin', times: 2, dur: 0.4, pivot: 'center' },
      { at: 6.4, actor: 'nian', do: 'vanish', dur: 0.05 },
      { at: 6.4, actor: 'chest', do: 'squash', amount: 0.2, dur: 0.25 },
      ps(6.55, 'surprised'),
      // 還是好想打開
      ps(7.1, 'drool'),
      { at: 7.1, actor: 'pig', do: 'hop', amount: 2, dur: 0.3 },
    ],
    fx: [
      { at: 0.45, kind: 'pop', ...HEAD_R, emoji: '❓', dur: 0.5 },
      { at: 1.0, kind: 'burst', x: CX, y: 60, emoji: 'prop:smoke', n: 1, scale: 2.2, dur: 0.5 },
      { at: 1.1, kind: 'blow', x: CX - 14, y: 50, to: { x: PX + 4, y: 50 }, dur: 0.6 },
      { at: 1.2, kind: 'sweat', ...HEAD_R, dur: 0.6 },
      { at: 4.2, kind: 'pop', x: PX - 4, y: 44, emoji: '❓', dur: 0.4 },
      { at: 5.05, kind: 'burst', x: CRASH_X + 14, y: 58, n: 1, dur: 0.45 },
      { at: 5.25, kind: 'dizzy', x: CRASH_X, y: 50, dur: 0.9 },
      { at: 5.4, kind: 'pop', ...HEAD_R, emoji: '😆', dur: 0.7 },
      { at: 6.4, kind: 'burst', x: CX, y: 58, emoji: '✨', n: 6, dur: 0.6 },
      { at: 6.6, kind: 'sweat', ...HEAD_R, dur: 0.6 },
    ],
    camera: [...baseFrame(7.8), { at: 1.0, dur: 0.35, do: 'shake', amount: 1.2 }, { at: 5.05, dur: 0.4, do: 'shake', amount: 1.8 }],
    cues: [
      { at: 0.2, sfx: 'rumble' },
      { at: 1.0, sfx: 'poof' },
      { at: 1.05, sfx: 'rumble' },
      { at: 1.2, say: '是怪獸！小豬快跑！' },
      { at: 1.7, sfx: 'whoosh' },
      { at: 2.95, sfx: 'whoosh' },
      { at: 3.45, sfx: 'boing' },
      { at: 4.65, sfx: 'boing' },
      { at: 5.05, sfx: 'bonk' },
      { at: 6.0, sfx: 'whoosh' },
      { at: 6.4, sfx: 'tap' },
    ],
  }),

  // 好老！小豬走好慢！——啵！長出白鬍子、拄拐杖；啵！鬍子拖到地上、戴眼鏡、駝背。他拄著拐杖抖抖抖地往寶箱走，
  // 一隻蝸牛從後面追上來、超過他，他瞇眼「蛤？」，蝸牛先爬到金子上；他一腳踩到自己的鬍子，整隻撲倒。啵！變回來（回到 W2）
  'feel:老': scene({
    duration: 7.9,
    bg: DREAM,
    actors: [
      pig('happy', { flip: true }),
      chest(true),
      { id: 'snail', emoji: 'prop:snail', x: -12, y: gy(SN), size: SN, flip: true, hidden: true },
    ],
    moves: [
      { at: 0.1, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      // 啵！有一點老
      po(0.45, '1'),
      { at: 0.45, actor: 'pig', do: 'squash', amount: -0.1, dur: 0.3 },
      // 啵！好老
      po(1.25, ''),
      { at: 1.25, actor: 'pig', do: 'squash', amount: 0.15, dur: 0.35 },
      { at: 1.8, actor: 'pig', do: 'shake', amount: 0.4, dur: 0.5 },
      // 拄著拐杖，抖抖抖地走向寶箱
      po(2.3, '-walk'),
      { at: 2.3, actor: 'pig', do: 'moveTo', to: { x: OLD_TO, y: PY }, dur: 2.7, ease: 'linear' },
      ...[2.3, 2.85, 3.4, 4.5].map((at): Move => ({ at, actor: 'pig', do: 'hop', amount: 0.8, dur: 0.4 })),
      ...[2.5, 3.1, 4.6].map((at): Move => ({ at, actor: 'pig', do: 'shake', amount: 0.35, dur: 0.3 })),
      // 蝸牛從後面追上來、超過他
      { at: 2.2, actor: 'snail', do: 'enter', from: { x: -12, y: gy(SN) }, dur: 0.01 },
      { at: 2.25, actor: 'snail', do: 'moveTo', to: { x: 94, y: gy(SN) }, dur: 2.3, ease: 'linear' },
      // 蛤？
      po(3.75, '-huh'),
      { at: 3.75, actor: 'pig', do: 'tilt', amount: 6, dur: 0.5 },
      po(4.4, '-walk'),
      // 蝸牛先爬到金子上，得意
      { at: 4.6, actor: 'snail', do: 'moveTo', to: SNAIL_TOP, arc: 3, dur: 0.5 },
      { at: 5.3, actor: 'snail', do: 'hop', amount: 1.5, dur: 0.3 },
      // 踩到自己的鬍子，整隻撲倒
      po(5.05, '-trip'),
      { at: 5.05, actor: 'pig', do: 'squash', amount: 0.2, dur: 0.3 },
      // 啵！變回來，跳回原位
      ps(6.15, 'dizzy'),
      ps(6.55, 'happy'),
      { at: 6.55, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, arc: 8, dur: 0.45 },
      { at: 7.2, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      // 蝸牛也走了
      { at: 6.3, actor: 'snail', do: 'moveTo', to: { x: 178, y: gy(SN) }, arc: 4, dur: 1.2, ease: 'in' },
    ],
    fx: [
      smoke(0.45, { x: PX, y: 60 }, 30, 0.55),
      smoke(1.25, { x: PX, y: 60 }, 34, 0.6),
      { at: 1.35, kind: 'pop', ...HEAD_R, emoji: '😮', dur: 0.8 },
      { at: 2.6, kind: 'sweat', x: PX + 6, y: 46, dur: 0.6 },
      { at: 3.0, kind: 'pop', actor: 'snail', emoji: '💨', dur: 0.5 },
      { at: 3.8, kind: 'pop', x: 80, y: 44, emoji: '❓', dur: 0.7 },
      { at: 5.3, kind: 'pop', x: SNAIL_TOP.x, y: SNAIL_TOP.y - 2, emoji: '😏', dur: 0.9 },
      { at: 5.1, kind: 'burst', x: OLD_TO + 10, y: 70, n: 1, dur: 0.4 },
      { at: 5.3, kind: 'dizzy', x: OLD_TO + 8, y: 62, dur: 0.8 },
      smoke(6.15, { x: OLD_TO, y: 62 }, 34, 0.6),
      { at: 6.7, kind: 'pop', ...HEAD_R, emoji: '😅', dur: 1.0 },
    ],
    camera: [...baseFrame(7.9), { at: 5.05, dur: 0.35, do: 'shake', amount: 1.4 }],
    cues: [
      { at: 0.45, sfx: 'poof' },
      { at: 1.25, sfx: 'poof' },
      { at: 1.5, say: '好老！小豬走好慢！' },
      { at: 3.0, sfx: 'whoosh' },
      { at: 3.8, sfx: 'blip' },
      { at: 5.05, sfx: 'bonk' },
      { at: 5.6, sfx: 'tap' },
      { at: 6.15, sfx: 'poof' },
      { at: 7.2, sfx: 'boing' },
    ],
  }),

  // 好餓！小豬把雲吃了！——肚子咕嚕叫，他抓一個金幣咬——喀！牙好痛。三朵雲飄下來，他一口一朵，越吃越圓，圓到飄起來；
  // 打一個嗝，像洩了氣的氣球亂飛，縮回原本的大小，頭暈落地，再開心跳起來（回到 W2）
  'feel:餓': scene({
    duration: 8.0,
    bg: DREAM,
    actors: [
      pig('happy', { flip: true }),
      chest(true),
      { id: 'coin', emoji: '🪙', x: MOUTH_C.x, y: MOUTH_C.y, size: 6, float: true, pivot: 'center', hidden: true },
      ...CLOUDS.map((c) => ({ id: c.id, emoji: 'prop:cloud-snack', x: c.x, y: -14, size: c.size, float: true, pivot: 'center' as const, hidden: true })),
    ],
    moves: [
      // 咕嚕咕嚕
      ps(0.2, 'hungry'),
      { at: 0.25, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.3 },
      { at: 0.75, actor: 'pig', do: 'shake', amount: 0.9, dur: 0.45 },
      // 抓一個金幣來咬：喀！
      ps(1.2, 'drool'),
      { at: 1.25, actor: 'coin', do: 'pop', dur: 0.1 },
      { at: 1.3, actor: 'coin', do: 'moveTo', to: MOUTH(1), arc: 10, dur: 0.45 },
      ps(1.75, 'eat'),
      { at: 1.8, actor: 'pig', do: 'squash', amount: 0.2, dur: 0.2 },
      ps(2.0, 'cry'),
      { at: 2.0, actor: 'pig', do: 'shake', amount: 1.2, dur: 0.45 },
      { at: 2.0, actor: 'coin', do: 'moveTo', to: MOUTH_C, arc: 10, dur: 0.45 },
      { at: 2.0, actor: 'coin', do: 'spin', times: 2, dur: 0.45 },
      { at: 2.45, actor: 'coin', do: 'vanish', dur: 0.08 },
      // 雲飄下來，一口一朵，越吃越圓
      ...CLOUDS.flatMap((c, i): Move[] => [
        { at: r1(c.at - 0.45), actor: c.id, do: 'enter', from: { x: c.x, y: -14 }, dur: 0.01 },
        { at: r1(c.at - 0.4), actor: c.id, do: 'moveTo', to: cloudAt(KS[i]), dur: 0.4, ease: 'out' },
        { at: c.at, actor: c.id, do: 'moveTo', to: MOUTH(KS[i]), dur: 0.12, ease: 'in' },
        { at: c.at, actor: c.id, do: 'scaleTo', amount: 0.3, dur: 0.12 },
        { at: r1(c.at + 0.12), actor: c.id, do: 'vanish', dur: 0.05 },
        { at: r1(c.at + 0.12), actor: 'pig', do: 'scaleTo', amount: KS[i + 1] / KS[i], dur: 0.25, ease: 'back' },
      ]),
      ps(2.55, 'drool'),
      ...CLOUDS.flatMap((c): Move[] => [ps(r1(c.at - 0.08), 'eat'), ps(r1(c.at + 0.3), 'drool')]),
      // 圓到飄起來
      ps(4.55, 'full'),
      { at: 4.7, actor: 'pig', do: 'moveTo', to: { x: PX + 4, y: PY - 14 }, dur: 0.8, ease: 'out' },
      { at: 5.0, actor: 'pig', do: 'tilt', amount: 6, dur: 0.6 },
      // 嗝！洩了氣亂飛
      { at: 5.6, actor: 'pig', do: 'squash', amount: -0.15, dur: 0.2 },
      ps(5.75, 'surprised'),
      ...DEFLATE.map((to, i): Move => ({ at: r1(5.8 + 0.18 * i), actor: 'pig', do: 'moveTo', to, dur: 0.18, ease: 'linear' })),
      { at: 5.8, actor: 'pig', do: 'spin', times: 2, dur: 0.72, pivot: 'center' },
      { at: 5.8, actor: 'pig', do: 'scaleTo', amount: 1 / KS[KS.length - 1], dur: 0.7, ease: 'in' },
      { at: 6.52, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.18, ease: 'in' },
      ps(6.7, 'dizzy'),
      ps(7.3, 'happy'),
      { at: 7.3, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
    ],
    fx: [
      { at: 0.3, kind: 'pop', ...HEAD_R, emoji: '😮', dur: 0.7 },
      { at: 1.85, kind: 'burst', x: MOUTH(1).x + 2, y: MOUTH(1).y - 1, n: 1, dur: 0.35 },
      { at: 2.0, kind: 'pop', ...HEAD_R, emoji: '🦷', dur: 0.7 },
      ...CLOUDS.map((c, i): Fx => ({ at: r1(c.at + 0.12), kind: 'burst', x: MOUTH(KS[i]).x + 2, y: MOUTH(KS[i]).y, emoji: '☁️', n: 5, scale: 0.8, dur: 0.5 })),
      { at: 4.6, kind: 'pop', x: PX + 10, y: 26, emoji: '😋', dur: 1.0 },
      { at: 5.65, kind: 'burst', x: PX + 16, y: 40, emoji: '☁️', n: 1, scale: 1.4, dur: 0.6 },
      { at: 5.8, kind: 'blow', x: PX - 4, y: 50, to: { x: 30, y: 60 }, dur: 0.7 },
      { at: 6.75, kind: 'dizzy', x: PX, y: 50, dur: 0.6 },
    ],
    camera: [...baseFrame(8.0), zoom(4.4, 0.6, 1.15, 84, 50), BASE(6.6, 0.5)],
    cues: [
      { at: 0.25, sfx: 'rumble' },
      { at: 0.75, sfx: 'rumble' },
      { at: 1.85, sfx: 'crack' },
      ...CLOUDS.map((c) => ({ at: r1(c.at + 0.1), sfx: 'gulp' as const })),
      { at: 2.6, say: '好餓！小豬把雲吃了！' },
      { at: 5.65, sfx: 'hic' },
      { at: 5.8, sfx: 'deflate' },
      { at: 6.7, sfx: 'bonk' },
    ],
  }),

  // 早上了。小豬在吃什麼？——啵！回到房間：小豬還趴著睡，嘴巴一直咬一直咬，羽毛一直飛出來——是枕頭！
  // 他醒過來，枕頭還咬在嘴上；一甩，枕頭飛出去、羽毛炸開，黏在他的下巴上
  wake: scene({
    duration: 6.6,
    bg: DAY,
    actors: [
      pig('sleep'),
      chest(true),
      pillow({ hidden: true }),
      ...beard({ hidden: true }),
    ],
    moves: [
      { at: 0.05, actor: 'chest', do: 'vanish', dur: 0.08 },
      { at: 0.1, actor: 'pillow', do: 'pop', dur: 0.15 },
      // 一直咬一直咬
      ...CHEW.flatMap((at): Move[] => [
        { at, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.25 },
        { at, actor: 'pillow', do: 'squash', amount: -0.16, dur: 0.25 },
        { at, actor: 'pillow', do: 'shake', amount: 0.8, dur: 0.25 },
      ]),
      // 醒了：枕頭還咬在嘴上
      ps(2.75, 'surprised'),
      { at: 2.75, actor: 'pig', do: 'hop', amount: 6, dur: 0.4 },
      { at: 2.75, actor: 'pillow', do: 'moveTo', to: PILLOW_MOUTH, dur: 0.2, ease: 'out' },
      { at: 3.0, actor: 'pillow', do: 'hop', amount: 6, dur: 0.2 },
      { at: 3.5, actor: 'pig', do: 'shake', amount: 0.8, dur: 0.3 },
      // 一甩：枕頭飛出去，羽毛炸開
      { at: 4.0, actor: 'pig', do: 'shake', amount: 2, dur: 0.4 },
      { at: 4.15, actor: 'pillow', do: 'moveTo', to: PILLOW_OFF, arc: 12, dur: 0.5, ease: 'out' },
      { at: 4.15, actor: 'pillow', do: 'spin', times: -1, dur: 0.5, pivot: 'center' },
      ...BEARD.map((_, i): Move => ({ at: r1(4.35 + 0.05 * i), actor: `f${i}`, do: 'pop', dur: 0.15 })),
      { at: 4.7, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      { at: 5.6, actor: 'pig', do: 'tilt', amount: -5, dur: 0.5 },
    ],
    fx: [
      smoke(0, { x: PX, y: 62 }, 50, 0.8),
      smoke(0, { x: CX, y: 60 }, 34, 0.7),
      ...CHEW.map((at): Fx => ({ at, kind: 'burst', x: LX + 2, y: 66, emoji: 'prop:feather', n: 4, dur: 0.6 })),
      // 他還在夢裡吃東西
      { at: 0.9, kind: 'bubble', x: 56, y: 62, emoji: '😋', scale: 1.6, dur: 1.7 },
      { at: 2.8, kind: 'pop', x: PX - 4, y: 42, emoji: '❗', dur: 0.6 },
      { at: 3.4, kind: 'pop', x: PX - 4, y: 42, emoji: '😳', dur: 0.6 },
      { at: 4.2, kind: 'burst', x: PX - 6, y: 58, emoji: 'prop:feather', n: 10, dur: 0.9 },
      { at: 4.3, kind: 'burst', x: PX - 10, y: 62, emoji: 'prop:smoke', n: 1, scale: 1.2, dur: 0.4 },
      { at: 5.0, kind: 'pop', x: PX - 4, y: 42, emoji: '❓', dur: 0.9 },
    ],
    camera: [BASE(-0.3, 0.01), BED(0.4, 0.6), zoom(2.6, 0.5, 1.4, 68, 58), { at: 4.15, dur: 0.3, do: 'shake', amount: 1 }],
    cues: [
      { at: 0, sfx: 'poof' },
      { at: 0.6, say: '早上了。小豬在吃什麼？' },
      ...CHEW.filter((_, i) => i % 2).map((at) => ({ at, sfx: 'gulp' as const })),
      { at: 0.75, sfx: 'tap' },
      { at: 2.75, sfx: 'boing' },
      { at: 4.15, sfx: 'whoosh' },
      { at: 4.3, sfx: 'poof' },
    ],
  }),

  // 看！小豬真的老了！——羽毛黏成一把白鬍子，他摸著「鬍子」想到夢裡的老小豬；一根羽毛搔到鼻子，哈啾！羽毛全飛走。
  // 肚子又叫了，他看著枕頭流口水，撲上去抱著又睡了
  end: scene({
    duration: 7.9,
    bg: DAY,
    actors: [
      pig('surprised'),
      pillow({ ...PILLOW_OFF }),
      ...beard(),
    ],
    moves: [
      ps(0.35, 'ponder'),
      { at: 1.2, actor: 'pig', do: 'tilt', amount: -5, dur: 0.6 },
      { at: 1.9, actor: 'pig', do: 'tilt', amount: 5, dur: 0.6 },
      // 一根羽毛飄到鼻子上
      { at: 2.4, actor: 'f2', do: 'moveTo', to: NOSE, dur: 0.4, ease: 'out' },
      { at: 2.85, actor: 'f2', do: 'shake', amount: 0.5, dur: 0.4 },
      ps(2.8, 'surprised'),
      { at: 3.0, actor: 'pig', do: 'squash', amount: -0.15, dur: 0.35 },
      // 哈啾！
      ps(3.35, 'sneeze'),
      { at: 3.35, actor: 'pig', do: 'squash', amount: 0.2, dur: 0.3 },
      ...BEARD.map((_, i): Move => ({ at: 3.4, actor: `f${i}`, do: 'moveTo', to: { x: 6 + 7 * i, y: 40 + 6 * (i % 3) }, arc: 4, dur: 0.6, ease: 'out' })),
      ...BEARD.map((_, i): Move => ({ at: 3.4, actor: `f${i}`, do: 'spin', times: i % 2 ? 2 : -2, dur: 0.6 })),
      ...BEARD.map((_, i): Move => ({ at: 3.95, actor: `f${i}`, do: 'vanish', dur: 0.15 })),
      ps(4.0, 'laugh'),
      { at: 4.05, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      // 肚子又叫了……看著枕頭
      ps(4.8, 'hungry'),
      { at: 4.85, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.3 },
      ps(5.4, 'drool'),
      { at: 5.4, actor: 'pillow', do: 'hop', amount: 1, dur: 0.25 },
      // 撲上去，抱著又睡了
      { at: 5.85, actor: 'pig', do: 'moveTo', to: { x: END_X, y: PY }, arc: 8, dur: 0.4 },
      ps(6.2, 'sleep'),
      { at: 6.25, actor: 'pillow', do: 'squash', amount: 0.25, dur: 0.3 },
      // 又夢到吃雲了：喀滋喀滋咬枕頭
      ...[6.95, 7.3].flatMap((at): Move[] => [
        { at, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.25 },
        { at, actor: 'pillow', do: 'shake', amount: 0.8, dur: 0.25 },
      ]),
    ],
    fx: [
      { at: 0.6, kind: 'bubble', x: 62, y: 52, emoji: 'prop:pig-old', scale: 2.4, dur: 1.9 },
      { at: 2.95, kind: 'pop', x: PX - 4, y: 42, emoji: '😖', dur: 0.4 },
      { at: 3.4, kind: 'blow', x: NOSE.x - 2, y: NOSE.y, to: { x: 20, y: 50 }, dur: 0.6 },
      { at: 4.1, kind: 'pop', x: PX - 4, y: 42, emoji: '😆', dur: 0.8 },
      { at: 5.45, kind: 'pop', x: PX - 4, y: 42, emoji: '😋', dur: 0.5 },
      { at: 6.4, kind: 'bubble', x: END_X - 12, y: 64, emoji: '😋', scale: 1.5, dur: 1.2 },
      { at: 7.1, kind: 'zzz', x: END_X - 6, y: 62, dur: 0.8 },
      ...[6.95, 7.3].map((at): Fx => ({ at, kind: 'burst', x: PILLOW_OFF.x + 4, y: 66, emoji: 'prop:feather', n: 4, dur: 0.6 })),
    ],
    camera: [zoom(-0.3, 0.01, 1.4, 68, 58), { at: 3.35, dur: 0.3, do: 'shake', amount: 1 }, zoom(5.6, 0.6, 1.5, 56, 66)],
    cues: [
      { at: 0.8, say: '看！小豬真的老了！' },
      { at: 3.35, sfx: 'achoo' },
      { at: 4.05, sfx: 'boing' },
      { at: 4.8, sfx: 'rumble' },
      { at: 5.85, sfx: 'whoosh' },
      { at: 6.2, sfx: 'plop' },
      { at: 6.95, sfx: 'gulp' },
      { at: 7.3, sfx: 'gulp' },
    ],
  }),
}

export default scenes
