import { scene } from '../scene'
import { tongue } from '../../anim/shape'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 爸爸的肚子在叫：楊捷睿（hero:yang）和爸爸（hero:eric）的第三本。晚上的客廳（room，淡紫色的牆）。
// 爸爸站左邊、朝右（flip）；楊捷睿站右邊、朝左。鏡頭整本固定在 F（兩個人佔畫面高度五成多，頭上留一塊空給冒出來的東西）。
//
// 爸爸和楊捷睿在看書。——爸爸伸手拿著繪本給楊捷睿看，翻兩頁，楊捷睿指著笑；突然爸爸的肚子「咕——」一大聲：
//   肚子鼓一下、整個人抖、一道黃色聲波；繪本從爸爸手上彈飛，倒扣在楊捷睿頭上；肚子又叫一聲。
// 爸爸的肚子在叫！楊捷睿聽一聽。——楊捷睿把頭上的書丟掉；肚子又叫，兩個人跳一下；楊捷睿走過去把耳朵貼在爸爸肚子上——
//   肚子一鼓，把他彈飛一屁股坐下；他爬起來，再貼上去聽（W1）。
// 肚子裡有＿（全部都要；那個東西都從爸爸張開的嘴巴冒出來，先在頭上的空地亮相，再讓爸爸的身體跟著變；三段都從 W1 開始、回到 W1）：
//   蛙：青蛙從嘴巴跳出來、在半空停一下，落在爸爸頭上；爸爸蹲下、像青蛙一樣跳過去又跳回來；一隻蒼蠅飛來，
//     爸爸舌頭咻——一條粉紅色長舌頭捲到楊捷睿頭上的蒼蠅，鼓著臉吞下去，皺成一團；青蛙眨眼，跳走。
//   豹：小豹從嘴巴撲出來落在左邊空地叉腰；牠一衝出畫面，爸爸的腿也停不下來，跟著衝出去——從右邊跑回來，
//     在楊捷睿面前超過小豹，楊捷睿被風吹得轉一圈；第三圈爸爸一個急煞回到原位得意，小豹累到坐在地上吐舌頭、頭上繞星星，才慢慢跑走。
//   雷：一朵烏雲從嘴巴冒出來飄在頭上；爸爸舉手一拍肚子——轟！一道閃電劈在楊捷睿腳邊，他嚇得跳起來；
//     爸爸覺得好玩再拍一下，烏雲已經飄到他背後——閃電劈中他的屁屁，冒煙、整個人彈上天，落地吐舌頭搧屁屁跳；烏雲飄走。
// 都不是！爸爸是餓了。——楊捷睿伸手比「不是」；肚子又叫，爸爸眼睛發亮流口水，頭上一個想法泡泡：一碗飯；
//   楊捷睿舉手「我知道！」，退回去拿東西（W2）。
// 爸爸，吃＿（有目標；三樣東西都先舉在楊捷睿頭上亮相）：
//   蛋：一顆大雞蛋（亮相半秒），楊捷睿跑過去交給爸爸；爸爸拿蛋往自己的頭上敲：一下沒開、兩下撞出一個包、
//     第三下——啪，蛋在頭上開了，蛋汁流下來蓋住眼鏡，爸爸大哭；甩頭把蛋汁甩掉，楊捷睿笑翻（W2）。
//   瓜：楊捷睿頂著一顆比頭還大的西瓜、搖搖晃晃走過去；爸爸接過來舉高高，腿在抖、滿頭汗，張嘴想咬——
//     西瓜往下一倒，爸爸趴在地上、背上坐著大西瓜，只露頭和手；楊捷睿推開西瓜滾走，爸爸頭暈坐起來（W2）。
//   飯：楊捷睿舉著一大鍋堆成山的白飯，爸爸流口水，接過來仰頭一倒，飯一團一團掉進嘴裡，肚子越來越大；鍋子空了丟掉，
//     爸爸一屁股坐下摸圓肚子（E）。
// 肚子不叫了，屁屁叫了！——楊捷睿貼著肚子聽：沒有聲音，比個開心；屁屁那邊卻響了，爸爸站起來轉過身、摀嘴偷笑，
//   楊捷睿湊過去聽——噗！一大團屁雲把他吹得轉一圈坐到地上，捏著鼻子；爸爸轉回來大笑，兩個人一起笑。
// 聲音：咕嚕 rumble、翻書 tap、跳 boing、蒼蠅 blip、吞 gulp、跑 whoosh、急煞 slide、打雷 crack、敲蛋 tap／bonk／crack、
//   西瓜 bonk、倒飯 gulp、屁 toot。
//
// 站位（接戲靠這幾個數字）：
// 爸爸 size DS 46 站在 DX、朝右；楊捷睿 size YS 36。
// W1（等「肚子裡有＿」）：爸爸 hungry（雙手摸肚子），楊捷睿 listen 在 YX（耳朵貼著肚子）。
// W2（等「爸爸，吃＿」）：爸爸 hungry，楊捷睿 know 在 Y2（退後一步、舉手）。
// E（飯的結尾＝最後一頁的開頭）：爸爸 full 坐在 DX，楊捷睿 happy 在 YX。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Light = NonNullable<Clip['lights']>[number]

/** 晚上的客廳：淡紫色的牆、木頭地板 */
const BG = { top: '#D9D0F2', bottom: '#F5F1FD', floor: '#C08E5E', scenery: 'room' as const }
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
const gy = (size: number) => r1(77 - 0.42 * size)
/** 畫出來的大小（引擎會把 34 以下的放大，castScale） */
const eff = (size: number) => size * castScale(size)

/** 一段戲的動作、效果、鏡頭、聲音，加上中途才用到的角色（聲波一次一個） */
class Bag {
  moves: Move[] = []
  fx: Fx[] = []
  camera: Cam[] = []
  cues: Cue[] = []
  lights: Light[] = []
  extra: Actor[] = []
  m(...moves: (Move | Move[])[]) { for (const x of moves) Array.isArray(x) ? this.moves.push(...x) : this.moves.push(x); return this }
  f(...fx: Fx[]) { this.fx.push(...fx); return this }
  c(...cam: Cam[]) { this.camera.push(...cam); return this }
  s(at: number, sfx: Extract<Cue, { sfx: string }>['sfx']) { this.cues.push({ at, sfx }); return this }
  say(at: number, say: string) { this.cues.push({ at, say }); return this }
  add(a: Actor) { this.extra.push(a); return this }
  flash(at: number, level = -0.4) { this.lights.push({ at, dur: 0.06, level }, { at: r2(at + 0.12), dur: 0.25, level: 0 }); return this }
  out() {
    const by = <T extends { at: number }>(a: T[]) => [...a].sort((p, q) => p.at - q.at)
    return { moves: by(this.moves), fx: by(this.fx), camera: [start(F), ...by(this.camera)], cues: by(this.cues), lights: by(this.lights) }
  }
}

// —— 鏡頭：整本固定（換頁時大小不會一遠一近）
const MID: Vec = { x: 80, y: 45 }
type Frame = { z: number; c: Vec }
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const start = (f: Frame) => frame(-0.3, 0, f)
/** x 約 8～132、y 約 15～85 */
const F: Frame = { z: 1.3, c: { x: 70, y: 50 } }

// —— 爸爸（左、朝右）與楊捷睿（右、朝左）
const DS = 46
const DX = 58
const DY = gy(DS)
const YS = 36
const YY = gy(YS)
/** W1：耳朵貼著爸爸的肚子 */
const YX = 79
/** W2：退後一步 */
const Y2 = 94
/** E：飯吃完，站在坐著的爸爸旁邊 */
const YE = 90
/** 開場看書的位置 */
const Y0 = 100
const ER = (pose: string) => `hero:eric/${pose}`
const YG = (pose: string) => `hero:yang/${pose}`
const dad = (pose: string, x = DX, more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: ER(pose), x, y: DY, size: DS, flip: true, ...more })
const yang = (pose: string, x = YX, more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: YG(pose), x, y: YY, size: YS, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dad', do: 'swap', emoji: ER(pose) })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: YG(pose) })
const dm = (at: number, dur: number, x: number, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'dad', do: 'moveTo', to: { x, y: DY }, ...more })
const ym = (at: number, dur: number, x: number, more: Partial<Move> = {}): Move => ({ at, dur, actor: 'yang', do: 'moveTo', to: { x, y: YY }, ...more })
const hop = (at: number, actor: string, amount = 3, dur = 0.25): Move => ({ at, actor, do: 'hop', amount, dur })

/** 地上的角色圖上 (u, v) 那一點（畫布的 v 0.92 對到腳底 77） */
const onGround = (x: number, size: number, u: number, v: number, flip = false): Vec => {
  const e = eff(size)
  return { x: r1(x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(77 + (v - 0.92) * e) }
}
const dadAt = (u: number, v: number, x = DX, flip = true) => onGround(x, DS, u, v, flip)
/** 張開的嘴（surprised）、頭頂、肚子前面、屁股 */
const MOUTH = dadAt(0.41, 0.38)
const HEAD = dadAt(0.5, 0.06)
const BELLY = dadAt(0.3, 0.68)
const BUTT = dadAt(0.66, 0.72)
/** 楊捷睿 lift 兩手中間（東西舉在頭上）的高度 */
const yangUp = (x: number) => onGround(x, YS, 0.5, 0.06)
/** 一個 size 的道具，底部放在 bottom 的高度：中心 */
const sit = (x: number, size: number, bottom: number, k = 0.46): Vec => ({ x, y: r1(bottom - k * eff(size)) })

/** 肚子咕嚕叫：肚子（整個人）鼓一下、抖、一道聲波從肚子往前；k 是大小，left 是爸爸朝左時 */
const growl = (b: Bag, at: number, k = 1, from: Vec = BELLY, left = false) => {
  const id = `wave${b.extra.length}`
  const S = r1(9 * k)
  b.add({ id, emoji: 'prop:shout-wave', x: r1(from.x + (left ? -3 : 3)), y: from.y, size: S, float: true, flip: left, pivot: 'center', hidden: true })
  b.m({ at, actor: id, do: 'pop', dur: 0.1 },
    { at, actor: id, do: 'moveTo', to: { x: r1(from.x + (left ? -12 : 12) * k), y: from.y }, dur: 0.4, ease: 'out' },
    { at, actor: id, do: 'scaleTo', amount: 1.8, dur: 0.4, ease: 'out' },
    { at: r2(at + 0.4), actor: id, do: 'vanish', dur: 0.1 })
  b.m({ at, actor: 'dad', do: 'stretchTo', amount: 1.12, dur: 0.1, ease: 'out' }, { at: r2(at + 0.12), actor: 'dad', do: 'stretchTo', amount: 1 / 1.12, dur: 0.25, ease: 'back' })
  b.m({ at: r2(at + 0.05), actor: 'dad', do: 'shake', amount: 0.6 * k, dur: 0.3 })
  b.s(at, 'rumble')
  if (k >= 1) b.c({ at, dur: 0.3, do: 'shake', amount: 0.3 * k })
}

/** 東西從爸爸張開的嘴巴冒出來：先縮小藏在嘴裡，啵一聲長大飛到 to */
const outOfMouth = (b: Bag, at: number, id: string, to: Vec, dur = 0.35, arc = 6) => {
  b.m({ at, actor: id, do: 'pop', dur: 0.3 },
    { at, actor: id, do: 'moveTo', to, dur, arc, ease: 'out' })
  b.f({ at: r2(at + 0.05), kind: 'burst', ...MOUTH, emoji: '✨', n: 6, scale: 0.7, dur: 0.4 })
  b.s(at, 'blip')
}

/** 回到 W1：爸爸摸肚子、楊捷睿走回來貼著肚子聽（at 時楊捷睿要先在 from） */
const toW1 = (b: Bag, at: number, from: number) => {
  b.m(ds(at, 'hungry'), hop(at, 'dad', 2, 0.2))
  if (Math.abs(from - YX) > 1) b.m(ys(at, 'walk'), ym(at, 0.35, YX, { ease: 'out' }))
  b.m(ys(r2(at + 0.38), 'listen'), { at: r2(at + 0.38), actor: 'yang', do: 'squash', amount: -0.08, dur: 0.2 })
  growl(b, r2(at + 0.6), 0.7)
  return r2(at + 1.15)
}

/** 回到 W2：爸爸摸肚子、楊捷睿走回 Y2 舉手 */
const toW2 = (b: Bag, at: number, from: number) => {
  b.m(ds(at, 'hungry'), hop(at, 'dad', 2, 0.2))
  if (Math.abs(from - Y2) > 1) b.m(ys(at, 'walk'), ym(at, 0.35, Y2, { ease: 'out' }))
  b.m(ys(r2(at + 0.38), 'know'), hop(r2(at + 0.38), 'yang', 3, 0.25))
  growl(b, r2(at + 0.6), 0.7)
  return r2(at + 1.15)
}

/** 楊捷睿把東西舉在頭上亮相（lift）：回傳舉好的位置 */
const upOf = (size: number, x: number, k = 0.42): Vec => ({ x, y: r1(yangUp(x).y + 1 - k * eff(size)) })
const showOff = (b: Bag, id: string, size: number, x = Y2) => {
  b.m(ys(0.05, 'lift'), { at: 0.05, actor: id, do: 'pop', dur: 0.25 }, hop(0.1, 'yang', 3, 0.25), hop(0.1, id, 3, 0.25))
  b.f({ at: 0.1, kind: 'burst', ...upOf(size, x), emoji: '✨', n: 7, scale: 0.9, dur: 0.5 })
  b.s(0.05, 'blip')
  b.m({ at: 0.4, actor: id, do: 'tilt', amount: 10, dur: 0.3 })
}

const scenes: Scenes = {
  // 爸爸和楊捷睿在看書。——繪本翻兩頁、楊捷睿指著笑；肚子咕——一大聲，繪本彈飛、倒扣在楊捷睿頭上
  read: (() => {
    const b = new Bag()
    const BS = 13
    const HAND = dadAt(0.12, 0.45)
    const BOOK: Vec = { x: r1(HAND.x + 5), y: r1(HAND.y - 5) }
    b.m(ys(0.2, 'point'), hop(0.2, 'yang', 3, 0.25))
    // 爸爸把書遞近一點給他看
    b.m(dm(0.4, 0.3, DX + 4, { ease: 'out' }), { at: 0.4, actor: 'book', do: 'moveTo', to: { x: r1(BOOK.x + 4), y: BOOK.y }, dur: 0.3, ease: 'out' }, hop(0.45, 'book', 2, 0.2))
    b.m(dm(1.3, 0.3, DX, { ease: 'out' }), { at: 1.3, actor: 'book', do: 'moveTo', to: BOOK, dur: 0.3, ease: 'out' })
    // 翻書：書壓一下、翻面
    for (const [i, at] of [0.8, 1.7].entries()) {
      b.m({ at, actor: 'book', do: 'squash', amount: -0.25, dur: 0.2 }, { at: r2(at + 0.1), actor: 'book', do: 'flip' })
      b.m({ at, actor: 'dad', do: 'tilt', amount: 5, dur: 0.3 })
      b.s(r2(at + 0.1), 'tap')
      b.m(ys(r2(at + 0.25), i ? 'giggle' : 'laugh'), hop(r2(at + 0.25), 'yang', 3, 0.25))
    }
    b.m(ys(2.35, 'point'), hop(2.35, 'yang', 2, 0.2))
    // 咕——！肚子一鼓，書彈飛
    const G = 2.7
    b.m(ds(G, 'surprised'))
    growl(b, G, 1.4)
    b.f({ at: r2(G + 0.05), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.45 })
    const HAT: Vec = { x: Y0, y: r1(onGround(Y0, YS, 0.5, 0.04).y - 1) }
    b.m({ at: r2(G + 0.05), actor: 'book', do: 'moveTo', to: HAT, dur: 0.45, arc: 22, ease: 'linear' },
      { at: r2(G + 0.05), actor: 'book', do: 'rotateTo', amount: 180, dur: 0.45, ease: 'linear' })
    b.s(r2(G + 0.05), 'whoosh')
    const ON = r2(G + 0.5)
    b.m(ys(r2(G + 0.15), 'surprised'), hop(r2(G + 0.15), 'yang', 4, 0.3))
    b.m({ at: ON, actor: 'yang', do: 'squash', amount: 0.15, dur: 0.2 }, { at: ON, actor: 'book', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(ON, 'plop')
    // 書在頭上歪來歪去，楊捷睿搖搖晃晃扶住
    b.m({ at: r2(ON + 0.2), actor: 'book', do: 'tilt', amount: 18, dur: 0.35 }, { at: r2(ON + 0.2), actor: 'yang', do: 'tilt', amount: -8, dur: 0.35 })
    b.m(ds(r2(G + 0.6), 'hungry'), { at: r2(G + 0.6), actor: 'dad', do: 'tilt', amount: 8, dur: 0.3 })
    // 又叫一聲：書在頭上跳
    const G2 = r2(G + 1.05)
    growl(b, G2, 0.9)
    b.m(hop(r2(G2 + 0.05), 'yang', 5, 0.3), hop(r2(G2 + 0.05), 'book', 8, 0.3), { at: r2(G2 + 0.05), actor: 'book', do: 'tilt', amount: -18, dur: 0.3 })
    b.say(0.3, '爸爸和楊捷睿在看書。')
    return scene({
      duration: r2(G2 + 0.6),
      bg: BG,
      actors: [dad('reach'), yang('idle', Y0), { id: 'book', emoji: 'prop:picture-book', ...BOOK, size: BS, float: true, pivot: 'center' }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 爸爸的肚子在叫！楊捷睿聽一聽。——丟掉頭上的書；肚子叫，兩個人跳；貼上去聽，肚子一鼓把他彈飛；爬起來再聽（W1）
  growl: (() => {
    const b = new Bag()
    const HAT: Vec = { x: Y0, y: r1(onGround(Y0, YS, 0.5, 0.04).y - 1) }
    // 把書丟掉
    b.m(ys(0.15, 'throw'), { at: 0.2, actor: 'book', do: 'moveTo', to: { x: 175, y: 10 }, dur: 0.45, arc: 8, ease: 'in' }, { at: 0.2, actor: 'book', do: 'rotateTo', amount: 200, dur: 0.45 })
    b.s(0.2, 'whoosh')
    // 唸到「肚子在叫」：好大一聲
    const G = 0.85
    b.m(ds(G, 'surprised'), hop(G, 'dad', 3, 0.25))
    growl(b, G, 1.3)
    b.m(ys(r2(G + 0.05), 'surprised'), hop(r2(G + 0.05), 'yang', 5, 0.3))
    b.m(ds(r2(G + 0.55), 'hungry'), { at: r2(G + 0.55), actor: 'dad', do: 'tilt', amount: 8, dur: 0.3 })
    // 楊捷睿聽一聽：走過去、耳朵貼上去
    const GO = 1.75
    b.m(ys(GO, 'walk'), ym(GO, 0.35, YX, { ease: 'out' }))
    const EAR = r2(GO + 0.38)
    b.m(ys(EAR, 'listen'), { at: EAR, actor: 'yang', do: 'squash', amount: -0.08, dur: 0.2 })
    b.f({ at: r2(EAR + 0.1), kind: 'pop', actor: 'yang', emoji: '❓', dur: 0.4 })
    // 肚子一鼓，把他彈飛
    const BOING = r2(EAR + 0.5)
    growl(b, BOING, 1.4)
    b.s(BOING, 'boing')
    b.m(ys(BOING, 'surprised'), ym(BOING, 0.35, 104, { arc: 9, ease: 'out' }), { at: BOING, actor: 'yang', do: 'rotateTo', amount: 25, dur: 0.35 })
    const LAND = r2(BOING + 0.35)
    b.m(ys(LAND, 'fall'), { at: LAND, actor: 'yang', do: 'rotateTo', amount: -25, dur: 0.1 })
    b.f({ at: LAND, kind: 'puff', actor: 'yang', dur: 0.4 })
    b.s(LAND, 'bonk')
    b.m(ds(r2(BOING + 0.1), 'surprised'), ds(r2(BOING + 0.5), 'hungry'))
    // 爬起來，再貼上去聽
    const UP = r2(LAND + 0.45)
    b.m(ys(UP, 'angry'), hop(UP, 'yang', 4, 0.25))
    const W = r2(UP + 0.35)
    b.m(ys(W, 'walk'), ym(W, 0.35, YX, { ease: 'out' }))
    b.m(ys(r2(W + 0.38), 'listen'), { at: r2(W + 0.38), actor: 'yang', do: 'squash', amount: -0.1, dur: 0.2 })
    growl(b, r2(W + 0.6), 0.7)
    b.say(0.3, '爸爸的肚子在叫！楊捷睿聽一聽。')
    return scene({
      duration: r2(W + 1.15),
      bg: BG,
      actors: [dad('hungry'), yang('surprised', Y0), { id: 'book', emoji: 'prop:picture-book', ...HAT, size: 13, float: true, pivot: 'center' }, ...b.extra],
      ...b.out(),
      moves: [{ at: 0, actor: 'book', do: 'rotateTo', amount: 180, dur: 0 }, ...b.out().moves],
    })
  })(),

  // 是蛙！爸爸跳跳跳，吃了一隻蟲！——青蛙從嘴巴跳出來落在頭上；爸爸蛙跳過去、跳回來；長舌頭捲到蒼蠅，鼓臉吞下去皺成一團
  'who:蛙': (() => {
    const b = new Bag()
    const FS = 18
    b.m(ds(0.05, 'surprised'))
    growl(b, 0.05, 0.8)
    // 跳出來、在半空停一下
    const SHOW: Vec = { x: 74, y: 25 }
    outOfMouth(b, 0.15, 'frog', SHOW, 0.35, 8)
    b.m({ at: 0.5, actor: 'frog', do: 'moveTo', to: { x: 72, y: 22 }, dur: 0.4, ease: 'out' }, { at: 0.55, actor: 'frog', do: 'tilt', amount: -10, dur: 0.35 })
    b.m(ys(0.25, 'surprised'), ym(0.25, 0.3, 90, { ease: 'out' }), hop(0.25, 'yang', 4, 0.3))
    // 落在爸爸的頭上
    const onHead = (x: number, top = r1(HEAD.y + 7)): Vec => sit(x, FS, top + 2, 0.48)
    const LAND = 0.95
    b.m({ at: LAND, actor: 'frog', do: 'moveTo', to: onHead(DX), dur: 0.2, ease: 'in' }, { at: r2(LAND + 0.2), actor: 'frog', do: 'swap', emoji: 'prop:frog' })
    b.m({ at: r2(LAND + 0.2), actor: 'dad', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(r2(LAND + 0.2), 'plop')
    // 爸爸蹲下、像青蛙一樣跳過去
    const PEEK_TOP = dadAt(0.5, 0.27).y
    const C1 = r2(LAND + 0.25)
    b.m(ds(C1, 'peek'), { at: C1, actor: 'frog', do: 'moveTo', to: onHead(DX, PEEK_TOP), dur: 0.03 }, { at: C1, actor: 'dad', do: 'flip' }, { at: C1, actor: 'frog', do: 'flip' })
    const jumpTo = (at: number, x: number, arc: number, dur = 0.35) => {
      b.m(ds(at, 'jump'), dm(at, dur, x, { arc }), { at, actor: 'frog', do: 'moveTo', to: onHead(x), dur, arc })
      b.s(at, 'boing')
      const L = r2(at + dur)
      b.m(ds(L, 'peek'), { at: L, actor: 'frog', do: 'moveTo', to: onHead(x, PEEK_TOP), dur: 0.03 })
      b.f({ at: L, kind: 'puff', actor: 'dad', dur: 0.4 })
      b.s(L, 'tap')
      return L
    }
    const L1 = jumpTo(r2(C1 + 0.12), 38, 10)
    b.m({ at: r2(L1 + 0.05), actor: 'dad', do: 'flip' }, { at: r2(L1 + 0.05), actor: 'frog', do: 'flip' })
    const L2 = jumpTo(r2(L1 + 0.15), DX, 12, 0.4)
    b.m(ys(r2(C1 + 0.3), 'laugh'), hop(r2(C1 + 0.3), 'yang', 3, 0.25), hop(r2(L1 + 0.1), 'yang', 3, 0.25))
    // 一隻蒼蠅飛來（楊捷睿頭上），長舌頭咻——捲回來
    const FLY: Vec = { x: 100, y: 34 }
    const BUZZ = r2(L2 - 0.15)
    b.m({ at: BUZZ, actor: 'fly', do: 'pop', dur: 0.15 }, { at: r2(BUZZ + 0.15), actor: 'fly', do: 'moveTo', to: { x: 95, y: 31 }, dur: 0.25 }, { at: BUZZ, actor: 'fly', do: 'shake', amount: 0.8, dur: 0.5 })
    b.s(BUZZ, 'blip')
    b.m(ys(r2(BUZZ + 0.1), 'surprised'))
    const LICK = r2(L2 + 0.25)
    b.m(ds(LICK, 'surprised'), { at: LICK, actor: 'frog', do: 'moveTo', to: onHead(DX), dur: 0.03 })
    b.f(tongue(r2(LICK + 0.05), 0.3, (where) => { const p = where('dad'); return { x: p.x + MOUTH.x - DX, y: p.y } }, { x: 95, y: 31 }, 2.6, '#F0708F'))
    b.s(r2(LICK + 0.05), 'whoosh')
    b.m({ at: r2(LICK + 0.3), actor: 'fly', do: 'moveTo', to: MOUTH, dur: 0.12, ease: 'in' }, { at: r2(LICK + 0.42), actor: 'fly', do: 'vanish', dur: 0.05 })
    // 鼓著臉吞下去……皺成一團
    const GULP = r2(LICK + 0.42)
    b.m(ds(GULP, 'blow'), { at: GULP, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(GULP, 'gulp')
    const YUCK = r2(GULP + 0.4)
    b.m(ds(YUCK, 'sour'), { at: YUCK, actor: 'dad', do: 'shake', amount: 1, dur: 0.4 })
    b.f({ at: r2(YUCK + 0.05), kind: 'stink', actor: 'dad', dur: 0.6 })
    b.m({ at: YUCK, actor: 'frog', do: 'swap', emoji: 'prop:frog-wink' }, { at: YUCK, actor: 'frog', do: 'scaleTo', amount: 0.79, dur: 0.01 }, hop(YUCK, 'frog', 2, 0.2))
    b.m(ys(r2(GULP + 0.15), 'laugh'), hop(r2(GULP + 0.2), 'yang', 4, 0.25), hop(r2(YUCK + 0.3), 'yang', 3, 0.25))
    // 青蛙跳走
    const BYE = r2(YUCK + 0.55)
    b.m({ at: BYE, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' }, { at: BYE, actor: 'frog', do: 'scaleTo', amount: 1 / 0.79, dur: 0.01 },
      { at: BYE, actor: 'frog', do: 'moveTo', to: { x: -15, y: 40 }, dur: 0.5, arc: 14, ease: 'linear' })
    b.s(BYE, 'boing')
    b.m({ at: BYE, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.2 })
    const END = toW1(b, r2(BYE + 0.2), 90)
    b.say(0.4, '是蛙！爸爸跳跳跳，吃了一隻蟲！')
    return scene({
      duration: END,
      bg: BG,
      actors: [dad('hungry'), yang('listen'), { id: 'frog', emoji: 'prop:frog-jump', ...MOUTH, size: FS, float: true, flip: true, hidden: true },
        { id: 'fly', emoji: 'prop:fly', ...FLY, size: 7, float: true, hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 是豹！爸爸跑好快，豹累到坐下了！——小豹從嘴巴撲出來叉腰；牠一衝，爸爸的腿也跟著衝出畫面、從右邊跑回來超過小豹；
  // 第三圈爸爸急煞回原位得意，小豹累到坐在地上吐舌頭
  'who:豹': (() => {
    const b = new Bag()
    const LS = 30
    const LY = gy(LS)
    b.m(ds(0.05, 'surprised'))
    growl(b, 0.05, 0.8)
    // 撲出來、落在左邊空地，急煞、叉腰
    const LX = 26
    outOfMouth(b, 0.15, 'leo', { x: LX, y: LY }, 0.35, 20)
    const LAND = 0.5
    b.m({ at: LAND, actor: 'leo', do: 'swap', emoji: 'prop:leopard-brake' }, { at: LAND, actor: 'leo', do: 'squash', amount: 0.15, dur: 0.2 })
    b.s(LAND, 'slide')
    b.m({ at: 0.68, actor: 'leo', do: 'swap', emoji: 'prop:leopard' }, hop(0.68, 'leo', 3, 0.25))
    b.m(ys(0.2, 'surprised'), ym(0.2, 0.3, 90, { ease: 'out' }), hop(0.2, 'yang', 3, 0.3))
    // 小豹一衝出去，爸爸的腿也停不下來
    const GO = 1.05
    b.m({ at: GO, actor: 'leo', do: 'swap', emoji: 'prop:leopard-run' }, { at: GO, actor: 'leo', do: 'moveTo', to: { x: -25, y: LY }, dur: 0.3, ease: 'in' })
    b.s(GO, 'whoosh')
    b.m(ds(r2(GO + 0.05), 'dash'), { at: r2(GO + 0.05), actor: 'dad', do: 'flip' }, dm(r2(GO + 0.1), 0.38, -25, { ease: 'in', anticipate: 4 }))
    b.m(ys(r2(GO + 0.2), 'surprised'), { at: r2(GO + 0.2), actor: 'yang', do: 'flip' })
    // 第二圈：從右邊跑回來，在楊捷睿面前超過小豹
    const L2 = r2(GO + 0.55)
    // 小豹先跑到楊捷睿前面，爸爸從後面追上來、在畫面正中間超過牠
    b.m({ at: L2, actor: 'leo', do: 'moveTo', to: { x: 180, y: LY }, dur: 0.01 }, { at: r2(L2 + 0.02), actor: 'leo', do: 'moveTo', to: { x: -25, y: LY }, dur: 0.9, ease: 'linear' })
    b.m(dm(L2, 0.01, 185), dm(r2(L2 + 0.3), 0.5, -25, { ease: 'linear' }))
    b.s(r2(L2 + 0.1), 'whoosh').s(r2(L2 + 0.45), 'whoosh')
    // 風把楊捷睿吹得轉一圈（他們跑過去以後）
    const SPIN = r2(L2 + 0.6)
    b.m(ys(SPIN, 'dizzy'), { at: SPIN, actor: 'yang', do: 'spin', times: 1, dur: 0.45, pivot: 'center' }, hop(SPIN, 'yang', 4, 0.45))
    b.f({ at: SPIN, kind: 'blow', actor: 'yang', dx: 12, dy: 6, to: { x: 60, y: 50 }, dur: 0.4 })
    // 第三圈：爸爸一個急煞回到原位，轉身得意
    const L3 = r2(L2 + 1.0)
    b.m(dm(L3, 0.01, 185), dm(r2(L3 + 0.05), 0.4, DX, { ease: 'back' }))
    const STOP = r2(L3 + 0.45)
    b.s(r2(STOP - 0.1), 'slide')
    b.f({ at: r2(STOP - 0.1), kind: 'puff', actor: 'dad', dur: 0.45 })
    b.m(ds(r2(STOP + 0.05), 'smug'), { at: r2(STOP + 0.05), actor: 'dad', do: 'flip' }, hop(r2(STOP + 0.05), 'dad', 3, 0.25))
    b.m(ys(r2(L3 + 0.1), 'surprised'), { at: r2(L3 + 0.1), actor: 'yang', do: 'flip' })
    // 小豹跑不動了：從右邊跑進來，一屁股坐下吐舌頭、頭上繞星星
    const TIRED = r2(L3 + 0.35)
    const SITX = 112
    b.m({ at: TIRED, actor: 'leo', do: 'moveTo', to: { x: 175, y: LY }, dur: 0.01 }, { at: r2(TIRED + 0.02), actor: 'leo', do: 'moveTo', to: { x: SITX, y: LY }, dur: 0.6, ease: 'out' })
    const FLOP = r2(TIRED + 0.65)
    b.m({ at: FLOP, actor: 'leo', do: 'swap', emoji: 'prop:leopard-dizzy' }, { at: FLOP, actor: 'leo', do: 'squash', amount: 0.25, dur: 0.25 })
    b.f({ at: FLOP, kind: 'puff', actor: 'leo', dur: 0.4 }, { at: r2(FLOP + 0.1), kind: 'sweat', actor: 'leo', dur: 0.6 })
    b.s(FLOP, 'deflate')
    b.m(ys(r2(FLOP + 0.1), 'laugh'), { at: r2(FLOP + 0.1), actor: 'yang', do: 'flip' }, hop(r2(FLOP + 0.15), 'yang', 4, 0.25))
    b.m(ds(r2(FLOP + 0.3), 'laugh'), hop(r2(FLOP + 0.3), 'dad', 3, 0.25), hop(r2(FLOP + 0.6), 'yang', 3, 0.25))
    b.m({ at: r2(FLOP + 0.4), actor: 'leo', do: 'tilt', amount: -10, dur: 0.3 })
    // 小豹慢慢爬起來，跑走
    const OFF = r2(FLOP + 0.85)
    b.m({ at: OFF, actor: 'leo', do: 'swap', emoji: 'prop:leopard-run' }, { at: OFF, actor: 'leo', do: 'flip' }, { at: OFF, actor: 'leo', do: 'moveTo', to: { x: 180, y: LY }, dur: 0.45, ease: 'in' })
    b.m(ys(r2(OFF + 0.05), 'surprised'), { at: r2(OFF + 0.05), actor: 'yang', do: 'flip' })
    const END = toW1(b, r2(OFF + 0.25), 90)
    b.say(0.4, '是豹！爸爸跑好快，豹累到坐下了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [dad('hungry'), yang('listen'), { id: 'leo', emoji: 'prop:leopard-run', ...MOUTH, size: LS, hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 爸爸一拍肚子，雷打到屁屁！——烏雲從嘴巴冒出來；爸爸一拍肚子，閃電劈在楊捷睿腳邊；再拍一下，閃電劈中自己的屁屁、彈上天
  'who:雷': (() => {
    const b = new Bag()
    const CS = 24
    b.m(ds(0.05, 'surprised'))
    growl(b, 0.05, 0.8)
    const CLOUD: Vec = { x: 76, y: 25 }
    outOfMouth(b, 0.15, 'cloud', CLOUD, 0.4, 6)
    b.m({ at: 0.6, actor: 'cloud', do: 'squash', amount: 0.15, dur: 0.25 }, { at: 0.75, actor: 'cloud', do: 'shake', amount: 0.6, dur: 0.3 })
    b.s(0.6, 'rumble')
    b.m(ys(0.25, 'surprised'), ym(0.25, 0.3, 92, { ease: 'out' }), hop(0.25, 'yang', 3, 0.3))
    // 拍一下肚子：閃電劈在楊捷睿腳邊
    const strike = (at: number, id: string) => {
      b.m({ at, actor: id, do: 'pop', dur: 0.05 }, { at: r2(at + 0.22), actor: id, do: 'vanish', dur: 0.08 }, { at, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.2 })
      b.flash(at, -0.4)
      b.c({ at, dur: 0.3, do: 'shake', amount: 0.8 })
      b.s(at, 'crack')
    }
    const pat = (at: number) => {
      b.m(ds(r2(at - 0.2), 'wave'), ds(at, 'hungry'), { at, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.18 })
      b.s(at, 'tap')
    }
    const P1 = 1.05
    pat(P1)
    strike(r2(P1 + 0.05), 'bolt1')
    b.f({ at: r2(P1 + 0.1), kind: 'burst', x: 80, y: 72, emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.m(ys(r2(P1 + 0.08), 'jump'), hop(r2(P1 + 0.08), 'yang', 12, 0.45), ys(r2(P1 + 0.55), 'scared'))
    // 爸爸覺得好玩；烏雲飄到他背後
    b.m(ds(r2(P1 + 0.3), 'happy'), hop(r2(P1 + 0.3), 'dad', 3, 0.25))
    const BEHIND: Vec = { x: r1(BUTT.x - 10), y: 25 }
    b.m({ at: r2(P1 + 0.35), actor: 'cloud', do: 'moveTo', to: BEHIND, dur: 0.45, ease: 'inOut' })
    // 再拍一下：劈中屁屁，冒煙、彈上天
    const P2 = r2(P1 + 0.95)
    pat(P2)
    const HIT = r2(P2 + 0.05)
    strike(HIT, 'bolt2')
    b.f({ at: HIT, kind: 'burst', ...BUTT, emoji: '💥', n: 1, scale: 1, dur: 0.3 })
    b.m(ds(r2(HIT + 0.02), 'surprised'), hop(r2(HIT + 0.02), 'dad', 11, 0.55))
    b.f({ at: r2(HIT + 0.1), kind: 'burst', x: BUTT.x, y: r1(BUTT.y - 4), emoji: 'prop:smoke', n: 1, scale: 0.6, dur: 0.4 })
    b.m(ys(r2(HIT + 0.1), 'surprised'), hop(r2(HIT + 0.1), 'yang', 3, 0.22))
    // 落地：吐舌頭搧屁屁、跳兩下，屁屁還在冒煙
    const DOWN = r2(HIT + 0.6)
    b.m(ds(DOWN, 'hot'))
    for (const [i, at] of [DOWN, r2(DOWN + 0.35)].entries()) {
      b.m(hop(at, 'dad', 6, 0.3), { at, actor: 'dad', do: 'tilt', amount: i ? -10 : 10, dur: 0.3 })
      b.f({ at: r2(at + 0.05), kind: 'burst', x: r1(BUTT.x - 1), y: r1(BUTT.y - 6), emoji: 'prop:smoke', n: 1, scale: 0.45, dur: 0.4 })
      b.s(at, 'hic')
    }
    b.m(ys(r2(DOWN + 0.1), 'laugh'), hop(r2(DOWN + 0.15), 'yang', 4, 0.25), hop(r2(DOWN + 0.5), 'yang', 4, 0.25))
    // 烏雲飄走
    const BYE = r2(DOWN + 0.55)
    b.m({ at: BYE, actor: 'cloud', do: 'moveTo', to: { x: -25, y: 12 }, dur: 0.55, ease: 'in' })
    b.s(BYE, 'whoosh')
    const END = toW1(b, r2(DOWN + 0.75), 92)
    b.say(0.4, '爸爸一拍肚子，雷打到屁屁！')
    const B1S = 26
    const B2S = 34
    return scene({
      duration: END,
      bg: BG,
      actors: [
        { id: 'bolt2', emoji: 'prop:bolt', x: r1(BUTT.x - 4), y: r1(BUTT.y - 0.5 * eff(B2S) + 2), size: B2S, float: true, hidden: true },
        dad('hungry'), yang('listen'),
        { id: 'bolt1', emoji: 'prop:bolt', x: 80, y: r1(73 - 0.5 * eff(B1S)), size: B1S, float: true, hidden: true },
        { id: 'cloud', emoji: 'prop:cloud-dark', ...MOUTH, size: CS, float: true, hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 都不是！爸爸是餓了。——楊捷睿伸手比「不是」；肚子又叫，爸爸流口水，想著一碗飯；楊捷睿舉手「我知道！」退回去（W2）
  hungry: (() => {
    const b = new Bag()
    b.m(ys(0.2, 'wait'), { at: 0.2, actor: 'yang', do: 'shake', amount: 1.2, dur: 0.4 }, hop(0.25, 'yang', 3, 0.25))
    b.m({ at: 0.6, actor: 'yang', do: 'shake', amount: 1.2, dur: 0.35 }, hop(0.6, 'yang', 4, 0.3), ym(0.6, 0.3, 86, { ease: 'out' }))
    const G = 1.0
    growl(b, G, 1.2)
    b.m(ys(r2(G + 0.05), 'surprised'), hop(r2(G + 0.05), 'yang', 3, 0.22))
    const DROOL = r2(G + 0.4)
    b.m(ds(DROOL, 'drool'), hop(DROOL, 'dad', 3, 0.25))
    b.f({ at: r2(DROOL + 0.1), kind: 'bubble', actor: 'dad', emoji: '🍚', dur: 1.3, scale: 1.9, dx: 4 })
    b.s(DROOL, 'blip')
    b.m({ at: r2(DROOL + 0.5), actor: 'dad', do: 'tilt', amount: -6, dur: 0.35 })
    const SAG = r2(DROOL + 1.0)
    b.m(ds(SAG, 'hungry'), { at: SAG, actor: 'dad', do: 'squash', amount: 0.12, dur: 0.3 })
    b.f({ at: r2(SAG + 0.1), kind: 'sweat', actor: 'dad', dur: 0.5 })
    b.s(SAG, 'deflate')
    const KNOW = r2(DROOL + 0.75)
    b.m(ys(KNOW, 'know'), hop(KNOW, 'yang', 4, 0.25))
    b.f({ at: r2(KNOW + 0.05), kind: 'pop', actor: 'yang', emoji: '💡', dur: 0.5, scale: 1.4 })
    b.m(ys(r2(KNOW + 0.55), 'walk'), ym(r2(KNOW + 0.55), 0.35, Y2, { ease: 'out' }), ys(r2(KNOW + 0.92), 'know'), hop(r2(KNOW + 0.92), 'yang', 3, 0.25))
    growl(b, r2(KNOW + 1.25), 0.8)
    b.say(0.3, '都不是！爸爸是餓了。')
    return scene({
      duration: r2(KNOW + 1.8),
      bg: BG,
      actors: [dad('hungry'), yang('listen'), ...b.extra],
      ...b.out(),
    })
  })(),

  // 蛋在爸爸的頭上開了！——一顆大雞蛋舉在頭上亮相；交給爸爸，爸爸往自己頭上敲：一下沒開、兩下撞出一個包、
  // 第三下啪——蛋汁流下來蓋住眼鏡，爸爸大哭；甩頭甩掉，楊捷睿笑翻（W2）
  'feed:蛋': (() => {
    const b = new Bag()
    const ES = 16
    showOff(b, 'egg', ES)
    // 跑過去交給爸爸
    const NEAR = 82
    const RUN = 0.6
    b.m(ys(RUN, 'walk'), ym(RUN, 0.3, NEAR, { ease: 'out' }), { at: RUN, actor: 'egg', do: 'moveTo', to: upOf(ES, NEAR), dur: 0.3, ease: 'out' })
    const GIVE = r2(RUN + 0.32)
    // 爸爸舉手拿著蛋（throw 的手在頭的右上方）
    const HAND = dadAt(0.22, 0.12)
    const UP: Vec = { x: r1(HAND.x + 1), y: r1(HAND.y - 3) }
    b.m(ys(GIVE, 'reach'), ds(GIVE, 'throw'), { at: GIVE, actor: 'egg', do: 'moveTo', to: UP, dur: 0.2, ease: 'out' }, { at: GIVE, actor: 'egg', do: 'tilt', amount: 0, dur: 0.1 })
    b.m(ys(r2(GIVE + 0.3), 'surprised'), ym(r2(GIVE + 0.3), 0.25, 90, { ease: 'out' }))
    // 往自己頭上敲：蛋碰到額頭那一刻
    const KNOCK: Vec = { x: r1(HEAD.x + 7), y: r1(HEAD.y + 2) }
    // 碰到額頭那一刻停 0.15 秒（總覽每 0.25 秒一格，看得到蛋貼在頭上）
    const knock = (at: number, back = true) => {
      b.m({ at, actor: 'egg', do: 'moveTo', to: KNOCK, dur: 0.12, ease: 'in' })
      const HITT = r2(at + 0.12)
      b.m({ at: HITT, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.18 })
      if (back) b.m({ at: r2(HITT + 0.15), actor: 'egg', do: 'moveTo', to: UP, dur: 0.15, ease: 'out' })
      return HITT
    }
    const K1 = knock(1.38)
    b.s(K1, 'tap')
    b.m(ds(r2(K1 + 0.05), 'sour'), ds(r2(K1 + 0.3), 'throw'))
    const K2 = knock(1.88)
    b.s(K2, 'bonk')
    b.f({ at: K2, kind: 'burst', ...KNOCK, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 }, { at: r2(K2 + 0.05), kind: 'dizzy', actor: 'dad', dur: 0.5 })
    b.m({ at: r2(K2 + 0.05), actor: 'bump', do: 'pop', dur: 0.2 }, ds(r2(K2 + 0.05), 'surprised'), ds(r2(K2 + 0.2), 'angry'), hop(r2(K2 + 0.2), 'dad', 2, 0.2))
    b.m(hop(r2(K2 + 0.1), 'egg', 3, 0.25))
    b.m(ds(r2(K2 + 0.36), 'throw'))
    // 第三下：啪！
    const K3 = knock(2.38, false)
    b.s(K3, 'crack')
    b.m({ at: K3, actor: 'egg', do: 'vanish', dur: 0.05 }, { at: K3, actor: 'splat', do: 'pop', dur: 0.15 }, ds(K3, 'surprised'))
    b.f({ at: K3, kind: 'burst', ...KNOCK, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 })
    b.c({ at: K3, dur: 0.25, do: 'shake', amount: 0.5 })
    // 蛋汁慢慢流下來，蓋住眼鏡，爸爸大哭
    const DRIP = r2(K3 + 0.2)
    const SPLAT = sit(HEAD.x, 20, r1(HEAD.y + 10), 0.6)
    b.m({ at: DRIP, actor: 'splat', do: 'moveTo', to: { x: SPLAT.x, y: r1(SPLAT.y + 4) }, dur: 0.6, ease: 'linear' }, { at: DRIP, actor: 'splat', do: 'stretchTo', amount: 0.85, dur: 0.6 })
    b.m(ys(r2(K3 + 0.1), 'laugh'), hop(r2(K3 + 0.15), 'yang', 4, 0.25), hop(r2(K3 + 0.6), 'yang', 4, 0.25))
    const CRY = r2(K3 + 0.5)
    b.m(ds(CRY, 'cry'), hop(CRY, 'dad', 3, 0.25), hop(CRY, 'splat', 3, 0.25), hop(CRY, 'bump', 3, 0.25))
    b.s(CRY, 'deflate')
    // 甩頭：蛋汁甩飛、包也消了
    const SHAKE = r2(CRY + 0.5)
    b.m({ at: SHAKE, actor: 'dad', do: 'shake', amount: 1.6, dur: 0.35 }, { at: r2(SHAKE + 0.2), actor: 'splat', do: 'moveTo', to: { x: -20, y: 30 }, dur: 0.4, arc: 6, ease: 'in' },
      { at: r2(SHAKE + 0.2), actor: 'splat', do: 'rotateTo', amount: -200, dur: 0.4 })
    b.s(r2(SHAKE + 0.2), 'whoosh')
    b.m({ at: r2(SHAKE + 0.45), actor: 'bump', do: 'vanish', dur: 0.15 })
    const END = toW2(b, r2(SHAKE + 0.45), 90)
    b.say(0.7, '蛋在爸爸的頭上開了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [dad('hungry'), yang('know', Y2),
        { id: 'bump', emoji: 'prop:bump', x: r1(HEAD.x + 5), y: r1(HEAD.y + 2), size: 8, float: true, hidden: true },
        { id: 'egg', emoji: 'prop:egg', ...upOf(ES, Y2), size: ES, float: true, pivot: 'center', hidden: true },
        { id: 'splat', emoji: 'prop:egg-splat', ...SPLAT, size: 20, float: true, pivot: 'center', hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 瓜太大了！爸爸在瓜下面！——楊捷睿頂著一顆大西瓜搖搖晃晃走過去；爸爸接過來舉高高，腿在抖、張嘴想咬——
  // 西瓜往下一倒，爸爸趴在地上、背上坐著大西瓜；楊捷睿推開西瓜滾走，爸爸頭暈坐起來（W2）
  'feed:瓜': (() => {
    const b = new Bag()
    const WS = 26
    showOff(b, 'melon', WS)
    b.m(ys(0.15, 'lift'), { at: 0.45, actor: 'yang', do: 'shake', amount: 0.8, dur: 0.3 })
    // 搖搖晃晃走過去
    const NEAR = 82
    const RUN = 0.65
    b.m(ym(RUN, 0.45, NEAR, { ease: 'inOut' }), { at: RUN, actor: 'melon', do: 'moveTo', to: upOf(WS, NEAR), dur: 0.45, ease: 'inOut' })
    for (const [i, at] of [RUN, r2(RUN + 0.22)].entries()) b.m({ at, actor: 'yang', do: 'tilt', amount: i ? -8 : 8, dur: 0.22 }, { at, actor: 'melon', do: 'tilt', amount: i ? -10 : 10, dur: 0.22 })
    b.f({ at: r2(RUN + 0.1), kind: 'sweat', actor: 'yang', dur: 0.4 })
    // 爸爸接過來舉高高（lift）：腿在抖、滿頭汗，張嘴想咬
    const TAKE = r2(RUN + 0.5)
    const OVER = sit(DX, WS, r1(dadAt(0.5, 0.06).y + 1))
    b.m(ds(TAKE, 'lift'), { at: TAKE, actor: 'melon', do: 'moveTo', to: OVER, dur: 0.25, ease: 'out' }, ys(TAKE, 'surprised'), ym(TAKE, 0.25, 92, { ease: 'out' }))
    b.s(r2(TAKE + 0.25), 'plop')
    // 好重：腿在抖，整個人連西瓜左右晃（一起移動，西瓜一直貼著手）
    const WOB = r2(TAKE + 0.4)
    for (const [i, at] of [WOB, r2(WOB + 0.25)].entries()) {
      const x = r1(DX + (i ? 6 : -7))
      b.m(dm(at, 0.22, x, { ease: 'out' }), { at, actor: 'melon', do: 'moveTo', to: { x, y: OVER.y }, dur: 0.22, ease: 'out' },
        { at, actor: 'melon', do: 'tilt', amount: i ? 12 : -12, dur: 0.25 }, { at, actor: 'dad', do: 'shake', amount: 0.8, dur: 0.25 })
      b.s(at, 'tap')
    }
    b.f({ at: WOB, kind: 'sweat', actor: 'dad', dur: 0.5 })
    // 張嘴想咬——西瓜往下一倒
    const BITE = r2(WOB + 0.5)
    b.m(ds(BITE, 'yawn'), dm(BITE, 0.15, DX), { at: BITE, actor: 'melon', do: 'moveTo', to: { x: r1(OVER.x - 4), y: r1(OVER.y + 2) }, dur: 0.15 })
    const FALL = r2(BITE + 0.25)
    const FLAT_BACK = 69
    const ONBACK = sit(DX - 3, WS, FLAT_BACK)
    b.m(ds(r2(FALL + 0.12), 'flat'), { at: FALL, actor: 'melon', do: 'moveTo', to: ONBACK, dur: 0.15, ease: 'in' })
    const BAM = r2(FALL + 0.15)
    b.s(BAM, 'bonk')
    b.c({ at: BAM, dur: 0.35, do: 'shake', amount: 1 })
    b.m({ at: BAM, actor: 'melon', do: 'squash', amount: 0.2, dur: 0.25 })
    b.f({ at: BAM, kind: 'burst', x: DX, y: 72, emoji: '💨', n: 6, scale: 0.8, dur: 0.45 })
    b.m(ys(r2(BAM + 0.05), 'surprised'), hop(r2(BAM + 0.05), 'yang', 4, 0.25))
    // 在瓜下面：手腳亂動，西瓜跟著晃
    for (const [i, at] of [r2(BAM + 0.45), r2(BAM + 0.8)].entries()) {
      b.m({ at, actor: 'dad', do: 'shake', amount: 1.2, dur: 0.3 }, { at, actor: 'melon', do: 'tilt', amount: i ? -12 : 12, dur: 0.3 }, hop(at, 'melon', 4, 0.3))
      b.s(at, 'tap')
    }
    b.m(ys(r2(BAM + 0.4), 'laugh'), hop(r2(BAM + 0.45), 'yang', 5, 0.25), ys(r2(BAM + 0.75), 'point'), hop(r2(BAM + 0.75), 'yang', 5, 0.25))
    // 楊捷睿推開西瓜，滾走
    const PUSH = r2(BAM + 1.15)
    b.m(ys(PUSH, 'push'), ym(PUSH, 0.2, 76, { ease: 'out' }))
    const ROLL = r2(PUSH + 0.2)
    b.m({ at: ROLL, actor: 'melon', do: 'moveTo', to: { x: -25, y: r1(74 - 0.46 * eff(WS)) }, dur: 0.6, ease: 'in' }, { at: ROLL, actor: 'melon', do: 'rotateTo', amount: -400, dur: 0.6, ease: 'in' })
    b.s(ROLL, 'whoosh')
    // 爸爸頭暈坐起來
    const UP = r2(ROLL + 0.2)
    b.m(ds(UP, 'dizzy'), hop(UP, 'dad', 3, 0.25))
    b.f({ at: r2(UP + 0.1), kind: 'dizzy', actor: 'dad', dur: 0.7 })
    b.m(ys(r2(UP + 0.15), 'laugh'), hop(r2(UP + 0.2), 'yang', 3, 0.25))
    const END = toW2(b, r2(UP + 0.65), 76)
    b.say(0.5, '瓜太大了！爸爸在瓜下面！')
    return scene({
      duration: END,
      bg: BG,
      actors: [dad('hungry'), yang('know', Y2), { id: 'melon', emoji: 'prop:watermelon', ...upOf(WS, Y2), size: WS, float: true, pivot: 'center', hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 好多飯！爸爸一口吃光了！——楊捷睿舉著一大鍋白飯；爸爸流口水，接過來仰頭一倒，飯一團一團掉進嘴裡、肚子越來越大；
  // 鍋子空了丟掉，爸爸一屁股坐下摸圓肚子（E）
  'feed:飯': (() => {
    const b = new Bag()
    const PS = 22
    showOff(b, 'pot', PS)
    b.m({ at: 0.3, actor: 'dad', do: 'tilt', amount: 0, dur: 0.1 })
    const NEAR = 82
    const RUN = 0.6
    b.m(ys(RUN, 'walk'), ym(RUN, 0.3, NEAR, { ease: 'out' }), { at: RUN, actor: 'pot', do: 'moveTo', to: upOf(PS, NEAR), dur: 0.3, ease: 'out' })
    b.m(ds(0.55, 'drool'), hop(0.55, 'dad', 4, 0.25))
    b.f({ at: 0.6, kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.4 })
    // 接過來、仰頭一倒
    const TAKE = 1.05
    const MOUTH_Y = dadAt(0.43, 0.33)
    const POUR: Vec = { x: r1(MOUTH_Y.x + 4), y: r1(MOUTH_Y.y - 13) }
    b.m(ys(TAKE, 'reach'), ds(TAKE, 'yawn'), { at: TAKE, actor: 'pot', do: 'moveTo', to: POUR, dur: 0.25, ease: 'out' }, { at: TAKE, actor: 'pot', do: 'rotateTo', amount: -120, dur: 0.3 })
    b.m(ys(r2(TAKE + 0.3), 'happy'), ym(r2(TAKE + 0.3), 0.25, YE, { ease: 'out' }))
    const BELLY_K = 1.08
    for (const [i, at] of [1.4, 1.65, 1.9].entries()) {
      b.f({ at, kind: 'burst', x: POUR.x, y: r1(POUR.y + 6), emoji: 'prop:rice-grain', n: 5, scale: 0.8, dur: 0.35 })
      b.m({ at, actor: 'pot', do: 'shake', amount: 0.8, dur: 0.2 }, { at, actor: 'dad', do: 'squash', amount: 0.08, dur: 0.15 },
        { at: r2(at + 0.1), actor: 'dad', do: 'stretchTo', amount: BELLY_K, dur: 0.15, ease: 'back' })
      b.s(at, 'gulp')
      if (i === 1) b.m(hop(at, 'yang', 3, 0.22))
    }
    // 吃光了：鍋子空了，丟掉
    const EMPTY = 2.15
    b.m({ at: EMPTY, actor: 'pot', do: 'swap', emoji: 'prop:congee-empty' }, { at: EMPTY, actor: 'pot', do: 'rotateTo', amount: 120, dur: 0.15 })
    b.m(ds(r2(EMPTY + 0.15), 'throw'), { at: r2(EMPTY + 0.2), actor: 'pot', do: 'moveTo', to: { x: -25, y: 5 }, dur: 0.45, arc: 10, ease: 'in' }, { at: r2(EMPTY + 0.2), actor: 'pot', do: 'rotateTo', amount: -300, dur: 0.45 })
    b.s(r2(EMPTY + 0.2), 'whoosh')
    // 一屁股坐下摸圓肚子
    const SIT = r2(EMPTY + 0.55)
    b.m(ds(SIT, 'full'), { at: SIT, actor: 'dad', do: 'stretchTo', amount: r2(1 / BELLY_K ** 3), dur: 0.05 }, { at: SIT, actor: 'dad', do: 'squash', amount: 0.2, dur: 0.25 })
    b.f({ at: SIT, kind: 'puff', actor: 'dad', dur: 0.45 })
    b.s(SIT, 'plop')
    b.c({ at: SIT, dur: 0.25, do: 'shake', amount: 0.5 })
    b.m(ys(r2(SIT + 0.1), 'happy'), hop(r2(SIT + 0.1), 'yang', 5, 0.3))
    b.f({ at: r2(SIT + 0.2), kind: 'burst', x: r1(BELLY.x - 4), y: 60, emoji: '✨', n: 7, scale: 0.9, dur: 0.5 })
    b.s(r2(SIT + 0.2), 'cheer')
    for (const at of [r2(SIT + 0.6), r2(SIT + 0.9)]) {
      b.m({ at, actor: 'dad', do: 'squash', amount: 0.1, dur: 0.2 })
      b.s(at, 'tap')
    }
    b.m({ at: r2(SIT + 0.75), actor: 'dad', do: 'tilt', amount: 8, dur: 0.4 }, hop(r2(SIT + 0.7), 'yang', 4, 0.25), hop(r2(SIT + 1.15), 'yang', 3, 0.25))
    b.say(0.45, '好多飯！爸爸一口吃光了！')
    return scene({
      duration: r2(SIT + 1.45),
      bg: BG,
      actors: [dad('hungry'), yang('know', Y2), { id: 'pot', emoji: 'prop:rice-pot', ...upOf(PS, Y2), size: PS, float: true, pivot: 'center', hidden: true }, ...b.extra],
      ...b.out(),
    })
  })(),

  // 肚子不叫了，屁屁叫了！——楊捷睿貼著肚子聽：沒聲音，開心；屁屁那邊響了，爸爸站起來轉過身摀嘴偷笑；
  // 楊捷睿湊過去聽——噗！屁雲把他吹得轉一圈坐到地上捏鼻子；爸爸轉回來大笑，兩個人一起笑
  toot: (() => {
    const b = new Bag()
    // 貼著肚子聽：沒有聲音
    b.m(ys(0.15, 'listen'), ym(0.15, 0.3, 77, { ease: 'out' }), { at: 0.3, actor: 'yang', do: 'squash', amount: -0.08, dur: 0.2 })
    b.m({ at: 0.55, actor: 'dad', do: 'squash', amount: 0.08, dur: 0.2 })
    b.f({ at: 0.6, kind: 'pop', actor: 'yang', emoji: '❓', dur: 0.4 })
    const OK = 0.95
    b.m(ys(OK, 'happy'), hop(OK, 'yang', 5, 0.3), ym(OK, 0.3, 84))
    // 屁屁那邊響了：爸爸站起來、轉過身、摀嘴偷笑
    const RUM = 1.25
    growl(b, RUM, 0.9, BUTT, true)
    b.m(ds(r2(RUM + 0.1), 'surprised'), hop(r2(RUM + 0.1), 'dad', 4, 0.25))
    b.m(ys(r2(RUM + 0.1), 'surprised'))
    const TURN = r2(RUM + 0.4)
    b.m(ds(TURN, 'giggle'), { at: TURN, actor: 'dad', do: 'flip' })
    // 楊捷睿湊過去聽屁屁（爸爸朝左，屁股在右邊）
    const BUTT_L = dadAt(0.66, 0.72, DX, false)
    const LEAN = r2(TURN + 0.1)
    const EX = r1(BUTT_L.x + 11.5 + 1)
    b.m(ys(LEAN, 'listen'), ym(LEAN, 0.2, EX))
    // 噗！
    const TOOT = r2(LEAN + 0.35)
    b.s(TOOT, 'toot')
    b.m({ at: TOOT, actor: 'gas', do: 'pop', dur: 0.1 }, { at: TOOT, actor: 'gas', do: 'moveTo', to: { x: 96, y: 52 }, dur: 0.45, ease: 'out' }, { at: TOOT, actor: 'gas', do: 'scaleTo', amount: 2.4, dur: 0.45, ease: 'out' })
    b.m({ at: TOOT, actor: 'dad', do: 'squash', amount: -0.15, dur: 0.25 }, hop(TOOT, 'dad', 3, 0.25))
    b.c({ at: TOOT, dur: 0.35, do: 'shake', amount: 0.8 })
    // 楊捷睿被吹得轉一圈，坐到地上
    const LAND_X = 112
    b.m(ys(r2(TOOT + 0.05), 'surprised'), ym(r2(TOOT + 0.05), 0.5, LAND_X, { arc: 12, ease: 'out' }), { at: r2(TOOT + 0.05), actor: 'yang', do: 'spin', times: 1, dur: 0.5, pivot: 'center' })
    const SAT = r2(TOOT + 0.55)
    b.m(ys(SAT, 'fall'))
    b.f({ at: SAT, kind: 'puff', actor: 'yang', dur: 0.4 })
    b.s(SAT, 'bonk')
    b.m({ at: r2(TOOT + 0.5), actor: 'gas', do: 'moveTo', to: { x: 92, y: 26 }, dur: 0.9, ease: 'inOut' }, { at: r2(TOOT + 1.0), actor: 'gas', do: 'vanish', dur: 0.4 })
    b.f({ at: r2(SAT + 0.1), kind: 'stink', actor: 'yang', dur: 0.8 })
    // 捏鼻子站起來；爸爸轉回來大笑；兩個人一起笑
    const PINCH = r2(SAT + 0.4)
    b.m(ys(PINCH, 'stinky'), hop(PINCH, 'yang', 3, 0.25))
    b.m(ds(r2(SAT + 0.2), 'laugh'), { at: r2(SAT + 0.2), actor: 'dad', do: 'flip' }, hop(r2(SAT + 0.2), 'dad', 3, 0.25))
    const LOL = r2(PINCH + 0.5)
    b.m(ys(LOL, 'laugh'), hop(LOL, 'yang', 4, 0.25), hop(r2(LOL + 0.05), 'dad', 3, 0.25))
    // 回馬槍的回馬槍：爸爸笑到又噗一個小的，兩個人笑翻
    const MINI = r2(LOL + 0.45)
    b.m(ds(MINI, 'giggle'), hop(MINI, 'dad', 5, 0.3))
    b.f({ at: MINI, kind: 'burst', x: r1(BUTT.x - 2), y: BUTT.y, emoji: 'prop:fart-cloud', n: 1, scale: 1.1, dur: 0.6 })
    b.s(MINI, 'toot')
    b.m(ys(r2(MINI + 0.1), 'stinky'), { at: r2(MINI + 0.1), actor: 'yang', do: 'shake', amount: 1, dur: 0.3 })
    const HAHA = r2(MINI + 0.45)
    b.m(ds(HAHA, 'laugh'), ys(HAHA, 'laugh'), hop(HAHA, 'yang', 6, 0.3), { at: HAHA, actor: 'dad', do: 'tilt', amount: 10, dur: 0.35 })
    b.m(hop(r2(HAHA + 0.35), 'dad', 6, 0.3), ym(r2(HAHA + 0.3), 0.4, 94, { ease: 'out' }), { at: r2(HAHA + 0.35), actor: 'yang', do: 'tilt', amount: -10, dur: 0.35 })
    b.m(hop(r2(HAHA + 0.7), 'yang', 5, 0.3), { at: r2(HAHA + 0.7), actor: 'dad', do: 'tilt', amount: -8, dur: 0.3 })
    const END = r2(HAHA + 1.05)
    b.say(0.3, '肚子不叫了，屁屁叫了！')
    return scene({
      duration: END,
      bg: BG,
      actors: [dad('full'), { id: 'gas', emoji: 'prop:fart-cloud', x: r1(BUTT_L.x + 3), y: BUTT_L.y, size: 10, float: true, hidden: true }, yang('happy', YE), ...b.extra],
      ...b.out(),
    })
  })(),
}

export default scenes
