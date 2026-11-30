// 演的是字面意思：天＋馬——天上會飛的馬。翅膀太小的小天馬拚命想飛上天（hero:pegasus，自家畫的原創造型，中式的天馬，不是任何作品的角色）。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：翅膀比身體小一號的天馬想飛上天，助跑、拚命拍小翅膀——每次都飛不好，天上的雲在旁邊憋笑。
// 同一個「蹲低預備 → 四蹄騰空衝出去 → 拚命拍翅膀」做三次，只有飛得越來越高、摔得越來越慘：
// 第一次只離地一點點，「啪」趴扁在地上，雲鼓著臉憋笑；
// 第二次衝更快，飛起來了——一頭栽進草叢，只剩屁股和尾巴在外面亂踢，雲笑到彈來彈去；
// 第三次前停一拍：他抬頭托著下巴看天，轉身蹲得最低、抖得最久，衝最快、拍到滿頭汗——真的飛起來了！得意地閉眼……
// 往下一看：好高！臉發白、四腳亂踢，翻過來肚子朝天往下掉。
// 反轉：一直在笑他的雲「咻」地衝下來把他接住；他趴在雲上喘，雲載著他飛上天，
// 他站起來張開翅膀假裝是自己飛的，雲在下面憋笑：「天馬」。
const S = 40 // 天馬的 size（四隻腳的小馬比較寬：站姿身高約佔圖的八成，寬約七成七）
const G = 77 - 0.42 * S // 站在地上的 y
const C = 36 // 雲的 size（寬約 32、高約 23）
const B = 30 // 草叢
const BUSH_X = 120
/** 雲頂（他站／趴在雲上）：雲在 c 時，天馬的 y */
const onCloud = (c: Vec): Vec => ({ x: c.x, y: c.y - 0.08 * C - 0.46 * S })
const CLOUD0: Vec = { x: 86, y: 21 } // 雲一開始在正上方看戲
const CATCH: Vec = { x: 48, y: 66 } // 雲衝下來接住他的地方
const RIDE: Vec = { x: 76, y: 45 } // 雲載著他飛上天
const HIGH: Vec = { x: 50, y: 26 } // 第三次飛到的高度（左上，離背景的太陽遠一點，白馬才不會糊在亮光裡）
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/**
 * 主軸的「起飛」：蹲低蓄力（charge 秒，越後面蹲越久、抖越大）→ 四蹄騰空衝到 to → 換成拚命拍翅膀。
 * at 是開始蹲的那一刻；回傳 flap 是開始拍翅膀的時間。k 是第幾次（0、1、2）。
 */
function takeoff(at: number, k: number, from: number, to: number) {
  const charge = [0.35, 0.4, 0.6][k]
  const run = [0.4, 0.35, 0.38][k]
  const dash = at + charge
  const flap = dash + run
  const moves: Move[] = [
    { at, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/ready' },
    { at: at + 0.05, actor: 'peg', do: 'squash', amount: 0.1 + 0.04 * k, dur: charge - 0.05 },
    { at: dash, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/dash' },
    { at: dash, actor: 'peg', do: 'moveTo', to: { x: to, y: G }, dur: run, ease: 'in', anticipate: 3 + k },
    { at: flap, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/flap' },
  ]
  if (k === 2) moves.push({ at: at + 0.1, actor: 'peg', do: 'shake', amount: 0.5, dur: charge - 0.15 })
  const dir = to > from ? -1 : 1 // 往後揚起的塵土在腳後面
  const fx: Fx[] = [
    { at: at + 0.1, kind: 'puff', x: from + dir * 0.3 * S, y: 75, n: 3 + k, dur: 0.4 },
    { at: dash + 0.02, kind: 'puff', x: from + dir * 0.2 * S, y: 75, n: 5 + 2 * k, dur: 0.5 },
  ]
  const cues: Cue[] = [
    { at: at + 0.1, sfx: 'tap' },
    { at: dash, sfx: 'whoosh' },
    { at: flap, sfx: 'bubble' },
  ]
  return { moves, fx, cues, flap }
}

/** 雲憋笑：先憋著抖一抖（k 越大抖越久），再忍不住笑開彈幾下 */
function giggle(at: number, k: number): { moves: Move[]; fx: Fx[]; cues: Cue[] } {
  const hold = 0.3 + 0.1 * k
  return {
    moves: [
      { at: at + 0.05, actor: 'cloud', do: 'shake', amount: 0.5 + 0.2 * k, dur: hold },
      { at: at + hold, actor: 'cloud', do: 'bounce', amount: 2 + k, times: 2 + k, dur: 0.5 + 0.15 * k },
      // 笑到前仰後合
      { at: at + hold, actor: 'cloud', do: 'tilt', amount: -10, dur: 0.25 },
      { at: at + hold + 0.25, actor: 'cloud', do: 'tilt', amount: 10, dur: 0.25 },
    ],
    fx: [{ at: at + hold, kind: 'burst', actor: 'cloud', emoji: '🎵', n: 3 + k, dy: -4, dur: 0.6, scale: 0.9 }],
    cues: [{ at: at + hold, sfx: 'hic' }],
  }
}

// ① 出場：站在左邊山坡上，抬頭看天，前蹄扒地（面向右）
const t1 = takeoff(0.45, 0, 38, 66)
const LAND1 = t1.flap + 0.5 // 第一次：只離地一點點，啪地趴扁
const g1 = giggle(LAND1 + 0.15, 0)
const ANGRY1 = LAND1 + 0.55
// ② 第二次：衝更快，飛起來一頭栽進草叢
const t2 = takeoff(ANGRY1 + 0.45, 1, 72, 86)
const PLUNGE: Vec = { x: BUSH_X - 1, y: 69 - 0.46 * S } // 倒栽蔥：頭埋在草叢裡
const CRASH = t2.flap + 0.5
const g2 = giggle(CRASH + 0.2, 1)
const OUT = CRASH + 0.85 // 從草叢裡拔出來，頭暈坐在旁邊
const SIT_X = 94
// ③ 第三次：停一拍，抬頭看天想一想
const PONDER = OUT + 0.55
const TURN = PONDER + 0.5
const t3 = takeoff(TURN + 0.1, 2, SIT_X, 70)
const UP = 0.85 // 拍到滿頭汗、慢慢升上去
const FLY = t3.flap + UP // 真的飛起來了！
const LOOK = FLY + 0.55 // 往下看……
const FALL = LOOK + 0.5 // 翻過來往下掉
const SWOOP = FALL - 0.05 // 雲衝下來
const CAUGHT = FALL + 0.32 // 接住
const LIFT = CAUGHT + 0.45 // 雲載著他飛上去
const SHOW = LIFT + 0.75 // 得意亮相
const SHOW_K = 1.1

export default scene({
  duration: Math.round((SHOW + 1.65) * 100) / 100,
  bg: { top: '#18265C', bottom: '#D9714A', floor: '#6F9440', scenery: 'hills' },
  actors: [
    { id: 'tree', emoji: 'prop:tree', x: 8, y: 77 - 0.42 * 44, size: 44 },
    { id: 'flower', emoji: '🌼', x: 92, y: 77 - 0.42 * 7, size: 7 },
    { id: 'flower2', emoji: '🌸', x: 22, y: 77 - 0.42 * 6, size: 6 },
    { id: 'peg', emoji: 'hero:pegasus/idle', x: 38, y: G, size: S, flip: true },
    // 草叢畫在天馬前面：倒栽蔥時頭埋在裡面
    { id: 'bush', emoji: 'prop:bush', x: BUSH_X, y: 77 - 0.42 * B, size: B },
    { id: 'cloud', emoji: 'prop:cloud-happy', x: CLOUD0.x, y: CLOUD0.y, size: C, float: true },
  ],
  moves: [
    // ① 抬頭看天、前蹄扒地，準備起跑
    { at: 0.1, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/smug' },
    { at: 0.15, actor: 'cloud', do: 'bounce', amount: 1.5, times: 1, dur: 0.4 },
    ...t1.moves,
    // 第一次：拍翅膀只離地一點點……撐不住，啪！
    { at: t1.flap, actor: 'peg', do: 'moveTo', to: { x: 70, y: G - 6 }, dur: 0.3, ease: 'out' },
    { at: t1.flap, actor: 'peg', do: 'shake', amount: 0.6, dur: 0.45 },
    { at: LAND1 - 0.12, actor: 'peg', do: 'moveTo', to: { x: 72, y: G }, dur: 0.12, ease: 'in' },
    { at: LAND1, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/flat' },
    ...g1.moves,
    // 爬起來，氣得噴氣
    { at: ANGRY1, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/angry' },
    { at: ANGRY1, actor: 'peg', do: 'hop', amount: 2, dur: 0.2 },

    // ② 再一次：衝得更快，起飛了——飛太衝，一頭栽進草叢
    ...t2.moves,
    { at: t2.flap, actor: 'peg', do: 'moveTo', to: PLUNGE, arc: 7, dur: 0.5, ease: 'in' },
    { at: t2.flap, actor: 'peg', do: 'shake', amount: 0.5, dur: 0.3 },
    { at: CRASH, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/plunge' },
    { at: CRASH, actor: 'bush', do: 'shake', amount: 1.2, dur: 0.35 },
    { at: CRASH, actor: 'bush', do: 'squash', amount: 0.15, dur: 0.25 },
    // 屁股和後腳在外面亂踢
    { at: CRASH + 0.15, actor: 'peg', do: 'shake', amount: 0.9, dur: OUT - CRASH - 0.2 },
    ...g2.moves,
    // 拔出來，頭暈坐在草叢旁
    { at: OUT, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/dizzy' },
    { at: OUT, actor: 'peg', do: 'moveTo', to: { x: SIT_X, y: G }, arc: 8, dur: 0.35, ease: 'out' },
    { at: OUT, actor: 'bush', do: 'shake', amount: 0.8, dur: 0.2 },

    // ③ 第三次前停一拍：坐著托下巴，抬頭看天
    { at: PONDER, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/ponder' },
    { at: PONDER + 0.1, actor: 'peg', do: 'tilt', amount: 6, dur: 0.35 },
    // 轉過身，這次要往左邊衝
    { at: TURN, actor: 'peg', do: 'flip' },
    ...t3.moves,
    // 拍到滿頭汗，一點一點升上去
    { at: t3.flap, actor: 'peg', do: 'moveTo', to: HIGH, dur: UP, ease: 'out' },
    { at: t3.flap, actor: 'peg', do: 'shake', amount: 0.7, dur: UP - 0.05 },
    // 真的飛起來了！閉眼得意
    { at: FLY, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/fly' },
    { at: FLY + 0.05, actor: 'peg', do: 'bounce', amount: 1.2, times: 2, dur: 0.5 },
    // 雲也嚇一跳：他真的飛上來了
    { at: FLY + 0.1, actor: 'cloud', do: 'hop', amount: 3, dur: 0.25 },
    // 往下一看……好高！
    { at: LOOK, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/lookdown' },
    { at: LOOK + 0.05, actor: 'peg', do: 'shake', amount: 0.9, dur: FALL - LOOK - 0.05 },
    // 翻過來肚子朝天，往下掉
    { at: FALL, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/tumble' },
    { at: FALL, actor: 'peg', do: 'moveTo', to: onCloud(CATCH), dur: CAUGHT - FALL, ease: 'in' },
    // 反轉：雲咻地衝下來接住他
    { at: SWOOP, actor: 'cloud', do: 'moveTo', to: CATCH, dur: CAUGHT - SWOOP - 0.02, ease: 'out' },
    { at: CAUGHT, actor: 'cloud', do: 'squash', amount: 0.25, dur: 0.3 },
    { at: CAUGHT, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/pant' },
    // 趴著大口喘（一起一伏），雲偷笑抖兩下
    { at: CAUGHT + 0.2, actor: 'peg', do: 'squash', amount: -0.07, dur: 0.2 },
    { at: CAUGHT + 0.4, actor: 'peg', do: 'squash', amount: -0.07, dur: 0.2 },
    { at: CAUGHT + 0.3, actor: 'cloud', do: 'shake', amount: 0.5, dur: 0.3 },
    // 趴在雲上喘，雲載著他飛上天
    { at: LIFT, actor: 'cloud', do: 'moveTo', to: RIDE, dur: 0.75, ease: 'inOut' },
    { at: LIFT, actor: 'peg', do: 'moveTo', to: onCloud(RIDE), dur: 0.75, ease: 'inOut' },
    // ⑤ 站起來張開翅膀：假裝是自己飛的。雲在下面憋笑
    { at: SHOW, actor: 'peg', do: 'swap', emoji: 'hero:pegasus/show' },
    { at: SHOW, actor: 'peg', do: 'scaleTo', amount: SHOW_K, dur: 0.3, ease: 'back' },
    { at: SHOW + 0.4, actor: 'cloud', do: 'shake', amount: 0.4, dur: 0.5 },
    { at: SHOW + 0.95, actor: 'cloud', do: 'bounce', amount: 1.2, times: 1, dur: 0.35 },
    { at: SHOW + 0.95, actor: 'peg', do: 'bounce', amount: 1.2, times: 1, dur: 0.35 },
    // 再神氣地挺一下胸，雲又差點笑出來
    { at: SHOW + 1.3, actor: 'peg', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 1.35, actor: 'cloud', do: 'tilt', amount: 6, dur: 0.25 },
  ],
  fx: [
    ...t1.fx,
    { at: t1.flap + 0.05, kind: 'sweat', actor: 'peg', dur: 0.4 },
    { at: LAND1, kind: 'puff', actor: 'peg', n: 6, dur: 0.45 },
    ...g1.fx,
    { at: ANGRY1 + 0.1, kind: 'puff', x: 72 + 0.42 * S, y: G - 0.05 * S, n: 3, dur: 0.35 },
    ...t2.fx,
    { at: CRASH, kind: 'burst', actor: 'bush', emoji: '🍃', n: 7, dy: -2, dur: 0.7, scale: 1.1 },
    { at: CRASH, kind: 'burst', x: BUSH_X, y: 56, emoji: '💥', n: 1, dur: 0.3, scale: 1.0 },
    ...g2.fx,
    { at: OUT + 0.3, kind: 'dizzy', actor: 'peg', dur: 0.6 },
    ...t3.fx,
    { at: t3.flap + 0.1, kind: 'sweat', actor: 'peg', dur: UP - 0.1 },
    { at: FLY + 0.05, kind: 'burst', actor: 'peg', emoji: '✨', n: 6, dy: -6, dur: 0.6, scale: 1.0 },
    { at: LOOK + 0.1, kind: 'sweat', actor: 'peg', dur: 0.4 },
    { at: CAUGHT, kind: 'puff', actor: 'cloud', n: 6, dur: 0.45 },
    { at: CAUGHT + 0.15, kind: 'sweat', actor: 'peg', dur: 0.4 },
    // 亮相：星星彩帶往上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'peg', emoji: '✨', n: 10, dy: -12, dur: 0.9, scale: 1.4 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'peg', emoji: '🎉', n: 7, dy: -14, dur: 0.9, scale: 1.3 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.3, to: aim({ x: 62, y: 46 }, 1.3) },
    { at: LAND1, dur: 0.3, do: 'shake', amount: 0.7 },
    // 第二次：鏡頭往右帶到草叢
    { at: t2.flap - 0.2, dur: 0.6, do: 'zoom', amount: 1.35, to: aim({ x: 100, y: 48 }, 1.35) },
    { at: CRASH, dur: 0.3, do: 'punch', amount: 0.08, to: { x: BUSH_X - 8, y: 60 } },
    { at: CRASH, dur: 0.35, do: 'shake', amount: 1.1 },
    // 第三次：退一點，從地上到天上都看得到
    { at: TURN, dur: 0.7, do: 'zoom', amount: 1.15, to: aim({ x: 70, y: 44 }, 1.15) },
    { at: LOOK, dur: 0.3, do: 'punch', amount: 0.06, to: HIGH },
    { at: CAUGHT, dur: 0.3, do: 'shake', amount: 0.9 },
    // 雲載他上天：跟上去，亮相推近
    { at: LIFT, dur: 0.75, do: 'zoom', amount: 1.38, to: aim({ x: RIDE.x, y: 33 }, 1.38) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.6 },
  ],
  lights: [
    { at: SHOW, dur: 0.05, level: -0.3 },
    { at: SHOW + 0.05, dur: 0.4, level: 0 },
  ],
  cues: [
    { at: 0.15, sfx: 'blip' },
    ...t1.cues,
    { at: LAND1, sfx: 'plop' },
    ...g1.cues,
    { at: ANGRY1 + 0.1, sfx: 'poof' },
    ...t2.cues,
    { at: CRASH, sfx: 'crack' },
    { at: CRASH + 0.05, sfx: 'bonk' },
    ...g2.cues,
    { at: OUT, sfx: 'boing' },
    ...t3.cues,
    { at: FLY, sfx: 'cheer' },
    { at: LOOK, sfx: 'gulp' },
    { at: FALL, sfx: 'slide' },
    { at: CAUGHT, sfx: 'boing' },
    { at: LIFT, sfx: 'whoosh' },
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '天馬' },
  ],
})
