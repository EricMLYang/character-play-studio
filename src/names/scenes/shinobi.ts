// 演的是字面意思：忍者——會忍術、來無影去無蹤的人。小忍者要從看門小狗旁邊溜過去，結手印「砰」地變身，可是每次變成的都是小狗最愛的東西（hero:shinobi，自家畫的原創造型，不是任何作品的角色）。
import { castScale, type Camera, type Cue, type Fx, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：忍者想從看門小狗旁邊溜過去，每次結手印砰地變身，變成的都剛好是小狗最愛的東西。
// 同一個「擺好架式結手印 → 砰！一大團白煙 → 變成一樣東西 → 小狗衝過來玩」做三次，小狗一次比一次愛、他一次比一次慘：
// 第一次變成一根木頭，小狗聞一聞、站起來舔個不停，他變回來全身口水；
// 第二次變成一顆皮球，小狗趴低屁股翹高「來玩嘛」，一撲把他拍得滾出去撞上木樁，變回來頭昏眼花；
// 第三次前停一拍：他氣得跺腳、托著下巴想，小狗已經乖乖坐好、吐著舌頭等下一個遊戲……他用盡全力結最大的手印——砰！變成一根比他還大的骨頭。
// 反轉：小狗眼睛變成星星，咬住骨頭一頭甩啊甩，用力一甩把他從自己頭上甩過去——剛好落在籬笆門口，比小狗還過去了。
// 他變回來帥氣落地，小狗張著空空的嘴嚇一跳，他金雞獨立比 V 亮相：「忍者」。
const S = 40 // 忍者的 size（refFill 0.94：站姿高約 0.86 × size ≈ 34）
const G = 77 - 0.42 * S
const NX = 116 // 他落地、變身的地方
const NX1 = 112 // 被小狗吠，往後跳一步
const BALL_HIT = 126 // 皮球撞上木樁
const BALL_REST = 120
const BONE = 1.3 // 骨頭再脹大一號
const LAND_X = 48 // 被甩過去落地的地方（籬笆門口）

const P = 28 // 小狗（道具圖，引擎放大約 1.11 倍）
const Pe = P * castScale(P)
const PG = 77 - 0.42 * P
const PX0 = 60 // 守在籬笆門前
const PX_SNIFF = 87 // 聞木頭（鼻尖剛好碰到木頭左端他的臉）
const PX_SIT = 90 // 撲完球坐著等
const PX_BITE = 93 // 咬住骨頭左端那顆球（趴低時嘴在圖的 u 0.72、翻面後）

const GATE_X = 20
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
/** 忍者身體的中心（白煙蓋這裡） */
const body = (x: number, k = 1): Vec => ({ x, y: 77 - 0.46 * S * k })

/** 小狗搖尾巴：道具圖閒著不會自己動，from～to 之間每 0.3 秒左右歪一下 */
function wag(from: number, to: number, k = 4): Move[] {
  const out: Move[] = []
  let i = 0
  for (let t = from; t < to - 0.15; t += 0.3, i++) out.push({ at: t, actor: 'dog', do: 'tilt', amount: i % 2 ? -k : k, dur: 0.28 })
  return out
}

/** 小狗小跑步：道具圖不踩步伐，自己一步一跳 */
function trot(at: number, to: number, dur: number, emoji = 'prop:puppy-run'): Move[] {
  const moves: Move[] = [
    { at, actor: 'dog', do: 'swap', emoji },
    { at, actor: 'dog', do: 'moveTo', to: { x: to, y: PG }, dur, ease: 'out' },
  ]
  const n = Math.max(1, Math.round(dur / 0.15))
  for (let i = 0; i < n; i++) moves.push({ at: at + (i * dur) / n, actor: 'dog', do: 'hop', amount: 2.2, dur: (dur / n) * 0.95 })
  return moves
}

/**
 * 主軸：擺架式結手印 → 砰！白煙蓋住他 → 換成變身的那個東西。k 是第幾次（0、1、2），越後面結得越用力、煙越大。
 * at 是開始結手印，回傳砰的那一刻 poof。
 */
function jutsu(at: number, k: number, x: number, into: string, grow = 1) {
  const hold = 0.35 + 0.25 * (k === 2 ? 1 : 0)
  const poof = at + hold
  const swap = poof + 0.1
  const moves: Move[] = [
    { at, actor: 'ni', do: 'swap', emoji: k === 2 ? 'hero:shinobi/power' : 'hero:shinobi/sign' },
    { at: at + 0.05, actor: 'ni', do: 'shake', amount: 0.25 + 0.3 * k, dur: hold - 0.08 },
    { at: swap, actor: 'ni', do: 'swap', emoji: `hero:shinobi/${into}` },
  ]
  if (grow !== 1) moves.push({ at: swap, actor: 'ni', do: 'scaleTo', amount: grow, dur: 0.15, ease: 'out' })
  const c = body(x)
  const fx: Fx[] = [
    // 砰：一大團不透明的白煙蓋住整個人（0.45 秒：前 0.27 秒全白，之後散開看到變成什麼）
    { at: poof, dur: 0.45, kind: 'burst', x: c.x, y: c.y, n: 1, emoji: 'prop:smoke', scale: (S * (1 + 0.25 * k)) / 11 },
    { at: poof + 0.02, dur: 0.55, kind: 'burst', x: c.x, y: c.y, n: 6 + 2 * k, emoji: '✨', scale: 1 + 0.2 * k },
  ]
  const camera: Camera[] = [{ at: poof, dur: 0.3, do: 'shake', amount: 0.5 + 0.4 * k }]
  const cues: Cue[] = [
    { at, sfx: 'blip' },
    { at: poof, sfx: 'poof' },
  ]
  return { moves, fx, camera, cues, poof }
}

/** 變回來：小一點的白煙，換回他自己的姿勢 */
function unpoof(at: number, x: number, pose: string, cover = S) {
  const c = body(x)
  return {
    moves: [{ at: at + 0.1, actor: 'ni', do: 'swap', emoji: `hero:shinobi/${pose}` }] as Move[],
    fx: [{ at, dur: 0.4, kind: 'burst', x: c.x, y: c.y, n: 1, emoji: 'prop:smoke', scale: cover / 11 }] as Fx[],
    cues: [{ at, sfx: 'poof' }] as Cue[],
  }
}

// ① 開場：空翻跳進院子，帥氣落地，踮腳往籬笆門溜——小狗跳起來汪汪叫
const LAND0 = 0.5
const SNEAK = LAND0 + 0.4
const BARK = SNEAK + 0.25
const JUMPBACK = BARK + 0.12
// ② 第一次：木頭
const j1 = jutsu(JUMPBACK + 0.3, 0, NX1, 'log')
const SNIFF = j1.poof + 0.3
const LICK = SNIFF + 0.55
const u1 = unpoof(LICK + 0.5, NX1, 'slobber')
const WET = u1.fx[0].at + 0.1
// ③ 第二次：皮球
const j2 = jutsu(WET + 0.5, 1, NX1, 'ball')
const BOW = j2.poof + 0.15
const POUNCE = BOW + 0.4
const ROLL = POUNCE + 0.15
const HIT = ROLL + 0.25
const u2 = unpoof(HIT + 0.4, BALL_REST, 'dizzy')
const DIZZY = u2.fx[0].at + 0.1
// ④ 停一拍：跺腳、想一想，小狗乖乖坐好等著玩
const STOMP = DIZZY + 0.5
const THINK = STOMP + 0.4
const j3 = jutsu(THINK + 0.55, 2, BALL_REST, 'bone', BONE)
const STAR = j3.poof + 0.3 // 小狗眼睛變星星
const BITE = STAR + 0.45
const TUG = BITE + 0.08
const SW1 = TUG + 0.04 // 往上甩
const SW2 = SW1 + 0.18 // 往下甩
const SW3 = SW1 + 0.36 // 回正，馬上甩出去
const SWING = 26 // 甩的角度
const LIFT = 6 // 叼起來離地多高
const FLING = TUG + 0.45
const THUD = FLING + 0.5
const u3 = unpoof(THUD + 0.1, LAND_X, 'land', S * 1.1)
const BACK = u3.fx[0].at + 0.1 // 變回來，蹲在籬笆門口
const SHOW = BACK + 0.45

export default scene({
  duration: SHOW + 1.3,
  bg: { top: '#FFD98A', bottom: '#FFF1CF', floor: '#D7AE6E', scenery: 'hills' },
  actors: [
    { id: 'gate', emoji: 'prop:fence-gate', x: GATE_X, y: 77 - 0.42 * 42, size: 42, tint: 'saturate(0.6) brightness(1.06)' },
    { id: 'f1', emoji: 'prop:bamboo-fence', x: 60, y: 77 - 0.42 * 42, size: 42, tint: 'saturate(0.6) brightness(1.06)' },
    { id: 'f2', emoji: 'prop:bamboo-fence', x: 99, y: 77 - 0.42 * 42, size: 42, tint: 'saturate(0.6) brightness(1.06)' },
    { id: 'f3', emoji: 'prop:bamboo-fence', x: 138, y: 77 - 0.42 * 42, size: 42, tint: 'saturate(0.6) brightness(1.06)' },
    { id: 'post', emoji: 'prop:practice-post', x: 148, y: 77 - 0.42 * 28, size: 28 },
    { id: 'ni', emoji: 'hero:shinobi/land', x: 176, y: 14, size: S },
    // 小狗畫在他前面：咬骨頭時嘴巴蓋在骨頭那顆球上
    { id: 'dog', emoji: 'prop:puppy', x: PX0, y: PG, size: P, flip: true },
  ],
  moves: [
    // ① 空翻跳進來，帥氣落地
    { at: 0, actor: 'ni', do: 'moveTo', to: { x: NX, y: G }, dur: LAND0, arc: 12, ease: 'linear' },
    { at: 0, actor: 'ni', do: 'spin', times: 1, dur: LAND0 - 0.05, pivot: 'center' },
    { at: LAND0 + 0.02, actor: 'ni', do: 'squash', amount: 0.15, dur: 0.18 },
    ...wag(0.1, BARK),
    // 踮腳往籬笆門溜
    { at: SNEAK, actor: 'ni', do: 'swap', emoji: 'hero:shinobi/sneak' },
    { at: SNEAK, actor: 'ni', do: 'moveTo', to: { x: NX - 8, y: G }, dur: 0.3 },
    // 汪！小狗跳起來擋住
    { at: BARK, actor: 'dog', do: 'swap', emoji: 'prop:puppy-bark' },
    { at: BARK, actor: 'dog', do: 'hop', amount: 3, dur: 0.18 },
    { at: BARK + 0.25, actor: 'dog', do: 'hop', amount: 3, dur: 0.18 },
    { at: JUMPBACK, actor: 'ni', do: 'swap', emoji: 'hero:shinobi/surprised' },
    { at: JUMPBACK, actor: 'ni', do: 'moveTo', to: { x: NX1, y: G }, dur: 0.22, ease: 'out' },
    { at: JUMPBACK, actor: 'ni', do: 'hop', amount: 4, dur: 0.22 },

    // ② 第一次：結手印——砰！變成一根木頭
    ...j1.moves,
    { at: j1.poof + 0.1, actor: 'dog', do: 'swap', emoji: 'prop:puppy' },
    ...wag(j1.poof + 0.1, SNIFF - 0.05),
    // 小狗跑過來聞一聞……
    ...trot(SNIFF - 0.05, PX_SNIFF, 0.3, 'prop:puppy-sniff'),
    { at: SNIFF + 0.3, actor: 'dog', do: 'hop', amount: 1, dur: 0.12 },
    { at: SNIFF + 0.45, actor: 'dog', do: 'hop', amount: 1, dur: 0.12 },
    // ……站起來舔個不停
    { at: LICK, actor: 'dog', do: 'swap', emoji: 'prop:puppy-lick' },
    { at: LICK, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.18 },
    { at: LICK + 0.2, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.18 },
    { at: LICK + 0.4, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.18 },
    { at: LICK + 0.05, actor: 'ni', do: 'shake', amount: 0.6, dur: 0.55 },
    // 變回來：全身口水
    ...u1.moves,
    { at: WET, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.45 },
    { at: WET, actor: 'dog', do: 'swap', emoji: 'prop:puppy' },
    { at: WET, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 },
    ...wag(WET + 0.2, j2.poof + 0.1, 5),

    // ③ 第二次：再結一次手印——砰！變成一顆皮球
    ...j2.moves,
    // 小狗前腳趴低、屁股翹高：「來玩嘛！」
    { at: BOW, actor: 'dog', do: 'swap', emoji: 'prop:puppy-bow' },
    { at: BOW, actor: 'dog', do: 'squash', amount: 0.12, dur: 0.2 },
    { at: BOW + 0.15, actor: 'dog', do: 'tilt', amount: 5, dur: 0.12 },
    { at: BOW + 0.27, actor: 'dog', do: 'tilt', amount: -5, dur: 0.12 },
    // 一撲——
    { at: POUNCE, actor: 'dog', do: 'swap', emoji: 'prop:puppy-run' },
    { at: POUNCE, actor: 'dog', do: 'moveTo', to: { x: 92, y: PG }, dur: 0.15, arc: 5, ease: 'out' },
    // 皮球被拍得滾出去，撞上木樁
    { at: ROLL, actor: 'ni', do: 'moveTo', to: { x: BALL_HIT, y: G }, dur: HIT - ROLL, ease: 'in' },
    { at: ROLL, actor: 'ni', do: 'rotateTo', amount: 360, dur: HIT - ROLL, ease: 'in', pivot: 'center' },
    { at: HIT, actor: 'ni', do: 'moveTo', to: { x: BALL_REST, y: G }, dur: 0.3, ease: 'out' },
    { at: HIT, actor: 'ni', do: 'rotateTo', amount: -360, dur: 0.3, ease: 'out', pivot: 'center' },
    { at: HIT, actor: 'ni', do: 'hop', amount: 4, dur: 0.3 },
    { at: HIT, actor: 'post', do: 'shake', amount: 1, dur: 0.3 },
    { at: HIT, actor: 'post', do: 'tilt', amount: 8, dur: 0.3 },
    // 小狗追過來、汪汪叫：還要玩！
    ...trot(HIT - 0.05, PX_SIT, 0.25),
    { at: HIT + 0.25, actor: 'dog', do: 'swap', emoji: 'prop:puppy-bark' },
    { at: HIT + 0.25, actor: 'dog', do: 'hop', amount: 3, dur: 0.18 },
    // 變回來：頭昏眼花坐在地上
    ...u2.moves,
    { at: DIZZY, actor: 'ni', do: 'tilt', amount: -8, dur: 0.4 },

    // ④ 停一拍：他氣得跺腳、想一想……小狗已經乖乖坐好，吐著舌頭等下一個遊戲
    { at: DIZZY + 0.05, actor: 'dog', do: 'swap', emoji: 'prop:puppy-sit' },
    ...wag(DIZZY + 0.1, j3.poof + 0.2, 6),
    { at: STOMP, actor: 'ni', do: 'swap', emoji: 'hero:shinobi/angry' },
    { at: STOMP, actor: 'ni', do: 'hop', amount: 3, dur: 0.18 },
    { at: STOMP + 0.2, actor: 'ni', do: 'hop', amount: 2, dur: 0.15 },
    { at: THINK, actor: 'ni', do: 'swap', emoji: 'hero:shinobi/ponder' },
    { at: THINK + 0.05, actor: 'ni', do: 'tilt', amount: -7, dur: 0.45 },
    // 用盡全力結最大的手印——砰！變成一根比他還大的骨頭
    ...j3.moves,
    // 小狗眼睛變成星星
    { at: STAR, actor: 'dog', do: 'swap', emoji: 'prop:puppy-drool' },
    { at: STAR, actor: 'dog', do: 'hop', amount: 4, dur: 0.22 },
    { at: STAR + 0.25, actor: 'dog', do: 'shake', amount: 0.5, dur: 0.2 },
    // 咬住一頭，甩啊甩、往後扯
    { at: BITE, actor: 'dog', do: 'swap', emoji: 'prop:puppy-bow' },
    { at: BITE, actor: 'dog', do: 'moveTo', to: { x: PX_BITE, y: PG }, dur: 0.08 },
    // 叼起來甩：骨頭整根被抬高，繞中心上下甩兩下（左端那顆球跟著小狗的嘴上下），他的臉跟著晃
    { at: TUG, actor: 'ni', do: 'moveTo', to: { x: BALL_REST, y: G - LIFT }, dur: 0.08, ease: 'out' },
    { at: SW1, actor: 'ni', do: 'rotateTo', amount: SWING, dur: 0.1, ease: 'out', pivot: 'center' },
    { at: SW1, actor: 'dog', do: 'moveTo', to: { x: PX_BITE, y: PG - LIFT }, dur: 0.1, ease: 'out' },
    { at: SW1, actor: 'dog', do: 'rotateTo', amount: -12, dur: 0.1, ease: 'out' },
    { at: SW2, actor: 'ni', do: 'rotateTo', amount: -2 * SWING, dur: 0.12, ease: 'inOut', pivot: 'center' },
    { at: SW2, actor: 'dog', do: 'moveTo', to: { x: PX_BITE, y: PG + 1 }, dur: 0.12 },
    { at: SW2, actor: 'dog', do: 'rotateTo', amount: 24, dur: 0.12 },
    { at: SW3, actor: 'ni', do: 'rotateTo', amount: SWING, dur: 0.07, pivot: 'center' },
    { at: SW3, actor: 'dog', do: 'moveTo', to: { x: PX_BITE, y: PG }, dur: 0.07 },
    { at: SW3, actor: 'dog', do: 'rotateTo', amount: -12, dur: 0.07 },
    // 用力一甩，把他從自己頭上甩過去
    { at: FLING, actor: 'dog', do: 'hop', amount: 4, dur: 0.3 },
    { at: FLING, actor: 'dog', do: 'tilt', amount: -18, dur: 0.35 },
    { at: FLING, actor: 'ni', do: 'moveTo', to: { x: LAND_X, y: G }, dur: THUD - FLING, arc: 14, ease: 'linear' },
    { at: FLING, actor: 'ni', do: 'spin', times: 1, dur: THUD - FLING, pivot: 'center' },
    { at: THUD, actor: 'gate', do: 'shake', amount: 0.6, dur: 0.25 },
    // 小狗回頭找：嘴裡空空的
    { at: FLING + 0.25, actor: 'dog', do: 'flip' },
    { at: FLING + 0.25, actor: 'dog', do: 'swap', emoji: 'prop:puppy' },
    // 變回來：帥氣落地在籬笆門口
    ...u3.moves,
    { at: BACK, actor: 'ni', do: 'scaleTo', amount: 1 / BONE, dur: 0.01 },
    { at: BACK + 0.1, actor: 'dog', do: 'swap', emoji: 'prop:puppy-shock' },
    { at: BACK + 0.1, actor: 'dog', do: 'hop', amount: 4, dur: 0.25 },
    // ⑤ 亮相
    { at: SHOW, actor: 'ni', do: 'flip' },
    { at: SHOW, actor: 'ni', do: 'swap', emoji: 'hero:shinobi/show' },
    { at: SHOW, actor: 'ni', do: 'scaleTo', amount: 1.12, dur: 0.3, ease: 'back' },
    { at: SHOW + 0.45, actor: 'dog', do: 'swap', emoji: 'prop:puppy-sit' },
    ...wag(SHOW + 0.5, SHOW + 1.3, 5),
    { at: SHOW + 0.85, actor: 'ni', do: 'hop', amount: 2, dur: 0.25 },
  ],
  fx: [
    { at: LAND0, kind: 'puff', actor: 'ni', n: 5, dur: 0.45 },
    { at: JUMPBACK + 0.05, kind: 'sweat', actor: 'ni', dur: 0.45 },
    ...j1.fx,
    { at: LICK + 0.05, kind: 'burst', x: NX1 - 12, y: 56, emoji: '💦', n: 4, dur: 0.5, scale: 0.8 },
    ...u1.fx,
    { at: WET + 0.05, kind: 'burst', actor: 'ni', emoji: '💦', n: 5, dy: 4, dur: 0.5, scale: 0.9 },
    ...j2.fx,
    { at: ROLL - 0.02, kind: 'burst', x: 100, y: 64, emoji: '💥', n: 1, dur: 0.3, scale: 0.8 },
    { at: HIT, kind: 'burst', x: BALL_HIT + 16, y: 62, emoji: '💥', n: 1, dur: 0.35, scale: 1.1 },
    { at: HIT, kind: 'puff', x: BALL_HIT, y: 76, n: 5, dur: 0.4 },
    ...u2.fx,
    { at: DIZZY, kind: 'dizzy', actor: 'ni', dur: 0.75 },
    { at: STOMP + 0.15, kind: 'puff', actor: 'ni', n: 4, dur: 0.35 },
    { at: THINK + 0.6, kind: 'sweat', actor: 'ni', dur: 0.4 },
    { at: THINK + 0.6, kind: 'puff', actor: 'ni', n: 6, dur: 0.5 },
    ...j3.fx,
    { at: STAR + 0.05, kind: 'burst', actor: 'dog', emoji: '✨', n: 6, dy: -4, dur: 0.5, scale: 0.9 },
    { at: TUG, kind: 'sweat', actor: 'ni', dur: 0.45 },
    { at: SW2, kind: 'burst', x: 96, y: 62, emoji: '💦', n: 4, dur: 0.35, scale: 0.8 },
    { at: THUD, kind: 'puff', x: LAND_X, y: 76, n: 7, dur: 0.45 },
    ...u3.fx,
    // 亮相：星星彩帶往頭上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'ni', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'ni', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.3, to: aim({ x: 92, y: 50 }, 1.3) },
    { at: JUMPBACK + 0.1, dur: 0.5, do: 'zoom', amount: 1.45, to: aim({ x: 100, y: 53 }, 1.45) },
    ...j1.camera,
    { at: LICK, dur: 0.25, do: 'punch', amount: 0.05, to: { x: NX1 - 10, y: 62 } },
    ...j2.camera,
    // 皮球滾到木樁：退一點，木樁也在畫面裡
    { at: BOW, dur: 0.4, do: 'zoom', amount: 1.3, to: aim({ x: 108, y: 50 }, 1.3) },
    { at: HIT, dur: 0.3, do: 'shake', amount: 1.2 },
    { at: HIT, dur: 0.3, do: 'punch', amount: 0.06, to: { x: BALL_HIT, y: 62 } },
    // 停一拍到最大的手印：慢慢推近
    { at: STOMP, dur: 0.5, do: 'zoom', amount: 1.45, to: aim({ x: 104, y: 53 }, 1.45) },
    { at: THINK + 0.6, dur: 0.6, do: 'zoom', amount: 1.6, to: aim({ x: 108, y: 55 }, 1.6) },
    // 變成骨頭：退一點，整根骨頭和小狗都在畫面裡
    { at: j3.poof + 0.2, dur: 0.3, do: 'zoom', amount: 1.4, to: aim({ x: 98, y: 53 }, 1.4) },
    ...j3.camera,
    { at: j3.poof, dur: 0.35, do: 'punch', amount: 0.07, to: body(BALL_REST) },
    // 甩出去：退到看得到籬笆門的全景
    { at: FLING - 0.1, dur: 0.45, do: 'zoom', amount: 1.25, to: aim({ x: 76, y: 50 }, 1.25) },
    { at: THUD, dur: 0.3, do: 'shake', amount: 1.3 },
    // 亮相
    { at: SHOW - 0.1, dur: 0.45, do: 'zoom', amount: 1.5, to: aim({ x: 60, y: 51 }, 1.5) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.6 },
  ],
  lights: [
    // 最大的那一下閃一點點（不蓋到亮相）
    { at: j3.poof, dur: 0.05, level: -0.2 },
    { at: j3.poof + 0.05, dur: 0.3, level: 0 },
  ],
  cues: [
    { at: 0, sfx: 'whoosh' },
    { at: LAND0, sfx: 'plop' },
    { at: SNEAK, sfx: 'tap' },
    { at: BARK, sfx: 'boing' },
    { at: JUMPBACK, sfx: 'hic' },
    ...j1.cues,
    { at: SNIFF + 0.3, sfx: 'tap' },
    { at: LICK, sfx: 'bubble' },
    ...u1.cues,
    { at: WET, sfx: 'splash' },
    ...j2.cues,
    { at: POUNCE, sfx: 'whoosh' },
    { at: ROLL, sfx: 'boing' },
    { at: HIT, sfx: 'bonk' },
    ...u2.cues,
    { at: STOMP, sfx: 'bonk' },
    { at: THINK + 0.6, sfx: 'rumble' },
    ...j3.cues,
    { at: j3.poof + 0.02, sfx: 'crack' },
    { at: STAR, sfx: 'blip' },
    { at: BITE, sfx: 'clink' },
    { at: SW1, sfx: 'slide' },
    { at: SW2, sfx: 'slide' },
    { at: FLING, sfx: 'whoosh' },
    { at: THUD, sfx: 'bonk' },
    ...u3.cues,
    { at: BACK + 0.1, sfx: 'boing' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '忍者' },
  ],
})
