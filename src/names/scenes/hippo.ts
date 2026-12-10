// 演的是字面意思：河＋馬——河裡的馬。小河馬嘴巴超大、身體超重、最愛泡水：他想坐下來歇一歇，坐什麼就壞什麼，最後一屁股坐進河裡，整條河被他坐得噴上天（hero:hippo，自家畫的原創造型，不是任何作品的河馬）。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：河馬太重了，一屁股坐下去，坐什麼就壞什麼——站在河邊看的小天馬一次比一次笑得大聲。
// 同一個「蹲低 → 跳起來往前一坐 → 底下的東西壞掉、他坐在地上愣住」做三次，只有坐的東西越來越大、壞得越來越慘：
// 第一次：小椅子，被坐成一張扁扁的餅；天馬噗哧笑。
// 第二次：跳更高，坐上一根大木頭，木頭啪地斷成兩半飛出去（一半掉進河裡），他坐在地上頭昏；天馬笑到跳起來。
// 第三次前停一拍：他托著下巴想，看到河——眼睛一亮；天馬笑不出來了，往後縮。
// 他助跑、縮成一顆球從天馬頭上跳過去，撲通——整條河被他坐得噴上天！河底只剩泥巴和坐在泥巴上愣住的他，河懸在他頭上……
// 反轉：整條河嘩地掉回來，把天馬淋成落湯馬，河馬卻仰躺在水上漂著、好舒服——河才是坐不壞的椅子。
// 天馬甩甩水也笑了；河馬跳上岸、比讚亮相：「河馬」。
const S = 36 // 河馬的 size（站姿高約 0.9 × size）
const G = 77 - 0.42 * S // 站在地上的 y
const P = 34 // 天馬的 size（站姿高約 0.8 × size，比河馬矮一截）
const PG = 77 - 0.42 * P
const PX = 88 // 天馬站在河邊看
const CH = 24 // 小椅子
const CHX = 36
const CH_SEAT = 9.5 // 椅面離地多高
const LG = 32 // 大木頭（內容在 v 0.49～0.96）
const LGX = 59
const LG_TOP = 14 // 木頭頂離地多高
const LGY = 77 - 0.42 * LG
// —— 河：props-61 river-side（寬扁、兩頭圓，內容在 u 0.039～0.957、v 0.732～0.961），x 100～150 整段都在畫面裡；河底在 92
// （不往右流出畫面：整條河噴上天時，那一塊才整個看得到。鏡頭推近時右邊最多看到 x 150 左右，河不能再往右）
const RS = 74 // stretchTo 會把高度除以 RW：RS 跟 RW 一起調，寬約 50、高約 23
const RW = 0.74
const RX = 125
const RY = 92 - 0.461 * RS
const WATER = 92 - (0.229 * RS) / RW // 水面的高度（約 69）
const UP = 34 // 整條河噴上天：懸在他頭上（不要碰到天上的太陽）
const BED = 57 // 河底的泥巴（墊在河水後面，跟河一樣寬）
const BEDW = 0.99
const IN_X = 125 // 掉進河裡的地方
const LOTUS_X = 142 // 河上的荷葉
const FISH: Vec = { x: 110, y: 85 - 0.46 * 14 } // 河底的小魚（河水在的時候被水蓋住；鏡頭推近時下面只看到 y 84 左右，不能再低）
const IN_Y = 89 - 0.46 * S // 坐在河底的泥巴上（屁股在 y 89）
const FLOAT_Y = 79.5 - 0.46 * S // 漂在水面上（float 的身體一半在水下）
const SHOW_X = 58
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
const H = (pose: string) => `hero:hippo/${pose}`
const PE = (pose: string) => `hero:pegasus/${pose}`

/**
 * 主軸：蹲低 → 跳起來往前一坐 → 一屁股坐在 x、離地 seat 高的東西上。
 * k 是第幾次（0、1）：越後面跳越高、坐越用力。回傳坐上去的那一刻 hit。
 */
function plop(at: number, k: number, x: number, seat: number) {
  const crouch = 0.2
  const air = [0.32, 0.42][k]
  const hit = at + crouch + air
  const moves: Move[] = [
    { at, actor: 'hp', do: 'swap', emoji: H('smug') },
    { at, actor: 'hp', do: 'squash', amount: 0.2 + 0.08 * k, dur: crouch },
    { at: at + crouch, actor: 'hp', do: 'moveTo', to: { x, y: G - seat }, dur: air, arc: [9, 17][k], ease: 'in' },
    { at: at + crouch + air * 0.4, actor: 'hp', do: 'swap', emoji: H('sit') },
    // 坐上去那一刻，底下的東西撐不住：他直接坐到地上
    { at: hit, actor: 'hp', do: 'moveTo', to: { x, y: G }, dur: 0.07 },
  ]
  const fx: Fx[] = [
    { at: hit, kind: 'puff', x, y: 76, n: 5 + 4 * k, dur: 0.45 + 0.1 * k },
    { at: hit + 0.02, kind: 'burst', x: x + 6, y: G + 2, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 + 0.4 * k },
  ]
  const camera: Camera[] = [
    { at: hit, dur: 0.3, do: 'punch', amount: 0.05 + 0.03 * k, to: { x, y: G + 4 } },
    { at: hit, dur: 0.3 + 0.08 * k, do: 'shake', amount: 0.8 + 0.5 * k },
  ]
  const cues: Cue[] = [
    { at: at + crouch, sfx: 'boing' },
    { at: hit, sfx: 'crack' },
  ]
  return { moves, fx, camera, cues, hit }
}

// ① 第一次：大熱天走過來，看到小椅子
const WALK = 0.05
const ARRIVE = 0.85
const c1 = plop(ARRIVE + 0.15, 0, CHX, CH_SEAT)
const LAUGH1 = c1.hit + 0.3
// ② 第二次：大木頭
const UP2 = c1.hit + 0.7
const c2 = plop(UP2 + 0.6, 1, LGX, LG_TOP)
const LAUGH2 = c2.hit + 0.22
const SINK = c2.hit + 0.65 // 半截木頭掉進河裡
// ③ 停一拍：托著下巴想 → 看到河，眼睛一亮
const PONDER = c2.hit + 0.95
const IDEA = PONDER + 0.6
const GULP = IDEA + 0.2 // 天馬笑不出來了，往後縮
const RUN = IDEA + 0.45
const JUMP = RUN + 0.3
const SPLASH = JUMP + 0.55
const HANG = SPLASH + 0.3 // 河懸在天上
const FALL = HANG + 0.6 // 掉回來
const LAND = FALL + 0.2
const SHAKE_OFF = LAND + 0.75
const HOP_OUT = LAND + 1.4
const SHOW = HOP_OUT + 0.35

export default scene({
  duration: Math.round((SHOW + 1.4) * 100) / 100,
  bg: { top: '#3A8BE0', bottom: '#BFE6FF', floor: '#86C25A', scenery: 'hills' },
  actors: [
    { id: 'bed', emoji: 'prop:riverbed', x: RX, y: 92 - 0.459 * BED, size: BED },
    { id: 'chair', emoji: 'prop:chair', x: CHX, y: 77 - 0.42 * CH, size: CH },
    { id: 'logL', emoji: 'prop:log', x: LGX, y: LGY, size: LG, half: 'left' },
    { id: 'logR', emoji: 'prop:log', x: LGX, y: LGY, size: LG, half: 'right' },
    { id: 'hp', emoji: H('walk'), x: -20, y: G, size: S, flip: true },
    { id: 'fish', emoji: 'prop:fish', x: FISH.x, y: FISH.y, size: 14 },
    { id: 'river', emoji: 'prop:river-side', x: RX, y: RY, size: RS },
    { id: 'lotus', emoji: 'prop:lotus-pad', x: LOTUS_X, y: WATER + 1, size: 12, float: true },
    { id: 'reeds', emoji: 'prop:reeds', x: 101, y: 77 - 0.42 * 18, size: 18 },
    { id: 'peg', emoji: PE('idle'), x: PX, y: PG, size: P },
  ],
  moves: [
    { at: 0, dur: 0, actor: 'river', do: 'stretchTo', amount: RW },
    { at: 0, dur: 0, actor: 'bed', do: 'stretchTo', amount: BEDW },
    // ① 走過來，看到小椅子
    { at: WALK, actor: 'hp', do: 'moveTo', to: { x: CHX - 14, y: G }, dur: ARRIVE - WALK, ease: 'out' },
    ...c1.moves,
    // 啪！椅子被坐成一張餅
    { at: c1.hit, actor: 'chair', do: 'stretchTo', amount: 2.4, dur: 0.07, ease: 'out' },
    { at: LAUGH1, actor: 'peg', do: 'swap', emoji: PE('laugh') },
    { at: LAUGH1, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.2 },
    // ② 站起來，走到大木頭前面
    { at: UP2, actor: 'hp', do: 'swap', emoji: H('walk') },
    { at: UP2, actor: 'hp', do: 'moveTo', to: { x: LGX - 14, y: G }, dur: 0.5 },
    { at: UP2 + 0.3, actor: 'peg', do: 'swap', emoji: PE('idle') },
    ...c2.moves,
    // 啪！木頭斷成兩半飛出去：一半滾出畫面，一半掉進河裡
    { at: c2.hit, actor: 'logL', do: 'moveTo', to: { x: -10, y: LGY }, dur: 0.75, arc: 12, ease: 'out' },
    { at: c2.hit, actor: 'logL', do: 'rotateTo', amount: -300, dur: 0.75, ease: 'out', pivot: 'center' },
    { at: c2.hit, actor: 'logR', do: 'moveTo', to: { x: 110, y: WATER + 4 }, dur: SINK - c2.hit, arc: 28, ease: 'linear' },
    { at: c2.hit, actor: 'logR', do: 'rotateTo', amount: 280, dur: SINK - c2.hit, pivot: 'center' },
    { at: SINK, actor: 'logR', do: 'moveTo', to: { x: 110, y: WATER + 18 }, dur: 0.25, ease: 'in' },
    { at: SINK + 0.3, actor: 'logR', do: 'vanish', dur: 0.01 },
    { at: c2.hit + 0.3, actor: 'hp', do: 'swap', emoji: H('dizzy') },
    { at: LAUGH2, actor: 'peg', do: 'swap', emoji: PE('laugh') },
    { at: LAUGH2, actor: 'peg', do: 'hop', amount: 3.5, dur: 0.26 },
    { at: LAUGH2 + 0.32, actor: 'peg', do: 'hop', amount: 2.5, dur: 0.24 },
    // ③ 停一拍：托著下巴想
    { at: PONDER, actor: 'hp', do: 'swap', emoji: H('ponder') },
    { at: PONDER + 0.1, actor: 'hp', do: 'tilt', amount: 7, dur: 0.45 },
    { at: PONDER + 0.2, actor: 'peg', do: 'swap', emoji: PE('idle') },
    // 看到河——眼睛一亮
    { at: IDEA, actor: 'hp', do: 'swap', emoji: H('point') },
    { at: IDEA, actor: 'hp', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: GULP, actor: 'peg', do: 'swap', emoji: PE('scared') },
    { at: GULP, actor: 'peg', do: 'moveTo', to: { x: PX + 3, y: PG }, dur: 0.25, ease: 'out' },
    // 助跑，縮成一顆球從天馬頭上跳過去
    { at: RUN, actor: 'hp', do: 'swap', emoji: H('walk') },
    { at: RUN, actor: 'hp', do: 'moveTo', to: { x: LGX - 4, y: G }, dur: JUMP - RUN - 0.05, ease: 'out' },
    { at: JUMP - 0.12, actor: 'hp', do: 'squash', amount: 0.22, dur: 0.12 },
    { at: JUMP, actor: 'hp', do: 'swap', emoji: H('cannonball') },
    { at: JUMP, actor: 'hp', do: 'moveTo', to: { x: IN_X, y: IN_Y }, dur: SPLASH - JUMP, arc: 42, ease: 'linear' },
    { at: JUMP + 0.12, actor: 'peg', do: 'squash', amount: 0.25, dur: 0.3 },
    // 撲通！整條河噴上天，河底只剩泥巴和坐在上面的他
    { at: SPLASH, actor: 'river', do: 'moveTo', to: { x: RX, y: RY - UP }, dur: 0.3, ease: 'out' },
    { at: SPLASH, actor: 'lotus', do: 'moveTo', to: { x: LOTUS_X, y: WATER + 1 - UP }, dur: 0.3, ease: 'out' },
    { at: SPLASH, actor: 'hp', do: 'swap', emoji: H('sit') },
    { at: HANG, actor: 'river', do: 'shake', amount: 0.7, dur: FALL - HANG },
    { at: HANG, actor: 'lotus', do: 'shake', amount: 0.7, dur: FALL - HANG },
    { at: HANG + 0.1, actor: 'hp', do: 'swap', emoji: H('surprised') },
    // 河底的小魚在泥巴上啪啪跳
    { at: SPLASH + 0.15, actor: 'fish', do: 'swap', emoji: 'prop:fish-jump' },
    { at: SPLASH + 0.15, actor: 'fish', do: 'hop', amount: 5, dur: 0.25 },
    { at: SPLASH + 0.45, actor: 'fish', do: 'swap', emoji: 'prop:fish' },
    { at: SPLASH + 0.5, actor: 'fish', do: 'flip' },
    { at: SPLASH + 0.6, actor: 'fish', do: 'swap', emoji: 'prop:fish-jump' },
    { at: SPLASH + 0.6, actor: 'fish', do: 'hop', amount: 4, dur: 0.22 },
    { at: SPLASH + 0.85, actor: 'fish', do: 'swap', emoji: 'prop:fish' },
    { at: FALL - 0.05, actor: 'fish', do: 'swap', emoji: 'prop:fish-jump' },
    { at: FALL - 0.05, actor: 'fish', do: 'hop', amount: 3, dur: 0.2 },
    { at: HANG, actor: 'peg', do: 'swap', emoji: PE('surprised') },
    // 反轉：整條河掉回來——天馬淋成落湯馬，河馬卻漂在水上好舒服
    { at: FALL, actor: 'river', do: 'moveTo', to: { x: RX, y: RY }, dur: LAND - FALL, ease: 'in' },
    { at: FALL, actor: 'lotus', do: 'moveTo', to: { x: LOTUS_X, y: WATER + 1 }, dur: LAND - FALL, ease: 'in' },
    { at: LAND, actor: 'hp', do: 'swap', emoji: H('float') },
    { at: LAND, actor: 'hp', do: 'moveTo', to: { x: IN_X, y: FLOAT_Y }, dur: 0.25, ease: 'back' },
    { at: LAND, actor: 'peg', do: 'swap', emoji: PE('flat') },
    { at: LAND + 0.35, actor: 'hp', do: 'tilt', amount: 4, dur: 0.5 },
    { at: LAND + 0.85, actor: 'hp', do: 'tilt', amount: -4, dur: 0.5 },
    { at: SHAKE_OFF, actor: 'peg', do: 'swap', emoji: PE('idle') },
    { at: SHAKE_OFF, actor: 'peg', do: 'shake', amount: 1.4, dur: 0.3 },
    { at: SHAKE_OFF + 0.3, actor: 'peg', do: 'swap', emoji: PE('laugh') },
    // 跳上岸亮相
    { at: HOP_OUT, actor: 'hp', do: 'flip' },
    { at: HOP_OUT, actor: 'hp', do: 'swap', emoji: H('happy') },
    { at: HOP_OUT, actor: 'hp', do: 'moveTo', to: { x: SHOW_X, y: G }, dur: SHOW - HOP_OUT, arc: 16 },
    { at: SHOW, actor: 'hp', do: 'swap', emoji: H('show') },
    { at: SHOW, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 0.7, actor: 'hp', do: 'hop', amount: 1.5, dur: 0.25 },
    { at: SHOW + 0.75, actor: 'peg', do: 'hop', amount: 1.5, dur: 0.25 },
  ],
  fx: [
    { at: WALK + 0.1, kind: 'sweat', actor: 'hp', dur: 0.6 },
    ...c1.fx,
    ...c2.fx,
    { at: c2.hit + 0.3, kind: 'dizzy', actor: 'hp', dur: 0.65 },
    { at: SINK, kind: 'burst', x: 110, y: WATER - 2, emoji: '💦', n: 4, dur: 0.4, scale: 0.8 },
    { at: JUMP + 0.02, kind: 'puff', x: LGX - 4, y: 76, n: 5, dur: 0.4 },
    { at: SPLASH, kind: 'burst', x: IN_X, y: WATER - 8, emoji: 'prop:splash', n: 1, dur: 0.4, scale: 2.4 },
    { at: SPLASH + 0.05, kind: 'burst', x: IN_X, y: 56, emoji: '💦', n: 8, dur: 0.6, scale: 1.4 },
    { at: LAND, kind: 'burst', x: IN_X - 8, y: WATER - 8, emoji: 'prop:splash', n: 1, dur: 0.45, scale: 2.6 },
    { at: LAND, kind: 'burst', x: PX + 2, y: PG - 12, emoji: 'prop:splash', n: 1, dur: 0.25, scale: 1.3 },
    { at: LAND + 0.1, kind: 'burst', x: PX + 3, y: 70, emoji: '💧', n: 8, dur: 0.7, scale: 0.9 },
    { at: LAND + 0.15, kind: 'sweat', actor: 'peg', dur: 0.5 },
    { at: SHAKE_OFF, kind: 'burst', actor: 'peg', emoji: '💧', n: 6, dur: 0.4 },
    { at: SHOW + 0.05, kind: 'burst', actor: 'hp', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.35, kind: 'burst', actor: 'hp', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    // ① 椅子：推近到河馬＋那張小椅子（天馬在旁邊笑）
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.7, to: aim({ x: 54, y: 56 }, 1.7) },
    ...c1.camera,
    // ② 木頭：移到木頭＋天馬（跳得高，上面留一點）
    { at: UP2, dur: 0.5, do: 'zoom', amount: 1.55, to: aim({ x: 72, y: 51 }, 1.55) },
    ...c2.camera,
    // ③ 托著下巴想、看到河：再推近
    { at: PONDER - 0.1, dur: 0.5, do: 'zoom', amount: 1.75, to: aim({ x: 74, y: 57 }, 1.75) },
    // 跳進河：退一點，看得到他從天馬頭上飛過去
    { at: JUMP - 0.1, dur: 0.4, do: 'zoom', amount: 1.25, to: aim({ x: 96, y: 52 }, 1.25) },
    { at: SPLASH, dur: 0.35, do: 'shake', amount: 1.3 },
    // 河懸在天上：那一塊整個框進來，底下是泥巴上的他、小魚、嚇呆的天馬
    // （推近時鏡頭右邊最多到 x 150 左右、下面最多到 84：再推近河那塊就會被切掉）
    { at: SPLASH + 0.05, dur: 0.3, do: 'zoom', amount: 1.18, to: aim({ x: 86, y: 46 }, 1.18) },
    // 河掉回來：推到天馬——被打扁、一身水
    { at: LAND, dur: 0.35, do: 'shake', amount: 1 },
    { at: LAND + 0.02, dur: 0.25, do: 'zoom', amount: 2.2, to: aim({ x: 94, y: 58 }, 2.2) },
    // 再移到河馬：仰躺在水上漂（天馬在左邊甩水）
    { at: SHAKE_OFF - 0.1, dur: 0.35, do: 'zoom', amount: 2, to: aim({ x: 110, y: 56 }, 2) },
    // 跳上岸亮相：推到河馬
    { at: HOP_OUT, dur: 0.45, do: 'zoom', amount: 1.75, to: aim({ x: 64, y: 58 }, 1.75) },
  ],
  lights: [
    { at: SPLASH, dur: 0.05, level: -0.12 },
    { at: SPLASH + 0.05, dur: 0.3, level: 0 },
  ],
  cues: [
    { at: WALK, sfx: 'tap' },
    ...c1.cues,
    { at: c1.hit + 0.02, sfx: 'plop' },
    { at: LAUGH1, sfx: 'hic' },
    ...c2.cues,
    { at: c2.hit + 0.02, sfx: 'bonk' },
    { at: LAUGH2, sfx: 'hic' },
    { at: SINK, sfx: 'plop' },
    { at: PONDER, sfx: 'tap' },
    { at: IDEA, sfx: 'blip' },
    { at: JUMP, sfx: 'whoosh' },
    { at: SPLASH, sfx: 'splash' },
    { at: SPLASH + 0.05, sfx: 'rumble' },
    { at: FALL, sfx: 'whoosh' },
    { at: LAND, sfx: 'splash' },
    { at: SHAKE_OFF, sfx: 'bubble' },
    { at: HOP_OUT, sfx: 'boing' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '河馬' },
  ],
})
