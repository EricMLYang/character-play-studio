// 演的是字面意思：小偷——偷偷摸摸拿別人東西的人。藍灰色的貓小偷三次從吊著的鐵籠底下偷魚，第三次自己好奇跑回去看，被籠子罩住（hero:burglar，自家畫的原創造型，不是任何作品的角色）。
import { castScale, type Camera, type Cue, type Fx, type Move, type Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：小偷每次從吊著的鐵籠底下偷一條魚就逃，籠子一次比一次掉得近——最後是他自己好奇跑回去看，被罩住了。
// 同一個「踮腳溜過來 → 撲上去抓一條魚塞進布袋 → 拔腿就跑 → 躲在草叢後的小機器人一放繩子，籠子咻—砰地掉下來」做三次，結果越來越近：
// 第一次他早就跑遠了，籠子只罩住一箱魚，他摀著嘴偷笑；
// 第二次機器人放得快，籠子砰地壓住他的尾巴，他趴在地上大哭拉扯，硬拔出來，再吹口哨裝沒事；
// 第三次前停一拍：他抓了魚拔腿就跑、縮著等那一聲砰……沒有。機器人摀著嘴偷笑，不放手。
// 反轉：他回頭「咦？」，自己踮腳走回籠子底下，抬頭看——砰！整個人被罩在籠子裡，雙手舉高；
// 機器人跳出來大笑，他在籠子裡還是扛著布袋比 V 亮相：「小偷」。
const S = 42 // 小偷的 size（refFill 0.79：站姿身高約 0.72 × size ≈ 30）
const G = 77 - 0.42 * S // 站在地上的 y
/** 小偷圖上的一點（u、v 是 512 畫布上的比例，沒翻面時）換成舞台座標 */
const at = (x: number, u: number, v: number, flip = false): Vec => ({ x: x + ((flip ? 1 - u : u) - 0.5) * S, y: G + (v - 0.5) * S })
const HEAD_TOP = G + (0.236 - 0.5) * S // 站著時頭頂（貓耳尖）
const FEET = G + (0.959 - 0.5) * S

const CX = 70 // 籠子、魚箱的 x
const C = 44 // 籠子（content u 0.16～0.836、v 0.043～0.959：寬 0.676 × C、高 0.916 × C）
const CAGE_DOWN = FEET - (0.959 - 0.5) * C // 罩在地上
const CAGE_UP = HEAD_TOP - 4.5 - (0.959 - 0.5) * C // 吊著：底下一圈離他耳朵尖 4.5
const CAGE_RIGHT = CX + (0.836 - 0.5) * C // 籠子右緣
const HANG: Vec = { x: CX, y: 2 } // 吊籠子的繩子綁在樹冠裡
const BRANCH: Vec = { x: 56, y: 26 } // 繩子跨過的樹枝

const B = 26 // 小機器人（castScale 放大後約 30）
const Be = B * castScale(B)
const BX = 36
const BG = 77 - 0.42 * B
const BOT_HANDS = { dx: 0.3 * Be, dy: 0.06 * Be } // 翻面（面向右）時 pull 的雙拳

const CRATE = 13 // 魚箱（放大後約 17）
const FISH = 10

const X_GRAB = CX + 19 // 撲上去抓魚時他站的地方（雙手在圖的 u 0.15）
const X_SAFE = 117 // 逃到這裡
const X_PIN = CAGE_RIGHT - 3 + (0.957 - 0.5) * S // 尾巴尖（u 0.957）剛好被籠子右緣壓住
const X_LOOK = CX + 1 // 走回籠子底下

const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })

/** 背著布袋踮腳溜：from→to 走 n 步，每步輕輕一跳、「嗒」一聲 */
function tiptoe(t0: number, from: number, to: number, n: number, step: number) {
  const moves: Move[] = [{ at: t0, actor: 'cat', do: 'swap', emoji: 'hero:burglar/sack' }]
  const cues: Cue[] = []
  for (let i = 0; i < n; i++) {
    const t = t0 + 0.03 + i * step
    moves.push({ at: t, actor: 'cat', do: 'moveTo', to: { x: from + ((to - from) * (i + 1)) / n, y: G }, dur: step * 0.9, ease: 'inOut' })
    moves.push({ at: t, actor: 'cat', do: 'hop', amount: 2.2, dur: step * 0.9 })
    cues.push({ at: t + step * 0.85, sfx: 'tap' })
  }
  return { moves, cues, end: t0 + 0.03 + n * step }
}

/** 撲上去抓一條魚，往後一甩塞進背上的布袋，再拔腿往右跑（跑 dur 秒到 x） */
function steal(t0: number, x: number, dur: number) {
  const hands = at(X_GRAB, 0.15, 0.7)
  const sack = at(X_GRAB, 0.72, 0.42)
  const moves: Move[] = [
    { at: t0, actor: 'cat', do: 'swap', emoji: 'hero:burglar/grab' },
    { at: t0, actor: 'cat', do: 'moveTo', to: { x: X_GRAB - 2, y: G }, dur: 0.1, ease: 'out' },
    { at: t0 + 0.05, actor: 'fish', do: 'moveTo', to: { x: CX + 3, y: 65 }, dur: 0.01 },
    { at: t0 + 0.06, actor: 'fish', do: 'pop', dur: 0.1 },
    { at: t0 + 0.06, actor: 'fish', do: 'moveTo', to: hands, dur: 0.1, ease: 'out' },
    { at: t0 + 0.18, actor: 'cat', do: 'moveTo', to: { x: X_GRAB, y: G }, dur: 0.1 },
    { at: t0 + 0.18, actor: 'fish', do: 'moveTo', to: sack, dur: 0.16, ease: 'inOut', arc: 9 },
    { at: t0 + 0.18, actor: 'fish', do: 'spin', times: 1, dur: 0.16 },
    { at: t0 + 0.33, actor: 'fish', do: 'vanish', dur: 0.05 },
    { at: t0 + 0.34, actor: 'cat', do: 'squash', amount: 0.08, dur: 0.12 },
    // 拔腿就跑（翻面朝右）
    { at: t0 + 0.38, actor: 'cat', do: 'flip' },
    { at: t0 + 0.38, actor: 'cat', do: 'swap', emoji: 'hero:burglar/getaway' },
    { at: t0 + 0.38, actor: 'cat', do: 'moveTo', to: { x, y: G }, dur, ease: 'out', anticipate: 3 },
  ]
  const fx: Fx[] = [{ at: t0 + 0.34, kind: 'puff', x: sack.x, y: sack.y - 4, n: 3, dur: 0.3 }]
  const cues: Cue[] = [{ at: t0, sfx: 'whoosh' }, { at: t0 + 0.08, sfx: 'blip' }, { at: t0 + 0.34, sfx: 'plop' }]
  return { moves, fx, cues, run: t0 + 0.38 }
}

/**
 * 小機器人一放繩子（跳起來雙手一放），籠子咻—砰地掉下來。k 是第幾次：越後面砸得越兇。
 * 掉 0.12 秒，砸到地的那一刻是 t0 + 0.12。
 */
function drop(t0: number, k: number) {
  const hit = t0 + 0.12
  const moves: Move[] = [
    { at: t0, actor: 'bot', do: 'swap', emoji: 'hero:bot/happy' },
    { at: t0, actor: 'bot', do: 'hop', amount: 4, dur: 0.25 },
    { at: t0, actor: 'cage', do: 'moveTo', to: { x: CX, y: CAGE_DOWN }, dur: 0.12, ease: 'in' },
    { at: hit, actor: 'cage', do: 'squash', amount: 0.12 + 0.04 * k, dur: 0.18 },
    { at: hit, actor: 'crate', do: 'hop', amount: 1.5, dur: 0.15 },
  ]
  const fx: Fx[] = [
    { at: hit, kind: 'puff', x: CX, y: 77, n: 6 + 3 * k, dur: 0.45 },
    { at: hit, kind: 'burst', x: CX + 12, y: 70, emoji: '💥', n: 1, dur: 0.3, scale: 0.9 + 0.3 * k },
  ]
  const camera: Camera[] = [
    { at: hit, dur: 0.25, do: 'shake', amount: 0.9 + 0.6 * k },
    { at: hit, dur: 0.3, do: 'punch', amount: 0.04 + 0.03 * k, to: { x: CX + 10, y: 62 } },
  ]
  const cues: Cue[] = [{ at: t0, sfx: 'whoosh' }, { at: hit, sfx: 'bonk' }, { at: hit + 0.04, sfx: 'clink' }]
  return { moves, fx, camera, cues, hit }
}

/** 小機器人用力把繩子拉回來，籠子吊回去 */
function hoist(t0: number): Move[] {
  return [
    { at: t0, actor: 'bot', do: 'swap', emoji: 'hero:bot/pull' },
    { at: t0, actor: 'bot', do: 'tilt', amount: -8, dur: 0.35 },
    { at: t0 + 0.05, actor: 'cage', do: 'moveTo', to: { x: CX, y: CAGE_UP }, dur: 0.35, ease: 'out' },
  ]
}

// ① 第一次：慢慢踮腳溜過來
const w1 = tiptoe(0.05, 160, X_GRAB, 4, 0.24)
const s1 = steal(1.05, X_SAFE, 0.4)
const d1 = drop(s1.run + 0.18, 0)
const SNICK = d1.hit + 0.25 // 早就跑遠了：回頭摀嘴偷笑
const H1 = SNICK + 0.55
// ② 第二次：溜得快一點；機器人一看他伸手就放
const w2 = tiptoe(H1 + 0.25, X_SAFE, X_GRAB, 3, 0.2)
const s2 = steal(w2.end + 0.03, X_PIN, 0.14)
const d2 = drop(s2.run + 0.01, 1)
const PIN = d2.hit // 尾巴被壓住
const FREE = PIN + 0.75 // 拔出來
const WHISTLE = FREE + 0.35 // 吹口哨裝沒事
const H2 = WHISTLE + 0.1
// ③ 第三次：超小心地溜過來，抓了就跑……籠子沒有掉
const w3 = tiptoe(WHISTLE + 0.65, X_SAFE, X_GRAB, 4, 0.18)
const s3 = steal(w3.end + 0.03, X_SAFE, 0.35)
const BRACE = s3.run + 0.36 // 站定、縮著舉手等那一聲砰
const HUH = BRACE + 0.55 // 沒有？回頭「咦？」
const w4 = tiptoe(HUH + 0.4, X_SAFE, X_LOOK, 3, 0.19) // 自己走回籠子底下
const LOOK = w4.end + 0.03 // 抬頭看籠子
const d3 = drop(LOOK + 0.45, 2)
const CAUGHT = d3.hit
const SHOW = CAUGHT + 0.65
const FRONT_CUT = 0.6 // show 的頭、手、布袋都在圖的 v 0.6 以上

export default scene({
  duration: SHOW + 1.35,
  bg: { top: '#1F2A5E', bottom: '#E7A77A', floor: '#6F8F52', scenery: 'night' },
  actors: [
    { id: 'tree', emoji: 'prop:tree', x: 50, y: 77 - 0.42 * 76, size: 76, tint: 'brightness(0.8) saturate(0.85)' },
    { id: 'can', emoji: 'prop:trash-can', x: 141, y: 77 - 0.42 * 20, size: 20 },
    { id: 'bot', emoji: 'hero:bot/pull', x: BX, y: BG, size: B, flip: true },
    { id: 'crate', emoji: 'prop:fish-crate', x: CX, y: 77 - 0.42 * CRATE, size: CRATE },
    { id: 'cat', emoji: 'hero:burglar/sack', x: 160, y: G, size: S },
    { id: 'fish', emoji: 'prop:fish', x: CX + 3, y: 65, size: FISH, float: true, hidden: true, pivot: 'center' },
    { id: 'cage', emoji: 'prop:cage', x: CX, y: CAGE_UP, size: C, float: true, tint: 'brightness(1.35)' },
    // 亮相時疊在籠子前面的同一隻小偷，只畫上面一截（頭、比 V 的手、布袋）：看起來是頭擠出欄杆外，臉上沒有欄杆。
    // 為什麼要疊：引擎給每個角色描一圈白色貼紙邊，籠子一根根細欄杆描完邊就像一層白霧，擋在臉前面整張臉會糊掉
    { id: 'catf', emoji: 'hero:burglar/freeze', x: X_LOOK, y: G, size: S, hidden: true, half: 'top', cut: FRONT_CUT },
  ],
  moves: [
    // ① 第一次
    ...w1.moves,
    ...s1.moves,
    ...d1.moves,
    // 早就跑遠了：煞車、回頭摀著嘴偷笑
    { at: SNICK, actor: 'cat', do: 'flip' },
    { at: SNICK, actor: 'cat', do: 'swap', emoji: 'hero:burglar/snicker' },
    { at: SNICK + 0.05, actor: 'cat', do: 'shake', amount: 0.5, dur: 0.45 },
    { at: SNICK, actor: 'bot', do: 'swap', emoji: 'hero:bot/stomp' },
    { at: SNICK, actor: 'bot', do: 'hop', amount: 2, dur: 0.18 },
    { at: SNICK + 0.25, actor: 'bot', do: 'hop', amount: 2, dur: 0.18 },
    ...hoist(H1),

    // ② 第二次
    ...w2.moves,
    ...s2.moves,
    ...d2.moves,
    // 尾巴被壓住：趴在地上大哭、往前拉扯
    { at: PIN, actor: 'cat', do: 'swap', emoji: 'hero:burglar/pinned' },
    { at: PIN, actor: 'cat', do: 'moveTo', to: { x: X_PIN, y: G }, dur: 0.01 },
    { at: PIN + 0.05, actor: 'cat', do: 'shake', amount: 0.6, dur: FREE - PIN - 0.1 },
    { at: PIN + 0.2, actor: 'cat', do: 'stretchTo', amount: 1.06, dur: 0.15, ease: 'out' },
    { at: PIN + 0.35, actor: 'cat', do: 'stretchTo', amount: 1 / 1.06, dur: 0.12 },
    { at: PIN + 0.47, actor: 'cat', do: 'stretchTo', amount: 1.08, dur: 0.15, ease: 'out' },
    { at: PIN + 0.62, actor: 'cat', do: 'stretchTo', amount: 1 / 1.08, dur: 0.1 },
    { at: PIN + 0.15, actor: 'bot', do: 'swap', emoji: 'hero:bot/laugh' },
    { at: PIN + 0.3, actor: 'bot', do: 'hop', amount: 2, dur: 0.2 },
    // 啵地拔出來，彈到右邊
    { at: FREE, actor: 'cat', do: 'swap', emoji: 'hero:burglar/getaway' },
    { at: FREE, actor: 'cat', do: 'moveTo', to: { x: X_SAFE, y: G }, dur: 0.3, ease: 'out' },
    { at: FREE, actor: 'cat', do: 'hop', amount: 5, dur: 0.3 },
    // 吹口哨裝沒事
    { at: WHISTLE, actor: 'cat', do: 'flip' },
    { at: WHISTLE, actor: 'cat', do: 'swap', emoji: 'hero:burglar/whistle' },
    { at: WHISTLE + 0.1, actor: 'cat', do: 'tilt', amount: 6, dur: 0.25 },
    { at: WHISTLE + 0.35, actor: 'cat', do: 'tilt', amount: -6, dur: 0.25 },
    ...hoist(H2),

    // ③ 第三次
    ...w3.moves,
    ...s3.moves,
    // 機器人不放手：摀著嘴偷笑
    { at: s3.run - 0.1, actor: 'bot', do: 'swap', emoji: 'hero:bot/giggle' },
    { at: s3.run + 0.05, actor: 'bot', do: 'shake', amount: 0.4, dur: LOOK + 0.4 - s3.run - 0.05 },
    // 縮著等那一聲砰……
    { at: BRACE, actor: 'cat', do: 'swap', emoji: 'hero:burglar/freeze' },
    { at: BRACE + 0.05, actor: 'cat', do: 'squash', amount: 0.14, dur: 0.45 },
    { at: BRACE + 0.05, actor: 'cat', do: 'shake', amount: 0.5, dur: 0.45 },
    // 沒有？回頭「咦？」
    { at: HUH, actor: 'cat', do: 'flip' },
    { at: HUH, actor: 'cat', do: 'swap', emoji: 'hero:burglar/lookup' },
    { at: HUH + 0.1, actor: 'cat', do: 'tilt', amount: -6, dur: 0.3 },
    // 自己走回籠子底下，抬頭看
    ...w4.moves,
    { at: LOOK, actor: 'cat', do: 'swap', emoji: 'hero:burglar/lookup' },
    { at: LOOK + 0.1, actor: 'cat', do: 'tilt', amount: 5, dur: 0.3 },
    // ④ 砰！罩住了
    ...d3.moves,
    { at: CAUGHT, actor: 'cat', do: 'swap', emoji: 'hero:burglar/freeze' },
    { at: CAUGHT, actor: 'cat', do: 'hop', amount: 3, dur: 0.2 },
    { at: CAUGHT + 0.2, actor: 'cat', do: 'shake', amount: 0.6, dur: SHOW - CAUGHT - 0.25 },
    // 機器人跳出來大笑
    { at: CAUGHT + 0.15, actor: 'bot', do: 'swap', emoji: 'hero:bot/laugh' },
    { at: CAUGHT + 0.15, actor: 'bot', do: 'moveTo', to: { x: 39, y: BG }, dur: 0.4, ease: 'out' },
    // ⑤ 在籠子裡還是要扛著布袋比 V
    { at: SHOW - 0.02, actor: 'catf', do: 'pop', dur: 0.01 },
    { at: SHOW, actor: 'cat', do: 'swap', emoji: 'hero:burglar/show' },
    { at: SHOW, actor: 'catf', do: 'swap', emoji: 'hero:burglar/show', half: 'top', cut: FRONT_CUT },
    { at: SHOW, actor: 'cat', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: SHOW, actor: 'catf', do: 'hop', amount: 2.5, dur: 0.25 },
    { at: SHOW + 0.85, actor: 'catf', do: 'tilt', amount: 5, dur: 0.3 },
    { at: SHOW + 0.6, actor: 'bot', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 0.85, actor: 'cat', do: 'tilt', amount: 5, dur: 0.3 },
    { at: SHOW + 1.05, actor: 'bot', do: 'hop', amount: 3, dur: 0.25 },
  ],
  fx: [
    // 兩條繩子：機器人雙手 → 樹枝 → 籠子頂
    { at: 0, dur: 20, kind: 'line', actor: 'bot', ...BOT_HANDS, to: BRANCH, color: '#C89B5B', width: 0.7 },
    { at: 0, dur: 20, kind: 'line', actor: 'cage', dy: (0.06 - 0.5) * C, to: HANG, color: '#C89B5B', width: 0.7 },
    ...s1.fx,
    ...d1.fx,
    ...s2.fx,
    ...d2.fx,
    { at: PIN + 0.05, kind: 'burst', x: CAGE_RIGHT - 2, y: 72, emoji: '💢', n: 1, dur: 0.5, scale: 0.9 },
    { at: FREE, kind: 'burst', x: CAGE_RIGHT, y: 72, emoji: '💨', n: 3, dur: 0.4, scale: 0.8 },
    ...s3.fx,
    { at: BRACE + 0.05, kind: 'sweat', actor: 'cat', dur: 0.4 },
    ...d3.fx,
    // 亮相：星星彩帶往上噴（不蓋到臉）
    { at: SHOW + 0.05, kind: 'burst', actor: 'cat', emoji: '✨', n: 10, dy: -14, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.4, kind: 'burst', actor: 'cat', emoji: '🎉', n: 7, dy: -16, dur: 0.9, scale: 1.2 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.4, to: aim({ x: 76, y: 48 }, 1.4) },
    ...d1.camera,
    ...d2.camera,
    ...d3.camera,
    // 亮相：推近籠子
    { at: SHOW - 0.1, dur: 0.45, do: 'zoom', amount: 1.7, to: aim({ x: 73, y: 58 }, 1.7) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.6 },
  ],
  lights: [
    // 砰那一下只閃一點點（白光太強整個畫面會蒙白）；亮相不閃
    { at: CAUGHT, dur: 0.05, level: -0.12 },
    { at: CAUGHT + 0.05, dur: 0.25, level: 0 },
  ],
  cues: [
    ...w1.cues,
    ...s1.cues,
    ...d1.cues,
    { at: SNICK, sfx: 'hic' },
    { at: H1, sfx: 'slide' },
    ...w2.cues,
    ...s2.cues,
    ...d2.cues,
    { at: PIN + 0.2, sfx: 'slide' },
    { at: FREE, sfx: 'poof' },
    { at: WHISTLE + 0.05, sfx: 'blip' },
    { at: H2, sfx: 'slide' },
    ...w3.cues,
    ...s3.cues,
    { at: HUH, sfx: 'boing' },
    ...w4.cues,
    ...d3.cues,
    { at: SHOW, sfx: 'cheer' },
    { at: SHOW + 0.1, say: '小偷' },
  ],
})
