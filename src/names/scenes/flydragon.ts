// 演的是字面意思：飛＋龍——會飛的龍。小飛龍飛得超快、超愛飛，可是不會煞車：每次想停在大樹上，都「啪」地撞扁在樹上（hero:flydragon，自家畫的原創造型，不是任何作品的角色）。
import { castScale, type Camera, type Cue, type Fx, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：小飛龍飛得超快，想停在大樹上，可是煞不住車，每次都「啪」一聲撞扁在樹上——樹上睡覺的貓頭鷹怎麼震都不醒。
// 同一個「咻地衝過來 → 翅膀往前撐開拚命煞車 → 煞不住，啪！整隻貼平在樹上」做三次，只有衝得越來越快、撞得越來越慘：
// 第一次：撞扁、滑下來倒栽蔥、坐在地上頭昏；貓頭鷹晃一晃，繼續睡。
// 第二次：衝更快、更早就煞車——一樣撞扁，整棵樹搖、葉子噴出來，貓頭鷹被震得跳起來又落回樹枝上，還在睡；他被彈開滾成一顆球。
// 第三次前停一拍：他坐著托下巴想，決定這次飛得更高、衝得更快——咻地飛出畫面；樹下安安靜靜，貓頭鷹打呼……
// 他從天上俯衝下來，最快的一次，撞得最大聲：樹枝斷了，睡著的貓頭鷹整隻掉下來！
// 反轉：一直停不下來的他，這次第一個衝過去——趴低在地上滑過去，貓頭鷹剛好落在他平平的背上；這次他終於自己停住了。
// 貓頭鷹醒來嚇一跳，跳到他頭上又睡著了——想停在樹上的飛龍，自己變成貓頭鷹的樹。他張開翅膀比讚亮相：「飛龍」。
const S = 38 // 飛龍的 size（refFill 0.93：站姿高約 0.85 × size ≈ 32）
const G = 77 - 0.42 * S // 站在地上的 y
const FLY_Y = 39 // 平飛的高度（fly 圖的身體在圖的下半：身體中心約 y + 8）
const T = 74 // 大樹
const TREE_X = 50
const TREE_Y = 77 - 0.42 * T
const OW = 26 // 貓頭鷹（道具圖，引擎會放大一點）
const OWe = OW * castScale(OW)
const OWL: Vec = { x: 76, y: 25 } // 停在樹冠右邊伸出來的樹枝上
const SPLAT: Vec = { x: 63, y: 49 } // 撞扁貼在樹冠上（正面）
const BRAKE_X = 96 // 煞車煞到這裡就碰到樹冠（樹冠右緣約 x 80）
const SLIDE_X = 86 // 第三次趴著滑到這裡停住
const SHOW_K = 1.1
/** 趴著時背上（貓頭鷹落下的地方）：ride 圖翻面，背在 x − 0.12 × S、y + 0.08 × S；貓頭鷹的樹枝在牠的圖 v 0.9 */
const ON_BACK: Vec = { x: SLIDE_X - 0.12 * S, y: G + 0.08 * S - 0.4 * OWe }
/** 亮相時頭頂（show 圖翻面、放大 SHOW_K：帽頂約在圖的 u 0.45、v 0.21） */
const ON_HEAD: Vec = { x: SLIDE_X + 0.05 * S * SHOW_K, y: G + 0.46 * S - (0.96 - 0.21) * S * SHOW_K - 0.4 * OWe + 1 }
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸：咻地衝過來 → 翅膀往前撐開拚命煞車 → 煞不住，啪！撞扁在樹上。
 * at 是開始衝（從現在的位置衝到開始煞車的地方 brakeAt），k 是第幾次（0、1、2）：越後面衝越快、煞車越短、撞越大力。
 * 回傳撞上的那一刻 hit。
 */
function crash(at: number, k: number, brakeAt: number) {
  const run = [0.45, 0.32, 0.28][k]
  const brake = at + run
  const slide = [0.3, 0.25, 0.1][k]
  const hit = brake + slide
  const moves: Move[] = [
    { at, actor: 'fd', do: 'moveTo', to: { x: brakeAt, y: FLY_Y }, dur: run, ease: 'linear' },
    { at: brake, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/brake' },
    { at: brake, actor: 'fd', do: 'moveTo', to: { x: BRAKE_X, y: FLY_Y }, dur: slide, ease: k === 2 ? 'linear' : 'out' },
    { at: brake, actor: 'fd', do: 'shake', amount: 0.5 + 0.2 * k, dur: slide },
    // 啪！整隻貼平在樹上
    { at: hit, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/splat' },
    { at: hit, actor: 'fd', do: 'moveTo', to: SPLAT, dur: 0.05 },
    { at: hit, actor: 'tree', do: 'shake', amount: 0.6 + 0.6 * k, dur: 0.3 + 0.1 * k },
    { at: hit, actor: 'tree', do: 'tilt', amount: -(3 + 3 * k), dur: 0.35 + 0.1 * k },
    // 貓頭鷹被震一下：還在睡
    { at: hit + 0.02, actor: 'owl', do: 'shake', amount: 0.6 + 0.4 * k, dur: 0.3 },
  ]
  const fx: Fx[] = [
    { at: brake, kind: 'sweat', actor: 'fd', dur: 0.35 },
    { at: hit, kind: 'burst', x: SPLAT.x - 4, y: SPLAT.y - 6, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 + 0.3 * k },
    { at: hit + 0.02, kind: 'burst', x: SPLAT.x - 8, y: SPLAT.y - 8, emoji: '🍃', n: 4 + 4 * k, dur: 0.7 + 0.15 * k, scale: 1 + 0.15 * k },
  ]
  const camera: Camera[] = [
    { at: hit, dur: 0.3, do: 'punch', amount: 0.05 + 0.03 * k, to: SPLAT },
    { at: hit, dur: 0.3 + 0.05 * k, do: 'shake', amount: 0.7 + 0.45 * k },
  ]
  const cues: Cue[] = [
    { at, sfx: 'whoosh' },
    { at: brake, sfx: 'slide' },
    { at: hit, sfx: 'bonk' },
  ]
  return { moves, fx, camera, cues, hit }
}

// ① 第一次：從右邊咻地飛進來，煞不住，啪！
const c1 = crash(0.05, 0, 125)
const PEEL1 = c1.hit + 0.5 // 貼著慢慢滑下來，掉下去
const SIT1 = PEEL1 + 0.28
// ② 第二次：爬起來飛出去、繞回來，衝更快、更早煞車
const UP2 = SIT1 + 0.5
const c2 = crash(UP2 + 0.5, 1, 130)
const BOUNCE2 = c2.hit + 0.45 // 被彈開，滾成一顆球
const SIT2 = BOUNCE2 + 0.55
// ③ 停一拍：托著下巴想 → 下定決心，飛得更高
const PONDER = SIT2 + 0.45
const DECIDE = PONDER + 0.55
const UP3 = DECIDE + 0.25
const QUIET = UP3 + 0.4 // 樹下安安靜靜，貓頭鷹打呼
const DIVE = QUIET + 0.5
const FAR: Vec = { x: 124, y: 16 } // 遠遠的天上
const FAR_K = 0.25
const c3 = crash(DIVE, 2, 104)
// 反轉：樹枝斷了，貓頭鷹掉下來；他第一次衝過去接
const SNAP = c3.hit + 0.3
const OWL_FALL = 0.85
const OWL_LAND = SNAP + OWL_FALL
const SEE = SNAP + 0.12 // 看到貓頭鷹在掉
const DROP = SEE + 0.15 // 從樹上掉下來
const SLIDE = DROP + 0.18 // 趴低滑過去
const STOP = OWL_LAND - 0.02
const WAKE = OWL_LAND + 0.55
const SHOW = WAKE + 0.45

export default scene({
  duration: Math.round((SHOW + 1.5) * 100) / 100,
  bg: { top: '#3D8FE0', bottom: '#BFE6FF', floor: '#7DBE5A', scenery: 'hills' },
  actors: [
    { id: 'tree', emoji: 'prop:tree', x: TREE_X, y: TREE_Y, size: T },
    { id: 'flower', emoji: '🌼', x: 108, y: 77 - 0.42 * 7, size: 7 },
    { id: 'flower2', emoji: '🌷', x: 22, y: 77 - 0.42 * 6, size: 6 },
    { id: 'owl', emoji: 'prop:owl', x: OWL.x, y: OWL.y, size: OW, float: true },
    { id: 'fd', emoji: 'hero:flydragon/fly', x: 185, y: FLY_Y, size: S, float: true },
  ],
  moves: [
    // ① 第一次
    ...c1.moves,
    { at: c1.hit + 0.08, actor: 'fd', do: 'moveTo', to: { x: SPLAT.x, y: SPLAT.y + 3 }, dur: PEEL1 - c1.hit - 0.1 },
    { at: c1.hit + 0.35, actor: 'owl', do: 'tilt', amount: 6, dur: 0.4 },
    // 慢慢剝下來，倒栽蔥掉到地上
    { at: PEEL1, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/plunge' },
    { at: PEEL1, actor: 'fd', do: 'moveTo', to: { x: 72, y: G }, dur: SIT1 - PEEL1, ease: 'in' },
    { at: SIT1, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/dizzy' },
    { at: SIT1 + 0.25, actor: 'fd', do: 'tilt', amount: -6, dur: 0.3 },

    // ② 甩甩頭，拍翅膀往右上飛出去、繞回來
    { at: UP2, actor: 'fd', do: 'flip' },
    { at: UP2, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/climb' },
    { at: UP2, actor: 'fd', do: 'moveTo', to: { x: 160, y: 8 }, dur: 0.45, ease: 'in', anticipate: 3 },
    { at: UP2 + 0.46, actor: 'fd', do: 'flip' },
    { at: UP2 + 0.46, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/fly' },
    { at: UP2 + 0.46, actor: 'fd', do: 'moveTo', to: { x: 175, y: FLY_Y }, dur: 0.01 },
    ...c2.moves,
    // 貓頭鷹被震得跳起來、又落回樹枝上——還在睡
    { at: c2.hit + 0.05, actor: 'owl', do: 'hop', amount: 4, dur: 0.35 },
    { at: c2.hit + 0.08, actor: 'fd', do: 'moveTo', to: { x: SPLAT.x, y: SPLAT.y + 2 }, dur: BOUNCE2 - c2.hit - 0.1 },
    // 被彈開，滾成一顆球
    { at: BOUNCE2, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/roll' },
    { at: BOUNCE2, actor: 'fd', do: 'moveTo', to: { x: 104, y: G }, dur: SIT2 - BOUNCE2, arc: 9, ease: 'out' },
    { at: BOUNCE2, actor: 'fd', do: 'rotateTo', amount: 360, dur: SIT2 - BOUNCE2, ease: 'out', pivot: 'center' },
    { at: SIT2, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/dizzy' },

    // ③ 停一拍：托著下巴想
    { at: PONDER, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/ponder' },
    { at: PONDER + 0.1, actor: 'fd', do: 'tilt', amount: 7, dur: 0.4 },
    // 下定決心：這次飛更高、衝更快
    { at: DECIDE, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/smug' },
    { at: DECIDE, actor: 'fd', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: UP3, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/climb' },
    { at: UP3, actor: 'fd', do: 'moveTo', to: { x: 128, y: -40 }, dur: 0.4, ease: 'in', anticipate: 4 },
    // 安安靜靜……貓頭鷹打呼、晃一下
    { at: QUIET + 0.1, actor: 'owl', do: 'tilt', amount: -5, dur: 0.4 },
    // 遠遠的天上冒出一個小黃點：是他！頭朝左下準備俯衝
    { at: QUIET, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/fly' },
    { at: QUIET, actor: 'fd', do: 'moveTo', to: FAR, dur: 0.01 },
    { at: QUIET, actor: 'fd', do: 'scaleTo', amount: FAR_K, dur: 0.01 },
    { at: QUIET, actor: 'fd', do: 'rotateTo', amount: -28, dur: 0.01, pivot: 'center' },
    { at: QUIET + 0.05, actor: 'fd', do: 'shake', amount: 0.4, dur: DIVE - QUIET - 0.1 },
    // 從天上俯衝下來，越來越近
    { at: DIVE, actor: 'fd', do: 'scaleTo', amount: 1 / FAR_K, dur: 0.28, ease: 'in' },
    ...c3.moves,
    { at: DIVE + 0.24, actor: 'fd', do: 'rotateTo', amount: 28, dur: 0.06, pivot: 'center' },
    // 貓頭鷹被震得跳起來……樹枝斷了，整隻掉下來（還在睡）
    { at: c3.hit + 0.05, actor: 'owl', do: 'hop', amount: 5, dur: 0.25 },
    { at: SNAP, actor: 'owl', do: 'moveTo', to: ON_BACK, dur: OWL_FALL, ease: 'in' },
    { at: SNAP, actor: 'owl', do: 'rotateTo', amount: 20, dur: OWL_FALL * 0.6, pivot: 'center' },
    { at: SNAP + OWL_FALL * 0.6, actor: 'owl', do: 'rotateTo', amount: -20, dur: OWL_FALL * 0.4, pivot: 'center' },
    // 他看到了！
    { at: SEE, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/surprised' },
    { at: SEE, actor: 'fd', do: 'hop', amount: 2, dur: 0.12 },
    // 從樹上掉下來，趴低在地上滑過去（翻面朝右）
    { at: DROP, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/fly' },
    { at: DROP, actor: 'fd', do: 'moveTo', to: { x: 64, y: G }, dur: SLIDE - DROP, ease: 'in' },
    { at: SLIDE, actor: 'fd', do: 'flip' },
    { at: SLIDE, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/ride' },
    { at: SLIDE, actor: 'fd', do: 'moveTo', to: { x: SLIDE_X, y: G }, dur: STOP - SLIDE, ease: 'out' },
    // 落在背上：咚——還在睡
    { at: OWL_LAND, actor: 'owl', do: 'squash', amount: 0.2, dur: 0.25 },
    { at: OWL_LAND, actor: 'fd', do: 'squash', amount: 0.12, dur: 0.25 },
    { at: OWL_LAND + 0.3, actor: 'fd', do: 'tilt', amount: 3, dur: 0.3 },
    // 貓頭鷹醒來嚇一跳
    { at: WAKE, actor: 'owl', do: 'swap', emoji: 'prop:owl-shock' },
    { at: WAKE, actor: 'owl', do: 'hop', amount: 3, dur: 0.2 },
    // ⑤ 他站起來亮相，貓頭鷹跳到他頭上又睡著
    { at: SHOW, actor: 'fd', do: 'swap', emoji: 'hero:flydragon/show' },
    { at: SHOW, actor: 'fd', do: 'scaleTo', amount: SHOW_K, dur: 0.3, ease: 'back' },
    { at: SHOW, actor: 'owl', do: 'moveTo', to: ON_HEAD, dur: 0.3, arc: 6 },
    { at: SHOW + 0.45, actor: 'owl', do: 'swap', emoji: 'prop:owl' },
    { at: SHOW + 0.45, actor: 'owl', do: 'squash', amount: 0.15, dur: 0.2 },
    { at: SHOW + 0.9, actor: 'fd', do: 'hop', amount: 1.5, dur: 0.25 },
    { at: SHOW + 0.9, actor: 'owl', do: 'hop', amount: 1.5, dur: 0.25 },
  ],
  fx: [
    { at: 0.1, kind: 'zzz', actor: 'owl', dur: 1.4 },
    ...c1.fx,
    { at: SIT1, kind: 'dizzy', actor: 'fd', dur: 0.6 },
    { at: UP2 + 0.05, kind: 'puff', x: 72, y: 76, n: 4, dur: 0.4 },
    { at: UP2 + 0.2, kind: 'zzz', actor: 'owl', dur: 1.0 },
    ...c2.fx,
    { at: SIT2, kind: 'dizzy', actor: 'fd', dur: 0.5 },
    { at: PONDER + 0.1, kind: 'zzz', actor: 'owl', dur: 1.6 },
    { at: UP3 + 0.05, kind: 'puff', x: 104, y: 76, n: 6, dur: 0.45 },
    { at: QUIET + 0.05, kind: 'burst', x: FAR.x + 3, y: FAR.y + 2, emoji: '✨', n: 4, dur: 0.4, scale: 0.7 },
    ...c3.fx,
    { at: SNAP, kind: 'burst', x: OWL.x - 6, y: OWL.y + 8, emoji: '💥', n: 1, dur: 0.25, scale: 0.7 },
    { at: SNAP + 0.1, kind: 'zzz', actor: 'owl', dur: 1.0 },
    { at: SEE, kind: 'sweat', actor: 'fd', dur: 0.3 },
    { at: SLIDE + 0.03, kind: 'puff', x: 66, y: 76, n: 5, dur: 0.4 },
    { at: SLIDE + 0.15, kind: 'puff', x: 76, y: 76, n: 4, dur: 0.35 },
    { at: OWL_LAND + 0.1, kind: 'zzz', actor: 'owl', dur: 0.5 },
    { at: WAKE, kind: 'pop', actor: 'owl', emoji: '❗', dur: 0.4 },
    // 亮相：星星彩帶往上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'fd', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'fd', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.2 },
    { at: SHOW + 0.6, kind: 'zzz', actor: 'owl', dur: 0.8 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.25, to: aim({ x: 84, y: 45 }, 1.25) },
    ...c1.camera,
    ...c2.camera,
    { at: SIT2 - 0.2, dur: 0.5, do: 'zoom', amount: 1.4, to: aim({ x: 92, y: 50 }, 1.4) },
    // 安靜的那一拍：推近樹上睡覺的貓頭鷹
    { at: UP3 + 0.1, dur: 0.7, do: 'zoom', amount: 1.38, to: aim({ x: 84, y: 42 }, 1.38) },
    ...c3.camera,
    // 樹枝斷了：鏡頭跟著貓頭鷹往下
    { at: SNAP - 0.05, dur: 0.6, do: 'zoom', amount: 1.4, to: aim({ x: 80, y: 48 }, 1.4) },
    { at: OWL_LAND, dur: 0.25, do: 'shake', amount: 0.5 },
    // 亮相
    { at: SHOW - 0.1, dur: 0.45, do: 'zoom', amount: 1.5, to: aim({ x: 86, y: 52 }, 1.5) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.6 },
  ],
  lights: [
    // 最大的那一撞閃一下
    { at: c3.hit, dur: 0.05, level: -0.12 },
    { at: c3.hit + 0.05, dur: 0.3, level: 0 },
  ],
  cues: [
    ...c1.cues,
    { at: PEEL1, sfx: 'slide' },
    { at: SIT1, sfx: 'plop' },
    { at: UP2, sfx: 'whoosh' },
    ...c2.cues,
    { at: c2.hit + 0.02, sfx: 'crack' },
    { at: BOUNCE2, sfx: 'boing' },
    { at: PONDER, sfx: 'tap' },
    { at: DECIDE, sfx: 'blip' },
    { at: UP3, sfx: 'whoosh' },
    { at: QUIET + 0.05, sfx: 'clink' },
    ...c3.cues,
    { at: c3.hit + 0.02, sfx: 'rumble' },
    { at: SNAP, sfx: 'crack' },
    { at: SEE, sfx: 'hic' },
    { at: SLIDE, sfx: 'slide' },
    { at: OWL_LAND, sfx: 'boing' },
    { at: WAKE, sfx: 'blip' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '飛龍' },
  ],
})
