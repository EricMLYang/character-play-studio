import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Ease, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 小機器人好餓：小機器人（hero:bot）第一次主演。白天暖黃的廚房（room）：桌子在左、他站在中間偏右，右邊畫面外一扇紅門（豹那段鏡頭退遠才看得到）；
// 左上牆角的燕子窩只在燕那段出現（鏡頭帶過去時從畫面外推進來）。
//
// 小機器人沒電了。他好餓：門打開，他從門口走進來，越走越慢；頭上的電池閃兩下、變紅，他垂頭彎腰；摸著扁扁的肚子咕嚕叫，
//   看見桌子，眼睛發亮流口水（W1）。
// 他吃＿（全部都要；東西都先咚一聲掉到桌上亮相，他的伸縮手臂再一節一節伸過去夾住、拉回來、一口吞下；三段都從 W1 開始、回到 W1）：
//   餅：一張熱騰騰的蔥油餅；吞下去臉漲紅、噴眼淚、跳腳，頭頂冒白煙——砰！頭被蒸氣頂起來，接著一根彈簧飛到半空，
//     脖子噴白煙，頭在彈簧上晃三下，咚地縮回去；他笑一笑，又流口水。
//   球：一顆足球彈到桌上；吞下去，看得到球在肚子裡上下彈（咚咚咚），他嚇一跳；接著跟著球一下比一下跳得高，
//     打一個嗝，球從嘴裡飛出去彈出畫面；他坐地頭暈，爬起來又流口水。
//   書：一本打開的書啪地掉到桌上；吞下去眼睛一亮、鼓起臉——嘴巴像印表機一樣一張一張噴出紙，越噴越快，紙飛得到處都是，
//     最後一張貼在他的臉上；他甩掉那張紙，張大嘴把紙全部吸回去，打一個嗝，又流口水。
// 他吃太多了！他的頭怪怪的：他一屁股坐下，肚子撐得圓圓的，打嗝；站起來——當機：螢幕變雜訊、大問號，頭上冒煙，
//   漩渦眼坐下、天線冒火花；手臂自己伸出去想摸胸前的燈，卻抓到天線（滋！），最後歪著頭定住、還在冒煙（W2）。
// 他摸一摸燈，開機了：伸縮手臂彎回來碰胸前的藍燈，第一次燈暗、頭垂下去，第二次白光一閃、眼睛亮起來，開心跳起來；
//   光從胸燈跑上天線，「嗶」，他低頭看看自己的身體（W3）。
// 機器人變＿（都可以，三個結局各一張貼紙）：砰！一團白煙，煙散開——他的方頭接在那個動物的身上（先停在原地亮相半秒多）：
//   豹：豹的身體、他的頭；蹲低，衝刺！在廚房裡來回跑，一趟比一趟快，最後煞不住，方頭咚地打在門上（💥、星星、門晃），
//     彈回來坐著頭暈。
//   蛙：蛙的身體、他的頭；一隻蒼蠅飛進來在左上繞，他蹲低一跳，舌頭一伸把蒼蠅黏回嘴裡吞下；落地打嗝，開心地跳。
//   燕：燕子的身體、他的頭；拍翅膀飛起來繞一圈，飛進左上的燕子窩，擠在三隻小燕子中間；小燕子跳起來對他叫，燕子媽媽回來嚇一跳。
// 聲音：門 tap、沒電 deflate、肚子 rumble、東西掉到桌上 plop／boing、伸手臂 whoosh、夾住 clink、吞 gulp、
//   餃子 hic／poof／boing、球 boing／tap／hic、紙 whoosh／slide、當機 blip、打頭 bonk、開機 blip／cheer、變身 poof、
//   豹 whoosh／bonk、蛙 boing／slide／gulp／hic、燕子 whoosh／blip。
//
// 站位（接戲靠這幾個數字）：小機器人 size S 44（不放大），站在 BX，朝左（看著桌子）；鏡頭 CW 推近 1.6 倍，他佔畫面高六成。
// W1（等「他吃＿」，三段吃的戲的開頭與結尾）：他 drool 站在 BX；桌上空的；鏡頭 CW。
// W2（他的頭怪怪的＝打頭的開頭）：他 glitch 站在 BX、往右歪 TILT 度。
// W3（等「機器人變＿」）：他 bow（低頭看自己的身體）站在 BX。
// 變身以後的頭（他的姿勢圖只畫脖子以上：half 'top'）和動物的身體都畫在最上層（top：引擎不幫他們加步伐、小動作，兩塊才不會錯開），
//   一起移動（Chim 類別）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 白天暖黃的廚房 */
const BG = { top: '#FFE2B0', bottom: '#FFF4DC', floor: '#C79B6E', scenery: 'room' as const }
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
  lights: NonNullable<Clip['lights']> = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues), lights: by(this.lights) }
  }
}

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 廚房：桌子與他；他佔畫面高六成 */
const CW: Frame = { z: 1.6, c: { x: 72, y: 50 } }
/** 吃下去那一刻：他的臉和手上的東西 */
const EATF: Frame = { z: 1.9, c: { x: 78, y: 50 } }

// —— 圖上 (u, v) 那一點在舞台上的位置（地上的角色：畫布的 v 0.92 對到腳底 77）
const onGround = (x: number, size: number, u: number, v: number, flip = false): Vec => {
  const e = eff(size)
  return { x: r1(x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(77 + (v - 0.92) * e) }
}
/** 一般角色（中心在 p）圖上 (u, v) 那一點 */
const onActor = (p: Vec, size: number, u: number, v: number, flip = false): Vec => {
  const e = eff(size)
  return { x: r1(p.x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(p.y + (v - 0.5) * e) }
}

// —— 小機器人：朝左
const S = 44
const BY = gy(S)
const BX = 88
const BOT = (pose: string) => `hero:bot/${pose}`
const bot = (pose: string, x = BX, more: Partial<Actor> = {}): Actor => ({ id: 'bot', emoji: BOT(pose), x, y: BY, size: S, ...more })
const bs = (at: number, pose: string): Move => ({ at, actor: 'bot', do: 'swap', emoji: BOT(pose) })
/** 嘴（eat 的嘴邊，吃東西放這裡）、肚子（胸口的藍燈下面）、頭頂（天線上面）、螢幕臉的中心 */
const MOUTH = onGround(BX, S, 0.3, 0.44)
const BELLY = onGround(BX, S, 0.47, 0.72)
const FACE = onGround(BX, S, 0.46, 0.32)
const ANTENNA = onGround(BX, S, 0.57, 0.06)
/** 當機時往右歪 */
const TILT = 6

// —— 伸縮手臂（extend：手臂在圖的 v 0.66 橫著伸到 u 0.08 的夾子）。
// 把 extend 從正中間切開：身體那半（右）留在原地，夾子那半（左）往東西那裡移，中間接一根有環節的伸縮管
const ARM_V = 0.66
const CLAW: [number, number] = [0.08, 0.64]
const ARM_COLOR = '#8E8692'
const claw = (): Actor => ({ id: 'claw', emoji: BOT('extend'), x: BX, y: BY, size: S, half: 'left', hidden: true })

// —— 桌子（左邊）與桌上的東西
const TS = 34
const TX = 50
const table = (): Actor => ({ id: 'table', emoji: 'prop:table', x: TX, y: gy(TS), size: TS })
/** 桌面（圖的 v 0.2） */
const TOP_Y = onGround(TX, TS, 0.5, 0.2).y
/** 東西放在桌上（size 是它的大小）：中心 */
const onTable = (size: number): Vec => ({ x: TX, y: r1(TOP_Y - 0.45 * eff(size)) })
const item = (emoji: string, size: number): Actor => ({ id: 'item', emoji, x: TX, y: -20, size, float: true, pivot: 'center', hidden: true })

// —— 門（右邊，平常在畫面外）
const DS = 48
const DX = 142
const door = (): Actor => ({ id: 'door', emoji: 'prop:door-frame', x: DX, y: gy(DS), size: DS })

// —— 燕子窩（左上牆上）：窩本身與窩的前緣（前緣蓋住鑽進窩裡的他）。都畫在最上層
const NS = 54
const NEST: Vec = { x: 42, y: 30 }
const nest = (): Actor => ({ id: 'nest', emoji: 'prop:swallow-nest', ...NEST, size: NS, float: true, hidden: true })

/** 燕子窩的前緣（只畫碗的下半）：放在陣列最後面，鑽進窩裡的他才會被蓋住下巴 */
const nestFront = (): Actor => ({ id: 'nestF', emoji: 'prop:swallow-nest', ...NEST, size: NS, float: true, half: 'bottom', cut: 0.62, top: true, hidden: true })
/** 每一段都有的：門、桌子 */
const room = (): Actor[] => [door(), table()]

/** 頭上冒一團白煙 */
const steam = (b: Bag, at: number, p: Vec, scale = 0.9) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
}
/** 砰！一大團白煙蓋住換圖的那一格 */
const poof = (b: Bag, at: number, p: Vec, scale = 3.4) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.f({ at: r2(at + 0.02), kind: 'burst', x: p.x, y: p.y, emoji: '✨', n: 7, scale: 1.1, dur: 0.55 })
  b.s(at, 'poof')
}

/**
 * 東西掉到桌上（first：在空的桌上完整亮相），他眼睛一亮；伸縮手臂伸過去夾住、拉回來，一口吞下。
 * 回傳吞下去的時間
 */
const dropOnTable = (b: Bag, at: number, size: number, sfx: 'plop' | 'boing' | 'bonk' = 'plop') => {
  const ON_TABLE = onTable(size)
  b.m({ at, actor: 'item', do: 'pop', dur: 0.01 }, { at, actor: 'item', do: 'moveTo', to: ON_TABLE, dur: 0.3, ease: 'in' })
  const land = r2(at + 0.3)
  b.m({ at: land, actor: 'item', do: 'squash', amount: 0.25, dur: 0.2 }, { at: land, actor: 'table', do: 'squash', amount: 0.05, dur: 0.2 })
  b.f({ at: land, kind: 'burst', x: ON_TABLE.x, y: r1(ON_TABLE.y - 2), emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
  b.s(land, sfx)
  // 他看到了：眼睛發亮跳一下
  b.m({ at: r2(land + 0.1), actor: 'bot', do: 'hop', amount: 2.5, dur: 0.22 })
  b.f({ at: r2(land + 0.1), kind: 'pop', actor: 'bot', emoji: '❗', scale: 0.8, dur: 0.4, dx: 4 })
  return land
}
/** eat 的手上畫了一塊餅乾：吃的東西蓋在餅乾上，吞下去的那一刻跟換姿勢同時消失 */
const COOKIE = onGround(BX, S, 0.27, 0.48)
const grabAndEat = (b: Bag, t0: number, size: number, after: string, chews = 2) => {
  const ON_TABLE = onTable(size)
  const home = onGround(BX, S, ...CLAW)
  const grip: Vec = { x: r1(ON_TABLE.x + 2.5), y: ON_TABLE.y }
  const out: Vec = { x: r1(BX + grip.x - home.x), y: r1(BY + grip.y - home.y) }
  const armDy = r1((ARM_V - 0.5) * S)
  const hold = (p: Vec): Vec => ({ x: r1(p.x - BX + home.x - 2.5), y: r1(p.y - BY + home.y) })
  // 伸出去
  b.m({ at: t0, actor: 'bot', do: 'swap', emoji: BOT('extend'), half: 'right' })
  b.m({ at: t0, actor: 'claw', do: 'pop', dur: 0.01 }, { at: t0, actor: 'claw', do: 'moveTo', to: out, dur: 0.28, ease: 'out' })
  b.s(t0, 'whoosh')
  const GRIP = r2(t0 + 0.3)
  b.m({ at: GRIP, actor: 'item', do: 'squash', amount: 0.2, dur: 0.15 })
  b.s(GRIP, 'clink')
  // 拉回來
  const BACK = r2(t0 + 0.42)
  b.m({ at: BACK, actor: 'claw', do: 'moveTo', to: { x: BX, y: BY }, dur: 0.26, ease: 'in' }, { at: BACK, actor: 'item', do: 'moveTo', to: hold({ x: BX, y: BY }), dur: 0.26, ease: 'in' })
  const IN = r2(BACK + 0.26)
  b.f({ at: t0, dur: r2(IN - t0), kind: 'tube', actor: 'claw', dx: 0, dy: armDy, to: { x: BX, y: r1(BY + armDy) }, color: ARM_COLOR, width: 2.4, n: 2.2 })
  // 塞進嘴裡，嚼兩下，吞下
  b.m({ at: IN, actor: 'claw', do: 'vanish', dur: 0.01 }, { at: IN, actor: 'bot', do: 'swap', emoji: BOT('eat'), half: 'whole' })
  b.m({ at: IN, actor: 'item', do: 'moveTo', to: COOKIE, dur: 0.1 }, { at: IN, actor: 'item', do: 'scaleTo', amount: r2(10 / eff(size)), dur: 0.1 })
  for (const at of [r2(IN + 0.14), r2(IN + 0.3)].slice(0, chews)) b.m({ at, actor: 'bot', do: 'squash', amount: 0.08, dur: 0.14 }, { at, actor: 'item', do: 'squash', amount: 0.15, dur: 0.14 })
  b.s(r2(IN + 0.14), 'tap')
  const GULP = r2(IN + (chews > 1 ? 0.44 : 0.26))
  b.m({ at: GULP, actor: 'item', do: 'vanish', dur: 0.01 }, bs(GULP, after), { at: GULP, actor: 'bot', do: 'squash', amount: 0.12, dur: 0.25 })
  b.s(GULP, 'gulp')
  return GULP
}
/** 回到 W1：眼睛發亮流口水，等下一個 */
const toW1 = (b: Bag, at: number) => {
  b.m(bs(at, 'drool'), { at, actor: 'bot', do: 'hop', amount: 2, dur: 0.22 })
  b.f({ at: r2(at + 0.05), kind: 'burst', x: r1(FACE.x - 6), y: r1(FACE.y - 6), emoji: '✨', n: 3, scale: 0.5, dur: 0.4 })
}

// —— 變身：他的頭（姿勢圖只畫脖子以上）接在動物身上
/** 每個姿勢的脖子（頭的下緣）在圖上的位置：cut 是切口的 v，u 是脖子的中心 */
const NECK: Record<string, { cut: number; u: number }> = {
  idle: { cut: 0.585, u: 0.49 },
  surprised: { cut: 0.59, u: 0.49 },
  laugh: { cut: 0.585, u: 0.5 },
  smug: { cut: 0.585, u: 0.5 },
  dizzy: { cut: 0.62, u: 0.49 },
  angry: { cut: 0.585, u: 0.5 },
}
type Body = { emoji: string; size: number; float?: boolean; neck: [number, number] }
/** 動物的身體：neck 是他的脖子要接在動物圖上的哪一點（頭蓋住動物的頭） */
const LEO: Body = { emoji: 'prop:leopard-run', size: 56, neck: [0.3, 0.78] }
const LEO_DIZZY: Body = { emoji: 'prop:leopard-dizzy', size: 44, neck: [0.32, 0.6] }
const FROG: Body = { emoji: 'prop:frog', size: 36, neck: [0.52, 0.66] }
const FROG_JUMP: Body = { emoji: 'prop:frog-jump', size: 40, neck: [0.36, 0.63] }
const SWAL: Body = { emoji: 'prop:swallow', size: 46, float: true, neck: [0.14, 0.72] }
const SWAL2: Body = { emoji: 'prop:swallow-carry', size: 46, float: true, neck: [0.14, 0.72] }

class Chim {
  body: Body
  pose: string
  p: Vec
  flip: boolean
  /** 宣告的大小（換動物的圖時大小不能換，用 scaleTo：k 是現在的倍率） */
  readonly D: number
  k = 1
  constructor(body: Body, pose: string, p: Vec, flip = false) { this.body = body; this.pose = pose; this.p = { ...p }; this.flip = flip; this.D = body.size }
  /** 站在地上時的 y（地上的動物以腳底為準縮放：y 跟著宣告的大小） */
  ground() { return gy(this.D) }
  /** 動物圖上 (u, v) 那一點 */
  at(u: number, v: number, p = this.p, k = this.k, flip = this.flip): Vec {
    const sz = this.D * k
    const x = p.x + (flip ? 0.5 - u : u - 0.5) * sz
    const y = this.body.float ? p.y + (v - 0.5) * sz : p.y + 0.42 * this.D + (v - 0.92) * sz
    return { x: r1(x), y: r1(y) }
  }
  /** 頭的位置（脖子對到動物身上的 neck） */
  headAt(p = this.p): Vec {
    const n = this.at(this.body.neck[0], this.body.neck[1], p)
    const k = NECK[this.pose] ?? NECK.idle
    return { x: r1(n.x - (this.flip ? 0.5 - k.u : k.u - 0.5) * S), y: r1(n.y - (k.cut - 0.5) * S) }
  }
  actors(hidden = true): Actor[] {
    const k = NECK[this.pose] ?? NECK.idle
    return [
      { id: 'an', emoji: this.body.emoji, ...this.p, size: this.D, float: this.body.float, flip: this.flip, top: true, hidden },
      { id: 'hd', emoji: BOT(this.pose), ...this.headAt(), size: S, half: 'top', cut: k.cut, flip: this.flip, float: true, top: true, hidden },
    ]
  }
  show(b: Bag, at: number) { b.m({ at, actor: 'an', do: 'pop', dur: 0.01 }, { at, actor: 'hd', do: 'pop', dur: 0.01 }) }
  hide(b: Bag, at: number) { b.m({ at, actor: 'an', do: 'vanish', dur: 0.01 }, { at, actor: 'hd', do: 'vanish', dur: 0.01 }) }
  go(b: Bag, at: number, dur: number, p: Vec, ease: Ease = 'inOut', arc?: number) {
    this.p = { ...p }
    b.m({ at, actor: 'an', do: 'moveTo', to: p, dur, ease, ...(arc ? { arc } : {}) }, { at, actor: 'hd', do: 'moveTo', to: this.headAt(), dur, ease, ...(arc ? { arc } : {}) })
  }
  hop(b: Bag, at: number, amount: number, dur: number) { b.m({ at, actor: 'an', do: 'hop', amount, dur }, { at, actor: 'hd', do: 'hop', amount, dur }) }
  /** 頭換表情（脖子位置不一樣時一起挪） */
  face(b: Bag, at: number, pose: string) {
    this.pose = pose
    const k = NECK[pose] ?? NECK.idle
    b.m({ at, actor: 'hd', do: 'swap', emoji: BOT(pose), half: 'top', cut: k.cut }, { at, actor: 'hd', do: 'moveTo', to: this.headAt(), dur: 0.01 })
  }
  /** 換動物的圖（蛙蹲著→跳起來）；大小跟著換 */
  morph(b: Bag, at: number, body: Body, p = this.p) {
    const k1 = body.size / this.D
    if (Math.abs(k1 - this.k) > 0.001) b.m({ at, actor: 'an', do: 'scaleTo', amount: r2(k1 / this.k), dur: 0.01 })
    this.k = k1
    this.body = body
    this.p = { ...p }
    b.m({ at, actor: 'an', do: 'swap', emoji: body.emoji }, { at, actor: 'an', do: 'moveTo', to: p, dur: 0.01 }, { at, actor: 'hd', do: 'moveTo', to: this.headAt(), dur: 0.01 })
  }
  turn(b: Bag, at: number) {
    this.flip = !this.flip
    b.m({ at, actor: 'an', do: 'flip' }, { at, actor: 'hd', do: 'flip' }, { at, actor: 'hd', do: 'moveTo', to: this.headAt(), dur: 0.01 })
  }
}

/** 變身的頭與身體（一開始藏著，砰一聲才出現） */
const cm0 = (body: Body, pose: string, p: Vec) => new Chim(body, pose, p).actors()
const gyOf = (body: Body) => gy(body.size)
/** 變身以後他的嘴（螢幕臉的下半） */
const mouthOf = (cm: Chim): Vec => onActor(cm.headAt(), S, 0.42, 0.42)

const scenes: Scenes = {
  // 小機器人沒電了。他好餓！——門打開，他從門口走進來，越走越慢；頭上的電池閃兩下、變紅，他垂頭彎腰；
  // 摸著扁扁的肚子咕嚕叫，想著吃的；看見桌子，眼睛發亮流口水（W1）
  low: (() => {
    const b = new Bag()
    b.m({ at: 0.2, actor: 'bot', do: 'moveTo', to: { x: r1(BX + 12), y: BY }, dur: 1.0, ease: 'out' })
    for (const at of [0.3, 0.6, 0.9]) b.s(at, 'tap')
    // 沒電了：電池閃兩下，他垂頭彎腰
    const LOW = 1.25
    const battY = r1(ANTENNA.y - 7)
    b.m(bs(LOW, 'tired'), { at: LOW, actor: 'bot', do: 'squash', amount: 0.12, dur: 0.35 })
    b.m({ at: LOW, actor: 'batt', do: 'pop', dur: 0.15 })
    b.m({ at: r2(LOW + 0.3), actor: 'batt', do: 'flash', dur: 0.2 }, { at: r2(LOW + 0.6), actor: 'batt', do: 'flash', dur: 0.2 })
    b.s(r2(LOW + 0.3), 'deflate')
    b.f({ at: r2(LOW + 0.15), kind: 'sweat', actor: 'bot', dur: 0.6 })
    // 拖著腳走到桌子前面
    b.m({ at: r2(LOW + 0.45), actor: 'bot', do: 'moveTo', to: { x: BX, y: BY }, dur: 0.5, ease: 'out' }, { at: r2(LOW + 0.45), actor: 'batt', do: 'moveTo', to: { x: r1(BX - 2), y: battY }, dur: 0.5, ease: 'out' })
    b.m({ at: r2(LOW + 0.9), actor: 'batt', do: 'vanish', dur: 0.2 })
    // 好餓：摸著扁扁的肚子，咕嚕叫
    const HUNGRY = 2.15
    b.m(bs(HUNGRY, 'hungry'))
    for (const at of [r2(HUNGRY + 0.15), r2(HUNGRY + 0.5)]) { b.m({ at, actor: 'bot', do: 'shake', amount: 0.8, dur: 0.25 }); b.s(at, 'rumble') }
    b.f({ at: r2(HUNGRY + 0.25), kind: 'bubble', actor: 'bot', emoji: '🍽️', dur: 0.9, dx: -16, dy: 8, scale: 1.2 })
    // 看見桌子：眼睛發亮流口水（W1）
    toW1(b, r2(HUNGRY + 1.05))
    b.say(0.45, '小機器人沒電了。他好餓！')
    return scene({
      duration: r2(HUNGRY + 1.7),
      bg: BG,
      actors: [...room(), bot('walk', 136),
        { id: 'batt', emoji: '🔋', x: r1(BX + 10), y: r1(ANTENNA.y - 7), size: 13, float: true, hidden: true, tint: 'hue-rotate(-105deg) saturate(1.8)' }],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是餅！好熱！他的頭飛起來了！——一張冒熱氣的蔥油餅咚地掉到桌上；手臂伸過去夾回來，一口吞下；臉漲紅、噴眼淚、跳腳，
  // 頭頂冒白煙——砰！頭被蒸氣頂起來，脖子是一根彈簧，頭飛到半空、晃三下，脖子一直噴白煙；咚地縮回去，他笑一笑，又流口水（W1）
  'eat:餅': (() => {
    const b = new Bag()
    const PIE = 18
    dropOnTable(b, 0.05, PIE)
    // 熱騰騰：桌上的餅冒白煙
    for (const at of [0.4, 0.65]) steam(b, at, { x: TX, y: r1(onTable(PIE).y - 9) }, 0.7)
    const GULP = grabAndEat(b, 0.95, PIE, 'spicy', 1)
    b.c(frame(r2(GULP - 0.6), 0.3, EATF))
    // 好熱！臉漲紅、噴眼淚、跳腳，頭頂冒白煙
    const HOT = GULP
    b.m({ at: HOT, actor: 'bot', do: 'hop', amount: 3, dur: 0.22 }, { at: r2(HOT + 0.28), actor: 'bot', do: 'hop', amount: 3.5, dur: 0.22 })
    b.s(HOT, 'hic').s(r2(HOT + 0.28), 'hic')
    for (const [i, at] of [r2(HOT + 0.1), r2(HOT + 0.35), r2(HOT + 0.55)].entries()) steam(b, at, { x: r1(ANTENNA.x + i), y: r1(ANTENNA.y - 3 - 2 * i) }, 0.7 + 0.15 * i)
    // 砰！頭飛起來：切成頭和身體，中間一根彈簧
    const POP = r2(HOT + 0.5)
    const NK = NECK.surprised
    const neck = onGround(BX, S, NK.u, NK.cut)
    const UP = 20
    b.m({ at: POP, actor: 'bot', do: 'vanish', dur: 0.01 }, { at: POP, actor: 'head', do: 'pop', dur: 0.01 }, { at: POP, actor: 'body', do: 'pop', dur: 0.01 })
    b.m({ at: POP, actor: 'head', do: 'moveTo', to: { x: BX, y: r1(BY - UP) }, dur: 0.22, ease: 'out' })
    b.s(POP, 'poof')
    b.c(frame(r2(POP - 0.25), 0.25, { z: 1.4, c: { x: 80, y: 46 } }), { at: r2(POP + 0.05), dur: 0.25, do: 'shake', amount: 0.5 })
    b.f({ at: POP, dur: 1.4, kind: 'tube', actor: 'head', dx: r1((NK.u - 0.5) * S), dy: r1((NK.cut - 0.5) * S - 0.5), to: { x: neck.x, y: r1(neck.y + 0.5) }, color: ARM_COLOR, width: 3.2, n: 1.6 })
    // 脖子噴白煙，頭在彈簧上晃三下
    for (const [i, at] of [POP, r2(POP + 0.35), r2(POP + 0.7), r2(POP + 1.05)].entries()) steam(b, at, { x: r1(neck.x + (i % 2 ? 5 : -5)), y: r1(neck.y - 3) }, i ? 0.9 : 1.6)
    b.s(r2(POP + 0.35), 'poof')
    for (const [i, at] of [r2(POP + 0.25), r2(POP + 0.55), r2(POP + 0.85)].entries()) {
      b.m({ at, actor: 'head', do: 'moveTo', to: { x: r1(BX + (i % 2 ? 3 : -3)), y: r1(BY - UP + 5) }, dur: 0.15, ease: 'inOut' },
        { at: r2(at + 0.15), actor: 'head', do: 'moveTo', to: { x: BX, y: r1(BY - UP) }, dur: 0.15, ease: 'out' })
      b.s(at, 'boing')
    }
    b.m({ at: r2(POP + 0.5), actor: 'head', do: 'swap', emoji: BOT('dizzy'), half: 'top', cut: NECK.surprised.cut })
    b.m({ at: r2(POP + 0.95), actor: 'head', do: 'swap', emoji: BOT('laugh'), half: 'top', cut: NECK.surprised.cut })
    // 咚地縮回去
    const DOWN = r2(POP + 1.2)
    b.m({ at: DOWN, actor: 'head', do: 'moveTo', to: { x: BX, y: BY }, dur: 0.18, ease: 'in' })
    const SNAP = r2(DOWN + 0.18)
    b.m({ at: SNAP, actor: 'head', do: 'vanish', dur: 0.01 }, { at: SNAP, actor: 'body', do: 'vanish', dur: 0.01 }, { at: SNAP, actor: 'bot', do: 'pop', dur: 0.01 },
      bs(SNAP, 'laugh'), { at: SNAP, actor: 'bot', do: 'squash', amount: 0.2, dur: 0.25 })
    b.s(SNAP, 'bonk')
    b.c(frame(r2(SNAP + 0.1), 0.35, CW))
    toW1(b, r2(SNAP + 0.5))
    b.say(0.4, '是餅！好熱！他的頭飛起來了！')
    return scene({
      duration: r2(SNAP + 1.1),
      bg: BG,
      actors: [...room(), bot('drool'), item('prop:pancake', PIE),
        { id: 'body', emoji: BOT('surprised'), x: BX, y: BY, size: S, half: 'bottom', cut: NK.cut, hidden: true },
        { id: 'head', emoji: BOT('surprised'), x: BX, y: BY, size: S, half: 'top', cut: NK.cut, hidden: true },
        claw()],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是球！球在肚子裡跳，他也跳！——一顆足球從上面掉下來、在桌上彈一下；手臂夾回來，一口吞下；
  // 看得到球在肚子裡上下彈（咚咚咚），他嚇一跳；接著跟著球一下比一下跳得高；打一個嗝，球從嘴裡飛出去、彈出畫面；
  // 他坐地頭暈，爬起來又流口水（W1）
  'eat:球': (() => {
    const b = new Bag()
    const BALL = 14
    const land = dropOnTable(b, 0.05, BALL, 'boing')
    b.m({ at: r2(land + 0.15), actor: 'item', do: 'hop', amount: 4, dur: 0.3 })
    b.s(r2(land + 0.45), 'tap')
    const GULP = grabAndEat(b, 0.95, BALL, 'surprised', 1)
    b.c(frame(r2(GULP - 0.6), 0.3, EATF))
    // 球在肚子裡彈：看得到一顆半透明的球在肚子上下跳
    const IN = GULP
    const lo: Vec = BELLY
    const hi: Vec = { x: BELLY.x, y: r1(BELLY.y - 3) }
    /** jump 的身體比 surprised 高（胸前的燈 v 0.57 對 0.67）：跳的時候肚子裡的球跟著往上挪 */
    const UPB = r1(0.106 * S)
    b.m({ at: IN, actor: 'inball', do: 'pop', dur: 0.1 })
    b.f({ at: r2(IN + 0.05), kind: 'pop', actor: 'bot', emoji: '❗', scale: 0.8, dur: 0.4, dx: 4 })
    let t = r2(IN + 0.12)
    for (let i = 0; i < 2; i++) {
      b.m({ at: t, actor: 'inball', do: 'moveTo', to: hi, dur: 0.14, ease: 'out' }, { at: r2(t + 0.14), actor: 'inball', do: 'moveTo', to: lo, dur: 0.14, ease: 'in' })
      // 球往上頂：肚子一鼓（拉長）
      b.m({ at: t, actor: 'bot', do: 'squash', amount: -0.12, dur: 0.22 })
      b.s(t, 'boing')
      t = r2(t + 0.3)
    }
    b.c(frame(r2(IN + 0.4), 0.4, CW))
    // 他也跳，一下比一下高：第一下只有肚皮被頂起來（腳釘在地上）；第二下腳跟離地；第三下整個人飛起來
    const J1 = r2(t + 0.05)
    b.m({ at: J1, actor: 'inball', do: 'moveTo', to: { x: hi.x, y: r1(hi.y - 1.5) }, dur: 0.12, ease: 'out' }, { at: r2(J1 + 0.2), actor: 'inball', do: 'moveTo', to: lo, dur: 0.14, ease: 'in' })
    b.m({ at: J1, actor: 'bot', do: 'squash', amount: -0.24, dur: 0.34 })
    b.f({ at: r2(J1 + 0.05), kind: 'burst', x: r1(BELLY.x - 7), y: BELLY.y, emoji: '💢', n: 1, scale: 0.6, dur: 0.3 })
    b.s(J1, 'boing')
    const J2 = r2(J1 + 0.5)
    b.m({ at: r2(J2 - 0.04), actor: 'inball', do: 'moveTo', to: hi, dur: 0.06 }, { at: J2, actor: 'bot', do: 'hop', amount: 3.5, dur: 0.32 }, { at: J2, actor: 'inball', do: 'hop', amount: 3.5, dur: 0.32 })
    b.m({ at: J2, actor: 'bot', do: 'squash', amount: -0.12, dur: 0.3 }, { at: r2(J2 + 0.33), actor: 'inball', do: 'moveTo', to: lo, dur: 0.06 })
    b.s(J2, 'boing')
    const J3 = r2(J2 + 0.55)
    const h = 14
    const d = r2(0.3 + h * 0.012)
    b.m(bs(J3, 'jump'), { at: r2(J3 - 0.08), actor: 'bot', do: 'squash', amount: 0.12, dur: 0.1 }, { at: J3, actor: 'bot', do: 'hop', amount: h, dur: d }, { at: J3, actor: 'inball', do: 'hop', amount: h, dur: d })
    b.m({ at: r2(J3 - 0.06), actor: 'inball', do: 'moveTo', to: { x: lo.x, y: r1(lo.y - UPB) }, dur: 0.05 }, { at: r2(J3 + d + 0.01), actor: 'inball', do: 'moveTo', to: lo, dur: 0.04 })
    b.m(bs(r2(J3 + d), 'surprised'))
    b.s(J3, 'boing')
    // 嗝！球從嘴裡飛出去，彈出畫面
    const HIC = r2(J3 + 0.65)
    b.m(bs(HIC, 'sneeze'), { at: HIC, actor: 'bot', do: 'squash', amount: -0.15, dur: 0.25 })
    b.s(HIC, 'hic')
    b.m({ at: HIC, actor: 'inball', do: 'vanish', dur: 0.01 }, { at: HIC, actor: 'outball', do: 'pop', dur: 0.01 },
      { at: HIC, actor: 'outball', do: 'moveTo', to: { x: 56, y: 48 }, dur: 0.35, arc: 8, ease: 'linear' }, { at: HIC, actor: 'outball', do: 'spin', times: 2, dur: 0.6 },
      { at: r2(HIC + 0.35), actor: 'outball', do: 'moveTo', to: { x: 30, y: 26 }, dur: 0.35, ease: 'out' },
      { at: r2(HIC + 0.7), actor: 'outball', do: 'moveTo', to: { x: -15, y: 70 }, dur: 0.3, ease: 'in' })
    b.s(r2(HIC + 0.35), 'boing')
    b.f({ at: r2(HIC + 0.02), kind: 'burst', x: MOUTH.x, y: MOUTH.y, emoji: '💨', n: 1, scale: 0.8, dur: 0.35 })
    // 坐地頭暈
    const SIT = r2(HIC + 0.4)
    b.m(bs(SIT, 'dizzy'))
    b.s(SIT, 'plop')
    b.f({ at: r2(SIT + 0.1), kind: 'dizzy', actor: 'bot', dur: 0.8 })
    toW1(b, r2(SIT + 0.85))
    b.say(0.4, '是球！球在肚子裡跳，他也跳！')
    return scene({
      duration: r2(SIT + 1.5),
      bg: BG,
      actors: [...room(), bot('drool'), item('⚽', BALL),
        { id: 'inball', emoji: '⚽', ...BELLY, size: 5, float: true, pivot: 'center', hidden: true, tint: 'opacity(0.6)' },
        { id: 'outball', emoji: '⚽', ...MOUTH, size: 10, float: true, pivot: 'center', hidden: true },
        claw()],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是書！他吃書了。好多紙！——一本打開的書啪地掉到桌上；手臂夾回來，一口吞下；眼睛一亮、鼓起臉——
  // 嘴巴像印表機一樣一張一張噴出紙，越噴越快，紙飛得到處都是，最後一張貼在他的臉上；
  // 他甩掉那張紙，張大嘴把紙全部吸回去，打一個嗝，又流口水（W1）
  'eat:書': (() => {
    const b = new Bag()
    dropOnTable(b, 0.05, 18, 'bonk')
    const GULP = grabAndEat(b, 0.95, 18, 'surprised', 1)
    b.c(frame(r2(GULP - 0.6), 0.3, EATF))
    // 眼睛一亮、鼓起臉
    const FULL = GULP
    b.m({ at: FULL, actor: 'bot', do: 'shake', amount: 0.6, dur: 0.15 })
    b.s(FULL, 'rumble')
    b.m(bs(r2(FULL + 0.15), 'blow'), { at: r2(FULL + 0.15), actor: 'bot', do: 'squash', amount: -0.1, dur: 0.2 })
    b.c(frame(r2(FULL + 0.15), 0.35, CW))
    // 噴紙：一張一張，越噴越快
    const SPRAY = r2(FULL + 0.25)
    const mouth = onGround(BX, S, 0.18, 0.47)
    /** 先噴到半空（APEX），再一邊擺一邊飄到地上、桌上（LAND） */
    const APEX: Vec[] = [
      { x: 66, y: 38 }, { x: 50, y: 30 }, { x: 76, y: 28 }, { x: 36, y: 36 }, { x: 60, y: 27 },
      { x: 30, y: 29 }, { x: 70, y: 33 }, { x: 44, y: 27 }, { x: 56, y: 40 }, { x: 34, y: 45 },
    ]
    const LAND: Vec[] = [
      { x: 70, y: 73 }, { x: 44, y: r1(TOP_Y - 2) }, { x: 76, y: 74 }, { x: 30, y: 73 }, { x: 56, y: r1(TOP_Y - 3) },
      { x: 25, y: 72 }, { x: 66, y: 74 }, { x: 38, y: 74 }, { x: 62, y: 73 }, { x: 34, y: 71 },
    ]
    const ids = LAND.map((_, i) => `p${i}`)
    let at = SPRAY
    for (const [i, id] of ids.entries()) {
      b.m({ at, actor: id, do: 'pop', dur: 0.01 }, { at, actor: id, do: 'moveTo', to: APEX[i], dur: 0.3, ease: 'out' },
        { at, actor: id, do: 'rotateTo', amount: (i % 2 ? -1 : 1) * (200 + i * 30), dur: 0.3 })
      b.m({ at, actor: 'bot', do: 'hop', amount: 1, dur: 0.1 })
      if (i % 2 === 0) b.s(at, 'whoosh')
      // 一邊擺一邊飄下來
      const fall = r2(at + 0.3)
      b.m({ at: fall, actor: id, do: 'moveTo', to: LAND[i], dur: 1.0, ease: 'in' })
      b.m({ at: fall, actor: id, do: 'tilt', amount: i % 2 ? 25 : -25, dur: 0.5 }, { at: r2(fall + 0.5), actor: id, do: 'tilt', amount: i % 2 ? -25 : 25, dur: 0.5 })
      at = r2(at + Math.max(0.08, 0.2 - i * 0.015))
    }
    // 最後一張貼在他的臉上
    const STICK = r2(at + 0.1)
    b.m({ at: STICK, actor: 'face', do: 'pop', dur: 0.01 }, { at: STICK, actor: 'face', do: 'moveTo', to: FACE, dur: 0.01 }, { at: STICK, actor: 'face', do: 'squash', amount: 0.2, dur: 0.2 })
    b.m(bs(STICK, 'surprised'))
    b.s(STICK, 'plop')
    // 甩掉
    // 啪！貼住整張臉：他和紙一起停半拍，再甩掉
    const SHAKE = r2(STICK + 0.75)
    b.m({ at: SHAKE, actor: 'bot', do: 'tilt', amount: 12, dur: 0.15 }, { at: r2(SHAKE + 0.15), actor: 'bot', do: 'tilt', amount: -12, dur: 0.15 })
    b.m({ at: r2(SHAKE + 0.2), actor: 'face', do: 'moveTo', to: { x: 110, y: 72 }, dur: 0.35, arc: 6, ease: 'out' }, { at: r2(SHAKE + 0.2), actor: 'face', do: 'rotateTo', amount: 160, dur: 0.35 })
    // 張大嘴全部吸回去
    const SUCK = r2(SHAKE + 0.55)
    b.m(bs(SUCK, 'surprised'))
    b.s(SUCK, 'slide')
    for (const [i, id] of [...ids, 'face'].entries()) {
      const t0 = r2(SUCK + 0.05 + i * 0.04)
      b.m({ at: t0, actor: id, do: 'moveTo', to: MOUTH, dur: 0.25, ease: 'in' }, { at: t0, actor: id, do: 'scaleTo', amount: 0.4, dur: 0.25 },
        { at: r2(t0 + 0.25), actor: id, do: 'vanish', dur: 0.01 })
    }
    const BURP = r2(SUCK + 0.05 + ids.length * 0.04 + 0.35)
    b.m(bs(BURP, 'full'), { at: BURP, actor: 'bot', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(BURP, 'gulp')
    b.f({ at: r2(BURP + 0.1), kind: 'burst', x: MOUTH.x, y: MOUTH.y, emoji: '💨', n: 1, scale: 0.7, dur: 0.35 })
    toW1(b, r2(BURP + 0.55))
    b.say(0.4, '是書！他吃書了。好多紙！')
    const papers: Actor[] = ids.map((id) => ({ id, emoji: '📄', ...mouth, size: 10, float: true, pivot: 'center', hidden: true }))
    return scene({
      duration: r2(BURP + 1.2),
      bg: BG,
      actors: [...room(), bot('drool'), item('prop:book-open', 18), ...papers,
        { id: 'face', emoji: '📄', ...FACE, size: 13, float: true, pivot: 'center', hidden: true },
        claw()],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 他吃太多了！他的頭怪怪的！——他一屁股坐下，肚子撐得圓圓的，打兩個嗝；站起來——當機：螢幕一下雜訊大問號、一下傻眼，
  // 頭上冒煙、身上冒電花，全身一抽一抽；最後歪著頭定住，還在冒煙（W2）
  full: (() => {
    const b = new Bag()
    const SIT = 0.1
    b.m(bs(SIT, 'full'), { at: SIT, actor: 'bot', do: 'squash', amount: 0.15, dur: 0.3 })
    b.s(SIT, 'plop')
    // 肚子撐得圓圓的，打一個好大的嗝：剛剛吃的餅、球、書的影子一起從嘴裡冒出來（看得出是吃太多了）
    const BURP = 0.4
    b.m({ at: BURP, actor: 'bot', do: 'squash', amount: -0.2, dur: 0.3 }, { at: BURP, actor: 'bot', do: 'hop', amount: 3, dur: 0.25 })
    b.s(BURP, 'hic')
    b.c({ at: BURP, dur: 0.3, do: 'shake', amount: 0.5 })
    b.f({ at: BURP, kind: 'burst', x: r1(MOUTH.x - 4), y: r1(MOUTH.y + 4), emoji: '💨', n: 1, scale: 1.5, dur: 0.45 })
    for (const [i, emoji] of ['prop:pancake', '⚽', 'prop:book-open'].entries()) {
      b.f({ at: r2(BURP + 0.08 + 0.1 * i), kind: 'burst', x: r1(MOUTH.x - 14 + 9 * i), y: r1(MOUTH.y - 12 - 3 * (i % 2)), emoji, n: 1, scale: 1.3, dur: 0.6 })
    }
    // 肚子撐圓：再晃兩下、打兩個小嗝
    for (const [i, at] of [1.0, 1.25].entries()) {
      b.m({ at, actor: 'bot', do: 'hop', amount: 2.5 + i, dur: 0.22 }, { at, actor: 'bot', do: 'squash', amount: -0.12, dur: 0.22 })
      b.s(at, 'hic')
      b.f({ at: r2(at + 0.02), kind: 'burst', x: r1(MOUTH.x - 2), y: r1(MOUTH.y + 6), emoji: '💨', n: 1, scale: 0.6, dur: 0.35 })
    }
    // 站起來——當機
    const UP = 1.5
    b.m(bs(UP, 'surprised'), { at: UP, actor: 'bot', do: 'hop', amount: 2, dur: 0.2 })
    const BUG = 1.75
    b.m(bs(BUG, 'glitch'))
    b.s(BUG, 'blip')
    b.lights.push({ at: BUG, dur: 0.05, level: -0.25 }, { at: r2(BUG + 0.05), dur: 0.2, level: 0 })
    b.c({ at: BUG, dur: 0.3, do: 'shake', amount: 0.4 })
    b.f({ at: BUG, kind: 'burst', x: r1(FACE.x - 10), y: FACE.y, emoji: '⚡', n: 3, scale: 0.9, dur: 0.35 })
    steam(b, r2(BUG + 0.1), { x: ANTENNA.x, y: r1(ANTENNA.y - 4) }, 0.8)
    // 一拍一拍換：漩渦眼一屁股坐下、天線冒火花
    const SWIRL = r2(BUG + 0.35)
    b.m(bs(SWIRL, 'dizzy'), { at: SWIRL, actor: 'bot', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(SWIRL, 'plop')
    b.f({ at: r2(SWIRL + 0.05), kind: 'burst', x: ANTENNA.x, y: r1(ANTENNA.y - 2), emoji: '⚡', n: 5, scale: 1.2, dur: 0.45 })
    b.s(r2(SWIRL + 0.05), 'blip')
    // 失控的手：手臂自己伸出去，想摸胸前的燈（在胸前晃兩下），卻一下抓到頭上的天線——滋！
    const ARM = r2(SWIRL + 0.45)
    const armDy = r1((ARM_V - 0.5) * S)
    const home = onGround(BX, S, ...CLAW)
    const clawTo = (p: Vec): Vec => ({ x: r1(BX + p.x - home.x), y: r1(BY + p.y - home.y) })
    /** extend 這張的胸燈與天線頂的球 */
    const LIGHT_E = onGround(BX, S, 0.705, 0.735)
    const ANT_E = onGround(BX, S, 0.823, 0.276)
    const AIM: [number, Vec, number][] = [
      [0, { x: r1(BX - 26), y: r1(BY + 4) }, 0.15],
      [0.2, { x: r1(BX - 8), y: r1(LIGHT_E.y + 1) }, 0.14],
      [0.38, { x: r1(BX - 11), y: r1(LIGHT_E.y - 4) }, 0.1],
      [0.52, { x: r1(ANT_E.x - 2.5), y: r1(ANT_E.y + 1) }, 0.12],
    ]
    b.m({ at: ARM, actor: 'bot', do: 'swap', emoji: BOT('extend'), half: 'right' }, { at: ARM, actor: 'claw', do: 'pop', dur: 0.01 })
    b.s(ARM, 'whoosh')
    for (const [dt, p, d] of AIM) b.m({ at: r2(ARM + dt), actor: 'claw', do: 'moveTo', to: clawTo(p), dur: d, ease: 'out' })
    b.s(r2(ARM + 0.2), 'clink')
    const ZAP = r2(ARM + 0.64)
    b.f({ at: ZAP, kind: 'burst', x: ANT_E.x, y: r1(ANT_E.y - 1), emoji: '⚡', n: 6, scale: 1.3, dur: 0.45 })
    b.lights.push({ at: ZAP, dur: 0.05, level: -0.2 }, { at: r2(ZAP + 0.05), dur: 0.15, level: 0 })
    b.m({ at: ZAP, actor: 'bot', do: 'shake', amount: 1.2, dur: 0.3 }, { at: ZAP, actor: 'claw', do: 'shake', amount: 1.2, dur: 0.3 })
    b.s(ZAP, 'blip')
    b.f({ at: r2(ZAP + 0.05), kind: 'pop', actor: 'bot', emoji: '❗', scale: 0.8, dur: 0.4, dx: -4 })
    steam(b, r2(ZAP + 0.1), { x: ANT_E.x, y: r1(ANT_E.y - 5) }, 0.9)
    const ARMBACK = r2(ZAP + 0.3)
    b.m({ at: ARMBACK, actor: 'claw', do: 'moveTo', to: { x: BX, y: BY }, dur: 0.18, ease: 'in' })
    b.f({ at: ARM, dur: r2(ARMBACK + 0.18 - ARM), kind: 'tube', actor: 'claw', dx: 0, dy: armDy, to: { x: BX, y: r1(BY + armDy) }, color: ARM_COLOR, width: 2.6, n: 2.2 })
    // 手臂縮回來：問號臉，上身左右亂甩
    const SPIN = r2(ARMBACK + 0.18)
    b.m({ at: SPIN, actor: 'claw', do: 'vanish', dur: 0.01 }, { at: SPIN, actor: 'bot', do: 'swap', emoji: BOT('glitch'), half: 'whole' })
    // 上身左右亂甩（腳不離地）
    for (const [i, at] of [SPIN, r2(SPIN + 0.14), r2(SPIN + 0.28)].entries()) b.m({ at, actor: 'bot', do: 'rotateTo', amount: i % 2 ? 22 : -22, dur: 0.12 })
    b.s(SPIN, 'whoosh')
    steam(b, r2(SPIN + 0.2), { x: ANTENNA.x, y: r1(ANTENNA.y - 4) }, 1)
    // 歪著頭定住，還在冒電花
    const STUCK = r2(SPIN + 0.42)
    b.m({ at: STUCK, actor: 'bot', do: 'rotateTo', amount: TILT, dur: 0.15, ease: 'back' })
    b.f({ at: r2(STUCK + 0.3), kind: 'burst', x: r1(FACE.x + 9), y: r1(FACE.y + 2), emoji: '⚡', n: 2, scale: 0.5, dur: 0.3 })
    b.s(r2(STUCK + 0.3), 'blip')
    b.say(0.3, '他吃太多了！他的頭怪怪的！')
    return scene({
      duration: r2(STUCK + 0.6),
      bg: BG,
      actors: [...room(), bot('drool'), claw()],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 他摸一摸燈，開機了！——他扶正歪掉的頭，伸縮手臂伸出去、彎回來，夾子手碰一下胸前的藍燈（鏡頭推近）：
  // 第一次燈暗，頭垂下去；第二次燈亮，眼睛也跟著亮。光從胸燈一路跑上天線，「嗶」，他低頭看看自己的身體（W3）
  boot: (() => {
    const b = new Bag()
    steam(b, 0.1, { x: r1(ANTENNA.x + 2), y: r1(ANTENNA.y - 5) }, 0.9)
    b.m({ at: 0.2, actor: 'bot', do: 'rotateTo', amount: 0, dur: 0.15 })
    /** extend 這張的胸燈；手臂彎回來（夾子翻過來朝右）時，夾子的中心（圖 u 0.08 翻面後在中心 +0.42 S）貼在燈的左邊 */
    const LIGHT_E = onGround(BX, S, 0.705, 0.735)
    const poke: Vec = { x: r1(LIGHT_E.x - 2.5 - 0.42 * S), y: r1(LIGHT_E.y - (CLAW[1] - 0.5) * S) }
    const away: Vec = { x: r1(poke.x - 10), y: r1(poke.y + 6) }
    const armDy = r1((ARM_V - 0.5) * S)
    const CHEST: Frame = { z: 2.2, c: { x: r1(LIGHT_E.x - 8), y: r1(LIGHT_E.y - 6) } }
    /** 伸手臂、彎回來碰燈、縮回去；回傳碰到的時間 */
    const press = (t0: number) => {
      b.m({ at: t0, actor: 'bot', do: 'swap', emoji: BOT('extend'), half: 'right' }, { at: t0, actor: 'claw', do: 'pop', dur: 0.01 })
      b.m({ at: t0, actor: 'claw', do: 'moveTo', to: away, dur: 0.18, ease: 'out' })
      b.s(t0, 'whoosh')
      const touch = r2(t0 + 0.32)
      b.m({ at: r2(t0 + 0.2), actor: 'claw', do: 'moveTo', to: poke, dur: 0.12, ease: 'in' })
      b.m({ at: touch, actor: 'claw', do: 'squash', amount: 0.15, dur: 0.15 }, { at: touch, actor: 'bot', do: 'squash', amount: 0.05, dur: 0.15 })
      b.s(touch, 'tap')
      const back = r2(touch + 0.35)
      b.m({ at: back, actor: 'claw', do: 'moveTo', to: { x: BX, y: BY }, dur: 0.15, ease: 'in' }, { at: r2(back + 0.15), actor: 'claw', do: 'vanish', dur: 0.01 })
      b.m({ at: r2(back + 0.15), actor: 'bot', do: 'swap', emoji: BOT('extend'), half: 'whole' })
      b.f({ at: t0, dur: r2(back + 0.15 - t0), kind: 'tube', actor: 'claw', dx: 0, dy: armDy, to: { x: BX, y: r1(BY + armDy) }, color: ARM_COLOR, width: 2.6, n: 1.6 })
      return { touch, done: r2(back + 0.15) }
    }
    b.c(frame(0.3, 0.3, CHEST))
    // 第一次：燈暗暗的，頭垂下去
    const P1 = press(0.35)
    b.f({ at: P1.touch, kind: 'burst', x: LIGHT_E.x, y: LIGHT_E.y, emoji: '💨', n: 1, scale: 0.4, dur: 0.3 })
    b.m(bs(P1.done, 'doze'), { at: P1.done, actor: 'bot', do: 'squash', amount: 0.1, dur: 0.3 })
    b.s(P1.done, 'deflate')
    b.f({ at: r2(P1.done + 0.1), kind: 'pop', actor: 'bot', emoji: '❓', scale: 0.8, dur: 0.45, dx: 4 })
    // 第二次：燈亮了，白光一閃，眼睛跟著亮
    const P2 = press(r2(P1.done + 0.5))
    const ON = r2(P2.touch + 0.05)
    b.lights.push({ at: ON, dur: 0.06, level: -0.3 }, { at: r2(ON + 0.06), dur: 0.3, level: 0 })
    b.f({ at: ON, kind: 'burst', x: LIGHT_E.x, y: LIGHT_E.y, emoji: '✨', n: 8, scale: 1, dur: 0.55 })
    b.s(ON, 'blip')
    b.m(bs(P2.done, 'surprised'), { at: P2.done, actor: 'bot', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(P2.done + 0.02), kind: 'burst', x: FACE.x, y: FACE.y, emoji: '✨', n: 5, scale: 0.8, dur: 0.45 })
    b.c(frame(r2(P2.done - 0.05), 0.35, CW))
    // 開心跳起來
    const YAY = r2(P2.done + 0.35)
    b.m(bs(YAY, 'happy'), { at: YAY, actor: 'bot', do: 'hop', amount: 5, dur: 0.36 })
    b.s(YAY, 'cheer')
    // 光從胸燈一路跑上天線：嗶！他低頭看看自己的身體（W3）
    const RUN = r2(YAY + 0.4)
    const LIGHT = onGround(BX, S, 0.46, 0.674)
    b.m({ at: RUN, actor: 'glow', do: 'pop', dur: 0.05 }, { at: RUN, actor: 'glow', do: 'moveTo', to: LIGHT, dur: 0.01 },
      { at: r2(RUN + 0.05), actor: 'glow', do: 'moveTo', to: { x: ANTENNA.x, y: r1(ANTENNA.y + 1) }, dur: 0.4, ease: 'inOut' },
      { at: r2(RUN + 0.45), actor: 'glow', do: 'vanish', dur: 0.05 })
    b.m(bs(RUN, 'surprised'))
    const BEEP = r2(RUN + 0.45)
    b.f({ at: BEEP, kind: 'burst', x: ANTENNA.x, y: r1(ANTENNA.y - 1), emoji: '✨', n: 6, scale: 1, dur: 0.45 })
    b.m({ at: BEEP, actor: 'bot', do: 'squash', amount: -0.1, dur: 0.15 })
    b.s(BEEP, 'blip')
    const LOOK = r2(BEEP + 0.25)
    b.m(bs(LOOK, 'bow'), { at: LOOK, actor: 'bot', do: 'squash', amount: 0.06, dur: 0.2 })
    b.f({ at: r2(LOOK + 0.2), kind: 'pop', actor: 'bot', emoji: '❓', scale: 0.8, dur: 0.4, dx: 4 })
    b.say(0.3, '他摸一摸燈，開機了！')
    return scene({
      duration: r2(LOOK + 0.75),
      bg: BG,
      actors: [...room(), bot('glitch'), { id: 'claw', emoji: BOT('extend'), x: BX, y: BY, size: S, half: 'left', flip: true, hidden: true },
        { id: 'glow', emoji: '✨', x: BX, y: BY, size: 8, float: true, hidden: true }],
      moves: [{ at: 0, actor: 'bot', do: 'rotateTo', amount: TILT, dur: 0 }, ...b.out().moves],
      fx: b.out().fx,
      cues: b.out().cues,
      lights: b.out().lights,
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是豹！他跑好快，頭打到門了！——砰！白煙散開：豹的身體、他的方頭；他看看自己，笑；蹲低，衝刺！在廚房裡來回跑，
  // 一趟比一趟快（鏡頭退遠，右邊的門也看得到）；最後一趟煞不住，方頭咚地打在門上（💥、星星、門晃），彈回來坐著頭暈
  'turn:豹': (() => {
    const b = new Bag()
    poof(b, 0.05, { x: BX, y: 54 })
    b.m({ at: 0.1, actor: 'bot', do: 'vanish', dur: 0.01 })
    const X0 = 80
    const cm = new Chim(LEO, 'surprised', { x: X0, y: gyOf(LEO) })
    cm.show(b, 0.1)
    // 亮相：看看自己，笑
    cm.face(b, 0.55, 'laugh')
    cm.hop(b, 0.6, 3, 0.25)
    b.s(0.6, 'boing')
    // 蹲低，衝刺！來回跑，一趟比一趟快
    const GO = 1.1
    b.m({ at: r2(GO - 0.2), actor: 'an', do: 'squash', amount: 0.15, dur: 0.2 }, { at: r2(GO - 0.2), actor: 'hd', do: 'squash', amount: 0.1, dur: 0.2 })
    cm.face(b, GO, 'angry')
    /** 來回跑的時候退遠一點，整個廚房和右邊的門都看得到 */
    b.c(frame(r2(GO - 0.1), 0.4, { z: 1.2, c: { x: 86, y: 48 } }))
    const LAPS: [number, number][] = [[46, 0.4], [86, 0.3], [48, 0.28]]
    let t = GO
    for (const [i, [x, d]] of LAPS.entries()) {
      if (i) cm.turn(b, r2(t - 0.03))
      cm.go(b, t, d, { x, y: gyOf(LEO) }, i ? 'inOut' : 'in')
      b.f({ at: r2(t + 0.05), kind: 'burst', x: r1(cm.p.x + (i % 2 ? -20 : 20)), y: 72, emoji: '💨', n: 2, scale: 0.6, dur: 0.35 })
      b.s(t, 'whoosh')
      t = r2(t + d + 0.06)
    }
    // 最後一趟最快，衝向門：看到門（❗）、四腳煞車、身體停住——方頭還往前，咚地貼上門
    cm.turn(b, r2(t - 0.03))
    /** 門框左緣（door-frame 圖的 u 0.213）；他的頭（surprised，往右）右緣在頭中心 +0.254 S */
    const DOOR_L = r1(DX + (0.213 - 0.5) * DS)
    const TOUCH = r1(DOOR_L - 0.254 * S + 0.5)
    const off = cm.headAt({ x: 100, y: gyOf(LEO) }).x - 100
    const BRAKEX = r1(TOUCH - 7 - off)
    cm.go(b, t, 0.2, { x: r1(BRAKEX - 10), y: gyOf(LEO) }, 'in')
    b.s(t, 'whoosh')
    cm.face(b, r2(t + 0.1), 'surprised')
    b.f({ at: r2(t + 0.1), kind: 'pop', actor: 'hd', emoji: '❗', scale: 0.9, dur: 0.4 })
    const BRAKE = r2(t + 0.2)
    cm.go(b, BRAKE, 0.25, { x: BRAKEX, y: gyOf(LEO) }, 'out')
    b.m({ at: BRAKE, actor: 'an', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(BRAKE, 'slide')
    b.f({ at: r2(BRAKE + 0.05), kind: 'burst', x: r1(BRAKEX + 12), y: 73, emoji: '💨', n: 3, scale: 0.8, dur: 0.4 })
    // 身體停了，方頭還往前：咚！額頭貼著門，門抖一下
    const HIT = r2(BRAKE + 0.32)
    const hp = cm.headAt()
    b.m({ at: r2(HIT - 0.07), actor: 'hd', do: 'moveTo', to: { x: TOUCH, y: hp.y }, dur: 0.07, ease: 'in' })
    b.m({ at: HIT, actor: 'hd', do: 'squash', amount: 0.12, dur: 0.2 })
    b.m({ at: r2(HIT + 0.02), actor: 'door', do: 'shake', amount: 1.5, dur: 0.4 })
    b.s(HIT, 'bonk')
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 0.6 })
    b.f({ at: r2(HIT + 0.02), kind: 'burst', x: r1(DOOR_L + 2), y: r1(hp.y - 14), emoji: '⭐', n: 5, scale: 1, dur: 0.6 })
    b.f({ at: r2(HIT + 0.12), kind: 'burst', x: r1(DOOR_L - 2), y: r1(hp.y - 16), emoji: '💥', n: 1, scale: 1.1, dur: 0.4 })
    cm.face(b, r2(HIT + 0.3), 'dizzy')
    // 彈回來，一屁股坐下頭暈（鏡頭推回來，他整個在畫面裡）
    const BACK = r2(HIT + 0.42)
    cm.morph(b, BACK, LEO_DIZZY, { x: 92, y: cm.ground() })
    cm.go(b, r2(BACK + 0.02), 0.3, { x: 80, y: cm.ground() }, 'out', 4)
    b.s(BACK, 'plop')
    b.c(frame(BACK, 0.4, { z: 1.5, c: { x: 82, y: 50 } }))
    b.f({ at: r2(BACK + 0.3), kind: 'dizzy', actor: 'hd', dur: 1.0, dy: 2 })
    b.m({ at: r2(BACK + 0.6), actor: 'hd', do: 'tilt', amount: 10, dur: 0.3 })
    b.m({ at: r2(BACK + 0.6), actor: 'door', do: 'shake', amount: 0.6, dur: 0.2 })
    cm.hop(b, r2(BACK + 0.8), 1.5, 0.18)
    b.f({ at: r2(BACK + 0.8), kind: 'burst', x: cm.headAt().x, y: r1(cm.headAt().y - 14), emoji: '⭐', n: 3, scale: 0.7, dur: 0.4 })
    // 回過神來，不好意思地笑
    const OK = r2(BACK + 1.05)
    cm.face(b, OK, 'laugh')
    cm.hop(b, OK, 2.5, 0.22)
    b.s(OK, 'boing')
    b.say(0.5, '是豹！他跑好快，頭打到門了！')
    return scene({
      duration: r2(Math.max(OK + 0.7, 4.4)),
      bg: BG,
      actors: [...room(), bot('bow'), ...cm0(LEO, 'surprised', { x: X0, y: gyOf(LEO) })],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是蛙！有蟲！他跳起來吃！——砰！白煙散開：蛙的身體、他的方頭，蹲在地上；一隻蒼蠅嗡嗡飛進來在左上繞；
  // 他盯著看、蹲低——跳起來！舌頭一伸黏住蒼蠅、拉回嘴裡吞下；落地，打一個嗝，開心地跳兩下
  'turn:蛙': (() => {
    const b = new Bag()
    poof(b, 0.05, { x: BX, y: 54 })
    b.m({ at: 0.1, actor: 'bot', do: 'vanish', dur: 0.01 })
    const X0 = 86
    const cm = new Chim(FROG, 'surprised', { x: X0, y: gyOf(FROG) })
    cm.show(b, 0.1)
    cm.face(b, 0.6, 'laugh')
    cm.hop(b, 0.6, 2.5, 0.2)
    b.s(0.6, 'boing')
    // 蒼蠅飛進來，在左上繞
    const FLY: Vec[] = [{ x: 54, y: 30 }, { x: 68, y: 24 }, { x: 52, y: 26 }, { x: 60, y: 29 }]
    /** 蒼蠅在上面飛：鏡頭退一點，上面也看得到 */
    b.c(frame(0.7, 0.4, { z: 1.4, c: { x: 74, y: 46 } }))
    b.m({ at: 0.75, actor: 'fly', do: 'enter', from: { x: 10, y: 14 }, dur: 0.4, ease: 'out' })
    b.s(0.75, 'blip')
    let t = 1.15
    for (const p of FLY) { b.m({ at: t, actor: 'fly', do: 'moveTo', to: p, dur: 0.22 }); t = r2(t + 0.22) }
    cm.face(b, 1.0, 'surprised')
    // 蹲低——跳起來
    const CROUCH = 1.35
    b.m({ at: CROUCH, actor: 'an', do: 'squash', amount: 0.18, dur: 0.25 }, { at: CROUCH, actor: 'hd', do: 'squash', amount: 0.1, dur: 0.25 })
    const JUMP = 1.6
    const AIR: Vec = { x: 80, y: 44 }
    cm.morph(b, JUMP, FROG_JUMP, { x: X0, y: cm.ground() })
    cm.go(b, r2(JUMP + 0.02), 0.35, AIR, 'out')
    b.s(JUMP, 'boing')
    // 舌頭一伸，黏住蒼蠅、拉回嘴裡
    const LICK = r2(JUMP + 0.3)
    const flyAt = FLY[FLY.length - 1]
    cm.face(b, LICK, 'laugh')
    const mouth = (): Vec => onActor(cm.headAt(), S, 0.42, 0.42)
    const m0 = mouth()
    // 舌頭黏住蒼蠅：停在半空約半秒，鏡頭推近看清楚舌頭的尖端黏著蒼蠅（蒼蠅掙扎）
    const HOLD = 0.5
    b.f({ at: LICK, dur: r2(HOLD + 0.2), kind: 'line', actor: 'hd', dx: r1(m0.x - cm.headAt().x), dy: r1(m0.y - cm.headAt().y), target: 'fly', color: '#FF7AA2', width: 1.8 })
    b.s(LICK, 'slide')
    b.m({ at: r2(LICK + 0.05), actor: 'fly', do: 'shake', amount: 1, dur: r2(HOLD - 0.05) })
    b.f({ at: r2(LICK + 0.05), kind: 'pop', actor: 'fly', emoji: '❗', scale: 0.7, dur: 0.4 })
    b.c(frame(r2(LICK - 0.05), 0.2, { z: 2.1, c: { x: r1((m0.x + flyAt.x) / 2), y: r1((m0.y + flyAt.y) / 2 + 2) } }))
    b.m({ at: r2(LICK + HOLD), actor: 'fly', do: 'moveTo', to: m0, dur: 0.18, ease: 'in' }, { at: r2(LICK + HOLD + 0.2), actor: 'fly', do: 'vanish', dur: 0.01 })
    b.s(r2(LICK + HOLD + 0.2), 'gulp')
    // 落地
    const LAND = r2(LICK + HOLD + 0.25)
    b.c(frame(LAND, 0.35, CW))
    cm.go(b, LAND, 0.3, { x: 84, y: cm.ground() }, 'in')
    const SIT = r2(LAND + 0.3)
    cm.morph(b, SIT, FROG, { x: 84, y: gyOf(FROG) })
    b.m({ at: SIT, actor: 'an', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(SIT, 'plop')
    // 嗝！開心地跳兩下
    const HIC = r2(SIT + 0.45)
    cm.face(b, HIC, 'surprised')
    cm.hop(b, HIC, 2, 0.2)
    b.s(HIC, 'hic')
    b.f({ at: r2(HIC + 0.03), kind: 'burst', ...mouthOf(cm), emoji: '💨', n: 1, scale: 0.8, dur: 0.4 })
    cm.face(b, r2(HIC + 0.4), 'laugh')
    for (const [i, at] of [r2(HIC + 0.45), r2(HIC + 0.85)].entries()) { cm.hop(b, at, 5 + 2 * i, 0.3); b.s(at, 'boing') }
    b.say(0.5, '是蛙！有蟲！他跳起來吃！')
    return scene({
      duration: r2(HIC + 1.45),
      bg: BG,
      actors: [...room(), bot('bow'), ...cm0(FROG, 'surprised', { x: X0, y: gyOf(FROG) }),
        { id: 'fly', emoji: 'prop:fly', x: 10, y: 20, size: 11, float: true, hidden: true }],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),

  // 是燕子！他飛到燕子的家了！——砰！白煙散開：燕子的身體、他的方頭，拍翅膀浮在半空；飛起來在屋裡繞一圈，
  // 飛到左上的燕子窩，擠進三隻小燕子中間（窩的前緣蓋住他的下巴）；窩一歪，小燕子跳起來張嘴叫，他笑
  'turn:燕': (() => {
    const b = new Bag()
    poof(b, 0.05, { x: BX, y: 54 })
    b.m({ at: 0.1, actor: 'bot', do: 'vanish', dur: 0.01 })
    const P0: Vec = { x: 86, y: 46 }
    const cm = new Chim(SWAL, 'surprised', P0)
    cm.show(b, 0.1)
    cm.face(b, 0.4, 'laugh')
    // 拍翅膀
    const flap = (t0: number, t1: number) => {
      for (let at = t0, i = 0; at < t1; at = r2(at + 0.15), i++) b.m({ at, actor: 'an', do: 'swap', emoji: (i % 2 ? SWAL : SWAL2).emoji })
    }
    // 飛一圈
    const PATH: [Vec, number][] = [[{ x: 80, y: 38 }, 0.35], [{ x: 64, y: 40 }, 0.3]]
    // 側身滑翔半秒：翅膀張開、叉尾整個張開（鏡頭先退遠，翅尖不碰上緣）
    b.c(frame(0.35, 0.3, { z: 1.3, c: { x: 82, y: 46 } }))
    cm.go(b, 0.5, 0.5, { x: 100, y: 42 }, 'inOut')
    b.s(0.5, 'whoosh')
    let t = 1.0
    for (const [p, d] of PATH) {
      flap(t, r2(t + d))
      cm.go(b, t, d, p, 'inOut')
      t = r2(t + d)
    }
    // 鏡頭帶到左上的牆角：燕子窩從畫面外推進來
    b.c(frame(1.3, 0.55, { z: 1.6, c: { x: 54, y: 34 } }))
    b.m({ at: 1.2, actor: 'nest', do: 'enter', from: { x: -40, y: NEST.y }, dur: 0.5, ease: 'out' }, { at: 1.2, actor: 'nestF', do: 'enter', from: { x: -40, y: NEST.y }, dur: 0.5, ease: 'out' })
    // 飛進燕子窩：身體收起來，只剩頭擠在小燕子中間
    const IN = t
    // 方頭縮小一點，擠在中間那隻小燕子的位置：左右兩隻小燕子露在旁邊，螢幕（雙眼）整個在窩沿上面，下巴藏在窩沿後面
    const RIM = onActor(NEST, NS, 0.52, 0.62)
    const HK = 0.65
    const headIn: Vec = { x: RIM.x, y: r1(RIM.y - 9) }
    b.m({ at: IN, actor: 'an', do: 'vanish', dur: 0.1 }, { at: IN, actor: 'hd', do: 'moveTo', to: headIn, dur: 0.25, ease: 'out' }, { at: IN, actor: 'hd', do: 'scaleTo', amount: HK, dur: 0.25 })
    b.s(IN, 'plop')
    b.m({ at: r2(IN + 0.25), actor: 'nest', do: 'rotateTo', amount: -8, dur: 0.2, ease: 'back' }, { at: r2(IN + 0.25), actor: 'nestF', do: 'rotateTo', amount: -8, dur: 0.2, ease: 'back' })
    b.f({ at: r2(IN + 0.25), kind: 'burst', x: NEST.x, y: r1(NEST.y + 4), emoji: '🪶', n: 4, scale: 0.6, dur: 0.5 })
    // 小燕子跳起來張嘴叫
    for (const [i, at] of [r2(IN + 0.5), r2(IN + 0.8)].entries()) {
      b.m({ at, actor: 'nest', do: 'hop', amount: 1.5, dur: 0.18 }, { at, actor: 'nestF', do: 'hop', amount: 1.5, dur: 0.18 }, { at, actor: 'hd', do: 'hop', amount: 1.5, dur: 0.18 })
      b.f({ at, kind: 'pop', actor: 'nest', emoji: i % 2 ? '🎶' : '🎵', scale: 0.7, dur: 0.4, dx: -6 + 6 * i })
      b.s(at, 'blip')
    }
    // 燕子媽媽叼著蟲飛回來：小燕子一起張嘴等餵，他慢半拍也張大嘴
    /** 媽媽（朝左）的嘴在圖的 u 0.08、v 0.42；蟲叼在嘴上 */
    const MS = 24
    const beak = (p: Vec): Vec => onActor(p, MS, 0.08, 0.42)
    const wormAt = (p: Vec): Vec => { const k = beak(p); return { x: r1(k.x - 1.5), y: k.y } }
    const MOMP: Vec = { x: 92, y: 22 }
    const MOM = r2(IN + 0.85)
    const momFrom: Vec = { x: 150, y: 14 }
    b.m({ at: MOM, actor: 'mom', do: 'enter', from: momFrom, dur: 0.4, ease: 'out' }, { at: MOM, actor: 'worm', do: 'enter', from: wormAt(momFrom), dur: 0.4, ease: 'out' })
    b.s(MOM, 'whoosh')
    const WANT = r2(MOM + 0.4)
    b.m({ at: WANT, actor: 'nest', do: 'hop', amount: 2.5, dur: 0.2 }, { at: WANT, actor: 'nestF', do: 'hop', amount: 2.5, dur: 0.2 }, { at: r2(WANT + 0.25), actor: 'nest', do: 'hop', amount: 2.5, dur: 0.2 }, { at: r2(WANT + 0.25), actor: 'nestF', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: WANT, kind: 'pop', actor: 'nest', emoji: '🎵', scale: 0.9, dur: 0.45, dx: -8 })
    b.s(WANT, 'blip')
    const ME = r2(WANT + 0.25)
    b.m({ at: ME, actor: 'hd', do: 'swap', emoji: BOT('drool'), half: 'top', cut: NECK.laugh.cut }, { at: ME, actor: 'hd', do: 'hop', amount: 2.5, dur: 0.2 })
    b.s(ME, 'boing')
    // 媽媽把蟲送到他嘴邊——才發現：這不是我的孩子！停住、嚇一跳
    const FEED = r2(ME + 0.3)
    const mouthR: Vec = { x: r1(headIn.x + 8), y: r1(headIn.y - 1) }
    const momFeed: Vec = { x: r1(MOMP.x + mouthR.x - wormAt(MOMP).x), y: r1(MOMP.y + mouthR.y - wormAt(MOMP).y) }
    b.m({ at: FEED, actor: 'mom', do: 'moveTo', to: momFeed, dur: 0.3, ease: 'out' }, { at: FEED, actor: 'worm', do: 'moveTo', to: mouthR, dur: 0.3, ease: 'out' })
    const STOP = r2(FEED + 0.4)
    b.m({ at: STOP, actor: 'mom', do: 'hop', amount: 3, dur: 0.2 }, { at: STOP, actor: 'worm', do: 'hop', amount: 3, dur: 0.2 })
    b.f({ at: STOP, kind: 'pop', actor: 'mom', emoji: '❗', scale: 0.9, dur: 0.45 })
    b.s(STOP, 'boing')
    b.m({ at: r2(STOP + 0.15), actor: 'hd', do: 'swap', emoji: BOT('surprised'), half: 'top', cut: NECK.laugh.cut })
    b.f({ at: r2(STOP + 0.3), kind: 'sweat', actor: 'hd', dur: 0.5 })
    b.m({ at: r2(STOP + 0.3), actor: 'mom', do: 'moveTo', to: { x: r1(momFeed.x + 6), y: r1(momFeed.y - 2) }, dur: 0.25, ease: 'out' }, { at: r2(STOP + 0.3), actor: 'worm', do: 'moveTo', to: { x: r1(mouthR.x + 6), y: r1(mouthR.y - 2) }, dur: 0.25, ease: 'out' })
    b.say(0.45, '是燕子！他飛到燕子的家了！')
    return scene({
      duration: r2(STOP + 0.85),
      bg: BG,
      actors: [...room(), nest(), bot('bow'), ...cm0(SWAL, 'surprised', P0),
        { id: 'mom', emoji: 'prop:swallow', x: 92, y: 22, size: 24, float: true, hidden: true },
        { id: 'worm', emoji: 'prop:caterpillar', ...wormAt(MOMP), size: 7, float: true, pivot: 'center', hidden: true },
        nestFront()],
      ...b.out(),
      camera: [start(CW), ...b.out().camera],
    })
  })(),
}

export default scenes
