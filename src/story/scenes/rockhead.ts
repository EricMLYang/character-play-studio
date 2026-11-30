import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 頭飛走了：石頭人（hero:golem）鼻子上爬了一隻毛毛蟲，一個超大的噴嚏，頭咻一聲飛走了。沒有頭的身體還是會走、會摸、會嚇一跳，到處找東西當頭。
// 這本的明星是「沒有頭的身體」（golem 的 G 表：headless、grope、pat、shrug⋯，脖子是一圈青苔圍著的平石頭面）和「自己跑走的頭」（道具圖 prop:golem-head*，
// 單獨一顆，可以滾）。頭、假頭都是另外的角色，疊在身體的脖子上（float：引擎只以中心放大，位置照 seat() 算；身體一跳就用 hopBoth 一起跳）。
// 鼻子上有蟲：他站著哼歌，一隻毛毛蟲從左邊一拱一拱爬過來、一路爬上他的鼻子，在臉上爬來爬去；他鬥雞眼、癢得發抖，吸一口氣、再吸一口氣。
// 頭飛走了：哈——啾！頭先彈上天、在空中轉，再咻一聲飛出畫面（天上叮一下），毛毛蟲也被噴走；身體愣住、摸摸脖子——沒有頭！嚇得跳起來，左摸右摸。
// 頭不見了：身體伸著手亂摸著走，往左摸、轉身往右摸（鏡頭跟過去），砰一聲撞到大樹，一屁股坐在地上、樹葉掉下來；爬起來攤手，走回原地、再摸一次脖子（W1）。
// 新頭是包子：一顆大包子掉進他舉高的手裡，他把包子放到脖子上當頭，好得意；熱氣香味把小豬引來，小豬跳起來一口、兩口吃掉，坐下來摸肚子打嗝；
//   身體摸摸脖子——又沒有頭了，小豬開心地走掉（回到 W1）。
// 新頭是龜：一隻烏龜掉進他手裡、放到脖子上，烏龜的頭剛好像他的臉；他一拍，烏龜嚇得縮進殼裡（殼上兩顆眼睛像戴了頭盔），敲一敲殼，
//   烏龜探出頭，自己從他肩膀上爬下來，慢慢、慢慢地爬走；他伸手要抓，烏龜又縮一下，繼續慢慢爬出畫面（回到 W1）。
// 新頭是燈：一顆大燈泡掉進他手裡、轉進脖子上，叮！亮了；蝴蝶、獨角仙、蜜蜂全飛過來圍著燈泡轉圈，他揮手亂趕、跳來跳去趕不走，
//   最後把燈泡拔下來往右邊一丟，蟲子全追著燈泡飛走（回到 W1）。
// 頭去玩了：給觀眾看一眼——頭自己笑嘻嘻地從右邊滾進來，在他前面停下來跳兩下；身體伸手要抓，頭從他腳前面滾過去、跳出畫面；
//   身體嚇一跳轉身——頭已經不見了，左看右看，攤手（W2）。
// 頭在河裡（三個都對）：一條河啵一聲出現，頭在河裡漂、一隻青蛙坐在頭上當船，青蛙還眨眼；頭噴一道水柱把青蛙噴上天，青蛙又掉回頭上；
//   身體摸過來把頭撈起來捧在胸前，青蛙跳回河裡，河不見（W3）。
// 頭在田裡：一塊像「田」字的田啵一聲出現，頭跟兩顆大西瓜排在田裡；小豬（就是吃了包子那隻）拿放大鏡來挑瓜，敲一顆、敲到頭——咚！好硬，
//   張嘴一咬，喀！牙齒飛出去，頭哈哈大笑，小豬哭著逃走；身體把頭撈起來（W3）。
// 頭在雪裡：下起雪來，一個雪人啵一聲出現——雪人的頭是他的頭，冷得發抖、牙齒打顫；頭吸一口氣，哈啾！雪人炸開，頭彈上天，
//   掉進摸過來的身體手裡，暈一下又笑了（W3）。
// 頭回來了：他把頭舉高、用力往脖子上一放，砰！一團煙——裝反了，頭在下面、腳朝天；一翻身翻回來，開心跳起來、亮相、大笑。
// 回馬槍：毛毛蟲又爬上他的鼻子！他僵住不敢動……還是忍不住，哈啾！這次頭沒飛走（得意）……是身體被噴飛出畫面，只剩一顆頭停在半空中，
//   咚一聲掉在地上，暈完了哈哈大笑。
//
// 站位（接戲靠這幾個數字）：石頭人 size 38（S）站在 BX（朝左），大樹一直在右邊 TX。頭的顯示大小 HD（石頭的寬跟 idle 的頭一樣寬）。
// W1（等「他的新頭是＿」）：headless 站在 BX，脖子上什麼都沒有。W2（等「他的頭在＿裡」）：shrug 站在 BX。
// W3（三個地方結尾都一樣）：nohead-cradle 站在 BX，頭（golem-head）捧在胸前 CRADLE。
// 鏡頭每一段都自己寫：等著的時候一律是 NEAR（他佔畫面高度一半以上、腳不被切掉），左邊冒出東西（小豬、河、田、雪人）時橫移到 LEFT，演完移回 NEAR；
// 不讓自動取景追著飛走的頭、身體、蟲跑。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
const BG = { top: '#9FD6F4', bottom: '#EEF8E2', floor: '#9DCB66', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 要畫出來 eff 那麼大的小東西，劇本要寫多大（引擎會把 34 以下的放大，castScale；float 的以中心放大） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的道具（內容的底在圖的 v 0.961）：底部落在 p（再往下沉 sink）時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number, sink = 0): Vec => ({ x: r1(p.x), y: r1(p.y + sink - 0.461 * d) })
/** 地上的高度（主角的腳底畫在這裡） */
const FLOOR_Y = 78.4

// —— 石頭人
const S = 38
const G = gy(S)
const BX = 90
const GOL = (pose: string) => `hero:golem/${pose}`
const gs = (at: number, pose: string, more: Partial<Move> = {}): Move => ({ at, actor: 'gol', do: 'swap', emoji: GOL(pose), ...more })
const gol = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'gol', emoji: GOL(pose), x: BX, y: G, size: S, ...more })
/** 石頭人圖上 (u, v) 那一點在舞台上的位置（站在 x、y；flip＝朝右時左右反過來） */
const on = (x: number, y: number, u: number, v: number, flip = false): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(y + (v - 0.5) * S) })
/** 沒有頭的身體：脖子（青苔圍著的那一圈平石頭面）的中心在圖上的位置（G 表切好的圖量的） */
const NECK: Record<string, [number, number]> = {
  headless: [0.49, 0.33], grope: [0.55, 0.31], 'nohead-shock': [0.42, 0.38], shrug: [0.5, 0.36], pat: [0.49, 0.37],
  'nohead-cradle': [0.49, 0.34], swat: [0.52, 0.32], 'nohead-lift': [0.51, 0.35], 'nohead-sit': [0.5, 0.34],
}
const neck = (pose: string, x = BX, y = G, flip = false) => on(x, y, ...NECK[pose], flip)
/** nohead-lift 舉高的兩手中間（東西的底放在這裡） */
const lift = (x = BX, y = G) => on(x, y, 0.51, 0.19)
/** nohead-cradle 捧在胸前的手心：頭往左前方捧出去一點（不然看起來像已經裝回脖子上） */
const cradle = (x = BX, y = G) => on(x, y, 0.24, 0.62)
/** 有頭的石頭人：頭那顆石頭的底在圖上的位置（smug 約 v 0.43；sneeze 低頭） */
const HEAD_BOTTOM: Record<string, [number, number]> = { smug: [0.46, 0.43], sneeze: [0.48, 0.47] }

// —— 頭（單獨一顆，props-41）：石頭的寬跟 idle 的頭一樣（0.38 × S）
const HD = r1((0.38 * S) / 0.84)
const HS = sizeFor(HD)
const H = (face = '') => `prop:golem-head${face ? `-${face}` : ''}`
const head = (at: Vec, face = '', more: Partial<Actor> = {}): Actor => ({ id: 'head', emoji: H(face), ...at, size: HS, float: true, pivot: 'center', ...more })
const hs = (at: number, face: string): Move => ({ at, actor: 'head', do: 'swap', emoji: H(face) })
/** 頭放在某個姿勢的脖子上（往洞裡沉一點） */
const headOn = (pose: string, x = BX, y = G, flip = false) => seat(neck(pose, x, y, flip), HD, 2.2)
/** 頭在地上 */
const headGround = (x: number) => seat({ x, y: FLOOR_Y }, HD)
/** 捧在胸前的頭（身體站在 x） */
const cradled = (x = BX) => seat(cradle(x), HD)
/** W3 */
const CRADLE = cradled()
/** 頭在地上滾：往左滾 dist 要轉幾度（直徑約 0.84 HD），湊成整圈，停下來臉是正的 */
const rollDeg = (dist: number) => -360 * Math.max(1, Math.round(dist / (Math.PI * 0.84 * HD)))
/** 身體捧著頭（或頂著假頭）一起走：身體不踩自動步伐（arc 1），兩個一起一顛一顛 */
const carry = (t0: number, dur: number, toX: number, ids: string[], to: (x: number) => Vec, steps = 3): Move[] => [
  { at: t0, actor: 'gol', do: 'moveTo', to: { x: toX, y: G }, arc: 1, dur },
  ...ids.map((id): Move => ({ at: t0, actor: id, do: 'moveTo', to: to(toX), dur })),
  ...Array.from({ length: steps }, (_, i) => r1(t0 + (i * dur) / steps)).flatMap((at) => hopBoth(at, 1.6, r1(dur / steps - 0.02), ids)),
]
/** 身體和脖子上（手上）的東西一起跳（float 的東西不會自己跟著） */
const hopBoth = (at: number, amount: number, dur: number, ids: string[]): Move[] => ['gol', ...ids].map((actor): Move => ({ at, actor, do: 'hop', amount, dur }))

// —— 布景：右邊的大樹（「頭不見了」撞的那一棵）、樹下的香菇、左邊的小花
const TX = 140
const DECO: Actor[] = [
  { id: 'tree', emoji: 'prop:tree', x: TX, y: gy(58), size: 58 },
  { id: 'mush', emoji: '🍄', x: 124, y: gy(8), size: 8 },
  { id: 'daisy', emoji: '🌼', x: 30, y: gy(7), size: 7 },
]

// —— 毛毛蟲（第一頁、最後一頁）
const BD = 13
const BUG_S = sizeFor(BD)
const bugAt = (x: number) => seat({ x, y: FLOOR_Y }, BD)
const bug = (more: Partial<Actor> = {}): Actor => ({ id: 'bug', emoji: 'prop:caterpillar', ...bugAt(36), size: BUG_S, float: true, flip: true, ...more })
/** 毛毛蟲趴在鼻子上（兩個眼睛中間、嘴巴上面） */
const NOSE = on(BX, G, 0.47, 0.27)
const BUG_NOSE = seat(NOSE, BD, 2.5)
/** 毛毛蟲從 x0 一拱一拱爬到他腳邊，再一路爬上鼻子（t0 開始，約 1.7 秒） */
const bugClimb = (t0: number, x0 = 36): Move[] => {
  const walk = r1(Math.max(0.4, (BX - 20 - x0) / 40))
  return [
    { at: t0, actor: 'bug', do: 'moveTo', to: bugAt(BX - 20), dur: walk, ease: 'linear' },
    ...Array.from({ length: Math.ceil(walk / 0.3) }, (_, i): Move => ({ at: r1(t0 + i * 0.3), actor: 'bug', do: 'squash', amount: -0.18, dur: 0.28 })),
    { at: r1(t0 + walk + 0.05), actor: 'bug', do: 'rotateTo', amount: -55, dur: 0.15 },
    { at: r1(t0 + walk + 0.1), actor: 'bug', do: 'moveTo', to: seat(on(BX, G, 0.28, 0.62), BD), dur: 0.4, ease: 'linear' },
    { at: r1(t0 + walk + 0.5), actor: 'bug', do: 'moveTo', to: BUG_NOSE, dur: 0.4, ease: 'out' },
    { at: r1(t0 + walk + 0.75), actor: 'bug', do: 'rotateTo', amount: 55, dur: 0.15 },
  ]
}

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
/** 近：他整個人＋頭上的空間，腳不切掉（等著的時候一律是這個） */
const NEAR: Frame = { z: 1.6, c: { x: 86, y: 51.5 } }
/** 往左一點：左邊冒出來的東西（河、田、雪人、小豬）和他都在 */
const LEFT: Frame = { z: 1.5, c: { x: 70, y: 51.5 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START = frame(-0.3, 0, NEAR)

/** 假頭（包子、烏龜、燈泡）：從天上掉進舉高的手裡，再放到脖子上（W1 開頭都一樣） */
const catchAndPut = (id: string, d: number, t0 = 0.1): Move[] => [
  gs(t0, 'nohead-lift'),
  { at: r1(t0 + 0.05), actor: id, do: 'drop', dur: 0.45 },
  { at: r1(t0 + 0.5), actor: 'gol', do: 'squash', amount: 0.12, dur: 0.2 },
  gs(r1(t0 + 0.75), 'headless'),
  { at: r1(t0 + 0.75), actor: id, do: 'moveTo', to: seat(neck('headless'), d, 2), dur: 0.2, ease: 'in' },
  { at: r1(t0 + 0.95), actor: id, do: 'squash', amount: 0.25, dur: 0.25 },
  { at: r1(t0 + 0.95), actor: 'gol', do: 'squash', amount: 0.08, dur: 0.2 },
]

/** 下雪：一陣一陣從上面灑下來 */
const snow = (times: number[]): Fx[] => times.flatMap((at, i): Fx[] => [
  { at, kind: 'rain', x: 44 + (i % 2) * 10, y: 14, emoji: '❄️', n: 7, dur: 1.2 },
  { at: r1(at + 0.4), kind: 'rain', x: 92 - (i % 2) * 8, y: 12, emoji: '❄️', n: 6, dur: 1.2 },
])

const scenes: Scenes = {
  // 石頭人的鼻子上有蟲。——他站著哼歌，一隻毛毛蟲從左邊一拱一拱爬過來、爬上他的身體、趴到鼻子上；
  // 他鬥雞眼盯著鼻子、癢得發抖，毛毛蟲在臉上爬來爬去，他吸一口氣、再吸一口氣（噴嚏快出來了）
  bug: scene({
    duration: 6.2,
    bg: BG,
    actors: [...DECO, gol('smug'), bug({ ...bugAt(24) })],
    moves: [
      { at: 0.1, actor: 'gol', do: 'tilt', amount: 5, dur: 0.5 },
      ...bugClimb(0.15, 24),
      gs(0.75, 'idle'),
      { at: 0.8, actor: 'gol', do: 'tilt', amount: -4, dur: 0.4 },
      // 爬上身體：他低頭看，嚇一跳
      gs(1.45, 'surprised'),
      { at: 1.45, actor: 'gol', do: 'hop', amount: 2, dur: 0.2 },
      // 趴在鼻子上：鬥雞眼、癢
      gs(2.2, 'itch'),
      { at: 2.25, actor: 'gol', do: 'shake', amount: 0.7, dur: 0.5 },
      // 毛毛蟲在臉上爬來爬去
      { at: 2.8, actor: 'bug', do: 'moveTo', to: { x: BUG_NOSE.x - 3, y: BUG_NOSE.y - 1 }, dur: 0.45 },
      { at: 2.8, actor: 'bug', do: 'squash', amount: -0.2, dur: 0.4 },
      { at: 3.35, actor: 'bug', do: 'moveTo', to: { x: BUG_NOSE.x + 3, y: BUG_NOSE.y }, dur: 0.5 },
      { at: 3.35, actor: 'bug', do: 'squash', amount: -0.2, dur: 0.45 },
      { at: 2.9, actor: 'gol', do: 'tilt', amount: -6, dur: 0.4 },
      { at: 3.45, actor: 'gol', do: 'tilt', amount: 6, dur: 0.4 },
      // 吸一口氣……
      { at: 4.0, actor: 'gol', do: 'squash', amount: -0.12, dur: 0.5 },
      { at: 4.0, actor: 'bug', do: 'hop', amount: 2.5, dur: 0.5 },
      { at: 4.55, actor: 'gol', do: 'shake', amount: 1.1, dur: 0.4 },
      { at: 4.55, actor: 'bug', do: 'shake', amount: 1.1, dur: 0.4 },
      // ……再吸一大口
      { at: 5.0, actor: 'gol', do: 'squash', amount: -0.2, dur: 0.9 },
      { at: 5.0, actor: 'bug', do: 'hop', amount: 4, dur: 0.9 },
      { at: 5.0, actor: 'bug', do: 'tilt', amount: 12, dur: 0.4 },
    ],
    fx: [
      { at: 0.1, kind: 'zzz', actor: 'gol', emoji: '🎵', dx: -6, dur: 1.2 },
      { at: 1.5, kind: 'pop', actor: 'gol', emoji: '❗', dur: 0.5 },
      { at: 2.25, kind: 'burst', ...BUG_NOSE, emoji: '💫', n: 4, scale: 0.6, dur: 0.5 },
      { at: 3.0, kind: 'sweat', actor: 'gol', dx: 9, dur: 0.8 },
      { at: 4.55, kind: 'burst', ...BUG_NOSE, emoji: '💦', n: 3, scale: 0.6, dur: 0.5 },
    ],
    camera: [START, { at: 2.2, dur: 0.35, do: 'punch', amount: 0.08, to: BUG_NOSE }],
    cues: [
      { at: 0.2, sfx: 'slide' },
      { at: 1.5, sfx: 'boing' },
      { at: 2.2, sfx: 'blip' },
      { at: 2.3, say: '石頭人的鼻子上有蟲。' },
      { at: 2.8, sfx: 'slide' },
      { at: 4.0, sfx: 'whoosh' },
      { at: 4.55, sfx: 'hic' },
      { at: 5.0, sfx: 'whoosh' },
    ],
  }),

  // 他的頭飛走了！——哈——啾！頭先彈上天、在空中翻滾（他頭上空空的），再咻一聲飛出畫面（天上叮一下），毛毛蟲也被噴走；
  // 身體往後一退、愣住，摸摸脖子：沒有頭！嚇得跳起來，再伸手左摸右摸
  fly: (() => {
    const from = seat(on(BX, G, ...HEAD_BOTTOM.sneeze), HD)
    const UP: Vec = { x: 66, y: 36 }
    const OUT: Vec = { x: 14, y: -22 }
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [...DECO, gol('itch'), bug({ ...BUG_NOSE }), head(from, 'shock', { hidden: true })],
      moves: [
        // 最後一大口氣
        { at: 0.1, actor: 'gol', do: 'squash', amount: -0.22, dur: 0.45 },
        { at: 0.1, actor: 'bug', do: 'hop', amount: 3, dur: 0.45 },
        // 哈啾！
        gs(0.5, 'sneeze'),
        { at: 0.5, actor: 'gol', do: 'squash', amount: 0.25, dur: 0.25 },
        { at: 0.5, actor: 'bug', do: 'moveTo', to: { x: -14, y: 44 }, arc: 10, dur: 0.7, ease: 'out' },
        { at: 0.5, actor: 'bug', do: 'spin', times: 3, dur: 0.7 },
        { at: 1.25, actor: 'bug', do: 'vanish', dur: 0.05 },
        // 頭彈出去：換成沒有頭的身體，頭從原本的位置彈上天、翻滾，再咻一聲飛出畫面
        gs(0.88, 'headless'),
        { at: 0.88, actor: 'head', do: 'pop', dur: 0.05 },
        { at: 0.9, actor: 'head', do: 'moveTo', to: UP, dur: 0.5, ease: 'out' },
        { at: 0.9, actor: 'head', do: 'spin', times: -2, dur: 0.5 },
        { at: 1.45, actor: 'head', do: 'moveTo', to: OUT, dur: 0.35, ease: 'in' },
        { at: 1.45, actor: 'head', do: 'spin', times: -1, dur: 0.35 },
        { at: 1.85, actor: 'head', do: 'vanish', dur: 0.05 },
        { at: 0.9, actor: 'gol', do: 'moveTo', to: { x: BX + 5, y: G }, dur: 0.25, ease: 'out' },
        { at: 1.2, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.3 },
        // 晃一晃站穩、愣住……
        { at: 1.55, actor: 'gol', do: 'shake', amount: 1.2, dur: 0.4 },
        { at: 1.95, actor: 'gol', do: 'squash', amount: -0.1, dur: 0.3 },
        // 摸摸脖子
        gs(2.25, 'pat'),
        { at: 2.3, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.5 },
        // 沒有頭！嚇得跳起來
        gs(2.95, 'nohead-shock'),
        { at: 2.95, actor: 'gol', do: 'hop', amount: 7, dur: 0.4 },
        // 伸手左摸右摸
        gs(3.6, 'grope'),
        { at: 3.65, actor: 'gol', do: 'moveTo', to: { x: BX - 6, y: G }, dur: 0.4 },
        { at: 4.15, actor: 'gol', do: 'flip' },
        { at: 4.2, actor: 'gol', do: 'moveTo', to: { x: BX + 4, y: G }, dur: 0.45 },
        { at: 4.8, actor: 'gol', do: 'flip' },
        gs(4.8, 'pat'),
        { at: 4.85, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.2 },
        { at: 5.1, actor: 'gol', do: 'shake', amount: 1, dur: 0.4 },
        gs(5.55, 'nohead-shock'),
        { at: 5.55, actor: 'gol', do: 'hop', amount: 3, dur: 0.25 },
        gs(5.95, 'pat'),
      ],
      fx: [
        { at: 0.5, kind: 'burst', ...on(BX, G, 0.2, 0.3), emoji: '💦', n: 6, dur: 0.6 },
        { at: 0.88, kind: 'burst', ...from, emoji: '💥', n: 1, scale: 1.1, dur: 0.3 },
        { at: 0.9, kind: 'puff', ...neck('headless'), dur: 0.5 },
        { at: 1.15, kind: 'burst', ...UP, emoji: '💫', n: 4, scale: 0.7, dur: 0.5 },
        // 天上叮一下（頭飛到天邊了）
        { at: 1.8, kind: 'pop', x: 42, y: 27, emoji: '🌟', scale: 1.3, dur: 0.5 },
        { at: 1.85, kind: 'burst', x: 42, y: 27, emoji: '✨', n: 5, scale: 0.8, dur: 0.5 },
        { at: 2.3, kind: 'pop', actor: 'gol', emoji: '❓', dy: 6, dur: 0.6 },
        { at: 3.0, kind: 'pop', actor: 'gol', emoji: '❗', dy: 4, scale: 1.3, dur: 0.55 },
        { at: 3.7, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.8 },
        { at: 5.1, kind: 'pop', actor: 'gol', emoji: '😱', dy: 6, dur: 1.0 },
      ],
      camera: [START, { at: 0.5, dur: 0.35, do: 'shake', amount: 1.6 }, { at: 2.95, dur: 0.3, do: 'punch', amount: 0.06, to: neck('headless') }],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 0.5, sfx: 'achoo' },
        { at: 0.88, sfx: 'boing' },
        { at: 1.45, sfx: 'whoosh' },
        { at: 1.5, say: '他的頭飛走了！' },
        { at: 1.8, sfx: 'blip' },
        { at: 2.3, sfx: 'tap' },
        { at: 2.95, sfx: 'boing' },
        { at: 5.1, sfx: 'hic' },
      ],
    })
  })(),

  // 頭不見了！他摸來摸去。——身體伸著手往左摸、轉身往右摸（鏡頭跟過去），砰！撞到大樹，一屁股坐在地上、樹葉掉下來；
  // 爬起來攤手，走回原地，再摸一次脖子（W1）
  gone: scene({
    duration: 6.8,
    bg: BG,
    actors: [...DECO, gol('pat')],
    moves: [
      gs(0.25, 'grope'),
      { at: 0.3, actor: 'gol', do: 'moveTo', to: { x: 66, y: G }, dur: 1.0 },
      { at: 1.35, actor: 'gol', do: 'flip' },
      { at: 1.45, actor: 'gol', do: 'moveTo', to: { x: 118, y: G }, dur: 1.2, ease: 'in' },
      // 砰！撞到大樹
      { at: 2.65, actor: 'tree', do: 'shake', amount: 1.2, dur: 0.4 },
      { at: 2.65, actor: 'mush', do: 'hop', amount: 3, dur: 0.3 },
      gs(2.67, 'nohead-sit'),
      { at: 2.67, actor: 'gol', do: 'moveTo', to: { x: 110, y: G }, dur: 0.3, ease: 'out' },
      { at: 2.7, actor: 'gol', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 3.3, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.4 },
      // 爬起來、轉回來、攤手
      gs(3.8, 'headless'),
      { at: 3.8, actor: 'gol', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.15, actor: 'gol', do: 'flip' },
      gs(4.2, 'shrug'),
      { at: 4.25, actor: 'gol', do: 'tilt', amount: -6, dur: 0.4 },
      gs(4.8, 'headless'),
      { at: 4.8, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.75 },
      // 再摸一次脖子：真的沒有
      gs(5.75, 'pat'),
      { at: 5.8, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.4 },
      gs(6.5, 'headless'),
      { at: 6.5, actor: 'gol', do: 'squash', amount: 0.1, dur: 0.3 },
    ],
    fx: [
      { at: 0.4, kind: 'pop', actor: 'gol', emoji: '❓', dy: 6, dur: 0.8 },
      { at: 2.65, kind: 'burst', x: 128, y: 48, emoji: '💥', n: 1, dur: 0.35 },
      { at: 2.7, kind: 'rain', x: 128, y: 26, emoji: '🍃', n: 5, dur: 1.0 },
      { at: 2.75, kind: 'puff', x: 110, y: 76, dur: 0.5 },
      { at: 3.0, kind: 'dizzy', actor: 'gol', dy: 10, dur: 0.8 },
      { at: 4.3, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.7 },
      { at: 5.85, kind: 'pop', actor: 'gol', emoji: '😢', dy: 6, dur: 0.7 },
    ],
    camera: [
      START,
      // 往右摸過去：鏡頭跟過去，撞到樹的那一下整個在畫面裡；走回來時移回 NEAR
      frame(1.6, 0.9, { z: 1.6, c: { x: 99, y: 51.5 } }),
      { at: 2.65, dur: 0.35, do: 'shake', amount: 1.6 },
      frame(4.7, 0.9, NEAR),
    ],
    cues: [
      { at: 0.4, say: '頭不見了！他摸來摸去。' },
      { at: 2.65, sfx: 'bonk' },
      { at: 2.75, sfx: 'plop' },
      { at: 3.8, sfx: 'boing' },
      { at: 4.3, sfx: 'hic' },
      { at: 5.8, sfx: 'tap' },
    ],
  }),

  // 是包子！小豬吃了他的頭！——一顆熱呼呼的大包子掉進他手裡，他把包子放到脖子上當頭，好得意；香味把小豬引來，
  // 小豬跳起來一口、兩口吃掉，坐下來摸肚子打嗝；身體摸摸脖子——又沒有頭了，小豬開心地走掉（回到 W1）
  'new:包': (() => {
    const D = 18
    const SZ = sizeFor(D)
    const TOP = seat(neck('headless'), D, 2)
    const PS = 24
    const PY = gy(PS)
    const PX = 70
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        ...DECO,
        gol('headless'),
        { id: 'bao', emoji: 'prop:bao', ...seat(lift(), D), size: SZ, float: true, hidden: true },
        { id: 'pig', emoji: 'hero:pig/dash', x: PX, y: PY, size: PS, flip: true, hidden: true },
      ],
      moves: [
        ...catchAndPut('bao', D),
        // 好得意
        { at: 1.25, actor: 'gol', do: 'tilt', amount: -5, dur: 0.4 },
        { at: 1.25, actor: 'bao', do: 'tilt', amount: -5, dur: 0.4 },
        // 香味把小豬引來
        { at: 1.0, actor: 'pig', do: 'enter', from: { x: -20, y: PY }, dur: 0.8, ease: 'out' },
        { at: 1.8, actor: 'pig', do: 'swap', emoji: 'hero:pig/drool' },
        { at: 1.8, actor: 'pig', do: 'hop', amount: 2, dur: 0.2 },
        // 跳起來一口
        { at: 2.2, actor: 'pig', do: 'swap', emoji: 'hero:pig/eat' },
        { at: 2.2, actor: 'pig', do: 'moveTo', to: { x: PX + 6, y: PY }, arc: 12, dur: 0.45 },
        { at: 2.42, actor: 'bao', do: 'swap', emoji: 'prop:bao-bite' },
        { at: 2.42, actor: 'bao', do: 'squash', amount: 0.2, dur: 0.2 },
        gs(2.45, 'nohead-shock'),
        { at: 2.45, actor: 'bao', do: 'moveTo', to: seat(neck('nohead-shock'), D, 2), dur: 0.05 },
        // 第二口：整顆不見
        { at: 2.75, actor: 'pig', do: 'moveTo', to: { x: PX + 8, y: PY }, arc: 13, dur: 0.45 },
        { at: 2.95, actor: 'bao', do: 'moveTo', to: { x: PX + 10, y: 50 }, dur: 0.1, ease: 'in' },
        { at: 2.95, actor: 'bao', do: 'scaleTo', amount: 0.15, dur: 0.1, ease: 'in' },
        { at: 3.05, actor: 'bao', do: 'vanish', dur: 0.03 },
        // 小豬退到旁邊坐下來摸肚子、打嗝
        { at: 3.25, actor: 'pig', do: 'swap', emoji: 'hero:pig/full' },
        { at: 3.25, actor: 'pig', do: 'moveTo', to: { x: 56, y: PY }, dur: 0.3, ease: 'out' },
        { at: 3.9, actor: 'pig', do: 'squash', amount: -0.15, dur: 0.3 },
        { at: 4.15, actor: 'pig', do: 'hop', amount: 3, dur: 0.25 },
        // 身體摸摸脖子：又沒有頭了
        gs(3.4, 'pat'),
        { at: 3.45, actor: 'gol', do: 'shake', amount: 0.7, dur: 0.5 },
        gs(4.4, 'shrug'),
        { at: 4.45, actor: 'gol', do: 'tilt', amount: -6, dur: 0.4 },
        // 小豬開心地走掉
        { at: 4.5, actor: 'pig', do: 'swap', emoji: 'hero:pig/happy' },
        { at: 4.5, actor: 'pig', do: 'hop', amount: 4, dur: 0.3 },
        { at: 4.95, actor: 'pig', do: 'flip' },
        { at: 4.95, actor: 'pig', do: 'swap', emoji: 'hero:pig/walk' },
        { at: 5.0, actor: 'pig', do: 'moveTo', to: { x: -22, y: PY }, dur: 1.1, ease: 'in' },
        { at: 6.1, actor: 'pig', do: 'vanish', dur: 0.05 },
        gs(5.3, 'headless'),
        { at: 5.35, actor: 'gol', do: 'squash', amount: 0.1, dur: 0.3 },
        // 摸摸肚子……那是小豬的肚子才對
        gs(6.0, 'pat'),
        { at: 6.05, actor: 'gol', do: 'shake', amount: 0.4, dur: 0.3 },
        gs(6.55, 'headless'),
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...seat(lift(), D), emoji: '✨', n: 5, scale: 0.7, dur: 0.5 },
        ...[1.2, 1.7, 2.1].map((at, i): Fx => ({ at, kind: 'pop', x: TOP.x + (i % 2 ? 4 : -4), y: TOP.y - 12, emoji: '♨️', scale: 0.8, dur: 0.6 })),
        { at: 1.3, kind: 'burst', actor: 'gol', emoji: '✨', n: 4, dy: 4, dur: 0.5 },
        { at: 1.85, kind: 'pop', actor: 'pig', emoji: '😋', dur: 0.6 },
        { at: 2.42, kind: 'burst', ...TOP, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.5, kind: 'pop', actor: 'gol', emoji: '❗', dy: 6, dur: 0.5 },
        { at: 3.0, kind: 'burst', x: PX + 10, y: 52, emoji: '⚪', n: 4, scale: 0.5, dur: 0.4 },
        { at: 3.95, kind: 'pop', actor: 'pig', emoji: '💨', dx: 6, dur: 0.5 },
        { at: 3.5, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.8 },
        { at: 4.55, kind: 'burst', actor: 'pig', emoji: '💗', n: 3, dur: 0.6 },
        { at: 6.05, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.6 },
      ],
      camera: [START, frame(0.9, 0.7, LEFT), frame(5.2, 0.8, NEAR)],
      cues: [
        { at: 0.6, sfx: 'plop' },
        { at: 0.9, say: '是包子！小豬吃了他的頭！' },
        { at: 1.0, sfx: 'whoosh' },
        { at: 2.42, sfx: 'gulp' },
        { at: 2.95, sfx: 'gulp' },
        { at: 3.95, sfx: 'hic' },
        { at: 4.5, sfx: 'cheer' },
        { at: 6.05, sfx: 'tap' },
      ],
    })
  })(),

  // 是龜！龜慢慢爬走了！——一隻烏龜掉進他手裡、放到脖子上，烏龜的頭剛好像他的臉；他一拍，烏龜嚇得縮進殼裡，敲一敲殼，
  // 烏龜探出頭，自己從他肩膀上爬下來，慢慢、慢慢地爬走；他伸手要抓，烏龜又縮一下，繼續慢慢爬出畫面（回到 W1）
  'new:龜': (() => {
    const D = 21
    const SZ = sizeFor(D)
    const TOP = seat(neck('headless'), D, 2)
    const SHELL_DX = r1(0.074 * D)
    const onNeck = (pose: string, shell = false): Vec => { const p = seat(neck(pose), D, 2); return { x: r1(p.x + (shell ? SHELL_DX : 0)), y: p.y } }
    const ground = (x: number, shell = false) => seat({ x: x + (shell ? SHELL_DX : 0), y: FLOOR_Y }, D)
    const crawl = (times: number[]): Move[] => times.map((at): Move => ({ at, actor: 'turtle', do: 'hop', amount: 0.8, dur: 0.3 }))
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        ...DECO,
        gol('headless'),
        { id: 'turtle', emoji: 'prop:turtle', ...seat(lift(), D), size: SZ, float: true, hidden: true },
      ],
      moves: [
        ...catchAndPut('turtle', D),
        // 烏龜東張西望：好像真的是他的臉
        { at: 1.15, actor: 'turtle', do: 'tilt', amount: 8, dur: 0.3 },
        // 他一拍——烏龜嚇得縮進殼裡
        gs(1.45, 'pat'),
        { at: 1.5, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
        { at: 1.5, actor: 'turtle', do: 'moveTo', to: onNeck('pat', true), dur: 0.01 },
        { at: 1.5, actor: 'turtle', do: 'squash', amount: 0.2, dur: 0.2 },
        gs(1.6, 'nohead-shock'),
        { at: 1.6, actor: 'turtle', do: 'moveTo', to: onNeck('nohead-shock', true), dur: 0.01 },
        ...hopBoth(1.6, 3, 0.25, ['turtle']),
        // 敲一敲殼
        gs(2.0, 'pat'),
        { at: 2.0, actor: 'turtle', do: 'moveTo', to: onNeck('pat', true), dur: 0.01 },
        { at: 2.1, actor: 'turtle', do: 'squash', amount: 0.12, dur: 0.15 },
        { at: 2.35, actor: 'turtle', do: 'squash', amount: 0.12, dur: 0.15 },
        // 探出頭，自己從肩膀上爬下來
        { at: 2.6, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
        { at: 2.6, actor: 'turtle', do: 'moveTo', to: onNeck('pat'), dur: 0.01 },
        gs(2.7, 'headless'),
        { at: 2.75, actor: 'turtle', do: 'moveTo', to: ground(66), arc: 6, dur: 0.5 },
        { at: 3.25, actor: 'turtle', do: 'squash', amount: 0.2, dur: 0.2 },
        // 慢慢、慢慢地爬走
        { at: 3.4, actor: 'turtle', do: 'moveTo', to: ground(52), dur: 1.05, ease: 'linear' },
        ...crawl([3.4, 3.75, 4.1]),
        // 他伸手要抓：烏龜又縮一下
        gs(3.6, 'grope'),
        { at: 3.6, actor: 'gol', do: 'moveTo', to: { x: 76, y: G }, dur: 0.6 },
        { at: 4.45, actor: 'turtle', do: 'swap', emoji: 'prop:turtle-shell' },
        { at: 4.45, actor: 'turtle', do: 'moveTo', to: ground(52, true), dur: 0.01 },
        gs(4.55, 'nohead-shock'),
        { at: 4.55, actor: 'gol', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.0, actor: 'turtle', do: 'swap', emoji: 'prop:turtle' },
        { at: 5.0, actor: 'turtle', do: 'moveTo', to: ground(52), dur: 0.01 },
        { at: 5.05, actor: 'turtle', do: 'moveTo', to: ground(16), dur: 1.5, ease: 'linear' },
        ...crawl([5.05, 5.4, 5.75, 6.1]),
        { at: 6.55, actor: 'turtle', do: 'vanish', dur: 0.05 },
        // 攤手，走回原地，再摸一次脖子
        gs(5.1, 'shrug'),
        { at: 5.15, actor: 'gol', do: 'tilt', amount: -6, dur: 0.4 },
        gs(5.65, 'headless'),
        { at: 5.65, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.65 },
        gs(6.4, 'pat'),
        gs(6.9, 'headless'),
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...seat(lift(), D), emoji: '✨', n: 5, scale: 0.7, dur: 0.5 },
        { at: 1.2, kind: 'burst', actor: 'gol', emoji: '✨', n: 4, dy: 4, dur: 0.5 },
        { at: 1.55, kind: 'pop', x: TOP.x + 6, y: TOP.y - 10, emoji: '💢', scale: 0.8, dur: 0.5 },
        { at: 1.65, kind: 'pop', actor: 'gol', emoji: '❗', dy: 2, dur: 0.45 },
        { at: 2.65, kind: 'pop', x: TOP.x - 8, y: TOP.y - 10, emoji: '😤', scale: 0.8, dur: 0.6 },
        { at: 3.25, kind: 'puff', x: 66, y: 77, dur: 0.4 },
        { at: 4.5, kind: 'pop', x: 52, y: 64, emoji: '💢', scale: 0.8, dur: 0.5 },
        { at: 5.2, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.8 },
        { at: 6.45, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.5 },
      ],
      camera: [START, frame(2.6, 0.8, LEFT), frame(5.6, 0.8, NEAR)],
      cues: [
        { at: 0.6, sfx: 'plop' },
        { at: 1.5, sfx: 'tap' },
        { at: 1.6, say: '是龜！龜慢慢爬走了！' },
        { at: 1.6, sfx: 'boing' },
        { at: 2.1, sfx: 'tap' },
        { at: 2.35, sfx: 'tap' },
        { at: 3.25, sfx: 'plop' },
        { at: 4.45, sfx: 'tap' },
      ],
    })
  })(),

  // 是燈！蝶和蟲都飛來了！——一顆大燈泡掉進他手裡、轉進脖子上，叮！亮了；蝴蝶、獨角仙、蜜蜂全飛過來圍著燈泡轉圈，
  // 他揮手亂趕、跳來跳去趕不走；最後把燈泡拔下來往右邊一丟，蟲子全追著燈泡飛走（回到 W1）
  'new:燈': (() => {
    const D = 21
    const SZ = sizeFor(D)
    const TOP = seat(neck('headless'), D, 2)
    /** 燈泡玻璃的中心（圖的 v 0.4） */
    const GLOW: Vec = { x: TOP.x, y: r1(TOP.y - 0.1 * D) }
    const BUGS: [string, string, number][] = [['b0', 'prop:butterfly', 11], ['b1', 'prop:beetle', 11], ['b2', 'prop:bee', 10], ['b3', 'prop:butterfly', 10]]
    const FROM: Vec[] = [{ x: 24, y: 20 }, { x: 150, y: 30 }, { x: 140, y: 10 }, { x: 22, y: 58 }]
    /** 繞著燈泡的五個點（順時針），每隻錯開一格 */
    const RING: Vec[] = [{ x: -13, y: -6 }, { x: 0, y: -15 }, { x: 13, y: -6 }, { x: 11, y: 7 }, { x: -11, y: 7 }]
    const ringAt = (i: number, c: Vec = GLOW): Vec => { const p = RING[((i % RING.length) + RING.length) % RING.length]; return { x: r1(c.x + p.x), y: r1(c.y + p.y) } }
    const circle = (id: string, k: number, t0: number, t1: number, step = 0.3): Move[] => {
      const out: Move[] = []
      for (let i = 0, at = t0; at < t1; i++, at = r1(at + step)) out.push({ at, actor: id, do: 'moveTo', to: ringAt(k + i), dur: step, ease: 'linear' })
      return out
    }
    const THROW: Vec = { x: 196, y: -6 }
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        ...DECO,
        gol('headless'),
        { id: 'bulb', emoji: 'prop:bulb', ...seat(lift(), D), size: SZ, float: true, hidden: true, pivot: 'center' },
        ...BUGS.map(([id, emoji, d], i): Actor => ({ id, emoji, ...FROM[i], size: sizeFor(d), float: true, hidden: true, flip: i % 2 === 0 })),
      ],
      moves: [
        ...catchAndPut('bulb', D),
        // 叮！亮了
        { at: 1.25, actor: 'bulb', do: 'swap', emoji: 'prop:bulb-on' },
        { at: 1.25, actor: 'bulb', do: 'squash', amount: -0.15, dur: 0.3 },
        ...hopBoth(1.3, 2, 0.25, ['bulb']),
        // 蟲子全飛過來
        ...BUGS.map(([id], i): Move => ({ at: r1(1.5 + i * 0.15), actor: id, do: 'pop', dur: 0.15 })),
        ...BUGS.map(([id], i): Move => ({ at: r1(1.5 + i * 0.15), actor: id, do: 'moveTo', to: ringAt(i), dur: 0.6, ease: 'out' })),
        ...BUGS.flatMap(([id], i) => circle(id, i + 1, r1(2.1 + i * 0.15), 4.2)),
        // 他揮手亂趕、跳來跳去
        gs(2.4, 'swat'),
        { at: 2.4, actor: 'bulb', do: 'moveTo', to: seat(neck('swat'), D, 2), dur: 0.05 },
        ...hopBoth(2.6, 4, 0.3, ['bulb']),
        ...hopBoth(3.05, 5, 0.3, ['bulb']),
        { at: 3.5, actor: 'gol', do: 'shake', amount: 1, dur: 0.4 },
        { at: 3.5, actor: 'bulb', do: 'shake', amount: 1, dur: 0.4 },
        // 拔下來往右邊一丟
        gs(4.0, 'nohead-lift'),
        { at: 4.0, actor: 'bulb', do: 'moveTo', to: seat(lift(), D, 4), dur: 0.15 },
        { at: 4.3, actor: 'gol', do: 'squash', amount: -0.15, dur: 0.2 },
        { at: 4.4, actor: 'bulb', do: 'moveTo', to: THROW, arc: 10, dur: 0.7, ease: 'in' },
        { at: 4.4, actor: 'bulb', do: 'spin', times: 2, dur: 0.7 },
        { at: 5.15, actor: 'bulb', do: 'vanish', dur: 0.05 },
        ...BUGS.map(([id], i): Move => ({ at: r1(4.45 + i * 0.1), actor: id, do: 'moveTo', to: { x: 186 + i * 6, y: 4 + i * 6 }, dur: 0.6, ease: 'in' })),
        ...BUGS.map(([id], i): Move => ({ at: r1(5.1 + i * 0.1), actor: id, do: 'vanish', dur: 0.05 })),
        // 鬆一口氣，摸摸脖子：又沒有頭了
        gs(4.65, 'headless'),
        { at: 4.7, actor: 'gol', do: 'tilt', amount: 6, dur: 0.4 },
        gs(5.3, 'pat'),
        { at: 5.35, actor: 'gol', do: 'shake', amount: 0.5, dur: 0.4 },
        gs(5.95, 'shrug'),
        gs(6.5, 'headless'),
        { at: 6.55, actor: 'gol', do: 'squash', amount: 0.08, dur: 0.3 },
      ],
      fx: [
        { at: 0.6, kind: 'burst', ...seat(lift(), D), emoji: '✨', n: 5, scale: 0.7, dur: 0.5 },
        { at: 1.25, kind: 'burst', ...GLOW, emoji: '✨', n: 8, dur: 0.6 },
        ...[2.6, 3.05, 3.5].map((at, i): Fx => ({ at, kind: 'puff', x: BX + (i % 2 ? 8 : -8), y: 76, dur: 0.4 })),
        { at: 2.5, kind: 'sweat', actor: 'gol', dx: 12, dy: 8, dur: 1.2 },
        { at: 4.45, kind: 'swoosh', actor: 'gol', to: { x: 140, y: 20 }, dur: 0.4 },
        { at: 5.4, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.7 },
        { at: 6.0, kind: 'pop', actor: 'gol', emoji: '😮‍💨', dy: 6, dur: 0.6 },
      ],
      camera: [START],
      cues: [
        { at: 0.6, sfx: 'plop' },
        { at: 1.25, sfx: 'blip' },
        { at: 1.4, say: '是燈！蝶和蟲都飛來了！' },
        { at: 1.6, sfx: 'bubble' },
        { at: 2.6, sfx: 'whoosh' },
        { at: 3.05, sfx: 'whoosh' },
        { at: 4.4, sfx: 'whoosh' },
        { at: 5.35, sfx: 'tap' },
      ],
    })
  })(),

  // 他的頭去玩了！——頭自己笑嘻嘻地從右邊滾進來，在他前面停下來跳兩下；身體伸手要抓，頭從他腳前面滾過去、跳出畫面；
  // 身體嚇一跳轉身——頭已經不見了，左看右看，攤手（W2）
  where: (() => {
    const IN = headGround(160)
    const STOP = headGround(114)
    const PASS = headGround(48)
    /** 從畫面左緣探出半顆頭（NEAR 的左緣約 x 36） */
    const PEEK = headGround(41)
    const PEEK_OUT = headGround(24)
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [...DECO, gol('headless'), head(STOP, 'laugh', { hidden: true })],
      moves: [
        // 滾進來
        { at: 0.15, actor: 'head', do: 'enter', from: IN, dur: 0.8, ease: 'out' },
        { at: 0.15, actor: 'head', do: 'rotateTo', amount: rollDeg(160 - 114), dur: 0.8, ease: 'out' },
        { at: 0.3, actor: 'mush', do: 'hop', amount: 2, dur: 0.2 },
        // 停在他前面、跳兩下：笑嘻嘻
        { at: 1.05, actor: 'head', do: 'hop', amount: 4, dur: 0.3 },
        { at: 1.4, actor: 'head', do: 'hop', amount: 4, dur: 0.3 },
        // 身體伸手要抓
        { at: 1.3, actor: 'gol', do: 'flip' },
        gs(1.3, 'grope'),
        { at: 1.4, actor: 'gol', do: 'moveTo', to: { x: 102, y: G }, dur: 0.6 },
        // 頭從他腳前面滾過去
        { at: 1.9, actor: 'head', do: 'moveTo', to: PASS, dur: 1.1, ease: 'inOut' },
        { at: 1.9, actor: 'head', do: 'rotateTo', amount: rollDeg(114 - 48), dur: 1.1, ease: 'inOut' },
        { at: 3.05, actor: 'head', do: 'hop', amount: 5, dur: 0.3 },
        { at: 3.4, actor: 'head', do: 'moveTo', to: headGround(-14), arc: 8, dur: 0.6, ease: 'in' },
        { at: 3.4, actor: 'head', do: 'spin', times: -1, dur: 0.6 },
        { at: 4.05, actor: 'head', do: 'vanish', dur: 0.05 },
        // 嚇一跳轉身——不見了
        gs(2.3, 'nohead-shock'),
        { at: 2.3, actor: 'gol', do: 'hop', amount: 5, dur: 0.3 },
        { at: 2.75, actor: 'gol', do: 'flip' },
        gs(2.75, 'grope'),
        { at: 2.8, actor: 'gol', do: 'moveTo', to: { x: 94, y: G }, dur: 0.5 },
        { at: 3.5, actor: 'gol', do: 'flip' },
        { at: 3.5, actor: 'gol', do: 'moveTo', to: { x: 98, y: G }, dur: 0.35 },
        { at: 4.0, actor: 'gol', do: 'flip' },
        // 攤手
        gs(4.1, 'shrug'),
        { at: 4.15, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.35 },
        // 轉過去往另一邊找
        { at: 4.55, actor: 'gol', do: 'flip' },
        gs(4.55, 'grope'),
        { at: 4.6, actor: 'gol', do: 'moveTo', to: { x: 100, y: G }, dur: 0.45 },
        // 頭從畫面左邊探出半顆偷笑，又縮回去
        { at: 4.75, actor: 'head', do: 'moveTo', to: PEEK_OUT, dur: 0.01 },
        { at: 4.8, actor: 'head', do: 'pop', dur: 0.05 },
        { at: 4.8, actor: 'head', do: 'moveTo', to: PEEK, dur: 0.25, ease: 'out' },
        { at: 5.1, actor: 'head', do: 'hop', amount: 2, dur: 0.2 },
        { at: 5.4, actor: 'head', do: 'moveTo', to: PEEK_OUT, dur: 0.2, ease: 'in' },
        { at: 5.6, actor: 'head', do: 'vanish', dur: 0.03 },
        // 猛轉身——沒人
        { at: 5.5, actor: 'gol', do: 'flip' },
        gs(5.5, 'nohead-shock'),
        { at: 5.5, actor: 'gol', do: 'hop', amount: 4, dur: 0.3 },
        // 再攤手，回原地
        gs(6.0, 'shrug'),
        { at: 6.0, actor: 'gol', do: 'moveTo', to: { x: BX, y: G }, dur: 0.3 },
        { at: 6.45, actor: 'gol', do: 'tilt', amount: -7, dur: 0.35 },
      ],
      fx: [
        { at: 1.05, kind: 'burst', ...STOP, emoji: '🎵', n: 3, dy: -6, dur: 0.6 },
        { at: 1.45, kind: 'pop', x: STOP.x, y: STOP.y - 11, emoji: '😆', scale: 0.9, dur: 0.6 },
        { at: 2.35, kind: 'pop', actor: 'gol', emoji: '❗', dy: 6, dur: 0.5 },
        { at: 3.1, kind: 'burst', ...PASS, emoji: '🎵', n: 3, dy: -6, dur: 0.6 },
        { at: 3.55, kind: 'sweat', actor: 'gol', dx: 8, dy: 6, dur: 0.6 },
        { at: 4.2, kind: 'pop', actor: 'gol', emoji: '❓', dy: 8, dur: 0.4 },
        { at: 4.95, kind: 'pop', x: PEEK.x + 7, y: PEEK.y - 9, emoji: '😆', scale: 0.8, dur: 0.5 },
        { at: 5.55, kind: 'pop', actor: 'gol', emoji: '❗', dy: 6, dur: 0.4 },
        { at: 6.1, kind: 'pop', actor: 'gol', emoji: '❓', dy: 8, dur: 0.7 },
      ],
      camera: [START],
      cues: [
        { at: 0.15, sfx: 'slide' },
        { at: 0.5, say: '他的頭去玩了！' },
        { at: 1.05, sfx: 'boing' },
        { at: 1.4, sfx: 'boing' },
        { at: 1.9, sfx: 'slide' },
        { at: 2.3, sfx: 'hic' },
        { at: 3.05, sfx: 'boing' },
        { at: 4.8, sfx: 'slide' },
        { at: 5.5, sfx: 'boing' },
      ],
    })
  })(),

  // 是河！蛙坐在他的頭上！——一條河啵一聲出現，頭在河裡漂、一隻青蛙坐在頭上當船，還眨眼；頭鼓起臉噴一道水柱，把青蛙噴上天，
  // 青蛙又掉回頭上；身體摸過來把頭撈起來捧在胸前，青蛙一跳跳回河裡，河不見（W3）
  'find:河': (() => {
    const RS = 54
    const RX = 50
    const FD = 14
    const FS = sizeFor(FD)
    const WINK = 0.79
    const FLOAT = seat({ x: RX, y: 70 }, HD)
    const DRIFT = { x: RX + 6, y: FLOAT.y }
    /** 頭頂（石頭的頂在頭的圖 v 0.19）：青蛙坐在這裡 */
    const onTop = (p: Vec): Vec => seat({ x: p.x + 0.5, y: p.y + (0.19 - 0.5) * HD }, FD, 1.5)
    const SX = 72
    const bob = (times: number[]): Move[] => times.flatMap((at): Move[] => ['head', 'frog'].map((actor): Move => ({ at, actor, do: 'hop', amount: -1.4, dur: 0.55 })))
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...DECO,
        { id: 'river', emoji: 'prop:river', x: RX, y: gy(RS), size: RS, hidden: true },
        gol('shrug'),
        head(FLOAT, '', { hidden: true }),
        { id: 'frog', emoji: 'prop:frog', ...onTop(FLOAT), size: FS, float: true, hidden: true },
      ],
      moves: [
        { at: 0.1, actor: 'river', do: 'pop', dur: 0.3 },
        { at: 0.25, actor: 'head', do: 'pop', dur: 0.25 },
        { at: 0.4, actor: 'frog', do: 'pop', dur: 0.25 },
        ...bob([0.7, 1.3, 1.9, 2.5]),
        // 青蛙眨眼，頭也笑了；兩個一起慢慢漂
        { at: 1.1, actor: 'frog', do: 'swap', emoji: 'prop:frog-wink' },
        { at: 1.1, actor: 'frog', do: 'scaleTo', amount: WINK, dur: 0.01 },
        hs(1.3, 'laugh'),
        { at: 1.3, actor: 'head', do: 'moveTo', to: DRIFT, dur: 1.4, ease: 'linear' },
        { at: 1.3, actor: 'frog', do: 'moveTo', to: onTop(DRIFT), dur: 1.4, ease: 'linear' },
        // 身體摸過來
        gs(1.5, 'grope'),
        { at: 1.5, actor: 'gol', do: 'moveTo', to: { x: SX, y: G }, dur: 1.0 },
        // 頭鼓起來，噴一道水柱：青蛙飛上天
        hs(2.75, ''),
        { at: 2.75, actor: 'head', do: 'squash', amount: -0.2, dur: 0.35 },
        { at: 3.1, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 3.1, actor: 'frog', do: 'scaleTo', amount: 1 / WINK, dur: 0.01 },
        { at: 3.1, actor: 'frog', do: 'moveTo', to: { x: DRIFT.x, y: 30 }, dur: 0.4, ease: 'out' },
        { at: 3.1, actor: 'frog', do: 'spin', times: 1, dur: 0.4 },
        // 又掉回頭上
        { at: 3.55, actor: 'frog', do: 'moveTo', to: onTop(DRIFT), dur: 0.35, ease: 'in' },
        { at: 3.9, actor: 'frog', do: 'swap', emoji: 'prop:frog' },
        { at: 3.9, actor: 'frog', do: 'squash', amount: 0.3, dur: 0.25 },
        { at: 3.9, actor: 'head', do: 'squash', amount: 0.2, dur: 0.25 },
        hs(3.9, 'dizzy'),
        // 撈起來捧在胸前；青蛙一跳跳回河裡
        gs(4.3, 'nohead-cradle'),
        { at: 4.35, actor: 'head', do: 'moveTo', to: cradled(SX), arc: 4, dur: 0.35 },
        { at: 4.35, actor: 'frog', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 4.35, actor: 'frog', do: 'moveTo', to: seat({ x: 30, y: 74 }, FD), arc: 10, dur: 0.5 },
        { at: 4.9, actor: 'frog', do: 'vanish', dur: 0.1 },
        hs(4.8, ''),
        ...carry(5.0, 0.7, BX, ['head'], cradled),
        { at: 5.2, actor: 'river', do: 'scaleTo', amount: 0.05, dur: 0.45, ease: 'in' },
        { at: 5.65, actor: 'river', do: 'vanish', dur: 0.05 },
        ...hopBoth(6.1, 2.5, 0.3, ['head']),
        { at: 6.5, actor: 'head', do: 'tilt', amount: 8, dur: 0.35 },
        { at: 6.75, actor: 'gol', do: 'squash', amount: 0.08, dur: 0.25 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', x: RX, y: 66, emoji: '🌊', n: 5, dur: 0.6 },
        { at: 0.3, kind: 'burst', ...FLOAT, emoji: '💦', n: 5, dur: 0.5 },
        { at: 1.15, kind: 'pop', x: DRIFT.x + 4, y: 44, emoji: '🎵', scale: 0.8, dur: 0.6 },
        { at: 1.6, kind: 'pop', actor: 'gol', emoji: '❓', dy: 6, dur: 0.7 },
        { at: 3.1, kind: 'fountain', actor: 'head', dur: 0.6 },
        { at: 3.1, kind: 'burst', x: DRIFT.x, y: DRIFT.y - 8, emoji: '💦', n: 6, dur: 0.5 },
        { at: 3.95, kind: 'dizzy', x: DRIFT.x, y: DRIFT.y - 18, dur: 0.6 },
        { at: 4.35, kind: 'burst', x: SX - 12, y: 68, emoji: '💦', n: 5, dur: 0.5 },
        { at: 4.85, kind: 'burst', x: 30, y: 70, emoji: '💦', n: 6, dur: 0.5 },
        { at: 5.3, kind: 'burst', x: RX, y: 70, emoji: '💧', n: 5, dur: 0.5 },
        { at: 6.1, kind: 'burst', ...CRADLE, emoji: '💗', n: 3, dy: -6, dur: 0.6 },
      ],
      camera: [START, frame(0.1, 0.6, LEFT), frame(5.0, 0.8, NEAR)],
      cues: [
        { at: 0.1, sfx: 'splash' },
        { at: 0.4, sfx: 'plop' },
        { at: 0.6, say: '是河！蛙坐在他的頭上！' },
        { at: 1.1, sfx: 'blip' },
        { at: 3.1, sfx: 'splash' },
        { at: 3.9, sfx: 'plop' },
        { at: 4.85, sfx: 'splash' },
        { at: 5.2, sfx: 'bubble' },
      ],
    })
  })(),

  // 是田！小豬要吃他的頭！——一塊像「田」字的田啵一聲出現，頭跟兩顆大西瓜排在田裡；小豬拿放大鏡來挑瓜，敲一顆、敲到頭——咚！好硬，
  // 張嘴一咬，喀！牙齒飛出去，頭哈哈大笑，小豬哭著逃走；身體摸過來把頭撈起來捧在胸前，田不見（W3）
  'find:田': (() => {
    const FS = 50
    const FX = 56
    const FLAT = 1.35
    const MD = 12
    const MS = sizeFor(MD)
    /** 田裡那一排：西瓜、頭、西瓜（底都在田的中線上） */
    const ROW = 71.5
    const M1 = seat({ x: FX - 17, y: ROW }, MD)
    const IN = seat({ x: FX, y: ROW }, HD)
    const M2 = seat({ x: FX + 17, y: ROW }, MD)
    const PS = 24
    const PY = gy(PS)
    const SX = 66
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [
        ...DECO,
        { id: 'field', emoji: 'prop:field', x: FX, y: gy(FS), size: FS, hidden: true },
        { id: 'm1', emoji: 'prop:watermelon', ...M1, size: MS, float: true, hidden: true },
        { id: 'm2', emoji: 'prop:watermelon', ...M2, size: MS, float: true, hidden: true },
        gol('shrug'),
        head(IN, '', { hidden: true }),
        { id: 'pig', emoji: 'hero:pig/walk', x: 30, y: PY, size: PS, flip: true, hidden: true },
        { id: 'tooth', emoji: '🦷', x: FX - 6, y: 58, size: 6, float: true, hidden: true, pivot: 'center' },
      ],
      moves: [
        { at: 0.1, actor: 'field', do: 'pop', dur: 0.3 },
        { at: 0.1, actor: 'field', do: 'stretchTo', amount: FLAT, dur: 0.01 },
        { at: 0.35, actor: 'm1', do: 'pop', dur: 0.2 },
        { at: 0.45, actor: 'head', do: 'pop', dur: 0.2 },
        { at: 0.55, actor: 'm2', do: 'pop', dur: 0.2 },
        // 小豬拿放大鏡來挑瓜
        { at: 0.7, actor: 'pig', do: 'enter', from: { x: -20, y: PY }, dur: 0.7, ease: 'out' },
        { at: 1.45, actor: 'pig', do: 'swap', emoji: 'hero:pig/think' },
        { at: 1.5, actor: 'pig', do: 'tilt', amount: 6, dur: 0.3 },
        // 敲一顆西瓜：咚咚，好瓜
        { at: 1.9, actor: 'pig', do: 'swap', emoji: 'hero:pig/reach' },
        { at: 1.95, actor: 'm1', do: 'squash', amount: 0.15, dur: 0.15 },
        { at: 2.15, actor: 'm1', do: 'squash', amount: 0.15, dur: 0.15 },
        // 走到頭前面：這一顆更圓！
        { at: 2.4, actor: 'pig', do: 'swap', emoji: 'hero:pig/drool' },
        { at: 2.4, actor: 'pig', do: 'moveTo', to: { x: 40, y: PY }, dur: 0.4 },
        { at: 2.85, actor: 'pig', do: 'swap', emoji: 'hero:pig/reach' },
        { at: 2.9, actor: 'head', do: 'shake', amount: 0.3, dur: 0.15 },
        // 張嘴一咬——喀！牙齒飛出去
        { at: 3.2, actor: 'pig', do: 'swap', emoji: 'hero:pig/eat' },
        { at: 3.2, actor: 'pig', do: 'moveTo', to: { x: 45, y: PY }, arc: 5, dur: 0.25 },
        { at: 3.45, actor: 'head', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 3.47, actor: 'tooth', do: 'pop', dur: 0.05 },
        { at: 3.5, actor: 'tooth', do: 'moveTo', to: { x: 14, y: 22 }, arc: 12, dur: 0.7, ease: 'out' },
        { at: 3.5, actor: 'tooth', do: 'spin', times: 3, dur: 0.7 },
        { at: 4.2, actor: 'tooth', do: 'vanish', dur: 0.1 },
        { at: 3.5, actor: 'pig', do: 'swap', emoji: 'hero:pig/cry' },
        { at: 3.5, actor: 'pig', do: 'moveTo', to: { x: 36, y: PY }, dur: 0.25, ease: 'out' },
        hs(3.6, 'laugh'),
        { at: 3.7, actor: 'head', do: 'hop', amount: 3, dur: 0.25 },
        { at: 4.0, actor: 'head', do: 'hop', amount: 3, dur: 0.25 },
        // 小豬哭著逃走
        { at: 4.1, actor: 'pig', do: 'swap', emoji: 'hero:pig/flee' },
        { at: 4.15, actor: 'pig', do: 'moveTo', to: { x: -22, y: PY }, dur: 0.7, ease: 'in' },
        { at: 4.9, actor: 'pig', do: 'vanish', dur: 0.05 },
        // 身體摸過來，撈起頭
        gs(3.9, 'grope'),
        { at: 3.9, actor: 'gol', do: 'moveTo', to: { x: SX, y: G }, dur: 0.7 },
        gs(4.65, 'nohead-cradle'),
        hs(4.65, ''),
        { at: 4.7, actor: 'head', do: 'moveTo', to: cradled(SX), arc: 4, dur: 0.3 },
        ...carry(5.15, 0.75, BX, ['head'], cradled),
        { at: 5.2, actor: 'm1', do: 'vanish', dur: 0.25 },
        { at: 5.25, actor: 'm2', do: 'vanish', dur: 0.25 },
        { at: 5.3, actor: 'field', do: 'scaleTo', amount: 0.05, dur: 0.4, ease: 'in' },
        { at: 5.7, actor: 'field', do: 'vanish', dur: 0.05 },
        ...hopBoth(6.15, 2.5, 0.3, ['head']),
        { at: 6.5, actor: 'head', do: 'tilt', amount: 8, dur: 0.35 },
        { at: 6.75, actor: 'gol', do: 'squash', amount: 0.08, dur: 0.25 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', x: FX, y: 66, emoji: '🌱', n: 6, dur: 0.6 },
        { at: 1.5, kind: 'pop', actor: 'pig', emoji: '🍉', dur: 0.7 },
        { at: 2.45, kind: 'pop', actor: 'pig', emoji: '😋', dur: 0.5 },
        { at: 3.47, kind: 'burst', x: FX - 6, y: 60, emoji: '💥', n: 1, dur: 0.35 },
        { at: 3.6, kind: 'burst', ...IN, emoji: '😆', n: 3, dy: -8, dur: 0.7 },
        { at: 3.7, kind: 'sweat', actor: 'pig', dur: 0.6 },
        { at: 4.25, kind: 'puff', x: 30, y: 76, dur: 0.4 },
        { at: 5.3, kind: 'burst', x: FX, y: 66, emoji: '🌱', n: 5, dur: 0.5 },
        { at: 6.15, kind: 'burst', ...CRADLE, emoji: '💗', n: 3, dy: -6, dur: 0.6 },
      ],
      camera: [START, frame(0.1, 0.6, LEFT), { at: 3.47, dur: 0.3, do: 'shake', amount: 1.2 }, frame(5.1, 0.8, NEAR)],
      cues: [
        { at: 0.1, sfx: 'poof' },
        { at: 0.5, sfx: 'plop' },
        { at: 0.7, say: '是田！小豬要吃他的頭！' },
        { at: 1.95, sfx: 'tap' },
        { at: 2.15, sfx: 'tap' },
        { at: 2.9, sfx: 'bonk' },
        { at: 3.47, sfx: 'crack' },
        { at: 4.15, sfx: 'whoosh' },
      ],
    })
  })(),

  // 是雪！他的頭在雪人上！——下起雪來，一個雪人啵一聲出現：雪人的頭是他的頭，冷得發抖、牙齒打顫；
  // 頭吸一口氣，哈啾！雪人炸開，頭彈上天，掉進摸過來的身體手裡，暈一下又笑了（W3）
  'find:雪': (() => {
    const SS = 36
    const SX0 = 52
    const SY = gy(SS)
    const CUT = 0.39
    /** 雪人被切掉頭的地方（圍巾上緣）：他的頭坐在這裡 */
    const TOP = seat({ x: SX0 - 1, y: SY + (CUT - 0.5) * SS }, HD, 1.5)
    const BX2 = 70
    return scene({
      duration: 7.1,
      bg: BG,
      actors: [
        ...DECO,
        { id: 'snowman', emoji: 'prop:snowman', x: SX0, y: SY, size: SS, half: 'bottom', cut: CUT, hidden: true },
        gol('shrug'),
        head(TOP, 'cold', { hidden: true }),
      ],
      moves: [
        { at: 0.2, actor: 'snowman', do: 'pop', dur: 0.3 },
        { at: 0.3, actor: 'head', do: 'pop', dur: 0.25 },
        // 冷得發抖、牙齒打顫
        ...[0.7, 1.4, 2.1].map((at): Move => ({ at, actor: 'head', do: 'shake', amount: 0.9, dur: 0.5 })),
        // 身體也冷到了，摸過來
        gs(0.9, 'nohead-shock'),
        { at: 0.9, actor: 'gol', do: 'shake', amount: 0.8, dur: 0.4 },
        gs(1.5, 'grope'),
        { at: 1.5, actor: 'gol', do: 'moveTo', to: { x: BX2, y: G }, dur: 1.0 },
        // 頭吸一口氣……哈啾！
        { at: 2.7, actor: 'head', do: 'squash', amount: -0.22, dur: 0.4 },
        hs(3.1, 'shock'),
        { at: 3.1, actor: 'snowman', do: 'vanish', dur: 0.15 },
        { at: 3.1, actor: 'head', do: 'moveTo', to: { x: TOP.x + 6, y: 30 }, dur: 0.4, ease: 'out' },
        { at: 3.1, actor: 'head', do: 'spin', times: 1, dur: 0.6 },
        gs(3.2, 'nohead-cradle'),
        // 掉進身體的手裡
        { at: 3.55, actor: 'head', do: 'moveTo', to: cradled(BX2), dur: 0.35, ease: 'in' },
        { at: 3.9, actor: 'head', do: 'squash', amount: 0.25, dur: 0.25 },
        { at: 3.9, actor: 'gol', do: 'squash', amount: 0.12, dur: 0.25 },
        hs(3.95, 'dizzy'),
        hs(4.7, ''),
        ...hopBoth(4.7, 2.5, 0.3, ['head']),
        ...carry(5.15, 0.75, BX, ['head'], cradled),
        ...hopBoth(6.2, 2.5, 0.3, ['head']),
        { at: 6.55, actor: 'head', do: 'tilt', amount: 8, dur: 0.35 },
        { at: 6.8, actor: 'gol', do: 'squash', amount: 0.08, dur: 0.25 },
      ],
      fx: [
        ...snow([0.1, 1.2, 2.3]),
        { at: 0.2, kind: 'burst', x: SX0, y: 62, emoji: '❄️', n: 6, dur: 0.5 },
        ...[0.8, 1.5, 2.2].map((at): Fx => ({ at, kind: 'pop', x: TOP.x + 9, y: TOP.y - 6, emoji: '🥶', scale: 0.7, dur: 0.5 })),
        { at: 1.0, kind: 'pop', actor: 'gol', emoji: '❄️', dy: 6, dur: 0.5 },
        { at: 3.1, kind: 'burst', x: SX0, y: 64, emoji: '❄️', n: 12, dur: 0.8 },
        { at: 3.1, kind: 'burst', x: SX0, y: 66, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.5 },
        { at: 3.1, kind: 'blow', actor: 'head', dy: 8, to: { x: 20, y: 52 }, dur: 0.5 },
        { at: 3.95, kind: 'dizzy', x: CRADLE.x - (BX - BX2), y: CRADLE.y - 9, dur: 0.7 },
        { at: 4.75, kind: 'burst', x: cradled(BX2).x, y: cradled(BX2).y - 6, emoji: '✨', n: 4, dur: 0.5 },
        { at: 6.2, kind: 'burst', ...CRADLE, emoji: '💗', n: 3, dy: -6, dur: 0.6 },
      ],
      camera: [START, frame(0.1, 0.6, LEFT), { at: 3.1, dur: 0.3, do: 'shake', amount: 1.4 }, frame(5.1, 0.8, NEAR)],
      cues: [
        { at: 0.2, sfx: 'poof' },
        { at: 0.6, say: '是雪！他的頭在雪人上！' },
        ...[0.75, 0.95, 1.45, 1.65, 2.15].map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 2.7, sfx: 'whoosh' },
        { at: 3.1, sfx: 'achoo' },
        { at: 3.9, sfx: 'plop' },
        { at: 4.7, sfx: 'cheer' },
      ],
    })
  })(),

  // 頭回來了！他好開心！——他把頭舉高、用力往脖子上一放，砰！一團煙——裝反了：頭在下面、腳朝天；
  // 他困惑地晃一晃，一翻身翻回來，開心跳起來、亮相、捧腹大笑
  back: (() => {
    const UP = seat(lift(), HD)
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [...DECO, gol('nohead-cradle'), head(CRADLE)],
      moves: [
        gs(0.2, 'nohead-lift'),
        { at: 0.2, actor: 'head', do: 'moveTo', to: UP, dur: 0.3, ease: 'out' },
        ...hopBoth(0.55, 2, 0.25, ['head']),
        { at: 0.85, actor: 'gol', do: 'squash', amount: -0.12, dur: 0.15 },
        // 用力一放——砰！
        gs(1.0, 'headless'),
        { at: 1.0, actor: 'head', do: 'moveTo', to: headOn('headless'), dur: 0.1, ease: 'in' },
        gs(1.12, 'upside'),
        { at: 1.12, actor: 'head', do: 'vanish', dur: 0.02 },
        { at: 1.12, actor: 'gol', do: 'squash', amount: 0.2, dur: 0.3 },
        // 裝反了：頭在下面、腳朝天，晃一晃
        { at: 1.7, actor: 'gol', do: 'tilt', amount: -8, dur: 0.35 },
        { at: 2.1, actor: 'gol', do: 'tilt', amount: 8, dur: 0.35 },
        // 一翻身翻回來
        { at: 2.55, actor: 'gol', do: 'squash', amount: 0.15, dur: 0.15 },
        { at: 2.7, actor: 'gol', do: 'hop', amount: 10, dur: 0.5 },
        { at: 2.7, actor: 'gol', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
        gs(2.95, 'happy'),
        { at: 3.2, actor: 'gol', do: 'squash', amount: 0.2, dur: 0.25 },
        // 開心：亮相、大笑
        gs(3.6, 'show'),
        gs(4.4, 'laugh'),
        { at: 4.45, actor: 'gol', do: 'shake', amount: 0.6, dur: 0.5 },
        gs(5.1, 'happy'),
        { at: 5.1, actor: 'gol', do: 'hop', amount: 5, dur: 0.35 },
        gs(5.7, 'smug'),
        { at: 6.1, actor: 'gol', do: 'tilt', amount: 5, dur: 0.4 },
      ],
      fx: [
        { at: 1.1, kind: 'burst', ...neck('headless'), emoji: 'prop:smoke', n: 1, scale: 2.6, dur: 0.45 },
        { at: 1.12, kind: 'burst', ...neck('headless'), emoji: '💥', n: 1, scale: 1.2, dur: 0.3 },
        { at: 1.6, kind: 'pop', actor: 'gol', emoji: '❓', dy: 4, dur: 0.8 },
        { at: 1.9, kind: 'sweat', actor: 'gol', dx: 10, dur: 0.6 },
        { at: 3.2, kind: 'puff', x: BX, y: 77, dur: 0.4 },
        { at: 3.65, kind: 'burst', actor: 'gol', emoji: '✨', n: 8, dy: -2, dur: 0.8 },
        { at: 4.45, kind: 'burst', actor: 'gol', emoji: '😆', n: 3, dur: 0.7 },
        { at: 5.15, kind: 'burst', actor: 'gol', emoji: '💗', n: 4, dur: 0.7 },
      ],
      camera: [START, { at: 1.12, dur: 0.35, do: 'shake', amount: 1.6 }, { at: 3.6, dur: 0.35, do: 'punch', amount: 0.07, to: { x: BX - 2, y: 50 } }],
      cues: [
        { at: 0.2, sfx: 'whoosh' },
        { at: 1.12, sfx: 'bonk' },
        { at: 1.2, sfx: 'poof' },
        { at: 1.7, sfx: 'hic' },
        { at: 2.7, sfx: 'boing' },
        { at: 3.2, say: '頭回來了！他好開心！' },
        { at: 3.6, sfx: 'cheer' },
      ],
    })
  })(),

  // 頭沒飛走，是他飛走了！——毛毛蟲又爬上他的鼻子！他僵住不敢動……還是忍不住，哈啾！這次頭沒飛走（得意亮相）……
  // 慢半拍，沒有頭的身體被噴飛出畫面，只剩一顆頭停在半空中，咚一聲掉在地上，暈完了哈哈大笑
  end: (() => {
    const HEAD = seat(on(BX, G, ...HEAD_BOTTOM.smug), HD)
    const LAND = headGround(HEAD.x)
    return scene({
      duration: 7.8,
      bg: BG,
      actors: [...DECO, gol('smug'), bug({ ...bugAt(30), hidden: true }), head(HEAD, 'shock', { hidden: true })],
      moves: [
        { at: 0.1, actor: 'gol', do: 'tilt', amount: 5, dur: 0.4 },
        // 毛毛蟲又來了
        { at: 0.1, actor: 'bug', do: 'pop', dur: 0.2 },
        ...bugClimb(0.3, 30),
        gs(0.9, 'surprised'),
        { at: 0.9, actor: 'gol', do: 'hop', amount: 3, dur: 0.25 },
        gs(1.4, 'scared'),
        { at: 1.4, actor: 'gol', do: 'shake', amount: 0.8, dur: 0.6 },
        // 趴上鼻子：癢！僵住不敢動
        gs(2.3, 'itch'),
        { at: 2.35, actor: 'gol', do: 'shake', amount: 0.7, dur: 0.4 },
        gs(2.85, 'freeze'),
        { at: 2.9, actor: 'bug', do: 'squash', amount: -0.2, dur: 0.3 },
        { at: 3.25, actor: 'bug', do: 'moveTo', to: { x: BUG_NOSE.x + 3, y: BUG_NOSE.y }, dur: 0.35 },
        // 還是忍不住……哈啾！
        gs(3.6, 'itch'),
        { at: 3.6, actor: 'gol', do: 'squash', amount: -0.2, dur: 0.4 },
        gs(4.0, 'sneeze'),
        { at: 4.0, actor: 'gol', do: 'squash', amount: 0.25, dur: 0.25 },
        { at: 4.0, actor: 'bug', do: 'moveTo', to: { x: -14, y: 44 }, arc: 10, dur: 0.7, ease: 'out' },
        { at: 4.0, actor: 'bug', do: 'spin', times: 3, dur: 0.7 },
        { at: 4.75, actor: 'bug', do: 'vanish', dur: 0.05 },
        // 頭沒飛走！得意
        gs(4.3, 'smug'),
        { at: 4.35, actor: 'gol', do: 'hop', amount: 2, dur: 0.25 },
        // ……慢半拍：身體被噴飛出畫面，頭停在半空中
        gs(5.2, 'nohead-shock'),
        { at: 5.2, actor: 'head', do: 'pop', dur: 0.02 },
        { at: 5.22, actor: 'gol', do: 'moveTo', to: { x: 190, y: -20 }, dur: 0.55, ease: 'in' },
        { at: 5.22, actor: 'gol', do: 'spin', times: 2, dur: 0.55, pivot: 'center' },
        { at: 5.25, actor: 'head', do: 'shake', amount: 0.6, dur: 0.4 },
        // 咚！掉在地上
        { at: 5.7, actor: 'head', do: 'moveTo', to: LAND, dur: 0.3, ease: 'in' },
        { at: 6.0, actor: 'head', do: 'squash', amount: 0.3, dur: 0.25 },
        hs(6.0, 'dizzy'),
        { at: 6.3, actor: 'head', do: 'tilt', amount: -10, dur: 0.4 },
        // 暈完了，哈哈大笑
        hs(6.8, 'laugh'),
        { at: 6.8, actor: 'head', do: 'hop', amount: 4, dur: 0.3 },
        { at: 7.2, actor: 'head', do: 'hop', amount: 3, dur: 0.3 },
        { at: 7.5, actor: 'head', do: 'tilt', amount: 10, dur: 0.3 },
      ],
      fx: [
        { at: 0.95, kind: 'pop', actor: 'gol', emoji: '❗', dur: 0.5 },
        { at: 1.5, kind: 'sweat', actor: 'gol', dx: 9, dur: 0.6 },
        { at: 2.9, kind: 'sweat', actor: 'gol', dx: 9, dur: 0.7 },
        { at: 4.0, kind: 'burst', ...on(BX, G, 0.2, 0.3), emoji: '💦', n: 6, dur: 0.6 },
        { at: 4.35, kind: 'burst', actor: 'gol', emoji: '✨', n: 6, dur: 0.6 },
        { at: 5.2, kind: 'burst', ...neck('nohead-shock'), emoji: '💥', n: 1, scale: 1.1, dur: 0.3 },
        { at: 5.3, kind: 'pop', x: HEAD.x + 9, y: HEAD.y - 8, emoji: '❗', scale: 0.9, dur: 0.4 },
        { at: 5.75, kind: 'pop', x: 150, y: 22, emoji: '🌟', scale: 1.3, dur: 0.5 },
        { at: 6.0, kind: 'puff', x: LAND.x, y: 77, dur: 0.5 },
        { at: 6.05, kind: 'dizzy', x: LAND.x, y: LAND.y - 10, dur: 0.7 },
        { at: 6.85, kind: 'burst', x: LAND.x, y: LAND.y - 4, emoji: '😆', n: 3, dy: -6, dur: 0.7 },
      ],
      camera: [
        START,
        { at: 4.0, dur: 0.35, do: 'shake', amount: 1.6 },
        // 身體飛走以後推近那顆頭
        frame(5.9, 0.6, { z: 2.3, c: { x: LAND.x, y: 66 } }),
        { at: 6.0, dur: 0.3, do: 'shake', amount: 1.2 },
      ],
      cues: [
        { at: 0.3, sfx: 'slide' },
        { at: 0.9, sfx: 'boing' },
        { at: 2.3, sfx: 'blip' },
        { at: 3.6, sfx: 'whoosh' },
        { at: 4.0, sfx: 'achoo' },
        { at: 4.3, say: '頭沒飛走，是他飛走了！' },
        { at: 5.22, sfx: 'whoosh' },
        { at: 6.0, sfx: 'bonk' },
        { at: 6.8, sfx: 'cheer' },
      ],
    })
  })(),
}

export default scenes
