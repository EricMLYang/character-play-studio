import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 大家都要上天：天馬（hero:pegasus）的第三本。第一本「天馬好餓」把天上的東西吃掉、第二本「天馬下不來」怕高；這本他是載大家上天的「天馬計程車」。
// 傍晚的草地上，小豬、猴子、小豹排成一排，一個一個坐上他的背——每個乘客出的包都不一樣；最後大家一起上來，太多了，一起掉下來。
// 天馬會飛：他從右上方飛進來、在大家頭上繞一圈，降落、後腳站起來亮相；三個朋友跳著舉手（W1）。
// 豬：小豬一屁股坐上去，好重！天馬被壓得往下一沉，拚命拍翅膀只離地一點點，啪一聲趴扁；小豬在他背上彈兩下，跳下來想到辦法——
//   把天馬舉過頭頂跑來跑去，天馬閉著眼睛「飛」得好得意（其實是小豬在跑）；放下來，小豬走回去（回到 W1）。
// 猴：猴子坐上去歡呼，天馬起飛；猴子不乖乖坐，爬到他頭上用兩手蒙住他的眼睛，天馬看不到，在天上歪來歪去亂飛；
//   猴子又溜到尾巴上倒掛、盪來盪去，最後放手咚一聲坐在地上大笑；天馬頭暈降落（回到 W1）。
// 豹：小豹跳上去站在他背上，天馬慢慢飛，小豹抱胸、打一個大哈欠：好慢喔！跳下來自己跑，一下子就跑到前面、煞車、回頭揮手做鬼臉；
//   天馬落地拚命追，小豹又咻一聲跑到另一邊，天馬追到趴在地上喘；小豹笑著走回去（回到 W1）。
// 大家一起上來了：小豬坐在背上、猴子坐在頭上、小豹站在屁股上，他被壓得一沉再沉，拍翅膀拍到臉紅，搖搖晃晃升上天（停在天上，AIR）。
// 川：一條在流的小河冒出來，他翅膀一軟，大家撲通掉進河裡；冒出頭來——天馬當小船在水裡游，大家坐在他身上順著河漂；爬上岸、甩水（E）。
// 家：右邊冒出一間房子，大家一個一個掉進煙囪（冒黑煙），門口一個一個走出來，全身黑黑的；天馬最後卡在門口，啵一聲擠出來，
//   大家一起甩掉黑灰，房子不見（E）。
// 田：一塊一格一格的田，四個人各插在一格裡，只露出頭——天馬倒栽蔥只露屁股和腳在踢；大家一個一個跳出來，小豬拉著他的尾巴，啵！（E）。
// 回馬槍：天馬累到趴在地上喘，大家想到辦法，把他舉到頭上跑來跑去——他閉著眼睛張開翅膀，大家跑，天馬飛！
//
// 站位（接戲靠這幾個數字）：整本的角色都 float（引擎以中心放大，位置用 seat 算；乘客才能準準地坐在天馬背上，跟著他一起動），
// 頭上的效果都用固定座標，不掛在角色身上（掛在身上的效果超出畫面頂端時，引擎會把整段的角色縮小，乘客就對不上了）。
// 天馬顯示大小 PD，站在地上是 PG（朝左）；三個朋友排在左邊、朝右看他：小豬 P0、猴子 M0、小豹 L0。
// 乘客坐在哪裡由 Rig 算：天馬每個姿勢的背、頭、屁股、眼睛、尾巴在圖上的位置（ANCHOR），加上乘客自己圖上「坐下去的那一點」（SEAT）。
// W1（等「＿要上天」）：天馬 smug 在 PG；小豬 know、猴子 monkey-ride（跳著要坐）、小豹 leopard（插腰）排在左邊朝右。
// AIR（等「大家下來了，在＿裡」）：天馬 flap 停在天上 AIR，小豬坐背上、猴子坐頭上、小豹站屁股上，都朝左。
// E（三個結局的結尾＝最後一頁的開頭）：天馬 pant 趴在 EP 喘；小豬 idle 在 46、猴子 monkey-laugh 在 60（朝右），小豹 leopard 在 122（朝左）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 傍晚：上面深藍（白馬看得清楚）、下面橘粉；地上綠草。用沒有雲的 night（hills 的白雲會糊在白馬頭上），月亮不畫（放一個藏起來的 prop:moon-happy） */
const BG = { top: '#1D2766', bottom: '#E79A6E', floor: '#6FA04A', scenery: 'night' as const }
/** 拍到臉漲紅 */
const RED = 'sepia(0.3) saturate(1.7) hue-rotate(-12deg)'
const NOMOON: Actor = { id: 'nomoon', emoji: 'prop:moon-happy', x: -60, y: -60, size: 4, float: true, hidden: true }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** 地上（float 的圖，內容的底畫在這裡） */
const FY = 78.4
/** float 的圖（內容的底在圖的 v 0.961）：底部落在 p 時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number): Vec => ({ x: r1(p.x), y: r1(p.y - 0.461 * d) })
/** 站在地上的中心 */
const ground = (x: number, d: number): Vec => seat({ x, y: FY }, d)
/** 圖上 (u, v) 那一點在舞台上的位置（中心 c、顯示大小 d；flip＝朝右時左右反過來） */
const uvAt = (c: Vec, d: number, u: number, v: number, flip = false): Vec => ({ x: r1(c.x + (flip ? 0.5 - u : u - 0.5) * d), y: r1(c.y + (v - 0.5) * d) })

// —— 天馬
const PD = 38
const PG = ground(104, PD)
const H = (pose: string) => `hero:pegasus/${pose}`
const peg = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'peg', emoji: H(pose), ...PG, size: PD, float: true, ...more })

// —— 三個朋友（顯示大小；圖都朝左，排隊時 flip 朝右看天馬）
const PIGD = 24
const MOND = 22
/** 小豹用兩張表：props-49 的新圖（sit、yawn、lift、wave）跟 props-35 的舊圖（leopard、run、brake、happy、wet、black）比例不一樣，舊圖要放大 LEO_OLD 倍才一樣大 */
const LEOD = 22
const LEO_OLD = 1.13
const P0 = 36
const M0 = 52
const L0 = 67
const isOldLeo = (emoji: string) => emoji.startsWith('prop:leopard') && !/-(sit|yawn|lift|wave)$/.test(emoji)
const pigA = (pose = 'know', more: Partial<Actor> = {}): Actor => ({ id: 'pig', emoji: `hero:pig/${pose}`, ...ground(P0, PIGD), size: sizeFor(PIGD), float: true, flip: true, ...more })
const monA = (pose = 'monkey-ride', more: Partial<Actor> = {}): Actor => ({ id: 'mon', emoji: `prop:${pose}`, ...ground(M0, MOND), size: sizeFor(MOND), float: true, flip: true, ...more })
/** 小豹的基準大小是舊圖（等著的 leopard），換成新圖時 scaleTo 1/LEO_OLD */
const leoA = (pose = 'leopard', more: Partial<Actor> = {}): Actor => ({ id: 'leo', emoji: `prop:${pose}`, ...ground(L0, LEOD * LEO_OLD), size: sizeFor(LEOD * LEO_OLD), float: true, flip: true, ...more })

// —— 三個結局的結尾（E）
const EP = ground(84, PD)
const E_PIG = 46
const E_MON = 60
const E_LEO = 122

// —— 天馬的圖上，乘客坐的地方（朝左的圖；u、v 是圖上的比例）
type Spot = 'back' | 'head' | 'rump' | 'eye' | 'tail'
const ANCHOR: Record<string, Partial<Record<Spot, [number, number]>>> = {
  idle: { back: [0.62, 0.6], head: [0.42, 0.2], rump: [0.8, 0.62] },
  smug: { back: [0.57, 0.6], head: [0.4, 0.19], rump: [0.78, 0.62] },
  happy: { back: [0.63, 0.62], head: [0.4, 0.27], rump: [0.8, 0.62] },
  surprised: { back: [0.65, 0.6], head: [0.38, 0.23], rump: [0.82, 0.62], eye: [0.3, 0.36], tail: [0.86, 0.6] },
  scared: { back: [0.66, 0.62], head: [0.45, 0.33], rump: [0.82, 0.64] },
  ready: { back: [0.67, 0.52], head: [0.3, 0.34], rump: [0.82, 0.48] },
  flap: { back: [0.62, 0.58], head: [0.38, 0.24], rump: [0.8, 0.6], eye: [0.34, 0.33], tail: [0.86, 0.55] },
  fly: { back: [0.6, 0.66], head: [0.44, 0.27], rump: [0.78, 0.68], eye: [0.42, 0.32], tail: [0.9, 0.7] },
  dash: { back: [0.6, 0.63], head: [0.38, 0.32], rump: [0.8, 0.62] },
  pant: { back: [0.62, 0.55], head: [0.4, 0.45], rump: [0.82, 0.56] },
  angry: { back: [0.66, 0.56], head: [0.3, 0.3], rump: [0.84, 0.55] },
  lookdown: { back: [0.6, 0.6], head: [0.42, 0.22], rump: [0.82, 0.6], eye: [0.3, 0.38] },
  tumble: { back: [0.45, 0.62], head: [0.5, 0.3], rump: [0.6, 0.55] },
}
/** 乘客自己的圖上「坐下去／勾住的那一點」 */
const SEAT: Record<string, [number, number]> = {
  'hero:pig/full': [0.5, 0.93],
  'hero:pig/happy': [0.5, 0.93],
  'prop:monkey-ride': [0.5, 0.74],
  'prop:monkey-cover': [0.22, 0.9],
  'prop:monkey-tail': [0.5, 0.06],
  'prop:leopard-sit': [0.5, 0.95],
  'prop:leopard-yawn': [0.5, 0.95],
  'prop:leopard-wet': [0.5, 0.95],
  'prop:leopard-brake': [0.5, 0.95],
  'hero:pig/scared': [0.5, 0.95],
  'hero:pig/surprised': [0.5, 0.95],
}
const DISP: Record<string, number> = { pig: PIGD, mon: MOND, leo: LEOD }

/**
 * 天馬和他背上的乘客：天馬的每一個動作都抄一份給乘客（位置照他當下的姿勢算），乘客就真的坐在他身上一起動。
 * 一段戲一個 Rig，動作照時間順序寫（換姿勢、移動都會記住現在的樣子）。
 */
class Rig {
  moves: Move[] = []
  c: Vec
  pose: string
  flip = false
  riders = new Map<string, { spot: Spot; emoji: string; dx: number; dy: number }>()
  /** 小豹現在是新圖還是舊圖（舊圖大 LEO_OLD 倍） */
  leoOld: boolean
  /** 這一段小豹角色的基準大小（劇本寫的 size）是舊圖還是新圖 */
  leoBase: number
  constructor(c: Vec, pose: string, leoOld = true, leoBaseOld = true) {
    this.c = { ...c }; this.pose = pose; this.leoOld = leoOld; this.leoBase = leoBaseOld ? LEOD * LEO_OLD : LEOD
  }
  anchor(spot: Spot, c = this.c, pose = this.pose): Vec {
    const uv = ANCHOR[pose]?.[spot] ?? ANCHOR.idle[spot] ?? [0.6, 0.6]
    return uvAt(c, PD, uv[0], uv[1], this.flip)
  }
  /** 乘客的中心：他圖上的 SEAT 那一點對準天馬的 spot */
  spotOf(id: string, c = this.c, pose = this.pose): Vec {
    const r = this.riders.get(id)!
    const a = this.anchor(r.spot, c, pose)
    const d = DISP[id] * (id === 'leo' && isOldLeo(r.emoji) ? LEO_OLD : 1)
    const [su, sv] = SEAT[r.emoji] ?? [0.5, 0.95]
    // 小豹縮放過（scaleTo）時，引擎以「中心往下 0.42 × 大小」為支點縮放，畫出來的中心跟劇本的 y 差一點，補回來
    const fix = id === 'leo' ? -0.42 * this.leoBase * (1 - d / this.leoBase) : 0
    return { x: r1(a.x - (this.flip ? 0.5 - su : su - 0.5) * d + r.dx), y: r1(a.y - (sv - 0.5) * d + r.dy + fix) }
  }
  push(...m: Move[]) { this.moves.push(...m); return this }
  /** 天馬正在移動的那一段什麼時候結束（換姿勢、乘客換位置時如果他還在動，乘客要跟到他移動結束的那一刻） */
  moveEnd = 0
  /** 乘客挪到新位置要多久：天馬還在移動就跟到他停下來 */
  follow(at: number, dur: number) { return at < this.moveEnd ? r2(Math.max(dur, this.moveEnd - at)) : dur }
  /** 天馬換姿勢：乘客跟著挪到新姿勢的位置 */
  to(at: number, pose: string, dur = 0.1) {
    this.pose = pose
    this.push({ at, actor: 'peg', do: 'swap', emoji: H(pose) })
    for (const id of this.riders.keys()) this.push({ at, actor: id, do: 'moveTo', to: this.spotOf(id), dur: this.follow(at, dur) })
    return this
  }
  /** 天馬（和乘客）移到 c */
  move(at: number, c: Vec, dur: number, ease: Move['ease'] = 'inOut', arc?: number) {
    this.c = { x: r1(c.x), y: r1(c.y) }
    this.moveEnd = r2(at + dur)
    this.push({ at, actor: 'peg', do: 'moveTo', to: this.c, dur, ease, ...(arc ? { arc } : {}) })
    for (const id of this.riders.keys()) this.push({ at, actor: id, do: 'moveTo', to: this.spotOf(id), dur, ease, ...(arc ? { arc } : {}) })
    return this
  }
  /** 一起跳、一起沉（負的是往下沉）、一起抖 */
  all(m: Omit<Move, 'actor'>) {
    this.push({ ...m, actor: 'peg' } as Move)
    for (const id of this.riders.keys()) this.push({ ...m, actor: id } as Move)
    return this
  }
  /** 天馬轉身（乘客也轉身、挪到另一邊） */
  turn(at: number, dur = 0.12) {
    this.flip = !this.flip
    this.push({ at, actor: 'peg', do: 'flip' })
    for (const id of this.riders.keys()) this.push({ at, actor: id, do: 'flip' }, { at, actor: id, do: 'moveTo', to: this.spotOf(id), dur: this.follow(at, dur) })
    return this
  }
  /** 乘客坐上來（從現在的位置跳上去） */
  board(at: number, id: string, spot: Spot, emoji: string, dur = 0.35, arc = 8, dx = 0, dy = 0) {
    this.riders.set(id, { spot, emoji, dx, dy })
    this.push({ at, actor: id, do: 'swap', emoji })
    this.leoScale(at, id, emoji)
    this.push({ at, actor: id, do: 'moveTo', to: this.spotOf(id), dur, ease: 'inOut', arc })
    return this
  }
  /** 乘客換姿勢、換位置（爬到頭上、溜到尾巴） */
  shift(at: number, id: string, emoji: string, spot?: Spot, dur = 0.2, arc = 0, dx?: number, dy?: number) {
    const r = this.riders.get(id)!
    r.emoji = emoji
    if (spot) r.spot = spot
    if (dx !== undefined) r.dx = dx
    if (dy !== undefined) r.dy = dy
    this.push({ at, actor: id, do: 'swap', emoji })
    this.leoScale(at, id, emoji)
    this.push({ at, actor: id, do: 'moveTo', to: this.spotOf(id), dur: this.follow(at, dur), ...(arc ? { arc } : {}) })
    return this
  }
  /** 小豹換新舊圖時補 scaleTo */
  leoScale(at: number, id: string, emoji: string) {
    if (id !== 'leo') return
    const old = isOldLeo(emoji)
    if (old !== this.leoOld) this.push({ at, actor: 'leo', do: 'scaleTo', amount: old ? LEO_OLD : r2(1 / LEO_OLD), dur: 0.01 })
    this.leoOld = old
  }
  /** 乘客下來（之後的動作自己寫） */
  off(id: string) { this.riders.delete(id); return this }
  /** 現在歪了幾度（lean 累加；歪著的時候不要再 move／to／shift，先擺正） */
  tilted = 0
  /**
   * 天馬連人帶乘客一起歪（以天馬的腳底為支點轉 deg 度，正的是順時針、往右倒）：
   * 每個乘客也轉一樣的角度，位置繞著天馬的腳底轉過去，看起來是整疊一起歪
   */
  lean(at: number, deg: number, dur: number, ease: Move['ease'] = 'inOut') {
    this.tilted += deg
    const th = (this.tilted * Math.PI) / 180
    const piv = { x: this.c.x, y: this.c.y + 0.42 * PD }
    this.push({ at, actor: 'peg', do: 'rotateTo', amount: deg, dur, ease })
    for (const id of this.riders.keys()) {
      const base = id === 'leo' ? this.leoBase : DISP[id]
      const c = this.spotOf(id)
      const p = { x: c.x - piv.x, y: c.y + 0.42 * base - piv.y }
      const q = { x: piv.x + p.x * Math.cos(th) - p.y * Math.sin(th), y: piv.y + p.x * Math.sin(th) + p.y * Math.cos(th) }
      this.push({ at, actor: id, do: 'rotateTo', amount: deg, dur, ease }, { at, actor: id, do: 'moveTo', to: { x: r1(q.x), y: r1(q.y - 0.42 * base) }, dur, ease })
    }
    return this
  }
}

/** 小豹換姿勢（不在背上時）：新舊兩張表的大小差 LEO_OLD 倍 */
function leoCtl(old = true) {
  let isOld = old
  return (at: number, pose: string): Move[] => {
    const emoji = `prop:${pose}`
    const out: Move[] = [{ at, actor: 'leo', do: 'swap', emoji }]
    const o = isOldLeo(emoji)
    if (o !== isOld) out.push({ at, actor: 'leo', do: 'scaleTo', amount: o ? LEO_OLD : r2(1 / LEO_OLD), dur: 0.01 })
    isOld = o
    return out
  }
}

/** 在地上一步一小跳走過去（float 的角色引擎不踩步伐，自己寫） */
const walk = (id: string, t0: number, x0: number, x1: number, y: number, steps: number, gap = 0.22, hop = 2): Move[] => Array.from({ length: steps }, (_, i): Move[] => [
  { at: r2(t0 + i * gap), actor: id, do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / steps), y }, dur: r2(gap - 0.02), ease: 'linear' },
  { at: r2(t0 + i * gap), actor: id, do: 'hop', amount: hop, dur: r2(gap - 0.02) },
]).flat()

/** W1 等著的樣子：大家一直有小動作（錯開），t0～t1 */
const waitW1 = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  const end = t1 - 0.2
  for (let at = t0, i = 0; at < end; at = r2(at + 0.45), i++) {
    const who = i % 4
    if (who === 0) out.push({ at, actor: 'peg', do: 'tilt', amount: i % 8 ? 4 : -4, dur: 0.4 }, { at, actor: 'peg', do: 'hop', amount: 1, dur: 0.3 })
    if (who === 1) out.push({ at, actor: 'mon', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(at + 0.22), actor: 'mon', do: 'hop', amount: 2, dur: 0.2 })
    if (who === 2) out.push({ at, actor: 'pig', do: 'hop', amount: 2.2, dur: 0.28 })
    if (who === 3) out.push({ at, actor: 'leo', do: 'tilt', amount: i % 8 === 3 ? 6 : -6, dur: 0.4 })
  }
  return out
}
/** W1 的三個朋友 */
const lineup = (): Actor[] => [pigA(), monA(), leoA()]

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** W1：左邊排隊的三個朋友＋右邊的天馬，上面留給坐上去的乘客 */
const W1F: Frame = { z: 1.55, c: { x: 76, y: 52 } }
/** 天上：AIR 的天馬和三個乘客 */
const AIR = { x: 86, y: 38 }
const AIRF: Frame = { z: 1.6, c: { x: 86, y: 38 } }
/** E：趴著喘的天馬和三個朋友 */
const EF: Frame = { z: 1.55, c: { x: 84, y: 56 } }
const START_W1 = frame(-0.3, 0, W1F)
/** 天上（ride 的猴、豹）：天馬＋乘客佔畫面一半以上；畫面底在 55，地上排隊的朋友整個在畫面外 */
const SKY: Frame = { z: 1.7, c: { x: 92, y: 28.5 } }

const scenes: Scenes = {}
export default scenes

// 天馬會飛！大家都要上天！——他從右上方飛進來，在大家頭上繞一圈、降落、後腳站起來亮相；三個朋友跳著舉手：我也要！（W1）
scenes.show = (() => {
  const S0 = { x: 176, y: 20 }
  return scene({
    duration: 6.6,
    bg: BG,
    actors: [NOMOON, peg('fly', { ...S0 }), ...lineup().map((a) => (a.id === 'pig' ? { ...a, emoji: 'hero:pig/idle' } : a.id === 'mon' ? { ...a, emoji: 'prop:monkey-laugh' } : a))],
    moves: [
      // 從右上方飛進來，飛過大家頭上
      { at: 0.1, actor: 'peg', do: 'moveTo', to: { x: 58, y: 24 }, dur: 1.1, ease: 'out' },
      { at: 0.3, actor: 'peg', do: 'bounce', amount: 1.5, times: 2, dur: 0.8 },
      // 大家抬頭看：哇！
      { at: 0.5, actor: 'pig', do: 'swap', emoji: 'hero:pig/surprised' },
      { at: 0.5, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      { at: 0.6, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
      { at: 0.7, actor: 'leo', do: 'hop', amount: 2, dur: 0.25 },
      // 轉身繞回來，降落
      { at: 1.25, actor: 'peg', do: 'flip' },
      { at: 1.25, actor: 'peg', do: 'swap', emoji: H('flap') },
      { at: 1.25, actor: 'peg', do: 'moveTo', to: { x: 96, y: 34 }, dur: 0.6, ease: 'inOut' },
      { at: 1.9, actor: 'peg', do: 'flip' },
      { at: 1.9, actor: 'peg', do: 'swap', emoji: H('idle') },
      { at: 1.9, actor: 'peg', do: 'moveTo', to: PG, dur: 0.35, ease: 'in' },
      { at: 2.25, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
      // 亮相
      { at: 2.55, actor: 'peg', do: 'swap', emoji: H('show') },
      { at: 2.55, actor: 'peg', do: 'hop', amount: 2, dur: 0.3 },
      // 大家跳著舉手：我也要！
      { at: 2.7, actor: 'pig', do: 'swap', emoji: 'hero:pig/jump' },
      { at: 2.8, actor: 'mon', do: 'swap', emoji: 'prop:monkey-ride' },
      ...leoCtl()(2.9, 'leopard-wave'),
      ...[2.75, 3.3, 3.85, 4.4].flatMap((at): Move[] => [
        { at, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
        { at: r2(at + 0.12), actor: 'mon', do: 'hop', amount: 3.5, dur: 0.3 },
        { at: r2(at + 0.24), actor: 'leo', do: 'hop', amount: 3, dur: 0.3 },
      ]),
      { at: 3.6, actor: 'peg', do: 'tilt', amount: -4, dur: 0.4 },
      // 好啊！得意地點點頭（W1）
      { at: 4.4, actor: 'peg', do: 'swap', emoji: H('smug') },
      { at: 4.4, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.25 },
      { at: 4.95, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
      ...leoCtl(false)(5.05, 'leopard'),
      // 大家搶著往前擠：我先！我先！
      { at: 5.1, actor: 'mon', do: 'moveTo', to: { x: M0 + 6, y: ground(0, MOND).y }, dur: 0.2 },
      { at: 5.1, actor: 'mon', do: 'hop', amount: 3, dur: 0.2 },
      { at: 5.35, actor: 'pig', do: 'moveTo', to: { x: P0 + 7, y: ground(0, PIGD).y }, dur: 0.2 },
      { at: 5.35, actor: 'pig', do: 'hop', amount: 3, dur: 0.2 },
      { at: 5.35, actor: 'mon', do: 'moveTo', to: { x: M0, y: ground(0, MOND).y }, dur: 0.2 },
      { at: 5.6, actor: 'leo', do: 'hop', amount: 3.5, dur: 0.3 },
      { at: 5.6, actor: 'pig', do: 'moveTo', to: { x: P0, y: ground(0, PIGD).y }, dur: 0.2 },
      { at: 5.85, actor: 'mon', do: 'hop', amount: 3.5, dur: 0.28 },
      // 天馬甩一甩鬃毛，換一個更臭屁的樣子
      { at: 5.2, actor: 'peg', do: 'tilt', amount: -10, dur: 0.3 },
      { at: 5.5, actor: 'peg', do: 'swap', emoji: H('show') },
      { at: 5.5, actor: 'peg', do: 'hop', amount: 2.5, dur: 0.3 },
      { at: 5.95, actor: 'peg', do: 'swap', emoji: H('smug') },
      { at: 5.95, actor: 'peg', do: 'tilt', amount: 8, dur: 0.3 },
      ...waitW1(6.1, 6.6),
    ],
    fx: [
      { at: 0.4, kind: 'burst', x: 80, y: 26, emoji: '✨', n: 6, scale: 0.7, dur: 0.7 },
      { at: 0.55, kind: 'pop', x: 44, y: 48, emoji: '❗', scale: 1.1, dur: 0.6 },
      { at: 0.65, kind: 'pop', x: 66, y: 50, emoji: '❗', scale: 1.1, dur: 0.6 },
      { at: 2.25, kind: 'puff', x: PG.x, y: 77, dur: 0.45 },
      { at: 2.6, kind: 'burst', x: PG.x + 2, y: 40, emoji: '✨', n: 8, scale: 0.8, dur: 0.8 },
      { at: 2.8, kind: 'burst', x: 52, y: 46, emoji: '🎵', n: 4, scale: 0.9, dur: 0.7 },
      { at: 3.9, kind: 'burst', x: 52, y: 46, emoji: '💗', n: 5, scale: 0.9, dur: 0.7 },
      { at: 5.2, kind: 'burst', x: 48, y: 46, emoji: '❗', n: 3, scale: 0.9, dur: 0.6 },
      { at: 5.55, kind: 'burst', x: PG.x, y: 40, emoji: '✨', n: 7, scale: 0.8, dur: 0.7 },
    ],
    camera: [frame(-0.3, 0, { z: 1.3, c: { x: 84, y: 44 } }), frame(1.8, 0.7, W1F)],
    cues: [
      { at: 0.1, sfx: 'whoosh' },
      { at: 1.25, sfx: 'whoosh' },
      { at: 2.25, sfx: 'plop' },
      { at: 2.55, sfx: 'cheer' },
      { at: 2.6, say: '天馬會飛！大家都要上天！' },
      { at: 3.3, sfx: 'boing' },
      { at: 4.4, sfx: 'blip' },
      { at: 5.1, sfx: 'boing' },
      { at: 5.5, sfx: 'cheer' },
    ],
  })
})()

// 是小豬！天馬飛不起來！——小豬跳上去一屁股坐下，好重！天馬一沉；拚命拍翅膀只離地一點點，啪一聲趴扁；小豬在他背上彈兩下，
// 跳下來想到辦法：把天馬舉過頭頂跑來跑去，天馬閉著眼睛「飛」得好得意；放下來，小豬走回去（回到 W1）
scenes['ride:豬'] = (() => {
  const rig = new Rig(PG, 'smug')
  const PGY = ground(0, PIGD).y
  const LIFT_X = 80
  /** 小豬舉高的手（lift 的手掌在圖的 v 0.12）上放天馬（fly 的腳在圖的 v 0.9） */
  const onPig = (x: number): Vec => ({ x: r1(x - 2), y: r1(PGY + (0.12 - 0.5) * PIGD - (0.9 - 0.5) * PD - 3) })
  const carryRun = (t0: number, x0: number, x1: number, steps: number, gap = 0.2): Move[] => [
    ...walk('pig', t0, x0, x1, PGY, steps, gap, 2.5),
    ...Array.from({ length: steps }, (_, i): Move[] => [
      { at: r2(t0 + i * gap), actor: 'peg', do: 'moveTo', to: onPig(x0 + ((x1 - x0) * (i + 1)) / steps), dur: r2(gap - 0.02), ease: 'linear' },
      { at: r2(t0 + i * gap), actor: 'peg', do: 'hop', amount: 2.5, dur: r2(gap - 0.02) },
    ]).flat(),
  ]
  // 小豬走過去、跳上去
  rig.push(
    { at: 0.1, actor: 'pig', do: 'swap', emoji: 'hero:pig/happy' },
    { at: 0.1, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
    ...walk('pig', 0.45, P0, 84, PGY, 3, 0.22),
    { at: 1.12, actor: 'pig', do: 'squash', amount: -0.2, dur: 0.2 },
    { at: 1.15, actor: 'peg', do: 'swap', emoji: H('surprised') },
    { at: 1.15, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 },
    { at: 1.35, actor: 'pig', do: 'flip' },
  )
  rig.pose = 'surprised'
  rig.board(1.35, 'pig', 'back', 'hero:pig/full', 0.35, 10)
  // 咚！好重，一沉
  rig.all({ at: 1.7, do: 'hop', amount: -3, dur: 0.35 })
  rig.push({ at: 1.7, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.3 })
  // 拚命拍翅膀……只離地一點點
  rig.to(2.0, 'flap')
  rig.move(2.05, { x: PG.x, y: PG.y - 4 }, 0.7, 'out')
  rig.all({ at: 2.1, do: 'shake', amount: 0.5, dur: 0.6 })
  // 啪！趴扁
  rig.move(2.78, PG, 0.12, 'in')
  rig.to(2.9, 'pant')
  // 小豬在他背上彈兩下
  rig.all({ at: 3.1, do: 'hop', amount: -1.2, dur: 0.2 })
  rig.push({ at: 3.1, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.25 })
  rig.push({ at: 3.4, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.25 })
  rig.all({ at: 3.4, do: 'hop', amount: -1.2, dur: 0.2 })
  // 小豬跳下來：有辦法了！
  rig.off('pig')
  rig.push(
    { at: 3.7, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
    { at: 3.7, actor: 'pig', do: 'flip' },
    { at: 3.7, actor: 'pig', do: 'moveTo', to: { x: LIFT_X, y: PGY }, arc: 8, dur: 0.35 },
    // 舉起來！天馬閉著眼睛「飛」
    { at: 4.15, actor: 'pig', do: 'swap', emoji: 'hero:pig/lift' },
    { at: 4.15, actor: 'peg', do: 'swap', emoji: H('fly') },
    { at: 4.15, actor: 'peg', do: 'moveTo', to: onPig(LIFT_X), arc: 4, dur: 0.3 },
    { at: 4.45, actor: 'pig', do: 'squash', amount: 0.12, dur: 0.25 },
    // 跑去右邊、轉身跑回來（天馬跟著小豬轉身）
    { at: 4.7, actor: 'peg', do: 'flip' },
    ...carryRun(4.7, LIFT_X, 126, 4, 0.2),
    { at: 5.55, actor: 'pig', do: 'flip' },
    { at: 5.55, actor: 'peg', do: 'flip' },
    ...carryRun(5.55, 126, LIFT_X, 4, 0.2),
    // 放下來
    { at: 6.45, actor: 'peg', do: 'swap', emoji: H('smug') },
    { at: 6.45, actor: 'peg', do: 'moveTo', to: PG, arc: 5, dur: 0.35 },
    { at: 6.45, actor: 'pig', do: 'swap', emoji: 'hero:pig/happy' },
    ...walk('pig', 6.6, LIFT_X, P0, PGY, 4, 0.18),
    { at: 7.35, actor: 'pig', do: 'flip' },
    { at: 7.35, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
    // 旁邊的猴子、小豹笑翻
    { at: 2.95, actor: 'mon', do: 'swap', emoji: 'prop:monkey-laugh' },
    { at: 3.0, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    ...leoCtl()(3.05, 'leopard-happy'),
    { at: 3.1, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 3.5, actor: 'mon', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 4.8, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 5.0, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 5.6, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 6.0, actor: 'leo', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 6.7, actor: 'mon', do: 'swap', emoji: 'prop:monkey-ride' },
    ...leoCtl(true)(6.8, 'leopard'),
    ...waitW1(7.0, 7.9).filter((m) => m.actor !== 'pig'),
  )
  return scene({
    duration: 7.9,
    bg: BG,
    actors: [NOMOON, peg('smug'), ...lineup()],
    moves: rig.moves,
    fx: [
      { at: 1.7, kind: 'burst', x: PG.x + 4, y: 52, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
      { at: 1.75, kind: 'burst', x: PG.x - 6, y: 48, emoji: '💦', n: 4, scale: 0.6, dur: 0.6 },
      { at: 2.2, kind: 'burst', x: PG.x - 4, y: 46, emoji: '💦', n: 5, scale: 0.6, dur: 0.7 },
      { at: 2.9, kind: 'puff', x: PG.x, y: 77, dur: 0.45 },
      { at: 3.85, kind: 'pop', x: LIFT_X - 2, y: 50, emoji: '💡', scale: 0.8, dur: 0.6 },
      { at: 4.8, kind: 'burst', x: 104, y: 34, emoji: '✨', n: 6, scale: 0.7, dur: 0.7 },
      { at: 5.6, kind: 'burst', x: 120, y: 34, emoji: '✨', n: 6, scale: 0.7, dur: 0.7 },
      { at: 3.0, kind: 'burst', x: 58, y: 52, emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
    ],
    camera: [START_W1, { at: 1.7, dur: 0.3, do: 'shake', amount: 0.8 }, { at: 2.9, dur: 0.3, do: 'shake', amount: 1 }, frame(4.0, 0.6, { z: 1.5, c: { x: 94, y: 50 } }), frame(6.5, 0.7, W1F)],
    cues: [
      { at: 0.1, sfx: 'boing' },
      { at: 1.7, sfx: 'bonk' },
      { at: 2.0, sfx: 'bubble' },
      { at: 2.15, say: '是小豬！天馬飛不起來！' },
      { at: 2.9, sfx: 'plop' },
      { at: 3.1, sfx: 'boing' },
      { at: 3.85, sfx: 'blip' },
      { at: 4.45, sfx: 'cheer' },
      { at: 4.7, sfx: 'whoosh' },
      { at: 5.55, sfx: 'whoosh' },
    ],
  })
})()

// —— 地上的高度
const PGY = ground(0, PIGD).y
const MY = ground(0, MOND).y
/** 小豹站在地上時劇本要寫的 y：基準大小 base、現在縮放 s（引擎以中心往下 0.42 × 大小為支點縮放） */
const leoY = (base: number, s: number) => r1(FY - 0.461 * base * s - 0.42 * base * (1 - s))
const LY = leoY(LEOD * LEO_OLD, 1)
const LY_NEW = leoY(LEOD * LEO_OLD, 1 / LEO_OLD)
/** 基準是新圖的小豹（AIR 之後的幾段）站在地上：舊圖、新圖 */
const LYB_OLD = leoY(LEOD, LEO_OLD)
const leoN = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'leo', emoji: `prop:${pose}`, x: 0, y: 0, size: sizeFor(LEOD), float: true, ...more })

/** AIR：天馬拍著翅膀停在天上，三個乘客都在他身上（大家一起上來了的結尾、三個結局的開頭） */
function airRig() {
  const rig = new Rig(AIR, 'flap', false, false)
  rig.riders.set('pig', { spot: 'back', emoji: 'hero:pig/full', dx: 0, dy: 0 })
  rig.riders.set('mon', { spot: 'head', emoji: 'prop:monkey-ride', dx: 0, dy: 0 })
  rig.riders.set('leo', { spot: 'rump', emoji: 'prop:leopard-sit', dx: 0, dy: 0 })
  const list: Actor[] = [
    peg('flap', { ...AIR }),
    pigA('full', { ...rig.spotOf('pig'), flip: false }),
    monA('monkey-ride', { ...rig.spotOf('mon'), flip: false }),
    leoN('leopard-sit', { ...rig.spotOf('leo') }),
  ]
  return { rig, actors: () => list }
}
/** 停在天上：一直拍翅膀、上上下下（t0～t1） */
const hover = (rig: Rig, t0: number, t1: number) => {
  for (let at = t0, i = 0; at < t1 - 0.2; at = r2(at + 0.4), i++) rig.all({ at, do: 'hop', amount: i % 2 ? -2 : 2.2, dur: 0.38 })
}
/** E 的三個朋友：一直有小動作（猴子笑到跳、小豬點頭跳、小豹歪頭又跳），一路演到 t1，每 0.3 秒都有人在動 */
const eIdle = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.22; at = r2(at + 0.3), i++) {
    const who = (['mon', 'pig', 'leo'] as const)[i % 3]
    if (who === 'mon') out.push({ at, actor: 'mon', do: 'hop', amount: 3, dur: 0.25 })
    if (who === 'pig') out.push({ at, actor: 'pig', do: 'hop', amount: 2.2, dur: 0.25 })
    if (who === 'leo') out.push({ at, actor: 'leo', do: 'tilt', amount: i % 2 ? 7 : -7, dur: 0.28 })
  }
  return out
}
/** 喘：肚子一起一伏（看得出來的大小），t0～t1 */
const pant = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.2; at = r2(at + 0.4)) out.push({ at, actor: 'peg', do: 'squash', amount: -0.12, dur: 0.36 })
  return out
}
/** E：天馬喘到噴汗（固定座標，頭上效果不掛在角色身上） */
const eSweat = (t0: number, t1: number): Fx[] => {
  const out: Fx[] = []
  for (let at = t0; at < t1 - 0.3; at = r2(at + 0.8)) out.push({ at, kind: 'burst', x: EP.x - 8, y: 56, emoji: '💦', n: 3, scale: 0.6, dur: 0.5 })
  return out
}

// 是猴子！天馬看不到了！——猴子跳上去歡呼，天馬起飛；猴子爬到他頭上用兩手蒙住他的眼睛，天馬看不到，在天上歪來歪去亂飛；
// 猴子溜到尾巴上倒掛、盪來盪去，放手咚一聲坐在地上大笑；天馬頭暈降落（回到 W1）
scenes['ride:猴'] = (() => {
  const rig = new Rig(PG, 'smug')
  const L = leoCtl()
  rig.push(
    { at: 0.1, actor: 'mon', do: 'hop', amount: 3, dur: 0.3 },
    ...walk('mon', 0.4, M0, 86, MY, 3, 0.2, 2.5),
    { at: 1.05, actor: 'mon', do: 'flip' },
  )
  rig.to(0.95, 'happy')
  rig.board(1.05, 'mon', 'back', 'prop:monkey-ride', 0.35, 10)
  rig.all({ at: 1.4, do: 'hop', amount: -1.5, dur: 0.25 })
  // 起飛
  rig.to(1.65, 'ready')
  rig.to(1.95, 'flap')
  rig.move(1.95, { x: 92, y: 33 }, 0.6, 'out')
  rig.to(2.5, 'fly')
  // 猴子爬到頭上，蒙住眼睛
  rig.shift(2.55, 'mon', 'prop:monkey-cover', 'eye', 0.25, 4, -1, 5)
  rig.to(2.85, 'surprised')
  // 看不到！歪來歪去亂飛
  rig.move(2.95, { x: 74, y: 30 }, 0.42)
  rig.to(3.35, 'flap')
  rig.move(3.4, { x: 104, y: 28 }, 0.45)
  rig.to(3.85, 'surprised')
  rig.move(3.85, { x: 80, y: 35 }, 0.42)
  rig.to(4.3, 'flap')
  rig.move(4.3, { x: 96, y: 31 }, 0.4)
  // 猴子溜到尾巴上倒掛，盪來盪去
  rig.shift(4.7, 'mon', 'prop:monkey-tail', 'tail', 0.3, 4, 0, 0)
  rig.push(
    { at: 5.0, actor: 'mon', do: 'tilt', amount: 14, dur: 0.35, pivot: 'center' },
    { at: 5.35, actor: 'mon', do: 'tilt', amount: -14, dur: 0.35, pivot: 'center' },
  )
  rig.to(4.75, 'surprised')
  rig.move(4.9, { x: 100, y: PG.y - 8 }, 0.5)
  // 放手：咚！坐在地上大笑
  const MX = 124
  rig.off('mon')
  rig.push(
    { at: 5.7, actor: 'mon', do: 'swap', emoji: 'prop:monkey-laugh' },
    { at: 5.7, actor: 'mon', do: 'moveTo', to: { x: MX, y: MY }, dur: 0.25, ease: 'in' },
    { at: 5.95, actor: 'mon', do: 'squash', amount: 0.25, dur: 0.25 },
    ...walk('mon', 6.3, MX, M0, MY, 4, 0.2, 2.5),
    { at: 7.1, actor: 'mon', do: 'flip' },
    { at: 7.1, actor: 'mon', do: 'swap', emoji: 'prop:monkey-ride' },
  )
  // 天馬降落，頭暈
  rig.move(5.75, PG, 0.3, 'in')
  rig.to(6.05, 'dizzy')
  rig.push({ at: 6.1, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.4 })
  rig.to(6.8, 'smug')
  rig.push({ at: 6.8, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.25 })
  // 小豬、小豹看呆、笑翻
  rig.push(
    { at: 2.0, actor: 'pig', do: 'swap', emoji: 'hero:pig/surprised' },
    { at: 2.0, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    ...L(3.0, 'leopard-happy'),
    { at: 3.0, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 3.4, actor: 'pig', do: 'swap', emoji: 'hero:pig/laugh' },
    { at: 3.5, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 4.0, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 4.6, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    { at: 5.2, actor: 'leo', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 6.0, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    { at: 6.85, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
    ...L(6.9, 'leopard'),
    ...waitW1(7.25, 7.8).filter((m) => m.actor !== 'mon'),
  )
  return scene({
    duration: 7.8,
    bg: BG,
    actors: [NOMOON, peg('smug'), ...lineup()],
    moves: rig.moves,
    fx: [
      { at: 1.4, kind: 'burst', x: 104, y: 44, emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
      { at: 2.0, kind: 'puff', x: PG.x, y: 77, dur: 0.45 },
      { at: 2.9, kind: 'pop', x: 82, y: 14, emoji: '❓', scale: 0.8, dur: 0.6 },
      { at: 3.45, kind: 'burst', x: 104, y: 14, emoji: '💫', n: 4, scale: 0.6, dur: 0.6 },
      { at: 3.9, kind: 'pop', x: 74, y: 22, emoji: '‼️', scale: 0.8, dur: 0.5 },
      { at: 4.35, kind: 'burst', x: 96, y: 18, emoji: '💦', n: 4, scale: 0.6, dur: 0.6 },
      { at: 5.0, kind: 'burst', x: 118, y: 40, emoji: '😆', n: 2, scale: 0.6, dur: 0.6 },
      { at: 5.95, kind: 'puff', x: MX, y: 77, dur: 0.4 },
      { at: 6.1, kind: 'dizzy', x: PG.x - 6, y: 44, dur: 0.8 },
    ],
    // 天上那幾秒：推近到天馬＋猴子，地上的朋友整個在畫面下面外（畫面底在 55）
    camera: [START_W1, frame(1.8, 0.7, SKY), frame(4.8, 0.5, { z: 1.3, c: { x: 82, y: 50 } }), frame(6.4, 0.7, W1F)],
    cues: [
      { at: 0.1, sfx: 'boing' },
      { at: 1.4, sfx: 'cheer' },
      { at: 1.95, sfx: 'whoosh' },
      { at: 2.7, say: '是猴子！天馬看不到了！' },
      { at: 2.95, sfx: 'whoosh' },
      { at: 3.85, sfx: 'whoosh' },
      { at: 4.7, sfx: 'slide' },
      { at: 5.95, sfx: 'plop' },
      { at: 6.05, sfx: 'boing' },
    ],
  })
})()

// 是小豹！天馬太慢了！——小豹跳上去站在他背上，天馬慢慢飛，小豹打一個大哈欠、抱著胸：好慢喔！跳下來自己跑，一下子就跑到前面、
// 煞車、回頭揮手做鬼臉；天馬拚命追，小豹又咻一聲跑到另一邊，天馬追到趴在地上喘；小豹笑著走回去（回到 W1）
scenes['ride:豹'] = (() => {
  const rig = new Rig(PG, 'smug')
  const LX2 = 122
  rig.push(
    { at: 0.1, actor: 'leo', do: 'hop', amount: 3, dur: 0.3 },
    { at: 0.85, actor: 'leo', do: 'flip' },
  )
  rig.board(0.4, 'leo', 'back', 'prop:leopard-sit', 0.45, 14)
  rig.all({ at: 0.85, do: 'hop', amount: -1.2, dur: 0.22 })
  // 慢慢飛……
  rig.to(1.05, 'ready')
  rig.to(1.35, 'flap')
  rig.move(1.35, { x: 94, y: 38 }, 0.45, 'out')
  rig.move(1.8, { x: 88, y: 33 }, 1.0, 'inOut')
  rig.all({ at: 1.4, do: 'shake', amount: 0.4, dur: 1.2 })
  // 好慢喔：打哈欠、抱胸、尾巴不耐煩
  rig.shift(1.55, 'leo', 'prop:leopard-yawn', undefined, 0.1)
  rig.shift(2.15, 'leo', 'prop:leopard-sit', undefined, 0.1)
  rig.push({ at: 2.35, actor: 'leo', do: 'tilt', amount: 4, dur: 0.25 }, { at: 2.6, actor: 'leo', do: 'tilt', amount: -4, dur: 0.25 })
  // 跳下來自己跑！咻——跑出畫面，一下子就從另一邊跑回來（繞了一圈）
  rig.off('leo')
  const L = leoCtl(false)
  rig.push(
    ...L(2.9, 'leopard-run'),
    { at: 2.9, actor: 'leo', do: 'moveTo', to: { x: -24, y: LY }, arc: 6, dur: 0.5, ease: 'in' },
    { at: 3.45, actor: 'leo', do: 'moveTo', to: { x: 186, y: LY }, dur: 0.01 },
    { at: 3.55, actor: 'leo', do: 'moveTo', to: { x: LX2, y: LY }, dur: 0.3, ease: 'out' },
    ...L(3.85, 'leopard-brake'),
    ...L(4.1, 'leopard-wave'),
    { at: 4.1, actor: 'leo', do: 'moveTo', to: { x: LX2, y: LY_NEW }, dur: 0.01 },
    { at: 4.1, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 4.4, actor: 'leo', do: 'hop', amount: 2, dur: 0.22 },
    // 天馬追過來，小豹又咻一聲跑出去，從左邊跑回自己的位置
    { at: 4.75, actor: 'leo', do: 'flip' },
    ...L(4.75, 'leopard-run'),
    { at: 4.75, actor: 'leo', do: 'moveTo', to: { x: 190, y: LY }, dur: 0.3, ease: 'in' },
    { at: 5.1, actor: 'leo', do: 'moveTo', to: { x: -24, y: LY }, dur: 0.01 },
    { at: 5.2, actor: 'leo', do: 'moveTo', to: { x: L0, y: LY }, dur: 0.35, ease: 'out' },
    ...L(5.55, 'leopard-brake'),
    ...L(5.85, 'leopard-happy'),
    { at: 5.85, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 6.2, actor: 'leo', do: 'shake', amount: 0.6, dur: 0.4 },
    ...L(6.7, 'leopard'),
  )
  rig.to(2.95, 'surprised')
  rig.push({ at: 2.95, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 })
  rig.push({ at: 3.3, actor: 'peg', do: 'tilt', amount: -6, dur: 0.35 })
  // 小豹從右邊回來了？轉身、衝下去追
  rig.turn(3.95)
  rig.to(4.15, 'dash')
  rig.move(4.15, { x: 98, y: PG.y }, 0.5, 'in')
  rig.to(4.8, 'surprised')
  rig.push({ at: 4.8, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 })
  rig.turn(5.3)
  // 追不到，趴在地上喘
  rig.to(5.55, 'pant')
  rig.push({ at: 5.55, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 }, ...pant(5.85, 6.6))
  // 站起來走回原位
  rig.to(6.6, 'smug')
  rig.push(...walk('peg', 6.65, 98, PG.x, PG.y, 2, 0.22, 1.5))
  rig.push(
    { at: 1.6, actor: 'mon', do: 'hop', amount: 2, dur: 0.25 },
    { at: 3.0, actor: 'pig', do: 'swap', emoji: 'hero:pig/surprised' },
    { at: 3.0, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    { at: 3.4, actor: 'mon', do: 'swap', emoji: 'prop:monkey-laugh' },
    { at: 3.45, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 4.3, actor: 'pig', do: 'swap', emoji: 'hero:pig/laugh' },
    { at: 4.4, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 5.0, actor: 'mon', do: 'shake', amount: 0.6, dur: 0.4 },
    { at: 5.7, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    { at: 6.3, actor: 'mon', do: 'swap', emoji: 'prop:monkey-ride' },
    { at: 6.4, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
    ...waitW1(7.1, 7.6).filter((m) => m.actor !== 'peg'),
    { at: 7.15, actor: 'peg', do: 'hop', amount: 1.2, dur: 0.25 },
  )
  return scene({
    duration: 7.6,
    bg: BG,
    actors: [NOMOON, peg('smug'), ...lineup()],
    moves: rig.moves,
    fx: [
      { at: 0.85, kind: 'puff', x: PG.x, y: 77, dur: 0.4 },
      { at: 1.6, kind: 'pop', x: 96, y: 22, emoji: '🥱', scale: 0.8, dur: 0.7 },
      { at: 1.6, kind: 'burst', x: 80, y: 36, emoji: '💦', n: 3, scale: 0.6, dur: 0.6 },
      { at: 3.0, kind: 'burst', x: 40, y: 64, emoji: '💨', n: 3, scale: 0.6, dur: 0.5 },
      { at: 3.85, kind: 'puff', x: LX2 + 4, y: 77, dur: 0.4 },
      { at: 4.1, kind: 'pop', x: LX2, y: 46, emoji: '😜', scale: 0.9, dur: 0.7 },
      { at: 3.95, kind: 'pop', x: 80, y: 26, emoji: '‼️', scale: 0.8, dur: 0.5 },
      { at: 4.85, kind: 'pop', x: 98, y: 40, emoji: '❓', scale: 0.9, dur: 0.6 },
      { at: 5.55, kind: 'puff', x: L0 + 4, y: 77, dur: 0.4 },
      { at: 5.6, kind: 'burst', x: 104, y: 56, emoji: '💦', n: 5, scale: 0.6, dur: 0.6 },
      { at: 5.9, kind: 'burst', x: L0, y: 48, emoji: '😆', n: 2, scale: 0.7, dur: 0.6 },
    ],
    camera: [START_W1, frame(1.3, 0.5, SKY), frame(2.85, 0.5, { z: 1.33, c: { x: 84, y: 48 } }), frame(6.0, 0.8, W1F)],
    cues: [
      { at: 0.1, sfx: 'boing' },
      { at: 1.35, sfx: 'bubble' },
      { at: 1.6, sfx: 'blip' },
      { at: 2.3, say: '是小豹！天馬太慢了！' },
      { at: 2.9, sfx: 'whoosh' },
      { at: 3.55, sfx: 'whoosh' },
      { at: 3.85, sfx: 'slide' },
      { at: 4.15, sfx: 'whoosh' },
      { at: 4.75, sfx: 'whoosh' },
      { at: 5.2, sfx: 'whoosh' },
      { at: 5.55, sfx: 'plop' },
      { at: 5.85, sfx: 'hic' },
    ],
  })
})()

// 大家一起上來了！太多了！——三個一起跳上去：小豬坐背上、猴子坐頭上、小豹站屁股上，他一沉、再一沉；拚命拍翅膀，離地一下又掉回去，
// 再拍到滿頭汗，搖搖晃晃升上天，停在天上上上下下（AIR）
scenes.all = (() => {
  const rig = new Rig(PG, 'smug')
  rig.push(
    { at: 0.1, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 0.15, actor: 'mon', do: 'hop', amount: 3, dur: 0.25 },
    { at: 0.2, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 0.4, actor: 'pig', do: 'flip' },
    { at: 0.6, actor: 'mon', do: 'flip' },
    { at: 0.8, actor: 'leo', do: 'flip' },
  )
  rig.board(0.4, 'pig', 'back', 'hero:pig/full', 0.45, 14)
  rig.to(0.85, 'surprised')
  rig.all({ at: 0.85, do: 'hop', amount: -2, dur: 0.25 })
  rig.board(0.6, 'mon', 'head', 'prop:monkey-ride', 0.45, 16)
  rig.all({ at: 1.05, do: 'hop', amount: -2, dur: 0.25 })
  rig.board(0.8, 'leo', 'rump', 'prop:leopard-sit', 0.45, 12)
  rig.to(1.25, 'scared')
  rig.all({ at: 1.25, do: 'hop', amount: -2.5, dur: 0.3 })
  // 拚命拍翅膀：咻——離地一大截……
  rig.to(1.6, 'flap')
  rig.all({ at: 1.65, do: 'shake', amount: 0.6, dur: 0.3 })
  rig.move(1.85, { x: PG.x, y: PG.y - 16 }, 0.45, 'out')
  rig.push({ at: 2.0, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 })
  // ……咚！掉回地上，壓成一片
  rig.move(2.35, PG, 0.16, 'in')
  rig.to(2.51, 'pant')
  rig.all({ at: 2.51, do: 'hop', amount: 3, dur: 0.25 })
  rig.shift(2.55, 'pig', 'hero:pig/surprised', undefined, 0.1)
  // 爬起來，氣呼呼：再來！拍到臉漲紅、羽毛掉
  rig.to(2.95, 'angry')
  rig.push({ at: 2.95, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 })
  rig.shift(3.0, 'pig', 'hero:pig/full', undefined, 0.1)
  rig.to(3.3, 'flap')
  rig.push({ at: 3.3, actor: 'peg', do: 'tint', filter: RED })
  rig.all({ at: 3.3, do: 'shake', amount: 0.8, dur: 0.4 })
  rig.move(3.4, { x: PG.x - 4, y: PG.y - 10 }, 0.4, 'out')
  // 往下一看——歪了！乘客全部抱緊：猴子蒙住他的眼睛、小豹嚇到、小豬發抖
  rig.to(3.85, 'lookdown')
  rig.shift(3.85, 'mon', 'prop:monkey-cover', 'eye', 0.12, 0, -1, 5)
  rig.shift(3.85, 'leo', 'prop:leopard-brake', undefined, 0.12)
  rig.shift(3.85, 'pig', 'hero:pig/scared', undefined, 0.12)
  rig.lean(4.0, -22, 0.35)
  rig.lean(4.4, 44, 0.45)
  rig.lean(4.9, -22, 0.35)
  // 擺正，再拍——搖搖晃晃升上去
  rig.to(5.3, 'flap')
  rig.shift(5.3, 'mon', 'prop:monkey-ride', 'head', 0.15, 0, 0, 0)
  rig.shift(5.3, 'leo', 'prop:leopard-sit', undefined, 0.15)
  rig.shift(5.3, 'pig', 'hero:pig/full', undefined, 0.15)
  rig.move(5.5, { x: 96, y: 46 }, 0.5)
  rig.move(6.0, AIR, 0.45)
  rig.push({ at: 6.0, actor: 'peg', do: 'tint', filter: '' })
  hover(rig, 6.45, 7.4)
  rig.push(
    { at: 5.7, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 6.5, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 6.75, actor: 'leo', do: 'tilt', amount: -5, dur: 0.3 },
    { at: 7.05, actor: 'pig', do: 'tilt', amount: 5, dur: 0.3 },
  )
  return scene({
    duration: 7.4,
    bg: BG,
    actors: [NOMOON, peg('smug'), ...lineup()],
    moves: rig.moves,
    fx: [
      { at: 0.85, kind: 'burst', x: 96, y: 52, emoji: '💦', n: 3, scale: 0.5, dur: 0.5 },
      { at: 1.25, kind: 'pop', x: 84, y: 30, emoji: '😱', scale: 0.8, dur: 0.7 },
      { at: 1.9, kind: 'burst', x: 92, y: 30, emoji: '💦', n: 4, scale: 0.6, dur: 0.5 },
      { at: 2.51, kind: 'puff', x: PG.x, y: 77, n: 8, scale: 1.4, dur: 0.6 },
      { at: 2.55, kind: 'burst', x: PG.x, y: 70, emoji: '💥', n: 1, scale: 1.0, dur: 0.3 },
      { at: 3.0, kind: 'burst', x: 86, y: 44, emoji: '💢', n: 1, scale: 0.9, dur: 0.5 },
      { at: 3.5, kind: 'burst', x: 112, y: 44, emoji: 'prop:feather', n: 4, scale: 0.9, dur: 0.9 },
      { at: 3.55, kind: 'burst', x: 86, y: 34, emoji: '💦', n: 5, scale: 0.6, dur: 0.6 },
      { at: 3.9, kind: 'pop', x: 84, y: 22, emoji: '‼️', scale: 0.9, dur: 0.5 },
      { at: 4.45, kind: 'burst', x: 112, y: 40, emoji: 'prop:feather', n: 3, scale: 0.9, dur: 0.9 },
      { at: 5.6, kind: 'burst', x: 80, y: 32, emoji: '💦', n: 5, scale: 0.6, dur: 0.6 },
      { at: 6.6, kind: 'burst', x: 70, y: 30, emoji: '💦', n: 4, scale: 0.6, dur: 0.6 },
    ],
    camera: [START_W1, frame(0.85, 0.8, { z: 1.5, c: { x: 96, y: 48 } }), { at: 2.51, dur: 0.35, do: 'shake', amount: 1.4 }, frame(5.4, 1.1, AIRF)],
    cues: [
      { at: 0.85, sfx: 'bonk' },
      { at: 1.05, sfx: 'bonk' },
      { at: 1.25, sfx: 'bonk' },
      { at: 1.4, say: '大家一起上來了！太多了！' },
      { at: 1.85, sfx: 'whoosh' },
      { at: 2.51, sfx: 'bonk' },
      { at: 3.3, sfx: 'bubble' },
      { at: 4.0, sfx: 'slide' },
      { at: 4.4, sfx: 'slide' },
      { at: 5.5, sfx: 'whoosh' },
    ],
  })
})()

// 是川！大家在水裡游！——一條在流的小河冒出來，他翅膀一軟，大家撲通掉進河裡；冒出頭來：天馬當小船在水裡游，
// 小豬坐背上、猴子坐頭上歡呼、小豹濕答答地發抖，順著河漂；爬上岸、甩水（E）
scenes['land:川'] = (() => {
  const { rig: air, actors } = airRig()
  const RS = 64
  const RX = 80
  const RK = 1.75
  const river = (id: string, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:river', ...ground(RX, RS), size: RS, hidden: true, ...more })
  /** 水面：圖的 v 0.7（後面那一層之後再畫一層河的下半截，角色泡在水裡的那一截就被蓋住） */
  const WATER = r1(FY + 0.039 * RS - ((0.961 - 0.7) * RS) / RK - 0.04 * RS)
  const RAFT0 = { x: 60, y: r1(WATER - 0.3 * PD) }
  const RAFT1 = { x: 96, y: RAFT0.y }
  const rig = new Rig(RAFT0, 'fly', false, false)
  rig.flip = false
  /** 濕答答的 leopard-wet 是舊圖（冒出來時已經放大） */
  const L = leoCtl(true)
  // 冒出來前先把乘客擺好（還藏著）
  rig.riders.set('pig', { spot: 'back', emoji: 'hero:pig/full', dx: 0, dy: 0 })
  rig.riders.set('mon', { spot: 'head', emoji: 'prop:monkey-ride', dx: 0, dy: 0 })
  rig.riders.set('leo', { spot: 'rump', emoji: 'prop:leopard-wet', dx: 0, dy: 0 })
  const fall: Record<string, Vec> = { peg: { x: 76, y: r1(WATER - 0.1 * PD) }, pig: { x: 60, y: WATER - 4 }, mon: { x: 94, y: WATER - 4 }, leo: { x: 108, y: WATER - 4 } }
  air.to(0.2, 'tumble')
  const moves: Move[] = [
    ...air.moves,
    // 河出現（pop 會把拉寬重設，pop 之後才拉寬）
    ...['river', 'riverF'].flatMap((id): Move[] => [
      { at: 0.1, actor: id, do: 'pop', dur: 0.3 },
      { at: 0.12, actor: id, do: 'stretchTo', amount: RK, dur: 0.01 },
    ]),
    // 翅膀一軟：大家一起掉下去
    ...(['peg', 'pig', 'mon', 'leo'] as const).flatMap((id, i): Move[] => [
      { at: r2(0.35 + i * 0.05), actor: id, do: 'moveTo', to: fall[id], dur: 0.42, ease: 'in' },
      ...(id === 'peg' ? [] : [{ at: r2(0.35 + i * 0.05), actor: id, do: 'spin', times: i % 2 ? 1 : -1, dur: 0.42, pivot: 'center' } as Move]),
      { at: r2(0.79 + i * 0.05), actor: id, do: 'vanish', dur: 0.08 },
    ]),
    // 水底下換好樣子、擺好位置
    { at: 1.1, actor: 'peg', do: 'swap', emoji: H('fly') },
    { at: 1.1, actor: 'peg', do: 'moveTo', to: RAFT0, dur: 0.01 },
    ...(['pig', 'mon', 'leo'] as const).flatMap((id): Move[] => [
      { at: 1.1, actor: id, do: 'swap', emoji: rig.riders.get(id)!.emoji },
      { at: 1.1, actor: id, do: 'moveTo', to: rig.spotOf(id), dur: 0.01 },
    ]),
    // 冒出來
    { at: 1.2, actor: 'peg', do: 'pop', dur: 0.3 },
    { at: 1.35, actor: 'pig', do: 'pop', dur: 0.25 },
    { at: 1.45, actor: 'mon', do: 'pop', dur: 0.25 },
    { at: 1.55, actor: 'leo', do: 'pop', dur: 0.25 },
    { at: 1.56, actor: 'leo', do: 'scaleTo', amount: LEO_OLD, dur: 0.01 },
  ]
  // 順著河漂（一上一下，起伏大一點），猴子在頭上用手划水
  const W1x = { x: 75, y: RAFT0.y }
  const W2x = { x: 84, y: RAFT0.y }
  rig.move(1.7, W1x, 1.05, 'linear')
  rig.to(2.75, 'surprised')
  rig.move(2.75, W2x, 0.6, 'linear')
  rig.to(3.35, 'fly')
  rig.move(3.35, RAFT1, 0.85, 'linear')
  for (let at = 1.75, i = 0; at < 4.1; at = r2(at + 0.45), i++) rig.all({ at, do: 'hop', amount: i % 2 ? -2.4 : 2.6, dur: 0.43 })
  rig.push(
    // 猴子划水：身體左右甩、水花
    ...[1.8, 2.1, 2.4, 2.7, 3.45, 3.75, 4.05].map((at, i): Move => ({ at, actor: 'mon', do: 'tilt', amount: i % 2 ? 18 : -18, dur: 0.28, pivot: 'center' })),
    ...[2.0, 2.5, 3.1, 3.7].map((at): Move => ({ at, actor: 'leo', do: 'shake', amount: 0.9, dur: 0.4 })),
    { at: 2.2, actor: 'pig', do: 'tilt', amount: 7, dur: 0.4 },
    // 一條魚從水裡跳起來，從他們頭上飛過去——大家嚇一跳
    { at: 2.45, actor: 'fish', do: 'pop', dur: 0.15 },
    { at: 2.5, actor: 'fish', do: 'moveTo', to: { x: 104, y: r1(WATER + 1) }, arc: 30, dur: 0.75, ease: 'linear' },
    { at: 2.5, actor: 'fish', do: 'spin', times: 1, dur: 0.75, pivot: 'center' },
    { at: 3.25, actor: 'fish', do: 'vanish', dur: 0.1 },
    { at: 2.8, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
    { at: 2.85, actor: 'mon', do: 'hop', amount: 3.5, dur: 0.3 },
    // 天馬噗一聲吐出一口水
    { at: 3.35, actor: 'peg', do: 'squash', amount: -0.15, dur: 0.3 },
    { at: 3.95, actor: 'pig', do: 'tilt', amount: -7, dur: 0.4 },
  )
  rig.off('pig').off('mon').off('leo')
  moves.push(...rig.moves,
    // 上岸：大家跳到岸上，天馬爬上來趴著喘
    { at: 4.25, actor: 'pig', do: 'swap', emoji: 'hero:pig/surprised' },
    { at: 4.25, actor: 'pig', do: 'flip' },
    { at: 4.25, actor: 'pig', do: 'moveTo', to: { x: E_PIG, y: PGY }, arc: 10, dur: 0.55 },
    { at: 4.3, actor: 'mon', do: 'flip' },
    { at: 4.3, actor: 'mon', do: 'swap', emoji: 'prop:monkey-laugh' },
    { at: 4.3, actor: 'mon', do: 'moveTo', to: { x: E_MON, y: MY }, arc: 10, dur: 0.55 },
    { at: 4.35, actor: 'leo', do: 'moveTo', to: { x: E_LEO, y: LYB_OLD }, arc: 10, dur: 0.5 },
    { at: 4.4, actor: 'peg', do: 'moveTo', to: EP, arc: 6, dur: 0.5 },
    { at: 4.9, actor: 'peg', do: 'swap', emoji: H('pant') },
    { at: 4.9, actor: 'peg', do: 'squash', amount: 0.12, dur: 0.25 },
    // 河流走了
    ...['river', 'riverF'].flatMap((id): Move[] => [
      { at: 4.6, actor: id, do: 'scaleTo', amount: 0.05, dur: 0.4, ease: 'in' },
      { at: 5.0, actor: id, do: 'vanish', dur: 0.05 },
    ]),
    // 甩水
    { at: 5.1, actor: 'leo', do: 'shake', amount: 1.4, dur: 0.5 },
    { at: 5.2, actor: 'pig', do: 'shake', amount: 1.2, dur: 0.45 },
    { at: 5.3, actor: 'mon', do: 'shake', amount: 1.2, dur: 0.45 },
    ...L(5.65, 'leopard'),
    { at: 5.65, actor: 'leo', do: 'hop', amount: 2, dur: 0.25 },
    { at: 5.75, actor: 'pig', do: 'swap', emoji: 'hero:pig/idle' },
    ...eIdle(5.85, 6.6),
    ...pant(5.2, 6.6),
  )
  return scene({
    duration: 6.6,
    bg: BG,
    actors: [NOMOON, river('river'), ...actors(), { id: 'fish', emoji: 'prop:fish', x: 62, y: r1(WATER + 1), size: 13, float: true, flip: true, hidden: true, pivot: 'center' }, river('riverF', { half: 'bottom', cut: 0.7 })],
    moves,
    fx: [
      { at: 0.15, kind: 'burst', x: RX, y: 66, emoji: 'prop:splash', n: 5, scale: 0.8, dur: 0.6 },
      { at: 0.8, kind: 'burst', x: 66, y: 64, emoji: '💦', n: 7, scale: 1.0, dur: 0.6 },
      { at: 0.9, kind: 'burst', x: 100, y: 64, emoji: '💦', n: 7, scale: 1.0, dur: 0.6 },
      { at: 1.25, kind: 'burst', x: 62, y: 66, emoji: '🫧', n: 4, scale: 0.6, dur: 0.5 },
      ...[1.9, 2.3, 2.7, 3.55, 3.95].map((at): Fx => ({ at, kind: 'burst', x: r1(60 + (36 * (at - 1.7)) / 2.5 - 16), y: 68, emoji: '💦', n: 3, scale: 0.6, dur: 0.4 })),
      { at: 2.45, kind: 'burst', x: 62, y: 68, emoji: '💦', n: 5, scale: 0.6, dur: 0.45 },
      { at: 2.8, kind: 'pop', x: 80, y: 26, emoji: '‼️', scale: 0.9, dur: 0.5 },
      { at: 3.25, kind: 'burst', x: 104, y: 68, emoji: '💦', n: 5, scale: 0.6, dur: 0.45 },
      { at: 3.38, kind: 'burst', x: 70, y: 52, emoji: '💦', n: 7, scale: 0.8, dur: 0.55 },
      { at: 5.1, kind: 'burst', x: E_LEO, y: 58, emoji: '💦', n: 5, scale: 0.6, dur: 0.5 },
      { at: 5.2, kind: 'burst', x: E_PIG, y: 58, emoji: '💦', n: 5, scale: 0.6, dur: 0.5 },
      { at: 5.3, kind: 'burst', x: E_MON, y: 60, emoji: '💦', n: 5, scale: 0.6, dur: 0.5 },
      { at: 5.4, kind: 'burst', x: EP.x - 8, y: 58, emoji: '💦', n: 3, scale: 0.6, dur: 0.6 },
      ...eSweat(6.0, 6.6),
    ],
    camera: [frame(-0.3, 0, AIRF), frame(0.2, 0.7, { z: 1.5, c: { x: 82, y: 56 } }), { at: 0.82, dur: 0.3, do: 'shake', amount: 1.1 }, frame(4.2, 0.8, EF)],
    cues: [
      { at: 0.1, sfx: 'splash' },
      { at: 0.35, sfx: 'whoosh' },
      { at: 0.82, sfx: 'splash' },
      { at: 0.95, sfx: 'splash' },
      { at: 1.25, sfx: 'bubble' },
      { at: 1.6, say: '是川！大家在水裡游！' },
      { at: 2.45, sfx: 'splash' },
      { at: 3.25, sfx: 'plop' },
      { at: 3.38, sfx: 'splash' },
      { at: 4.25, sfx: 'boing' },
      { at: 4.9, sfx: 'plop' },
      { at: 5.1, sfx: 'splash' },
    ],
  })
})()

// 是家！大家都黑黑的！——右邊冒出一間大房子，大家一個一個掉進煙囪（冒黑煙）；門口一個一個走出來，站在米白色的牆前面：
// 猴子全身灰黑、睜開一雙白眼睛眨一眨、咳出一口黑煙；小豬也是；小豹整隻黑到只剩白眼睛白牙；天馬最後卡在門口只擠出前半身，
// 灰灰的、眼睛眨呀眨，抖一抖，啵一聲擠出來；大家一起甩掉黑灰，房子不見，走回原位（E）
scenes['land:家'] = (() => {
  const { rig: air, actors } = airRig()
  const HS = 56
  const HX = 116
  const HOUSE = ground(HX, HS)
  const CHIM = uvAt(HOUSE, HS, 0.76, 0.06)
  /** 灰黑色、留著輪廓（不是一團咖啡色） */
  const SOOT = 'grayscale(1) brightness(0.5) contrast(1.35)'
  const PSOOT = 'grayscale(1) brightness(0.62) contrast(1.3)'
  const L = leoCtl(false)
  /** 站在牆前面的位置：小豬在門左邊、猴子在門右邊；小豹走到左邊草地上 */
  const PIGX = 98
  const MONX = 134
  const LEOX = 70
  /** 一雙白眼睛貼在臉上（prop:eyes 的眼睛在圖的 v 0.72） */
  const EYE = 9
  const eyesAt = (face: Vec): Vec => ({ x: face.x, y: r1(face.y - 0.22 * EYE) })
  const PIG_FACE = uvAt(ground(PIGX, PIGD), PIGD, 0.42, 0.33)
  const MON_FACE = uvAt(ground(MONX, MOND), MOND, 0.5, 0.27, true)
  const PEG_AT = { x: HX + 4, y: PG.y }
  const PEG_FACE = uvAt(PEG_AT, PD, 0.29, 0.37)
  const eyes = (id: string, face: Vec): Actor => ({ id, emoji: 'prop:eyes', ...eyesAt(face), size: sizeFor(EYE), float: true, hidden: true })
  /** 眼睛睜開、眨一下、再眨一下 */
  const blink = (id: string, t: number): Move[] => [
    { at: t, actor: id, do: 'pop', dur: 0.2 },
    { at: r2(t + 0.35), actor: id, do: 'squash', amount: 0.8, dur: 0.15 },
    { at: r2(t + 0.9), actor: id, do: 'squash', amount: 0.8, dur: 0.15 },
  ]
  air.to(0.25, 'tumble')
  const dive = (id: string, t: number, k = 0.3): Move[] => [
    { at: t, actor: id, do: 'moveTo', to: { x: CHIM.x, y: CHIM.y - 2 }, arc: 10, dur: 0.4, ease: 'in' },
    { at: t, actor: id, do: 'scaleTo', amount: k, dur: 0.4, ease: 'in' },
    { at: r2(t + 0.4), actor: id, do: 'vanish', dur: 0.06 },
    { at: r2(t + 0.42), actor: 'house', do: 'squash', amount: 0.06, dur: 0.2 },
  ]
  /** 從門口走出來（先在屋子裡染黑、擺到門口，再 pop） */
  const out = (id: string, t: number, y: number, tint = SOOT): Move[] => [
    ...(tint ? [{ at: r2(t - 0.05), actor: id, do: 'tint', filter: tint } as Move] : []),
    { at: r2(t - 0.05), actor: id, do: 'moveTo', to: { x: HX, y }, dur: 0.01 },
    { at: t, actor: id, do: 'pop', dur: 0.25 },
  ]
  const moves: Move[] = [
    ...air.moves,
    { at: 0.1, actor: 'house', do: 'pop', dur: 0.35 },
    // 翅膀一軟，一個一個掉進煙囪
    ...dive('mon', 0.4), ...dive('pig', 0.55), ...dive('leo', 0.7), ...dive('peg', 0.9, 0.2),
    // 屋子裡咚咚咚，煙囪冒黑煙
    { at: 1.35, actor: 'house', do: 'shake', amount: 0.8, dur: 0.4 },
    // 猴子先出來：走到門右邊的牆前面，睜開白眼睛眨一眨，咳出一口黑煙
    { at: 1.55, actor: 'mon', do: 'swap', emoji: 'prop:monkey-ride' },
    { at: 1.55, actor: 'mon', do: 'flip' },
    ...out('mon', 1.6, MY),
    ...walk('mon', 1.75, HX, MONX, MY, 2, 0.2, 2),
    ...blink('emon', 2.2),
    { at: 2.55, actor: 'mon', do: 'squash', amount: 0.18, dur: 0.25 },
    // 小豬出來：走到門左邊，眨眼、咳
    { at: 2.0, actor: 'pig', do: 'swap', emoji: 'hero:pig/surprised' },
    ...out('pig', 2.05, PGY),
    ...walk('pig', 2.2, HX, PIGX, PGY, 2, 0.2, 2),
    ...blink('epig', 2.65),
    { at: 3.0, actor: 'pig', do: 'squash', amount: 0.18, dur: 0.25 },
    // 小豹出來：整隻黑黑的只剩白眼睛白牙，笑著走到左邊
    ...L(2.75, 'leopard-black'),
    ...out('leo', 2.8, LYB_OLD, ''),
    { at: 2.81, actor: 'leo', do: 'scaleTo', amount: LEO_OLD, dur: 0.01 },
    ...walk('leo', 3.0, HX, LEOX, LYB_OLD, 3, 0.2, 2.2),
    { at: 3.7, actor: 'leo', do: 'hop', amount: 2.5, dur: 0.25 },
    // 天馬卡在門口：只有前半身擠出門外（圖只畫左半邊，切口對準門），灰灰的、眼睛眨呀眨
    { at: 3.25, actor: 'peg', do: 'swap', emoji: H('surprised'), half: 'left' },
    { at: 3.3, actor: 'peg', do: 'tint', filter: PSOOT },
    { at: 3.3, actor: 'peg', do: 'moveTo', to: PEG_AT, dur: 0.01 },
    { at: 3.35, actor: 'peg', do: 'pop', dur: 0.25 },
    ...blink('epeg', 3.55),
    { at: 3.75, actor: 'peg', do: 'shake', amount: 1.0, dur: 0.45 },
    { at: 3.75, actor: 'epeg', do: 'shake', amount: 1.0, dur: 0.45 },
    { at: 3.75, actor: 'house', do: 'shake', amount: 0.8, dur: 0.45 },
    { at: 4.3, actor: 'peg', do: 'squash', amount: -0.12, dur: 0.2 },
    { at: 4.3, actor: 'epeg', do: 'vanish', dur: 0.1 },
    // 啵！擠出來，趴在地上
    { at: 4.5, actor: 'peg', do: 'swap', emoji: H('tumble'), half: 'whole' },
    { at: 4.5, actor: 'peg', do: 'moveTo', to: EP, arc: 10, dur: 0.45 },
    { at: 4.5, actor: 'house', do: 'squash', amount: 0.12, dur: 0.25 },
    { at: 4.95, actor: 'peg', do: 'swap', emoji: H('pant') },
    { at: 4.95, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
    // 大家甩一甩：黑灰飛掉
    ...(['mon', 'pig', 'leo', 'peg'] as const).flatMap((id, i): Move[] => [
      { at: r2(5.1 + i * 0.05), actor: id, do: 'shake', amount: 1.3, dur: 0.4 },
      ...(id === 'leo' ? [] : [{ at: r2(5.3 + i * 0.05), actor: id, do: 'tint', filter: '' } as Move]),
    ]),
    { at: 5.25, actor: 'emon', do: 'vanish', dur: 0.1 },
    { at: 5.3, actor: 'epig', do: 'vanish', dur: 0.1 },
    ...L(5.35, 'leopard'),
    { at: 5.4, actor: 'house', do: 'scaleTo', amount: 0.05, dur: 0.35, ease: 'in' },
    { at: 5.75, actor: 'house', do: 'vanish', dur: 0.05 },
    // 走回原位
    { at: 5.55, actor: 'mon', do: 'flip' },
    ...walk('mon', 5.55, MONX, E_MON, MY, 5, 0.2, 2.2),
    { at: 6.55, actor: 'mon', do: 'flip' },
    { at: 5.5, actor: 'pig', do: 'swap', emoji: 'hero:pig/idle' },
    ...walk('pig', 5.55, PIGX, E_PIG, PGY, 4, 0.2, 2),
    { at: 6.35, actor: 'pig', do: 'flip' },
    { at: 5.55, actor: 'leo', do: 'flip' },
    ...walk('leo', 5.55, LEOX, E_LEO, LYB_OLD, 5, 0.2, 2),
    { at: 6.55, actor: 'leo', do: 'flip' },
    ...eIdle(6.6, 7.3),
    ...pant(5.25, 7.3),
  ]
  return scene({
    duration: 7.3,
    bg: BG,
    actors: [NOMOON, { id: 'house', emoji: 'prop:house', ...HOUSE, size: HS, float: true, hidden: true }, ...actors(),
      eyes('emon', MON_FACE), eyes('epig', PIG_FACE), eyes('epeg', PEG_FACE)],
    moves,
    fx: [
      { at: 0.15, kind: 'burst', x: HX, y: 50, emoji: '✨', n: 8, scale: 0.8, dur: 0.6 },
      ...[0.82, 0.97, 1.12, 1.32].map((at): Fx => ({ at, kind: 'puff', x: CHIM.x, y: CHIM.y - 2, dur: 0.4 })),
      { at: 1.4, kind: 'burst', x: CHIM.x, y: CHIM.y - 6, emoji: '⚫', n: 6, scale: 0.6, dur: 0.7 },
      { at: 1.45, kind: 'pop', x: CHIM.x + 4, y: CHIM.y - 10, emoji: '💨', scale: 0.9, dur: 0.6 },
      // 咳出一口黑煙
      { at: 2.55, kind: 'burst', x: MONX + 6, y: 58, emoji: '⚫', n: 4, scale: 0.5, dur: 0.5 },
      { at: 3.0, kind: 'burst', x: PIGX - 6, y: 58, emoji: '⚫', n: 4, scale: 0.5, dur: 0.5 },
      { at: 3.7, kind: 'pop', x: LEOX, y: 50, emoji: '😁', scale: 0.8, dur: 0.6 },
      { at: 3.75, kind: 'pop', x: HX, y: 32, emoji: '‼️', scale: 0.9, dur: 0.5 },
      { at: 4.5, kind: 'burst', x: HX - 4, y: 56, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
      { at: 4.95, kind: 'puff', x: EP.x, y: 77, dur: 0.45 },
      ...[MONX, PIGX, LEOX, EP.x].map((x, i): Fx => ({ at: r2(5.15 + i * 0.05), kind: 'burst', x, y: 60, emoji: '⚫', n: 5, scale: 0.5, dur: 0.5 })),
      { at: 5.45, kind: 'burst', x: HX, y: 56, emoji: '✨', n: 6, scale: 0.7, dur: 0.5 },
      ...eSweat(6.5, 7.3),
    ],
    camera: [frame(-0.3, 0, AIRF), frame(0.15, 0.9, { z: 1.5, c: { x: 104, y: 50 } }), { at: 4.5, dur: 0.3, do: 'shake', amount: 1 }, frame(5.4, 0.8, EF)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.82, sfx: 'plop' },
      { at: 0.97, sfx: 'plop' },
      { at: 1.12, sfx: 'plop' },
      { at: 1.35, sfx: 'rumble' },
      { at: 1.6, sfx: 'poof' },
      { at: 2.2, sfx: 'blip' },
      { at: 2.4, say: '是家！大家都黑黑的！' },
      { at: 2.55, sfx: 'achoo' },
      { at: 3.0, sfx: 'achoo' },
      { at: 3.75, sfx: 'hic' },
      { at: 4.5, sfx: 'boing' },
      { at: 4.95, sfx: 'plop' },
      { at: 5.1, sfx: 'poof' },
    ],
  })
})()

// 是田！田裡有大家的頭！——一塊一格一格的田冒出來，大家一個一個插進一格裡，只露出頭（猴子舉著手、小豹抱著胸、小豬嚇一跳），
// 天馬倒栽蔥只露屁股和腳在踢；大家一個一個跳出來，小豬拉著天馬的尾巴，啵！天馬飛出來趴在地上喘，田不見（E）
scenes['land:田'] = (() => {
  const { rig: air, actors } = airRig()
  const FS = 70
  const FX = 82
  const FK = 1.45
  const F0 = ground(FX, FS)
  const BASE = r1(F0.y + 0.42 * FS)
  /** 田的圖上 (u, v) 拉寬以後在舞台上的位置 */
  const fieldAt = (u: number, v: number): Vec => ({ x: r1(FX + (u - 0.5) * FS * FK), y: r1(BASE - (BASE - (F0.y + (v - 0.5) * FS)) / FK) })
  const TL = fieldAt(0.29, 0.5)
  const TR = fieldAt(0.72, 0.5)
  const BL = fieldAt(0.29, 0.76)
  const BR = fieldAt(0.72, 0.76)
  const L = leoCtl(false)
  /** 只露出上面一截（cut）：切口落在格子中間 */
  const headAt = (sq: Vec, d: number, cut: number, s = 1): Vec => ({ x: sq.x, y: r1(sq.y + 1 - (cut - 0.5) * d * s) })
  const PCUT = 0.58
  const PEGIN = headAt(TR, PD, PCUT)
  const TAIL = uvAt(PEGIN, PD, 0.5, 0.12)
  const plant = (id: string, t: number, sq: Vec, d: number, emoji: string, cut: number): Move[] => [
    { at: t, actor: id, do: 'moveTo', to: { x: sq.x, y: r1(sq.y - 0.461 * d) }, arc: 4, dur: 0.42, ease: 'in' },
    { at: r2(t + 0.42), actor: id, do: 'swap', emoji, half: 'top', cut },
    { at: r2(t + 0.42), actor: id, do: 'moveTo', to: headAt(sq, d, cut), dur: 0.06 },
    { at: r2(t + 0.42), actor: id, do: 'squash', amount: 0.2, dur: 0.2 },
  ]
  air.to(0.2, 'tumble')
  const PULLX = 94
  const moves: Move[] = [
    ...air.moves,
    { at: 0.1, actor: 'field', do: 'pop', dur: 0.3 },
    { at: 0.12, actor: 'field', do: 'stretchTo', amount: FK, dur: 0.01 },
    // 一個一個插進田裡
    ...plant('mon', 0.35, TL, MOND, 'prop:monkey-ride', 0.5),
    ...plant('leo', 0.45, BR, LEOD, 'prop:leopard-sit', 0.52),
    ...plant('pig', 0.55, BL, PIGD, 'hero:pig/surprised', 0.5),
    { at: 0.6, actor: 'peg', do: 'swap', emoji: H('plunge') },
    ...plant('peg', 0.65, TR, PD, H('plunge'), PCUT),
    // 在田裡：頭左看右看、互看，猴子的手一直揮，天馬的腳一直踢（苗被踢飛）
    ...[1.2, 1.55, 1.9, 2.25, 2.6, 4.0].map((at): Move => ({ at, actor: 'peg', do: 'shake', amount: 1.6, dur: 0.32 })),
    ...[1.3, 1.65, 2.0, 2.35, 2.7].map((at): Move => ({ at, actor: 'peg', do: 'hop', amount: 2.5, dur: 0.22 })),
    // 小豬：往右看（看天馬的屁股）、轉回來、嚇一跳
    { at: 1.3, actor: 'pig', do: 'flip' },
    { at: 1.3, actor: 'pig', do: 'tilt', amount: 8, dur: 0.3 },
    { at: 1.95, actor: 'pig', do: 'flip' },
    { at: 2.4, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
    { at: 2.7, actor: 'pig', do: 'tilt', amount: -8, dur: 0.3 },
    // 小豹：轉頭看小豬、又轉回去，好無聊地歪頭
    { at: 1.5, actor: 'leo', do: 'flip' },
    { at: 1.8, actor: 'leo', do: 'tilt', amount: -7, dur: 0.3 },
    { at: 2.2, actor: 'leo', do: 'flip' },
    { at: 2.55, actor: 'leo', do: 'tilt', amount: 7, dur: 0.3 },
    // 猴子：手一直揮、一直跳
    ...[1.25, 1.6, 1.95, 2.3, 2.65].map((at, i): Move => ({ at, actor: 'mon', do: i % 2 ? 'tilt' : 'hop', amount: i % 2 ? 12 : 2, dur: 0.28 })),
    // 啵！啵！一個一個跳出來
    { at: 2.95, actor: 'mon', do: 'swap', emoji: 'prop:monkey-laugh', half: 'whole' },
    { at: 2.95, actor: 'mon', do: 'flip' },
    { at: 2.95, actor: 'mon', do: 'moveTo', to: { x: E_MON, y: MY }, arc: 12, dur: 0.45 },
    ...L(3.25, 'leopard'),
    { at: 3.25, actor: 'leo', do: 'swap', emoji: 'prop:leopard', half: 'whole' },
    { at: 3.25, actor: 'leo', do: 'moveTo', to: { x: E_LEO, y: LYB_OLD }, arc: 10, dur: 0.4 },
    { at: 3.55, actor: 'pig', do: 'swap', emoji: 'hero:pig/pull', half: 'whole' },
    { at: 3.55, actor: 'pig', do: 'flip' },
    { at: 3.55, actor: 'pig', do: 'moveTo', to: { x: PULLX, y: PGY }, arc: 10, dur: 0.4 },
    // 小豬拉尾巴：嘿——咻！
    { at: 4.0, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.5 },
    { at: 4.0, actor: 'pig', do: 'tilt', amount: -8, dur: 0.5 },
    { at: 4.0, actor: 'mon', do: 'hop', amount: 2, dur: 0.25 },
    { at: 4.3, actor: 'leo', do: 'hop', amount: 2, dur: 0.25 },
    // 啵！天馬飛出來，小豬一屁股跌坐
    { at: 4.55, actor: 'peg', do: 'swap', emoji: H('tumble'), half: 'whole' },
    { at: 4.55, actor: 'peg', do: 'moveTo', to: EP, arc: 14, dur: 0.5 },
    { at: 4.55, actor: 'pig', do: 'swap', emoji: 'hero:pig/fall' },
    { at: 4.55, actor: 'pig', do: 'moveTo', to: { x: 74, y: PGY }, dur: 0.3, ease: 'out' },
    { at: 5.05, actor: 'peg', do: 'swap', emoji: H('pant') },
    { at: 5.05, actor: 'peg', do: 'squash', amount: 0.15, dur: 0.25 },
    { at: 5.0, actor: 'field', do: 'scaleTo', amount: 0.05, dur: 0.4, ease: 'in' },
    { at: 5.4, actor: 'field', do: 'vanish', dur: 0.05 },
    // 小豬爬起來走回去
    { at: 5.2, actor: 'pig', do: 'swap', emoji: 'hero:pig/idle' },
    { at: 5.2, actor: 'pig', do: 'flip' },
    ...walk('pig', 5.25, 74, E_PIG, PGY, 4, 0.2, 2),
    { at: 6.05, actor: 'pig', do: 'flip' },
    { at: 5.4, actor: 'mon', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: 5.7, actor: 'leo', do: 'tilt', amount: 6, dur: 0.3 },
    ...eIdle(5.85, 6.6).filter((m) => m.actor !== 'pig' || m.at > 6.1),
    ...pant(5.35, 6.6),
  ]
  return scene({
    duration: 6.6,
    bg: BG,
    actors: [NOMOON, { id: 'field', emoji: 'prop:field', ...F0, size: FS, float: true, hidden: true }, ...actors()],
    moves,
    fx: [
      { at: 0.15, kind: 'burst', x: FX, y: 60, emoji: '🌱', n: 6, scale: 0.7, dur: 0.6 },
      { at: 0.77, kind: 'burst', ...TL, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 0.87, kind: 'burst', ...BR, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 0.97, kind: 'burst', ...BL, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 1.07, kind: 'burst', ...TR, emoji: '🟤', n: 5, scale: 0.6, dur: 0.45 },
      ...[1.25, 1.6, 1.95, 2.3, 2.65].map((at): Fx => ({ at, kind: 'burst', x: TR.x, y: r1(TR.y - 2), emoji: '🌱', n: 4, scale: 0.9, dur: 0.45 })),
      { at: 1.4, kind: 'pop', x: BL.x, y: r1(BL.y - 16), emoji: '❓', scale: 0.7, dur: 0.5 },
      { at: 2.4, kind: 'pop', x: BL.x, y: r1(BL.y - 16), emoji: '❗', scale: 0.7, dur: 0.4 },
      { at: 2.95, kind: 'burst', ...TL, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 3.25, kind: 'burst', ...BR, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 3.55, kind: 'burst', ...BL, emoji: '🟤', n: 4, scale: 0.5, dur: 0.4 },
      { at: 3.95, kind: 'line', actor: 'pig', dx: 6, dy: -1, to: TAIL, color: '#F2C230', width: 1.6, dur: 0.6 },
      { at: 4.55, kind: 'burst', ...TR, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
      { at: 4.6, kind: 'burst', ...TR, emoji: '🟤', n: 6, scale: 0.6, dur: 0.5 },
      { at: 5.05, kind: 'puff', x: EP.x, y: 77, dur: 0.45 },
      { at: 5.0, kind: 'burst', x: FX, y: 64, emoji: '✨', n: 6, scale: 0.7, dur: 0.5 },
      ...eSweat(5.8, 6.6),
    ],
    camera: [frame(-0.3, 0, AIRF), frame(0.15, 0.6, { z: 1.55, c: { x: 82, y: 56 } }), frame(1.1, 0.4, { z: 1.8, c: { x: 82, y: 57 } }), frame(2.85, 0.4, { z: 1.55, c: { x: 82, y: 56 } }), { at: 4.55, dur: 0.3, do: 'punch', amount: 0.05, to: TR }, frame(4.7, 0.8, EF)],
    cues: [
      { at: 0.1, sfx: 'poof' },
      { at: 0.77, sfx: 'plop' },
      { at: 0.87, sfx: 'plop' },
      { at: 0.97, sfx: 'plop' },
      { at: 1.07, sfx: 'bonk' },
      { at: 1.4, say: '是田！田裡有大家的頭！' },
      { at: 2.95, sfx: 'poof' },
      { at: 3.25, sfx: 'poof' },
      { at: 3.55, sfx: 'poof' },
      { at: 4.0, sfx: 'slide' },
      { at: 4.55, sfx: 'boing' },
      { at: 5.05, sfx: 'plop' },
    ],
  })
})()

// 天馬累了。大家跑，天馬飛！——天馬趴在地上喘；小豬想到辦法（💡），三個一起鑽到他底下把他舉起來，他閉著眼睛張開翅膀；
// 大家跑過去、轉身跑回來，他得意地站起來亮相，大家把他拋上去、接住、再拋：天馬「飛」！
scenes.end = (() => {
  const L = leoCtl(true)
  const UX: Record<string, number> = { pig: 72, mon: 86, leo: 100 }
  const HANDS = 59
  const ON_FLY = r1(HANDS - 0.4 * PD)
  const ON_SHOW = r1(HANDS - 0.461 * PD)
  const PX0 = 86
  const ys: Record<string, number> = { pig: PGY, mon: MY, leo: LY_NEW }
  /** 大家一起跑（天馬在手上跟著顛） */
  const run = (t0: number, dx0: number, dx1: number, steps: number, gap = 0.2, py = ON_FLY): Move[] => [
    ...(['pig', 'mon', 'leo'] as const).flatMap((id) => walk(id, t0, UX[id] + dx0, UX[id] + dx1, ys[id], steps, gap, 2.2)),
    ...walk('peg', t0, PX0 + dx0, PX0 + dx1, py, steps, gap, 2),
  ]
  const turnAll = (at: number): Move[] => ['pig', 'mon', 'leo', 'peg'].map((actor): Move => ({ at, actor, do: 'flip' }))
  return scene({
    duration: 7.9,
    bg: BG,
    actors: [NOMOON, peg('pant', { ...EP }), pigA('idle', { ...ground(E_PIG, PIGD) }), monA('monkey-laugh', { ...ground(E_MON, MOND) }), leoA('leopard', { x: E_LEO, flip: false })],
    moves: [
      ...pant(0.1, 1.4),
      // 小豬想到辦法
      { at: 0.3, actor: 'pig', do: 'swap', emoji: 'hero:pig/ponder' },
      { at: 0.35, actor: 'mon', do: 'hop', amount: 2, dur: 0.25 },
      { at: 0.75, actor: 'pig', do: 'swap', emoji: 'hero:pig/know' },
      { at: 0.75, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.25 },
      { at: 0.8, actor: 'leo', do: 'hop', amount: 2, dur: 0.25 },
      // 三個一起鑽到他底下
      ...walk('pig', 1.05, E_PIG, UX.pig, PGY, 3, 0.15, 2),
      ...walk('mon', 1.05, E_MON, UX.mon, MY, 3, 0.15, 2),
      ...walk('leo', 1.05, E_LEO, UX.leo, LY, 2, 0.2, 2),
      // 舉起來！
      { at: 1.55, actor: 'pig', do: 'swap', emoji: 'hero:pig/lift' },
      { at: 1.55, actor: 'mon', do: 'swap', emoji: 'prop:monkey-lift' },
      ...L(1.55, 'leopard-lift'),
      { at: 1.55, actor: 'leo', do: 'moveTo', to: { x: UX.leo, y: LY_NEW }, dur: 0.01 },
      { at: 1.6, actor: 'peg', do: 'swap', emoji: H('fly') },
      { at: 1.6, actor: 'peg', do: 'moveTo', to: { x: PX0, y: ON_FLY }, arc: 3, dur: 0.35, ease: 'out' },
      ...(['pig', 'mon', 'leo'] as const).map((actor): Move => ({ at: 1.95, actor, do: 'squash', amount: 0.12, dur: 0.25 })),
      // 跑！往左、轉身往右、再回來
      { at: 2.1, actor: 'pig', do: 'flip' },
      { at: 2.1, actor: 'mon', do: 'flip' },
      ...run(2.15, 0, -34, 5, 0.2),
      ...turnAll(3.2),
      ...run(3.25, -34, 28, 7, 0.2),
      ...turnAll(4.7),
      ...run(4.75, 28, 0, 4, 0.2),
      // 他得意地站起來亮相；大家把他拋上去、接住
      { at: 5.6, actor: 'peg', do: 'swap', emoji: H('show') },
      { at: 5.6, actor: 'peg', do: 'moveTo', to: { x: PX0, y: ON_SHOW }, dur: 0.1 },
      ...[6.1, 6.85].flatMap((at): Move[] => [
        ...(['pig', 'mon', 'leo'] as const).map((actor, i): Move => ({ at: r2(at + i * 0.03), actor, do: 'hop', amount: 3, dur: 0.3 })),
        { at, actor: 'peg', do: 'hop', amount: 12, dur: 0.6 },
        { at: r2(at + 0.05), actor: 'peg', do: 'swap', emoji: H('fly') },
        { at: r2(at + 0.55), actor: 'peg', do: 'swap', emoji: H('show') },
      ]),
      { at: 7.5, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
      ...(['pig', 'mon', 'leo'] as const).map((actor, i): Move => ({ at: r2(7.5 + i * 0.05), actor, do: 'hop', amount: 2, dur: 0.25 })),
    ],
    fx: [
      { at: 0.2, kind: 'burst', x: EP.x - 10, y: 56, emoji: '💦', n: 3, scale: 0.6, dur: 0.6 },
      { at: 0.8, kind: 'pop', x: E_PIG, y: 44, emoji: '💡', scale: 0.8, dur: 0.6 },
      { at: 2.0, kind: 'burst', x: PX0, y: 26, emoji: '✨', n: 6, scale: 0.7, dur: 0.6 },
      { at: 3.3, kind: 'burst', x: 60, y: 24, emoji: '✨', n: 6, scale: 0.7, dur: 0.6 },
      { at: 4.4, kind: 'burst', x: 104, y: 24, emoji: '✨', n: 6, scale: 0.7, dur: 0.6 },
      { at: 5.65, kind: 'burst', x: PX0, y: 20, emoji: '🎉', n: 8, scale: 0.8, dur: 0.8 },
      { at: 6.4, kind: 'burst', x: PX0, y: 14, emoji: '✨', n: 8, scale: 0.8, dur: 0.6 },
      { at: 7.15, kind: 'burst', x: PX0, y: 14, emoji: '⭐', n: 8, scale: 0.8, dur: 0.6 },
    ],
    camera: [frame(-0.3, 0, EF), frame(1.5, 0.7, { z: 1.33, c: { x: 82, y: 46 } })],
    cues: [
      { at: 0.4, say: '天馬累了。大家跑，天馬飛！' },
      { at: 0.75, sfx: 'blip' },
      { at: 1.6, sfx: 'boing' },
      { at: 2.15, sfx: 'whoosh' },
      { at: 3.25, sfx: 'whoosh' },
      { at: 4.75, sfx: 'whoosh' },
      { at: 5.6, sfx: 'cheer' },
      { at: 6.1, sfx: 'boing' },
      { at: 6.85, sfx: 'boing' },
    ],
  })
})()
