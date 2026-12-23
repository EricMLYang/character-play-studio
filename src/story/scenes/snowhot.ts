import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 雪人好熱：雪人（hero:snowy）的第一本故事。藍天綠草地（白色的雪人要襯在有顏色的背景上），太陽從左上角跑進來、越照越大，
// 雪人熱到冒汗、一滴一滴往下滴，一縮一縮地變小；他急著找涼的地方跳進去。
// 太陽來了：雪人在草地上開心地蹦，日公公咻地從左上角飛進來，越變越大、漲紅臉使勁照；雪人抬頭指著它，開始冒汗搧風。
// 他變小了：鏡頭定住（太陽當比例尺），雪人啵、啵、啵一階一階縮小（腳下的水窪越來越大）；紅鐵桶沒跟著縮，滑下來蓋住眼睛，他頂起來桶子才縮好；
//   鏡頭這時才推近，急得左看右看，最後熱得搧風（W1）。
// 雪人跳到＿裡（有目標；東西都在他右邊一秒內出現）：
//   冰：一大堆冰塊嘩啦掉下來，他一頭鑽進去，抱著冰塊一縮一縮的冰塊、自己一節一節長回原來的大小；跳回來，轉身對著太陽深吸一口氣吹一口冷風，太陽嚇得逃出畫面（E0）。
//   茶：一大杯冒熱氣的茶掉下來，他以為是澡盆，跳進去泡——舒服地搖頭晃腦一秒，然後冒汗、往下沉，噗一團蒸氣，只剩一顆頭頂著桶子漂在茶上大叫；
//     頭像瓶蓋一樣啵一聲彈出杯子、落在原地，抖一抖，噗一團煙長回快融化的樣子；杯子滑走（回到 W1）。
//   河：一條河啵一聲出現，他跳進去，撲通！凍成一塊扁扁的浮冰往右漂；一條魚跳起來咬走他的紅蘿蔔鼻子，他大哭，撲過去跟魚拔河（魚拖著浮冰滑過去、他扯回來，兩次），魚甩飛、鼻子彈回臉上；
//     一個大浪把他打回岸上，噗一團煙長回快融化的樣子；河和浪不見了（回到 W1）。
// 大家來了：小豬（hero:pig）從左邊、楊捷睿（hero:yang）從右邊，一人捧著一顆雪球跑來，輪流啪地拍在他身上（好涼）；
//   再各變出一顆大雪球舉高，雪人張開雙手等著（W2）。
// 雪人變＿了（都可以，三個結局都收在 E：雪人原本的大小站在中間、小豬和楊捷睿站回原位）：
//   高：兩個人一顆接一顆把雪球往他底下丟，雪人一節一節被頂高，一朵雲飄到他頭旁邊，一隻燕子停在他手套上；他低頭往下看，搖搖晃晃——整疊倒了，雪球滾出畫面，他咚一聲落回地上。
//   短：楊捷睿用力一丟，把他下面那顆身體打飛了，只剩一顆矮矮圓圓的雪球掉在地上；他一滾就停不下來，滾過去撞楊捷睿、滾回來小豬跳開，
//     那顆被打飛的身體自己滾回來，他跳上去，又疊回兩顆。
//   灰：小豬手上的雪球變成灰灰的，丟過去噗一大團灰，雪人整個灰灰的、一直咳；石頭人（hero:golem）跑來以為找到石頭朋友，一把抱住搖一搖；
//     灰弄得石頭人鼻子好癢，一個大噴嚏把雪人身上的灰全噴掉，雪人又白了；石頭人不好意思地走掉。
// 回馬槍（太陽來了！雪人有傘，不怕了！）：太陽又從左上角衝回來，大家嚇一跳；雪人眨眨眼，從背後拿出一把傘撐起來（G 表 holdup）；
//   太陽漲紅了臉使勁照，越照越大，雪人只是轉轉傘；太陽照到冒汗、嚇一跳，溜出畫面，雪人撐著傘跳起來，大家大笑。
// 聲音：太陽咻 whoosh、變小 deflate、水 splash、冰塊 clink、長大 boing、吹 whoosh、茶杯 plop、頭彈出來 boing、噗 poof、魚 gulp、浪 rumble、
//   雪球 plop、整疊倒 rumble、滾 slide、灰 poof、咳 hic、噴嚏 achoo、傘 poof。
//
// 站位（接戲靠這幾個數字）：雪人一律寫 size S 44（34 以上引擎不放大），變小用 scaleTo 縮成 K2 倍（畫出來 29，比小豬、楊捷睿還矮一點）；他站在 SX 80。
// 縮小過的 y 跟原本一樣（縮放以腳底為準），所以變小的那幾段一開始先補一個 0 秒的 scaleTo（small()），接戲的位置、大小才對得上。
// W1（等「雪人跳到＿裡了」）：小小的雪人擺 hot、朝右（flip），腳下一攤水窪；太陽在左上角 SUN（鏡頭 W1C 框不到它）。
// E0（冰演完＝大家來了的開頭）：雪人 S 擺 show、朝左；太陽逃出畫面（hidden，背景才不會自己畫一顆）。
// W2（等「雪人變＿了」）：雪人 S 擺 chill（張開雙手等雪）；小豬 PX、楊捷睿 YX 各舉著一顆雪球（lift）。
// E（三個結局的結尾＝最後一頁的開頭）：雪人 S 擺 happy、朝左；小豬、楊捷睿 laugh，手上沒有雪球。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 大晴天：鮮藍的天、綠草地（白色的雪人在藍天、綠地前面都看得清楚） */
const BG = { top: '#2F8FE6', bottom: '#8FD0F7', floor: '#5DB947', scenery: 'hills' as const }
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
/** 太陽和雪人都在（雪人佔畫面高度快五成） */
const WIDE: Frame = { z: 1.15, c: { x: 78, y: 48 } }
/** W1：小小的雪人在左一點，右邊留給跳進去的東西；左上角的太陽框不到 */
const W1C: Frame = { z: 1.6, c: { x: 93, y: 54 } }
/** 東西出現在右邊：雪人和那個東西都在 */
const OPT: Frame = { z: 1.5, c: { x: 103, y: 52 } }
/** W2／E：雪人在中間，小豬、楊捷睿在兩邊 */
const W2C: Frame = { z: 1.3, c: { x: 80, y: 48 } }

// —— 雪人
const S = 44
/** 變小以後是原本的幾倍 */
const K2 = 0.66
/** 變小以後畫出來多大 */
const E2 = r1(S * K2)
const SX = 80
const SN = (pose: string) => `hero:snowy/${pose}`
const sn = (pose: string, size = S, more: Partial<Actor> = {}): Actor => ({ id: 'sn', emoji: SN(pose), x: SX, y: gy(size), size, ...more })
const ss = (at: number, pose: string): Move => ({ at, actor: 'sn', do: 'swap', emoji: SN(pose) })
/** 雪人圖上 (u, v) 那一點（朝右時 flip） */
const onSn = (u: number, v: number, size: number, x = SX, y = gy(size), flip = false): Vec => {
  const e = eff(size)
  return { x: r1(x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(y + (v - 0.5) * e) }
}

// —— 太陽（日公公，props-32）：左上角
const SUN: Vec = { x: 26, y: 31 }
const SUN_S = 36
const sun = (pose = 'hot', more: Partial<Actor> = {}): Actor => ({ id: 'sun', emoji: `prop:sun-${pose}`, ...SUN, size: SUN_S, float: true, pivot: 'center', ...more })
const sunSwap = (at: number, pose: string): Move => ({ at, actor: 'sun', do: 'swap', emoji: `prop:sun-${pose}` })
/** 太陽一下一下使勁照（脹大、光芒閃） */
const glare = (b: Bag, t0: number, t1: number, gap = 0.5) => {
  for (let at = t0; at < t1 - 0.2; at = r2(at + gap)) b.m({ at, actor: 'sun', do: 'squash', amount: -0.1, dur: r2(gap - 0.05) })
}

// —— 水窪（變小時滴的水）：畫在雪人後面
const PS = 24
const PUD: Actor = { id: 'pud', emoji: 'prop:puddle', x: SX, y: gy(PS), size: PS }

/** W1：小小的雪人朝右熱到搧風、腳下一攤水；太陽在左上角 */
const W1_ACTORS = (): Actor[] => [sun(), PUD, sn('hot', S, { flip: true })]
/** 變小的那幾段一開始：0 秒縮成 K2 倍 */
const small = (b: Bag) => b.m({ at: 0, actor: 'sn', do: 'scaleTo', amount: K2, dur: 0 })
/** W1 等著的樣子：一直冒汗、搧一搧 */
const sweaty = (b: Bag, t0: number, t1: number) => {
  b.f({ at: t0, kind: 'sweat', actor: 'sn', dur: Math.min(0.6, r2(t1 - t0)) })
  b.m({ at: r2(t0 + 0.1), actor: 'sn', do: 'tilt', amount: -6, dur: 0.3 })
}
/** 噗一團煙（蓋住換圖的那一格） */
const poof = (b: Bag, at: number, p: Vec, scale = 2.2) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
}

// —— 朋友：小豬在左（朝右）、楊捷睿在右（朝左）；舉著的雪球在頭上
const FS = 26
const FG = gy(FS)
const PX = 40
const YX = 120
const pig = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'pig', emoji: `hero:pig/${pose}`, x: PX, y: FG, size: FS, flip: true, ...more })
const yang = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: `hero:yang/${pose}`, x: YX, y: FG, size: FS, ...more })
const ps = (at: number, pose: string): Move => ({ at, actor: 'pig', do: 'swap', emoji: `hero:pig/${pose}` })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: `hero:yang/${pose}` })
/** 舉在頭上的雪球 */
const BS = 11
/** lift（雙手舉高）的手在圖的 v 0.084：雪球放在手上面 */
const held = (x: number): Vec => ({ x, y: r1(77 - 0.836 * eff(FS) - 0.42 * eff(BS)) })
const ball = (id: string, p: Vec, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:snowball', ...p, size: BS, float: true, pivot: 'center', ...more })

/** W2：兩個人舉著雪球，雪人張開雙手等著 */
const W2_ACTORS = (): Actor[] => [
  sun('hot', { hidden: true }),
  pig('lift'), yang('lift'),
  sn('chill'),
  ball('pb', held(PX)), ball('yb', held(YX)),
]
/** E：三個結局的結尾 */
const E_ACTORS = (): Actor[] => [sun('hot', { hidden: true }), pig('laugh'), yang('laugh'), sn('happy')]

const scenes: Scenes = {
  // 太陽來了！好大的太陽！——雪人在草地上開心地蹦；日公公咻地從左上角飛進來，一邊轉一邊停在左上角，笑一笑——
  // 然後漲紅了臉、越變越大使勁照；雪人抬頭指著它嚇一跳，開始冒汗搧風
  sun: (() => {
    const b = new Bag()
    b.m(
      { at: 0.1, actor: 'sn', do: 'hop', amount: 3, dur: 0.3 },
      { at: 0.45, actor: 'sn', do: 'hop', amount: 2, dur: 0.25 },
    )
    b.f({ at: 0.1, kind: 'burst', actor: 'sn', emoji: '❄️', n: 4, scale: 0.6, dur: 0.6 })
    // 咻！太陽飛進來
    b.m(
      { at: 0.35, actor: 'sun', do: 'enter', from: { x: -20, y: -18 }, dur: 0.45, ease: 'out' },
      { at: 0.35, actor: 'sun', do: 'spin', times: 1, dur: 0.45 },
      { at: 0.85, actor: 'sun', do: 'hop', amount: 2, dur: 0.25 },
    )
    b.s(0.35, 'whoosh')
    // 雪人抬頭看，指著它
    b.m(ss(0.75, 'surprised'), { at: 0.75, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 0.8, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.9, dur: 0.4 })
    b.m(ss(1.2, 'point'), { at: 1.2, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 好大的太陽：漲紅臉、越變越大
    const BIG = 1.6
    b.m(
      sunSwap(BIG, 'hot'),
      { at: BIG, actor: 'sun', do: 'scaleTo', amount: 1.25, dur: 0.45, ease: 'back' },
      { at: r2(BIG + 0.5), actor: 'sun', do: 'shake', amount: 0.8, dur: 0.45 },
      { at: 2.7, actor: 'sun', do: 'scaleTo', amount: 1 / 1.25, dur: 0.35 },
    )
    b.f({ at: BIG, kind: 'burst', actor: 'sun', emoji: '✨', n: 6, scale: 0.9, dur: 0.6 })
    b.c({ at: BIG, dur: 0.3, do: 'shake', amount: 0.6 })
    b.s(BIG, 'rumble')
    // 雪人被照得往後一縮，開始冒汗、軟軟地垂下來、搧風
    b.m(
      ss(2.1, 'hot'),
      { at: 2.1, actor: 'sn', do: 'moveTo', to: { x: SX + 3, y: gy(S) }, dur: 0.2, ease: 'out' },
      { at: 2.5, actor: 'sn', do: 'squash', amount: 0.14, dur: 0.35 },
      { at: 2.5, actor: 'sn', do: 'tilt', amount: 9, dur: 0.35 },
      { at: 2.95, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.25 },
      { at: 2.95, actor: 'sn', do: 'tilt', amount: -9, dur: 0.35 },
    )
    b.f({ at: 2.15, kind: 'sweat', actor: 'sn', dur: 0.6 }, { at: 2.95, kind: 'burst', actor: 'sn', emoji: '💦', n: 3, scale: 0.6, dur: 0.45 })
    glare(b, 3.0, 3.5)
    b.say(0.8, '太陽來了！好大的太陽！')
    return scene({
      duration: 3.5,
      bg: BG,
      actors: [sun('happy', { hidden: true }), sn('happy')],
      ...b.out(),
      camera: [start(WIDE), ...b.out().camera],
    })
  })(),

  // 雪人好熱，他變小了！——太陽一下一下使勁照；鏡頭定住不動（太陽和他都在畫面裡），他滴汗，啵、啵、啵一階一階縮小，每縮一下停一頓，腳下的水窪越來越大；
  // 可是紅鐵桶沒跟著縮，一節一節往下滑，最後整個蓋住他的眼睛；他看不見、東倒西歪，用手把桶子頂起來——桶子這才「啵」地縮成剛好的大小戴回去；
  // 鏡頭這時才推近，他急得左看、右看，最後朝右熱得搧風（W1）
  hot: (() => {
    const b = new Bag()
    glare(b, 0.1, 3.0)
    // 縮的時候鏡頭定住（太陽整顆都在，當比例尺）
    b.c(frame(0.1, 0.4, { z: 1.3, c: { x: 68, y: 48 } }))
    b.f({ at: 0.15, kind: 'sweat', actor: 'sn', dur: 0.5 })
    b.m({ at: 0.15, actor: 'sn', do: 'tilt', amount: 6, dur: 0.25 }, { at: 0.4, actor: 'sn', do: 'tilt', amount: 0, dur: 0.2 })
    /** 縮一下是原本的幾倍（三下乘起來是 K2） */
    const K = r2(K2 ** (1 / 3))
    /** 紅鐵桶（hot 姿勢的桶子在圖的 u 0.555、v 0.33）：k 是縮過幾下時身上那個桶子的中心 */
    const capAt = (k: number, dy = 0): Vec => {
      const e = S * K ** k
      return { x: r1(SX + 0.055 * e), y: r1(77 - (0.92 - 0.33) * e + dy) }
    }
    const STEP = [0.6, 1.1, 1.6]
    STEP.forEach((at, i) => {
      b.m(
        { at, actor: 'sn', do: 'scaleTo', amount: K, dur: 0.12, ease: 'out' },
        { at, actor: 'sn', do: 'squash', amount: 0.18, dur: 0.22 },
        // 桶子沒跟著縮：一節一節往下滑，第三下蓋住眼睛
        { at, actor: 'cap', do: 'moveTo', to: capAt(i + 1, [0.8, 2, 3.4][i]), dur: 0.18, ease: 'in' },
        ...(i === 0
          ? [{ at, actor: 'cap', do: 'pop', dur: 0.01 }, { at, actor: 'cap', do: 'tilt', amount: 12, dur: 0 }, { at: r2(at + 0.2), actor: 'cap', do: 'tilt', amount: 0, dur: 0.2 }, { at, actor: 'pud', do: 'pop', dur: 0.15 }, { at, actor: 'pud', do: 'scaleTo', amount: 0.64, dur: 0 }] as Move[]
          : [{ at, actor: 'pud', do: 'scaleTo', amount: 1.25, dur: 0.15 }] as Move[]),
      )
      b.f({ at, kind: 'burst', x: SX, y: 72, emoji: '💧', n: 4, scale: 0.6, dur: 0.4 })
      b.s(at, 'deflate')
    })
    // 眼睛被桶子蓋住：東倒西歪
    b.m(
      { at: 1.85, actor: 'sn', do: 'tilt', amount: -10, dur: 0.2 }, { at: 1.85, actor: 'cap', do: 'tilt', amount: -10, dur: 0.2 },
      { at: 1.85, actor: 'sn', do: 'moveTo', to: { x: SX - 5, y: gy(S) }, dur: 0.2 },
      { at: 2.05, actor: 'sn', do: 'tilt', amount: 10, dur: 0.2 }, { at: 2.05, actor: 'cap', do: 'tilt', amount: 10, dur: 0.2 },
      { at: 2.05, actor: 'sn', do: 'moveTo', to: { x: SX + 4, y: gy(S) }, dur: 0.2 },
      { at: 2.25, actor: 'sn', do: 'tilt', amount: 0, dur: 0.15 }, { at: 2.25, actor: 'cap', do: 'tilt', amount: 0, dur: 0.15 },
      { at: 2.25, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.15 },
    )
    // cap 跟著他左右晃
    b.m(
      { at: 1.86, actor: 'cap', do: 'moveTo', to: { x: r1(capAt(3).x - 5), y: capAt(3, 3.4).y }, dur: 0.19 },
      { at: 2.05, actor: 'cap', do: 'moveTo', to: { x: r1(capAt(3).x + 4), y: capAt(3, 3.4).y }, dur: 0.2 },
      { at: 2.25, actor: 'cap', do: 'moveTo', to: capAt(3, 3.4), dur: 0.15 },
    )
    b.f({ at: 1.9, kind: 'pop', x: SX, y: 46, emoji: '❓', scale: 0.8, dur: 0.45 })
    b.s(1.85, 'bonk')
    // 用手把桶子頂起來——啵！桶子縮成剛好戴回去
    const UP = 2.45
    b.m(
      ss(UP, 'holdup'),
      { at: UP, actor: 'cap', do: 'moveTo', to: capAt(3, -9), dur: 0.2, ease: 'out' },
      { at: r2(UP + 0.3), actor: 'cap', do: 'moveTo', to: capAt(3), dur: 0.12, ease: 'in' },
      { at: r2(UP + 0.3), actor: 'cap', do: 'scaleTo', amount: K2, dur: 0.12 },
      ss(r2(UP + 0.42), 'surprised'),
      { at: r2(UP + 0.42), actor: 'cap', do: 'vanish', dur: 0.01 },
      { at: r2(UP + 0.42), actor: 'sn', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.f({ at: r2(UP + 0.38), kind: 'burst', x: capAt(3).x, y: capAt(3).y, emoji: '✨', n: 5, scale: 0.6, dur: 0.4 })
    b.s(r2(UP + 0.3), 'blip')
    // 鏡頭這時才推近；急得左看、右看
    b.c(frame(3.0, 0.6, W1C))
    b.m(
      ss(3.1, 'panic'),
      { at: 3.1, actor: 'sn', do: 'hop', amount: 3, dur: 0.2 },
      { at: 3.3, actor: 'sn', do: 'flip' },
      { at: 3.3, actor: 'sn', do: 'hop', amount: 3, dur: 0.2 },
      { at: 3.5, actor: 'sn', do: 'flip' },
      { at: 3.5, actor: 'sn', do: 'hop', amount: 3, dur: 0.2 },
      { at: 3.7, actor: 'sn', do: 'flip' },
      { at: 3.7, actor: 'sn', do: 'hop', amount: 3, dur: 0.2 },
    )
    b.f({ at: 3.15, kind: 'burst', actor: 'sn', emoji: '💦', n: 4, scale: 0.6, dur: 0.45 })
    b.s(3.1, 'boing')
    // 熱得搧風（W1）
    b.m(ss(3.95, 'hot'))
    sweaty(b, 4.0, 4.65)
    b.say(0.4, '雪人好熱，他變小了！')
    return scene({
      duration: 4.65,
      bg: BG,
      actors: [
        sun(), { ...PUD, hidden: true }, sn('hot'),
        { id: 'cap', emoji: 'prop:snowy-bucket', ...capAt(0), size: 11, float: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(WIDE), ...b.out().camera],
    })
  })(),

  // 是冰！雪人變大了！——嘩啦！三大塊冰從天上掉在他右邊；他眼睛一亮，跳進冰堆裡，抱著冰塊（G 表 hug）：冰塊一縮，他就長一節，
  // 冰塊越抱越小、不見了，他長回原來的大小；跳回原地，轉身對著太陽深吸一口氣，呼——一口冷風，太陽凍得發抖、嚇得逃出畫面；他比讚（E0）
  'jump:冰': (() => {
    const b = new Bag()
    small(b)
    /** 三塊冰圍在他前面（左、右、中間低一點），他的頭和手露在冰上面 */
    const ICE: [string, number, Vec][] = [['i1', 13, { x: 99, y: gy(13) }], ['i2', 13, { x: 123, y: gy(13) }], ['i3', 11, { x: 111, y: gy(11) }]]
    ICE.forEach(([id], i) => {
      const at = r2(0.15 + 0.13 * i)
      b.m({ at, actor: id, do: 'drop', dur: 0.4 })
      b.s(r2(at + 0.3), 'clink')
    })
    b.c(frame(0.15, 0.5, OPT))
    b.c({ at: 0.45, dur: 0.2, do: 'shake', amount: 0.5 })
    // 眼睛一亮：是冰！
    b.m(ss(0.6, 'surprised'), { at: 0.6, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, ss(0.85, 'happy'), { at: 0.85, actor: 'sn', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 0.6, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.35 })
    // 跳進冰堆裡
    const IN: Vec = { x: 111, y: gy(S) }
    b.m(
      { at: 1.05, actor: 'sn', do: 'moveTo', to: IN, arc: 16, dur: 0.4 },
      ss(1.45, 'hug'),
      { at: 1.45, actor: 'pud', do: 'vanish', dur: 0.3 },
      ...ICE.map(([id]): Move => ({ at: 1.45, actor: id, do: 'shake', amount: 0.5, dur: 0.25 })),
    )
    b.f({ at: 1.45, kind: 'burst', x: IN.x, y: 52, emoji: '❄️', n: 6, scale: 0.9, dur: 0.6 }, { at: 1.5, kind: 'burst', x: SX, y: 72, emoji: '❄️', n: 3, scale: 0.6, dur: 0.5 })
    b.s(1.45, 'clink')
    b.c(frame(1.3, 0.5, { z: 1.8, c: { x: 110, y: 56 } }))
    // 抱著冰塊一節一節長大，冰塊一縮一縮
    const GROW = [[1.95, 0.82 / K2], [2.45, 1 / 0.82]] as const
    GROW.forEach(([at, k], i) => {
      b.m(
        { at, actor: 'sn', do: 'scaleTo', amount: k, dur: 0.25, ease: 'back' },
        ...ICE.map(([id]): Move => (i === 0 ? { at, actor: id, do: 'scaleTo', amount: 0.6, dur: 0.25 } : { at, actor: id, do: 'vanish', dur: 0.25 })),
      )
      b.f({ at, kind: 'burst', x: IN.x, y: 46 - 6 * i, emoji: '❄️', n: 5, scale: 0.8, dur: 0.5 })
      b.s(at, 'boing')
    })
    b.m(ss(2.45, 'chill'), { at: 2.75, actor: 'sn', do: 'tilt', amount: -6, dur: 0.3 })
    // 跳回原地，轉身對著太陽
    b.m(ss(3.05, 'happy'), { at: 3.05, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, arc: 10, dur: 0.4 })
    b.c(frame(2.85, 0.6, WIDE))
    b.m({ at: 3.55, actor: 'sn', do: 'flip' }, ss(3.55, 'angry'), { at: 3.55, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    // 深吸一口氣，呼——
    const BLOW = 4.25
    b.m(
      ss(3.85, 'inhale'),
      { at: 3.85, actor: 'sn', do: 'scaleTo', amount: 1.08, dur: 0.3, ease: 'out' },
      { at: 3.9, actor: 'sn', do: 'shake', amount: 0.3, dur: 0.3 },
      ss(BLOW, 'blow'),
      { at: BLOW, actor: 'sn', do: 'scaleTo', amount: 1 / 1.08, dur: 0.2, ease: 'out' },
    )
    b.f({ at: BLOW, kind: 'blow', x: 64, y: 50, to: { x: SUN.x + 6, y: SUN.y + 2 }, n: 5, scale: 1.2, dur: 0.45 })
    b.s(3.85, 'gulp').s(BLOW, 'whoosh')
    // 太陽凍得發抖，嚇得逃走
    b.m(
      sunSwap(r2(BLOW + 0.3), 'shock'),
      { at: r2(BLOW + 0.3), actor: 'sun', do: 'shake', amount: 1, dur: 0.45 },
      { at: 5.0, actor: 'sun', do: 'moveTo', to: { x: -24, y: -22 }, dur: 0.4, ease: 'in' },
      { at: 5.0, actor: 'sun', do: 'spin', times: -1, dur: 0.4 },
      { at: 5.45, actor: 'sun', do: 'vanish', dur: 0.01 },
    )
    b.f({ at: r2(BLOW + 0.3), kind: 'burst', actor: 'sun', emoji: '❄️', n: 5, scale: 0.7, dur: 0.6 }, { at: 4.75, kind: 'sweat', actor: 'sun', dur: 0.4 })
    b.s(5.0, 'whoosh')
    // 看太陽發抖，捧腹大笑；比讚（E0）
    b.m(ss(4.7, 'laugh'), { at: 4.7, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, { at: 4.95, actor: 'sn', do: 'tilt', amount: 8, dur: 0.25 })
    b.m(ss(5.25, 'show'), { at: 5.25, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 }, { at: 5.55, actor: 'sn', do: 'tilt', amount: -6, dur: 0.25 })
    b.f({ at: 5.3, kind: 'burst', actor: 'sn', emoji: '✨', n: 6, scale: 0.8, dur: 0.6 })
    b.say(1.5, '是冰！雪人變大了！')
    return scene({
      duration: 5.9,
      bg: BG,
      actors: [
        ...W1_ACTORS(),
        ...ICE.map(([id, size, p]): Actor => ({ id, emoji: 'prop:ice', ...p, size, hidden: true })),
      ],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),

  // 是茶！好熱的茶！——咚！一大杯冒熱氣的茶掉在他右邊；他以為是澡盆，開心地跳進去泡，搖頭晃腦好舒服——
  // 然後冒汗、一點一點往下沉，噗一團蒸氣，只剩一顆頭（G 表 headonly）頂著桶子漂在茶上大叫、一浮一沉；
  // 頭像瓶蓋一樣啵一聲彈出杯子、落回原地，抖一抖，噗一團煙長回快融化的樣子；杯子滑出畫面（回到 W1）
  'jump:茶': (() => {
    const b = new Bag()
    small(b)
    const CS = 46
    const CUP: Vec = { x: 114, y: gy(CS) }
    /** 杯口前緣在圖的 v 0.47：切下面那截畫在他前面，他就像泡在茶裡 */
    const LIP = 0.47
    const LIP_Y = r1(77 + (LIP - 0.92) * CS)
    /** 泡在茶裡：杯口前緣在他的肚子（chill 的 v 0.66） */
    const feetFor = (v: number, e = E2) => r1(LIP_Y + (0.92 - v) * e)
    const atY = (feet: number) => r1(feet - 0.42 * S)
    const BATH: Vec = { x: 109, y: atY(feetFor(0.66)) }
    /** 只剩頭：比站著的頭畫得大一點，縮成 HK 倍才跟原本的頭一樣大；頭的下面四分之一泡在茶裡 */
    const HK = 0.78
    const HEAD: Vec = { x: 109, y: atY(feetFor(0.76, E2 * HK)) }
    b.m({ at: 0.15, actor: 'cup', do: 'drop', dur: 0.45 }, { at: 0.15, actor: 'lip', do: 'drop', dur: 0.45 })
    b.s(0.45, 'plop')
    b.c(frame(0.15, 0.5, OPT))
    b.c({ at: 0.45, dur: 0.2, do: 'shake', amount: 0.5 })
    // 以為是澡盆
    b.m(ss(0.55, 'surprised'), { at: 0.55, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, ss(0.8, 'happy'), { at: 0.8, actor: 'sn', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 0.55, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.35 })
    // 跳進去：撲通
    const IN = 1.5
    b.m({ at: 1.1, actor: 'sn', do: 'moveTo', to: BATH, arc: 16, dur: 0.4 }, ss(IN, 'chill'))
    b.f({ at: IN, kind: 'burst', x: BATH.x, y: LIP_Y - 2, emoji: '💦', n: 6, scale: 0.9, dur: 0.5 })
    b.s(IN, 'splash')
    b.c({ at: IN, dur: 0.2, do: 'shake', amount: 0.6 }, frame(1.35, 0.5, { z: 1.9, c: { x: 108, y: 50 } }))
    // 好舒服：搖頭晃腦
    b.m(
      { at: 1.7, actor: 'sn', do: 'tilt', amount: 10, dur: 0.3 },
      ss(2.0, 'smug'),
      { at: 2.0, actor: 'sn', do: 'tilt', amount: -10, dur: 0.3 },
    )
    b.f({ at: 1.75, kind: 'burst', actor: 'sn', emoji: '💕', n: 3, scale: 0.5, dur: 0.5 })
    // 好熱：冒汗、往下沉
    b.m(
      ss(2.35, 'hot'),
      { at: 2.35, actor: 'sn', do: 'moveTo', to: { x: BATH.x, y: r1(BATH.y + 2) }, dur: 0.3 },
      ss(2.7, 'panic'),
      { at: 2.7, actor: 'sn', do: 'moveTo', to: { x: BATH.x, y: r1(BATH.y + 4) }, dur: 0.3 },
      { at: 2.7, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.3 },
    )
    b.f(
      { at: 2.35, kind: 'sweat', actor: 'sn', dur: 0.4 },
      { at: 2.4, kind: 'burst', x: BATH.x, y: 40, emoji: '💨', n: 3, scale: 0.7, dur: 0.5 },
      { at: 2.75, kind: 'burst', x: BATH.x, y: 36, emoji: '💨', n: 4, scale: 0.9, dur: 0.5 },
    )
    b.s(2.35, 'bubble')
    // 噗！化掉了，只剩一顆頭
    const MELT = 3.05
    b.f({ at: MELT, kind: 'burst', x: BATH.x, y: LIP_Y - 6, emoji: 'prop:smoke', n: 1, scale: 2.0, dur: 0.4 })
    b.m(
      ss(MELT, 'headonly'),
      { at: MELT, actor: 'sn', do: 'scaleTo', amount: HK, dur: 0.01 },
      { at: MELT, actor: 'sn', do: 'moveTo', to: HEAD, dur: 0.01 },
    )
    b.s(MELT, 'deflate')
    // 一浮一沉，大叫
    for (const [i, at] of [3.25, 3.55, 3.85].entries()) {
      b.m({ at, actor: 'sn', do: 'hop', amount: 3.5, dur: 0.28 }, { at, actor: 'sn', do: 'tilt', amount: i % 2 ? -14 : 14, dur: 0.28 })
      // 左看、右看（翻兩次，最後還是朝右）
      if (i !== 1) b.m({ at, actor: 'sn', do: 'flip' })
      b.f({ at: r2(at + 0.05), kind: 'burst', actor: 'sn', emoji: '💧', n: 3, scale: 0.5, dur: 0.35 })
      b.s(at, 'bubble')
    }
    // 啵！頭彈出杯子，落回原地
    const POP = 4.25
    const HEAD_GROUND: Vec = { x: SX, y: gy(S) }
    b.m(
      { at: 4.12, actor: 'sn', do: 'squash', amount: 0.15, dur: 0.12 },
      { at: POP, actor: 'sn', do: 'moveTo', to: HEAD_GROUND, arc: 22, dur: 0.5 },
      { at: POP, actor: 'sn', do: 'spin', times: -1, dur: 0.5, pivot: 'center' },
    )
    b.f({ at: POP, kind: 'burst', x: BATH.x, y: LIP_Y - 3, emoji: '💦', n: 5, scale: 0.8, dur: 0.45 })
    b.s(POP, 'boing')
    b.c(frame(4.15, 0.5, OPT))
    // 抖一抖，噗一團煙長回來（W1）
    b.m({ at: 4.9, actor: 'sn', do: 'shake', amount: 1.2, dur: 0.35 })
    b.f({ at: 4.95, kind: 'burst', actor: 'sn', emoji: '💧', n: 5, scale: 0.6, dur: 0.4 })
    const BACK = 5.3
    poof(b, BACK, { x: SX, y: 62 }, 2.2)
    b.m(ss(BACK, 'hot'), { at: BACK, actor: 'sn', do: 'scaleTo', amount: 1 / HK, dur: 0.01 })
    // 杯子滑走
    b.m(
      { at: 5.35, actor: 'cup', do: 'moveTo', to: { x: 200, y: CUP.y }, dur: 0.45, ease: 'in' },
      { at: 5.35, actor: 'lip', do: 'moveTo', to: { x: 200, y: CUP.y }, dur: 0.45, ease: 'in' },
      { at: 5.8, actor: 'cup', do: 'vanish', dur: 0.01 },
      { at: 5.8, actor: 'lip', do: 'vanish', dur: 0.01 },
    )
    b.s(5.35, 'slide')
    b.c(frame(5.2, 0.5, W1C))
    sweaty(b, 5.55, 6.05)
    b.say(0.6, '是茶！好熱的茶！')
    return scene({
      duration: 6.05,
      bg: BG,
      actors: [
        sun(), PUD,
        { id: 'cup', emoji: 'prop:tea', ...CUP, size: CS, hidden: true },
        sn('hot', S, { flip: true }),
        { id: 'lip', emoji: 'prop:tea', ...CUP, size: CS, hidden: true, half: 'bottom', cut: LIP },
      ],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),

  // 是河！魚要他的鼻子！——啵！一條河出現在他右邊；他開心地跳進去，撲通！凍成一塊扁扁的浮冰（G 表 floe），涼涼地往右漂；
  // 一條魚跳起來，一口咬走他的紅蘿蔔鼻子（floe-nonose，大哭）；他撲過去咬住跟魚拔河：魚拖著他整塊浮冰滑過去、他扯回來，再一次，最後魚被甩飛、鼻子啪地彈回臉上；
  // 一個大浪從右邊打過來，把他整塊打回岸上，噗一團煙長回快融化的樣子；河和浪不見了（回到 W1）
  'jump:河': (() => {
    const b = new Bag()
    small(b)
    const RS = 56
    const RIVER: Vec = { x: 128, y: gy(RS) }
    const FLAT = 1.4
    /** 浮冰浮在水上：浮冰的底（v 0.96）在 y 72 */
    const FEET = r1(72 - 0.04 * E2)
    const floeAt = (x: number): Vec => ({ x, y: r1(FEET - 0.42 * S) })
    /** 浮冰朝右（flip）時，紅蘿蔔鼻尖在圖的 u 0.234、v 0.77（翻過來在右邊） */
    const noseAt = (x: number): Vec => ({ x: r1(x + (0.5 - 0.234) * E2), y: r1(FEET + (0.77 - 0.92) * E2) })
    const FZ = 16
    const FE = eff(FZ)
    /** 魚嘴在圖的 u 0.05、v 0.7：魚嘴要在 p 這一點，魚放這裡 */
    const fishFor = (p: Vec): Vec => ({ x: r1(p.x + 0.45 * FE), y: r1(p.y - 0.2 * FE) })
    /** 鼻子（carrot-nose 尖端在圖的 u 0.04、v 0.76，翻過來尖端朝右）：尖端在 p 這一點，鼻子放這裡 */
    const NS = 9
    const NE = eff(NS)
    const noseFor = (p: Vec): Vec => ({ x: r1(p.x - 0.46 * NE), y: r1(p.y - 0.26 * NE) })
    /** 河上的戲：推近到河上 */
    const RIV: Frame = { z: 1.8, c: { x: 115, y: 58 } }
    b.m(
      { at: 0.15, actor: 'river', do: 'pop', dur: 0.3 },
      { at: 0.15, actor: 'river', do: 'stretchTo', amount: FLAT, dur: 0.01 },
    )
    b.s(0.15, 'splash')
    b.c(frame(0.15, 0.5, OPT))
    // 是水！跳進去
    b.m(ss(0.55, 'surprised'), { at: 0.55, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, ss(0.8, 'happy'), { at: 0.8, actor: 'sn', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 0.55, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.35 })
    const IN = 1.4
    const F0 = floeAt(104)
    b.m({ at: 1.0, actor: 'sn', do: 'moveTo', to: F0, arc: 16, dur: 0.4 }, ss(IN, 'floe'))
    b.f({ at: IN, kind: 'burst', x: F0.x, y: 66, emoji: '💦', n: 6, scale: 0.9, dur: 0.5 }, { at: r2(IN + 0.1), kind: 'burst', x: F0.x, y: 56, emoji: '❄️', n: 4, scale: 0.7, dur: 0.5 })
    b.s(IN, 'splash').s(r2(IN + 0.1), 'clink')
    b.c({ at: IN, dur: 0.2, do: 'shake', amount: 0.6 }, frame(1.3, 0.6, RIV))
    // 涼涼地往右漂
    const F1 = floeAt(114)
    b.m({ at: 1.6, actor: 'sn', do: 'moveTo', to: F1, dur: 0.9, ease: 'inOut' })
    for (const [i, at] of [1.6, 1.9, 2.2].entries()) b.m({ at, actor: 'sn', do: 'tilt', amount: i % 2 ? -7 : 7, dur: 0.28 })
    // 魚跳起來，一口咬走鼻子
    const BITE = 2.75
    const N1 = noseAt(F1.x)
    const FISH0: Vec = { x: 150, y: 78 }
    b.m(
      { at: 2.3, actor: 'fish', do: 'enter', from: FISH0, dur: 0.01 },
      { at: 2.31, actor: 'fish', do: 'moveTo', to: fishFor(N1), arc: 16, dur: 0.44, ease: 'out' },
      ss(BITE, 'floe-nonose'),
      { at: BITE, actor: 'nose', do: 'pop', dur: 0.01 },
      { at: BITE, actor: 'sn', do: 'shake', amount: 0.8, dur: 0.3 },
    )
    b.f({ at: BITE, kind: 'burst', x: N1.x, y: N1.y, emoji: '💥', n: 1, scale: 0.6, dur: 0.25 })
    b.s(2.3, 'splash').s(BITE, 'gulp')
    // 魚叼著鼻子跳開、在水面上得意地蹦
    const M2: Vec = { x: 137, y: 61 }
    b.m(
      { at: 2.95, actor: 'fish', do: 'moveTo', to: fishFor(M2), arc: 12, dur: 0.4 },
      { at: 2.95, actor: 'nose', do: 'moveTo', to: noseFor(M2), arc: 12, dur: 0.4 },
      { at: 3.4, actor: 'fish', do: 'hop', amount: 3, dur: 0.22 },
      { at: 3.4, actor: 'nose', do: 'hop', amount: 3, dur: 0.22 },
    )
    b.f({ at: 3.0, kind: 'burst', actor: 'sn', emoji: '💧', n: 4, scale: 0.55, dur: 0.5 })
    // 撲過去咬住鼻子另一頭，拔河：魚拖著他整塊浮冰往右滑一大段 → 他往回扯、魚被甩回來 → 魚再拖 → 他用力一扯，魚甩飛、鼻子啪地彈回臉上
    /** 拉著的時候：浮冰在 x，鼻子還在洞前面，魚咬著鼻尖 */
    const tug = (at: number, x: number, dur: number, ease: 'in' | 'out' | 'inOut' = 'out', arc = 0): Move[] => {
      const n = noseAt(x)
      return [
        { at, actor: 'sn', do: 'moveTo', to: floeAt(x), dur, ease },
        { at, actor: 'nose', do: 'moveTo', to: noseFor(n), dur, ease, arc },
        { at, actor: 'fish', do: 'moveTo', to: fishFor(n), dur, ease, arc },
      ]
    }
    const GRAB = 3.5
    b.c(frame(3.45, 0.3, { z: 1.8, c: { x: 114, y: 58 } }))
    b.m(...tug(GRAB, 114, 0.15, 'in'), { at: GRAB, actor: 'sn', do: 'hop', amount: 3, dur: 0.15 })
    b.f({ at: r2(GRAB + 0.15), kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.7, dur: 0.3 })
    // 魚拖：整塊浮冰被拖著往右滑
    b.m(...tug(3.7, 128, 0.3), { at: 3.7, actor: 'sn', do: 'tilt', amount: 12, dur: 0.25 }, { at: 3.7, actor: 'fish', do: 'shake', amount: 0.8, dur: 0.3 })
    b.f({ at: 3.75, kind: 'burst', x: 123, y: 70, emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
    b.s(3.7, 'slide')
    // 他往回扯，魚被甩回來
    b.m(...tug(4.05, 105, 0.22, 'out', 6), { at: 4.05, actor: 'sn', do: 'tilt', amount: -14, dur: 0.2 })
    b.s(4.05, 'whoosh')
    // 魚再拖
    b.m(...tug(4.35, 121, 0.28), { at: 4.35, actor: 'sn', do: 'tilt', amount: 12, dur: 0.25 }, { at: 4.35, actor: 'fish', do: 'shake', amount: 0.8, dur: 0.3 })
    b.f({ at: 4.4, kind: 'burst', x: 117, y: 70, emoji: '💦', n: 4, scale: 0.6, dur: 0.4 })
    b.s(4.35, 'slide')
    // 更大力一扯：魚甩飛，鼻子啪地彈回臉上
    const YANK = 4.7
    const F2 = floeAt(103)
    const N2 = noseAt(F2.x)
    b.m(
      { at: YANK, actor: 'sn', do: 'moveTo', to: F2, dur: 0.22, ease: 'out' },
      { at: YANK, actor: 'sn', do: 'tilt', amount: -16, dur: 0.2 },
      { at: YANK, actor: 'nose', do: 'moveTo', to: noseFor(N2), dur: 0.22, ease: 'out' },
      { at: YANK, actor: 'fish', do: 'moveTo', to: { x: 92, y: 26 }, arc: 10, dur: 0.4, ease: 'out' },
      { at: YANK, actor: 'fish', do: 'spin', times: 2, dur: 0.4, pivot: 'center' },
      { at: r2(YANK + 0.4), actor: 'fish', do: 'moveTo', to: { x: 150, y: 80 }, arc: 14, dur: 0.4, ease: 'in' },
      { at: r2(YANK + 0.8), actor: 'fish', do: 'vanish', dur: 0.01 },
      { at: r2(YANK + 0.22), actor: 'nose', do: 'vanish', dur: 0.01 },
      ss(r2(YANK + 0.22), 'floe'),
      { at: r2(YANK + 0.22), actor: 'sn', do: 'tilt', amount: 0, dur: 0.15 },
      { at: r2(YANK + 0.25), actor: 'sn', do: 'hop', amount: 3, dur: 0.22 },
    )
    b.f({ at: r2(YANK + 0.22), kind: 'burst', x: N2.x, y: N2.y, emoji: '💥', n: 1, scale: 0.5, dur: 0.25 }, { at: r2(YANK + 0.3), kind: 'burst', actor: 'sn', emoji: '✨', n: 4, scale: 0.6, dur: 0.4 })
    b.s(YANK, 'whoosh').s(r2(YANK + 0.22), 'boing').s(r2(YANK + 0.8), 'splash')
    // 嘩——大浪從右邊打過來，把他打回岸上
    const WAVE = 5.25
    const WS = 40
    b.c(frame(5.2, 0.4, OPT))
    b.m(
      { at: WAVE, actor: 'wave', do: 'enter', from: { x: 190, y: gy(WS) }, dur: 0.3, ease: 'out' },
      { at: r2(WAVE + 0.3), actor: 'wave', do: 'moveTo', to: { x: 128, y: gy(WS) }, dur: 0.2, ease: 'in' },
      { at: r2(WAVE + 0.3), actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, arc: 20, dur: 0.45, ease: 'out' },
      { at: r2(WAVE + 0.3), actor: 'sn', do: 'spin', times: -1, dur: 0.45, pivot: 'center' },
    )
    b.f({ at: r2(WAVE + 0.4), kind: 'burst', x: 124, y: 56, emoji: '💦', n: 6, scale: 1.0, dur: 0.5 })
    b.c({ at: r2(WAVE + 0.35), dur: 0.3, do: 'shake', amount: 0.9 })
    b.s(WAVE, 'rumble').s(r2(WAVE + 0.35), 'splash')
    // 噗一團煙長回快融化的樣子；河和浪不見了（W1）
    const BACK = 6.05
    poof(b, BACK, { x: SX, y: 62 }, 2.2)
    b.m(
      ss(BACK, 'hot'),
      { at: 5.9, actor: 'wave', do: 'vanish', dur: 0.3 },
      { at: 6.05, actor: 'river', do: 'vanish', dur: 0.35 },
    )
    b.c(frame(5.95, 0.5, W1C))
    sweaty(b, 6.3, 6.8)
    b.say(1.6, '是河！魚要他的鼻子！')
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        sun(), PUD,
        { id: 'river', emoji: 'prop:river', ...RIVER, size: RS, hidden: true },
        sn('hot', S, { flip: true }),
        { id: 'fish', emoji: 'prop:fish', ...FISH0, size: FZ, hidden: true, float: true },
        { id: 'nose', emoji: 'prop:carrot-nose', ...noseFor(noseAt(floeAt(114).x)), size: NS, hidden: true, float: true, flip: true },
        { id: 'wave', emoji: 'prop:dk-wave', x: 128, y: gy(WS), size: WS, hidden: true, flip: true },
      ],
      ...b.out(),
      camera: [start(W1C), ...b.out().camera],
    })
  })(),
  // 大家來了，給他好多雪！——小豬從左邊、楊捷睿從右邊，一人捧著一顆雪球跑過來；雪人左看、右看；
  // 小豬衝上來把雪球啪地拍在他身上（雪花噴一下，他抖一抖、好涼好高興），楊捷睿也衝上來拍一下，他涼到轉一圈；
  // 兩個人跑回原位，手上又各變出一顆大雪球舉高，雪人張開雙手閉上眼睛等著（W2）
  help: (() => {
    const b = new Bag()
    /** 捧著的雪球（hold 的手在胸前） */
    const HAND_Y = r1(77 - 0.37 * eff(FS))
    const handOf = (x: number, k: number): Vec => ({ x: r1(x + 0.3 * eff(FS) * k), y: HAND_Y })
    // 跑進來
    b.m(
      ps(0, 'dash'), ys(0, 'dash'),
      { at: 0.15, actor: 'pig', do: 'enter', from: { x: -16, y: FG }, dur: 0.6, ease: 'out' },
      { at: 0.15, actor: 'pb', do: 'enter', from: handOf(-16, 1), dur: 0.6, ease: 'out' },
      { at: 0.25, actor: 'yang', do: 'enter', from: { x: 176, y: FG }, dur: 0.6, ease: 'out' },
      { at: 0.25, actor: 'yb', do: 'enter', from: handOf(176, -1), dur: 0.6, ease: 'out' },
      ps(0.75, 'hold'), ys(0.85, 'hold'),
    )
    b.c(frame(0.15, 0.6, W2C))
    // 雪人左看（小豬）、右看（楊捷睿）
    b.m(ss(0.35, 'surprised'), { at: 0.35, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 }, { at: 0.8, actor: 'sn', do: 'flip' }, { at: 0.8, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 0.4, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.35 })
    /** 衝上來把雪球拍在他身上，再跑回去：k 是方向（小豬 1 往右、楊捷睿 -1 往左） */
    const pat = (at: number, id: 'pig' | 'yang', ball: string, home: number, k: 1 | -1) => {
      const near = r1(SX - 19 * k)
      const swap = id === 'pig' ? ps : ys
      const hit: Vec = { x: r1(SX - 8 * k), y: 62 }
      b.m(
        swap(at, 'dash'),
        { at, actor: id, do: 'moveTo', to: { x: near, y: FG }, dur: 0.25, ease: 'in' },
        { at, actor: ball, do: 'moveTo', to: handOf(near, k), dur: 0.25, ease: 'in' },
        swap(r2(at + 0.25), 'push'),
        { at: r2(at + 0.25), actor: ball, do: 'moveTo', to: hit, dur: 0.1 },
        { at: r2(at + 0.35), actor: ball, do: 'squash', amount: 0.5, dur: 0.12 },
        { at: r2(at + 0.4), actor: ball, do: 'vanish', dur: 0.08 },
        { at: r2(at + 0.35), actor: 'sn', do: 'shake', amount: 0.8, dur: 0.3 },
        { at: r2(at + 0.35), actor: 'sn', do: 'squash', amount: 0.1, dur: 0.2 },
        swap(r2(at + 0.55), 'happy'),
        { at: r2(at + 0.55), actor: id, do: 'moveTo', to: { x: home, y: FG }, arc: 5, dur: 0.3 },
      )
      b.f(
        { at: r2(at + 0.35), kind: 'burst', x: hit.x, y: hit.y, emoji: '❄️', n: 7, scale: 0.8, dur: 0.5 },
        { at: r2(at + 0.35), kind: 'puff', x: hit.x, y: hit.y, dur: 0.35 },
      )
      b.s(r2(at + 0.35), 'plop')
    }
    // 小豬拍一下：好涼！
    pat(1.15, 'pig', 'pb', PX, 1)
    b.m(ss(1.7, 'happy'), { at: 1.7, actor: 'sn', do: 'hop', amount: 4, dur: 0.25 }, { at: 1.75, actor: 'sn', do: 'flip' })
    // 楊捷睿拍一下：涼到轉一圈
    pat(1.85, 'yang', 'yb', YX, -1)
    b.m({ at: 2.35, actor: 'sn', do: 'rotateTo', amount: 360, dur: 0.4, pivot: 'center' }, { at: 2.35, actor: 'sn', do: 'hop', amount: 6, dur: 0.4 })
    b.f({ at: 2.4, kind: 'burst', actor: 'sn', emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    b.s(2.35, 'whoosh')
    // 跑回原位，手上又各變出一顆大雪球舉高
    for (const [id, ball, x, at] of [['pig', 'pb', PX, 2.5], ['yang', 'yb', YX, 2.6]] as const) {
      b.m(
        (id === 'pig' ? ps : ys)(at, 'lift'),
        { at, actor: ball, do: 'moveTo', to: held(x), dur: 0.01 },
        { at: r2(at + 0.01), actor: ball, do: 'pop', dur: 0.25 },
        { at, actor: id, do: 'hop', amount: 3, dur: 0.25 },
      )
      b.f({ at: r2(at + 0.05), kind: 'burst', x, y: held(x).y, emoji: '✨', n: 4, scale: 0.6, dur: 0.4 })
    }
    b.s(2.5, 'boing')
    // 雪人張開雙手、閉上眼睛等著（W2）
    b.m(ss(2.95, 'chill'), { at: 2.95, actor: 'sn', do: 'hop', amount: 2, dur: 0.22 })
    b.f({ at: 3.0, kind: 'burst', actor: 'sn', emoji: '💕', n: 3, scale: 0.55, dur: 0.5 })
    b.say(0.6, '大家來了，給他好多雪！')
    return scene({
      duration: 3.65,
      bg: BG,
      actors: [
        sun('hot', { hidden: true }),
        pig('lift', { hidden: true }), yang('lift', { hidden: true }),
        sn('show'),
        ball('pb', handOf(PX, 1), { hidden: true }), ball('yb', handOf(YX, -1), { hidden: true }),
      ],
      ...b.out(),
      camera: [start(WIDE), ...b.out().camera],
    })
  })(),

  // 是高！雪人好高好高！——小豬、楊捷睿一顆接一顆把雪球往他底下丟，雪人一節一節被頂高（鏡頭退到全景：上面是他、下面是小小的朋友）；
  // 一朵雲飄過來在他頭旁邊，他低頭往下看（G 表 lookdown）冒汗，一隻燕子停在他手套上；搖啊搖、越搖越大——燕子嚇飛，整疊倒了，
  // 雪球滾出畫面，他咚一聲掉回地上頭暈，大家笑成一團（E）
  'more:高': (() => {
    const b = new Bag()
    const BE = eff(BS)
    /** 一顆雪球墊高多少（疊起來稍微壓進去一點） */
    const STEP = r1(0.918 * BE - 2)
    const BALL_Y = (k: number) => r1(77 - 0.461 * BE - STEP * k)
    const SNY = (k: number) => r1(gy(S) - STEP * k)
    /** 丟一顆雪球塞到他底下：k 是第幾顆（0 起），at 丟出去，dur 秒到 */
    const toss = (at: number, id: string, k: number, dur = 0.3) => {
      const land = r2(at + dur)
      b.m(
        { at, actor: id, do: 'moveTo', to: { x: SX, y: BALL_Y(0) }, arc: 10, dur, ease: 'linear' },
        { at, actor: id, do: 'spin', times: 1, dur },
        ...(['pb', 'yb', 'b3'].slice(0, k).map((up, j): Move => ({ at: land, actor: up, do: 'moveTo', to: { x: SX, y: BALL_Y(k - j) }, dur: 0.15, ease: 'out' }))),
        { at: land, actor: 'sn', do: 'moveTo', to: { x: SX, y: SNY(k + 1) }, dur: 0.15, ease: 'out' },
        { at: land, actor: id, do: 'squash', amount: 0.15, dur: 0.15 },
      )
      b.f({ at: land, kind: 'puff', x: SX, y: 76, dur: 0.35 })
      b.s(land, 'plop')
    }
    // 第一顆（小豬）、第二顆（楊捷睿）、第三顆（小豬再變出一顆）
    b.m(ps(0.1, 'throw'))
    toss(0.15, 'pb', 0)
    b.m(ys(0.45, 'throw'))
    toss(0.5, 'yb', 1)
    b.m(ps(0.6, 'lift'), { at: 0.65, actor: 'b3', do: 'pop', dur: 0.2 }, ps(0.9, 'throw'), ys(0.85, 'happy'))
    toss(0.95, 'b3', 2)
    b.c(frame(0.3, 1.0, { z: 1.02, c: { x: 80, y: 45 } }))
    // 好高！
    const TOP = SNY(3)
    b.m(
      ss(1.35, 'surprised'),
      ps(1.4, 'surprised'), { at: 1.4, actor: 'pig', do: 'hop', amount: 3, dur: 0.22 },
      ys(1.5, 'surprised'), { at: 1.5, actor: 'yang', do: 'hop', amount: 3, dur: 0.22 },
    )
    b.f({ at: 1.45, kind: 'pop', actor: 'pig', emoji: '❗', scale: 0.8, dur: 0.4 }, { at: 1.55, kind: 'pop', actor: 'yang', emoji: '❗', scale: 0.8, dur: 0.4 })
    // 一朵雲飄過來
    b.m({ at: 1.6, actor: 'cloud', do: 'enter', from: { x: -20, y: 13 }, dur: 0.8, ease: 'out' })
    // 低頭往下看：好高，看不到地上
    const LOOK = 2.1
    b.m(ss(LOOK, 'lookdown'), { at: LOOK, actor: 'sn', do: 'shake', amount: 0.4, dur: 0.4 })
    b.f({ at: r2(LOOK + 0.1), kind: 'sweat', x: 90, y: r1(TOP - 14), dur: 0.5 })
    // 兩個朋友在下面揮手
    b.m(ps(2.2, 'wave'), ys(2.3, 'wave'), { at: 2.2, actor: 'pig', do: 'hop', amount: 2, dur: 0.2 }, { at: 2.3, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 燕子飛來停在手套上
    const PERCH: Vec = { x: r1(SX + 0.36 * S), y: r1(TOP + (0.47 - 0.5) * S - 5) }
    b.m(
      { at: 2.4, actor: 'bird', do: 'enter', from: { x: 172, y: 6 }, dur: 0.5, ease: 'out' },
      { at: 2.95, actor: 'bird', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.s(2.9, 'blip')
    // 搖啊搖，越搖越大
    const SWAY = [[3.0, 3, 6], [3.3, -4, -9], [3.6, 6, 13]] as const
    for (const [at, dx, deg] of SWAY) {
      b.m(
        { at, actor: 'sn', do: 'moveTo', to: { x: SX + dx, y: TOP }, dur: 0.28 },
        { at, actor: 'sn', do: 'tilt', amount: deg, dur: 0.28 },
        { at, actor: 'bird', do: 'moveTo', to: { x: r1(PERCH.x + dx * 1.3), y: PERCH.y }, dur: 0.28 },
        { at, actor: 'b3', do: 'moveTo', to: { x: r1(SX + dx * 0.6), y: BALL_Y(2) }, dur: 0.28 },
        { at, actor: 'yb', do: 'moveTo', to: { x: r1(SX + dx * 0.3), y: BALL_Y(1) }, dur: 0.28 },
      )
    }
    b.f({ at: 3.05, kind: 'burst', x: 70, y: 12, emoji: '💦', n: 3, scale: 0.6, dur: 0.4 })
    b.s(3.0, 'slide').s(3.6, 'slide')
    // 燕子嚇飛；整疊倒了
    const FALL = 3.95
    b.m(
      { at: 3.85, actor: 'bird', do: 'moveTo', to: { x: 176, y: -8 }, dur: 0.45, ease: 'in' },
      { at: FALL, actor: 'pb', do: 'moveTo', to: { x: -24, y: BALL_Y(0) }, dur: 0.6, ease: 'in' },
      { at: FALL, actor: 'pb', do: 'spin', times: -2, dur: 0.6 },
      { at: FALL, actor: 'yb', do: 'moveTo', to: { x: 186, y: BALL_Y(0) }, arc: 8, dur: 0.6, ease: 'in' },
      { at: FALL, actor: 'yb', do: 'spin', times: 2, dur: 0.6 },
      { at: FALL, actor: 'b3', do: 'moveTo', to: { x: -24, y: 30 }, arc: 10, dur: 0.55, ease: 'in' },
      { at: FALL, actor: 'b3', do: 'spin', times: -2, dur: 0.55 },
      ss(FALL, 'surprised'),
      { at: FALL, actor: 'sn', do: 'tilt', amount: 0, dur: 0.15 },
      { at: FALL, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.35, ease: 'in' },
      ss(r2(FALL + 0.35), 'dizzy'),
      ...['pb', 'yb', 'b3', 'bird'].map((id): Move => ({ at: 4.6, actor: id, do: 'vanish', dur: 0.01 })),
    )
    b.f({ at: r2(FALL + 0.4), kind: 'dizzy', actor: 'sn', dur: 0.7 })
    b.c({ at: r2(FALL + 0.35), dur: 0.3, do: 'shake', amount: 1.1 }, frame(4.0, 0.6, W2C))
    b.s(FALL, 'rumble').s(r2(FALL + 0.35), 'plop')
    // 雲飄走；大家笑成一團（E）
    b.m(
      { at: 4.3, actor: 'cloud', do: 'moveTo', to: { x: -30, y: 13 }, dur: 0.5, ease: 'in' },
      { at: 4.8, actor: 'cloud', do: 'vanish', dur: 0.01 },
      ps(4.45, 'laugh'), ys(4.55, 'laugh'),
      ss(5.0, 'happy'), { at: 5.0, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.say(1.4, '是高！雪人好高好高！')
    return scene({
      duration: 5.45,
      bg: BG,
      actors: [
        sun('hot', { hidden: true }),
        { id: 'cloud', emoji: 'prop:cloud-happy', x: 46, y: 13, size: 30, float: true, hidden: true },
        pig('lift'), yang('lift'),
        ball('pb', held(PX)), ball('yb', held(YX)), ball('b3', held(PX), { hidden: true }),
        sn('chill'),
        { id: 'bird', emoji: 'prop:swallow', ...PERCH, size: 10, float: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(W2C), ...b.out().camera],
    })
  })(),

  // 是短！短短的，只有一個球！——楊捷睿用力一丟，砰！把他下面那顆身體打飛了（滾出畫面左邊，小豬嚇得跳起來），
  // 只剩一顆矮矮圓圓的雪球（G 表 short）咚地掉在地上；他一歪就滾起來停不下來：滾過去撞倒楊捷睿、滾回來從跳起來的小豬底下鑽過去、再滾回中間頭暈（short-dizzy）；
  // 被打飛的那顆身體自己滾回來，他跳起來落在上面，又疊回兩顆（E）
  'more:短': (() => {
    const b = new Bag()
    /** 只剩一顆：G 表 short 畫得比站著的頭大，縮成 SK 倍才是原本那顆頭的大小（比朋友還矮） */
    const SK = 0.7
    const BODY = 17
    const BODY_Y = r1(77 - 0.461 * eff(BODY))
    // 楊捷睿用力丟
    b.m(
      ys(0.1, 'throw'),
      { at: 0.1, actor: 'yang', do: 'squash', amount: -0.1, dur: 0.2 },
      { at: 0.3, actor: 'yb', do: 'moveTo', to: { x: SX + 8, y: 66 }, dur: 0.22, ease: 'linear' },
    )
    b.s(0.3, 'whoosh')
    const HIT = 0.52
    b.f({ at: HIT, kind: 'burst', x: SX + 2, y: 66, emoji: '💥', n: 1, scale: 1.0, dur: 0.3 })
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 1.0 })
    b.s(HIT, 'bonk')
    b.m(
      // 丟過來的雪球彈開
      { at: HIT, actor: 'yb', do: 'moveTo', to: { x: 112, y: 34 }, arc: 6, dur: 0.35, ease: 'out' },
      { at: r2(HIT + 0.35), actor: 'yb', do: 'vanish', dur: 0.2 },
      // 身體被打飛，滾出畫面左邊
      { at: HIT, actor: 'body', do: 'pop', dur: 0.01 },
      { at: r2(HIT + 0.01), actor: 'body', do: 'moveTo', to: { x: -26, y: BODY_Y }, arc: 16, dur: 0.85, ease: 'linear' },
      { at: r2(HIT + 0.01), actor: 'body', do: 'spin', times: -2, dur: 0.85 },
      // 只剩一顆頭，咚地掉下來
      ss(HIT, 'short'),
      { at: HIT, actor: 'sn', do: 'scaleTo', amount: SK, dur: 0.01 },
      { at: HIT, actor: 'sn', do: 'moveTo', to: { x: SX, y: r1(gy(S) - 19) }, dur: 0.01 },
      { at: r2(HIT + 0.05), actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.25, ease: 'in' },
      // 小豬看身體從腳邊飛過，嚇得跳起來
      ps(0.7, 'surprised'), { at: 0.7, actor: 'pig', do: 'hop', amount: 7, dur: 0.35 },
      { at: 0.7, actor: 'pb', do: 'hop', amount: 7, dur: 0.35 },
      ys(0.75, 'surprised'),
    )
    // 矮矮的：低頭看自己，跳一跳
    b.m({ at: 1.0, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.3 }, { at: 1.3, actor: 'sn', do: 'hop', amount: 4, dur: 0.25 })
    b.f({ at: 1.0, kind: 'pop', actor: 'sn', emoji: '❓', scale: 0.8, dur: 0.45 })
    // 一歪就滾起來：滾過去撞倒楊捷睿
    const R1 = 1.65
    b.m(
      { at: R1, actor: 'sn', do: 'moveTo', to: { x: 104, y: gy(S) }, dur: 0.4, ease: 'in' },
      { at: R1, actor: 'sn', do: 'rotateTo', amount: 360, dur: 0.4, ease: 'in', pivot: 'center' },
      ys(r2(R1 + 0.4), 'fall'),
      { at: r2(R1 + 0.4), actor: 'yang', do: 'moveTo', to: { x: 132, y: FG }, dur: 0.3, ease: 'out' },
    )
    b.f({ at: r2(R1 + 0.4), kind: 'burst', x: 110, y: 62, emoji: '💥', n: 1, scale: 0.7, dur: 0.25 })
    b.s(R1, 'slide').s(r2(R1 + 0.4), 'bonk')
    // 滾回來，從跳起來的小豬底下鑽過去
    const R2 = 2.1
    b.m(
      { at: R2, actor: 'sn', do: 'moveTo', to: { x: 36, y: gy(S) }, dur: 0.6, ease: 'linear' },
      { at: R2, actor: 'sn', do: 'rotateTo', amount: -720, dur: 0.6, ease: 'linear', pivot: 'center' },
      ps(2.3, 'jump'), { at: 2.35, actor: 'pig', do: 'hop', amount: 14, dur: 0.45 },
      // 跳起來的時候手上的雪球掉了，啪一聲碎在地上
      { at: 2.35, actor: 'pb', do: 'moveTo', to: { x: PX + 6, y: r1(77 - 0.461 * eff(BS)) }, arc: 10, dur: 0.4, ease: 'in' },
      { at: 2.75, actor: 'pb', do: 'squash', amount: 0.4, dur: 0.15 },
      { at: 2.85, actor: 'pb', do: 'vanish', dur: 0.2 },
    )
    b.f({ at: 2.75, kind: 'puff', x: PX + 6, y: 76, dur: 0.4 })
    b.s(2.75, 'plop')
    b.s(R2, 'slide')
    // 再滾回中間，停下來頭暈
    const R3 = 2.75
    b.m(
      { at: R3, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.5, ease: 'out' },
      { at: R3, actor: 'sn', do: 'rotateTo', amount: 360, dur: 0.5, ease: 'out', pivot: 'center' },
      ss(3.25, 'short-dizzy'),
      { at: 3.3, actor: 'sn', do: 'tilt', amount: 10, dur: 0.25, pivot: 'center' },
      ps(2.85, 'laugh'),
    )
    b.f({ at: 3.3, kind: 'dizzy', actor: 'sn', dur: 0.6 })
    b.s(R3, 'slide')
    // 那顆身體自己滾回來；他跳起來落在上面，又疊回兩顆（E）
    const BACK = 3.6
    b.m(
      { at: BACK, actor: 'body', do: 'moveTo', to: { x: SX, y: BODY_Y }, dur: 0.5, ease: 'out' },
      { at: BACK, actor: 'body', do: 'spin', times: 2, dur: 0.5 },
      ss(3.7, 'short'),
      { at: 3.75, actor: 'sn', do: 'moveTo', to: { x: SX, y: r1(gy(S) - 24) }, dur: 0.3, ease: 'out' },
    )
    b.f({ at: 3.7, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.35 })
    b.s(BACK, 'slide')
    const ON = 4.2
    b.m(
      { at: 4.05, actor: 'sn', do: 'moveTo', to: { x: SX, y: r1(gy(S) - 19) }, dur: 0.15, ease: 'in' },
      ss(ON, 'happy'),
      { at: ON, actor: 'sn', do: 'scaleTo', amount: 1 / SK, dur: 0.01 },
      { at: ON, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.01 },
      { at: ON, actor: 'body', do: 'vanish', dur: 0.01 },
      { at: r2(ON + 0.05), actor: 'sn', do: 'hop', amount: 3, dur: 0.3 },
    )
    b.f({ at: ON, kind: 'burst', x: SX, y: 56, emoji: '✨', n: 8, scale: 1.0, dur: 0.6 }, { at: ON, kind: 'puff', x: SX, y: 76, dur: 0.4 })
    b.s(ON, 'boing')
    // 楊捷睿爬起來回原位，大家大笑
    b.m(ys(4.35, 'laugh'), { at: 4.35, actor: 'yang', do: 'moveTo', to: { x: YX, y: FG }, dur: 0.4 }, { at: 4.55, actor: 'sn', do: 'tilt', amount: -8, dur: 0.25 }, { at: 4.55, actor: 'pig', do: 'hop', amount: 3, dur: 0.22 })
    b.say(0.85, '是短！短短的，只有一個球！')
    return scene({
      duration: 4.95,
      bg: BG,
      actors: [
        sun('hot', { hidden: true }),
        pig('lift'), yang('lift'),
        { id: 'body', emoji: 'prop:snowball', x: SX, y: BODY_Y, size: BODY, float: true, pivot: 'center', hidden: true },
        sn('chill'),
        ball('pb', held(PX)), ball('yb', held(YX)),
      ],
      ...b.out(),
      camera: [start(W2C), ...b.out().camera],
    })
  })(),

  // 是灰！雪人灰灰的，石頭人來抱他！——小豬手上的雪球變成灰灰的一顆，他沒發現就丟出去，噗！一大團灰，雪人整個灰灰的、一直咳（G 表 cough）；
  // 石頭人從右邊走過來，看到一個灰灰圓圓的傢伙，以為是石頭朋友，張開雙手一把抱住、抱著搖一搖（雪人也回抱，G 表 hug）；
  // 灰弄得石頭人鼻子好癢——哈啾！一個大噴嚏把雪人身上的灰全噴掉，雪人又白了；石頭人不好意思地走掉（E）
  'more:灰': (() => {
    const b = new Bag()
    const GRAY = 'grayscale(1) brightness(0.6) contrast(1.15)'
    const GS = 36
    const GX = 100
    // 雪球變灰了；小豬沒發現，丟出去
    b.m(
      { at: 0.15, actor: 'pb', do: 'tint', filter: GRAY },
      { at: 0.15, actor: 'pb', do: 'shake', amount: 0.6, dur: 0.25 },
      ps(0.35, 'throw'),
      { at: 0.4, actor: 'pb', do: 'moveTo', to: { x: SX - 4, y: 46 }, arc: 8, dur: 0.28, ease: 'linear' },
      { at: 0.4, actor: 'pb', do: 'spin', times: 1, dur: 0.28 },
    )
    b.f({ at: 0.15, kind: 'burst', actor: 'pb', emoji: 'prop:smoke', n: 1, scale: 0.9, dur: 0.3 })
    b.s(0.15, 'poof').s(0.4, 'whoosh')
    // 噗！一大團灰
    const HIT = 0.68
    b.m(
      { at: HIT, actor: 'pb', do: 'vanish', dur: 0.01 },
      { at: HIT, actor: 'ash', do: 'pop', dur: 0.15 },
      { at: 0.8, actor: 'ash', do: 'vanish', dur: 0.25 },
      { at: r2(HIT + 0.08), actor: 'sn', do: 'tint', filter: GRAY },
      ss(r2(HIT + 0.08), 'cough'),
      ps(0.75, 'surprised'), { at: 0.75, actor: 'pig', do: 'hop', amount: 3, dur: 0.22 },
      ys(0.95, 'laugh'),
    )
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 0.9 })
    b.s(HIT, 'poof')
    // 一直咳
    for (const at of [1.1, 1.45]) {
      b.m({ at, actor: 'sn', do: 'squash', amount: 0.12, dur: 0.2 }, { at, actor: 'sn', do: 'hop', amount: 2.5, dur: 0.22 })
      b.f({ at, kind: 'burst', x: SX - 14, y: 44, emoji: 'prop:smoke', n: 3, scale: 0.35, dur: 0.4 })
      b.s(at, 'hic')
    }
    // 低頭看自己：整個灰灰的
    b.m(ss(1.8, 'surprised'), { at: 1.8, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.3 })
    b.f({ at: 1.85, kind: 'pop', actor: 'sn', emoji: '❗', scale: 0.8, dur: 0.4 })
    // 石頭人從右邊走過來；楊捷睿讓開
    const IN = 1.75
    b.m(
      { at: IN, actor: 'golem', do: 'enter', from: { x: 186, y: gy(GS) }, dur: 0.8, ease: 'out' },
      ys(1.95, 'surprised'), { at: 1.95, actor: 'yang', do: 'moveTo', to: { x: 133, y: FG }, arc: 4, dur: 0.3 },
      // 嚇得手上的雪球掉下來，打在自己頭上碎掉
      { at: 1.95, actor: 'yb', do: 'moveTo', to: { x: 133, y: r1(FG - 0.5 * eff(FS)) }, dur: 0.3, ease: 'in' },
      { at: 2.25, actor: 'yb', do: 'vanish', dur: 0.15 },
    )
    b.f({ at: 2.25, kind: 'burst', x: 133, y: r1(FG - 0.5 * eff(FS)), emoji: '❄️', n: 5, scale: 0.6, dur: 0.45 })
    b.s(2.25, 'plop')
    b.s(IN, 'rumble')
    // 是石頭朋友！張開雙手，一把抱住
    const HUG = 2.85
    b.m(
      { at: 2.55, actor: 'golem', do: 'swap', emoji: 'hero:golem/happy' },
      { at: 2.55, actor: 'golem', do: 'hop', amount: 3, dur: 0.25 },
      { at: HUG, actor: 'golem', do: 'moveTo', to: { x: 95, y: gy(GS) }, dur: 0.2 },
      ss(HUG, 'hug'), { at: HUG, actor: 'sn', do: 'flip' },
    )
    b.f({ at: 2.6, kind: 'pop', actor: 'golem', emoji: '💕', scale: 1.0, dur: 0.45 }, { at: r2(HUG + 0.1), kind: 'burst', x: 88, y: 36, emoji: '💕', n: 4, scale: 0.6, dur: 0.6 })
    b.s(HUG, 'boing')
    // 抱著搖一搖
    for (const [i, at] of [3.1, 3.4].entries()) {
      const deg = i % 2 ? -8 : 8
      b.m({ at, actor: 'golem', do: 'tilt', amount: deg, dur: 0.28 }, { at, actor: 'sn', do: 'tilt', amount: deg, dur: 0.28 })
    }
    // 鼻子好癢……哈啾！灰全噴掉了
    b.m(
      { at: 3.7, actor: 'golem', do: 'swap', emoji: 'hero:golem/itch' },
      { at: 3.7, actor: 'golem', do: 'shake', amount: 0.6, dur: 0.35 },
      { at: 3.7, actor: 'golem', do: 'moveTo', to: { x: GX, y: gy(GS) }, dur: 0.2 },
      ss(3.75, 'surprised'),
    )
    b.s(3.7, 'bubble')
    const ACHOO = 4.1
    b.m(
      { at: ACHOO, actor: 'golem', do: 'swap', emoji: 'hero:golem/sneeze' },
      { at: ACHOO, actor: 'golem', do: 'squash', amount: 0.1, dur: 0.25 },
      { at: r2(ACHOO + 0.05), actor: 'sn', do: 'tint', filter: '' },
      { at: r2(ACHOO + 0.05), actor: 'sn', do: 'moveTo', to: { x: SX - 5, y: gy(S) }, dur: 0.15, ease: 'out' },
      { at: 4.45, actor: 'sn', do: 'moveTo', to: { x: SX, y: gy(S) }, dur: 0.2 },
      ss(4.45, 'happy'), { at: 4.45, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.f(
      { at: ACHOO, kind: 'blow', actor: 'golem', to: { x: 66, y: 50 }, n: 4, scale: 1.1, dur: 0.4 },
      { at: r2(ACHOO + 0.05), kind: 'burst', x: SX - 6, y: 52, emoji: 'prop:smoke', n: 6, scale: 0.6, dur: 0.5 },
      { at: 4.5, kind: 'burst', actor: 'sn', emoji: '✨', n: 6, scale: 0.8, dur: 0.55 },
    )
    b.c({ at: ACHOO, dur: 0.3, do: 'shake', amount: 1.0 })
    b.s(ACHOO, 'achoo')
    // 石頭人不好意思地走掉；楊捷睿回原位，大家大笑（E）
    b.m(
      { at: 4.55, actor: 'golem', do: 'swap', emoji: 'hero:golem/happy' },
      { at: 4.8, actor: 'golem', do: 'swap', emoji: 'hero:golem/walk' },
      { at: 4.8, actor: 'golem', do: 'flip' },
      { at: 4.8, actor: 'golem', do: 'moveTo', to: { x: 190, y: gy(GS) }, dur: 0.75, ease: 'in' },
      { at: 5.55, actor: 'golem', do: 'vanish', dur: 0.01 },
      ys(4.9, 'laugh'), { at: 4.9, actor: 'yang', do: 'moveTo', to: { x: YX, y: FG }, dur: 0.35 },
      ps(4.7, 'laugh'),
      { at: 5.05, actor: 'sn', do: 'flip' }, { at: 5.05, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.say(1.0, '是灰！雪人灰灰的，石頭人來抱他！')
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [
        sun('hot', { hidden: true }),
        pig('lift'), yang('lift'),
        sn('chill'),
        { id: 'golem', emoji: 'hero:golem/walk', x: GX, y: gy(GS), size: GS, hidden: true },
        { id: 'ash', emoji: 'prop:smoke', x: SX, y: 48, size: 46, float: true, hidden: true, tint: 'grayscale(1) brightness(0.55)' },
        ball('pb', held(PX)), ball('yb', held(YX)),
      ],
      ...b.out(),
      camera: [start(W2C), ...b.out().camera],
    })
  })(),

  // 太陽來了！雪人有傘，不怕了！——太陽又從左上角衝回來，漲紅了臉；大家嚇一跳，雪人急得抱頭；
  // 他想起來了，眨眨眼，從背後拿出一把傘撐起來（G 表 holdup），在傘下涼涼地轉傘；太陽越照越用力、照到冒汗也沒用，大家大笑
  end: (() => {
    const b = new Bag()
    const US = 30
    /** holdup 舉高的拳頭在圖的 u 0.25、v 0.24；傘柄（圖的 u 0.5、v 0.8）握在那裡，傘面往太陽那邊歪 */
    const FIST: Vec = { x: r1(SX + (0.25 - 0.5) * S), y: r1(77 + (0.24 - 0.92) * S) }
    const UMB: Vec = { x: FIST.x, y: r1(FIST.y - 0.3 * US) }
    b.m(
      { at: 0.15, actor: 'sun', do: 'enter', from: { x: -20, y: -18 }, dur: 0.45, ease: 'out' },
      { at: 0.15, actor: 'sun', do: 'spin', times: 1, dur: 0.45 },
    )
    b.s(0.15, 'whoosh')
    b.c(frame(0.1, 0.6, WIDE))
    // 大家嚇一跳，雪人急得抱頭
    b.m(
      ps(0.6, 'surprised'), { at: 0.6, actor: 'pig', do: 'hop', amount: 3, dur: 0.22 },
      ys(0.65, 'surprised'), { at: 0.65, actor: 'yang', do: 'hop', amount: 3, dur: 0.22 },
      ss(0.6, 'panic'), { at: 0.6, actor: 'sn', do: 'hop', amount: 4, dur: 0.25 },
      { at: 0.9, actor: 'sn', do: 'shake', amount: 0.6, dur: 0.3 },
    )
    b.f({ at: 0.65, kind: 'sweat', actor: 'sn', dur: 0.5 })
    b.s(0.6, 'boing')
    // 他想起來了：眨眨眼，撐起傘
    b.m(ss(1.25, 'smug'), { at: 1.25, actor: 'sn', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 1.3, kind: 'pop', actor: 'sn', emoji: '💡', scale: 0.8, dur: 0.4 })
    const UP = 1.6
    b.m(
      ss(UP, 'holdup'),
      { at: UP, actor: 'umb', do: 'pop', dur: 0.3 },
      { at: UP, actor: 'umb', do: 'tilt', amount: -10, dur: 0.3 },
    )
    b.f({ at: UP, kind: 'burst', x: UMB.x, y: r1(UMB.y - 4), emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    b.s(UP, 'poof')
    // 太陽越照越用力
    b.m(
      { at: 1.95, actor: 'sun', do: 'scaleTo', amount: 1.15, dur: 0.35, ease: 'back' },
      { at: 2.0, actor: 'sun', do: 'shake', amount: 0.9, dur: 0.6 },
    )
    b.f({ at: 2.0, kind: 'burst', x: 52, y: 30, emoji: '✨', n: 5, scale: 0.8, dur: 0.5 })
    b.s(1.95, 'rumble')
    // 大家開心地跳
    b.m(ps(2.15, 'happy'), { at: 2.15, actor: 'pig', do: 'hop', amount: 4, dur: 0.25 }, ys(2.25, 'happy'), { at: 2.25, actor: 'yang', do: 'hop', amount: 4, dur: 0.25 })
    // 在傘下轉傘
    for (const [i, at] of [2.5, 2.85].entries()) {
      const deg = i % 2 ? -10 : -18
      b.m({ at, actor: 'umb', do: 'tilt', amount: deg, dur: 0.3 }, { at, actor: 'sn', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.3 })
    }
    b.f({ at: 2.55, kind: 'burst', x: SX, y: 46, emoji: '❄️', n: 5, scale: 0.6, dur: 0.6 })
    // 太陽照到冒汗、嚇一跳，縮回去
    b.m(sunSwap(3.2, 'shock'), { at: 3.2, actor: 'sun', do: 'scaleTo', amount: 1 / 1.15, dur: 0.3 }, { at: 3.2, actor: 'sun', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 3.25, kind: 'sweat', actor: 'sun', dur: 0.5 })
    b.s(3.2, 'blip')
    // 大家大笑
    b.m(
      ps(3.45, 'laugh'), { at: 3.45, actor: 'pig', do: 'hop', amount: 2, dur: 0.2 },
      ys(3.55, 'laugh'), { at: 3.55, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 },
      { at: 3.6, actor: 'sn', do: 'hop', amount: 3, dur: 0.25 }, { at: 3.6, actor: 'umb', do: 'hop', amount: 3, dur: 0.25 },
    )
    // 太陽沒辦法，溜走了；雪人撐著傘跳起來
    b.m(
      { at: 3.75, actor: 'sun', do: 'moveTo', to: { x: -24, y: -14 }, dur: 0.45, ease: 'in' },
      { at: 3.75, actor: 'sun', do: 'spin', times: -1, dur: 0.45 },
      { at: 4.0, actor: 'sn', do: 'hop', amount: 5, dur: 0.3 }, { at: 4.0, actor: 'umb', do: 'hop', amount: 5, dur: 0.3 },
      { at: 4.0, actor: 'umb', do: 'tilt', amount: 0, dur: 0.3 }, { at: 4.0, actor: 'sn', do: 'tilt', amount: 0, dur: 0.3 },
    )
    b.f({ at: 4.05, kind: 'burst', actor: 'sn', emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    b.s(3.75, 'whoosh')
    b.say(0.9, '太陽來了！雪人有傘，不怕了！')
    return scene({
      duration: 4.5,
      bg: BG,
      actors: [
        sun('hot', { hidden: true }),
        pig('laugh'), yang('laugh'),
        { id: 'umb', emoji: 'prop:umbrella', ...UMB, size: US, float: true, hidden: true },
        sn('happy'),
      ],
      ...b.out(),
      camera: [start(W2C), ...b.out().camera],
    })
  })(),

}

export default scenes
