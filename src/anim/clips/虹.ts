import type { Camera, Clip, Cue, Fx, Move, Shape } from '../clip'
import { partColor } from '../parts'
import { FIXED_LINES } from '../../../shared/voice-lines.mjs'

// 虹（v2）：雨停了，天邊出現一道又大又亮的彩虹。狗狗警長想跑到彩虹底下——可是每次他一靠近，
// 彩虹就抖一下、「咻」地拉成一道彩色的光溜走，一次比一次遠、他撲空一次比一次慘：
// 走過去伸手，彩虹滑到旁邊（他嚇一跳；虫的上半從彩虹剛剛在的地方飛出來）→ 用衝的撲過去，彩虹跳到畫面另一頭、他趴扁（虫的下半）→
// 先停一拍：他轉過去假裝不看、吹口哨，突然回頭飛撲——彩虹整道升到天邊，他「嘩」地摔進水窪（工）。
// 語詞「彩虹」：彩虹從天邊溜回來，停在畫面中間。回馬槍：他不追了，嘆一口氣——彩虹自己「咻」地跑過來，
// 「咚」地落在他身上，變成一道大拱門把他罩在正下面：他終於站在彩虹底下了。
// 虹、虹、彩虹、這是什麼字？、虹
const S = 36
const P = 77 - 0.42 * S // 警長站在地上的 y

type V = { x: number; y: number }
/** 七條色帶（外圈紅 → 內圈紫） */
const COLORS = ['#E53935', '#FB8C00', '#F9C80E', '#43A047', '#1E88E5', '#3F51B5', '#8E24AA']
/** 一道彩虹的樣子：圓心 c（通常在地板上）、外圈半徑 r、色帶粗細 w（色帶之間不留縫） */
type Bow = { c: V; r: number; w: number }
/** 地上的大彩虹（開場）：他在左邊，彩虹在右邊 */
const A: Bow = { c: { x: 104, y: 74 }, r: 32, w: 2.9 }
/** 第 1 次：往右滑一點 */
const B: Bow = { c: { x: 128, y: 74 }, r: 30, w: 2.75 }
/** 第 2 次：跳到畫面另一頭（水窪上） */
const C: Bow = { c: { x: 31, y: 74 }, r: 28, w: 2.6 }
/** 第 3 次：升到右上的天邊（變小＝變遠；國字放大時不擋字） */
const D: Bow = { c: { x: 141, y: 46 }, r: 16.5, w: 2 }
/** 語詞：溜回來，停在畫面中間偏左 */
const E: Bow = { c: { x: 46, y: 74 }, r: 30, w: 2.8 }
/** 回馬槍：落在他身上的大拱門（內圈要比他高） */
const F: Bow = { c: { x: 94, y: 74 }, r: 53, w: 2.6 }
const top = (b: Bow): V => ({ x: b.c.x, y: b.c.y - b.r })

const n2 = (v: number) => +v.toFixed(2)
const clamp01 = (p: number) => Math.max(0, Math.min(1, p))
/** 一道彩虹：七條圓順的半圓色帶（兩腳平平地站在圓心那條線上），最外圈亮一點；sy 是上下壓扁多少 */
function bowShapes(b: Bow, sy = 1): Shape[] {
  const { x, y } = b.c
  const out = COLORS.map((fill, i): Shape => {
    const R = n2(b.r - (i - 0.5) * b.w), q = n2(b.r - (i + 0.55) * b.w)
    return { d: `M${x - R} ${y}A${R} ${n2(R * sy)} 0 0 1 ${x + R} ${y}L${x + q} ${y}A${q} ${n2(q * sy)} 0 0 0 ${x - q} ${y}Z`, fill }
  })
  const h = n2(b.r + b.w * 0.18)
  out.push({ d: `M${n2(x - h * 0.8)} ${n2(y - h * 0.6 * sy)}A${h} ${n2(h * sy)} 0 0 1 ${n2(x + h * 0.25)} ${n2(y - h * 0.968 * sy)}`, stroke: '#fff', sw: n2(b.w * 0.24), o: 0.55 })
  return out
}
/** 彩虹停在那裡：剛到的 0.18 秒「登」地彈開 */
function bow(b: Bow, from: number, to: number): Fx[] {
  return [{ at: from, dur: to - from, kind: 'shape', draw: (t) => {
    const p = clamp01((t - from) / 0.18)
    return bowShapes(b, 0.7 + 0.3 * p + 0.12 * Math.sin(Math.PI * p))
  } }]
}
/** 一段七色的光：頭從 u 射到 v，尾巴隨後跟上 */
function beam(u: V, v: V, at: number, dur = 0.3): Fx {
  const sw = 2.1
  const len = Math.hypot(v.x - u.x, v.y - u.y) || 1
  const nx = -(v.y - u.y) / len, ny = (v.x - u.x) / len
  return { at, dur, kind: 'shape', draw: (t) => {
    const a = clamp01((t - at - dur * 0.35) / (dur * 0.65)), b = clamp01((t - at) / (dur * 0.4))
    if (b - a < 0.02) return []
    const P = (k: number, o: number) => `${n2(u.x + (v.x - u.x) * k + nx * o)} ${n2(u.y + (v.y - u.y) * k + ny * o)}`
    return COLORS.map((stroke, i) => ({ d: `M${P(a, (i - 3) * sw)}L${P(b, (i - 3) * sw)}`, stroke, sw: sw + 0.15 }))
  } }
}

/**
 * 「咻」：彩虹先往下一縮（預備：它要溜了！），再拉成一道七色的光，從 a 的頂端射到 b 的頂端，到了再展開成彩虹。
 * h 是溜走的那一刻；平常停著的彩虹另外用 bow 畫（舊的畫到 h − SQUASH，新的從 h + 0.12 開始）。
 */
const SQUASH = 0.22
function zip(h: number, a: Bow, b: Bow, k: number, via?: V): { fx: Fx[]; cues: Cue[] } {
  const p = top(a), q = top(b)
  // 有 via 就從高處繞過去（不要從警長身上掃過去蓋住他）
  const streak = via ? [beam(p, via, h), beam(via, q, h + 0.08)] : [beam(p, q, h)]
  return {
    fx: [
      // 預備：往下一縮、抖一下（同一個樣子，每次都一樣）
      { at: h - SQUASH, dur: SQUASH + 0.04, kind: 'shape', draw: (t) => bowShapes(a, 1 - 0.24 * Math.sin((Math.PI / 2) * clamp01((t - h + SQUASH) / 0.12))) },
      { at: h - SQUASH, kind: 'burst', x: p.x, y: p.y - 2, emoji: '✨', n: 5, dur: 0.4, scale: 1.1 },
      ...streak,
      { at: h + 0.14, kind: 'burst', x: Math.min(q.x, 130), y: q.y + 2, emoji: '✨', n: 6 + 2 * k, dur: 0.45, scale: 1 + 0.15 * k },
    ],
    cues: [{ at: h - SQUASH, sfx: 'boing' }, { at: h, sfx: 'whoosh' }],
  }
}

// 時間
const SHOW = 0.55 // 雨停、彩虹出現
const H1 = 2.35, H2 = 3.4, H3 = 5.95, H4 = 9.7
const LAND3 = 6.75 // 摔進水窪
const FULL = 7.3
const PARK = FULL + 0.85
const WORD = PARK + 0.55
const DROP = H4 + 0.15 // 拱門落下「咚」
const LEAVE = 10.7 // 彩虹溜出畫面
const ASK = 10.95
const ANSWER = 13.55
/** 水窪 */
const PX = 27
const PDY = 75

const z1 = zip(H1, A, B, 0)
const z2 = zip(H2, B, C, 1, { x: 100, y: 12 })
const z3 = zip(H3, C, D, 2)
const z4 = zip(WORD, D, E, 2)
const z5 = zip(H4, E, F, 3)
/** 停著的彩虹：從上一次「咻」到了，畫到下一次縮起來 */
const STAY = (b: Bow, from: number, to: number) => bow(b, from, to - SQUASH)

/** 一攤水：深藍底＋淺藍水面＋白亮邊 */
const puddle = (from: number, to: number): Fx => ({ at: from, dur: to - from, kind: 'shape', draw: () => {
  const oval = (rx: number, ry: number, y: number) => `M${PX - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
  return [
    { d: oval(16, 2.8, PDY), fill: '#2F7FD8' },
    { d: oval(14, 1.9, PDY - 0.4), fill: '#9AD4F8', fill2: '#5FB0EC', y0: PDY - 2.4, y1: PDY + 1.6 },
    { d: `M${PX - 8} ${PDY - 1.1}q4 -.8 9 -.5`, stroke: '#fff', sw: 0.7, o: 0.9 },
  ]
} })

const moves: Move[] = [
  // 開場：雨停了，警長走進來——看到彩虹，嚇一跳、好開心
  { at: 0, actor: 'sheriff', do: 'enter', from: { x: -20, y: P }, dur: 0.55, ease: 'out' },
  { at: 0.62, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/surprised' },
  { at: 0.62, actor: 'sheriff', do: 'hop', amount: 4, dur: 0.3 },
  { at: 1.0, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/happy' },
  // 第 1 次：走過去、伸手——彩虹滑到旁邊
  { at: 1.4, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/walk' },
  { at: 1.42, actor: 'sheriff', do: 'moveTo', to: { x: 64, y: P }, dur: 0.5 },
  { at: 1.98, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/reach' },
  { at: H1 + 0.1, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/surprised' },
  { at: H1 + 0.1, actor: 'sheriff', do: 'hop', amount: 6, dur: 0.32 },
  // 第 2 次：衝過去、撲——彩虹跳到畫面另一頭，他趴扁
  { at: 2.95, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/dash' },
  { at: 2.97, actor: 'sheriff', do: 'moveTo', to: { x: 100, y: P }, dur: 0.38, ease: 'in', anticipate: 3 },
  { at: 3.35, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/jump' },
  { at: 3.35, actor: 'sheriff', do: 'moveTo', to: { x: 110, y: P }, arc: 5, dur: 0.38, ease: 'out' },
  { at: 3.73, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/flat' },
  // 第 3 次前停一拍：爬起來、回頭看彩虹、想一想——轉過去假裝不看、吹口哨
  { at: 4.3, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/surprised' },
  { at: 4.45, actor: 'sheriff', do: 'flip' },
  { at: 4.6, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/ponder' },
  { at: 5.0, actor: 'sheriff', do: 'flip' },
  { at: 5.0, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/whistle' },
  { at: 5.2, actor: 'sheriff', do: 'tilt', amount: 6, dur: 0.6 },
  // 第 3 次：突然回頭飛撲——彩虹升到天邊，他摔進水窪
  { at: 5.85, actor: 'sheriff', do: 'flip' },
  { at: 5.85, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/dash' },
  { at: 6.28, actor: 'sheriff', do: 'moveTo', to: { x: PX, y: P }, arc: 16, dur: 0.47, anticipate: 3, ease: 'inOut' },
  { at: 6.4, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/jump' },
  { at: LAND3, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/flat' },
  { at: LAND3 + 0.4, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/fall' },
  // 字拼好、放大：他坐在水窪裡轉頭看
  { at: FULL, actor: 'sheriff', do: 'flip' },
  { at: FULL + 0.05, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/surprised' },
  { at: FULL + 0.5, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/happy' },
  // 讓位：他爬起來走到右邊，回頭——彩虹溜回來了：彩虹！
  { at: PARK, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/walk' },
  { at: PARK + 0.02, actor: 'sheriff', do: 'moveTo', to: { x: F.c.x, y: P }, dur: 0.5 },
  { at: PARK + 0.52, actor: 'sheriff', do: 'flip' },
  { at: PARK + 0.52, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/idle' },
  { at: WORD + 0.1, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/point' },
  { at: WORD + 0.1, actor: 'sheriff', do: 'hop', amount: 4, dur: 0.3 },
  // 回馬槍：他不追了，嘆一口氣——彩虹自己跑過來，「咚」地罩在他身上
  { at: 9.15, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/tired' },
  { at: DROP, actor: 'sheriff', do: 'squash', amount: 0.25, dur: 0.25 },
  { at: DROP + 0.08, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/surprised' },
  { at: DROP + 0.55, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/happy' },
  // 問他：他在左前方、變大，面向右邊的國字
  { at: ASK + 0.02, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/walk' },
  { at: ASK + 0.05, actor: 'sheriff', do: 'moveTo', to: { x: 30, y: P + 2 }, dur: 0.35, ease: 'out' },
  { at: ASK + 0.05, actor: 'sheriff', do: 'scaleTo', amount: 1.1, dur: 0.35 },
  { at: ASK + 0.42, actor: 'sheriff', do: 'flip' },
  { at: ASK + 0.42, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/idle' },
  { at: 12.1, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/listen' },
  { at: 12.1, actor: 'sheriff', do: 'rotateTo', amount: 8, dur: 0.3 },
  { at: 12.7, actor: 'sheriff', do: 'hop', amount: 1.5, dur: 0.3 },
  { at: 13.15, actor: 'sheriff', do: 'hop', amount: 1.5, dur: 0.3 },
  // 回答：跳起來指著字
  { at: ANSWER, actor: 'sheriff', do: 'rotateTo', amount: -8, dur: 0.12 },
  { at: ANSWER, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/point' },
  { at: ANSWER, actor: 'sheriff', do: 'hop', amount: 7, dur: 0.25 },
  // 退場：往左跑出去
  { at: ANSWER + 0.1, actor: 'sheriff', do: 'swap', emoji: 'hero:sheriff/dash' },
  { at: ANSWER + 0.1, actor: 'sheriff', do: 'flip' },
  { at: ANSWER + 0.12, actor: 'sheriff', do: 'moveTo', to: { x: -35, y: P + 2 }, dur: 0.25, ease: 'in' },
]

const fx: Fx[] = [
  // 雨停了
  { at: 0, kind: 'rain', x: 60, y: 0, n: 8, dur: 0.55, scale: 1.4 },
  { at: 0.1, kind: 'rain', x: 112, y: 0, n: 8, dur: 0.5, scale: 1.4 },
  { at: SHOW, kind: 'burst', x: top(A).x, y: top(A).y, emoji: '✨', n: 8, dur: 0.5, scale: 1.3 },
  puddle(0, ASK + 0.15),
  ...STAY(A, SHOW, H1), ...z1.fx,
  ...STAY(B, H1 + 0.12, H2), ...z2.fx,
  ...STAY(C, H2 + 0.12, H3), ...z3.fx,
  ...STAY(D, H3 + 0.12, WORD), ...z4.fx,
  ...STAY(E, WORD + 0.12, H4), ...z5.fx,
  ...bow(F, H4 + 0.12, LEAVE + 0.05),
  // 第 1 次：伸手撲空
  { at: H1 + 0.1, kind: 'pop', actor: 'sheriff', emoji: '❗', dx: 2, dur: 0.55, scale: 1.3 },
  // 第 2 次：趴扁
  { at: 3.73, kind: 'burst', x: 108, y: 64, n: 1, dur: 0.45, scale: 1.6 },
  { at: 3.9, kind: 'dizzy', actor: 'sheriff', dur: 0.5 },
  // 停一拍：假裝不看、吹口哨（偷偷冒汗）
  { at: 4.65, kind: 'sweat', actor: 'sheriff', dur: 0.4 },
  { at: 5.05, kind: 'zzz', actor: 'sheriff', emoji: '🎵', dur: 0.8, scale: 1.3 },
  // 第 3 次：摔進水窪「嘩」
  { at: LAND3, kind: 'fountain', x: PX, y: PDY - 4, emoji: '💧', n: 12, dur: 0.6, scale: 1.6 },
  { at: LAND3, kind: 'burst', x: PX + 4, y: 60, n: 1, dur: 0.45, scale: 2.3 },
  { at: LAND3 + 0.45, kind: 'sweat', actor: 'sheriff', dur: 0.5 },
  // 語詞
  { at: WORD + 0.1, kind: 'pop', actor: 'sheriff', emoji: '❗', dx: -4, dur: 0.5, scale: 1.2 },
  // 回馬槍：嘆氣
  { at: 9.2, kind: 'blow', actor: 'sheriff', dx: -6, dy: 12, to: { x: 70, y: 70 }, n: 3, dur: 0.45, scale: 1.3 },
  // 「咚」：拱門兩腳落地揚起星星
  { at: DROP, kind: 'burst', x: F.c.x - F.r + 6, y: 70, emoji: '✨', n: 6, dur: 0.45, scale: 1.2 },
  { at: DROP, kind: 'burst', x: F.c.x + F.r - 6, y: 70, emoji: '✨', n: 6, dur: 0.45, scale: 1.2 },
  { at: DROP + 0.55, kind: 'burst', actor: 'sheriff', emoji: '💖', n: 6, dur: 0.5 },
  // 彩虹又「咻」地溜出畫面（問他之前退場）
  beam(top(F), { x: top(F).x + 30, y: -20 }, LEAVE, 0.25),
  { at: ANSWER, kind: 'burst', x: 98, y: 38, emoji: '🌟', n: 10, dur: 0.3 },
]

const cues: Cue[] = [
  { at: SHOW, sfx: 'blip' },
  { at: 0.85, say: '虹' },
  ...z1.cues,
  ...z2.cues,
  { at: 3.73, sfx: 'bonk' },
  { at: 4.3, sfx: 'gulp' },
  ...z3.cues,
  { at: LAND3, sfx: 'splash' },
  { at: FULL + 0.05, say: '虹' },
  ...z4.cues,
  { at: WORD + 0.05, say: '彩虹' },
  { at: 9.2, sfx: 'deflate' },
  ...z5.cues,
  { at: DROP, sfx: 'bonk' },
  { at: DROP + 0.55, sfx: 'cheer' },
  { at: LEAVE, sfx: 'whoosh' },
  { at: ASK + 0.1, say: FIXED_LINES.clipAsk },
  { at: ANSWER, say: '虹' },
  { at: ANSWER + 0.05, sfx: 'cheer' },
]

const camera: Camera[] = [
  // 整道彩虹一直留在畫面裡：國字拼好前不讓自動取景推近到切掉彩虹
  { at: 0.3, dur: 0.3, do: 'zoom', amount: 1.01, to: { x: 80, y: 45 } },
  { at: H1 + 0.1, dur: 0.4, do: 'punch', amount: 0.08, to: { x: 80, y: 55 } },
  { at: 3.73, dur: 0.45, do: 'punch', amount: 0.14, to: { x: 102, y: 62 } },
  { at: 3.73, dur: 0.3, do: 'shake', amount: 1.2 },
  // 摔進水窪：不推近（推近會把升到右上天邊的彩虹切掉），震大一點
  { at: LAND3, dur: 0.45, do: 'shake', amount: 2.4 },
  { at: DROP, dur: 0.35, do: 'shake', amount: 1.8 },
]

const clip: Clip = {
  format: 2,
  char: '虹',
  meta: { theme: '追彩虹', cast: '狗狗警長＋一道會溜走的彩虹', gags: ['雨停了，狗狗警長想跑到彩虹底下，每次他一靠近，彩虹就抖一下、咻地拉成一道彩光溜走，一次比一次遠、他撲空一次比一次慘（走過去伸手，彩虹滑到旁邊→衝過去撲，彩虹跳到畫面另一頭、他趴扁→假裝不看吹口哨再突然飛撲，彩虹升到天邊、他摔進水窪）；回馬槍是他放棄了嘆一口氣，彩虹自己咻地跑過來，咚地落下變成拱門把他罩在正下面'] },
  duration: 14.9,
  // 雨後的淡藍天空、草地；字框放左上（背後只有天空，太陽在右上）
  bg: { top: '#CFE8FF', bottom: '#F3FAFF', floor: '#A9D98C', scenery: 'hills' },
  actors: [
    // 看不見的錨：彩虹、水窪的線都掛在它身上（dx／dy 直接是舞台座標）
    { id: 'sheriff', emoji: 'hero:sheriff/walk', x: 46, y: P, size: S, flip: true, hidden: true },
  ],
  moves,
  builds: [
    // 每次彩虹溜走，原地留下一組筆畫，飛進左上的字框
    { at: H1 + 0.05, dur: 0.65, strokes: [0, 1, 2, 3], from: top(A), color: partColor('虫') },
    { at: H2 + 0.05, dur: 0.65, strokes: [4, 5], from: top(B), color: partColor('虫') },
    { at: H3 + 0.05, dur: 0.6, strokes: [6, 7, 8], from: top(C), color: partColor('工') },
  ],
  glyph: [
    { at: -0.05, dur: 0.01, do: 'park', to: { x: 26, y: 21 }, amount: 0.48 },
    { at: FULL, dur: 0.45, do: 'home', ease: 'back' },
    { at: PARK, dur: 0.45, do: 'park', to: { x: 26, y: 21 }, amount: 0.48 },
    { at: ASK, dur: 2.95, do: 'ask', keep: ['sheriff'], to: { x: 98, y: 43 }, amount: 0.82 },
    { at: ASK + 0.05, dur: 0.4, do: 'home' },
    { at: ANSWER, dur: 0.35, do: 'pulse' },
    { at: 14.3, dur: 0.5, do: 'pulse' },
  ],
  fx,
  camera,
  lights: [
    // 開場還在下雨：暗一點，雨停了亮起來
    { at: 0, dur: 0.01, level: 0.25 },
    { at: 0.15, dur: 0.4, level: 0 },
    { at: FULL, dur: 0.05, level: -0.25 },
    { at: FULL + 0.05, dur: 0.35, level: 0 },
  ],
  cues,
}

export default clip
