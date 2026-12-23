import { scene } from '../scene'
import { pressStack } from '../../anim/helpers'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 一個蛋來吃餅：一早人馬機器人（hero:flyking）跟火車衝鋒（hero:trainmachine）的早餐店還沒開，人馬在打哈欠、火車站著打瞌睡。
// 門碰碰響，一個蛋在門口跳，跳過人馬的頭、落在桌上。蛋說要吃餅：人馬拿起鍋子，啵！鍋裡冒出一個餅；火車張開手「丟過來！」
// 大力：人馬蹲下去憋氣，連人帶鍋轉一圈甩出去，餅咻一聲飛出畫面、在天上閃一下，安靜……掉回來啪一聲蓋在人馬頭上變帽子。
//   人馬還以為很帥，火車笑翻，蛋氣得跳腳；人馬冒汗把帽子拿下來放回鍋裡（回到 W1）。
// 小力：人馬踮腳、用一根手指的力氣輕輕一挑，餅慢慢飄起來、從蛋的頭上擦過去（蛋縮頭），火車伸手軟軟接住、高高舉起來。
// 火車說「人馬，你來接！」：人馬把空鍋往後一丟、張開雙手等，火車把餅舉到頭後面準備丟（W2）。
// 用手接：人馬伸出一隻手，鏡頭推到那隻手；燙燙的餅在手掌上彈起來、又彈起來，越彈越低，人馬吹一吹，才穩穩托在手上（E）。
// 用嘴接：鏡頭推到人馬張大的嘴，餅啪一聲整片蓋在臉上變成大餅臉；人馬看不見、伸手亂摸，嚼兩口，雙手用力拔——啵！
//   拔下來跌一屁股，餅彈起來掉回手上（E）。
// 給你餅：人馬把餅放在蛋前面。蛋開心跳一下，接著開始發抖；燈暗下來只剩蛋亮著，大家湊過去看，蛋越抖越大力、喀喀響。
// 小鳥：蛋殼上面那一半飛走，跳出一隻小鳥；小鳥三口吃光餅、肚子變圓，把剩下的半個蛋殼一踢，蛋殼翻過來戴在人馬頭上變帽子。
//   （早餐店 src/play/breakfastScenes.ts 的 hat 就是這頂，戴在頭上的樣子要跟這裡一樣）
//
// 站位（接戲靠這幾個數字）：門 x 14；人馬 x 50（flip 面向右）；桌子 x 84；蛋站在桌上 x 90；火車 x 116（圖朝左＝面向桌子）。
// 位置都照引擎放大後（castScale）的大小算：手、頭頂、嘴的位置用 hp／tp 從圖上的比例換過來，改角色大小不用重算。
// W1（等他選「用＿力」）：人馬 reach 拿著鍋子，餅平躺在鍋裡；火車 hug 張開手。「大」演完回到這裡。
// W2（等他選「用＿接」）：鍋子在門邊地上；人馬 hug 張開手；火車 throw，餅舉在頭後面。
// E（兩個「接」的結尾、給你餅的開頭）：人馬 reach，餅平躺在伸出去的手上；火車 idle。
// 餅（prop:pancake）的圖是從上面看的圓餅：平躺時 stretchTo 壓成扁橢圓（FLAT），飛起來才恢復圓的。每一段開頭都要先壓扁一次。
type Cue = Clip['cues'][number]
type Cam = NonNullable<Clip['camera']>[number]
const BG = { top: '#ffdab3', bottom: '#fff4cc', floor: '#c8956e', scenery: 'room' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale），下面的位置都照放大後的大小算 */
const eff = (size: number) => size * castScale(size)

const HS = 29
const HG = gy(HS)
const HX = 50
const TS = 27
const TG = gy(TS)
const TX = 116
const BX = 84
const BS = 26
const DOOR_X = 14
const PS = 14
const CS = 7
const ES = 12
const FLAT = 1.4
const [HE, TE, PE, CE, EE] = [eff(HS), eff(TS), eff(PS), eff(CS), eff(ES)]

const H = (pose: string) => `hero:flyking/${pose}`
const T = (pose: string) => `hero:trainmachine/${pose}`
const hs = (at: number, pose: string): Move => ({ at, actor: 'horse', do: 'swap', emoji: H(pose) })
const ts = (at: number, pose: string): Move => ({ at, actor: 'train', do: 'swap', emoji: T(pose) })

/** 人馬（flip 面向右）圖上的一點（u、v 是原圖朝左時的幾分之幾）在舞台上的位置：站在地上，腳底在 77 */
const hp = (u: number, v: number, x = HX): Vec => ({ x: r1(x + (0.5 - u) * HE), y: r1(77 - 0.92 * HE + v * HE) })
/** 火車（朝左）圖上的一點 */
const tp = (u: number, v: number, x = TX): Vec => ({ x: r1(x + (u - 0.5) * TE), y: r1(77 - 0.92 * TE + v * TE) })

/** 餅的位置：給「看起來的中心」，換成劇本的 x、y。平躺（壓扁、以腳底為準）跟圓的（飛在空中）不一樣 */
const flatAt = (c: Vec, k = 1): Vec => ({ x: r1(c.x), y: r1(c.y + 0.39 * CE * k / FLAT - 0.42 * CE) })
const roundAt = (c: Vec, k = 1): Vec => ({ x: r1(c.x), y: r1(c.y + 0.42 * CE * (k - 1)) })

/** 人馬各個姿勢的頭頂（安全帽最上面，不算角）：帽子戴在這裡 */
const HEAD: Record<string, [number, number]> = {
  idle: [0.38, 0.06], surprised: [0.37, 0.06], smug: [0.4, 0.1], laugh: [0.4, 0.08], happy: [0.47, 0.12], reach: [0.47, 0.08],
}
const headTop = (pose: string, x = HX) => hp(HEAD[pose][0], HEAD[pose][1], x)

/** 鍋子（鍋柄尾巴在圖的 (0.04, 0.6)、鍋子中間在 (0.7, 0.7)）：拿在人馬 reach 伸出去的手上；放在桌上；丟到門邊地上 */
const REACH = hp(0.07, 0.42)
const PAN_HAND: Vec = { x: r1(REACH.x + 0.46 * PE), y: r1(REACH.y - 0.1 * PE) }
const PAN_TABLE: Vec = { x: 72, y: r1(59 - 0.46 * PE) }
const PAN_FLOOR: Vec = { x: 30, y: r1(77 - 0.46 * PE) }
/** 餅平躺在鍋裡（鍋子在手上） */
const CAKE_PAN = flatAt({ x: PAN_HAND.x + 0.2 * PE, y: PAN_HAND.y + 0.1 * PE })
/** 餅平躺著戴在人馬頭上（帽子，放大 HAT_K 倍才蓋得住整個頭）：餅的下緣比頭頂低一點 */
const HAT_K = 1.3
const cakeHat = (pose: string, x = HX): Vec => { const p = headTop(pose, x); return flatAt({ x: p.x, y: p.y + 1 }, HAT_K) }
/** 人馬 reach 伸出去的手上托著餅（E） */
const CAKE_HAND = flatAt({ x: REACH.x + 3, y: REACH.y - 1 })
/** 用手接：餅落在 reach 伸出去的手掌上（圓的、剛碰到手） */
const HAND_UP = roundAt({ x: REACH.x + 3, y: REACH.y - 4 })
/** 火車：hug 前面那隻手、lift 舉在頭上、throw 舉在頭後面 */
const TRAIN_HUG = flatAt({ x: tp(0.05, 0.42).x, y: tp(0.05, 0.42).y - 2 })
const TRAIN_LIFT = flatAt({ x: tp(0.475, 0.1).x, y: tp(0.475, 0.1).y - 3 })
const TRAIN_THROW = flatAt({ x: tp(0.07, 0.22).x, y: tp(0.07, 0.22).y - 2 })
/** 桌面：蛋站在上面；餅放在蛋的前面 */
const EGG: Vec = { x: 90, y: r1(56 - 0.37 * EE) }
const CAKE_TABLE = flatAt({ x: 77, y: 56.5 })
/** 蛋在門口的地上 */
const EGG_DOOR: Vec = { x: 30, y: r1(76.5 - 0.37 * EE) }
/** 用嘴接：eat 張大的嘴；餅飛到嘴前面（還是圓的）；啪一聲放大 FACE_K 倍整片蓋住臉 */
const MOUTH = hp(0.3, 0.33)
const FACE = roundAt(MOUTH)
const FACE_K = 2.15
const faceOf = (u: number, v: number, x = HX) => roundAt(hp(u, v, x), FACE_K)
const FACE_BIG = faceOf(0.35, 0.27)
/** reach 那張的臉比 surprised 偏後一點（轉身朝左摸的時候臉在另一邊）；pull 那張蹲低了，臉也低一點 */
const FACE_REACH = (x: number) => faceOf(0.45, 0.27, x)
const FACE_REACH_LEFT = (x: number): Vec => ({ ...FACE_REACH(x), x: r1(x + (0.45 - 0.5) * HE) })
const FACE_PULL = faceOf(0.38, 0.38)

const door: Actor = { id: 'door', emoji: '🚪', x: DOOR_X, y: gy(34), size: 34 }
const table: Actor = { id: 'table', emoji: 'prop:table', x: BX, y: gy(BS), size: BS }
const pan = (at: Vec = PAN_HAND, more: Partial<Actor> = {}): Actor => ({ id: 'pan', emoji: 'prop:pan', ...at, size: PS, float: true, ...more })
const cake = (at: Vec, more: Partial<Actor> = {}): Actor => ({ id: 'cake', emoji: 'prop:pancake', ...at, size: CS, float: true, pivot: 'center', ...more })
const egg = (at: Vec = EGG, more: Partial<Actor> = {}): Actor => ({ id: 'egg', emoji: 'prop:egg', ...at, size: ES, float: true, ...more })
const horse = (pose = 'reach', x = HX, more: Partial<Actor> = {}): Actor => ({ id: 'horse', emoji: H(pose), x, y: HG, size: HS, flip: true, ...more })
const train = (pose = 'idle', x = TX, more: Partial<Actor> = {}): Actor => ({ id: 'train', emoji: T(pose), x, y: TG, size: TS, ...more })

/** 餅平躺（壓成扁橢圓）／恢復圓的（飛起來） */
const flat = (at: number, dur = 0): Move => ({ at, actor: 'cake', do: 'stretchTo', amount: FLAT, dur })
const round = (at: number, dur = 0.15): Move => ({ at, actor: 'cake', do: 'stretchTo', amount: 1 / FLAT, dur })
const to = (at: number, actor: string, p: Vec, dur: number, arc = 0, more: Partial<Move> = {}): Move => ({ at, actor, do: 'moveTo', to: p, dur, arc, ...more })
const hopAll = (at: number, ids: string[], amount: number, dur: number): Move[] => ids.map((actor) => ({ at, actor, do: 'hop', amount, dur }))

/** 換頁時鏡頭不跳：每一段開頭、結尾都定在（幾乎）全景，中間交給自動取景 */
const holdWide = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.02, to: { x: 80, y: 45 } })
const release = (at: number, dur = 0.6): Cam => ({ at, dur, do: 'zoom', amount: 1 })
const START = holdWide(-0.3, 0.01)
const frame = (duration: number, rel = 0.4): Cam[] => [START, release(rel), holdWide(duration - 0.8, 0.5)]
/** 「蛋裡是誰？」那一段鏡頭推近到蛋，一直到小鳥跳出來（跨兩頁，數字要一樣） */
const EGG_CAM: Cam = { at: 0, dur: 0, do: 'zoom', amount: 1.45, to: { x: 84, y: 54 } }
/** 小鳥站在桌上 */
const BIRD = 11
const BIRD_Y = r1(57.5 - 0.38 * eff(BIRD))
/** 蛋殼帽：小鳥踢過來時放大這麼多（蛋本來比人馬的頭小） */
const SHELL_K = 1.4
/** 蛋殼帽戴在頭上：rotateTo 180（以中心轉）以後切口在角色 y 往上 0.42 × 大小 × (k − 1) 的地方，切口要比頭頂低一點才像戴著 */
const shellHat = (pose: string, x = HX): Vec => { const p = headTop(pose, x); return { x: p.x, y: r1(p.y + 3.5 + 0.42 * EE * (SHELL_K - 1)) } }

const scenes: Scenes = {
  // 一早，一個蛋在門口跳。——人馬打哈欠、火車站著打瞌睡；門碰碰響，一個蛋在門口跳，人馬轉頭看；
  // 蛋蹲低、一跳飛過人馬的頭（人馬抱頭蹲下），落在桌上；大家看著它
  knock: scene({
    duration: 5.8,
    bg: BG,
    actors: [door, table, pan(PAN_TABLE), egg(EGG_DOOR, { hidden: true }), horse('yawn'), train('doze')],
    moves: [
      { at: 0.3, actor: 'door', do: 'shake', amount: 0.9, dur: 0.25 },
      { at: 0.65, actor: 'door', do: 'shake', amount: 0.9, dur: 0.25 },
      // 門口冒出一個蛋，一直跳
      { at: 0.95, actor: 'egg', do: 'pop', dur: 0.3 },
      ...[1.3, 1.7, 2.1, 2.5].map((at, i): Move => ({ at, actor: 'egg', do: 'hop', amount: 5 + i * 1.5, dur: 0.36 })),
      // 人馬轉頭看
      hs(1.0, 'surprised'),
      { at: 1.0, actor: 'horse', do: 'flip' },
      { at: 1.0, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      ts(1.4, 'surprised'),
      { at: 1.4, actor: 'train', do: 'hop', amount: 3, dur: 0.3 },
      // 蹲低，一跳飛過人馬的頭
      { at: 2.9, actor: 'egg', do: 'squash', amount: 0.35, dur: 0.3 },
      to(3.2, 'egg', EGG, 0.75, 32),
      { at: 3.2, actor: 'egg', do: 'spin', times: 1, dur: 0.75, pivot: 'center' },
      hs(3.25, 'duck'),
      // 落在桌上
      { at: 3.95, actor: 'egg', do: 'squash', amount: 0.4, dur: 0.3 },
      { at: 3.95, actor: 'table', do: 'shake', amount: 0.5, dur: 0.25 },
      { at: 4.2, actor: 'horse', do: 'flip' },
      hs(4.2, 'surprised'),
      { at: 4.25, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      ts(4.1, 'idle'),
      { at: 4.6, actor: 'egg', do: 'tilt', amount: -12, dur: 0.4 },
      { at: 5.0, actor: 'egg', do: 'hop', amount: 3, dur: 0.3 },
      hs(5.1, 'idle'),
    ],
    fx: [
      { at: 0.0, kind: 'zzz', actor: 'train', dur: 1.3 },
      { at: 0.3, kind: 'burst', x: DOOR_X + 6, y: 52, emoji: '💥', n: 1, dur: 0.25, scale: 0.7 },
      { at: 0.65, kind: 'burst', x: DOOR_X + 6, y: 52, emoji: '💥', n: 1, dur: 0.25, scale: 0.7 },
      { at: 1.05, kind: 'pop', actor: 'horse', emoji: '❗', dur: 0.7, scale: 1.3 },
      { at: 1.45, kind: 'pop', actor: 'train', emoji: '❓', dur: 0.8, scale: 1.3 },
      { at: 3.25, kind: 'sweat', actor: 'horse', dur: 0.6 },
      { at: 3.95, kind: 'puff', actor: 'egg', n: 4, dur: 0.4 },
      { at: 4.3, kind: 'pop', actor: 'egg', emoji: '👋', dur: 0.9, scale: 1.3 },
    ],
    camera: [...frame(5.8, 0.3), { at: 3.95, dur: 0.25, do: 'shake', amount: 0.6 }],
    cues: [
      { at: 0.3, sfx: 'tap' },
      { at: 0.65, sfx: 'tap' },
      { at: 1.1, say: '一早，一個蛋在門口跳。' },
      { at: 1.3, sfx: 'boing' },
      { at: 2.1, sfx: 'boing' },
      { at: 3.2, sfx: 'whoosh' },
      { at: 3.95, sfx: 'plop' },
      { at: 5, sfx: 'boing' },
    ],
  }),

  // 蛋說，我要一個餅！——蛋清清喉嚨跳兩下，頭上冒出餅的泡泡；人馬想到了，拿起鍋子，啵！鍋裡冒出一個餅，往上一翻；
  // 蛋開心得跳；火車張開雙手「丟過來！」（W1）
  order: scene({
    duration: 5.4,
    bg: BG,
    actors: [door, table, pan(PAN_TABLE), egg(), horse('idle'), train(), cake(CAKE_PAN, { hidden: true })],
    moves: [
      { at: 0.2, actor: 'egg', do: 'hop', amount: 3, dur: 0.25 },
      { at: 0.5, actor: 'egg', do: 'hop', amount: 3, dur: 0.25 },
      ...[1.3, 1.6, 1.9, 2.2].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.3 })),
      hs(1.2, 'know'),
      { at: 1.2, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      ts(1.3, 'surprised'),
      // 拿起鍋子
      hs(1.9, 'reach'),
      to(1.9, 'pan', PAN_HAND, 0.35, 4),
      // 啵！冒出一個餅，往上一翻
      { at: 2.5, actor: 'cake', do: 'pop', dur: 0.3 },
      flat(2.5),
      { at: 3.0, actor: 'pan', do: 'hop', amount: 1.5, dur: 0.2 },
      { at: 3.0, actor: 'cake', do: 'hop', amount: 9, dur: 0.5 },
      { at: 3.0, actor: 'cake', do: 'spin', times: 1, dur: 0.5 },
      { at: 3.5, actor: 'pan', do: 'hop', amount: -1, dur: 0.2 },
      // 蛋開心得跳
      { at: 3.6, actor: 'egg', do: 'hop', amount: 5, dur: 0.35 },
      { at: 4.0, actor: 'egg', do: 'hop', amount: 4, dur: 0.3 },
      // 火車：丟過來！
      ts(3.7, 'hug'),
      { at: 3.75, actor: 'train', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.4, actor: 'train', do: 'squash', amount: -0.08, dur: 0.35 },
    ],
    fx: [
      { at: 0.7, kind: 'bubble', actor: 'egg', emoji: 'prop:pancake', dur: 2.0 },
      { at: 1.25, kind: 'pop', actor: 'horse', emoji: '💡', dur: 0.8, scale: 1.3 },
      { at: 2.5, kind: 'burst', actor: 'cake', emoji: '✨', n: 7, dy: 4, dur: 0.6 },
      { at: 2.6, kind: 'zzz', actor: 'cake', emoji: '♨️', dy: 2, dur: 1.6 },
      { at: 3.65, kind: 'pop', actor: 'egg', emoji: '😍', dur: 0.9, scale: 1.3 },
      { at: 3.8, kind: 'pop', actor: 'train', emoji: '👋', dur: 1.0, scale: 1.3 },
    ],
    camera: frame(5.4, 0.3),
    cues: [
      { at: 0.2, sfx: 'blip' },
      { at: 0.5, sfx: 'blip' },
      { at: 0.75, say: '蛋說，我要一個餅！' },
      { at: 2.0, sfx: 'clink' },
      { at: 2.5, sfx: 'poof' },
      { at: 3.0, sfx: 'whoosh' },
      { at: 3.5, sfx: 'tap' },
    ],
  }),

  // 用大力！——人馬憋氣蹲低、全身發抖蓄力（💪），連人帶鍋轉一圈甩出去：餅咻一聲飛出畫面，在天上閃一下；
  // 大家抬頭看……安靜……咻——啪！餅掉回來蓋在人馬頭上變帽子。人馬還以為很帥，火車笑翻，蛋氣得跳腳；
  // 人馬冒汗，把帽子拿下來放回鍋裡（回到 W1）
  'toss:大': scene({
    duration: 6.6,
    bg: BG,
    actors: [door, table, pan(), egg(), horse('reach'), train('hug'), cake(CAKE_PAN)],
    moves: [
      flat(0),
      // 蓄力：蹲低、發抖
      hs(0.1, 'pull'),
      { at: 0.1, actor: 'horse', do: 'shake', amount: 0.7, dur: 0.8 },
      { at: 0.1, actor: 'pan', do: 'shake', amount: 0.7, dur: 0.8 },
      { at: 0.1, actor: 'cake', do: 'shake', amount: 0.7, dur: 0.8 },
      ts(0.45, 'surprised'),
      { at: 0.5, actor: 'egg', do: 'shake', amount: 0.5, dur: 0.5 },
      // 轉一圈甩出去
      hs(0.95, 'throw'),
      { at: 0.95, actor: 'horse', do: 'spin', times: 1, dur: 0.4, pivot: 'center' },
      { at: 0.95, actor: 'pan', do: 'rotateTo', amount: -50, dur: 0.15 },
      { at: 1.15, actor: 'pan', do: 'rotateTo', amount: 50, dur: 0.3 },
      round(0.95, 0.1),
      to(0.95, 'cake', { x: 78, y: -30 }, 0.35, 0, { ease: 'out' }),
      { at: 0.95, actor: 'cake', do: 'spin', times: 2, dur: 0.35 },
      ts(1.0, 'duck'),
      { at: 1.0, actor: 'egg', do: 'squash', amount: 0.3, dur: 0.4 },
      // 指著天上：飛到哪裡去了？
      hs(1.45, 'point'),
      { at: 1.45, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      ts(1.7, 'peek'),
      hs(2.1, 'surprised'),
      // 咻——啪！掉回來蓋在頭上
      to(2.1, 'cake', { ...cakeHat('surprised'), y: -24 }, 0.01),
      to(2.15, 'cake', cakeHat('surprised'), 0.3, 0, { ease: 'in' }),
      { at: 2.15, actor: 'cake', do: 'spin', times: 2, dur: 0.3 },
      flat(2.45, 0.08),
      { at: 2.45, actor: 'cake', do: 'scaleTo', amount: HAT_K, dur: 0.15, ease: 'back' },
      { at: 2.45, actor: 'horse', do: 'squash', amount: 0.3, dur: 0.3 },
      ...pressStack(2.45, 0.3, 0.3, HE, ['cake']),
      // 還以為很帥
      hs(3.0, 'smug'),
      to(3.0, 'cake', cakeHat('smug'), 0.05),
      ...hopAll(3.3, ['horse', 'cake'], 3, 0.3),
      ...hopAll(3.75, ['horse', 'cake'], 2, 0.25),
      ts(3.0, 'laugh'),
      ...[3.1, 3.45, 3.8].map((at): Move => ({ at, actor: 'train', do: 'hop', amount: 4, dur: 0.3 })),
      // 蛋氣得跳腳
      ...[3.3, 3.6, 3.9, 4.2].map((at): Move => ({ at, actor: 'egg', do: 'hop', amount: 3, dur: 0.25 })),
      // 冒汗，拿下來放回鍋裡
      hs(4.35, 'surprised'),
      to(4.35, 'cake', cakeHat('surprised'), 0.05),
      hs(4.8, 'reach'),
      to(4.85, 'cake', CAKE_PAN, 0.45, 8),
      { at: 4.85, actor: 'cake', do: 'scaleTo', amount: 1 / HAT_K, dur: 0.45 },
      { at: 5.3, actor: 'cake', do: 'squash', amount: 0.25, dur: 0.2 },
      { at: 5.3, actor: 'pan', do: 'hop', amount: -1, dur: 0.2 },
      ts(5.0, 'hug'),
    ],
    fx: [
      { at: 0.1, kind: 'pop', actor: 'horse', emoji: '💪', dur: 0.9, scale: 1.8 },
      { at: 0.4, kind: 'sweat', actor: 'horse', dur: 0.5 },
      { at: 0.95, kind: 'puff', actor: 'horse', n: 6, dur: 0.5 },
      { at: 0.95, kind: 'swoosh', actor: 'horse', to: { x: 120, y: 40 }, n: 16, color: '#FFFFFF', width: 2.4, dur: 0.35 },
      { at: 1.05, kind: 'sweat', actor: 'train', dur: 0.6 },
      // 在天上閃一下
      { at: 1.5, kind: 'burst', x: 78, y: 12, emoji: '✨', n: 1, dur: 0.5, scale: 1.8 },
      { at: 1.55, kind: 'pop', actor: 'horse', emoji: '❓', dur: 0.6, scale: 1.3 },
      { at: 2.5, kind: 'burst', actor: 'horse', emoji: '⭐', n: 6, dur: 0.6 },
      { at: 3.0, kind: 'burst', actor: 'cake', emoji: '✨', n: 6, dur: 0.7 },
      { at: 3.35, kind: 'pop', actor: 'egg', emoji: '💢', dur: 1.0, scale: 1.3 },
      { at: 4.4, kind: 'sweat', actor: 'horse', dur: 0.7 },
    ],
    camera: [
      ...frame(6.6, 0.2),
      { at: 0.95, dur: 0.4, do: 'shake', amount: 1.4 },
      { at: 2.45, dur: 0.3, do: 'shake', amount: 1.2 },
      { at: 2.45, dur: 0.35, do: 'punch', amount: 0.07, to: { x: 54, y: 52 } },
    ],
    cues: [
      { at: 0.1, sfx: 'rumble' },
      { at: 0.95, sfx: 'whoosh' },
      { at: 1.0, say: '餅飛上天，回來變帽子！' },
      { at: 1.5, sfx: 'blip' },
      { at: 2.1, sfx: 'whoosh' },
      { at: 2.45, sfx: 'plop' },
      { at: 3, sfx: 'clink' },
      { at: 5.3, sfx: 'tap' },
    ],
  }),

  // 用小力！——人馬踮腳、用一根手指輕輕一挑（🤏），餅慢慢飄起來，從蛋的頭上擦過去（蛋縮頭）；
  // 火車伸手軟軟接住，高高舉起來，大家開心跳
  'toss:小': scene({
    duration: 5.0,
    bg: BG,
    actors: [door, table, pan(), egg(), horse('reach'), train('hug'), cake(CAKE_PAN)],
    moves: [
      flat(0),
      hs(0.1, 'sneak'),
      // 輕輕一挑
      { at: 0.55, actor: 'pan', do: 'rotateTo', amount: -8, dur: 0.2 },
      { at: 0.75, actor: 'pan', do: 'rotateTo', amount: 8, dur: 0.3 },
      to(0.6, 'cake', TRAIN_HUG, 1.7, 17, { ease: 'inOut' }),
      { at: 0.6, actor: 'cake', do: 'tilt', amount: 12, dur: 0.85 },
      { at: 1.45, actor: 'cake', do: 'tilt', amount: -12, dur: 0.85 },
      // 蛋縮頭讓它擦過去
      { at: 1.15, actor: 'egg', do: 'squash', amount: 0.45, dur: 0.75 },
      { at: 1.9, actor: 'egg', do: 'tilt', amount: 10, dur: 0.5 },
      ts(1.3, 'reach'),
      // 軟軟接住
      { at: 2.3, actor: 'cake', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: 2.3, actor: 'train', do: 'squash', amount: 0.08, dur: 0.25 },
      ts(2.6, 'lift'),
      to(2.6, 'cake', TRAIN_LIFT, 0.3),
      ...hopAll(3.1, ['train', 'cake'], 3, 0.3),
      ...hopAll(3.5, ['train', 'cake'], 3, 0.3),
      hs(2.6, 'happy'),
      { at: 2.7, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.2, actor: 'egg', do: 'hop', amount: 3, dur: 0.3 },
      hs(3.9, 'reach'),
    ],
    fx: [
      { at: 0.15, kind: 'pop', actor: 'horse', emoji: '🤏', dur: 1.1, scale: 1.8 },
      { at: 1.2, kind: 'pop', actor: 'egg', emoji: '😳', dx: 9, dy: 8, dur: 0.8, scale: 1.2 },
      { at: 2.3, kind: 'burst', actor: 'cake', emoji: '✨', n: 5, dur: 0.6 },
      { at: 3.1, kind: 'burst', actor: 'train', emoji: '⭐', n: 6, dur: 0.7 },
    ],
    camera: frame(5.0, 0.2),
    cues: [
      { at: 0.6, sfx: 'blip' },
      { at: 0.65, say: '小力一丟，火車接到餅！' },
      { at: 1.15, sfx: 'plop' },
      { at: 2.3, sfx: 'tap' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.1, sfx: 'cheer' },
      { at: 3.5, sfx: 'boing' },
    ],
  }),

  // 火車說，人馬，你來接！——火車舉著餅指人馬；人馬嚇一跳，把空鍋往後一丟（噹！），張開雙手等著；
  // 火車把餅舉到頭後面瞄準，人馬跳一跳準備好，蛋縮起來（W2）
  pass: scene({
    duration: 4.8,
    bg: BG,
    actors: [door, table, pan(), egg(), horse('reach'), train('lift'), cake(TRAIN_LIFT)],
    moves: [
      flat(0),
      ...hopAll(0.15, ['train', 'cake'], 2, 0.25),
      ts(0.6, 'point'),
      to(0.6, 'cake', TRAIN_THROW, 0.2),
      { at: 0.7, actor: 'train', do: 'hop', amount: 2, dur: 0.25 },
      { at: 0.7, actor: 'cake', do: 'hop', amount: 2, dur: 0.25 },
      // 人馬嚇一跳，把鍋子往後一丟
      hs(1.0, 'surprised'),
      { at: 1.0, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      hs(1.5, 'throw'),
      to(1.5, 'pan', PAN_FLOOR, 0.5, 14),
      { at: 1.5, actor: 'pan', do: 'spin', times: -1, dur: 0.5, pivot: 'center' },
      { at: 2.0, actor: 'pan', do: 'hop', amount: 2, dur: 0.2 },
      { at: 2.0, actor: 'door', do: 'shake', amount: 0.5, dur: 0.2 },
      // 張開雙手等著
      hs(2.2, 'hug'),
      { at: 2.25, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      // 火車準備丟，瞄準；蛋縮起來
      ts(2.7, 'throw'),
      { at: 2.7, actor: 'train', do: 'squash', amount: -0.12, dur: 0.4 },
      { at: 2.75, actor: 'egg', do: 'squash', amount: 0.25, dur: 0.5 },
      ...[3.2, 3.6, 4.0].flatMap((at, i): Move[] => [
        { at, actor: 'cake', do: 'tilt', amount: i % 2 ? -14 : 14, dur: 0.35 },
        { at, actor: 'train', do: 'tilt', amount: i % 2 ? 3 : -3, dur: 0.35 },
      ]),
      { at: 3.4, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      { at: 3.75, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      { at: 3.6, actor: 'egg', do: 'shake', amount: 0.4, dur: 0.5 },
    ],
    fx: [
      { at: 0.6, kind: 'pop', actor: 'train', emoji: '👉', dx: -6, dur: 0.6, scale: 1.4 },
      { at: 1.05, kind: 'pop', actor: 'horse', emoji: '❗', dur: 0.6, scale: 1.3 },
      { at: 2.0, kind: 'burst', actor: 'pan', emoji: '💥', n: 1, dur: 0.25, scale: 0.5 },
      { at: 2.3, kind: 'pop', actor: 'horse', emoji: '👌', dur: 0.9, scale: 1.4 },
      { at: 2.8, kind: 'sweat', actor: 'egg', dur: 0.6 },
      { at: 3.3, kind: 'pop', actor: 'train', emoji: '🎯', dx: -4, dur: 1.1, scale: 1.3 },
    ],
    camera: frame(4.8, 0.2),
    cues: [
      { at: 0.4, sfx: 'tap' },
      { at: 0.55, say: '火車說，人馬，你來接！' },
      { at: 1, sfx: 'boing' },
      { at: 1.5, sfx: 'whoosh' },
      { at: 2.0, sfx: 'clink' },
      { at: 2.75, sfx: 'plop' },
      { at: 3.65, sfx: 'tap' },
    ],
  }),

  // 用手接！——人馬伸出一隻手（✋），鏡頭推到那隻手；餅落在手掌上，燙！在手上彈起來、又彈起來，越彈越低，
  // 人馬吹一吹，餅才乖乖平躺在手上（E）
  'catch:手': scene({
    duration: 5.4,
    bg: BG,
    actors: [door, table, pan(PAN_FLOOR), egg(), horse('hug'), train('throw'), cake(TRAIN_THROW)],
    moves: [
      flat(0),
      hs(0.05, 'reach'),
      { at: 0.1, actor: 'train', do: 'squash', amount: 0.15, dur: 0.25 },
      round(0.15),
      to(0.15, 'cake', HAND_UP, 0.6, 16, { ease: 'linear' }),
      { at: 0.15, actor: 'cake', do: 'spin', times: 2, dur: 0.6 },
      ts(0.4, 'idle'),
      // 燙！在手上彈起來、越彈越低；手跟著抖
      ...[[0.75, 13, 0.44], [1.19, 10, 0.4], [1.59, 8, 0.36], [1.95, 6, 0.32], [2.27, 4, 0.28]].flatMap(([at, h, d], i): Move[] => [
        { at, actor: 'cake', do: 'hop', amount: h, dur: d },
        { at, actor: 'cake', do: 'tilt', amount: i % 2 ? -25 : 25, dur: d },
        { at, actor: 'horse', do: 'squash', amount: 0.08, dur: 0.15 },
      ]),
      { at: 0.75, actor: 'horse', do: 'shake', amount: 0.5, dur: 1.8 },
      // 停在手上，吹一吹
      flat(2.55, 0.1),
      to(2.55, 'cake', CAKE_HAND, 0.1),
      { at: 2.55, actor: 'cake', do: 'squash', amount: 0.2, dur: 0.2 },
      { at: 2.9, actor: 'horse', do: 'squash', amount: -0.08, dur: 0.3 },
      // 托好了
      ...hopAll(3.7, ['horse', 'cake'], 3, 0.3),
      // 蛋看得頭跟著上上下下，火車笑
      ...[0.8, 1.2, 1.6, 2.0].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? 10 : -10, dur: 0.4 })),
      ts(1.6, 'laugh'),
      { at: 1.9, actor: 'train', do: 'hop', amount: 3, dur: 0.3 },
      ts(3.3, 'idle'),
      { at: 3.6, actor: 'horse', do: 'swap', emoji: 'hero:flyking/drool' },
      { at: 3.9, actor: 'egg', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.6, actor: 'horse', do: 'swap', emoji: 'hero:flyking/reach' },
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: REACH.x + 4, y: REACH.y - 6, emoji: '✋', n: 1, dur: 0.7, scale: 1.6 },
      { at: 0.85, kind: 'zzz', actor: 'cake', emoji: '♨️', dur: 1.8 },
      { at: 0.9, kind: 'sweat', actor: 'horse', dur: 0.6 },
      { at: 1.3, kind: 'pop', actor: 'horse', emoji: '🔥', dur: 0.9, scale: 1.3 },
      { at: 2.75, kind: 'blow', actor: 'horse', dx: 4, dy: 7, to: { x: CAKE_HAND.x + 2, y: CAKE_HAND.y - 1 }, dur: 0.6 },
      { at: 3.7, kind: 'burst', actor: 'cake', emoji: '✨', n: 5, dur: 0.6 },
    ],
    camera: [
      START,
      { at: 0.3, dur: 0.45, do: 'zoom', amount: 1.35, to: { x: 80, y: 80 } },
      release(3.3, 0.5),
      holdWide(4.6, 0.5),
    ],
    cues: [
      { at: 0.15, sfx: 'whoosh' },
      { at: 0.75, sfx: 'boing' },
      { at: 1.0, say: '人馬用手接，餅在手上跳！' },
      ...[1.19, 1.59, 1.95, 2.27].map((at): Cue => ({ at, sfx: 'boing' })),
      { at: 2.75, sfx: 'whoosh' },
      { at: 3.7, sfx: 'cheer' },
    ],
  }),

  // 用嘴接！——鏡頭推到人馬張大的嘴（👄），餅啪一聲整片蓋在臉上：好大一個餅臉！嚼兩口；人馬看不見、伸手亂摸；
  // 雙手抓住用力拔——啵！拔下來跌一屁股，餅彈上去掉回手上（E）
  'catch:嘴': scene({
    duration: 6.4,
    bg: BG,
    actors: [door, table, pan(PAN_FLOOR), egg(), horse('hug'), train('throw'), cake(TRAIN_THROW)],
    moves: [
      flat(0),
      hs(0.05, 'eat'),
      { at: 0.05, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      { at: 0.3, actor: 'train', do: 'squash', amount: 0.15, dur: 0.25 },
      round(0.35),
      to(0.35, 'cake', FACE, 0.55, 10, { ease: 'linear' }),
      { at: 0.35, actor: 'cake', do: 'spin', times: 2, dur: 0.55 },
      ts(0.6, 'idle'),
      // 啪！整片蓋在臉上
      { at: 0.9, actor: 'cake', do: 'scaleTo', amount: FACE_K, dur: 0.12, ease: 'back' },
      to(0.9, 'cake', FACE_BIG, 0.12),
      { at: 0.9, actor: 'horse', do: 'squash', amount: 0.25, dur: 0.25 },
      hs(0.9, 'surprised'),
      // 嚼兩口
      ...[1.3, 1.65].map((at): Move => ({ at, actor: 'cake', do: 'squash', amount: 0.12, dur: 0.25 })),
      // 看不見，伸手亂摸
      hs(2.0, 'reach'),
      to(2.0, 'horse', { x: HX - 5, y: HG }, 0.45),
      { at: 1.3, actor: 'horse', do: 'swap', emoji: 'hero:flyking/drool' },
      { at: 2.0, actor: 'horse', do: 'flip' },
      to(1.97, 'cake', FACE_REACH_LEFT(HX), 0.04),
      to(2.05, 'cake', FACE_REACH_LEFT(HX - 5), 0.4),
      { at: 2.5, actor: 'horse', do: 'flip' },
      to(2.5, 'horse', { x: HX, y: HG }, 0.4),
      to(2.47, 'cake', FACE_REACH(HX - 5), 0.04),
      to(2.55, 'cake', FACE_REACH(HX), 0.35),
      // 雙手抓住用力拔
      hs(3.0, 'pull'),
      to(3.0, 'cake', FACE_PULL, 0.1),
      ...[3.2, 3.55].flatMap((at): Move[] => [
        to(at, 'cake', { ...FACE_PULL, x: FACE_PULL.x + 3 }, 0.12),
        to(at + 0.14, 'cake', FACE_PULL, 0.12, 0, { ease: 'back' }),
        { at, actor: 'horse', do: 'shake', amount: 0.6, dur: 0.25 },
      ]),
      // 啵！跌一屁股
      hs(3.95, 'fall'),
      to(3.95, 'horse', { x: HX - 4, y: HG }, 0.25, 0, { ease: 'out' }),
      { at: 3.95, actor: 'cake', do: 'scaleTo', amount: 1 / FACE_K, dur: 0.25 },
      to(3.95, 'cake', { x: CAKE_HAND.x, y: 30 }, 0.4, 0, { ease: 'out' }),
      { at: 3.95, actor: 'cake', do: 'spin', times: 2, dur: 0.8 },
      to(4.35, 'cake', CAKE_HAND, 0.4, 0, { ease: 'in' }),
      flat(4.6, 0.1),
      // 爬起來接住
      hs(4.45, 'reach'),
      to(4.45, 'horse', { x: HX, y: HG }, 0.2),
      { at: 4.75, actor: 'cake', do: 'squash', amount: 0.2, dur: 0.2 },
      // 火車、蛋笑翻
      ts(1.1, 'laugh'),
      ...[1.3, 1.65, 2.0].map((at): Move => ({ at, actor: 'train', do: 'hop', amount: 4, dur: 0.3 })),
      ...[1.4, 1.75].map((at): Move => ({ at, actor: 'egg', do: 'hop', amount: 3, dur: 0.3 })),
      ts(4.2, 'surprised'),
      ts(5.0, 'idle'),
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: MOUTH.x + 5, y: MOUTH.y - 4, emoji: '👄', n: 1, dur: 0.7, scale: 1.1 },
      { at: 0.9, kind: 'burst', x: FACE.x, y: FACE.y, emoji: '💥', n: 1, dur: 0.3, scale: 0.8 },
      { at: 2.1, kind: 'sweat', actor: 'horse', dur: 0.6 },
      { at: 2.1, kind: 'pop', actor: 'egg', emoji: '🤭', dur: 1.0, scale: 1.3 },
      { at: 3.95, kind: 'puff', actor: 'horse', n: 6, dur: 0.5 },
      { at: 4.0, kind: 'dizzy', actor: 'horse', dur: 0.6 },
      { at: 4.8, kind: 'sweat', actor: 'horse', dur: 0.6 },
    ],
    camera: [
      START,
      { at: 0.2, dur: 0.4, do: 'zoom', amount: 2.0, to: { x: 56, y: 56 } },
      { at: 0.9, dur: 0.3, do: 'shake', amount: 1.2 },
      { at: 1.9, dur: 0.5, do: 'zoom', amount: 1.6, to: { x: 58, y: 54 } },
      { at: 3.95, dur: 0.3, do: 'shake', amount: 1.2 },
      release(4.3, 0.5),
      holdWide(5.6, 0.5),
    ],
    cues: [
      { at: 0.35, sfx: 'whoosh' },
      { at: 0.9, sfx: 'plop' },
      { at: 1.0, say: '人馬用嘴接，好大一個餅臉！' },
      { at: 1.3, sfx: 'gulp' },
      { at: 1.65, sfx: 'gulp' },
      { at: 3.2, sfx: 'boing' },
      { at: 3.55, sfx: 'boing' },
      { at: 3.95, sfx: 'poof' },
      { at: 4.75, sfx: 'tap' },
    ],
  }),

  // 給你餅！蛋裡是誰？——人馬走過去把餅放在蛋的前面，退回來；蛋開心跳一下，接著開始發抖。
  // 燈暗下來、只剩蛋亮著，大家蹲低湊過去看；蛋越晃越大力、喀喀響
  serve: scene({
    duration: 5.4,
    bg: BG,
    actors: [door, table, pan(PAN_FLOOR), horse('reach'), train(), cake(CAKE_HAND), egg(EGG, { top: true })],
    moves: [
      flat(0),
      hs(0.1, 'walk'),
      to(0.1, 'horse', { x: HX + 8, y: HG }, 0.45),
      to(0.1, 'cake', { x: CAKE_HAND.x + 8, y: CAKE_HAND.y }, 0.45),
      hs(0.55, 'reach'),
      to(0.6, 'cake', CAKE_TABLE, 0.3, 4),
      { at: 0.9, actor: 'cake', do: 'squash', amount: 0.2, dur: 0.2 },
      to(1.1, 'horse', { x: HX, y: HG }, 0.4),
      hs(1.5, 'idle'),
      { at: 1.0, actor: 'egg', do: 'hop', amount: 4, dur: 0.3 },
      // 開始發抖、越晃越大力
      { at: 1.8, actor: 'egg', do: 'shake', amount: 0.6, dur: 0.6 },
      hs(2.2, 'peek'),
      ts(2.3, 'peek'),
      ...[2.8, 2.95].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.15 })),
      ...[3.5, 3.65, 3.8].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -14 : 14, dur: 0.15 })),
      { at: 3.5, actor: 'egg', do: 'hop', amount: 3, dur: 0.25 },
      { at: 4.0, actor: 'egg', do: 'shake', amount: 1.0, dur: 0.35 },
      { at: 4.05, actor: 'train', do: 'squash', amount: 0.1, dur: 0.3 },
      { at: 4.1, actor: 'horse', do: 'squash', amount: 0.1, dur: 0.3 },
      ...[4.4, 4.55, 4.7, 4.85, 5.0, 5.15].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.15 })),
      { at: 4.4, actor: 'egg', do: 'hop', amount: 4, dur: 0.3 },
      { at: 4.8, actor: 'egg', do: 'hop', amount: 3, dur: 0.25 },
      { at: 3.6, actor: 'horse', do: 'hop', amount: 2, dur: 0.25 },
      { at: 4.45, actor: 'train', do: 'hop', amount: 2, dur: 0.25 },
    ],
    fx: [
      { at: 1.0, kind: 'pop', actor: 'egg', emoji: '💗', dur: 0.7, scale: 1.3 },
      { at: 1.9, kind: 'pop', actor: 'egg', emoji: '❓', dur: 1.0, scale: 1.4 },
      { at: 2.3, kind: 'pop', actor: 'horse', emoji: '👀', dur: 1.2, scale: 1.3 },
      { at: 3.5, kind: 'burst', actor: 'egg', emoji: '⚡', n: 1, dy: 6, dur: 0.35, scale: 1.1 },
      { at: 4.0, kind: 'pop', actor: 'egg', emoji: '❗', dur: 0.5, scale: 1.2 },
      { at: 4.4, kind: 'burst', actor: 'egg', emoji: '⚡', n: 4, dy: 6, dur: 0.5, scale: 1.1 },
      { at: 4.5, kind: 'sweat', actor: 'train', dur: 0.6 },
    ],
    lights: [{ at: 2.3, dur: 0.6, level: 0.45 }],
    camera: [START, release(0.3), { ...EGG_CAM, at: 2.3, dur: 1.4 }],
    cues: [
      { at: 0.75, say: '給你餅！蛋裡是誰？' },
      { at: 0.9, sfx: 'plop' },
      { at: 1.9, sfx: 'blip' },
      { at: 2.8, sfx: 'tap' },
      { at: 3.5, sfx: 'crack' },
      { at: 4, sfx: 'blip' },
      { at: 4.4, sfx: 'crack' },
    ],
  }),

  // 小鳥吃了餅，把蛋皮給人馬！——喀！蛋殼上面那一半飛走，燈亮，跳出一隻小鳥！小鳥三口吃光餅、肚子變圓；
  // 跳回蛋殼旁邊一踢，蛋殼翻過來戴在人馬頭上變帽子，人馬好得意，大家一起跳
  chick: scene({
    duration: 6.6,
    bg: BG,
    actors: [
      door, table, pan(PAN_FLOOR), horse('peek'), train('peek'), cake(CAKE_TABLE),
      { id: 'bird', emoji: 'prop:chick', x: EGG.x, y: BIRD_Y, size: BIRD, hidden: true, top: true, float: true },
      egg(EGG, { top: true }),
      { id: 'lid', emoji: 'prop:egg', ...EGG, size: ES, half: 'top', hidden: true, float: true, pivot: 'center' },
    ],
    moves: [
      flat(0),
      ...[0, 0.15, 0.3].map((at, i): Move => ({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.15 })),
      // 喀！上面那一半飛走，跳出小鳥
      { at: 0.5, actor: 'egg', do: 'swap', emoji: 'prop:egg', half: 'bottom' },
      { at: 0.5, actor: 'lid', do: 'pop', dur: 0.01 },
      to(0.5, 'lid', { x: 124, y: -20 }, 0.6, 10, { ease: 'out' }),
      { at: 0.5, actor: 'lid', do: 'spin', times: 2, dur: 0.6 },
      { at: 0.5, actor: 'bird', do: 'pop', dur: 0.3 },
      { at: 0.5, actor: 'bird', do: 'hop', amount: 7, dur: 0.45 },
      hs(0.6, 'surprised'),
      { at: 0.6, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      ts(0.65, 'surprised'),
      { at: 0.65, actor: 'train', do: 'hop', amount: 3, dur: 0.3 },
      // 跳出來吃餅：三口
      to(1.1, 'bird', { x: CAKE_TABLE.x + 7, y: BIRD_Y }, 0.3, 6),
      ...[1.5, 1.8, 2.1].flatMap((at, i): Move[] => [
        { at, actor: 'bird', do: 'squash', amount: 0.25, dur: 0.2 },
        i < 2 ? { at, actor: 'cake', do: 'scaleTo', amount: 0.65, dur: 0.1 } : { at, actor: 'cake', do: 'vanish', dur: 0.1 },
      ]),
      { at: 2.35, actor: 'bird', do: 'scaleTo', amount: 1.2, dur: 0.3, ease: 'back' },
      // 跳回蛋殼旁邊，一踢
      to(2.75, 'bird', { x: EGG.x + 5, y: BIRD_Y + 1 }, 0.3, 4),
      { at: 3.1, actor: 'bird', do: 'squash', amount: -0.2, dur: 0.2 },
      to(3.15, 'egg', shellHat('surprised'), 0.6, 20),
      { at: 3.15, actor: 'egg', do: 'rotateTo', amount: 180, dur: 0.6, pivot: 'center' },
      { at: 3.15, actor: 'egg', do: 'scaleTo', amount: SHELL_K, dur: 0.6 },
      // 戴上了
      { at: 3.75, actor: 'horse', do: 'squash', amount: 0.25, dur: 0.3 },
      ...pressStack(3.75, 0.3, 0.25, HE, ['egg']),
      hs(4.2, 'smug'),
      to(4.2, 'egg', shellHat('smug'), 0.05),
      ...hopAll(4.6, ['horse', 'egg'], 3, 0.3),
      ...hopAll(5.1, ['horse', 'egg'], 3, 0.3),
      ts(4.1, 'laugh'),
      ...[4.4, 4.8].map((at): Move => ({ at, actor: 'train', do: 'hop', amount: 4, dur: 0.3 })),
      ...[4.3, 4.7, 5.1, 5.7, 6.1].map((at): Move => ({ at, actor: 'bird', do: 'hop', amount: 4, dur: 0.3 })),
      // 帽子還會自己彈一下：人馬一跳，帽子跳得更高再落回頭上
      { at: 5.55, actor: 'horse', do: 'hop', amount: 3, dur: 0.3 },
      { at: 5.55, actor: 'egg', do: 'hop', amount: 7, dur: 0.45 },
      { at: 5.55, actor: 'egg', do: 'spin', times: 1, dur: 0.45, pivot: 'center' },
      { at: 6.0, actor: 'horse', do: 'squash', amount: 0.15, dur: 0.25 },
      ...pressStack(6.0, 0.25, 0.15, HE, ['egg']),
      ...[5.3, 6.2].map((at): Move => ({ at, actor: 'train', do: 'hop', amount: 3, dur: 0.3 })),
    ],
    fx: [
      { at: 0.5, kind: 'burst', actor: 'egg', emoji: '✨', n: 8, dur: 0.7 },
      { at: 0.65, kind: 'pop', actor: 'horse', emoji: '❗', dur: 0.6, scale: 1.3 },
      { at: 0.7, kind: 'pop', actor: 'train', emoji: '❗', dur: 0.6, scale: 1.3 },
      { at: 0.9, kind: 'pop', actor: 'bird', emoji: '🎶', dur: 0.8, scale: 1.2 },
      { at: 1.5, kind: 'burst', actor: 'cake', emoji: '🟤', n: 4, dur: 0.4, scale: 0.6 },
      { at: 2.1, kind: 'burst', actor: 'bird', emoji: '🟤', n: 5, dy: 6, dur: 0.4, scale: 0.6 },
      { at: 2.4, kind: 'pop', actor: 'bird', emoji: '😋', dur: 0.8, scale: 1.2 },
      { at: 3.8, kind: 'burst', actor: 'horse', emoji: '✨', n: 8, dur: 0.8 },
      { at: 4.6, kind: 'burst', x: 80, y: 30, emoji: '🎉', n: 8, dur: 1.0 },
      { at: 6.0, kind: 'burst', actor: 'horse', emoji: '✨', n: 6, dur: 0.6 },
    ],
    lights: [{ at: -0.3, dur: 0.01, level: 0.45 }, { at: 0.5, dur: 0.3, level: 0 }],
    camera: [
      { ...EGG_CAM, at: -0.3, dur: 0.01 },
      { at: 0.5, dur: 0.3, do: 'punch', amount: 0.06, to: { x: EGG.x, y: 48 } },
      release(0.9, 0.6),
      { at: 3.75, dur: 0.3, do: 'shake', amount: 0.8 },
      holdWide(5.8, 0.5),
    ],
    cues: [
      { at: 0.5, sfx: 'crack' },
      { at: 0.55, sfx: 'poof' },
      { at: 1.2, say: '小鳥吃了餅，把蛋皮給人馬！' },
      { at: 1.5, sfx: 'gulp' },
      { at: 1.8, sfx: 'gulp' },
      { at: 2.1, sfx: 'gulp' },
      { at: 3.15, sfx: 'whoosh' },
      { at: 3.75, sfx: 'plop' },
      { at: 4.6, sfx: 'cheer' },
    ],
  }),
}

export default scenes
