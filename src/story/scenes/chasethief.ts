import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 警犬和小偷：狗狗警長（hero:sheriff）第一次主演，小偷（hero:burglar）來偷他的肉。大白天的街上（暖黃的天、城市、淺褐色人行道），
// 藍色制服的他、藍灰色的小偷都襯得出來。
//
// 警犬要吃肉了！好大的肉！——他雙手把一大塊帶骨頭的肉舉在頭上走進來，肉一閃一閃；放下來抱在胸前，口水直流。
// 小偷來了！小偷偷了他的肉！——他閉眼張大嘴要咬；小偷背著布袋從右邊踮腳溜過來，一把抓走肉、塞進布袋，他咬到空氣（喀！）；
//   小偷跑到右邊回頭比 V，他氣得吹哨子。
// 警犬跑，跑不快！小偷好快！——他拚命跑過去，好慢、滿頭汗；小偷咻地從他後面繞到左邊，他回頭再跑，小偷又咻地繞回右邊；
//   他喘到吐舌頭，小偷摀嘴偷笑（W1）。
// 他坐上＿（有目標；三個都在一秒內出現）：
//   鹿：小鹿從左邊跳進來（在他身後的空地亮相），他跳上鹿背，鹿一路衝到小偷面前急煞；他在鹿背上對著小偷的臉吹哨子，
//     一道聲波打到小偷，小偷毛都豎起來、雙手舉高（E1）。
//   龜：烏龜爬進來，他坐上龜殼；龜一步、一步，好慢，他指著前面急得跳腳；小偷吹著口哨走回來，在他面前偷笑，
//     龜嚇得縮進殼裡，他滾下來趴在地上；小偷走回去，龜殼咻地滑走（比來的時候快好多），他爬起來（回到 W1）。
//   蝶：小蝴蝶先在空地上方飛一下；抓著他的帽子拚命拍翅膀，他離地一點點好開心；蝴蝶沒力一鬆手，他咚地趴下，
//     蝴蝶停在他鼻子上——哈啾！蝴蝶被噴走（回到 W1）。
// 警犬吃了肉。小偷哭了，他也好餓！——肉從小偷的布袋裡跳出來，他接住、往後跳開、一口吞下，只剩骨頭丟掉；
//   小偷把空布袋甩掉、大哭，肚子咕嚕叫，想著肉；他冒汗、托著下巴想（W2）。
// 給他吃＿（都可以，三個結局各一張貼紙；東西都從天上咚一聲掉在他們中間亮相）：
//   冰：小偷抱起冰塊舔，越舔越冷、發抖、變藍，冰塊一下罩住他；警犬敲敲冰塊、大笑。
//   豆：小偷把一大袋紅豆倒進嘴裡，肚子咕嚕咕嚕——噗！一大團屁把他噴上天；警犬捏著鼻子，小偷從天上掉回來坐著頭暈。
//   飯：小偷把臉埋進一大鍋飯裡吃，飯粒亂飛，肚子越吃越大、坐下來圓得像球；警犬一推，他滾走了。
// 聲音：踮腳 tap、咬空 clink、哨子 blip、咻 whoosh、急煞 slide、落地 bonk、吞 gulp、肚子 rumble、屁 deflate、冰 crack。
//
// 站位（接戲靠這幾個數字）：警犬 size D 38、小偷 size C 48，都站在地上（gy）。警犬一律翻面朝右（看著小偷），小偷朝左。
// W1（等「他坐上＿」）：警犬 DX 60 tired，小偷 TX 134 snicker（C 表，背著布袋，肉在袋裡）；中間 x 75～120 空著，左邊 x 12～45 空著。
// E1（鹿的結尾＝cry 的開頭）：警犬 EX 98 salute，小偷 TX freeze。
// W2（等「給他吃＿」）：警犬 GX 72 ponder，小偷 KX 126 cry（A 表，布袋丟掉了）；中間 x 100 是東西掉下來的地方。
// 鏡頭：整本固定在 WC（兩個人與中間的空地都在）。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 大白天的街上：暖黃的天、淺褐色的人行道 */
const BG = { top: '#FFCF86', bottom: '#FFF0CF', floor: '#CDB48C', scenery: 'city' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)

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
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 整條街（x 11～157）：警犬、小偷、中間的空地都在 */
const WC: Frame = { z: 1.1, c: { x: 84, y: 46 } }
/** 小偷被屁噴上天：退成全景，看得到他往上飛 */
const WIDE: Frame = { z: 1.02, c: { x: 82, y: 45 } }

// —— 警犬（翻面朝右）
const D = 38
const DG = gy(D)
const DX = 60
const EX = 98
const GX = 72
const P = (pose: string) => `hero:sheriff/${pose}`
const dog = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'dog', emoji: P(pose), x, y: DG, size: D, flip: true, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dog', do: 'swap', emoji: P(pose) })
const dm = (at: number, dur: number, x: number, y = DG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'dog', do: 'moveTo', to: { x, y }, ...more })

// —— 小偷（朝左）
const C = 48
const CG = gy(C)
const TX = 130
const KX = 126
const B = (pose: string) => `hero:burglar/${pose}`
const cat = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'cat', emoji: B(pose), x, y: CG, size: C, ...more })
const cs = (at: number, pose: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: B(pose) })
const cm = (at: number, dur: number, x: number, y = CG, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'cat', do: 'moveTo', to: { x, y }, ...more })
/** 背上布袋的位置（C 表的布袋在圖的右半邊） */
const sackOf = (x: number): Vec => ({ x: r1(x + 0.2 * C), y: r1(CG - 2) })

// —— 肉（props-9 meat，橫的，內容在圖的 v 0.42～0.96）
const M = 26
const meatActor = (more: Partial<Actor> = {}): Actor => ({ id: 'meat', emoji: 'prop:meat', x: DX, y: DG, size: M, float: true, hidden: true, ...more })
/** 他手上的肉：舉在頭上（lift）、抱在胸前（drool）、送到嘴前（yawn） */
const overhead = (x: number, y = DG): Vec => ({ x: r1(x + 2), y: r1(y - 0.4 * D - 0.46 * M) })
const atChest = (x: number, y = DG): Vec => ({ x: r1(x + 0.26 * D), y: r1(y + 0.06 * D) })
const atMouth = (x: number, y = DG): Vec => ({ x: r1(x + 0.42 * D), y: r1(y - 0.24 * D) })

// —— 鹿（props-33：deer 站好、deer-happy 抬腳、deer-shock 四腳離地＝跑），翻面朝右
const DE = 52
const DEG = gy(DE)
const DEX = 34
/** 坐在鹿背上的他（jump 是兩腳往前縮的坐姿；鹿背在鹿圖的 v 0.6） */
const onDeer = (x: number): Vec => ({ x: r1(x - 1), y: r1(DEG + 0.1 * DE - 0.459 * D + 3) })

// —— 龜（props-5 turtle／turtle-shell），翻面朝右
const TU = 34
const TUG = gy(TU)
const TU0 = 34
const onShell = (x: number): Vec => ({ x: r1(x - 3), y: r1(TUG + 0.03 * TU - 0.459 * D + 3) })

// —— 蝴蝶（props-6 butterfly；停著是 props-45 butterfly-side）
const BF = 13

// —— 吃的東西（都掉在 FOOD_X）
const FOOD_X = 100
const ICE = 28
const BEAN = 30
const RICE = 32

/** 全部的角色（陣列順序＝繪製順序：鹿、龜在他後面；肉、蝴蝶、冰在前面） */
const CAST = (dogActor: Actor, catActor: Actor, extra: Partial<Record<string, Partial<Actor>>> = {}): Actor[] => [
  { id: 'tt', emoji: 'prop:turtle', x: -20, y: TUG, size: TU, flip: true, hidden: true, ...extra.tt },
  { id: 'deer', emoji: 'prop:deer-shock', x: -30, y: DEG, size: DE, flip: true, hidden: true, ...extra.deer },
  { id: 'sack', emoji: 'prop:sack-empty', ...sackOf(TX), size: 24, float: true, hidden: true, ...extra.sack },
  catActor,
  { id: 'beans', emoji: 'prop:bean-sack', x: FOOD_X, y: -30, size: BEAN, hidden: true, ...extra.beans },
  { id: 'rice', emoji: 'prop:rice-pot', x: FOOD_X, y: -30, size: RICE, hidden: true, ...extra.rice },
  dogActor,
  meatActor(extra.meat),
  { id: 'bone', emoji: 'prop:bone', ...atMouth(GX), size: 22, float: true, hidden: true, ...extra.bone },
  { id: 'ice', emoji: 'prop:ice', x: FOOD_X, y: -30, size: ICE, hidden: true, ...extra.ice },
  { id: 'bf', emoji: 'prop:butterfly', x: 100, y: -10, size: BF, float: true, hidden: true, ...extra.bf },
]
const W1 = (): Actor[] => CAST(dog('tired', DX), cat('snicker', TX))
const E1 = (): Actor[] => CAST(dog('salute', EX), cat('freeze', TX), { meat: sackOf(TX) })
const W2 = (): Actor[] => CAST(dog('ponder', GX), cat('cry', KX))

/** 吹哨子：鼓起臉、哨聲 */
const whistle = (b: Bag, at: number) => {
  b.m(ds(at, 'whistle'), { at, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.25 })
  b.f({ at: r2(at + 0.05), kind: 'pop', actor: 'dog', emoji: '🎵', dur: 0.45, dx: 9, dy: 8 })
  b.s(at, 'blip')
}
/** 東西從天上咚一聲掉下來（亮相） */
const dropIn = (b: Bag, at: number, id: string, y: number) => {
  b.m({ at, actor: id, do: 'enter', from: { x: FOOD_X, y: -30 }, dur: 0.01 }, { at: r2(at + 0.01), actor: id, do: 'moveTo', to: { x: FOOD_X, y }, dur: 0.3, ease: 'in' })
  b.m({ at: r2(at + 0.31), actor: id, do: 'squash', amount: 0.2, dur: 0.25 })
  b.c({ at: r2(at + 0.31), dur: 0.25, do: 'shake', amount: 0.5 })
  b.f({ at: r2(at + 0.31), kind: 'puff', x: FOOD_X, y: 74, n: 4, dur: 0.4 })
  b.s(r2(at + 0.31), 'bonk')
  return r2(at + 0.31)
}

const scenes: Scenes = {
  // 警犬要吃肉了！好大的肉！——他把一大塊肉舉在頭上走進來，肉一閃一閃、變大一下；放下來抱在胸前，眼睛發亮流口水
  meat: (() => {
    const b = new Bag()
    b.m(ds(0, 'lift'))
    b.m(dm(0.05, 0.85, DX), { at: 0.05, actor: 'meat', do: 'moveTo', to: overhead(DX), dur: 0.85 })
    for (let at = 0.1, i = 0; at < 1.05; at = r2(at + 0.25), i++) b.m({ at, actor: 'meat', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.24 })
    // 站好、肉顛一下（好大的肉）
    b.m({ at: 1.15, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 }, { at: 1.15, actor: 'meat', do: 'hop', amount: 3, dur: 0.3 })
    const BIG = 1.85
    b.m({ at: BIG, actor: 'meat', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' }, { at: BIG, actor: 'dog', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: BIG, kind: 'burst', actor: 'meat', emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.s(BIG, 'clink')
    // 放下來抱在胸前，流口水
    const HUG = 2.6
    b.m(ds(HUG, 'drool'), { at: HUG, actor: 'meat', do: 'moveTo', to: atChest(DX), dur: 0.25, ease: 'out' }, { at: HUG, actor: 'meat', do: 'scaleTo', amount: 0.8, dur: 0.25 })
    b.f({ at: r2(HUG + 0.2), kind: 'pop', actor: 'dog', emoji: '💧', dur: 0.5, dx: 4, dy: 3 })
    b.m({ at: 3.1, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.25 }, { at: 3.1, actor: 'meat', do: 'hop', amount: 2.5, dur: 0.25 })
    b.m({ at: 3.55, actor: 'dog', do: 'tilt', amount: 6, dur: 0.35 }, { at: 3.55, actor: 'meat', do: 'tilt', amount: 6, dur: 0.35 })
    b.s(3.1, 'gulp')
    b.say(0.4, '警犬要吃肉了！好大的肉！')
    return scene({
      duration: 4.1, bg: BG,
      actors: CAST(dog('lift', 8), cat('sack', 190, { hidden: true }), { meat: { ...overhead(8), hidden: false } }),
      ...b.out(), camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 小偷來了！小偷偷了他的肉！——他閉眼張大嘴要咬；小偷背著布袋踮腳溜進來，一把抓走肉、塞進布袋；他咬到空氣（喀！）；
  // 小偷跑到右邊回頭比 V，他氣得跳腳、吹哨子
  grab: (() => {
    const b = new Bag()
    // 閉眼張大嘴，慢慢湊過去
    b.m(ds(0.15, 'yawn'), { at: 0.15, actor: 'meat', do: 'moveTo', to: atMouth(DX), dur: 0.3 })
    b.m({ at: 0.5, actor: 'dog', do: 'tilt', amount: 6, dur: 0.5 }, { at: 1.0, actor: 'dog', do: 'tilt', amount: 6, dur: 0.4 })
    // 小偷踮腳溜進來
    const IN = 0.2
    const SN = 3
    for (let i = 0; i < SN; i++) {
      const at = r2(IN + i * 0.25)
      b.m(cm(at, 0.22, r1(175 - ((175 - 104) * (i + 1)) / SN)), { at, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
      b.s(r2(at + 0.2), 'tap')
    }
    b.m({ at: IN, actor: 'cat', do: 'enter', from: { x: 175, y: CG }, dur: 0.01 })
    // 一把抓走（grab 的手在圖的 u 0.15、v 0.6～0.83）
    const GRAB = 1.15
    const reachX = r1(atMouth(DX).x + 0.35 * C)
    b.m(cs(r2(GRAB - 0.1), 'grab'), cm(r2(GRAB - 0.1), 0.1, reachX, CG, { ease: 'in' }))
    b.s(GRAB, 'whoosh')
    // 肉跟著手走，塞進布袋
    const RUN = r2(GRAB + 0.15)
    b.m(cs(RUN, 'getaway'), { at: RUN, actor: 'cat', do: 'flip' }, cm(RUN, 0.45, TX, CG, { ease: 'out' }))
    b.m({ at: GRAB, actor: 'meat', do: 'moveTo', to: { x: r1(reachX + 4), y: r1(CG + 2) }, dur: 0.15 },
      { at: RUN, actor: 'meat', do: 'moveTo', to: { x: r1(TX - 10), y: r1(CG - 6) }, dur: 0.35, ease: 'out' },
      { at: r2(RUN + 0.35), actor: 'meat', do: 'vanish', dur: 0.15 })
    b.f({ at: r2(RUN + 0.45), kind: 'burst', x: r1(TX - 10), y: r1(CG - 4), emoji: 'prop:smoke', n: 1, scale: 0.8, dur: 0.35 })
    b.s(r2(RUN + 0.45), 'poof')
    // 咬到空氣
    const CHOMP = 1.45
    b.m({ at: CHOMP, actor: 'dog', do: 'squash', amount: 0.18, dur: 0.22 }, { at: CHOMP, actor: 'dog', do: 'tilt', amount: 10, dur: 0.22 })
    b.f({ at: CHOMP, kind: 'burst', x: atMouth(DX).x, y: r1(atMouth(DX).y + 4), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.s(CHOMP, 'clink')
    b.m(ds(r2(CHOMP + 0.3), 'surprised'), { at: r2(CHOMP + 0.3), actor: 'dog', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: r2(CHOMP + 0.32), kind: 'pop', actor: 'dog', emoji: '❗', dur: 0.45, dx: 7, dy: 8 })
    // 小偷回頭比 V
    const V = 2.2
    b.m({ at: V, actor: 'cat', do: 'flip' }, cs(V, 'show'), { at: V, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(V + 0.05), kind: 'burst', actor: 'cat', emoji: '✨', n: 4, scale: 0.7, dur: 0.45 })
    b.m(ds(2.45, 'angry'), { at: 2.45, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 2.5, kind: 'pop', actor: 'dog', emoji: '💢', dur: 0.4, dx: 7, dy: 8 })
    whistle(b, 3.0)
    b.m({ at: 3.3, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    b.m({ at: 3.45, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.25 })
    b.s(3.45, 'blip')
    b.say(0.45, '小偷來了！小偷偷了他的肉！')
    return scene({
      duration: 3.85, bg: BG,
      actors: CAST(dog('drool', DX), cat('sack', 190, { hidden: true }), { meat: { ...atChest(DX), hidden: false } }),
      ...b.out(), camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 警犬跑，跑不快！小偷好快！——他拚命跑過去（好慢、滿頭汗）；小偷咻地從他後面繞到左邊；他回頭再跑，小偷又咻地繞回右邊；
  // 他停下來喘、吐舌頭，小偷摀嘴偷笑（W1）
  run: (() => {
    const b = new Bag()
    // 跑過去：腳很忙，人很慢
    b.m(ds(0.1, 'dash'), dm(0.1, 1.2, 94, DG, { ease: 'linear' }))
    for (let at = 0.15, i = 0; at < 1.3; at = r2(at + 0.2), i++) b.f({ at, kind: 'puff', actor: 'dog', n: 2, dur: 0.3 })
    b.f({ at: 0.7, kind: 'sweat', actor: 'dog', dur: 0.7 })
    b.m(cs(0.3, 'snicker'), { at: 0.6, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 })
    // 小偷咻地繞到左邊（從他後面過去）
    const Z1 = 1.25
    b.m(cs(Z1, 'getaway'), cm(Z1, 0.3, 34, CG, { ease: 'in' }))
    b.s(Z1, 'whoosh')
    b.m(cs(r2(Z1 + 0.32), 'snicker'), { at: r2(Z1 + 0.32), actor: 'cat', do: 'flip' })
    b.f({ at: r2(Z1 + 0.32), kind: 'burst', x: 42, y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.1, dur: 0.4 })
    b.m(ds(r2(Z1 + 0.15), 'surprised'), { at: r2(Z1 + 0.15), actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    b.f({ at: r2(Z1 + 0.2), kind: 'pop', actor: 'dog', emoji: '❓', dur: 0.4, dx: 7, dy: 8 })
    // 回頭再跑
    const BACK = 1.85
    b.m({ at: BACK, actor: 'dog', do: 'flip' }, ds(BACK, 'dash'), dm(BACK, 1.45, DX, DG, { ease: 'linear' }))
    for (let at = BACK, i = 0; at < BACK + 1.45; at = r2(at + 0.2), i++) b.f({ at, kind: 'puff', actor: 'dog', n: 2, dur: 0.3 })
    // 小偷又咻地繞回右邊
    const Z2 = 3.0
    b.m(cs(Z2, 'getaway'), cm(Z2, 0.3, TX, CG, { ease: 'in' }))
    b.s(Z2, 'whoosh')
    b.m(cs(r2(Z2 + 0.32), 'snicker'), { at: r2(Z2 + 0.32), actor: 'cat', do: 'flip' })
    b.f({ at: r2(Z2 + 0.32), kind: 'burst', x: r1(TX + 10), y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.1, dur: 0.4 })
    // 喘到吐舌頭（轉回來朝右看著小偷）
    const PANT = 3.35
    b.m({ at: PANT, actor: 'dog', do: 'flip' }, ds(PANT, 'tired'), { at: PANT, actor: 'dog', do: 'squash', amount: 0.12, dur: 0.25 })
    b.f({ at: r2(PANT + 0.1), kind: 'sweat', actor: 'dog', dur: 0.9 })
    for (let at = r2(PANT + 0.35); at < 4.0; at = r2(at + 0.3)) b.m({ at, actor: 'dog', do: 'squash', amount: 0.07, dur: 0.28 })
    b.m({ at: 3.7, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 }, { at: 4.0, actor: 'cat', do: 'shake', amount: 0.8, dur: 0.2 })
    b.say(0.3, '警犬跑，跑不快！小偷好快！')
    return scene({ duration: 4.25, bg: BG, actors: CAST(dog('whistle', DX), cat('show', TX)), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是鹿！鹿跑好快！小偷不跑了！——小鹿從左邊跳進來，在他身後的空地亮相；他跳上鹿背，鹿一路衝到小偷面前急煞；
  // 他在鹿背上對著小偷吹哨子，一道聲波打到小偷，小偷毛都豎起來、雙手舉高；他跳下來敬禮，鹿跳走（E1）
  'ride:鹿': (() => {
    const b = new Bag()
    b.m({ at: 0.05, actor: 'deer', do: 'enter', from: { x: -20, y: r1(DEG - 6) }, dur: 0.01 },
      { at: 0.06, actor: 'deer', do: 'moveTo', to: { x: DEX, y: DEG }, dur: 0.35, arc: 10, ease: 'linear' })
    b.m({ at: 0.42, actor: 'deer', do: 'swap', emoji: 'prop:deer-happy' })
    b.f({ at: 0.45, kind: 'burst', actor: 'deer', emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.s(0.06, 'whoosh')
    b.m({ at: 0.8, actor: 'deer', do: 'hop', amount: 2, dur: 0.25 })
    b.m(ds(0.45, 'surprised'), { at: 0.45, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.22 })
    b.m(ds(0.85, 'happy'))
    // 跳上鹿背
    const ON = 1.1
    b.m(ds(ON, 'jump'), dm(ON, 0.35, onDeer(DEX).x, onDeer(DEX).y, { arc: 10 }))
    b.m({ at: r2(ON + 0.35), actor: 'deer', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(ON, 'boing')
    // 一路衝過去
    const GO = 1.6
    const STOP = 104
    const GDUR = 0.55
    b.m({ at: GO, actor: 'deer', do: 'swap', emoji: 'prop:deer-shock' },
      { at: GO, actor: 'deer', do: 'moveTo', to: { x: STOP, y: DEG }, dur: GDUR, ease: 'in', anticipate: 3 },
      dm(GO, GDUR, onDeer(STOP).x, onDeer(STOP).y, { ease: 'in', anticipate: 3 }))
    for (let at = GO, i = 0; at < GO + GDUR; at = r2(at + 0.12), i++) {
      b.m({ at, actor: 'deer', do: 'hop', amount: 2.5, dur: 0.11 }, { at, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.11 })
    }
    b.s(GO, 'whoosh')
    b.m(cs(r2(GO + 0.2), 'lookup'), { at: r2(GO + 0.2), actor: 'cat', do: 'hop', amount: 2, dur: 0.2 })
    // 急煞
    const BRAKE = r2(GO + GDUR)
    b.m({ at: BRAKE, actor: 'deer', do: 'swap', emoji: 'prop:deer' }, { at: BRAKE, actor: 'deer', do: 'tilt', amount: -8, dur: 0.3 },
      { at: BRAKE, actor: 'dog', do: 'tilt', amount: 12, dur: 0.3 })
    b.f({ at: BRAKE, kind: 'burst', x: r1(STOP - 16), y: 72, emoji: 'prop:dust-dash', n: 1, scale: 1.3, dur: 0.45 })
    b.s(BRAKE, 'slide')
    b.m(cs(r2(BRAKE + 0.05), 'surprised'))
    // 對著小偷吹哨子：聲波打到小偷的臉
    const BLOW = r2(BRAKE + 0.4)
    whistle(b, BLOW)
    b.f({ at: r2(BLOW + 0.05), kind: 'burst', x: r1(TX - 14), y: r1(CG - 8), emoji: 'prop:shout-wave', n: 1, scale: 0.9, dur: 0.45 })
    b.c({ at: r2(BLOW + 0.1), dur: 0.3, do: 'shake', amount: 0.5 })
    const UP = r2(BLOW + 0.15)
    b.m(cs(UP, 'freeze'), { at: UP, actor: 'cat', do: 'hop', amount: 5, dur: 0.3 })
    for (let at = r2(UP + 0.3); at < UP + 1.4; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.6, dur: 0.11 })
    // 跳下來敬禮；鹿開心地跳走
    const DOWN = r2(UP + 0.65)
    b.m(ds(DOWN, 'jump'), dm(DOWN, 0.3, EX, DG, { arc: 5 }), ds(r2(DOWN + 0.3), 'salute'))
    b.s(r2(DOWN + 0.3), 'tap')
    b.m({ at: r2(DOWN + 0.2), actor: 'deer', do: 'flip' }, { at: r2(DOWN + 0.2), actor: 'deer', do: 'swap', emoji: 'prop:deer-happy' },
      { at: r2(DOWN + 0.35), actor: 'deer', do: 'moveTo', to: { x: -30, y: DEG }, dur: 0.6, ease: 'in', arc: 6 })
    b.s(r2(DOWN + 0.35), 'whoosh')
    b.m({ at: r2(DOWN + 0.8), actor: 'dog', do: 'hop', amount: 2, dur: 0.25 })
    b.say(0.35, '是鹿！鹿跑好快！小偷不跑了！')
    return scene({ duration: r2(DOWN + 1.2), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是龜！好慢！小偷回來笑他！——烏龜爬進來，他坐上龜殼；龜一步一步好慢，他指著前面急得跳腳；小偷吹著口哨走回來，
  // 在他面前偷笑；龜嚇得縮進殼裡，他滾下來趴著；小偷走回去，龜殼咻地滑走，他爬起來（W1）
  'ride:龜': (() => {
    const b = new Bag()
    b.m({ at: 0.05, actor: 'tt', do: 'enter', from: { x: -20, y: TUG }, dur: 0.01 }, { at: 0.06, actor: 'tt', do: 'moveTo', to: { x: TU0, y: TUG }, dur: 0.45, ease: 'out' })
    b.m({ at: 0.6, actor: 'tt', do: 'hop', amount: 2, dur: 0.25 })
    b.m(ds(0.45, 'surprised'), { at: 0.45, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 }, ds(0.85, 'happy'))
    // 坐上龜殼
    const ON = 1.0
    b.m(ds(ON, 'jump'), dm(ON, 0.35, onShell(TU0).x, onShell(TU0).y, { arc: 9 }))
    b.m({ at: r2(ON + 0.35), actor: 'tt', do: 'squash', amount: 0.25, dur: 0.25 })
    b.s(r2(ON + 0.35), 'plop')
    // 一步、一步，好慢
    const GO = 1.35
    const STEP = 0.45
    let x = TU0
    for (let i = 0; i < 4; i++) {
      const at = r2(GO + i * STEP)
      x = r1(x + 2.5)
      b.m({ at, actor: 'tt', do: 'moveTo', to: { x, y: TUG }, dur: 0.35 }, dm(at, 0.35, onShell(x).x, onShell(x).y))
      b.m({ at, actor: 'tt', do: 'hop', amount: 1, dur: 0.35 })
      b.s(at, 'tap')
    }
    b.f({ at: 1.7, kind: 'sweat', actor: 'tt', dur: 1.0 })
    b.m(ds(1.6, 'point'), { at: 1.6, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ds(2.2, 'stomp'), { at: 2.2, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 }, { at: 2.5, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 })
    // 小偷吹著口哨走回來，在他面前偷笑
    const WALK = 1.7
    const NEAR = 80
    b.m(cs(WALK, 'whistle'), cm(WALK, 0.9, NEAR))
    const LAUGH = 2.7
    b.m(cs(LAUGH, 'snicker'), { at: LAUGH, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = r2(LAUGH + 0.3); at < LAUGH + 0.9; at = r2(at + 0.15)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.14 })
    b.f({ at: r2(LAUGH + 0.1), kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    b.m(ds(r2(LAUGH + 0.2), 'angry'))
    // 龜嚇得縮進殼裡，他滾下來趴著
    const HIDE = 3.4
    const SHELL_X = r1(x + 0.074 * TU)
    b.m({ at: HIDE, actor: 'tt', do: 'swap', emoji: 'prop:turtle-shell' }, { at: HIDE, actor: 'tt', do: 'moveTo', to: { x: SHELL_X, y: TUG }, dur: 0.01 },
      { at: HIDE, actor: 'tt', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(HIDE, 'plop')
    b.m(ds(r2(HIDE + 0.05), 'surprised'), dm(r2(HIDE + 0.05), 0.35, r1(x + 10), DG, { arc: 6 }), ds(r2(HIDE + 0.4), 'flat'))
    b.f({ at: r2(HIDE + 0.42), kind: 'puff', actor: 'dog', n: 4, dur: 0.4 })
    b.s(r2(HIDE + 0.4), 'bonk')
    // 小偷吹著口哨走回去；龜殼咻地滑走
    const AWAY = r2(HIDE - 0.05)
    b.m({ at: AWAY, actor: 'cat', do: 'flip' }, cs(AWAY, 'whistle'), cm(AWAY, 0.9, TX))
    b.m({ at: r2(AWAY + 0.9), actor: 'cat', do: 'flip' }, cs(r2(AWAY + 0.9), 'snicker'))
    b.m({ at: r2(HIDE + 0.7), actor: 'tt', do: 'moveTo', to: { x: -25, y: TUG }, dur: 0.3, ease: 'in' })
    b.s(r2(HIDE + 0.7), 'whoosh')
    // 他爬起來，喘
    const UP = r2(HIDE + 1.0)
    b.m(ds(UP, 'tired'), dm(UP, 0.6, DX), { at: UP, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(UP + 0.65), kind: 'sweat', actor: 'dog', dur: 0.6 })
    b.m({ at: r2(UP + 0.5), actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 })
    b.say(0.4, '是龜！好慢！小偷回來笑他！')
    return scene({ duration: r2(UP + 1.15), bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是蝶！蝶好小！他飛不起來！——小蝴蝶先在空地上方飛一下；抓著他的帽子拚命拍翅膀，他離地一點點好開心；
  // 蝴蝶沒力一鬆手，他咚地趴下，蝴蝶停在他鼻子上——哈啾！蝴蝶被噴走；他爬起來喘（W1）
  'ride:蝶': (() => {
    const b = new Bag()
    const HOV = { x: 98, y: 26 }
    b.m({ at: 0.05, actor: 'bf', do: 'enter', from: { x: 120, y: -8 }, dur: 0.01 }, { at: 0.06, actor: 'bf', do: 'moveTo', to: HOV, dur: 0.35, ease: 'out' })
    for (let at = 0.4, i = 0; at < 1.0; at = r2(at + 0.12), i++) b.m({ at, actor: 'bf', do: 'squash', amount: i % 2 ? -0.15 : 0.15, dur: 0.11 })
    b.m({ at: 0.45, actor: 'bf', do: 'hop', amount: 2, dur: 0.3 })
    b.m(ds(0.5, 'surprised'), { at: 0.5, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 })
    // 抓住帽子
    const HAT = { x: r1(DX + 1), y: r1(DG - 0.46 * D - 6) }
    const GRAB = 1.0
    b.m({ at: r2(GRAB - 0.3), actor: 'bf', do: 'moveTo', to: HAT, dur: 0.3, arc: 4 })
    b.m(ds(GRAB, 'jump'))
    // 拚命拍：他離地一點點
    const LIFT = r2(GRAB + 0.1)
    const HIGH = 6
    b.m(dm(LIFT, 0.7, DX, r1(DG - HIGH), { ease: 'out' }), { at: LIFT, actor: 'bf', do: 'moveTo', to: { x: HAT.x, y: r1(HAT.y - HIGH) }, dur: 0.7, ease: 'out' })
    for (let at = GRAB, i = 0; at < 2.0; at = r2(at + 0.08), i++) b.m({ at, actor: 'bf', do: 'squash', amount: i % 2 ? -0.18 : 0.18, dur: 0.07 })
    b.f({ at: 1.35, kind: 'sweat', actor: 'bf', dur: 0.7 })
    b.f({ at: 1.2, kind: 'burst', actor: 'dog', emoji: '✨', n: 4, scale: 0.7, dur: 0.5 })
    b.s(LIFT, 'whoosh')
    for (let at = 1.5; at < 2.0; at = r2(at + 0.1)) b.m({ at, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.09 })
    // 一鬆手：咚
    const DROP = 2.0
    b.m({ at: DROP, actor: 'bf', do: 'moveTo', to: { x: r1(HAT.x + 8), y: r1(HAT.y - 12) }, dur: 0.3, ease: 'out' })
    b.m(ds(DROP, 'surprised'), dm(DROP, 0.12, DX, DG, { ease: 'in' }), ds(r2(DROP + 0.12), 'flat'))
    b.f({ at: r2(DROP + 0.12), kind: 'puff', actor: 'dog', n: 4, dur: 0.4 })
    b.c({ at: r2(DROP + 0.12), dur: 0.25, do: 'shake', amount: 0.5 })
    b.s(r2(DROP + 0.12), 'bonk')
    // 蝴蝶停在他鼻子上（flat 的臉在圖的 u 0.3、v 0.82，翻面後在右邊）
    const NOSE = { x: r1(DX + 0.24 * D), y: r1(DG + 0.2 * D) }
    const LAND = 2.5
    b.m({ at: LAND, actor: 'bf', do: 'moveTo', to: NOSE, dur: 0.3, arc: 3 }, { at: r2(LAND + 0.3), actor: 'bf', do: 'swap', emoji: 'prop:butterfly-side' },
      { at: r2(LAND + 0.3), actor: 'bf', do: 'scaleTo', amount: 0.7, dur: 0.01 })
    b.m({ at: r2(LAND + 0.5), actor: 'dog', do: 'shake', amount: 0.6, dur: 0.3 })
    b.c(frame(r2(LAND + 0.2), 0.3, { z: 1.5, c: { x: r1(NOSE.x - 4), y: r1(NOSE.y - 12) } }), frame(3.25, 0.3, WC))
    // 哈啾！
    const ACHOO = 3.3
    b.m(ds(ACHOO, 'sneeze'), { at: ACHOO, actor: 'dog', do: 'squash', amount: -0.1, dur: 0.2 })
    b.s(ACHOO, 'achoo')
    b.m({ at: ACHOO, actor: 'bf', do: 'swap', emoji: 'prop:butterfly' }, { at: ACHOO, actor: 'bf', do: 'scaleTo', amount: r2(1 / 0.7), dur: 0.01 },
      { at: ACHOO, actor: 'bf', do: 'moveTo', to: { x: 128, y: 6 }, dur: 0.9, ease: 'out' }, { at: ACHOO, actor: 'bf', do: 'spin', times: 3, dur: 0.9, pivot: 'center' },
      { at: r2(ACHOO + 0.9), actor: 'bf', do: 'moveTo', to: { x: 175, y: -15 }, dur: 0.3, ease: 'in' }, { at: r2(ACHOO + 1.2), actor: 'bf', do: 'vanish', dur: 0.01 })
    // 小偷一直在偷笑
    b.m({ at: 1.3, actor: 'cat', do: 'hop', amount: 2, dur: 0.25 })
    b.m({ at: 2.2, actor: 'cat', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: 2.25, kind: 'pop', actor: 'cat', emoji: '😆', dur: 0.6, dx: -4, dy: -4 })
    for (let at = 2.5; at < 3.0; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.11 })
    // 爬起來喘
    const UP = 3.95
    b.m(ds(UP, 'tired'), { at: UP, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(UP + 0.1), kind: 'sweat', actor: 'dog', dur: 0.6 })
    b.m({ at: 3.9, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.35, '是蝶！蝶好小！他飛不起來！')
    return scene({ duration: 4.6, bg: BG, actors: W1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 警犬吃了肉。小偷哭了，他也好餓！——肉從小偷的布袋裡跳出來，他接住、往後跳開、一口吞下，只剩骨頭丟掉；
  // 小偷把空布袋甩掉、大哭，肚子咕嚕叫、想著肉；他冒汗、托著下巴想（W2）
  cry: (() => {
    const b = new Bag()
    // 肉從布袋跳出來
    const OUT = 0.2
    b.m({ at: OUT, actor: 'meat', do: 'enter', from: sackOf(TX), dur: 0.01 }, { at: r2(OUT + 0.01), actor: 'meat', do: 'moveTo', to: atChest(EX), dur: 0.4, arc: 14, ease: 'linear' })
    b.s(OUT, 'boing')
    b.m(ds(r2(OUT + 0.2), 'hug'))
    const CATCH = r2(OUT + 0.41)
    b.m(ds(CATCH, 'drool'), { at: CATCH, actor: 'dog', do: 'squash', amount: 0.12, dur: 0.2 })
    // 往後跳開（這是我的！）
    const HOP = r2(CATCH + 0.2)
    b.m(dm(HOP, 0.35, GX, DG, { arc: 7 }), { at: HOP, actor: 'meat', do: 'moveTo', to: atChest(GX), dur: 0.35, arc: 7 })
    // 一口吞下
    const BITE = 1.25
    b.m(ds(BITE, 'yawn'), { at: BITE, actor: 'meat', do: 'moveTo', to: atMouth(GX), dur: 0.15 })
    const GULP = 1.5
    b.m({ at: GULP, actor: 'meat', do: 'vanish', dur: 0.05 }, ds(GULP, 'full'), { at: GULP, actor: 'dog', do: 'squash', amount: 0.15, dur: 0.25 })
    b.m({ at: GULP, actor: 'bone', do: 'enter', from: atMouth(GX), dur: 0.01 })
    b.s(GULP, 'gulp')
    b.f({ at: r2(GULP + 0.05), kind: 'burst', actor: 'dog', emoji: '✨', n: 4, scale: 0.7, dur: 0.4 })
    // 骨頭丟掉
    b.m({ at: r2(GULP + 0.35), actor: 'bone', do: 'moveTo', to: { x: -10, y: 20 }, dur: 0.5, arc: 10, ease: 'linear' },
      { at: r2(GULP + 0.35), actor: 'bone', do: 'spin', times: 2, dur: 0.5, pivot: 'center' })
    b.s(r2(GULP + 0.35), 'whoosh')
    // 小偷甩掉空布袋，大哭
    b.m({ at: 0.5, actor: 'cat', do: 'tilt', amount: -8, dur: 0.3 })
    const CRY = 1.9
    b.m(cs(CRY, 'cry'), cm(CRY, 0.3, KX))
    b.m({ at: CRY, actor: 'sack', do: 'enter', from: sackOf(TX), dur: 0.01 },       { at: r2(CRY + 0.01), actor: 'sack', do: 'moveTo', to: { x: 180, y: 10 }, dur: 0.5, arc: 10, ease: 'linear' },
      { at: r2(CRY + 0.01), actor: 'sack', do: 'spin', times: 1, dur: 0.5, pivot: 'center' })
    b.s(CRY, 'whoosh')
    b.f({ at: r2(CRY + 0.3), kind: 'burst', actor: 'cat', emoji: '💦', n: 5, scale: 0.8, dur: 0.5, dy: 6 })
    for (let at = r2(CRY + 0.35); at < CRY + 0.8; at = r2(at + 0.12)) b.m({ at, actor: 'cat', do: 'shake', amount: 0.7, dur: 0.11 })
    // 肚子咕嚕叫，想著肉
    const HUNGRY = 2.9
    b.m({ at: HUNGRY, actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 }, { at: r2(HUNGRY + 0.3), actor: 'cat', do: 'squash', amount: 0.12, dur: 0.25 })
    b.s(HUNGRY, 'rumble')
    b.f({ at: r2(HUNGRY + 0.05), kind: 'bubble', actor: 'cat', emoji: 'prop:meat', scale: 1.8, dur: 1.2, dx: -8, dy: 9 })
    // 他冒汗，托著下巴想
    b.m(ds(2.5, 'surprised'), { at: 2.5, actor: 'dog', do: 'hop', amount: 2, dur: 0.22 })
    b.f({ at: 3.1, kind: 'sweat', actor: 'dog', dur: 0.7 })
    b.m(ds(3.6, 'ponder'), { at: 3.6, actor: 'dog', do: 'tilt', amount: 6, dur: 0.35 })
    b.m({ at: 4.1, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    b.say(0.4, '警犬吃了肉。小偷哭了，他也好餓！')
    return scene({ duration: 4.55, bg: BG, actors: E1(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是冰！好冷！小偷變冰了！——一大塊冰咚地掉下來；小偷開心地抱起來舔，越舔越冷、發抖、變藍，冰塊一下罩住他；
  // 警犬走過去敲敲冰塊，大笑
  'give:冰': (() => {
    const b = new Bag()
    const ICE_Y = gy(ICE)
    dropIn(b, 0.05, 'ice', ICE_Y)
    b.m(ds(0.45, 'surprised'), cs(0.45, 'surprised'), { at: 0.45, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 抱起來舔
    const HOLD = 0.8
    const HELD = { x: r1(KX - 0.4 * C), y: r1(CG + 0.2 * C) }
    b.m(cs(HOLD, 'heave'), { at: HOLD, actor: 'ice', do: 'moveTo', to: HELD, dur: 0.25, ease: 'out' })
    for (const at of [1.05, 1.25]) {
      b.m({ at, actor: 'cat', do: 'tilt', amount: -8, dur: 0.18 }, { at, actor: 'ice', do: 'shake', amount: 0.5, dur: 0.18 })
      b.s(at, 'gulp')
    }
    // 好冷：發抖、變藍
    const COLD = 1.45
    b.m(cs(COLD, 'scared'), { at: COLD, actor: 'ice', do: 'moveTo', to: { x: r1(KX - 22), y: ICE_Y }, dur: 0.2, ease: 'in' })
    b.m({ at: COLD, actor: 'cat', do: 'tint', filter: 'saturate(0.6) brightness(1.15)' })
    for (let at = COLD; at < 2.2; at = r2(at + 0.1)) b.m({ at, actor: 'cat', do: 'shake', amount: 1, dur: 0.09 })
    b.f({ at: r2(COLD + 0.05), kind: 'pop', actor: 'cat', emoji: '🥶', dur: 0.5, dx: -4, dy: 9 })
    // 冰塊一下罩住他
    const FREEZE = 2.2
    b.m({ at: FREEZE, actor: 'ice', do: 'moveTo', to: { x: KX, y: ICE_Y }, dur: 0.15, arc: 6 },
      { at: FREEZE, actor: 'ice', do: 'scaleTo', amount: 1.55, dur: 0.15 },
      { at: FREEZE, actor: 'ice', do: 'tint', filter: 'opacity(0.72)' },
      cs(FREEZE, 'surprised'), { at: FREEZE, actor: 'cat', do: 'tint', filter: 'saturate(0.4) brightness(1.2) hue-rotate(10deg)' })
    b.m({ at: r2(FREEZE + 0.15), actor: 'ice', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: r2(FREEZE + 0.15), kind: 'burst', actor: 'ice', emoji: '❄️', n: 6, scale: 0.9, dur: 0.6 })
    b.s(r2(FREEZE + 0.15), 'crack')
    // 警犬走過去敲敲，大笑
    const KNOCK = 2.9
    b.m(ds(r2(KNOCK - 0.5), 'walk'), dm(r2(KNOCK - 0.5), 0.45, 92), ds(KNOCK, 'reach'))
    for (const at of [KNOCK, r2(KNOCK + 0.25)]) {
      b.m({ at, actor: 'dog', do: 'tilt', amount: 8, dur: 0.15 }, { at, actor: 'ice', do: 'shake', amount: 0.5, dur: 0.15 })
      b.s(at, 'tap')
    }
    b.m(ds(3.5, 'laugh'), { at: 3.5, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = 3.75; at < 4.2; at = r2(at + 0.15)) b.m({ at, actor: 'dog', do: 'shake', amount: 0.6, dur: 0.14 })
    b.say(0.4, '是冰！好冷！小偷變冰了！')
    return scene({ duration: 4.3, bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是豆！小偷的屁好大，他飛上天了！——一大袋紅豆咚地掉下來；小偷舉起來倒進嘴裡，肚子咕嚕咕嚕——噗！一大團屁把他噴上天；
  // 警犬捏著鼻子；小偷從天上掉回來，坐著頭暈
  'give:豆': (() => {
    const b = new Bag()
    const BY = gy(BEAN)
    dropIn(b, 0.05, 'beans', BY)
    b.f({ at: 0.37, kind: 'burst', x: FOOD_X, y: 70, emoji: '🫘', n: 6, scale: 0.7, dur: 0.5 })
    b.m(ds(0.45, 'surprised'), cs(0.45, 'surprised'), { at: 0.45, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 舉起來倒進嘴裡
    const POUR = 0.95
    const OVER = { x: r1(KX - 6), y: r1(CG - 0.45 * C) }
    b.m(cs(POUR, 'heave'), { at: POUR, actor: 'beans', do: 'moveTo', to: OVER, dur: 0.25, ease: 'out' }, { at: POUR, actor: 'beans', do: 'rotateTo', amount: -60, dur: 0.25, pivot: 'center' })
    for (const at of [1.25, 1.45, 1.65]) {
      b.f({ at, kind: 'burst', x: r1(KX - 8), y: r1(CG - 0.2 * C), emoji: '🫘', n: 4, scale: 0.6, dur: 0.3 })
      b.m({ at, actor: 'cat', do: 'squash', amount: -0.06, dur: 0.18 })
      b.s(at, 'gulp')
    }
    b.m({ at: 1.85, actor: 'beans', do: 'moveTo', to: { x: 175, y: 10 }, dur: 0.45, arc: 8, ease: 'linear' }, { at: 1.85, actor: 'beans', do: 'spin', times: 1, dur: 0.45, pivot: 'center' })
    b.m(ds(1.3, 'giggle'))
    // 肚子咕嚕咕嚕
    const RUMBLE = 1.9
    b.m(cs(RUMBLE, 'scared'))
    for (let at = RUMBLE; at < 2.4; at = r2(at + 0.1)) b.m({ at, actor: 'cat', do: 'shake', amount: 1, dur: 0.09 })
    b.s(RUMBLE, 'rumble')
    b.f({ at: r2(RUMBLE + 0.05), kind: 'sweat', actor: 'cat', dur: 0.5 })
    // 噗！噴上天
    const FART = 2.45
    b.f({ at: FART, kind: 'burst', x: r1(KX + 12), y: 66, emoji: 'prop:fart-cloud', n: 1, scale: 2.4, dur: 1.4 })
    b.s(FART, 'deflate')
    b.c({ at: FART, dur: 0.3, do: 'shake', amount: 0.7 }, frame(r2(FART - 0.1), 0.3, WIDE))
    b.m(cs(FART, 'stung'), cm(FART, 0.6, r1(KX + 4), -40, { ease: 'in' }), { at: FART, actor: 'cat', do: 'tint', filter: '' })
    b.m({ at: FART, actor: 'cat', do: 'spin', times: 1, dur: 0.6, pivot: 'center' })
    b.s(r2(FART + 0.05), 'whoosh')
    // 屁飄過來，警犬捏著鼻子
    b.m(ds(r2(FART + 0.3), 'stinky'), { at: r2(FART + 0.3), actor: 'dog', do: 'tilt', amount: -8, dur: 0.35 })
    b.f({ at: r2(FART + 0.4), kind: 'stink', actor: 'dog', dur: 1.0 })
    b.f({ at: r2(FART + 0.7), kind: 'burst', x: r1(KX + 4), y: 8, emoji: '✨', n: 1, scale: 0.9, dur: 0.35 })
    // 掉回來，坐著頭暈
    const BACK = r2(FART + 1.1)
    b.m(cs(BACK, 'dizzy'), cm(BACK, 0.4, KX, CG, { ease: 'in' }))
    b.c({ at: r2(BACK + 0.4), dur: 0.3, do: 'shake', amount: 0.6 }, frame(r2(BACK + 0.3), 0.4, WC))
    b.s(r2(BACK + 0.4), 'bonk')
    b.f({ at: r2(BACK + 0.45), kind: 'dizzy', actor: 'cat', dur: 1.0 })
    b.m(ds(r2(BACK + 0.55), 'laugh'), { at: r2(BACK + 0.55), actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    b.say(0.4, '是豆！小偷的屁好大，他飛上天了！')
    return scene({ duration: r2(BACK + 1.25), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是飯！好多飯！小偷的肚子好大！——一大鍋白飯咚地掉下來；小偷把臉埋進鍋裡吃，飯粒亂飛，肚子越吃越大，
  // 坐下來圓得像球；警犬一推，他滾走了
  'give:飯': (() => {
    const b = new Bag()
    const RY = gy(RICE)
    dropIn(b, 0.05, 'rice', RY)
    b.f({ at: 0.4, kind: 'burst', actor: 'rice', emoji: 'prop:popcorn', n: 6, scale: 0.45, dur: 0.5 })
    b.m(ds(0.45, 'surprised'), cs(0.45, 'surprised'), { at: 0.45, actor: 'cat', do: 'hop', amount: 2, dur: 0.22 })
    // 一頭栽進鍋裡吃（頭在飯裡、腳在外面亂踢；鍋排在他後面畫，頭就藏在飯裡）
    const DIVE = 0.95
    const IN = { x: r1(FOOD_X + 2), y: 55 }
    b.m(cs(DIVE, 'flail'), cm(DIVE, 0.3, IN.x, IN.y, { arc: 8 }), { at: DIVE, actor: 'cat', do: 'rotateTo', amount: -165, dur: 0.3, pivot: 'center' })
    b.m({ at: r2(DIVE + 0.3), actor: 'rice', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(r2(DIVE + 0.3), 'plop')
    for (let at = 1.3, i = 0; at < 2.4; at = r2(at + 0.18), i++) {
      b.f({ at, kind: 'burst', x: r1(FOOD_X + 2), y: 52, emoji: 'prop:popcorn', n: 4, scale: 0.45, dur: 0.3 })
      b.m({ at, actor: 'cat', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.17, pivot: 'center' }, { at, actor: 'rice', do: 'shake', amount: 0.5, dur: 0.15 })
      if (i % 2 === 0) b.s(at, 'gulp')
    }
    // 肚子越吃越大（變寬又變大）
    for (const at of [1.5, 1.85, 2.2]) {
      b.m({ at, actor: 'cat', do: 'stretchTo', amount: 1.1, dur: 0.2, ease: 'back' }, { at, actor: 'cat', do: 'scaleTo', amount: 1.06, dur: 0.2, ease: 'back' })
    }
    b.m(ds(1.4, 'surprised'))
    // 爬出來坐下，圓滾滾的，打嗝
    const SIT = 2.5
    b.m(cs(SIT, 'dizzy'), { at: SIT, actor: 'cat', do: 'rotateTo', amount: 165, dur: 0.3, pivot: 'center' }, cm(SIT, 0.3, KX, CG, { arc: 6 }))
    b.m({ at: r2(SIT + 0.3), actor: 'cat', do: 'squash', amount: 0.15, dur: 0.25 })
    b.s(r2(SIT + 0.3), 'plop')
    for (const at of [2.95, 3.3]) {
      b.m({ at, actor: 'cat', do: 'hop', amount: 3, dur: 0.25 })
      b.s(at, 'hic')
    }
    b.m(ds(2.8, 'laugh'), { at: 2.8, actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    // 往後一倒，咕嚕咕嚕滾走了
    const ROLL = 3.65
    b.m({ at: ROLL, actor: 'cat', do: 'tilt', amount: -12, dur: 0.25 })
    b.m(cm(r2(ROLL + 0.25), 0.8, 190, CG, { ease: 'in' }), { at: r2(ROLL + 0.25), actor: 'cat', do: 'rotateTo', amount: 420, dur: 0.8, ease: 'in', pivot: 'center' })
    b.s(r2(ROLL + 0.25), 'whoosh')
    b.m({ at: r2(ROLL + 0.3), actor: 'dog', do: 'hop', amount: 3, dur: 0.25 })
    for (let at = r2(ROLL + 0.6); at < ROLL + 1.1; at = r2(at + 0.15)) b.m({ at, actor: 'dog', do: 'shake', amount: 0.6, dur: 0.14 })
    b.say(0.4, '是飯！好多飯！小偷的肚子好大！')
    return scene({ duration: r2(ROLL + 1.25), bg: BG, actors: W2(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),
}

export default scenes
