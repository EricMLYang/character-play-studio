import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'
import { castScale } from '../../anim/clip'

// 石頭人慢不下來：石頭人（hero:golem）的第三本。第一本「頭飛走了」打噴嚏把頭噴飛、第二本「石頭人睡了」睡著被當成石頭；這本他縮成一顆球，一路滾下山。
// 在山上走：開滿花的小山頂上，他追一隻蝴蝶走到山邊，一腳踩到小石頭，嚇得手亂揮，咕嚕一下縮成一顆大圓石（C 表的 ball），在山邊搖來搖去。
// 他變球了：一歪，咕嚕咕嚕滾下山，越滾越快；到了山腳停不下來，路邊的樹、花、石頭一直往後飛，他一臉嚇壞了（W：等著的樣子）。
// 飯：前面一大鍋白飯，他一頭衝進去，噗！變成一顆大飯糰；小豬流著口水追上來，跳到他身上啃，被他帶著一圈一圈轉（每轉到下面，球就彈一下），
//   最後一彈，飯粒跟小豬一起被甩下來，小豬坐在地上摸著圓肚子笑（回到 W）。
// 粉：前面一大袋粉紅色的粉，旁邊站著兔子；他撞上去，噗！一大團粉紅色的煙，他變成粉紅色的球，兔子也變成粉紅色的，追著他跑；
//   粉弄得鼻子好癢，他彈開來，哈——啾！粉全部噴回兔子身上，兔子轉圈圈坐在地上大笑；他又變回灰灰的，縮回球（回到 W）。
// 豆：前面倒著一大袋紅豆，袋子上站著小老鼠忍者；他輾過去，紅豆黏滿全身，越轉越快，豆子像子彈一樣一顆一顆射出去——
//   小老鼠跳起來、蹲下去、側身閃，最後張嘴接住一顆吃掉，得意地比讚（回到 W）。
// 太快了：他彈開來用腳煞車，腳底冒煙、身體往後仰，還是停不下來；絆到一顆石頭，往前一翻又變回球，滾得更快（回到 W）。
// 沙（對的）：前面一大堆沙，他一頭衝進去，沙噴得到處都是，越來越慢、越來越慢，噗一聲半顆埋在沙堆裡——停了！眨眨眼，開心地笑了（S）。
// 冰：前面一大塊冰，他滾上去，冰塊當雪橇載著他咻咻滑，他在冰上轉得好開心；冰塊撞到石頭，他飛上天，倒栽蔥插在地上，
//   腳亂踢、頭暈坐起來，又縮回球（回到 W）。
// 山：前面一座山接一座山——上山（變慢）、下山（變快）、上山，像雲霄飛車；從最後一座山頂飛出去，摔成一堆石頭；
//   組回來組錯了，手長在頭頂上；甩一甩組好，一站起來腳下又是斜坡，縮回球（回到 W）。
// 他起來了：他從沙堆裡跳出來，抖掉身上的沙，頭暈暈坐在地上，然後哈哈大笑、秀一下肌肉——好好玩！（E）
// 回馬槍：小豬、兔子、小老鼠從山上跑下來，也要玩；他縮成球，大家跳到他身上，他又咕嚕咕嚕滾下去，大家在他頭上跑，一路歡呼。
// 聲音：踩到石頭 slide、縮成球 boing、滾 whoosh、撞進飯／粉 poof、啃 gulp、彈 boing、哈啾 achoo、豆子 tap／blip、
//   煞車 slide、絆倒 bonk、沙 plop、冰 clink、飛 whoosh、摔 crack、組回來 pop。
//
// 這本的「等著的樣子」（W）是球一直在衝：球（prop:golem-roll-*，props-51，float、以中心轉）停在 BX 一直轉，路邊的東西（STREAM）從右往左飛過去，
// 腳下噴灰、身後拉速度線。路邊的東西的位置只由「走了多遠」（φ，以 1.5 秒跑一圈為準）決定，W 結尾的 φ 一定是 1.5 的倍數、球的角度一定是 360 的倍數，
// 換頁就接得上（每一段的長度由 fitDur 自動算）。
// 球的圖：圓心在圖的中心往下 RE（青苔、小芽在上面），以圖的中心轉會偏心晃，所以每 0.05 秒把圖的中心移到「圓心不動」的位置（Roll）；
// 黏在球上的東西（小豬）也是每 0.05 秒算一次位置，跟著球一起繞圈、一起轉。
// 站著的石頭人（hero:golem，S 42）跟球是兩個角色：換來換去時一個消失、一個同一刻出現（球的角度那時是 360 的倍數，臉是正的）。
// 球（C 表 ball）的圓直徑 0.662 × S，跟滾動的球（RD）一樣大、圓心一樣高。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 白天的山坡：藍天、草地；灰藍色的石頭人、粉紅色的球、白飯糰在綠色的小丘前面都看得清楚 */
const BG = { top: '#4E9FDE', bottom: '#B7DDF2', floor: '#7DBB52', scenery: 'hills' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const smooth = (k: number) => { const u = clamp(k); return u * u * (3 - 2 * u) }
const RAD = Math.PI / 180
/** 要畫出來 eff 那麼大的 float 東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** 地上（float 的圖，內容的底畫在這裡；主角的腳底也差不多在這裡） */
const FY = 78.4
/** float 的圖（內容的底在圖的 v 0.961）：底部落在 p 時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number): Vec => ({ x: r1(p.x), y: r1(p.y - 0.461 * d) })
const ground = (x: number, d: number, dy = 0): Vec => seat({ x, y: FY + dy }, d)

// —— 石頭人（站著）
const S = 42
const G = r2(77 - 0.42 * S)
const BX = 70
const GOL = (pose: string) => `hero:golem/${pose}`
const gol = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'gol', emoji: GOL(pose), x: BX, y: G, size: S, ...more })
const gs = (at: number, pose: string): Move => ({ at, actor: 'gol', do: 'swap', emoji: GOL(pose) })
/** 站著的石頭人：腳底在 feet 時的 y（圖的底在 v 0.961） */
const footY = (feet: number) => r2(feet - 0.461 * S)
/** C 表 ball 的圓心（在圖上 u 0.497、v 0.628）：站在 (x, y) 時 */
const heroBallC = (x: number, y: number): Vec => ({ x: r2(x - 0.003 * S), y: r2(y + 0.128 * S) })

// —— 滾動的球（props-51 的 golem-roll*）：圓的直徑 RD、圓心在圖的中心往下 RE
const RS = 36
const RR = r2((0.775 * RS) / 2)
const RE = r2(0.067 * RS)
const ROLL = (face = 'scared') => `prop:golem-roll${face ? `-${face}` : ''}`
/** W 的圓心 */
const PW: Vec = { x: BX, y: r2(FY - RR) }
/** 圓心在 p、轉了 th 度時，圖的中心在哪裡 */
const img = (p: Vec, th: number): Vec => ({ x: r2(p.x + RE * Math.sin(th * RAD)), y: r2(p.y - RE * Math.cos(th * RAD)) })
const rb = (face = 'scared', more: Partial<Actor> = {}): Actor => ({ id: 'rb', emoji: ROLL(face), ...img(PW, 0), size: RS, float: true, pivot: 'center', ...more })
const rs = (at: number, face: string): Move => ({ at, actor: 'rb', do: 'swap', emoji: ROLL(face) })
/** 站著 → 球（同一刻）：球的角度要是 360 的倍數 */
const toBall = (at: number, face: string, p: Vec = PW, squash = 0.18): Move[] => [
  { at, actor: 'gol', do: 'vanish', dur: 0 },
  { at, actor: 'rb', do: 'moveTo', to: img(p, 0), dur: 0 },
  rs(at, face),
  { at, actor: 'rb', do: 'enter', from: img(p, 0), dur: 0 },
  { at, actor: 'rb', do: 'squash', amount: squash, dur: 0.22 },
]
/** 球 → 站著（同一刻） */
const toHero = (at: number, pose: string, x = BX, y = G): Move[] => [
  { at, actor: 'rb', do: 'vanish', dur: 0 },
  { at, actor: 'gol', do: 'moveTo', to: { x, y }, dur: 0 },
  gs(at, pose),
  { at, actor: 'gol', do: 'enter', from: { x, y }, dur: 0 },
]
/** 粉紅色（沾滿粉）：站著的石頭人、兔子、煙 */
const PINK_GOL = 'sepia(1) saturate(2.5) hue-rotate(-50deg) brightness(1.15)'
const PINK = 'brightness(0.75) sepia(1) saturate(4) hue-rotate(-60deg) brightness(1.3)'

// —— 世界往後跑：φ（走了多遠，秒）由速度 k(t) 積出來；k 1 是 W 的速度，路邊的東西每 1.5 秒跑一圈
const V = 147
const LOOP = 1.5
type Knot = [number, number]
/** 折線：knots [t, 值]，前後延伸 */
const lin = (knots: Knot[]) => (t: number) => {
  if (t <= knots[0][0]) return knots[0][1]
  for (let i = 1; i < knots.length; i++) {
    const [t1, v1] = knots[i]
    if (t <= t1) { const [t0, v0] = knots[i - 1]; return t1 === t0 ? v1 : lerp(v0, v1, (t - t0) / (t1 - t0)) }
  }
  return knots[knots.length - 1][1]
}
/** 一段戲的世界：phi(t) = phi0 + ∫k */
class World {
  k: (t: number) => number
  phi0: number
  private tab: number[] = []
  constructor(knots: Knot[], phi0 = 0, dur = 8.5) {
    this.k = lin(knots); this.phi0 = phi0
    let acc = phi0
    this.tab.push(acc)
    for (let i = 1; i <= dur * 100 + 1; i++) { acc += ((this.k((i - 1) / 100) + this.k(i / 100)) / 2) * 0.01; this.tab.push(acc) }
  }
  phi(t: number) {
    const i = Math.max(0, Math.min(this.tab.length - 2, Math.floor(t * 100)))
    return lerp(this.tab[i], this.tab[i + 1], t * 100 - i)
  }
  /** 從 tA 起 k 一直是 1：要多長，結尾的 φ 才是 LOOP 的倍數（至少 minDur） */
  fit(tA: number, minDur: number) {
    const p = this.phi(tA) + (minDur - tA)
    return r2(minDur + (Math.ceil(p / LOOP - 1e-6) * LOOP - p))
  }
}

/**
 * 回到 W（tW）以後只留 0.6～0.85 秒就收：在 base 後面加一段「加速到 kp、再回到 1」，試不同的時間與速度，
 * 挑出結尾 φ 剛好是 LOOP 的倍數、尾巴最短（速度變化最小）的那一組
 */
const tailFit = (base: Knot[], tW: number, kMax = 2.4): { knots: Knot[]; dur: number } => {
  const [t0] = base[base.length - 1]
  let best: { knots: Knot[]; dur: number; cost: number } | null = null
  for (let ta = t0 + 0.15; ta <= tW + 0.3 + 1e-6; ta += 0.05) {
    for (let kp = 0.7; kp <= kMax + 1e-6; kp += 0.05) {
      const knots: Knot[] = [...base, [r2(ta), r2(kp)], [r2(ta + 0.3), 1]]
      const dur = new World(knots).fit(r2(ta + 0.3), r2(Math.max(tW + 0.6, ta + 0.35)))
      if (dur > tW + 0.85) continue
      const cost = dur + Math.abs(kp - 1.3) * 0.2
      if (!best || cost < best.cost) best = { knots, dur, cost }
    }
  }
  if (!best) throw new Error(`tailFit：${tW} 之後湊不出 0.85 秒內的結尾`)
  return { knots: best.knots, dur: best.dur }
}

// —— 路邊的東西：一圈從 X1 跑到 X0（長 X1 − X0），off 是 φ = 0 時已經跑了幾成
const X0 = -32
const X1 = 188
type Item = { id: string; emoji: string; d: number; off: number; dy?: number; flip?: boolean }
const BACK: Item[] = [
  { id: 's-tree', emoji: 'prop:tree', d: 34, off: 0.04 },
  { id: 's-bush', emoji: 'prop:bush', d: 18, off: 0.3 },
  { id: 's-pine', emoji: '🌲', d: 24, off: 0.52 },
  { id: 's-rock', emoji: 'prop:rock', d: 11, off: 0.76 },
]
const FRONT: Item[] = [
  { id: 'f-1', emoji: '🌼', d: 6, off: 0.13, dy: 4 },
  { id: 'f-2', emoji: '🌱', d: 6, off: 0.4, dy: 4.5 },
  { id: 'f-3', emoji: '🌷', d: 6, off: 0.63, dy: 4 },
  { id: 'f-4', emoji: 'prop:rock', d: 5, off: 0.88, dy: 4.5 },
]
const loopX = (it: Item, phi: number) => {
  const L = X1 - X0
  const s = ((it.off * L + V * phi) % L + L) % L
  return r2(X1 - s)
}
const itemAt = (it: Item, phi: number): Actor => ({ id: it.id, emoji: it.emoji, ...ground(loopX(it, phi), it.d, it.dy ?? 0), size: sizeFor(it.d), float: true, ...(it.flip ? { flip: true } : {}) })
/** 路邊的東西跟著世界跑（0.05 秒一步，速度一樣的步併起來；跑出左邊就瞬間回到右邊） */
const streamMoves = (w: World, dur: number, items: Item[]): Move[] => {
  const out: Move[] = []
  for (const it of items) {
    let seg: { t0: number; t1: number; x: number; v: number } | null = null
    const flush = () => { if (seg) out.push({ at: r2(seg.t0), actor: it.id, do: 'moveTo', to: { x: r2(seg.x), y: ground(0, it.d, it.dy ?? 0).y }, dur: r2(seg.t1 - seg.t0), ease: 'linear' }); seg = null }
    let prev = loopX(it, w.phi(0))
    const n = Math.round(dur / 0.05)
    for (let i = 1; i <= n; i++) {
      const t0 = (i - 1) * 0.05, t1 = i * 0.05
      const x = loopX(it, w.phi(t1))
      if (x > prev + 1) {
        // 繞回右邊
        flush()
        out.push({ at: r2(t1), actor: it.id, do: 'moveTo', to: { x, y: ground(0, it.d, it.dy ?? 0).y }, dur: 0 })
      } else {
        const v = (x - prev) / 0.05
        if (seg && Math.abs(v - seg.v) < 0.5) { seg.t1 = t1; seg.x = x } else { flush(); seg = { t0, t1, x, v } }
      }
      prev = x
    }
    flush()
  }
  return out
}
/** 不繞圈的東西（鍋、袋子、沙堆、山）：φ = 0 時在 x0，跟著世界往左跑；t1 以後不管（劇本自己接手） */
const driftMoves = (w: World, id: string, x0: number, y: number, t0: number, t1: number, scale = 1): Move[] => {
  const out: Move[] = []
  let seg: { a: number; b: number; x: number; v: number } | null = null
  const flush = () => { if (seg) out.push({ at: r2(seg.a), actor: id, do: 'moveTo', to: { x: r2(seg.x), y }, dur: r2(seg.b - seg.a), ease: 'linear' }); seg = null }
  let prev = x0 - V * scale * w.phi(t0)
  for (let t = t0 + 0.05; t <= t1 + 1e-6; t += 0.05) {
    const x = x0 - V * scale * w.phi(t)
    const v = (x - prev) / 0.05
    if (seg && Math.abs(v - seg.v) < 0.5) { seg.b = t; seg.x = x } else { flush(); seg = { a: t - 0.05, b: t, x, v } }
    prev = x
  }
  flush()
  return out
}
/** 不繞圈的東西：t 時在哪裡 */
const driftX = (w: World, x0: number, t: number, scale = 1) => r2(x0 - V * scale * w.phi(t))
/** 不繞圈的東西什麼時候跑到 x（找不到回 −1） */
const driftWhen = (w: World, x0: number, x: number, scale = 1) => {
  for (let t = 0; t < 8.5; t += 0.01) if (driftX(w, x0, t, scale) <= x) return r2(t)
  return -1
}

// —— 球的動作（Roll）：每 0.05 秒一步，圓心照 p(t) 走、角度照「滾過多少地」轉（往右滾、順時針），再加上 extra
type Stuck = { id: string; r: number; a: number }
class Roll {
  moves: Move[] = []
  th = 0
  p: Vec
  stuck: Stuck[] = []
  constructor(p: Vec = PW) { this.p = { ...p } }
  /**
   * t0 → t1：圓心照 path(t) 走；角度每一步加 (圓心往右走的距離 + 地往左跑的距離) ÷ 半徑（w 給了才算地），再乘 spin(t)、加 extra(t)（度／秒）
   */
  go(t0: number, t1: number, path: (t: number) => Vec, w?: World, spin: (t: number) => number = () => 1, extra: (t: number) => number = () => 0) {
    const n = Math.max(1, Math.round((t1 - t0) / 0.05))
    const dt = (t1 - t0) / n
    for (let i = 1; i <= n; i++) {
      const a = t0 + (i - 1) * dt, b = t0 + i * dt
      const p = path(b)
      const ground = w ? V * (w.phi(b) - w.phi(a)) : 0
      const dth = (((p.x - this.p.x) + ground) / RR / RAD) * spin(b) + extra(b) * dt
      this.step(a, dt, p, dth)
    }
    return this
  }
  private step(at: number, dt: number, p: Vec, dth: number) {
    const th = this.th + dth
    const d = r2(dt)
    this.moves.push(
      { at: r2(at), actor: 'rb', do: 'rotateTo', amount: r2(dth), dur: d, ease: 'linear' },
      { at: r2(at), actor: 'rb', do: 'moveTo', to: img(p, th), dur: d, ease: 'linear' },
    )
    for (const s of this.stuck) {
      this.moves.push(
        { at: r2(at), actor: s.id, do: 'moveTo', to: this.onBall(s, p, th), dur: d, ease: 'linear' },
        { at: r2(at), actor: s.id, do: 'rotateTo', amount: r2(dth), dur: d, ease: 'linear' },
      )
    }
    this.th = th; this.p = { ...p }
  }
  /** 黏在球上的東西（圖的中心離圓心 r、在角度 a；a 0 是正上方） */
  onBall(s: Stuck, p = this.p, th = this.th): Vec {
    const ang = (th + s.a) * RAD
    return { x: r2(p.x + s.r * Math.sin(ang)), y: r2(p.y - s.r * Math.cos(ang)) }
  }
  /** 現在這一刻黏上去（它現在的角度是 worldAngle，0 是正的） */
  stick(id: string, r: number, worldAngle = 0) { this.stuck.push({ id, r, a: worldAngle - this.th }); return this }
  unstick(id: string) { this.stuck = this.stuck.filter((s) => s.id !== id); return this }
  /** 把角度湊到 360 的倍數：t0 → t1 這段多轉（或少轉）一點 */
  settle(t0: number, t1: number, path: (t: number) => Vec, w?: World) {
    // 先照常算一次要轉多少，再平均補到整圈
    const probe = new Roll(this.p); probe.th = this.th
    probe.go(t0, t1, path, w)
    const end = probe.th
    const target = Math.round(end / 360) * 360
    const fix = (target - end) / (t1 - t0)
    return this.go(t0, t1, path, w, () => 1, () => fix)
  }
}
/** W 的圓心：在 BX 的地上，偶爾被小石頭顛一下 */
const jig = (t: number, amp = 1.3, period = 0.62) => {
  const q = (t / period) % 1
  return q < 0.22 ? amp * Math.sin((Math.PI * q) / 0.22) : 0
}
const rushPath = (amp = 1.3) => (t: number): Vec => ({ x: BX, y: r2(PW.y - jig(t, amp)) })

// —— 衝的效果：腳下噴灰、身後的速度線（從一個看不見的錨點 anc 拉出去）
const ANC: Actor = { id: 'anc', emoji: '⚪', ...PW, size: 2, float: true, hidden: true }
const rush = (t0: number, t1: number, x = BX, y = PW.y, gap = 0.3): Fx[] => {
  const out: Fx[] = []
  for (let at = t0; at < t1 - 0.12; at = r2(at + gap)) out.push({ at: r2(at), kind: 'puff', x: r1(x - 6), y: 77.5, dur: 0.42 })
  const LANES = [-9, -3, 3, 8]
  let i = 0
  for (let at = t0 + 0.05; at < t1 - 0.1; at = r2(at + 0.11), i++) {
    const dy = LANES[(i * 3) % 4]
    out.push({ at: r2(at), kind: 'line', actor: 'anc', dx: r1(x - BX - RR - 2), dy: r1(y - PW.y + dy), to: { x: r1(x - RR - 30 - (i % 3) * 4), y: r1(y + dy) }, color: '#FFFFFF', width: 0.75, dur: 0.24 })
  }
  return out
}

// —— 朋友（float，畫出來的大小）
const PIGD = 25
const BUND = 25
const MOUD = 23
const pigA = (p: Vec, pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'pig', emoji: `hero:pig/${pose}`, ...p, size: sizeFor(PIGD), float: true, ...more })
const bunA = (p: Vec, pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'bun', emoji: `hero:bunny/${pose}`, ...p, size: sizeFor(BUND), float: true, ...more })
const mouA = (p: Vec, pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'mou', emoji: `hero:mouse/${pose}`, ...p, size: sizeFor(MOUD), float: true, ...more })
const sw = (at: number, actor: string, emoji: string): Move => ({ at, actor, do: 'swap', emoji })
/** 跟著跑（畫面上的位置不太動）：一步一小跳 */
const trot = (id: string, t0: number, t1: number, amount = 1.6, gap = 0.16): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.05; at = r2(at + gap)) out.push({ at: r2(at), actor: id, do: 'hop', amount, dur: r2(Math.min(gap - 0.01, t1 - at)) })
  return out
}
const shiver = (id: string, t0: number, t1: number, amount = 0.6, gap = 0.2): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1 - 0.08; at = r2(at + gap)) out.push({ at: r2(at), actor: id, do: 'shake', amount, dur: r2(Math.min(gap - 0.02, t1 - at)) })
  return out
}

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** W：球在畫面左邊一點，前面（右邊）留空看東西衝過來 */
const WF: Frame = { z: 1.62, c: { x: 80, y: 55 } }
const start = (f: Frame) => frame(-0.3, 0, f)

/** 一大聲：畫面震＋💥 */
const thud = (at: number, p: Vec, amount = 1, scale = 0.8): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at, kind: 'burst', ...p, emoji: '💥', n: 1, scale, dur: 0.3 }],
  camera: [{ at, dur: 0.3, do: 'shake', amount }],
})

// —— 山坡（第一、二頁）：開滿花的小山（prop:mountain-flower），頂上大致平的
const HILL = { x: 64, y: 58.2, d: 140 }
/** 小山綠色坡面的上緣（圖上 u → v，看切好的圖量的，不算坡上的花） */
const HILL_TOP: [number, number][] = [[0.05, 0.9], [0.1, 0.74], [0.15, 0.68], [0.2, 0.62], [0.25, 0.58], [0.3, 0.54], [0.35, 0.51], [0.4, 0.48], [0.45, 0.47], [0.5, 0.468],
  [0.55, 0.468], [0.6, 0.475], [0.65, 0.5], [0.7, 0.54], [0.75, 0.59], [0.8, 0.64], [0.85, 0.7], [0.9, 0.78], [0.95, 0.9]]
const tableAt = (tab: [number, number][], u: number) => {
  if (u <= tab[0][0] || u >= tab[tab.length - 1][0]) return 2
  for (let i = 1; i < tab.length; i++) if (u <= tab[i][0]) return lerp(tab[i - 1][1], tab[i][1], (u - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]))
  return 2
}
/** 小山中心在 hx 時，x 那裡的地面高度（山外面是平地 FY） */
const hillY = (x: number, hx = HILL.x) => Math.min(FY, HILL.y + (tableAt(HILL_TOP, 0.5 + (x - hx) / HILL.d) - 0.5) * HILL.d)
/** 半徑 RR 的球放在地面 f 上、圓心在 x 時的圓心高度 */
const ballOn = (x: number, f: (x: number) => number): Vec => {
  let best = Infinity
  for (let d = -RR; d <= RR + 1e-6; d += 0.5) best = Math.min(best, f(x + d) - Math.sqrt(Math.max(0, RR * RR - d * d)))
  return { x: r2(x), y: r2(best) }
}
const hillA = (x = HILL.x): Actor => ({ id: 'hill', emoji: 'prop:mountain-flower', x, y: HILL.y, size: HILL.d, float: true })

/** 一段 W 的舞台（後 → 前）：路邊的樹、錨點、加進來的東西、站著的他（藏著）、球、前面的小花 */
const stage = (phi: number, mid: Actor[] = [], front: Actor[] = [], ball: Actor = rb(), hero: Actor = gol('scared', { hidden: true })): Actor[] => [
  ...BACK.map((it) => itemAt(it, phi)), ANC, ...mid, hero, ball, ...front, ...FRONT.map((it) => itemAt(it, phi)),
]

// —— 第一頁結尾、第二頁開頭：他縮成球停在山邊（E1）
const E1X = 82
const E1Y = footY(hillY(E1X) + 3)
/** 山上的小石頭（他踩到的那顆） */
const PEB = 78
const pebble = (more: Partial<Actor> = {}): Actor => ({ id: 'peb', emoji: 'prop:rock', ...seat({ x: PEB, y: hillY(PEB) + 0.6 }, 5), size: sizeFor(5), float: true, ...more })
/** 山上的鏡頭 */
const HILLF: Frame = { z: 1.55, c: { x: 72, y: 40 } }
/** 在山邊搖來搖去（以圓心為支點） */
const teeter = (t0: number, t1: number, big = 1): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + 0.42), i++) out.push({ at: r2(at), actor: 'gol', do: 'tilt', amount: (i % 2 ? -9 : 12) * big, dur: r2(Math.min(0.4, t1 - at)), pivot: 'center' })
  return out
}

/** 把球的角度在 t0 → t1 這段湊成 360 的倍數（換成站著、停下來之前用）：照常滾，再平均多轉一點 */
const settleTo = (R: Roll, t0: number, t1: number, path: (t: number) => Vec, w?: World, extra: (t: number) => number = () => 0) => {
  const probe = new Roll(R.p); probe.th = R.th
  probe.go(t0, t1, path, w, () => 1, extra)
  const need = (Math.round(probe.th / 360) * 360 - probe.th) / (t1 - t0)
  return R.go(t0, t1, path, w, () => 1, (t) => extra(t) + need)
}

// —— 沙（對的那一個）：前面一大堆沙，他衝進去越來越慢，半顆埋在沙裡停下來。「他起來了」從這裡接（沙堆、球、路邊的東西都停在這一段的結尾）
const SAND_D = 50
const SAND_Y = ground(0, SAND_D).y
const SAND_X0 = 178
const SAND = (() => {
  const w0 = new World([[0, 1]])
  const TC = driftWhen(w0, SAND_X0, r1(BX + RR + 0.42 * SAND_D))
  const T_STOP = r2(TC + 1.9)
  const knots: Knot[] = [[0, 1], [TC, 1], [r2(TC + 0.3), 0.42], [r2(TC + 1.0), 0.14], [T_STOP, 0]]
  const w = new World(knots)
  const XC = driftX(w, SAND_X0, TC)
  /** 沙堆最後停在這裡（球陷在沙堆左半邊） */
  const X_END = r1(BX + 8)
  const P_END: Vec = { x: r1(BX + 2), y: 46 }
  return { w, TC, T_STOP, XC, X_END, P_END, dur: r2(T_STOP + 1.65), phi: w.phi(T_STOP + 5) }
})()
const sandA = (x: number, more: Partial<Actor> = {}): Actor => ({ id: 'sand', emoji: 'prop:sand-pile', x, y: SAND_Y, size: SAND_D, float: true, ...more })

// —— 山：一座接一座的山（prop:mountain，三角形、雪頂、底平），球的圓心照山的上緣滾
const MOUNT_TOP: [number, number][] = [[0.04, 0.961], [0.1, 0.811], [0.15, 0.746], [0.2, 0.633], [0.25, 0.584], [0.3, 0.469], [0.35, 0.367], [0.4, 0.314], [0.45, 0.23], [0.5, 0.17],
  [0.55, 0.2], [0.6, 0.271], [0.65, 0.32], [0.7, 0.43], [0.75, 0.539], [0.8, 0.611], [0.85, 0.742], [0.9, 0.809], [0.96, 0.961]]
const mountY = (x: number, mx: number, d: number) => {
  const u = 0.5 + (x - mx) / d
  if (u <= 0.04 || u >= 0.96) return FY
  return Math.min(FY, FY - (0.961 - tableAt(MOUNT_TOP, u)) * d)
}

// —— 最後兩頁（E）：沙堆停在 SAND.X_END，他站在沙堆右邊 GE，小豬在沙堆頂上、兔子在左邊坡上、小老鼠在沙堆左邊的地上，都朝右看他
const GE = 110
const E_PIG = seat({ x: r1(SAND.X_END - 3), y: 52 }, PIGD)
const E_BUN = seat({ x: r1(SAND.X_END - 18), y: 61 }, BUND)
const E_MOU = ground(46, MOUD)
const EF: Frame = { z: 1.4, c: { x: 84, y: 50 } }
const E_ACTORS = (): Actor[] => stage(SAND.phi, [], [
  sandA(SAND.X_END), pigA(E_PIG, 'happy', { flip: true }), bunA(E_BUN, 'happy', { flip: true }), mouA(E_MOU, 'happy', { flip: true }),
], rb('happy', { hidden: true, ...img({ x: GE, y: PW.y }, 0) }), gol('happy', { x: GE }))
/** 大家在 E 一直有小動作（跳一跳、歪一歪） */
const cheer = (t0: number, t1: number, ids = ['pig', 'bun', 'mou']): Move[] => {
  const out: Move[] = []
  for (let at = t0, i = 0; at < t1 - 0.2; at = r2(at + 0.4), i++) {
    ids.forEach((id, j) => out.push({ at: r2(at + j * 0.12), actor: id, do: (i + j) % 2 ? 'hop' : 'tilt', amount: (i + j) % 2 ? 3 : (j % 2 ? -8 : 8), dur: 0.3 }))
  }
  return out
}

const scenes: Scenes = {
  // 石頭人在山上走。——開滿花的小山頂上，他哼著歌走；一隻蝴蝶飛過來，他開心地指著、跟過去、伸手要摸，蝴蝶咻一聲飛走；
  // 他往前一步踩到小石頭，嚇得手亂揮，往前一倒，咕嚕縮成一顆大圓石，停在山邊搖來搖去（E1）
  top: (() => {
    const fy = (x: number) => footY(hillY(x) + 3.2)
    const BF0: Vec = { x: 128, y: 8 }
    const steps = (t0: number, t1: number, gap = 0.3): Move[] => {
      const out: Move[] = []
      for (let at = t0; at < t1 - 0.1; at = r2(at + gap)) out.push({ at: r2(at), actor: 'gol', do: 'hop', amount: 1.6, dur: r2(Math.min(gap - 0.02, t1 - at)) })
      return out
    }
    return scene({
      duration: 6.2,
      bg: BG,
      actors: stage(0, [hillA(), pebble(), { id: 'bf', emoji: 'prop:butterfly-side', ...BF0, size: sizeFor(8), float: true, hidden: true }], [], rb('', { hidden: true }), gol('walk', { x: 50, y: fy(50), flip: true })),
      moves: [
        // 哼著歌走
        { at: 0.05, actor: 'gol', do: 'moveTo', to: { x: 61, y: fy(61) }, dur: 1.15, ease: 'linear' },
        ...steps(0.05, 1.2),
        // 蝴蝶飛過來
        { at: 0.3, actor: 'bf', do: 'enter', from: BF0, dur: 0.01 },
        { at: 0.3, actor: 'bf', do: 'moveTo', to: { x: 92, y: 24 }, dur: 0.9, ease: 'out' },
        ...[0.3, 0.55, 0.8, 1.05, 1.3, 1.55, 1.8, 2.05].map((at): Move => ({ at, actor: 'bf', do: 'hop', amount: 2.2, dur: 0.24 })),
        // 他看到了，好開心
        gs(1.25, 'happy'),
        { at: 1.25, actor: 'gol', do: 'hop', amount: 4, dur: 0.3 },
        // 指著它
        gs(1.8, 'point'),
        { at: 1.85, actor: 'gol', do: 'tilt', amount: 5, dur: 0.3 },
        // 蝴蝶往山邊飛，他跟過去
        { at: 2.2, actor: 'bf', do: 'moveTo', to: { x: 100, y: 36 }, dur: 0.7 },
        ...[2.3, 2.55, 2.8, 3.05].map((at): Move => ({ at, actor: 'bf', do: 'hop', amount: 2.2, dur: 0.24 })),
        gs(2.3, 'sneak'),
        { at: 2.3, actor: 'gol', do: 'moveTo', to: { x: 69, y: fy(69) }, dur: 0.65, ease: 'linear' },
        ...steps(2.3, 2.95, 0.22),
        // 伸手要摸
        gs(3.0, 'reach'),
        { at: 3.0, actor: 'gol', do: 'tilt', amount: 6, dur: 0.35 },
        // 蝴蝶咻一聲飛走
        { at: 3.35, actor: 'bf', do: 'moveTo', to: { x: 150, y: -22 }, dur: 0.45, ease: 'in' },
        // 往前一步，踩到小石頭
        gs(3.45, 'walk'),
        { at: 3.45, actor: 'gol', do: 'moveTo', to: { x: 75, y: fy(75) }, dur: 0.25 },
        gs(3.7, 'surprised'),
        { at: 3.7, actor: 'gol', do: 'rotateTo', amount: 18, dur: 0.15 },
        { at: 3.7, actor: 'peb', do: 'moveTo', to: { x: 104, y: 70 }, arc: 8, dur: 0.5, ease: 'out' },
        { at: 3.7, actor: 'peb', do: 'rotateTo', amount: 400, dur: 0.5, pivot: 'center' },
        { at: 4.2, actor: 'peb', do: 'moveTo', to: { x: 178, y: 78 }, dur: 0.6, ease: 'in' },
        { at: 4.2, actor: 'peb', do: 'rotateTo', amount: 500, dur: 0.6, pivot: 'center' },
        // 手亂揮
        gs(4.0, 'scared'),
        { at: 4.0, actor: 'gol', do: 'rotateTo', amount: -30, dur: 0.2 },
        ...shiver('gol', 4.0, 4.35, 0.9, 0.12),
        { at: 4.2, actor: 'gol', do: 'rotateTo', amount: 22, dur: 0.15 },
        // 往前一倒……咕嚕！縮成一顆大圓石
        gs(4.4, 'surprised'),
        { at: 4.4, actor: 'gol', do: 'rotateTo', amount: 35, dur: 0.18, ease: 'in' },
        gs(4.6, 'ball'),
        { at: 4.6, actor: 'gol', do: 'rotateTo', amount: -45, dur: 0 },
        { at: 4.6, actor: 'gol', do: 'moveTo', to: { x: E1X, y: E1Y }, dur: 0 },
        { at: 4.6, actor: 'gol', do: 'squash', amount: 0.2, dur: 0.25 },
        // 在山邊搖來搖去
        ...teeter(4.9, 6.2),
      ],
      fx: [
        { at: 0.2, kind: 'zzz', actor: 'gol', dx: -2, dy: 2, emoji: '🎵', dur: 1.1 },
        { at: 1.3, kind: 'burst', x: 66, y: 12, emoji: '💕', n: 3, scale: 0.6, dur: 0.6 },
        { at: 3.0, kind: 'burst', x: 98, y: 30, emoji: '✨', n: 4, scale: 0.5, dur: 0.5 },
        { at: 3.7, kind: 'pop', x: 66, y: 16, emoji: '❗', scale: 0.7, dur: 0.6 },
        { at: 4.05, kind: 'sweat', x: 76, y: 16, scale: 0.8, dur: 0.6 },
        { at: 4.62, kind: 'burst', x: E1X, y: 52, emoji: '💨', n: 4, scale: 0.6, dur: 0.45 },
        { at: 5.0, kind: 'pop', x: 74, y: 28, emoji: '😱', scale: 0.7, dur: 0.8 },
        { at: 5.6, kind: 'sweat', x: 82, y: 30, scale: 0.7, dur: 0.6 },
      ],
      camera: [start(HILLF), frame(3.3, 0.8, { z: 1.55, c: { x: 78, y: 39 } })],
      cues: [
        { at: 0.3, say: '石頭人在山上走。' },
        { at: 1.25, sfx: 'blip' },
        { at: 3.35, sfx: 'whoosh' },
        { at: 3.7, sfx: 'slide' },
        { at: 4.0, sfx: 'bubble' },
        { at: 4.6, sfx: 'boing' },
        { at: 5.0, sfx: 'tap' },
        { at: 5.8, sfx: 'tap' },
      ],
    })
  })(),

  // 他變球了！下山了，好快！——在山邊一歪，咕嚕咕嚕滾下山，越滾越快，一路彈；到了山腳停不下來，小山、樹、花一直往後飛（W）
  roll: (() => {
    const w0 = new World([[0, 0], [1.35, 0], [2.3, 1]])
    const dur = w0.fit(2.3, 5.8)
    const w = new World([[0, 0], [1.35, 0], [2.3, 1]], 0, dur)
    const hillAt = (t: number) => (x: number) => hillY(x, driftX(w, HILL.x, t))
    const C0 = heroBallC(E1X, E1Y)
    const T0 = 0.45, T1 = 1.55, T2 = 3.3
    const XB = 120
    const down = (t: number): Vec => {
      const u = clamp((t - T0) / (T1 - T0))
      const x = lerp(C0.x, XB, u * u)
      const on = ballOn(x, hillAt(t))
      return { x: on.x, y: r2(lerp(C0.y, on.y, clamp(u / 0.15)) - (x > 112 ? 0 : jig(t, 1.6, 0.34))) }
    }
    const back = (t: number): Vec => {
      const u = smooth((t - T1) / (T2 - T1))
      return { x: r2(lerp(XB, BX, u)), y: r2(PW.y - jig(t)) }
    }
    const R = new Roll(C0)
    R.go(T0, T1, down, w).go(T1, T2, back, w).settle(T2, dur, rushPath(), w)
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [hillA()], [], rb('', { hidden: true }), gol('ball', { x: E1X, y: E1Y, flip: true })),
      moves: [
        ...teeter(0, 0.42, 1.2),
        { at: 0.3, actor: 'gol', do: 'rotateTo', amount: 20, dur: 0.12, pivot: 'center' },
        { at: 0.42, actor: 'gol', do: 'rotateTo', amount: -20, dur: 0 },
        ...toBall(0.45, '', C0, 0.1),
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        ...driftMoves(w, 'hill', HILL.x, HILL.y, 1.35, Math.min(dur, 2.9)),
        // 嚇壞了
        rs(1.15, 'scared'),
      ],
      fx: [
        { at: 0.7, kind: 'burst', x: 94, y: 56, emoji: '🌸', n: 4, scale: 0.5, dur: 0.5 },
        { at: 1.05, kind: 'burst', x: 104, y: 66, emoji: '💨', n: 4, scale: 0.6, dur: 0.45 },
        { at: 1.15, kind: 'pop', x: 108, y: 44, emoji: '😱', scale: 0.8, dur: 0.8 },
        { at: 1.5, kind: 'puff', x: 116, y: 77.5, dur: 0.45 },
        { at: 2.2, kind: 'sweat', x: 96, y: 46, scale: 0.8, dur: 0.6 },
        ...rush(1.7, dur, BX),
      ],
      camera: [start({ z: 1.55, c: { x: 78, y: 39 } }), frame(0.45, 1.0, { z: 1.45, c: { x: 98, y: 52 } }), frame(1.7, 1.5, WF)],
      cues: [
        { at: 0.45, sfx: 'boing' },
        { at: 0.55, say: '他變球了！下山了，好快！' },
        { at: 0.8, sfx: 'tap' },
        { at: 1.1, sfx: 'tap' },
        { at: 1.5, sfx: 'whoosh' },
        { at: 2.5, sfx: 'whoosh' },
        { at: 3.6, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是飯！他是大飯糰了！——前面一大鍋白飯，他一頭衝進去：鍋子被撞飛、翻過來，飯像下雨一樣倒在他身上——他變成一顆大飯糰，鍋子扣在頭上當帽子；
  // 一顛，鍋子掉到後面。小豬在路邊看到飯糰流口水，跳到他頭上啃一口，被黏住了，跟著球一圈一圈轉（轉到下面時球就被頂得彈起來），
  // 轉到上面再啃一口；最後一彈，飯粒全噴掉，小豬被甩到前面，坐在地上摸著圓肚子哈哈笑，往後退走（回到 W）
  'front:飯': (() => {
    const w = new World([[0, 1]])
    const dur = w.fit(0, 4.5)
    // 鍋子（顯示大小 POT_D，float、以中心轉）
    const POT_D = 32
    const POT_Y = ground(0, POT_D).y
    const POT_X0 = 168
    const TC = driftWhen(w, POT_X0, r1(BX + RR + 0.46 * POT_D))
    const HAT: Vec = { x: BX + 1, y: r1(PW.y - RR - 6) }
    // 小豬：跑到 PIG_SEE 看到飯糰，跳到球頂黏住，轉兩圈放開
    const PIG_X0 = 330
    const PIG_Y = ground(0, PIGD).y
    const T_SEE = driftWhen(w, PIG_X0, 120)
    const T_JUMP = r2(T_SEE + 0.2)
    const T_ATT = r2(T_JUMP + 0.25)
    const OMEGA = V / RR / RAD
    const T_REL = r2(T_ATT + 720 / OMEGA)
    const PR = r1(RR + 0.461 * PIGD - 1.5)
    /** 小豬在下面時，球被頂起來（小豬的腳不陷進地裡） */
    const lift = (t: number) => {
      if (t < T_ATT || t > T_REL) return 0
      const a = OMEGA * (t - T_ATT) * RAD
      return Math.max(0, PW.y - 70 - PR * Math.cos(a))
    }
    const big = (t: number) => (t > T_REL && t < T_REL + 0.4 ? 10 * Math.sin((Math.PI * (t - T_REL)) / 0.4) : 0)
    const hatOn = (t: number) => t > 0.9 && t < 1.45
    const path = (t: number): Vec => ({ x: BX, y: r2(PW.y - (hatOn(t) || lift(t) > 0 ? 0 : jig(t)) - lift(t) - big(t)) })
    const R = new Roll()
    R.go(0, T_ATT, path, w)
    R.stick('pig', PR, 0)
    R.go(T_ATT, T_REL, path, w)
    R.unstick('pig')
    R.settle(T_REL, dur, path, w)
    const PIG_LAND = 112
    const PIG_X1 = r2(PIG_LAND + V * w.phi(T_REL + 0.55))
    const potLand = 46
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [], [
        { id: 'pot', emoji: 'prop:rice-pot', x: driftX(w, POT_X0, 0.1), y: POT_Y, size: POT_D, float: true, pivot: 'center', hidden: true },
        pigA({ x: driftX(w, PIG_X0, 1.0), y: PIG_Y }, 'idle', { pivot: 'center', hidden: true }),
      ], rb()),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        // 一大鍋飯衝過來
        { at: 0.1, actor: 'pot', do: 'enter', from: { x: driftX(w, POT_X0, 0.1), y: POT_Y }, dur: 0 },
        ...driftMoves(w, 'pot', POT_X0, POT_Y, 0.1, TC),
        // 撞上去：鍋子飛起來翻過來，飯倒下來
        { at: TC, actor: 'pot', do: 'moveTo', to: { x: BX + 4, y: 37 }, dur: 0.38, ease: 'out' },
        { at: TC, actor: 'pot', do: 'rotateTo', amount: 180, dur: 0.38 },
        { at: TC, actor: 'rb', do: 'squash', amount: 0.2, dur: 0.2 },
        rs(r2(TC + 0.18), 'rice'),
        // 鍋子扣在頭上
        { at: 0.9, actor: 'pot', do: 'moveTo', to: HAT, dur: 0.14, ease: 'in' },
        { at: 1.04, actor: 'pot', do: 'squash', amount: 0.15, dur: 0.18 },
        { at: 1.04, actor: 'rb', do: 'squash', amount: 0.12, dur: 0.18 },
        { at: 1.22, actor: 'pot', do: 'tilt', amount: 8, dur: 0.22 },
        // 一顛，鍋子掉到後面，跟著路往後跑
        { at: 1.45, actor: 'pot', do: 'moveTo', to: { x: potLand, y: POT_Y }, arc: 12, dur: 0.4, ease: 'in' },
        { at: 1.45, actor: 'pot', do: 'rotateTo', amount: -180, dur: 0.4 },
        ...driftMoves(w, 'pot', r2(potLand + V * w.phi(1.85)), POT_Y, 1.85, Math.min(dur, 2.4)),
        // 小豬在路邊，看到飯糰流口水
        { at: 1.0, actor: 'pig', do: 'enter', from: { x: driftX(w, PIG_X0, 1.0), y: PIG_Y }, dur: 0 },
        ...driftMoves(w, 'pig', PIG_X0, PIG_Y, 1.0, T_JUMP),
        sw(T_SEE, 'pig', 'hero:pig/drool'),
        { at: T_SEE, actor: 'pig', do: 'hop', amount: 3, dur: 0.18 },
        // 跳到他頭上，啃！
        sw(T_JUMP, 'pig', 'hero:pig/jump'),
        { at: T_JUMP, actor: 'pig', do: 'moveTo', to: { x: BX, y: r2(PW.y - PR) }, arc: 9, dur: r2(T_ATT - T_JUMP), ease: 'out' },
        sw(T_ATT, 'pig', 'hero:pig/eat'),
        { at: T_ATT, actor: 'rb', do: 'squash', amount: 0.12, dur: 0.18 },
        // 被黏住了，一圈一圈轉
        sw(r2(T_ATT + 0.3), 'pig', 'hero:pig/surprised'),
        sw(r2(T_ATT + 0.62), 'pig', 'hero:pig/eat'),
        sw(r2(T_ATT + 0.92), 'pig', 'hero:pig/dizzy'),
        sw(r2(T_REL - 0.05), 'pig', 'hero:pig/eat'),
        // 最後一彈：飯粒全噴掉，小豬被甩到前面
        rs(T_REL, 'happy'),
        sw(r2(T_REL + 0.1), 'pig', 'hero:pig/surprised'),
        { at: r2(T_REL + 0.05), actor: 'pig', do: 'moveTo', to: { x: PIG_LAND, y: PIG_Y }, arc: 16, dur: 0.5, ease: 'out' },
        { at: r2(T_REL + 0.05), actor: 'pig', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
        sw(r2(T_REL + 0.55), 'pig', 'hero:pig/full'),
        ...driftMoves(w, 'pig', PIG_X1, PIG_Y, r2(T_REL + 0.55), dur),
        sw(r2(T_REL + 0.95), 'pig', 'hero:pig/laugh'),
        { at: r2(T_REL + 0.95), actor: 'pig', do: 'shake', amount: 0.6, dur: 0.4 },
        rs(r2(T_REL + 0.75), 'scared'),
      ],
      fx: [
        { at: r2(TC - 0.3), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: TC, kind: 'burst', x: r1(BX + 12), y: 54, emoji: '⚪', n: 8, scale: 0.9, dur: 0.6 },
        { at: TC, kind: 'burst', x: r1(BX + 14), y: 58, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: r2(TC + 0.25), kind: 'rain', x: r1(BX + 6), y: 24, emoji: '⚪', n: 8, dur: 0.5 },
        { at: 1.05, kind: 'burst', x: BX, y: 40, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: r2(T_SEE + 0.05), kind: 'burst', x: 118, y: 52, emoji: '😋', n: 1, scale: 0.6, dur: 0.6 },
        { at: T_ATT, kind: 'burst', x: BX, y: 36, emoji: '⚪', n: 5, scale: 0.6, dur: 0.45 },
        { at: r2(T_ATT + 0.62), kind: 'burst', x: BX, y: 36, emoji: '⚪', n: 5, scale: 0.6, dur: 0.45 },
        { at: r2(T_REL - 0.05), kind: 'burst', x: BX, y: 36, emoji: '⚪', n: 5, scale: 0.6, dur: 0.45 },
        { at: T_REL, kind: 'burst', x: BX, y: 52, emoji: '⚪', n: 12, scale: 1.1, dur: 0.7 },
        { at: r2(T_REL + 0.55), kind: 'puff', x: PIG_LAND, y: 77.5, dur: 0.4 },
        { at: r2(T_REL + 0.6), kind: 'dizzy', actor: 'pig', dur: 0.8 },
        ...rush(0, dur, BX),
      ],
      camera: [start(WF), frame(0.3, 0.4, { z: 1.55, c: { x: 80, y: 49 } }), frame(1.6, 0.5, WF), { at: TC, dur: 0.3, do: 'shake', amount: 0.9 }, { at: T_REL, dur: 0.3, do: 'shake', amount: 0.7 }],
      cues: [
        { at: TC, sfx: 'poof' },
        { at: 0.9, sfx: 'clink' },
        { at: 1.05, say: '是飯！他是大飯糰了！' },
        { at: 1.45, sfx: 'boing' },
        { at: T_ATT, sfx: 'gulp' },
        { at: r2(T_ATT + 0.62), sfx: 'gulp' },
        { at: r2(T_ATT + 0.3), sfx: 'boing' },
        { at: r2(T_ATT + 0.9), sfx: 'boing' },
        { at: T_REL, sfx: 'poof' },
        { at: r2(T_REL + 0.55), sfx: 'plop' },
        { at: r2(T_REL + 0.95), sfx: 'cheer' },
      ],
    })
  })(),
  // 是粉！他變粉紅了！——前面一大袋粉紅色的粉，兔子站在旁邊；他撞上去，噗！一大團粉紅色的煙，煙散開：他是一顆粉紅色的球，兔子也粉紅了；
  // 兔子轉身追著他跑，他一路掉粉紅色的粉；鼻子好癢，他彈開來（站著、粉紅色），哈——啾！粉全部噴到後面的兔子身上，他變回灰灰的，
  // 兔子被噴得轉圈圈，一邊跑一邊哈哈笑，掉到後面；他縮回球（回到 W）
  'front:粉': (() => {
    const w = new World([[0, 1]])
    const dur = w.fit(0, 4.5)
    const BAG_D = 30
    const BAG_Y = ground(0, BAG_D).y
    const BAG_X0 = 165
    const TC = driftWhen(w, BAG_X0, r1(BX + RR + 0.415 * BAG_D))
    const BUN_Y = ground(0, BUND).y
    const BUN_X0 = BAG_X0 + 21
    const RUN_X = 42
    const T_TURN = driftWhen(w, BUN_X0, RUN_X)
    const T_ITCH = 2.4
    const T_POP = 2.7
    const T_SNZ = 3.1
    const T_BALL = 3.75
    const path = (t: number): Vec => ({ x: BX, y: r2(PW.y - (t > T_POP - 0.05 && t < T_BALL + 0.05 ? 0 : jig(t))) })
    // T_POP 前 0.4 秒把角度補到整圈（臉是正的才換成站著）；站著的時候球藏起來、不轉
    const RA = new Roll()
    RA.go(0, T_POP - 0.4, path, w)
    const probe = new Roll(); probe.th = RA.th; probe.go(T_POP - 0.4, T_POP, path, w)
    const need = Math.round(probe.th / 360) * 360 - probe.th
    RA.go(T_POP - 0.4, T_POP, path, w, () => 1, () => need / 0.4)
    RA.settle(T_BALL, dur, path, w)
    // 掉粉：四團小煙輪流用
    const DUST = 4
    const puffs: Move[] = []
    for (let i = 0, at = r2(TC + 0.7); at < T_POP - 0.1; at = r2(at + 0.17), i++) {
      const id = `pd${i % DUST}`
      const y = r1(PW.y + 4 - (i % 3) * 4)
      puffs.push(
        { at, actor: id, do: 'moveTo', to: { x: BX - 13, y }, dur: 0 },
        { at, actor: id, do: 'enter', from: { x: BX - 13, y }, dur: 0 },
        { at, actor: id, do: 'moveTo', to: { x: BX - 40, y: r1(y - 4) }, dur: 0.5, ease: 'out' },
        { at: r2(at + 0.05), actor: id, do: 'vanish', dur: 0.45 },
      )
    }
    const CLOUD: Vec = { x: r1(BX + 13), y: 56 }
    const SNZ0: Vec = { x: r1(BX - 16), y: 46 }
    const BUN_HIT: Vec = ground(RUN_X, BUND)
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [
        { id: 'bag', emoji: 'prop:pink-bag', x: driftX(w, BAG_X0, 0.1), y: BAG_Y, size: BAG_D, float: true, pivot: 'center', hidden: true },
        bunA({ x: driftX(w, BUN_X0, 0.1), y: BUN_Y }, 'wave', { hidden: true }),
        ...Array.from({ length: DUST }, (_, i): Actor => ({ id: `pd${i}`, emoji: 'prop:smoke', x: BX - 13, y: PW.y, size: sizeFor(9), float: true, hidden: true, tint: PINK })),
      ], [
        { id: 'cl', emoji: 'prop:smoke', ...CLOUD, size: 62, float: true, hidden: true, tint: PINK },
        { id: 'cl2', emoji: 'prop:smoke', ...SNZ0, size: sizeFor(12), float: true, hidden: true, tint: PINK },
      ], rb(), gol('itch', { hidden: true, tint: PINK_GOL })),
      moves: [
        ...RA.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        // 一大袋粉紅色的粉，兔子站在旁邊揮手
        { at: 0.1, actor: 'bag', do: 'enter', from: { x: driftX(w, BAG_X0, 0.1), y: BAG_Y }, dur: 0 },
        ...driftMoves(w, 'bag', BAG_X0, BAG_Y, 0.1, Math.min(dur, 1.4)),
        { at: 0.1, actor: 'bun', do: 'enter', from: { x: driftX(w, BUN_X0, 0.1), y: BUN_Y }, dur: 0 },
        ...driftMoves(w, 'bun', BUN_X0, BUN_Y, 0.1, T_TURN),
        // 噗！
        { at: TC, actor: 'cl', do: 'pop', dur: 0.22 },
        { at: TC, actor: 'rb', do: 'squash', amount: 0.2, dur: 0.2 },
        { at: TC, actor: 'bag', do: 'rotateTo', amount: -80, dur: 0.2 },
        rs(r2(TC + 0.12), 'pink'),
        { at: r2(TC + 0.12), actor: 'bun', do: 'tint', filter: PINK },
        sw(r2(TC + 0.12), 'bun', 'hero:bunny/surprised'),
        { at: r2(TC + 0.3), actor: 'cl', do: 'shake', amount: 1, dur: 0.3 },
        { at: r2(TC + 0.55), actor: 'cl', do: 'scaleTo', amount: 1.35, dur: 0.45 },
        { at: r2(TC + 0.55), actor: 'cl', do: 'vanish', dur: 0.45 },
        // 兔子（粉紅色的）轉身追著他跑
        { at: T_TURN, actor: 'bun', do: 'flip' },
        sw(T_TURN, 'bun', 'hero:bunny/dash'),
        ...trot('bun', T_TURN, T_SNZ + 0.25, 1.8, 0.15),
        // 鼻子好癢……
        ...shiver('rb', T_ITCH, T_POP, 0.9, 0.1),
        // 彈開來（站著，粉紅色的）
        ...toHero(T_POP, 'itch'),
        { at: T_POP, actor: 'gol', do: 'hop', amount: 5, dur: 0.3 },
        ...shiver('gol', r2(T_POP + 0.3), T_SNZ, 0.6, 0.1),
        // 哈——啾！粉全部噴到後面
        gs(T_SNZ, 'sneeze'),
        { at: T_SNZ, actor: 'gol', do: 'tint', filter: '' },
        { at: T_SNZ, actor: 'gol', do: 'moveTo', to: { x: BX + 5, y: G }, dur: 0.12, ease: 'out' },
        { at: r2(T_SNZ + 0.2), actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.3 },
        { at: T_SNZ, actor: 'cl2', do: 'enter', from: SNZ0, dur: 0 },
        { at: T_SNZ, actor: 'cl2', do: 'moveTo', to: { x: RUN_X, y: r1(BUN_HIT.y - 2) }, dur: 0.28, ease: 'out' },
        { at: T_SNZ, actor: 'cl2', do: 'scaleTo', amount: 4.2, dur: 0.28, ease: 'out' },
        { at: r2(T_SNZ + 0.55), actor: 'cl2', do: 'scaleTo', amount: 1.3, dur: 0.4 },
        { at: r2(T_SNZ + 0.55), actor: 'cl2', do: 'vanish', dur: 0.4 },
        // 兔子被噴得轉圈圈，一邊跑一邊哈哈笑，掉到後面
        sw(r2(T_SNZ + 0.25), 'bun', 'hero:bunny/dizzy'),
        { at: r2(T_SNZ + 0.25), actor: 'bun', do: 'spin', times: 2, dur: 0.5, pivot: 'center' },
        sw(r2(T_SNZ + 0.8), 'bun', 'hero:bunny/laugh'),
        { at: r2(T_SNZ + 0.8), actor: 'bun', do: 'moveTo', to: ground(-22, BUND), dur: 0.45, ease: 'in' },
        { at: r2(T_SNZ + 0.8), actor: 'bun', do: 'shake', amount: 0.8, dur: 0.4 },
        // 縮回球
        gs(r2(T_SNZ + 0.35), 'surprised'),
        { at: r2(T_SNZ + 0.35), actor: 'gol', do: 'hop', amount: 3, dur: 0.2 },
        ...toBall(T_BALL, 'scared'),
        ...puffs,
      ],
      fx: [
        { at: r2(TC - 0.3), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: TC, kind: 'burst', x: r1(BX + 14), y: 58, emoji: '💥', n: 1, scale: 1, dur: 0.3 },
        { at: r2(TC + 0.6), kind: 'burst', x: BX, y: 50, emoji: '🌸', n: 6, scale: 0.6, dur: 0.6 },
        { at: T_ITCH, kind: 'sweat', x: r1(BX + 2), y: 46, scale: 0.8, dur: 0.6 },
        { at: r2(T_POP + 0.05), kind: 'pop', x: r1(BX + 4), y: 22, emoji: '❗', scale: 0.7, dur: 0.45 },
        { at: T_SNZ, kind: 'burst', x: r1(BX - 22), y: 48, emoji: '💨', n: 5, scale: 0.8, dur: 0.5 },
        { at: r2(T_SNZ + 0.3), kind: 'burst', x: RUN_X, y: 52, emoji: '🌸', n: 6, scale: 0.6, dur: 0.6 },
        { at: r2(T_SNZ + 0.8), kind: 'burst', x: r1(RUN_X - 2), y: 52, emoji: '😆', n: 1, scale: 0.6, dur: 0.6 },
        ...rush(0, T_POP, BX),
        ...rush(T_POP, T_BALL, BX, PW.y, 0.15),
        ...rush(T_BALL, dur, BX),
      ],
      camera: [start(WF), frame(T_POP - 0.3, 0.4, { z: 1.55, c: { x: 74, y: 52 } }), frame(T_BALL + 0.1, 0.5, WF),
        { at: TC, dur: 0.3, do: 'shake', amount: 1 }, { at: T_SNZ, dur: 0.35, do: 'shake', amount: 1.2 }],
      cues: [
        { at: TC, sfx: 'poof' },
        { at: 1.12, say: '是粉！他變粉紅了！' },
        { at: T_ITCH, sfx: 'hic' },
        { at: T_POP, sfx: 'boing' },
        { at: T_SNZ, sfx: 'achoo' },
        { at: r2(T_SNZ + 0.25), sfx: 'poof' },
        { at: r2(T_SNZ + 0.8), sfx: 'cheer' },
        { at: T_BALL, sfx: 'boing' },
      ],
    })
  })(),
  // 是豆！豆子飛來飛去！——前面倒著一大袋紅豆，小老鼠忍者站在袋子上；他輾過去，小老鼠被彈到後面，紅豆黏滿全身，像一顆芝麻球；
  // 他越轉越快，豆子像子彈一樣一顆一顆射出去——追在後面的小老鼠跳起來、蹲下去，最後張嘴接住一顆，嚼一嚼，好吃！掉到後面（回到 W）
  'front:豆': (() => {
    const w = new World([[0, 1]])
    const dur = w.fit(0, 4.5)
    const SACK_D = 36
    const SACK_Y = ground(0, SACK_D).y
    const SACK_X0 = 172
    const TC = driftWhen(w, SACK_X0, r1(BX + RR + 0.44 * SACK_D))
    const MOU_FEET = (x: number): Vec => ({ x: r1(x + 0.2 * SACK_D), y: r1(SACK_Y - 0.15 * SACK_D) })
    const mouOnSack = (t: number) => seat(MOU_FEET(driftX(w, SACK_X0, t)), MOUD)
    const RUN_X = 37
    const MY = ground(0, MOUD).y
    const T_SPIN = r2(TC + 0.45)
    const T_FIRE = 2.15
    const T_CLEAN = r2(T_FIRE + 0.55)
    const over = (t: number) => (t > TC && t < TC + 0.45 ? 7 * Math.sin((Math.PI * (t - TC)) / 0.45) : 0)
    const path = (t: number): Vec => ({ x: BX, y: r2(PW.y - jig(t) - over(t)) })
    const extra = (t: number) => (t > T_SPIN && t < T_CLEAN + 0.3 ? 520 * smooth((t - T_SPIN) / 0.4) : 0)
    const R = new Roll()
    R.go(0, T_CLEAN + 0.3, path, w, () => 1, extra)
    R.settle(r2(T_CLEAN + 0.3), dur, path, w)
    // 豆子子彈：[什麼時候、往哪個方向（0 是正上方、順時針）、飛多遠]
    const SHOTS: [number, number, number][] = [
      [T_FIRE, 272, 60], [r2(T_FIRE + 0.08), 40, 70], [r2(T_FIRE + 0.16), 330, 70], [r2(T_FIRE + 0.26), 95, 80],
      [r2(T_FIRE + 0.42), 288, 60], [r2(T_FIRE + 0.5), 10, 70], [r2(T_FIRE + 0.6), 60, 80], [r2(T_FIRE + 0.85), 268, 14],
    ]
    const shotFrom = (a: number, d = RR + 1): Vec => ({ x: r1(BX + d * Math.sin(a * RAD)), y: r1(PW.y - d * Math.cos(a * RAD)) })
    const BEAN = sizeFor(8)
    const T_CATCH = r2(SHOTS[7][0] + 0.16)
    const shotMoves: Move[] = SHOTS.flatMap(([at, a, d], i): Move[] => {
      const id = `bn${i}`
      const p0 = shotFrom(a), p1 = shotFrom(a, RR + d)
      return [
        { at, actor: id, do: 'moveTo', to: p0, dur: 0 },
        { at, actor: id, do: 'enter', from: p0, dur: 0 },
        { at, actor: id, do: 'moveTo', to: p1, dur: i === 7 ? 0.16 : r2(d / 150), ease: 'linear' },
        { at, actor: id, do: 'rotateTo', amount: 540, dur: 0.4 },
        { at: i === 7 ? T_CATCH : r2(at + d / 150), actor: id, do: 'vanish', dur: 0.05 },
      ]
    })
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [
        { id: 'sack', emoji: 'prop:bean-sack', x: driftX(w, SACK_X0, 0.1), y: SACK_Y, size: SACK_D, float: true, hidden: true },
        mouA(mouOnSack(0.1), 'stance', { hidden: true, pivot: 'center' }),
      ], SHOTS.map((_, i): Actor => ({ id: `bn${i}`, emoji: '🫘', x: BX, y: PW.y, size: BEAN, float: true, hidden: true, pivot: 'center' })), rb()),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        // 一大袋紅豆，小老鼠忍者站在上面
        { at: 0.1, actor: 'sack', do: 'enter', from: { x: driftX(w, SACK_X0, 0.1), y: SACK_Y }, dur: 0 },
        ...driftMoves(w, 'sack', SACK_X0, SACK_Y, 0.1, Math.min(dur, 1.6)),
        { at: 0.1, actor: 'mou', do: 'enter', from: mouOnSack(0.1), dur: 0 },
        ...driftMoves(w, 'mou', mouOnSack(0).x, mouOnSack(0).y, 0.1, TC),
        // 輾過去：小老鼠被彈到後面，紅豆黏滿全身
        { at: TC, actor: 'rb', do: 'squash', amount: 0.15, dur: 0.2 },
        rs(r2(TC + 0.15), 'beans'),
        sw(TC, 'mou', 'hero:mouse/surprised'),
        { at: TC, actor: 'mou', do: 'moveTo', to: { x: RUN_X, y: MY }, arc: 22, dur: 0.55, ease: 'out' },
        { at: TC, actor: 'mou', do: 'spin', times: -1, dur: 0.55, pivot: 'center' },
        { at: r2(TC + 0.55), actor: 'mou', do: 'flip' },
        sw(r2(TC + 0.55), 'mou', 'hero:mouse/dash'),
        ...trot('mou', r2(TC + 0.6), T_FIRE, 1.6, 0.14),
        // 越轉越快
        ...shiver('rb', T_SPIN, T_FIRE, 0.7, 0.12),
        // 豆子射出去！小老鼠跳、蹲、接
        ...shotMoves,
        rs(T_CLEAN, 'happy'),
        sw(r2(T_FIRE - 0.05), 'mou', 'hero:mouse/jump'),
        { at: r2(T_FIRE - 0.05), actor: 'mou', do: 'hop', amount: 13, dur: 0.38 },
        sw(r2(T_FIRE + 0.33), 'mou', 'hero:mouse/duck'),
        sw(r2(T_FIRE + 0.62), 'mou', 'hero:mouse/stance'),
        { at: r2(T_FIRE + 0.62), actor: 'mou', do: 'hop', amount: 2, dur: 0.15 },
        sw(r2(T_CATCH - 0.06), 'mou', 'hero:mouse/eat'),
        { at: T_CATCH, actor: 'mou', do: 'squash', amount: 0.15, dur: 0.18 },
        { at: r2(T_CATCH + 0.2), actor: 'mou', do: 'squash', amount: 0.12, dur: 0.16 },
        sw(r2(T_CATCH + 0.45), 'mou', 'hero:mouse/happy'),
        { at: r2(T_CATCH + 0.45), actor: 'mou', do: 'hop', amount: 4, dur: 0.3 },
        { at: r2(T_CATCH + 0.7), actor: 'mou', do: 'moveTo', to: { x: -20, y: MY }, dur: 0.4, ease: 'in' },
        rs(r2(T_CATCH + 0.55), 'scared'),
      ],
      fx: [
        { at: r2(TC - 0.3), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: TC, kind: 'burst', x: r1(BX + 12), y: 64, emoji: '🫘', n: 8, scale: 0.9, dur: 0.6 },
        { at: r2(TC + 0.6), kind: 'sweat', x: r1(BX + 2), y: 46, scale: 0.8, dur: 0.6 },
        { at: r2(TC + 0.6), kind: 'dizzy', x: RUN_X, y: 54, dur: 0.6 },
        { at: T_CLEAN, kind: 'burst', x: BX, y: 60, emoji: '🫘', n: 10, scale: 1, dur: 0.6 },
        { at: T_CATCH, kind: 'burst', x: r1(RUN_X + 5), y: 58, emoji: '✨', n: 4, scale: 0.5, dur: 0.45 },
        { at: r2(T_CATCH + 0.45), kind: 'burst', x: RUN_X, y: 50, emoji: '😋', n: 1, scale: 0.6, dur: 0.6 },
        ...rush(0, dur, BX),
      ],
      camera: [start(WF), frame(r2(TC + 0.2), 0.45, { z: 1.55, c: { x: 74, y: 54 } }), frame(T_CATCH + 0.6, 0.5, WF), { at: TC, dur: 0.3, do: 'shake', amount: 0.7 }],
      cues: [
        { at: TC, sfx: 'crack' },
        { at: 1.05, say: '是豆！豆子飛來飛去！' },
        { at: T_SPIN, sfx: 'whoosh' },
        ...SHOTS.map(([at], i): Cue => ({ at, sfx: i % 2 ? 'blip' : 'tap' })),
        { at: T_CATCH, sfx: 'gulp' },
        { at: r2(T_CATCH + 0.45), sfx: 'cheer' },
      ],
    })
  })(),
  // 太快了！他慢不下來！——他彈開來，用腳煞車：腳底一直冒煙、身體往後仰、伸手喊停、哭出來，還是停不下來；
  // 一顆石頭衝過來絆到他的腳，往前一翻，又變回球，滾得更快（回到 W）
  fast: (() => {
    const T_POP = 0.45
    const T_TRIP = 2.75
    const T_BALL = 3.15
    // 腳煞車有一點用（路邊的東西慢下來），絆倒以後又衝得更快
    const { knots, dur } = tailFit([[0, 1], [0.6, 1], [1.0, 0.4], [2.55, 0.4], [2.8, 1], [T_BALL, 1]], T_BALL)
    const w = new World(knots, 0, dur)
    const path = (t: number): Vec => ({ x: BX, y: r2(PW.y - jig(t)) })
    const R = new Roll()
    settleTo(R, 0, T_POP, path, w)
    R.settle(T_BALL, dur, path, w)
    const FEET_X = BX + 8
    const ROCK_D = 13
    const ROCK_Y = ground(0, ROCK_D).y
    const ROCK_X0 = r2(FEET_X + 4 + V * w.phi(T_TRIP))
    const T_ROCK = driftWhen(w, ROCK_X0, 172)
    const skid: Fx[] = []
    for (let at = r2(T_POP + 0.15); at < T_TRIP; at = r2(at + 0.12)) skid.push({ at, kind: 'puff', x: r1(BX + 2), y: 77.5, dur: 0.35 })
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [{ id: 'rock', emoji: 'prop:rock', x: 172, y: ROCK_Y, size: ROCK_D, float: true, pivot: 'center', hidden: true }], [], rb(), gol('scared', { hidden: true, flip: true })),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        // 彈開來，用腳煞車
        ...shiver('rb', 0.1, T_POP, 0.8, 0.1),
        ...toHero(T_POP, 'scared'),
        { at: T_POP, actor: 'gol', do: 'hop', amount: 4, dur: 0.25 },
        { at: r2(T_POP + 0.25), actor: 'gol', do: 'rotateTo', amount: -12, dur: 0.25 },
        ...shiver('gol', r2(T_POP + 0.3), 1.2, 0.7, 0.12),
        // 伸手喊停
        gs(1.2, 'wait'),
        { at: 1.2, actor: 'gol', do: 'rotateTo', amount: -4, dur: 0.2 },
        ...shiver('gol', 1.25, 1.9, 0.8, 0.1),
        // 哭出來
        gs(1.9, 'cry'),
        { at: 1.9, actor: 'gol', do: 'hop', amount: 2, dur: 0.2 },
        ...shiver('gol', 2.1, T_TRIP, 0.9, 0.1),
        // 石頭衝過來，絆到腳
        { at: T_ROCK, actor: 'rock', do: 'enter', from: { x: 172, y: ROCK_Y }, dur: 0 },
        ...driftMoves(w, 'rock', ROCK_X0, ROCK_Y, T_ROCK, dur),
        { at: T_TRIP, actor: 'rock', do: 'hop', amount: 4, dur: 0.25 },
        gs(T_TRIP, 'surprised'),
        { at: T_TRIP, actor: 'gol', do: 'rotateTo', amount: 16, dur: 0 },
        { at: T_TRIP, actor: 'gol', do: 'moveTo', to: { x: BX, y: r1(G - 9) }, dur: 0.2, ease: 'out' },
        { at: T_TRIP, actor: 'gol', do: 'spin', times: 1, dur: 0.38, pivot: 'center' },
        { at: r2(T_TRIP + 0.2), actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.2, ease: 'in' },
        // 又變回球，滾得更快
        ...toBall(T_BALL, 'scared'),
      ],
      fx: [
        ...rush(0, T_POP, BX),
        ...skid,
        { at: 0.7, kind: 'sweat', x: r1(BX + 4), y: 30, scale: 0.8, dur: 0.6 },
        { at: 1.25, kind: 'burst', x: r1(BX + 22), y: 40, emoji: '✋', n: 1, scale: 0.6, dur: 0.5 },
        { at: 1.6, kind: 'burst', x: r1(BX - 10), y: 76, emoji: '💨', n: 4, scale: 0.6, dur: 0.4 },
        { at: 2.2, kind: 'burst', x: r1(BX - 10), y: 76, emoji: '💨', n: 4, scale: 0.6, dur: 0.4 },
        { at: T_TRIP, kind: 'burst', x: r1(FEET_X + 2), y: 72, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: r2(T_TRIP + 0.05), kind: 'pop', x: r1(BX + 4), y: 26, emoji: '❗', scale: 0.7, dur: 0.5 },
        ...rush(T_BALL, dur, BX, PW.y, 0.22),
        { at: r2(T_BALL + 0.15), kind: 'burst', x: r1(BX + 14), y: 44, emoji: '😱', n: 1, scale: 0.6, dur: 0.4 },
      ],
      camera: [start(WF), frame(0.3, 0.4, { z: 1.45, c: { x: 78, y: 50 } }), frame(T_BALL, 0.5, WF), { at: T_TRIP, dur: 0.3, do: 'shake', amount: 0.8 }],
      cues: [
        { at: T_POP, sfx: 'boing' },
        { at: 0.6, sfx: 'slide' },
        { at: 0.65, say: '太快了！他慢不下來！' },
        { at: 1.6, sfx: 'slide' },
        { at: 2.2, sfx: 'slide' },
        { at: T_TRIP, sfx: 'bonk' },
        { at: T_BALL, sfx: 'boing' },
        { at: r2(T_BALL + 0.3), sfx: 'whoosh' },
      ],
    })
  })(),

  // 是沙！他慢下來了！——前面一大堆沙，他一頭衝進去，沙噴得到處都是；越滾越慢、越滾越慢（路邊的樹也慢下來），噗一聲半顆埋在沙堆裡——停了！
  // 他眨眨眼（停了？），開心地大笑，在沙裡左右扭、沙粒一直噴、沙堆跟著晃（S）
  'slow:沙': (() => {
    const { w, TC, T_STOP, X_END, P_END, dur } = SAND
    const XC = driftX(w, SAND_X0, TC)
    const T_IN = r2(TC + 0.5)
    const path = (t: number): Vec => {
      if (t <= TC) return { x: BX, y: r2(PW.y - jig(t)) }
      const u = smooth((t - TC) / (T_STOP - TC))
      const v = smooth((t - TC) / 0.5)
      return { x: r2(lerp(BX, P_END.x, u)), y: r2(lerp(PW.y, P_END.y, v)) }
    }
    const R = new Roll()
    R.go(0, TC, path, w)
    settleTo(R, TC, T_STOP, path, w)
    const grains = (at: number, x: number, y: number, n = 6, scale = 0.6): Fx => ({ at, kind: 'burst', x, y, emoji: '🟡', n, scale, dur: 0.55 })
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [], [sandA(driftX(w, SAND_X0, 0.1), { hidden: true })], rb()),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        { at: 0.1, actor: 'sand', do: 'enter', from: { x: driftX(w, SAND_X0, 0.1), y: SAND_Y }, dur: 0 },
        ...driftMoves(w, 'sand', SAND_X0, SAND_Y, 0.1, TC),
        // 衝進沙堆：沙堆被推著慢慢停下來
        { at: TC, actor: 'sand', do: 'moveTo', to: { x: X_END, y: SAND_Y }, dur: r2(T_STOP - TC), ease: 'out' },
        { at: TC, actor: 'sand', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: r2(TC + 0.6), actor: 'sand', do: 'shake', amount: 0.6, dur: 0.3 },
        // 噗！停了
        { at: T_STOP, actor: 'rb', do: 'squash', amount: 0.18, dur: 0.25 },
        { at: T_STOP, actor: 'sand', do: 'squash', amount: 0.1, dur: 0.25 },
        rs(r2(T_STOP + 0.35), ''),
        { at: r2(T_STOP + 0.4), actor: 'rb', do: 'hop', amount: 1.5, dur: 0.18 },
        { at: r2(T_STOP + 0.75), actor: 'rb', do: 'hop', amount: 1.5, dur: 0.18 },
        // 開心地笑，在沙裡扭來扭去
        rs(r2(T_STOP + 0.95), 'happy'),
        { at: r2(T_STOP + 0.95), actor: 'rb', do: 'hop', amount: 3, dur: 0.22 },
        ...[1.0, 1.2, 1.4].map((d, i): Move => ({ at: r2(T_STOP + d), actor: 'rb', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.2 })),
        ...[1.0, 1.3].map((d): Move => ({ at: r2(T_STOP + d), actor: 'sand', do: 'shake', amount: 1.3, dur: 0.25 })),
      ],
      fx: [
        ...rush(0, r2(TC + 0.6), BX),
        { at: r2(TC - 0.3), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        grains(TC, r1(BX + 14), 56, 10, 0.9),
        { at: TC, kind: 'burst', x: r1(BX + 14), y: 60, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
        grains(r2(TC + 0.35), r1(BX + 8), 50, 7, 0.7),
        grains(r2(TC + 0.8), r1(BX + 6), 46, 5, 0.6),
        grains(r2(TC + 1.3), r1(BX + 4), 44, 3, 0.5),
        { at: T_STOP, kind: 'burst', x: P_END.x, y: 40, emoji: '💨', n: 5, scale: 0.7, dur: 0.45 },
        { at: r2(T_STOP + 0.4), kind: 'pop', x: P_END.x, y: 30, emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: r2(T_STOP + 0.95), kind: 'burst', x: P_END.x, y: 34, emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        grains(r2(T_STOP + 1.0), r1(P_END.x - 12), 50, 5, 0.6),
        grains(r2(T_STOP + 1.2), r1(P_END.x + 12), 50, 5, 0.6),
        grains(r2(T_STOP + 1.4), r1(P_END.x - 10), 50, 5, 0.6),
      ],
      camera: [start(WF), frame(TC, 1.2, { z: 1.6, c: { x: 80, y: 52 } })],
      cues: [
        { at: TC, sfx: 'plop' },
        { at: r2(TC + 0.35), sfx: 'slide' },
        { at: 1.1, say: '是沙！他慢下來了！' },
        { at: T_STOP, sfx: 'plop' },
        { at: r2(T_STOP + 0.4), sfx: 'blip' },
        { at: r2(T_STOP + 0.95), sfx: 'cheer' },
      ],
    })
  })(),

  // 是冰！他快到飛起來了！——前面一大塊冰，他跳上去，冰塊當雪橇載著他咻咻滑（路邊的樹飛得更快），他在冰上轉得好開心；
  // 冰塊撞到石頭停住，他飛上天，倒栽蔥插在地上，腳亂踢；坐起來頭暈暈，一看又是斜坡，縮回球（回到 W）
  'slow:冰': (() => {
    const ICE_D = 25
    const ICE_Y = ground(0, ICE_D).y
    const ICE_X0 = 166
    const w0 = new World([[0, 1]])
    const TC = driftWhen(w0, ICE_X0, r1(BX + RR + 0.46 * ICE_D))
    const T_ON = r2(TC + 0.3)
    const T_HIT = 2.35
    const T_LAND = r2(T_HIT + 0.85)
    const T_BALL = r2(T_LAND + 1.45)
    const { knots, dur } = tailFit([[0, 1], [T_ON, 1], [r2(T_ON + 0.4), 1.9], [T_LAND, 1.9], [r2(T_LAND + 0.05), 0], [T_BALL, 0]], T_BALL)
    const w = new World(knots, 0, dur)
    const TOP_Y = r1(FY - 0.912 * ICE_D + 3)
    const ON: Vec = { x: BX, y: r1(TOP_Y - RR) }
    const APEX = 18
    const path = (t: number): Vec => {
      if (t <= TC) return { x: BX, y: r2(PW.y - jig(t)) }
      if (t <= T_ON) { const u = (t - TC) / (T_ON - TC); return { x: BX, y: r2(lerp(PW.y, ON.y, u) - 6 * Math.sin(Math.PI * u)) } }
      if (t <= T_HIT) return { x: BX, y: r2(ON.y - jig(t, 0.8, 0.3)) }
      const u = clamp((t - T_HIT) / (T_LAND - T_HIT))
      return { x: BX, y: r2(lerp(ON.y, PW.y, u * u) - APEX * Math.sin(Math.PI * u)) }
    }
    const spin = (t: number) => (t > T_ON && t < T_HIT ? 700 : t >= T_HIT ? 500 : 0)
    const R = new Roll()
    R.go(0, T_HIT, path, w, () => 1, spin)
    settleTo(R, T_HIT, T_LAND, path, w, spin)
    R.settle(T_BALL, dur, path, w)
    const ROCK_D = 12
    const ROCK_Y = ground(0, ROCK_D).y
    const ROCK_X0 = r2(BX + 0.46 * ICE_D + 5 + V * w.phi(T_HIT))
    const T_ROCK = driftWhen(w, ROCK_X0, 172)
    const ICE_OFF = r2(BX + V * w.phi(T_HIT + 0.05))
    const ice: Fx[] = []
    for (let at = r2(T_ON + 0.2); at < T_HIT; at = r2(at + 0.3)) ice.push({ at, kind: 'burst', x: r1(BX - 14), y: 70, emoji: '❄️', n: 3, scale: 0.5, dur: 0.4 })
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [
        { id: 'ice', emoji: 'prop:ice', x: driftX(w, ICE_X0, 0.1), y: ICE_Y, size: ICE_D, float: true, hidden: true },
        { id: 'rock', emoji: 'prop:rock', x: 172, y: ROCK_Y, size: ROCK_D, float: true, hidden: true },
      ], [], rb(), gol('upside', { hidden: true })),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        // 一大塊冰衝過來
        { at: 0.1, actor: 'ice', do: 'enter', from: { x: driftX(w, ICE_X0, 0.1), y: ICE_Y }, dur: 0 },
        ...driftMoves(w, 'ice', ICE_X0, ICE_Y, 0.1, TC),
        // 他跳上去，冰塊滑到他下面，載著他咻咻滑
        { at: TC, actor: 'ice', do: 'moveTo', to: { x: BX, y: ICE_Y }, dur: r2(T_ON - TC), ease: 'out' },
        { at: T_ON, actor: 'ice', do: 'squash', amount: 0.15, dur: 0.2 },
        ...shiver('ice', r2(T_ON + 0.2), T_HIT, 0.4, 0.15),
        rs(r2(T_ON + 0.35), 'happy'),
        // 撞到石頭：冰塊停住（往後跑掉），他飛上天
        { at: T_ROCK, actor: 'rock', do: 'enter', from: { x: 172, y: ROCK_Y }, dur: 0 },
        ...driftMoves(w, 'rock', ROCK_X0, ROCK_Y, T_ROCK, dur),
        ...driftMoves(w, 'ice', ICE_OFF, ICE_Y, T_HIT, Math.min(dur, r2(T_HIT + 0.8))),
        { at: T_HIT, actor: 'ice', do: 'squash', amount: 0.2, dur: 0.2 },
        rs(r2(T_HIT + 0.3), 'scared'),
        // 倒栽蔥插在地上，腳亂踢
        ...toHero(T_LAND, 'upside'),
        { at: T_LAND, actor: 'gol', do: 'squash', amount: 0.25, dur: 0.25 },
        ...[0.3, 0.5, 0.7, 0.9].flatMap((d, i): Move[] => [{ at: r2(T_LAND + d), actor: 'gol', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.19 }, { at: r2(T_LAND + d), actor: 'gol', do: 'squash', amount: i % 2 ? 0.1 : -0.1, dur: 0.19 }]),
        // 坐起來，頭暈暈
        gs(r2(T_LAND + 1.0), 'dizzy'),
        { at: r2(T_LAND + 1.0), actor: 'gol', do: 'hop', amount: 4, dur: 0.25 },
        { at: r2(T_LAND + 1.25), actor: 'gol', do: 'tilt', amount: 6, dur: 0.25 },
        // 一看又是斜坡……縮回球
        gs(r2(T_BALL - 0.2), 'scared'),
        ...toBall(T_BALL, 'scared'),
      ],
      fx: [
        ...rush(0, T_HIT, BX),
        { at: r2(TC - 0.3), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: T_ON, kind: 'burst', x: BX, y: 58, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        ...ice,
        { at: T_HIT, kind: 'burst', x: r1(BX + 12), y: 70, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 },
        { at: r2(T_HIT + 0.1), kind: 'burst', x: BX, y: 50, emoji: '❄️', n: 6, scale: 0.6, dur: 0.5 },
        { at: T_LAND, kind: 'burst', x: r1(BX + 18), y: 72, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: T_LAND, kind: 'burst', x: BX, y: 74, emoji: '💨', n: 5, scale: 0.7, dur: 0.45 },
        { at: r2(T_LAND + 1.05), kind: 'dizzy', x: BX, y: 36, dur: 0.9 },
        { at: r2(T_BALL - 0.15), kind: 'pop', x: r1(BX + 6), y: 22, emoji: '❗', scale: 0.7, dur: 0.4 },
        ...rush(r2(T_BALL + 0.3), dur, BX),
      ],
      camera: [start(WF), frame(r2(T_HIT - 0.5), 0.5, { z: 1.3, c: { x: 78, y: 42 } }), frame(r2(T_LAND - 0.2), 0.4, { z: 1.62, c: { x: 78, y: 52 } }), frame(T_BALL, 0.5, WF),
        { at: T_HIT, dur: 0.3, do: 'shake', amount: 0.8 }, { at: T_LAND, dur: 0.35, do: 'shake', amount: 1.2 }],
      cues: [
        { at: TC, sfx: 'clink' },
        { at: r2(T_ON + 0.2), sfx: 'whoosh' },
        { at: 1.0, say: '是冰！他快到飛起來了！' },
        { at: r2(T_ON + 1.2), sfx: 'whoosh' },
        { at: T_HIT, sfx: 'bonk' },
        { at: r2(T_HIT + 0.1), sfx: 'whoosh' },
        { at: T_LAND, sfx: 'crack' },
        { at: r2(T_LAND + 1.0), sfx: 'boing' },
        { at: T_BALL, sfx: 'boing' },
      ],
    })
  })(),

  // 是山！上山，下山，上山！——前面一座山接一座山：上山（慢下來、快停了）、下山（咻——好快）、上山，像坐雲霄飛車；
  // 從第二座山頂飛出去，咚！摔成一堆石頭；組回來組錯了——手長在頭頂上，甩一甩組好，一看又是斜坡，縮回球（回到 W）
  'slow:山': (() => {
    const M1 = { d: 48, x0: 196 }
    const M2 = { d: 54, x0: 196 + 48 }
    const w0 = new World([[0, 1]])
    const T_UP = r2(driftWhen(w0, M1.x0, r1(BX + RR + 0.42 * M1.d)) - 0.05)
    // 上山慢、下山快、再上山慢：k 照這一段一段走
    const knots0: Knot[] = [[0, 1], [T_UP, 1], [r2(T_UP + 0.2), 0.3]]
    const peakAt = (w: World, x0: number) => driftWhen(w, x0, BX)
    const wA = new World([...knots0, [8, 0.3]])
    const T_P1 = peakAt(wA, M1.x0)
    const knots1: Knot[] = [...knots0, [T_P1, 0.3], [r2(T_P1 + 0.15), 0.75]]
    const wB = new World([...knots1, [8, 0.75]])
    const T_V = driftWhen(wB, r2((M1.x0 + M2.x0) / 2), BX)
    const knots2: Knot[] = [...knots1, [T_V, 0.75], [r2(T_V + 0.2), 0.28]]
    const wC = new World([...knots2, [8, 0.28]])
    const T_L = peakAt(wC, M2.x0)
    const T_CRASH = r2(T_L + 0.8)
    const T_EARS = r2(T_CRASH + 0.75)
    const T_FIX = r2(T_EARS + 0.8)
    const T_BALL = r2(T_FIX + 0.6)
    const { knots, dur } = tailFit([...knots2, [T_L, 0.28], [r2(T_L + 0.15), 1], [T_CRASH, 1], [r2(T_CRASH + 0.05), 0], [T_BALL, 0]], T_BALL)
    const w = new World(knots, 0, dur)
    const groundAt = (t: number) => (x: number) => Math.min(mountY(x, driftX(w, M1.x0, t), M1.d), mountY(x, driftX(w, M2.x0, t), M2.d))
    const peak = ballOn(BX, groundAt(T_L))
    const path = (t: number): Vec => {
      if (t <= T_L) { const on = ballOn(BX, groundAt(t)); return { x: BX, y: r2(on.y - (on.y > PW.y - 0.5 ? jig(t) : 0)) } }
      const u = clamp((t - T_L) / (T_CRASH - T_L))
      return { x: BX, y: r2(lerp(peak.y, PW.y, u * u) - 5 * Math.sin(Math.PI * u)) }
    }
    const R = new Roll()
    R.go(0, T_L, path, w)
    settleTo(R, T_L, T_CRASH, path, w, () => 400)
    R.settle(T_BALL, dur, path, w)
    const mA = (id: string, m: { d: number; x0: number }): Actor => ({ id, emoji: 'prop:mountain', x: driftX(w, m.x0, 0.1), y: ground(0, m.d).y, size: m.d, float: true, hidden: true })
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(0, [mA('m2', M2), mA('m1', M1)], [], rb(), gol('pile', { hidden: true })),
      moves: [
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        ...(['m1', 'm2'] as const).flatMap((id): Move[] => {
          const m = id === 'm1' ? M1 : M2
          const y = ground(0, m.d).y
          return [{ at: 0.1, actor: id, do: 'enter', from: { x: driftX(w, m.x0, 0.1), y }, dur: 0 }, ...driftMoves(w, id, m.x0, y, 0.1, dur)]
        }),
        // 上山慢慢爬、快停了；下山好快；再上山
        rs(r2(T_P1 - 0.3), ''),
        rs(r2(T_P1 + 0.1), 'scared'),
        rs(r2(T_V + 0.3), ''),
        rs(r2(T_L - 0.05), 'scared'),
        // 摔成一堆石頭
        ...toHero(T_CRASH, 'pile'),
        { at: T_CRASH, actor: 'gol', do: 'squash', amount: 0.3, dur: 0.3 },
        ...shiver('gol', r2(T_CRASH + 0.3), T_EARS, 0.6, 0.15),
        // 組回來……組錯了，手長在頭頂上
        gs(T_EARS, 'ears'),
        { at: T_EARS, actor: 'gol', do: 'hop', amount: 6, dur: 0.3 },
        { at: r2(T_EARS + 0.35), actor: 'gol', do: 'tilt', amount: 8, dur: 0.22 },
        { at: r2(T_EARS + 0.58), actor: 'gol', do: 'tilt', amount: -8, dur: 0.22 },
        // 甩一甩，組好了
        gs(T_FIX, 'surprised'),
        { at: T_FIX, actor: 'gol', do: 'spin', times: 1, dur: 0.3, pivot: 'center' },
        { at: T_FIX, actor: 'gol', do: 'hop', amount: 5, dur: 0.3 },
        gs(r2(T_FIX + 0.32), 'scared'),
        ...shiver('gol', r2(T_FIX + 0.35), T_BALL, 0.6, 0.1),
        ...toBall(T_BALL, 'scared'),
      ],
      fx: [
        ...rush(0, T_UP, BX),
        { at: r2(T_UP - 0.35), kind: 'pop', x: 74, y: 42, emoji: '❗', scale: 0.7, dur: 0.5 },
        { at: r2(T_P1 - 0.3), kind: 'sweat', x: r1(BX + 4), y: 14, scale: 0.7, dur: 0.6 },
        ...rush(r2(T_P1 + 0.15), T_V, BX, PW.y, 0.25).filter((f) => f.kind === 'line'),
        { at: T_L, kind: 'pop', x: r1(BX + 8), y: 8, emoji: '❗', scale: 0.7, dur: 0.45 },
        { at: T_CRASH, kind: 'burst', x: r1(BX + 20), y: 70, emoji: '💥', n: 1, scale: 1, dur: 0.3 },
        { at: T_CRASH, kind: 'burst', x: BX, y: 72, emoji: '🪨', n: 6, scale: 0.6, dur: 0.5 },
        { at: r2(T_CRASH + 0.3), kind: 'dizzy', x: BX, y: 52, dur: 0.5 },
        { at: r2(T_EARS + 0.1), kind: 'pop', x: r1(BX + 10), y: 18, emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: T_FIX, kind: 'burst', x: BX, y: 40, emoji: '✨', n: 5, scale: 0.6, dur: 0.45 },
        { at: r2(T_FIX + 0.35), kind: 'pop', x: r1(BX + 8), y: 22, emoji: '❗', scale: 0.7, dur: 0.4 },
        ...rush(r2(T_BALL + 0.3), dur, BX),
      ],
      camera: [start(WF), frame(0.15, 0.5, { z: 1.25, c: { x: 90, y: 44 } }), frame(r2(T_UP + 0.2), 0.6, { z: 1.2, c: { x: 80, y: 42 } }),
        frame(r2(T_L + 0.4), 0.4, { z: 1.6, c: { x: 78, y: 52 } }), frame(T_BALL, 0.5, WF), { at: T_CRASH, dur: 0.35, do: 'shake', amount: 1.3 }],
      cues: [
        { at: r2(T_UP - 0.35), sfx: 'blip' },
        { at: 0.75, say: '是山！上山，下山，上山！' },
        { at: r2(T_P1 + 0.15), sfx: 'whoosh' },
        { at: r2(T_V + 0.1), sfx: 'slide' },
        { at: T_L, sfx: 'whoosh' },
        { at: T_CRASH, sfx: 'crack' },
        { at: T_EARS, sfx: 'blip' },
        { at: T_FIX, sfx: 'boing' },
        { at: T_BALL, sfx: 'boing' },
      ],
    })
  })(),
  // 他起來了，好好玩！——他在沙堆裡扭一扭，跳出來落在沙堆右邊，頭暈暈地坐在地上抖掉沙子；然後哈哈大笑、秀一下肌肉——好好玩！
  // 小豬、兔子、小老鼠從山上跑下來，爬到沙堆上歡呼（E）
  up: (() => {
    const { P_END, X_END } = SAND
    const dur = 4.5
    const OUT = 0.4
    const LAND = 0.95
    const run = (id: string, to: Vec, t0: number, arc: number): Move[] => [
      { at: t0, actor: id, do: 'enter', from: { x: -16, y: ground(0, id === 'pig' ? PIGD : id === 'bun' ? BUND : MOUD).y }, dur: 0 },
      { at: r2(t0 + 0.02), actor: id, do: 'moveTo', to, arc, dur: 0.75, ease: 'out' },
      ...trot(id, r2(t0 + 0.02), r2(t0 + 0.5), 1.4, 0.13),
    ]
    return scene({
      duration: dur,
      bg: BG,
      actors: stage(SAND.phi, [], [
        sandA(X_END),
        pigA(E_PIG, 'dash', { flip: true, hidden: true }), bunA(E_BUN, 'dash', { flip: true, hidden: true }), mouA(E_MOU, 'dash', { flip: true, hidden: true }),
      ], rb('happy', { ...img(P_END, 0) }), gol('surprised', { hidden: true })),
      moves: [
        // 在沙裡扭一扭
        { at: 0.05, actor: 'rb', do: 'tilt', amount: 10, dur: 0.18 },
        { at: 0.23, actor: 'rb', do: 'tilt', amount: -10, dur: 0.17 },
        // 跳出來
        ...toHero(OUT, 'surprised', P_END.x, r2(P_END.y - 0.128 * S)),
        { at: OUT, actor: 'gol', do: 'moveTo', to: { x: GE, y: G }, arc: 16, dur: r2(LAND - OUT), ease: 'out' },
        // 頭暈暈坐在地上，抖掉沙子
        gs(LAND, 'dizzy'),
        ...shiver('gol', r2(LAND + 0.2), 1.6, 0.8, 0.14),
        // 哈哈大笑、秀肌肉
        gs(1.7, 'laugh'),
        { at: 1.7, actor: 'gol', do: 'hop', amount: 3, dur: 0.25 },
        { at: 2.0, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.35 },
        gs(2.45, 'show'),
        { at: 2.45, actor: 'gol', do: 'hop', amount: 4, dur: 0.3 },
        gs(3.15, 'laugh'),
        { at: 3.15, actor: 'gol', do: 'shake', amount: 1, dur: 0.4 },
        gs(3.75, 'happy'),
        { at: 3.75, actor: 'gol', do: 'hop', amount: 6, dur: 0.3 },
        { at: 4.1, actor: 'gol', do: 'tilt', amount: -12, dur: 0.3 },
        // 大家從山上跑下來，爬到沙堆上
        ...run('pig', E_PIG, 1.75, 10),
        ...run('bun', E_BUN, 1.95, 8),
        ...run('mou', E_MOU, 2.15, 3),
        sw(2.55, 'pig', 'hero:pig/happy'),
        sw(2.75, 'bun', 'hero:bunny/happy'),
        sw(2.95, 'mou', 'hero:mouse/happy'),
        // 大家輪流跳、轉圈（每一下都看得出來），最後一格回到 E
        { at: 3.0, actor: 'pig', do: 'hop', amount: 7, dur: 0.3 },
        { at: 3.4, actor: 'pig', do: 'hop', amount: 8, dur: 0.4 },
        { at: 3.4, actor: 'pig', do: 'spin', times: 1, dur: 0.4, pivot: 'center' },
        { at: 4.0, actor: 'pig', do: 'hop', amount: 6, dur: 0.3 },
        sw(3.2, 'bun', 'hero:bunny/leap'),
        { at: 3.2, actor: 'bun', do: 'hop', amount: 10, dur: 0.35 },
        sw(3.55, 'bun', 'hero:bunny/happy'),
        { at: 3.8, actor: 'bun', do: 'tilt', amount: 14, dur: 0.3 },
        { at: 4.15, actor: 'bun', do: 'hop', amount: 7, dur: 0.3 },
        sw(3.3, 'mou', 'hero:mouse/jump'),
        { at: 3.3, actor: 'mou', do: 'hop', amount: 9, dur: 0.35 },
        sw(3.65, 'mou', 'hero:mouse/happy'),
        { at: 3.9, actor: 'mou', do: 'hop', amount: 6, dur: 0.28 },
        { at: 4.22, actor: 'mou', do: 'tilt', amount: -14, dur: 0.26 },
      ],
      fx: [
        { at: OUT, kind: 'burst', x: P_END.x, y: 50, emoji: '🟡', n: 8, scale: 0.7, dur: 0.5 },
        { at: LAND, kind: 'puff', x: GE, y: 77.5, dur: 0.4 },
        { at: r2(LAND + 0.1), kind: 'dizzy', x: GE, y: 40, dur: 0.8 },
        { at: r2(LAND + 0.3), kind: 'burst', x: GE, y: 52, emoji: '🟡', n: 6, scale: 0.5, dur: 0.5 },
        { at: 1.75, kind: 'burst', x: r1(GE + 2), y: 30, emoji: '😆', n: 1, scale: 0.7, dur: 0.6 },
        { at: 2.5, kind: 'burst', x: r1(GE - 12), y: 34, emoji: '✨', n: 5, scale: 0.6, dur: 0.6 },
        { at: 3.1, kind: 'burst', x: r1(X_END - 8), y: 30, emoji: '🎉', n: 3, scale: 0.6, dur: 0.6 },
      ],
      camera: [start({ z: 1.6, c: { x: 80, y: 52 } }), frame(0.3, 0.9, EF)],
      cues: [
        { at: OUT, sfx: 'boing' },
        { at: LAND, sfx: 'plop' },
        { at: 1.0, say: '他起來了，好好玩！' },
        { at: 1.7, sfx: 'bubble' },
        { at: 2.45, sfx: 'blip' },
        { at: 2.6, sfx: 'cheer' },
        { at: 3.15, sfx: 'bubble' },
        { at: 3.4, sfx: 'boing' },
        { at: 3.75, sfx: 'tap' },
      ],
    })
  })(),

  // 大家也要玩！再來，再來！——大家跳上跳下喊「再來」；他哈哈笑，縮成球；大家從沙堆跳到他身上，他又咕嚕咕嚕滾下山，
  // 大家在他頭上跑，一路歡呼（回馬槍：故事結束的時候，他又停不下來了）
  end: (() => {
    const T_BALL = 1.9
    const T_ON = 2.65
    const T_GO = 2.9
    const dur = 7.2
    const w = new World([[0, 0], [T_GO, 0], [r2(T_GO + 0.9), 1]], SAND.phi, dur)
    const P0: Vec = { x: GE, y: PW.y }
    const path = (): Vec => P0
    const R = new Roll(P0)
    R.go(T_GO, dur, path, w)
    // 騎在球上：圖的中心離球頂多高
    const riderAt = (dx: number, d: number): Vec => ({ x: r1(GE + dx), y: r1(P0.y - RR - 0.461 * d + 2.5) })
    const RIDE = { pig: riderAt(-9, PIGD), bun: riderAt(9, BUND), mou: riderAt(0, MOUD) }
    const hopOn = (id: 'pig' | 'bun' | 'mou', t: number): Move[] => [
      sw(t, id, `hero:${id === 'pig' ? 'pig' : id === 'bun' ? 'bunny' : 'mouse'}/jump`),
      { at: t, actor: id, do: 'moveTo', to: RIDE[id], arc: 14, dur: 0.4, ease: 'out' },
      sw(r2(t + 0.4), id, `hero:${id === 'pig' ? 'pig' : id === 'bun' ? 'bunny' : 'mouse'}/dash`),
    ]
    return scene({
      duration: dur,
      bg: BG,
      actors: E_ACTORS(),
      moves: [
        // 大家跳上跳下：再來！再來！
        ...cheer(0, 1.0),
        sw(0.3, 'pig', 'hero:pig/know'),
        sw(0.45, 'bun', 'hero:bunny/leap'),
        { at: 0.45, actor: 'bun', do: 'hop', amount: 6, dur: 0.35 },
        sw(0.6, 'mou', 'hero:mouse/jump'),
        { at: 0.6, actor: 'mou', do: 'hop', amount: 7, dur: 0.35 },
        sw(1.1, 'bun', 'hero:bunny/happy'),
        sw(1.15, 'mou', 'hero:mouse/happy'),
        ...cheer(1.1, T_ON - 0.4),
        // 他哈哈笑，點頭，縮成球
        gs(0.9, 'laugh'),
        { at: 0.95, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.35 },
        gs(1.4, 'smug'),
        { at: 1.4, actor: 'gol', do: 'hop', amount: 3, dur: 0.25 },
        gs(1.7, 'ball'),
        { at: 1.7, actor: 'gol', do: 'squash', amount: 0.15, dur: 0.2 },
        ...toBall(T_BALL, 'happy', P0, 0.12),
        // 大家跳到他身上
        ...hopOn('pig', r2(T_ON - 0.45)),
        ...hopOn('bun', r2(T_ON - 0.3)),
        ...hopOn('mou', r2(T_ON - 0.15)),
        // 咕嚕咕嚕滾下去：球在轉，大家在上面跑
        ...R.moves,
        ...streamMoves(w, dur, [...BACK, ...FRONT]),
        ...driftMoves(w, 'sand', r2(SAND.X_END + V * SAND.phi), SAND_Y, T_GO, dur),
        ...trot('pig', r2(T_ON + 0.3), dur, 1.8, 0.15),
        ...trot('bun', r2(T_ON + 0.35), dur, 1.8, 0.15),
        ...trot('mou', r2(T_ON + 0.4), dur, 2, 0.14),
        sw(4.6, 'pig', 'hero:pig/happy'),
        sw(5.2, 'pig', 'hero:pig/dash'),
        sw(5.0, 'bun', 'hero:bunny/happy'),
        sw(5.6, 'bun', 'hero:bunny/dash'),
        sw(5.4, 'mou', 'hero:mouse/happy'),
        sw(6.0, 'mou', 'hero:mouse/dash'),
        sw(6.2, 'pig', 'hero:pig/happy'),
      ],
      fx: [
        { at: 0.35, kind: 'burst', x: r1(E_PIG.x), y: 30, emoji: '🙌', n: 1, scale: 0.6, dur: 0.6 },
        { at: 1.0, kind: 'burst', x: r1(GE + 2), y: 30, emoji: '😆', n: 1, scale: 0.7, dur: 0.6 },
        { at: T_BALL, kind: 'burst', x: GE, y: 56, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: T_ON, kind: 'burst', x: GE, y: 28, emoji: '🎉', n: 4, scale: 0.6, dur: 0.6 },
        ...rush(r2(T_GO + 0.5), dur, GE),
        { at: 4.6, kind: 'burst', x: r1(GE - 9), y: 24, emoji: '🎵', n: 3, scale: 0.6, dur: 0.6 },
        { at: 5.6, kind: 'burst', x: r1(GE + 9), y: 24, emoji: '✨', n: 4, scale: 0.6, dur: 0.6 },
        { at: 6.4, kind: 'burst', x: GE, y: 22, emoji: '🎉', n: 4, scale: 0.6, dur: 0.6 },
      ],
      camera: [start(EF), frame(T_GO, 1.0, { z: 1.4, c: { x: 98, y: 50 } })],
      cues: [
        { at: 0.3, sfx: 'cheer' },
        { at: 0.5, say: '大家也要玩！再來，再來！' },
        { at: T_BALL, sfx: 'boing' },
        { at: r2(T_ON - 0.45), sfx: 'boing' },
        { at: r2(T_ON - 0.15), sfx: 'boing' },
        { at: T_GO, sfx: 'whoosh' },
        { at: 4.2, sfx: 'whoosh' },
        { at: 4.6, sfx: 'cheer' },
        { at: 6.2, sfx: 'cheer' },
      ],
    })
  })(),
}
export default scenes
