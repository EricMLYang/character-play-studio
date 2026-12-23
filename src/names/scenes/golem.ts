// 演的是字面意思：石頭＋人——一顆一顆圓石疊成的人，一打噴嚏就散成一堆石頭，再自己組回來（hero:golem，自家畫的原創造型，不是任何作品的角色）。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：小鳥來啄石頭人的鼻子，他「哈啾」一聲整個散成一堆石頭，再組回來卻組錯了。
// 同一隻小鳥、同一個鼻子癢、同一聲「哈啾」、同一堆石頭做三次，只有噴嚏越打越大、組錯得越來越離譜：
// 第一次組回來頭在最下面、腳朝天；第二次手長在頭頂像兔子耳朵（小鳥還停上去）；他用力一抖組好了，得意一下——
// 第三次前停一拍：小鳥又飛到鼻子前面，他拚命憋住、全身發抖……小鳥改停在他頭上，他鬆一口氣——
// 結果小鳥掉下一根羽毛，飄啊飄搔到他鼻子：最大的一個噴嚏，散得最開。
// 反轉：小鳥落在石頭堆最上面那顆（他的頭）上不走了，他只好慢慢、小心地組——這次終於組對了，小鳥就站在他頭上，
// 他全身僵住不敢動（怕把小鳥摔下來），最後小心地得意亮相：「石頭人」。
const S = 38 // 石頭人的 size（他把格子站滿，身體約佔圖的九成高）
const X = 92 // 石頭人每次都站在這裡
const G = 77 - 0.42 * S // 站在地上的 y
const BS = 6.5 // 小鳥（比他的頭小，停在頭上才不會蓋住臉）
/** 石頭人圖上的一點（u、v 是 512 畫布上的比例）換成舞台座標；k 是他當下的放大倍率（以腳底為準） */
const on = (u: number, v: number, k = 1): Vec => ({ x: X + (u - 0.5) * S * k, y: 77 + (v - 0.92) * S * k })
/** 小鳥的腳踩在 p 上，小鳥的 y */
const perch = (p: Vec): Vec => ({ x: p.x, y: p.y - 0.42 * BS })
const NOSE: Vec = { x: X - 0.3 * S, y: 77 - 0.7 * S } // 鼻子癢時小鳥在臉前面拍翅膀
const LOW_NOSE: Vec = { x: X - 0.36 * S, y: 77 - 0.42 * BS } // 上下顛倒時臉在地上，小鳥站在地上啄
const EAR = perch(on(0.36, 0.05)) // 手長在頭頂：小鳥停在左邊那隻「耳朵」上
const HEAD_ITCH = perch(on(0.6, 0.125)) // 憋噴嚏時小鳥停在頭上
const HEAD_SMUG = perch(on(0.525, 0.128))
const PILE_TOP = perch(on(0.589, 0.36)) // 石頭堆最上面那顆（他的頭）
const HEAD_FREEZE = perch(on(0.541, 0.13))
const SHOW_K = 1.1
const HEAD_SHOW = perch(on(0.539, 0.14, SHOW_K))
const FACE: Vec = { x: X - 0.24 * S, y: 77 - 0.6 * S } // 羽毛飄到的鼻子（停在臉的左邊緣，不蓋住眼睛）
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
const WIDE = aim({ x: 84, y: 50 }, 1.3)

/**
 * 主軸：鼻子癢吸氣（預備）→「哈啾！」→ 整個散成一堆石頭，小鳥被噴飛。k 是第幾次（0、1、2），越後面吸氣越久、噴得越大、
 * 石頭飛得越多越高、鏡頭震得越兇。p 是噴出來那一刻；upright 是噴之前有沒有站對（上下顛倒那次沒有 itch／sneeze 的圖，只靠壓扁）。
 * flyTo 是小鳥被噴到哪裡。
 */
function achoo(p: number, k: number, upright: boolean, flyTo: Vec) {
  const inhale = [0.45, 0.5, 0.45][k]
  const moves: Move[] = [
    { at: p - inhale, actor: 'g', do: 'squash', amount: -(0.06 + 0.03 * k), dur: inhale },
    { at: p - inhale + 0.1, actor: 'g', do: 'shake', amount: 0.3 + 0.3 * k, dur: inhale - 0.1 },
    // 小鳥被噴飛：往後翻滾
    { at: p + 0.03, actor: 'bird', do: 'moveTo', to: flyTo, arc: 6 + 4 * k, dur: 0.5 + 0.1 * k, ease: 'out' },
    { at: p + 0.03, actor: 'bird', do: 'spin', times: -(1 + k), dur: 0.5 + 0.1 * k, pivot: 'center' },
    // 散掉：一堆石頭，彈一下
    { at: p + 0.15, actor: 'g', do: 'swap', emoji: 'hero:golem/pile' },
    { at: p + 0.15, actor: 'g', do: 'squash', amount: 0.15 + 0.05 * k, dur: 0.3 },
    // 眼睛眨一眨
    { at: p + 0.6, actor: 'g', do: 'squash', amount: 0.06, dur: 0.12 },
    { at: p + 0.8, actor: 'g', do: 'squash', amount: 0.06, dur: 0.12 },
  ]
  if (upright) {
    moves.push({ at: p - inhale, actor: 'g', do: 'swap', emoji: 'hero:golem/itch' })
    moves.push({ at: p, actor: 'g', do: 'swap', emoji: 'hero:golem/sneeze' })
  }
  const fx: Fx[] = [
    { at: p, kind: 'blow', actor: 'g', target: 'bird', dx: -0.2 * S, dy: upright ? -0.62 * S : 0.1 * S, dur: 0.5, scale: 1.6 + 0.5 * k },
    // 石頭蹦出去、揚起灰
    { at: p + 0.15, kind: 'burst', actor: 'g', emoji: '🪨', n: 3 + 2 * k, dy: 6, dur: 0.55 + 0.1 * k, scale: 0.8 + 0.2 * k },
    { at: p + 0.18, kind: 'puff', actor: 'g', n: 5 + 3 * k, dur: 0.6 },
  ]
  const camera: Camera[] = [
    { at: p, dur: 0.3, do: 'punch', amount: 0.05 + 0.03 * k, to: { x: X, y: G } },
    { at: p + 0.15, dur: 0.3 + 0.1 * k, do: 'shake', amount: 0.7 + 0.6 * k },
  ]
  const cues: Cue[] = [{ at: p - inhale, sfx: 'whoosh' }, { at: p, sfx: 'achoo' }, { at: p + 0.15, sfx: 'rumble' }, { at: p + 0.25, sfx: 'clink' }]
  return { moves, fx, camera, cues }
}

/** 石頭堆抖一抖、「蹦」一聲組回來，組成 pose。p 是組好那一刻 */
function rebuild(p: number, pose: string, slow = false) {
  const moves: Move[] = [
    { at: p - 0.3, actor: 'g', do: 'shake', amount: slow ? 0.25 : 0.7, dur: 0.3 },
    { at: p, actor: 'g', do: 'swap', emoji: `hero:golem/${pose}` },
    { at: p, actor: 'g', do: 'hop', amount: slow ? 2 : 5, dur: slow ? 0.4 : 0.3 },
  ]
  const fx: Fx[] = [{ at: p, kind: 'puff', actor: 'g', n: 6, dur: 0.5 }]
  const cues: Cue[] = [{ at: p - 0.3, sfx: 'slide' }, { at: p, sfx: slow ? 'plop' : 'boing' }]
  return { moves, fx, cues }
}

const STOP = 0.8 // 縮成大圓石滾進來，停住
const UNFOLD = 1.0 // 打開變成人
const BIRD_IN = 1.15
const P1 = 2.25 // 第一個噴嚏
const R1 = 3.1 // 組錯：上下顛倒
const BACK1 = 3.35 // 小鳥飛回來
const P2 = 4.55 // 第二個噴嚏（更大）
const R2 = 5.35 // 組錯：手長在頭頂
const FIX = 6.3 // 用力一抖，組對了
const ITCH = 6.8 // 第三次：小鳥又來，他拚命憋
const LAND = 7.4 // 小鳥改停在頭上
const RELIEF = 7.65 // 鬆一口氣
const FEATHER = 7.85 // 羽毛掉下來
const P3 = 8.75 // 最大的噴嚏
const SIT = 9.25 // 小鳥落在石頭堆最上面
const R3 = 9.7 // 慢慢組對
const SHOW = 10.3 // 得意亮相
const a1 = achoo(P1, 0, true, { x: 40, y: 30 })
const a2 = achoo(P2, 1, false, { x: 48, y: 30 })
const a3 = achoo(P3, 2, true, { x: 60, y: 14 })
const r1 = rebuild(R1, 'upside')
const r2 = rebuild(R2, 'ears')
const r3 = rebuild(R3, 'freeze', true)

export default scene({
  duration: 11.95,
  bg: { top: '#C6E8D6', bottom: '#FFF3D8', floor: '#9CC86A', scenery: 'forest' },
  actors: [
    { id: 'tree', emoji: '🌲', x: 148, y: 77 - 0.42 * 40, size: 40 },
    { id: 'rock', emoji: 'prop:rock', x: 24, y: 77 - 0.42 * 13, size: 13 },
    { id: 'mush', emoji: '🍄', x: 124, y: 77 - 0.42 * 9, size: 9 },
    { id: 'daisy', emoji: '🌼', x: 40, y: 77 - 0.42 * 7, size: 7 },
    { id: 'g', emoji: 'hero:golem/ball', x: 178, y: G, size: S },
    { id: 'feather', emoji: '🪶', x: HEAD_SMUG.x, y: HEAD_SMUG.y, size: 9, hidden: true, float: true, pivot: 'center' },
    { id: 'bird', emoji: 'prop:bird', x: -10, y: 30, size: BS, flip: true, float: true },
  ],
  moves: [
    // 開場：縮成一顆大圓石從右邊滾進來，碰！停住，打開變成人
    { at: 0, actor: 'g', do: 'moveTo', to: { x: X, y: G }, dur: STOP, ease: 'out' },
    { at: 0, actor: 'g', do: 'spin', times: -1, dur: STOP, pivot: 'center' },
    { at: STOP, actor: 'g', do: 'squash', amount: 0.12, dur: 0.18 },
    { at: UNFOLD, actor: 'g', do: 'swap', emoji: 'hero:golem/idle' },
    { at: UNFOLD, actor: 'g', do: 'hop', amount: 3, dur: 0.25 },
    // 小鳥飛進來，在他鼻子前面拍翅膀、啄兩下
    { at: BIRD_IN, actor: 'bird', do: 'moveTo', to: NOSE, arc: -4, dur: 0.55, ease: 'out' },
    { at: BIRD_IN + 0.6, actor: 'bird', do: 'moveTo', to: { x: NOSE.x + 2.5, y: NOSE.y }, dur: 0.12 },
    { at: BIRD_IN + 0.72, actor: 'bird', do: 'moveTo', to: NOSE, dur: 0.12 },
    { at: BIRD_IN + 0.9, actor: 'bird', do: 'moveTo', to: { x: NOSE.x + 2.5, y: NOSE.y }, dur: 0.1 },
    { at: BIRD_IN + 1.0, actor: 'bird', do: 'moveTo', to: NOSE, dur: 0.1 },

    // 第一次：哈啾！散成一堆 → 組回來頭在最下面、腳朝天
    ...a1.moves,
    ...r1.moves,
    // 小鳥飛回來，站在地上看他倒過來的臉，笑到跳；再啄一下鼻子
    { at: BACK1, actor: 'bird', do: 'moveTo', to: LOW_NOSE, arc: 8, dur: 0.6, ease: 'out' },
    { at: BACK1 + 0.75, actor: 'bird', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: BACK1 + 0.98, actor: 'bird', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: P2 - 0.55, actor: 'bird', do: 'moveTo', to: { x: LOW_NOSE.x + 2.5, y: LOW_NOSE.y }, dur: 0.1 },
    { at: P2 - 0.45, actor: 'bird', do: 'moveTo', to: LOW_NOSE, dur: 0.1 },

    // 第二次：更大的噴嚏 → 手長在頭頂像兔子耳朵
    ...a2.moves,
    ...r2.moves,
    // 小鳥停在他的「耳朵」上
    { at: R2 + 0.15, actor: 'bird', do: 'moveTo', to: EAR, arc: 8, dur: 0.55, ease: 'out' },
    { at: R2 + 0.8, actor: 'bird', do: 'hop', amount: 2, dur: 0.2 },
    { at: R2 + 0.75, actor: 'g', do: 'tilt', amount: -5, dur: 0.5 },

    // 用力一抖：嘩啦啦組對了，小鳥被抖起來；他得意一下
    { at: FIX - 0.25, actor: 'g', do: 'shake', amount: 1.4, dur: 0.25 },
    { at: FIX, actor: 'g', do: 'swap', emoji: 'hero:golem/smug' },
    { at: FIX, actor: 'g', do: 'hop', amount: 3, dur: 0.25 },
    { at: FIX, actor: 'bird', do: 'moveTo', to: { x: NOSE.x - 4, y: NOSE.y - 10 }, arc: 4, dur: 0.4, ease: 'out' },

    // 第三次前停一拍：小鳥又飛到鼻子前面，他拚命憋住、全身發抖……小鳥改停在他頭上，他鬆一口氣
    { at: ITCH - 0.15, actor: 'bird', do: 'moveTo', to: NOSE, dur: 0.3, ease: 'out' },
    { at: ITCH, actor: 'g', do: 'swap', emoji: 'hero:golem/itch' },
    { at: ITCH, actor: 'g', do: 'squash', amount: -0.08, dur: 0.6 },
    { at: ITCH + 0.1, actor: 'g', do: 'shake', amount: 0.9, dur: RELIEF - ITCH - 0.1 },
    { at: LAND - 0.3, actor: 'bird', do: 'moveTo', to: HEAD_ITCH, arc: 5, dur: 0.3, ease: 'out' },
    { at: RELIEF, actor: 'g', do: 'swap', emoji: 'hero:golem/smug' },
    { at: RELIEF, actor: 'g', do: 'squash', amount: 0.06, dur: 0.3 },
    { at: RELIEF, actor: 'bird', do: 'moveTo', to: HEAD_SMUG, dur: 0.15 },
    // 小鳥抖抖羽毛，一根羽毛掉下來，左右飄啊飄，飄到他鼻子上
    { at: FEATHER - 0.1, actor: 'bird', do: 'shake', amount: 0.8, dur: 0.2 },
    { at: FEATHER, actor: 'feather', do: 'pop', dur: 0.12 },
    { at: FEATHER + 0.05, actor: 'feather', do: 'moveTo', to: { x: FACE.x - 4, y: (HEAD_SMUG.y + FACE.y) / 2 }, dur: 0.35, ease: 'inOut' },
    { at: FEATHER + 0.4, actor: 'feather', do: 'moveTo', to: FACE, dur: 0.35, ease: 'inOut' },
    { at: FEATHER + 0.05, actor: 'feather', do: 'tilt', amount: 30, dur: 0.35 },
    { at: FEATHER + 0.4, actor: 'feather', do: 'tilt', amount: -30, dur: 0.35 },
    { at: P3 - 0.25, actor: 'feather', do: 'shake', amount: 0.6, dur: 0.25 },
    { at: P3, actor: 'feather', do: 'moveTo', to: { x: FACE.x - 30, y: FACE.y - 20 }, dur: 0.5, ease: 'out' },
    { at: P3 + 0.3, actor: 'feather', do: 'vanish', dur: 0.2 },
    // 鼻子癢：鬥雞眼盯著羽毛，小鳥跟著換到 itch 的頭上
    { at: P3 - 0.45, actor: 'bird', do: 'moveTo', to: HEAD_ITCH, dur: 0.1 },

    // 第三次：最大的噴嚏，小鳥被噴上天
    ...a3.moves,
    // 反轉：小鳥轉一圈掉下來，剛好落在石頭堆最上面那顆（他的頭）上，坐好不走了
    { at: SIT - 0.35, actor: 'bird', do: 'moveTo', to: PILE_TOP, dur: 0.35, ease: 'in' },
    { at: SIT, actor: 'bird', do: 'squash', amount: 0.25, dur: 0.25 },
    { at: SIT + 0.25, actor: 'bird', do: 'shake', amount: 0.5, dur: 0.2 },
    // 他只好慢慢、小心地組：這次組對了，小鳥跟著頭升上去
    ...r3.moves,
    { at: R3, actor: 'bird', do: 'moveTo', to: HEAD_FREEZE, dur: 0.1, ease: 'out' },
    { at: R3, actor: 'bird', do: 'hop', amount: 2, dur: 0.4 },
    { at: R3 + 0.45, actor: 'g', do: 'shake', amount: 0.35, dur: SHOW - R3 - 0.5 },
    { at: R3 + 0.45, actor: 'bird', do: 'hop', amount: 1.5, dur: 0.18 },
    // 小心地得意亮相（小鳥還在頭上）
    { at: SHOW, actor: 'g', do: 'swap', emoji: 'hero:golem/show' },
    { at: SHOW, actor: 'g', do: 'scaleTo', amount: SHOW_K, dur: 0.3, ease: 'back' },
    { at: SHOW, actor: 'bird', do: 'moveTo', to: HEAD_SHOW, dur: 0.3, ease: 'back' },
    { at: SHOW + 0.45, actor: 'bird', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: SHOW + 0.75, actor: 'bird', do: 'hop', amount: 2.5, dur: 0.22 },
  ],
  fx: [
    { at: STOP, kind: 'puff', actor: 'g', n: 6, dur: 0.5 },
    ...a1.fx,
    ...r1.fx,
    { at: R1 + 0.35, kind: 'sweat', actor: 'g', dy: 0.75 * S, dur: 0.6 },
    ...a2.fx,
    ...r2.fx,
    { at: FIX, kind: 'burst', actor: 'g', emoji: 'prop:smoke', n: 1, dur: 0.45, scale: 1.6 },
    // 憋噴嚏：冒汗
    { at: ITCH + 0.2, kind: 'sweat', actor: 'g', dur: 0.6 },
    ...a3.fx,
    { at: SIT, kind: 'burst', actor: 'bird', emoji: '💕', n: 3, dy: -2, dur: 0.6, scale: 0.8 },
    ...r3.fx,
    // 亮相：星星彩帶往上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'g', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.4 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'g', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.3 },
  ],
  camera: [
    // 開場就定住構圖：小鳥、石頭人都在畫面裡
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.3, to: WIDE },
    { at: STOP, dur: 0.25, do: 'shake', amount: 0.6 },
    ...a1.camera,
    ...a2.camera,
    // 第三次：憋噴嚏時慢慢推近
    { at: ITCH, dur: 0.8, do: 'zoom', amount: 1.42, to: aim({ x: 88, y: 50 }, 1.42) },
    // 噴之前退回來，石頭和小鳥都看得到
    { at: P3 - 0.15, dur: 0.2, do: 'zoom', amount: 1.3, to: WIDE },
    ...a3.camera,
    // 亮相
    { at: R3, dur: 0.5, do: 'zoom', amount: 1.38, to: aim({ x: 90, y: 50 }, 1.38) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.8 },
  ],
  lights: [
    // 最大的噴嚏：一閃
    { at: P3, dur: 0.05, level: -0.3 },
    { at: P3 + 0.05, dur: 0.3, level: 0 },
    // 亮相
    { at: SHOW, dur: 0.05, level: -0.25 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    { at: 0.05, sfx: 'slide' },
    { at: STOP, sfx: 'bonk' },
    { at: UNFOLD, sfx: 'boing' },
    { at: BIRD_IN, sfx: 'whoosh' },
    { at: BIRD_IN + 0.6, sfx: 'tap' },
    { at: BIRD_IN + 0.9, sfx: 'tap' },
    ...a1.cues,
    ...r1.cues,
    { at: BACK1 + 0.75, sfx: 'blip' },
    { at: P2 - 0.55, sfx: 'tap' },
    ...a2.cues,
    ...r2.cues,
    { at: R2 + 0.8, sfx: 'blip' },
    { at: FIX, sfx: 'poof' },
    { at: ITCH, sfx: 'whoosh' },
    { at: RELIEF, sfx: 'deflate' },
    { at: FEATHER, sfx: 'blip' },
    ...a3.cues,
    { at: SIT, sfx: 'plop' },
    ...r3.cues,
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.15, say: '石頭人' },
    { at: SHOW + 0.45, sfx: 'blip' },
  ],
})
