import { scene } from '../scene'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 他叫花生：浣熊花生（hero:raccoon）的名字一直被叫錯，而且叫錯的那個字會真的發生在他身上。每錯一次，他就更無奈一級：
// 大家好：花生從右邊走進來揮手，頭上一個花生泡泡（他的名字）；小豬從左邊走過來（W1）。
// 小豬叫他花傘（客氣）：一把花傘啵一聲在他頭上撐開，風一吹把他帶上天，傘飛走、他一屁股摔下來；爬起來伸手比「等一下」、頭上花生泡泡，再鞠一個躬（回到 W1）。
// 小豬叫他花瓜（客氣）：一顆開花的大西瓜從天上砸在他頭上，他頂著西瓜搖搖晃晃，西瓜滾走；一樣伸手、花生泡泡、鞠躬（回到 W1）。
// 是花生，花生（嘆氣→垮掉）：他再比一次「是花生」，鼓起臉嘆一大口氣，腰彎下去，整隻攤平在地上；小鼠和兔子走過來（W2）。
// 大家都叫他花＿（攤平，連動都不動）：W2 是他攤在地上、三個人站在左邊。
//   花星：兔子一叫，開花的星星砸在他背上，還在他背上開心地彈跳，他只翻一個白眼；星星飛回天上。
//   花蛇：小鼠一叫，花花的蛇溜過來把他纏住抱起來、一直親，他軟趴趴地掛著；蛇放開，他又啪一聲攤回地上，蛇溜走。
//   花車：小豬一叫，開滿花的小汽車從右邊開過來，從他身上壓過去（他被壓得更扁），再衝向左邊三個人，大家跳起來閃；他又鼓回來。
// 他大叫（爆發）：攤平的他氣到發抖，跳起來跺腳，整隻變大，大叫「是花生！」，三個人被吹倒。
// 好！大家叫他花生（回馬槍）：三個人爬起來一起叫「花生！」——花生兩個字也演出來，一大堆花生從天上掉下來，把他埋到只剩一顆頭。
// 花生吃花生（放棄）：他左看右看、嘆一口氣，拿起一顆花生吃，越吃越開心，坐到花生堆上面摸肚子；小豬看了流口水。
//
// 站位（接戲靠這幾個數字）：花生 x 106、size 28（主角圖朝左，看著左邊的人）。小豬 x 68、小鼠 x 49、兔子 x 30，size 24、flip 朝右。
// 鏡頭：前兩頁（只有小豬）停在 NEAR，「是花生，花生」小鼠兔子進來時拉到 WIDE，之後都停在 WIDE。
type Cam = NonNullable<Clip['camera']>[number]
type Fx = NonNullable<Clip['fx']>[number]
const BG = { top: '#9FD8F2', bottom: '#E9F7EF', floor: '#A3CF72', scenery: 'forest' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)

// —— 花生
const R = 28
const RX = 106
const RY = gy(R)
const rc = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'rac', emoji: `hero:raccoon/${pose}`, x: RX, y: RY, size: R, ...more })
const rs = (at: number, pose: string): Move => ({ at, actor: 'rac', do: 'swap', emoji: `hero:raccoon/${pose}` })
/** 攤平時頭的位置（攤平的圖很矮，頭上的效果不能用角色的頭頂，會飄在半空中） */
const FLAT_HEAD: Vec = { x: RX - 11, y: 65 }

// —— 叫錯名字的三個人
const C = 24
const CY = gy(C)
const PX = 68
const MX = 49
const BX = 30
const caller = (id: 'pig' | 'mouse' | 'bunny', x: number, pose = 'idle', more: Partial<Actor> = {}): Actor =>
  ({ id, emoji: `hero:${id}/${pose}`, x, y: CY, size: C, flip: true, ...more })
const cs = (id: string, at: number, pose: string): Move => ({ at, actor: id, do: 'swap', emoji: `hero:${id}/${pose}` })
const crowd = (): Actor[] => [caller('bunny', BX), caller('mouse', MX), caller('pig', PX)]
/** 叫他：揮手、跳一下、頭上一個大聲公 */
const shout = (id: string, at: number): { moves: Move[]; fx: Fx[] } => ({
  moves: [cs(id, at, 'wave'), { at, actor: id, do: 'hop', amount: 4, dur: 0.3 }],
  fx: [{ at, kind: 'pop', actor: id, emoji: '📣', dx: 6, dur: 0.9 }],
})
/** 客氣地糾正：伸手比「等一下」、頭上花生泡泡、鞠一個躬，再站好 */
const polite = (at: number): { moves: Move[]; fx: Fx[] } => ({
  moves: [rs(at, 'wait'), rs(at + 1.0, 'bow'), rs(at + 1.6, 'idle')],
  fx: [{ at: at + 0.05, kind: 'bubble', actor: 'rac', emoji: '🥜', scale: 1.5, dur: 1.0 }],
})

const zoom = (at: number, dur: number, amount: number, x: number, y: number): Cam => ({ at, dur, do: 'zoom', amount, to: { x, y } })
const NEAR = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.5, 89, 50)
const WIDE = (at: number, dur = 0.5): Cam => zoom(at, dur, 1.25, 78, 50)
const nearFrame = (duration: number): Cam[] => [NEAR(-0.3, 0.01), NEAR(duration - 0.8)]
const wideFrame = (duration: number): Cam[] => [WIDE(-0.3, 0.01), WIDE(duration - 0.8)]

// —— 道具
/** 花傘：撐開時握把剛好在他舉高的手上 */
const UMB: Actor = { id: 'umb', emoji: 'prop:umbrella-flower', x: RX - 2, y: 43, size: 26, float: true, hidden: true }
/** 花瓜：頂在頭上的位置 */
const MELON_ON: Vec = { x: RX - 1, y: 40 }
/** 花生堆：蓋到他的脖子 */
const PILE: Actor = { id: 'pile', emoji: 'prop:peanut-pile', x: RX, y: gy(32), size: 32 }

const scenes: Scenes = {
  // 他叫花生。大家好！——花生從右邊走進來、停下來揮手，頭上一個花生泡泡；小豬從左邊走過來（W1）
  hi: scene({
    duration: 5.4,
    bg: BG,
    actors: [caller('pig', PX, 'idle', { hidden: true }), rc('walk', { hidden: true })],
    moves: [
      { at: 0, actor: 'rac', do: 'enter', from: { x: 178, y: RY }, dur: 1.1, ease: 'out' },
      rs(1.15, 'wave'),
      { at: 1.2, actor: 'rac', do: 'hop', amount: 3, dur: 0.3 },
      { at: 1.9, actor: 'rac', do: 'tilt', amount: -6, dur: 0.5 },
      rs(2.6, 'happy'),
      { at: 2.65, actor: 'rac', do: 'hop', amount: 5, dur: 0.4 },
      { at: 3.0, actor: 'pig', do: 'enter', from: { x: -20, y: CY }, dur: 1.1, ease: 'out' },
      rs(3.4, 'idle'),
      { at: 4.2, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      cs('pig', 4.2, 'wave'),
      cs('pig', 4.9, 'idle'),
    ],
    fx: [
      { at: 1.3, kind: 'bubble', actor: 'rac', emoji: '🥜', scale: 1.6, dur: 1.6 },
      { at: 2.65, kind: 'burst', actor: 'rac', emoji: '✨', n: 6, dur: 0.6 },
      { at: 4.2, kind: 'pop', actor: 'pig', emoji: '👋', dx: 6, dur: 0.7 },
    ],
    camera: [...nearFrame(5.4)],
    cues: [
      { at: 1.2, say: '他叫花生。大家好！' },
      { at: 1.2, sfx: 'boing' },
      { at: 2.65, sfx: 'boing' },
      { at: 4.2, sfx: 'boing' },
    ],
  }),

  // 是花傘！他飛上天了！——小豬一叫，花傘在他頭上撐開，風一吹把他帶上天、晃來晃去；傘被吹走，他一屁股摔下來。
  // 爬起來客客氣氣地比「是花生」、鞠躬（回到 W1）
  'pig:傘': (() => {
    const s = shout('pig', 0.05)
    const p = polite(4.3)
    const UP = 20
    /** 跳起來抓握把的高度 */
    const GRAB = 10
    return scene({
      duration: 6.6,
      bg: BG,
      actors: [caller('pig', PX), rc(), { ...UMB, y: UMB.y - GRAB }],
      moves: [
        ...s.moves,
        // 花傘在他頭上啵一聲撐開，他跳起來抓住握把
        { at: 0.3, actor: 'umb', do: 'pop', dur: 0.3 },
        rs(0.4, 'surprised'),
        rs(0.8, 'jump'),
        { at: 0.8, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY - GRAB }, dur: 0.2, ease: 'out' },
        // 飛上去
        { at: 1.05, actor: 'rac', do: 'moveTo', to: { x: RX - 4, y: RY - UP }, dur: 0.9, ease: 'in' },
        { at: 1.05, actor: 'umb', do: 'moveTo', to: { x: RX - 6, y: UMB.y - UP }, dur: 0.9, ease: 'in' },
        // 晃來晃去
        ...[2.0, 2.5, 3.0].flatMap((at, i): Move[] => [
          { at, actor: 'rac', do: 'moveTo', to: { x: RX + (i % 2 ? -4 : 6), y: RY - UP - (i % 2 ? 1 : 3) }, dur: 0.5 },
          { at, actor: 'umb', do: 'moveTo', to: { x: RX - 2 + (i % 2 ? -4 : 6), y: UMB.y - UP - (i % 2 ? 1 : 3) }, dur: 0.5 },
          { at, actor: 'umb', do: 'tilt', amount: i % 2 ? -10 : 10, dur: 0.5 },
        ]),
        cs('pig', 0.9, 'surprised'),
        cs('pig', 2.0, 'giggle'),
        // 傘被吹走，他掉下來
        { at: 3.5, actor: 'umb', do: 'moveTo', to: { x: 175, y: -10 }, dur: 0.8, ease: 'in' },
        { at: 3.5, actor: 'umb', do: 'spin', times: 1, dur: 0.8 },
        rs(3.5, 'slip'),
        { at: 3.55, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY }, dur: 0.35, ease: 'in' },
        rs(3.9, 'fall'),
        { at: 3.9, actor: 'rac', do: 'shake', amount: 0.6, dur: 0.3 },
        ...p.moves,
        cs('pig', 4.4, 'surprised'),
        cs('pig', 5.3, 'bow'),
        cs('pig', 5.95, 'idle'),
      ],
      fx: [
        ...s.fx,
        { at: 0.3, kind: 'burst', x: RX - 4, y: 32, emoji: '🌼', n: 6, dur: 0.6 },
        { at: 0.4, kind: 'pop', actor: 'rac', emoji: '❗', dx: -8, dy: 10, dur: 0.5 },
        { at: 1.1, kind: 'blow', x: 40, y: 60, to: { x: RX - 10, y: 44 }, dur: 0.6 },
        { at: 1.2, kind: 'puff', x: RX, y: 73, dur: 0.5 },
        { at: 2.2, kind: 'sweat', actor: 'rac', dx: -10, dy: 6, dur: 1.0 },
        { at: 3.5, kind: 'blow', x: 70, y: 40, to: { x: 140, y: 20 }, dur: 0.5 },
        { at: 3.95, kind: 'dizzy', actor: 'rac', dy: 10, dur: 0.8 },
        ...p.fx,
      ],
      camera: [...nearFrame(6.6), zoom(0.9, 0.6, 1.25, 92, 40), NEAR(3.6, 0.4), { at: 3.9, dur: 0.3, do: 'shake', amount: 1.2 }],
      cues: [
        { at: 0.3, sfx: 'poof' },
        { at: 1.05, sfx: 'whoosh' },
        { at: 1.3, say: '是花傘！他飛上天了！' },
        { at: 3.5, sfx: 'whoosh' },
        { at: 3.9, sfx: 'bonk' },
      ],
    })
  })(),

  // 是花瓜！瓜打到他的頭！——小豬一叫，一顆開花的大西瓜從天上砸在他頭上，他頂著西瓜搖搖晃晃，西瓜滾走。
  // 甩甩頭，客客氣氣地比「是花生」、鞠躬（回到 W1）
  'pig:瓜': (() => {
    const s = shout('pig', 0.05)
    const p = polite(3.9)
    const M = 14
    return scene({
      duration: 6.2,
      bg: BG,
      actors: [
        caller('pig', PX),
        rc(),
        { id: 'melon', emoji: 'prop:melon-flower', x: MELON_ON.x, y: -20, size: M, float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        ...s.moves,
        { at: 0.25, actor: 'melon', do: 'pop', dur: 0.05 },
        { at: 0.25, actor: 'melon', do: 'moveTo', to: MELON_ON, dur: 0.45, ease: 'in' },
        rs(0.3, 'surprised'),
        // 咚！
        { at: 0.7, actor: 'rac', do: 'squash', amount: 0.3, dur: 0.35 },
        { at: 0.7, actor: 'melon', do: 'squash', amount: 0.2, dur: 0.3 },
        rs(0.75, 'dizzy'),
        { at: 0.75, actor: 'melon', do: 'moveTo', to: { x: MELON_ON.x + 1, y: MELON_ON.y + 9 }, dur: 0.15 },
        // 頂著西瓜搖搖晃晃
        ...[1.3, 1.75, 2.2].flatMap((at, i): Move[] => [
          { at, actor: 'rac', do: 'moveTo', to: { x: RX + (i % 2 ? 3 : -3), y: RY }, dur: 0.4 },
          { at, actor: 'melon', do: 'moveTo', to: { x: MELON_ON.x + (i % 2 ? 5 : -5), y: MELON_ON.y + 9 }, dur: 0.4 },
          { at, actor: 'melon', do: 'tilt', amount: i % 2 ? 12 : -12, dur: 0.4 },
        ]),
        // 西瓜滾下來、滾走
        { at: 2.7, actor: 'melon', do: 'moveTo', to: { x: RX + 18, y: gy(M) - 1 }, arc: 5, dur: 0.4, ease: 'in' },
        { at: 3.1, actor: 'melon', do: 'moveTo', to: { x: 190, y: gy(M) - 1 }, dur: 0.8, ease: 'in' },
        { at: 2.7, actor: 'melon', do: 'rotateTo', amount: 540, dur: 1.2 },
        { at: 2.75, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY }, dur: 0.2 },
        rs(3.2, 'surprised'),
        { at: 3.25, actor: 'rac', do: 'shake', amount: 0.8, dur: 0.4 },
        ...p.moves,
        cs('pig', 0.8, 'surprised'),
        cs('pig', 1.6, 'giggle'),
        cs('pig', 4.9, 'bow'),
        cs('pig', 5.55, 'idle'),
      ],
      fx: [
        ...s.fx,
        { at: 0.7, kind: 'burst', actor: 'melon', n: 1, dur: 0.4 },
        { at: 0.75, kind: 'burst', actor: 'melon', emoji: '🌼', n: 7, dur: 0.7 },
        { at: 1.0, kind: 'dizzy', actor: 'melon', dur: 1.6 },
        { at: 2.7, kind: 'burst', x: RX + 14, y: 70, emoji: '🌼', n: 4, dur: 0.5 },
        ...p.fx,
      ],
      camera: [...nearFrame(6.2), { at: 0.7, dur: 0.35, do: 'shake', amount: 1.6 }, zoom(0.8, 0.5, 1.6, 98, 46), NEAR(3.0, 0.5)],
      cues: [
        { at: 0.25, sfx: 'whoosh' },
        { at: 0.7, sfx: 'bonk' },
        { at: 0.85, say: '是花瓜！瓜打到他的頭！' },
        { at: 2.7, sfx: 'slide' },
      ],
    })
  })(),

  // 是花生，花生。他好累。——他再比一次「是花生」，鼓起臉嘆一大口氣，腰彎下去，整隻攤平在地上；小鼠、兔子走過來（W2）
  sigh: scene({
    duration: 6.0,
    bg: BG,
    actors: [
      caller('bunny', BX, 'walk', { hidden: true }),
      caller('mouse', MX, 'walk', { hidden: true }),
      caller('pig', PX),
      rc(),
    ],
    moves: [
      rs(0.2, 'wait'),
      { at: 0.25, actor: 'rac', do: 'hop', amount: 2, dur: 0.25 },
      { at: 1.0, actor: 'rac', do: 'hop', amount: 2, dur: 0.25 },
      cs('pig', 2.0, 'surprised'),
      // 嘆一大口氣
      rs(1.7, 'blow'),
      { at: 1.7, actor: 'rac', do: 'squash', amount: -0.12, dur: 0.4 },
      rs(2.3, 'tired'),
      { at: 2.35, actor: 'rac', do: 'squash', amount: 0.12, dur: 0.6 },
      // 攤平
      { at: 3.0, actor: 'rac', do: 'tilt', amount: -12, dur: 0.3 },
      rs(3.3, 'flat'),
      { at: 3.3, actor: 'rac', do: 'squash', amount: 0.35, dur: 0.35 },
      cs('pig', 3.35, 'surprised'),
      { at: 3.4, actor: 'pig', do: 'hop', amount: 3, dur: 0.3 },
      // 小鼠、兔子走過來
      { at: 3.6, actor: 'mouse', do: 'enter', from: { x: -20, y: CY }, dur: 1.1, ease: 'out' },
      { at: 3.8, actor: 'bunny', do: 'enter', from: { x: -20, y: CY }, dur: 1.0, ease: 'out' },
      cs('mouse', 4.7, 'idle'),
      cs('bunny', 4.8, 'idle'),
      cs('pig', 4.9, 'idle'),
      { at: 5.0, actor: 'mouse', do: 'hop', amount: 2, dur: 0.25 },
      { at: 5.3, actor: 'rac', do: 'squash', amount: 0.08, dur: 0.4 },
    ],
    fx: [
      { at: 0.25, kind: 'bubble', actor: 'rac', emoji: '🥜', scale: 1.6, dur: 1.4 },
      { at: 1.95, kind: 'blow', actor: 'rac', dx: -10, dy: 8, to: { x: RX - 34, y: 66 }, dur: 0.8 },
      { at: 3.3, kind: 'puff', x: RX - 8, y: 73, dur: 0.5 },
      { at: 3.35, kind: 'puff', x: RX + 8, y: 73, dur: 0.5 },
      { at: 3.6, kind: 'pop', ...FLAT_HEAD, emoji: '😑', dur: 1.4 },
      { at: 5.0, kind: 'pop', actor: 'mouse', emoji: '❓', dur: 0.8 },
    ],
    camera: [NEAR(-0.3, 0.01), WIDE(3.5, 0.8), WIDE(5.2)],
    cues: [
      { at: 0.3, say: '是花生，花生。他好累。' },
      { at: 0.5, sfx: 'tap' },
      { at: 1.25, sfx: 'tap' },
      { at: 1.95, sfx: 'whoosh' },
      { at: 3.3, sfx: 'deflate' },
      { at: 4.15, sfx: 'whoosh' },
      { at: 5, sfx: 'blip' },
    ],
  }),

  // 是花星！星打到他了！——兔子一叫，開花的星星從天上砸在他背上，還在他背上開心地彈跳；他攤著不動、只翻白眼。星星飛回天上（回到 W2）
  'call:星': (() => {
    const s = shout('bunny', 0.05)
    const ON: Vec = { x: RX + 7, y: 60.5 }
    return scene({
      duration: 5.2,
      bg: BG,
      actors: [
        ...crowd(),
        rc('flat'),
        { id: 'star', emoji: 'prop:star-flower', x: RX + 20, y: -20, size: 18, float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        ...s.moves,
        { at: 0.25, actor: 'star', do: 'pop', dur: 0.05 },
        { at: 0.25, actor: 'star', do: 'moveTo', to: ON, dur: 0.45, ease: 'in' },
        { at: 0.25, actor: 'star', do: 'spin', times: 1, dur: 0.45 },
        // 砸到
        { at: 0.7, actor: 'rac', do: 'squash', amount: 0.45, dur: 0.4 },
        { at: 0.7, actor: 'star', do: 'squash', amount: 0.3, dur: 0.3 },
        // 在他背上彈跳
        ...[1.2, 1.65, 2.1, 2.55].flatMap((at): Move[] => [
          { at, actor: 'star', do: 'hop', amount: 7, dur: 0.42 },
          { at: at + 0.38, actor: 'rac', do: 'squash', amount: 0.25, dur: 0.2 },
        ]),
        cs('bunny', 0.8, 'giggle'),
        cs('mouse', 0.8, 'surprised'),
        cs('pig', 1.1, 'laugh'),
        // 飛回天上
        { at: 3.15, actor: 'star', do: 'moveTo', to: { x: RX + 30, y: -20 }, dur: 0.6, ease: 'in' },
        { at: 3.15, actor: 'star', do: 'spin', times: -1, dur: 0.6 },
        { at: 3.8, actor: 'rac', do: 'squash', amount: 0.08, dur: 0.4 },
        cs('bunny', 4.0, 'idle'),
        cs('mouse', 4.1, 'idle'),
        cs('pig', 4.3, 'idle'),
      ],
      fx: [
        ...s.fx,
        { at: 0.7, kind: 'burst', ...ON, n: 1, dur: 0.4 },
        { at: 0.72, kind: 'burst', ...ON, emoji: '🌼', n: 8, dur: 0.7 },
        { at: 1.3, kind: 'pop', ...FLAT_HEAD, emoji: '🙄', dur: 1.6 },
        { at: 2.2, kind: 'burst', x: ON.x, y: 46, emoji: '✨', n: 5, dur: 0.6 },
        { at: 3.15, kind: 'burst', x: ON.x, y: 50, emoji: '✨', n: 6, dur: 0.6 },
        { at: 3.9, kind: 'bubble', ...FLAT_HEAD, emoji: '🥜', scale: 0.8, dur: 1.0 },
      ],
      camera: [...wideFrame(5.2), { at: 0.7, dur: 0.35, do: 'shake', amount: 1.5 }, zoom(0.8, 0.5, 1.6, 96, 54), WIDE(3.3, 0.5)],
      cues: [
        { at: 0.25, sfx: 'whoosh' },
        { at: 0.7, sfx: 'bonk' },
        { at: 0.85, say: '是花星！星打到他了！' },
        ...[1.6, 2.05, 2.5, 2.95].map((at) => ({ at, sfx: 'boing' as const })),
      ],
    })
  })(),

  // 是花蛇！蛇把他抱起來！——小鼠一叫，花花的蛇溜過來把他一圈一圈纏住、抱起來一直親；他軟趴趴地掛著。
  // 蛇放開，他又啪一聲攤回地上，蛇溜走（回到 W2）
  'call:蛇': (() => {
    const s = shout('mouse', 0.05)
    const SN = 24
    const SNY = gy(SN)
    const LIFT = 8
    const WRAP: Vec = { x: RX + 3, y: 61 }
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [
        ...crowd(),
        rc('flat'),
        { id: 'snake', emoji: 'prop:snake-flower', x: 190, y: SNY, size: SN, hidden: true },
        { id: 'wrap', emoji: 'prop:snake-wrap', ...WRAP, size: 22, float: true, flip: true, hidden: true },
      ],
      moves: [
        ...s.moves,
        { at: 0.2, actor: 'snake', do: 'pop', dur: 0.05 },
        { at: 0.2, actor: 'snake', do: 'moveTo', to: { x: RX + 24, y: SNY }, dur: 0.6, ease: 'out' },
        ...[0.25, 0.45, 0.65].map((at, i): Move => ({ at, actor: 'snake', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.2 })),
        // 纏住、抱起來
        { at: 0.9, actor: 'snake', do: 'vanish', dur: 0.1 },
        rs(0.9, 'tired'),
        { at: 0.9, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY - LIFT }, dur: 0.3, ease: 'out' },
        { at: 0.9, actor: 'wrap', do: 'pop', dur: 0.25 },
        // 一直抱、一直親
        ...[1.4, 1.9, 2.4, 2.9].flatMap((at): Move[] => [
          { at, actor: 'wrap', do: 'squash', amount: 0.12, dur: 0.35 },
          { at, actor: 'rac', do: 'squash', amount: 0.08, dur: 0.35 },
        ]),
        { at: 2.0, actor: 'rac', do: 'tilt', amount: 6, dur: 0.8 },
        cs('mouse', 0.9, 'giggle'),
        cs('bunny', 1.0, 'surprised'),
        cs('pig', 1.2, 'laugh'),
        // 放開：啪，攤回地上
        { at: 3.5, actor: 'wrap', do: 'vanish', dur: 0.1 },
        { at: 3.5, actor: 'snake', do: 'moveTo', to: { x: RX + 24, y: SNY }, dur: 0.01 },
        { at: 3.5, actor: 'snake', do: 'pop', dur: 0.2 },
        { at: 3.5, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY }, dur: 0.2, ease: 'in' },
        rs(3.65, 'flat'),
        { at: 3.65, actor: 'rac', do: 'squash', amount: 0.35, dur: 0.35 },
        // 蛇溜走
        { at: 4.1, actor: 'snake', do: 'flip' },
        { at: 4.15, actor: 'snake', do: 'moveTo', to: { x: 195, y: SNY }, dur: 0.8, ease: 'in' },
        ...[4.2, 4.45, 4.7].map((at, i): Move => ({ at, actor: 'snake', do: 'tilt', amount: i % 2 ? -8 : 8, dur: 0.22 })),
        cs('bunny', 4.4, 'idle'),
        cs('mouse', 4.5, 'idle'),
        cs('pig', 4.7, 'idle'),
      ],
      fx: [
        ...s.fx,
        { at: 0.9, kind: 'burst', x: RX, y: 58, emoji: '🌼', n: 6, dur: 0.6 },
        ...[1.5, 2.0, 2.5, 3.0].map((at): Fx => ({ at, kind: 'burst', x: RX + 12, y: 46, emoji: '💗', n: 3, scale: 0.7, dur: 0.5 })),
        { at: 3.65, kind: 'puff', x: RX - 8, y: 73, dur: 0.5 },
        { at: 4.4, kind: 'bubble', ...FLAT_HEAD, emoji: '🥜', scale: 0.8, dur: 1.0 },
      ],
      camera: [...wideFrame(5.6), zoom(0.8, 0.5, 1.6, 98, 52), WIDE(3.8, 0.5)],
      cues: [
        { at: 0.2, sfx: 'slide' },
        { at: 0.9, sfx: 'boing' },
        { at: 1.1, say: '是花蛇！蛇把他抱起來！' },
        { at: 3.65, sfx: 'plop' },
        { at: 4.15, sfx: 'slide' },
      ],
    })
  })(),

  // 是花車！車開過去了！——小豬一叫，開滿花的小汽車從右邊開過來，慢慢從他身上壓過去（他被壓得更扁、一朵花掉在他頭上），
  // 再衝向左邊三個人，大家跳起來閃；他攤著翻白眼，啵一聲鼓回來，花也彈掉（回到 W2）
  'call:車': (() => {
    const s = shout('pig', 0.05)
    const CS = 30
    const CARY = gy(CS)
    const SQ = 1.35
    // 車往左開：0.2～0.7 開到他右邊，0.7～1.3 爬過他，1.3～1.95 衝向三個人（經過小豬 ≈ 1.5、小鼠 ≈ 1.65、兔子 ≈ 1.8）
    return scene({
      duration: 5.4,
      bg: BG,
      actors: [
        ...crowd(),
        rc('flat'),
        { id: 'car', emoji: 'prop:car-flower', x: 190, y: CARY, size: CS, hidden: true },
        { id: 'bloom', emoji: '🌼', x: RX - 6, y: 64, size: 7, float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        ...s.moves,
        { at: 0.2, actor: 'car', do: 'pop', dur: 0.05 },
        { at: 0.2, actor: 'car', do: 'moveTo', to: { x: RX + 26, y: CARY }, dur: 0.5, ease: 'linear' },
        // 從他身上壓過去：前輪爬上去、後輪爬上去
        { at: 0.7, actor: 'car', do: 'moveTo', to: { x: RX - 26, y: CARY }, arc: 5, dur: 0.6, ease: 'linear' },
        { at: 0.75, actor: 'car', do: 'tilt', amount: -10, dur: 0.25 },
        { at: 1.05, actor: 'car', do: 'tilt', amount: 10, dur: 0.25 },
        { at: 0.85, actor: 'rac', do: 'stretchTo', amount: SQ, dur: 0.15 },
        // 衝向三個人
        { at: 1.3, actor: 'car', do: 'moveTo', to: { x: -45, y: CARY }, dur: 0.65, ease: 'in' },
        ...([['pig', 1.4], ['mouse', 1.55], ['bunny', 1.7]] as const).flatMap(([id, at]): Move[] => [
          cs(id, at, 'jump'),
          { at, actor: id, do: 'hop', amount: 13, dur: 0.45 },
          cs(id, at + 0.45, 'surprised'),
        ]),
        // 一朵花掉在他頭上
        { at: 1.0, actor: 'bloom', do: 'enter', from: { x: RX, y: 46 }, dur: 0.4, ease: 'bounce' },
        { at: 1.6, actor: 'bloom', do: 'tilt', amount: 15, dur: 0.6 },
        { at: 2.4, actor: 'rac', do: 'shake', amount: 0.4, dur: 0.3 },
        // 他又鼓回來，花彈掉
        { at: 3.1, actor: 'rac', do: 'stretchTo', amount: 1 / SQ, dur: 0.3, ease: 'back' },
        { at: 3.1, actor: 'bloom', do: 'moveTo', to: { x: RX - 24, y: 76 }, arc: 14, dur: 0.6, ease: 'in' },
        { at: 3.1, actor: 'bloom', do: 'spin', times: 2, dur: 0.6 },
        { at: 3.75, actor: 'bloom', do: 'vanish', dur: 0.2 },
        cs('pig', 3.4, 'laugh'),
        cs('mouse', 3.5, 'giggle'),
        cs('bunny', 3.6, 'giggle'),
        cs('bunny', 4.5, 'idle'),
        cs('mouse', 4.6, 'idle'),
        cs('pig', 4.7, 'idle'),
      ],
      fx: [
        ...s.fx,
        { at: 0.85, kind: 'burst', x: RX, y: 66, n: 1, dur: 0.4 },
        { at: 0.9, kind: 'burst', x: RX, y: 56, emoji: '🌼', n: 7, dur: 0.8 },
        { at: 1.7, kind: 'pop', ...FLAT_HEAD, dx: -6, emoji: '😑', dur: 1.3 },
        ...[1.5, 1.65, 1.8].map((at, i): Fx => ({ at, kind: 'puff', x: [PX, MX, BX][i], y: 72, dur: 0.5 })),
        { at: 3.1, kind: 'burst', x: RX, y: 64, emoji: '✨', n: 5, dur: 0.6 },
        { at: 3.8, kind: 'bubble', ...FLAT_HEAD, emoji: '🥜', scale: 0.8, dur: 1.0 },
      ],
      camera: [...wideFrame(5.4), zoom(0.6, 0.4, 1.5, 98, 54), { at: 0.85, dur: 0.35, do: 'shake', amount: 1.5 }, WIDE(1.3, 0.3), zoom(2.1, 0.5, 1.6, 98, 54), WIDE(3.7, 0.5)],
      cues: [
        { at: 0.2, sfx: 'whoosh' },
        { at: 0.85, sfx: 'bonk' },
        { at: 1.0, say: '是花車！車開過去了！' },
        { at: 1.3, sfx: 'whoosh' },
        { at: 3.1, sfx: 'boing' },
      ],
    })
  })(),

  // 他大叫，是花生！花生！——攤平的他氣到發抖、冒火，跳起來跺腳，整隻變大張大嘴大叫，三個人被吹倒在地上
  mad: scene({
    duration: 5.6,
    bg: BG,
    actors: [...crowd(), rc('flat')],
    moves: [
      { at: 0.1, actor: 'rac', do: 'shake', amount: 0.5, dur: 0.5 },
      { at: 0.6, actor: 'rac', do: 'shake', amount: 1.0, dur: 0.4 },
      rs(1.0, 'angry'),
      { at: 1.0, actor: 'rac', do: 'hop', amount: 6, dur: 0.35 },
      rs(1.4, 'stomp'),
      { at: 1.4, actor: 'rac', do: 'scaleTo', amount: 1.6, dur: 0.35, ease: 'back' },
      // 張大嘴大叫
      rs(1.65, 'yawn'),
      { at: 1.7, actor: 'rac', do: 'shake', amount: 0.8, dur: 1.0 },
      // 大家被吹倒
      ...([['pig', PX, 1.7], ['mouse', MX, 1.8], ['bunny', BX, 1.9]] as const).flatMap(([id, x, at]): Move[] => [
        cs(id, at, 'fall'),
        { at, actor: id, do: 'moveTo', to: { x: x - 5, y: CY }, dur: 0.3, ease: 'out' },
      ]),
      rs(2.85, 'stomp'),
      { at: 2.9, actor: 'rac', do: 'hop', amount: 3, dur: 0.25 },
      { at: 3.3, actor: 'rac', do: 'hop', amount: 3, dur: 0.25 },
      // 縮回來，氣呼呼
      { at: 3.8, actor: 'rac', do: 'scaleTo', amount: 1 / 1.6, dur: 0.4 },
      rs(3.9, 'angry'),
      { at: 4.5, actor: 'rac', do: 'squash', amount: -0.08, dur: 0.4 },
      { at: 4.8, actor: 'pig', do: 'shake', amount: 0.5, dur: 0.4 },
    ],
    fx: [
      { at: 0.2, kind: 'pop', ...FLAT_HEAD, emoji: '💢', dur: 0.8 },
      { at: 1.0, kind: 'burst', actor: 'rac', emoji: '💢', n: 4, dur: 0.6 },
      { at: 1.6, kind: 'bubble', x: RX - 30, y: 40, emoji: '🥜', scale: 2.0, dur: 1.9 },
      { at: 1.7, kind: 'blow', actor: 'rac', dx: -12, dy: 14, to: { x: 24, y: 58 }, dur: 0.9 },
      { at: 2.9, kind: 'puff', x: RX, y: 73, dur: 0.5 },
      { at: 3.3, kind: 'puff', x: RX, y: 73, dur: 0.5 },
      { at: 2.2, kind: 'dizzy', actor: 'pig', dur: 1.6 },
    ],
    camera: [
      ...wideFrame(5.6),
      { at: 1.4, dur: 0.4, do: 'shake', amount: 1.8 },
      { at: 1.7, dur: 0.9, do: 'shake', amount: 0.8 },
      { at: 2.9, dur: 0.25, do: 'shake', amount: 1.0 },
      { at: 3.3, dur: 0.25, do: 'shake', amount: 1.0 },
    ],
    cues: [
      { at: 0.1, sfx: 'rumble' },
      { at: 1.0, sfx: 'boing' },
      { at: 1.4, sfx: 'bonk' },
      { at: 1.6, say: '他大叫，是花生！花生！' },
      { at: 2.9, sfx: 'bonk' },
      { at: 3.3, sfx: 'bonk' },
    ],
  }),

  // 好！大家叫他花生！——三個人爬起來，一起叫「花生！」他好開心——「花生」也演出來了：花生從天上掉下來，
  // 一顆大花生先砸在他頭上，接著越堆越高，把他埋到只剩一顆頭
  pile: (() => {
    const drops: [number, number, number][] = [[2.35, RX - 1, 47], [2.75, RX - 10, 60], [3.05, RX + 10, 62], [3.35, RX - 4, 58]]
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [
        caller('bunny', BX - 5, 'fall'),
        caller('mouse', MX - 5, 'fall'),
        caller('pig', PX - 5, 'fall'),
        rc('angry'),
        { ...PILE, hidden: true },
        ...drops.map(([, x], i): Actor => ({ id: `nut${i}`, emoji: 'prop:peanut-big', x, y: -12, size: 12, float: true, pivot: 'center', hidden: true })),
      ],
      moves: [
        // 爬起來
        ...([['pig', PX, 0.1], ['mouse', MX, 0.2], ['bunny', BX, 0.3]] as const).flatMap(([id, x, at]): Move[] => [
          cs(id, at, 'idle'),
          { at, actor: id, do: 'moveTo', to: { x, y: CY }, dur: 0.4 },
        ]),
        // 一起叫
        ...(['pig', 'mouse', 'bunny'] as const).flatMap((id): Move[] => [cs(id, 0.8, 'wave'), { at: 0.8, actor: id, do: 'hop', amount: 4, dur: 0.3 }]),
        rs(1.1, 'surprised'),
        rs(1.6, 'happy'),
        { at: 1.6, actor: 'rac', do: 'hop', amount: 5, dur: 0.4 },
        // 花生掉下來：一顆大的砸在他頭上，接著越堆越高
        ...drops.flatMap(([at, x, y], i): Move[] => [
          { at, actor: `nut${i}`, do: 'pop', dur: 0.05 },
          { at, actor: `nut${i}`, do: 'moveTo', to: { x, y }, dur: 0.35, ease: 'in' },
          { at, actor: `nut${i}`, do: 'spin', times: 1, dur: 0.35 },
          { at: at + 0.4, actor: `nut${i}`, do: 'vanish', dur: 0.1 },
        ]),
        rs(2.7, 'surprised'),
        { at: 2.7, actor: 'rac', do: 'squash', amount: 0.25, dur: 0.3 },
        { at: 2.7, actor: 'pile', do: 'scaleTo', amount: 0.4, dur: 0.01 },
        { at: 2.75, actor: 'pile', do: 'pop', dur: 0.01 },
        { at: 2.77, actor: 'pile', do: 'scaleTo', amount: 0.4, dur: 0.01 },
        { at: 3.05, actor: 'pile', do: 'scaleTo', amount: 1.6, dur: 0.25, ease: 'back' },
        { at: 3.35, actor: 'pile', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' },
        { at: 3.7, actor: 'pile', do: 'scaleTo', amount: 1.25, dur: 0.25, ease: 'back' },
        { at: 3.1, actor: 'rac', do: 'shake', amount: 0.6, dur: 0.9 },
        ...(['pig', 'mouse', 'bunny'] as const).map((id, i) => cs(id, 2.4 + i * 0.1, 'surprised')),
        cs('pig', 4.0, 'laugh'),
        cs('mouse', 4.1, 'giggle'),
        cs('bunny', 4.2, 'laugh'),
        { at: 4.6, actor: 'rac', do: 'hop', amount: 1.5, dur: 0.3 },
        { at: 5.0, actor: 'pile', do: 'squash', amount: 0.08, dur: 0.3 },
        { at: 5.05, actor: 'rac', do: 'shake', amount: 0.4, dur: 0.3 },
      ],
      fx: [
        ...(['pig', 'mouse', 'bunny'] as const).map((actor): Fx => ({ at: 0.8, kind: 'pop', actor, emoji: '📣', dx: 6, dur: 1.0 })),
        { at: 1.65, kind: 'burst', actor: 'rac', emoji: '💗', n: 6, dur: 0.7 },
        { at: 2.7, kind: 'burst', x: RX - 1, y: 47, n: 1, dur: 0.35 },
        { at: 2.75, kind: 'pop', actor: 'rac', emoji: '❗', dx: -10, dur: 0.6 },
        { at: 2.9, kind: 'rain', x: RX, y: 4, emoji: '🥜', n: 9, dur: 1.5 },
        ...[3.05, 3.35, 3.7].map((at): Fx => ({ at, kind: 'burst', x: RX, y: 64, emoji: '🥜', n: 5, dur: 0.5 })),
        { at: 4.5, kind: 'sweat', actor: 'rac', dx: -8, dur: 1.0 },
      ],
      camera: [...wideFrame(5.6), { at: 2.7, dur: 0.3, do: 'shake', amount: 1.2 }, { at: 3.05, dur: 0.9, do: 'shake', amount: 0.7 }],
      cues: [
        { at: 0.8, say: '好！大家叫他花生！' },
        { at: 1.6, sfx: 'cheer' },
        { at: 2.35, sfx: 'whoosh' },
        { at: 2.7, sfx: 'bonk' },
        { at: 3.05, sfx: 'plop' },
        { at: 3.35, sfx: 'plop' },
        { at: 3.7, sfx: 'plop' },
      ],
    })
  })(),

  // 花生吃花生。——他左看右看，嘆一口氣，放棄了：從花生堆裡爬出半身，抱著一顆大花生啃，越吃越開心，
  // 最後坐在花生堆上面摸肚子；小豬看了流口水，大家也跑過來吃
  end: scene({
    duration: 6.0,
    bg: BG,
    actors: [
      // 接上一頁：大家還在笑，看到他累了才停
      ...crowd().map((a) => ({ ...a, emoji: { bunny: 'hero:bunny/laugh', mouse: 'hero:mouse/giggle', pig: 'hero:pig/laugh' }[a.id] ?? a.emoji })),
      rc('surprised'),
      { ...PILE },
      { id: 'nut', emoji: 'prop:peanut-big', x: RX - 10, y: 52, size: 9, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      { at: 0.2, actor: 'rac', do: 'flip' },
      { at: 0.55, actor: 'rac', do: 'flip' },
      { at: 0.9, actor: 'rac', do: 'squash', amount: 0.15, dur: 0.4 },
      { at: 0.9, actor: 'rac', do: 'swap', emoji: 'hero:raccoon/tired' },
      cs('bunny', 1.0, 'idle'),
      cs('mouse', 1.1, 'idle'),
      cs('pig', 1.2, 'idle'),
      // 爬出半身，拿起一顆花生
      { at: 1.3, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY - 7 }, dur: 0.25, ease: 'out' },
      rs(1.3, 'eat'),
      { at: 1.4, actor: 'nut', do: 'pop', dur: 0.2 },
      ...[1.9, 2.3, 2.7].flatMap((at): Move[] => [
        { at, actor: 'rac', do: 'squash', amount: 0.12, dur: 0.25 },
        { at, actor: 'nut', do: 'scaleTo', amount: 0.75, dur: 0.15 },
      ]),
      { at: 3.0, actor: 'nut', do: 'vanish', dur: 0.1 },
      // 坐到花生堆上
      rs(3.3, 'full'),
      { at: 3.3, actor: 'rac', do: 'moveTo', to: { x: RX, y: RY - 13 }, arc: 4, dur: 0.4, ease: 'out' },
      { at: 4.2, actor: 'rac', do: 'tilt', amount: 6, dur: 0.6 },
      { at: 5.0, actor: 'rac', do: 'tilt', amount: -6, dur: 0.6 },
      cs('pig', 2.0, 'drool'),
      { at: 2.0, actor: 'pig', do: 'hop', amount: 2, dur: 0.25 },
      cs('mouse', 2.5, 'giggle'),
      cs('bunny', 2.7, 'happy'),
      // 小豬也跑過來吃
      cs('pig', 3.6, 'walk'),
      { at: 3.6, actor: 'pig', do: 'moveTo', to: { x: RX - 27, y: CY }, dur: 0.6 },
      cs('pig', 4.25, 'eat'),
      { at: 4.6, actor: 'pig', do: 'squash', amount: 0.1, dur: 0.25 },
      { at: 5.0, actor: 'pig', do: 'squash', amount: 0.1, dur: 0.25 },
      { at: 4.4, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
      { at: 5.2, actor: 'mouse', do: 'hop', amount: 3, dur: 0.3 },
    ],
    fx: [
      ...[1.9, 2.7].map((at): Fx => ({ at, kind: 'burst', x: RX - 10, y: 54, emoji: '🥜', n: 3, scale: 0.6, dur: 0.4 })),
      { at: 3.7, kind: 'burst', actor: 'rac', emoji: '💗', n: 6, dur: 0.8 },
      { at: 4.6, kind: 'burst', actor: 'pig', emoji: '🥜', n: 4, scale: 0.7, dur: 0.6 },
    ],
    camera: [...wideFrame(6.0)],
    cues: [
      { at: 1.4, sfx: 'blip' },
      { at: 1.5, say: '花生吃花生。' },
      { at: 1.9, sfx: 'gulp' },
      { at: 2.25, sfx: 'tap' },
      { at: 2.7, sfx: 'gulp' },
      { at: 3.3, sfx: 'boing' },
      { at: 4.6, sfx: 'cheer' },
      { at: 5.2, sfx: 'boing' },
    ],
  }),
}

export default scenes
