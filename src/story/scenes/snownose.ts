import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 雪人沒有鼻子：雪人（hero:snowy）的第二本故事。冬天的早上（深一點的藍天、淺藍紫的雪地：白色的雪人要襯在有顏色的背景上）。
//
// 小兔子吃了雪人的鼻子：雪人站著笑（用他自己臉上畫的鼻子）；小兔子一跳一跳地進來，看見紅蘿蔔鼻子，眼睛變愛心；往上一撲咬住鼻尖，
//   咬住那一格換成沒鼻子的臉、同一點冒出紅蘿蔔道具，被兔子整根拔走，
//   落地抱著喀滋喀滋吃掉；雪人臉上只剩一個小洞，傻眼、大哭，兔子打個嗝跳走；他摸著那個小洞（W1）。
// 給他一個＿鼻子（全部都要；三段的開頭結尾都是 W1；東西都先在他左上方的空中亮相半秒，才飛到臉上）：
//   （亮相時先放大 BIG 倍，飛過去才縮回鼻子的大小）
//   蛋：一顆褐色的蛋啵一聲出現、飛過來黏在小洞上，他鬥雞眼看、得意；蛋搖一搖、裂開探出鳥嘴，孵出一隻小雞站在他臉上叫，
//     他嚇一跳；小雞一跳跳到他的紅桶子上拍翅膀，再跳下去，搖搖擺擺走出畫面。
//   燈：一顆燈泡飛到他臉旁邊停住（鏡頭靠過去，看得到玻璃和螺口），再橫著轉進小洞（嘎、嘎、嘎）；第一次亮，他好得意；
//     暗掉；第二次亮，他正要再得意，鼻尖滴下一滴水——燈泡燙起來，臉在滴水、冒煙，他嚇哭，燈泡噗一聲熄掉掉到地上滾走。
//   蟲：一隻毛毛蟲吊著一根絲從上面垂下來，盪過來貼在小洞上；然後開始爬：爬到眼睛上、繞到額頭、再慢慢爬回鼻子（唸到「爬」還在爬），
//     他癢到笑到發抖；憋一下、兩下——哈啾！毛毛蟲被噴飛到畫面外。
// 楊捷睿來了，給他新鼻子：雪人摸著小洞嘆氣搖頭；楊捷睿伸手拿著一根紅蘿蔔走進來，踮腳跳起來，手一路握著把它插在小洞上；雪人一下有鼻子了，跳起來，楊捷睿揮手走掉（E1）。
// 太陽來了！雪人好熱：太陽從左上角轉著飛進來，漲紅臉使勁照，雪人冒汗、搧風、腳下一攤水越來越大（W2）。
// ＿來了（有目標；東西都在他右上方的空中先亮相）：
//   傘：一把紅傘啵一聲打開、飄過來，他一把舉起來撐著，一下涼了（雪花、水窪縮小）；太陽氣得使勁照，照到自己冒汗，溜走（E2）。
//   茶：一杯冒熱氣的茶飛過來，他張嘴咕嚕咕嚕喝光，杯子掉在地上；臉漲紅、像燒開的水壺，紅桶子被蒸氣頂飛上天，
//     他縮成一半（melt）；桶子掉回來咚一聲扣在頭上，噗一團煙長回原樣，杯子滑走（回到 W2）。
//   雲：一朵白雲飄過去遮住太陽，他涼快了好開心；雲卻變成烏雲、飄到他頭上下雨，他越淋越小、融成一攤水（桶子掉在旁邊）；
//     雲變回白雲飄走；噗一團煙，水攤長回雪人（回到 W2）。
// 小兔子來了！鼻子不給你吃：撐著傘的雪人；小兔子又跳進來，眼睛變愛心盯著新鼻子，往上一撲——雪人把傘往前一擋，
//   兔子咚地撞在傘上滑下來，頭暈坐地；雪人把傘扛回肩上、摸摸鼻子；兔子醒來歪頭，又流口水往前衝——雪人把傘一轉擋在鼻子前，兔子記得了、自己急煞，生氣跳走；雪人把傘舉回去，得意地跳。
// 聲音：兔子跳 tap、咬 crack、嚼 gulp、嗝 hic、蛋 plop、裂 crack、小雞 blip、燈泡 tap／blip、燙 deflate、噗 poof、蟲 whoosh、噴嚏 achoo、
//   紅蘿蔔 boing、太陽 whoosh、傘 poof、茶 gulp、桶子 whoosh／bonk、融化 deflate、下雨 splash。
//
// 站位（接戲靠這幾個數字）：雪人 size S 44 站在 SX 80、朝左（34 以上引擎不放大）。黏在臉上的東西都是 float（以中心放大），
// 位置照那個姿勢的小洞（HOLE，H 表量出來的）算；他換姿勢時，臉上的東西在同一刻跟著換到新的小洞。
// W1（等「給他一個＿鼻子」）：雪人擺 nn（摸著小洞），畫面上沒有別人。
// E1（楊捷睿走了＝太陽來了的開頭）：雪人擺 happy（有鼻子了）。
// W2（等「＿來了」）：雪人擺 hot，太陽 sun-hot 在左上角 SUN，腳下一攤水 PUD。
// E2（傘演完＝最後一頁的開頭）：雪人擺 holdup，傘在 UMB；太陽走了；水窪縮小成 PUD_K 倍。
// 鏡頭：整本固定在 CF（雪人佔畫面高度五成多，左上角放得下太陽、左邊放得下兔子與楊捷睿）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 冬天的早上：深一點的藍天、淺藍紫的雪地 */
const BG = { top: '#3C78D0', bottom: '#9CC8F0', floor: '#9AAEDD', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)

/** 一段戲的動作、效果、鏡頭、聲音：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues) }
  }
}

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 整本固定的鏡頭（x 16～140、y 15～85） */
const CF: Frame = { z: 1.3, c: { x: 78, y: 50 } }

// —— 雪人：朝左
const S = 44
const SX = 80
const SY = gy(S)
const SN = (pose: string) => `hero:snowy/${pose}`
const sn = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'sn', emoji: SN(pose), x: SX, y: SY, size: S, ...more })
const ss = (at: number, pose: string): Move => ({ at, actor: 'sn', do: 'swap', emoji: SN(pose) })
/** 雪人圖上 (u, v) 那一點 */
const onSn = (u: number, v: number): Vec => ({ x: r1(SX + (u - 0.5) * S), y: r1(SY + (v - 0.5) * S) })
/** H 表每個姿勢臉上那個小洞（原本鼻子的地方）在圖上的位置 */
const HOLE: Record<string, [number, number]> = {
  nn: [0.415, 0.459], 'nn-cry': [0.463, 0.363], 'nn-shock': [0.437, 0.403], 'nn-cross': [0.446, 0.48], 'nn-proud': [0.438, 0.339],
  'nn-happy': [0.445, 0.396], 'nn-tickle': [0.488, 0.319], 'nn-itch': [0.479, 0.277], 'nn-sneeze': [0.376, 0.446],
}
const hole = (pose: string): Vec => onSn(...HOLE[pose])

// —— 黏在臉上的東西（float：以中心放大，畫出來的中心就是 x、y）
/** 東西圖上 (u, v) 那一點要對到 p：回傳它的 x、y */
const pin = (u: number, v: number, size: number, p: Vec, dx = 0, dy = 0): Vec => {
  const e = eff(size)
  return { x: r1(p.x - (u - 0.5) * e + dx), y: r1(p.y - (v - 0.5) * e + dy) }
}
/**
 * 雪人換一個姿勢，臉上的東西（id）在同一刻跟著換到新的小洞（where 算出位置）。
 * 換圖時雪人會彈一下，東西也一起壓一下。
 */
const face = (b: Bag, at: number, pose: string, id?: string, where?: (pose: string) => Vec) => {
  b.m(ss(at, pose))
  if (id && where) b.m({ at, actor: id, do: 'moveTo', to: where(pose), dur: 0.01 }, { at, actor: id, do: 'squash', amount: 0.12, dur: 0.2 })
}
/** 雪人跟臉上的東西一起跳 */
const hopBoth = (b: Bag, at: number, amount: number, dur: number, id?: string) => {
  b.m({ at, actor: 'sn', do: 'hop', amount, dur })
  if (id) b.m({ at, actor: id, do: 'hop', amount, dur })
}
/** 噗一團煙（蓋住換圖的那一格） */
const poof = (b: Bag, at: number, p: Vec, scale = 2.2) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
}
/** W1 等著的樣子：摸著小洞，難過地歪一下頭 */
const sadWait = (b: Bag, at: number) => {
  b.m(ss(at, 'nn'), { at: r2(at + 0.2), actor: 'sn', do: 'tilt', amount: -6, dur: 0.4 })
}

// —— 紅蘿蔔鼻子（props-54，尖端朝左；內容在圖的 v 0.56～0.96）
const CN = 8
/** idle 的紅蘿蔔：尖端在圖的 u 0.2、根在 u 0.42，中間 v 0.445 */
const NOSE_C = onSn(0.31, 0.445)
const NOSE = pin(0.5, 0.76, CN, NOSE_C)
const carrot = (more: Partial<Actor> = {}): Actor => ({ id: 'nose', emoji: 'prop:carrot-nose', ...NOSE, size: CN, float: true, hidden: true, ...more })

// —— 小兔子（props-63，朝左；從左邊進來時 flip 朝右）
const RS = 18
const RY = gy(RS)
const rabbit = (more: Partial<Actor> = {}): Actor => ({ id: 'rb', emoji: 'prop:rabbit', x: -2, y: RY, size: RS, flip: true, hidden: true, ...more })
const rs = (at: number, pose: string): Move => ({ at, actor: 'rb', do: 'swap', emoji: `prop:${pose}` })
/** 兔子一跳一跳地走（每一跳一小段 moveTo＋hop、嗒一聲） */
const bunnyHops = (b: Bag, t0: number, x0: number, x1: number, n: number, gap = 0.3, h = 4) => {
  for (let i = 0; i < n; i++) {
    const at = r2(t0 + i * gap)
    b.m({ at, actor: 'rb', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / n), y: RY }, dur: r2(gap - 0.04), ease: 'linear' },
      { at, actor: 'rb', do: 'hop', amount: h, dur: r2(gap - 0.04) })
    b.s(r2(at + gap - 0.06), 'tap')
  }
  return r2(t0 + n * gap)
}
/** 往上撲到 p 時兔子的 x、y：rabbit-hop 的嘴在圖的 u 0.22、v 0.47（朝右翻過來是 u 0.78）；離地不高，以腳底放大 */
const lungeAt = (p: Vec): Vec => {
  const e = eff(RS)
  const feet = p.y - (0.47 - 0.96) * e
  return { x: r1(p.x - 0.28 * e), y: r1(feet - 0.46 * RS - (0.42 * e - 0.42 * RS) + 0.04 * RS) }
}
/** 在空中的兔子（照 lungeAt 擺）嘴巴的位置 */
const mouthOf = (r: Vec): Vec => {
  const e = eff(RS)
  return { x: r1(r.x + 0.28 * e), y: r1(r.y + 0.46 * RS - 0.04 * RS + (0.42 * e - 0.42 * RS) + (0.47 - 0.96) * e) }
}

// —— 楊捷睿（朝右）
const YS = 26
const yang = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: `hero:yang/${pose}`, x: -16, y: gy(YS), size: YS, flip: true, hidden: true, ...more })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: `hero:yang/${pose}` })

// —— 太陽（日公公，props-32）：左上角
const SUN: Vec = { x: 36, y: 34 }
const SUN_S = 26
const sun = (pose = 'hot', more: Partial<Actor> = {}): Actor => ({ id: 'sun', emoji: `prop:sun-${pose}`, ...SUN, size: SUN_S, float: true, pivot: 'center', ...more })
const sunSwap = (at: number, pose: string, id = 'sun'): Move => ({ at, actor: id, do: 'swap', emoji: `prop:sun-${pose}` })
/** 太陽一下一下使勁照（拉長、光芒閃） */
const glare = (b: Bag, t0: number, t1: number, id = 'sun', gap = 0.45) => {
  for (let at = t0; at < t1 - 0.2; at = r2(at + gap)) b.m({ at, actor: id, do: 'squash', amount: -0.12, dur: r2(gap - 0.05) })
}

// —— 水窪（熱到滴的水）：畫在雪人後面
const PS = 30
const PUD: Actor = { id: 'pud', emoji: 'prop:puddle', x: SX, y: gy(PS), size: PS }
/** 撐了傘以後水窪縮成幾倍 */
const PUD_K = 0.6
/** W2 等著的樣子：一直冒汗、搧一搧 */
const sweaty = (b: Bag, t0: number) => {
  b.f({ at: t0, kind: 'sweat', actor: 'sn', dur: 0.6 })
  b.m({ at: r2(t0 + 0.1), actor: 'sn', do: 'tilt', amount: -6, dur: 0.3 })
}

// —— 傘（props-21，傘柄在圖的 u 0.5、v 0.8）：holdup 舉高的拳頭在雪人圖的 u 0.25、v 0.24
const US = 30
const FIST = onSn(0.25, 0.24)
const UMB: Vec = { x: FIST.x, y: r1(FIST.y - 0.3 * US) }
const umbrella = (more: Partial<Actor> = {}): Actor => ({ id: 'umb', emoji: 'prop:umbrella', ...UMB, size: US, float: true, hidden: true, ...more })

/** 選字後東西先在空中放大亮相（大概畫面五分之一高），飛向臉的時候才縮回當鼻子的大小 */
const BIG = 2.6
/** 他左上方的空中：東西先在這裡亮相 */
const HOV_L: Vec = { x: 46, y: 32 }
/** 放大亮相的蛋、燈泡放低一點，才不會頂到畫面上緣 */
const SHOW: Vec = { x: 44, y: 38 }
/** 他右上方的空中（太陽在左上角，所以這邊空著） */
const HOV_R: Vec = { x: 114, y: 32 }

/** W1：雪人摸著小洞 */
/** 還沒出太陽的頁也放一顆藏起來的日公公：背景（hills）才不會自己畫一顆太陽 */
const NOSUN = (): Actor => sun('happy', { x: -30, y: -30, hidden: true })
const W1 = (...extra: Actor[]): Actor[] => [NOSUN(), sn('nn'), ...extra]
/** W2：太陽、水窪、熱到搧風的雪人 */
const W2 = (...extra: Actor[]): Actor[] => [sun('hot'), PUD, sn('hot'), ...extra]

const scenes: Scenes = {
  // 小兔子吃了雪人的鼻子！——雪人站著笑；小兔子一跳一跳進來，看見鼻子眼睛變愛心；往上一撲咬住鼻尖拔走，
  // 落地抱著喀滋喀滋吃；雪人傻眼、大哭；兔子打嗝跳走，雪人摸著小洞（W1）
  bunny: (() => {
    const b = new Bag()
    b.m({ at: 0.2, actor: 'sn', do: 'tilt', amount: 5, dur: 0.4 })
    // 一跳一跳進來
    b.m({ at: 0.1, actor: 'rb', do: 'pop', dur: 0.01 })
    // 跳近一點（跟雪人在同一個框裡）才停下來看鼻子
    const IN = bunnyHops(b, 0.1, -2, 52, 4)
    // 看見鼻子：眼睛變愛心、流口水
    b.m(rs(IN, 'rabbit-drool'), { at: IN, actor: 'rb', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(IN + 0.05), kind: 'pop', actor: 'rb', emoji: '❤️', dur: 0.4, dx: 2 })
    b.s(IN, 'blip')
    // 往上一撲，咬住鼻尖
    const LUNGE = r2(IN + 0.55)
    const BITE = r2(LUNGE + 0.25)
    const TIP = onSn(0.21, 0.45)
    const R1 = lungeAt(TIP)
    b.m(rs(LUNGE, 'rabbit-hop'), { at: LUNGE, actor: 'rb', do: 'moveTo', to: R1, dur: 0.25, ease: 'out', arc: 4, anticipate: 2 })
    b.s(LUNGE, 'whoosh')
    // 咬住之前用他自己臉上畫的鼻子；咬住那一格才換成沒鼻子的臉，同一格在原本鼻子的地方冒出一根紅蘿蔔（只有一根）
    b.m(ss(r2(LUNGE + 0.05), 'surprised'))
    b.s(BITE, 'crack')
    // 拔下來：雪人臉上空了，傻眼；兔子咬著鼻子掉回地上
    // 咬住以後往後拉半個頭（還在空中），停一拍：嘴裡一整根紅蘿蔔、雪人臉上的空位同一個畫面看得到，才掉回地上
    const PULL = { x: r1(R1.x - 6), y: R1.y }
    const DROP = r2(BITE + 0.42)
    const LAND = r2(DROP + 0.25)
    const R2 = { x: 50, y: RY }
    b.m(face0(BITE))
    const nAt = (r: Vec): Vec => { const m = mouthOf(r); return pin(0.05, 0.76, CN, m) }
    b.m({ at: r2(BITE - 0.02), actor: 'nose', do: 'pop', dur: 0.01 }, ss(r2(BITE - 0.02), 'nn-shock'))
    b.m({ at: r2(BITE + 0.02), actor: 'rb', do: 'moveTo', to: PULL, dur: 0.15, ease: 'out' },
      { at: r2(BITE + 0.02), actor: 'nose', do: 'moveTo', to: nAt({ x: r1(PULL.x - 3), y: r1(PULL.y - 2) }), dur: 0.15, ease: 'out' })
    b.m({ at: r2(BITE + 0.2), actor: 'rb', do: 'shake', amount: 0.5, dur: 0.2 }, { at: r2(BITE + 0.2), actor: 'nose', do: 'shake', amount: 0.5, dur: 0.2 })
    b.m({ at: DROP, actor: 'rb', do: 'moveTo', to: R2, dur: 0.25, ease: 'in' },
      { at: DROP, actor: 'nose', do: 'moveTo', to: { x: r1(R2.x + 9), y: r1(R2.y - 7) }, dur: 0.25, ease: 'in' })
    b.m({ at: LAND, actor: 'nose', do: 'vanish', dur: 0.01 }, rs(LAND, 'rabbit-chomp'))
    b.f({ at: r2(BITE + 0.05), kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.4, dx: -2 })
    b.c({ at: BITE, dur: 0.25, do: 'shake', amount: 0.5 })
    // 喀滋喀滋吃
    for (let at = r2(LAND + 0.1), i = 0; at < LAND + 1.2; at = r2(at + 0.22), i++) {
      b.m({ at, actor: 'rb', do: 'squash', amount: i % 2 ? -0.08 : 0.1, dur: 0.2 })
      if (i % 2 === 0) {
        b.s(at, 'gulp')
        b.f({ at, kind: 'burst', x: r1(R2.x + 6), y: r1(RY - 6), emoji: '🟠', n: 3, scale: 0.35, dur: 0.3 })
      }
    }
    // 雪人摸臉、大哭
    b.m(ss(r2(LAND + 0.3), 'nn'), { at: r2(LAND + 0.3), actor: 'sn', do: 'tilt', amount: -8, dur: 0.3 })
    b.m(ss(r2(LAND + 0.8), 'nn-cry'))
    for (let at = r2(LAND + 0.85), i = 0; at < LAND + 1.5; at = r2(at + 0.12), i++) b.m({ at, actor: 'sn', do: 'shake', amount: 0.7, dur: 0.11 })
    // 兔子吃完打個嗝，跳走
    const BURP = r2(LAND + 1.35)
    b.m(rs(BURP, 'rabbit'), { at: BURP, actor: 'rb', do: 'squash', amount: -0.12, dur: 0.25 })
    b.f({ at: BURP, kind: 'pop', actor: 'rb', emoji: '💨', dur: 0.4, dx: 4 })
    b.s(BURP, 'hic')
    const OUT = r2(BURP + 0.4)
    b.m({ at: OUT, actor: 'rb', do: 'flip' })
    bunnyHops(b, OUT, R2.x, -18, 3, 0.26, 4)
    sadWait(b, r2(OUT + 0.25))
    b.say(r2(LUNGE - 0.1), '小兔子吃了雪人的鼻子！')
    return scene({ duration: r2(OUT + 0.95), bg: BG, actors: [NOSUN(), sn('happy'), rabbit(), carrot()], ...b.out(), camera: [start(CF), ...b.out().camera] })

    /** 鼻子被拔走的那一刻：換成沒有鼻子的傻眼 */
    function face0(at: number): Move[] { return [ss(at, 'nn-shock'), { at, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }] }
  })(),

  // 是蛋鼻子！蛋裡有小鳥！——褐色的蛋啵一聲出現在左上方空中，飛過來黏在小洞上；他鬥雞眼看、得意；
  // 蛋搖一搖、裂開探出鳥嘴，孵出小雞站在他臉上叫；他嚇一跳；小雞跳到紅桶子上拍翅膀，再跳下去走出畫面（回到 W1）
  'give:蛋': (() => {
    const b = new Bag()
    const ES = 6
    const on = (pose: string) => pin(0.5, 0.53, ES, hole(pose))
    b.m({ at: 0.1, actor: 'egg', do: 'pop', dur: 0.25 }, { at: 0.1, actor: 'egg', do: 'scaleTo', amount: BIG, dur: 0.25, ease: 'back' })
    b.f({ at: 0.12, kind: 'burst', x: SHOW.x, y: SHOW.y, emoji: '✨', n: 6, scale: 1.0, dur: 0.45 })
    b.s(0.1, 'poof')
    for (const at of [0.4, 0.65]) b.m({ at, actor: 'egg', do: 'hop', amount: 1.5, dur: 0.24 })
    b.m(ss(0.3, 'nn-shock'), { at: 0.3, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 飛過來黏在小洞上
    const ON = 1.15
    b.m({ at: 0.85, actor: 'egg', do: 'moveTo', to: on('nn-cross'), dur: 0.3, arc: 5, ease: 'in' }, { at: 0.85, actor: 'egg', do: 'scaleTo', amount: r2(1 / BIG), dur: 0.3 })
    face(b, ON, 'nn-cross', 'egg', on)
    b.s(ON, 'plop')
    // 臉部近景（唸到「蛋」的時候看得出是一顆卵形的蛋），再拉回來
    b.c(frame(1.0, 0.25, { z: 1.8, c: { x: r1(hole('nn-cross').x + 4), y: r1(hole('nn-cross').y + 1) } }), frame(1.7, 0.3, CF))
    // 得意：我有鼻子了
    face(b, 1.55, 'nn-proud', 'egg', on)
    b.f({ at: 1.6, kind: 'burst', actor: 'sn', emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    b.s(1.55, 'cheer')
    // 蛋搖一搖
    face(b, 2.05, 'nn-cross', 'egg', on)
    for (let at = 2.1, i = 0; at < 2.4; at = r2(at + 0.1), i++) b.m({ at, actor: 'egg', do: 'tilt', amount: i % 2 ? -22 : 22, dur: 0.09 })
    b.m({ at: 2.2, actor: 'egg', do: 'hop', amount: 2, dur: 0.15 })
    b.f({ at: 2.15, kind: 'pop', actor: 'sn', emoji: '❓', dur: 0.4, dx: 5 })
    b.m({ at: 2.4, actor: 'egg', do: 'swap', emoji: 'prop:egg-crack' }, { at: 2.4, actor: 'egg', do: 'scaleTo', amount: 1.3, dur: 0.15, ease: 'back' })
    for (let at = 2.5, i = 0; at < 2.75; at = r2(at + 0.08), i++) b.m({ at, actor: 'egg', do: 'shake', amount: 0.5, dur: 0.07 })
    b.s(2.4, 'crack')
    // 孵出來了！
    const HATCH = 2.8
    b.m({ at: HATCH, actor: 'egg', do: 'swap', emoji: 'prop:egg-chick' }, { at: HATCH, actor: 'egg', do: 'scaleTo', amount: r2(1.7 / 1.3), dur: 0.15, ease: 'back' })
    b.f({ at: HATCH, kind: 'burst', x: hole('nn-shock').x, y: r1(hole('nn-shock').y - 3), emoji: '✨', n: 6, scale: 0.7, dur: 0.45 })
    b.s(HATCH, 'blip')
    b.c({ at: HATCH, dur: 0.5, do: 'punch', amount: 1.12, to: hole('nn-shock') })
    face(b, r2(HATCH + 0.05), 'nn-shock', 'egg', (p) => pin(0.5, 0.62, ES * 1.7, hole(p)))
    b.f({ at: r2(HATCH + 0.1), kind: 'sweat', actor: 'sn', dur: 0.5 })
    b.m({ at: r2(HATCH + 0.3), actor: 'egg', do: 'hop', amount: 1.5, dur: 0.18 })
    b.s(r2(HATCH + 0.3), 'blip')
    // 小雞跳到紅桶子上（蛋殼留下來的掉下去）
    const UP = r2(HATCH + 0.55)
    const CS = 8
    /** nn-happy 的桶子頂在圖的 u 0.6、v 0.14 */
    const BUCKET = pin(0.5, 0.96, CS, onSn(0.6, 0.15))
    b.m({ at: UP, actor: 'egg', do: 'vanish', dur: 0.01 }, { at: UP, actor: 'chick', do: 'pop', dur: 0.01 },
      { at: UP, actor: 'chick', do: 'moveTo', to: BUCKET, dur: 0.3, arc: 8 })
    b.m({ at: UP, actor: 'shell', do: 'pop', dur: 0.01 }, { at: UP, actor: 'shell', do: 'moveTo', to: { x: r1(hole('nn-shock').x - 4), y: 80 }, dur: 0.35, ease: 'in' },
      { at: UP, actor: 'shell', do: 'spin', times: 1, dur: 0.35 }, { at: r2(UP + 0.36), actor: 'shell', do: 'vanish', dur: 0.01 })
    b.s(UP, 'boing')
    b.m(ss(r2(UP + 0.1), 'nn-happy'), { at: r2(UP + 0.1), actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    for (const at of [r2(UP + 0.4), r2(UP + 0.65)]) {
      b.m({ at, actor: 'chick', do: 'hop', amount: 2, dur: 0.2 }, { at, actor: 'chick', do: 'squash', amount: -0.1, dur: 0.2 })
      b.s(at, 'blip')
    }
    b.m(ss(r2(UP + 0.55), 'nn-tickle'))
    // 再跳下去，走出畫面
    const DOWN = r2(UP + 0.95)
    b.m({ at: DOWN, actor: 'chick', do: 'flip' }, { at: DOWN, actor: 'chick', do: 'moveTo', to: { x: 112, y: r1(77 - 0.5 * eff(CS)) }, dur: 0.35, arc: 6 })
    b.m({ at: r2(DOWN + 0.4), actor: 'chick', do: 'moveTo', to: { x: 150, y: r1(77 - 0.5 * eff(CS)) }, dur: 0.6, ease: 'linear' }, { at: r2(DOWN + 0.98), actor: 'chick', do: 'vanish', dur: 0.01 })
    sadWait(b, r2(DOWN + 0.3))
    b.say(1.0, '是蛋鼻子！蛋裡有小鳥！')
    return scene({
      duration: r2(DOWN + 1.0),
      bg: BG,
      actors: W1(
        { id: 'egg', emoji: 'prop:egg', ...SHOW, size: ES, float: true, hidden: true },
        { id: 'shell', emoji: 'prop:egg-crack', x: hole('nn-shock').x, y: r1(hole('nn-shock').y + 2), size: 5, float: true, hidden: true },
        { id: 'chick', emoji: 'prop:chick', ...hole('nn-shock'), size: CS, float: true, hidden: true },
      ),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 是燈鼻子！鼻子一閃一閃！——燈泡飛過來，橫著轉進小洞（嘎嘎嘎），啪！亮起紅光，一閃一閃，他跟著節奏跳；
  // 閃太久燈泡燙起來，臉在滴水、冒煙，他嚇哭；燈泡噗一聲熄掉，掉到地上滾走（回到 W1）
  'give:燈': (() => {
    const b = new Bag()
    const BS = 11
    /** 燈泡沒亮：紅玻璃暗暗的（透明的燈泡貼在白色的臉上看不見，一黏上去就換成紅燈泡、先調暗） */
    const DIM = 'brightness(.6) saturate(.8)'
    /** 燈泡轉 -90 度橫放：燈頭朝右插進小洞、玻璃朝左（燈頭在圖的 v 0.96） */
    const on = (pose: string) => { const h = hole(pose); return { x: r1(h.x - 0.46 * eff(BS) + 1.5), y: h.y } }
    // 一顆大燈泡在左上方空中亮相（玻璃、螺口都看得清楚）
    b.m({ at: 0.1, actor: 'bulb', do: 'pop', dur: 0.25 }, { at: 0.1, actor: 'bulb', do: 'scaleTo', amount: 2.2, dur: 0.25, ease: 'back' })
    b.f({ at: 0.12, kind: 'burst', x: SHOW.x, y: SHOW.y, emoji: '✨', n: 6, scale: 1.0, dur: 0.45 })
    b.s(0.1, 'poof')
    for (const at of [0.4, 0.65]) b.m({ at, actor: 'bulb', do: 'hop', amount: 1.5, dur: 0.24 })
    b.m(ss(0.3, 'nn-shock'), { at: 0.3, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 飛到他臉旁邊停住，鏡頭靠過去：唸到「燈」的時候是一顆直立的燈泡在臉旁邊，他鬥雞眼看著
    const NEAR: Vec = { x: r1(hole('nn-cross').x - 13), y: r1(hole('nn-cross').y - 3) }
    b.m({ at: 0.85, actor: 'bulb', do: 'moveTo', to: NEAR, dur: 0.3, ease: 'out' }, { at: 0.85, actor: 'bulb', do: 'scaleTo', amount: r2(1.5 / 2.2), dur: 0.3 })
    b.m(ss(1.05, 'nn-cross'))
    b.c(frame(1.0, 0.3, { z: 1.75, c: { x: r1(NEAR.x + 6), y: r1(NEAR.y + 2) } }))
    for (const [i, at] of [1.2, 1.4].entries()) b.m({ at, actor: 'bulb', do: 'tilt', amount: i ? -10 : 10, dur: 0.18 })
    b.s(1.2, 'blip')
    // 轉成橫的，鑽進小洞
    const ON = 1.85
    b.m({ at: 1.6, actor: 'bulb', do: 'moveTo', to: on('nn-cross'), dur: 0.25, ease: 'in' }, { at: 1.6, actor: 'bulb', do: 'rotateTo', amount: -90, dur: 0.25 },
      { at: 1.6, actor: 'bulb', do: 'scaleTo', amount: r2(1 / 1.5), dur: 0.25 })
    b.c(frame(1.6, 0.35, CF))
    face(b, ON, 'nn-cross', 'bulb', on)
    b.m({ at: ON, actor: 'bulb', do: 'swap', emoji: 'prop:bulb-red' }, { at: ON, actor: 'bulb', do: 'tint', filter: DIM })
    // 嘎、嘎、嘎轉進去
    for (const [i, at] of [1.95, 2.1, 2.25].entries()) {
      b.m({ at, actor: 'bulb', do: 'shake', amount: 0.5, dur: 0.13 }, { at, actor: 'bulb', do: 'squash', amount: 0.1, dur: 0.13 })
      b.s(at, 'tap')
      if (i === 2) b.f({ at, kind: 'pop', actor: 'sn', emoji: '❓', dur: 0.35, dx: 6 })
    }
    // 第一次亮：啪！他好得意
    const LIT = 2.5
    b.m({ at: LIT, actor: 'bulb', do: 'tint', filter: '' })
    b.f({ at: LIT, kind: 'burst', x: r1(on('nn-proud').x - 2), y: on('nn-proud').y, emoji: '✨', n: 6, scale: 0.7, dur: 0.35 })
    b.s(LIT, 'blip')
    b.c({ at: LIT, dur: 0.4, do: 'punch', amount: 1.15, to: on('nn-proud') })
    face(b, LIT, 'nn-proud', 'bulb', on)
    hopBoth(b, r2(LIT + 0.05), 3, 0.25, 'bulb')
    b.f({ at: r2(LIT + 0.15), kind: 'burst', actor: 'sn', emoji: '✨', n: 5, scale: 0.6, dur: 0.45 })
    // 暗掉，他愣一下
    const DARK = r2(LIT + 0.5)
    b.m({ at: DARK, actor: 'bulb', do: 'tint', filter: DIM })
    face(b, DARK, 'nn-cross', 'bulb', on)
    // 第二次亮：他正要再得意——鼻尖滴下一滴水
    const LIT2 = r2(DARK + 0.3)
    b.m({ at: LIT2, actor: 'bulb', do: 'tint', filter: '' })
    b.f({ at: LIT2, kind: 'burst', x: r1(on('nn-happy').x - 2), y: on('nn-happy').y, emoji: '✨', n: 4, scale: 0.55, dur: 0.3 })
    b.s(LIT2, 'blip')
    face(b, LIT2, 'nn-happy', 'bulb', on)
    hopBoth(b, LIT2, 2, 0.2, 'bulb')
    const DRIP = r2(LIT2 + 0.25)
    /** 橫放的燈泡，玻璃那一頭（鼻尖）在燈泡中心往左 0.4 個燈泡大 */
    const tipOf = (pose: string): Vec => ({ x: r1(on(pose).x - 0.4 * eff(BS)), y: r1(on(pose).y + 2) })
    b.m({ at: DRIP, actor: 'drip', do: 'moveTo', to: tipOf('nn-happy'), dur: 0.01 }, { at: DRIP, actor: 'drip', do: 'pop', dur: 0.15 },
      { at: r2(DRIP + 0.2), actor: 'drip', do: 'moveTo', to: { x: tipOf('nn-happy').x, y: 76 }, dur: 0.3, ease: 'in' },
      { at: r2(DRIP + 0.5), actor: 'drip', do: 'vanish', dur: 0.05 })
    b.s(r2(DRIP + 0.5), 'plop')
    // 燙起來了：臉在滴水、冒煙，他嚇哭
    const HOT = r2(DRIP + 0.3)
    face(b, HOT, 'nn-shock', 'bulb', on)
    b.f({ at: r2(HOT + 0.05), kind: 'sweat', actor: 'sn', dur: 0.8 })
    b.f({ at: r2(HOT + 0.15), kind: 'burst', x: r1(hole('nn-shock').x + 2), y: r1(hole('nn-shock').y + 4), emoji: '💧', n: 4, scale: 0.6, dur: 0.5 })
    b.f({ at: r2(HOT + 0.3), kind: 'burst', x: r1(on('nn-shock').x - 1), y: r1(on('nn-shock').y - 4), emoji: 'prop:smoke', n: 1, scale: 0.9, dur: 0.5 })
    b.s(HOT, 'deflate')
    for (let at = r2(HOT + 0.1), i = 0; at < HOT + 0.6; at = r2(at + 0.1), i++) b.m({ at, actor: 'bulb', do: 'shake', amount: 0.6, dur: 0.09 })
    face(b, r2(HOT + 0.5), 'nn-cry', 'bulb', on)
    for (let at = r2(HOT + 0.55), i = 0; at < HOT + 1.0; at = r2(at + 0.12), i++) b.m({ at, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.11 })
    // 噗一聲熄掉，掉到地上滾走
    const OFF = r2(HOT + 1.0)
    b.m({ at: OFF, actor: 'bulb', do: 'tint', filter: DIM })
    poof(b, OFF, { x: r1(on('nn-cry').x - 2), y: on('nn-cry').y }, 1.2)
    b.m({ at: r2(OFF + 0.1), actor: 'bulb', do: 'moveTo', to: { x: 62, y: 74 }, dur: 0.35, ease: 'in' }, { at: r2(OFF + 0.1), actor: 'bulb', do: 'rotateTo', amount: -180, dur: 0.35 })
    b.s(r2(OFF + 0.45), 'tap')
    b.m({ at: r2(OFF + 0.5), actor: 'bulb', do: 'moveTo', to: { x: 2, y: 74 }, dur: 0.7, ease: 'in' }, { at: r2(OFF + 0.5), actor: 'bulb', do: 'rotateTo', amount: -540, dur: 0.7 })
    b.s(r2(OFF + 0.5), 'slide')
    b.m({ at: r2(OFF + 1.0), actor: 'bulb', do: 'vanish', dur: 0.01 })
    sadWait(b, r2(OFF + 0.35))
    b.say(1.1, '是燈鼻子！鼻子一閃一閃！')
    return scene({
      duration: r2(OFF + 1.05),
      bg: BG,
      actors: W1({ id: 'bulb', emoji: 'prop:bulb', ...SHOW, size: BS, float: true, pivot: 'center', hidden: true },
        { id: 'drip', emoji: '💧', x: 60, y: 50, size: 4, float: true, hidden: true }),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 是蟲鼻子！蟲在他的臉上爬！——毛毛蟲吊著一根絲從上面垂下來，盪過來貼在小洞上；開始爬：眼睛上、額頭、再爬回來，
  // 他癢到笑到發抖；憋一下、兩下——哈啾！毛毛蟲被噴飛到畫面外（回到 W1）
  'give:蟲': (() => {
    const b = new Bag()
    const BUG = 10
    /** 毛毛蟲橫著當鼻子：尾巴（圖的 u 0.96）插在小洞、頭朝左；身體中間在圖的 v 0.72 */
    const on = (pose: string) => pin(0.9, 0.72, BUG, hole(pose))
    const TOP = { x: HOV_L.x, y: -4 }
    b.m({ at: 0.05, actor: 'bug', do: 'enter', from: { x: HOV_L.x, y: 2 }, dur: 0.35, ease: 'out' }, { at: 0.05, actor: 'bug', do: 'scaleTo', amount: 2.2, dur: 0.35 })
    b.f({ at: 0.05, kind: 'line', actor: 'bug', to: TOP, color: '#FFFFFF', width: 0.4, dur: 1.0 })
    b.s(0.05, 'whoosh')
    for (const at of [0.45, 0.7]) b.m({ at, actor: 'bug', do: 'tilt', amount: at < 0.6 ? 12 : -12, dur: 0.24 })
    b.m(ss(0.3, 'nn-shock'), { at: 0.3, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 盪過來貼在小洞上
    const ON = 1.15
    b.m({ at: 0.9, actor: 'bug', do: 'moveTo', to: on('nn-cross'), dur: 0.25, arc: -4, ease: 'in' }, { at: 0.9, actor: 'bug', do: 'scaleTo', amount: r2(1 / 2.2), dur: 0.25 })
    face(b, ON, 'nn-cross', 'bug', on)
    b.s(ON, 'plop')
    // 臉部近景（唸到「蟲」的時候看得出一節一節的身體），再拉回來
    b.c(frame(1.0, 0.25, { z: 1.8, c: { x: r1(hole('nn-cross').x + 2), y: r1(hole('nn-cross').y + 1) } }), frame(1.7, 0.3, CF))
    // 開始爬：爬到眼睛上、繞到額頭、再爬回來（一步一步換方向）
    const T = 'nn-tickle'
    const crawl: [number, Vec, number][] = [
      [1.55, onSn(0.36, 0.24), 70],
      [1.95, onSn(0.5, 0.15), 0],
      [2.35, onSn(0.68, 0.24), -60],
      [2.75, onSn(0.62, 0.36), -130],
      [3.15, onSn(0.5, 0.33), -200],
    ]
    face(b, 1.5, T)
    let ang = 0
    for (const [at, p, deg] of crawl) {
      b.m({ at, actor: 'bug', do: 'moveTo', to: pin(0.5, 0.72, BUG, p), dur: 0.36, ease: 'linear' }, { at, actor: 'bug', do: 'rotateTo', amount: deg - ang, dur: 0.2 })
      ang = deg
      for (const k of [0, 0.18]) b.m({ at: r2(at + k), actor: 'bug', do: 'squash', amount: -0.15, dur: 0.16 })
    }
    for (let at = 1.55, i = 0; at < 3.85; at = r2(at + 0.13), i++) b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.12 })
    b.f({ at: 1.7, kind: 'burst', actor: 'sn', emoji: '💦', n: 3, scale: 0.5, dur: 0.4 })
    b.s(1.6, 'hic')
    b.s(2.4, 'hic')
    // 最後一小段慢慢爬回鼻子的地方（唸到「爬」的時候還在爬），爬到了他才開始憋噴嚏：一下、兩下
    const BACK = 3.55
    b.m({ at: BACK, actor: 'bug', do: 'moveTo', to: on('nn-itch'), dur: 0.35, ease: 'linear' }, { at: BACK, actor: 'bug', do: 'rotateTo', amount: -ang, dur: 0.3 })
    for (const k of [0, 0.18]) b.m({ at: r2(BACK + k), actor: 'bug', do: 'squash', amount: -0.15, dur: 0.16 })
    b.s(r2(BACK + 0.1), 'hic')
    face(b, r2(BACK + 0.35), 'nn-itch', 'bug', on)
    for (const [i, at] of [r2(BACK + 0.4), r2(BACK + 0.7)].entries()) {
      b.m({ at, actor: 'sn', do: 'squash', amount: -0.14 - 0.06 * i, dur: 0.28 }, { at, actor: 'sn', do: 'tilt', amount: 8 + 4 * i, dur: 0.28 })
      b.m({ at, actor: 'bug', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.26 })
      b.s(at, 'hic')
    }
    // 哈啾！
    const ACHOO = r2(BACK + 1.05)
    face(b, ACHOO, 'nn-sneeze', 'bug', on)
    b.s(ACHOO, 'achoo')
    b.c({ at: ACHOO, dur: 0.3, do: 'shake', amount: 0.7 })
    b.m({ at: r2(ACHOO + 0.02), actor: 'bug', do: 'moveTo', to: { x: 22, y: 20 }, dur: 0.35, ease: 'out' }, { at: r2(ACHOO + 0.02), actor: 'bug', do: 'spin', times: 2, dur: 0.55 },
      { at: r2(ACHOO + 0.37), actor: 'bug', do: 'moveTo', to: { x: -14, y: 6 }, dur: 0.2, ease: 'in' })
    b.f({ at: r2(ACHOO + 0.05), kind: 'burst', x: r1(hole('nn-sneeze').x - 8), y: hole('nn-sneeze').y, emoji: '💦', n: 6, scale: 0.8, dur: 0.45 })
    b.m({ at: r2(ACHOO + 0.55), actor: 'bug', do: 'vanish', dur: 0.01 })
    sadWait(b, r2(ACHOO + 0.55))
    b.say(1.05, '是蟲鼻子！蟲在他的臉上爬！')
    return scene({
      duration: r2(ACHOO + 1.15),
      bg: BG,
      actors: W1({ id: 'bug', emoji: 'prop:caterpillar', x: HOV_L.x, y: 32, size: BUG, float: true, pivot: 'center', hidden: true }),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 楊捷睿來了，給他新鼻子！——雪人摸著空空的小洞，嘆一口氣、搖搖頭（剛才那些都不行）；楊捷睿伸手拿著一根紅蘿蔔走進來，
  // 雪人看見、跳起來；楊捷睿踮腳跳起來，手一路握著紅蘿蔔送到小洞，放手——雪人一下有鼻子了，開心地跳；楊捷睿揮手走掉（E1）
  carrot: (() => {
    const b = new Bag()
    const YE = eff(YS)
    const k = castScale(YS)
    const CE = eff(CN)
    /**
     * reach 伸出去的手在圖的 u 0.124、v 0.538（翻面朝右是 u 0.876）。他站在 x、離地 h 時，手在舞台上的位置
     * （地上的角色以腳底放大，離地的高度也跟著放大 k 倍）。
     */
    const hand = (x: number, h = 0): Vec => ({ x: r1(x + 0.376 * YE), y: r1(77 - 0.42 * YE + 0.038 * YE - k * h) })
    /** 手握在紅蘿蔔的 u 0.3（靠尖的那一段），紅蘿蔔的中心要放這裡 */
    const held = (hp: Vec): Vec => ({ x: r1(hp.x + 0.2 * CE), y: r1(hp.y - 0.26 * CE) })
    // 推進去的那一刻：手要在紅蘿蔔 u 0.3 那一點＝鼻子中間往左 0.2 個紅蘿蔔
    const GRIP = { x: r1(NOSE_C.x - 0.2 * CE), y: NOSE_C.y }
    const PX = r1(GRIP.x - 0.376 * YE)
    const PH = r1((77 - 0.42 * YE + 0.038 * YE - GRIP.y) / k)
    const YX = r1(PX - 16)
    // 摸著空空的小洞，嘆氣、搖頭
    b.m({ at: 0.1, actor: 'sn', do: 'tilt', amount: -8, dur: 0.3 })
    b.f({ at: 0.15, kind: 'pop', actor: 'sn', emoji: '💨', dur: 0.4, dx: -5 })
    b.s(0.15, 'deflate')
    for (const [i, at] of [0.4, 0.58, 0.76].entries()) b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? 7 : -7, dur: 0.16 })
    // 楊捷睿伸手拿著紅蘿蔔走進來（紅蘿蔔跟著手走）
    const WALK = 0.45
    const W_D = 0.9
    b.m({ at: WALK, actor: 'yang', do: 'pop', dur: 0.01 }, { at: WALK, actor: 'yang', do: 'moveTo', to: { x: YX, y: gy(YS) }, dur: W_D, ease: 'out' })
    b.m({ at: WALK, actor: 'nose', do: 'pop', dur: 0.01 }, { at: WALK, actor: 'nose', do: 'moveTo', to: held(hand(YX)), dur: W_D, ease: 'out' })
    // 雪人看見了
    b.m(ss(1.0, 'nn-shock'), { at: 1.0, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 1.05, kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.4, dx: -2 })
    b.m(ss(1.3, 'nn-happy'), { at: 1.3, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 })
    // 踮腳跳起來，把紅蘿蔔一路送到小洞
    const PUSH = 1.55
    const P_D = 0.3
    b.m(ss(PUSH, 'nn-cross'))
    b.m({ at: PUSH, actor: 'yang', do: 'moveTo', to: { x: PX, y: r1(gy(YS) - PH) }, dur: P_D, ease: 'out' },
      { at: PUSH, actor: 'nose', do: 'moveTo', to: NOSE, dur: P_D, ease: 'out' })
    b.s(PUSH, 'whoosh')
    // 插好了，放手
    const IN = r2(PUSH + P_D + 0.15)
    b.m({ at: IN, actor: 'nose', do: 'vanish', dur: 0.01 }, ss(IN, 'surprised'))
    b.f({ at: IN, kind: 'burst', x: NOSE_C.x, y: NOSE_C.y, emoji: '✨', n: 6, scale: 0.7, dur: 0.5 })
    b.s(IN, 'boing')
    b.m(ys(IN, 'happy'), { at: IN, actor: 'yang', do: 'moveTo', to: { x: r1(PX - 6), y: gy(YS) }, dur: 0.25, ease: 'in' })
    // 有鼻子了！一起跳
    b.m(ss(r2(IN + 0.45), 'happy'), { at: r2(IN + 0.45), actor: 'sn', do: 'hop', amount: 5, dur: 0.35 })
    b.s(r2(IN + 0.45), 'cheer')
    b.m({ at: r2(IN + 0.5), actor: 'yang', do: 'hop', amount: 4, dur: 0.3 })
    b.m(ss(r2(IN + 1.0), 'show'), { at: r2(IN + 1.0), actor: 'sn', do: 'tilt', amount: -6, dur: 0.35 })
    b.f({ at: r2(IN + 1.05), kind: 'burst', actor: 'sn', emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    // 楊捷睿揮手走掉
    b.m(ys(r2(IN + 1.1), 'wave'), { at: r2(IN + 1.1), actor: 'yang', do: 'tilt', amount: 6, dur: 0.3 })
    const GO = r2(IN + 1.6)
    b.m({ at: GO, actor: 'yang', do: 'flip' }, ys(GO, 'walk'), { at: GO, actor: 'yang', do: 'moveTo', to: { x: -18, y: gy(YS) }, dur: 0.9, ease: 'in' })
    b.m(ss(r2(GO + 0.2), 'happy'), { at: r2(GO + 0.2), actor: 'sn', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.6, '楊捷睿來了，給他新鼻子！')
    return scene({
      duration: r2(GO + 0.95),
      bg: BG,
      actors: W1(yang('reach', { x: -14 }), carrot({ ...held(hand(-14)) })),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 太陽來了！雪人好熱！——太陽從左上角轉著飛進來，漲紅臉使勁照；雪人嚇一跳，開始冒汗、搧風、滴水，腳下一攤水越來越大；
  // 尖叫一下，又熱到搧風（W2）
  sun: (() => {
    const b = new Bag()
    b.m({ at: 0.15, actor: 'sun', do: 'enter', from: { x: -20, y: -18 }, dur: 0.5, ease: 'out' }, { at: 0.15, actor: 'sun', do: 'spin', times: 1, dur: 0.5 })
    b.s(0.15, 'whoosh')
    b.m(ss(0.6, 'surprised'), { at: 0.6, actor: 'sn', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 0.65, kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.4, dx: 4 })
    // 漲紅臉使勁照
    b.m(sunSwap(0.95, 'hot'), { at: 0.95, actor: 'sun', do: 'scaleTo', amount: 1.2, dur: 0.3, ease: 'back' })
    b.s(0.95, 'rumble')
    glare(b, 1.3, 3.4)
    b.f({ at: 1.0, kind: 'burst', x: 56, y: 40, emoji: '✨', n: 4, scale: 0.7, dur: 0.5 })
    // 好熱：冒汗、搧風、滴水，水窪越來越大
    b.m(ss(1.2, 'hot'))
    b.m({ at: 1.2, actor: 'pud', do: 'pop', dur: 0.01 }, { at: 1.21, actor: 'pud', do: 'scaleTo', amount: 0.3, dur: 0 },
      { at: 1.22, actor: 'pud', do: 'scaleTo', amount: r2(1 / 0.3), dur: 2.0, ease: 'linear' })
    for (const [i, at] of [1.3, 1.8, 2.3].entries()) {
      b.f({ at, kind: 'sweat', actor: 'sn', dur: 0.45 })
      b.f({ at: r2(at + 0.2), kind: 'burst', x: r1(SX + (i - 1) * 8), y: 72, emoji: '💧', n: 3, scale: 0.5, dur: 0.4 })
      b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? 6 : -6, dur: 0.3 })
    }
    b.s(1.8, 'splash')
    // 尖叫一下
    b.m(ss(2.75, 'panic'), { at: 2.75, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = 2.85; at < 3.2; at = r2(at + 0.1)) b.m({ at, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.09 })
    b.m({ at: 3.3, actor: 'sun', do: 'scaleTo', amount: 1 / 1.2, dur: 0.3 })
    b.m(ss(3.3, 'hot'))
    sweaty(b, 3.35)
    b.say(0.75, '太陽來了！雪人好熱！')
    return scene({
      duration: 3.95,
      bg: BG,
      actors: [sun('happy', { hidden: true }), { ...PUD, hidden: true }, sn('happy')],
      moves: b.out().moves,
      fx: b.out().fx,
      cues: b.out().cues,
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 是傘！雪人不熱了！——一把紅傘啵一聲在右上方打開，飄過來，他一把舉起來撐著；一下涼了（雪花、水窪縮小、不流汗了）；
  // 太陽氣得使勁照，照到自己冒汗，溜走（E2）
  'shade:傘': (() => {
    const b = new Bag()
    b.m({ at: 0.1, actor: 'umb', do: 'pop', dur: 0.3 }, { at: 0.1, actor: 'umb', do: 'moveTo', to: HOV_R, dur: 0.01 })
    b.f({ at: 0.12, kind: 'burst', x: HOV_R.x, y: HOV_R.y, emoji: '✨', n: 6, scale: 0.8, dur: 0.45 })
    b.s(0.1, 'poof')
    for (const at of [0.4, 0.65]) b.m({ at, actor: 'umb', do: 'tilt', amount: at < 0.5 ? 10 : -10, dur: 0.24 })
    b.m(ss(0.35, 'surprised'), { at: 0.35, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 飄過來，他一把舉起來
    const GRAB = 1.25
    b.m({ at: 0.9, actor: 'umb', do: 'moveTo', to: UMB, dur: 0.35, arc: 4, ease: 'out' })
    b.m(ss(GRAB, 'holdup'), { at: GRAB, actor: 'umb', do: 'squash', amount: 0.12, dur: 0.2 })
    b.s(GRAB, 'boing')
    // 涼了：不流汗、雪花、水窪縮小
    b.f({ at: 1.45, kind: 'burst', x: SX, y: 44, emoji: '❄️', n: 6, scale: 0.7, dur: 0.7 })
    b.m({ at: 1.45, actor: 'pud', do: 'scaleTo', amount: PUD_K, dur: 0.8 })
    b.m({ at: 1.5, actor: 'sn', do: 'hop', amount: 3, dur: 0.3 }, { at: 1.5, actor: 'umb', do: 'hop', amount: 3, dur: 0.3 })
    // 太陽氣得使勁照
    b.m({ at: 1.85, actor: 'sun', do: 'scaleTo', amount: 1.25, dur: 0.3, ease: 'back' })
    for (let at = 1.95; at < 2.6; at = r2(at + 0.1)) b.m({ at, actor: 'sun', do: 'shake', amount: 0.8, dur: 0.09 })
    b.f({ at: 2.0, kind: 'burst', x: r1(UMB.x - 4), y: r1(UMB.y - 8), emoji: '✨', n: 5, scale: 0.7, dur: 0.5 })
    b.s(1.85, 'rumble')
    for (const [i, at] of [2.05, 2.4].entries()) {
      b.m({ at, actor: 'umb', do: 'tilt', amount: i % 2 ? -6 : -14, dur: 0.3 }, { at, actor: 'sn', do: 'tilt', amount: i % 2 ? -4 : 4, dur: 0.3 })
    }
    // 照到自己冒汗，溜走
    b.m(sunSwap(2.75, 'shock'), { at: 2.75, actor: 'sun', do: 'scaleTo', amount: 1 / 1.25, dur: 0.25 })
    b.f({ at: 2.8, kind: 'sweat', actor: 'sun', dur: 0.45 })
    b.s(2.75, 'blip')
    b.m({ at: 3.15, actor: 'sun', do: 'moveTo', to: { x: -24, y: -16 }, dur: 0.45, ease: 'in' }, { at: 3.15, actor: 'sun', do: 'spin', times: -1, dur: 0.45 })
    b.s(3.15, 'whoosh')
    b.m({ at: 3.45, actor: 'sn', do: 'hop', amount: 4, dur: 0.3 }, { at: 3.45, actor: 'umb', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: 3.5, kind: 'burst', actor: 'sn', emoji: '✨', n: 5, scale: 0.7, dur: 0.45 })
    b.say(0.3, '是傘！雪人不熱了！')
    return scene({ duration: 4.05, bg: BG, actors: W2(umbrella()), ...b.out(), camera: [start(CF), ...b.out().camera] })
  })(),

  // 是熱茶！他喝了，帽子飛了！——一杯冒熱氣的茶在右上方出現，飛過來；他張嘴咕嚕咕嚕喝光，杯子掉地上；
  // 臉漲紅、像燒開的水壺，紅桶子被蒸氣頂飛上天，他縮成一半；桶子掉回來咚一聲扣在頭上，噗一團煙長回原樣，杯子滑走（W2）
  'shade:茶': (() => {
    const b = new Bag()
    const TS = 12
    b.m({ at: 0.1, actor: 'tea', do: 'pop', dur: 0.25 })
    b.f({ at: 0.12, kind: 'burst', x: HOV_R.x, y: HOV_R.y, emoji: '✨', n: 5, scale: 0.7, dur: 0.45 })
    b.s(0.1, 'poof')
    for (const at of [0.4, 0.65]) b.m({ at, actor: 'tea', do: 'hop', amount: 1.5, dur: 0.24 })
    b.m(ss(0.35, 'surprised'), { at: 0.35, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 飛到嘴邊，咕嚕咕嚕喝光（surprised 的嘴在圖的 u 0.5、v 0.56）
    const SIP = 1.1
    /** surprised 張開的嘴在圖的 u 0.43、v 0.51；杯子（把手翻到左邊）在嘴的左邊，往右歪著倒進嘴裡 */
    const MOUTH = onSn(0.43, 0.51)
    const CUP = { x: r1(MOUTH.x - 0.42 * eff(TS)), y: r1(MOUTH.y + 0.08 * eff(TS)) }
    b.m({ at: 0.85, actor: 'tea', do: 'moveTo', to: CUP, dur: 0.25, ease: 'in' }, { at: SIP, actor: 'tea', do: 'rotateTo', amount: 50, dur: 0.3 })
    for (const at of [1.15, 1.45, 1.75]) {
      b.s(at, 'gulp')
      b.m({ at, actor: 'sn', do: 'squash', amount: -0.06, dur: 0.25 })
    }
    // 杯子掉到地上
    const DROP = 2.0
    b.m({ at: DROP, actor: 'tea', do: 'rotateTo', amount: -50, dur: 0.3 }, { at: r2(DROP - 0.1), actor: 'tea', do: 'moveTo', to: { x: 104, y: r1(77 - 0.5 * eff(TS)) }, dur: 0.3, ease: 'in', arc: 3 })
    b.s(r2(DROP + 0.3), 'plop')
    // 臉漲紅、像燒開的水壺，桶子被頂起來
    b.m(ss(DROP, 'steam'))
    for (let at = r2(DROP + 0.1); at < DROP + 0.6; at = r2(at + 0.1)) b.m({ at, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.09 })
    b.f({ at: r2(DROP + 0.1), kind: 'burst', x: SX, y: 38, emoji: 'prop:smoke', n: 1, scale: 0.8, dur: 0.4 })
    b.s(r2(DROP + 0.1), 'rumble')
    // 帽子飛了！
    const POP = r2(DROP + 0.65)
    const LID = onSn(0.5, 0.06)
    b.m(ss(POP, 'melt'), { at: POP, actor: 'lid', do: 'pop', dur: 0.01 }, { at: POP, actor: 'lid', do: 'moveTo', to: { x: LID.x, y: 22 }, dur: 0.35, ease: 'out' },
      { at: POP, actor: 'lid', do: 'spin', times: 1, dur: 0.35 })
    // 桶子在空中懸一拍，晃一晃
    for (const [i, at] of [r2(POP + 0.38), r2(POP + 0.52)].entries()) b.m({ at, actor: 'lid', do: 'tilt', amount: i ? -12 : 12, dur: 0.13 })
    poof(b, POP, { x: SX, y: 36 }, 1.6)
    b.s(POP, 'whoosh')
    b.f({ at: r2(POP + 0.15), kind: 'sweat', actor: 'sn', dur: 0.6 })
    for (let at = r2(POP + 0.2), i = 0; at < POP + 0.75; at = r2(at + 0.13), i++) b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.12 })
    // 桶子掉回來，咚一聲扣在頭上（melt 的頭頂在圖的 v 0.42）
    b.f({ at: r2(POP + 0.3), kind: 'pop', actor: 'sn', emoji: '❓', dur: 0.4, dx: 4 })
    b.m({ at: r2(POP + 0.3), actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    const BACK = r2(POP + 0.68)
    const MHEAD = onSn(0.5, 0.42)
    b.m({ at: BACK, actor: 'lid', do: 'moveTo', to: { x: MHEAD.x, y: r1(MHEAD.y - 2) }, dur: 0.35, ease: 'in' })
    const BONK = r2(BACK + 0.35)
    b.s(BONK, 'bonk')
    b.m({ at: BONK, actor: 'sn', do: 'squash', amount: 0.15, dur: 0.2 }, { at: BONK, actor: 'lid', do: 'squash', amount: 0.15, dur: 0.2 })
    b.c({ at: BONK, dur: 0.25, do: 'shake', amount: 0.5 })
    b.f({ at: r2(BONK + 0.05), kind: 'dizzy', actor: 'sn', dur: 0.6 })
    // 杯子滑走；噗一團煙長回原樣
    b.m({ at: r2(BONK + 0.1), actor: 'tea', do: 'moveTo', to: { x: 150, y: r1(77 - 0.5 * eff(TS)) }, dur: 0.6, ease: 'in' })
    b.s(r2(BONK + 0.1), 'slide')
    b.m({ at: r2(BONK + 0.75), actor: 'tea', do: 'vanish', dur: 0.01 })
    const GROW = r2(BONK + 0.65)
    poof(b, GROW, { x: SX, y: 56 }, 2.6)
    b.m(ss(r2(GROW + 0.05), 'hot'), { at: r2(GROW + 0.05), actor: 'lid', do: 'vanish', dur: 0.01 })
    sweaty(b, r2(GROW + 0.3))
    b.say(0.3, '是熱茶！他喝了，帽子飛了！')
    return scene({
      duration: r2(GROW + 0.9),
      bg: BG,
      actors: W2(
        { id: 'tea', emoji: 'prop:tea', ...HOV_R, size: TS, float: true, pivot: 'center', flip: true, hidden: true },
        { id: 'lid', emoji: 'prop:snowy-bucket', ...onSn(0.5, 0.06), size: 14, float: true, pivot: 'center', hidden: true },
      ),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 是雲！雲下雨了！雪人變水了！——一朵白雲在右上方出現，飄過去遮住太陽；雪人涼快了，張開手好開心（水窪縮小）；
  // 雲卻鼓起臉、變成烏雲，飄到他頭上（太陽又露出來）嘩啦啦下雨，打在他頭上；他被打歪、冷到發抖、越淋越小、融成一攤水（桶子掉在旁邊）；
  // 雲下完雨變回白雲，開開心心飄走；桶子飛回來，噗一團煙長回雪人（W2）
  'shade:雲': (() => {
    const b = new Bag()
    const CS = 30
    // 一朵白雲在右上方亮相
    b.m({ at: 0.1, actor: 'cl', do: 'pop', dur: 0.25 })
    b.f({ at: 0.12, kind: 'burst', x: HOV_R.x, y: HOV_R.y, emoji: '✨', n: 6, scale: 0.9, dur: 0.45 })
    b.s(0.1, 'poof')
    b.m({ at: 0.3, actor: 'cl', do: 'hop', amount: 1.5, dur: 0.2 })
    b.m(ss(0.3, 'surprised'), { at: 0.3, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 飄過去遮住太陽
    const COVER = { x: r1(SUN.x + 2), y: r1(SUN.y + 2) }
    // （整段照句子排：唸到「雨」（約 1.5 秒）時雨正落下，唸到「水」（約 2.9 秒）時他剛好攤成一攤水）
    b.m({ at: 0.5, actor: 'cl', do: 'moveTo', to: COVER, dur: 0.35, ease: 'inOut' })
    b.s(0.5, 'whoosh')
    // 涼快了！
    const COOL = 0.85
    b.m(ss(COOL, 'chill'), { at: COOL, actor: 'sn', do: 'hop', amount: 3, dur: 0.3 }, { at: COOL, actor: 'pud', do: 'scaleTo', amount: 0.75, dur: 0.5 })
    b.f({ at: r2(COOL + 0.05), kind: 'burst', x: SX, y: 44, emoji: '❄️', n: 5, scale: 0.6, dur: 0.6 })
    b.s(COOL, 'cheer')
    b.m({ at: r2(COOL + 0.05), actor: 'sn', do: 'tilt', amount: -6, dur: 0.2 })
    // 雲鼓起臉、變成烏雲，飄到他頭上
    const PUFF = 1.05
    b.m({ at: PUFF, actor: 'cl', do: 'swap', emoji: 'prop:cloud-puff' }, { at: PUFF, actor: 'cl', do: 'scaleTo', amount: 1.15, dur: 0.25, ease: 'back' })
    for (let at = r2(PUFF + 0.05); at < PUFF + 0.15; at = r2(at + 0.05)) b.m({ at, actor: 'cl', do: 'shake', amount: 0.6, dur: 0.07 })
    b.s(PUFF, 'rumble')
    const DARK = r2(PUFF + 0.15)
    const OVER = { x: r1(SX - 2), y: 22 }
    b.m({ at: DARK, actor: 'cl', do: 'swap', emoji: 'prop:cloud-dark' }, { at: DARK, actor: 'cl', do: 'moveTo', to: OVER, dur: 0.25, ease: 'out' })
    // 太陽又露出來，他抬頭一看
    b.m(ss(r2(DARK + 0.05), 'surprised'), { at: r2(DARK + 0.05), actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(DARK + 0.1), kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.35, dx: 4 })
    // 嘩啦啦下雨，打在他頭上
    const RAIN = r2(DARK + 0.25)
    // 雨從雲底一路落到他身上（rain 從 y 往下 4～34）
    for (let at = RAIN, i = 0; at < RAIN + 1.6; at = r2(at + 0.2), i++) b.f({ at, kind: 'rain', x: r1(OVER.x - 6 + (i % 3) * 6), y: 28, emoji: '💧', n: 7, dur: 0.6 })
    b.s(RAIN, 'splash')
    b.m(ss(r2(RAIN + 0.1), 'cold'), { at: r2(RAIN + 0.1), actor: 'sn', do: 'tilt', amount: -10, dur: 0.3 })
    for (const at of [r2(RAIN + 0.12), r2(RAIN + 0.45)]) b.f({ at, kind: 'burst', x: r1(SX + 3), y: 38, emoji: '💦', n: 4, scale: 0.6, dur: 0.35 })
    for (let at = r2(RAIN + 0.4); at < RAIN + 0.75; at = r2(at + 0.1)) b.m({ at, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.09 })
    // 越淋越小：融掉一半，桶子掉下來
    const MELT = r2(RAIN + 0.75)
    const LID = onSn(0.5, 0.08)
    b.m(ss(MELT, 'melt'), { at: MELT, actor: 'lid', do: 'pop', dur: 0.01 },
      { at: MELT, actor: 'lid', do: 'moveTo', to: { x: 106, y: gy(14) + 3 }, dur: 0.4, arc: 6, ease: 'in' }, { at: MELT, actor: 'lid', do: 'rotateTo', amount: 160, dur: 0.4 })
    b.s(MELT, 'deflate')
    b.s(r2(MELT + 0.4), 'bonk')
    b.m({ at: MELT, actor: 'pud', do: 'scaleTo', amount: r2(1.3 / 0.75), dur: 0.8 })
    // 融成一攤水
    const FLAT = r2(MELT + 0.6)
    b.m(ss(FLAT, 'puddle'), { at: FLAT, actor: 'sn', do: 'squash', amount: 0.15, dur: 0.25 })
    b.f({ at: FLAT, kind: 'burst', x: SX, y: 72, emoji: '💦', n: 6, scale: 0.8, dur: 0.5 })
    b.s(FLAT, 'splash')
    // 雲下完雨，變回白雲，開開心心飄走
    const DONE = r2(RAIN + 1.65)
    b.m({ at: DONE, actor: 'cl', do: 'swap', emoji: 'prop:cloud-happy' }, { at: DONE, actor: 'cl', do: 'scaleTo', amount: r2(1 / 1.15), dur: 0.25 })
    b.m({ at: r2(DONE + 0.25), actor: 'cl', do: 'moveTo', to: { x: 182, y: 14 }, dur: 0.55, ease: 'in' })
    b.s(r2(DONE + 0.25), 'whoosh')
    b.m({ at: r2(DONE + 0.81), actor: 'cl', do: 'vanish', dur: 0.01 })
    // 噗一團煙，長回雪人
    const GROW = r2(DONE + 0.6)
    b.m({ at: r2(GROW - 0.25), actor: 'lid', do: 'moveTo', to: onSn(0.5, 0.3), dur: 0.25, arc: 5, ease: 'in' }, { at: r2(GROW - 0.25), actor: 'lid', do: 'rotateTo', amount: -160, dur: 0.25 })
    poof(b, GROW, { x: SX, y: 56 }, 2.8)
    b.m(ss(r2(GROW + 0.05), 'hot'), { at: r2(GROW + 0.05), actor: 'lid', do: 'vanish', dur: 0.01 }, { at: GROW, actor: 'pud', do: 'scaleTo', amount: r2(1 / 1.3), dur: 0.3 })
    sweaty(b, r2(GROW + 0.3))
    b.say(0.3, '是雲！雲下雨了！雪人變水了！')
    return scene({
      duration: r2(GROW + 0.9),
      bg: BG,
      actors: W2(
        { id: 'cl', emoji: 'prop:cloud-happy', ...HOV_R, size: CS, float: true, pivot: 'center', hidden: true },
        { id: 'lid', emoji: 'prop:snowy-bucket', ...onSn(0.5, 0.08), size: 14, float: true, pivot: 'center', hidden: true },
      ),
      ...b.out(),
      camera: [start(CF), ...b.out().camera],
    })
  })(),

  // 小兔子來了！鼻子不給你吃！——撐著傘的雪人；小兔子又跳進來，眼睛變愛心盯著新鼻子，往上一撲——
  // 雪人把傘往前一擋，兔子咚地撞在傘上滑下來，頭暈坐地；雪人把傘扛回肩上、摸摸自己的鼻子（還在）；兔子醒來歪頭，
  // 又流口水往前撲一步——雪人把傘一轉擋在鼻子前；兔子生氣跳走，雪人把傘舉回去得意地跳
  end: (() => {
    const b = new Bag()
    b.m({ at: 0.1, actor: 'rb', do: 'pop', dur: 0.01 })
    const IN = bunnyHops(b, 0.1, -2, 42, 3)
    b.m(rs(IN, 'rabbit-drool'), { at: IN, actor: 'rb', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(IN + 0.05), kind: 'pop', actor: 'rb', emoji: '❤️', dur: 0.4, dx: 2 })
    b.s(IN, 'blip')
    b.m({ at: r2(IN + 0.15), actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(IN + 0.15), actor: 'umb', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(IN + 0.2), kind: 'pop', actor: 'sn', emoji: '❗', dur: 0.4, dx: 4 })
    // 往上一撲——雪人把傘往前一擋
    const LUNGE = r2(IN + 0.55)
    const SHIELD = r2(LUNGE + 0.05)
    const SH: Vec = onSn(0.05, 0.42)
    b.m(ss(SHIELD, 'reach'), { at: SHIELD, actor: 'umb', do: 'moveTo', to: SH, dur: 0.15, ease: 'out' }, { at: SHIELD, actor: 'umb', do: 'rotateTo', amount: -90, dur: 0.15 })
    b.s(SHIELD, 'whoosh')
    const HIT = r2(LUNGE + 0.25)
    const R1 = lungeAt({ x: r1(SH.x - 6), y: r1(SH.y + 1) })
    b.m(rs(LUNGE, 'rabbit-hop'), { at: LUNGE, actor: 'rb', do: 'moveTo', to: R1, dur: 0.25, ease: 'in', arc: 4, anticipate: 2 })
    b.f({ at: HIT, kind: 'burst', x: r1(SH.x - 4), y: SH.y, emoji: '💥', n: 1, scale: 1.0, dur: 0.35 })
    b.s(HIT, 'bonk')
    b.m({ at: HIT, actor: 'umb', do: 'squash', amount: 0.2, dur: 0.2 }, { at: HIT, actor: 'rb', do: 'squash', amount: 0.25, dur: 0.2 })
    b.c({ at: HIT, dur: 0.25, do: 'shake', amount: 0.6 })
    // 滑下來，頭暈坐地
    const FALL = r2(HIT + 0.2)
    b.m({ at: FALL, actor: 'rb', do: 'moveTo', to: { x: 34, y: RY }, dur: 0.35, ease: 'in' }, { at: FALL, actor: 'rb', do: 'tilt', amount: -20, dur: 0.35 })
    const SIT = r2(FALL + 0.35)
    b.m(rs(SIT, 'rabbit-dizzy'))
    b.s(SIT, 'tap')
    // 右手把傘扛回肩上，左手摸摸自己的鼻子：還在！
    const UP = r2(SIT + 0.25)
    /** listen 垂在旁邊的右手套在圖的 u 0.736、v 0.742；傘柄（圖的 u 0.45、v 0.85）握在那裡，傘往右歪 30 度靠在肩上 */
    const MIT = onSn(0.736, 0.742)
    const SHOULDER = (() => {
      const e = eff(US), th = (30 * Math.PI) / 180
      const dx = -0.05 * e, dy = 0.35 * e
      return { x: r1(MIT.x - (dx * Math.cos(th) - dy * Math.sin(th))), y: r1(MIT.y - (dx * Math.sin(th) + dy * Math.cos(th))) }
    })()
    b.m(ss(UP, 'listen'), { at: UP, actor: 'umb', do: 'moveTo', to: SHOULDER, dur: 0.25, ease: 'out' }, { at: UP, actor: 'umb', do: 'rotateTo', amount: 120, dur: 0.25 })
    b.f({ at: r2(UP + 0.25), kind: 'burst', x: r1(NOSE_C.x - 2), y: NOSE_C.y, emoji: '✨', n: 5, scale: 0.6, dur: 0.45 })
    b.s(r2(UP + 0.25), 'blip')
    b.m({ at: r2(UP + 0.3), actor: 'sn', do: 'tilt', amount: -6, dur: 0.35 })
    // 兔子醒來，歪頭想一想
    const WAKE = r2(SIT + 0.8)
    for (let at = r2(SIT + 0.2), i = 0; at < WAKE - 0.2; at = r2(at + 0.3), i++) b.m({ at, actor: 'rb', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.28 })
    b.m(rs(WAKE, 'rabbit'), { at: WAKE, actor: 'rb', do: 'hop', amount: 2, dur: 0.2 })
    b.s(WAKE, 'boing')
    b.m({ at: r2(WAKE + 0.2), actor: 'rb', do: 'rotateTo', amount: 14, dur: 0.2 })
    b.f({ at: r2(WAKE + 0.2), kind: 'pop', actor: 'rb', emoji: '❓', dur: 0.4, dx: 2 })
    // 又流口水，往前衝——雪人把傘一轉擋在鼻子前；兔子這次記得了，一看見傘就自己急煞，整個身子往前甩
    const DROOL = r2(WAKE + 0.55)
    b.m(rs(DROOL, 'rabbit-drool'), { at: DROOL, actor: 'rb', do: 'rotateTo', amount: -14, dur: 0.15 }, { at: DROOL, actor: 'rb', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(DROOL + 0.05), kind: 'pop', actor: 'rb', emoji: '❤️', dur: 0.4, dx: 2 })
    b.s(DROOL, 'blip')
    const DASH = r2(DROOL + 0.3)
    b.m({ at: DASH, actor: 'rb', do: 'moveTo', to: { x: 41, y: RY }, dur: 0.25, ease: 'out' })
    const BLOCK = r2(DASH + 0.05)
    b.m(ss(BLOCK, 'reach'), { at: BLOCK, actor: 'umb', do: 'moveTo', to: SH, dur: 0.2, ease: 'out' }, { at: BLOCK, actor: 'umb', do: 'rotateTo', amount: -120, dur: 0.2 })
    b.s(BLOCK, 'whoosh')
    b.m({ at: r2(BLOCK + 0.2), actor: 'umb', do: 'squash', amount: 0.12, dur: 0.2 })
    // 急煞：身子往前甩、再彈回來，腳底一團煙
    const BRAKE = r2(DASH + 0.25)
    b.m(rs(BRAKE, 'rabbit-hop'), { at: BRAKE, actor: 'rb', do: 'rotateTo', amount: 22, dur: 0.12 }, { at: r2(BRAKE + 0.14), actor: 'rb', do: 'rotateTo', amount: -22, dur: 0.18, ease: 'back' })
    b.f({ at: BRAKE, kind: 'puff', actor: 'rb', dur: 0.4 })
    b.s(BRAKE, 'slide')
    // 兔子嘟嘴生氣，轉身跳走
    const POUT = r2(BRAKE + 0.4)
    b.m(rs(POUT, 'rabbit'), { at: POUT, actor: 'rb', do: 'squash', amount: 0.15, dur: 0.25 })
    b.f({ at: POUT, kind: 'pop', actor: 'rb', emoji: '💢', dur: 0.45, dx: 2 })
    b.s(POUT, 'hic')
    const AWAY = r2(POUT + 0.4)
    b.m({ at: AWAY, actor: 'rb', do: 'flip' })
    bunnyHops(b, AWAY, 41, -18, 3, 0.26, 4)
    b.m({ at: r2(AWAY + 0.82), actor: 'rb', do: 'vanish', dur: 0.01 })
    // 傘舉回去，得意地跳
    const WIN = r2(AWAY + 0.45)
    b.m(ss(WIN, 'holdup'), { at: WIN, actor: 'umb', do: 'moveTo', to: UMB, dur: 0.25, ease: 'out' }, { at: WIN, actor: 'umb', do: 'rotateTo', amount: 90, dur: 0.25 })
    b.m({ at: r2(WIN + 0.3), actor: 'sn', do: 'hop', amount: 4, dur: 0.3 }, { at: r2(WIN + 0.3), actor: 'umb', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(WIN + 0.35), kind: 'burst', actor: 'sn', emoji: '✨', n: 5, scale: 0.7, dur: 0.45 })
    b.s(r2(WIN + 0.3), 'cheer')
    b.say(0.45, '小兔子來了！鼻子不給你吃！')
    return scene({
      duration: r2(WIN + 1.0),
      bg: BG,
      actors: [sun('hot', { x: -24, y: -16, hidden: true }), { ...PUD }, sn('holdup'), rabbit(), umbrella({ hidden: false, pivot: 'center' })],
      moves: [{ at: 0, actor: 'pud', do: 'scaleTo', amount: PUD_K, dur: 0 }, ...b.out().moves],
      fx: b.out().fx,
      cues: b.out().cues,
      camera: [start(CF), ...b.out().camera],
    })
  })(),
}

export default scenes
