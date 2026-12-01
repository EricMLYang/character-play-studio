import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 大力士怕什麼：大力士（hero:strongman）的第二本。這本在馬戲團的舞台上（第一本「門打不開」在家門口），
// 對比是「超大的東西他輕輕鬆鬆／超小的東西把他嚇飛」：大獅子對他吼，他打個哈欠就舉起來；一隻小毛毛蟲就讓他尖叫。
// 三個小東西（毛毛蟲、蝴蝶、小狗）雖然小，每一段都先給它一個特寫（鏡頭推近到它，佔畫面三四成），再拉回來看他的反應。
// 觀眾是三位自家主角（小恐龍、兔子女孩、楊捷睿），站在左邊朝右看，全程有反應。
// 好有力：觀眾拍手，他秀二頭肌；大獅子從右邊走進來對他大吼，觀眾嚇得抱頭——他打個哈欠，把獅子雙手舉過頭，再換單手、眨眼，
//   把獅子放下來，獅子夾著尾巴走掉；他秀雙手二頭肌亮相（W1）。
// 蟲：一隻小毛毛蟲（特寫）一拱一拱爬上他的鞋尖——他尖叫一聲跳到楊捷睿的手上，楊捷睿舉著他發抖；毛毛蟲只是打了個大哈欠；
//   楊捷睿撐不住，他滾下來坐在地上，爬起來拍拍灰，又秀二頭肌（回到 W1）。
// 蝶：一隻蝴蝶（特寫）飄啊飄，停在他的鼻尖上；他僵住不敢呼吸、臉越憋越紅、汗一滴一滴，觀眾也跟著憋氣鼓臉；「噗哈——」一口氣把蝴蝶吹走，
//   自己直挺挺往後倒下去，咚！彈起來，又秀二頭肌（回到 W1）。
// 犬：楊捷睿腳邊鑽出一隻比他的鞋子還小的小狗（特寫），「汪！」一小聲——他一跳跳到天上，雙手抓著三角旗的繩子吊著發抖；
//   小狗在下面搖尾巴、跳起來想跟他玩；手一滑，他啪一聲趴在地上，小狗跑過來舔他的臉，他昏倒；小狗開心地跑掉（回到 W1）。
// 只怕小的：三個小東西一起來打招呼——他尖叫一聲，衝到右邊的馬戲團圓台後面躲起來，只露出半張臉偷看；三個小東西排排站看著他，他臉紅了（W2）。
// 笑（對的）：毛毛蟲跳到他頭上——好癢！他從圓台後面站出來咯咯笑、扭來扭去，笑到倒在地上打滾；坐起來一看：這麼小、這麼可愛。
//   他伸出一根手指，毛毛蟲爬上指尖、站起來跟他揮手，小狗坐在他腳邊（往下走）。
// 怕：他嚇得跳起來，倒栽蔥鑽進圓台上那頂魔術帽，只剩兩隻腳在帽子外面發抖；小狗跳上圓台聞帽子、舔他的靴子，帽子一跳一跳；
//   他啵一聲飛出來，又躲回圓台後面偷看（回到 W2）。
// 呆：他站起來嚇呆了，整個人變成灰灰的石像（圓台就像石像的底座）；毛毛蟲爬上頭、蝴蝶停在鬍子上、小狗跳上圓台聞一聞，
//   楊捷睿拿相機來幫石像拍照，閃！毛毛蟲爬到鼻子上——「哈啾！」他活過來，大家都被噴飛；他又躲回圓台後面（回到 W2）。
// 不怕小的：他把小狗、毛毛蟲、蝴蝶一個疊一個放在一根手指上，輕輕舉高，大家拍手；再輕輕放回地上，秀雙手二頭肌。
// 回馬槍：開場那隻大獅子又從右邊走進來，對著小東西大吼——毛毛蟲對牠揮揮手；獅子嚇得縮成一團，跳到大力士的光頭上發抖，大力士哈哈大笑。
// 聲音：他尖叫 slide（往上的滑音笛）、怕到尖叫 laser、汪 hic（短短的一聲）、毛毛蟲打哈欠 deflate、噗哈 deflate＋poof、咯咯笑 bubble、
//   石化 crack、相機 tap、哈啾 achoo、獅子吼 rumble、觀眾拍手 cheer。
//
// 站位（接戲靠這幾個數字）：大力士 size 40（S，跟主角館的名字動畫、門打不開一樣），W1 站在 SX（朝左看觀眾）；W2 是 peek，在 PEEKX（圓台後面）。
// 觀眾由左到右：小恐龍 RXX、兔子女孩 BXX、楊捷睿 YXX，都朝右（flip）。圓台 prop:circus-drum 在 DRX，上面放一頂倒放的魔術帽（prop:magic-hat）。
// 三角旗兩串掛在上面（他頭上那串可以抓）。三個小東西都是 float 的道具圖，位置用 seat 算；W2 時毛毛蟲在 BUGW、小狗坐在 PUPW、蝴蝶飄在 BFW。
// 鏡頭每一段都自己寫：W1 是 NEAR（他佔畫面高度快一半），W2 是 HIDEF（往右一點，框住圓台）；小東西出場時推近到它（CLOSE）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 傍晚的露天馬戲團：紫色的天、後面一排看台（track 的看台像坐滿人的觀眾席）、地上是木屑的淺橘色 */
const BG = { top: '#5A3A8C', bottom: '#F2B98C', floor: '#E8BC7C', scenery: 'track' as const }
/** 背景的太陽不畫（放一個藏起來的 prop:sun-happy） */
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

// —— 大力士
const S = 40
const G = gy(S)
const SX = 92
const HOME: Vec = { x: SX, y: G }
const H = (pose: string) => `hero:strongman/${pose}`
const ss = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'sm', do: 'swap', emoji: H(pose), ...more })
const sm = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'sm', emoji: H(pose), ...HOME, size: S, ...more })
/** 大力士圖上 (u, v) 那一點在舞台上的位置（他站在 p；flip＝朝右時左右反過來） */
const on = (p: Vec, u: number, v: number, flip = false): Vec => ({ x: r1(p.x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(p.y + (v - 0.5) * S) })
/** 頭頂上方（效果用固定座標） */
const overHead = (p: Vec = HOME, dx = 0, dy = 0): Vec => ({ x: r1(p.x - 2 + dx), y: r1(p.y - 0.42 * S + dy) })
/** 發抖：一下一下抖 */
const shiver = (id: string, t0: number, t1: number, amount = 0.5, gap = 0.4): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.12; at = r1(at + gap)) out.push({ at: r1(at), actor: id, do: 'shake', amount, dur: r1(Math.min(gap - 0.05, t1 - at)) })
  return out
}
/** 臉越來越紅（tint 一步一步加深；空字串＝回原色） */
const RED = ['saturate(1.3) hue-rotate(-6deg)', 'saturate(1.65) hue-rotate(-11deg)', 'saturate(2.1) hue-rotate(-16deg) brightness(0.96)', 'saturate(2.6) hue-rotate(-20deg) brightness(0.92)']
const BLUSH = 'saturate(1.5) hue-rotate(-9deg)'
/** 石像：灰灰的 */
const STONE = ['grayscale(0.6) brightness(1.02)', 'grayscale(1) brightness(1.1) contrast(0.92)']
const tint = (at: number, filter: string, actor = 'sm'): Move => ({ at, actor, do: 'tint', filter })

// —— 觀眾（左邊，朝右看舞台）
const RXX = 34
const BXX = 46
const YXX = 58
const FANS = [['rex', RXX, 15], ['bunny', BXX, 14], ['yang', YXX, 14]] as const
const fan = (id: string, pose = 'idle', more: Partial<Actor> = {}): Actor => {
  const [, x, size] = FANS.find((f) => f[0] === id)!
  return { id, emoji: `hero:${id}/${pose}`, x, y: gy(size), size, flip: true, ...more }
}
const fans = (poses: Partial<Record<string, string>> = {}): Actor[] => FANS.map(([id]) => fan(id, poses[id] ?? 'idle'))
const fs = (at: number, id: string, pose: string): Move => ({ at, actor: id, do: 'swap', emoji: `hero:${id}/${pose}` })
/** 三個觀眾一起換姿勢（稍微錯開） */
const allFs = (at: number, pose: string | string[], gap = 0.06): Move[] => FANS.map(([id], i) => fs(r1(at + i * gap), id, Array.isArray(pose) ? pose[i] : pose))
const allHop = (at: number, amount = 3, dur = 0.3, gap = 0.06): Move[] => FANS.map(([id], i): Move => ({ at: r1(at + i * gap), actor: id, do: 'hop', amount, dur }))
/** 觀眾的頭上（效果用固定座標） */
const fHead = (x: number, dy = 0): Vec => ({ x, y: r1(58 + dy) })
/** 楊捷睿雙手舉高（lift）時手的高度 */
const YHANDS: Vec = { x: YXX, y: 61.5 }

// —— 圓台、魔術帽、三角旗
const DRX = 130
const DRS = 24
const DRE = DRS * castScale(DRS)
/** 圓台的頂（circus-drum 的內容從 v 0.322 開始） */
const DRUM_TOP = r1(77 - 0.42 * DRE + (0.322 - 0.5) * DRE)
const drum = (): Actor => ({ id: 'drum', emoji: 'prop:circus-drum', x: DRX, y: gy(DRS), size: DRS })
const HD = 12
const HAT = seat({ x: DRX + 2, y: DRUM_TOP + 1.2 }, HD)
const hat = (more: Partial<Actor> = {}): Actor => ({ id: 'hat', emoji: 'prop:magic-hat', ...HAT, size: sizeFor(HD), float: true, ...more })
/** 他頭上那串三角旗：繩子中間在 v 0.785；繩子在 ROPE_Y */
const BUNT = 64
const ROPE_Y = 25
const bunting = (): Actor => ({ id: 'bunt', emoji: 'prop:bunting', x: SX + 2, y: r1(ROPE_Y - (0.785 - 0.5) * BUNT), size: BUNT, float: true })
const bunting2 = (): Actor => ({ id: 'bunt2', emoji: 'prop:bunting', x: 34, y: r1(ROPE_Y - 3 - (0.785 - 0.5) * 56), size: 56, float: true })

// —— 三個小東西（float，顯示大小 BUGD、PUPD、BFD）
const BUGD = 9
const BUGS = sizeFor(BUGD)
const BUGW = seat({ x: 98, y: FLOOR_Y }, BUGD)
const bug = (more: Partial<Actor> = {}): Actor => ({ id: 'bug', emoji: 'prop:caterpillar', ...BUGW, size: BUGS, float: true, flip: true, ...more })
const bs = (at: number, emoji: string): Move => ({ at, actor: 'bug', do: 'swap', emoji: `prop:${emoji}` })
/** 毛毛蟲一拱一拱地爬（每一步拉長再縮回來） */
const crawl = (t0: number, from: number, to: number, steps: number, gap = 0.3, y = FLOOR_Y, id = 'bug'): Move[] => Array.from({ length: steps }, (_, i): Move[] => {
  const at = r1(t0 + i * gap)
  return [
    { at, actor: id, do: 'moveTo', to: seat({ x: r1(from + ((to - from) * (i + 1)) / steps), y }, BUGD), dur: r1(gap - 0.03) },
    { at, actor: id, do: 'squash', amount: -0.25, dur: r1(gap - 0.03) },
  ]
}).flat()
const PUPD = 12
const PUPS = sizeFor(PUPD)
const PUPW = seat({ x: 88, y: FLOOR_Y }, PUPD)
const pup = (emoji = 'puppy-sit', more: Partial<Actor> = {}): Actor => ({ id: 'pup', emoji: `prop:${emoji}`, ...PUPW, size: PUPS, float: true, flip: true, ...more })
const ps = (at: number, emoji: string): Move => ({ at, actor: 'pup', do: 'swap', emoji: `prop:${emoji}` })
/** 小狗小跑步：一步一小跳 */
const trot = (t0: number, from: Vec, to: Vec, steps: number, gap = 0.18): Move[] => Array.from({ length: steps }, (_, i): Move[] => {
  const at = r1(t0 + i * gap)
  const k = (i + 1) / steps
  return [
    { at, actor: 'pup', do: 'moveTo', to: { x: r1(from.x + (to.x - from.x) * k), y: r1(from.y + (to.y - from.y) * k) }, dur: r1(gap - 0.02) },
    { at, actor: 'pup', do: 'hop', amount: 1.5, dur: r1(gap - 0.02) },
  ]
}).flat()
/** 搖尾巴：左右歪一歪 */
const wag = (t0: number, t1: number, id = 'pup', amount = 8): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.1; at = r1(at + 0.3), i++) out.push({ at: r1(at), actor: id, do: 'tilt', amount: i % 2 ? -amount : amount, dur: 0.28 })
  return out
}
const BFD = 10
const BFS = sizeFor(BFD)
const BFW: Vec = { x: 102, y: 47 }
const bfly = (more: Partial<Actor> = {}): Actor => ({ id: 'bf', emoji: 'prop:butterfly', ...BFW, size: BFS, float: true, ...more })
/** 蝴蝶拍翅膀：翅膀一收一張（變窄再回來） */
const flap = (t0: number, t1: number, gap = 0.16): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.1; at = r1(at + gap)) {
    out.push({ at: r1(at), actor: 'bf', do: 'stretchTo', amount: 0.55, dur: r1(gap / 2 - 0.01) })
    out.push({ at: r1(at + gap / 2), actor: 'bf', do: 'stretchTo', amount: +(1 / 0.55).toFixed(4), dur: r1(gap / 2 - 0.01) })
  }
  return out
}
/** 蝴蝶飄來飄去（一上一下） */
const flutter = (t0: number, t1: number, amount = 1.5): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.2; at = r1(at + 0.5)) out.push({ at: r1(at), actor: 'bf', do: 'hop', amount, dur: 0.48 })
  return out
}

// —— 大獅子
const LS = 34
const LG = gy(LS)
const LX = 128
const lion = (more: Partial<Actor> = {}): Actor => ({ id: 'lion', emoji: 'prop:lion', x: 180, y: LG, size: LS, hidden: true, ...more })
const ls = (at: number, emoji: string): Move => ({ at, actor: 'lion', do: 'swap', emoji: `prop:${emoji}` })
/** 獅子站在 (x, 底部 y) 上：actor 的 y */
const lionOn = (x: number, y: number): Vec => ({ x: r1(x), y: r1(y + 0.6 - 0.461 * LS) })

// —— W2：躲在圓台後面偷看
const PEEKX = 118
const PEEK: Vec = { x: PEEKX, y: G }

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** W1：觀眾＋他（他佔畫面高度快一半） */
const NEAR: Frame = { z: 1.35, c: { x: 84, y: 53 } }
/** W2：往右一點，框住圓台和他 */
const HIDEF: Frame = { z: 1.6, c: { x: 102, y: 55 } }
/** 特寫：推近到地上的一個小東西 */
const close = (x: number, y = 70, z = 3): Frame => ({ z, c: { x, y } })
const START = frame(-0.3, 0, NEAR)
const START_HIDE = frame(-0.3, 0, HIDEF)

/** 布景：藏起來的太陽、兩串三角旗 */
const BACK = (): Actor[] => [NOSUN, bunting2(), bunting()]
/** W1 的整個舞台（後 → 前）：布景、觀眾、他、圓台、帽子、再加別的 */
const W1 = (hero: Actor = sm('flex'), extra: Actor[] = []): Actor[] => [...BACK(), ...fans(), hero, drum(), hat(), ...extra]
/** 一大聲：畫面震＋💥 */
const thud = (at: number, p: Vec, amount = 1): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at, kind: 'burst', ...p, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 }, { at, kind: 'puff', x: p.x, y: 77, dur: 0.45 }],
  camera: [{ at, dur: 0.3, do: 'shake', amount }],
})

const scenes: Scenes = {
  // 大力士好有力！他什麼都不怕！——觀眾拍手，他秀二頭肌；大獅子從右邊走進來對他大吼，觀眾嚇得抱頭；
  // 他打個哈欠，蹲下去把獅子雙手舉過頭，再換單手、眨眼；把獅子放下來，獅子夾著尾巴走掉；他秀雙手二頭肌亮相（W1）
  show: (() => {
    const LIFTX = 106
    const LIFT: Vec = { x: LIFTX, y: G }
    /** easy 的雙手在 u 0.5、v 0.2；press 的手掌在 u 0.28、v 0.2（他朝右，要反過來） */
    const PALM2 = on(LIFT, 0.5, 0.26, true)
    const PALM1 = on(LIFT, 0.28, 0.29, true)
    const DOWN = 128
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [...BACK(), ...fans({ rex: 'happy', bunny: 'happy', yang: 'happy' }), sm('flex'), drum(), hat(), lion()],
      moves: [
        // 觀眾拍手，他秀二頭肌
        ...allHop(0.1, 3, 0.3),
        ...allHop(0.5, 3, 0.3),
        { at: 0.15, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 0.5, actor: 'sm', do: 'tilt', amount: -6, dur: 0.35 },
        // 獅子走進來
        { at: 0.7, actor: 'lion', do: 'enter', from: { x: 180, y: LG }, dur: 0.01 },
        { at: 0.72, actor: 'lion', do: 'moveTo', to: { x: LX, y: LG }, dur: 0.8, ease: 'out' },
        ss(1.0, 'surprised'),
        { at: 1.0, actor: 'sm', do: 'flip' },
        { at: 1.0, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
        ...allFs(1.0, 'surprised', 0.05),
        // 吼——！
        ls(1.6, 'lion-roar'),
        { at: 1.6, actor: 'lion', do: 'squash', amount: -0.12, dur: 0.3 },
        { at: 1.65, actor: 'lion', do: 'shake', amount: 0.6, dur: 0.6 },
        ...allFs(1.65, ['duck', 'duck', 'scared'], 0.05),
        ...FANS.map(([id], i): Move => ({ at: r1(1.7 + i * 0.05), actor: id, do: 'shake', amount: 0.6, dur: 0.6 })),
        // 他：打個哈欠（一點都不怕）
        ls(2.3, 'lion'),
        ss(2.0, 'smug'),
        { at: 2.05, actor: 'sm', do: 'tilt', amount: 6, dur: 0.35 },
        // 蹲下去……把獅子雙手舉過頭（還在打哈欠）
        ss(2.45, 'squat'),
        { at: 2.45, actor: 'sm', do: 'moveTo', to: LIFT, dur: 0.25 },
        ss(2.85, 'easy'),
        { at: 2.85, actor: 'lion', do: 'moveTo', to: lionOn(PALM2.x, PALM2.y), arc: 4, dur: 0.3, ease: 'out' },
        { at: 3.15, actor: 'lion', do: 'shake', amount: 0.5, dur: 0.4 },
        // 再換單手、眨眼
        ss(3.6, 'press'),
        { at: 3.6, actor: 'lion', do: 'moveTo', to: lionOn(PALM1.x, PALM1.y), dur: 0.15 },
        { at: 3.6, actor: 'lion', do: 'hop', amount: 3, dur: 0.25 },
        { at: 4.0, actor: 'lion', do: 'tilt', amount: 8, dur: 0.3 },
        { at: 4.3, actor: 'lion', do: 'tilt', amount: -8, dur: 0.3 },
        ...allFs(3.6, ['surprised', 'surprised', 'surprised'], 0.04),
        ...allFs(4.0, ['happy', 'happy', 'happy'], 0.06),
        ...allHop(4.05, 3, 0.3, 0.06),
        // 放下來，獅子夾著尾巴走掉
        ss(4.75, 'idle'),
        { at: 4.75, actor: 'lion', do: 'moveTo', to: { x: DOWN, y: LG }, arc: 5, dur: 0.4, ease: 'in' },
        { at: 5.2, actor: 'lion', do: 'flip' },
        { at: 5.25, actor: 'lion', do: 'moveTo', to: { x: 185, y: LG }, dur: 0.9, ease: 'in' },
        // 轉回來，雙手秀二頭肌亮相
        { at: 5.2, actor: 'sm', do: 'flip' },
        ss(5.2, 'show'),
        { at: 5.2, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.3 },
        { at: 5.25, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
        ...allHop(5.4, 3, 0.3, 0.06),
        ss(6.1, 'flex'),
        { at: 6.1, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 6.5, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
        ...allFs(5.9, 'idle', 0.08),
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...fHead(BXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 0.2, kind: 'burst', ...on(HOME, 0.2, 0.15), emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.6, kind: 'burst', x: r1(LX - 16), y: 58, emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
        { at: 1.7, kind: 'burst', ...fHead(BXX, -3), emoji: '😱', n: 3, scale: 0.6, dur: 0.7 },
        { at: 2.05, kind: 'zzz', ...overHead(HOME, 8, 6), emoji: '💤', dur: 0.8 },
        { at: 2.9, kind: 'burst', ...overHead(LIFT, 0, -10), emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 3.3, kind: 'sweat', actor: 'lion', scale: 0.7, dur: 0.8 },
        { at: 4.05, kind: 'burst', ...fHead(YXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 5.15, kind: 'puff', x: DOWN, y: 77, dur: 0.45 },
        { at: 5.25, kind: 'burst', ...overHead(HOME, 0, 2), emoji: '⭐', n: 5, scale: 0.6, dur: 0.7 },
        { at: 5.45, kind: 'burst', ...fHead(RXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 6.15, kind: 'burst', ...on(HOME, 0.2, 0.15), emoji: '✨', n: 3, scale: 0.5, dur: 0.45 },
      ],
      camera: [
        frame(-0.3, 0, { z: 1.55, c: { x: 82, y: 56 } }),
        frame(0.75, 0.6, { z: 1.25, c: { x: 98, y: 50 } }),
        { at: 1.6, dur: 0.5, do: 'shake', amount: 1.0 },
        frame(5.3, 0.6, NEAR),
      ],
      cues: [
        { at: 0.1, sfx: 'cheer' },
        { at: 0.75, sfx: 'tap' },
        { at: 1.6, sfx: 'rumble' },
        { at: 2.85, sfx: 'whoosh' },
        { at: 2.9, say: '大力士好有力！他什麼都不怕！' },
        { at: 3.6, sfx: 'boing' },
        { at: 5.15, sfx: 'plop' },
        { at: 5.3, sfx: 'cheer' },
        { at: 6.1, sfx: 'blip' },
      ],
    })
  })(),

  // 是蟲！他跳到楊捷睿的手上！——特寫：一隻小毛毛蟲一拱一拱爬過來，爬上他的鞋尖；他低頭一看——尖叫一聲跳起來，落在楊捷睿舉高的手上，
  // 楊捷睿舉著他、腿一直抖；毛毛蟲在地上打了個大哈欠、慢吞吞爬走；楊捷睿撐不住趴下去，他滾下來坐在地上頭暈，爬起來拍拍灰，又秀二頭肌（回到 W1）
  'come:蟲': (() => {
    const TOE = { x: 82, y: 75.6 }
    /** eek 的身體底（腳）在圖的 v 0.8：坐在楊捷睿的手上 */
    const ONYANG: Vec = { x: YXX + 1, y: r1(YHANDS.y - (0.8 - 0.5) * S) }
    const FALL: Vec = { x: 80, y: G }
    const fall = thud(4.6, { x: 80, y: 70 }, 0.9)
    return scene({
      duration: 6.8,
      bg: BG,
      actors: W1(sm('flex'), [bug({ ...seat({ x: 74, y: FLOOR_Y }, BUGD), hidden: true })]),
      moves: [
        // 特寫：毛毛蟲一拱一拱爬過來
        { at: 0.15, actor: 'bug', do: 'pop', dur: 0.2 },
        ...crawl(0.4, 74, 80, 2, 0.3),
        // 爬上鞋尖
        { at: 1.05, actor: 'bug', do: 'moveTo', to: seat(TOE, BUGD), arc: 2, dur: 0.3 },
        { at: 1.05, actor: 'bug', do: 'rotateTo', amount: -15, dur: 0.3 },
        // 他低頭一看……
        ss(1.3, 'surprised'),
        { at: 1.3, actor: 'sm', do: 'tilt', amount: -6, dur: 0.3 },
        { at: 1.65, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        // 尖叫！跳到楊捷睿的手上
        ss(1.85, 'eek'),
        { at: 1.85, actor: 'sm', do: 'moveTo', to: ONYANG, arc: 16, dur: 0.4, ease: 'out' },
        { at: 1.9, actor: 'bug', do: 'moveTo', to: seat({ x: 82, y: FLOOR_Y }, BUGD), dur: 0.2 },
        { at: 1.9, actor: 'bug', do: 'rotateTo', amount: 15, dur: 0.2 },
        fs(1.9, 'rex', 'surprised'),
        fs(1.95, 'bunny', 'surprised'),
        { at: 1.9, actor: 'rex', do: 'hop', amount: 3, dur: 0.3 },
        { at: 1.95, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
        fs(2.2, 'yang', 'lift'),
        { at: 2.25, actor: 'yang', do: 'squash', amount: 0.3, dur: 0.3 },
        { at: 2.25, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.25 },
        // 楊捷睿舉著他發抖，他也抖
        ...shiver('sm', 2.55, 4.2, 0.5, 0.35),
        ...shiver('yang', 2.5, 4.3, 0.8, 0.3),
        // 毛毛蟲打了一個大哈欠
        bs(3.0, 'caterpillar-yawn'),
        { at: 3.0, actor: 'bug', do: 'squash', amount: -0.25, dur: 0.6 },
        bs(3.7, 'caterpillar'),
        ss(3.9, 'surprised'),
        fs(3.9, 'rex', 'laugh'),
        fs(3.95, 'bunny', 'giggle'),
        { at: 4.0, actor: 'rex', do: 'shake', amount: 0.5, dur: 0.5 },
        // 慢吞吞爬走
        ...crawl(3.95, 86, 172, 6, 0.25),
        // 楊捷睿撐不住：他滾下來坐在地上
        fs(4.25, 'yang', 'flat'),
        ss(4.25, 'eek'),
        { at: 4.25, actor: 'sm', do: 'moveTo', to: FALL, arc: 3, dur: 0.35, ease: 'in' },
        ss(4.6, 'dizzy'),
        fs(5.1, 'yang', 'dizzy'),
        // 爬起來拍拍灰，又秀二頭肌
        ss(5.5, 'idle'),
        { at: 5.5, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.45 },
        fs(5.6, 'yang', 'idle'),
        ss(6.0, 'flex'),
        { at: 6.0, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.45, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
        fs(6.3, 'rex', 'idle'),
        fs(6.35, 'bunny', 'idle'),
      ],
      fx: [
        { at: 0.2, kind: 'burst', x: 75, y: 72, emoji: '✨', n: 4, scale: 0.4, dur: 0.5 },
        { at: 1.3, kind: 'pop', ...overHead(HOME, -4, 4), emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: 1.9, kind: 'burst', ...overHead(ONYANG, 0, 0), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.25, kind: 'burst', x: YXX, y: 62, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.6, kind: 'sweat', actor: 'yang', scale: 0.7, dur: 0.8 },
        { at: 3.15, kind: 'pop', x: 84, y: 68, emoji: '💤', scale: 0.4, dur: 0.55 },
        { at: 3.9, kind: 'pop', ...overHead(ONYANG, 6, 2), emoji: '❓', scale: 0.6, dur: 0.5 },
        { at: 4.0, kind: 'burst', ...fHead(RXX, -2), emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
        { at: 3.4, kind: 'sweat', actor: 'yang', scale: 0.7, dur: 0.8 },
        ...fall.fx,
        { at: 4.65, kind: 'dizzy', actor: 'sm', dur: 0.85 },
        { at: 5.15, kind: 'burst', ...fHead(YXX, -1), emoji: '💫', n: 3, scale: 0.5, dur: 0.5 },
        { at: 5.55, kind: 'puff', x: 82, y: 77, dur: 0.4 },
        { at: 6.05, kind: 'burst', ...on(HOME, 0.2, 0.15), emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
        { at: 6.2, kind: 'burst', ...fHead(BXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.5 },
      ],
      camera: [
        START,
        frame(0.1, 0.3, close(76, 73, 4.5)),
        frame(1.0, 0.35, NEAR),
        { at: 2.25, dur: 0.3, do: 'shake', amount: 0.8 },
        frame(2.7, 0.5, { z: 1.65, c: { x: 70, y: 59 } }),
        frame(2.85, 0.2, close(81, 72, 3.6)),
        frame(3.75, 0.25, { z: 1.65, c: { x: 70, y: 59 } }),
        frame(4.3, 0.5, NEAR),
        ...fall.camera,
      ],
      cues: [
        { at: 0.15, sfx: 'blip' },
        { at: 1.3, sfx: 'blip' },
        { at: 1.85, sfx: 'slide' },
        { at: 2.25, sfx: 'plop' },
        { at: 2.3, say: '是蟲！他跳到楊捷睿的手上！' },
        { at: 3.0, sfx: 'deflate' },
        { at: 4.6, sfx: 'bonk' },
        { at: 6.0, sfx: 'blip' },
      ],
    })
  })(),

  // 是蝶！蝶在他的鼻子上！——特寫：一隻蝴蝶飄啊飄，停在他的鼻尖上；他僵住不敢呼吸，臉越憋越紅、汗一滴一滴，觀眾也跟著鼓臉憋氣；
  // 蝴蝶在鼻子上開翅膀、合翅膀；「噗哈——」他一口氣把蝴蝶吹走，自己直挺挺往後倒下去，咚！彈起來甩甩頭，又秀二頭肌（回到 W1）
  'come:蝶': (() => {
    /** squeeze 的鼻子在 u 0.45、v 0.32：蝴蝶停在鼻尖上面一點 */
    const NOSE = on(HOME, 0.45, 0.32)
    const PERCH: Vec = { x: r1(NOSE.x - 1), y: r1(NOSE.y - 1.2) }
    const FACE: Frame = { z: 1.9, c: { x: 80, y: 52 } }
    /** 往後倒（朝左站，往後是右邊）：頭落在這裡 */
    const HEAD_DOWN: Vec = { x: 114, y: 70 }
    const fall = thud(4.45, HEAD_DOWN, 1.1)
    return scene({
      duration: 6.9,
      bg: BG,
      actors: W1(sm('flex'), [bfly({ x: 62, y: 36, hidden: true })]),
      moves: [
        // 特寫：蝴蝶飄啊飄，飄到他的鼻尖
        { at: 0.1, actor: 'bf', do: 'pop', dur: 0.2 },
        ...flap(0.1, 1.5),
        { at: 0.2, actor: 'bf', do: 'moveTo', to: { x: 72, y: 44 }, dur: 0.4 },
        { at: 0.6, actor: 'bf', do: 'moveTo', to: { x: 82, y: 38 }, dur: 0.4 },
        { at: 1.0, actor: 'bf', do: 'moveTo', to: { x: 90, y: 46 }, dur: 0.3 },
        { at: 1.3, actor: 'bf', do: 'moveTo', to: PERCH, dur: 0.2, ease: 'out' },
        ss(0.7, 'surprised'),
        { at: 0.7, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        // 停住了：他僵住不敢呼吸
        ss(1.5, 'squeeze'),
        { at: 1.4, actor: 'bf', do: 'scaleTo', amount: 0.7, dur: 0.15 },
        { at: 1.5, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
        { at: 2.05, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' },
        { at: 2.45, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
        { at: 2.75, actor: 'bf', do: 'hop', amount: 1, dur: 0.2 },
        { at: 3.0, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' },
        { at: 3.35, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
        { at: 3.65, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' },
        // 臉越憋越紅、越抖越厲害
        ...RED.map((f, i) => tint(r1(1.9 + i * 0.5), f)),
        ...[0.2, 0.3, 0.45, 0.65].flatMap((amount, i): Move[] => [
          { at: r1(1.9 + i * 0.5), actor: 'sm', do: 'shake', amount, dur: 0.22 },
          { at: r1(2.15 + i * 0.5), actor: 'sm', do: 'shake', amount, dur: 0.22 },
        ]),
        // 觀眾也跟著憋氣
        ...allFs(1.6, 'surprised', 0.05),
        ...allFs(2.1, ['blow', 'giggle', 'blow'], 0.06),
        ...FANS.map(([id], i): Move => ({ at: r1(2.1 + i * 0.06), actor: id, do: 'squash', amount: -0.12, dur: 0.4 })),
        ...shiver('rex', 2.6, 3.8, 0.3, 0.4),
        ...shiver('yang', 2.7, 3.8, 0.3, 0.4),
        // 噗哈——！蝴蝶被吹走
        tint(3.95, ''),
        ss(3.95, 'surprised'),
        { at: 3.95, actor: 'sm', do: 'squash', amount: -0.15, dur: 0.2 },
        { at: 3.98, actor: 'bf', do: 'moveTo', to: { x: 36, y: 20 }, dur: 0.6, ease: 'out' },
        { at: 3.98, actor: 'bf', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
        { at: 4.55, actor: 'bf', do: 'vanish', dur: 0.1 },
        ...allFs(4.0, 'surprised', 0.04),
        // 直挺挺往後倒下去，咚！
        { at: 3.95, actor: 'sm', do: 'moveTo', to: { x: SX - 4, y: G }, dur: 0.15, ease: 'out' },
        ss(4.1, 'squeeze'),
        { at: 4.1, actor: 'sm', do: 'rotateTo', amount: 90, dur: 0.35, ease: 'in' },
        { at: 4.5, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        ...allFs(4.6, ['laugh', 'giggle', 'laugh'], 0.06),
        { at: 4.7, actor: 'rex', do: 'shake', amount: 0.5, dur: 0.6 },
        // 彈起來甩甩頭，又秀二頭肌
        { at: 5.3, actor: 'sm', do: 'rotateTo', amount: -90, dur: 0.3, ease: 'back' },
        { at: 5.65, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.3 },
        ss(5.3, 'surprised'),
        ss(5.65, 'idle'),
        { at: 5.65, actor: 'sm', do: 'tilt', amount: 8, dur: 0.15 },
        { at: 5.8, actor: 'sm', do: 'tilt', amount: -8, dur: 0.15 },
        ss(6.1, 'flex'),
        { at: 6.1, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 6.5, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
        ...allFs(6.3, 'idle', 0.06),
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: 62, y: 36, emoji: '✨', n: 4, scale: 0.45, dur: 0.5 },
        { at: 0.75, kind: 'pop', ...overHead(HOME, -4, 5), emoji: '❗', scale: 0.6, dur: 0.5 },
        { at: 2.1, kind: 'sweat', actor: 'sm', scale: 0.7, dur: 0.7 },
        { at: 2.7, kind: 'pop', ...overHead(HOME, 8, 6), emoji: '😳', scale: 0.6, dur: 0.6 },
        { at: 2.9, kind: 'sweat', actor: 'sm', scale: 0.8, dur: 0.7 },
        { at: 3.5, kind: 'burst', ...overHead(HOME, 2, 6), emoji: '💦', n: 4, scale: 0.5, dur: 0.45 },
        { at: 3.95, kind: 'burst', ...on(HOME, 0.18, 0.42), emoji: '💨', n: 3, scale: 1.0, dur: 0.5 },
        ...fall.fx,
        { at: 4.6, kind: 'dizzy', x: HEAD_DOWN.x, y: r1(HEAD_DOWN.y - 6), dur: 0.7 },
        { at: 4.7, kind: 'burst', ...fHead(BXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.5 },
        { at: 6.15, kind: 'burst', ...on(HOME, 0.2, 0.15), emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
      ],
      camera: [
        START,
        frame(0.05, 0.3, { z: 4, c: { x: 66, y: 39 } }),
        frame(0.6, 0.7, FACE),
        frame(3.85, 0.3, NEAR),
        ...fall.camera,
      ],
      cues: [
        { at: 0.15, sfx: 'blip' },
        { at: 0.7, sfx: 'blip' },
        { at: 1.6, say: '是蝶！蝶在他的鼻子上！' },
        { at: 2.1, sfx: 'bubble' },
        { at: 3.95, sfx: 'deflate' },
        { at: 4.0, sfx: 'poof' },
        { at: 4.45, sfx: 'bonk' },
        { at: 5.3, sfx: 'boing' },
        { at: 6.1, sfx: 'blip' },
      ],
    })
  })(),

  // 是小犬！汪！他跳上去了！——特寫：楊捷睿腳邊鑽出一隻比他的鞋子還小的小狗，搖搖尾巴，「汪！」一小聲——他一跳跳到天上，
  // 雙手抓著三角旗的繩子吊著發抖；小狗在下面搖尾巴、一直跳起來想跟他玩；手一滑，他啪一聲趴在地上，小狗跑過來舔他的臉，他昏倒；
  // 小狗開心地跑回去，他爬起來，又秀二頭肌（回到 W1）
  'come:犬': (() => {
    const P0 = seat({ x: 72, y: FLOOR_Y }, PUPD)
    /** strain 的雙手在 v 0.22：吊在繩子上 */
    const HANG: Vec = { x: SX + 2, y: r1(ROPE_Y + (0.5 - 0.22) * S) }
    const UNDER = seat({ x: 84, y: FLOOR_Y }, PUPD)
    /** 趴在地上（flat）的臉在 u 0.2、v 0.82 */
    const FACE = on(HOME, 0.2, 0.82)
    const LICK = seat({ x: r1(FACE.x - 6), y: FLOOR_Y }, PUPD)
    const fall = thud(4.35, { x: 82, y: 72 }, 1.0)
    /** 手往下滑的三下 */
    const SLIPS = [2.25, 2.85, 3.45]
    const BUNT0: Vec = { x: bunting().x, y: bunting().y }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: W1(sm('flex'), [pup('puppy', { ...seat({ x: YXX, y: FLOOR_Y }, PUPD), hidden: true })]),
      moves: [
        // 特寫：楊捷睿腳邊鑽出一隻小狗
        { at: 0.1, actor: 'pup', do: 'pop', dur: 0.15 },
        ...trot(0.1, seat({ x: YXX, y: FLOOR_Y }, PUPD), P0, 3, 0.15),
        ...wag(0.55, 0.85),
        // 汪！
        ps(0.85, 'puppy-bark'),
        { at: 0.85, actor: 'pup', do: 'hop', amount: 1.5, dur: 0.2 },
        ps(1.2, 'puppy'),
        // 他一跳跳到天上，抓住繩子
        ss(1.0, 'eek'),
        { at: 1.0, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 1.2, actor: 'sm', do: 'moveTo', to: HANG, dur: 0.35, ease: 'out' },
        ss(1.55, 'strain'),
        { at: 1.55, actor: 'bunt', do: 'squash', amount: 0.25, dur: 0.3 },
        { at: 1.6, actor: 'bunt', do: 'shake', amount: 0.6, dur: 0.4 },
        // 吊著：手一點一點往下滑（吱——身體往下掉一截、繩子被拉彎），腿越踢越快，臉從使勁變成快哭了
        ...shiver('sm', 1.8, 2.3, 0.4, 0.4),
        ...shiver('sm', 2.35, 2.95, 0.6, 0.3),
        ...shiver('sm', 3.0, 3.8, 0.9, 0.18),
        ...SLIPS.flatMap((at, i): Move[] => [
          { at, actor: 'sm', do: 'moveTo', to: { x: HANG.x, y: r1(HANG.y + 1.6 * (i + 1)) }, dur: 0.12, ease: 'in' },
          { at, actor: 'bunt', do: 'moveTo', to: { x: BUNT0.x, y: r1(BUNT0.y + 1.6 * (i + 1)) }, dur: 0.12, ease: 'in' },
          { at: r1(at + 0.12), actor: 'sm', do: 'squash', amount: -0.08, dur: 0.15 },
        ]),
        ss(2.65, 'easy'),
        ss(3.3, 'strain'),
        ...allFs(1.25, 'surprised', 0.05),
        ...allHop(1.25, 3, 0.3, 0.05),
        // 小狗在下面搖尾巴、跳起來想跟他玩
        ...trot(1.5, P0, UNDER, 3, 0.15),
        ...wag(2.0, 2.2),
        ps(2.2, 'puppy-lick'),
        { at: 2.25, actor: 'pup', do: 'hop', amount: 6, dur: 0.35 },
        { at: 2.75, actor: 'pup', do: 'hop', amount: 7, dur: 0.35 },
        { at: 3.25, actor: 'pup', do: 'hop', amount: 6, dur: 0.35 },
        ps(3.65, 'puppy'),
        ...wag(3.65, 4.0),
        fs(2.2, 'rex', 'laugh'),
        fs(2.25, 'bunny', 'giggle'),
        fs(2.3, 'yang', 'point'),
        { at: 2.4, actor: 'rex', do: 'shake', amount: 0.5, dur: 0.6 },
        // 手一滑……啪！
        { at: 3.85, actor: 'sm', do: 'shake', amount: 1.0, dur: 0.15 },
        ss(4.0, 'surprised'),
        { at: 4.05, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.3, ease: 'in' },
        { at: 4.05, actor: 'bunt', do: 'moveTo', to: BUNT0, dur: 0.5, ease: 'elastic' },
        ...trot(4.0, UNDER, seat({ x: 70, y: FLOOR_Y }, PUPD), 2, 0.15),
        ss(4.35, 'flat'),
        // 小狗跑過來舔他的臉
        ...trot(4.55, seat({ x: 70, y: FLOOR_Y }, PUPD), LICK, 2, 0.15),
        ps(4.85, 'puppy-lick'),
        { at: 4.85, actor: 'pup', do: 'hop', amount: 2, dur: 0.2 },
        { at: 5.15, actor: 'pup', do: 'hop', amount: 2, dur: 0.2 },
        { at: 4.9, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
        { at: 5.2, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
        // 他昏倒了；小狗開心地跑回去
        ss(5.45, 'dizzy'),
        ps(5.45, 'puppy'),
        { at: 5.45, actor: 'pup', do: 'flip' },
        ...trot(5.55, LICK, seat({ x: YXX, y: FLOOR_Y }, PUPD), 3, 0.15),
        { at: 6.0, actor: 'pup', do: 'vanish', dur: 0.15 },
        // 爬起來，又秀二頭肌
        ss(6.15, 'flex'),
        { at: 6.15, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.3 },
        { at: 6.7, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
        ...allFs(4.4, ['laugh', 'laugh', 'surprised'], 0.05),
        { at: 4.5, actor: 'bunny', do: 'shake', amount: 0.5, dur: 0.5 },
        ...allFs(6.4, 'idle', 0.06),
      ],
      fx: [
        { at: 0.85, kind: 'burst', x: r1(P0.x + 6), y: r1(P0.y - 3), emoji: '❗', n: 1, scale: 0.4, dur: 0.4 },
        { at: 1.05, kind: 'burst', ...overHead(HOME, 0, 2), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.0, kind: 'sweat', actor: 'sm', scale: 0.7, dur: 0.8 },
        { at: 2.3, kind: 'burst', x: UNDER.x, y: r1(UNDER.y - 8), emoji: '💕', n: 3, scale: 0.45, dur: 0.6 },
        { at: 3.0, kind: 'sweat', actor: 'sm', scale: 0.7, dur: 0.8 },
        { at: 3.3, kind: 'burst', x: UNDER.x, y: r1(UNDER.y - 9), emoji: '💕', n: 3, scale: 0.45, dur: 0.6 },
        ...fall.fx,
        { at: 4.9, kind: 'burst', x: r1(FACE.x - 2), y: r1(FACE.y - 4), emoji: '💕', n: 3, scale: 0.5, dur: 0.6 },
        { at: 5.5, kind: 'dizzy', actor: 'sm', dur: 0.6 },
        { at: 6.2, kind: 'burst', ...on(HOME, 0.2, 0.15), emoji: '✨', n: 4, scale: 0.6, dur: 0.5 },
      ],
      camera: [
        START,
        frame(0.1, 0.3, close(71, 72, 4.2)),
        frame(0.95, 0.3, NEAR),
        frame(1.7, 0.5, { z: 1.6, c: { x: 90, y: 52 } }),
        frame(4.5, 0.4, { z: 2.1, c: { x: 82, y: 64 } }),
        frame(5.5, 0.5, NEAR),
        ...fall.camera,
      ],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 0.85, sfx: 'hic' },
        { at: 1.0, say: '是小犬！汪！他跳上去了！' },
        { at: 1.2, sfx: 'slide' },
        { at: 1.55, sfx: 'boing' },
        { at: 2.25, sfx: 'crack' },
        { at: 2.75, sfx: 'tap' },
        { at: 2.85, sfx: 'crack' },
        { at: 3.45, sfx: 'crack' },
        { at: 4.35, sfx: 'bonk' },
        { at: 4.85, sfx: 'splash' },
        { at: 5.15, sfx: 'splash' },
        { at: 6.15, sfx: 'blip' },
      ],
    })
  })(),

  // 他不怕大的，只怕小的！——毛毛蟲、蝴蝶、小狗一起來打招呼；他尖叫一聲，衝到圓台後面躲起來偷看。
  // 不怕大的：開場那隻大獅子從右邊探頭過來吼他，他閉著眼睛看都不看，反手一推，獅子咻一聲被彈出畫面；
  // 只怕小的：毛毛蟲往前拱一步，他整個人往後一縮、圓台跟著抖；毛毛蟲對他揮手，他臉紅了；
  // 小狗「汪」一小聲，他一把抓下圓台上的魔術帽蓋在自己頭上躲起來，觀眾笑翻；再偷偷把帽子放回去，繼續偷看（W2）
  hide: (() => {
    /** 帽子戴在偷看的頭上：轉 180 度變回正的高帽，帽沿落在頭頂 */
    const ONHEAD: Vec = { x: r1(PEEKX - 6.5), y: r1(G + (0.37 - 0.5) * S - 0.6) }
    const LION_IN: Vec = { x: 139, y: LG }
    return scene({
      duration: 7.4,
      bg: BG,
      actors: W1(sm('flex'), [
        bug({ ...seat({ x: 72, y: FLOOR_Y }, BUGD), hidden: true }),
        pup('puppy', { ...seat({ x: YXX, y: FLOOR_Y }, PUPD), hidden: true }),
        bfly({ x: 58, y: 40, hidden: true }),
        lion(),
      ]),
      moves: [
        // 三個小東西一起來
        { at: 0.1, actor: 'bug', do: 'pop', dur: 0.2 },
        ...crawl(0.3, 72, 98, 5, 0.25),
        { at: 0.15, actor: 'pup', do: 'pop', dur: 0.15 },
        ...trot(0.15, seat({ x: YXX, y: FLOOR_Y }, PUPD), PUPW, 5, 0.15),
        ps(0.7, 'puppy-sit'),
        { at: 0.2, actor: 'bf', do: 'pop', dur: 0.2 },
        ...flap(0.2, 7.4),
        { at: 0.25, actor: 'bf', do: 'moveTo', to: BFW, dur: 0.7 },
        ...flutter(1.0, 7.3),
        // 他尖叫一聲，衝到圓台後面
        ss(0.6, 'surprised'),
        { at: 0.6, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        ss(0.95, 'eek'),
        { at: 0.95, actor: 'sm', do: 'hop', amount: 4, dur: 0.3 },
        { at: 1.2, actor: 'sm', do: 'moveTo', to: PEEK, arc: 5, dur: 0.4, ease: 'out' },
        ss(1.6, 'peek'),
        { at: 1.6, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        // 不怕大的：獅子探頭過來吼——他閉著眼睛反手一推，獅子被彈出去
        { at: 1.55, actor: 'lion', do: 'enter', from: { x: 185, y: LG }, dur: 0.01 },
        { at: 1.57, actor: 'lion', do: 'moveTo', to: LION_IN, dur: 0.45, ease: 'out' },
        ls(2.05, 'lion-roar'),
        { at: 2.05, actor: 'lion', do: 'shake', amount: 0.6, dur: 0.35 },
        { at: 2.45, actor: 'sm', do: 'flip' },
        ss(2.45, 'smug'),
        { at: 2.45, actor: 'sm', do: 'moveTo', to: { x: PEEKX + 2, y: G }, dur: 0.15 },
        ls(2.6, 'lion-scared'),
        { at: 2.6, actor: 'lion', do: 'moveTo', to: { x: 176, y: 22 }, dur: 0.6, ease: 'out' },
        { at: 2.6, actor: 'lion', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
        { at: 3.2, actor: 'lion', do: 'vanish', dur: 0.05 },
        { at: 3.0, actor: 'sm', do: 'flip' },
        ss(3.0, 'peek'),
        { at: 3.0, actor: 'sm', do: 'moveTo', to: PEEK, dur: 0.15 },
        // 只怕小的：毛毛蟲往前拱一步——他整個人往後一縮、圓台跟著抖
        ...crawl(3.2, 98, 104, 1, 0.3),
        { at: 3.35, actor: 'sm', do: 'moveTo', to: { x: PEEKX + 5, y: G + 1.5 }, dur: 0.15, ease: 'out' },
        { at: 3.35, actor: 'sm', do: 'squash', amount: 0.25, dur: 0.35 },
        { at: 3.4, actor: 'drum', do: 'shake', amount: 0.8, dur: 0.4 },
        { at: 3.4, actor: 'hat', do: 'hop', amount: 2, dur: 0.25 },
        // 毛毛蟲對他揮手……他臉紅了
        bs(3.85, 'caterpillar-wave'),
        { at: 3.85, actor: 'bug', do: 'hop', amount: 1.5, dur: 0.25 },
        { at: 4.15, actor: 'bug', do: 'tilt', amount: 10, dur: 0.3 },
        tint(4.0, BLUSH),
        { at: 4.0, actor: 'sm', do: 'tilt', amount: -6, dur: 0.4 },
        bs(4.6, 'caterpillar'),
        ...crawl(4.6, 104, 98, 1, 0.3),
        { at: 4.6, actor: 'sm', do: 'moveTo', to: PEEK, dur: 0.25 },
        // 小狗汪一聲——他一把抓下魔術帽蓋在自己頭上
        ps(4.95, 'puppy-bark'),
        { at: 4.95, actor: 'pup', do: 'hop', amount: 1.5, dur: 0.2 },
        ps(5.3, 'puppy-sit'),
        { at: 5.0, actor: 'sm', do: 'shake', amount: 0.9, dur: 0.2 },
        { at: 5.2, actor: 'hat', do: 'moveTo', to: ONHEAD, arc: 4, dur: 0.25 },
        { at: 5.2, actor: 'hat', do: 'rotateTo', amount: 180, dur: 0.25, pivot: 'center' },
        { at: 5.45, actor: 'sm', do: 'squash', amount: 0.2, dur: 0.3 },
        { at: 5.45, actor: 'hat', do: 'squash', amount: 0.15, dur: 0.3 },
        ...shiver('sm', 5.6, 6.3, 0.5, 0.25),
        ...shiver('hat', 5.6, 6.3, 0.5, 0.25),
        tint(5.6, ''),
        // 偷偷把帽子放回去，繼續偷看
        { at: 6.35, actor: 'hat', do: 'moveTo', to: HAT, arc: 3, dur: 0.3 },
        { at: 6.35, actor: 'hat', do: 'rotateTo', amount: -180, dur: 0.3, pivot: 'center' },
        { at: 6.7, actor: 'sm', do: 'hop', amount: 1, dur: 0.2 },
        ...shiver('sm', 6.9, 7.4, 0.35, 0.25),
        ...wag(5.4, 7.3),
        // 觀眾
        ...allFs(1.7, 'surprised', 0.05),
        ...allFs(2.7, ['laugh', 'happy', 'point'], 0.06),
        { at: 2.75, actor: 'rex', do: 'shake', amount: 0.4, dur: 0.4 },
        ...allFs(3.5, ['giggle', 'giggle', 'giggle'], 0.06),
        ...allFs(5.5, ['laugh', 'laugh', 'laugh'], 0.06),
        ...allHop(5.55, 2.5, 0.3, 0.08),
        ...allFs(6.7, 'idle', 0.06),
      ],
      fx: [
        { at: 0.65, kind: 'pop', ...overHead(HOME, -4, 5), emoji: '‼️', scale: 0.7, dur: 0.5 },
        { at: 1.0, kind: 'burst', ...overHead(HOME, 0, 2), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.65, kind: 'burst', x: r1(DRX - 8), y: 60, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 2.05, kind: 'burst', x: 136, y: 52, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        { at: 2.6, kind: 'burst', x: 140, y: 50, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 2.7, kind: 'burst', ...fHead(YXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.5 },
        { at: 3.4, kind: 'burst', ...overHead(PEEK, -4, 10), emoji: '💦', n: 4, scale: 0.6, dur: 0.45 },
        { at: 3.9, kind: 'pop', x: r1(BUGW.x + 6), y: r1(BUGW.y - 8), emoji: '👋', scale: 0.5, dur: 0.5 },
        { at: 4.05, kind: 'pop', ...overHead(PEEK, -8, 12), emoji: '😳', scale: 0.6, dur: 0.6 },
        { at: 5.0, kind: 'burst', ...overHead(PEEK, -6, 10), emoji: '❗', n: 1, scale: 0.5, dur: 0.3 },
        { at: 5.6, kind: 'burst', ...fHead(YXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.6 },
        { at: 5.8, kind: 'burst', x: r1(ONHEAD.x + 6), y: r1(ONHEAD.y - 2), emoji: '💦', n: 3, scale: 0.45, dur: 0.45 },
      ],
      camera: [START, frame(1.0, 0.6, HIDEF), frame(1.7, 0.35, { z: 1.6, c: { x: 110, y: 55 } }), { at: 2.6, dur: 0.25, do: 'shake', amount: 0.6 }, frame(3.0, 0.4, HIDEF)],
      cues: [
        { at: 0.15, sfx: 'blip' },
        { at: 0.6, sfx: 'blip' },
        { at: 0.95, sfx: 'slide' },
        { at: 1.6, sfx: 'plop' },
        { at: 1.8, say: '他不怕大的，只怕小的！' },
        { at: 2.05, sfx: 'rumble' },
        { at: 2.6, sfx: 'boing' },
        { at: 3.35, sfx: 'slide' },
        { at: 3.85, sfx: 'blip' },
        { at: 4.95, sfx: 'hic' },
        { at: 5.2, sfx: 'whoosh' },
        { at: 5.45, sfx: 'plop' },
        { at: 6.35, sfx: 'tap' },
      ],
    })
  })(),

  // 他笑了！小蟲爬來爬去！——毛毛蟲一跳跳到他的光頭上——好癢！他咯咯笑，從圓台後面站出來扭來扭去，毛毛蟲在他身上爬來爬去；
  // 笑到倒在地上打滾、腳亂踢；坐起來一看：這麼小、這麼可愛。他伸出一根手指，毛毛蟲爬上指尖、站起來跟他揮手，小狗坐到他腳邊（往下走）
  'feel:笑': (() => {
    const UP: Vec = { x: 102, y: G }
    const ROLL: Vec = { x: 94, y: G }
    const PEEK_HEAD = on(PEEK, 0.36, 0.38)
    const FINGER = on(ROLL, 0.05, 0.465)
    const crawlOn = (at: number, u: number, v: number, dur = 0.28): Move => ({ at, actor: 'bug', do: 'moveTo', to: seat(on(UP, u, v), BUGD), dur })
    return scene({
      duration: 7.6,
      bg: BG,
      actors: [...BACK(), ...fans(), sm('peek', { ...PEEK }), drum(), hat(), bug(), pup(), bfly()],
      moves: [
        // 毛毛蟲一跳，跳到他頭上
        { at: 0.1, actor: 'bug', do: 'squash', amount: 0.2, dur: 0.15 },
        { at: 0.2, actor: 'bug', do: 'moveTo', to: seat(PEEK_HEAD, BUGD), arc: 10, dur: 0.4, ease: 'out' },
        { at: 0.6, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.15 },
        ss(0.6, 'squeeze'),
        // 好癢！咯咯笑，從圓台後面站出來
        ss(0.85, 'laugh'),
        { at: 0.85, actor: 'sm', do: 'moveTo', to: UP, dur: 0.35 },
        crawlOn(0.85, 0.52, 0.15, 0.35),
        // 毛毛蟲在他身上爬來爬去，他扭來扭去
        crawlOn(1.35, 0.72, 0.33),
        crawlOn(1.7, 0.55, 0.58),
        crawlOn(2.05, 0.3, 0.45),
        crawlOn(2.4, 0.5, 0.15),
        ...[1.3, 1.65, 2.0, 2.35].map((at, i): Move => ({ at, actor: 'sm', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.3 })),
        ...[1.4, 1.75, 2.1].map((at): Move => ({ at, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.25 })),
        // 笑到倒在地上打滾（毛毛蟲先跳下來）
        { at: 2.7, actor: 'bug', do: 'moveTo', to: seat({ x: 86, y: FLOOR_Y }, BUGD), arc: 6, dur: 0.35 },
        { at: 2.75, actor: 'sm', do: 'rotateTo', amount: -90, dur: 0.25, ease: 'in' },
        { at: 3.05, actor: 'sm', do: 'moveTo', to: ROLL, dur: 0.9 },
        { at: 3.05, actor: 'sm', do: 'spin', times: -1, dur: 0.9, pivot: 'center' },
        { at: 4.0, actor: 'sm', do: 'shake', amount: 0.7, dur: 0.5 },
        // 坐起來一看：這麼小、這麼可愛
        { at: 4.55, actor: 'sm', do: 'rotateTo', amount: 90, dur: 0.3, ease: 'back' },
        ss(4.6, 'surprised'),
        ss(5.0, 'grin'),
        { at: 5.0, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        // 伸出一根手指，毛毛蟲爬上指尖、站起來揮手
        ss(5.4, 'poke'),
        { at: 5.45, actor: 'bug', do: 'moveTo', to: seat(FINGER, BUGD), arc: 6, dur: 0.4 },
        bs(5.9, 'caterpillar-wave'),
        { at: 5.9, actor: 'bug', do: 'hop', amount: 1.5, dur: 0.25 },
        { at: 6.3, actor: 'bug', do: 'tilt', amount: 10, dur: 0.3 },
        { at: 6.3, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.25 },
        { at: 6.9, actor: 'sm', do: 'tilt', amount: -4, dur: 0.35 },
        { at: 6.9, actor: 'bug', do: 'tilt', amount: -10, dur: 0.3 },
        // 蝴蝶、小狗先讓開；最後蝴蝶飄到指尖旁邊、小狗坐到他腳邊
        ...flap(0, 7.6),
        { at: 0.3, actor: 'bf', do: 'moveTo', to: { x: 64, y: 40 }, dur: 0.6 },
        ...flutter(1.0, 5.5),
        ...trot(0.9, PUPW, seat({ x: 70, y: FLOOR_Y }, PUPD), 4, 0.15),
        ...wag(1.5, 2.6),
        { at: 5.6, actor: 'bf', do: 'moveTo', to: { x: 70, y: 48 }, dur: 0.5 },
        ...flutter(6.1, 7.5),
        ...trot(5.7, seat({ x: 70, y: FLOOR_Y }, PUPD), seat({ x: 74, y: FLOOR_Y }, PUPD), 2, 0.15),
        ...wag(6.1, 7.5),
        // 觀眾跟著笑，最後拍手
        ...allFs(0.7, 'surprised', 0.05),
        ...allFs(1.4, ['laugh', 'laugh', 'giggle'], 0.06),
        ...allHop(1.5, 2.5, 0.3, 0.08),
        ...allHop(3.2, 2.5, 0.3, 0.08),
        ...allFs(4.7, 'surprised', 0.05),
        ...allFs(6.0, 'happy', 0.06),
        ...allHop(6.05, 3, 0.3, 0.06),
        ...allFs(7.0, 'idle', 0.06),
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...overHead(PEEK, -6, 10), emoji: '❗', n: 1, scale: 0.5, dur: 0.3 },
        { at: 0.9, kind: 'pop', ...overHead(UP, -10, 3), emoji: '🤣', scale: 0.7, dur: 0.7 },
        { at: 1.5, kind: 'burst', ...on(UP, 0.5, 0.45), emoji: '💫', n: 4, scale: 0.5, dur: 0.5 },
        { at: 2.1, kind: 'pop', ...overHead(UP, 8, 3), emoji: '😆', scale: 0.6, dur: 0.6 },
        { at: 3.2, kind: 'burst', x: 104, y: 66, emoji: '🤣', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.3, kind: 'puff', x: 104, y: 77, dur: 0.4 },
        { at: 4.0, kind: 'burst', x: 98, y: 64, emoji: '💧', n: 4, scale: 0.5, dur: 0.5 },
        { at: 5.05, kind: 'burst', ...on(ROLL, 0.3, 0.15), emoji: '✨', n: 3, scale: 0.5, dur: 0.5 },
        { at: 5.95, kind: 'burst', x: FINGER.x, y: r1(FINGER.y - 8), emoji: '💕', n: 3, scale: 0.5, dur: 0.7 },
        { at: 6.1, kind: 'burst', ...fHead(BXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
      ],
      camera: [
        START_HIDE,
        frame(0.05, 0.4, { z: 1.75, c: { x: 104, y: 54 } }),
        frame(2.6, 0.5, { z: 1.45, c: { x: 90, y: 54 } }),
      ],
      cues: [
        { at: 0.2, sfx: 'boing' },
        { at: 0.85, sfx: 'bubble' },
        { at: 1.0, say: '他笑了！小蟲爬來爬去！' },
        { at: 1.7, sfx: 'bubble' },
        { at: 2.75, sfx: 'whoosh' },
        { at: 3.1, sfx: 'bubble' },
        { at: 4.0, sfx: 'bubble' },
        { at: 5.0, sfx: 'clink' },
        { at: 5.9, sfx: 'blip' },
        { at: 6.05, sfx: 'cheer' },
      ],
    })
  })(),

  // 他怕了！他在帽子裡！——小狗汪一聲、蝴蝶飄過來，他嚇得站起來發抖；一跳跳到半空中倒栽蔥，噗通鑽進圓台上那頂魔術帽，
  // 只剩兩隻腳在帽子外面亂踢；小狗跳上圓台聞帽子，帽子帶著兩隻腳一跳一跳；小狗舔他的靴子——他啵一聲飛出來，又躲回圓台後面偷看（回到 W2）
  'feel:怕': (() => {
    /** 帽口（倒放的帽子，帽口在圖的上面）：兩隻腳從這裡伸出來 */
    const MOUTH: Vec = { x: HAT.x, y: r1(HAT.y - 0.3 * HD) }
    /** 倒過來的腿（easy 的下面那截，cut 0.72：easy 的手舉在頭上，下面那截只有短褲和腿）：轉 180 度後，短褲在圖的 v 0.3，對到帽口 */
    const LEGS: Vec = { x: MOUTH.x, y: r1(MOUTH.y - (0.3 - 0.5) * S + 1.5) }
    const ABOVE: Vec = { x: HAT.x, y: 44 }
    const PUP_ON = seat({ x: r1(DRX - 9), y: r1(DRUM_TOP + 0.8) }, PUPD)
    const legsHop = (at: number): Move[] => [
      { at, actor: 'hat', do: 'hop', amount: 4, dur: 0.3 },
      { at, actor: 'legs', do: 'hop', amount: 4, dur: 0.3 },
    ]
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        ...BACK(), ...fans(), sm('peek', { ...PEEK }), drum(),
        { id: 'legs', emoji: H('easy'), ...LEGS, size: S, float: true, half: 'bottom', cut: 0.72, pivot: 'center', hidden: true },
        hat(), bug(), pup(), bfly(),
      ],
      moves: [
        { at: 0, actor: 'legs', do: 'rotateTo', amount: 180, dur: 0 },
        // 小狗汪、蝴蝶飄過來、毛毛蟲揮手
        ps(0.1, 'puppy-bark'),
        { at: 0.1, actor: 'pup', do: 'hop', amount: 1.5, dur: 0.2 },
        ps(0.5, 'puppy'),
        ...flap(0, 6.4),
        { at: 0.1, actor: 'bf', do: 'moveTo', to: { x: 104, y: 52 }, dur: 0.6 },
        bs(0.15, 'caterpillar-wave'),
        // 他嚇得站起來發抖
        ss(0.3, 'scared'),
        { at: 0.3, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
        ...shiver('sm', 0.45, 1.0, 1.0, 0.18),
        // 一跳——倒栽蔥鑽進帽子
        ss(1.0, 'eek'),
        { at: 1.0, actor: 'sm', do: 'moveTo', to: ABOVE, dur: 0.3, ease: 'out' },
        { at: 1.05, actor: 'sm', do: 'rotateTo', amount: 180, dur: 0.3, pivot: 'center' },
        { at: 1.35, actor: 'sm', do: 'moveTo', to: { x: HAT.x, y: r1(MOUTH.y - 12) }, dur: 0.18, ease: 'in' },
        { at: 1.5, actor: 'sm', do: 'vanish', dur: 0.05 },
        { at: 1.52, actor: 'legs', do: 'pop', dur: 0.15 },
        { at: 1.52, actor: 'hat', do: 'squash', amount: 0.3, dur: 0.25 },
        // 兩隻腳在帽子外面亂踢
        ...[1.8, 2.0, 2.2, 2.4, 2.6].map((at, i): Move => ({ at, actor: 'legs', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.18 })),
        ...shiver('hat', 1.8, 3.1, 0.5, 0.3),
        // 小狗跳上圓台，聞一聞帽子
        bs(1.2, 'caterpillar'),
        { at: 2.5, actor: 'pup', do: 'moveTo', to: PUP_ON, arc: 8, dur: 0.4 },
        ps(2.95, 'puppy-sniff'),
        { at: 3.0, actor: 'pup', do: 'moveTo', to: { x: r1(PUP_ON.x + 1.5), y: PUP_ON.y }, dur: 0.3 },
        { at: 3.3, actor: 'pup', do: 'moveTo', to: PUP_ON, dur: 0.3 },
        // 帽子帶著兩隻腳一跳一跳
        ...legsHop(3.4), ...legsHop(3.8), ...legsHop(4.2),
        ps(3.65, 'puppy'),
        ...[3.65, 4.05].map((at): Move => ({ at, actor: 'pup', do: 'hop', amount: 3, dur: 0.3 })),
        // 小狗舔他的靴子——啵！飛出來
        ps(4.55, 'puppy-lick'),
        { at: 4.55, actor: 'pup', do: 'hop', amount: 2, dur: 0.2 },
        { at: 4.65, actor: 'legs', do: 'shake', amount: 1.0, dur: 0.3 },
        { at: 4.95, actor: 'legs', do: 'vanish', dur: 0.05 },
        { at: 4.95, actor: 'sm', do: 'pop', dur: 0.1 },
        { at: 4.95, actor: 'sm', do: 'moveTo', to: ABOVE, dur: 0.25, ease: 'out' },
        { at: 4.95, actor: 'sm', do: 'rotateTo', amount: -180, dur: 0.3, pivot: 'center' },
        { at: 4.95, actor: 'hat', do: 'squash', amount: -0.3, dur: 0.25 },
        { at: 5.25, actor: 'sm', do: 'moveTo', to: PEEK, arc: 4, dur: 0.35, ease: 'in' },
        ss(5.6, 'peek'),
        { at: 5.6, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        ...shiver('sm', 5.85, 6.4, 0.45, 0.2),
        { at: 6.0, actor: 'sm', do: 'moveTo', to: { x: PEEKX + 2, y: G + 1 }, dur: 0.12 },
        { at: 6.2, actor: 'sm', do: 'moveTo', to: PEEK, dur: 0.15 },
        // 小狗跳回地上坐好，蝴蝶飄回去
        ps(5.0, 'puppy'),
        { at: 5.1, actor: 'pup', do: 'moveTo', to: PUPW, arc: 6, dur: 0.45 },
        ps(5.6, 'puppy-sit'),
        ...wag(5.8, 6.4),
        { at: 5.2, actor: 'bf', do: 'moveTo', to: BFW, dur: 0.6 },
        ...flutter(5.9, 6.4),
        // 觀眾：嚇一跳、笑翻
        ...allFs(0.35, 'surprised', 0.05),
        ...allFs(1.6, ['laugh', 'giggle', 'laugh'], 0.06),
        { at: 1.7, actor: 'rex', do: 'shake', amount: 0.5, dur: 0.5 },
        ...allHop(3.45, 2.5, 0.3, 0.06),
        ...allFs(5.2, 'surprised', 0.05),
        ...allFs(5.95, 'idle', 0.06),
      ],
      fx: [
        { at: 0.35, kind: 'pop', ...overHead(PEEK, -8, 1), emoji: '😱', scale: 0.7, dur: 0.6 },
        { at: 1.05, kind: 'burst', ...overHead(PEEK, 0, -3), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 1.52, kind: 'burst', ...MOUTH, emoji: '💨', n: 3, scale: 0.6, dur: 0.45 },
        { at: 2.0, kind: 'burst', x: LEGS.x, y: r1(MOUTH.y - 12), emoji: '💦', n: 3, scale: 0.5, dur: 0.45 },
        { at: 2.95, kind: 'burst', x: r1(PUP_ON.x + 4), y: r1(PUP_ON.y - 1), emoji: '❓', n: 1, scale: 0.4, dur: 0.5 },
        { at: 3.5, kind: 'burst', ...fHead(RXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.6 },
        { at: 4.6, kind: 'burst', x: r1(LEGS.x - 1), y: r1(MOUTH.y - 10), emoji: '💕', n: 3, scale: 0.45, dur: 0.6 },
        { at: 4.95, kind: 'burst', ...MOUTH, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 5.65, kind: 'burst', x: r1(DRX - 8), y: 60, emoji: '💨', n: 3, scale: 0.5, dur: 0.4 },
        { at: 5.85, kind: 'sweat', actor: 'sm', scale: 0.6, dur: 0.55 },
      ],
      camera: [
        START_HIDE,
        frame(0.8, 0.5, { z: 2.0, c: { x: 120, y: 50 } }),
        { at: 1.52, dur: 0.25, do: 'shake', amount: 0.5 },
        frame(5.2, 0.5, HIDEF),
      ],
      cues: [
        { at: 0.1, sfx: 'hic' },
        { at: 0.3, sfx: 'laser' },
        { at: 1.0, sfx: 'slide' },
        { at: 1.52, sfx: 'plop' },
        { at: 1.9, say: '他怕了！他在帽子裡！' },
        { at: 3.4, sfx: 'tap' },
        { at: 3.8, sfx: 'tap' },
        { at: 4.2, sfx: 'tap' },
        { at: 4.55, sfx: 'splash' },
        { at: 4.95, sfx: 'poof' },
        { at: 5.6, sfx: 'plop' },
      ],
    })
  })(),

  // 他呆了！蟲在他的頭上！——他站起來嚇呆了，整個人變成灰灰的石像（圓台就像底座）；毛毛蟲跳上他的頭爬來爬去、蝴蝶停在他的鬍子上、
  // 小狗跳上圓台聞一聞；楊捷睿拿相機來幫石像拍照，閃！毛毛蟲爬到鼻子上——「哈啾！」他活過來，大家都被噴飛；他又躲回圓台後面偷看（回到 W2）
  'feel:呆': (() => {
    const HEAD = on(PEEK, 0.5, 0.17)
    const NOSE = on(PEEK, 0.42, 0.31)
    const MUST: Vec = { x: r1(NOSE.x + 1), y: r1(NOSE.y + 4) }
    const PUP_ON = seat({ x: r1(DRX - 2), y: r1(DRUM_TOP + 0.8) }, PUPD)
    const SHOT = 96
    const CAM: Vec = { x: r1(SHOT + 7), y: 64 }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...BACK(), ...fans(), sm('peek', { ...PEEK }), drum(), hat(), bug(), pup(), bfly(),
        { id: 'cam', emoji: '📷', ...CAM, size: sizeFor(9), float: true, hidden: true },
      ],
      moves: [
        // 他站起來……嚇呆了，變成石像
        ss(0.2, 'gape'),
        { at: 0.2, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        tint(0.45, STONE[0]),
        tint(0.6, STONE[1]),
        // 毛毛蟲跳上他的頭，爬來爬去
        { at: 0.5, actor: 'bug', do: 'moveTo', to: seat(HEAD, BUGD), arc: 12, dur: 0.45, ease: 'out' },
        { at: 1.2, actor: 'bug', do: 'moveTo', to: seat({ x: r1(HEAD.x - 2.5), y: r1(HEAD.y + 0.5) }, BUGD), dur: 0.4 },
        { at: 1.7, actor: 'bug', do: 'moveTo', to: seat({ x: r1(HEAD.x + 2.5), y: r1(HEAD.y + 0.5) }, BUGD), dur: 0.5 },
        { at: 2.3, actor: 'bug', do: 'moveTo', to: seat(HEAD, BUGD), dur: 0.4 },
        ...[1.2, 1.7, 2.3].map((at): Move => ({ at, actor: 'bug', do: 'squash', amount: -0.2, dur: 0.35 })),
        // 蝴蝶停在鬍子上
        ...flap(0, 1.9),
        { at: 1.4, actor: 'bf', do: 'moveTo', to: MUST, dur: 0.5 },
        { at: 1.9, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
        { at: 2.5, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' },
        { at: 3.0, actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
        { at: 3.6, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' },
        // 小狗跳上圓台聞一聞
        ps(1.8, 'puppy'),
        { at: 1.9, actor: 'pup', do: 'moveTo', to: PUP_ON, arc: 10, dur: 0.45 },
        { at: 2.4, actor: 'pup', do: 'flip' },
        ps(2.4, 'puppy-sniff'),
        { at: 2.6, actor: 'pup', do: 'moveTo', to: { x: r1(PUP_ON.x - 2), y: PUP_ON.y }, dur: 0.35 },
        { at: 3.0, actor: 'pup', do: 'moveTo', to: PUP_ON, dur: 0.35 },
        ...wag(3.4, 4.6),
        // 楊捷睿拿相機來拍照
        fs(2.2, 'yang', 'walk'),
        { at: 2.2, actor: 'yang', do: 'moveTo', to: { x: SHOT, y: gy(14) }, dur: 0.7 },
        fs(2.95, 'yang', 'reach'),
        { at: 2.95, actor: 'cam', do: 'pop', dur: 0.15 },
        { at: 3.35, actor: 'cam', do: 'squash', amount: 0.2, dur: 0.15 },
        { at: 3.35, actor: 'yang', do: 'hop', amount: 1, dur: 0.15 },
        ...allFs(3.5, ['laugh', 'happy', 'reach'], 0.04),
        { at: 3.55, actor: 'rex', do: 'shake', amount: 0.5, dur: 0.5 },
        // 毛毛蟲爬到鼻子上……哈——啾！
        { at: 3.9, actor: 'bug', do: 'moveTo', to: seat(NOSE, BUGD, 1), dur: 0.45 },
        { at: 4.35, actor: 'sm', do: 'squash', amount: -0.05, dur: 0.15 },
        { at: 4.6, actor: 'sm', do: 'squash', amount: -0.07, dur: 0.15 },
        tint(4.8, ''),
        ss(4.8, 'surprised'),
        { at: 4.8, actor: 'sm', do: 'squash', amount: 0.2, dur: 0.25 },
        // 大家都被噴飛
        { at: 4.82, actor: 'bug', do: 'moveTo', to: seat({ x: 84, y: FLOOR_Y }, BUGD), arc: 10, dur: 0.5 },
        { at: 4.82, actor: 'bug', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
        { at: 4.82, actor: 'bf', do: 'moveTo', to: { x: 100, y: 40 }, dur: 0.4, ease: 'out' },
        { at: 4.82, actor: 'bf', do: 'spin', times: 2, dur: 0.4, pivot: 'center' },
        ps(4.82, 'puppy'),
        { at: 4.85, actor: 'pup', do: 'flip' },
        { at: 4.85, actor: 'pup', do: 'moveTo', to: seat({ x: 112, y: FLOOR_Y }, PUPD), arc: 8, dur: 0.45 },
        fs(4.85, 'yang', 'fall'),
        { at: 4.85, actor: 'cam', do: 'moveTo', to: { x: 86, y: 40 }, dur: 0.4, ease: 'out' },
        { at: 4.85, actor: 'cam', do: 'spin', times: 2, dur: 0.4, pivot: 'center' },
        { at: 5.25, actor: 'cam', do: 'vanish', dur: 0.1 },
        // 他嚇一跳，又躲回去
        ss(5.25, 'eek'),
        { at: 5.25, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
        ss(5.6, 'peek'),
        { at: 5.6, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        ...shiver('sm', 5.9, 6.4, 0.4, 0.4),
        // 偷偷探頭看一眼大家有沒有回來，又縮回去
        { at: 6.45, actor: 'sm', do: 'moveTo', to: { x: r1(PEEKX - 2), y: r1(G - 2) }, dur: 0.15 },
        { at: 6.75, actor: 'sm', do: 'moveTo', to: PEEK, dur: 0.15 },
        { at: 6.75, actor: 'sm', do: 'shake', amount: 0.6, dur: 0.25 },
        // 大家回到原位
        ...crawl(5.4, 84, 98, 4, 0.3),
        { at: 5.3, actor: 'bf', do: 'moveTo', to: BFW, dur: 0.7 },
        ...flap(4.8, 7.0),
        ...flutter(6.1, 7.0),
        ...trot(5.4, seat({ x: 112, y: FLOOR_Y }, PUPD), PUPW, 5, 0.17),
        ps(6.3, 'puppy-sit'),
        ...wag(6.4, 7.0),
        fs(5.6, 'yang', 'walk'),
        { at: 5.6, actor: 'yang', do: 'flip' },
        { at: 5.6, actor: 'yang', do: 'moveTo', to: { x: YXX, y: gy(14) }, dur: 0.75 },
        { at: 6.35, actor: 'yang', do: 'flip' },
        fs(6.35, 'yang', 'idle'),
        ...allFs(5.0, ['surprised', 'surprised'], 0.04).slice(0, 2),
        fs(6.3, 'rex', 'idle'),
        fs(6.35, 'bunny', 'idle'),
      ],
      fx: [
        { at: 0.45, kind: 'burst', ...overHead(PEEK, 0, 4), emoji: '💨', n: 4, scale: 0.5, dur: 0.4 },
        { at: 0.7, kind: 'pop', ...overHead(PEEK, -12, 6), emoji: '🗿', scale: 0.7, dur: 0.9 },
        { at: 3.0, kind: 'pop', x: r1(SHOT + 4), y: 54, emoji: '😆', scale: 0.5, dur: 0.5 },
        { at: 3.35, kind: 'burst', ...CAM, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: 4.4, kind: 'pop', ...overHead(PEEK, -12, 6), emoji: '🤧', scale: 0.6, dur: 0.5 },
        { at: 4.8, kind: 'burst', ...on(PEEK, 0.15, 0.38), emoji: '💨', n: 4, scale: 1.0, dur: 0.5 },
        { at: 4.8, kind: 'burst', ...on(PEEK, 0.2, 0.4), emoji: '💦', n: 5, scale: 0.6, dur: 0.5 },
        { at: 5.0, kind: 'dizzy', actor: 'yang', dur: 0.6 },
      ],
      lights: [{ at: 3.35, dur: 0.08, level: -0.45 }, { at: 3.45, dur: 0.3, level: 0 }],
      camera: [
        START_HIDE,
        frame(0.1, 0.4, { z: 1.75, c: { x: 110, y: 52 } }),
        frame(2.2, 0.6, { z: 1.45, c: { x: 104, y: 53 } }),
        { at: 3.35, dur: 0.25, do: 'punch', amount: 0.04 },
        { at: 4.8, dur: 0.35, do: 'shake', amount: 1.0 },
        frame(5.3, 0.5, HIDEF),
      ],
      cues: [
        { at: 0.2, sfx: 'blip' },
        { at: 0.45, sfx: 'crack' },
        { at: 0.5, sfx: 'boing' },
        { at: 1.0, say: '他呆了！蟲在他的頭上！' },
        { at: 2.0, sfx: 'boing' },
        { at: 3.35, sfx: 'tap' },
        { at: 4.4, sfx: 'achoo' },
        { at: 5.25, sfx: 'slide' },
      ],
    })
  })(),

  // 他不怕小的了！大家拍手！——小狗跳上他的指尖坐好、毛毛蟲爬到小狗頭上、蝴蝶停在最上面；他用一根手指把三個小東西輕輕舉高，
  // 搖搖晃晃，大家拍手；再輕輕放回地上，雙手秀二頭肌亮相
  end: (() => {
    const P2: Vec = { x: 94, y: G }
    const F1 = on(P2, 0.05, 0.465)
    /** point 的指尖在 u 0.15、v 0.23 */
    const F2 = on(P2, 0.15, 0.23)
    /** 疊在指尖上：小狗坐在指尖、毛毛蟲在小狗頭上、蝴蝶在最上面 */
    const stack = (f: Vec) => ({
      pup: seat({ x: r1(f.x + 0.5), y: r1(f.y + 0.5) }, PUPD),
      bug: seat({ x: r1(f.x + 0.5), y: r1(f.y - 0.8 * PUPD + 0.5) }, BUGD),
      bf: { x: r1(f.x + 0.5), y: r1(f.y - 0.8 * PUPD - 0.55 * BUGD - 3.5) },
    })
    const S1 = stack(F1)
    const S2 = stack(F2)
    const moveStack = (at: number, s: typeof S1, dur: number): Move[] => [
      { at, actor: 'pup', do: 'moveTo', to: s.pup, dur },
      { at, actor: 'bug', do: 'moveTo', to: s.bug, dur },
      { at, actor: 'bf', do: 'moveTo', to: s.bf, dur },
    ]
    const tiltStack = (at: number, amount: number): Move[] => ['pup', 'bug', 'bf'].map((id): Move => ({ at, actor: id, do: 'tilt', amount, dur: 0.35 }))
    const DOWN = { pup: seat({ x: 74, y: FLOOR_Y }, PUPD), bug: seat({ x: 82, y: FLOOR_Y }, BUGD), bf: { x: 70, y: 46 } }
    return scene({
      duration: 6.5,
      bg: BG,
      actors: [
        ...BACK(), ...fans(), sm('poke', { ...P2 }), drum(), hat(),
        bug({ emoji: 'prop:caterpillar-wave', ...seat(F1, BUGD) }), pup('puppy-sit', { ...seat({ x: 74, y: FLOOR_Y }, PUPD) }), bfly({ x: 70, y: 48 }),
      ],
      moves: [
        // 一個一個疊上指尖
        { at: 0.2, actor: 'pup', do: 'moveTo', to: S1.pup, arc: 6, dur: 0.4 },
        { at: 0.2, actor: 'bug', do: 'moveTo', to: S1.bug, arc: 3, dur: 0.4 },
        ps(0.6, 'puppy-sit'),
        bs(0.6, 'caterpillar'),
        ...flap(0, 6.5),
        { at: 0.7, actor: 'bf', do: 'moveTo', to: S1.bf, dur: 0.4 },
        { at: 0.7, actor: 'sm', do: 'squash', amount: 0.04, dur: 0.2 },
        // 輕輕舉高
        ss(1.2, 'point'),
        ...moveStack(1.2, S2, 0.12),
        { at: 1.35, actor: 'sm', do: 'hop', amount: 1, dur: 0.2 },
        bs(1.6, 'caterpillar-wave'),
        // 搖搖晃晃
        ...tiltStack(2.3, 6), ...tiltStack(2.9, -6), ...tiltStack(3.5, 5),
        { at: 2.3, actor: 'sm', do: 'tilt', amount: 3, dur: 0.35 },
        { at: 2.9, actor: 'sm', do: 'tilt', amount: -3, dur: 0.35 },
        ...wag(1.6, 2.2),
        // 大家拍手
        ...allFs(1.3, 'surprised', 0.05),
        ...allFs(1.8, 'happy', 0.06),
        ...allHop(1.85, 3, 0.3, 0.06),
        ...allHop(2.45, 3, 0.3, 0.06),
        ...allHop(3.05, 3, 0.3, 0.06),
        // 再輕輕放回地上
        ss(4.0, 'poke'),
        ...moveStack(4.0, S1, 0.12),
        { at: 4.4, actor: 'pup', do: 'moveTo', to: DOWN.pup, arc: 5, dur: 0.4 },
        { at: 4.45, actor: 'bug', do: 'moveTo', to: DOWN.bug, arc: 5, dur: 0.4 },
        { at: 4.5, actor: 'bf', do: 'moveTo', to: DOWN.bf, dur: 0.45 },
        ...wag(4.9, 6.4),
        ...flutter(5.0, 6.4),
        // 雙手秀二頭肌亮相
        ss(5.0, 'show'),
        { at: 5.0, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
        { at: 5.7, actor: 'sm', do: 'tilt', amount: -4, dur: 0.35 },
        ...allHop(5.1, 3, 0.3, 0.06),
        ...allFs(5.9, 'idle', 0.06),
        { at: 6.1, actor: 'bug', do: 'tilt', amount: 10, dur: 0.3 },
      ],
      fx: [
        { at: 0.6, kind: 'burst', x: F1.x, y: r1(F1.y - 6), emoji: '✨', n: 3, scale: 0.4, dur: 0.5 },
        { at: 1.25, kind: 'burst', x: F2.x, y: r1(S2.bf.y - 4), emoji: '✨', n: 5, scale: 0.5, dur: 0.6 },
        { at: 1.9, kind: 'burst', ...fHead(BXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 2.5, kind: 'burst', ...fHead(RXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 3.1, kind: 'burst', ...fHead(YXX, -2), emoji: '👏', n: 3, scale: 0.6, dur: 0.7 },
        { at: 3.6, kind: 'burst', ...fHead(BXX, -4), emoji: '🎉', n: 3, scale: 0.6, dur: 0.7 },
        { at: 5.05, kind: 'burst', ...overHead(P2, 0, 2), emoji: '⭐', n: 5, scale: 0.6, dur: 0.7 },
      ],
      camera: [frame(-0.3, 0, { z: 1.45, c: { x: 86, y: 54 } }), frame(1.0, 0.6, { z: 1.6, c: { x: 82, y: 48 } }), frame(4.0, 0.6, { z: 1.35, c: { x: 84, y: 52 } })],
      cues: [
        { at: 0.2, sfx: 'boing' },
        { at: 0.7, sfx: 'blip' },
        { at: 1.2, sfx: 'whoosh' },
        { at: 1.5, say: '他不怕小的了！大家拍手！' },
        { at: 1.9, sfx: 'cheer' },
        { at: 2.3, sfx: 'tap' },
        { at: 4.4, sfx: 'plop' },
        { at: 5.0, sfx: 'cheer' },
      ],
    })
  })(),

  // 大獅子也怕小蟲！——開場那隻大獅子又從右邊走進來，對著小東西大吼；毛毛蟲對牠揮揮手、小狗汪一聲——獅子嚇得縮成一團，
  // 一跳跳到大力士的光頭上發抖；大力士哈哈大笑，獅子越抖越厲害；最後他頂著獅子秀二頭肌
  last: (() => {
    const P2: Vec = { x: 94, y: G }
    /** 頭頂（idle、laugh、show 差不多在 u 0.52、v 0.15） */
    const TOPHEAD = on(P2, 0.52, 0.16)
    const ONHEAD = lionOn(TOPHEAD.x, TOPHEAD.y + 0.6)
    const FINGER = on(P2, 0.05, 0.465)
    /** point 的指尖：舉到獅子面前 */
    const FINGER2 = on(P2, 0.15, 0.23)
    /** 獅子吊在他頭上那串三角旗的繩子上（lion-scared 的頂在 v 0.258） */
    const HANG: Vec = { x: 112, y: r1(ROPE_Y - 2 + (0.5 - 0.258) * LS) }
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...BACK(), ...fans(), sm('show', { ...P2 }), drum(), hat(),
        bug({ emoji: 'prop:caterpillar-wave', ...seat({ x: 82, y: FLOOR_Y }, BUGD) }), pup('puppy-sit', { ...seat({ x: 74, y: FLOOR_Y }, PUPD) }), bfly({ x: 70, y: 46 }),
        lion(),
      ],
      moves: [
        ...flap(0, 7.0),
        ...flutter(0.2, 1.4),
        // 大獅子走進來
        { at: 0.15, actor: 'lion', do: 'enter', from: { x: 180, y: LG }, dur: 0.01 },
        { at: 0.17, actor: 'lion', do: 'moveTo', to: { x: 126, y: LG }, dur: 0.75, ease: 'out' },
        ss(0.4, 'idle'),
        ...allFs(0.5, 'surprised', 0.05),
        // 吼——！
        ls(1.0, 'lion-roar'),
        { at: 1.0, actor: 'lion', do: 'squash', amount: -0.12, dur: 0.3 },
        { at: 1.05, actor: 'lion', do: 'shake', amount: 0.6, dur: 0.4 },
        ...allFs(1.05, ['duck', 'duck', 'scared'], 0.05),
        ss(1.1, 'smug'),
        // 毛毛蟲揮揮手、小狗汪
        { at: 1.45, actor: 'bug', do: 'hop', amount: 2, dur: 0.25 },
        { at: 1.6, actor: 'bug', do: 'tilt', amount: 12, dur: 0.3 },
        ps(1.55, 'puppy-bark'),
        { at: 1.55, actor: 'pup', do: 'hop', amount: 1.5, dur: 0.2 },
        ps(1.9, 'puppy-sit'),
        // 獅子嚇得縮成一團，跳到他的頭上
        ls(1.75, 'lion-scared'),
        { at: 1.75, actor: 'lion', do: 'shake', amount: 0.8, dur: 0.2 },
        { at: 1.95, actor: 'lion', do: 'moveTo', to: ONHEAD, arc: 10, dur: 0.4, ease: 'out' },
        ss(2.0, 'surprised'),
        { at: 2.35, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.25 },
        ...shiver('lion', 2.5, 7.0, 0.5, 0.3),
        // 大力士哈哈大笑
        ss(2.8, 'laugh'),
        ...[2.85, 3.25].map((at): Move => ({ at, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.3 })),
        ...allFs(2.9, ['laugh', 'laugh', 'giggle'], 0.06),
        ...allHop(3.0, 2.5, 0.3, 0.08),
        ...flutter(2.0, 7.0),
        ...wag(2.0, 7.0),
        // 毛毛蟲往他腳邊拱一步——獅子嚇得再縮一截
        bs(3.4, 'caterpillar'),
        ...crawl(3.4, 82, 86, 1, 0.3),
        { at: 3.55, actor: 'lion', do: 'hop', amount: 3, dur: 0.25 },
        { at: 3.55, actor: 'lion', do: 'squash', amount: 0.2, dur: 0.5 },
        // 他伸一根手指，毛毛蟲爬上來；舉到獅子面前
        ss(3.95, 'poke'),
        { at: 4.0, actor: 'bug', do: 'moveTo', to: seat(FINGER, BUGD), arc: 6, dur: 0.4 },
        ss(4.55, 'point'),
        { at: 4.55, actor: 'bug', do: 'moveTo', to: seat(FINGER2, BUGD), dur: 0.15 },
        bs(4.7, 'caterpillar-wave'),
        { at: 4.7, actor: 'bug', do: 'hop', amount: 1.5, dur: 0.2 },
        // 獅子一跳，跳到三角旗的繩子上吊著發抖
        { at: 4.9, actor: 'lion', do: 'shake', amount: 1.0, dur: 0.15 },
        { at: 5.05, actor: 'lion', do: 'moveTo', to: HANG, arc: 6, dur: 0.4, ease: 'out' },
        { at: 5.05, actor: 'sm', do: 'squash', amount: -0.1, dur: 0.2 },
        { at: 5.45, actor: 'bunt', do: 'squash', amount: 0.25, dur: 0.3 },
        { at: 5.5, actor: 'bunt', do: 'shake', amount: 0.6, dur: 0.4 },
        // 大家笑翻（毛毛蟲先從指尖跳回地上）
        { at: 5.4, actor: 'bug', do: 'moveTo', to: seat({ x: 84, y: FLOOR_Y }, BUGD), arc: 6, dur: 0.35 },
        ss(5.5, 'laugh'),
        ...[5.55, 6.0, 6.45].map((at): Move => ({ at, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.35 })),
        ...allFs(5.55, ['laugh', 'laugh', 'laugh'], 0.06),
        ...allHop(5.6, 3, 0.3, 0.08),
        ...allHop(6.3, 2.5, 0.3, 0.08),
        { at: 6.2, actor: 'bug', do: 'tilt', amount: 12, dur: 0.3 },
        { at: 6.6, actor: 'bug', do: 'tilt', amount: -12, dur: 0.3 },
        ...[6.1, 6.6].map((at): Move => ({ at, actor: 'bunt', do: 'shake', amount: 0.4, dur: 0.3 })),
      ],
      fx: [
        { at: 1.0, kind: 'burst', x: 108, y: 56, emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
        { at: 1.1, kind: 'burst', ...fHead(BXX, -3), emoji: '😱', n: 3, scale: 0.5, dur: 0.6 },
        { at: 1.5, kind: 'pop', x: 84, y: 66, emoji: '👋', scale: 0.5, dur: 0.6 },
        { at: 1.8, kind: 'burst', x: 128, y: 44, emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 2.35, kind: 'burst', ...overHead(P2, 2, -2), emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.9, kind: 'burst', x: 80, y: 46, emoji: '🤣', n: 3, scale: 0.6, dur: 0.7 },
        { at: 3.2, kind: 'burst', x: 112, y: 22, emoji: '💦', n: 3, scale: 0.5, dur: 0.5 },
        { at: 3.6, kind: 'burst', x: 112, y: 22, emoji: '💦', n: 4, scale: 0.5, dur: 0.5 },
        { at: 4.75, kind: 'pop', x: r1(FINGER2.x - 5), y: r1(FINGER2.y - 6), emoji: '👋', scale: 0.5, dur: 0.5 },
        { at: 4.9, kind: 'burst', x: 104, y: 22, emoji: '‼️', n: 1, scale: 0.6, dur: 0.4 },
        { at: 5.5, kind: 'burst', x: HANG.x, y: r1(HANG.y + 10), emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
        { at: 5.6, kind: 'burst', x: 70, y: 44, emoji: '🤣', n: 3, scale: 0.6, dur: 0.7 },
        { at: 6.3, kind: 'burst', x: HANG.x, y: r1(HANG.y + 10), emoji: '💦', n: 3, scale: 0.5, dur: 0.5 },
        { at: 6.4, kind: 'burst', ...fHead(BXX, -2), emoji: '😆', n: 2, scale: 0.5, dur: 0.5 },
      ],
      camera: [
        frame(-0.3, 0, { z: 1.35, c: { x: 84, y: 50 } }),
        frame(0.2, 0.6, { z: 1.3, c: { x: 98, y: 50 } }),
        { at: 1.0, dur: 0.4, do: 'shake', amount: 0.9 },
        { at: 1.4, dur: 0.6, do: 'punch', amount: 0.3, to: { x: 84, y: 72 } },
        frame(2.1, 0.6, { z: 1.4, c: { x: 88, y: 50 } }),
        { at: 2.35, dur: 0.3, do: 'shake', amount: 0.8 },
      ],
      cues: [
        { at: 0.2, sfx: 'tap' },
        { at: 1.0, sfx: 'rumble' },
        { at: 1.5, sfx: 'blip' },
        { at: 1.55, sfx: 'hic' },
        { at: 1.75, sfx: 'slide' },
        { at: 2.35, sfx: 'bonk' },
        { at: 2.4, say: '大獅子也怕小蟲！' },
        { at: 2.9, sfx: 'bubble' },
        { at: 3.9, sfx: 'blip' },
        { at: 4.8, sfx: 'cheer' },
        { at: 5.7, sfx: 'bubble' },
      ],
    })
  })(),
}

export default scenes
