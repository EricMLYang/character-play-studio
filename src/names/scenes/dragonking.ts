// 演的是本尊：民間傳說裡住在東海龍宮、管海的海龍王——他一跺腳，海就起浪。造型照傳說自己畫（hero:dragonking：龍頭人身的 Q 版老龍王、金色鹿角、兩條捲捲的白龍鬚、金冠鑲大珍珠、大紅金邊龍袍），不照任何改編作品。
import type { Camera, Cue, Fx, Move, Vec } from '../../anim/clip'
import { scene } from '../../story/scene'

// 主軸笑點（一句話）：愛面子的海龍王在蝦兵蟹兵面前耍威風，一跺腳，後面的海就捲起一道浪撲向兩個兵。
// 同一個「抬腳 → 咚！跺下去 → 浪從兩個兵背後捲起來，嘩！」做三次，浪一次比一次大：
// 第一次小浪只濺濕他們的腳，兩個兵跳一下、乖乖站好，龍王得意地捻鬍鬚；
// 第二次大浪把兩個兵沖得翻跟斗，龍王捧著大肚子哈哈笑；
// 第三次前停一拍：兩個兵抱在一起發抖，龍王更得意——跳到半空、用全身的力氣跺下去，砰！
// 反轉：跺得太用力，頭上的金冠被震飛了。一道比天還高的大浪站起來、浪頭捲到蟹兵頭上……金冠剛好「叮」地落在蟹兵頭上，
// 鏡頭跟著金冠推到蟹兵那邊：金冠「咚」地戴上 → 蟹兵嚇得兩隻螯舉高 → 大浪像被喊住一樣急煞、整道浪往前彎腰鞠躬 →
// 蟹兵試著螯一揮，浪乖乖退回海裡（海只聽金冠的）。鏡頭切回龍王：一摸頭——光禿禿的！抱著頭、臉紅得要命，兩個兵摀嘴偷笑。蟹兵把金冠丟回來，他跳起來接住戴好，
// 馬上挺起大肚子擺回威風亮相，這次海乖乖在他背後捲起一道浪：「海龍王」。
//
// 五拍：① 0～0.8 秒 大搖大擺走出來、捻鬍鬚 ② 1.0～2.6 第一次（小浪）③ 2.7～4.4 第二次（大浪、翻跟斗）
// ④ 4.4～8.4 停一拍、全力一跺、金冠飛掉；鏡頭推到蟹兵：戴上金冠、浪急煞鞠躬、退回去 ⑤ 8.4～11.8 摸頭光禿禿、接回金冠、亮相唸名字
const S = 40 // 海龍王的 size（refFill 0.94：站姿高約 0.86 × size；頭上的冠和角佔掉一點，所以大一號）
const KX = 106 // 他站的地方（海面上）
const G = 77 - 0.42 * S
const SH = 30 // 蝦兵（戲份多，要有龍王的一半多高）
const CR = 30 // 蟹兵
const SHG = 77 - 0.42 * SH
const CRG = 77 - 0.42 * CR
const SHX = 64, CRX = 42 // 兩個兵一開始站的地方（面向右邊的龍王）
const SHX2 = 70, CRX2 = 48 // 第二次被沖過來的地方
const WX = 24 // 浪從兩個兵背後捲起來的地方
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: (z * c.x - MID.x) / (z - 1), y: (z * c.y - MID.y) / (z - 1) })
/** 龍王圖上的一點（u、v 是 512 畫布上的比例）換成舞台座標 */
const on = (x: number, u: number, v: number): Vec => ({ x: x + (u - 0.5) * S, y: 77 + (v - 0.92) * S })
const CS = 8.5 // 金冠（跟他頭上的一樣大）
/** 金冠戴在蟹兵（嚇到、兩螯舉高那張，翻面朝右）頭盔上 */
const CRAB_HEAD = (x: number): Vec => ({ x: x - 0.04 * CR, y: CRG - 0.47 * CR })
const KING_HEAD = on(KX, 0.47, 0.15) // 他頭上金冠的位置
const W3 = 74 // 第三次的大浪
const W1 = 28, W2 = 42 // 第一、二次的浪（要比兩個兵高，看得到浪頭）

/**
 * 主軸：抬腳 → 咚！跺下去 → 浪從兩個兵背後捲起來 → 嘩！打在兩個兵身上。k 是第幾次（0、1），越後面抬越久、浪越大。
 * at 是跺下去那一刻，回傳浪打到兵的那一刻 hit。
 */
function stomp(at: number, k: number, wave: string, splash: string, size: number) {
  const charge = 0.4 + 0.1 * k
  const HIT = at + 0.55
  const sx = (CRX + SHX) / 2 + 8 * k
  const moves: Move[] = [
    { at: at - charge, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/windup' },
    { at: at - charge + 0.05, actor: 'dk', do: 'squash', amount: -(0.06 + 0.04 * k), dur: charge - 0.05 },
    { at, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/stomp' },
    { at, actor: 'dk', do: 'squash', amount: 0.14 + 0.06 * k, dur: 0.22 },
    // 浪從兩個兵背後捲起來、往右撲
    { at: at + 0.1, actor: wave, do: 'pop', dur: 0.25 },
    { at: at + 0.15, actor: wave, do: 'moveTo', to: { x: WX + 6 + 6 * k, y: 77 - 0.42 * size }, dur: HIT - at - 0.15, ease: 'in' },
    { at: HIT, actor: wave, do: 'vanish', dur: 0.12 },
    // 嘩！
    { at: HIT, actor: splash, do: 'pop', dur: 0.15 },
    { at: HIT + 0.45 + 0.1 * k, actor: splash, do: 'vanish', dur: 0.2 },
  ]
  if (k >= 1) moves.push({ at: at - charge + 0.1, actor: 'dk', do: 'shake', amount: 0.4, dur: charge - 0.12 })
  const fx: Fx[] = [
    { at, kind: 'puff', actor: 'dk', n: 5 + 2 * k, dur: 0.4 },
    { at: at + 0.02, kind: 'burst', x: KX - 4, y: 76, emoji: '💦', n: 4, dur: 0.4, scale: 0.7 },
    { at: HIT + 0.02, kind: 'burst', x: sx, y: 60 - 6 * k, emoji: '💦', n: 5 + 3 * k, dur: 0.5, scale: 0.9 + 0.3 * k },
  ]
  const camera: Camera[] = [
    { at, dur: 0.25, do: 'shake', amount: 0.6 + 0.4 * k },
    { at: HIT, dur: 0.3, do: 'punch', amount: 0.04 + 0.03 * k, to: { x: sx, y: 62 } },
  ]
  const cues: Cue[] = [
    { at: at - charge, sfx: 'whoosh' },
    { at, sfx: 'bonk' },
    { at: at + 0.12, sfx: 'rumble' },
    { at: HIT, sfx: 'splash' },
  ]
  return { moves, fx, camera, cues, hit: HIT, sx }
}

// ① 出場
const STROKE0 = 0.75
// ② 第一次
const S1 = 1.45
const s1 = stomp(S1, 0, 'w1', 'sp1', W1)
// ③ 第二次
const S2 = 3.2
const s2 = stomp(S2, 1, 'w2', 'sp2', W2)
// ④ 停一拍、全力一跺
const HUG = s2.hit + 0.7
const WIND3 = HUG + 0.4
const LEAP = WIND3 + 0.45
const THUD = LEAP + 0.55
const RISE = THUD + 0.12 // 大浪站起來
const GAPE = THUD + 0.35
const LAND = THUD + 0.8 // 金冠咚地戴在蟹兵頭上
const SCARE = LAND + 0.2 // 蟹兵嚇得兩螯舉高
const STOP = LAND + 0.5 // 大浪急煞
const BOW = STOP + 0.12 // 整道浪往前彎腰鞠躬
const SHOO = STOP + 0.5 // 蟹兵試著螯一揮
const BACK = STOP + 0.7 // 浪乖乖退回海裡
const GONE = BACK + 0.5
// ⑤ 切回龍王：摸頭 → 光禿禿 → 抱頭好丟臉 → 接回金冠 → 亮相
const CUT = GONE
const TOUCH = CUT + 0.2
const BALD = CUT + 0.5
const GIGGLE = BALD + 0.3
const TOSS = GIGGLE + 0.65
const SHOW = TOSS + 0.45
const CROWN_FROM = on(KX, 0.52, 0.2) // thud 的頭頂（金冠原本戴的地方）

export default scene({
  duration: SHOW + 1.55,
  bg: { top: '#3B2F86', bottom: '#FFA36A', floor: '#2A3F8F', scenery: 'sea' },
  actors: [
    { id: 'isle', emoji: '🪨', x: 150, y: 77 - 0.42 * 16, size: 16 },
    { id: 'palm', emoji: '🌴', x: 152, y: 77 - 0.42 * 30 - 6, size: 30 },
    // 亮相時在他背後捲起來的浪（畫在他後面）
    { id: 'w4', emoji: 'prop:dk-wave', x: KX + 26, y: 77 - 0.42 * 44, size: 44, hidden: true },
    { id: 'w1', emoji: 'prop:dk-wave', x: WX, y: 77 - 0.42 * W1, size: W1, hidden: true },
    { id: 'w2', emoji: 'prop:dk-wave', x: WX, y: 77 - 0.42 * W2, size: W2, hidden: true },
    { id: 'w3', emoji: 'prop:dk-wave', x: WX + 2, y: 77 - 0.42 * W3, size: W3, hidden: true },
    { id: 'cr', emoji: 'prop:crab-guard', x: CRX, y: CRG, size: CR, flip: true },
    { id: 'sh', emoji: 'prop:shrimp-guard', x: SHX, y: SHG, size: SH, flip: true },
    { id: 'sp1', emoji: 'prop:splash', x: s1.sx, y: 77 - 0.42 * 26, size: 26, hidden: true },
    { id: 'sp2', emoji: 'prop:splash', x: s2.sx, y: 77 - 0.42 * 36, size: 36, hidden: true },
    { id: 'dk', emoji: 'hero:dragonking/walk', x: 140, y: G, size: S },
    { id: 'crown', emoji: 'prop:dk-crown', x: CROWN_FROM.x, y: CROWN_FROM.y, size: CS, hidden: true, float: true, pivot: 'center' },
  ],
  moves: [
    // ① 大搖大擺走出來，兩個兵敬禮；他得意地捻鬍鬚
    { at: 0, actor: 'dk', do: 'moveTo', to: { x: KX, y: G }, dur: 0.7, ease: 'out' },
    { at: 0.5, actor: 'sh', do: 'hop', amount: 2, dur: 0.2 },
    { at: 0.6, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 },
    { at: STROKE0, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/stroke' },
    { at: STROKE0 + 0.3, actor: 'dk', do: 'tilt', amount: -5, dur: 0.4 },

    // ② 第一次：小浪濺濕腳，兩個兵跳一下又乖乖站好；他捻鬍鬚
    ...s1.moves,
    { at: s1.hit, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard-scared' },
    { at: s1.hit, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard-scared' },
    { at: s1.hit, actor: 'cr', do: 'hop', amount: 4, dur: 0.3 },
    { at: s1.hit + 0.05, actor: 'sh', do: 'hop', amount: 5, dur: 0.3 },
    { at: s1.hit + 0.5, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard' },
    { at: s1.hit + 0.5, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard' },
    { at: s1.hit + 0.55, actor: 'cr', do: 'shake', amount: 0.4, dur: 0.4 },
    { at: s1.hit + 0.55, actor: 'sh', do: 'shake', amount: 0.4, dur: 0.4 },
    { at: S1 + 0.3, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/stroke' },
    { at: S1 + 0.9, actor: 'dk', do: 'tilt', amount: -6, dur: 0.4 },
    { at: S1 + 1.35, actor: 'dk', do: 'hop', amount: 1.5, dur: 0.2 },

    // ③ 第二次：大浪把兩個兵沖得翻跟斗；他捧著大肚子哈哈笑
    ...s2.moves,
    { at: s2.hit, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard-scared' },
    { at: s2.hit, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard-scared' },
    { at: s2.hit, actor: 'cr', do: 'moveTo', to: { x: CRX2, y: CRG }, dur: 0.5, arc: 9, ease: 'out' },
    { at: s2.hit, actor: 'cr', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
    { at: s2.hit + 0.05, actor: 'sh', do: 'moveTo', to: { x: SHX2, y: SHG }, dur: 0.5, arc: 11, ease: 'out' },
    { at: s2.hit + 0.05, actor: 'sh', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
    { at: s2.hit + 0.55, actor: 'cr', do: 'shake', amount: 0.6, dur: 0.3 },
    { at: s2.hit + 0.6, actor: 'sh', do: 'shake', amount: 0.6, dur: 0.3 },
    { at: s2.hit + 0.15, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/laugh' },
    { at: s2.hit + 0.2, actor: 'dk', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: s2.hit + 0.45, actor: 'dk', do: 'hop', amount: 2.5, dur: 0.2 },

    // ④ 停一拍：兩個兵抱在一起發抖；他更得意，抬腳、跳到半空——
    { at: HUG, actor: 'cr', do: 'moveTo', to: { x: CRX2 + 1, y: CRG }, dur: 0.2 },
    { at: HUG, actor: 'sh', do: 'moveTo', to: { x: SHX2 + 1, y: SHG }, dur: 0.2 },
    { at: HUG + 0.2, actor: 'cr', do: 'shake', amount: 0.5, dur: LAND - HUG - 0.2 },
    { at: HUG + 0.2, actor: 'sh', do: 'shake', amount: 0.5, dur: GONE - HUG - 0.2 },
    { at: HUG - 0.05, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/smug' },
    { at: HUG, actor: 'dk', do: 'tilt', amount: -6, dur: 0.35 },
    { at: WIND3, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/windup' },
    { at: WIND3 + 0.05, actor: 'dk', do: 'squash', amount: -0.12, dur: 0.35 },
    { at: WIND3 + 0.05, actor: 'dk', do: 'shake', amount: 0.5, dur: 0.35 },
    { at: LEAP, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/leap' },
    { at: LEAP, actor: 'dk', do: 'hop', amount: 16, dur: THUD - LEAP },
    // 砰！金冠被震飛
    { at: THUD, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/thud' },
    { at: THUD, actor: 'dk', do: 'squash', amount: 0.2, dur: 0.25 },
    { at: THUD, actor: 'crown', do: 'pop', dur: 0.05 },
    { at: THUD + 0.01, actor: 'crown', do: 'moveTo', to: CRAB_HEAD(CRX2 + 1), dur: LAND - THUD - 0.01, arc: 26, ease: 'linear' },
    { at: THUD + 0.01, actor: 'crown', do: 'spin', times: 2, dur: LAND - THUD - 0.01 },
    { at: GAPE, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/gape' },
    { at: GAPE, actor: 'dk', do: 'hop', amount: 2, dur: 0.2 },
    { at: GAPE + 0.25, actor: 'dk', do: 'shake', amount: 0.4, dur: CUT - GAPE - 0.25 },
    // 一道比天還高的大浪站起來，浪頭捲到兩個兵頭上
    { at: RISE, actor: 'w3', do: 'pop', dur: 0.6 },
    { at: RISE + 0.6, actor: 'w3', do: 'shake', amount: 0.5, dur: STOP - RISE - 0.6 },
    { at: RISE + 0.1, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard-scared' },
    // 咚！金冠戴在蟹兵頭上
    { at: LAND, actor: 'cr', do: 'squash', amount: 0.18, dur: 0.2 },
    { at: LAND, actor: 'crown', do: 'squash', amount: 0.18, dur: 0.2 },
    // 蟹兵嚇得兩螯舉高
    { at: SCARE, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard-scared' },
    { at: SCARE, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 },
    { at: SCARE, actor: 'crown', do: 'hop', amount: 3, dur: 0.25 },
    { at: SCARE + 0.05, actor: 'sh', do: 'hop', amount: 2, dur: 0.2 },
    // 大浪像被喊住一樣急煞：先往後一縮，整道浪往前彎腰鞠躬
    { at: STOP, actor: 'w3', do: 'rotateTo', amount: -6, dur: 0.12, ease: 'out' },
    { at: STOP, actor: 'w3', do: 'squash', amount: -0.1, dur: 0.12 },
    { at: BOW, actor: 'w3', do: 'rotateTo', amount: 46, dur: 0.22, ease: 'back' },
    { at: BOW + 0.22, actor: 'w3', do: 'shake', amount: 0.3, dur: BACK - BOW - 0.22 },
    { at: BOW + 0.1, actor: 'sh', do: 'tilt', amount: -10, dur: 0.3 },
    // 蟹兵試著螯一揮——浪乖乖往後退走
    { at: SHOO, actor: 'cr', do: 'tilt', amount: 16, dur: 0.3 },
    { at: SHOO, actor: 'cr', do: 'hop', amount: 2, dur: 0.2 },
    { at: SHOO, actor: 'crown', do: 'hop', amount: 2, dur: 0.2 },
    { at: BACK, actor: 'w3', do: 'rotateTo', amount: -24, dur: 0.25, ease: 'out' },
    { at: BACK + 0.05, actor: 'w3', do: 'moveTo', to: { x: WX - 46, y: 77 - 0.42 * W3 + 22 }, dur: GONE - BACK - 0.05, ease: 'in' },
    { at: GONE - 0.05, actor: 'w3', do: 'vanish', dur: 0.1 },
    { at: BACK + 0.2, actor: 'sh', do: 'hop', amount: 2.5, dur: 0.22 },

    // ⑤ 鏡頭切回龍王：一摸頭——光禿禿的！抱著頭好丟臉，兩個兵摀嘴偷笑
    { at: CUT + 0.02, actor: 'dk', do: 'tilt', amount: -6, dur: 0.2 },
    { at: TOUCH, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/catch' },
    { at: TOUCH, actor: 'dk', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: BALD, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/bald' },
    { at: BALD, actor: 'dk', do: 'hop', amount: 2.5, dur: 0.2 },
    { at: BALD + 0.25, actor: 'dk', do: 'shake', amount: 0.5, dur: TOSS - BALD - 0.4 },
    { at: GIGGLE, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard-giggle' },
    { at: GIGGLE + 0.1, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard-giggle' },
    { at: GIGGLE + 0.1, actor: 'crown', do: 'moveTo', to: { x: CRX2 + 1, y: CRG - 0.34 * CR }, dur: 0.05 },
    { at: GIGGLE + 0.2, actor: 'sh', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: GIGGLE + 0.45, actor: 'sh', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: GIGGLE + 0.3, actor: 'cr', do: 'hop', amount: 1.5, dur: 0.18 },
    { at: GIGGLE + 0.3, actor: 'crown', do: 'hop', amount: 1.5, dur: 0.18 },
    // 蟹兵把金冠丟回來，他跳起來接住
    { at: TOSS - 0.1, actor: 'cr', do: 'swap', emoji: 'prop:crab-guard' },
    { at: TOSS, actor: 'crown', do: 'moveTo', to: KING_HEAD, dur: SHOW - TOSS, arc: 14, ease: 'linear' },
    { at: TOSS, actor: 'crown', do: 'spin', times: 1, dur: SHOW - TOSS },
    { at: TOSS - 0.05, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/catch' },
    { at: TOSS, actor: 'dk', do: 'hop', amount: 3, dur: 0.3 },
    { at: TOSS + 0.1, actor: 'sh', do: 'swap', emoji: 'prop:shrimp-guard' },
    { at: TOSS + 0.1, actor: 'cr', do: 'moveTo', to: { x: CRX2 + 4, y: CRG }, dur: 0.3 },
    // 戴好，挺起大肚子亮相：這次海乖乖在他背後捲起一道浪
    { at: SHOW, actor: 'crown', do: 'vanish', dur: 0.03 },
    { at: SHOW, actor: 'dk', do: 'swap', emoji: 'hero:dragonking/show' },
    { at: SHOW, actor: 'dk', do: 'scaleTo', amount: 1.1, dur: 0.3, ease: 'back' },
    { at: SHOW + 0.05, actor: 'w4', do: 'pop', dur: 0.4 },
    { at: SHOW + 0.6, actor: 'w4', do: 'shake', amount: 0.3, dur: 1.0 },
    { at: SHOW + 0.15, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 0.3, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 0.75, actor: 'dk', do: 'hop', amount: 2, dur: 0.25 },
    { at: SHOW + 0.9, actor: 'sh', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 1.05, actor: 'cr', do: 'hop', amount: 3, dur: 0.25 },
    { at: SHOW + 1.3, actor: 'dk', do: 'tilt', amount: -4, dur: 0.3 },
    { at: SHOW + 1.4, actor: 'sh', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: SHOW + 1.5, actor: 'cr', do: 'hop', amount: 2.5, dur: 0.22 },
    { at: SHOW + 1.55, actor: 'w4', do: 'squash', amount: -0.06, dur: 0.1 },
  ],
  fx: [
    { at: 0.05, kind: 'puff', actor: 'dk', n: 4, dur: 0.4 },
    { at: STROKE0 + 0.05, kind: 'burst', actor: 'dk', emoji: '✨', n: 3, dy: -14, dur: 0.5, scale: 0.8 },
    ...s1.fx,
    { at: s1.hit + 0.5, kind: 'burst', x: (CRX + SHX) / 2, y: 64, emoji: '💧', n: 4, dur: 0.5, scale: 0.6 },
    ...s2.fx,
    { at: s2.hit + 0.55, kind: 'burst', x: (CRX2 + SHX2) / 2, y: 62, emoji: '💧', n: 5, dur: 0.5, scale: 0.7 },
    { at: HUG + 0.2, kind: 'sweat', actor: 'sh', dur: 0.6 },
    // 砰！
    { at: THUD, kind: 'puff', actor: 'dk', n: 10, dur: 0.6 },
    { at: THUD + 0.02, kind: 'burst', x: KX, y: 76, emoji: '💦', n: 8, dur: 0.5, scale: 1.2 },
    { at: THUD, kind: 'burst', x: CROWN_FROM.x, y: CROWN_FROM.y, emoji: '💥', n: 1, dur: 0.3, scale: 0.8 },
    { at: RISE + 0.1, kind: 'burst', x: WX + 18, y: 40, emoji: '💦', n: 6, dur: 0.6, scale: 1.2 },
    { at: LAND, kind: 'burst', x: CRX2 + 1, y: CRG - 0.6 * CR, emoji: '✨', n: 5, dy: -2, dur: 0.5, scale: 0.8 },
    { at: BACK + 0.1, kind: 'burst', x: WX + 8, y: 66, emoji: '💦', n: 5, dur: 0.5, scale: 1 },
    { at: SCARE, kind: 'sweat', actor: 'cr', dur: 0.6 },
    { at: TOUCH + 0.1, kind: 'burst', actor: 'dk', emoji: '❗', n: 1, dy: -9, dur: 0.4, scale: 1 },
    { at: BALD + 0.1, kind: 'sweat', actor: 'dk', dur: 0.7 },
    // 亮相：星星和彩帶往上噴（不蓋到臉）
    { at: SHOW, kind: 'burst', actor: 'dk', emoji: '✨', n: 9, dy: -16, dur: 0.9, scale: 1.3 },
    { at: SHOW + 0.35, kind: 'burst', actor: 'dk', emoji: '🎉', n: 6, dy: -18, dur: 0.9, scale: 1.2 },
    { at: SHOW + 0.1, kind: 'burst', x: KX + 26, y: 40, emoji: '💦', n: 5, dur: 0.6, scale: 1 },
  ],
  camera: [
    { at: -0.3, dur: 0, do: 'zoom', amount: 1.35, to: aim({ x: 80, y: 52 }, 1.35) },
    ...s1.camera,
    ...s2.camera,
    // 停一拍：推近一點看他蓄力
    { at: HUG, dur: 0.5, do: 'zoom', amount: 1.45, to: aim({ x: 86, y: 52 }, 1.45) },
    // 砰！鏡頭跟著飛出去的金冠推到蟹兵那邊（定在兩個兵和大浪的下緣）
    { at: THUD, dur: 0.45, do: 'shake', amount: 2 },
    { at: THUD + 0.12, dur: 0.6, do: 'zoom', amount: 1.35, to: aim({ x: 62, y: 52 }, 1.35) },
    { at: RISE + 0.3, dur: 0.3, do: 'shake', amount: 0.6 },
    { at: LAND, dur: 0.3, do: 'punch', amount: 0.12, to: { x: CRX2 + 1, y: 56 } },
    { at: LAND, dur: 0.3, do: 'shake', amount: 1 },
    { at: STOP, dur: 0.2, do: 'shake', amount: 0.8 },
    // 切回龍王：摸頭、光禿禿
    { at: CUT, dur: 0, do: 'zoom', amount: 1.5, to: aim({ x: 86, y: 52 }, 1.5) },
    { at: BALD, dur: 0.3, do: 'punch', amount: 0.06, to: { x: KX, y: 50 } },
    // 亮相
    { at: SHOW, dur: 0.4, do: 'zoom', amount: 1.5, to: aim({ x: 87, y: 50 }, 1.5) },
    { at: SHOW, dur: 0.3, do: 'shake', amount: 0.8 },
    { at: SHOW, dur: 0.3, do: 'punch', amount: 0.05, to: { x: KX, y: 50 } },
  ],
  lights: [
    { at: THUD, dur: 0.05, level: -0.3 },
    { at: THUD + 0.05, dur: 0.35, level: 0 },
    // 大浪站起來：天色暗一下
    { at: RISE, dur: 0.4, level: 0.25 },
    { at: BACK, dur: 0.5, level: 0 },
  ],
  cues: [
    { at: 0.05, sfx: 'tap' },
    { at: 0.5, sfx: 'clink' },
    { at: STROKE0, sfx: 'blip' },
    ...s1.cues,
    ...s2.cues,
    { at: s2.hit + 0.2, sfx: 'hic' },
    { at: WIND3, sfx: 'whoosh' },
    { at: LEAP, sfx: 'boing' },
    { at: THUD, sfx: 'bonk' },
    { at: THUD + 0.02, sfx: 'rumble' },
    { at: THUD + 0.05, sfx: 'boing' },
    { at: RISE, sfx: 'whoosh' },
    { at: LAND, sfx: 'clink' },
    { at: SCARE, sfx: 'hic' },
    { at: STOP, sfx: 'boing' },
    { at: SHOO, sfx: 'whoosh' },
    { at: BACK, sfx: 'slide' },
    { at: TOUCH, sfx: 'tap' },
    { at: BALD, sfx: 'blip' },
    { at: GIGGLE, sfx: 'hic' },
    { at: TOSS, sfx: 'whoosh' },
    { at: SHOW, sfx: 'clink' },
    { at: SHOW + 0.05, sfx: 'splash' },
    { at: SHOW + 0.15, say: '海龍王' },
    { at: SHOW + 0.6, sfx: 'cheer' },
  ],
})
