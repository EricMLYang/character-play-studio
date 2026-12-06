import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Ease, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 爸爸包餃子：楊捷睿（hero:yang）和爸爸（hero:eric）的第二本。白天的廚房（room，薄荷綠的牆）：
// 中間一張長桌（prop:table 拉寬），桌子正中間一鍋滾著的水餃；爸爸站在桌子左邊、朝右，楊捷睿站在桌子右邊、朝左。
// 楊捷睿的麵皮放在桌子右邊（WS），他伸手就包得到。
//
// 爸爸和楊捷睿在包餃子！——爸爸拍麵皮（唸到「爸爸」）、楊捷睿捏麵皮（唸到「楊捷睿」），唸到「包餃子」兩個人一起捏，
//   麵皮跟著指尖對折成半月形、捏出褶，噗一團麵粉，兩顆餃子包好了；爸爸拍拍手上的麵粉，麵粉噴到臉上，一個大噴嚏噴向楊捷睿；兩個人一起笑。
// 爸爸的餃子好大！楊捷睿的好小！——爸爸把他那顆舉過頭：鼓、鼓，一下子變好大，啪地整顆蓋到他頭上當帽子；
//   楊捷睿把他那顆小小的頂在指尖上（好小），爸爸頭上蓋著大餃子、拿放大鏡湊過來看，父子並排同框；兩個人一起笑，各自丟進鍋裡。
//   爸爸閉上眼睛顧鍋子哼歌（🎵），楊捷睿頭上冒出燈泡、摀嘴偷笑，桌上又擺好一張麵皮（W1）。
// 楊捷睿偷偷包＿（全部都要；東西先啵一聲浮在麵皮上方亮相，再掉到麵皮上，他捏兩下、噗一團麵粉包好；三段都從 W1 開始、回到 W1）：
//   糖：餃子變成金色、閃閃發亮（旁邊露出一小截糖果，出鍋時還認得），飄起來左右搖；爸爸睜開眼，眼睛變星星流口水，伸手要拿——楊捷睿搶先把它丟進鍋裡，
//     爸爸撲空，低頭看看空手（❓），停一下才大哭；又閉眼哼歌。
//   果（唸「是水果！」）：蘋果晚一點才掉（唸到「果」還看得到）；餃子一下、一下、一下鼓起來，一角露出紅果皮；
//     在桌上彈兩下，彈到爸爸頭上咚一聲，再彈進鍋裡；爸爸頭暈坐下，楊捷睿笑翻；爸爸爬起來繼續哼歌。
//   蟲：餃子前面探出毛毛蟲的頭，跳下桌、變大一點跑過楊捷睿腳下，在桌腳前急煞；爸爸衝過去撲過頭，轉身接住，
//     抱回去丟向鍋子——餃子掉進水裡，毛毛蟲在鍋口一跳、跳下地跑掉（活的蟲不進滾鍋）；爸爸喘氣。
// 餃子好了！爸爸吃一口！——鍋子咕嘟咕嘟冒煙，麵皮的位置換成空盤子，三顆怪餃子一顆一顆從鍋裡跳到盤上
//   （帶一截糖果的金餃子、帶紅果皮的、扁扁的空餃子）；父子湊近看空的那顆（❓），地上的蟲從桌腳後面探頭一下；
//   兩個人一起看帶紅果皮的那顆，爸爸流口水伸手，唸到「口」時餃子正好碰到嘴；爸爸挑起帶紅果皮的那顆一口吃下、鼓著臉嚼……停住，眼睛瞪大、臉變紅、冒一縷煙。
// 好熱！好熱！爸爸的嘴裡有火！——爸爸吐舌頭搧風跳兩下、頭上冒煙；臉漲紅，嘴裡噴出一團火；楊捷睿嚇到發抖（W2）。
// 爸爸，這是＿（都可以，三個結局各一張貼紙；楊捷睿把東西舉過頭亮相，再跑到爸爸面前）：
//   冰：冰塊伸向火，一碰到就滴滴答答融掉，嘩——水澆在爸爸身上，火不見了；接著冷到發抖，楊捷睿抱住他，爸爸也抱回去（抱抱只留給冰）。
//   茶：好熱的茶！爸爸一口喝下，噴出一大團火，火跳到他頭上燒，他左跳右跳；砰一團白煙，火熄了、頭髮炸開；兩個人一起笑翻。
//     （不把爸爸整個染黑：染黑的人臉會像在扮別的膚色，改成頭上著火）
//   心（唸「是愛心！」）：楊捷睿畫的愛心卡；火變成一串愛心，爸爸眼角一滴淚，把卡緊緊貼在胸口；楊捷睿拍拍自己的心口；唸到「開心」爸爸大笑。
// 聲音：拍麵皮 tap、麵粉 poof、噴嚏 achoo、丟進鍋 splash／plop、東西出現 blip、捏 tap、金光 blip、鼓起來 boing、彈 boing、
//   打頭 bonk、跑 tap、鍋子 bubble、吃 gulp／tap、熱 hic、火 whoosh、冰 deflate、牙齒打架 tap、黑煙 poof、愛心 cheer。
//
// 站位（接戲靠這幾個數字）：
// 爸爸 size DS 46 站在 DX、朝右（flip）；楊捷睿 size YS 36 站在 YX、朝左。桌子 TS 40 在 TX、拉寬 TW 倍。鍋子在桌子中間 PX。
// W1（等「楊捷睿偷偷包＿」）：爸爸 smug（閉眼）、楊捷睿 giggle；桌上 WS 有一張麵皮；鍋子。
// W2（等「爸爸，這是＿」）：爸爸 spicy、嘴前一團火（fire）；楊捷睿 scared；桌上一個盤子（PL），上面一顆金餃子。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]

/** 白天的廚房：薄荷綠的牆、木頭地板 */
const BG = { top: '#CFEFE0', bottom: '#F1FBF5', floor: '#B98A5E', scenery: 'room' as const }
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

// —— 爸爸（左、朝右）與楊捷睿（右、朝左）
const DS = 46
const DX = 46
const DY = gy(DS)
const YS = 36
const YX = 116
const YY = gy(YS)
const ER = (pose: string) => `hero:eric/${pose}`
const YG = (pose: string) => `hero:yang/${pose}`
const dad = (pose: string, x = DX, more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: ER(pose), x, y: DY, size: DS, flip: true, ...more })
const yang = (pose: string, x = YX, more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: YG(pose), x, y: YY, size: YS, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dad', do: 'swap', emoji: ER(pose) })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: YG(pose) })

/** 地上的角色圖上 (u, v) 那一點（畫布的 v 0.92 對到腳底 77） */
const onGround = (x: number, size: number, u: number, v: number, flip = false): Vec => {
  const e = eff(size)
  return { x: r1(x + (flip ? 0.5 - u : u - 0.5) * e), y: r1(77 + (v - 0.92) * e) }
}
/** 爸爸的嘴：吃東西（eat 手上的漢堡蓋在這裡）、吐舌頭（spicy／hot）；頭頂 */
const dadAt = (u: number, v: number, x = DX) => onGround(x, DS, u, v, true)
const EAT = dadAt(0.42, 0.53)
const MOUTH = dadAt(0.4, 0.4)
const DAD_TOP = dadAt(0.5, 0.06)
/** 楊捷睿 lift 兩手中間（東西舉在頭上） */
const yangUp = (x = YX) => onGround(x, YS, 0.5, 0.06)

// —— 桌子（拉寬的 prop:table）與桌上的東西
const TS = 42
const TX = 80
const TW = 1.4
const table = (): Actor => ({ id: 'table', emoji: 'prop:table', x: TX, y: gy(TS), size: TS })
/** 桌面（東西的底部放這個高度） */
const REST = 57
/** 桌上的東西（size 的道具，float）：中心 */
const onTable = (x: number, size: number): Vec => ({ x, y: r1(REST - 0.46 * eff(size)) })
const PS = 20
const PX = 78
const POT = onTable(PX, PS)
/** 鍋口（丟進鍋裡的東西落在這裡） */
const RIM: Vec = { x: PX, y: r1(POT.y - 0.12 * eff(PS)) }
const pot = (): Actor => ({ id: 'pot', emoji: 'prop:dumpling-pot', ...POT, size: PS, float: true })
/** 楊捷睿的麵皮：一顆白色的圓壓扁 */
const WS = 97
const SK = 8
const SKW = 2.1
const SKIN: Vec = { x: WS, y: r1(REST - 0.5 * eff(SK) / SKW) }
/** 麵皮的顏色：3D 的白圓偏紫，去掉顏色、調亮成米白 */
const DOUGH = 'saturate(0) sepia(0.25) brightness(1.12)'
const skin = (hidden = false): Actor => ({ id: 'skin', emoji: '⚪', ...SKIN, size: SK, float: true, tint: DOUGH, hidden })
/** 開場就擺好的：桌子拉寬、麵皮壓扁 */
const setup = (ids: string[] = ['skin']): Move[] => [
  { at: 0, actor: 'table', do: 'stretchTo', amount: TW, dur: 0 },
  ...ids.map((actor) => ({ at: 0, actor, do: 'stretchTo' as const, amount: actor === 'plate' ? PLW : actor === 'empty' ? EW : SKW, dur: 0 })),
]

// —— 餃子
const DM = 9
/** 麵皮上包好的餃子 */
const DUM = onTable(WS, DM)
/** 空盤子（餃子好了以後，放在麵皮的位置）：一顆白圓去色、壓扁，三顆怪餃子一顆一顆落在上面 */
const PLS = 10
const PLW = 2.0
/** 壓扁的白圓畫出來會偏右，中心往左放一點 */
const PL: Vec = { x: WS - 8, y: r1(REST - 0.5 * eff(PLS) / PLW) }
const PLATE_T = 'saturate(0) brightness(1.3)'
const onPlate = (dx: number, size: number): Vec => ({ x: WS + dx, y: r1(PL.y + 1 - 0.28 * eff(size)) })
const ON_PLATE: Vec[] = [onPlate(-12, DM), onPlate(-2, DM), onPlate(8, DM)]
const GOLD = 'sepia(1) saturate(5) hue-rotate(-10deg) brightness(1.15)'
const plate = (hidden = false): Actor => ({ id: 'plate', emoji: '⚪', ...PL, size: PLS, float: true, tint: PLATE_T, hidden })
const goldDum = (hidden = false): Actor => ({ id: 'gold', emoji: 'prop:dumpling', ...ON_PLATE[0], size: DM, float: true, tint: GOLD, pivot: 'center', hidden })
/** 金餃子左邊露出一小截糖果（認得出是包了糖的那顆） */
const CS = 5
const candyOf = (p: Vec, k = 1): Vec => ({ x: r1(p.x - 0.36 * eff(DM) * k), y: r1(p.y - 0.12 * eff(DM) * k) })
const candy = (p: Vec = ON_PLATE[0], hidden = false): Actor => ({ id: 'candy', emoji: '🍬', ...candyOf(p), size: CS, float: true, pivot: 'center', hidden })
/** 有蟲的那顆出鍋時是空的：扁扁地趴在盤子上 */
const EW = 1.3
const EMPTY_ON: Vec = { x: WS + 3, y: r1(ON_PLATE[2].y + 1) }
const emptyDum = (hidden = false): Actor => ({ id: 'empty', emoji: 'prop:dumpling', ...EMPTY_ON, size: DM, float: true, pivot: 'center', hidden })
/** W2 的桌面：盤子、帶糖的金餃子、空餃子 */
const w2Table = (): Actor[] => [table(), pot(), plate(), candy(), goldDum(), emptyDum()]

/** 噗一團麵粉 */
const flour = (b: Bag, at: number, p: Vec, scale = 0.9) => {
  b.f({ at, kind: 'burst', x: p.x, y: p.y, emoji: 'prop:smoke', n: 1, scale, dur: 0.45 })
  b.s(at, 'poof')
}
/** 東西丟進鍋裡：水花 */
const splash = (b: Bag, at: number, big = false) => {
  b.f({ at, kind: 'burst', x: RIM.x, y: r1(RIM.y - 2), emoji: '💦', n: big ? 6 : 4, scale: big ? 1 : 0.7, dur: 0.5 })
  b.m({ at, actor: 'pot', do: 'squash', amount: big ? 0.15 : 0.08, dur: 0.25 })
  b.s(at, big ? 'splash' : 'plop')
}
/** 一個東西（或一起移動的幾個）拋進鍋裡；回傳落進去的時間 */
const toss = (b: Bag, at: number, ids: string[], dur = 0.4, arc = 12, big = false) => {
  for (const actor of ids) b.m({ at, actor, do: 'moveTo', to: RIM, dur, arc, ease: 'linear' })
  const IN = r2(at + dur)
  for (const actor of ids) b.m({ at: IN, actor, do: 'vanish', dur: 0.05 })
  splash(b, IN, big)
  return IN
}
/** 爸爸閉著眼哼歌（🎵 從他頭上飄出來） */
const hum = (b: Bag, at: number, dur = 1.2) => {
  b.f({ at, kind: 'zzz', actor: 'dad', emoji: '🎵', dur })
}
/** 回到 W1：爸爸閉眼哼歌、桌上又一張麵皮、楊捷睿摀嘴偷笑 */
const toW1 = (b: Bag, at: number, dadToo = true) => {
  if (dadToo) { b.m(ds(at, 'smug')); hum(b, r2(at + 0.1), 0.9) }
  b.m({ at: r2(at + 0.1), actor: 'skin', do: 'pop', dur: 0.2 }, { at: r2(at + 0.1), actor: 'skin', do: 'stretchTo', amount: SKW, dur: 0.01 })
  b.m(ys(r2(at + 0.2), 'giggle'), { at: r2(at + 0.2), actor: 'yang', do: 'hop', amount: 2, dur: 0.22 })
}

// —— 包：東西浮在麵皮上方亮相、掉下來，楊捷睿捏兩下包好
const HOVER: Vec = { x: WS, y: 40 }
/** 回傳包好（餃子出現）的時間 */
const wrap = (b: Bag, item: string, DROP = 0.75) => {
  b.m({ at: 0.05, actor: item, do: 'pop', dur: 0.25 })
  b.f({ at: 0.1, kind: 'burst', x: HOVER.x, y: HOVER.y, emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
  b.s(0.05, 'blip')
  b.m(ys(0.1, 'surprised'), { at: 0.1, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
  b.m({ at: 0.4, actor: item, do: 'tilt', amount: 10, dur: 0.3 })
  // 掉到麵皮上
  b.m({ at: DROP, actor: item, do: 'moveTo', to: { x: WS, y: r1(SKIN.y - 3) }, dur: 0.2, ease: 'in' })
  b.m({ at: r2(DROP + 0.2), actor: 'skin', do: 'squash', amount: 0.3, dur: 0.2 })
  b.s(r2(DROP + 0.2), 'plop')
  // 捏兩下
  b.m(ys(r2(DROP + 0.15), 'push'))
  for (const at of [r2(DROP + 0.3), r2(DROP + 0.48)]) {
    b.m({ at, actor: 'yang', do: 'squash', amount: 0.1, dur: 0.15 }, { at, actor: 'skin', do: 'squash', amount: 0.25, dur: 0.15 }, { at, actor: item, do: 'squash', amount: 0.25, dur: 0.15 })
    b.s(at, 'tap')
  }
  const DONE = r2(DROP + 0.65)
  flour(b, DONE, { x: WS, y: r1(DUM.y - 2) }, 0.8)
  b.m({ at: DONE, actor: 'skin', do: 'vanish', dur: 0.01 }, { at: DONE, actor: item, do: 'vanish', dur: 0.01 }, { at: DONE, actor: 'dum', do: 'pop', dur: 0.2 })
  return DONE
}
/** 包好的那顆餃子（藏著，包好才出現） */
const dum = (more: Partial<Actor> = {}): Actor => ({ id: 'dum', emoji: 'prop:dumpling', ...DUM, size: DM, float: true, pivot: 'center', hidden: true, ...more })
/** 浮在麵皮上方的那個東西 */
const hover = (emoji: string, size: number, more: Partial<Actor> = {}): Actor => ({ id: 'item', emoji, ...HOVER, size, float: true, pivot: 'center', hidden: true, ...more })

// —— 火（爸爸嘴前）
const FS = 13
const FIRE: Vec = { x: r1(MOUTH.x + 10), y: r1(MOUTH.y - 9) }
const fire = (hidden = false): Actor => ({ id: 'fire', emoji: '🔥', ...FIRE, size: FS, float: true, top: true, hidden })
/** 火一直在燒（W2 的開頭）：抖兩下 */
const flicker = (b: Bag, at: number, n = 2) => {
  for (let i = 0; i < n; i++) b.m({ at: r2(at + 0.3 * i), actor: 'fire', do: 'squash', amount: i % 2 ? 0.15 : -0.15, dur: 0.25 })
}

// —— 給爸爸的東西：舉在楊捷睿頭上亮相，再跑到爸爸面前
/** 楊捷睿跑到爸爸面前站的地方 */
const NEAR = 68
/** 抱抱時楊捷睿站的地方（貼著爸爸的肚子） */
const HUGX = 58
const GIFT_UP = (size: number, x = YX): Vec => ({ x, y: r1(yangUp(x).y - 0.42 * eff(size)) })
const gift = (emoji: string, size: number, more: Partial<Actor> = {}): Actor => ({ id: 'gift', emoji, ...GIFT_UP(size), size, float: true, pivot: 'center', hidden: true, ...more })
/** 東西舉過頭亮相、跑到爸爸面前；回傳到了的時間 */
const bring = (b: Bag, size: number, near = NEAR) => {
  b.m(ys(0.05, 'lift'), { at: 0.05, actor: 'gift', do: 'pop', dur: 0.25 })
  b.f({ at: 0.1, kind: 'burst', ...GIFT_UP(size), emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
  b.s(0.05, 'blip')
  b.m({ at: 0.1, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 }, { at: 0.1, actor: 'gift', do: 'hop', amount: 3, dur: 0.25 })
  const RUN = 0.6
  b.m({ at: RUN, actor: 'yang', do: 'moveTo', to: { x: near, y: YY }, dur: 0.4, ease: 'out' }, { at: RUN, actor: 'gift', do: 'moveTo', to: GIFT_UP(size, near), dur: 0.4, ease: 'out' })
  for (const at of [0.7, 0.85]) b.s(at, 'tap')
  return r2(RUN + 0.4)
}

// —— 爸爸的大餃子、楊捷睿的小餃子（make、size 用）
const SKIN_D: Vec = { x: 62, y: SKIN.y }
const skinD = (): Actor => ({ id: 'skinD', emoji: '⚪', ...SKIN_D, size: 11, float: true, tint: DOUGH })
const BIG = 18
const BIG_ON = onTable(62, BIG)
const bigD = (hidden = false): Actor => ({ id: 'bigD', emoji: 'prop:dumpling-bite', ...BIG_ON, size: BIG, float: true, pivot: 'center', hidden })
const TINY = 5
const TINY_ON = onTable(WS, TINY)
const tiny = (hidden = false): Actor => ({ id: 'tiny', emoji: 'prop:dumpling', ...TINY_ON, size: TINY, float: true, pivot: 'center', hidden })
/** 爸爸 lift 兩手中間的高度（東西的底部） */
const DAD_HANDS = dadAt(0.5, 0.1).y

// —— 包了蘋果的那顆（果）：鼓起來的餃子，後面露出一角紅果皮（🍎）；盤子上、爸爸嘴邊
const FD = 11
const PE = 5
/** 果皮的位置：餃子右上角後面 */
const peelOf = (p: Vec, size: number, k = 1): Vec => ({ x: r1(p.x + 0.24 * eff(size) * k), y: r1(p.y - 0.14 * eff(size) * k) })
const FRUIT_ON = onPlate(-2, FD)
const bao = (p: Vec = FRUIT_ON, hidden = true): Actor => ({ id: 'bao', emoji: 'prop:dumpling', ...p, size: FD, float: true, pivot: 'center', hidden })
const peel = (p: Vec = FRUIT_ON, hidden = true, size = FD, pe = PE): Actor => ({ id: 'peel', emoji: '🍎', ...peelOf(p, size), size: pe, float: true, pivot: 'center', hidden })
/** 有蟲的那顆：毛毛蟲在餃子後面、頭從右邊探出來（朝右） */
const CT = 11
const catOf = (p: Vec): Vec => ({ x: r1(p.x + 0.5 * eff(DM)), y: r1(p.y - 1.5) })

// —— 茶那段：頭髮炸開（頭髮的底部蓋在額頭上）
const HS = 24
const HAIR: Vec = { x: DX, y: r1(dadAt(0.5, 0.2).y + 3 - 0.46 * eff(HS)) }

// —— 鏡頭：zoom 的 to 是不動的定點；要讓畫面中心落在 c、推到 z 倍，定點要放這裡
const MID: Vec = { x: 80, y: 45 }
const aim = (c: Vec, z: number): Vec => (z === 1 ? MID : { x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
const frame = (at: number, dur: number, f: { z: number; c: Vec }): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })

const scenes: Scenes = {
  // 爸爸和楊捷睿在包餃子！——爸爸拍麵皮、楊捷睿捏麵皮，一起捏好兩顆餃子；爸爸拍手上的麵粉，打一個大噴嚏，兩個人一起笑
  make: (() => {
    const b = new Bag()
    b.m(setup(['skin', 'skinD']))
    b.m({ at: 0.1, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 唸到「爸爸」：爸爸舉手、拍下去，拍兩下
    for (const [i, at] of [0.15, 0.5].entries()) {
      b.m(ds(at, 'throw'), ds(r2(at + 0.15), 'push'))
      b.m({ at: r2(at + 0.15), actor: 'dad', do: 'squash', amount: 0.12, dur: 0.18 }, { at: r2(at + 0.15), actor: 'skinD', do: 'squash', amount: 0.35, dur: 0.18 })
      b.f({ at: r2(at + 0.17), kind: 'burst', x: SKIN_D.x, y: r1(SKIN_D.y - 3), emoji: 'prop:smoke', n: 1, scale: 0.4 + 0.2 * i, dur: 0.35 })
      b.s(r2(at + 0.15), 'tap')
    }
    // 唸到「楊捷睿」：楊捷睿伸手、捏下去
    for (const at of [0.95, 1.25]) {
      b.m(ys(at, 'reach'), ys(r2(at + 0.13), 'push'))
      b.m({ at: r2(at + 0.13), actor: 'yang', do: 'squash', amount: 0.12, dur: 0.18 }, { at: r2(at + 0.13), actor: 'skin', do: 'squash', amount: 0.35, dur: 0.18 })
      b.s(r2(at + 0.13), 'tap')
    }
    // 唸到「包餃子」：兩個人一起捏，噗！包好了
    const PINCH = 1.75
    for (const at of [PINCH, r2(PINCH + 0.2)]) {
      b.m(ds(r2(at - 0.1), 'throw'), ds(at, 'push'), ys(r2(at - 0.08), 'reach'), ys(at, 'push'))
      b.m({ at, actor: 'dad', do: 'squash', amount: 0.1, dur: 0.15 }, { at, actor: 'yang', do: 'squash', amount: 0.1, dur: 0.15 })
      b.m({ at, actor: 'skinD', do: 'squash', amount: 0.3, dur: 0.15 }, { at, actor: 'skin', do: 'squash', amount: 0.3, dur: 0.15 })
      b.s(at, 'tap')
    }
    // 麵皮跟著指尖折起來：第一下對折成半月形（只畫白圓的上半），第二下捏出褶（換成米白的餃子）
    const HALF = 1.3
    for (const id of ['skin', 'skinD']) {
      const x = id === 'skin' ? SKIN.x : SKIN_D.x
      b.m({ at: PINCH, actor: id, do: 'swap', half: 'top' }, { at: PINCH, actor: id, do: 'stretchTo', amount: r2(HALF / SKW), dur: 0.1 },
        { at: PINCH, actor: id, do: 'moveTo', to: { x, y: REST }, dur: 0.1 })
      const at = r2(PINCH + 0.2)
      b.m({ at, actor: id, do: 'swap', emoji: 'prop:dumpling', half: 'whole' }, { at, actor: id, do: 'stretchTo', amount: r2(1 / HALF), dur: 0.01 },
        { at, actor: id, do: 'moveTo', to: { x, y: r1(REST - 0.3 * eff(id === 'skin' ? SK : 11)) }, dur: 0.01 })
    }
    const DONE = r2(PINCH + 0.4)
    flour(b, DONE, { x: SKIN_D.x, y: r1(SKIN_D.y - 4) }, 1)
    flour(b, r2(DONE + 0.05), { x: WS, y: r1(SKIN.y - 2) }, 0.7)
    b.m({ at: DONE, actor: 'skinD', do: 'vanish', dur: 0.01 }, { at: DONE, actor: 'bigD', do: 'pop', dur: 0.25 },
      { at: DONE, actor: 'skin', do: 'vanish', dur: 0.01 }, { at: DONE, actor: 'tiny', do: 'pop', dur: 0.25 })
    b.m(ds(r2(DONE + 0.1), 'happy'), ys(r2(DONE + 0.15), 'happy'))
    b.m({ at: r2(DONE + 0.1), actor: 'dad', do: 'hop', amount: 2, dur: 0.22 }, { at: r2(DONE + 0.15), actor: 'yang', do: 'hop', amount: 3, dur: 0.22 })
    // 爸爸拍拍手：麵粉噴到臉上，一個大噴嚏噴向楊捷睿
    const CLAP = r2(DONE + 0.6)
    b.m(ds(CLAP, 'wave'), { at: CLAP, actor: 'dad', do: 'hop', amount: 2, dur: 0.2 })
    flour(b, r2(CLAP + 0.05), dadAt(0.5, 0.22), 1.4)
    b.m(ds(r2(CLAP + 0.4), 'surprised'), { at: r2(CLAP + 0.4), actor: 'dad', do: 'squash', amount: -0.12, dur: 0.3 })
    const ACHOO = r2(CLAP + 0.8)
    b.m(ds(ACHOO, 'sneeze'), { at: ACHOO, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: ACHOO, kind: 'blow', actor: 'dad', target: 'yang', dur: 0.5 })
    b.s(ACHOO, 'achoo')
    b.m(ys(r2(ACHOO + 0.15), 'surprised'), { at: r2(ACHOO + 0.15), actor: 'yang', do: 'tilt', amount: -10, dur: 0.35 })
    b.m(ys(r2(ACHOO + 0.55), 'laugh'), ds(r2(ACHOO + 0.65), 'laugh'))
    b.m({ at: r2(ACHOO + 0.7), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(ACHOO + 0.85), actor: 'dad', do: 'hop', amount: 2, dur: 0.25 })
    b.say(0.3, '爸爸和楊捷睿在包餃子！')
    return scene({
      duration: r2(ACHOO + 1.3),
      bg: BG,
      actors: [table(), pot(), skinD(), skin(), bigD(true), tiny(true), dad('idle'), yang('idle')],
      ...b.out(),
    })
  })(),

  // 爸爸的餃子好大！楊捷睿的好小！——爸爸把大餃子舉過頭，鼓、鼓，一下子變好大，啪地整顆蓋到他頭上（鏡頭推近：餃子邊蓋住頭頂、
  // 爸爸眼睛往上看）；鏡頭轉到楊捷睿：他舉起小小的那顆，頭上蓋著大餃子的爸爸拿放大鏡湊過來看；兩個人一起笑，各自丟進鍋裡；
  // 爸爸閉眼顧鍋子哼歌，楊捷睿想到壞點子、摀嘴偷笑（W1）
  size: (() => {
    const b = new Bag()
    b.m(setup(['skin']))
    // 爸爸舉起大餃子
    const UP = 0.1
    const e0 = eff(BIG)
    b.m(ds(UP, 'lift'), { at: UP, actor: 'bigD', do: 'moveTo', to: { x: DX, y: r1(DAD_HANDS - 0.4 * e0) }, dur: 0.3, ease: 'out' })
    b.s(UP, 'whoosh')
    // 好大：鼓、鼓（往上長，不壓到頭）
    let k = 1
    for (const at of [1.1, 1.28]) {
      k *= 1.25
      b.m({ at, actor: 'bigD', do: 'scaleTo', amount: 1.25, dur: 0.12, ease: 'back' }, { at, actor: 'bigD', do: 'moveTo', to: { x: DX, y: r1(DAD_HANDS - 0.4 * e0 * k) }, dur: 0.12, ease: 'back' })
      b.m({ at, actor: 'dad', do: 'squash', amount: 0.08, dur: 0.15 })
      b.s(at, 'boing')
    }
    // 啪！整顆蓋到爸爸頭上當帽子（餃子的下緣蓋住頭頂），爸爸眼睛往上看
    const SAG = 1.45
    const hat = (x: number): Vec => ({ x: r1(x + 1), y: r1(DAD_TOP.y + 7 - 0.3 * e0 * k) })
    b.m({ at: SAG, actor: 'bigD', do: 'moveTo', to: hat(DX), dur: 0.16, ease: 'in' }, { at: SAG, actor: 'bigD', do: 'rotateTo', amount: 8, dur: 0.4, ease: 'elastic' },
      { at: SAG, actor: 'bigD', do: 'stretchTo', amount: 1.25, dur: 0.4, ease: 'elastic' })
    const FLOP = r2(SAG + 0.16)
    b.c(frame(r2(FLOP - 0.1), 0.2, { z: 1.25, c: { x: 64, y: 44 } }))
    b.m(ds(FLOP, 'surprised'), { at: FLOP, actor: 'dad', do: 'squash', amount: 0.2, dur: 0.25 }, { at: FLOP, actor: 'bigD', do: 'squash', amount: 0.25, dur: 0.25 })
    b.s(FLOP, 'plop')
    b.c({ at: FLOP, dur: 0.2, do: 'shake', amount: 0.4 })
    b.m(ds(r2(FLOP + 0.3), 'ponder'), { at: r2(FLOP + 0.3), actor: 'dad', do: 'tilt', amount: -6, dur: 0.3 }, { at: r2(FLOP + 0.3), actor: 'bigD', do: 'tilt', amount: -6, dur: 0.3 })
    b.f({ at: r2(FLOP + 0.35), kind: 'sweat', actor: 'dad', dur: 0.45 })
    b.m(ys(r2(FLOP + 0.2), 'giggle'))
    // 楊捷睿的好小：鏡頭轉過去，他把小小的那顆頂在指尖上
    const SMALL = 2.0
    const TIP = onGround(YX, YS, 0.33, 0.1)
    const onTip: Vec = { x: r1(TIP.x + 1.5), y: r1(TIP.y + 1.5 - 0.45 * eff(TINY)) }
    b.c(frame(r2(SMALL + 0.05), 0.35, { z: 1.45, c: { x: 102, y: 42 } }))
    b.m(ys(SMALL, 'know'), { at: SMALL, actor: 'tiny', do: 'moveTo', to: onTip, dur: 0.25, ease: 'out' })
    b.m({ at: r2(SMALL + 0.3), actor: 'yang', do: 'hop', amount: 2, dur: 0.2 }, { at: r2(SMALL + 0.3), actor: 'tiny', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(SMALL + 0.35), kind: 'burst', ...onTip, emoji: '✨', n: 5, scale: 0.5, dur: 0.45 })
    // 爸爸（頭上蓋著大餃子）拿放大鏡湊過來；楊捷睿把小餃子放在桌邊，放大鏡正好在它前面：
    // 鏡片裡是一顆看得到褶的餃子，鏡片外還是小小一粒
    const LOOK = 2.05
    const NX = 90
    const LENS = dadAt(0.285, 0.39, NX)
    const onT: Vec = { x: r1(LENS.x + 4), y: r1(REST - 0.46 * eff(TINY)) }
    b.m(ds(LOOK, 'think'), { at: LOOK, actor: 'dad', do: 'moveTo', to: { x: NX, y: DY }, dur: 0.35, ease: 'out' },
      { at: LOOK, actor: 'bigD', do: 'moveTo', to: hat(NX), dur: 0.35, ease: 'out' })
    b.m({ at: LOOK, actor: 'dad', do: 'tilt', amount: 0, dur: 0.2 }, { at: LOOK, actor: 'bigD', do: 'tilt', amount: 0, dur: 0.2 })
    const PUT = 2.4
    b.m(ys(PUT, 'reach'), { at: PUT, actor: 'tiny', do: 'moveTo', to: onT, dur: 0.2, arc: 3, ease: 'out' })
    b.s(r2(PUT + 0.2), 'tap')
    const ZOOM = r2(PUT + 0.25)
    b.m({ at: ZOOM, actor: 'lensD', do: 'pop', dur: 0.2 }, { at: ZOOM, actor: 'lensD', do: 'scaleTo', amount: 1.5, dur: 0.2, ease: 'back' }, ys(r2(ZOOM + 0.1), 'point'))
    b.f({ at: r2(ZOOM + 0.1), kind: 'burst', ...LENS, emoji: '✨', n: 5, scale: 0.5, dur: 0.4 })
    b.s(ZOOM, 'blip')
    for (const at of [2.9, 3.15]) {
      b.m({ at, actor: 'dad', do: 'hop', amount: 1.5, dur: 0.18 }, { at, actor: 'bigD', do: 'hop', amount: 1.5, dur: 0.18 }, { at, actor: 'lensD', do: 'hop', amount: 1.5, dur: 0.18 })
      b.m({ at: r2(at + 0.05), actor: 'yang', do: 'hop', amount: 1.5, dur: 0.18 })
    }
    b.m({ at: 3.4, actor: 'lensD', do: 'vanish', dur: 0.1 })
    // 一起笑（鏡頭退回來）
    const HAHA = 3.4
    b.c(frame(r2(HAHA - 0.1), 0.35, { z: 1, c: { x: 80, y: 45 } }))
    b.m(ds(HAHA, 'laugh'), ys(r2(HAHA + 0.05), 'laugh'))
    b.m({ at: HAHA, actor: 'dad', do: 'hop', amount: 2, dur: 0.22 }, { at: HAHA, actor: 'bigD', do: 'hop', amount: 2, dur: 0.22 },
      { at: r2(HAHA + 0.1), actor: 'yang', do: 'hop', amount: 3, dur: 0.22 })
    // 丟進鍋裡：爸爸的大的、楊捷睿的小的；爸爸走回原位
    const T1 = 3.75
    b.m(ds(T1, 'throw'))
    toss(b, r2(T1 + 0.05), ['bigD'], 0.3, 8, true)
    b.m({ at: r2(T1 + 0.05), actor: 'bigD', do: 'scaleTo', amount: 0.6, dur: 0.3 }, { at: r2(T1 + 0.05), actor: 'bigD', do: 'rotateTo', amount: -14, dur: 0.3 })
    const T2 = r2(T1 + 0.25)
    b.m(ys(T2, 'throw'))
    toss(b, r2(T2 + 0.05), ['tiny'], 0.35, 14)
    b.m(ds(r2(T1 + 0.4), 'walk'), { at: r2(T1 + 0.4), actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.35, ease: 'out' })
    // 爸爸閉眼顧鍋子哼歌，桌上又一張麵皮；楊捷睿想到壞點子（W1）
    const W = r2(T2 + 0.55)
    toW1(b, W)
    b.f({ at: r2(W + 0.3), kind: 'pop', actor: 'yang', emoji: '💡', dur: 0.5, scale: 1.4 })
    b.say(0.35, '爸爸的餃子好大！楊捷睿的好小！')
    return scene({
      duration: r2(W + 0.8),
      bg: BG,
      actors: [table(), pot(), skin(true), bigD(), tiny(), dad('laugh'), yang('laugh'),
        { id: 'lensD', emoji: 'prop:dumpling', ...dadAt(0.285, 0.39, 90), size: TINY, float: true, pivot: 'center', hidden: true }],
      ...b.out(),
    })
  })(),

  // 是糖！餃子閃閃的！——一顆糖浮在麵皮上方，掉下來包好；餃子變成金色、飄起來轉一圈，閃閃發亮；爸爸睜開眼，眼睛變星星流口水，
  // 伸手要拿——楊捷睿搶先丟進鍋裡，爸爸撲空大哭；又閉眼哼歌（W1）
  'fill:糖': (() => {
    const b = new Bag()
    b.m(setup())
    hum(b, 0.05, 0.9)
    const DONE = wrap(b, 'item')
    // 變金色、閃閃的（旁邊露出一小截糖果）：飄起來左右搖
    const GLOW = r2(DONE + 0.15)
    b.m({ at: GLOW, actor: 'dum', do: 'tint', filter: GOLD, dur: 0.2 }, { at: GLOW, actor: 'candy', do: 'pop', dur: 0.2 })
    b.s(GLOW, 'blip')
    const HIGH: Vec = { x: WS, y: 40 }
    b.m({ at: r2(GLOW + 0.1), actor: 'dum', do: 'moveTo', to: HIGH, dur: 0.4, ease: 'out' }, { at: r2(GLOW + 0.1), actor: 'candy', do: 'moveTo', to: candyOf(HIGH, 1.5), dur: 0.4, ease: 'out' })
    b.m({ at: r2(GLOW + 0.1), actor: 'dum', do: 'scaleTo', amount: 1.5, dur: 0.4, ease: 'back' }, { at: r2(GLOW + 0.1), actor: 'candy', do: 'scaleTo', amount: 1.5, dur: 0.4, ease: 'back' })
    for (const [i, at] of [r2(GLOW + 0.4), r2(GLOW + 0.65)].entries()) {
      b.m({ at, actor: 'dum', do: 'tilt', amount: i ? -12 : 12, dur: 0.25 }, { at, actor: 'candy', do: 'hop', amount: 1.5, dur: 0.25 }, { at, actor: 'dum', do: 'hop', amount: 1.5, dur: 0.25 })
    }
    for (const [i, at] of [GLOW, r2(GLOW + 0.35), r2(GLOW + 0.7)].entries()) {
      b.f({ at, kind: 'burst', x: WS, y: i ? HIGH.y : DUM.y, emoji: i === 1 ? '🌟' : '✨', n: 8, scale: 0.9, dur: 0.5 })
      if (i) b.s(at, 'blip')
    }
    b.m(ys(r2(GLOW + 0.15), 'happy'), { at: r2(GLOW + 0.15), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 爸爸睜開眼：眼睛變星星流口水，伸手
    const WOW = r2(GLOW + 0.55)
    b.m(ds(WOW, 'drool'), { at: WOW, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
    b.f({ at: r2(WOW + 0.05), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.4 })
    const GRAB = r2(WOW + 0.45)
    b.m(ds(GRAB, 'reach'), { at: GRAB, actor: 'dad', do: 'moveTo', to: { x: r1(DX + 10), y: DY }, dur: 0.3, ease: 'out' })
    // 楊捷睿搶先丟進鍋裡
    const THROW = r2(GRAB + 0.1)
    b.m(ys(THROW, 'throw'))
    const IN = toss(b, r2(THROW + 0.05), ['dum', 'candy'], 0.35, 6)
    b.f({ at: IN, kind: 'burst', x: RIM.x, y: r1(RIM.y - 3), emoji: '✨', n: 6, scale: 0.8, dur: 0.5 })
    b.m({ at: r2(IN - 0.1), actor: 'dad', do: 'squash', amount: 0.15, dur: 0.2 })
    // 爸爸撲空：低頭看看空空的手……停一下，才大哭
    const LOOK = r2(IN + 0.1)
    b.m(ds(LOOK, 'hungry'), { at: LOOK, actor: 'dad', do: 'tilt', amount: 6, dur: 0.25 })
    b.f({ at: r2(LOOK + 0.1), kind: 'pop', actor: 'dad', emoji: '❓', dur: 0.4 })
    b.m(ys(r2(IN + 0.2), 'giggle'))
    const CRY = r2(LOOK + 0.5)
    b.m(ds(CRY, 'cry'), { at: CRY, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 }, { at: CRY, actor: 'dad', do: 'tilt', amount: 0, dur: 0.2 })
    b.s(CRY, 'deflate')
    b.m(ys(r2(CRY + 0.1), 'laugh'), { at: r2(CRY + 0.15), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: r2(CRY + 0.35), actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.3 })
    toW1(b, r2(CRY + 0.65))
    b.say(0.4, '是糖！餃子閃閃的！')
    return scene({
      duration: r2(CRY + 1.35),
      bg: BG,
      actors: [table(), pot(), skin(), hover('🍬', 11), candy(DUM, true), dum(), dad('smug'), yang('giggle')],
      ...b.out(),
    })
  })(),

  // 是水果！餃子變大了！——一顆紅蘋果浮在麵皮上方（唸到「果」還看得到），掉下來包好；餃子一下、一下、一下鼓起來，
  // 撐破一角、露出紅果皮；在桌上彈兩下，彈到爸爸頭上咚一聲，再彈進鍋裡；爸爸頭暈坐下，楊捷睿笑翻；爸爸爬起來繼續哼歌（W1）
  'fill:果': (() => {
    const b = new Bag()
    b.m(setup())
    hum(b, 0.05, 0.9)
    const DONE = wrap(b, 'item', 1.1)
    const e0 = eff(DM)
    const PF = 5
    const two = (at: number, to: Vec, k: number, more: Partial<Move> = {}) => {
      b.m({ at, actor: 'dum', do: 'moveTo', to, ...more } as Move, { at, actor: 'peel', do: 'moveTo', to: peelOf(to, DM, k), ...more } as Move)
    }
    // 一下、一下、一下鼓起來（底部貼著桌面往上長）；第一下就撐破一角，露出紅果皮
    let k = 1
    b.m({ at: r2(DONE + 0.1), actor: 'peel', do: 'pop', dur: 0.15 })
    for (const at of [r2(DONE + 0.1), r2(DONE + 0.35), r2(DONE + 0.6)]) {
      k *= 1.35
      b.m({ at, actor: 'dum', do: 'scaleTo', amount: 1.35, dur: 0.15, ease: 'back' }, { at, actor: 'peel', do: 'scaleTo', amount: 1.35, dur: 0.15, ease: 'back' })
      two(at, { x: WS, y: r1(REST - 0.3 * e0 * k) }, k, { dur: 0.15, ease: 'back' })
      b.s(at, 'boing')
    }
    b.f({ at: r2(DONE + 0.15), kind: 'burst', ...peelOf(DUM, DM, 1.35), emoji: '✨', n: 5, scale: 0.6, dur: 0.4 })
    b.m(ys(r2(DONE + 0.2), 'surprised'), { at: r2(DONE + 0.2), actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 彈兩下
    const BALL = r2(DONE + 0.8)
    for (const [at, amount, dur] of [[r2(BALL + 0.05), 8, 0.3], [r2(BALL + 0.37), 12, 0.36]]) {
      b.m({ at, actor: 'dum', do: 'hop', amount, dur }, { at, actor: 'peel', do: 'hop', amount, dur })
    }
    b.m({ at: r2(BALL + 0.35), actor: 'dum', do: 'squash', amount: 0.25, dur: 0.12 })
    b.s(r2(BALL + 0.35), 'boing').s(r2(BALL + 0.73), 'boing')
    // 彈到爸爸頭上
    const HEAD = r2(BALL + 0.75)
    const onHead: Vec = { x: r1(DAD_TOP.x + 1), y: r1(DAD_TOP.y + 5 - 0.3 * e0 * k) }
    two(HEAD, onHead, k, { dur: 0.35, arc: 10, ease: 'linear' })
    const BONK = r2(HEAD + 0.35)
    b.s(BONK, 'bonk')
    b.f({ at: BONK, kind: 'burst', x: DAD_TOP.x, y: r1(DAD_TOP.y - 1), emoji: '💥', n: 1, scale: 0.9, dur: 0.3 })
    b.c({ at: BONK, dur: 0.25, do: 'shake', amount: 0.5 })
    b.m({ at: BONK, actor: 'dad', do: 'squash', amount: 0.25, dur: 0.2 }, ds(r2(BONK + 0.2), 'dizzy'))
    b.f({ at: r2(BONK + 0.15), kind: 'dizzy', actor: 'dad', dur: 0.9 })
    b.m({ at: BONK, actor: 'dum', do: 'squash', amount: 0.3, dur: 0.18 })
    // 再彈進鍋裡
    toss(b, r2(BONK + 0.22), ['dum', 'peel'], 0.4, 12, true)
    b.m({ at: r2(BONK + 0.22), actor: 'dum', do: 'scaleTo', amount: 0.5, dur: 0.4 }, { at: r2(BONK + 0.22), actor: 'peel', do: 'scaleTo', amount: 0.5, dur: 0.4 })
    b.m(ys(r2(BONK + 0.15), 'laugh'), { at: r2(BONK + 0.2), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(BONK + 0.55), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 爸爸爬起來繼續哼歌
    const UPA = r2(BONK + 1.05)
    b.m({ at: UPA, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
    toW1(b, UPA)
    b.say(0.4, '是水果！餃子變大了！')
    return scene({
      duration: r2(UPA + 0.8),
      bg: BG,
      actors: [table(), pot(), skin(), hover('🍎', 11), peel(DUM, true, DM, PF), dum(), dad('smug'), yang('giggle')],
      ...b.out(),
    })
  })(),

  // 是蟲！餃子跑走了！——一隻毛毛蟲浮在麵皮上方，掉下來包好（鏡頭推近桌上）；餃子抖一抖，前面探出毛毛蟲的頭，楊捷睿嚇得往後跳；
  // 餃子跳下桌、變大一點，一跳一跳從楊捷睿腳下跑過去，在桌腳前急煞；爸爸睜眼衝過去、撲過頭，轉身伸手接住；
  // 抱回去丟向鍋子——餃子掉進水裡，毛毛蟲在鍋口一跳、跳下地跑掉（活的蟲不進滾鍋）；爸爸喘氣，又閉眼哼歌（W1）
  'fill:蟲': (() => {
    const b = new Bag()
    b.m(setup())
    hum(b, 0.05, 0.9)
    // 鏡頭推近桌上：包好、探頭都看得清楚
    b.c(frame(0.9, 0.35, { z: 1.7, c: { x: 101, y: 50 } }))
    const DONE = wrap(b, 'item')
    // 餃子抖一抖，探出毛毛蟲的頭
    b.m({ at: r2(DONE + 0.1), actor: 'dum', do: 'shake', amount: 0.8, dur: 0.3 })
    const PEEK = r2(DONE + 0.2)
    b.m({ at: PEEK, actor: 'cat', do: 'pop', dur: 0.2 })
    b.f({ at: r2(PEEK + 0.05), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    // 楊捷睿嚇得往後一跳
    b.m(ys(r2(PEEK + 0.05), 'surprised'), { at: r2(PEEK + 0.05), actor: 'yang', do: 'moveTo', to: { x: 126, y: YY }, dur: 0.2, ease: 'out' })
    b.s(PEEK, 'blip')
    // 一跳一跳跑走：桌上 → 跳下桌（變大一點）→ 從楊捷睿腳下跑過去，在桌腳前急煞
    const K = 1.6
    const catK = (p: Vec, k: number, left = false): Vec => ({ x: r1(p.x + (left ? -0.5 : 0.5) * eff(DM) * k), y: r1(p.y - 1.5 * k) })
    const both = (at: number, to: Vec, dur: number, k: number, more: Partial<Move> = {}, left = false) => {
      b.m({ at, actor: 'dum', do: 'moveTo', to, dur, ease: 'linear', ...more } as Move, { at, actor: 'cat', do: 'moveTo', to: catK(to, k, left), dur, ease: 'linear', ...more } as Move)
    }
    const hopBoth = (at: number, amount = 2.5, dur = 0.15) => {
      b.m({ at, actor: 'dum', do: 'hop', amount, dur }, { at, actor: 'cat', do: 'hop', amount, dur })
      b.s(at, 'tap')
    }
    const RUN = r2(PEEK + 0.2)
    // 原地跳兩下，從桌子前緣跳下去
    hopBoth(RUN)
    hopBoth(r2(RUN + 0.15))
    const JUMP = r2(RUN + 0.3)
    const FLOOR_Y = r1(74 - 0.45 * eff(DM) * K)
    both(JUMP, { x: 100, y: FLOOR_Y }, 0.3, K, { arc: 4 })
    b.m({ at: JUMP, actor: 'dum', do: 'scaleTo', amount: K, dur: 0.3 }, { at: JUMP, actor: 'cat', do: 'scaleTo', amount: K, dur: 0.3 })
    b.c(frame(JUMP, 0.35, { z: 1, c: MID }))
    const GO = r2(JUMP + 0.3)
    const STOPX = 132
    both(GO, { x: STOPX, y: FLOOR_Y }, 0.35, K, { ease: 'out' })
    for (const at of [GO, r2(GO + 0.15)]) hopBoth(at, 3, 0.13)
    b.m(ys(GO, 'jump'), { at: GO, actor: 'yang', do: 'hop', amount: 9, dur: 0.35 })
    // 急煞：壓扁、揚一陣灰
    const SKID = r2(GO + 0.35)
    b.m({ at: SKID, actor: 'dum', do: 'squash', amount: 0.3, dur: 0.2 }, { at: SKID, actor: 'cat', do: 'tilt', amount: -20, dur: 0.25 })
    b.f({ at: SKID, kind: 'puff', actor: 'dum', dur: 0.4 })
    b.s(SKID, 'slide')
    // 爸爸睜眼，衝過去——撲過頭
    const SEE = r2(JUMP + 0.05)
    b.m(ds(SEE, 'surprised'), { at: SEE, actor: 'dad', do: 'hop', amount: 3, dur: 0.2 })
    b.f({ at: r2(SEE + 0.05), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.4 })
    const CHASE = r2(SEE + 0.3)
    const OVER = 142
    b.m(ds(CHASE, 'dash'), { at: CHASE, actor: 'dad', do: 'moveTo', to: { x: OVER, y: DY }, dur: 0.45, ease: 'in', anticipate: 3 })
    b.m(ys(r2(CHASE + 0.25), 'surprised'), { at: r2(CHASE + 0.25), actor: 'yang', do: 'moveTo', to: { x: YX - 6, y: YY }, dur: 0.25, ease: 'out' })
    const PAST = r2(CHASE + 0.45)
    b.m({ at: PAST, actor: 'dad', do: 'squash', amount: 0.2, dur: 0.2 })
    b.s(PAST, 'slide')
    b.f({ at: PAST, kind: 'puff', actor: 'dad', dur: 0.4 })
    // 轉身伸手：抓到了！
    const GRAB = r2(PAST + 0.2)
    b.m({ at: GRAB, actor: 'dad', do: 'flip' }, ds(GRAB, 'reach'))
    const carry = (x: number): Vec => ({ x, y: r1(DAD_HANDS - 0.4 * eff(DM)) })
    const LIFT = r2(GRAB + 0.15)
    b.s(LIFT, 'bonk')
    b.f({ at: LIFT, kind: 'burst', x: STOPX, y: r1(FLOOR_Y - 3), emoji: '💥', n: 1, scale: 0.8, dur: 0.3 })
    b.m(ds(LIFT, 'lift'), { at: LIFT, actor: 'dum', do: 'scaleTo', amount: 1 / K, dur: 0.25 }, { at: LIFT, actor: 'cat', do: 'scaleTo', amount: 1 / K, dur: 0.25 }, { at: LIFT, actor: 'cat', do: 'flip' })
    both(LIFT, carry(OVER), 0.25, 1, { ease: 'out' }, true)
    b.m(ys(r2(LIFT + 0.1), 'laugh'), { at: r2(LIFT + 0.15), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 抱回鍋子那邊
    const AT_POT = 96
    const WALK = r2(LIFT + 0.25)
    b.m({ at: WALK, actor: 'dad', do: 'moveTo', to: { x: AT_POT, y: DY }, dur: 0.45, ease: 'out' })
    both(WALK, carry(AT_POT), 0.45, 1, { ease: 'out' }, true)
    b.m({ at: r2(WALK + 0.1), actor: 'yang', do: 'moveTo', to: { x: YX, y: YY }, dur: 0.3 })
    for (const at of [r2(WALK + 0.15), r2(WALK + 0.35)]) b.m({ at, actor: 'cat', do: 'tilt', amount: 15, dur: 0.2 })
    // 丟向鍋子：餃子掉進水裡，毛毛蟲在鍋口一跳，跳下地跑掉
    const DUNK = r2(WALK + 0.5)
    b.m(ds(DUNK, 'throw'))
    toss(b, r2(DUNK + 0.03), ['dum'], 0.3, 5)
    b.m({ at: r2(DUNK + 0.03), actor: 'cat', do: 'moveTo', to: { x: RIM.x, y: r1(RIM.y - 4) }, dur: 0.3, arc: 5, ease: 'linear' })
    const LEAP = r2(DUNK + 0.35)
    b.m({ at: LEAP, actor: 'cat', do: 'flip' }, { at: LEAP, actor: 'cat', do: 'moveTo', to: { x: 108, y: 70 }, dur: 0.35, arc: 12, ease: 'linear' })
    b.m({ at: r2(LEAP + 0.35), actor: 'cat', do: 'moveTo', to: { x: 185, y: 70 }, dur: 0.5, ease: 'linear' })
    b.s(LEAP, 'boing')
    b.f({ at: r2(LEAP + 0.05), kind: 'pop', actor: 'dad', emoji: '❓', dur: 0.4 })
    // 走回原位、轉回來，喘氣
    const HOME = r2(DUNK + 0.4)
    b.m(ds(HOME, 'walk'), { at: HOME, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.4, ease: 'out' })
    const TIRED = r2(HOME + 0.42)
    b.m({ at: TIRED, actor: 'dad', do: 'flip' }, ds(TIRED, 'tired'))
    b.f({ at: r2(TIRED + 0.05), kind: 'sweat', actor: 'dad', dur: 0.45 })
    toW1(b, r2(TIRED + 0.3))
    b.say(0.4, '是蟲！餃子跑走了！')
    return scene({
      duration: r2(TIRED + 0.95),
      bg: BG,
      actors: [table(), pot(), skin(), hover('prop:caterpillar', 13), dad('smug'), yang('giggle'),
        { id: 'cat', emoji: 'prop:caterpillar', ...catOf(DUM), size: CT, float: true, flip: true, hidden: true }, dum()],
      ...b.out(),
    })
  })(),

  // 餃子好了！爸爸吃一口！——空盤子上一顆一顆落下帶糖的金餃子、帶紅果皮的、扁扁的空餃子；父子湊近看空的那顆，
  // 地上的蟲從桌腳後面探頭一下；兩個人一起看帶紅果皮的那顆，爸爸伸手、一口吃下、鼓著臉嚼……停住，眼睛瞪大、臉變紅、頭上冒一縷煙
  cook: (() => {
    const b = new Bag()
    b.m(setup(['skin']))
    // 鍋子咕嘟咕嘟
    for (const [i, at] of [0.1, 0.35, 0.6].entries()) {
      b.f({ at, kind: 'burst', x: r1(RIM.x + (i % 2 ? 3 : -3)), y: r1(RIM.y - 6), emoji: 'prop:smoke', n: 1, scale: 0.6 + 0.15 * i, dur: 0.4 })
      b.m({ at, actor: 'pot', do: 'shake', amount: 0.6, dur: 0.2 })
      b.s(at, 'bubble')
    }
    b.m(ds(0.3, 'happy'), { at: 0.3, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
    // 空盤子
    const PLATE = 0.3
    b.m({ at: PLATE, actor: 'skin', do: 'vanish', dur: 0.01 }, { at: PLATE, actor: 'plate', do: 'pop', dur: 0.25 }, { at: PLATE, actor: 'plate', do: 'stretchTo', amount: PLW, dur: 0.01 })
    b.s(PLATE, 'plop')
    // 三顆怪餃子從鍋裡一顆一顆跳到盤上：帶糖的金餃子、帶紅果皮的、空的
    const LAND = [0.55, 1.0, 1.45]
    const fly = (at: number, id: string, to: Vec) => {
      b.m({ at, actor: id, do: 'pop', dur: 0.1 }, { at: r2(at + 0.01), actor: id, do: 'moveTo', to, dur: 0.35, arc: 12, ease: 'linear' })
    }
    fly(r2(LAND[0] - 0.35), 'gold', ON_PLATE[0])
    fly(r2(LAND[0] - 0.35), 'candy', candyOf(ON_PLATE[0]))
    b.f({ at: LAND[0], kind: 'burst', ...ON_PLATE[0], emoji: '✨', n: 6, scale: 0.7, dur: 0.45 })
    b.s(LAND[0], 'blip')
    fly(r2(LAND[1] - 0.35), 'bao', FRUIT_ON)
    fly(r2(LAND[1] - 0.35), 'peel', peelOf(FRUIT_ON, FD))
    b.m({ at: LAND[1], actor: 'bao', do: 'squash', amount: 0.25, dur: 0.2 }, { at: LAND[1], actor: 'bao', do: 'hop', amount: 3, dur: 0.25 }, { at: LAND[1], actor: 'peel', do: 'hop', amount: 3, dur: 0.25 })
    b.s(LAND[1], 'boing')
    // 第三顆：扁扁地落在盤子上，裡面空空的
    fly(r2(LAND[2] - 0.35), 'empty', EMPTY_ON)
    b.m({ at: LAND[2], actor: 'empty', do: 'stretchTo', amount: EW, dur: 0.15 })
    b.s(LAND[2], 'deflate')
    b.m(ys(0.6, 'happy'), { at: 0.6, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 }, { at: 1.05, actor: 'yang', do: 'hop', amount: 2, dur: 0.22 })
    // 父子湊近看：是空的
    const LEAN = r2(LAND[2] + 0.2)
    b.m(ds(LEAN, 'peek'), ys(LEAN, 'listen'), { at: LEAN, actor: 'dad', do: 'moveTo', to: { x: r1(DX + 6), y: DY }, dur: 0.2 })
    b.m({ at: r2(LEAN + 0.15), actor: 'empty', do: 'squash', amount: 0.25, dur: 0.2 })
    b.f({ at: r2(LEAN + 0.15), kind: 'pop', actor: 'dad', emoji: '❓', dur: 0.45 })
    // 地上的蟲從桌腳後面探頭一下
    const BUG = r2(LEAN + 0.35)
    b.m({ at: BUG, actor: 'cat', do: 'pop', dur: 0.2 }, { at: r2(BUG + 0.2), actor: 'cat', do: 'tilt', amount: 15, dur: 0.25 })
    b.s(BUG, 'blip')
    b.m(ys(r2(BUG + 0.05), 'surprised'), { at: r2(BUG + 0.05), actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(BUG + 0.1), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    b.m({ at: r2(BUG + 0.5), actor: 'cat', do: 'vanish', dur: 0.15 }, ys(r2(BUG + 0.45), 'giggle'))
    // 兩個人一起看帶紅果皮的那顆：爸爸流口水，伸手
    const LOOKF = r2(BUG + 0.55)
    b.m(ds(LOOKF, 'drool'), { at: LOOKF, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.2 }, { at: LOOKF, actor: 'dad', do: 'hop', amount: 2, dur: 0.2 })
    b.m(ys(r2(LOOKF + 0.05), 'happy'))
    b.m({ at: LOOKF, actor: 'bao', do: 'hop', amount: 2, dur: 0.2 }, { at: LOOKF, actor: 'peel', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(LOOKF + 0.05), kind: 'burst', ...FRUIT_ON, emoji: '✨', n: 5, scale: 0.6, dur: 0.4 })
    const TAKE = r2(LOOKF + 0.3)
    b.m(ds(TAKE, 'reach'))
    b.m({ at: r2(TAKE + 0.05), actor: 'bao', do: 'moveTo', to: EAT, dur: 0.3, arc: 8, ease: 'inOut' }, { at: r2(TAKE + 0.05), actor: 'peel', do: 'moveTo', to: peelOf(EAT, FD), dur: 0.3, arc: 8, ease: 'inOut' })
    b.s(r2(TAKE + 0.05), 'whoosh')
    // 唸到「口」：餃子正好碰到嘴
    const BITE = r2(TAKE + 0.35)
    b.m(ds(BITE, 'eat'), { at: BITE, actor: 'dad', do: 'squash', amount: 0.12, dur: 0.2 })
    b.s(BITE, 'gulp')
    for (const at of [r2(BITE + 0.2), r2(BITE + 0.4)]) {
      b.m({ at, actor: 'dad', do: 'squash', amount: 0.07, dur: 0.15 }, { at, actor: 'bao', do: 'squash', amount: 0.15, dur: 0.15 })
      b.s(at, 'tap')
    }
    // 嚼一嚼……停住：眼睛瞪大
    const STOP = r2(BITE + 0.6)
    b.m(ds(STOP, 'surprised'), { at: STOP, actor: 'dad', do: 'squash', amount: -0.12, dur: 0.25 })
    b.f({ at: r2(STOP + 0.05), kind: 'pop', actor: 'dad', emoji: '❗', dur: 0.4 })
    b.s(STOP, 'blip')
    b.m(ys(r2(STOP + 0.1), 'surprised'), { at: r2(STOP + 0.1), actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 臉變紅、頭上冒一縷煙
    const RED = r2(STOP + 0.4)
    b.m(ds(RED, 'spicy'), { at: RED, actor: 'dad', do: 'shake', amount: 0.6, dur: 0.35 })
    b.f({ at: r2(RED + 0.1), kind: 'burst', x: r1(DAD_TOP.x + 2), y: r1(DAD_TOP.y - 4), emoji: 'prop:smoke', n: 1, scale: 0.7, dur: 0.45 })
    b.f({ at: r2(RED + 0.15), kind: 'sweat', actor: 'dad', dur: 0.45 })
    b.s(r2(RED + 0.1), 'poof')
    // 「口」在這句的第 8.7 個字寬（標點 0.7），一個字寬約 0.22 秒：讓「口」亮的時候正好 BITE
    b.say(r2(BITE - 1.9), '餃子好了！爸爸吃一口！')
    const hid = { x: RIM.x, y: r1(RIM.y - 2) }
    return scene({
      duration: r2(RED + 0.65),
      bg: BG,
      actors: [{ id: 'cat', emoji: 'prop:caterpillar', x: 111, y: 69, size: CT, float: true, hidden: true },
        table(), pot(), skin(), plate(true), { ...candy(ON_PLATE[0], true), ...hid }, { ...goldDum(true), ...hid }, { ...emptyDum(true), ...hid },
        dad('smug'), yang('giggle'), { ...peel(), ...hid }, { ...bao(), ...hid }],
      ...b.out(),
    })
  })(),

  // 好熱！好熱！爸爸的嘴裡有火！——爸爸吐舌頭搧風跳兩下、頭上冒煙；臉漲紅，嘴裡噴出一團火；楊捷睿嚇到發抖（W2）
  hot: (() => {
    const b = new Bag()
    b.m(setup(['plate', 'empty']))
    b.m({ at: 0.05, actor: 'bao', do: 'vanish', dur: 0.05 }, { at: 0.05, actor: 'peel', do: 'vanish', dur: 0.05 })
    b.s(0.05, 'gulp')
    // 好熱！好熱！吐舌頭搧風跳兩下
    for (const [i, at] of [0.15, 0.75].entries()) {
      b.m(ds(at, 'hot'), { at, actor: 'dad', do: 'hop', amount: 4 + i, dur: 0.28 })
      b.s(at, 'hic')
      b.f({ at: r2(at + 0.1), kind: 'burst', x: r1(DAD_TOP.x + (i ? 3 : -3)), y: r1(DAD_TOP.y - 3), emoji: 'prop:smoke', n: 1, scale: 0.7 + 0.2 * i, dur: 0.4 })
    }
    b.m({ at: 0.45, actor: 'dad', do: 'tilt', amount: -8, dur: 0.25 })
    b.m(ys(0.4, 'surprised'), { at: 0.4, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 臉漲紅
    const RED = 1.3
    b.m(ds(RED, 'spicy'), { at: RED, actor: 'dad', do: 'shake', amount: 0.8, dur: 0.4 })
    b.f({ at: r2(RED + 0.1), kind: 'burst', x: DAD_TOP.x, y: r1(DAD_TOP.y - 3), emoji: 'prop:smoke', n: 1, scale: 1.1, dur: 0.45 })
    b.s(r2(RED + 0.1), 'poof')
    // 嘴裡有火！
    const FIRE_AT = 2.0
    b.m({ at: r2(FIRE_AT - 0.02), actor: 'fire', do: 'pop', dur: 0.01 }, { at: r2(FIRE_AT - 0.01), actor: 'fire', do: 'scaleTo', amount: 0.4, dur: 0.01 },
      { at: FIRE_AT, actor: 'fire', do: 'scaleTo', amount: 2.5, dur: 0.25, ease: 'back' })
    b.m({ at: FIRE_AT, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
    b.s(FIRE_AT, 'whoosh')
    b.f({ at: r2(FIRE_AT + 0.15), kind: 'burst', ...FIRE, emoji: '🔥', n: 5, scale: 0.7, dur: 0.45 })
    b.c({ at: r2(FIRE_AT + 0.15), dur: 0.3, do: 'shake', amount: 0.5 })
    b.m(ys(r2(FIRE_AT + 0.2), 'surprised'), { at: r2(FIRE_AT + 0.2), actor: 'yang', do: 'hop', amount: 4, dur: 0.3 })
    b.f({ at: r2(FIRE_AT + 0.25), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.4 })
    b.m(ys(r2(FIRE_AT + 0.7), 'scared'))
    // 還在燒：跳、火一抖一抖
    for (const at of [r2(FIRE_AT + 0.6), r2(FIRE_AT + 1.1)]) {
      b.m({ at, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 })
      flicker(b, at, 1)
      b.s(at, 'hic')
    }
    b.say(0.2, '好熱！好熱！爸爸的嘴裡有火！')
    return scene({
      duration: r2(FIRE_AT + 1.75),
      bg: BG,
      actors: [...w2Table(), dad('spicy'), yang('surprised'), peel(EAT, false), bao(EAT, false), fire(true)],
      ...b.out(),
    })
  })(),

  // 是冰！火不見了！爸爸好冷！——楊捷睿舉起一大塊冰，跑到爸爸面前，把冰伸向火；冰一碰到火就滴滴答答融掉，
  // 嘩——一大片水澆在爸爸身上，嘶一團白煙，火不見了；爸爸鬆一口氣，接著冷到發抖、牙齒打架，楊捷睿抱住他，爸爸也抱回去
  'give:冰': (() => {
    const b = new Bag()
    b.m(setup(['plate', 'empty']))
    flicker(b, 0.1)
    const IC = 14
    const AT = bring(b, IC)
    // 冰伸向火
    const NEARF: Vec = { x: r1(FIRE.x + 5), y: r1(FIRE.y + 1) }
    b.m(ys(AT, 'reach'), { at: AT, actor: 'gift', do: 'moveTo', to: NEARF, dur: 0.2, ease: 'out' }, { at: AT, actor: 'gift', do: 'scaleTo', amount: 0.8, dur: 0.2 })
    const MELT = r2(AT + 0.2)
    // 一碰到火就融：越來越小、一直滴水
    b.m({ at: MELT, actor: 'gift', do: 'scaleTo', amount: 0.35, dur: 0.4 }, { at: MELT, actor: 'gift', do: 'shake', amount: 0.6, dur: 0.4 })
    b.f({ at: MELT, kind: 'burst', ...NEARF, emoji: '💧', n: 5, scale: 0.6, dur: 0.4 })
    b.f({ at: r2(MELT + 0.2), kind: 'burst', ...NEARF, emoji: '💧', n: 6, scale: 0.7, dur: 0.4 })
    b.s(MELT, 'deflate')
    // 嘩——水澆在爸爸身上，火滅了
    const SPLASH = r2(MELT + 0.4)
    b.m({ at: SPLASH, actor: 'gift', do: 'vanish', dur: 0.05 }, { at: SPLASH, actor: 'fire', do: 'vanish', dur: 0.15 })
    b.f({ at: SPLASH, kind: 'burst', x: DAD_TOP.x, y: r1(DAD_TOP.y + 8), emoji: '💦', n: 8, scale: 1.0, dur: 0.5 })
    b.f({ at: r2(SPLASH + 0.1), kind: 'burst', ...FIRE, emoji: 'prop:smoke', n: 1, scale: 1.4, dur: 0.45 })
    b.s(SPLASH, 'splash')
    b.m(ds(SPLASH, 'surprised'), { at: SPLASH, actor: 'dad', do: 'squash', amount: 0.15, dur: 0.25 })
    b.m(ys(r2(SPLASH + 0.1), 'happy'), { at: r2(SPLASH + 0.15), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 火不見了：鬆一口氣
    const PHEW = r2(SPLASH + 0.4)
    b.m(ds(PHEW, 'smug'), { at: PHEW, actor: 'dad', do: 'squash', amount: -0.08, dur: 0.3 })
    // 好冷！發抖、牙齒打架
    const COLD = r2(PHEW + 0.45)
    b.m(ds(COLD, 'cold'))
    b.f({ at: r2(COLD + 0.05), kind: 'burst', x: DAD_TOP.x, y: r1(DAD_TOP.y + 6), emoji: '❄️', n: 6, scale: 0.8, dur: 0.6 })
    for (let at = COLD, i = 0; at < COLD + 1.0; at = r2(at + 0.2), i++) {
      b.m({ at, actor: 'dad', do: 'shake', amount: 1.2, dur: 0.18 })
      if (i % 2 === 0) b.s(at, 'tap')
    }
    b.m(ys(r2(COLD + 0.3), 'surprised'))
    // 楊捷睿抱住他，爸爸也抱回去
    const HUG = r2(COLD + 0.75)
    b.m(ys(HUG, 'hug'), { at: HUG, actor: 'yang', do: 'moveTo', to: { x: HUGX, y: YY }, dur: 0.25, ease: 'out' })
    const BACK = r2(HUG + 0.35)
    b.m(ds(BACK, 'hug'), { at: BACK, actor: 'dad', do: 'squash', amount: 0.1, dur: 0.25 }, { at: BACK, actor: 'yang', do: 'squash', amount: 0.1, dur: 0.25 })
    b.f({ at: r2(BACK + 0.1), kind: 'burst', x: 55, y: 42, emoji: '💕', n: 5, scale: 0.8, dur: 0.6 })
    b.s(r2(BACK + 0.1), 'cheer')
    b.m({ at: r2(BACK + 0.45), actor: 'dad', do: 'tilt', amount: 6, dur: 0.4 }, { at: r2(BACK + 0.45), actor: 'yang', do: 'tilt', amount: 6, dur: 0.4 })
    b.say(0.4, '是冰！火不見了！爸爸好冷！')
    return scene({
      duration: r2(BACK + 1.0),
      bg: BG,
      actors: [...w2Table(), dad('spicy'), yang('scared'), fire(), gift('prop:ice', IC)],
      ...b.out(),
    })
  })(),

  // 是茶！好熱！爸爸的頭上也有火！——楊捷睿舉起一杯冒煙的茶，跑到爸爸面前；爸爸一口喝下，噴出一大團火往上衝，
  // 火跳到他的頭上燒；他嚇得左跳右跳，頭上的火跟著跳；砰一團白煙，火熄了，頭髮炸成刺刺的一團；兩個人對看，一起笑翻
  'give:茶': (() => {
    const b = new Bag()
    b.m(setup(['plate', 'empty']))
    flicker(b, 0.1)
    const TE = 14
    const AT = bring(b, TE)
    // 杯面浮著一大片綠茶葉（一看就是茶，不是湯），跟著杯子走
    const onCup = (p: Vec, k = 1): Vec => ({ x: r1(p.x - 0.05 * eff(TE) * k), y: r1(p.y - 0.2 * eff(TE) * k) })
    b.m({ at: 0.05, actor: 'leaf', do: 'pop', dur: 0.25 }, { at: 0.1, actor: 'leaf', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: 0.6, actor: 'leaf', do: 'moveTo', to: onCup(GIFT_UP(TE, NEAR)), dur: 0.4, ease: 'out' })
    // 給爸爸：茶到嘴邊，一口喝下
    b.m(ys(AT, 'reach'), { at: AT, actor: 'gift', do: 'moveTo', to: EAT, dur: 0.2, ease: 'out' }, { at: AT, actor: 'gift', do: 'scaleTo', amount: 0.75, dur: 0.2 })
    b.m({ at: AT, actor: 'leaf', do: 'moveTo', to: onCup(EAT, 0.75), dur: 0.2, ease: 'out' }, { at: AT, actor: 'leaf', do: 'scaleTo', amount: 0.75, dur: 0.2 })
    const SIP = r2(AT + 0.2)
    b.m(ds(SIP, 'eat'), { at: SIP, actor: 'gift', do: 'rotateTo', amount: 35, dur: 0.2 }, { at: SIP, actor: 'leaf', do: 'vanish', dur: 0.15 })
    b.s(SIP, 'gulp')
    b.m({ at: r2(SIP + 0.3), actor: 'gift', do: 'vanish', dur: 0.1 })
    // 好熱！一大團火往上衝
    const BLAZE = r2(SIP + 0.35)
    b.m(ds(BLAZE, 'spicy'), { at: BLAZE, actor: 'dad', do: 'hop', amount: 4, dur: 0.3 })
    b.m({ at: BLAZE, actor: 'fire', do: 'scaleTo', amount: 2.2, dur: 0.25, ease: 'back' }, { at: BLAZE, actor: 'fire', do: 'moveTo', to: { x: r1(FIRE.x + 2), y: r1(FIRE.y - 8) }, dur: 0.25, ease: 'out' })
    b.f({ at: r2(BLAZE + 0.1), kind: 'burst', ...FIRE, emoji: '🔥', n: 6, scale: 0.8, dur: 0.45 })
    b.s(BLAZE, 'whoosh')
    b.c({ at: r2(BLAZE + 0.1), dur: 0.35, do: 'shake', amount: 0.7 })
    b.m(ys(r2(BLAZE + 0.1), 'surprised'), { at: r2(BLAZE + 0.1), actor: 'yang', do: 'moveTo', to: { x: 76, y: YY }, dur: 0.25, ease: 'out' }, { at: r2(BLAZE + 0.1), actor: 'yang', do: 'hop', amount: 4, dur: 0.25 })
    // 火跳到頭上
    const ONTOP = r2(BLAZE + 0.4)
    const headFire = (x: number): Vec => ({ x: r1(x + 1), y: r1(DAD_TOP.y - 7) })
    b.m({ at: ONTOP, actor: 'fire', do: 'moveTo', to: headFire(DX), dur: 0.2, arc: 6, ease: 'out' }, { at: ONTOP, actor: 'fire', do: 'scaleTo', amount: 0.65, dur: 0.2 })
    b.s(ONTOP, 'boing')
    // 他嚇得左跳右跳，頭上的火跟著跳
    b.m(ds(r2(ONTOP + 0.15), 'scared'))
    for (const [i, x] of [DX - 7, DX + 6, DX].entries()) {
      const at = r2(ONTOP + 0.25 + 0.3 * i)
      b.m({ at, actor: 'dad', do: 'moveTo', to: { x, y: DY }, dur: 0.25, arc: 5 }, { at, actor: 'fire', do: 'moveTo', to: headFire(x), dur: 0.25, arc: 5 })
      b.m({ at, actor: 'fire', do: 'squash', amount: i % 2 ? 0.2 : -0.2, dur: 0.25 })
      b.s(at, 'hic')
    }
    // 楊捷睿盯著爸爸頭上的火，跟著緊張地跳
    b.m(ys(r2(ONTOP + 0.3), 'scared'), { at: r2(ONTOP + 0.6), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    // 砰！一團白煙，火熄了，頭髮炸成刺刺的一團
    const POOF = r2(ONTOP + 1.25)
    b.f({ at: POOF, kind: 'burst', x: DAD_TOP.x, y: r1(DAD_TOP.y + 4), emoji: 'prop:smoke', n: 1, scale: 2.6, dur: 0.5 })
    b.s(POOF, 'poof')
    const UNDER = r2(POOF + 0.1)
    b.m({ at: UNDER, actor: 'fire', do: 'vanish', dur: 0.01 }, ds(UNDER, 'surprised'), { at: UNDER, actor: 'hair', do: 'pop', dur: 0.01 })
    b.m(ys(POOF, 'surprised'), { at: POOF, actor: 'yang', do: 'hop', amount: 2, dur: 0.2 })
    // 眨眨眼：頭髮冒一縷煙
    const BLINK = r2(POOF + 0.5)
    b.m({ at: BLINK, actor: 'dad', do: 'hop', amount: 2, dur: 0.2 }, { at: BLINK, actor: 'hair', do: 'hop', amount: 2, dur: 0.2 })
    b.f({ at: r2(BLINK + 0.1), kind: 'burst', x: r1(HAIR.x + 4), y: r1(HAIR.y - 8), emoji: 'prop:smoke', n: 1, scale: 0.6, dur: 0.4 })
    b.s(BLINK, 'deflate')
    // 白煙散了、炸毛露出來：兩個人對看一下，才一起笑翻
    b.f({ at: r2(BLINK + 0.05), kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.35 })
    const LOL = r2(BLINK + 0.4)
    b.m(ds(LOL, 'laugh'), ys(LOL, 'laugh'), { at: LOL, actor: 'dad', do: 'hop', amount: 3, dur: 0.25 }, { at: LOL, actor: 'hair', do: 'hop', amount: 3, dur: 0.25 }, { at: LOL, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 })
    b.m({ at: r2(LOL + 0.4), actor: 'yang', do: 'hop', amount: 3, dur: 0.25 }, { at: r2(LOL + 0.45), actor: 'dad', do: 'hop', amount: 2, dur: 0.25 }, { at: r2(LOL + 0.45), actor: 'hair', do: 'hop', amount: 2, dur: 0.25 })
    b.say(0.4, '是茶！好熱！爸爸的頭上也有火！')
    return scene({
      duration: r2(LOL + 1.05),
      bg: BG,
      actors: [...w2Table(), dad('spicy'), { id: 'hair', emoji: 'prop:hair-puff', ...HAIR, size: HS, float: true, hidden: true }, yang('scared'), fire(), gift('prop:tea', TE), { id: 'leaf', emoji: '🍃', ...{ x: r1(GIFT_UP(14).x - 0.05 * eff(14)), y: r1(GIFT_UP(14).y - 0.2 * eff(14)) }, size: 6, float: true, pivot: 'center', hidden: true }],
      ...b.out(),
    })
  })(),

  // 是愛心！爸爸不熱了，他好開心！——楊捷睿舉起他畫的愛心卡，跑到爸爸面前；爸爸看到卡，嘴裡的火變成一串愛心，
  // 眼角一滴淚；他把卡緊緊貼在胸口、低頭看著；楊捷睿拍拍自己的心口；唸到「開心」爸爸大大一個笑臉
  'give:心': (() => {
    const b = new Bag()
    b.m(setup(['plate', 'empty']))
    flicker(b, 0.1)
    const HC = 14
    // 卡片舉在兩個人中間，不蓋到臉：楊捷睿站遠一點
    const AT = bring(b, HC, 80)
    // 給爸爸看：卡離火遠一點，整顆紅心露出來
    const SHOW: Vec = { x: 66, y: 50 }
    b.m(ys(AT, 'reach'), { at: AT, actor: 'gift', do: 'moveTo', to: SHOW, dur: 0.2, ease: 'out' })
    b.m(ds(r2(AT + 0.1), 'surprised'), { at: r2(AT + 0.1), actor: 'dad', do: 'hop', amount: 2, dur: 0.2 })
    // 火變成一串愛心
    const LOVE = r2(AT + 0.3)
    b.m({ at: LOVE, actor: 'fire', do: 'vanish', dur: 0.1 })
    b.f({ at: LOVE, kind: 'burst', ...FIRE, emoji: '💕', n: 6, scale: 0.9, dur: 0.6 })
    b.s(LOVE, 'blip')
    // 好感動：眼角一滴淚（跟糖那段的大哭分開）
    const TEAR = r2(LOVE + 0.3)
    b.m(ds(TEAR, 'smug'), { at: TEAR, actor: 'dad', do: 'squash', amount: -0.06, dur: 0.3 })
    b.f({ at: r2(TEAR + 0.1), kind: 'pop', actor: 'dad', emoji: '💧', dur: 0.6, dx: 0, dy: 14, scale: 0.6 })
    // 把卡緊緊貼在胸口（卡在嘴巴下面，不遮臉）
    const CHEST = r2(TEAR + 0.65)
    const ON_CHEST = dadAt(0.5, 0.64)
    b.m(ds(CHEST, 'hungry'), { at: CHEST, actor: 'gift', do: 'moveTo', to: ON_CHEST, dur: 0.2, ease: 'out' }, { at: CHEST, actor: 'gift', do: 'scaleTo', amount: 0.7, dur: 0.2 })
    b.m(ys(CHEST, 'happy'), { at: CHEST, actor: 'yang', do: 'moveTo', to: { x: 84, y: YY }, dur: 0.2 })
    b.m({ at: r2(CHEST + 0.25), actor: 'dad', do: 'squash', amount: 0.08, dur: 0.25 }, { at: r2(CHEST + 0.25), actor: 'gift', do: 'squash', amount: 0.08, dur: 0.25 })
    b.f({ at: r2(CHEST + 0.25), kind: 'burst', x: ON_CHEST.x, y: r1(ON_CHEST.y - 5), emoji: '❤️', n: 5, scale: 0.7, dur: 0.6 })
    b.s(r2(CHEST + 0.25), 'cheer')
    // 楊捷睿拍拍自己的心口
    const PAT = r2(CHEST + 0.5)
    const YC = onGround(84, YS, 0.5, 0.55)
    b.m(ys(PAT, 'laugh'))
    for (const at of [r2(PAT + 0.1), r2(PAT + 0.35)]) {
      b.m({ at, actor: 'yang', do: 'squash', amount: 0.1, dur: 0.15 })
      b.f({ at, kind: 'burst', ...YC, emoji: '❤️', n: 1, scale: 0.5, dur: 0.3 })
      b.s(at, 'tap')
    }
    // 唸到「開心」：爸爸大大的笑臉（卡還貼在胸口）
    const SMILE = 3.2
    b.m(ds(SMILE, 'happy'), { at: SMILE, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 }, { at: SMILE, actor: 'gift', do: 'hop', amount: 3, dur: 0.3 })
    b.m({ at: r2(SMILE + 0.1), actor: 'yang', do: 'hop', amount: 3, dur: 0.3 })
    b.f({ at: r2(SMILE + 0.15), kind: 'burst', x: 66, y: 36, emoji: '💕', n: 5, scale: 0.8, dur: 0.6 })
    b.s(SMILE, 'cheer')
    b.m({ at: r2(SMILE + 0.6), actor: 'dad', do: 'hop', amount: 2, dur: 0.25 }, { at: r2(SMILE + 0.6), actor: 'gift', do: 'hop', amount: 2, dur: 0.25 }, { at: r2(SMILE + 0.7), actor: 'yang', do: 'hop', amount: 2, dur: 0.25 })
    b.m({ at: r2(SMILE + 1.0), actor: 'dad', do: 'tilt', amount: 6, dur: 0.3 }, { at: r2(SMILE + 1.0), actor: 'gift', do: 'tilt', amount: 6, dur: 0.3 }, { at: r2(SMILE + 1.0), actor: 'yang', do: 'tilt', amount: -6, dur: 0.3 })
    b.say(0.4, '是愛心！爸爸不熱了，他好開心！')
    return scene({
      duration: r2(SMILE + 1.3),
      bg: BG,
      actors: [...w2Table(), dad('spicy'), yang('scared'), fire(), gift('prop:heart-card', HC)],
      ...b.out(),
    })
  })(),
}

export default scenes
