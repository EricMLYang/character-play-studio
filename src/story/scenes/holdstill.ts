import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 忍者最會忍：忍者（hero:shinobi）的第一本故事。演「忍」字面上的意思：忍住。白天暖黃的竹籬笆院子（紫色的他、奶油白的小狗都跳得出來，
// 「變黑」那段黑影襯在亮亮的院子裡才看得見），看門的小狗汪汪在他腳邊睡午覺，他站成一尊石像不走、不說話，免得把汪汪吵醒。
// 忍者說，我最會忍：他空翻跳進院子帥氣落地，拍胸口得意、金雞獨立亮相；汪汪打呼，他趕快比「噓」。
// 汪汪睡了：他深吸一口氣、全身一挺，變成石像（G 表 still）；蝴蝶停在他頭上、汪汪翻身滾到他腳邊，他一下鬥雞眼、一下嚇僵，都忍回石像（W1）。
// ＿來了（全部都要；三種忍法：蜘蛛是癢、蛙是壓、恐龍是怕；每段都有憋到臉紅發抖的 strain，東西走了再站回石像）：
//   蜘：小蜘蛛吊著一條絲垂下來，停在他鼻尖上，八隻腳一直搔（spider-tickle），他鬥雞眼（itchy）、憋紅臉、頭往後仰「啊……」又忍住；蜘蛛玩夠了咻地爬回去。
//   蛙：一隻、兩隻、三隻蛙跳上他的頭疊成蛙塔，他被壓得越來越矮（stretchTo）、憋紅臉腿一直抖，蛙塔整疊往左歪、往右歪（他跟著斜過去），三隻一起跳一下把他壓到蹲下去；最上面那隻眨眼，三隻一隻一隻跳走，他彈回原來的高度。
//   恐：咚、咚、咚，一隻大暴龍走來，他嚇得瀏海豎起來（frozen）；暴龍彎下大頭聞他、張開大嘴流口水，他憋紅臉忍住不叫；
//     再聞一下——臭！（他嚇出一身汗）暴龍吐舌頭、小短手摸不到鼻子，掉頭咚咚走掉。
// 他不能忍了：蜘蛛、蛙、暴龍一起回來，他憋到臉紅、頭往後仰——哈啾！一個超大的噴嚏把蜘蛛、蛙、暴龍全噴飛，口水噴到汪汪臉上；
//   汪汪醒了，嘟著嘴瞪他、走過來汪汪叫；他嚇一跳，趕快結手印（W2）。
// 忍者變＿了（都可以，三個結局都收在 E：他變回來坐在地上頭暈，汪汪坐在旁邊搖尾巴）：
//   豹：砰！變成戴著頭巾的小豹，吼！想把汪汪嚇回去睡——汪汪眼睛變星星、趴低「來玩嘛」，一撲把小豹撲倒、站起來舔個不停；砰！變回來全身口水，一屁股坐下頭暈。
//   星：砰！變成一顆星星，咻地飛上天掛在那裡，哭著下不來；汪汪對著天上汪汪叫、跳；星星掉下來，咚！變回來坐在地上頭暈。
//   黑：砰！變成一大塊黑影，只剩兩顆白眼睛和黃圍巾；一二三木頭人：汪汪轉頭他就踮腳溜兩步，汪汪一回頭他就定住，兩次；
//     汪汪湊到他臉前面只看見兩顆眼睛眨呀眨，站起來舔下去——好癢，他抖到忍不住，砰！變回來笑倒在地上頭暈。
// 回馬槍（汪汪在他腿上睡了！他真的不能走了！）：汪汪打一個大哈欠，爬到他腿上捲成一團睡著；他想偷偷站起來，汪汪哼一聲，他趕快坐好；
//   小蜘蛛又垂下來，停在他鼻子上。
// 聲音：落地 plop、噓 blip、蜘蛛 whoosh／blip、蛙 boing／plop、暴龍腳步 bonk＋rumble、聞 gulp、臭 deflate、噴嚏 achoo、汪 hic、變身 poof、
//   撲 whoosh、舔 bubble、飛上天 whoosh、掉下來 bonk。
//
// 站位（接戲靠這幾個數字）：忍者 size S 40，站在 NX、朝左（看著汪汪）；汪汪在 PX（睡）、PX2（W2 汪汪叫）、PXE（E 坐著），朝右（flip）。
// 汪汪的圖有兩組比例：props-45、56（puppy、puppy-bark、puppy-sit⋯）是 size P；props-60（puppy-sleep、puppy-yawn、puppy-grumpy）畫得大一號，
// 要縮成 K60 倍才一樣大（Dog 的 to() 換圖時自動補 scaleTo）。
// W1（等「＿來了」）：忍者 still，汪汪 puppy-sleep 在 PX。W2（等「忍者變＿了」）：忍者 sign，汪汪 puppy-bark 在 PX2。
// E（三個結局的結尾＝最後一頁的開頭）：忍者 dizzy，汪汪 puppy-sit 在 PXE。三個樣子的鏡頭都是 CAM。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 白天暖黃的院子（跟主角館那一段同一個院子） */
const BG = { top: '#FFD98A', bottom: '#FFF1CF', floor: '#D7AE6E', scenery: 'hills' as const }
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
/** W1、W2、E：忍者和汪汪都在（忍者佔畫面高度五成多） */
const CAM: Frame = { z: 1.4, c: { x: 80, y: 52 } }
/** 開場：連籬笆都看得到 */
const WIDE: Frame = { z: 1.15, c: { x: 84, y: 46 } }

// —— 忍者：朝左（看著汪汪）
const S = 40
const NX = 96
const NG = gy(S)
const NI = (pose: string) => `hero:shinobi/${pose}`
const ni = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'ni', emoji: NI(pose), x: NX, y: NG, size: S, ...more })
const ns = (at: number, pose: string): Move => ({ at, actor: 'ni', do: 'swap', emoji: NI(pose) })
/** 忍者圖上 (u, v) 那一點（朝左、沒有翻面） */
const onNi = (u: number, v: number, x = NX): Vec => ({ x: r1(x + (u - 0.5) * S), y: r1(NG + (v - 0.5) * S) })
/** 站著的腳底、頭頂（still 的內容在 v 0.107～0.959） */
const FEET = r1(NG + 0.459 * S)
const HEAD_H = r1((0.959 - 0.107) * S)
/** 鼻尖（still、itchy、strain 都在 u 0.43、v 0.40） */
const NOSE = onNi(0.43, 0.4)
/** 身體中心（白煙蓋這裡） */
const BODY = onNi(0.5, 0.55)
/** 一下一下發抖（每 0.2 秒一下） */
const tremble = (b: Bag, t0: number, t1: number, amount = 0.6) => {
  for (let at = t0; at < t1 - 0.1; at = r2(at + 0.2)) b.m({ at, actor: 'ni', do: 'shake', amount, dur: 0.18 })
}
/** 砰！一大團白煙蓋住換圖的那一格 */
const poof = (b: Bag, at: number, p: Vec = BODY, scale = 3.8) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.f({ at: r2(at + 0.02), kind: 'burst', x: p.x, y: p.y, emoji: '✨', n: 7, scale: 1.1, dur: 0.55 })
  b.s(at, 'poof')
}

// —— 汪汪（道具圖，不踩步伐、不做小動作：搖尾巴、小跑步自己寫）
const P = 28
/** props-60 的小狗畫得大一號：縮成這麼多倍才跟 props-45、56 一樣大 */
const K60 = 0.86
const PX = 62
const PX2 = 66
const PXE = 66
const PG = gy(P)
const FAM60 = new Set(['puppy-sleep', 'puppy-yawn', 'puppy-grumpy'])
const dogActor = (pose: string, x: number, more: Partial<Actor> = {}): Actor => ({ id: 'dog', emoji: `prop:${pose}`, x, y: PG, size: P, flip: true, ...more })
/** 換汪汪的圖：跨過兩組比例時同一刻補 scaleTo */
class Dog {
  fam: boolean
  b: Bag
  constructor(b: Bag, pose: string) {
    this.b = b
    this.fam = FAM60.has(pose)
    if (this.fam) b.m({ at: 0, actor: 'dog', do: 'scaleTo', amount: K60, dur: 0 })
  }
  to(at: number, pose: string) {
    const fam = FAM60.has(pose)
    this.b.m({ at, actor: 'dog', do: 'swap', emoji: `prop:${pose}` })
    if (fam !== this.fam) this.b.m({ at, actor: 'dog', do: 'scaleTo', amount: fam ? K60 : 1 / K60, dur: 0.01 })
    this.fam = fam
  }
}
/** 汪汪睡覺：一吸一吐、冒 Zzz */
const snore = (b: Bag, t0: number, t1: number) => {
  for (let at = t0, i = 0; at < t1 - 0.2; at = r2(at + 0.6), i++) b.m({ at, actor: 'dog', do: 'squash', amount: i % 2 ? 0.06 : -0.07, dur: 0.55 })
  for (let at = r2(t0 + 0.1); at < t1 - 0.4; at = r2(at + 1.3)) b.f({ at, kind: 'zzz', actor: 'dog', dur: 1.1, dx: 4 })
}
/** 搖尾巴（身體左右歪） */
const wag = (b: Bag, t0: number, t1: number, k = 5) => {
  for (let at = t0, i = 0; at < t1 - 0.15; at = r2(at + 0.3), i++) b.m({ at, actor: 'dog', do: 'tilt', amount: i % 2 ? -k : k, dur: 0.28 })
}
/** 小跑步：一步一跳 */
const trot = (b: Bag, at: number, x: number, dur: number) => {
  b.m({ at, actor: 'dog', do: 'moveTo', to: { x, y: PG }, dur, ease: 'out' })
  const n = Math.max(1, Math.round(dur / 0.15))
  for (let i = 0; i < n; i++) b.m({ at: r2(at + (i * dur) / n), actor: 'dog', do: 'hop', amount: 2.2, dur: r2((dur / n) * 0.95) })
}

// —— 背景：一排竹籬笆（退後一點）
const FENCE_TINT = 'saturate(0.6) brightness(1.06)'
const FENCES: Actor[] = [18, 57, 96, 135, 174].map((x, i): Actor => ({ id: `f${i}`, emoji: 'prop:bamboo-fence', x, y: gy(42), size: 42, tint: FENCE_TINT }))

// —— 小蜘蛛（props-60）：吊著一條絲，停在鼻尖上
const SPS = 10
const SPE = eff(SPS)
/** 鼻尖在 p：蜘蛛吊在鼻尖前面（臉的左邊外面，才不會蓋住鬥雞眼），右邊的腳搔著鼻子 */
const spiderAt = (p: Vec): Vec => ({ x: r1(p.x - 0.42 * SPE), y: r1(p.y + 1 - 0.07 * SPE) })
const SILK = '#5B3A1E'
/** 蜘蛛絲：從蜘蛛拉到畫面頂端外面 */
const silk = (b: Bag, t0: number, t1: number, x: number) => b.f({ at: t0, dur: r2(t1 - t0), kind: 'line', actor: 'sp', to: { x, y: -20 }, color: SILK, width: 0.5 })
const spider = (more: Partial<Actor> = {}): Actor => ({ id: 'sp', emoji: 'prop:spider', ...spiderAt(NOSE), size: SPS, float: true, pivot: 'center', hidden: true, ...more })

// —— 蛙（props-4 的 frog、frog-jump；frog-wink 要縮 0.79 倍才一樣大）
const FS = 12
const FE = eff(FS)
/** 坐著的蛙高多少（frog 的內容在 v 0.246～0.961） */
const FH = r1(0.715 * FE)
/** 蛙的底在 yb：蛙放這裡 */
const frogAt = (x: number, yb: number): Vec => ({ x, y: r1(yb - 0.461 * FE) })
/** 被壓成 k 倍寬（高變 1／k）時的頭頂 */
const headTop = (k: number) => r1(FEET - HEAD_H / k)
/** 頭頂的 x（頭在 u 0.45） */
const HEAD_X = onNi(0.45, 0).x
/** 第 i 隻蛙（0 在最下面）坐的位置：他被壓成 k 倍 */
const stackAt = (i: number, k: number, dx = 0): Vec => frogAt(r1(HEAD_X + dx * (i + 1)), r1(headTop(k) + 1.5 - i * (FH - 1.5)))
const frog = (id: string): Actor => ({ id, emoji: 'prop:frog', x: 176, y: gy(FS), size: FS, float: true, hidden: true })

// —— 蝴蝶（props 的 butterfly，正面張開翅膀；內容底在 v 0.92）：nap 那段停在他頭上
const BS = 10
const BE = eff(BS)

// —— 暴龍（props-60）：從右邊走來
const TS = 62
const TX = 126
const TG = gy(TS)
const trex = (pose = 'trex', more: Partial<Actor> = {}): Actor => ({ id: 'tx', emoji: `prop:${pose}`, x: 200, y: TG, size: TS, hidden: true, ...more })
const ts = (at: number, pose: string): Move => ({ at, actor: 'tx', do: 'swap', emoji: `prop:${pose}` })
/** 暴龍咚咚走：一步一頓、鏡頭震一下 */
const stomp = (b: Bag, t0: number, x0: number, x1: number, n: number, gap = 0.3) => {
  for (let i = 0; i < n; i++) {
    const at = r2(t0 + i * gap)
    b.m({ at, actor: 'tx', do: 'moveTo', to: { x: r1(x0 + ((x1 - x0) * (i + 1)) / n), y: TG }, dur: r2(gap - 0.05) },
      { at, actor: 'tx', do: 'hop', amount: 2.5, dur: r2(gap - 0.05) })
    b.c({ at: r2(at + gap - 0.06), dur: 0.15, do: 'shake', amount: 0.5 })
    b.s(r2(at + gap - 0.06), 'bonk')
  }
  return r2(t0 + n * gap)
}

/** 最後一頁坐著時的鼻尖（sitstill 的臉在 u 0.45、v 0.44） */
const SNOSE_END = onNi(0.45, 0.47)

/** W1：忍者站成石像，汪汪在旁邊睡 */
const W1_ACTORS = (): Actor[] => [...FENCES, dogActor('puppy-sleep', PX), ni('still')]
/** W2：汪汪醒了在叫，忍者結手印 */
const W2_ACTORS = (): Actor[] => [...FENCES, dogActor('puppy-bark', PX2), ni('sign')]

const scenes: Scenes = {
  // 忍者說，我最會忍！——汪汪在籬笆前睡午覺；他從右上角空翻跳進來，帥氣落地（land），站起來拍胸口得意（smug），
  // 金雞獨立比 V 亮相（show）；汪汪打呼一聲，他嚇一跳，趕快伸手比「噓」（wait）
  boast: (() => {
    const b = new Bag()
    new Dog(b, 'puppy-sleep')
    snore(b, 0.1, 3.6)
    // 空翻跳進來
    const LAND = 0.55
    b.m(
      { at: 0.05, actor: 'ni', do: 'enter', from: { x: 178, y: 14 }, dur: 0.5, arc: 6, ease: 'linear' },
      { at: 0.05, actor: 'ni', do: 'spin', times: 1, dur: 0.48, pivot: 'center' },
    )
    b.f({ at: LAND, kind: 'puff', actor: 'ni', n: 5, dur: 0.45 })
    b.s(0.05, 'whoosh').s(LAND, 'plop')
    // 站起來拍胸口
    b.m(ns(1.0, 'smug'), { at: 1.0, actor: 'ni', do: 'hop', amount: 3, dur: 0.25 }, { at: 1.35, actor: 'ni', do: 'tilt', amount: -6, dur: 0.3 })
    b.f({ at: 1.05, kind: 'burst', actor: 'ni', emoji: '✨', n: 5, dy: -6, scale: 0.8, dur: 0.5 })
    // 金雞獨立亮相
    b.m(ns(1.75, 'show'), { at: 1.75, actor: 'ni', do: 'hop', amount: 4, dur: 0.3 }, { at: 2.15, actor: 'ni', do: 'tilt', amount: 6, dur: 0.3 })
    b.f({ at: 1.8, kind: 'burst', actor: 'ni', emoji: '⭐', n: 5, dy: -10, scale: 0.9, dur: 0.6 })
    b.s(1.75, 'cheer')
    // 汪汪打呼一聲、翻個身；他嚇一跳，比「噓」
    b.m({ at: 2.5, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 }, { at: 2.55, actor: 'dog', do: 'tilt', amount: 8, dur: 0.3 })
    b.s(2.5, 'bubble')
    b.m(ns(2.6, 'surprised'), { at: 2.6, actor: 'ni', do: 'hop', amount: 3, dur: 0.2 })
    b.f({ at: 2.62, kind: 'pop', actor: 'ni', emoji: '❗', scale: 0.8, dur: 0.4 })
    b.m(ns(3.0, 'wait'), { at: 3.0, actor: 'ni', do: 'squash', amount: 0.08, dur: 0.2 })
    b.s(3.0, 'blip')
    b.c(frame(0.6, 0.8, CAM))
    b.say(1.0, '忍者說，我最會忍！')
    return scene({
      duration: 3.6,
      bg: BG,
      actors: [...FENCES, dogActor('puppy-sleep', PX), ni('land', { hidden: true })],
      ...b.out(),
      camera: [start(WIDE), ...b.out().camera],
    })
  })(),

  // 汪汪睡了。他不走，也不說話！——他深吸一口氣（拉高）、全身一挺，變成石像（still）；接著一件一件小事來考他：
  // 一隻蝴蝶飛來停在他頭上拍翅膀，他鬥雞眼（itchy）抖一下又忍回石像；汪汪睡夢中翻身、一路滾到他腳邊，腳掌搭到他腳上，
  // 他嚇一跳（frozen）冒一滴汗又忍回去；汪汪翻回去睡，他偷偷得意一下（smug），一挺把蝴蝶嚇飛，趕快站好（W1）
  nap: (() => {
    const b = new Bag()
    new Dog(b, 'puppy-sleep')
    snore(b, 0.0, 2.2)
    // 深吸一口氣
    b.m(ns(0.25, 'smug'), { at: 0.25, actor: 'ni', do: 'squash', amount: -0.12, dur: 0.4 })
    b.s(0.25, 'gulp')
    // 一挺：石像
    const STILL = 0.7
    b.m(ns(STILL, 'still'), { at: STILL, actor: 'ni', do: 'squash', amount: 0.1, dur: 0.18 })
    b.f({ at: r2(STILL + 0.05), kind: 'burst', actor: 'ni', emoji: '✨', n: 5, dy: -4, scale: 0.7, dur: 0.45 })
    b.s(STILL, 'clink')
    // 蝴蝶從左上飛來，停在他頭上，一直拍翅膀
    const ON = { x: r1(HEAD_X + 1), y: r1(headTop(1) - 0.42 * BE + 1.5) }
    b.m({ at: 0.85, actor: 'bf', do: 'enter', from: { x: 40, y: 8 }, arc: 8, dur: 0.55, ease: 'out' })
    for (let at = 0.85, i = 0; at < 3.6; at = r2(at + 0.15), i++) b.m({ at, actor: 'bf', do: 'squash', amount: i % 2 ? -0.1 : 0.35, dur: 0.14 })
    b.s(0.85, 'whoosh')
    // 停下來：他鬥雞眼往上看、抖一下
    b.m(ns(1.45, 'itchy'), { at: 1.45, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.3 })
    b.f({ at: 1.5, kind: 'pop', actor: 'ni', emoji: '❗', dx: 12, dy: 4, scale: 0.7, dur: 0.35 })
    // 忍回石像
    b.m(ns(1.85, 'still'), { at: 1.85, actor: 'ni', do: 'squash', amount: 0.06, dur: 0.15 })
    // 汪汪睡夢中翻身，一路滾到他腳邊，腳掌搭上來
    b.m({ at: 2.0, actor: 'dog', do: 'flip' }, { at: 2.0, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 },
      { at: 2.0, actor: 'dog', do: 'moveTo', to: { x: 76, y: PG }, dur: 0.3, ease: 'out' }, { at: 2.0, actor: 'dog', do: 'tilt', amount: 25, dur: 0.3 })
    b.s(2.0, 'bubble')
    b.m(ns(2.3, 'frozen'), { at: 2.3, actor: 'ni', do: 'hop', amount: 3, dur: 0.2 })
    b.f({ at: 2.32, kind: 'sweat', actor: 'ni', dur: 0.45 })
    tremble(b, 2.4, 2.75, 0.5)
    b.m(ns(2.75, 'strain'))
    // 汪汪翻回去，滾回原位繼續睡
    b.m({ at: 2.85, actor: 'dog', do: 'flip' }, { at: 2.85, actor: 'dog', do: 'hop', amount: 2, dur: 0.2 },
      { at: 2.85, actor: 'dog', do: 'moveTo', to: { x: PX, y: PG }, dur: 0.3, ease: 'out' }, { at: 2.85, actor: 'dog', do: 'tilt', amount: -25, dur: 0.3 })
    snore(b, 3.2, 4.0)
    // 他偷偷得意一下，一挺把蝴蝶嚇飛
    b.m(ns(3.3, 'smug'), { at: 3.3, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 })
    b.f({ at: 3.33, kind: 'pop', actor: 'ni', emoji: '😏', dx: 12, dy: 4, scale: 0.6, dur: 0.3 })
    b.m({ at: 3.3, actor: 'bf', do: 'moveTo', to: { x: 150, y: -6 }, arc: 6, dur: 0.4, ease: 'in' }, { at: 3.7, actor: 'bf', do: 'vanish', dur: 0.01 })
    // 趕快站好
    b.m(ns(3.65, 'still'), { at: 3.65, actor: 'ni', do: 'squash', amount: 0.08, dur: 0.18 })
    b.f({ at: 3.7, kind: 'sweat', actor: 'ni', dur: 0.4 })
    b.c(frame(0.8, 0.5, { z: 1.5, c: { x: 82, y: 50 } }), frame(3.4, 0.5, CAM))
    b.say(0.45, '汪汪睡了。他不走，也不說話！')
    return scene({
      duration: 4.0,
      bg: BG,
      actors: [...FENCES, dogActor('puppy-sleep', PX), ni('wait'), { id: 'bf', emoji: 'prop:butterfly', ...ON, size: BS, float: true, hidden: true }],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是蜘蛛！蜘蛛在他鼻子上！——一隻小蜘蛛吊著絲從上面垂下來，彈一彈停在他鼻尖上；他鬥雞眼（itchy），蜘蛛八隻腳一直搔（spider-tickle），
  // 他憋到臉紅發抖（strain），頭往後仰「啊……」又硬忍住，再憋一次；蜘蛛玩夠了，咻地爬回上面，他站回石像（W1）
  'come:蜘': (() => {
    const b = new Bag()
    new Dog(b, 'puppy-sleep')
    snore(b, 0.0, 3.9)
    const ON = spiderAt(NOSE)
    silk(b, 0.15, 3.3, ON.x)
    b.m(
      { at: 0.15, actor: 'sp', do: 'enter', from: { x: ON.x, y: -14 }, dur: 0.5, ease: 'out' },
      { at: 0.68, actor: 'sp', do: 'hop', amount: 2.5, dur: 0.22 },
    )
    b.s(0.15, 'whoosh')
    b.c(frame(0.2, 0.5, { z: 1.75, c: { x: 90, y: 52 } }))
    // 停在鼻尖上：鬥雞眼
    b.m(ns(0.7, 'itchy'), { at: 0.72, actor: 'ni', do: 'shake', amount: 0.3, dur: 0.3 })
    b.f({ at: 0.75, kind: 'pop', actor: 'ni', emoji: '❗', dx: 10, scale: 0.7, dur: 0.35 })
    // 八隻腳一直搔
    b.m({ at: 0.95, actor: 'sp', do: 'swap', emoji: 'prop:spider-tickle' })
    for (let at = 0.95, i = 0; at < 2.6; at = r2(at + 0.2), i++) b.m({ at, actor: 'sp', do: 'tilt', amount: i % 2 ? -16 : 16, dur: 0.18 })
    b.s(1.0, 'blip').s(1.6, 'blip').s(2.2, 'blip')
    // 憋到臉紅發抖
    b.m(ns(1.3, 'strain'))
    tremble(b, 1.3, 1.85, 0.5)
    b.f({ at: 1.35, kind: 'sweat', actor: 'ni', dur: 0.45 })
    // 頭往後仰：啊……
    b.m(ns(1.85, 'itchy'), { at: 1.85, actor: 'ni', do: 'squash', amount: -0.12, dur: 0.4 }, { at: 1.85, actor: 'ni', do: 'tilt', amount: 7, dur: 0.4 })
    b.f({ at: 1.9, kind: 'burst', x: r1(NOSE.x - 4), y: r1(NOSE.y - 1), emoji: '💨', n: 2, scale: 0.5, dur: 0.35 })
    b.s(1.85, 'gulp')
    // 硬忍住：更紅、抖得更大
    b.m(ns(2.3, 'strain'), { at: 2.3, actor: 'ni', do: 'squash', amount: 0.1, dur: 0.2 })
    tremble(b, 2.35, 2.9, 0.9)
    b.f({ at: 2.35, kind: 'burst', actor: 'ni', emoji: '💦', n: 4, dy: -2, scale: 0.6, dur: 0.45 })
    // 蜘蛛玩夠了，咻地爬回去
    b.m({ at: 2.65, actor: 'sp', do: 'swap', emoji: 'prop:spider' }, { at: 2.65, actor: 'sp', do: 'hop', amount: 2, dur: 0.18 },
      { at: 2.85, actor: 'sp', do: 'moveTo', to: { x: ON.x, y: -16 }, dur: 0.4, ease: 'in' }, { at: 3.3, actor: 'sp', do: 'vanish', dur: 0.01 })
    b.s(2.85, 'whoosh')
    // 站回石像
    b.m(ns(3.05, 'still'), { at: 3.05, actor: 'ni', do: 'squash', amount: 0.08, dur: 0.18 })
    b.f({ at: 3.1, kind: 'sweat', actor: 'ni', dur: 0.4 })
    b.c(frame(2.9, 0.5, CAM))
    b.say(0.75, '是蜘蛛！蜘蛛在他鼻子上！')
    return scene({
      duration: 3.8,
      bg: BG,
      actors: [...W1_ACTORS(), spider()],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是蛙！好多蛙在他頭上！——一隻蛙從右邊跳上他的頭，他被壓矮一截；再一隻、再一隻，疊成三層的蛙塔，他越來越矮、憋紅臉、腿一直抖，
  // 蛙塔跟著左搖右晃、蛙一隻一隻呱一下；最上面那隻眨眼，三隻從上到下一隻一隻跳走，他啵地彈回原來的高度，站回石像（W1）
  'come:蛙': (() => {
    const b = new Bag()
    new Dog(b, 'puppy-sleep')
    snore(b, 0.0, 5.0)
    const IDS = ['g1', 'g2', 'g3']
    const K = [1.12, 1.24, 1.36]
    // 第 i 隻跳上來：前面幾隻、他一起往下沉
    const land = (i: number, at: number) => {
      const id = IDS[i]
      const k = K[i]
      b.m(
        { at, actor: id, do: 'enter', from: { x: 176, y: gy(FS) }, dur: 0.01 },
        { at, actor: id, do: 'swap', emoji: 'prop:frog-jump' },
        { at: r2(at + 0.01), actor: id, do: 'moveTo', to: stackAt(i, i ? K[i - 1] : 1), arc: 14, dur: 0.38, ease: 'out' },
      )
      const hit = r2(at + 0.4)
      b.m(
        { at: hit, actor: id, do: 'swap', emoji: 'prop:frog' },
        { at: hit, actor: 'ni', do: 'stretchTo', amount: r2(k / (i ? K[i - 1] : 1)), dur: 0.12, ease: 'out' },
        ...IDS.slice(0, i + 1).map((g, j): Move => ({ at: hit, actor: g, do: 'moveTo', to: stackAt(j, k), dur: 0.12, ease: 'out' })),
        { at: hit, actor: id, do: 'squash', amount: 0.2, dur: 0.15 },
      )
      b.f({ at: hit, kind: 'burst', x: HEAD_X, y: r1(headTop(k) - 2), emoji: '💥', n: 1, scale: 0.5, dur: 0.2 })
      b.s(at, 'boing').s(hit, 'plop')
      return hit
    }
    const H1 = land(0, 0.15)
    b.c(frame(0.2, 0.6, { z: 1.3, c: { x: 88, y: 46 } }))
    b.f({ at: r2(H1 + 0.05), kind: 'pop', actor: 'ni', emoji: '❗', dx: 12, dy: 6, scale: 0.7, dur: 0.35 })
    const H2 = land(1, 0.6)
    b.m(ns(H2, 'strain'))
    tremble(b, r2(H2 + 0.1), 1.4, 0.5)
    const H3 = land(2, 1.05)
    b.f({ at: r2(H3 + 0.05), kind: 'burst', actor: 'ni', emoji: '💦', n: 4, dx: 10, dy: 10, scale: 0.6, dur: 0.45 })
    // 蛙塔往左歪、往右歪：他整個人跟著斜過去（以腳底為支點轉 deg 度），蛙塔再多偏出去一點，整疊偏出他的肩膀
    const PIV = { x: NX, y: r1(NG + 0.5 * S) }
    const lean = (v: Vec, deg: number, extra: number): Vec => {
      const a = (deg * Math.PI) / 180
      const dx = v.x - PIV.x, dy = v.y - PIV.y
      return { x: r1(PIV.x + dx * Math.cos(a) - dy * Math.sin(a) + extra), y: r1(PIV.y + dx * Math.sin(a) + dy * Math.cos(a)) }
    }
    const tower = (at: number, k: number, deg: number, dur: number, turn: number) => b.m(
      { at, actor: 'ni', do: 'rotateTo', amount: turn, dur, ease: 'out' },
      ...IDS.flatMap((g, j): Move[] => [
        { at, actor: g, do: 'moveTo', to: lean(stackAt(j, k), deg, (deg > 0 ? 3 : deg < 0 ? -3 : 0) * j), dur, ease: 'out' },
        { at, actor: g, do: 'rotateTo', amount: r1(turn * 1.3), dur, ease: 'out', pivot: 'center' },
      ]),
    )
    tremble(b, 1.5, 1.85, 0.5)
    // 最上面那隻呱一聲，整疊往左歪
    b.m({ at: 1.55, actor: 'g3', do: 'hop', amount: 2.5, dur: 0.18 })
    b.f({ at: 1.55, kind: 'pop', actor: 'g3', emoji: '🎵', dx: 6, scale: 0.6, dur: 0.3 })
    b.s(1.55, 'hic')
    tower(1.85, K[2], -20, 0.25, -20)
    b.f({ at: 1.95, kind: 'sweat', actor: 'ni', dur: 0.4 })
    b.s(1.85, 'whoosh')
    // 換邊：往右歪
    tower(2.35, K[2], 20, 0.3, 40)
    b.f({ at: 2.45, kind: 'pop', actor: 'ni', emoji: '💦', dx: -10, scale: 0.7, dur: 0.35 })
    b.s(2.35, 'whoosh')
    // 回正，三隻一起在他頭上跳一下：他被壓到蹲下去、臉更紅
    const SQ = 1.25
    tower(2.85, K[2], 0, 0.15, -20)
    const DOWN = 3.0
    b.m(...IDS.map((g): Move => ({ at: DOWN, actor: g, do: 'hop', amount: 4, dur: 0.22 })))
    const HIT = r2(DOWN + 0.22)
    b.m({ at: HIT, actor: 'ni', do: 'stretchTo', amount: SQ, dur: 0.1, ease: 'out' },
      ...IDS.map((g, j): Move => ({ at: HIT, actor: g, do: 'moveTo', to: stackAt(j, r2(K[2] * SQ)), dur: 0.1 })))
    b.f({ at: HIT, kind: 'burst', x: HEAD_X, y: r1(headTop(K[2] * SQ) - 2), emoji: '💥', n: 1, scale: 0.6, dur: 0.25 })
    b.f({ at: r2(HIT + 0.05), kind: 'burst', actor: 'ni', emoji: '💦', n: 5, dy: 4, scale: 0.6, dur: 0.45 })
    b.c({ at: HIT, dur: 0.2, do: 'shake', amount: 0.6 })
    b.s(DOWN, 'boing').s(HIT, 'bonk')
    tremble(b, r2(HIT + 0.1), 3.65, 0.9)
    // 最上面那隻眨眼（frog-wink 縮 0.79 倍才一樣大）
    b.m({ at: 3.4, actor: 'g3', do: 'swap', emoji: 'prop:frog-wink' }, { at: 3.4, actor: 'g3', do: 'scaleTo', amount: 0.79, dur: 0.01 },
      { at: 3.4, actor: 'g3', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 3.42, kind: 'pop', actor: 'g3', emoji: '😉', dx: 6, scale: 0.6, dur: 0.3 })
    // 一隻一隻跳走，他一節一節彈回來
    const OFF = [[3.65, 'g3', 2], [3.85, 'g2', 1], [4.05, 'g1', 0]] as const
    for (const [at, id, j] of OFF) {
      const k = j ? K[j - 1] : 1
      const from = j === 2 ? r2(K[2] * SQ) : K[j]
      b.m(
        { at, actor: id, do: 'swap', emoji: 'prop:frog-jump' },
        ...(id === 'g3' ? [{ at, actor: id, do: 'scaleTo', amount: 1 / 0.79, dur: 0.01 } as Move] : []),
        { at, actor: id, do: 'moveTo', to: { x: 186, y: r1(30 + 8 * j) }, arc: 10, dur: 0.4, ease: 'in' },
        { at: r2(at + 0.42), actor: id, do: 'vanish', dur: 0.01 },
        { at, actor: 'ni', do: 'stretchTo', amount: r2(k / from), dur: 0.12, ease: 'back' },
        ...IDS.slice(0, j).map((g, i): Move => ({ at, actor: g, do: 'moveTo', to: stackAt(i, k), dur: 0.12, ease: 'back' })),
      )
      b.s(at, 'boing')
    }
    b.m(ns(4.2, 'still'), { at: 4.2, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 4.25, kind: 'sweat', actor: 'ni', dur: 0.4 })
    b.c(frame(3.95, 0.5, CAM))
    b.say(0.85, '是蛙！好多蛙在他頭上！')
    return scene({
      duration: 4.85,
      bg: BG,
      actors: [...W1_ACTORS(), ...IDS.map(frog)],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是恐龍！恐龍來聞他！——咚、咚、咚，一隻大暴龍從右邊走來，他嚇得瀏海豎起來（frozen）；暴龍彎下大頭聞他（trex-sniff，吸氣把他的汗吸過去），
  // 再張開大嘴流口水（trex-gape），他憋紅了臉忍住不叫（strain）；暴龍再聞一下——臭！（他嚇出一身汗）吐舌頭往後仰、小短手摸不到鼻子（trex-yuck），
  // 轉身咚咚走掉；他站回石像（W1）
  'come:恐': (() => {
    const b = new Bag()
    new Dog(b, 'puppy-sleep')
    snore(b, 0.0, 4.9)
    // 咚咚咚走來
    b.m({ at: 0.1, actor: 'tx', do: 'enter', from: { x: 190, y: TG }, dur: 0.01 })
    const ARR = stomp(b, 0.12, 190, TX, 3, 0.28)
    b.c(frame(0.1, 0.5, { z: 1.25, c: { x: 104, y: 47 } }))
    b.m(ns(0.4, 'frozen'), { at: 0.4, actor: 'ni', do: 'hop', amount: 2, dur: 0.15 })
    b.f({ at: 0.45, kind: 'burst', actor: 'ni', emoji: '💦', n: 3, dy: -4, scale: 0.55, dur: 0.4 })
    tremble(b, 0.6, 1.2, 0.35)
    // 彎下大頭聞他
    const SNIFF = r2(ARR + 0.05)
    b.m(ts(SNIFF, 'trex-sniff'), { at: SNIFF, actor: 'tx', do: 'moveTo', to: { x: TX - 4, y: TG }, dur: 0.2 })
    for (const at of [1.2, 1.55]) {
      b.m({ at, actor: 'tx', do: 'squash', amount: -0.05, dur: 0.25 }, { at, actor: 'ni', do: 'moveTo', to: { x: NX + 1.5, y: NG }, dur: 0.12 },
        { at: r2(at + 0.15), actor: 'ni', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.12 })
      b.f({ at, kind: 'blow', actor: 'ni', dx: 6, dy: 4, to: { x: 114, y: 62 }, n: 3, scale: 0.6, dur: 0.3 })
      b.s(at, 'gulp')
    }
    // 張開大嘴流口水：他憋紅了臉忍住不叫
    const GAPE = 1.95
    b.m(ts(GAPE, 'trex-gape'), { at: GAPE, actor: 'tx', do: 'moveTo', to: { x: TX - 6, y: TG }, dur: 0.15 }, { at: GAPE, actor: 'tx', do: 'hop', amount: 2, dur: 0.2 },
      ns(r2(GAPE + 0.1), 'strain'))
    tremble(b, r2(GAPE + 0.15), 2.75, 0.9)
    b.f({ at: r2(GAPE + 0.15), kind: 'burst', actor: 'ni', emoji: '💦', n: 5, dy: -2, scale: 0.65, dur: 0.45 })
    b.c({ at: GAPE, dur: 0.3, do: 'punch', amount: 0.06, to: { x: 100, y: 50 } })
    b.s(GAPE, 'rumble')
    // 再聞一下——臭！
    b.m(ts(2.75, 'trex-sniff'), { at: 2.75, actor: 'tx', do: 'squash', amount: -0.06, dur: 0.25 }, ns(2.75, 'frozen'))
    b.s(2.75, 'gulp')
    const YUCK = 3.1
    b.m(ts(YUCK, 'trex-yuck'), { at: YUCK, actor: 'tx', do: 'moveTo', to: { x: TX + 6, y: TG }, dur: 0.2, ease: 'out' })
    for (const [i, at] of [3.2, 3.4].entries()) b.m({ at, actor: 'tx', do: 'tilt', amount: i % 2 ? -6 : 6, dur: 0.18 })
    b.f({ at: 2.95, kind: 'stink', actor: 'ni', dur: 0.9 }, { at: YUCK, kind: 'pop', actor: 'tx', emoji: '💢', dx: -6, scale: 0.8, dur: 0.4 })
    b.s(YUCK, 'deflate')
    // 轉身咚咚走掉
    b.m(ts(3.6, 'trex'), { at: 3.6, actor: 'tx', do: 'flip' })
    stomp(b, 3.65, TX + 6, 196, 3, 0.25)
    b.m({ at: 4.45, actor: 'tx', do: 'vanish', dur: 0.01 })
    // 站回石像
    b.m(ns(4.0, 'still'), { at: 4.0, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 4.05, kind: 'sweat', actor: 'ni', dur: 0.4 })
    b.c(frame(3.9, 0.5, CAM))
    b.say(1.05, '是恐龍！恐龍來聞他！')
    return scene({
      duration: 4.7,
      bg: BG,
      actors: [...W1_ACTORS(), trex()],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 他不能忍了！汪汪起來了！——蜘蛛垂到鼻子上、兩隻蛙跳上頭、暴龍從右邊探頭聞，三個一起來；他憋到臉紅發抖，頭往後仰——
  // 哈啾！超大的噴嚏把蜘蛛、蛙、暴龍全噴飛，口水噴到汪汪身上；汪汪醒了，嘟著嘴瞪他（puppy-grumpy）、走過來汪汪叫；
  // 他嚇一跳、害怕，趕快結手印（W2）
  burst: (() => {
    const b = new Bag()
    const dog = new Dog(b, 'puppy-sleep')
    snore(b, 0.0, 1.8)
    const ON = spiderAt(NOSE)
    // 三個一起來
    silk(b, 0.1, 1.75, ON.x)
    b.m({ at: 0.1, actor: 'sp', do: 'enter', from: { x: ON.x, y: -14 }, dur: 0.35, ease: 'out' }, { at: 0.45, actor: 'sp', do: 'swap', emoji: 'prop:spider-tickle' })
    for (let at = 0.5, i = 0; at < 1.6; at = r2(at + 0.2), i++) b.m({ at, actor: 'sp', do: 'tilt', amount: i % 2 ? -16 : 16, dur: 0.18 })
    b.m(ns(0.45, 'itchy'))
    b.s(0.1, 'whoosh')
    const K = [1.12, 1.24]
    for (const [i, at] of [0.3, 0.55].entries()) {
      const id = `g${i + 1}`
      const hit = r2(at + 0.35)
      b.m(
        { at, actor: id, do: 'enter', from: { x: 176, y: gy(FS) }, dur: 0.01 },
        { at, actor: id, do: 'swap', emoji: 'prop:frog-jump' },
        { at: r2(at + 0.01), actor: id, do: 'moveTo', to: stackAt(i, i ? K[0] : 1), arc: 12, dur: 0.33, ease: 'out' },
        { at: hit, actor: id, do: 'swap', emoji: 'prop:frog' },
        { at: hit, actor: 'ni', do: 'stretchTo', amount: r2(K[i] / (i ? K[0] : 1)), dur: 0.1 },
        ...['g1', 'g2'].slice(0, i + 1).map((g, j): Move => ({ at: hit, actor: g, do: 'moveTo', to: stackAt(j, K[i]), dur: 0.1 })),
      )
      b.s(hit, 'plop')
    }
    b.m({ at: 0.5, actor: 'tx', do: 'enter', from: { x: 196, y: TG }, dur: 0.01 }, { at: 0.51, actor: 'tx', do: 'moveTo', to: { x: TX - 2, y: TG }, dur: 0.4, ease: 'out' })
    b.c({ at: 0.9, dur: 0.2, do: 'shake', amount: 0.6 })
    b.s(0.9, 'bonk')
    b.c(frame(0.2, 0.5, { z: 1.25, c: { x: 100, y: 46 } }))
    // 憋到臉紅發抖
    b.m(ns(0.95, 'strain'))
    tremble(b, 1.0, 1.4, 1.0)
    b.f({ at: 1.0, kind: 'burst', actor: 'ni', emoji: '💦', n: 5, dy: 8, scale: 0.65, dur: 0.45 })
    // 頭往後仰……
    b.m(ns(1.4, 'itchy'), { at: 1.4, actor: 'ni', do: 'tilt', amount: 9, dur: 0.3 }, { at: 1.4, actor: 'ni', do: 'squash', amount: -0.1, dur: 0.3 })
    b.s(1.4, 'gulp')
    // 哈啾！全噴飛
    const ACHOO = 1.7
    b.m(
      ns(ACHOO, 'achoo'),
      { at: ACHOO, actor: 'ni', do: 'stretchTo', amount: r2(1 / K[1]), dur: 0.12, ease: 'back' },
      { at: ACHOO, actor: 'sp', do: 'moveTo', to: { x: 40, y: -20 }, dur: 0.4, ease: 'out' }, { at: ACHOO, actor: 'sp', do: 'spin', times: 2, dur: 0.4 },
      { at: ACHOO, actor: 'g1', do: 'moveTo', to: { x: 150, y: -12 }, dur: 0.45, ease: 'out' }, { at: ACHOO, actor: 'g1', do: 'spin', times: 2, dur: 0.45 },
      { at: ACHOO, actor: 'g2', do: 'moveTo', to: { x: 120, y: -24 }, dur: 0.45, ease: 'out' }, { at: ACHOO, actor: 'g2', do: 'spin', times: -2, dur: 0.45 },
      ts(ACHOO, 'trex-yuck'), { at: ACHOO, actor: 'tx', do: 'moveTo', to: { x: 205, y: TG }, dur: 0.45, ease: 'in' }, { at: ACHOO, actor: 'tx', do: 'tilt', amount: 20, dur: 0.45 },
      ...['sp', 'g1', 'g2', 'tx'].map((id): Move => ({ at: 2.2, actor: id, do: 'vanish', dur: 0.01 })),
    )
    b.f({ at: ACHOO, kind: 'blow', actor: 'ni', dx: -8, dy: 2, to: { x: PX + 4, y: 64 }, n: 5, scale: 1.0, dur: 0.45 })
    b.c({ at: ACHOO, dur: 0.35, do: 'shake', amount: 1.3 }, frame(1.75, 0.5, CAM))
    b.s(ACHOO, 'achoo')
    // 汪汪醒了：嘟著嘴瞪他
    const WAKE = 1.95
    dog.to(WAKE, 'puppy-grumpy')
    b.m({ at: WAKE, actor: 'dog', do: 'hop', amount: 4, dur: 0.25 })
    b.f({ at: WAKE, kind: 'burst', actor: 'dog', emoji: '💦', n: 4, scale: 0.6, dur: 0.4 }, { at: 2.25, kind: 'pop', actor: 'dog', emoji: '💢', dx: 4, scale: 0.8, dur: 0.45 })
    b.m(ns(2.1, 'surprised'), { at: 2.1, actor: 'ni', do: 'tilt', amount: 0, dur: 0.1 }, { at: 2.1, actor: 'ni', do: 'hop', amount: 3, dur: 0.2 })
    // 走過來，汪汪叫
    trot(b, 2.45, PX2, 0.3)
    dog.to(2.85, 'puppy-bark')
    for (const at of [2.85, 3.15]) { b.m({ at, actor: 'dog', do: 'hop', amount: 3, dur: 0.18 }); b.s(at, 'hic') }
    b.f({ at: 2.9, kind: 'pop', actor: 'dog', emoji: '💢', dx: 4, scale: 0.8, dur: 0.4 })
    b.m(ns(2.9, 'scared'), { at: 2.9, actor: 'ni', do: 'moveTo', to: { x: NX + 3, y: NG }, dur: 0.15 }, { at: 3.1, actor: 'ni', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.2 })
    tremble(b, 2.95, 3.4, 0.5)
    // 趕快結手印
    b.m(ns(3.45, 'sign'), { at: 3.45, actor: 'ni', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 3.5, kind: 'pop', actor: 'ni', emoji: '💡', dx: 8, scale: 0.7, dur: 0.4 })
    b.s(3.45, 'blip')
    b.say(0.75, '他不能忍了！汪汪起來了！')
    return scene({
      duration: 4.0,
      bg: BG,
      actors: [...W1_ACTORS(), spider(), frog('g1'), frog('g2'), trex('trex-sniff')],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是豹！汪汪不怕，跳上來玩！——他用力一結手印，砰！變成戴著頭巾的小豹，舉爪往前一撲：吼！想把汪汪嚇回去睡——
  // 汪汪一點都不怕，眼睛變星星流口水，趴低「來玩嘛」，一撲把小豹撲倒（四腳朝天），站起來舔個不停，小豹癢得亂踢；
  // 砰！變回來全身口水（slobber），甩一甩，一屁股坐下頭暈；汪汪坐回旁邊搖尾巴（E）
  'hide:豹': (() => {
    const b = new Bag()
    const dog = new Dog(b, 'puppy-bark')
    // 結手印——砰！
    b.m({ at: 0.0, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.3 })
    const POOF = 0.3
    poof(b, POOF)
    b.m(ns(r2(POOF + 0.1), 'leopard'))
    b.c({ at: POOF, dur: 0.3, do: 'shake', amount: 0.7 })
    // 吼！
    const ROAR = 0.8
    b.m({ at: ROAR, actor: 'ni', do: 'squash', amount: -0.1, dur: 0.15 }, { at: r2(ROAR + 0.15), actor: 'ni', do: 'moveTo', to: { x: NX - 5, y: NG }, dur: 0.15, ease: 'out' },
      { at: r2(ROAR + 0.15), actor: 'ni', do: 'hop', amount: 3, dur: 0.2 })
    b.f({ at: r2(ROAR + 0.2), kind: 'blow', actor: 'ni', dx: -10, to: { x: PX2 + 6, y: 60 }, n: 4, scale: 0.8, dur: 0.4 })
    b.c({ at: r2(ROAR + 0.2), dur: 0.25, do: 'punch', amount: 0.05, to: { x: NX - 8, y: 58 } })
    b.s(r2(ROAR + 0.15), 'rumble')
    // 汪汪一點都不怕：眼睛變星星
    dog.to(1.35, 'puppy-drool')
    b.m({ at: 1.35, actor: 'dog', do: 'hop', amount: 4, dur: 0.25 })
    b.f({ at: 1.4, kind: 'burst', actor: 'dog', emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    wag(b, 1.6, 2.0, 6)
    b.m({ at: 1.6, actor: 'ni', do: 'tilt', amount: -6, dur: 0.3 })
    b.f({ at: 1.65, kind: 'pop', actor: 'ni', emoji: '❓', dx: 8, scale: 0.75, dur: 0.4 })
    // 趴低「來玩嘛」——一撲
    dog.to(2.0, 'puppy-bow')
    b.m({ at: 2.0, actor: 'dog', do: 'squash', amount: 0.12, dur: 0.2 }, { at: 2.15, actor: 'dog', do: 'tilt', amount: 6, dur: 0.12 })
    const POUNCE = 2.35
    dog.to(POUNCE, 'puppy-run')
    b.m({ at: POUNCE, actor: 'dog', do: 'moveTo', to: { x: 75, y: PG }, arc: 10, dur: 0.25, ease: 'out' })
    b.s(POUNCE, 'whoosh')
    // 小豹被撲倒，四腳朝天
    const HIT = 2.6
    b.m({ at: HIT, actor: 'ni', do: 'rotateTo', amount: 90, dur: 0.2, ease: 'out', pivot: 'center' }, { at: HIT, actor: 'ni', do: 'moveTo', to: { x: NX + 3, y: NG }, dur: 0.2 })
    b.f({ at: HIT, kind: 'burst', x: NX - 8, y: 62, emoji: '💥', n: 1, scale: 0.7, dur: 0.25 })
    b.c({ at: HIT, dur: 0.25, do: 'shake', amount: 0.8 })
    b.s(HIT, 'bonk')
    // 站起來舔個不停；小豹癢得亂踢
    dog.to(2.85, 'puppy-lick')
    for (const [i, at] of [2.85, 3.05, 3.25, 3.45, 3.65].entries()) {
      b.m({ at, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.18 }, { at, actor: 'ni', do: 'shake', amount: 0.6, dur: 0.18 })
      if (i % 2 === 0) b.s(at, 'bubble')
    }
    b.f({ at: 2.9, kind: 'burst', x: NX - 2, y: 60, emoji: '💦', n: 5, scale: 0.7, dur: 0.5 }, { at: 3.35, kind: 'burst', x: NX, y: 58, emoji: '💕', n: 4, scale: 0.6, dur: 0.5 })
    // 砰！變回來全身口水
    const BACK = 3.9
    poof(b, BACK, { x: NX, y: 62 }, 3.2)
    b.m(ns(r2(BACK + 0.1), 'slobber'), { at: r2(BACK + 0.1), actor: 'ni', do: 'rotateTo', amount: -90, dur: 0.01, pivot: 'center' }, { at: r2(BACK + 0.1), actor: 'ni', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.01 })
    dog.to(BACK, 'puppy-sit')
    b.m({ at: BACK, actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, arc: 6, dur: 0.3 })
    // 甩一甩，一屁股坐下頭暈（E）
    b.m({ at: 4.2, actor: 'ni', do: 'shake', amount: 1.0, dur: 0.35 })
    b.f({ at: 4.25, kind: 'burst', actor: 'ni', emoji: '💦', n: 6, scale: 0.7, dur: 0.45 })
    b.s(4.2, 'splash')
    b.m(ns(4.6, 'dizzy'))
    b.f({ at: 4.65, kind: 'dizzy', actor: 'ni', dur: 0.8 })
    b.s(4.6, 'plop')
    wag(b, 4.4, 5.3, 5)
    b.say(0.6, '是豹！汪汪不怕，跳上來玩！')
    return scene({
      duration: 5.3,
      bg: BG,
      actors: W2_ACTORS(),
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是星！他飛到天上，下不來了！——他用力一結手印，砰！變成一顆星星，咻地飛上天，掛在天上（鏡頭先退到看得到天和地）；
  // 他哭著扭來扭去下不來，汪汪對著天上汪汪叫、跳；星星一鬆，掉下來咚！砰！變回來坐在地上頭暈；汪汪跑過來坐好搖尾巴（E）
  'hide:星': (() => {
    const b = new Bag()
    const dog = new Dog(b, 'puppy-bark')
    b.m({ at: 0.0, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.3 })
    const POOF = 0.3
    poof(b, POOF)
    b.m(ns(r2(POOF + 0.1), 'star'))
    b.c({ at: POOF, dur: 0.3, do: 'shake', amount: 0.7 }, frame(0.5, 0.5, { z: 1.12, c: { x: 84, y: 46 } }))
    // 咻！飛上天
    const UP = 0.9
    const SKY: Vec = { x: 92, y: 24 }
    b.m({ at: r2(UP - 0.15), actor: 'ni', do: 'squash', amount: 0.12, dur: 0.15 },
      { at: UP, actor: 'ni', do: 'moveTo', to: SKY, dur: 0.45, ease: 'out' }, { at: UP, actor: 'ni', do: 'spin', times: 1, dur: 0.45, pivot: 'center' })
    b.f({ at: r2(UP + 0.4), kind: 'burst', x: SKY.x, y: 14, emoji: '✨', n: 6, scale: 0.9, dur: 0.5 })
    b.s(UP, 'whoosh')
    // 掛在天上，哭著扭來扭去
    for (const [i, at] of [1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.3].entries()) b.m({ at, actor: 'ni', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.28, pivot: 'center' })
    b.f({ at: 1.6, kind: 'burst', x: SKY.x, y: 14, emoji: '💧', n: 4, scale: 0.6, dur: 0.5 }, { at: 2.6, kind: 'burst', x: SKY.x, y: 14, emoji: '💧', n: 4, scale: 0.6, dur: 0.5 })
    // 想下來：往下掉一截又被彈回天上
    b.m({ at: 2.2, actor: 'ni', do: 'moveTo', to: { x: SKY.x, y: SKY.y + 14 }, dur: 0.3, ease: 'out' }, { at: 2.7, actor: 'ni', do: 'moveTo', to: SKY, dur: 0.3, ease: 'back' })
    b.s(2.7, 'boing')
    // 汪汪對著天上叫、跳
    b.m({ at: 1.2, actor: 'dog', do: 'tilt', amount: -18, dur: 0.3 })
    for (const at of [1.5, 1.9, 2.3, 2.8, 3.2]) { b.m({ at, actor: 'dog', do: 'hop', amount: 5, dur: 0.25 }); b.s(at, 'hic') }
    b.f({ at: 2.0, kind: 'pop', actor: 'dog', emoji: '❗', dx: 4, scale: 0.7, dur: 0.4 })
    // 一鬆，掉下來咚！
    const FALL = 3.6
    b.m({ at: FALL, actor: 'ni', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.35, ease: 'in' }, { at: FALL, actor: 'ni', do: 'spin', times: -1, dur: 0.35, pivot: 'center' })
    b.s(FALL, 'whoosh')
    const THUD = r2(FALL + 0.35)
    b.c({ at: THUD, dur: 0.3, do: 'shake', amount: 1.1 }, frame(THUD, 0.4, CAM))
    b.s(THUD, 'bonk')
    dog.to(THUD, 'puppy-shock')
    b.m({ at: THUD, actor: 'dog', do: 'hop', amount: 4, dur: 0.25 }, { at: THUD, actor: 'dog', do: 'tilt', amount: 0, dur: 0.1 })
    // 砰！變回來坐在地上頭暈（E）
    const BACK = r2(THUD + 0.1)
    poof(b, BACK, { x: NX, y: 64 }, 3.0)
    b.m(ns(r2(BACK + 0.1), 'dizzy'))
    b.f({ at: r2(BACK + 0.3), kind: 'dizzy', actor: 'ni', dur: 0.8 })
    dog.to(4.45, 'puppy-sit')
    trot(b, 4.45, PXE, 0.15)
    wag(b, 4.65, 5.3, 5)
    b.say(0.6, '是星！他飛到天上，下不來了！')
    return scene({
      duration: 5.3,
      bg: BG,
      actors: W2_ACTORS(),
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 是黑！汪汪只看見他的眼！——他用力一結手印，砰！變成一大塊黑影，只剩兩顆白眼睛和黃圍巾，得意地想偷溜（一二三木頭人）：
  // 汪汪轉頭聞地上，黑影踮腳往右溜兩步；汪汪一回頭，他立刻挺直定住（❗、冒汗）；再溜一次、再定住——
  // 汪汪走過來，鼻子湊到他臉前面，只看見兩顆白眼睛眨呀眨（鏡頭推近）；汪汪站起來對著眼睛舔下去，他抖到破功，
  // 砰！變回來笑倒，坐在地上頭暈；汪汪坐回旁邊搖尾巴（E）
  'hide:黑': (() => {
    const b = new Bag()
    const dog = new Dog(b, 'puppy-bark')
    b.m({ at: 0.0, actor: 'ni', do: 'shake', amount: 0.5, dur: 0.3 })
    const POOF = 0.3
    poof(b, POOF)
    b.m(ns(r2(POOF + 0.1), 'black'))
    b.c({ at: POOF, dur: 0.3, do: 'shake', amount: 0.7 })
    b.f({ at: 0.75, kind: 'pop', actor: 'ni', emoji: '😎', dx: 12, scale: 0.7, dur: 0.35 })
    // 汪汪轉頭往左聞地上
    const away = (at: number) => {
      dog.to(at, 'puppy-sniff')
      b.m({ at, actor: 'dog', do: 'flip' }, { at, actor: 'dog', do: 'hop', amount: 1.5, dur: 0.18 })
      b.s(at, 'tap')
    }
    // 汪汪一回頭：他立刻挺直定住
    const look = (at: number) => {
      dog.to(at, 'puppy-bark')
      b.m({ at, actor: 'dog', do: 'flip' }, { at, actor: 'dog', do: 'hop', amount: 3, dur: 0.2 }, { at: r2(at + 0.05), actor: 'dog', do: 'tilt', amount: -14, dur: 0.4 })
      b.f({ at: r2(at + 0.05), kind: 'pop', actor: 'dog', emoji: '❓', dx: 4, scale: 0.7, dur: 0.4 })
      b.s(at, 'hic')
    }
    // 踮腳往右溜兩步（身體往前傾，一步一小跳）
    let nx = NX
    const sneak = (at: number) => {
      b.m({ at, actor: 'ni', do: 'rotateTo', amount: 12, dur: 0.12 })
      for (const k of [0, 1]) {
        const t = r2(at + 0.12 + k * 0.22)
        nx = r1(nx + 5)
        b.m({ at: t, actor: 'ni', do: 'moveTo', to: { x: nx, y: NG }, dur: 0.2 }, { at: t, actor: 'ni', do: 'hop', amount: 3, dur: 0.2 })
        b.s(t, 'tap')
      }
    }
    const freeze = (at: number) => {
      b.m({ at, actor: 'ni', do: 'rotateTo', amount: -12, dur: 0.06 }, { at, actor: 'ni', do: 'squash', amount: -0.1, dur: 0.15 })
      b.f({ at, kind: 'pop', actor: 'ni', emoji: '❗', dx: 12, dy: 2, scale: 0.75, dur: 0.35 }, { at: r2(at + 0.1), kind: 'sweat', actor: 'ni', dur: 0.4 })
      b.s(at, 'blip')
    }
    away(0.95)
    sneak(1.05)
    look(1.55)
    freeze(1.55)
    away(2.0)
    sneak(2.1)
    look(2.6)
    freeze(2.6)
    // 汪汪走過來，鼻子湊到他臉前面：只看見兩顆白眼睛
    const DX = r1(nx - 18)
    dog.to(2.95, 'puppy-sniff')
    for (const [k, at] of [2.95, 3.15].entries()) {
      b.m({ at, actor: 'dog', do: 'moveTo', to: { x: r1(PX2 + ((DX - PX2) * (k + 1)) / 2), y: PG }, dur: 0.18 }, { at, actor: 'dog', do: 'hop', amount: 1.5, dur: 0.18 })
      b.s(at, 'tap')
    }
    b.c(frame(2.95, 0.4, { z: 1.85, c: { x: r1(nx - 10), y: 50 } }))
    dog.to(3.35, 'puppy-sit')
    b.m({ at: 3.4, actor: 'dog', do: 'tilt', amount: -12, dur: 0.4 })
    // 眼睛眨呀眨、左瞄右瞄
    b.m({ at: 3.45, actor: 'ni', do: 'flip' }, { at: 3.45, actor: 'ni', do: 'squash', amount: 0.06, dur: 0.12 },
      { at: 3.75, actor: 'ni', do: 'flip' }, { at: 3.75, actor: 'ni', do: 'squash', amount: 0.06, dur: 0.12 })
    b.s(3.45, 'blip').s(3.75, 'blip')
    b.f({ at: 3.5, kind: 'sweat', actor: 'ni', dur: 0.45 })
    // 站起來對著眼睛舔下去
    dog.to(4.0, 'puppy-lick')
    b.m({ at: 4.0, actor: 'dog', do: 'moveTo', to: { x: r1(DX + 5), y: PG }, dur: 0.15 })
    for (const at of [4.05, 4.25]) {
      b.m({ at, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.18 }, { at, actor: 'ni', do: 'shake', amount: 1, dur: 0.18 })
      b.s(at, 'bubble')
    }
    b.f({ at: 4.1, kind: 'burst', x: r1(nx - 4), y: 50, emoji: '💦', n: 4, scale: 0.6, dur: 0.4 }, { at: 4.3, kind: 'pop', actor: 'ni', emoji: '😆', dx: 12, scale: 0.75, dur: 0.35 })
    // 砰！變回來笑倒（回到原位）
    const BACK = 4.5
    poof(b, BACK, { x: r1((nx + NX) / 2), y: BODY.y })
    b.m(ns(r2(BACK + 0.1), 'laugh'), { at: r2(BACK + 0.1), actor: 'ni', do: 'moveTo', to: { x: NX, y: NG }, dur: 0.2 })
    dog.to(r2(BACK + 0.1), 'puppy-sit')
    b.m({ at: r2(BACK + 0.1), actor: 'dog', do: 'moveTo', to: { x: PXE, y: PG }, arc: 5, dur: 0.3 })
    b.s(r2(BACK + 0.15), 'cheer')
    b.c(frame(BACK, 0.4, CAM))
    b.m(ns(4.95, 'dizzy'))
    b.f({ at: 5.0, kind: 'dizzy', actor: 'ni', dur: 0.6 })
    b.s(4.95, 'plop')
    // 頭暈：頭晃來晃去
    for (const [k, at] of [5.0, 5.25].entries()) b.m({ at, actor: 'ni', do: 'tilt', amount: k ? -7 : 7, dur: 0.25 })
    wag(b, 4.9, 5.65, 5)
    b.say(2.6, '是黑！汪汪只看見他的眼！')
    return scene({
      duration: 5.65,
      bg: BG,
      actors: W2_ACTORS(),
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),

  // 汪汪在他腿上睡了！他真的不能走了！——他甩甩頭坐好（sitstill）；汪汪打一個大哈欠，走過來爬到他腿上，捲成一團睡著（Zzz）；
  // 他想偷偷站起來，汪汪哼一聲瞪他，他趕快坐回去冒汗；小蜘蛛又吊著絲垂下來，停在他鼻子上——他抖著忍住
  end: (() => {
    const b = new Bag()
    const dog = new Dog(b, 'puppy-sit')
    // 甩甩頭坐好
    b.m({ at: 0.1, actor: 'ni', do: 'tilt', amount: 8, dur: 0.2 }, { at: 0.3, actor: 'ni', do: 'tilt', amount: -8, dur: 0.2 }, ns(0.5, 'sitstill'))
    // 汪汪打哈欠
    dog.to(0.4, 'puppy-yawn')
    b.m({ at: 0.4, actor: 'dog', do: 'squash', amount: -0.08, dur: 0.4 })
    b.s(0.4, 'deflate')
    // 爬到他腿上，捲成一團睡著
    /** 汪汪趴的地方：他往前伸直的腿上（腿在圖的 u 0.18～0.45），身體才不會擋到他的臉 */
    const LAP: Vec = { x: 79, y: PG }
    const SLEEP = 1.3
    b.m({ at: 0.95, actor: 'dog', do: 'moveTo', to: { x: LAP.x, y: r1(PG - 0.5) }, arc: 8, dur: 0.35 })
    dog.to(SLEEP, 'puppy-sleep')
    b.m({ at: SLEEP, actor: 'dog', do: 'squash', amount: 0.1, dur: 0.2 })
    b.f({ at: 1.4, kind: 'burst', actor: 'dog', emoji: '💕', n: 3, scale: 0.6, dur: 0.5 })
    b.s(SLEEP, 'plop')
    snore(b, 1.6, 5.4)
    b.m({ at: 1.5, actor: 'ni', do: 'squash', amount: 0.06, dur: 0.2 })
    b.f({ at: 1.55, kind: 'sweat', actor: 'ni', dur: 0.45 })
    b.c(frame(0.9, 0.5, { z: 1.6, c: { x: 86, y: 55 } }))
    // 想偷偷站起來：汪汪哼一聲瞪他，他趕快坐回去
    b.m(ns(2.3, 'surprised'), { at: 2.3, actor: 'ni', do: 'hop', amount: 2.5, dur: 0.2 }, { at: 2.3, actor: 'dog', do: 'hop', amount: 2.5, dur: 0.2 })
    b.m({ at: 2.55, actor: 'dog', do: 'squash', amount: -0.1, dur: 0.2 }, { at: 2.55, actor: 'dog', do: 'tilt', amount: -8, dur: 0.3 })
    b.f({ at: 2.6, kind: 'pop', actor: 'dog', emoji: '💢', dx: -6, scale: 0.7, dur: 0.4 })
    b.s(2.55, 'hic')
    b.m(ns(2.75, 'sitstill'), { at: 2.75, actor: 'ni', do: 'squash', amount: 0.08, dur: 0.2 })
    b.f({ at: 2.8, kind: 'burst', actor: 'ni', emoji: '💦', n: 3, dy: -2, scale: 0.55, dur: 0.4 })
    // 小蜘蛛又垂下來，停在他鼻子上
    const ON = spiderAt(SNOSE_END)
    silk(b, 3.5, 5.4, ON.x)
    b.m({ at: 3.5, actor: 'sp', do: 'enter', from: { x: ON.x, y: -14 }, dur: 0.5, ease: 'out' }, { at: 4.05, actor: 'sp', do: 'hop', amount: 2, dur: 0.2 },
      { at: 4.3, actor: 'sp', do: 'swap', emoji: 'prop:spider-tickle' })
    for (let at = 4.3, i = 0; at < 5.3; at = r2(at + 0.2), i++) b.m({ at, actor: 'sp', do: 'tilt', amount: i % 2 ? -16 : 16, dur: 0.18 })
    b.s(3.5, 'whoosh')
    b.f({ at: 4.05, kind: 'pop', actor: 'ni', emoji: '❗', dx: 12, scale: 0.75, dur: 0.4 })
    tremble(b, 4.3, 5.4, 0.6)
    b.f({ at: 4.5, kind: 'sweat', actor: 'ni', dur: 0.6 })
    b.say(1.3, '汪汪在他腿上睡了！他真的不能走了！')
    return scene({
      duration: 5.4,
      bg: BG,
      // 汪汪要趴在他腿上：畫在他前面
      actors: [...FENCES, ni('dizzy'), dogActor('puppy-sit', PXE), spider({ ...spiderAt(SNOSE_END) })],
      ...b.out(),
      camera: [start(CAM), ...b.out().camera],
    })
  })(),
}

export default scenes
