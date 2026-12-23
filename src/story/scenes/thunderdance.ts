import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 一打雷就想跳：雷公（hero:thunder）的第三本。第一本「雷公打雷」鼓破了到處找東西敲來求雨、第二本「電太多了」晚上來送電；
// 這本是白天的草坡，他打大鼓給大家跳舞。笑點是「他怎麼打，大家就怎麼跳」：同一群體型差很多的朋友（大象最大最重、小豬中等、青蛙最小跳最高）
// 跟著節拍，身體做出各種誇張的跳法。鼓聲（bonk）一律對在鼓槌打到鼓面那一格，大家起跳在這一拍、落地剛好在下一拍（jumpAll）。
// 好好聽：大家在玩，他拍翅膀飛下來，大鼓咚一聲掉在他前面；他亮相、咚咚咚，音符飛出來，大家閉眼跟著搖（W1）。
// 他打一下，大家跳一下：咚！一起跳；咚！再跳（小豬翻跟斗、青蛙翻跟斗）；他假裝要敲、沒敲——青蛙已經自己跳上去了，大家笑他；咚！咚咚！（W1）
// 來一個＿的（全部都要；笑法各不一樣：快是亂、慢是等、小是嚇一跳）：
//   快：他拿鼓槌的手快到變成一團白色旋風（I 表 blur），鼓聲連成一串；大象腿打結倒下去、小豬原地狂跑腳底冒煙、青蛙轉成陀螺，疊成一堆；鼓聲一停他愣住，大家彈回原位。
//   慢：他頭上冒一隻蝸牛，慢慢舉槌……咚——；大家變成慢動作：青蛙跳到半空中僵住下不來（手腳亂划、汗一滴一滴掉），大象單腳一跳一跳找平衡，
//     小豬慢慢落地、打哈欠、站著睡著；他自己也打起瞌睡——醒來趕快咚一下，青蛙啪一聲扁在地上。
//   小：他只伸一根手指輕輕點（I 表 tap），大家聽不到，一個一個把耳朵湊到鼓上（青蛙趴在鼓上）；他忍不住來一下大的——全部被震飛、小豬頭髮炸開。
// 大家一起跳：越跳越高，他也敲著頭上那圈鼓一起跳；青蛙從小豬頭上跳過去又跳回來；大象用力一跳，落地把小豬、青蛙震得彈好高（W2：大象單腳跳舞）。
// 跳到＿上了（都可以，結尾都是 E：大家跳累了癱在地上、太陽在左上角）：
//   天：用力咚一下，大家連大鼓一跳跳到天上（鏡頭跟上去），腳下冒出雲接住；在雲上一彈一彈地跳，大象那朵一次比一次扁——噗！破一個洞，大象掉下去，大家跟著跳下來。
//   晚：一大片夜景（props-52 的 night-sky）用 tint 的 opacity 一格一格淡入（不用 lights 壓暗），星星亮起來，月公公下來一起跳；
//     他身上發金光（GLOW），在夜空前面才看得清楚；月公公跳到頭暈、打哈欠飄回天上，夜景淡出，太陽出來。
//   早：公雞跑進來跳到大象頭上叫、太陽從山後面升起來；大家一下子都掛上黑眼圈，有氣無力地跳、打哈欠、站著睡著；公雞再叫一次，大家嚇得跳起來，公雞被大象彈飛。
// 回馬槍（雷公睡了，大家也在跳）：大家一個一個睡著；他打呼（I 表 snore）就是打雷——一聲轟隆、頭上那圈鼓發光、天空一閃，睡著的大家整個彈起來跳一下，落地還在睡。
// 聲音：鼓 bonk（大聲加 rumble）、快的一串 tap、慢的 bonk＋rumble 拉長、手指點 tap、大的 bonk＋rumble＋crack、跳 boing、落地 plop、
//   天黑 whoosh、星星 clink、公雞 blip、打呼吸氣 bubble、打呼 rumble。
//
// 站位（接戲靠這幾個數字）：雷公 size 40（S）朝左站在 TX，用 smash 往前下方敲他左邊地上的大鼓（DRX，鼓面被打到的點 FACE）；
// 大象 EX、小豬 PX、青蛙 FX 從左到右朝右站好看著他。大象、青蛙的新姿勢（props-52）跟舊圖不同比例，用 poser 換（EK、FK）。
// W1（等「來一個＿的」）：雷公 windup、大象 elephant、小豬 happy、青蛙 frog。W2（等「跳到＿上了」）：同 W1，但大象是 elephant-dance。
// E（三個結局的結尾＝最後一頁的開頭）：雷公 slump、大象 elephant-laugh、小豬 tired、青蛙 frog-flat，太陽 SUN。
// 背景的草坡自己會畫太陽：每一段都放一顆藏起來的日公公（NOSUN），「早」的太陽升起來、E 的太陽才不會跟背景的太陽撞在一起。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Light = NonNullable<Clip['lights']>[number]

/** 晴天的草坡：淺藍天、偏黃的草地（青蛙的綠、大象的灰、小豬的粉紅、雷公的靛藍在上面都看得清楚） */
const BG = { top: '#5DB2EA', bottom: '#D2EEFB', floor: '#D6C47A', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}

/** 一段戲的動作、效果、鏡頭、聲音、燈光：各個小段落丟進來，最後一起交給 scene() */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  lights: Light[] = []
  add(p: { moves?: Move[]; fx?: Fx[]; camera?: Cam[]; cues?: Cue[]; lights?: Light[] }) {
    if (p.moves) this.moves.push(...p.moves)
    if (p.fx) this.fx.push(...p.fx)
    if (p.camera) this.camera.push(...p.camera)
    if (p.cues) this.cues.push(...p.cues)
    if (p.lights) this.lights.push(...p.lights)
    return this
  }
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: by(this.camera), cues: by(this.cues), lights: by(this.lights) }
  }
}

/**
 * 換姿勢會順便換大小的角色（大象、青蛙的新姿勢是另一張道具表畫的，同樣的 size 畫出來大一點）：
 * 記著現在是哪一張，換到不同比例的那張就同一刻 scaleTo 補回來。一個角色的 swap 要照時間順序呼叫。
 */
const poser = (id: string, factors: Record<string, number>, first: string) => {
  let cur = factors[first] ?? 1
  return (at: number, pose: string): Move[] => {
    const k = factors[pose] ?? 1
    const out: Move[] = [{ at, actor: id, do: 'swap', emoji: `prop:${pose}` }]
    if (Math.abs(k - cur) > 1e-6) out.push({ at, actor: id, do: 'scaleTo', amount: +(k / cur).toFixed(4), dur: 0.01 })
    cur = k
    return out
  }
}

// —— 雷公：朝左站在大鼓的右邊，用 smash 往前下方敲鼓面
const S = 40
const G = gy(S)
const TX = 124
const TH = (pose: string) => `hero:thunder/${pose}`
const th = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'th', emoji: TH(pose), x: TX, y: G, size: S, ...more })
const ts = (at: number, pose: string): Move => ({ at, actor: 'th', do: 'swap', emoji: TH(pose) })
/** 晚上他身上發金光（靛藍色的雷公在夜空前面才看得清楚） */
const GLOW = 'drop-shadow(0 0 1.2px #FFF3A6) drop-shadow(0 0 3.2px rgba(255,208,0,0.85))'

// —— 大鼓（props-42 的 big-drum，鼓面朝前；引擎放大 1.26 倍）：smash 的圓球頭（u 0.15、v 0.79）剛好打在鼓面中間偏右下
const DS = 20
const DRX = r1(TX - 0.35 * S - 2)
const DRY = gy(DS)
const drum = (more: Partial<Actor> = {}): Actor => ({ id: 'drum', emoji: 'prop:big-drum', x: DRX, y: DRY, size: DS, ...more })
/** 鼓面上被打到的那一點 */
const FACE: Vec = { x: DRX, y: r1(G + 0.29 * S) }

// —— 大象（體型最大、最重：落地地會震）
const ES = 42
const EX = 42
const EY = gy(ES)
/** props-52 的大象四張比 props-13 的 elephant 畫得滿：同樣的 size 要縮 0.93 才一樣大 */
const EK: Record<string, number> = { 'elephant-dance': 0.93, 'elephant-knot': 0.93, 'elephant-tired': 0.93, 'elephant-sleep': 0.93 }
/** 一開場就是 pose 那一張（新姿勢縮過）：腳底一樣踩在地上 */
const ele = (pose = 'elephant', more: Partial<Actor> = {}): Actor => {
  const size = r2(ES * (EK[pose] ?? 1))
  return { id: 'ele', emoji: `prop:${pose}`, x: EX, y: gy(size), size, flip: true, ...more }
}

// —— 小豬（hero:pig，中等）
const PS = 22
const PX = 70
const PY = gy(PS)
const PIG = (pose: string) => `hero:pig/${pose}`
const pig = (pose = 'happy', more: Partial<Actor> = {}): Actor => ({ id: 'pig', emoji: PIG(pose), x: PX, y: PY, size: PS, flip: true, ...more })
const ps = (at: number, pose: string): Move => ({ at, actor: 'pig', do: 'swap', emoji: PIG(pose) })

// —— 青蛙（最小、跳最高）
const FS = 18
const FX = 91
const FY = gy(FS)
/** props-52 的青蛙四張比 props-4 的 frog 畫得滿：縮 0.85 */
const FK: Record<string, number> = { 'frog-spin': 0.85, 'frog-freeze': 0.85, 'frog-tired': 0.85, 'frog-sleep': 0.85, 'frog-flat': 0.85 }
const frog = (pose = 'frog', more: Partial<Actor> = {}): Actor => {
  const size = r2(FS * (FK[pose] ?? 1))
  return { id: 'frog', emoji: `prop:${pose}`, x: FX, y: gy(size), size, flip: true, ...more }
}

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** 大家都在：大象、小豬、青蛙、大鼓、雷公（他佔畫面高度五成以上） */
const W: Frame = { z: 1.22, c: { x: 83, y: 50 } }
const start = (f: Frame = W) => frame(-0.3, 0, f)

/** 背景的草坡自己會畫一顆太陽：放一顆藏起來的日公公讓它不畫（「早」那一段太陽才從山後面升起來，每一段都要一樣） */
const NOSUN: Actor = { id: 'nosun', emoji: 'prop:sun-happy', x: -60, y: -60, size: 4, hidden: true, float: true }
/** 等著的樣子（W1）：雷公舉著鼓槌、大家站好等他敲 */
const W1 = (): Actor[] => [NOSUN, ele(), pig('happy'), frog(), drum(), th('windup')]

/**
 * 敲一下大鼓：t 是鼓槌打到鼓面那一格。pre 秒前舉槌（windup），打下去換 smash；back 秒後再舉起來（沒給就停在 smash）。
 * big：大聲（0 普通、1 大、2 超大），震動、音符、聲音跟著大。dy：他和鼓都不在地上時（雲上），效果往上移多少。
 */
const hit = (t: number, o: { pre?: number; back?: number; big?: number; notes?: boolean; dy?: number } = {}) => {
  const pre = o.pre ?? 0.22
  const big = o.big ?? 0
  const dy = o.dy ?? 0
  const moves: Move[] = [
    ts(r2(t - pre), 'windup'),
    { at: r2(t - pre + 0.02), actor: 'th', do: 'squash', amount: -(0.08 + 0.05 * big), dur: r2(pre - 0.03) },
    ts(t, 'smash'),
    { at: t, actor: 'th', do: 'squash', amount: 0.12 + 0.05 * big, dur: 0.2 },
    { at: t, actor: 'drum', do: 'squash', amount: 0.12 + 0.06 * big, dur: 0.22 },
  ]
  if (o.back) moves.push(ts(r2(t + o.back), 'windup'))
  const fx: Fx[] = [
    { at: t, kind: 'burst', x: FACE.x, y: r1(FACE.y + dy), emoji: '💥', n: 1, scale: 0.55 + 0.25 * big, dur: 0.25 },
  ]
  if (o.notes !== false) fx.push({ at: r2(t + 0.03), kind: 'burst', x: r1(DRX - 4), y: r1(FACE.y - 12 + dy), emoji: big ? '🎶' : '🎵', n: 2 + big, scale: 0.5 + 0.1 * big, dur: 0.55 })
  const camera: Cam[] = [{ at: t, dur: 0.18 + 0.08 * big, do: 'shake', amount: 0.35 + 0.45 * big }]
  const cues: Cue[] = [{ at: t, sfx: 'bonk' }]
  if (big) cues.push({ at: r2(t + 0.04), sfx: 'rumble' })
  return { moves, fx, camera, cues }
}

/** 一拍跳一下（t 起跳、dur 秒後剛好落在下一拍）：各自的跳法 */
const hopMove = (id: string, t: number, dur: number, amount: number): Move => ({ at: t, actor: id, do: 'hop', amount, dur })
/** 大象落地：地一震、腳邊揚塵 */
const eleLand = (t: number, amount = 0.5): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at: t, kind: 'puff', x: EX, y: 77, dur: 0.35 }],
  camera: [{ at: t, dur: 0.18, do: 'shake', amount }],
})
/** 預備：大家一起蹲一下（拉長再壓扁）等鼓聲 */
const crouch = (t: number, ids = ['ele', 'pig', 'frog'], amount = 0.12, dur = 0.22): Move[] => ids.map((id, i): Move => ({ at: r2(t + 0.03 * i), actor: id, do: 'squash', amount, dur }))

/**
 * 地上的角色（size 34 以下會被引擎放大，離地越高越改成以中心放大）：要讓畫出來的腳底在 feet，劇本的 y 要寫多少。
 * 站在大象頭上、雲上的小豬、青蛙用這個算，才不會飄起來或陷進去
 */
const yOn = (size: number, feet: number) => {
  const k = castScale(size)
  const drawn = (y: number) => {
    const h = 77 - (y + 0.42 * size)
    const fall = 1 - Math.min(1, Math.max(0, (h - 25) / 20))
    const f = 77 - h * (1 + (k - 1) * fall)
    return (y + (f - 0.42 * size * k - y) * fall) + 0.42 * size * k
  }
  let lo = -60, hi = 90
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (drawn(m) < feet) lo = m; else hi = m }
  return r1((lo + hi) / 2)
}

/** 雷公用頭上那一圈鼓（bang：被敲的那面拉到左手邊，在圖的 u 0.17、v 0.33）打拍子：t 打下去，同時跳一下 */
const HALO: Vec = { x: r1(TX - 0.33 * S), y: r1(G - 0.17 * S) }
const haloHit = (t: number, pose = 'bang', amount = 5, dur = 0.45, at: Vec = { x: TX, y: G }) => ({
  moves: [ts(t, pose), { at: t, actor: 'th', do: 'hop', amount, dur }] as Move[],
  fx: [
    { at: t, kind: 'burst', x: r1(at.x - 0.33 * S), y: r1(at.y - 0.17 * S), emoji: '💥', n: 1, scale: 0.45, dur: 0.22 },
    { at: r2(t + 0.03), kind: 'burst', x: r1(at.x - 0.3 * S), y: r1(at.y - 0.3 * S), emoji: '🎵', n: 2, scale: 0.45, dur: 0.5 },
  ] as Fx[],
  cues: [{ at: t, sfx: 'bonk' }] as Cue[],
})

// —— 日公公：結局（E）掛在左上角；「早」那一段從山後面升起來，「天」「晚」的結尾才出來
const SUN: Vec = { x: 35, y: 28 }
const SUN_D = 18
const sun = (more: Partial<Actor> = {}): Actor => ({ id: 'sun', emoji: 'prop:sun-happy', ...SUN, size: sizeFor(SUN_D), float: true, pivot: 'center', ...more })
/** 太陽一鼓一鼓地笑 */
const sunPulse = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.1; at = r2(at + 0.55), i++) out.push({ at, actor: 'sun', do: i % 2 ? 'tilt' : 'squash', amount: i % 2 ? 10 : -0.1, dur: 0.45 })
  return out
}

/** 三個結局的結尾（E＝最後一頁的開頭）：跳累了——雷公癱坐在鼓旁邊、大象坐著笑、小豬彎腰喘、青蛙扁在地上，太陽在左上角 */
const E_ACTORS = (): Actor[] => [NOSUN, sun(), ele('elephant-laugh'), pig('tired'), frog('frog-flat'), drum(), th('slump')]
/** 結尾累癱了還在喘（一直有小動作到最後一格） */
const pant = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.12; at = r2(at + 0.16), i++) {
    const id = ['pig', 'th', 'frog', 'ele'][i % 4]
    out.push({ at, actor: id, do: 'squash', amount: -0.12, dur: 0.3 }, { at, actor: id, do: 'tilt', amount: i % 8 < 4 ? 5 : -5, dur: 0.3 })
  }
  return out
}

type Pose = (at: number, pose: string) => Move[]
/** 這一段的大象、青蛙換姿勢器（從 first 那張開始） */
const elePose = (first = 'elephant') => poser('ele', EK, first)
const frogPose = (first = 'frog') => poser('frog', FK, first)

/**
 * 大家跟著鼓聲跳一下：t 起跳（鼓槌打下去那一格）、dur 秒後剛好落地（下一拍）。
 * 各跳各的：大象只跳一點點、後腳站起來跳舞、落地地一震；小豬縮腳跳；青蛙跳最高。k 換花樣（小豬轉圈、青蛙翻跟斗）。
 */
const jumpAll = (t: number, dur: number, ep: Pose, fp: Pose, k = 0, scale = 1, who = ['ele', 'pig', 'frog']) => {
  const moves: Move[] = []
  const fx: Fx[] = []
  const camera: Cam[] = []
  const land = r2(t + dur)
  if (who.includes('ele')) {
    moves.push(...ep(t, 'elephant-dance'), hopMove('ele', t, dur, r1(3.5 * scale)), ...ep(land, 'elephant'))
    if (k % 2) moves.push({ at: t, actor: 'ele', do: 'tilt', amount: 8, dur })
    const l = eleLand(land, 0.35 + 0.2 * scale)
    fx.push(...l.fx); camera.push(...l.camera)
  }
  if (who.includes('pig')) {
    moves.push(ps(t, 'jump'), hopMove('pig', t, dur, r1(7 * scale)), ps(land, 'happy'))
    if (k % 2) moves.push({ at: t, actor: 'pig', do: 'spin', times: 1, dur, pivot: 'center' })
  }
  if (who.includes('frog')) {
    moves.push(...fp(t, 'frog-jump'), hopMove('frog', t, dur, r1(15 * scale)), ...fp(land, 'frog'))
    if (k % 2) moves.push({ at: t, actor: 'frog', do: 'spin', times: -1, dur, pivot: 'center' })
  }
  return { moves, fx, camera }
}

const scenes: Scenes = {
  // 雷公打雷，好好聽！——草坡上大象、小豬、青蛙在玩；雷公拍著翅膀從右上飛下來降落，一面大鼓從天上咚一聲掉在他前面，
  // 他得意亮相（鼓圈發金光），舉槌——咚！音符從鼓裡飛出來，大家眼睛一亮；再咚、再咚，大家閉眼跟著搖，腳開始忍不住一點一點（W1）
  boom: (() => {
    const b = new Bag()
    const LAND: Vec = { x: TX, y: G }
    b.m(
      { at: 0.05, actor: 'th', do: 'enter', from: { x: 178, y: 18 }, dur: 0.01 },
      { at: 0.06, actor: 'th', do: 'moveTo', to: { x: TX + 4, y: r1(G - 14) }, dur: 0.6, ease: 'out' },
      { at: 0.7, actor: 'th', do: 'moveTo', to: LAND, dur: 0.22, ease: 'in' },
      ts(0.92, 'idle'),
      { at: 0.92, actor: 'th', do: 'squash', amount: 0.16, dur: 0.22 },
      // 大家抬頭看
      ps(0.3, 'surprised'),
      { at: 0.3, actor: 'pig', do: 'hop', amount: 3, dur: 0.25 },
      { at: 0.38, actor: 'frog', do: 'hop', amount: 4, dur: 0.25 },
      { at: 0.45, actor: 'ele', do: 'tilt', amount: 6, dur: 0.4 },
      // 大鼓從天上掉下來
      { at: 1.0, actor: 'drum', do: 'drop', dur: 0.5 },
      { at: 1.2, actor: 'pig', do: 'hop', amount: 4, dur: 0.25 },
      { at: 1.22, actor: 'frog', do: 'hop', amount: 6, dur: 0.3 },
      { at: 1.24, actor: 'ele', do: 'hop', amount: 2, dur: 0.25 },
      // 得意亮相
      ts(1.5, 'show'),
      { at: 1.5, actor: 'th', do: 'hop', amount: 2.5, dur: 0.25 },
      ps(1.55, 'idle'),
    )
    b.f(
      { at: 0.3, kind: 'pop', x: PX, y: 46, emoji: '❗', scale: 0.6, dur: 0.5 },
      { at: 1.18, kind: 'puff', x: DRX, y: 77, dur: 0.4 },
      { at: 1.5, kind: 'burst', x: r1(TX - 2), y: 38, emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
    )
    b.camera.push({ at: 1.18, dur: 0.25, do: 'shake', amount: 0.7 })
    b.s(0.1, 'whoosh').s(0.92, 'tap').s(1.18, 'plop').s(1.5, 'blip')
    // 咚！咚！咚！
    b.add(hit(2.15, { pre: 0.3, big: 1, back: 0.35 }))
    b.add(hit(2.85, { back: 0.3 }))
    b.add(hit(3.5, { back: 0.3 }))
    b.add(hit(4.15, { back: 0.3 }))
    b.m(
      // 第一下：眼睛一亮
      ps(2.2, 'happy'),
      { at: 2.2, actor: 'pig', do: 'hop', amount: 3, dur: 0.25 },
      { at: 2.22, actor: 'frog', do: 'hop', amount: 5, dur: 0.3 },
      { at: 2.25, actor: 'ele', do: 'tilt', amount: 8, dur: 0.45 },
      // 第二下：閉眼跟著搖（大象把鼻子甩起來）
      ps(2.9, 'smug'),
      { at: 2.9, actor: 'pig', do: 'tilt', amount: 16, dur: 0.6 },
      { at: 2.9, actor: 'ele', do: 'tilt', amount: -14, dur: 0.6 },
      { at: 2.9, actor: 'ele', do: 'squash', amount: -0.08, dur: 0.3 },
      { at: 2.95, actor: 'frog', do: 'tilt', amount: 22, dur: 0.6 },
      { at: 2.95, actor: 'frog', do: 'hop', amount: 3, dur: 0.3 },
      // 第三下：搖另一邊
      ps(3.55, 'giggle'),
      { at: 3.55, actor: 'pig', do: 'tilt', amount: -16, dur: 0.6 },
      { at: 3.55, actor: 'ele', do: 'tilt', amount: 14, dur: 0.6 },
      { at: 3.55, actor: 'ele', do: 'squash', amount: -0.08, dur: 0.3 },
      { at: 3.6, actor: 'frog', do: 'tilt', amount: -22, dur: 0.6 },
      { at: 3.6, actor: 'frog', do: 'hop', amount: 3, dur: 0.3 },
      // 第四下：腳忍不住一點一點
      ps(4.2, 'happy'),
      { at: 4.2, actor: 'pig', do: 'hop', amount: 2.5, dur: 0.22 },
      { at: 4.25, actor: 'frog', do: 'hop', amount: 3.5, dur: 0.22 },
      { at: 4.22, actor: 'ele', do: 'hop', amount: 1.5, dur: 0.22 },
      { at: 4.55, actor: 'pig', do: 'hop', amount: 2, dur: 0.2 },
      { at: 4.6, actor: 'frog', do: 'hop', amount: 3, dur: 0.2 },
      { at: 4.62, actor: 'ele', do: 'tilt', amount: 4, dur: 0.3 },
      // 他把鼓槌再舉高一點：等著下一個
      { at: 4.7, actor: 'th', do: 'squash', amount: -0.08, dur: 0.28 },
      { at: 4.8, actor: 'pig', do: 'hop', amount: 2, dur: 0.18 },
    )
    b.f(
      { at: 2.25, kind: 'burst', x: PX, y: 50, emoji: '✨', n: 3, scale: 0.45, dur: 0.5 },
      { at: 2.3, kind: 'burst', x: r1(EX + 6), y: 42, emoji: '✨', n: 3, scale: 0.45, dur: 0.5 },
      { at: 2.95, kind: 'zzz', x: r1(PX - 4), y: 50, emoji: '🎵', dur: 1.2 },
    )
    b.say(2.3, '雷公打雷，好好聽！')
    return scene({
      duration: 5.0,
      bg: BG,
      actors: [NOSUN, ele(), pig('idle'), frog(), drum({ hidden: true }), th('fly', { x: 178, y: 18, hidden: true })],
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 他打一下，大家跳一下！——咚！大家一起跳（大象只跳一點點、落地地一震；小豬縮腳跳；青蛙跳最高）；咚！再跳，小豬轉一圈、青蛙翻跟斗。
  // 他舉槌……假裝要敲，沒敲（抓頭傻笑）——青蛙已經自己跳上去了，落地一臉尷尬，大家笑他；咚！大家跳；咚咚！連跳兩下小的（W1）
  jump: (() => {
    const b = new Bag()
    const ep = elePose()
    const fp = frogPose()
    b.m(crouch(0.15))
    b.add(hit(0.5, { pre: 0.35, back: 0.3 }))
    b.add(jumpAll(0.5, 0.5, ep, fp, 0))
    b.add(hit(1.5, { back: 0.3 }))
    b.add(jumpAll(1.5, 0.5, ep, fp, 1))
    // 假裝要敲：大家蹲下等……他抓頭傻笑，青蛙自己跳上去了
    b.m(
      ts(2.3, 'windup'),
      { at: 2.3, actor: 'th', do: 'squash', amount: -0.16, dur: 0.4 },
      crouch(2.35, ['ele', 'pig', 'frog'], 0.15, 0.35),
      ts(2.75, 'oops'),
      { at: 2.75, actor: 'th', do: 'tilt', amount: -6, dur: 0.4 },
      fp(2.75, 'frog-jump'),
      { at: 2.75, actor: 'frog', do: 'hop', amount: 16, dur: 0.5 },
      fp(3.25, 'frog'),
      { at: 3.35, actor: 'frog', do: 'shake', amount: 0.6, dur: 0.3 },
      ps(3.3, 'laugh'),
      { at: 3.3, actor: 'pig', do: 'shake', amount: 0.5, dur: 0.4 },
      { at: 3.32, actor: 'ele', do: 'tilt', amount: 10, dur: 0.45 },
    )
    b.f(
      { at: 2.8, kind: 'sweat', x: r1(TX - 4), y: 40, scale: 0.6, dur: 0.5 },
      { at: 3.3, kind: 'sweat', x: FX, y: 58, scale: 0.55, dur: 0.6 },
      { at: 3.35, kind: 'burst', x: r1(PX - 2), y: 48, emoji: '😆', n: 2, scale: 0.5, dur: 0.6 },
    )
    b.s(2.75, 'boing').s(3.25, 'plop').s(3.3, 'bubble')
    // 真的敲：咚！
    b.add(hit(3.9, { pre: 0.3, back: 0.3, big: 1 }))
    b.m(ps(3.7, 'happy'))
    b.add(jumpAll(3.9, 0.5, ep, fp, 0, 1.2))
    // 咚咚！連跳兩下小的
    b.add(hit(4.7, { pre: 0.2 }))
    b.add(jumpAll(4.7, 0.25, ep, fp, 0, 0.5))
    b.add(hit(4.95, { pre: 0.12, back: 0.3 }))
    b.add(jumpAll(4.95, 0.25, ep, fp, 0, 0.5))
    b.m(
      { at: 5.5, actor: 'pig', do: 'hop', amount: 1.5, dur: 0.2 },
      { at: 5.55, actor: 'frog', do: 'hop', amount: 2.5, dur: 0.2 },
      { at: 5.6, actor: 'ele', do: 'tilt', amount: -4, dur: 0.25 },
    )
    b.say(0.55, '他打一下，大家跳一下！')
    return scene({
      duration: 5.85,
      bg: BG,
      actors: W1(),
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是快！快到看不見手！——他拿鼓槌的手變成一團白色旋風（I 表 blur），鼓聲咚咚咚咚連成一串；大家跟著拚命跳：
  // 大象跳到四條腿打成一個結、搖搖晃晃往右倒下去（地一震）；小豬原地狂跑、腳底冒煙、跑到頭暈，一頭栽到大象身上；
  // 青蛙單腳轉成陀螺，一路轉過來疊在小豬頭上——疊成一堆。鼓聲一停，他愣住冒汗，大家從那一堆彈回原位（W1）
  'how:快': (() => {
    const b = new Bag()
    const ep = elePose()
    const fp = frogPose()
    const END = 2.55
    // 手變成旋風：鼓聲一串、鼓一直抖
    b.m(ts(0.12, 'blur'), { at: 0.12, actor: 'th', do: 'squash', amount: 0.12, dur: 0.18 })
    for (let at = 0.2, i = 0; at < END; at = r2(at + 0.14), i++) {
      b.m({ at, actor: 'drum', do: 'squash', amount: i % 2 ? 0.08 : -0.06, dur: 0.12 })
      b.f({ at, kind: 'burst', x: r1(FACE.x - 3 + (i % 3) * 3), y: r1(FACE.y - 2 - (i % 2) * 3), emoji: '💥', n: 1, scale: 0.35, dur: 0.14 })
      if (i % 2 === 0) b.s(at, 'tap')
    }
    for (let at = 0.3, i = 0; at < END; at = r2(at + 0.3), i++) {
      b.m({ at, actor: 'th', do: 'shake', amount: 0.8, dur: 0.28 })
      b.f({ at: r2(at + 0.05), kind: 'burst', x: r1(DRX - 2), y: r1(FACE.y - 14), emoji: i % 2 ? '⚡' : '🎵', n: 3, scale: 0.45, dur: 0.35 })
    }
    b.camera.push({ at: 0.2, dur: 2.3, do: 'shake', amount: 0.25 })
    // 大家拚命跳：一拍 0.2 秒
    for (let at = 0.25, i = 0; at < 1.0; at = r2(at + 0.2), i++) b.add(jumpAll(at, 0.2, ep, fp, i, 0.55, i < 3 ? ['ele', 'pig', 'frog'] : ['ele', 'pig']))
    // 青蛙：轉成陀螺
    // （像陀螺一樣繞著自己直直的軸轉：一直左右翻面，翻偶數次，最後還是朝右）
    b.m(
      fp(0.9, 'frog-spin'),
      { at: 0.95, actor: 'frog', do: 'moveTo', to: { x: r1(FX - 7), y: FY }, dur: 0.5 },
      { at: 1.5, actor: 'frog', do: 'moveTo', to: { x: r1(FX - 2), y: FY }, dur: 0.5 },
    )
    for (let at = 0.96, i = 0; i < 16; at = r2(at + 0.08), i++) b.m({ at, actor: 'frog', do: 'flip' }, { at, actor: 'frog', do: 'squash', amount: 0.1, dur: 0.08 })
    // 小豬：原地狂跑、腳底冒煙
    b.m(ps(1.05, 'dash'))
    for (let at = 1.05; at < 2.0; at = r2(at + 0.1)) b.m({ at, actor: 'pig', do: 'hop', amount: 1.6, dur: 0.1 })
    for (let at = 1.1; at < 2.0; at = r2(at + 0.2)) b.f({ at, kind: 'burst', x: r1(PX - 3), y: 75, emoji: 'prop:smoke', n: 1, scale: 0.75, dur: 0.3 })
    // 大象：腿打結，搖搖晃晃，往右倒
    const PILE = 1.95
    b.m(
      ep(1.05, 'elephant-knot'),
      { at: 1.1, actor: 'ele', do: 'tilt', amount: -10, dur: 0.25 },
      { at: 1.35, actor: 'ele', do: 'tilt', amount: 12, dur: 0.25 },
      { at: 1.6, actor: 'ele', do: 'tilt', amount: -12, dur: 0.22 },
      { at: 1.82, actor: 'ele', do: 'rotateTo', amount: 88, dur: 0.2, ease: 'in' },
    )
    b.f({ at: 1.15, kind: 'sweat', x: r1(EX + 6), y: 42, scale: 0.6, dur: 0.6 })
    b.add({ fx: [{ at: 2.02, kind: 'burst', x: r1(EX + 18), y: 70, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 }, { at: 2.02, kind: 'puff', x: r1(EX + 18), y: 77, dur: 0.45 }], camera: [{ at: 2.02, dur: 0.3, do: 'shake', amount: 1.2 }] })
    b.s(2.02, 'bonk')
    // 小豬跑到頭暈，一頭栽到大象身上；青蛙轉過來疊在小豬頭上
    const ON_ELE: Vec = { x: r1(EX + 16), y: r1(PY - 17) }
    const ON_PIG: Vec = { x: r1(EX + 16), y: r1(FY - 34) }
    b.m(
      ps(2.05, 'dizzy'),
      { at: 2.05, actor: 'pig', do: 'moveTo', to: ON_ELE, arc: 6, dur: 0.3, ease: 'out' },
      { at: 2.05, actor: 'pig', do: 'spin', times: -1, dur: 0.3, pivot: 'center' },
      { at: 2.25, actor: 'frog', do: 'moveTo', to: ON_PIG, arc: 10, dur: 0.35, ease: 'out' },
      fp(2.6, 'frog-flat'),
    )
    b.s(2.35, 'plop').s(2.6, 'boing')
    // 鼓聲停了：他愣住
    b.m(ts(END, 'huh'), { at: END, actor: 'th', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(END + 0.1), kind: 'sweat', x: r1(TX - 4), y: 40, scale: 0.6, dur: 0.6 })
    // 那一堆晃一晃
    b.m(
      { at: 2.75, actor: 'pig', do: 'tilt', amount: 8, dur: 0.3 },
      { at: 2.75, actor: 'frog', do: 'tilt', amount: 14, dur: 0.3 },
      { at: 2.75, actor: 'ele', do: 'shake', amount: 0.5, dur: 0.3 },
    )
    b.f({ at: 2.7, kind: 'dizzy', x: ON_ELE.x, y: r1(ON_ELE.y - 10), scale: 0.7, dur: 0.6 })
    // 彈回原位（W1）
    const UP = 3.15
    b.m(
      { at: UP, actor: 'ele', do: 'rotateTo', amount: -88, dur: 0.3, ease: 'back' },
      ep(UP, 'elephant'),
      ps(UP, 'surprised'),
      { at: UP, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, arc: 10, dur: 0.4, ease: 'out' },
      fp(r2(UP + 0.05), 'frog-jump'),
      { at: r2(UP + 0.05), actor: 'frog', do: 'moveTo', to: { x: FX, y: FY }, arc: 16, dur: 0.45, ease: 'out' },
      fp(r2(UP + 0.5), 'frog'),
      ps(r2(UP + 0.45), 'happy'),
      ts(r2(UP - 0.1), 'oops'),
      ts(3.75, 'windup'),
      { at: 3.75, actor: 'th', do: 'squash', amount: -0.08, dur: 0.25 },
      { at: 3.9, actor: 'pig', do: 'hop', amount: 2, dur: 0.22 },
      { at: 3.95, actor: 'frog', do: 'hop', amount: 3, dur: 0.22 },
      { at: 4.0, actor: 'ele', do: 'tilt', amount: 5, dur: 0.3 },
    )
    b.s(UP, 'boing')
    b.say(0.6, '是快！快到看不見手！')
    return scene({
      duration: 4.35,
      bg: BG,
      actors: W1(),
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是慢！慢到下不來了！——他慢慢、慢慢舉槌……咚——（又低又長）；大家變成慢動作：青蛙慢慢跳上去，跳到半空中整隻僵住下不來，
  // 腳在抖、汗一滴一滴掉；大象單腳站著搖搖晃晃；小豬慢慢落地，等到打哈欠、站著睡著。他自己舉槌舉到一半也打起瞌睡——
  // 醒過來趕快咚一下：青蛙啪一聲掉下來扁在地上，小豬嚇醒、大象腳一放地一震；大家回到原位（W1）
  'how:慢': (() => {
    const b = new Bag()
    const ep = elePose()
    const fp = frogPose()
    const HIT1 = 0.8
    // 慢慢舉槌……慢慢敲下去
    b.m(
      { at: 0.1, actor: 'th', do: 'squash', amount: -0.18, dur: 0.65 },
      { at: 0.1, actor: 'th', do: 'moveTo', to: { x: TX, y: r1(G - 2) }, dur: 0.65 },
      ts(HIT1, 'smash'),
      { at: HIT1, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.6 },
      { at: HIT1, actor: 'th', do: 'squash', amount: 0.1, dur: 0.7 },
      { at: HIT1, actor: 'drum', do: 'squash', amount: 0.12, dur: 0.8 },
      // 大家慢慢蹲……
      crouch(0.2, ['ele', 'pig', 'frog'], 0.14, 0.6),
    )
    b.f(
      // 慢：他頭上冒一隻蝸牛（他慢慢舉槌的時候就看得到）
      { at: 0.12, kind: 'bubble', x: r1(TX - 6), y: 38, emoji: 'prop:snail', scale: 1.3, dur: 1.3 },
      { at: HIT1, kind: 'burst', ...FACE, emoji: '💥', n: 1, scale: 0.7, dur: 0.8 },
      { at: r2(HIT1 + 0.1), kind: 'zzz', x: r1(DRX - 4), y: r1(FACE.y - 10), emoji: '🎵', dur: 2.2 },
    )
    b.camera.push({ at: HIT1, dur: 0.7, do: 'shake', amount: 0.4 })
    b.s(HIT1, 'bonk').s(r2(HIT1 + 0.05), 'rumble')
    // 青蛙：慢慢跳上去……僵在半空中下不來
    const AIR: Vec = { x: FX, y: r1(FY - 24) }
    b.m(
      fp(0.85, 'frog-jump'),
      { at: 0.85, actor: 'frog', do: 'moveTo', to: AIR, dur: 1.1, ease: 'out' },
      fp(1.95, 'frog-freeze'),
      // 想下來：在半空中手腳亂划，又僵住
      fp(2.95, 'frog-jump'),
      { at: 2.95, actor: 'frog', do: 'moveTo', to: { x: r1(AIR.x - 2), y: r1(AIR.y + 2) }, dur: 0.12 },
      { at: 3.08, actor: 'frog', do: 'moveTo', to: AIR, dur: 0.12 },
      fp(3.2, 'frog-freeze'),
      fp(3.65, 'frog-jump'),
      { at: 3.65, actor: 'frog', do: 'moveTo', to: { x: r1(AIR.x + 2), y: r1(AIR.y + 2) }, dur: 0.12 },
      { at: 3.78, actor: 'frog', do: 'moveTo', to: AIR, dur: 0.12 },
      fp(3.9, 'frog-freeze'),
    )
    for (let at = 2.1, i = 0; at < 4.4; at = r2(at + 0.3), i++) b.m({ at, actor: 'frog', do: 'shake', amount: 0.6 + 0.15 * (i % 3), dur: 0.26 })
    for (const [i, at] of [2.25, 2.75, 3.3, 4.0].entries()) b.f({ at, kind: 'sweat', x: r1(AIR.x + (i % 2 ? 5 : -5)), y: r1(AIR.y - 12), scale: 0.7 + 0.05 * i, dur: 0.5 })
    b.f({ at: 2.95, kind: 'burst', x: AIR.x, y: r1(AIR.y - 4), emoji: '💦', n: 3, scale: 0.45, dur: 0.4 }, { at: 3.65, kind: 'burst', x: AIR.x, y: r1(AIR.y - 4), emoji: '💦', n: 3, scale: 0.45, dur: 0.4 })
    // 大象：慢慢抬起一隻腳，單腳站著搖搖晃晃
    b.m(ep(0.9, 'elephant-dance'), { at: 0.9, actor: 'ele', do: 'rotateTo', amount: -6, dur: 1.0 })
    // 單腳站不穩：一跳一跳地左右找平衡
    for (let at = 2.0, i = 0; at < 4.3; at = r2(at + 0.45), i++) {
      b.m(
        { at, actor: 'ele', do: 'moveTo', to: { x: r1(EX + (i % 2 ? -3 : 3)), y: EY }, dur: 0.4 },
        { at, actor: 'ele', do: 'hop', amount: 2.2, dur: 0.3 },
        { at, actor: 'ele', do: 'tilt', amount: i % 2 ? 11 : -11, dur: 0.42 },
      )
    }
    b.f({ at: 3.1, kind: 'sweat', x: r1(EX + 8), y: 40, scale: 0.6, dur: 0.6 })
    // 小豬：慢慢跳、慢慢落地，等到打哈欠、站著睡著
    b.m(
      ps(0.9, 'jump'),
      { at: 0.9, actor: 'pig', do: 'moveTo', to: { x: PX, y: r1(PY - 9) }, dur: 1.0, ease: 'out' },
      { at: 1.9, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 1.0, ease: 'in' },
      ps(2.9, 'happy'),
      ps(3.15, 'yawn'),
      { at: 3.2, actor: 'pig', do: 'squash', amount: -0.08, dur: 0.4 },
      ps(3.75, 'doze'),
      { at: 3.8, actor: 'pig', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 4.2, actor: 'pig', do: 'tilt', amount: -6, dur: 0.3 },
    )
    b.f(
      { at: 3.2, kind: 'blow', actor: 'pig', dx: 4, dy: 2, to: { x: r1(PX + 14), y: 52 }, dur: 0.5 },
      { at: 3.8, kind: 'zzz', x: r1(PX - 4), y: 50, dur: 0.8 },
    )
    // 他自己舉槌舉到一半也打起瞌睡
    b.m(
      ts(1.9, 'windup'),
      { at: 1.95, actor: 'th', do: 'squash', amount: -0.1, dur: 0.9 },
      ts(2.95, 'doze'),
      { at: 3.0, actor: 'th', do: 'tilt', amount: -6, dur: 0.45 },
      { at: 3.5, actor: 'th', do: 'tilt', amount: -8, dur: 0.45 },
    )
    b.f({ at: 3.05, kind: 'zzz', x: r1(TX - 6), y: 40, dur: 1.1 })
    // 醒過來，趕快咚一下！
    const WAKE = 4.1
    const HIT2 = 4.4
    b.m(
      ts(WAKE, 'surprised'),
      { at: WAKE, actor: 'th', do: 'hop', amount: 3, dur: 0.2 },
    )
    b.add(hit(HIT2, { pre: 0.12 }))
    b.f({ at: WAKE, kind: 'pop', x: r1(TX - 4), y: 34, emoji: '❗', scale: 0.6, dur: 0.4 })
    // 青蛙啪一聲掉下來、扁在地上；小豬嚇醒；大象腳一放
    b.m(
      fp(r2(HIT2 + 0.02), 'frog-jump'),
      { at: r2(HIT2 + 0.02), actor: 'frog', do: 'moveTo', to: { x: FX, y: FY }, dur: 0.2, ease: 'in' },
      fp(r2(HIT2 + 0.22), 'frog-flat'),
      ps(r2(HIT2 + 0.05), 'surprised'),
      { at: r2(HIT2 + 0.05), actor: 'pig', do: 'hop', amount: 4, dur: 0.25 },
      { at: r2(HIT2 + 0.05), actor: 'ele', do: 'rotateTo', amount: 6, dur: 0.15, ease: 'in' },
      { at: r2(HIT2 + 0.05), actor: 'ele', do: 'moveTo', to: { x: EX, y: EY }, dur: 0.15 },
      ep(r2(HIT2 + 0.2), 'elephant'),
    )
    b.add(eleLand(r2(HIT2 + 0.2), 0.8))
    b.f({ at: r2(HIT2 + 0.22), kind: 'puff', x: FX, y: 77, dur: 0.4 }, { at: r2(HIT2 + 0.3), kind: 'dizzy', x: FX, y: 66, scale: 0.6, dur: 0.6 })
    b.s(r2(HIT2 + 0.22), 'plop')
    // 回到原位（W1）
    const BACK = 5.05
    b.m(
      fp(BACK, 'frog'),
      { at: BACK, actor: 'frog', do: 'hop', amount: 4, dur: 0.25 },
      ps(r2(BACK - 0.25), 'happy'),
      { at: r2(BACK + 0.15), actor: 'pig', do: 'hop', amount: 2, dur: 0.2 },
      ts(r2(BACK - 0.1), 'windup'),
      { at: r2(BACK + 0.3), actor: 'ele', do: 'tilt', amount: 5, dur: 0.3 },
      { at: r2(BACK + 0.4), actor: 'frog', do: 'hop', amount: 2.5, dur: 0.2 },
    )
    b.s(BACK, 'boing')
    b.say(2.1, '是慢！慢到下不來了！')
    return scene({
      duration: 5.65,
      bg: BG,
      actors: W1(),
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是小！大家都聽不到！——他伸出一根手指（I 表 tap）在鼓上輕輕點一下：只有一顆小小的音符；大家等不到鼓聲，一個一個靠過來：
  // 小豬手放耳邊、大象把大耳朵湊過去、青蛙跳上鼓、趴下去把耳朵貼在鼓面上。他偷笑，忍不住來一下大的——咚！！
  // 青蛙被彈上天、轉兩圈扁在地上；小豬飛出去坐在地上、頭髮炸開；大象往後一跳、腿打結。他抓頭傻笑；大家回到原位（W1）
  'how:小': (() => {
    const b = new Bag()
    const ep = elePose()
    const fp = frogPose()
    const NEAR = r1(TX - 3)
    /** 指尖（tap 的食指尖在圖的 u 0.03、v 0.47）點在鼓的上緣 */
    const TIP: Vec = { x: r1(NEAR - 0.47 * S), y: r1(G - 0.03 * S) }
    const tap = (at: number): Move[] => [
      { at, actor: 'th', do: 'moveTo', to: { x: r1(NEAR - 1.5), y: G }, dur: 0.08 },
      { at: r2(at + 0.1), actor: 'th', do: 'moveTo', to: { x: NEAR, y: G }, dur: 0.12 },
      { at: r2(at + 0.08), actor: 'drum', do: 'squash', amount: 0.03, dur: 0.12 },
    ]
    const tapFx = (at: number): Fx[] => [
      { at: r2(at + 0.08), kind: 'burst', ...TIP, emoji: '🎵', n: 1, scale: 0.25, dur: 0.35 },
    ]
    b.m(ts(0.1, 'tap'), { at: 0.1, actor: 'th', do: 'moveTo', to: { x: NEAR, y: G }, dur: 0.2 })
    for (const at of [0.4, 1.3, 2.05]) { b.m(tap(at)); b.f(...tapFx(at)); b.s(r2(at + 0.08), 'tap') }
    // 大家蹲好等鼓聲……沒有；一個一個靠過來聽
    const ON_DRUM: Vec = { x: r1(DRX - 7), y: r1(61.8 - 0.42 * FS) }
    b.m(
      crouch(0.3, ['ele', 'pig', 'frog'], 0.12, 0.3),
      ps(0.75, 'listen'),
      { at: 0.75, actor: 'pig', do: 'moveTo', to: { x: r1(PX + 8), y: PY }, dur: 0.35 },
      { at: 0.8, actor: 'ele', do: 'moveTo', to: { x: r1(EX + 10), y: EY }, dur: 0.4 },
      { at: 0.8, actor: 'ele', do: 'rotateTo', amount: 8, dur: 0.4 },
      fp(0.85, 'frog-jump'),
      { at: 0.85, actor: 'frog', do: 'moveTo', to: ON_DRUM, arc: 8, dur: 0.35, ease: 'out' },
      fp(1.2, 'frog'),
      // 再靠近一點：耳朵貼上去
      { at: 1.5, actor: 'pig', do: 'moveTo', to: { x: r1(PX + 15), y: PY }, dur: 0.3 },
      { at: 1.5, actor: 'pig', do: 'rotateTo', amount: 12, dur: 0.3 },
      { at: 1.55, actor: 'ele', do: 'moveTo', to: { x: r1(EX + 17), y: EY }, dur: 0.35 },
      { at: 1.55, actor: 'ele', do: 'rotateTo', amount: 7, dur: 0.35 },
      { at: 1.6, actor: 'frog', do: 'rotateTo', amount: 40, dur: 0.3 },
      { at: 1.6, actor: 'frog', do: 'moveTo', to: { x: r1(ON_DRUM.x + 1), y: r1(ON_DRUM.y + 2) }, dur: 0.3 },
      // 聽不到……再湊近一點：大象把大耳朵拍一拍、小豬踮腳
      { at: 1.9, actor: 'ele', do: 'squash', amount: -0.08, dur: 0.3 },
      { at: 1.95, actor: 'pig', do: 'hop', amount: 2, dur: 0.22 },
      { at: 2.2, actor: 'pig', do: 'tilt', amount: 6, dur: 0.3 },
      { at: 2.25, actor: 'ele', do: 'tilt', amount: 6, dur: 0.3 },
      { at: 2.3, actor: 'frog', do: 'shake', amount: 0.5, dur: 0.25 },
    )
    b.f(
      { at: 1.0, kind: 'pop', x: r1(PX + 8), y: 46, emoji: '❓', scale: 0.9, dur: 0.5 },
      { at: 1.7, kind: 'pop', x: r1(EX + 22), y: 38, emoji: '❓', scale: 0.9, dur: 0.5 },
      { at: 2.15, kind: 'pop', x: r1(ON_DRUM.x - 2), y: 46, emoji: '❓', scale: 0.8, dur: 0.45 },
    )
    b.s(0.85, 'boing')
    // 他偷笑……忍不住來一下大的
    const BIG = 2.95
    b.m(
      ts(2.4, 'windup'),
      { at: 2.4, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.2 },
      { at: 2.42, actor: 'th', do: 'squash', amount: -0.22, dur: 0.5 },
      { at: 2.5, actor: 'th', do: 'shake', amount: 0.6, dur: 0.42 },
    )
    b.f({ at: 2.5, kind: 'burst', x: r1(TX - 7), y: 38, emoji: '⚡', n: 4, scale: 0.5, dur: 0.45 })
    b.add(hit(BIG, { pre: 0.01, big: 2 }))
    b.lights.push({ at: BIG, dur: 0.05, level: -0.4 }, { at: r2(BIG + 0.08), dur: 0.15, level: 0 })
    b.s(BIG, 'crack')
    b.camera.push({ at: BIG, dur: 0.3, do: 'punch', amount: 0.05, to: { x: DRX, y: 62 } })
    // 大家被震飛
    const HEAD: Vec = { x: r1(PX + 1), y: PY }
    b.m(
      fp(r2(BIG + 0.02), 'frog-jump'),
      { at: r2(BIG + 0.02), actor: 'frog', do: 'rotateTo', amount: -40, dur: 0.01 },
      { at: r2(BIG + 0.02), actor: 'frog', do: 'moveTo', to: { x: r1(FX - 4), y: FY }, arc: 30, dur: 0.6, ease: 'linear' },
      { at: r2(BIG + 0.02), actor: 'frog', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
      fp(r2(BIG + 0.62), 'frog-flat'),
      ps(r2(BIG + 0.02), 'surprised'),
      { at: r2(BIG + 0.02), actor: 'pig', do: 'rotateTo', amount: -12, dur: 0.01 },
      { at: r2(BIG + 0.02), actor: 'pig', do: 'moveTo', to: HEAD, arc: 10, dur: 0.4, ease: 'out' },
      { at: r2(BIG + 0.02), actor: 'pig', do: 'spin', times: -1, dur: 0.4, pivot: 'center' },
      ps(r2(BIG + 0.42), 'dizzy'),
      ep(r2(BIG + 0.02), 'elephant-knot'),
      { at: r2(BIG + 0.02), actor: 'ele', do: 'rotateTo', amount: -7, dur: 0.01 },
      { at: r2(BIG + 0.02), actor: 'ele', do: 'moveTo', to: { x: EX, y: EY }, arc: 6, dur: 0.35, ease: 'out' },
      { at: r2(BIG + 0.4), actor: 'ele', do: 'tilt', amount: -10, dur: 0.3 },
      { at: r2(BIG + 0.7), actor: 'ele', do: 'tilt', amount: 10, dur: 0.3 },
      ts(3.35, 'oops'),
      { at: 3.4, actor: 'th', do: 'tilt', amount: -6, dur: 0.4 },
    )
    b.add(eleLand(r2(BIG + 0.37), 0.6))
    b.f(
      { at: r2(BIG + 0.62), kind: 'puff', x: r1(FX - 4), y: 77, dur: 0.4 },
      { at: r2(BIG + 0.45), kind: 'puff', x: HEAD.x, y: 77, dur: 0.4 },
      { at: r2(BIG + 0.5), kind: 'dizzy', x: HEAD.x, y: 46, scale: 0.6, dur: 0.8 },
      { at: r2(BIG + 0.4), kind: 'sweat', x: r1(EX + 8), y: 40, scale: 0.6, dur: 0.6 },
    )
    b.s(r2(BIG + 0.45), 'plop').s(r2(BIG + 0.62), 'plop')
    // 小豬的頭髮炸開
    const HAIR_D = 18
    const hairAt: Vec = { x: r1(HEAD.x + 1), y: r1(PY - 0.47 * PS * castScale(PS) - 0.25 * HAIR_D + 2) }
    b.m(
      { at: r2(BIG + 0.45), actor: 'hair', do: 'pop', dur: 0.2 },
      { at: 4.05, actor: 'pig', do: 'shake', amount: 0.8, dur: 0.3 },
      { at: 4.05, actor: 'hair', do: 'shake', amount: 0.8, dur: 0.3 },
      { at: 4.3, actor: 'hair', do: 'vanish', dur: 0.15 },
    )
    b.f({ at: 4.3, kind: 'burst', ...hairAt, emoji: '💨', n: 3, scale: 0.5, dur: 0.4 })
    // 回到原位（W1）
    b.m(
      { at: 4.0, actor: 'ele', do: 'rotateTo', amount: 7, dur: 0.25 },
      ep(4.0, 'elephant'),
      { at: 4.0, actor: 'ele', do: 'hop', amount: 2, dur: 0.25 },
      fp(4.15, 'frog'),
      { at: 4.15, actor: 'frog', do: 'moveTo', to: { x: FX, y: FY }, arc: 6, dur: 0.3 },
      ps(4.45, 'happy'),
      { at: 4.45, actor: 'pig', do: 'rotateTo', amount: 12, dur: 0.01 },
      { at: 4.45, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.25 },
      ts(4.4, 'windup'),
      { at: 4.85, actor: 'frog', do: 'hop', amount: 2.5, dur: 0.2 },
      { at: 4.9, actor: 'ele', do: 'tilt', amount: 4, dur: 0.3 },
    )
    b.s(4.15, 'boing')
    b.say(0.95, '是小！大家都聽不到！')
    return scene({
      duration: 5.1,
      bg: BG,
      // 青蛙跳上鼓、趴在鼓面上：這一段青蛙畫在雷公前面（不然被他頭上那圈鼓蓋住）
      actors: [NOSUN, ele(), pig('happy'), drum(), th('windup'), frog(), { id: 'hair', emoji: 'prop:hair-puff', ...hairAt, size: sizeFor(HAIR_D), float: true, hidden: true }],
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 大家一起跳，好好玩！——一拍一拍越跳越高；第三拍起雷公也離開大鼓，敲著頭上那圈鼓跟大家一起跳；
  // 青蛙從小豬頭上跳過去、再跳回來；大象用力一跳，落地地一震，小豬、青蛙被震得彈好高；大家轉圈；最後他回到大鼓咚一下，
  // 大家落地，大象單腳站著跳舞（W2）
  all: (() => {
    const b = new Bag()
    const ep = elePose()
    const fp = frogPose()
    const T = [0.35, 0.85, 1.35, 1.85, 2.35, 2.85, 3.35, 3.85, 4.35]
    b.add(hit(T[0], { pre: 0.3 }))
    b.add(jumpAll(T[0], 0.5, ep, fp, 0, 1.0))
    b.add(hit(T[1], { pre: 0.2 }))
    b.add(jumpAll(T[1], 0.5, ep, fp, 1, 1.1))
    // 他也跳起來，敲頭上的鼓
    b.add(haloHit(T[2], 'bang', 6))
    b.add(jumpAll(T[2], 0.5, ep, fp, 0, 1.2))
    // 青蛙從小豬頭上跳過去
    const LEFT = r1(PX - 13)
    b.add(haloHit(T[3], 'dance', 7))
    b.add(jumpAll(T[3], 0.5, ep, fp, 1, 1.1, ['ele', 'pig']))
    b.m(fp(T[3], 'frog-jump'), { at: T[3], actor: 'frog', do: 'flip' }, { at: T[3], actor: 'frog', do: 'moveTo', to: { x: LEFT, y: FY }, arc: 26, dur: 0.5 }, fp(r2(T[3] + 0.5), 'frog'))
    // 再跳回來
    b.add(haloHit(T[4], 'bang', 6))
    b.add(jumpAll(T[4], 0.5, ep, fp, 0, 1.0, ['ele', 'pig']))
    b.m(fp(T[4], 'frog-jump'), { at: T[4], actor: 'frog', do: 'flip' }, { at: T[4], actor: 'frog', do: 'moveTo', to: { x: FX, y: FY }, arc: 26, dur: 0.5 }, fp(r2(T[4] + 0.5), 'frog'))
    // 大象用力一跳，落地地一震：小豬、青蛙被震得彈好高
    b.add(haloHit(T[5], 'jump', 9))
    b.m(
      ep(T[5], 'elephant-dance'),
      { at: T[5], actor: 'ele', do: 'squash', amount: -0.15, dur: 0.12 },
      { at: T[5], actor: 'ele', do: 'hop', amount: 10, dur: 0.5 },
      ep(T[6], 'elephant'),
    )
    b.add(eleLand(T[6], 1.4))
    b.f({ at: T[6], kind: 'burst', x: EX, y: 74, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.s(r2(T[6] + 0.02), 'rumble')
    b.m(
      ps(T[5], 'surprised'),
      ps(r2(T[6] + 0.02), 'jump'), { at: r2(T[6] + 0.02), actor: 'pig', do: 'hop', amount: 14, dur: 0.5 }, { at: r2(T[6] + 0.02), actor: 'pig', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
      fp(r2(T[6] + 0.02), 'frog-jump'), { at: r2(T[6] + 0.02), actor: 'frog', do: 'hop', amount: 24, dur: 0.5 }, { at: r2(T[6] + 0.02), actor: 'frog', do: 'spin', times: -2, dur: 0.5, pivot: 'center' },
      ps(r2(T[7] + 0.02), 'happy'), fp(r2(T[7] + 0.02), 'frog'),
    )
    b.add(haloHit(T[6], 'bang', 5))
    b.m({ at: r2(T[6] + 0.05), actor: 'ele', do: 'tilt', amount: -8, dur: 0.4 })
    // 大家轉圈
    b.add(haloHit(T[7], 'dance', 7))
    b.add(jumpAll(T[7], 0.5, ep, fp, 1, 1.0, ['ele']))
    b.m({ at: T[7], actor: 'ele', do: 'flip' }, { at: r2(T[7] + 0.25), actor: 'ele', do: 'flip' })
    b.m(ps(r2(T[7] + 0.03), 'jump'), { at: r2(T[7] + 0.03), actor: 'pig', do: 'hop', amount: 7, dur: 0.47 }, { at: r2(T[7] + 0.03), actor: 'pig', do: 'spin', times: -1, dur: 0.47, pivot: 'center' }, ps(T[8], 'happy'))
    b.m(fp(r2(T[7] + 0.05), 'frog-spin'), ...[0.07, 0.17, 0.27, 0.37].map((d): Move => ({ at: r2(T[7] + d), actor: 'frog', do: 'flip' })), { at: r2(T[7] + 0.05), actor: 'frog', do: 'hop', amount: 6, dur: 0.4 }, fp(r2(T[7] + 0.45), 'frog'))
    // 回到大鼓，咚！大家落地，大象單腳站著跳舞（W2）
    b.add(hit(T[8], { pre: 0.2, back: 0.3, big: 1 }))
    b.add(jumpAll(T[8], 0.5, ep, fp, 0, 1.1))
    b.m(ep(r2(T[8] + 0.5), 'elephant-dance'))
    b.m(
      { at: 5.1, actor: 'pig', do: 'hop', amount: 2, dur: 0.2 },
      { at: 5.15, actor: 'frog', do: 'hop', amount: 3, dur: 0.2 },
      { at: 5.2, actor: 'ele', do: 'tilt', amount: -6, dur: 0.3 },
    )
    b.say(0.4, '大家一起跳，好好玩！')
    return scene({
      duration: 5.45,
      bg: BG,
      actors: W1(),
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是天上！大家在雲上跳！——他用力咚一下，大家一跳跳到天上（連大鼓都彈上來了，鏡頭跟上去），腳下啵啵啵冒出雲接住大家；
  // 雷公飛在旁邊，敲雲上的大鼓，大家在雲上一彈一彈地跳（青蛙彈最高、小豬翻跟斗）；大象太重，雲一次比一次扁、憋著臉——
  // 噗！雲破一個大洞，大象掉下去（鏡頭跟著往下），轟！坐在地上哈哈笑；大家、大鼓一個一個跳下來，太陽出來看熱鬧，大家跳累了（E）
  'till:天': (() => {
    const b = new Bag()
    const ep = elePose('elephant-dance')
    const fp = frogPose()
    /** 鏡頭能看到最高的地方（引擎不讓視野超出畫好的背景：1.25 倍時最上面是 y 3） */
    const SKY: Frame = { z: 1.25, c: { x: 82, y: 39.4 } }
    // 雲上的腳底高度、雲（大象那朵分成左右兩半，破的時候往兩邊裂開）
    const F1 = 48, F2 = 40, F3 = 36
    const C1D = 40, C2D = 28, C3D = 22, C4D = 26
    const cloudAt = (x: number, feet: number, d: number): Vec => ({ x, y: r1(feet + 0.12 * d) })
    /** 雷公飛在這裡；雲上的大鼓擺在他 smash 打得到的地方 */
    const FLY: Vec = { x: TX, y: r1(G - 34) }
    const DY = r1(FLY.y - G)
    const DRUM_FEET = r1(77 + DY)
    const C1 = cloudAt(EX, F1, C1D), C2 = cloudAt(PX, F2, C2D), C3 = cloudAt(FX, F3, C3D), C4 = cloudAt(DRX, DRUM_FEET, C4D)
    const cloud = (id: string, at: Vec, d: number, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:cloud-happy', ...at, size: sizeFor(d), float: true, hidden: true, ...more })
    const EZ = r2(ES * 0.93)
    const eleY = (feet: number) => r1(feet - 0.42 * EZ)
    const L = 0.45
    // 用力咚一下，大家（連大鼓）跳上天
    b.add(hit(L, { pre: 0.3, big: 2 }))
    b.m(
      { at: r2(L + 0.02), actor: 'ele', do: 'moveTo', to: { x: EX, y: eleY(F1 - 3) }, dur: 0.45, ease: 'out' },
      { at: r2(L + 0.47), actor: 'ele', do: 'moveTo', to: { x: EX, y: eleY(F1) }, dur: 0.13, ease: 'in' },
      ps(r2(L + 0.02), 'jump'),
      { at: r2(L + 0.02), actor: 'pig', do: 'moveTo', to: { x: PX, y: yOn(PS, F2 - 8) }, dur: 0.45, ease: 'out' },
      { at: r2(L + 0.47), actor: 'pig', do: 'moveTo', to: { x: PX, y: yOn(PS, F2) }, dur: 0.13, ease: 'in' },
      ps(r2(L + 0.6), 'happy'),
      fp(r2(L + 0.02), 'frog-jump'),
      { at: r2(L + 0.02), actor: 'frog', do: 'moveTo', to: { x: FX, y: yOn(FS, F3 - 8) }, dur: 0.45, ease: 'out' },
      { at: r2(L + 0.47), actor: 'frog', do: 'moveTo', to: { x: FX, y: yOn(FS, F3) }, dur: 0.13, ease: 'in' },
      fp(r2(L + 0.6), 'frog'),
      { at: r2(L + 0.08), actor: 'drum', do: 'moveTo', to: { x: DRX, y: yOn(DS, DRUM_FEET - 6) }, dur: 0.4, ease: 'out' },
      { at: r2(L + 0.48), actor: 'drum', do: 'moveTo', to: { x: DRX, y: yOn(DS, DRUM_FEET) }, dur: 0.14, ease: 'in' },
      { at: r2(L + 0.08), actor: 'drum', do: 'tilt', amount: 20, dur: 0.5 },
      // 雷公飛上來
      ts(0.75, 'fly'),
      { at: 0.75, actor: 'th', do: 'moveTo', to: FLY, dur: 0.5, ease: 'out' },
      // 雲啵啵啵冒出來接住大家
      { at: 0.6, actor: 'c1L', do: 'pop', dur: 0.2 },
      { at: 0.6, actor: 'c1R', do: 'pop', dur: 0.2 },
      { at: 0.65, actor: 'c2', do: 'pop', dur: 0.2 },
      { at: 0.7, actor: 'c3', do: 'pop', dur: 0.2 },
      { at: 0.72, actor: 'c4', do: 'pop', dur: 0.2 },
      // 太陽出來看熱鬧（天上那一段牠會被大象擋住，等大家回到地上才出來）
      { at: 3.7, actor: 'sun', do: 'pop', dur: 0.25 },
      sunPulse(4.0, 4.95),
    )
    for (const id of ['c1L', 'c1R', 'c2', 'c3', 'c4']) b.m({ at: r2(L + 0.6), actor: id, do: 'squash', amount: 0.15, dur: 0.25 })
    b.f({ at: 0.62, kind: 'burst', x: PX, y: 52, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 })
    b.s(0.62, 'poof').s(r2(L + 0.6), 'boing')
    b.camera.push(frame(0.4, 0.55, SKY))
    // 在雲上一彈一彈地跳：雷公飛在旁邊敲雲上的大鼓
    const BEATS = [1.5, 2.0, 2.5]
    BEATS.forEach((t, i) => {
      b.add(hit(t, { pre: 0.22, dy: DY }))
      b.m(
        ...ep(t, i % 2 ? 'elephant' : 'elephant-dance'), { at: t, actor: 'ele', do: 'hop', amount: 3, dur: 0.5 },
        ps(t, 'jump'), { at: t, actor: 'pig', do: 'hop', amount: 7, dur: 0.5 },
        ...fp(t, 'frog-jump'), { at: t, actor: 'frog', do: 'hop', amount: 10 + 2 * i, dur: 0.5 },
        ps(r2(t + 0.5), 'happy'), ...fp(r2(t + 0.5), 'frog'),
      )
      if (i === 1) b.m({ at: t, actor: 'pig', do: 'spin', times: 1, dur: 0.5, pivot: 'center' }, { at: t, actor: 'frog', do: 'spin', times: -1, dur: 0.5, pivot: 'center' })
      // 雲被踩：小雲彈一下；大象那朵一次比一次扁
      b.m(
        { at: r2(t + 0.5), actor: 'c2', do: 'squash', amount: 0.14, dur: 0.25 },
        { at: r2(t + 0.5), actor: 'c3', do: 'squash', amount: 0.14, dur: 0.25 },
        { at: t, actor: 'c4', do: 'squash', amount: 0.1, dur: 0.2 },
        { at: r2(t + 0.5), actor: 'c1L', do: 'squash', amount: 0.2 + 0.08 * i, dur: 0.3 },
        { at: r2(t + 0.5), actor: 'c1R', do: 'squash', amount: 0.2 + 0.08 * i, dur: 0.3 },
      )
      b.s(r2(t + 0.5), 'boing')
    })
    b.m(ts(2.75, 'windup'))
    // 雲憋著臉
    b.m({ at: 2.1, actor: 'c1L', do: 'swap', emoji: 'prop:cloud-puff' }, { at: 2.1, actor: 'c1R', do: 'swap', emoji: 'prop:cloud-puff' })
    b.f({ at: 2.2, kind: 'sweat', x: r1(EX + 10), y: r1(C1.y - 6), scale: 0.6, dur: 0.6 })
    // 噗！雲破一個大洞，大象掉下去，鏡頭跟著往下：轟！坐在地上
    const BREAK = 3.0
    const DOWN = r2(BREAK + 0.38)
    b.m(
      ep(BREAK, 'elephant-knot'),
      { at: BREAK, actor: 'ele', do: 'moveTo', to: { x: EX, y: gy(EZ) }, dur: 0.38, ease: 'in' },
      ep(DOWN, 'elephant-laugh'),
      { at: DOWN, actor: 'ele', do: 'moveTo', to: { x: EX, y: gy(ES) }, dur: 0.01 },
      { at: BREAK, actor: 'c1L', do: 'moveTo', to: { x: r1(C1.x - 11), y: r1(C1.y + 2) }, dur: 0.35, ease: 'out' },
      { at: BREAK, actor: 'c1L', do: 'rotateTo', amount: -25, dur: 0.35 },
      { at: BREAK, actor: 'c1R', do: 'moveTo', to: { x: r1(C1.x + 11), y: r1(C1.y + 2) }, dur: 0.35, ease: 'out' },
      { at: BREAK, actor: 'c1R', do: 'rotateTo', amount: 25, dur: 0.35 },
      { at: 3.3, actor: 'c1L', do: 'vanish', dur: 0.25 },
      { at: 3.3, actor: 'c1R', do: 'vanish', dur: 0.25 },
      // 大家往下看，一個一個跳下來（大鼓也掉下來）
      ps(3.05, 'surprised'),
      { at: 3.05, actor: 'pig', do: 'hop', amount: 3, dur: 0.2 },
      { at: 3.08, actor: 'frog', do: 'hop', amount: 4, dur: 0.2 },
      ts(3.05, 'huh'),
      ps(3.28, 'jump'),
      { at: 3.28, actor: 'pig', do: 'moveTo', to: { x: PX, y: PY }, dur: 0.36, ease: 'in' },
      ps(3.64, 'laugh'),
      ...fp(3.34, 'frog-jump'),
      { at: 3.34, actor: 'frog', do: 'moveTo', to: { x: FX, y: FY }, dur: 0.36, ease: 'in' },
      ...fp(3.7, 'frog'),
      { at: 3.3, actor: 'drum', do: 'moveTo', to: { x: DRX, y: DRY }, dur: 0.34, ease: 'in' },
      ts(3.36, 'fly'),
      { at: 3.36, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.42, ease: 'in' },
      ts(3.78, 'laugh'),
      // 小雲飄走
      { at: 3.3, actor: 'c2', do: 'moveTo', to: { x: r1(C2.x - 6), y: -24 }, dur: 0.5, ease: 'in' },
      { at: 3.36, actor: 'c3', do: 'moveTo', to: { x: r1(C3.x + 6), y: -24 }, dur: 0.5, ease: 'in' },
      { at: 3.4, actor: 'c4', do: 'moveTo', to: { x: r1(C4.x + 10), y: -24 }, dur: 0.5, ease: 'in' },
      { at: 3.8, actor: 'c2', do: 'vanish', dur: 0.05 },
      { at: 3.86, actor: 'c3', do: 'vanish', dur: 0.05 },
      { at: 3.9, actor: 'c4', do: 'vanish', dur: 0.05 },
      // 大象坐在地上哈哈笑，大家也笑
      { at: 3.6, actor: 'ele', do: 'shake', amount: 0.7, dur: 0.5 },
      { at: 3.85, actor: 'frog', do: 'hop', amount: 3, dur: 0.22 },
      { at: 3.8, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
      { at: 3.95, actor: 'th', do: 'shake', amount: 0.5, dur: 0.35 },
      { at: 4.15, actor: 'ele', do: 'tilt', amount: -8, dur: 0.35 },
      // 跳累了（E）
      ps(4.4, 'tired'),
      ...fp(4.45, 'frog-flat'),
      ts(4.5, 'slump'),
      pant(4.6, 5.0),
    )
    b.camera.push(frame(3.02, 0.5, W), { at: DOWN, dur: 0.35, do: 'shake', amount: 1.4 })
    b.f(
      { at: BREAK, kind: 'burst', x: C1.x, y: C1.y, emoji: 'prop:smoke', n: 5, scale: 0.8, dur: 0.5 },
      { at: DOWN, kind: 'burst', x: EX, y: 72, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
      { at: DOWN, kind: 'puff', x: EX, y: 77, dur: 0.45 },
      { at: r2(DOWN + 0.1), kind: 'dizzy', x: EX, y: 44, scale: 0.7, dur: 0.6 },
      { at: 3.7, kind: 'burst', x: r1(PX - 2), y: 48, emoji: '😆', n: 2, scale: 0.55, dur: 0.6 },
      { at: 3.64, kind: 'puff', x: PX, y: 77, dur: 0.35 },
      { at: 3.64, kind: 'puff', x: DRX, y: 77, dur: 0.35 },
      { at: 3.78, kind: 'puff', x: TX, y: 77, dur: 0.35 },
      { at: 4.45, kind: 'sweat', x: PX, y: 50, scale: 0.6, dur: 0.5 },
    )
    b.s(BREAK, 'poof').s(r2(BREAK + 0.05), 'whoosh').s(DOWN, 'rumble').s(3.64, 'bonk').s(3.7, 'plop').s(3.78, 'tap').s(4.45, 'deflate')
    b.say(1.1, '是天上！大家在雲上跳！')
    return scene({
      duration: 5.0,
      bg: BG,
      actors: [
        NOSUN, sun({ hidden: true }),
        ele('elephant-dance'), pig('happy'), frog(), drum(),
        cloud('c1L', C1, C1D, { half: 'left' }), cloud('c1R', C1, C1D, { half: 'right' }), cloud('c2', C2, C2D), cloud('c3', C3, C3D), cloud('c4', C4, C4D),
        th('windup'),
      ],
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是晚上！月公公也來跳！——天一下子黑了（一大片夜空蓋上來，大家還看得清楚：雷公身上發金光），星星一顆一顆亮起來，
  // 戴睡帽的月公公冒出來、跳下來跟大家一起跳；他跳太高轉到頭暈，大家笑翻；月公公打哈欠飄回天上，把晚上也帶走了，太陽出來，大家跳累了（E）
  'till:晚': (() => {
    const b = new Bag()
    const ep = elePose('elephant-dance')
    const fp = frogPose()
    /** 夜空（props-52 的 night-sky：星空在上、墨綠色草地在下，草地上緣在圖的 v 0.816，對齊地平線） */
    const ND = 200
    const NIGHT: Vec = { x: 80, y: r1(74.5 - (0.816 - 0.5) * ND) }
    const nightTint = (o: number) => `opacity(${o}) brightness(1.25) saturate(0.75)`
    const fade = (pairs: [number, number][]): Move[] => pairs.map(([at, o]): Move => ({ at, actor: 'night', do: 'tint', filter: nightTint(o) }))
    b.m(
      { at: 0.05, actor: 'night', do: 'enter', from: NIGHT, dur: 0.01 },
      fade([[0.05, 0.15], [0.13, 0.3], [0.21, 0.5], [0.29, 0.7], [0.37, 0.85], [0.45, 1]]),
      { at: 0.35, actor: 'th', do: 'tint', filter: GLOW },
    )
    b.s(0.1, 'whoosh')
    // 星星一顆一顆亮起來，月公公冒出來、跳下來
    const MOON0: Vec = { x: 56, y: 24 }
    const MOON: Vec = { x: 80, y: 33 }
    const STARS: Vec[] = [{ x: 30, y: 24 }, { x: 64, y: 15 }, { x: 102, y: 19 }, { x: 140, y: 24 }]
    STARS.forEach((p, i) => {
      b.m({ at: r2(0.5 + 0.08 * i), actor: `star${i}`, do: 'pop', dur: 0.2 })
      b.f({ at: r2(0.5 + 0.08 * i), kind: 'burst', ...p, emoji: '✨', n: 3, scale: 0.35, dur: 0.35 })
    })
    b.m(
      { at: 0.5, actor: 'moon', do: 'pop', dur: 0.25 },
      { at: 0.85, actor: 'moon', do: 'moveTo', to: MOON, arc: 8, dur: 0.4 },
      { at: 0.85, actor: 'moon', do: 'spin', times: 1, dur: 0.4 },
    )
    b.s(0.5, 'clink').s(0.85, 'boing')
    // 大家跟月公公一起跳
    const BEATS = [1.3, 1.8, 2.3, 2.8]
    BEATS.forEach((t, i) => {
      b.add(hit(t, { pre: 0.22, back: 0.25 }))
      b.add(jumpAll(t, 0.5, ep, fp, i, 1.0))
      b.m(
        { at: t, actor: 'moon', do: 'hop', amount: 7, dur: 0.5 },
        { at: t, actor: 'moon', do: 'tilt', amount: i % 2 ? 14 : -14, dur: 0.5 },
        ...STARS.map((_, j): Move => ({ at: r2(t + 0.04 * j), actor: `star${j}`, do: 'hop', amount: 3 + (j % 2), dur: 0.42 })),
        ...STARS.map((_, j): Move => ({ at: r2(t + 0.04 * j), actor: `star${j}`, do: 'tilt', amount: (i + j) % 2 ? 25 : -25, dur: 0.42 })),
      )
    })
    // 月公公跳太高、轉到頭暈；大家笑翻
    const UP = 3.3
    b.m(
      { at: UP, actor: 'moon', do: 'moveTo', to: { x: MOON.x, y: 21 }, dur: 0.3, ease: 'out' },
      { at: UP, actor: 'moon', do: 'spin', times: 2, dur: 0.55 },
      { at: 3.6, actor: 'moon', do: 'moveTo', to: MOON, dur: 0.25, ease: 'in' },
      { at: 3.85, actor: 'moon', do: 'swap', emoji: 'prop:moon-dizzy' },
      { at: 3.9, actor: 'moon', do: 'shake', amount: 0.8, dur: 0.4 },
      ts(3.9, 'laugh'),
      ps(3.92, 'laugh'),
      ep(3.95, 'elephant-laugh'),
      ...fp(3.95, 'frog-jump'), { at: 3.95, actor: 'frog', do: 'hop', amount: 4, dur: 0.25 }, ...fp(4.2, 'frog'),
      { at: 4.0, actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
      { at: 4.05, actor: 'th', do: 'shake', amount: 0.5, dur: 0.35 },
    )
    b.f(
      { at: 3.9, kind: 'dizzy', x: MOON.x, y: r1(MOON.y - 10), scale: 0.7, dur: 0.6 },
      { at: 3.95, kind: 'burst', x: r1(PX - 2), y: 48, emoji: '😆', n: 2, scale: 0.55, dur: 0.6 },
    )
    b.s(UP, 'whoosh').s(3.85, 'boing').s(3.95, 'bubble')
    // 月公公打哈欠，飄回天上，把晚上也帶走了；太陽出來
    b.m(
      { at: 4.35, actor: 'moon', do: 'swap', emoji: 'prop:moon-sleep' },
      { at: 4.35, actor: 'moon', do: 'squash', amount: -0.1, dur: 0.3 },
      { at: 4.6, actor: 'moon', do: 'moveTo', to: { x: MOON.x, y: -26 }, dur: 0.6, ease: 'in' },
      ...STARS.map((p, j): Move => ({ at: r2(4.6 + 0.05 * j), actor: `star${j}`, do: 'moveTo', to: { x: p.x, y: -20 }, dur: 0.5, ease: 'in' })),
      ...STARS.map((_, j): Move => ({ at: r2(5.15 + 0.05 * j), actor: `star${j}`, do: 'vanish', dur: 0.05 })),
      { at: 5.25, actor: 'moon', do: 'vanish', dur: 0.05 },
      fade([[4.75, 0.8], [4.83, 0.6], [4.91, 0.4], [4.99, 0.2]]),
      { at: 5.07, actor: 'night', do: 'vanish', dur: 0.01 },
      { at: 5.05, actor: 'sun', do: 'pop', dur: 0.25 },
      sunPulse(5.3, 5.55),
      // 跳累了（E）
      { at: 5.0, actor: 'th', do: 'tint', filter: '' },
      ts(5.0, 'slump'),
      ps(4.95, 'tired'),
      ...fp(5.05, 'frog-flat'),
      pant(5.15, 5.55),
    )
    b.f({ at: 4.4, kind: 'zzz', x: r1(MOON.x + 6), y: r1(MOON.y - 8), dur: 0.6 }, { at: 5.05, kind: 'burst', ...SUN, emoji: '✨', n: 5, scale: 0.5, dur: 0.5 })
    b.s(4.6, 'whoosh').s(5.05, 'clink').s(5.05, 'plop')
    b.say(1.0, '是晚上！月公公也來跳！')
    return scene({
      duration: 5.55,
      bg: BG,
      actors: [
        NOSUN, sun({ hidden: true }),
        { id: 'night', emoji: 'prop:night-sky', ...NIGHT, size: ND, float: true, hidden: true, tint: nightTint(0) },
        ...STARS.map((p, i): Actor => ({ id: `star${i}`, emoji: 'prop:star-snack', ...p, size: sizeFor(7), float: true, pivot: 'center', hidden: true })),
        { id: 'moon', emoji: 'prop:moon-happy', ...MOON0, size: sizeFor(24), float: true, pivot: 'center', hidden: true },
        ele('elephant-dance'), pig('happy'), frog(), drum(), th('windup'),
      ],
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 是早上！大家好想睡！——一隻公雞跑進來跳到大象頭上「喔喔喔」，太陽從山後面升起來；大家一下子都掛上黑眼圈（I 表 tired）：
  // 他有氣無力地咚一下，大家懶懶地跳；打哈欠、站著打瞌睡、大象坐下來冒鼻涕泡、青蛙睡著——公雞再叫一次，大家嚇得跳起來，
  // 大象一跳把公雞彈飛出去；再跳一下，全部癱下去（E）
  'till:早': (() => {
    const b = new Bag()
    const ep = elePose('elephant-dance')
    const fp = frogPose()
    const RS = 16
    const RG = gy(RS)
    /** 站在大象頭上（大象換姿勢，頭頂的高度跟著變） */
    const onHead = (feet: number): Vec => ({ x: r1(EX + 3), y: yOn(RS, feet) })
    const HEAD_DANCE = 44, HEAD_TIRED = 48, HEAD_SLEEP = 51
    // 公雞跑進來、跳到大象頭上叫
    b.m(
      { at: 0.05, actor: 'rooster', do: 'enter', from: { x: -14, y: RG }, dur: 0.01 },
      { at: 0.06, actor: 'rooster', do: 'moveTo', to: { x: r1(EX - 24), y: RG }, dur: 0.3, ease: 'out' },
      { at: 0.38, actor: 'rooster', do: 'moveTo', to: onHead(HEAD_DANCE), arc: 10, dur: 0.25 },
      { at: 0.65, actor: 'rooster', do: 'squash', amount: -0.18, dur: 0.3 },
      { at: 0.65, actor: 'rooster', do: 'shake', amount: 0.6, dur: 0.3 },
      // 太陽從山後面升起來
      { at: 0.3, actor: 'sun', do: 'enter', from: { x: SUN.x, y: 66 }, dur: 0.6, ease: 'out' },
      sunPulse(1.1, 4.95),
    )
    b.f(
      { at: 0.65, kind: 'pop', x: r1(EX + 10), y: 30, emoji: '❗', scale: 0.7, dur: 0.5 },
      { at: 0.7, kind: 'burst', x: r1(EX + 12), y: 34, emoji: '🎵', n: 3, scale: 0.5, dur: 0.5 },
      { at: 0.6, kind: 'burst', ...SUN, emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
    )
    b.s(0.38, 'boing').s(0.65, 'blip').s(0.8, 'blip')
    // 大家一下子都掛上黑眼圈
    b.m(
      ep(0.88, 'elephant-tired'),
      { at: 0.88, actor: 'rooster', do: 'moveTo', to: onHead(HEAD_TIRED), dur: 0.08 },
      ts(0.9, 'tired'),
      ps(0.92, 'tired'),
      ...fp(0.95, 'frog-tired'),
    )
    b.s(0.9, 'deflate')
    // 有氣無力地咚一下，大家懶懶地跳
    b.add(hit(1.45, { pre: 0.35, notes: false }))
    b.m(
      ts(1.75, 'tired'),
      { at: 1.47, actor: 'ele', do: 'hop', amount: 2, dur: 0.6 },
      { at: 1.47, actor: 'rooster', do: 'hop', amount: 2, dur: 0.6 },
      { at: 1.52, actor: 'pig', do: 'hop', amount: 3, dur: 0.6 },
      { at: 1.58, actor: 'frog', do: 'hop', amount: 4, dur: 0.6 },
    )
    b.f({ at: 1.5, kind: 'burst', x: r1(DRX - 4), y: r1(FACE.y - 10), emoji: '💤', n: 1, scale: 0.5, dur: 0.5 })
    // 打哈欠……
    b.m(
      ts(2.1, 'yawn'),
      ps(2.15, 'yawn'),
      { at: 2.2, actor: 'ele', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 2.2, actor: 'rooster', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 2.25, actor: 'frog', do: 'squash', amount: -0.1, dur: 0.35 },
    )
    b.f({ at: 2.15, kind: 'blow', actor: 'pig', dx: 4, dy: 2, to: { x: r1(PX + 14), y: 52 }, dur: 0.45 })
    // ……睡著了
    b.m(
      ts(2.6, 'doze'),
      ps(2.65, 'doze'),
      ep(2.7, 'elephant-sleep'),
      { at: 2.7, actor: 'rooster', do: 'moveTo', to: onHead(HEAD_SLEEP), dur: 0.1 },
      ...fp(2.75, 'frog-sleep'),
      { at: 2.9, actor: 'rooster', do: 'flip' },
    )
    b.f(
      { at: 2.65, kind: 'zzz', x: r1(TX - 6), y: 42, dur: 0.6 },
      { at: 2.7, kind: 'zzz', x: r1(PX - 4), y: 50, dur: 0.6 },
      { at: 2.75, kind: 'zzz', x: r1(EX + 10), y: 46, dur: 0.6 },
      { at: 2.8, kind: 'zzz', x: FX, y: 58, dur: 0.55 },
    )
    b.s(2.7, 'deflate')
    // 公雞再叫一次：大家嚇得跳起來
    const CROW = 3.1
    b.m(
      { at: CROW, actor: 'rooster', do: 'flip' },
      { at: CROW, actor: 'rooster', do: 'hop', amount: 4, dur: 0.25 },
      { at: CROW, actor: 'rooster', do: 'squash', amount: -0.2, dur: 0.3 },
      ts(r2(CROW + 0.1), 'surprised'), { at: r2(CROW + 0.1), actor: 'th', do: 'hop', amount: 5, dur: 0.3 },
      ps(r2(CROW + 0.1), 'surprised'), { at: r2(CROW + 0.1), actor: 'pig', do: 'hop', amount: 7, dur: 0.3 },
      ...fp(r2(CROW + 0.12), 'frog-jump'), { at: r2(CROW + 0.12), actor: 'frog', do: 'hop', amount: 12, dur: 0.35 },
      ep(r2(CROW + 0.1), 'elephant-knot'), { at: r2(CROW + 0.1), actor: 'ele', do: 'hop', amount: 5, dur: 0.3 },
      // 大象一跳，公雞被彈飛出畫面
      { at: r2(CROW + 0.12), actor: 'rooster', do: 'moveTo', to: { x: -20, y: 6 }, arc: 8, dur: 0.45, ease: 'in' },
      { at: r2(CROW + 0.12), actor: 'rooster', do: 'spin', times: -2, dur: 0.45, pivot: 'center' },
      { at: r2(CROW + 0.6), actor: 'rooster', do: 'vanish', dur: 0.05 },
      ...fp(r2(CROW + 0.47), 'frog'),
      ep(r2(CROW + 0.42), 'elephant'),
    )
    b.f(
      { at: CROW, kind: 'pop', x: r1(EX + 10), y: 30, emoji: '❗', scale: 1.0, dur: 0.5 },
      { at: r2(CROW + 0.05), kind: 'burst', x: r1(EX + 12), y: 34, emoji: '🎵', n: 4, scale: 0.6, dur: 0.5 },
    )
    b.camera.push({ at: CROW, dur: 0.3, do: 'shake', amount: 0.7 })
    b.s(CROW, 'blip').s(r2(CROW + 0.12), 'blip').s(r2(CROW + 0.1), 'boing')
    // 再跳一下……全部癱下去；公雞聳聳肩走掉（E）
    b.add(hit(3.75, { pre: 0.2 }))
    b.add(jumpAll(3.75, 0.45, ep, fp, 0, 0.7))
    b.m(
      ep(4.3, 'elephant-laugh'),
      ps(4.3, 'tired'),
      ...fp(4.35, 'frog-flat'),
      ts(4.4, 'slump'),
      pant(4.5, 4.95),
    )
    b.f({ at: 4.3, kind: 'puff', x: EX, y: 77, dur: 0.4 }, { at: 4.45, kind: 'sweat', x: PX, y: 50, scale: 0.6, dur: 0.5 })
    b.s(4.3, 'deflate').s(4.35, 'plop')
    b.say(1.0, '是早上！大家好想睡！')
    return scene({
      duration: 4.95,
      bg: BG,
      actors: [
        NOSUN, sun({ hidden: true }),
        ele('elephant-dance'), { id: 'rooster', emoji: 'prop:rooster', x: -14, y: RG, size: RS, flip: true, hidden: true },
        pig('happy'), frog(), drum(), th('windup'),
      ],
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),

  // 雷公睡了，大家也在跳！——跳累的大家一個一個睡著（雷公坐著冒鼻涕泡、大象坐著睡、小豬趴著睡、青蛙蹲著睡）。
  // 回馬槍：他打呼——仰頭一聲「轟隆」，頭上那圈鼓跟著響、冒小閃電，睡著的大家整個彈起來跳一下，落地還在睡；
  // 一聲比一聲大，大家跳得一次比一次高（小豬睡著翻跟斗、青蛙睡著翻到大象頭上又掉下來），太陽笑到一鼓一鼓的
  end: (() => {
    const b = new Bag()
    const ep = elePose('elephant-laugh')
    const fp = frogPose('frog-flat')
    b.m(ts(0.3, 'sleep'), ep(0.45, 'elephant-sleep'), ...fp(0.55, 'frog-sleep'), ps(0.65, 'sleep'), sunPulse(0.2, 5.6))
    b.f(
      { at: 0.35, kind: 'zzz', x: r1(TX - 8), y: 44, dur: 1.0 },
      { at: 0.5, kind: 'zzz', x: r1(EX + 10), y: 44, dur: 1.0 },
      { at: 0.6, kind: 'zzz', x: FX, y: 60, dur: 0.9 },
      { at: 0.7, kind: 'zzz', x: r1(PX - 4), y: 62, dur: 0.9 },
    )
    b.s(0.3, 'deflate').s(0.65, 'deflate')
    // 打呼：吸氣……轟隆！睡著的大家彈起來
    const SN = [1.6, 2.35, 3.1, 3.85, 4.6]
    SN.forEach((t, i) => {
      const k = i === SN.length - 1 ? 1.5 : 1 + 0.12 * i
      b.m(
        { at: r2(t - 0.35), actor: 'th', do: 'squash', amount: -0.1, dur: 0.3 },
        ts(t, 'snore'),
        { at: t, actor: 'th', do: 'hop', amount: 2.5, dur: 0.25 },
        ts(r2(t + 0.42), 'sleep'),
        { at: t, actor: 'ele', do: 'hop', amount: r1(4 * k), dur: 0.45 },
        { at: r2(t + 0.03), actor: 'pig', do: 'hop', amount: r1(8 * k), dur: 0.45 },
        { at: r2(t + 0.05), actor: 'frog', do: 'hop', amount: r1(12 * k), dur: 0.45 },
        { at: r2(t + 0.1), actor: 'sun', do: 'squash', amount: 0.12, dur: 0.3 },
      )
      if (i === 1 || i === 4) b.m({ at: r2(t + 0.03), actor: 'pig', do: 'spin', times: 1, dur: 0.45, pivot: 'center' })
      if (i === 2 || i === 4) b.m({ at: r2(t + 0.05), actor: 'frog', do: 'spin', times: -1, dur: 0.45, pivot: 'center' })
      if (i === 3) b.m({ at: t, actor: 'ele', do: 'tilt', amount: 10, dur: 0.45 })
      b.f(
        { at: t, kind: 'burst', x: TX, y: r1(G - 12), emoji: '⚡', n: 7, scale: 0.8 + 0.08 * i, dur: 0.45 },
        { at: t, kind: 'burst', x: r1(TX - 4), y: r1(G - 16), emoji: '💥', n: 1, scale: 0.7 + 0.1 * i, dur: 0.3 },
        { at: r2(t + 0.45), kind: 'puff', x: EX, y: 77, dur: 0.3 },
      )
      b.camera.push({ at: t, dur: 0.3, do: 'shake', amount: 0.5 + 0.2 * i })
      // 打呼就是打雷：頭上那圈鼓發光、天空一閃
      b.m({ at: t, actor: 'th', do: 'flash', dur: 0.35 })
      b.lights.push({ at: t, dur: 0.04, level: -0.25 - 0.04 * i }, { at: r2(t + 0.06), dur: 0.14, level: 0 })
      b.s(r2(t - 0.3), 'bubble').s(t, 'rumble').s(r2(t + 0.45), 'plop')
    })
    // 最後：大家睡得好香，一吸一吐
    b.m(
      { at: 5.15, actor: 'th', do: 'squash', amount: -0.1, dur: 0.4 },
      { at: 5.2, actor: 'ele', do: 'squash', amount: -0.08, dur: 0.35 },
      { at: 5.25, actor: 'frog', do: 'squash', amount: -0.12, dur: 0.3 },
      { at: 5.3, actor: 'pig', do: 'squash', amount: 0.1, dur: 0.3 },
    )
    b.f(
      { at: 2.0, kind: 'zzz', x: r1(TX - 8), y: 44, dur: 0.6 },
      { at: 3.5, kind: 'zzz', x: r1(EX + 10), y: 44, dur: 0.6 },
      { at: 5.1, kind: 'zzz', x: r1(TX - 8), y: 44, dur: 0.5 },
      { at: 5.15, kind: 'zzz', x: r1(PX - 4), y: 62, dur: 0.45 },
    )
    b.say(0.9, '雷公睡了，大家也在跳！')
    return scene({
      duration: 5.6,
      bg: BG,
      actors: E_ACTORS(),
      ...b.out(),
      camera: [start(), ...b.out().camera],
    })
  })(),
}

export default scenes
