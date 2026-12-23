// 演的是字面意思：大腳＋怪——腳超大的長毛小怪，玩捉迷藏身體藏好了、一雙大腳永遠露在外面（hero:bigfoot，自家畫的原創造型，不是任何作品的角色）。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：大腳怪跟楊捷睿玩捉迷藏，身體每次都藏好了，一雙大腳卻整個露在外面。
// 同一個「楊捷睿數到三 → 大腳怪踮著大腳咚咚咚溜去躲 → 只剩兩隻大腳露在外面發抖 → 被找到蹦出來」做三次，
// 躲的地方一次比一次小（大樹 → 草叢 → 什麼都沒有）、楊捷睿一次比一次快找到：
// 第一次他東看西看好一陣子才看到樹下的大腳，走過去戳一下腳趾，大腳怪蹦出來、害羞地拿圍巾遮臉；
// 第二次一回頭就指到草叢下的大腳，大腳怪氣得一跺，抬起腳看自己的腳底（怎麼又被找到？）；
// 第三次前停一拍：他乾脆蹲在空地正中間、雙手遮眼「你看不到我」——楊捷睿一回頭就看到了，愣一下……
// 反轉：楊捷睿假裝找不到，東張西望，偷偷踮腳過去拿羽毛搔他的大腳底，大腳怪笑到翻過去、大腳朝天亂踢；
// 最後跳起來，得意地秀出一隻大腳亮相：「大腳怪」。
const S = 36 // 大腳怪的 size（他把格子站滿，腳底到頭頂約佔圖的九成）
const G = 77 - 0.42 * S // 大腳怪站在地上的 y
const Y = 26 // 楊捷睿的 size
const YG = 77 - 0.42 * Y
const TREE_X = 124 // 第一次：大樹
const BUSH_X = 34 // 第二次：草叢
const OPEN_X = 84 // 第三次：空地正中間
/** 只剩一雙大腳（圖的下面一截） */
const FEET_CUT = 0.73
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 踮著大腳溜過去躲：每一步都「咚」一聲、地面一震、揚一小團灰（想安靜卻安靜不了）。
 * from→to 走 n 步，at 是出發，step 是一步多久。走完那一刻他「鑽進去」，只剩一雙大腳。
 */
function sneak(at: number, from: number, to: number, n: number, step: number) {
  const moves: Move[] = [
    { at, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/tiptoe', half: 'whole' },
    // 往右溜要翻面，不然是倒著走；到了再翻回來
    ...(to > from ? [{ at, actor: 'bf', do: 'flip' }, { at: at + n * step - 0.01, actor: 'bf', do: 'flip' }] as Move[] : []),
  ]
  const fx: Fx[] = []
  const camera: Camera[] = []
  const cues: Cue[] = []
  for (let i = 0; i < n; i++) {
    const t = at + 0.05 + i * step
    const x = from + ((to - from) * (i + 1)) / n
    moves.push({ at: t, actor: 'bf', do: 'moveTo', to: { x, y: G }, dur: step * 0.85, ease: 'inOut' })
    moves.push({ at: t, actor: 'bf', do: 'hop', amount: 2.5, dur: step * 0.85 })
    fx.push({ at: t + step * 0.85, kind: 'puff', x, y: 76, n: 3, dur: 0.35 })
    camera.push({ at: t + step * 0.85, dur: 0.12, do: 'shake', amount: 0.35 })
    cues.push({ at: t + step * 0.85, sfx: 'bonk' })
  }
  return { moves, fx, camera, cues, end: at + 0.05 + n * step }
}

/** 鑽進去躲好：上半身不見，只剩一雙大腳；cover 是躲的東西（抖一下、噴葉子），沒有就是蹲在空地 */
function dive(at: number, cover?: string) {
  const moves: Move[] = [
    { at, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/idle', half: 'bottom', cut: FEET_CUT },
  ]
  const fx: Fx[] = []
  const cues: Cue[] = [{ at, sfx: 'whoosh' }]
  if (cover) {
    moves.push({ at, actor: cover, do: 'shake', amount: 1, dur: 0.3 })
    fx.push({ at: at + 0.02, kind: 'burst', actor: cover, emoji: '🍃', n: 5, dy: 4, dur: 0.6, scale: 0.9 })
  }
  return { moves, fx, cues }
}

/** 被找到：整隻蹦出來、嚇一大跳（x 是他躲的地方） */
function popOut(at: number, k: number, x: number) {
  const moves: Move[] = [
    { at, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/surprised', half: 'whole' },
    { at, actor: 'bf', do: 'hop', amount: 6 + 2 * k, dur: 0.35 },
  ]
  const fx: Fx[] = [{ at: at + 0.35, kind: 'puff', actor: 'bf', n: 5, dur: 0.45 }]
  const camera: Camera[] = [{ at, dur: 0.3, do: 'punch', amount: 0.05 + 0.02 * k, to: { x, y: G } }]
  const cues: Cue[] = [{ at, sfx: 'boing' }, { at: at + 0.35, sfx: 'plop' }]
  return { moves, fx, camera, cues }
}

/** 楊捷睿蹲下摀著眼睛數到三（每數一下點一下頭） */
function count(at: number, n: number, gap: number): { moves: Move[]; cues: Cue[] } {
  const moves: Move[] = [{ at, actor: 'y', do: 'swap', emoji: 'hero:yang/peek' }]
  const cues: Cue[] = []
  for (let i = 0; i < n; i++) {
    moves.push({ at: at + 0.1 + i * gap, actor: 'y', do: 'hop', amount: 1.5, dur: 0.18 })
    cues.push({ at: at + 0.1 + i * gap, sfx: 'tap' })
  }
  return { moves, cues }
}

const YX0 = 74 // 楊捷睿一開始數數的地方
const YX1 = 102 // 第一次找到後站的地方（第二次在這裡數）
const YX2 = 58 // 第二次找到後站的地方（第三次在這裡數）
const WIDE_Z = 1.4
const WIDE: Vec = { x: 103, y: 56 } // 定點（鏡頭會把定點夾在能推的範圍裡）：看得到 x 29～144，楊捷睿和大樹都在

// 第一次：大樹，找好久
const c1 = count(0.05, 4, 0.3)
const s1 = sneak(0.1, 172, TREE_X, 4, 0.28)
const DIVE1 = s1.end + 0.05
const d1 = dive(DIVE1, 'tree')
const SEE1 = 2.15 // 終於看到樹下的大腳
const POKE1 = 2.85
const FOUND1 = 2.97
const f1 = popOut(FOUND1, 0, TREE_X)
// 第二次：草叢，一回頭就找到
const R2 = 3.85
const c2 = count(R2, 3, 0.22)
const s2 = sneak(R2 + 0.05, TREE_X, BUSH_X, 5, 0.19)
const DIVE2 = s2.end + 0.03
const d2 = dive(DIVE2, 'bush')
const SEE2 = DIVE2 + 0.15
const POKE2 = SEE2 + 0.55
const FOUND2 = POKE2 + 0.1
const f2 = popOut(FOUND2, 1, BUSH_X)
const STOMP = FOUND2 + 0.4
const SOLE = STOMP + 0.35
// 第三次：蹲在空地正中間「你看不到我」
const R3 = SOLE + 0.45
const c3 = count(R3, 2, 0.2)
const s3 = sneak(R3 + 0.05, BUSH_X, OPEN_X, 3, 0.2)
const HIDE = s3.end + 0.05
const SEE3 = HIDE + 0.2 // 一回頭就看到——愣住
const PRETEND = SEE3 + 0.4 // 假裝找不到
const CREEP = PRETEND + 0.45 // 拿羽毛踮腳過去
const TICKLE = CREEP + 0.5
const LAUGH = TICKLE + 0.35 // 笑翻
const SHOW = LAUGH + 0.95 // 得意亮相
const TOES: Vec = { x: OPEN_X - 15, y: 71 } // 蹲著時左腳的腳趾
const HAND = (x: number): Vec => ({ x: x + 0.42 * Y, y: YG - 0.05 * Y }) // 楊捷睿翻面（面向右）伸手時手的位置

export default scene({
  duration: SHOW + 1.4,
  bg: { top: '#BFE4F2', bottom: '#FFF4DA', floor: '#B5D36E', scenery: 'forest' },
  actors: [
    { id: 'tree', emoji: 'prop:tree', x: TREE_X, y: 77 - 0.42 * 46, size: 46 },
    { id: 'bush', emoji: 'prop:bush', x: BUSH_X, y: 77 - 0.42 * 24, size: 24 },
    { id: 'mush', emoji: '🍄', x: 150, y: 77 - 0.42 * 8, size: 8 },
    { id: 'flower', emoji: '🌼', x: 12, y: 77 - 0.42 * 7, size: 7 },
    { id: 'bf', emoji: 'hero:bigfoot/tiptoe', x: 172, y: G, size: S },
    { id: 'y', emoji: 'hero:yang/peek', x: YX0, y: YG, size: Y },
    { id: 'fe', emoji: 'prop:feather', x: HAND(YX2).x, y: HAND(YX2).y, size: 9, hidden: true, float: true, pivot: 'center' },
  ],
  moves: [
    // ① 楊捷睿背對著數到三；大腳怪踮著大腳溜去樹後面——每一步都咚咚響
    ...c1.moves,
    ...s1.moves,
    ...d1.moves,
    // 樹下只剩一雙大腳，抖啊抖
    { at: DIVE1 + 0.2, actor: 'bf', do: 'shake', amount: 0.35, dur: FOUND1 - DIVE1 - 0.3 },
    // 數完了：先往左邊找（找錯邊），再轉過來……看到了！
    { at: 1.45, actor: 'y', do: 'swap', emoji: 'hero:yang/ponder' },
    { at: 1.5, actor: 'y', do: 'tilt', amount: -8, dur: 0.5 },
    { at: 1.85, actor: 'y', do: 'flip' },
    { at: 1.9, actor: 'y', do: 'tilt', amount: 8, dur: 0.25 },
    { at: SEE1, actor: 'y', do: 'swap', emoji: 'hero:yang/point' },
    { at: SEE1, actor: 'y', do: 'hop', amount: 3, dur: 0.22 },
    { at: SEE1 + 0.25, actor: 'y', do: 'swap', emoji: 'hero:yang/walk' },
    { at: SEE1 + 0.25, actor: 'y', do: 'moveTo', to: { x: YX1, y: YG }, dur: 0.45 },
    // 戳一下腳趾
    { at: POKE1 - 0.05, actor: 'y', do: 'swap', emoji: 'hero:yang/reach' },
    { at: POKE1, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.12 },
    ...f1.moves,
    { at: FOUND1 + 0.1, actor: 'y', do: 'swap', emoji: 'hero:yang/laugh' },
    // 被找到：害羞地拿圍巾遮臉
    { at: FOUND1 + 0.45, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/blush' },
    { at: FOUND1 + 0.5, actor: 'bf', do: 'tilt', amount: -5, dur: 0.4 },

    // ② 再一次：數得比較快，大腳怪咚咚咚溜到草叢（從楊捷睿背後過去）
    ...c2.moves,
    ...s2.moves,
    ...d2.moves,
    { at: DIVE2 + 0.15, actor: 'bf', do: 'shake', amount: 0.45, dur: FOUND2 - DIVE2 - 0.2 },
    // 一回頭就指到
    { at: SEE2, actor: 'y', do: 'flip' },
    { at: SEE2, actor: 'y', do: 'swap', emoji: 'hero:yang/point' },
    { at: SEE2, actor: 'y', do: 'hop', amount: 3, dur: 0.2 },
    { at: SEE2 + 0.2, actor: 'y', do: 'swap', emoji: 'hero:yang/walk' },
    { at: SEE2 + 0.2, actor: 'y', do: 'moveTo', to: { x: YX2, y: YG }, dur: 0.3 },
    { at: POKE2 - 0.05, actor: 'y', do: 'swap', emoji: 'hero:yang/reach' },
    { at: POKE2, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.12 },
    ...f2.moves,
    { at: FOUND2 + 0.1, actor: 'y', do: 'swap', emoji: 'hero:yang/giggle' },
    // 氣得一跺，再抬起腳看自己的腳底：怎麼又被找到？
    { at: STOMP, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/stomp' },
    { at: STOMP, actor: 'bf', do: 'hop', amount: 3, dur: 0.15 },
    { at: SOLE, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/sole' },
    { at: SOLE + 0.1, actor: 'bf', do: 'tilt', amount: 8, dur: 0.45 },

    // ③ 第三次：只數兩下；他乾脆蹲在空地正中間雙手遮眼「你看不到我」
    ...c3.moves,
    ...s3.moves,
    { at: HIDE, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/hide' },
    { at: HIDE, actor: 'bf', do: 'squash', amount: 0.15, dur: 0.2 },
    // 楊捷睿一回頭……就在眼前，愣住
    { at: SEE3, actor: 'y', do: 'flip' },
    { at: SEE3, actor: 'y', do: 'swap', emoji: 'hero:yang/surprised' },
    { at: SEE3, actor: 'y', do: 'hop', amount: 2, dur: 0.2 },
    // 大腳怪以為自己藏得很好：得意地晃兩下
    { at: SEE3 + 0.2, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: SEE3 + 0.5, actor: 'bf', do: 'hop', amount: 1.5, dur: 0.18 },
    // ④ 反轉：楊捷睿偷笑，假裝找不到（往另一邊看）
    { at: PRETEND, actor: 'y', do: 'swap', emoji: 'hero:yang/giggle' },
    { at: PRETEND + 0.15, actor: 'y', do: 'flip' },
    { at: PRETEND + 0.15, actor: 'y', do: 'swap', emoji: 'hero:yang/ponder' },
    { at: PRETEND + 0.2, actor: 'y', do: 'tilt', amount: -8, dur: 0.25 },
    // 拿出羽毛，踮腳過去
    { at: CREEP, actor: 'y', do: 'flip' },
    { at: CREEP, actor: 'y', do: 'swap', emoji: 'hero:yang/sneak' },
    { at: CREEP + 0.05, actor: 'y', do: 'moveTo', to: { x: YX2 + 4, y: YG }, dur: 0.4 },
    { at: CREEP + 0.05, actor: 'y', do: 'hop', amount: 1.5, dur: 0.2 },
    { at: CREEP + 0.25, actor: 'y', do: 'hop', amount: 1.5, dur: 0.2 },
    { at: CREEP + 0.1, actor: 'fe', do: 'pop', dur: 0.15 },
    { at: CREEP + 0.1, actor: 'fe', do: 'moveTo', to: HAND(YX2 + 4), dur: 0.35 },
    // 搔腳底：羽毛在大腳趾上刷刷刷，他憋笑發抖
    { at: TICKLE - 0.05, actor: 'y', do: 'swap', emoji: 'hero:yang/reach' },
    { at: TICKLE, actor: 'fe', do: 'moveTo', to: TOES, dur: 0.1 },
    ...[0, 1, 2].flatMap((i): Move[] => [
      { at: TICKLE + 0.1 + i * 0.08, actor: 'fe', do: 'tilt', amount: i % 2 ? -25 : 25, dur: 0.08 },
    ]),
    { at: TICKLE + 0.05, actor: 'bf', do: 'shake', amount: 0.8, dur: LAUGH - TICKLE - 0.05 },
    // 笑翻：仰躺、大腳朝天亂踢
    { at: LAUGH, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/tickle' },
    { at: LAUGH, actor: 'bf', do: 'hop', amount: 4, dur: 0.25 },
    { at: LAUGH + 0.25, actor: 'bf', do: 'shake', amount: 0.8, dur: 0.6 },
    // 笑到在地上前後打滾
    { at: LAUGH + 0.2, actor: 'bf', do: 'tilt', amount: -12, dur: 0.3 },
    { at: LAUGH + 0.5, actor: 'bf', do: 'tilt', amount: 10, dur: 0.3 },
    { at: LAUGH, actor: 'fe', do: 'moveTo', to: { x: TOES.x - 10, y: 40 }, dur: 0.5, ease: 'out' },
    { at: LAUGH, actor: 'fe', do: 'spin', times: 1, dur: 0.5 },
    { at: LAUGH + 0.45, actor: 'fe', do: 'vanish', dur: 0.15 },
    { at: LAUGH + 0.1, actor: 'y', do: 'swap', emoji: 'hero:yang/laugh' },
    { at: LAUGH + 0.1, actor: 'y', do: 'moveTo', to: { x: YX2 - 6, y: YG }, dur: 0.3 },
    // ⑤ 跳起來，秀出一隻大腳亮相
    { at: SHOW, actor: 'bf', do: 'swap', emoji: 'hero:bigfoot/show' },
    { at: SHOW, actor: 'bf', do: 'scaleTo', amount: 1.12, dur: 0.3, ease: 'back' },
    { at: SHOW, actor: 'y', do: 'swap', emoji: 'hero:yang/happy' },
    { at: SHOW + 0.55, actor: 'y', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 0.9, actor: 'bf', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 1.15, actor: 'y', do: 'hop', amount: 3, dur: 0.25 },
  ],
  fx: [
    ...s1.fx,
    ...d1.fx,
    { at: SEE1, kind: 'pop', actor: 'y', emoji: '❗', dur: 0.5 },
    ...f1.fx,
    { at: FOUND1 + 0.5, kind: 'sweat', actor: 'bf', dur: 0.5 },
    ...s2.fx,
    ...d2.fx,
    { at: SEE2, kind: 'pop', actor: 'y', emoji: '❗', dur: 0.4 },
    ...f2.fx,
    { at: STOMP + 0.15, kind: 'puff', actor: 'bf', n: 6, dur: 0.45 },
    { at: SOLE + 0.1, kind: 'pop', actor: 'bf', emoji: '❓', dur: 0.5 },
    ...s3.fx,
    { at: HIDE, kind: 'puff', actor: 'bf', n: 5, dur: 0.4 },
    { at: SEE3 + 0.05, kind: 'sweat', actor: 'y', dur: 0.4 },
    { at: TICKLE + 0.1, kind: 'burst', x: TOES.x, y: TOES.y - 3, emoji: '✨', n: 4, dur: 0.3, scale: 0.6 },
    { at: LAUGH + 0.05, kind: 'burst', actor: 'bf', emoji: '💦', n: 5, dy: -6, dur: 0.6, scale: 0.9 },
    { at: LAUGH + 0.1, kind: 'burst', actor: 'bf', emoji: '🎵', n: 4, dy: -10, dur: 0.7, scale: 1.0 },
    // 亮相：星星彩帶往上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'bf', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.4 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'bf', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.3 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: WIDE_Z, to: WIDE },
    ...s1.camera,
    // 樹下只剩一雙大腳：推近，楊捷睿和那雙腳都在畫面裡
    { at: DIVE1 + 0.1, dur: 0.5, do: 'zoom', amount: 1.55, to: aim({ x: 106, y: 54 }, 1.55) },
    ...f1.camera,
    // 第二次：鏡頭跟著往左移到草叢
    { at: R2 + 0.3, dur: 0.7, do: 'zoom', amount: 1.38, to: aim({ x: 68, y: 52 }, 1.38) },
    ...s2.camera,
    ...f2.camera,
    { at: STOMP, dur: 0.3, do: 'shake', amount: 1.2 },
    // 第三次：推近空地正中間
    { at: R3 + 0.2, dur: 0.6, do: 'zoom', amount: 1.4, to: aim({ x: 76, y: 52 }, 1.4) },
    ...s3.camera,
    { at: LAUGH, dur: 0.3, do: 'punch', amount: 0.08, to: { x: OPEN_X, y: G } },
    { at: LAUGH, dur: 0.4, do: 'shake', amount: 1.0 },
    // 亮相
    { at: SHOW, dur: 0.4, do: 'zoom', amount: 1.5, to: aim({ x: 80, y: 50 }, 1.5) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.8 },
  ],
  lights: [
    { at: SHOW, dur: 0.05, level: -0.3 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    ...c1.cues,
    ...s1.cues,
    ...d1.cues,
    { at: SEE1, sfx: 'blip' },
    { at: POKE1, sfx: 'tap' },
    ...f1.cues,
    ...c2.cues,
    ...s2.cues,
    ...d2.cues,
    { at: SEE2, sfx: 'blip' },
    { at: POKE2, sfx: 'tap' },
    ...f2.cues,
    { at: STOMP + 0.15, sfx: 'bonk' },
    { at: SOLE, sfx: 'slide' },
    ...c3.cues,
    ...s3.cues,
    { at: HIDE, sfx: 'plop' },
    { at: SEE3, sfx: 'boing' },
    { at: PRETEND + 0.15, sfx: 'whoosh' },
    { at: CREEP + 0.1, sfx: 'poof' },
    { at: TICKLE + 0.1, sfx: 'bubble' },
    { at: LAUGH, sfx: 'hic' },
    { at: LAUGH + 0.3, sfx: 'boing' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '大腳怪' },
  ],
})
