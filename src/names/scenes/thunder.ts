// 演的是本尊：民間傳說裡管打雷的雷公——背後一圈鼓，拿鼓槌一敲就打雷。造型照傳說自己畫（hero:thunder：靛藍皮膚、金色鳥嘴、小翅膀、五面鼓、圓頭金鼓槌），不照任何改編作品。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：雷公要打一個大雷給大家看，可是頭上那朵雲在睡覺，他一敲鼓，雲只「噗」一聲冒一顆小火花。
// 同一個舉槌、同一聲「咚」、同一顆從雲底掉下來的小火花做三次，只有他越敲越用力：
// 第一次敲完愣住；第二次蓄力更久、敲得更大力，雲翻個身繼續睡，他氣得跺腳；
// 第三次前停一拍：他舉槌舉到全身發抖，一敲下去就先摀住耳朵、閉眼縮脖子（自己怕自己的雷）——結果還是只有「噗」，他偷偷睜開一隻眼。
// 反轉：他氣到亂敲，把雲吵醒了，雲壞壞地一笑——一道大雷劈在他自己屁股上，他彈上天、落地全身焦黑冒煙。
// 停一拍（雲笑到抖），他甩掉一身黑灰、「啵」一團煙，抬頭挺胸得意亮相，這次雲乖乖在旁邊劈一道大雷：「雷公」。
// 最後隆隆一聲他還是小小嚇一跳，再擺回亮相。
const S = 40 // 雷公的 size（圖的上面三成是那圈鼓，身體約佔六成，所以比別人大一號）
const TX = 100 // 雷公每次都站在這裡敲
const G = 77 - 0.42 * S // 站在地上的 y
const DRUM: Vec = { x: TX - 0.39 * S, y: G - 0.16 * S } // bang 那張被敲的鼓（圖的左上）
const CLOUD: Vec = { x: 66, y: 24 } // 頭上那朵睡覺的雲
const CS = 32
const SPARK: Vec = { x: CLOUD.x + 2, y: CLOUD.y + 0.42 * CS } // 雲底冒火花的地方
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
const WIDE = aim({ x: 86, y: 50 }, 1.4) // 雲和雷公都在畫面裡

/**
 * 主軸：舉起鼓槌蓄力 → 「咚」敲鼓 → 雲底只掉下一顆小火花「噗」。k 是第幾次（0、1、2），越後面蓄力越久、敲越大力、震越大；
 * 火花永遠一樣小（第二次多一顆、雲翻個身）。p 是敲下去那一刻。
 */
function hit(p: number, k: number) {
  const charge = [0.4, 0.5, 0.65][k]
  const moves: Move[] = [
    { at: p - charge, actor: 'th', do: 'swap', emoji: 'hero:thunder/windup' },
    { at: p - charge + 0.05, actor: 'th', do: 'squash', amount: -(0.08 + 0.05 * k), dur: charge - 0.05 },
    { at: p, actor: 'th', do: 'swap', emoji: 'hero:thunder/bang' },
    { at: p, actor: 'th', do: 'squash', amount: 0.14 + 0.08 * k, dur: 0.22 },
    // 雲：被吵到抖一下，繼續睡
    { at: p + 0.12, actor: 'cloud', do: 'squash', amount: 0.08 + 0.04 * k, dur: 0.25 },
    // 雲底「噗」冒出一顆小火花，慢慢飄下來、半路就熄了（每一次都一樣小）
    { at: p + 0.15, actor: 'spark', do: 'pop', dur: 0.15 },
    { at: p + 0.3, actor: 'spark', do: 'moveTo', to: { x: SPARK.x - 2, y: SPARK.y + 9 }, dur: 0.55, ease: 'in' },
    { at: p + 0.3, actor: 'spark', do: 'shake', amount: 0.6, dur: 0.55 },
    { at: p + 0.85, actor: 'spark', do: 'vanish', dur: 0.15 },
    { at: p + 1.05, actor: 'spark', do: 'moveTo', to: SPARK, dur: 0.01 },
  ]
  if (k >= 1) moves.push({ at: p - charge + 0.1, actor: 'th', do: 'shake', amount: 0.3 + 0.3 * k, dur: charge - 0.12 })
  if (k === 1) moves.push({ at: p + 0.3, actor: 'cloud', do: 'tilt', amount: -10, dur: 0.6 })
  const fx: Fx[] = [
    // 鼓面上「咚」的衝擊
    { at: p, kind: 'burst', x: DRUM.x - 2, y: DRUM.y, emoji: '💥', n: 1, dur: 0.3, scale: 0.7 + 0.25 * k },
    { at: p + 0.02, kind: 'burst', x: DRUM.x - 2, y: DRUM.y, emoji: '✨', n: 4 + 2 * k, dur: 0.4, scale: 0.6 },
    // 雲底「噗」一小團煙；火花熄掉的地方再冒一縷
    { at: p + 0.15, kind: 'burst', x: SPARK.x, y: SPARK.y - 1, emoji: 'prop:smoke', n: 1, dur: 0.45, scale: 0.5 },
    { at: p + 0.85, kind: 'burst', x: SPARK.x - 2, y: SPARK.y + 9, emoji: 'prop:smoke', n: 1, dur: 0.4, scale: 0.35 },
  ]
  const camera: Camera[] = [
    { at: p, dur: 0.3, do: 'punch', amount: 0.04 + 0.03 * k, to: { x: TX - 8, y: G + 4 } },
    { at: p, dur: 0.25 + 0.05 * k, do: 'shake', amount: 0.5 + 0.4 * k },
  ]
  const cues: Cue[] = [{ at: p - charge, sfx: 'whoosh' }, { at: p, sfx: 'bonk' }, { at: p + 0.15, sfx: 'poof' }, { at: p + 0.85, sfx: 'deflate' }]
  if (k >= 1) cues.push({ at: p + 0.05, sfx: 'tap' })
  return { moves, fx, camera, cues }
}

const LAND = 1.05 // 飛進來落地
const H1 = 2.0, H2 = 3.65, H3 = 5.6
const PEEK = 6.45 // 第三次摀著耳朵等了好久，偷偷睜一隻眼
const MAD = 6.85 // 反轉：氣到亂敲
const FRENZY = 7.05
const WAKE = 7.5 // 雲醒了
const SMIRK = 7.75 // 雲壞壞地一笑
const ZAP = 8.0 // 大雷劈在屁股上
const BURNT = 8.5 // 落地，全身焦黑
const SHAKEOFF = 9.25 // 甩掉黑灰
const POSE = 9.5 // 得意亮相
const FLINCH = 10.45 // 隆隆一聲，小小嚇一跳
const h1 = hit(H1, 0)
const h2 = hit(H2, 1)
const h3 = hit(H3, 2)
/** 亂敲的四下：敲在左右不同的鼓上 */
const BEATS = [FRENZY + 0.05, FRENZY + 0.2, FRENZY + 0.35, FRENZY + 0.5, FRENZY + 0.65]
const BEAT_AT: Vec[] = [
  { x: TX - 16, y: G - 14 }, { x: TX - 8, y: G - 20 }, { x: TX + 6, y: G - 19 }, { x: TX - 15, y: G - 8 }, { x: TX + 13, y: G - 13 },
]

export default scene({
  duration: 11.6,
  bg: { top: '#9FD8F2', bottom: '#FFF3D2', floor: '#A7CF6A', scenery: 'hills' },
  actors: [
    { id: 'mtn', emoji: 'prop:mountain', x: 22, y: 48, size: 60, tint: 'saturate(.55) brightness(1.15)' },
    { id: 'tree', emoji: '🌳', x: 146, y: 77 - 0.42 * 36, size: 36 },
    { id: 'grass1', emoji: '🌾', x: 128, y: 77 - 0.42 * 12, size: 12 },
    { id: 'grass2', emoji: '🌾', x: 40, y: 77 - 0.42 * 11, size: 11 },
    { id: 'cloud', emoji: 'prop:cloud-sleep', x: CLOUD.x, y: CLOUD.y, size: CS, float: true, tint: 'brightness(1.3)' },
    { id: 'spark', emoji: '⚡', x: SPARK.x, y: SPARK.y, size: 12, hidden: true, float: true },
    // 雷劈下去的地方（看不見）：屁股、最後亮相時旁邊的地上
    { id: 'butt', emoji: '⚪', x: TX + 0.12 * S, y: G + 0.3 * S, size: 1, hidden: true, float: true },
    { id: 'ground', emoji: '⚪', x: 56, y: 76, size: 1, hidden: true, float: true },
    { id: 'th', emoji: 'hero:thunder/fly', x: 182, y: 30, size: S },
  ],
  moves: [
    // 開場：拍著翅膀從右邊飛進來，降落在山頂上
    { at: 0, actor: 'th', do: 'moveTo', to: { x: TX + 6, y: G - 16 }, dur: 0.7, ease: 'out' },
    { at: 0.7, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: LAND - 0.7, ease: 'in' },
    { at: LAND, actor: 'th', do: 'swap', emoji: 'hero:thunder/idle' },
    // 指著雲：看我的！
    { at: 1.3, actor: 'th', do: 'swap', emoji: 'hero:thunder/point' },
    { at: 1.3, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
    // 第一次：敲完愣住
    ...h1.moves,
    { at: H1 + 0.32, actor: 'th', do: 'swap', emoji: 'hero:thunder/huh' },
    { at: H1 + 1.0, actor: 'th', do: 'swap', emoji: 'hero:thunder/idle' },
    // 第二次：更用力，雲翻個身繼續睡；他氣得跺腳
    ...h2.moves,
    { at: H2 + 0.3, actor: 'th', do: 'swap', emoji: 'hero:thunder/huh' },
    { at: H2 + 0.75, actor: 'th', do: 'swap', emoji: 'hero:thunder/angry' },
    { at: H2 + 0.8, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: H2 + 1.05, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: H2 + 1.5, actor: 'cloud', do: 'tilt', amount: 6, dur: 0.6 },
    // 第三次：蓄力到發抖，一敲下去就先摀住耳朵（怕自己的雷）——等了好久，什麼都沒有
    ...h3.moves,
    { at: H3 + 0.12, actor: 'th', do: 'swap', emoji: 'hero:thunder/cover' },
    { at: H3 + 0.15, actor: 'th', do: 'squash', amount: 0.12, dur: 0.3 },
    { at: H3 + 0.2, actor: 'th', do: 'shake', amount: 0.5, dur: PEEK - H3 - 0.2 },
    { at: PEEK, actor: 'th', do: 'swap', emoji: 'hero:thunder/huh' },
    // 反轉：氣到亂敲
    { at: MAD, actor: 'th', do: 'swap', emoji: 'hero:thunder/angry' },
    { at: MAD, actor: 'th', do: 'hop', amount: 3, dur: 0.18 },
    { at: FRENZY, actor: 'th', do: 'swap', emoji: 'hero:thunder/frenzy' },
    ...BEATS.map((at, i): Move => ({ at, actor: 'th', do: 'hop', amount: 1.5 + (i % 2), dur: 0.13 })),
    { at: FRENZY, actor: 'th', do: 'shake', amount: 0.9, dur: ZAP - FRENZY - 0.05 },
    // 雲被吵醒：抖一抖、睜開眼，壞壞地一笑、鼓起來
    { at: WAKE, actor: 'cloud', do: 'shake', amount: 1, dur: 0.25 },
    { at: SMIRK, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-dark' },
    { at: SMIRK, actor: 'cloud', do: 'tint', filter: '' },
    { at: SMIRK + 0.02, actor: 'cloud', do: 'squash', amount: -0.15, dur: ZAP - SMIRK },
    // 一道大雷劈在屁股上：彈上天
    { at: ZAP, actor: 'th', do: 'swap', emoji: 'hero:thunder/ouch' },
    { at: ZAP, actor: 'th', do: 'hop', amount: 14, dur: BURNT - ZAP },
    { at: ZAP, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.25 },
    // 落地：全身焦黑、頭毛炸開，直挺挺發呆
    { at: BURNT, actor: 'th', do: 'swap', emoji: 'hero:thunder/zapped' },
    { at: BURNT + 0.05, actor: 'th', do: 'squash', amount: 0.15, dur: 0.25 },
    // 停一拍：雲笑到抖
    { at: BURNT + 0.2, actor: 'cloud', do: 'hop', amount: 2, dur: 0.22 },
    { at: BURNT + 0.45, actor: 'cloud', do: 'hop', amount: 2, dur: 0.22 },
    { at: BURNT + 0.7, actor: 'cloud', do: 'hop', amount: 2, dur: 0.22 },
    // 甩掉一身黑灰，「啵」一團煙，亮相
    { at: SHAKEOFF, actor: 'th', do: 'shake', amount: 1.6, dur: 0.25 },
    { at: POSE, actor: 'th', do: 'swap', emoji: 'hero:thunder/show' },
    { at: POSE, actor: 'th', do: 'scaleTo', amount: 1.12, dur: 0.3, ease: 'back' },
    { at: POSE + 0.05, actor: 'cloud', do: 'squash', amount: 0.15, dur: 0.25 },
    // 隆隆一聲：他還是小小嚇一跳，再擺好
    { at: FLINCH, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: FLINCH, actor: 'th', do: 'shake', amount: 0.6, dur: 0.3 },
    // 雲在旁邊點頭（乖乖的）
    { at: FLINCH + 0.45, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.3 },
    { at: FLINCH + 0.8, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.3 },
  ],
  fx: [
    // 雲一直在睡
    { at: 0, kind: 'zzz', actor: 'cloud', dx: 4, dur: WAKE },
    { at: LAND, kind: 'puff', actor: 'th', n: 5, dur: 0.5 },
    ...h1.fx,
    { at: H1 + 0.45, kind: 'sweat', actor: 'th', dur: 0.5 },
    ...h2.fx,
    { at: H2 + 0.85, kind: 'puff', actor: 'th', n: 4, dur: 0.4 },
    ...h3.fx,
    // 摀著耳朵發抖、冒汗
    { at: H3 + 0.4, kind: 'sweat', actor: 'th', dur: 0.8 },
    // 亂敲：每一下都在不同的鼓上冒星星
    ...BEATS.map((at, i): Fx => ({ at, kind: 'burst', x: BEAT_AT[i].x, y: BEAT_AT[i].y, emoji: i % 2 ? '💥' : '✨', n: i % 2 ? 1 : 4, dur: 0.3, scale: 0.7 })),
    { at: WAKE, kind: 'pop', actor: 'cloud', emoji: '❗', dx: 6, dur: 0.5 },
    // 大雷：從雲劈到屁股
    { at: ZAP - 0.03, kind: 'zap', actor: 'cloud', target: 'butt', dur: 0.4, scale: 1.4 },
    { at: ZAP, kind: 'burst', actor: 'butt', emoji: '💥', n: 1, dur: 0.35, scale: 1.6 },
    { at: ZAP + 0.05, kind: 'burst', actor: 'butt', emoji: '⚡', n: 6, dur: 0.5, scale: 1.2 },
    // 焦黑冒煙
    { at: BURNT, kind: 'burst', actor: 'th', emoji: 'prop:smoke', n: 1, dy: -16, dur: 0.5, scale: 1.0 },
    { at: BURNT + 0.1, kind: 'puff', actor: 'th', n: 8, dur: 0.8 },
    { at: BURNT + 0.5, kind: 'burst', actor: 'th', dx: 4, emoji: 'prop:smoke', n: 1, dy: -20, dur: 0.45, scale: 0.7 },
    // 甩掉黑灰：一大團煙把他整個蓋住，煙散了他變回來
    { at: SHAKEOFF + 0.08, kind: 'burst', actor: 'th', emoji: 'prop:smoke', n: 1, dy: 6, dur: 0.5, scale: 2.4 },
    // 亮相：雲乖乖在旁邊劈一道大雷，星星彩帶
    { at: POSE + 0.05, kind: 'zap', actor: 'cloud', target: 'ground', dur: 0.4, scale: 1.3 },
    { at: POSE + 0.1, kind: 'burst', actor: 'ground', emoji: '💥', n: 1, dy: -2, dur: 0.35, scale: 1.2 },
    { at: POSE + 0.15, kind: 'burst', actor: 'th', emoji: '✨', n: 10, dy: -12, dur: 0.9, scale: 1.4 },
    { at: POSE + 0.5, kind: 'burst', actor: 'th', emoji: '🎉', n: 7, dy: -14, dur: 0.9, scale: 1.3 },
    { at: FLINCH - 0.05, kind: 'zap', actor: 'cloud', target: 'ground', dur: 0.25 },
    { at: FLINCH + 0.05, kind: 'sweat', actor: 'th', dur: 0.5 },
    { at: FLINCH + 0.5, kind: 'burst', actor: 'th', emoji: '✨', n: 6, dy: -12, dur: 0.7, scale: 1.1 },
  ],
  camera: [
    // 開場就定住構圖：雲和雷公都在畫面裡
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.4, to: WIDE },
    { at: LAND, dur: 0.25, do: 'shake', amount: 0.6 },
    ...h1.camera,
    ...h2.camera,
    // 第三次：慢慢推近他（摀著耳朵等）
    { at: H3 - 0.6, dur: 0.6, do: 'zoom', amount: 1.5, to: aim({ x: 88, y: 48 }, 1.5) },
    ...h3.camera,
    // 反轉：退回來，雲和他都要看到
    { at: MAD, dur: 0.35, do: 'zoom', amount: 1.4, to: WIDE },
    { at: FRENZY, dur: 0.7, do: 'shake', amount: 0.7 },
    { at: ZAP, dur: 0.45, do: 'shake', amount: 2.2 },
    { at: ZAP, dur: 0.4, do: 'punch', amount: 0.12, to: { x: TX, y: G } },
    // 焦黑：推近看他的臉
    { at: BURNT + 0.1, dur: 0.4, do: 'zoom', amount: 1.45, to: aim({ x: 86, y: 47 }, 1.45) },
    // 亮相
    { at: POSE, dur: 0.4, do: 'zoom', amount: 1.5, to: aim({ x: 88, y: 52 }, 1.5) },
    { at: POSE + 0.05, dur: 0.35, do: 'shake', amount: 1.2 },
    { at: FLINCH, dur: 0.25, do: 'shake', amount: 0.6 },
  ],
  lights: [
    // 大雷：一閃一暗一閃
    { at: ZAP, dur: 0.04, level: -0.5 },
    { at: ZAP + 0.04, dur: 0.08, level: 0.25 },
    { at: ZAP + 0.12, dur: 0.05, level: -0.4 },
    { at: ZAP + 0.17, dur: 0.3, level: 0 },
    // 亮相的大雷
    { at: POSE + 0.05, dur: 0.04, level: -0.4 },
    { at: POSE + 0.09, dur: 0.35, level: 0 },
    { at: FLINCH, dur: 0.03, level: -0.2 },
    { at: FLINCH + 0.03, dur: 0.2, level: 0 },
  ],
  cues: [
    { at: 0.05, sfx: 'whoosh' },
    { at: LAND, sfx: 'plop' },
    { at: 1.3, sfx: 'blip' },
    ...h1.cues,
    ...h2.cues,
    { at: H2 + 0.8, sfx: 'tap' },
    { at: H2 + 1.05, sfx: 'tap' },
    ...h3.cues,
    { at: PEEK, sfx: 'blip' },
    ...BEATS.map((at): Cue => ({ at, sfx: 'bonk' })),
    { at: WAKE, sfx: 'boing' },
    { at: ZAP, sfx: 'crack' },
    { at: ZAP + 0.05, sfx: 'rumble' },
    { at: BURNT, sfx: 'deflate' },
    { at: SHAKEOFF + 0.08, sfx: 'poof' },
    { at: POSE + 0.05, sfx: 'rumble' },
    { at: POSE + 0.25, say: '雷公' },
    { at: POSE + 0.6, sfx: 'cheer' },
    { at: FLINCH, sfx: 'rumble' },
  ],
})
