import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 誰最大：海龍王（hero:dragonking）的第一本故事，對手是雷公（hero:thunder）。黃昏的海邊：右邊是海龍王的海，左上角飄著雷公的烏雲（cloud-dark）。
// 兩個愛面子的大人物鼻子對鼻子比來比去，越比越誇張、每一回合都兩敗俱傷；蝦兵（左）、蟹兵（右）站在兩邊當裁判。
// 海龍王說，我最大：他捻鬍鬚、抬腳一跺，背後捲起一道大浪，挺起大肚子亮相，兩個兵嚇一跳又跟著歡呼。
// 雷公說，不對：烏雲劈下一道雷，雷公從雲裡飛下來落在左邊，鼓發金光亮相；海龍王嚇一跳、氣得跺腳；兩個人走到中間面對面瞪著（W1）。
// 看誰的＿最大（全部都要；三種笑法：足是壓、牙是電、腦是飄；開頭結尾都是 W1）：TODO
// 他們看來看去：兩個人輪流踮腳、伸長脖子比高，鼻子越靠越近，眼睛中間噼啪冒電花；蝦兵抖、蟹兵左看右看（W2）。
// 他們一起大＿（都可以，結尾都是 E：兩個人頭暈坐在地上、金冠掉在中間）：TODO
// 回馬槍（蟹兵說，我最大）：TODO
//
// 站位（接戲靠這幾個數字）：海龍王 size 40 朝左，雷公 size 44 朝右（flip；那圈鼓佔圖的上面三成，身體才跟海龍王差不多大）。
// W1：雷公 TX1、海龍王 DX1 叉腰瞪著（angry）；蝦兵 SHX、蟹兵 CRX 立正。鏡頭 WC。
// W2：鼻子對鼻子（TX2、DX2），兩個兵嚇得舉手（scared）。
// E：雷公 dizzy 坐在 TX1、海龍王 sitdaze（沒有金冠）坐在 DX1；金冠在 CROWN_E；兩個兵立正。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 黃昏的海邊：暖橘到奶油黃的天（靛紫的雷公、青藍的海龍王都襯得出來）、深藍的海 */
const BG = { top: '#F49A55', bottom: '#FFE2A3', floor: '#1D86C9', scenery: 'sea' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)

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

/** props-55、props-59 的道具圖 */
const PR = (name: string) => `prop:${name}`

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** 第一頁：海龍王和蟹兵 */
const KC: Frame = { z: 1.3, c: { x: 84, y: 51 } }
/** W1／W2／E：兩個人和兩邊的兵都在（兩個人佔畫面高度五成多） */
const WC: Frame = { z: 1.38, c: { x: 82, y: 51 } }
/** 比腳：往下框，腳在畫面下半、頭還在 */
const FEET: Frame = { z: 1.42, c: { x: 82, y: 57 } }
/** 推到海龍王的嘴（亮大牙） */
const DKFACE: Frame = { z: 1.6, c: { x: 94, y: 52 } }
/** 推到雷公的鳥嘴 */
const THFACE: Frame = { z: 1.6, c: { x: 68, y: 50 } }
/** 頭變大、飄起來：拉遠往上框 */
const HIGH: Frame = { z: 1.12, c: { x: 81, y: 42 } }

// —— 海龍王：朝左
const DS = 40
const DG = gy(DS)
const DX0 = 104
const DX1 = 98
const DX2 = 94
const DK = (pose: string) => `hero:dragonking/${pose}`
const dk = (pose: string, x = DX1, more: Partial<Actor> = {}): Actor => ({ id: 'dk', emoji: DK(pose), x, y: DG, size: DS, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dk', do: 'swap', emoji: DK(pose) })

// —— 雷公：朝右（flip）
const TS = 44
const TG = gy(TS)
const TX0 = 52
const TX1 = 64
const TX2 = 68
const TH = (pose: string) => `hero:thunder/${pose}`
const th = (pose: string, x = TX1, more: Partial<Actor> = {}): Actor => ({ id: 'th', emoji: TH(pose), x, y: TG, size: TS, flip: true, ...more })
const ts = (at: number, pose: string): Move => ({ at, actor: 'th', do: 'swap', emoji: TH(pose) })

// —— 兩個兵：蝦兵在左（朝右）、蟹兵在右（朝左）
const GS = 24
const GG = gy(GS)
const SHX = 35
const CRX = 129
const sh = (pose = 'shrimp-guard', more: Partial<Actor> = {}): Actor => ({ id: 'sh', emoji: PR(pose), x: SHX, y: GG, size: GS, flip: true, ...more })
const cr = (pose = 'crab-guard', more: Partial<Actor> = {}): Actor => ({ id: 'cr', emoji: PR(pose), x: CRX, y: GG, size: GS, ...more })
const shs = (at: number, pose: string): Move => ({ at, actor: 'sh', do: 'swap', emoji: PR(pose) })
const crs = (at: number, pose: string): Move => ({ at, actor: 'cr', do: 'swap', emoji: PR(pose) })

// —— 雷公的烏雲（左上角）
const CLOUD: Vec = { x: 37, y: 27 }
const CLS = 26
const cloud = (pose = 'cloud-dark', more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: `prop:${pose}`, ...CLOUD, size: CLS, float: true, ...more })
/** 烏雲一直輕輕飄（上下晃） */
const drift = (b: Bag, t0: number, t1: number) => {
  for (let at = t0, i = 0; at < t1 - 0.3; at = r2(at + 0.9), i++) b.m({ at, actor: 'cloud', do: 'hop', amount: i % 2 ? 1 : 1.5, dur: 0.85 })
}

// —— 金冠（props-55 的 dk-crown，跟他頭上的一樣大）：結局被打掉、沖掉、笑掉，落在兩個人中間（E）
const CS = 8.5
const CE: Vec = { x: 81, y: 72 }
const crown = (more: Partial<Actor> = {}): Actor => ({ id: 'crown', emoji: 'prop:dk-crown', ...CE, size: CS, float: true, pivot: 'center', ...more })
/** 站著時頭上那頂金冠的位置（idle 的冠在圖的 u 0.47、v 0.15） */
const KING_HEAD = (x = DX1): Vec => ({ x: r1(x + (0.47 - 0.5) * DS), y: r1(DG + (0.15 - 0.5) * DS) })

/** 噗一團煙（蓋住換圖的那一格） */
const poof = (b: Bag, at: number, p: Vec, scale = 2.2) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
}
/** 回到 W1：兩個人一起跳回原位、叉腰瞪著 */
const backToW1 = (b: Bag, at: number) => {
  b.m(
    ts(at, 'angry'), { at, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, arc: 4, dur: 0.3 },
    ds(r2(at + 0.08), 'angry'), { at: r2(at + 0.08), actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, arc: 4, dur: 0.3 },
  )
  b.f({ at: r2(at + 0.45), kind: 'burst', x: 81, y: 44, emoji: '⚡', n: 3, scale: 0.7, dur: 0.4 })
  b.s(r2(at + 0.45), 'laser')
}

/** W2：鼻子對鼻子，兩個兵嚇得舉手 */
const W2_ACTORS = (): Actor[] => [cloud(), sh('shrimp-guard-scared'), cr('crab-guard-scared'), th('angry', TX2), dk('angry', DX2)]
/** E：兩個人頭暈坐在地上，金冠掉在中間，兩個兵立正 */
const E_ACTORS = (): Actor[] => [cloud(), sh(), cr(), th('dizzy'), dk('sitdaze'), crown()]
/** W1：兩個人叉腰瞪著，兩邊的兵立正 */
const W1_ACTORS = (): Actor[] => [cloud(), sh(), cr(), th('angry'), dk('angry')]

const scenes: Scenes = {
  // 海龍王說，我最大！——他在海邊捻著鬍鬚，抬腳、用力一跺：背後的海捲起一道大浪、嘩一聲濺開；蟹兵、蝦兵嚇一跳。
  // 他挺起大肚子亮相（show），兩個兵跳起來歡呼；浪退回去，他得意地閉眼（smug）
  king: (() => {
    const b = new Bag()
    b.m(ds(0.15, 'stroke'), { at: 0.35, actor: 'dk', do: 'tilt', amount: -6, dur: 0.35 })
    b.f({ at: 0.2, kind: 'burst', actor: 'dk', emoji: '✨', n: 3, dy: -12, scale: 0.8, dur: 0.5 })
    b.s(0.15, 'blip')
    // 抬腳——跺！
    const ST = 1.0
    b.m(
      ds(0.6, 'windup'),
      { at: 0.65, actor: 'dk', do: 'squash', amount: -0.1, dur: 0.3 },
      ds(ST, 'stomp'),
      { at: ST, actor: 'dk', do: 'squash', amount: 0.18, dur: 0.22 },
    )
    b.f({ at: ST, kind: 'puff', actor: 'dk', n: 6, dur: 0.4 }, { at: r2(ST + 0.02), kind: 'burst', x: DX0 - 4, y: 76, emoji: '💦', n: 4, scale: 0.7, dur: 0.4 })
    b.c({ at: ST, dur: 0.25, do: 'shake', amount: 0.8 })
    b.s(0.6, 'whoosh').s(ST, 'bonk')
    // 背後捲起一道大浪
    b.m(
      { at: r2(ST + 0.08), actor: 'bw', do: 'pop', dur: 0.35 },
      { at: r2(ST + 0.5), actor: 'bw', do: 'shake', amount: 0.4, dur: 0.8 },
      { at: 2.75, actor: 'bw', do: 'moveTo', to: { x: 176, y: r1(gy(46) + 18) }, dur: 0.5, ease: 'in' },
      { at: 3.25, actor: 'bw', do: 'vanish', dur: 0.05 },
    )
    b.f({ at: r2(ST + 0.3), kind: 'burst', x: 128, y: 40, emoji: '💦', n: 5, scale: 1, dur: 0.5 })
    b.s(r2(ST + 0.08), 'rumble').s(r2(ST + 0.35), 'splash')
    // 兩個兵嚇一跳
    b.m(crs(r2(ST + 0.1), 'crab-guard-scared'), { at: r2(ST + 0.1), actor: 'cr', do: 'hop', amount: 4, dur: 0.3 })
    b.m(shs(r2(ST + 0.15), 'shrimp-guard-scared'), { at: r2(ST + 0.15), actor: 'sh', do: 'hop', amount: 4, dur: 0.3 })
    // 亮相
    const SHOW = 1.35
    b.m(ds(SHOW, 'show'), { at: SHOW, actor: 'dk', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: SHOW, kind: 'burst', actor: 'dk', emoji: '✨', n: 6, dy: -14, scale: 1.1, dur: 0.7 })
    b.s(SHOW, 'clink')
    // 兩個兵跳起來歡呼
    b.m(crs(2.0, 'crab-guard'), { at: 2.0, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, { at: 2.35, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    b.m(shs(2.05, 'shrimp-guard'), { at: 2.05, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 }, { at: 2.4, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 })
    b.s(2.0, 'cheer')
    // 得意地閉眼
    b.m(ds(2.9, 'smug'), { at: 2.9, actor: 'dk', do: 'tilt', amount: -7, dur: 0.4 }, { at: 3.35, actor: 'dk', do: 'hop', amount: 2, dur: 0.22 })
    // 得意得捻鬍鬚，兩個兵立正一跳
    b.m(ds(3.3, 'stroke'), { at: 3.3, actor: 'dk', do: 'squash', amount: -0.12, dur: 0.3 })
    b.m({ at: 3.15, actor: 'cr', do: 'hop', amount: 3, dur: 0.22 }, { at: 3.25, actor: 'sh', do: 'hop', amount: 3, dur: 0.22 })
    b.f({ at: 3.35, kind: 'burst', actor: 'dk', emoji: '✨', n: 4, dy: -14, scale: 0.8, dur: 0.45 })
    b.s(3.15, 'tap').s(3.3, 'clink')
    drift(b, 0.2, 3.9)
    b.say(1.4, '海龍王說，我最大！')
    return scene({
      duration: 3.9,
      bg: BG,
      actors: [
        cloud(),
        { id: 'bw', emoji: 'prop:dk-wave', x: 128, y: gy(46), size: 46, hidden: true },
        sh(), cr(),
        th('fly', TX0, { hidden: true }),
        dk('stroke', DX0),
      ],
      ...b.out(),
      camera: [start(KC), ...b.out().camera],
    })
  })(),

  // 雷公說，不對，我最大！——左上的烏雲劈下一道雷，雷公拍著翅膀從雲裡飛下來，咚地落在左邊；鼓發金光亮相（show）。
  // 海龍王嚇一跳、氣得跺腳；雷公抬下巴、海龍王叉腰，兩個人大步走到中間面對面瞪著（W1）
  thunder: (() => {
    const b = new Bag()
    b.c(frame(0.05, 0.7, WC))
    // 烏雲劈雷，雷公飛下來
    b.m({ at: 0.15, actor: 'cloud', do: 'squash', amount: 0.12, dur: 0.25 })
    b.f({ at: 0.2, kind: 'zap', actor: 'cloud', target: 'th', dur: 0.35 })
    b.s(0.2, 'crack')
    const LAND = 0.75
    b.m(
      { at: 0.2, actor: 'th', do: 'enter', from: { x: CLOUD.x, y: 30 }, dur: r2(LAND - 0.2), ease: 'in' },
      ts(LAND, 'surprised'),
      { at: LAND, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 },
    )
    b.f({ at: LAND, kind: 'puff', actor: 'th', n: 6, dur: 0.4 })
    b.c({ at: LAND, dur: 0.25, do: 'shake', amount: 0.9 })
    b.s(LAND, 'bonk')
    // 蝦兵就在旁邊，嚇一跳
    b.m(shs(0.8, 'shrimp-guard-scared'), { at: 0.8, actor: 'sh', do: 'hop', amount: 4, dur: 0.3 }, shs(2.1, 'shrimp-guard'))
    b.f({ at: 0.85, kind: 'sweat', actor: 'sh', dur: 0.5 })
    // 鼓發金光亮相
    const SHOW = 1.05
    b.m(ts(SHOW, 'show'), { at: SHOW, actor: 'th', do: 'hop', amount: 3, dur: 0.28 })
    b.f({ at: SHOW, kind: 'burst', actor: 'th', emoji: '⚡', n: 5, dy: -12, scale: 1, dur: 0.6 })
    b.s(SHOW, 'clink')
    // 海龍王嚇一跳，氣得跺腳
    b.m(ds(0.85, 'surprised'), { at: 0.85, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 0.9, kind: 'pop', actor: 'dk', emoji: '❗', scale: 1, dur: 0.4 })
    b.m(
      ds(1.9, 'windup'),
      ds(2.2, 'stomp'),
      { at: 2.2, actor: 'dk', do: 'squash', amount: 0.15, dur: 0.2 },
      ds(2.55, 'angry'),
      { at: 2.55, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.f({ at: 2.2, kind: 'puff', actor: 'dk', n: 5, dur: 0.35 })
    b.c({ at: 2.2, dur: 0.2, do: 'shake', amount: 0.6 })
    b.s(2.2, 'bonk')
    // 雷公抬下巴
    b.m(ts(2.6, 'smug'), { at: 2.6, actor: 'th', do: 'tilt', amount: -7, dur: 0.4 })
    // 大步走到中間
    const WALK = 3.3
    b.m(
      ts(WALK, 'walk'), { at: WALK, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, dur: 0.5 },
      ds(r2(WALK + 0.1), 'walk'), { at: r2(WALK + 0.1), actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, dur: 0.4 },
      ts(r2(WALK + 0.55), 'angry'), ds(r2(WALK + 0.55), 'angry'),
    )
    // 瞪！眼睛中間噼啪
    b.m({ at: 4.05, actor: 'th', do: 'squash', amount: -0.06, dur: 0.25 }, { at: 4.25, actor: 'dk', do: 'squash', amount: -0.06, dur: 0.25 })
    b.f({ at: 4.1, kind: 'burst', x: 81, y: 44, emoji: '⚡', n: 3, scale: 0.7, dur: 0.45 })
    b.s(4.1, 'laser')
    drift(b, 0.6, 4.75)
    b.say(1.25, '雷公說，不對，我最大！')
    return scene({
      duration: 4.75,
      bg: BG,
      actors: [cloud(), sh(), cr(), th('fly', TX0, { hidden: true }), dk('smug', DX0)],
      ...b.out(),
      camera: [start(KC), ...b.out().camera],
    })
  })(),

  // 是足！好大的足！——海龍王抬腳一跺，前面那隻黑靴子「啵」地大一號；再一跺，又大一號，大到比雷公的頭還大（說「好大的足」）。
  // 雷公不服氣，全身冒電，把電充進自己的腳：黃色的鳥爪一下、一下、一下脹得比大靴子還大——太重了，他站不住，搖搖晃晃往前撲倒，
  // 整個壓在海龍王身上；兩隻大腳噗——洩氣變回原來的大小，兩個兵摀嘴偷笑；兩個人爬起來跳回原位瞪著（W1）
  'vs:足': (() => {
    const b = new Bag()
    /** 大靴子：蓋在海龍王前面那隻腳上（stomp 的前腳在圖的 u 0.17～0.40） */
    const BS = 10
    const BOOT: Vec = { x: r1(DX1 + (0.29 - 0.5) * DS), y: gy(BS) }
    /** 大鳥爪：蓋在雷公前面那隻腳上（翻面後在圖的 u 0.57～0.76） */
    const KS = 10
    const CLAW: Vec = { x: r1(TX1 + (0.663 - 0.5) * TS), y: gy(KS) }
    b.c(frame(0.15, 0.5, FEET))
    // 跺一下，腳大一號
    const stomp = (at: number, k: number, grow: number, to: Vec) => {
      b.m(
        ds(r2(at - 0.3), 'windup'), { at: r2(at - 0.27), actor: 'dk', do: 'squash', amount: -0.1, dur: 0.25 },
        ds(at, 'stomp'), { at, actor: 'dk', do: 'squash', amount: 0.16 + 0.05 * k, dur: 0.2 },
        { at, actor: 'boot', do: 'scaleTo', amount: grow, dur: 0.22, ease: 'back' },
        { at, actor: 'boot', do: 'moveTo', to, dur: 0.22 },
      )
      b.f({ at, kind: 'puff', actor: 'dk', n: 5 + 2 * k, dur: 0.4 }, { at: r2(at + 0.05), kind: 'burst', x: to.x, y: 60, emoji: '✨', n: 4, scale: 0.8, dur: 0.45 })
      b.c({ at, dur: 0.25, do: 'shake', amount: 0.7 + 0.4 * k })
      b.s(r2(at - 0.3), 'whoosh').s(at, 'bonk').s(r2(at + 0.05), 'boing')
    }
    b.m({ at: 0.4, actor: 'boot', do: 'pop', dur: 0.05 })
    stomp(0.4, 0, 1.5, { x: r1(BOOT.x - 2), y: BOOT.y })
    stomp(0.95, 1, 1.4, { x: r1(BOOT.x - 4), y: BOOT.y })
    // 得意：指著自己的大腳
    b.m(ds(1.35, 'show'), { at: 1.35, actor: 'dk', do: 'hop', amount: 2, dur: 0.22 })
    b.m(crs(1.1, 'crab-guard-scared'), { at: 1.1, actor: 'cr', do: 'hop', amount: 4, dur: 0.3 }, crs(2.2, 'crab-guard'))
    b.m(ts(1.15, 'surprised'), { at: 1.15, actor: 'th', do: 'hop', amount: 2, dur: 0.2 })
    // 雷公不服氣：全身冒電，把電充進腳裡，一下、一下、一下
    b.m(ts(1.75, 'crackle'), { at: 1.75, actor: 'th', do: 'shake', amount: 0.6, dur: 0.3 })
    b.f({ at: 1.75, kind: 'burst', actor: 'th', emoji: '⚡', n: 5, scale: 0.9, dur: 0.45 })
    b.s(1.75, 'crack')
    b.m({ at: 1.95, actor: 'claw', do: 'pop', dur: 0.05 })
    const pumps: [number, number, number][] = [[1.95, 1.4, 0], [2.3, 1.3, 2], [2.65, 1.3, 4]]
    for (const [at, k, dx] of pumps) {
      b.m(
        { at, actor: 'claw', do: 'scaleTo', amount: k, dur: 0.2, ease: 'back' },
        { at, actor: 'claw', do: 'moveTo', to: { x: r1(CLAW.x - dx), y: CLAW.y }, dur: 0.2 },
        { at, actor: 'th', do: 'squash', amount: -0.1, dur: 0.2 },
        { at, actor: 'claw', do: 'swap', emoji: PR(at === 2.65 ? 'th-claw-zap' : 'th-claw') },
      )
      b.f({ at, kind: 'zap', actor: 'th', target: 'claw', dur: 0.25 }, { at: r2(at + 0.05), kind: 'burst', x: r1(CLAW.x - dx), y: 66, emoji: '⚡', n: 4, scale: 0.8, dur: 0.35 })
      b.s(at, 'boing')
    }
    b.c(frame(1.9, 0.5, { z: 1.32, c: { x: 80, y: 55 } }))
    b.m(ds(2.0, 'surprised'), { at: 2.0, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: 2.05, kind: 'pop', actor: 'dk', emoji: '❗', scale: 1, dur: 0.4 })
    // 太重了，站不住：搖搖晃晃——往前撲倒，壓在海龍王身上
    const WOB = 3.0
    b.m(
      ts(WOB, 'topple'),
      { at: WOB, actor: 'th', do: 'tilt', amount: -12, dur: 0.25 },
      { at: r2(WOB + 0.25), actor: 'th', do: 'tilt', amount: 12, dur: 0.25 },
    )
    b.f({ at: WOB, kind: 'sweat', actor: 'th', dur: 0.5 })
    b.s(WOB, 'slide')
    const FALL = 3.55
    const PILE: Vec = { x: 92, y: 44 }
    b.m(
      ts(FALL, 'flat'),
      { at: FALL, actor: 'th', do: 'moveTo', to: PILE, arc: 6, dur: 0.3, ease: 'in' },
      // 大鳥爪洩氣
      { at: FALL, actor: 'claw', do: 'scaleTo', amount: r2(1 / (1.4 * 1.3 * 1.3)), dur: 0.3 },
      { at: r2(FALL + 0.3), actor: 'claw', do: 'vanish', dur: 0.05 },
      // 海龍王被壓扁坐下去，大靴子也洩氣
      ds(r2(FALL + 0.3), 'dizzy'),
      { at: r2(FALL + 0.3), actor: 'dk', do: 'squash', amount: 0.25, dur: 0.25 },
      { at: r2(FALL + 0.3), actor: 'th', do: 'squash', amount: 0.2, dur: 0.25 },
      { at: r2(FALL + 0.35), actor: 'boot', do: 'scaleTo', amount: r2(1 / (1.5 * 1.4)), dur: 0.3 },
      { at: r2(FALL + 0.65), actor: 'boot', do: 'vanish', dur: 0.05 },
    )
    b.f(
      { at: FALL, kind: 'blow', x: CLAW.x, y: 66, to: { x: 40, y: 60 }, dur: 0.4 },
      { at: r2(FALL + 0.3), kind: 'burst', x: 92, y: 48, emoji: '💥', n: 1, scale: 1.1, dur: 0.3 },
      { at: r2(FALL + 0.35), kind: 'blow', x: BOOT.x, y: 70, to: { x: 120, y: 64 }, dur: 0.4 },
      { at: r2(FALL + 0.45), kind: 'dizzy', actor: 'dk', dur: 1.0 },
    )
    b.c({ at: r2(FALL + 0.3), dur: 0.3, do: 'shake', amount: 1.2 }, frame(FALL, 0.4, WC))
    b.s(FALL, 'deflate').s(r2(FALL + 0.3), 'bonk').s(r2(FALL + 0.35), 'deflate')
    // 兩個兵偷笑
    b.m(shs(4.0, 'shrimp-guard-giggle'), { at: 4.1, actor: 'sh', do: 'hop', amount: 2, dur: 0.2 }, { at: 4.45, actor: 'sh', do: 'hop', amount: 2, dur: 0.2 }, shs(5.0, 'shrimp-guard'))
    b.m(crs(4.05, 'crab-guard-giggle'), { at: 4.2, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 }, { at: 4.55, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 }, crs(5.0, 'crab-guard'))
    b.s(4.1, 'hic')
    // 爬起來，跳回原位瞪著（W1）
    backToW1(b, 4.75)
    drift(b, 0.2, 5.75)
    b.say(1.15, '是足！好大的足！')
    return scene({
      duration: 5.75,
      bg: BG,
      actors: [
        ...W1_ACTORS(),
        { id: 'boot', emoji: PR('dk-boot'), ...BOOT, size: BS, hidden: true },
        { id: 'claw', emoji: PR('th-claw'), ...CLAW, size: KS, flip: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是牙！好大的牙！——海龍王往前一湊，嘴巴張到最大，亮出一口又大又尖的白龍牙（鏡頭推到他的嘴，說「好大的牙」）。
  // 雷公張開鳥嘴要比——鬥雞眼往嘴裡一看：一顆牙都沒有！他從頭上的鼓拔下兩道小閃電，卡在鳥嘴裡當假牙，得意地亮給海龍王看——
  // 用力一咬：啪！把自己電成焦黑；電還跳到海龍王身上，他的龍鬚、眉毛、鬍子全部炸起來。噗一團煙，兩個人跳回原位瞪著（W1）
  'vs:牙': (() => {
    const b = new Bag()
    b.c(frame(0.1, 0.45, DKFACE))
    b.m(ds(0.15, 'fangs'), { at: 0.15, actor: 'dk', do: 'moveTo', to: { x: 95, y: DG }, dur: 0.25 }, { at: 0.15, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: 0.35, kind: 'burst', x: 86, y: 50, emoji: '✨', n: 5, scale: 0.9, dur: 0.5 })
    b.s(0.15, 'boing').s(0.35, 'clink')
    b.m(ts(0.3, 'surprised'), { at: 0.3, actor: 'th', do: 'moveTo', to: { x: 61, y: TG }, dur: 0.2 })
    b.m(crs(0.5, 'crab-guard-scared'), { at: 0.5, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    // 喀！喀！撲過去咬兩下：雷公每一下往後彈、縮脖子，頭上的鼓亂晃
    b.c(frame(0.95, 0.3, { z: 1.45, c: { x: 78, y: 51 } }))
    const snaps: [number, number, number, string][] = [[1.05, 82, 55, 'scared'], [1.6, 80, 50, 'cover']]
    for (const [at, dx, tx, pose] of snaps) {
      b.m(
        { at, actor: 'dk', do: 'moveTo', to: { x: dx, y: DG }, arc: 3, dur: 0.15, ease: 'in' }, { at, actor: 'dk', do: 'squash', amount: 0.16, dur: 0.18 },
        ts(r2(at + 0.1), pose), { at: r2(at + 0.1), actor: 'th', do: 'moveTo', to: { x: tx, y: TG }, dur: 0.15, ease: 'out' },
        { at: r2(at + 0.1), actor: 'th', do: 'squash', amount: 0.15, dur: 0.25 }, { at: r2(at + 0.1), actor: 'th', do: 'shake', amount: 0.9, dur: 0.35 },
        { at: r2(at + 0.3), actor: 'dk', do: 'moveTo', to: { x: 96, y: DG }, dur: 0.2 },
      )
      b.f({ at: r2(at + 0.12), kind: 'burst', x: r1(dx - 12), y: 50, emoji: '✨', n: 4, scale: 0.9, dur: 0.35 }, { at: r2(at + 0.12), kind: 'sweat', actor: 'th', dur: 0.4 })
      b.c({ at: r2(at + 0.12), dur: 0.2, do: 'shake', amount: 0.7 })
      b.s(at, 'clink').s(r2(at + 0.1), 'boing')
    }
    b.m(ds(2.0, 'smug'), { at: 2.0, actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, dur: 0.2 }, ts(2.0, 'angry'), { at: 2.0, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, dur: 0.2 })
    // 雷公張開鳥嘴一看：一顆牙都沒有！鏡頭推到他身上
    const LOOK = 2.35
    const THBIG: Frame = { z: 1.9, c: { x: 72, y: 50 } }
    b.c(frame(r2(LOOK - 0.15), 0.35, THBIG))
    b.m(ts(LOOK, 'noteeth'), { at: LOOK, actor: 'th', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(LOOK + 0.1), kind: 'pop', actor: 'th', emoji: '❓', scale: 1.3, dur: 0.6 })
    b.m({ at: r2(LOOK + 0.35), actor: 'th', do: 'shake', amount: 0.6, dur: 0.3 })
    b.s(LOOK, 'blip')
    // 從頭上的鼓拔兩道閃電，卡在嘴裡當假牙
    const PULL = 2.95
    const BEAK: Vec = { x: 71, y: 52 }
    for (const [i, id] of ['b1', 'b2'].entries()) {
      b.m(
        { at: r2(PULL + 0.08 * i), actor: id, do: 'pop', dur: 0.12 },
        { at: r2(PULL + 0.15 + 0.05 * i), actor: id, do: 'moveTo', to: { x: r1(BEAK.x - 2 + 4 * i), y: BEAK.y }, arc: 5, dur: 0.25 },
        { at: r2(PULL + 0.45), actor: id, do: 'vanish', dur: 0.05 },
      )
    }
    b.m({ at: PULL, actor: 'th', do: 'squash', amount: -0.1, dur: 0.2 })
    b.s(PULL, 'crack')
    // 假牙亮相：停得住一拍，海龍王在旁邊傻眼
    const FAKE = r2(PULL + 0.45)
    b.m(ts(FAKE, 'fakefang'), { at: FAKE, actor: 'th', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(FAKE + 0.4), actor: 'th', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: FAKE, kind: 'burst', x: BEAK.x, y: BEAK.y, emoji: '✨', n: 6, scale: 1.1, dur: 0.6 }, { at: r2(FAKE + 0.4), kind: 'burst', x: BEAK.x, y: r1(BEAK.y - 4), emoji: '✨', n: 4, scale: 0.9, dur: 0.4 })
    b.s(FAKE, 'clink').s(r2(FAKE + 0.4), 'clink')
    b.m(ds(r2(FAKE + 0.15), 'surprised'), { at: r2(FAKE + 0.15), actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(FAKE + 0.25), kind: 'sweat', actor: 'dk', dur: 0.5 })
    b.c(frame(r2(FAKE + 0.65), 0.35, WC))
    // 一咬——啪！
    const BITE = r2(FAKE + 0.8)
    b.m(ts(BITE, 'chomp'), { at: BITE, actor: 'th', do: 'squash', amount: 0.15, dur: 0.15 })
    b.s(BITE, 'tap')
    const ZAP = r2(BITE + 0.2)
    b.m(
      ts(ZAP, 'zapped'), { at: ZAP, actor: 'th', do: 'shake', amount: 1.2, dur: 0.4 },
      ds(r2(ZAP + 0.1), 'frizz'), { at: r2(ZAP + 0.1), actor: 'dk', do: 'shake', amount: 1.0, dur: 0.45 }, { at: r2(ZAP + 0.1), actor: 'dk', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.f(
      { at: ZAP, kind: 'burst', actor: 'th', emoji: '⚡', n: 6, scale: 1, dur: 0.45 },
      { at: r2(ZAP + 0.05), kind: 'zap', actor: 'th', target: 'dk', dur: 0.3 },
      { at: r2(ZAP + 0.5), kind: 'blow', actor: 'th', dx: 4, dy: -2, to: { x: 70, y: 20 }, emoji: '💨', dur: 0.6 },
    )
    b.c({ at: ZAP, dur: 0.35, do: 'shake', amount: 1.2 })
    b.s(ZAP, 'crack').s(r2(ZAP + 0.1), 'laser')
    // 兩個兵偷笑
    b.m(shs(r2(ZAP + 0.45), 'shrimp-guard-giggle'), { at: r2(ZAP + 0.55), actor: 'sh', do: 'hop', amount: 2, dur: 0.2 }, crs(r2(ZAP + 0.45), 'crab-guard-giggle'), { at: r2(ZAP + 0.6), actor: 'cr', do: 'hop', amount: 2, dur: 0.2 })
    b.m(shs(r2(ZAP + 1.3), 'shrimp-guard'), crs(r2(ZAP + 1.3), 'crab-guard'))
    // 噗一團煙，跳回原位瞪著（W1）
    const BACK = r2(ZAP + 1.15)
    poof(b, BACK, { x: 66, y: 52 }, 2.4)
    b.m(ts(BACK, 'angry'))
    poof(b, r2(BACK + 0.08), { x: 95, y: 54 }, 2.4)
    b.m(ds(r2(BACK + 0.08), 'angry'))
    backToW1(b, r2(BACK + 0.3))
    drift(b, 0.2, r2(BACK + 1.25))
    b.say(0.45, '是牙！好大的牙！')
    return scene({
      duration: r2(BACK + 1.25),
      bg: BG,
      actors: [
        ...W1_ACTORS(),
        { id: 'b1', emoji: 'prop:bolt', x: 56, y: 36, size: 10, float: true, hidden: true },
        { id: 'b2', emoji: 'prop:bolt', x: 72, y: 34, size: 10, float: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是腦！腦大到飛起來了！——兩個人用力想（按著額頭、臉漲紅、冒汗），想著想著，頭「啵」地大一號、再大一號，大得像兩顆氣球，
  // 小小的身體吊在下面，飄起來了（說「腦大到飛起來了」）；兩顆大頭在半空中慢慢靠近——咚！頭撞頭，眼冒金星；
  // 噗——兩個人像洩了氣的氣球，噗噗噗滿天亂飛，咚、咚掉回地上頭暈；跳起來，回原位瞪著（W1）
  'vs:腦': (() => {
    const b = new Bag()
    // 用力想
    b.m(ts(0.12, 'strain'), ds(0.2, 'strain'))
    for (const [i, at] of [0.3, 0.55].entries()) b.m({ at, actor: i ? 'dk' : 'th', do: 'shake', amount: 0.6, dur: 0.25 }, { at: r2(at + 0.12), actor: i ? 'th' : 'dk', do: 'shake', amount: 0.6, dur: 0.25 })
    b.f({ at: 0.2, kind: 'sweat', actor: 'th', dur: 0.5 }, { at: 0.3, kind: 'sweat', actor: 'dk', dur: 0.5 })
    b.s(0.15, 'deflate')
    // 頭大一號、再大一號
    const BIG = 0.75
    b.m(ts(BIG, 'bighead'), ds(BIG, 'bighead'))
    b.f({ at: BIG, kind: 'burst', actor: 'th', emoji: '💡', n: 1, scale: 0.9, dur: 0.3 }, { at: BIG, kind: 'burst', actor: 'dk', emoji: '💡', n: 1, scale: 0.9, dur: 0.3 })
    b.s(BIG, 'boing')
    const K1 = 1.2, K2 = 1.2
    b.m(
      { at: 1.05, actor: 'th', do: 'scaleTo', amount: K1, dur: 0.22, ease: 'back' }, { at: 1.1, actor: 'dk', do: 'scaleTo', amount: K1, dur: 0.22, ease: 'back' },
      { at: 1.35, actor: 'th', do: 'scaleTo', amount: K2, dur: 0.22, ease: 'back' }, { at: 1.4, actor: 'dk', do: 'scaleTo', amount: K2, dur: 0.22, ease: 'back' },
    )
    b.s(1.05, 'boing').s(1.35, 'boing')
    b.c(frame(1.0, 0.7, HIGH))
    // 飄起來
    const UP = 1.6
    const TY = r1(TG - 13), DY = r1(DG - 13)
    b.m(
      { at: UP, actor: 'th', do: 'moveTo', to: { x: 60, y: TY }, dur: 0.9, ease: 'out' },
      { at: r2(UP + 0.1), actor: 'dk', do: 'moveTo', to: { x: 102, y: DY }, dur: 0.9, ease: 'out' },
    )
    b.m(crs(1.7, 'crab-guard-scared'), { at: 1.7, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, shs(1.8, 'shrimp-guard-scared'), { at: 1.8, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 })
    // 搶高：「我比較高！」一個往上一竄，另一個馬上竄得更高
    const race: [number, 'th' | 'dk', number, number][] = [[1.95, 'th', 61, r1(TY - 1)], [2.2, 'dk', 101, r1(DY - 3)], [2.45, 'th', 63, r1(TY - 4)]]
    for (const [at, who, x, y] of race) {
      b.m({ at, actor: who, do: 'moveTo', to: { x, y }, dur: 0.2, ease: 'out' }, { at, actor: who, do: 'squash', amount: -0.12, dur: 0.22 }, { at, actor: who, do: 'tilt', amount: who === 'th' ? -8 : 8, dur: 0.3 })
      b.f({ at, kind: 'burst', actor: who, emoji: '💨', n: 2, dy: 14, scale: 0.7, dur: 0.3 })
      b.s(at, 'boing')
    }
    // 慢慢靠近——咚！
    b.m(
      { at: 2.7, actor: 'th', do: 'moveTo', to: { x: 70, y: r1(TY - 3) }, dur: 0.3, ease: 'in' },
      { at: 2.7, actor: 'dk', do: 'moveTo', to: { x: 92, y: r1(DY - 3) }, dur: 0.3, ease: 'in' },
    )
    const BONK = 3.0
    b.m(
      { at: BONK, actor: 'th', do: 'moveTo', to: { x: 64, y: r1(TY - 2) }, dur: 0.2, ease: 'out' },
      { at: BONK, actor: 'dk', do: 'moveTo', to: { x: 98, y: r1(DY - 2) }, dur: 0.2, ease: 'out' },
      { at: BONK, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 }, { at: BONK, actor: 'dk', do: 'squash', amount: 0.15, dur: 0.2 },
    )
    b.f({ at: BONK, kind: 'burst', x: 81, y: 32, emoji: '💥', n: 1, scale: 1.3, dur: 0.35 }, { at: r2(BONK + 0.1), kind: 'burst', x: 81, y: 30, emoji: '⭐', n: 5, scale: 0.9, dur: 0.5 })
    b.c({ at: BONK, dur: 0.3, do: 'shake', amount: 1.1 })
    b.s(BONK, 'bonk')
    // 噗——洩氣滿天亂飛
    const PFF = 3.45
    const KD = r2(1 / (K1 * K2))
    b.m(
      ts(PFF, 'tumble'), ds(PFF, 'tumble'),
      { at: PFF, actor: 'th', do: 'scaleTo', amount: KD, dur: 0.35 }, { at: PFF, actor: 'dk', do: 'scaleTo', amount: KD, dur: 0.35 },
      { at: PFF, actor: 'th', do: 'moveTo', to: { x: 44, y: 30 }, dur: 0.35, ease: 'out' },
      { at: r2(PFF + 0.35), actor: 'th', do: 'moveTo', to: { x: 76, y: 26 }, dur: 0.3 },
      { at: r2(PFF + 0.65), actor: 'th', do: 'moveTo', to: { x: 54, y: 38 }, dur: 0.3 },
      { at: PFF, actor: 'th', do: 'spin', times: 3, dur: 0.95, pivot: 'center' },
      { at: PFF, actor: 'dk', do: 'moveTo', to: { x: 120, y: 30 }, dur: 0.35, ease: 'out' },
      { at: r2(PFF + 0.35), actor: 'dk', do: 'moveTo', to: { x: 90, y: 26 }, dur: 0.3 },
      { at: r2(PFF + 0.65), actor: 'dk', do: 'moveTo', to: { x: 108, y: 38 }, dur: 0.3 },
      { at: PFF, actor: 'dk', do: 'spin', times: -3, dur: 0.95, pivot: 'center' },
    )
    for (const at of [PFF, r2(PFF + 0.35), r2(PFF + 0.65)]) {
      b.f({ at, kind: 'burst', actor: 'th', emoji: '💨', n: 2, scale: 0.8, dur: 0.3 }, { at, kind: 'burst', actor: 'dk', emoji: '💨', n: 2, scale: 0.8, dur: 0.3 })
    }
    b.s(PFF, 'deflate').s(r2(PFF + 0.4), 'whoosh')
    // 咚、咚掉回地上頭暈
    const DROP = r2(PFF + 0.95)
    b.m(
      ts(DROP, 'dizzy'), { at: DROP, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, dur: 0.25, ease: 'in' },
      ds(r2(DROP + 0.12), 'dizzy'), { at: r2(DROP + 0.12), actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, dur: 0.25, ease: 'in' },
    )
    b.f({ at: r2(DROP + 0.3), kind: 'dizzy', actor: 'th', dur: 0.8 }, { at: r2(DROP + 0.4), kind: 'dizzy', actor: 'dk', dur: 0.8 })
    b.c(frame(r2(DROP - 0.1), 0.4, WC), { at: r2(DROP + 0.25), dur: 0.25, do: 'shake', amount: 0.9 })
    b.s(r2(DROP + 0.25), 'bonk').s(r2(DROP + 0.37), 'bonk')
    b.m(shs(r2(DROP + 0.3), 'shrimp-guard-giggle'), crs(r2(DROP + 0.35), 'crab-guard-giggle'), { at: r2(DROP + 0.5), actor: 'cr', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(DROP + 0.55), actor: 'sh', do: 'hop', amount: 2, dur: 0.2 })
    b.m(shs(r2(DROP + 1.2), 'shrimp-guard'), crs(r2(DROP + 1.2), 'crab-guard'))
    backToW1(b, r2(DROP + 1.0))
    drift(b, 0.2, r2(DROP + 1.85))
    b.say(1.55, '是腦！腦大到飛起來了！')
    return scene({ duration: r2(DROP + 1.85), bg: BG, actors: W1_ACTORS(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 他們看來看去，不說話了！——兩個人輪流抬下巴、伸長脖子踮腳比高（誰都想看起來比較大），一步一步靠近；鏡頭推近，鼻子對鼻子，
  // 眼睛中間一直噼啪冒電花，兩個人瞇眼、歪頭、上下打量；蝦兵抖著冒汗，蟹兵左看、右看（W2）
  stare: (() => {
    const b = new Bag()
    // 輪流踮腳比高、一步一步靠近
    const steps: [number, 'th' | 'dk', number, string][] = [[0.15, 'dk', 96, 'smug'], [0.6, 'th', 66, 'smug'], [1.05, 'dk', DX2, 'angry'], [1.5, 'th', TX2, 'angry']]
    for (const [at, who, x, pose] of steps) {
      b.m(
        who === 'dk' ? ds(at, pose) : ts(at, pose),
        { at, actor: who, do: 'moveTo', to: { x, y: who === 'dk' ? DG : TG }, dur: 0.3 },
        { at, actor: who, do: 'squash', amount: -0.2, dur: 0.42 },
        { at, actor: who, do: 'hop', amount: 4, dur: 0.42 },
      )
      b.s(at, 'tap')
    }
    // 鼻子對鼻子：鏡頭推近，眼睛中間噼啪
    b.c(frame(1.85, 0.4, { z: 1.6, c: { x: 81, y: 49 } }))
    for (const at of [2.0, 2.45, 2.9, 3.35]) b.f({ at, kind: 'burst', x: 81, y: 46, emoji: '⚡', n: 3, scale: 1, dur: 0.4 })
    b.s(2.0, 'laser').s(2.9, 'laser')
    // 上下打量：瞇眼、歪頭、往前頂
    // 你頂過來、我頂回去：一個往前一湊踮高，另一個就被頂得往後仰
    const pushes: [number, 'dk' | 'th'][] = [[2.1, 'dk'], [2.55, 'th'], [3.0, 'dk'], [3.4, 'th']]
    for (const [at, who] of pushes) {
      const other = who === 'dk' ? 'th' : 'dk'
      const k = who === 'dk' ? -1 : 1
      b.m(
        { at, actor: who, do: 'moveTo', to: { x: r1((who === 'dk' ? DX2 : TX2) + 3 * k), y: who === 'dk' ? DG : TG }, dur: 0.18 },
        { at, actor: who, do: 'squash', amount: -0.2, dur: 0.38 },
        { at, actor: who, do: 'tilt', amount: 10 * k, dur: 0.38 },
        { at, actor: other, do: 'moveTo', to: { x: r1((other === 'dk' ? DX2 : TX2) + 3 * k), y: other === 'dk' ? DG : TG }, dur: 0.18 },
        { at, actor: other, do: 'tilt', amount: 8 * k, dur: 0.38 },
        { at: r2(at + 0.25), actor: who, do: 'moveTo', to: { x: who === 'dk' ? DX2 : TX2, y: who === 'dk' ? DG : TG }, dur: 0.15 },
        { at: r2(at + 0.25), actor: other, do: 'moveTo', to: { x: other === 'dk' ? DX2 : TX2, y: other === 'dk' ? DG : TG }, dur: 0.15 },
      )
      b.s(at, 'boing')
    }
    b.c(frame(3.75, 0.45, WC))
    // 兩個兵：蝦兵抖、蟹兵左看右看
    b.m(shs(0.5, 'shrimp-guard-scared'), { at: 0.5, actor: 'sh', do: 'hop', amount: 2.5, dur: 0.25 })
    for (let at = 0.9; at < 4.0; at = r2(at + 0.4)) b.m({ at, actor: 'sh', do: 'shake', amount: 0.5, dur: 0.35 })
    b.f({ at: 0.9, kind: 'sweat', actor: 'sh', dur: 0.7 }, { at: 3.8, kind: 'sweat', actor: 'sh', dur: 0.6 })
    b.m(crs(1.0, 'crab-guard-scared'), { at: 1.0, actor: 'cr', do: 'hop', amount: 2.5, dur: 0.25 })
    for (const at of [3.8, 4.1]) b.m({ at, actor: 'cr', do: 'flip' }, { at, actor: 'cr', do: 'hop', amount: 1.5, dur: 0.18 })
    drift(b, 0.2, 4.5)
    b.say(0.9, '他們看來看去，不說話了！')
    return scene({ duration: 4.5, bg: BG, actors: W1_ACTORS(), ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),

  // 是大戰！浪打雷，雷打浪！——兩個人跳開擺架式：海龍王一跺，一道浪從他背後捲起來撲向雷公，嘩！雷公全身濕透（浪打雷）；
  // 海龍王再叫一道浪，雷公舉槌一敲，烏雲劈下一道雷，把浪打得噼啪炸開，水和電濺了海龍王一身（雷打浪）；
  // 兩個人衝過去撲成一團打架的煙，煙裡伸出靴子、鳥爪、鼓槌，碰碰碰；煙一炸開，兩個都焦黑冒煙，金冠飛出去掉在中間，兩個人咚地暈坐在地上；
  // 抖一抖，噗一團煙把黑灰甩掉（E）
  'end:戰': (() => {
    const b = new Bag()
    // 跳開擺架式
    b.m(
      ts(0.1, 'windup'), { at: 0.1, actor: 'th', do: 'moveTo', to: { x: 58, y: TG }, arc: 6, dur: 0.3 },
      ds(0.1, 'windup'), { at: 0.1, actor: 'dk', do: 'moveTo', to: { x: 104, y: DG }, arc: 6, dur: 0.3 },
    )
    b.c(frame(0.1, 0.4, WC))
    b.m(shs(0.3, 'shrimp-guard-scared'), crs(0.3, 'crab-guard-scared'))
    b.s(0.1, 'whoosh')
    /** 海龍王跺一下，背後捲起一道浪往左撲 */
    const wave = (id: string, at: number, to: number, dur: number) => {
      b.m(
        ds(r2(at - 0.25), 'windup'), ds(at, 'stomp'), { at, actor: 'dk', do: 'squash', amount: 0.16, dur: 0.2 },
        { at: r2(at + 0.05), actor: id, do: 'pop', dur: 0.25 },
        { at: r2(at + 0.3), actor: id, do: 'moveTo', to: { x: to, y: gy(40) }, dur, ease: 'in' },
      )
      b.f({ at, kind: 'puff', actor: 'dk', n: 6, dur: 0.4 })
      b.c({ at, dur: 0.2, do: 'shake', amount: 0.7 })
      b.s(at, 'bonk').s(r2(at + 0.05), 'rumble')
    }
    // 浪打雷
    wave('wv', 0.6, 66, 0.75)
    const WET = 1.65
    b.m(
      { at: WET, actor: 'wv', do: 'vanish', dur: 0.1 },
      { at: WET, actor: 'sp', do: 'pop', dur: 0.15 }, { at: r2(WET + 0.45), actor: 'sp', do: 'vanish', dur: 0.2 },
      ts(WET, 'soaked'), { at: WET, actor: 'th', do: 'shake', amount: 0.8, dur: 0.35 },
    )
    b.f({ at: WET, kind: 'burst', actor: 'th', emoji: '💦', n: 6, scale: 1.1, dur: 0.5 })
    b.c({ at: WET, dur: 0.25, do: 'shake', amount: 0.9 })
    b.s(WET, 'splash')
    b.m(ds(r2(WET + 0.1), 'laugh'), { at: r2(WET + 0.1), actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    // 雷打浪：再一道浪，雷公一敲，烏雲劈下來
    wave('wv2', 2.2, 92, 0.5)
    b.m(ts(2.35, 'windup'), ts(2.6, 'bang'), { at: 2.6, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 }, { at: 2.6, actor: 'cloud', do: 'squash', amount: 0.15, dur: 0.25 })
    const HIT = 2.75
    b.f(
      { at: HIT, kind: 'zap', actor: 'cloud', target: 'wv2', dur: 0.35 },
      { at: r2(HIT + 0.05), kind: 'burst', x: 96, y: 52, emoji: '⚡', n: 6, scale: 1.1, dur: 0.45 },
      { at: r2(HIT + 0.1), kind: 'burst', x: 98, y: 46, emoji: '💦', n: 6, scale: 1, dur: 0.45 },
    )
    b.m(
      { at: HIT, actor: 'wv2', do: 'shake', amount: 1.2, dur: 0.2 },
      { at: r2(HIT + 0.2), actor: 'wv2', do: 'vanish', dur: 0.1 },
      ds(r2(HIT + 0.15), 'frizz'), { at: r2(HIT + 0.15), actor: 'dk', do: 'shake', amount: 1, dur: 0.35 },
    )
    b.c({ at: HIT, dur: 0.3, do: 'shake', amount: 1.1 })
    b.s(HIT, 'crack').s(r2(HIT + 0.1), 'splash')
    // 衝過去撲成一團打架的煙
    const RUSH = 3.35
    b.m(
      ts(RUSH, 'walk'), { at: RUSH, actor: 'th', do: 'moveTo', to: { x: 74, y: TG }, dur: 0.22, ease: 'in' },
      ds(RUSH, 'walk'), { at: RUSH, actor: 'dk', do: 'moveTo', to: { x: 88, y: DG }, dur: 0.22, ease: 'in' },
    )
    const BRAWL = 3.57
    b.m({ at: BRAWL, actor: 'th', do: 'vanish', dur: 0.05 }, { at: BRAWL, actor: 'dk', do: 'vanish', dur: 0.05 }, { at: BRAWL, actor: 'fc', do: 'pop', dur: 0.15 })
    const imgs = ['fight-cloud', 'fight-cloud-2']
    for (let at = r2(BRAWL + 0.2), i = 0; at < 4.75; at = r2(at + 0.2), i++) {
      b.m({ at, actor: 'fc', do: 'swap', emoji: PR(imgs[i % 2]) }, { at, actor: 'fc', do: 'hop', amount: 3, dur: 0.18 }, { at, actor: 'fc', do: 'squash', amount: i % 2 ? 0.12 : -0.12, dur: 0.18 })
      b.m({ at, actor: 'fc', do: 'moveTo', to: { x: r1(81 + (i % 2 ? 5 : -5)), y: gy(50) }, dur: 0.18 })
      b.f({ at, kind: 'burst', x: r1(81 + (i % 3 - 1) * 12), y: r1(44 + (i % 2) * 10), emoji: ['💥', '⚡', '⭐', '💦'][i % 4], n: 1, scale: 1, dur: 0.25 })
      b.s(at, i % 2 ? 'bonk' : 'tap')
    }
    b.c({ at: BRAWL, dur: 1.1, do: 'shake', amount: 0.7 }, frame(BRAWL, 0.3, { z: 1.45, c: { x: 82, y: 52 } }))
    // 碰！煙炸開：兩個都焦黑，金冠飛出去
    const BOOM = 4.8
    b.m(
      { at: BOOM, actor: 'fc', do: 'swap', emoji: PR('fight-cloud-3') }, { at: BOOM, actor: 'fc', do: 'squash', amount: -0.15, dur: 0.25 },
      { at: r2(BOOM + 0.25), actor: 'fc', do: 'vanish', dur: 0.15 },
      { at: r2(BOOM + 0.05), actor: 'th', do: 'pop', dur: 0.1 }, ts(r2(BOOM + 0.05), 'zapped'), { at: r2(BOOM + 0.05), actor: 'th', do: 'moveTo', to: { x: 70, y: TG }, dur: 0.01 },
      { at: r2(BOOM + 0.05), actor: 'dk', do: 'pop', dur: 0.1 }, ds(r2(BOOM + 0.05), 'charred'), { at: r2(BOOM + 0.05), actor: 'dk', do: 'moveTo', to: { x: 92, y: DG }, dur: 0.01 },
      { at: r2(BOOM + 0.08), actor: 'crown', do: 'enter', from: KING_HEAD(92), dur: 0.01 },
      { at: r2(BOOM + 0.1), actor: 'crown', do: 'moveTo', to: CE, arc: 16, dur: 0.55, ease: 'linear' },
      { at: r2(BOOM + 0.1), actor: 'crown', do: 'spin', times: 2, dur: 0.55 },
    )
    b.f({ at: BOOM, kind: 'burst', x: 81, y: 52, emoji: '💥', n: 1, scale: 1.6, dur: 0.35 }, { at: r2(BOOM + 0.2), kind: 'burst', x: 81, y: 46, emoji: '⭐', n: 6, scale: 1, dur: 0.5 })
    b.c({ at: BOOM, dur: 0.35, do: 'shake', amount: 1.4 }, frame(BOOM, 0.4, WC))
    b.s(BOOM, 'bonk').s(r2(BOOM + 0.65), 'clink')
    // 冒煙，咚地暈坐在地上（還是黑的）
    const SIT = 5.5
    const DARK = 'brightness(0.32) saturate(0.6)'
    b.f({ at: r2(BOOM + 0.3), kind: 'blow', actor: 'th', dx: 0, dy: -4, to: { x: 62, y: 18 }, dur: 0.7 }, { at: r2(BOOM + 0.35), kind: 'blow', actor: 'dk', dx: 0, dy: -4, to: { x: 100, y: 18 }, dur: 0.7 })
    b.m(
      ts(SIT, 'dizzy'), { at: SIT, actor: 'th', do: 'tint', filter: DARK }, { at: SIT, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, arc: 3, dur: 0.25 },
      ds(r2(SIT + 0.08), 'sitdaze'), { at: r2(SIT + 0.08), actor: 'dk', do: 'tint', filter: DARK }, { at: r2(SIT + 0.08), actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, arc: 3, dur: 0.25 },
    )
    b.f({ at: r2(SIT + 0.3), kind: 'dizzy', actor: 'th', dur: 1.0 }, { at: r2(SIT + 0.35), kind: 'dizzy', actor: 'dk', dur: 1.0 })
    b.s(r2(SIT + 0.25), 'plop')
    // 抖一抖，噗！黑灰甩掉（E）
    const CLEAN = 5.95
    b.m({ at: r2(CLEAN - 0.25), actor: 'th', do: 'shake', amount: 0.8, dur: 0.25 }, { at: r2(CLEAN - 0.2), actor: 'dk', do: 'shake', amount: 0.8, dur: 0.25 })
    poof(b, CLEAN, { x: TX1, y: 60 }, 2.2)
    poof(b, r2(CLEAN + 0.05), { x: DX1, y: 62 }, 2.2)
    b.m({ at: r2(CLEAN + 0.05), actor: 'th', do: 'tint', filter: '' }, { at: r2(CLEAN + 0.1), actor: 'dk', do: 'tint', filter: '' })
    b.m(shs(5.2, 'shrimp-guard'), crs(5.2, 'crab-guard'))
    drift(b, 0.2, 6.6)
    b.say(1.05, '是大戰！浪打雷，雷打浪！')
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [
        // 浪從海龍王背後捲起來，所以排在他前面（畫在他後面）
        { id: 'wv', emoji: 'prop:dk-wave', x: 118, y: gy(40), size: 40, flip: true, hidden: true },
        { id: 'wv2', emoji: 'prop:dk-wave', x: 120, y: gy(36), size: 36, flip: true, hidden: true },
        ...W2_ACTORS(),
        { id: 'sp', emoji: 'prop:splash', x: 62, y: gy(34), size: 34, hidden: true },
        { id: 'fc', emoji: PR('fight-cloud'), x: 81, y: gy(50), size: 50, hidden: true },
        crown({ hidden: true }),
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是大笑！他們笑到起不來了！——鼻子對鼻子瞪著，雷公的翅膀掉下一根羽毛，飄啊飄，落在海龍王的鼻子上搔啊搔；
  // 海龍王憋、憋、憋不住，噗哈哈哈笑出來；雷公看他笑成那樣，也憋不住笑出來；兩個人捧著肚子笑、笑倒在地上（金冠飛起來滾到中間），滾一圈撞在一起，
  // 雷公躺著拍手、海龍王踢腳（說「笑到起不來了」），笑到沒力癱成一片；
  // 笑到頭暈，坐在地上還在一抽一抽地笑（E）
  'end:笑': (() => {
    const b = new Bag()
    // 羽毛從雷公的翅膀掉下來，飄到海龍王的鼻子上
    const NOSE: Vec = { x: 87, y: 49 }
    b.m({ at: 0.15, actor: 'th', do: 'shake', amount: 0.4, dur: 0.2 }, { at: 0.2, actor: 'fe', do: 'pop', dur: 0.15 })
    const path: Vec[] = [{ x: 80, y: 40 }, { x: 74, y: 44 }, { x: 82, y: 47 }, NOSE]
    path.forEach((p, i) => b.m({ at: r2(0.3 + i * 0.2), actor: 'fe', do: 'moveTo', to: p, dur: 0.2 }))
    b.m({ at: 0.3, actor: 'fe', do: 'tilt', amount: 25, dur: 0.4 }, { at: 0.7, actor: 'fe', do: 'tilt', amount: -25, dur: 0.4 })
    // 羽毛飄的時候，兩個人還在互頂、瞪著它看
    b.m(
      { at: 0.35, actor: 'th', do: 'squash', amount: -0.15, dur: 0.35 }, { at: 0.35, actor: 'th', do: 'tilt', amount: -8, dur: 0.35 },
      { at: 0.6, actor: 'dk', do: 'squash', amount: -0.15, dur: 0.35 }, { at: 0.6, actor: 'dk', do: 'tilt', amount: 8, dur: 0.35 },
      ds(0.85, 'surprised'), { at: 0.85, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 },
    )
    b.c(frame(0.3, 0.5, { z: 1.6, c: { x: 84, y: 49 } }), frame(1.9, 0.5, WC))
    // 搔啊搔
    for (const at of [1.1, 1.3, 1.5]) b.m({ at, actor: 'fe', do: 'tilt', amount: 30, dur: 0.18 }, { at, actor: 'dk', do: 'squash', amount: 0.06, dur: 0.18 })
    b.f({ at: 1.1, kind: 'pop', actor: 'dk', emoji: '❗', scale: 0.9, dur: 0.35 })
    b.s(1.1, 'tap').s(1.3, 'tap')
    b.m({ at: 1.35, actor: 'dk', do: 'shake', amount: 0.6, dur: 0.35 })
    // 噗哈哈：海龍王笑出來，羽毛飛走
    const HA = 1.75
    b.m(ds(HA, 'laugh'), { at: HA, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 }, { at: HA, actor: 'fe', do: 'moveTo', to: { x: 110, y: 20 }, dur: 0.4 }, { at: r2(HA + 0.4), actor: 'fe', do: 'vanish', dur: 0.1 })
    b.f({ at: HA, kind: 'burst', x: 100, y: 26, emoji: '😆', n: 1, scale: 1, dur: 0.4 })
    b.s(HA, 'hic')
    // 雷公看他笑成那樣，也憋不住
    b.m(ts(1.95, 'surprised'), { at: 2.2, actor: 'th', do: 'shake', amount: 0.5, dur: 0.25 }, ts(2.45, 'laugh'), { at: 2.45, actor: 'th', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: 2.2, actor: 'dk', do: 'hop', amount: 2.5, dur: 0.22 })
    b.s(2.45, 'hic')
    // 一起捧著肚子大笑
    const BELLY = 2.85
    b.m({ at: BELLY, actor: 'dk', do: 'hop', amount: 3, dur: 0.22 }, { at: r2(BELLY + 0.1), actor: 'th', do: 'hop', amount: 3, dur: 0.22 }, { at: BELLY, actor: 'dk', do: 'squash', amount: 0.12, dur: 0.25 })
    b.f({ at: BELLY, kind: 'burst', x: 100, y: 30, emoji: '😂', n: 1, scale: 0.9, dur: 0.35 })
    b.s(BELLY, 'hic')
    // 笑倒了：往後一倒，金冠「啵」地飛起來、滾到中間
    const DOWN = 3.2
    b.m(
      ds(DOWN, 'rolllaugh'), { at: DOWN, actor: 'dk', do: 'moveTo', to: { x: 102, y: DG }, dur: 0.15 },
      { at: DOWN, actor: 'crown', do: 'enter', from: KING_HEAD(98), dur: 0.01 },
      { at: r2(DOWN + 0.02), actor: 'crown', do: 'moveTo', to: CE, arc: 18, dur: 0.55, ease: 'linear' },
      { at: r2(DOWN + 0.02), actor: 'crown', do: 'spin', times: 2, dur: 0.55 },
      ts(r2(DOWN + 0.15), 'rolllaugh'), { at: r2(DOWN + 0.15), actor: 'th', do: 'moveTo', to: { x: 60, y: TG }, dur: 0.15 },
    )
    b.c({ at: DOWN, dur: 0.2, do: 'shake', amount: 0.6 })
    b.s(DOWN, 'plop').s(r2(DOWN + 0.57), 'clink')
    // 在地上滾一圈——滾過頭，兩個人撞在一起
    const ROLL = 3.65
    b.m(
      { at: ROLL, actor: 'dk', do: 'moveTo', to: { x: 90, y: DG }, dur: 0.45 }, { at: ROLL, actor: 'dk', do: 'spin', times: -1, dur: 0.45, pivot: 'center' },
      { at: ROLL, actor: 'th', do: 'moveTo', to: { x: 72, y: TG }, dur: 0.45 }, { at: ROLL, actor: 'th', do: 'spin', times: 1, dur: 0.45, pivot: 'center' },
    )
    b.s(ROLL, 'whoosh')
    const CLUNK = r2(ROLL + 0.45)
    b.m(
      { at: CLUNK, actor: 'dk', do: 'moveTo', to: { x: 97, y: DG }, arc: 3, dur: 0.25, ease: 'out' }, { at: CLUNK, actor: 'dk', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: CLUNK, actor: 'th', do: 'moveTo', to: { x: 64, y: TG }, arc: 3, dur: 0.25, ease: 'out' }, { at: CLUNK, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 },
    )
    b.f({ at: CLUNK, kind: 'burst', x: 81, y: 56, emoji: '⭐', n: 4, scale: 0.8, dur: 0.4 })
    b.s(CLUNK, 'bonk')
    // 還在笑：雷公躺著拍手、海龍王抱著肚子踢腳（金冠已經掉了，只能用沒有冠的 rolllaugh）
    const POUND = r2(CLUNK + 0.35)
    b.m(ts(POUND, 'clap'))
    for (const [k, at] of [POUND, r2(POUND + 0.25), r2(POUND + 0.5)].entries()) {
      b.m({ at, actor: 'th', do: 'hop', amount: 2, dur: 0.15 }, { at: r2(at + 0.1), actor: 'dk', do: 'tilt', amount: k % 2 ? -12 : 12, dur: 0.2 })
      b.s(at, 'tap')
    }
    b.f({ at: POUND, kind: 'burst', x: 56, y: 34, emoji: '🤣', n: 1, scale: 0.9, dur: 0.35 }, { at: r2(POUND + 0.4), kind: 'burst', x: 106, y: 34, emoji: '😂', n: 1, scale: 0.9, dur: 0.35 })
    b.s(POUND, 'hic')
    // 笑到沒力，癱成一片
    const LIMP = r2(POUND + 0.8)
    b.m(ts(LIMP, 'slump'), { at: LIMP, actor: 'th', do: 'squash', amount: 0.15, dur: 0.3 }, { at: r2(LIMP + 0.08), actor: 'dk', do: 'tilt', amount: 0, dur: 0.15 }, { at: r2(LIMP + 0.08), actor: 'dk', do: 'squash', amount: 0.22, dur: 0.35 })
    b.f({ at: r2(LIMP + 0.15), kind: 'sweat', actor: 'th', dur: 0.5 }, { at: r2(LIMP + 0.2), kind: 'sweat', actor: 'dk', dur: 0.5 })
    b.s(LIMP, 'deflate')
    // 兩個兵也被傳染，偷笑
    b.m(shs(3.2, 'shrimp-guard-giggle'), { at: 3.4, actor: 'sh', do: 'hop', amount: 2, dur: 0.2 }, crs(3.3, 'crab-guard-giggle'), { at: 3.6, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 })
    // 笑到頭暈，坐起來還在一抽一抽地笑（E）
    const SIT = r2(LIMP + 0.55)
    b.m(shs(r2(SIT + 0.3), 'shrimp-guard'), crs(r2(SIT + 0.3), 'crab-guard'))
    b.m(
      ts(SIT, 'dizzy'), { at: SIT, actor: 'th', do: 'moveTo', to: { x: TX1, y: TG }, dur: 0.2 }, { at: SIT, actor: 'th', do: 'tilt', amount: 0, dur: 0.1 },
      ds(r2(SIT + 0.08), 'sitdaze'), { at: r2(SIT + 0.08), actor: 'dk', do: 'moveTo', to: { x: DX1, y: DG }, dur: 0.2 }, { at: r2(SIT + 0.08), actor: 'dk', do: 'tilt', amount: 0, dur: 0.1 },
    )
    b.f({ at: r2(SIT + 0.2), kind: 'dizzy', actor: 'th', dur: 1.1 }, { at: r2(SIT + 0.25), kind: 'dizzy', actor: 'dk', dur: 1.1 })
    for (const at of [r2(SIT + 0.5), r2(SIT + 0.85)]) b.m({ at, actor: 'th', do: 'hop', amount: 1.5, dur: 0.15 }, { at: r2(at + 0.1), actor: 'dk', do: 'hop', amount: 1.5, dur: 0.15 })
    b.s(r2(SIT + 0.5), 'hic')
    drift(b, 0.2, r2(SIT + 1.0))
    b.say(3.05, '是大笑！他們笑到起不來了！')
    return scene({
      duration: r2(SIT + 1.0),
      bg: BG,
      actors: [...W2_ACTORS(), crown({ hidden: true }), { id: 'fe', emoji: '🪶', x: 78, y: 40, size: 10, float: true, pivot: 'center', hidden: true }],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 是大叫！叫到下大雨了！——（2026-12-05 收件時「哭」換成「叫」，退修重排成比誰叫得大聲）兩個人跳開，海龍王吸一大口氣，張開大嘴對雷公大叫：
  // 一道黃色聲波（shout-wave）撲過去，雷公被吹得往後滑、羽毛亂飛；雷公舉槌叫回去，聲波更大，海龍王被吹得往後仰、龍鬚往後飛；兩個兵被吹得往後退。
  // 最後兩個一起叫到最大（wail：嘴張到最大、叫到眼淚都噴出來），聲波一圈比一圈大（說「是大叫」）；烏雲被嚇哭（cloud-cry）下起大雨（唸到「下大雨」時雨已經在下），
  // 海被震起一道大浪，把大家全沖翻、金冠沖掉；水退了，大家濕答答地坐在原地頭暈，雲哭完飄回去（E）
  'end:叫': (() => {
    const b = new Bag()
    /** 兩個人的嘴（跳開以後）：聲波從這裡出去 */
    const TX = 56, DX = 106
    const TM: Vec = { x: 64, y: 55 }, DM: Vec = { x: 97, y: 56 }
    /** 一道聲波：從嘴巴冒出來，往對方飛過去、越飛越大，然後散掉 */
    const shout = (id: string, at: number, from: Vec, to: Vec, k: number, dur = 0.4) => {
      b.m(
        { at, actor: id, do: 'enter', from, dur: 0.01 },
        { at, actor: id, do: 'pop', dur: 0.08 },
        { at: r2(at + 0.02), actor: id, do: 'moveTo', to, dur, ease: 'out' },
        { at: r2(at + 0.02), actor: id, do: 'scaleTo', amount: k, dur, ease: 'out' },
        { at: r2(at + dur), actor: id, do: 'vanish', dur: 0.1 },
      )
    }
    // 跳開，擺好架式
    b.m(
      ts(0.1, 'angry'), { at: 0.1, actor: 'th', do: 'moveTo', to: { x: TX, y: TG }, arc: 5, dur: 0.3 },
      ds(0.1, 'angry'), { at: 0.1, actor: 'dk', do: 'moveTo', to: { x: DX, y: DG }, arc: 5, dur: 0.3 },
    )
    b.s(0.1, 'whoosh')
    // 第一回：海龍王吸一大口氣——大叫！
    b.m({ at: 0.5, actor: 'dk', do: 'squash', amount: -0.2, dur: 0.35 })
    b.f({ at: 0.5, kind: 'blow', x: 82, y: 50, to: DM, dur: 0.3 })
    b.s(0.5, 'gulp')
    const S1 = 0.85
    b.m(ds(S1, 'fangs'), { at: S1, actor: 'dk', do: 'squash', amount: 0.14, dur: 0.25 }, { at: S1, actor: 'dk', do: 'moveTo', to: { x: 102, y: DG }, dur: 0.15 })
    shout('v1', S1, DM, { x: 70, y: 56 }, 1.6)
    shout('v2', r2(S1 + 0.2), DM, { x: 74, y: 56 }, 1.3)
    b.c({ at: S1, dur: 0.3, do: 'shake', amount: 0.8 }, frame(0.4, 0.4, { z: 1.42, c: { x: 80, y: 51 } }))
    b.s(S1, 'rumble').s(S1, 'whoosh')
    // 雷公被吹得往後滑、羽毛亂飛；蝦兵往後退
    b.m(
      ts(r2(S1 + 0.2), 'blown'), { at: r2(S1 + 0.2), actor: 'th', do: 'moveTo', to: { x: 48, y: TG }, dur: 0.35, ease: 'out' },
      { at: r2(S1 + 0.2), actor: 'th', do: 'shake', amount: 0.8, dur: 0.4 },
      { at: r2(S1 + 0.3), actor: 'sh', do: 'moveTo', to: { x: r1(SHX - 5), y: GG }, dur: 0.3 }, { at: r2(S1 + 0.3), actor: 'sh', do: 'tilt', amount: -12, dur: 0.35 },
    )
    b.f({ at: r2(S1 + 0.25), kind: 'burst', x: 50, y: 50, emoji: '🪶', n: 4, scale: 0.8, dur: 0.5 })
    // 第二回：雷公舉槌——叫回去，聲波更大
    const S2 = 1.75
    b.m(ts(r2(S2 - 0.3), 'windup'), { at: r2(S2 - 0.3), actor: 'th', do: 'squash', amount: -0.2, dur: 0.3 }, { at: r2(S2 - 0.3), actor: 'th', do: 'moveTo', to: { x: TX, y: TG }, dur: 0.25 })
    b.s(r2(S2 - 0.3), 'gulp')
    b.m(ts(S2, 'frenzy'), { at: S2, actor: 'th', do: 'squash', amount: 0.14, dur: 0.25 }, { at: S2, actor: 'th', do: 'moveTo', to: { x: 60, y: TG }, dur: 0.15 })
    shout('u1', S2, TM, { x: 94, y: 55 }, 1.9)
    shout('u2', r2(S2 + 0.18), TM, { x: 90, y: 55 }, 1.6)
    b.c({ at: S2, dur: 0.3, do: 'shake', amount: 1 })
    b.s(S2, 'rumble').s(S2, 'crack')
    // 海龍王被吹得往後仰、龍鬚往後飛；蟹兵往後退
    b.m(
      ds(r2(S2 + 0.2), 'scared'), { at: r2(S2 + 0.2), actor: 'dk', do: 'moveTo', to: { x: 112, y: DG }, dur: 0.35, ease: 'out' },
      { at: r2(S2 + 0.2), actor: 'dk', do: 'tilt', amount: 12, dur: 0.45 },
      { at: r2(S2 + 0.3), actor: 'cr', do: 'moveTo', to: { x: r1(CRX + 5), y: GG }, dur: 0.3 }, { at: r2(S2 + 0.3), actor: 'cr', do: 'tilt', amount: 12, dur: 0.35 },
    )
    b.f({ at: r2(S2 + 0.25), kind: 'burst', x: 110, y: 46, emoji: '💨', n: 3, scale: 0.9, dur: 0.45 })
    // 最高潮：兩個一起叫到最大，聲波一圈比一圈大
    const MAX = 2.55
    b.m(
      ts(MAX, 'wail'), { at: MAX, actor: 'th', do: 'moveTo', to: { x: TX, y: TG }, dur: 0.2 }, { at: MAX, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
      ds(MAX, 'wail'), { at: MAX, actor: 'dk', do: 'moveTo', to: { x: DX, y: DG }, dur: 0.2 }, { at: MAX, actor: 'dk', do: 'hop', amount: 3, dur: 0.25 },
    )
    b.c(frame(r2(MAX - 0.1), 0.45, { z: 1.18, c: { x: 82, y: 47 } }))
    const RINGS = [0, 0.3, 0.6, 0.9, 1.2]
    RINGS.forEach((dt, i) => {
      const at = r2(MAX + 0.05 + dt)
      // 兩邊的聲波在中間撞在一起，一圈比一圈大
      shout(`L${i}`, at, TM, { x: 76, y: 55 }, r2(1.2 + 0.15 * i), 0.4)
      shout(`R${i}`, r2(at + 0.15), DM, { x: 86, y: 56 }, r2(1.2 + 0.15 * i), 0.4)
      b.m({ at, actor: 'th', do: 'shake', amount: 0.6, dur: 0.25 }, { at: r2(at + 0.05), actor: 'dk', do: 'shake', amount: 0.6, dur: 0.25 })
      b.c({ at, dur: 0.25, do: 'shake', amount: 0.5 + 0.15 * i })
      b.s(at, 'rumble')
    })
    for (let at = MAX; at < 3.9; at = r2(at + 0.45)) b.f({ at, kind: 'fountain', actor: 'th', n: 6, dur: 0.45 }, { at: r2(at + 0.1), kind: 'fountain', actor: 'dk', n: 6, dur: 0.45 })
    // 兩個兵摀不住耳朵，抖
    b.m(shs(MAX, 'shrimp-guard-scared'), crs(MAX, 'crab-guard-scared'), { at: r2(MAX + 0.2), actor: 'sh', do: 'shake', amount: 0.8, dur: 1.0 }, { at: r2(MAX + 0.25), actor: 'cr', do: 'shake', amount: 0.8, dur: 1.0 })
    // 烏雲被嚇哭，飄過來下大雨（唸到「下大雨」時已經在下）
    const CRY = 2.9
    b.m({ at: CRY, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-cry' }, { at: CRY, actor: 'cloud', do: 'moveTo', to: { x: 74, y: 27 }, dur: 0.4 }, { at: CRY, actor: 'cloud', do: 'scaleTo', amount: 1.2, dur: 0.4 }, { at: r2(CRY + 0.4), actor: 'cloud', do: 'shake', amount: 0.6, dur: 0.4 })
    b.s(CRY, 'blip')
    for (let at = r2(CRY + 0.25); at < 5.0; at = r2(at + 0.3)) b.f({ at, kind: 'rain', actor: 'cloud', n: 9, scale: 1.6, dur: 0.6 }, { at: r2(at + 0.15), kind: 'rain', x: 100, y: 22, n: 7, scale: 1.4, dur: 0.6 })
    // 海被震起浪
    b.m({ at: 3.2, actor: 'w1', do: 'pop', dur: 0.3 }, { at: 3.5, actor: 'w1', do: 'scaleTo', amount: 1.4, dur: 0.6 }, { at: 3.5, actor: 'w1', do: 'shake', amount: 0.5, dur: 0.8 })
    b.s(3.2, 'splash')
    // 一道大浪打過來，大家都翻跟斗
    const SURGE = 4.3
    b.m(
      { at: SURGE, actor: 'w1', do: 'vanish', dur: 0.1 },
      { at: SURGE, actor: 'big', do: 'pop', dur: 0.2 },
      { at: r2(SURGE + 0.15), actor: 'big', do: 'moveTo', to: { x: -50, y: gy(80) }, dur: 1.05, ease: 'in' },
      { at: r2(SURGE + 1.2), actor: 'big', do: 'vanish', dur: 0.05 },
    )
    b.c({ at: SURGE, dur: 1.0, do: 'shake', amount: 0.8 })
    b.s(SURGE, 'rumble').s(r2(SURGE + 0.3), 'splash')
    /** 被浪打到：翻一圈跳起來，落回原位 */
    const tumble = (id: string, at: number, pose: Move | null, home: Vec, land: Move | null, h = 14) => {
      b.m(
        ...(pose ? [pose] : []),
        { at, actor: id, do: 'tilt', amount: 0, dur: 0.05 },
        { at, actor: id, do: 'moveTo', to: { x: r1(home.x - 10), y: r1(home.y - h) }, dur: 0.3, ease: 'out' },
        { at, actor: id, do: 'spin', times: -1, dur: 0.55, pivot: 'center' },
        { at: r2(at + 0.3), actor: id, do: 'moveTo', to: home, dur: 0.3, ease: 'in' },
        ...(land ? [land] : []),
      )
      b.f({ at, kind: 'burst', actor: id, emoji: '💦', n: 4, scale: 0.8, dur: 0.4 })
    }
    tumble('cr', r2(SURGE + 0.15), crs(r2(SURGE + 0.15), 'crab-guard-wet'), { x: CRX, y: GG }, null, 12)
    tumble('dk', r2(SURGE + 0.35), ds(r2(SURGE + 0.35), 'tumble'), { x: DX1, y: DG }, ds(r2(SURGE + 0.95), 'sitdaze'), 16)
    tumble('th', r2(SURGE + 0.6), ts(r2(SURGE + 0.6), 'tumble'), { x: TX1, y: TG }, ts(r2(SURGE + 1.2), 'dizzy'), 16)
    tumble('sh', r2(SURGE + 0.8), shs(r2(SURGE + 0.8), 'shrimp-guard-wet'), { x: SHX, y: GG }, null, 12)
    // 金冠沖掉了
    const OFF = r2(SURGE + 0.95)
    b.m(
      { at: OFF, actor: 'crown', do: 'enter', from: KING_HEAD(DX1), dur: 0.01 },
      { at: r2(OFF + 0.02), actor: 'crown', do: 'moveTo', to: CE, arc: 12, dur: 0.5, ease: 'linear' },
      { at: r2(OFF + 0.02), actor: 'crown', do: 'spin', times: -2, dur: 0.5 },
    )
    b.s(r2(OFF + 0.52), 'clink').s(r2(SURGE + 0.95), 'plop').s(r2(SURGE + 1.5), 'plop')
    // 濕答答，滴水；雲哭完，飄回去
    const DRIP = r2(SURGE + 1.5)
    b.f({ at: DRIP, kind: 'burst', actor: 'dk', emoji: '💧', n: 4, scale: 0.6, dur: 0.5 }, { at: r2(DRIP + 0.1), kind: 'burst', actor: 'th', emoji: '💧', n: 4, scale: 0.6, dur: 0.5 })
    b.f({ at: r2(DRIP + 0.1), kind: 'dizzy', actor: 'dk', dur: 1.1 }, { at: r2(DRIP + 0.2), kind: 'dizzy', actor: 'th', dur: 1.1 })
    b.m({ at: r2(DRIP + 0.1), actor: 'cloud', do: 'swap', emoji: 'prop:cloud-dark' }, { at: r2(DRIP + 0.15), actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 0.6 }, { at: r2(DRIP + 0.15), actor: 'cloud', do: 'scaleTo', amount: r2(1 / 1.2), dur: 0.6 })
    // 兩個兵抖一抖，把水甩掉
    b.m({ at: r2(DRIP + 0.5), actor: 'sh', do: 'shake', amount: 0.8, dur: 0.3 }, shs(r2(DRIP + 0.8), 'shrimp-guard'), { at: r2(DRIP + 0.55), actor: 'cr', do: 'shake', amount: 0.8, dur: 0.3 }, crs(r2(DRIP + 0.85), 'crab-guard'))
    b.f({ at: r2(DRIP + 0.55), kind: 'burst', actor: 'sh', emoji: '💧', n: 4, scale: 0.6, dur: 0.4 }, { at: r2(DRIP + 0.6), kind: 'burst', actor: 'cr', emoji: '💧', n: 4, scale: 0.6, dur: 0.4 })
    b.c(frame(r2(DRIP - 0.1), 0.5, WC))
    const END = r2(DRIP + 1.05)
    b.say(r2(MAX + 0.15), '是大叫！叫到下大雨了！')
    /** 聲波（props-44 的 shout-wave 是往右的「)))」：海龍王叫向左要 flip） */
    const wave = (id: string, flip: boolean): Actor => ({ id, emoji: 'prop:shout-wave', x: 81, y: 52, size: 14, flip, float: true, pivot: 'center', hidden: true })
    return scene({
      duration: END,
      bg: BG,
      actors: [
        { id: 'w1', emoji: 'prop:dk-wave', x: 126, y: gy(30), size: 30, flip: true, hidden: true },
        ...W2_ACTORS(),
        wave('v1', true), wave('v2', true), wave('u1', false), wave('u2', false),
        ...RINGS.flatMap((_, i) => [wave(`L${i}`, false), wave(`R${i}`, true)]),
        crown({ hidden: true }),
        { id: 'big', emoji: 'prop:dk-wave', x: 150, y: gy(80), size: 80, flip: true, hidden: true },
      ],
      ...b.out(),
      camera: [start(WC), ...b.out().camera],
    })
  })(),

  // 蟹兵說，我最大！——兩個人還暈坐在地上；蟹兵看到地上的金冠，一跳一跳橫著走過去撿起來戴上（crab-guard-proud），
  // 再一跳，跳到海龍王的頭上，兩螯高高一舉（說「我最大」）；海龍王站起來抱著光頭臉紅（bald），雷公指著他們哈哈大笑，蝦兵也摀嘴笑；
  // 蟹兵在頭上左右橫著跳舞，海龍王伸手抓、抓個空——蟹兵跳到雷公頭上，換海龍王笑倒在地上打滾、雷公頂著蟹兵傻眼
  crab: (() => {
    const b = new Bag()
    b.f({ at: 0.2, kind: 'pop', actor: 'cr', emoji: '❗', scale: 0.9, dur: 0.4 })
    b.s(0.2, 'blip')
    // 橫著一跳一跳走過去
    const PICK: Vec = { x: 84, y: GG }
    for (let i = 0; i < 3; i++) {
      const at = r2(0.45 + i * 0.22)
      b.m({ at, actor: 'cr', do: 'moveTo', to: { x: r1(CRX + ((PICK.x - CRX) * (i + 1)) / 3), y: GG }, dur: 0.2 }, { at, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 })
      b.s(r2(at + 0.18), 'tap')
    }
    // 撿起來戴上
    const WEAR = 1.2
    const CR_HEAD: Vec = { x: r1(PICK.x - 0.04 * GS), y: r1(GG - 0.47 * GS) }
    b.m(
      { at: 1.15, actor: 'crown', do: 'moveTo', to: CR_HEAD, arc: 5, dur: 0.25 },
      { at: 1.15, actor: 'crown', do: 'spin', times: 1, dur: 0.25 },
      { at: r2(WEAR + 0.2), actor: 'crown', do: 'vanish', dur: 0.03 },
      crs(r2(WEAR + 0.2), 'crab-guard-proud'),
      { at: r2(WEAR + 0.2), actor: 'cr', do: 'hop', amount: 2.5, dur: 0.22 },
    )
    b.f({ at: r2(WEAR + 0.2), kind: 'burst', actor: 'cr', emoji: '✨', n: 4, scale: 0.8, dur: 0.45 })
    b.s(r2(WEAR + 0.2), 'clink')
    // 跳到海龍王的頭上
    const TOP: Vec = { x: 99, y: 42 }
    const UP = 1.75
    b.m({ at: UP, actor: 'cr', do: 'moveTo', to: TOP, arc: 10, dur: 0.4, ease: 'linear' })
    b.m({ at: r2(UP + 0.4), actor: 'dk', do: 'squash', amount: 0.1, dur: 0.2 }, { at: r2(UP + 0.4), actor: 'cr', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(UP, 'boing').s(r2(UP + 0.4), 'plop')
    b.c(frame(1.6, 0.5, { z: 1.5, c: { x: 94, y: 47 } }))
    // 我最大！
    const BIG = 2.3
    b.m({ at: BIG, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(BIG + 0.55), actor: 'cr', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: r2(BIG + 0.3), actor: 'cr', do: 'tilt', amount: 12, dur: 0.25 }, { at: r2(BIG + 0.8), actor: 'cr', do: 'tilt', amount: -12, dur: 0.25 }, { at: r2(BIG + 0.3), actor: 'dk', do: 'shake', amount: 0.5, dur: 0.3 })
    b.f({ at: BIG, kind: 'burst', actor: 'cr', emoji: '✨', n: 6, dy: -4, scale: 1, dur: 0.6 }, { at: r2(BIG + 0.5), kind: 'burst', actor: 'cr', emoji: '🎉', n: 5, dy: -6, scale: 1, dur: 0.6 })
    b.s(BIG, 'cheer')
    // 海龍王站起來抱著光頭臉紅；雷公哈哈大笑
    const STAND = 3.2
    const TOP2: Vec = { x: 99, y: 33 }
    b.m(ds(STAND, 'bald'), { at: STAND, actor: 'cr', do: 'moveTo', to: TOP2, dur: 0.15 }, { at: STAND, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(STAND + 0.25), actor: 'dk', do: 'shake', amount: 0.5, dur: 0.5 })
    b.f({ at: r2(STAND + 0.1), kind: 'sweat', actor: 'dk', dur: 0.6 })
    b.m(ts(r2(STAND + 0.2), 'laugh'), { at: r2(STAND + 0.2), actor: 'th', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(STAND + 0.6), actor: 'th', do: 'hop', amount: 3, dur: 0.25 })
    b.m(shs(r2(STAND + 0.3), 'shrimp-guard-giggle'), { at: r2(STAND + 0.5), actor: 'sh', do: 'hop', amount: 2, dur: 0.2 })
    b.c(frame(r2(STAND - 0.1), 0.5, WC))
    b.s(STAND, 'blip').s(r2(STAND + 0.2), 'hic')
    // 蟹兵在頭上得意地橫著跳舞
    for (const [k, at] of [3.55, 3.8].entries()) {
      b.m({ at, actor: 'cr', do: 'moveTo', to: { x: k ? 103 : 95, y: TOP2.y }, dur: 0.18 }, { at, actor: 'cr', do: 'hop', amount: 2.5, dur: 0.2 }, { at, actor: 'cr', do: 'tilt', amount: k ? 12 : -12, dur: 0.22 })
      b.s(at, 'tap')
    }
    // 海龍王伸手往上抓——蟹兵一跳，跳到雷公頭上；抓了個空
    const GRAB = 4.05
    const TH_TOP: Vec = { x: 63, y: 40 }
    b.m(ds(GRAB, 'catch'), { at: GRAB, actor: 'dk', do: 'hop', amount: 4, dur: 0.3 }, { at: GRAB, actor: 'cr', do: 'moveTo', to: TH_TOP, arc: 6, dur: 0.4, ease: 'linear' })
    b.f({ at: r2(GRAB + 0.3), kind: 'sweat', actor: 'dk', dur: 0.5 })
    b.s(GRAB, 'whoosh')
    const LAND = r2(GRAB + 0.4)
    b.m(
      ts(LAND, 'surprised'), { at: LAND, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 }, { at: LAND, actor: 'cr', do: 'squash', amount: 0.15, dur: 0.2 },
      { at: r2(LAND + 0.3), actor: 'cr', do: 'hop', amount: 3, dur: 0.22 },
    )
    b.f({ at: r2(LAND + 0.3), kind: 'burst', actor: 'cr', emoji: '✨', n: 5, dy: -4, scale: 0.9, dur: 0.45 })
    b.s(LAND, 'plop').s(r2(LAND + 0.3), 'cheer')
    // 換海龍王笑倒在地上打滾，雷公頂著蟹兵傻眼（定格）
    const ROFL = r2(LAND + 0.25)
    b.m(ds(ROFL, 'rolllaugh'), { at: ROFL, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 })
    for (const [k, at] of [r2(ROFL + 0.25), r2(ROFL + 0.5), r2(ROFL + 0.75)].entries()) b.m({ at, actor: 'dk', do: 'tilt', amount: k % 2 ? -14 : 14, dur: 0.22 })
    b.f({ at: r2(ROFL + 0.2), kind: 'burst', x: 104, y: 40, emoji: '🤣', n: 1, scale: 0.9, dur: 0.4 })
    b.m({ at: r2(ROFL + 0.55), actor: 'th', do: 'shake', amount: 0.5, dur: 0.3 }, { at: r2(ROFL + 0.8), actor: 'cr', do: 'hop', amount: 2.5, dur: 0.2 }, { at: r2(ROFL + 0.8), actor: 'cr', do: 'tilt', amount: 10, dur: 0.25 })
    b.f({ at: r2(ROFL + 0.5), kind: 'sweat', actor: 'th', dur: 0.5 })
    b.s(ROFL, 'hic').s(r2(ROFL + 0.5), 'hic')
    const END = r2(ROFL + 1.05)
    drift(b, 0.2, END)
    b.say(2.15, '蟹兵說，我最大！')
    // 蟹兵要走到兩個人前面，排到最後（畫在最上面）
    const actors = E_ACTORS()
    actors.push(...actors.splice(actors.findIndex((a) => a.id === 'cr'), 1))
    return scene({ duration: END, bg: BG, actors, ...b.out(), camera: [start(WC), ...b.out().camera] })
  })(),
}

export default scenes
