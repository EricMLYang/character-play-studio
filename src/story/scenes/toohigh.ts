import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 天馬下不來：天馬（hero:pegasus）的第二本。黃昏的雪山，他一開心就一路往上飛，停在一座又高又尖的山頂上；往下一看——好高！不敢下來了。
// 山下的朋友（楊捷睿、小豬、花生）想辦法幫他，每一種都出包。這本的明星是「高度」：舞台只有 90 高，所以山是一張又瘦又尖的圖（prop:peak），
// 鏡頭在兩個固定構圖之間上下搖——TOP（框住山頂上的天馬，佔畫面高度一半以上）、GROUND（框住山腳的三個朋友）；搖的時候一路經過長長的山壁，就是「好高」。
// 東西丟上去、他跳下來這種兩邊要同時入鏡的瞬間，才拉遠到 WIDE，演完推回去。
// 飛上天：山腳下，他跟朋友玩得好開心，蹲低、拍翅膀，一路往上飛（鏡頭從山腳一路搖到山頂），降落在尖尖的山頂上亮相。
// 山好高：他得意地往下一看——鏡頭往下掉到山腳，朋友在下面揮手；拉遠：整座山好高好高；推回山頂，他臉發白、四隻腳抱著山尖發抖（W1）。
// 叫：大家吸一口氣，一起大叫「下來！」，三道聲波一路爬上山壁；他手放耳邊「蛤？」往前探、差點掉下去；聲波在兩座山之間彈來彈去，
//   把旁邊高山上的一大團雪震下來，咚！整個蓋在他身上；他冷得發抖，抖掉雪，又抱著山尖發抖（回到 W1）。
// 丟：楊捷睿丟繩子上來（掛在他頭上）、花生丟枕頭（拍在他臉上），小豬丟球——咚！打到他的頭，球彈回山下，咚！打到小豬自己的頭；
//   他甩頭把繩子、枕頭甩下去（回到 W1）。
// 接：楊捷睿和花生拉開一條大毯子，小豬指著他「跳！」；他蹲低、閉眼一跳，肚子朝天掉下來——毯子像彈簧床，啵！把他彈回天上，
//   比山還高，再從天上掉回山頂，頭暈；朋友跌坐在地上（回到 W1）。
// 他好怕，也好餓：肚子咕嚕咕嚕叫，他往下看一眼又縮回來；山下小豬想到辦法了（💡）；他餓得垂頭發抖（W2）。
// 粥（對的）：小豬和花生把一大鍋冒熱氣的白粥放在山腳；香味一路飄上山，他聞到了、眼睛發亮、流口水——咻！倒栽蔥衝下來，
//   降落在鍋旁邊埋頭大吃（往下走，下一頁接著吃）。
// 沙：大家堆了一大堆沙；他閉眼一跳，頭下腳上整隻插進沙裡，只剩四隻腳和尾巴在外面踢；三個朋友排成一排像拔蘿蔔一樣拔，啵！
//   他飛出來、沙堆散掉，朋友跌成一團；他吐著沙，嚇得一路飛回山頂（回到 W2）。
// 蝦：一隻紅紅圓圓的大蝦站在山腳笑；他以為是坐墊，慢慢拍著翅膀飛下來、一屁股坐上去——喀！蝦夾住他的屁屁，「啊——」他像火箭一樣衝回山頂，
//   背對我們回頭看：蝦還夾在屁屁上；蝦放開掉下去，他摸不到屁屁，哭著發抖（回到 W2）。
// 回馬槍：他吃光整鍋粥，滿臉是粥、肚子圓滾滾，打一個大飽嗝；一開心——又一路飛到山頂上亮相……往下一看：好高！又抱著山尖發抖。
//   鏡頭搖回山腳：三個朋友一起跌倒在地上。
//
// 站位（接戲靠這幾個數字）：尖山 prop:peak 在 PX（size P，站在地上），山頂平台在 TOP_FEET；旁邊更高的那座 peak2 在右後方。
// 天馬整本 float（引擎以中心放大，位置照 seat 算）、顯示大小 PD；站在山頂是 ONTOP。三個朋友 size FS 站在地上，朝右（flip）看山：楊捷睿 YX、小豬 PGX、花生 RX。
// W1（等「大家＿他」）：天馬 scared 在 ONTOP、朋友 idle、鏡頭 TOP。W2（等「山下有＿」）：天馬 hungry 在 ONTOP，其他一樣。
// 東西（粥、沙、蝦）都放在山腳 OX。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 黃昏前的天：上面深藍（白馬看得清楚）、下面橘粉；地上綠草。背景的太陽不畫（放一個藏起來的 prop:sun-happy） */
const BG = { top: '#2E3F94', bottom: '#F3B48A', floor: '#8CBF63', scenery: 'snow' as const }
const NOSUN: Actor = { id: 'nosun', emoji: 'prop:sun-happy', x: -60, y: -60, size: 4, float: true, hidden: true }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的圖（內容的底在圖的 v 0.961）：底部落在 p（再往下沉 sink）時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number, sink = 0): Vec => ({ x: r1(p.x), y: r1(p.y + sink - 0.461 * d) })
/** 地上（腳底畫在這裡） */
const FLOOR_Y = 78.4

// —— 山
const PX = 104
const P = 56
const PY = gy(P)
/** 山頂平台的高度（圖的 v 0.058） */
const TOP_FEET = r1(PY + (0.058 - 0.5) * P + 0.8)
const peak = (): Actor => ({ id: 'peak', emoji: 'prop:peak', x: PX, y: PY, size: P })
/** 右後方更高的那座（雪從它的山頂掉下來） */
const P2X = 127
const P2 = 74
const P2Y = gy(P2)
const P2TOP: Vec = { x: P2X, y: r1(P2Y + (0.07 - 0.5) * P2) }
const peak2 = (): Actor => ({ id: 'peak2', emoji: 'prop:peak', x: P2X, y: P2Y, size: P2, tint: 'brightness(0.86) saturate(0.8)' })

// —— 天馬
const PD = 24
const PS = sizeFor(PD)
const ONTOP = seat({ x: PX, y: TOP_FEET }, PD)
const onGround = (x: number) => seat({ x, y: FLOOR_Y }, PD)
const H = (pose: string) => `hero:pegasus/${pose}`
const ps = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'peg', do: 'swap', emoji: H(pose), ...more })
const peg = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'peg', emoji: H(pose), ...ONTOP, size: PS, float: true, ...more })
/** 天馬圖上 (u, v) 那一點在舞台上的位置（中心在 c；flip＝朝右時左右反過來） */
const on = (c: Vec, u: number, v: number, flip = false): Vec => ({ x: r1(c.x + (flip ? 0.5 - u : u - 0.5) * PD), y: r1(c.y + (v - 0.5) * PD) })
/** 頭頂上方一點（放效果用，固定座標，不讓頭上的效果超出畫面頂端） */
const overHead = (c: Vec = ONTOP, dx = 0, dy = 0): Vec => ({ x: r1(c.x - 3 + dx), y: r1(c.y - 0.42 * PD + dy) })
const belly = (c: Vec = ONTOP, flip = false) => on(c, 0.55, 0.68, flip)
/** 抱著山尖發抖：一下一下抖、偶爾冒汗 */
const shiver = (t0: number, t1: number, amount = 0.5): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.15; at = r1(at + 0.5)) out.push({ at: r1(at), actor: 'peg', do: 'shake', amount, dur: r1(Math.min(0.4, t1 - at)) })
  return out
}
/** 肚子鼓一下又縮回去 */
const bulge = (at: number, k = 1.15): Move[] => [
  { at, actor: 'peg', do: 'stretchTo', amount: k, dur: 0.1, ease: 'out' },
  { at: r1(at + 0.12), actor: 'peg', do: 'stretchTo', amount: +(1 / k).toFixed(4), dur: 0.18, ease: 'back' },
]

// —— 三個朋友（山腳、朝右看山）
const FS = 14
const FY = gy(FS)
const YX = 60
const PGX = 71
const RX = 82
const FRIENDS = [['yang', YX], ['pig', PGX], ['raccoon', RX]] as const
const friend = (id: string, pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id, emoji: `hero:${id}/${pose}`, x: FRIENDS.find((f) => f[0] === id)![1], y: FY, size: FS, flip: true, ...more })
const friends = (poses: Partial<Record<string, string>> = {}): Actor[] => FRIENDS.map(([id]) => friend(id, poses[id] ?? 'idle'))
const fs = (at: number, id: string, pose: string): Move => ({ at, actor: id, do: 'swap', emoji: `hero:${id}/${pose}` })
/** 三個朋友一起換姿勢（稍微錯開，不要整齊得像機器） */
const allFs = (at: number, pose: string | string[], gap = 0.06): Move[] => FRIENDS.map(([id], i) => fs(r1(at + i * gap), id, Array.isArray(pose) ? pose[i] : pose))
const allHop = (at: number, amount = 3, dur = 0.3, gap = 0.06): Move[] => FRIENDS.map(([id], i): Move => ({ at: r1(at + i * gap), actor: id, do: 'hop', amount, dur }))
/** 朋友的頭上（效果用固定座標） */
const fHead = (x: number, dy = 0): Vec => ({ x, y: r1(FY - 9 + dy) })
/** 東西放在山腳這裡（山跟朋友中間） */
const OX = 91

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
/** 山頂：天馬＋背後的天空與雲、腳下一小段山尖 */
const TOP: Frame = { z: 2.6, c: { x: PX, y: 18 } }
/** 山腳：三個朋友＋右邊的山壁 */
const GROUND: Frame = { z: 2.8, c: { x: 84, y: 63.6 } }
/** 山腳的東西（粥、沙、蝦）和天馬：往右一點 */
const SPOT: Frame = { z: 2.4, c: { x: 88, y: 60.5 } }
/** 山頂和山腳都在（丟上去、跳下來的那一下） */
const WIDE: Frame = { z: 1.12, c: { x: 90, y: 45 } }
/** 整座山（「山好高」那一眼） */
const ALL: Frame = { z: 1.0001, c: { x: 80, y: 45 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START_TOP = frame(-0.3, 0, TOP)
const START_GROUND = frame(-0.3, 0, GROUND)
/** 結尾：跌倒在地上的三個朋友（更近） */
const FLAT: Frame = { z: 3.2, c: { x: 72, y: 66 } }

const START_SPOT = frame(-0.3, 0, SPOT)

// —— 一大鍋粥（山腳 OX）、吃的位置
const POTD = 20
const POT = seat({ x: OX, y: FLOOR_Y }, POTD)
const pot = (more: Partial<Actor> = {}): Actor => ({ id: 'pot', emoji: 'prop:congee-pot', ...POT, size: sizeFor(POTD), float: true, ...more })
/** 同一個鍋被吃光（together，同 size 疊在滿鍋後面；滿鍋只畫下半截就像粥變少了） */
const potEmpty = (more: Partial<Actor> = {}): Actor => ({ id: 'potE', emoji: 'prop:congee-empty', ...POT, size: sizeFor(POTD), float: true, ...more })
/** 臉上那一坨粥（吃的時候黏上去，越吃越大） */
const SPD = 6
const SPLAT_K = 1.35
const splat = (more: Partial<Actor> = {}): Actor => ({ id: 'splat', emoji: 'prop:congee-splat', ...on(EATP, 0.2, 0.5), size: sizeFor(SPD), float: true, ...more })
/** 吃的時候肚子一口一口變圓（stretchTo 累乘，兩口；end 一開始就是這麼圓） */
const BELLY_K = 1.05
const belly2 = (at: number): Move[] => [{ at, actor: 'peg', do: 'stretchTo', amount: BELLY_K, dur: 0.2, ease: 'back' }]
/** 鍋口（熱氣、香味從這裡冒出來） */
const potTop = (): Vec => ({ x: OX, y: r1(POT.y - 0.1 * POTD) })
/** 他站在鍋的右邊、朝左低頭吃（eat 的嘴在圖的 u 0.15、v 0.46，剛好在鍋口上面） */
const EATP = onGround(OX + 13)
/** 山頂上他的鼻子（香味飄到這裡） */
const NOSE = on(ONTOP, 0.12, 0.45)
/** 嚼：一下一下壓扁（臉頰在動） */
const chew = (t0: number, times: number, gap = 0.25): Move[] => {
  const out: Move[] = []
  for (let i = 0; i < times; i++) {
    const at = r1(t0 + i * gap)
    if (i % 2) out.push(ps(at, 'eat'), { at, actor: 'peg', do: 'tilt', amount: -10, dur: r1(gap - 0.03) })
    else out.push(ps(at, 'chew'), { at, actor: 'peg', do: 'squash', amount: 0.08, dur: r1(gap - 0.03) })
  }
  return out
}

/** 布景：藏起來的太陽、右後方的高山、尖山 */
const SET = (): Actor[] => [NOSUN, peak2(), peak()]

const scenes: Scenes = {
  // 天馬好開心，飛到天上了！——山腳下，他跟朋友玩得好開心（大家一起跳），蹲低、拍著小翅膀起飛；鏡頭跟著他從山腳一路搖到山頂，
  // 他降落在尖尖的山頂上，亮相、得意
  up: (() => {
    const START = onGround(100)
    return scene({
      duration: 6.0,
      bg: BG,
      actors: [...SET(), ...friends({ yang: 'happy', pig: 'happy', raccoon: 'laugh' }), peg('happy', { ...START })],
      moves: [
        { at: 0.1, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        ...allHop(0.15, 3, 0.3),
        { at: 0.55, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        ...allHop(0.6, 3, 0.3),
        // 蹲低……拍翅膀起飛
        ps(0.95, 'ready'),
        { at: 1.0, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.3 },
        ps(1.3, 'flap'),
        { at: 1.3, actor: 'peg', do: 'moveTo', to: { x: PX - 2, y: ONTOP.y - 8 }, dur: 1.7, ease: 'inOut' },
        { at: 1.35, actor: 'peg', do: 'shake', amount: 0.4, dur: 0.6 },
        ps(1.9, 'fly'),
        ...allFs(1.4, ['wave', 'wave', 'happy']),
        ...allHop(1.45, 3, 0.3, 0.1),
        // 降落在山頂
        { at: 3.0, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.35, ease: 'in' },
        ps(3.35, 'idle'),
        { at: 3.35, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        // 亮相
        ps(3.7, 'show'),
        { at: 3.7, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        ps(4.6, 'smug'),
        { at: 4.6, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 5.1, actor: 'peg', do: 'tilt', amount: 6, dur: 0.4 },
        { at: 5.6, actor: 'peg', do: 'tilt', amount: -4, dur: 0.35 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', ...overHead(START, -2, 4), emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
        { at: 1.05, kind: 'puff', ...on(START, 0.5, 0.96), scale: 0.7, dur: 0.5 },
        { at: 1.4, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.6 },
        { at: 2.0, kind: 'burst', actor: 'peg', emoji: '✨', n: 5, scale: 0.6, dy: 6, dur: 0.6 },
        { at: 3.35, kind: 'burst', ...on(ONTOP, 0.5, 0.95), emoji: '❄️', n: 5, scale: 0.5, dur: 0.5 },
        { at: 3.75, kind: 'burst', ...overHead(ONTOP, 0, 4), emoji: '✨', n: 7, scale: 0.6, dur: 0.8 },
      ],
      camera: [START_GROUND, frame(1.35, 1.9, TOP)],
      cues: [
        { at: 0.15, sfx: 'boing' },
        { at: 0.6, sfx: 'boing' },
        { at: 1.3, sfx: 'whoosh' },
        { at: 1.0, say: '天馬好開心，飛到天上了！' },
        { at: 3.35, sfx: 'plop' },
        { at: 3.7, sfx: 'cheer' },
        { at: 4.6, sfx: 'blip' },
      ],
    })
  })(),

  // 山好高！他好怕，不能下來了！——他得意地往下一看：鏡頭跟著他的眼睛往下掉到山腳，朋友小小的在下面揮手；拉遠，整座山好高好高；
  // 推回山頂：他臉發白，四隻腳抱著山尖發抖，偷看一眼又縮回來（W1）
  high: scene({
    duration: 5.6,
    bg: BG,
    actors: [...SET(), ...friends(), peg('smug')],
    moves: [
      ps(0.25, 'lookdown'),
      { at: 0.25, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 },
      { at: 0.45, actor: 'peg', do: 'tilt', amount: -8, dur: 0.5 },
      // 山腳：朋友揮手
      ...allFs(1.0, 'wave', 0.08),
      ...allHop(1.05, 2.5, 0.3, 0.1),
      ...allHop(1.6, 2.5, 0.3, 0.1),
      // 好高！臉發白、抱住山尖發抖
      ps(2.3, 'scared'),
      { at: 2.3, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.3 },
      ...shiver(2.6, 4.0, 0.9),
      { at: 3.4, actor: 'peg', do: 'squash', amount: 0.1, dur: 0.3 },
      // 偷看一眼……又縮回來，抖得更厲害
      ps(4.0, 'lookdown'),
      { at: 4.0, actor: 'peg', do: 'tilt', amount: -6, dur: 0.35 },
      ps(4.45, 'scared'),
      { at: 4.45, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.3 },
      ...shiver(4.75, 5.6, 0.8),
      ...allFs(3.0, 'idle', 0.1),
    ],
    fx: [
      { at: 0.3, kind: 'pop', ...overHead(ONTOP, -8, 5), emoji: '❗', scale: 0.7, dur: 0.5 },
      { at: 1.0, kind: 'burst', ...fHead(PGX, -2), emoji: '👋', n: 3, scale: 0.6, dur: 0.7 },
      { at: 2.35, kind: 'pop', ...overHead(ONTOP, -9, 5), emoji: '😱', scale: 0.7, dur: 0.8 },
      { at: 2.6, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 1.2 },
      { at: 4.05, kind: 'pop', ...overHead(ONTOP, -9, 5), emoji: '‼️', scale: 0.7, dur: 0.5 },
      { at: 4.5, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 1.1 },
      { at: 5.1, kind: 'burst', ...overHead(ONTOP, 4, 2), emoji: '💦', n: 3, scale: 0.5, dur: 0.5 },
    ],
    camera: [START_TOP, frame(0.6, 0.55, GROUND), frame(1.45, 0.75, ALL), frame(2.65, 0.55, TOP)],
    cues: [
      { at: 0.25, sfx: 'blip' },
      { at: 0.6, sfx: 'whoosh' },
      { at: 1.5, say: '山好高！他好怕，不能下來了！' },
      { at: 2.3, sfx: 'hic' },
      { at: 4.0, sfx: 'blip' },
      { at: 4.45, sfx: 'slide' },
    ],
  }),

  // 叫他下來！是雪下來了！——大家吸一口氣，一起大叫「下來！」，三道聲波一路爬上山（鏡頭跟著往上搖）；他手放耳邊「蛤？」往前探，差點掉下去；
  // 聲波在兩座山之間彈來彈去，旁邊高山頂上的一大團雪被震下來，咚！整個蓋在他身上，只露出一張臉；他冷得發抖，一甩把雪甩開，又抱著山尖發抖（回到 W1）
  'help:叫': (() => {
    const WD = 9
    const WS = sizeFor(WD)
    /** 嘴巴（朝右的朋友，頭的右邊一點） */
    const mouthOf = (x: number): Vec => ({ x: r1(x + 4), y: r1(FY - 3) })
    const HIT: Vec = { x: r1(ONTOP.x - 6), y: r1(ONTOP.y - 2) }
    const waves = FRIENDS.map(([id, x], i): Actor => ({ id: `w${i}`, emoji: 'prop:shout-wave', ...mouthOf(x), size: WS, float: true, pivot: 'center', hidden: true }))
    /** 一大團雪：從高山頂上掉下來，蓋在他身上 */
    const SD = 19
    /** 雪蓋住身體和背（圖的右半邊），臉露在外面 */
    const COVER: Vec = on(ONTOP, 0.66, 0.6)
    const BOUNCE = [2.05, 2.4, 2.75]
    return scene({
      duration: 6.5,
      bg: BG,
      actors: [
        ...SET(), ...friends(), peg('scared'), ...waves,
        { id: 'snow', emoji: 'prop:snowball', ...P2TOP, size: sizeFor(SD), float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        ...shiver(0.05, 1.2, 0.5),
        // 吸一口氣……
        ...FRIENDS.map(([id], i): Move => ({ at: r1(0.3 + i * 0.04), actor: id, do: 'squash', amount: -0.18, dur: 0.4 })),
        // 下來！
        ...allFs(0.7, ['jump', 'hug', 'jump'], 0.03),
        ...allHop(0.7, 2.5, 0.3, 0.03),
        ...waves.flatMap((w, i): Move[] => [
          { at: 0.72, actor: w.id, do: 'rotateTo', amount: -55, dur: 0.01 },
          { at: 0.72, actor: w.id, do: 'pop', dur: 0.15 },
          { at: 0.8, actor: w.id, do: 'moveTo', to: { x: r1(HIT.x - 4 + i * 3), y: r1(HIT.y + 6 - i * 3) }, dur: 1.15, ease: 'linear' },
          { at: 0.8, actor: w.id, do: 'scaleTo', amount: 1.5, dur: 1.15 },
        ]),
        // 蛤？往前探……差點掉下去
        ps(1.35, 'listen'),
        { at: 1.4, actor: 'peg', do: 'moveTo', to: { x: ONTOP.x - 5, y: ONTOP.y + 1 }, dur: 0.3 },
        { at: 1.55, actor: 'peg', do: 'tilt', amount: -18, dur: 0.4 },
        { at: 1.65, actor: 'peg', do: 'shake', amount: 0.5, dur: 0.3 },
        // 聲波打到了：彈到旁邊的山、彈回來、再彈過去
        ps(1.95, 'surprised'),
        { at: 1.95, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.15 },
        { at: 1.95, actor: 'peg', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.95, actor: 'w0', do: 'vanish', dur: 0.1 },
        { at: 1.95, actor: 'w1', do: 'vanish', dur: 0.1 },
        { at: 1.95, actor: 'w2', do: 'rotateTo', amount: 55, dur: 0.1 },
        { at: 1.95, actor: 'w2', do: 'moveTo', to: { x: P2X - 6, y: P2TOP.y + 6 }, dur: 0.1 },
        { at: BOUNCE[0], actor: 'w2', do: 'moveTo', to: { x: 78, y: 12 }, dur: 0.33, ease: 'linear' },
        { at: BOUNCE[0] + 0.15, actor: 'w2', do: 'flip' },
        { at: BOUNCE[1], actor: 'w2', do: 'flip' },
        { at: BOUNCE[1], actor: 'w2', do: 'moveTo', to: { x: P2X - 5, y: P2TOP.y + 4 }, dur: 0.33, ease: 'linear' },
        { at: BOUNCE[2], actor: 'w2', do: 'vanish', dur: 0.15 },
        ...BOUNCE.map((at): Move => ({ at, actor: 'peak2', do: 'shake', amount: 0.8, dur: 0.3 })),
        { at: 2.42, actor: 'peak', do: 'shake', amount: 0.6, dur: 0.3 },
        ps(2.3, 'scared'),
        { at: 2.4, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 2.75, actor: 'peg', do: 'shake', amount: 0.8, dur: 0.3 },
        // 高山頂上的雪鬆了……掉下來！
        { at: 2.85, actor: 'snow', do: 'pop', dur: 0.15 },
        { at: 2.9, actor: 'snow', do: 'shake', amount: 0.6, dur: 0.25 },
        ps(3.05, 'lookdown'),
        { at: 3.15, actor: 'snow', do: 'moveTo', to: COVER, arc: 6, dur: 0.4, ease: 'in' },
        { at: 3.15, actor: 'snow', do: 'rotateTo', amount: -360, dur: 0.4 },
        // 咚！蓋住了
        { at: 3.55, actor: 'snow', do: 'stretchTo', amount: 1.25, dur: 0.15, ease: 'out' },
        { at: 3.55, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        ps(3.6, 'surprised'),
        { at: 3.55, actor: 'peak', do: 'shake', amount: 0.5, dur: 0.25 },
        // 好冷：牙齒打顫
        { at: 4.0, actor: 'peg', do: 'shake', amount: 0.7, dur: 0.6 },
        { at: 4.0, actor: 'snow', do: 'shake', amount: 0.7, dur: 0.6 },
        // 一甩：雪炸開
        ps(4.75, 'angry'),
        { at: 4.7, actor: 'snow', do: 'squash', amount: -0.15, dur: 0.15 },
        { at: 4.8, actor: 'snow', do: 'scaleTo', amount: 1.6, dur: 0.15, ease: 'out' },
        { at: 4.85, actor: 'snow', do: 'vanish', dur: 0.12 },
        { at: 4.8, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        { at: 5.2, actor: 'peg', do: 'tilt', amount: 8, dur: 0.2 },
        { at: 5.4, actor: 'peg', do: 'tilt', amount: -8, dur: 0.2 },
        // 又抱著山尖發抖
        ps(5.7, 'scared'),
        { at: 5.7, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.25 },
        ...shiver(6.0, 6.5, 0.5),
        ...allFs(1.6, 'idle', 0.05),
      ],
      fx: [
        ...FRIENDS.map(([, x]): Fx => ({ at: 0.72, kind: 'burst', ...mouthOf(x), emoji: '💨', n: 1, scale: 0.4, dur: 0.3 })),
        { at: 1.4, kind: 'pop', ...overHead(ONTOP, -12, 4), emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: 1.6, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.6 },
        ...BOUNCE.map((at, i): Fx => ({ at, kind: 'burst', x: i % 2 ? 80 : P2X - 6, y: i % 2 ? 12 : P2TOP.y + 5, emoji: '💥', n: 1, scale: 0.5, dur: 0.3 })),
        { at: 2.85, kind: 'burst', ...P2TOP, emoji: '❄️', n: 5, scale: 0.5, dur: 0.5 },
        { at: 3.1, kind: 'pop', ...overHead(ONTOP, -9, 5), emoji: '‼️', scale: 0.7, dur: 0.4 },
        { at: 3.55, kind: 'burst', ...COVER, emoji: '❄️', n: 7, scale: 0.6, dur: 0.6 },
        { at: 4.1, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '🥶', scale: 0.7, dur: 0.6 },
        { at: 4.8, kind: 'burst', ...COVER, emoji: '❄️', n: 9, scale: 0.7, dur: 0.6 },
        { at: 5.75, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.75 },
      ],
      camera: [
        START_TOP, frame(0.05, 0.45, GROUND), frame(0.85, 1.05, TOP),
        ...BOUNCE.map((at): Cam => ({ at, dur: 0.25, do: 'shake', amount: 0.8 })),
        { at: 3.55, dur: 0.35, do: 'shake', amount: 1.2 },
        { at: 3.55, dur: 0.4, do: 'punch', amount: 0.05 },
      ],
      cues: [
        { at: 0.3, sfx: 'bubble' },
        { at: 0.7, sfx: 'cheer' },
        { at: 0.8, sfx: 'whoosh' },
        { at: 1.4, sfx: 'blip' },
        ...BOUNCE.map((at): Cue => ({ at, sfx: 'boing' })),
        { at: 2.25, say: '叫他下來！是雪下來了！' },
        { at: 2.85, sfx: 'crack' },
        { at: 3.55, sfx: 'plop' },
        { at: 4.0, sfx: 'tap' },
        { at: 4.8, sfx: 'poof' },
      ],
    })
  })(),

  // 丟上去！都打到頭了！——楊捷睿把繩子丟上來，掛在他頭上；一個枕頭從下面飛上來，啪地拍在他臉上；鏡頭搖下去：小豬用力把球往上丟——
  // 搖上來：咚！打到他的頭；球彈回山下（搖下去），咚！打到小豬自己的頭，小豬坐在地上頭暈，楊捷睿、花生笑翻；搖回山頂，他甩頭把繩子甩下去（回到 W1）
  'help:丟': (() => {
    const RD = 10
    const HEAD = on(ONTOP, 0.36, 0.3)
    const FACE = on(ONTOP, 0.28, 0.5)
    const PD2 = 13
    const BALL = 8
    const yangHand: Vec = { x: r1(YX + 4), y: r1(FY - 6) }
    const pigHand: Vec = { x: r1(PGX + 4), y: r1(FY - 6) }
    const pigHead: Vec = { x: r1(PGX - 1), y: r1(FY - 8) }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...SET(), ...friends(), peg('scared'),
        { id: 'rope', emoji: '🪢', ...yangHand, size: sizeFor(RD), float: true, pivot: 'center', hidden: true },
        { id: 'pillow', emoji: 'prop:pillow', x: r1(ONTOP.x - 8), y: 40, size: sizeFor(PD2), float: true, pivot: 'center', hidden: true },
        { id: 'ball', emoji: '⚽', ...pigHand, size: sizeFor(BALL), float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        ...shiver(0.05, 0.6, 0.5),
        // 楊捷睿丟繩子
        { at: 0.3, actor: 'yang', do: 'squash', amount: 0.12, dur: 0.2 },
        fs(0.5, 'yang', 'throw'),
        { at: 0.55, actor: 'rope', do: 'pop', dur: 0.1 },
        { at: 0.55, actor: 'rope', do: 'moveTo', to: HEAD, dur: 0.9, ease: 'linear' },
        { at: 0.55, actor: 'rope', do: 'spin', times: 2, dur: 0.9 },
        // 掛在頭上
        ps(1.45, 'surprised'),
        { at: 1.45, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.2 },
        { at: 1.45, actor: 'rope', do: 'squash', amount: 0.25, dur: 0.2 },
        // 枕頭從下面飛上來，拍在臉上
        { at: 1.7, actor: 'pillow', do: 'pop', dur: 0.1 },
        { at: 1.7, actor: 'pillow', do: 'moveTo', to: FACE, dur: 0.3, ease: 'out' },
        { at: 1.7, actor: 'pillow', do: 'rotateTo', amount: -25, dur: 0.3 },
        { at: 2.0, actor: 'peg', do: 'tilt', amount: 10, dur: 0.35 },
        { at: 2.0, actor: 'pillow', do: 'squash', amount: 0.25, dur: 0.25 },
        ps(2.05, 'dizzy'),
        { at: 2.05, actor: 'rope', do: 'moveTo', to: on(ONTOP, 0.4, 0.32), dur: 0.1 },
        { at: 2.4, actor: 'pillow', do: 'moveTo', to: { x: ONTOP.x - 16, y: 50 }, dur: 0.45, ease: 'in' },
        { at: 2.4, actor: 'pillow', do: 'rotateTo', amount: -90, dur: 0.45 },
        { at: 2.9, actor: 'pillow', do: 'vanish', dur: 0.05 },
        // 搖下去：小豬丟球
        ps(3.3, 'scared'),
        { at: 3.3, actor: 'rope', do: 'moveTo', to: HEAD, dur: 0.05 },
        { at: 2.85, actor: 'pig', do: 'squash', amount: 0.15, dur: 0.25 },
        fs(3.1, 'pig', 'throw'),
        { at: 3.1, actor: 'ball', do: 'pop', dur: 0.1 },
        { at: 3.1, actor: 'ball', do: 'moveTo', to: on(ONTOP, 0.36, 0.25), dur: 0.75, ease: 'linear' },
        { at: 3.1, actor: 'ball', do: 'spin', times: 2, dur: 0.75 },
        // 咚！打到他的頭
        ps(3.85, 'surprised'),
        { at: 3.85, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.25 },
        { at: 3.85, actor: 'rope', do: 'squash', amount: 0.2, dur: 0.25 },
        // 球彈回山下，咚！打到小豬自己的頭
        { at: 3.9, actor: 'ball', do: 'moveTo', to: pigHead, dur: 0.6, ease: 'in' },
        { at: 3.9, actor: 'ball', do: 'spin', times: -2, dur: 0.6 },
        fs(4.2, 'pig', 'surprised'),
        fs(4.5, 'pig', 'dizzy'),
        { at: 4.5, actor: 'pig', do: 'squash', amount: 0.2, dur: 0.25 },
        { at: 4.52, actor: 'ball', do: 'moveTo', to: { x: 40, y: 62 }, arc: 8, dur: 0.6, ease: 'out' },
        { at: 5.12, actor: 'ball', do: 'vanish', dur: 0.05 },
        fs(4.65, 'yang', 'laugh'),
        fs(4.7, 'raccoon', 'laugh'),
        { at: 4.8, actor: 'yang', do: 'shake', amount: 0.5, dur: 0.5 },
        { at: 4.85, actor: 'raccoon', do: 'shake', amount: 0.5, dur: 0.5 },
        // 搖回山頂：甩頭，把繩子甩下去
        ps(5.4, 'angry'),
        { at: 5.55, actor: 'peg', do: 'tilt', amount: -10, dur: 0.2 },
        { at: 5.75, actor: 'peg', do: 'tilt', amount: 10, dur: 0.2 },
        { at: 5.8, actor: 'rope', do: 'moveTo', to: { x: ONTOP.x - 20, y: 50 }, arc: 4, dur: 0.5, ease: 'in' },
        { at: 5.8, actor: 'rope', do: 'spin', times: 2, dur: 0.5 },
        { at: 6.3, actor: 'rope', do: 'vanish', dur: 0.05 },
        ps(6.2, 'scared'),
        { at: 6.2, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.25 },
        ...shiver(6.5, 7.0, 0.5),
        ...allFs(6.0, 'idle', 0.05),
      ],
      fx: [
        { at: 1.45, kind: 'burst', ...HEAD, emoji: '💫', n: 3, scale: 0.5, dur: 0.4 },
        { at: 2.0, kind: 'burst', ...FACE, emoji: '🪶', n: 6, scale: 0.6, dur: 0.7 },
        { at: 2.15, kind: 'dizzy', actor: 'peg', scale: 0.7, dur: 0.8 },
        { at: 3.85, kind: 'burst', ...on(ONTOP, 0.36, 0.25), emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 3.9, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '😵', scale: 0.7, dur: 0.5 },
        { at: 4.5, kind: 'burst', ...pigHead, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 4.6, kind: 'dizzy', actor: 'pig', scale: 0.8, dur: 1.0 },
        { at: 4.7, kind: 'burst', ...fHead(YX, -2), emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
        { at: 4.75, kind: 'burst', ...fHead(RX, -2), emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
        { at: 5.85, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '💢', scale: 0.7, dur: 0.5 },
        { at: 6.3, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.7 },
      ],
      camera: [
        START_TOP, frame(0.05, 0.4, GROUND), frame(0.65, 0.65, TOP),
        { at: 2.0, dur: 0.3, do: 'punch', amount: 0.05 },
        frame(2.55, 0.45, GROUND),
        frame(3.3, 0.45, TOP),
        { at: 3.85, dur: 0.25, do: 'shake', amount: 0.8 },
        frame(3.95, 0.45, GROUND),
        { at: 4.5, dur: 0.25, do: 'shake', amount: 0.8 },
        frame(5.15, 0.45, TOP),
      ],
      cues: [
        { at: 0.5, sfx: 'whoosh' },
        { at: 1.45, sfx: 'plop' },
        { at: 1.7, sfx: 'whoosh' },
        { at: 2.0, sfx: 'poof' },
        { at: 3.1, sfx: 'whoosh' },
        { at: 3.15, say: '丟上去！都打到頭了！' },
        { at: 3.85, sfx: 'bonk' },
        { at: 4.5, sfx: 'bonk' },
        { at: 4.7, sfx: 'hic' },
        { at: 5.8, sfx: 'slide' },
      ],
    })
  })(),

  // 他跳了！飛回山上了！——楊捷睿和花生拉開一條大毯子，小豬在後面指著他「跳！」；搖上去：他蹲低、閉眼一跳，肚子朝天掉下來（鏡頭跟著往下搖）——
  // 毯子像彈簧床一樣一沉、啵！把他彈回天上，比山還高；朋友跌坐在地上；搖回山頂，他從天上掉回山尖，頭暈（回到 W1）
  'help:接': (() => {
    const BD = 24
    const BX = r1((YX + RX) / 2)
    /** 毯子：撐在兩個人腰的高度（內容的底在圖的 v 0.959） */
    const BL = seat({ x: BX, y: 76.5 }, BD)
    const BTOP = r1(76.5 - 0.49 * BD)
    /** 他背貼著毯子 */
    const LAND: Vec = seat({ x: BX, y: BTOP + 2.5 }, PD)
    /** 小豬站到山腳（毯子右邊）指著山頂 */
    const PIGX = 95
    return scene({
      duration: 6.0,
      bg: BG,
      actors: [
        ...SET(), ...friends(), peg('scared'),
        { id: 'blanket', emoji: 'prop:blanket', ...BL, size: sizeFor(BD), float: true, hidden: true },
      ],
      moves: [
        ...shiver(0.05, 0.6, 0.5),
        // 毯子拉開；小豬跑到山腳指著他：跳！
        ...allFs(0.25, ['hug', 'point', 'hug'], 0.05),
        { at: 0.2, actor: 'pig', do: 'moveTo', to: { x: PIGX, y: FY }, dur: 0.35 },
        { at: 0.3, actor: 'blanket', do: 'pop', dur: 0.2 },
        { at: 0.3, actor: 'yang', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.34, actor: 'raccoon', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.7, actor: 'pig', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.0, actor: 'pig', do: 'hop', amount: 3, dur: 0.25 },
        { at: 0.85, actor: 'blanket', do: 'squash', amount: 0.08, dur: 0.3 },
        // 搖上去：蹲低……閉眼一跳
        ps(1.5, 'ready'),
        { at: 1.55, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.35 },
        { at: 1.6, actor: 'peg', do: 'shake', amount: 0.5, dur: 0.3 },
        ps(2.0, 'tumble'),
        { at: 2.0, actor: 'peg', do: 'moveTo', to: LAND, dur: 0.6, ease: 'inOut' },
        { at: 2.0, actor: 'peg', do: 'rotateTo', amount: -20, dur: 0.6 },
        // 一沉——啵！彈回天上
        { at: 2.6, actor: 'blanket', do: 'stretchTo', amount: 1.25, dur: 0.12, ease: 'out' },
        { at: 2.72, actor: 'blanket', do: 'stretchTo', amount: +(1 / 1.25).toFixed(4), dur: 0.3, ease: 'elastic' },
        ...FRIENDS.map(([id]): Move => ({ at: 2.6, actor: id, do: 'squash', amount: 0.15, dur: 0.25 })),
        { at: 2.6, actor: 'peg', do: 'squash', amount: 0.25, dur: 0.15 },
        { at: 2.6, actor: 'peg', do: 'rotateTo', amount: 20, dur: 0.15 },
        { at: 2.75, actor: 'peg', do: 'moveTo', to: { x: PX, y: -8 }, dur: 0.5, ease: 'out' },
        { at: 2.75, actor: 'peg', do: 'spin', times: 2, dur: 0.55, pivot: 'center' },
        // 朋友被彈得跌坐在地上
        ...allFs(2.85, ['fall', 'surprised', 'fall'], 0.05),
        { at: 2.85, actor: 'blanket', do: 'moveTo', to: { x: BX, y: r1(BL.y + 3) }, dur: 0.2 },
        // 從天上掉回山尖
        { at: 3.3, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.45, ease: 'in' },
        ps(3.8, 'dizzy'),
        { at: 3.8, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.25 },
        { at: 3.82, actor: 'peak', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 4.3, actor: 'peg', do: 'tilt', amount: 6, dur: 0.3 },
        { at: 4.7, actor: 'peg', do: 'tilt', amount: -6, dur: 0.3 },
        ps(5.1, 'scared'),
        { at: 5.1, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 },
        ...shiver(5.35, 6.0, 0.6),
        // （看不到的山腳）毯子收起來、大家站好
        { at: 4.3, actor: 'blanket', do: 'vanish', dur: 0.1 },
        ...allFs(4.4, 'idle', 0.05),
        { at: 4.4, actor: 'pig', do: 'moveTo', to: { x: PGX, y: FY }, dur: 0.05 },
      ],
      fx: [
        { at: 0.6, kind: 'pop', ...fHead(95, -3), emoji: '❗', scale: 0.6, dur: 0.6 },
        { at: 1.55, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.5 },
        { at: 2.6, kind: 'burst', x: BX, y: BTOP, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 2.65, kind: 'burst', x: BX, y: BTOP, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 3.0, kind: 'burst', ...fHead(YX, -2), emoji: '💫', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.0, kind: 'burst', ...fHead(RX, -2), emoji: '💫', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.8, kind: 'burst', ...on(ONTOP, 0.5, 0.95), emoji: '❄️', n: 5, scale: 0.5, dur: 0.5 },
        { at: 3.95, kind: 'dizzy', actor: 'peg', scale: 0.7, dur: 1.15 },
        { at: 5.15, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.8 },
      ],
      camera: [
        START_TOP, frame(0.05, 0.4, GROUND), frame(1.15, 0.4, TOP),
        frame(2.0, 0.6, GROUND),
        { at: 2.6, dur: 0.3, do: 'shake', amount: 1.0 },
        frame(2.95, 0.35, TOP),
        { at: 3.8, dur: 0.3, do: 'shake', amount: 0.8 },
      ],
      cues: [
        { at: 0.3, sfx: 'poof' },
        { at: 0.7, sfx: 'blip' },
        { at: 1.5, sfx: 'tap' },
        { at: 2.0, sfx: 'whoosh' },
        { at: 2.05, say: '他跳了！飛回山上了！' },
        { at: 2.6, sfx: 'boing' },
        { at: 2.75, sfx: 'whoosh' },
        { at: 2.9, sfx: 'bonk' },
        { at: 3.4, sfx: 'whoosh' },
        { at: 3.8, sfx: 'plop' },
      ],
    })
  })(),

  // 他好怕，也好餓！——肚子咕嚕咕嚕叫（扁扁的肚子一鼓一鼓）；他往下看一眼——鏡頭搖到山腳：小豬想到辦法了（💡），大家跳起來；
  // 搖回山頂：他餓得垂頭發抖，肚子又叫（W2）
  hungry: scene({
    duration: 5.8,
    bg: BG,
    actors: [...SET(), ...friends(), peg('scared')],
    moves: [
      ps(0.3, 'hungry'),
      { at: 0.3, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.35 },
      ...bulge(0.32, 0.88),
      { at: 1.1, actor: 'peg', do: 'shake', amount: 0.9, dur: 0.4 },
      ...bulge(1.12, 0.88),
      ps(1.7, 'lookdown'),
      { at: 1.75, actor: 'peg', do: 'tilt', amount: -6, dur: 0.35 },
      // 山腳：小豬想到了！
      fs(2.35, 'pig', 'know'),
      { at: 2.35, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      fs(2.7, 'yang', 'happy'),
      fs(2.75, 'raccoon', 'happy'),
      { at: 2.7, actor: 'yang', do: 'hop', amount: 3, dur: 0.3 },
      { at: 2.75, actor: 'raccoon', do: 'hop', amount: 3, dur: 0.3 },
      { at: 3.0, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      // 搖回山頂：餓得垂頭發抖
      ps(3.45, 'hungry'),
      // 咕嚕——好大一聲，把自己嚇一跳
      ...bulge(3.85, 0.82),
      ps(3.9, 'surprised'),
      { at: 3.9, actor: 'peg', do: 'hop', amount: 4, dur: 0.3 },
      // 鼻子動一動……好像聞到什麼（下一頁的粥）
      ps(4.35, 'drool'),
      { at: 4.4, actor: 'peg', do: 'squash', amount: -0.06, dur: 0.15 },
      { at: 4.6, actor: 'peg', do: 'squash', amount: -0.06, dur: 0.15 },
      // 沒有……搖搖頭，垂頭發抖，口水滴下山
      ps(4.95, 'hungry'),
      { at: 5.0, actor: 'peg', do: 'tilt', amount: 7, dur: 0.18 },
      { at: 5.18, actor: 'peg', do: 'tilt', amount: -7, dur: 0.18 },
      { at: 5.45, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.3 },
      ...allFs(4.0, 'idle', 0.05),
    ],
    fx: [
      { at: 0.3, kind: 'burst', ...belly(), emoji: '💫', n: 4, scale: 0.8, dur: 0.5 },
      { at: 1.1, kind: 'burst', ...belly(), emoji: '💫', n: 4, scale: 0.8, dur: 0.5 },
      { at: 1.15, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '😖', scale: 0.7, dur: 0.6 },
      { at: 2.35, kind: 'pop', ...fHead(PGX, -4), emoji: '💡', scale: 0.8, dur: 0.9 },
      { at: 3.85, kind: 'burst', ...belly(), emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
      { at: 3.85, kind: 'burst', ...belly(), emoji: '💫', n: 5, scale: 0.9, dur: 0.5 },
      { at: 3.95, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '❗', scale: 0.7, dur: 0.4 },
      { at: 4.4, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '👃', scale: 0.7, dur: 0.5 },
      { at: 5.05, kind: 'rain', ...on(ONTOP, 0.18, 0.62), emoji: '💧', n: 3, scale: 0.5, dur: 0.7 },
      { at: 5.3, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.5 },
    ],
    camera: [START_TOP, frame(1.85, 0.5, GROUND), frame(3.25, 0.5, TOP)],
    cues: [
      { at: 0.3, sfx: 'rumble' },
      { at: 0.45, say: '他好怕，也好餓！' },
      { at: 1.1, sfx: 'rumble' },
      { at: 1.7, sfx: 'blip' },
      { at: 2.35, sfx: 'clink' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.85, sfx: 'rumble' },
      { at: 3.9, sfx: 'boing' },
      { at: 4.4, sfx: 'blip' },
      { at: 5.0, sfx: 'slide' },
    ],
  }),

  // 是粥！他不怕了，飛下來吃！——鏡頭搖到山腳：一大鍋冒熱氣的白粥啵一聲放在山腳，大家指著它；香味一縷一縷飄上山（鏡頭跟著搖上去），
  // 他聞到了，舔舔嘴、眼睛發亮流口水——咻！倒栽蔥衝下來（鏡頭跟著搖下去），降落在鍋旁邊埋頭大吃，朋友歡呼（往下走）
  'down:粥': (() => {
    const DIVE = seat({ x: r1(EATP.x - 4), y: FLOOR_Y - 4 }, PD)
    const smells = [0.55, 0.75, 0.95]
    /** 香味：借 prop:tea 上面那三縷熱氣（half top、cut 0.29 只畫熱氣，不畫杯子）；熱氣的中心在圖的 u 0.45、v 0.175 */
    const STD = 18
    const steamAt = (p: Vec): Vec => ({ x: r1(p.x + 0.05 * STD), y: r1(p.y + 0.325 * STD) })
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        ...SET(), potEmpty({ hidden: true }), pot({ hidden: true }), ...friends(), peg('hungry'), splat({ hidden: true }),
        ...smells.map((_, i): Actor => ({ id: `sm${i}`, emoji: 'prop:tea', ...steamAt(potTop()), size: sizeFor(STD), float: true, half: 'top', cut: 0.29, hidden: true })),
      ],
      moves: [
        ...shiver(0.05, 0.4, 0.4),
        // 一大鍋粥
        { at: 0.3, actor: 'pot', do: 'pop', dur: 0.25 },
        ...allFs(0.4, ['drool', 'point', 'happy'], 0.06),
        ...allHop(0.45, 2.5, 0.3, 0.06),
        // 香味飄上山
        ...smells.flatMap((at, i): Move[] => [
          { at, actor: `sm${i}`, do: 'pop', dur: 0.15 },
          { at, actor: `sm${i}`, do: 'moveTo', to: steamAt({ x: r1(NOSE.x + 1 - i * 2), y: r1(NOSE.y + i * 3) }), dur: 1.1, ease: 'linear' },
          { at: r1(at + 0.3), actor: `sm${i}`, do: 'tilt', amount: 15, dur: 0.4 },
          { at: r1(at + 0.7), actor: `sm${i}`, do: 'tilt', amount: -15, dur: 0.4 },
          { at: r1(at + 1.1), actor: `sm${i}`, do: 'vanish', dur: 0.2 },
        ]),
        // 聞到了：舔嘴巴……眼睛發亮
        ps(1.6, 'yum'),
        { at: 1.6, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.85, actor: 'peg', do: 'tilt', amount: -5, dur: 0.3 },
        ps(2.1, 'drool'),
        { at: 2.1, actor: 'peg', do: 'squash', amount: -0.12, dur: 0.3 },
        { at: 2.4, actor: 'peg', do: 'shake', amount: 0.5, dur: 0.25 },
        // 咻！倒栽蔥衝下來
        ps(2.7, 'plunge'),
        { at: 2.7, actor: 'peg', do: 'moveTo', to: DIVE, dur: 0.55, ease: 'in' },
        // 降落在鍋旁邊，埋頭大吃
        ps(3.25, 'eat'),
        { at: 3.25, actor: 'peg', do: 'moveTo', to: EATP, dur: 0.12 },
        { at: 3.25, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.25 },
        { at: 3.27, actor: 'pot', do: 'squash', amount: 0.15, dur: 0.25 },
        ...chew(3.6, 4),
        // 一口一口：鍋裡的粥變少（滿鍋只畫下半截，後面疊著空鍋）、臉上的粥越來越多、肚子越來越圓
        { at: 4.6, actor: 'potE', do: 'pop', dur: 0.01 },
        { at: 4.6, actor: 'pot', do: 'swap', emoji: 'prop:congee-pot', half: 'bottom', cut: 0.47 },
        { at: 4.6, actor: 'splat', do: 'pop', dur: 0.15 },
        ...belly2(4.6),
        ps(4.65, 'eat'),
        { at: 4.7, actor: 'peg', do: 'tilt', amount: -8, dur: 0.3 },
        ...chew(5.0, 3),
        { at: 5.75, actor: 'pot', do: 'swap', emoji: 'prop:congee-pot', half: 'bottom', cut: 0.55 },
        { at: 5.75, actor: 'splat', do: 'scaleTo', amount: SPLAT_K, dur: 0.15, ease: 'out' },
        ...belly2(5.75),
        ps(5.8, 'eat'),
        { at: 5.85, actor: 'peg', do: 'tilt', amount: -8, dur: 0.3 },
        // 鍋子見底了：最後一口……抬頭，哈～好滿足
        { at: 6.2, actor: 'pot', do: 'vanish', dur: 0.1 },
        ps(6.2, 'gulp'),
        { at: 6.2, actor: 'peg', do: 'squash', amount: -0.1, dur: 0.3 },
        ps(6.6, 'yum'),
        { at: 6.6, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.6, actor: 'splat', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.95, actor: 'peg', do: 'tilt', amount: 5, dur: 0.25 },
        // 朋友歡呼
        ...allFs(3.5, ['happy', 'happy', 'laugh'], 0.08),
        ...allHop(3.55, 3, 0.3, 0.08),
        ...allHop(4.2, 2.5, 0.3, 0.1),
      ],
      fx: [
        { at: 0.3, kind: 'burst', ...potTop(), emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 1.65, kind: 'pop', ...overHead(ONTOP, -10, 5), emoji: '😋', scale: 0.7, dur: 0.5 },
        { at: 2.15, kind: 'burst', ...on(ONTOP, 0.3, 0.35), emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 2.2, kind: 'burst', ...on(ONTOP, 0.18, 0.55), emoji: '💧', n: 2, scale: 0.5, dur: 0.5 },
        { at: 3.25, kind: 'burst', ...potTop(), emoji: '💥', n: 1, scale: 0.5, dur: 0.3 },
        { at: 3.3, kind: 'burst', ...potTop(), emoji: '💦', n: 5, scale: 0.5, dur: 0.5 },
        { at: 4.0, kind: 'burst', ...fHead(PGX, -2), emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
        { at: 4.6, kind: 'burst', ...on(EATP, 0.3, 0.42), emoji: '💦', n: 3, scale: 0.4, dur: 0.35 },
        { at: 5.75, kind: 'burst', ...on(EATP, 0.3, 0.42), emoji: '💦', n: 4, scale: 0.45, dur: 0.35 },
        { at: 6.2, kind: 'burst', x: OX, y: r1(POT.y - 3), emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 6.6, kind: 'burst', ...on(EATP, 0.1, 0.45), emoji: '💨', n: 2, scale: 0.4, dur: 0.4 },
        { at: 6.65, kind: 'pop', ...overHead(EATP, -6, 6), emoji: '😋', scale: 0.7, dur: 0.55 },
      ],
      camera: [START_TOP, frame(0.05, 0.4, SPOT), frame(0.85, 0.75, TOP), frame(2.7, 0.55, SPOT)],
      cues: [
        { at: 0.3, sfx: 'poof' },
        { at: 0.6, sfx: 'bubble' },
        { at: 1.6, sfx: 'blip' },
        { at: 1.75, say: '是粥！他不怕了，飛下來吃！' },
        { at: 2.7, sfx: 'whoosh' },
        { at: 3.25, sfx: 'splash' },
        ...[3.6, 4.1, 5.0, 5.5].map((at): Cue => ({ at, sfx: 'gulp' })),
        { at: 4.6, sfx: 'splash' },
        { at: 5.75, sfx: 'splash' },
        { at: 6.2, sfx: 'clink' },
        { at: 6.25, sfx: 'gulp' },
        { at: 6.6, sfx: 'blip' },
      ],
    })
  })(),

  // 是沙！他的頭在沙裡！——大家在山腳堆了一大堆沙；他鼓起勇氣、閉眼一跳，頭下腳上整隻插進沙裡（鏡頭跟著搖下去），只剩四隻腳和尾巴在外面亂踢；
  // 三個朋友排成一排，像拔蘿蔔一樣一拉、兩拉、三拉——啵！他飛出來、沙堆散掉，朋友跌成一團；他吐著沙，嚇得一路飛回山頂（回到 W2）
  'down:沙': (() => {
    const SD = 26
    const SAND = seat({ x: OX, y: FLOOR_Y }, SD)
    const STOP = r1(FLOOR_Y - 0.785 * SD)
    /** 倒栽蔥插在沙裡：頭（圖的最下面）埋在沙堆的中間 */
    const STUCK = seat({ x: OX, y: FLOOR_Y - 7 }, PD)
    /** 拔蘿蔔：花生抓著他的腳，小豬抓花生，楊捷睿抓小豬 */
    const PULL = [r1(OX - 29), r1(OX - 20.5), r1(OX - 12)]
    const heave = [3.5, 3.95, 4.4]
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        ...SET(), ...friends(), peg('hungry'),
        { id: 'sand', emoji: 'prop:sand-pile', ...SAND, size: sizeFor(SD), float: true, hidden: true },
      ],
      moves: [
        ...shiver(0.05, 0.4, 0.4),
        { at: 0.3, actor: 'sand', do: 'pop', dur: 0.25 },
        ...allFs(0.4, ['point', 'happy', 'happy'], 0.06),
        ...allHop(0.45, 2.5, 0.3, 0.06),
        // 鼓起勇氣……閉眼一跳
        ps(1.3, 'ready'),
        { at: 1.35, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.4 },
        { at: 1.4, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.4 },
        ps(1.85, 'plunge'),
        { at: 1.85, actor: 'peg', do: 'moveTo', to: STUCK, dur: 0.55, ease: 'in' },
        // 噗！插進沙裡
        { at: 2.4, actor: 'sand', do: 'stretchTo', amount: 1.15, dur: 0.12, ease: 'out' },
        { at: 2.52, actor: 'sand', do: 'stretchTo', amount: +(1 / 1.15).toFixed(4), dur: 0.25, ease: 'back' },
        { at: 2.4, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.2 },
        // 四隻腳在外面亂踢
        ...[2.7, 2.95, 3.2].map((at, i): Move => ({ at, actor: 'peg', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.22 })),
        ...allFs(2.5, 'surprised', 0.05),
        // 拔蘿蔔
        ...FRIENDS.map(([id], i): Move => ({ at: 2.95, actor: id, do: 'moveTo', to: { x: PULL[i], y: FY }, dur: 0.45 })),
        ...allFs(3.4, 'pull', 0.03),
        ...heave.flatMap((at, k): Move[] => [
          ...FRIENDS.map(([id]): Move => ({ at, actor: id, do: 'tilt', amount: -10 - 3 * k, dur: 0.35 })),
          { at, actor: 'peg', do: 'hop', amount: 1.5 + k, dur: 0.35 },
        ]),
        // 啵！
        ps(4.85, 'surprised'),
        { at: 4.85, actor: 'peg', do: 'moveTo', to: { x: OX - 2, y: 54 }, dur: 0.4, ease: 'out' },
        { at: 4.85, actor: 'peg', do: 'spin', times: 1, dur: 0.4, pivot: 'center' },
        { at: 4.85, actor: 'sand', do: 'stretchTo', amount: 1.6, dur: 0.25, ease: 'out' },
        { at: 4.85, actor: 'sand', do: 'scaleTo', amount: 0.4, dur: 0.3, ease: 'in' },
        { at: 5.15, actor: 'sand', do: 'vanish', dur: 0.1 },
        ...allFs(4.9, 'fall', 0.04),
        ...FRIENDS.map(([id], i): Move => ({ at: 4.9, actor: id, do: 'moveTo', to: { x: r1(PULL[i] - 5), y: FY }, dur: 0.25, ease: 'out' })),
        // 吐著沙，嚇得一路飛回山頂
        ps(5.3, 'flap'),
        { at: 5.3, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.65, ease: 'inOut' },
        { at: 5.3, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.6 },
        ps(6.0, 'hungry'),
        { at: 6.0, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
        ...shiver(6.3, 6.8, 0.6),
        // （看不到的山腳）大家站回原位
        ...FRIENDS.map(([id, x]): Move => ({ at: 6.3, actor: id, do: 'moveTo', to: { x, y: FY }, dur: 0.05 })),
        ...allFs(6.3, 'idle', 0),
      ],
      fx: [
        { at: 0.3, kind: 'puff', x: OX, y: 76, scale: 1.2, dur: 0.5 },
        { at: 1.4, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.5 },
        { at: 2.4, kind: 'puff', x: OX, y: STOP, scale: 1.3, dur: 0.6 },
        { at: 2.4, kind: 'burst', x: OX, y: STOP, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.55, kind: 'pop', ...fHead(PGX, -4), emoji: '❗', scale: 0.6, dur: 0.5 },
        ...heave.map((at): Fx => ({ at, kind: 'burst', x: OX, y: STOP, emoji: '💦', n: 3, scale: 0.4, dur: 0.35 })),
        { at: 4.85, kind: 'puff', x: OX, y: 70, scale: 1.8, dur: 0.6 },
        { at: 4.9, kind: 'burst', x: r1(PULL[1]), y: r1(FY - 6), emoji: '💫', n: 4, scale: 0.6, dur: 0.6 },
        { at: 5.1, kind: 'burst', x: OX - 8, y: 54, emoji: '💨', n: 3, scale: 0.5, dur: 0.5 },
        { at: 6.05, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.7 },
      ],
      camera: [
        START_TOP, frame(0.05, 0.4, SPOT), frame(0.85, 0.45, TOP), frame(1.85, 0.55, SPOT),
        { at: 2.4, dur: 0.3, do: 'shake', amount: 0.9 },
        { at: 4.85, dur: 0.3, do: 'shake', amount: 0.9 },
        frame(5.35, 0.6, TOP),
      ],
      cues: [
        { at: 0.3, sfx: 'poof' },
        { at: 1.3, sfx: 'tap' },
        { at: 1.85, sfx: 'whoosh' },
        { at: 2.4, sfx: 'plop' },
        { at: 2.45, say: '是沙！他的頭在沙裡！' },
        ...heave.map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 4.85, sfx: 'poof' },
        { at: 4.9, sfx: 'boing' },
        { at: 5.3, sfx: 'whoosh' },
        { at: 6.0, sfx: 'hic' },
      ],
    })
  })(),

  // 是蝦！蝦在他的屁屁上！——一隻紅紅圓圓的大蝦啵一聲站在山腳、揮著鉗子笑；他慢慢拍著翅膀飛下來（鏡頭跟著搖下去），一屁股坐上去——
  // 喀！蝦夾住他的屁屁，「啊——」他像火箭一樣衝回山頂（鏡頭跟著搖上去），背對我們回頭看：蝦還夾在屁屁上；他痛得跳，蝦放開掉下去，他哭著發抖（回到 W2）
  'down:蝦': (() => {
    const SHD = 19
    const SHX = OX + 4
    const SH = seat({ x: SHX, y: FLOOR_Y }, SHD)
    /** 坐在蝦頭上：ponder（後腳坐地）屁股在圖的 u 0.78、v 0.9 */
    const SIT: Vec = { x: r1(SHX - 0.28 * PD + 1), y: r1(SH.y - 0.5 * SHD + 4 - 0.4 * PD) }
    /** 背對（back）的屁股、尾巴根 */
    const BUTT = on(ONTOP, 0.55, 0.72)
    /** 夾在屁股上的蝦：鉗子尖（shrimp-pinch 圖的 u 0.1、v 0.38）對著屁股 */
    const HANG: Vec = { x: r1(BUTT.x + 0.4 * SHD), y: r1(BUTT.y + 0.12 * SHD) }
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        ...SET(), ...friends(), peg('hungry'),
        { id: 'shrimp', emoji: 'prop:shrimp', ...SH, size: sizeFor(SHD), float: true, hidden: true },
      ],
      moves: [
        ...shiver(0.05, 0.4, 0.4),
        { at: 0.3, actor: 'shrimp', do: 'pop', dur: 0.25 },
        { at: 0.6, actor: 'shrimp', do: 'tilt', amount: 8, dur: 0.3 },
        { at: 0.9, actor: 'shrimp', do: 'tilt', amount: -8, dur: 0.3 },
        ...allFs(0.4, ['surprised', 'point', 'surprised'], 0.06),
        { at: 0.45, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.3 },
        // 搖上去：他看了看……拍著翅膀慢慢飛下來
        ps(1.3, 'ponder'),
        { at: 1.55, actor: 'peg', do: 'tilt', amount: 6, dur: 0.4 },
        ps(1.95, 'flap'),
        { at: 2.0, actor: 'peg', do: 'moveTo', to: SIT, dur: 1.2, ease: 'inOut' },
        { at: 2.0, actor: 'peg', do: 'shake', amount: 0.4, dur: 1.1 },
        { at: 2.0, actor: 'shrimp', do: 'tilt', amount: 8, dur: 0.3 },
        { at: 2.5, actor: 'shrimp', do: 'tilt', amount: -8, dur: 0.3 },
        // 一屁股坐上去——喀！
        ps(3.2, 'ponder'),
        { at: 3.2, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.2 },
        { at: 3.2, actor: 'shrimp', do: 'squash', amount: 0.2, dur: 0.2 },
        { at: 3.45, actor: 'shrimp', do: 'swap', emoji: 'prop:shrimp-pinch' },
        ps(3.5, 'surprised'),
        { at: 3.5, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 },
        // 啊——！火箭一樣衝回山頂，蝦夾在屁屁上
        ps(3.75, 'cry'),
        { at: 3.8, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.45, ease: 'in' },
        { at: 3.8, actor: 'shrimp', do: 'moveTo', to: { x: r1(ONTOP.x + 9), y: r1(ONTOP.y + 6) }, dur: 0.45, ease: 'in' },
        ...allFs(3.9, 'surprised', 0.05),
        // 背對我們回頭看：屁屁上有一隻蝦
        ps(4.25, 'back'),
        { at: 4.25, actor: 'shrimp', do: 'moveTo', to: HANG, dur: 0.08 },
        { at: 4.25, actor: 'shrimp', do: 'rotateTo', amount: 25, dur: 0.1 },
        ...[4.6, 5.0, 5.4].flatMap((at): Move[] => [
          { at, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
          { at, actor: 'shrimp', do: 'hop', amount: 3, dur: 0.3 },
        ]),
        // 蝦放開，掉下去
        { at: 5.8, actor: 'shrimp', do: 'swap', emoji: 'prop:shrimp' },
        { at: 5.85, actor: 'shrimp', do: 'moveTo', to: { x: r1(HANG.x + 4), y: 62 }, dur: 0.5, ease: 'in' },
        { at: 5.85, actor: 'shrimp', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
        { at: 6.35, actor: 'shrimp', do: 'vanish', dur: 0.05 },
        ps(5.9, 'cry'),
        { at: 5.9, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.2 },
        ps(6.5, 'hungry'),
        ...shiver(6.75, 7.2, 0.5),
        ...allFs(5.5, 'idle', 0.05),
      ],
      fx: [
        { at: 0.3, kind: 'burst', x: SHX, y: r1(SH.y - 4), emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 1.35, kind: 'pop', ...overHead(ONTOP, -10, 6), emoji: '❓', scale: 0.7, dur: 0.5 },
        { at: 3.45, kind: 'burst', x: r1(SHX - 3), y: r1(SH.y - 4), emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 3.55, kind: 'pop', ...overHead(SIT, -8, 6), emoji: '‼️', scale: 0.7, dur: 0.35 },
        { at: 3.8, kind: 'puff', x: r1(SIT.x), y: 74, scale: 1.4, dur: 0.6 },
        { at: 4.3, kind: 'burst', ...BUTT, emoji: '💥', n: 1, scale: 0.5, dur: 0.3 },
        ...[4.6, 5.0, 5.4].map((at): Fx => ({ at, kind: 'burst', ...overHead(ONTOP, -8, 8), emoji: '💦', n: 3, scale: 0.5, dur: 0.35 })),
        { at: 5.9, kind: 'burst', ...overHead(ONTOP, -8, 8), emoji: '💧', n: 4, scale: 0.5, dur: 0.5 },
        { at: 6.55, kind: 'sweat', actor: 'peg', dy: 3, scale: 0.7, dur: 0.8 },
      ],
      camera: [
        START_TOP, frame(0.05, 0.4, SPOT), frame(1.0, 0.4, TOP), frame(2.1, 1.1, SPOT),
        { at: 3.45, dur: 0.3, do: 'shake', amount: 0.8 },
        frame(3.8, 0.45, TOP),
      ],
      cues: [
        { at: 0.3, sfx: 'poof' },
        { at: 1.35, sfx: 'blip' },
        { at: 2.0, sfx: 'bubble' },
        { at: 3.2, sfx: 'plop' },
        { at: 3.45, sfx: 'crack' },
        { at: 3.8, sfx: 'whoosh' },
        { at: 4.25, say: '是蝦！蝦在他的屁屁上！' },
        ...[4.6, 5.0, 5.4].map((at): Cue => ({ at, sfx: 'boing' })),
        { at: 5.85, sfx: 'slide' },
      ],
    })
  })(),

  // 他一開心，就飛到山上了！——他把整鍋粥吃光（鍋子空了），滿臉是粥、肚子圓滾滾坐在地上，打一個大飽嗝，臉上的粥噴到小豬臉上；
  // 一開心——又拍拍翅膀一路飛到山頂上亮相（鏡頭跟著搖上去）……往下一看：好高！又抱著山尖發抖。鏡頭搖回山腳：三個朋友一起跌倒在地上
  end: (() => {
    const pigFace: Vec = { x: r1(PGX + 2), y: r1(FY - 4) }
    return scene({
      duration: 7.5,
      bg: BG,
      actors: [
        ...SET(), potEmpty(), ...friends({ yang: 'happy', pig: 'happy', raccoon: 'laugh' }), peg('yum', { ...EATP }), splat(),
      ],
      moves: [
        // 接上一頁：肚子已經圓了兩口、臉上的粥已經變大
        { at: 0, actor: 'peg', do: 'stretchTo', amount: +(BELLY_K ** 2).toFixed(4), dur: 0 },
        { at: 0, actor: 'splat', do: 'scaleTo', amount: SPLAT_K, dur: 0 },
        { at: 0.2, actor: 'peg', do: 'tilt', amount: 5, dur: 0.3 },
        // 還想吃：低頭看空鍋，舔一舔鍋邊，吞下最後一口
        ps(0.55, 'eat'),
        { at: 0.6, actor: 'peg', do: 'tilt', amount: -10, dur: 0.3 },
        ps(0.95, 'gulp'),
        { at: 1.0, actor: 'peg', do: 'squash', amount: -0.1, dur: 0.3 },
        // 吃撐了，坐下來摸圓肚子
        ps(1.55, 'full'),
        { at: 1.55, actor: 'peg', do: 'stretchTo', amount: +(1 / BELLY_K ** 2).toFixed(4), dur: 0.05 },
        { at: 1.55, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.3 },
        { at: 1.55, actor: 'splat', do: 'moveTo', to: on(EATP, 0.4, 0.3), dur: 0.1 },
        ...allFs(1.6, ['laugh', 'laugh', 'laugh'], 0.06),
        // 嗝——！臉上的粥噴到小豬臉上
        ps(2.15, 'burp'),
        { at: 2.15, actor: 'peg', do: 'squash', amount: -0.15, dur: 0.3 },
        { at: 2.2, actor: 'splat', do: 'moveTo', to: pigFace, arc: 4, dur: 0.35, ease: 'out' },
        fs(2.55, 'pig', 'surprised'),
        { at: 2.55, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
        { at: 2.55, actor: 'splat', do: 'hop', amount: 2, dur: 0.25 },
        // 一開心——又飛到山頂上
        ps(2.85, 'happy'),
        { at: 2.85, actor: 'peg', do: 'hop', amount: 3, dur: 0.3 },
        ps(3.2, 'fly'),
        { at: 3.2, actor: 'peg', do: 'moveTo', to: { x: PX - 2, y: r1(ONTOP.y - 7) }, dur: 0.95, ease: 'inOut' },
        { at: 4.15, actor: 'peg', do: 'moveTo', to: ONTOP, dur: 0.3, ease: 'in' },
        ps(4.45, 'show'),
        { at: 4.45, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
        // 往下一看……好高！
        ps(5.2, 'lookdown'),
        { at: 5.2, actor: 'peg', do: 'tilt', amount: -8, dur: 0.4 },
        ps(5.65, 'scared'),
        { at: 5.65, actor: 'peg', do: 'squash', amount: 0.2, dur: 0.3 },
        ...shiver(5.95, 7.5, 0.7),
        // （看不到的時候）小豬擦掉臉上的粥
        { at: 4.0, actor: 'splat', do: 'vanish', dur: 0.05 },
        ...allFs(4.6, 'idle', 0.05),
        // 山腳：三個朋友一起跌倒
        ...allFs(6.45, 'flat', 0.04),
        ...FRIENDS.map(([id]): Move => ({ at: 6.45, actor: id, do: 'squash', amount: 0.2, dur: 0.25 })),
        ...[6.95, 7.35].flatMap((at, k): Move[] => FRIENDS.map(([id], i): Move => ({ at: r1(at + i * 0.07), actor: id, do: 'hop', amount: 1.2 - 0.3 * k, dur: 0.2 }))),
      ],
      fx: [
        { at: 0.95, kind: 'burst', ...on(EATP, 0.3, 0.55), emoji: '💫', n: 2, scale: 0.4, dur: 0.4 },
        { at: 1.2, kind: 'burst', x: OX, y: r1(POT.y - 6), emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 1.6, kind: 'burst', ...fHead(YX, -2), emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
        { at: 2.15, kind: 'blow', actor: 'peg', target: 'pig', n: 5, scale: 0.8, dur: 0.6 },
        { at: 2.6, kind: 'pop', ...fHead(PGX, -4), emoji: '❗', scale: 0.6, dur: 0.5 },
        { at: 2.9, kind: 'burst', ...overHead(EATP, -4, 6), emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.3, kind: 'burst', actor: 'peg', emoji: '✨', n: 5, scale: 0.6, dy: 6, dur: 0.6 },
        { at: 4.45, kind: 'burst', ...overHead(ONTOP, 0, 5), emoji: '✨', n: 7, scale: 0.6, dur: 0.7 },
        { at: 5.25, kind: 'pop', ...overHead(ONTOP, -9, 5), emoji: '❗', scale: 0.7, dur: 0.4 },
        { at: 5.7, kind: 'pop', ...overHead(ONTOP, -9, 5), emoji: '😱', scale: 0.7, dur: 0.6 },
        ...FRIENDS.map(([, x], i): Fx => ({ at: r1(6.55 + i * 0.05), kind: 'burst', x: r1(x - 2), y: r1(FY - 1), emoji: '💫', n: 3, scale: 0.5, dur: 0.7 })),
      ],
      camera: [
        START_SPOT, frame(3.2, 0.95, TOP),
        frame(6.0, 0.45, FLAT),
        { at: 6.45, dur: 0.3, do: 'shake', amount: 1.0 },
      ],
      cues: [
        { at: 0.2, sfx: 'blip' },
        { at: 0.95, sfx: 'gulp' },
        { at: 0.6, sfx: 'tap' },
        { at: 2.15, sfx: 'hic' },
        { at: 2.2, sfx: 'rumble' },
        { at: 2.55, sfx: 'plop' },
        { at: 2.85, say: '他一開心，就飛到山上了！' },
        { at: 3.2, sfx: 'whoosh' },
        { at: 4.45, sfx: 'cheer' },
        { at: 5.2, sfx: 'blip' },
        { at: 5.65, sfx: 'slide' },
        { at: 6.45, sfx: 'bonk' },
      ],
    })
  })(),
}

export default scenes
