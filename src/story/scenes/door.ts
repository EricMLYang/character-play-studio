import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 門打不開：大力士（hero:strongman）什麼都舉得起來，回到家，一扇小小的門怎麼樣都打不開——其實門是用推的，他一直用蠻力。
// 這本的焦點是那扇門：房子（prop:house，門口是空的、裡面黑黑的）上面疊一片寶藍色門板（prop:door）和一顆金色門把（prop:knob），
// 三個是分開的角色，門板可以自己開（變窄、往鉸鏈那一邊縮）、門把可以被咬下來。門比他的胸膛窄、也比他矮一截（回馬槍才成立）。
// 回家了：他單手托著一頭大象走回家，把大象拋一拋、放下來，大象走掉；他秀一下二頭肌，伸手要開門。
// 門打不開：雙手抓住門把往後拉，拉、拉、拉——門一動也不動，他臉漲紅、腿發抖，手一滑飛出去一屁股坐在地上；爬起來氣得跺腳（W1）。
// 用腳：抬起腳（叮！），一腳踢下去，腳插進門板拔不出來；單腳跳著拔、拔、拔……啵！飛出去坐在地上，門一點事也沒有，門把還閃一下（回到 W1）。
// 用頭：抬下巴、亮亮的光頭閃一下（叮！），退後助跑、低頭一撞，咚！門沒事，他彈回來坐在地上，頭上腫一個包，越腫越大；他哭、拍頭把包壓回去（回到 W1）。
// 用牙：咧嘴亮出兩排大白牙（叮！），咬住門把往後拉……啵！門把被拔下來，他飛出去坐在地上，門把還咬在嘴裡；他噗一聲吐出去，門把自己跳回門上（回到 W1）。
// 抱起來：他氣得把整個家抱起來舉過頭，單手托著拋一拋，從煙囪掉出一隻襪子——門還是關著的；他把家砰一聲放回去，哭了（W2）。
// 叫貓（對的）：一隻很跩的小貓走過來，伸一隻小爪子輕輕一推，門「咿呀」慢慢開了；停一拍，他下巴掉下來，小貓坐下來舔爪子。
// 叫牛：大牛低頭衝過來撞門，咚！被門彈飛上天，天上叮一顆星；牛的鈴鐺掉下來敲到他的頭（回到 W2）。
// 叫豹：小豹跑太快煞不住，啪！整隻像海報一樣貼在門上，慢慢滑下來、掉在地上頭暈；他笑出來，小豹又衝出畫面撞到別的東西（回到 W2）。
// 門要推：小貓把門關上，他伸一根手指輕輕一推，門開了；他傻眼、拍額頭，再秀二頭肌。
// 回馬槍：他大搖大擺走進門——卡住了！胸膛比門寬，擠扁了也過不去，啵一聲彈出來；小貓從他腳邊走進去，門在他面前關上，小貓在窗戶裡舔爪子。
//
// 站位（接戲靠這幾個數字）：房子 size 50 在 HX；門板、門把疊在門口上（DOOR、KNOB）。大力士 size 40（主角館的名字動畫一樣）站在 SX（門的右邊，朝左）。
// W1（等「他用＿開門」）：angry 站在 SX、門關著。W2（等「叫＿來開門」）：cry 站在 SX、門關著。
// 小貓叫對了以後：門開著（OPEN 那麼窄）、小貓 cat-sit 坐在 CAT（門的左前方、朝右）。
// 鏡頭每一段都自己寫（NEAR：房子整間＋他，他佔畫面高度一半以上），不讓自動取景追著飛走的牛、彈出去的他跑。
// 角色的繪製順序：平常是 房子、門、門把、他（他的手抓得到門把）；用腳那一段門排在他後面，腳尖才會「插進」門板裡。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 傍晚回家：橘色的天，寶藍色的門和紅白條紋的他都看得清楚 */
const BG = { top: '#F4A26A', bottom: '#FFE6BC', floor: '#9CCB6B', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 要畫出來 eff 那麼大的小東西，劇本要寫多大（引擎會把 34 以下的放大，castScale） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}

// —— 大力士
const S = 40
const G = gy(S)
const SM = (pose: string) => `hero:strongman/${pose}`
const ss = (at: number, pose: string): Move => ({ at, actor: 'sm', do: 'swap', emoji: SM(pose) })
/** 大力士圖上 (u, v) 那一點在舞台上的位置（站在 p） */
const on = (p: Vec, u: number, v: number): Vec => ({ x: r1(p.x + (u - 0.5) * S), y: r1(p.y + (v - 0.5) * S) })

// —— 房子、門板、門把
const HS = 50
const HX = 62
const HY = gy(HS)
const house = (more: Partial<Actor> = {}): Actor => ({ id: 'house', emoji: 'prop:house', x: HX, y: HY, size: HS, ...more })
/** 房子圖上的門口（白框裡面）是 v 0.447～0.943；門板蓋住它，上下各多一點 */
const DOOR_TOP = HY + (0.44 - 0.5) * HS
const DOOR_BOT = HY + (0.955 - 0.5) * HS
const DH = DOOR_BOT - DOOR_TOP
/** 門板圖的內容佔畫布高 0.92、寬 0.444 */
const DE = DH / 0.92
const DS = sizeFor(DE)
const DW = DE * 0.444
const DOOR: Vec = { x: HX, y: r1((DOOR_TOP + DOOR_BOT) / 2) }
const door = (more: Partial<Actor> = {}): Actor => ({ id: 'door', emoji: 'prop:door', ...DOOR, size: DS, float: true, ...more })
/** 門把：在門板右邊、門高的七成（他比門高很多，門把在他的拳頭高度） */
const KE = 3.8
const KS = sizeFor(KE)
const KNOB: Vec = { x: r1(HX + 0.3 * DW), y: r1(DOOR_BOT - 0.69 * DH) }
const knob = (more: Partial<Actor> = {}): Actor => ({ id: 'knob', emoji: 'prop:knob', ...KNOB, size: KS, float: true, ...more })
/** 門板的左邊是鉸鏈：開門＝寬度變成 f 倍（stretchTo k＋scaleTo k，k＝√f：寬 ×k²、高不變），中心往鉸鏈那邊移 */
const HINGE = HX - DW / 2
const OPEN = 0.2
const KO = Math.sqrt(OPEN)
const OPEN_X = r1(HINGE + (DW * OPEN) / 2)
/** 門開著時門把貼在門板的右邊 */
const KNOB_OPEN: Vec = { x: r1(HINGE + DW * OPEN * 0.8), y: KNOB.y }
const doorOpen = (at: number, dur: number): Move[] => [
  { at, actor: 'door', do: 'stretchTo', amount: KO, dur, ease: 'inOut' },
  { at, actor: 'door', do: 'scaleTo', amount: KO, dur, ease: 'inOut' },
  { at, actor: 'door', do: 'moveTo', to: { x: OPEN_X, y: DOOR.y }, dur, ease: 'inOut' },
  { at, actor: 'knob', do: 'moveTo', to: KNOB_OPEN, dur, ease: 'inOut' },
]
const doorClose = (at: number, dur: number): Move[] => [
  { at, actor: 'door', do: 'stretchTo', amount: +(1 / KO).toFixed(5), dur, ease: 'in' },
  { at, actor: 'door', do: 'scaleTo', amount: +(1 / KO).toFixed(5), dur, ease: 'in' },
  { at, actor: 'door', do: 'moveTo', to: DOOR, dur, ease: 'in' },
  { at, actor: 'knob', do: 'moveTo', to: KNOB, dur, ease: 'in' },
]
/** 開著的門（一開場就開著）：第 0 秒就是 OPEN 倍寬（size 照寫 DS，引擎放大小道具的倍率才跟關著時一樣） */
const doorOpenNow: Move[] = [
  { at: 0, actor: 'door', do: 'stretchTo', amount: KO, dur: 0 },
  { at: 0, actor: 'door', do: 'scaleTo', amount: KO, dur: 0 },
]
const doorOpened = (more: Partial<Actor> = {}): Actor => door({ x: OPEN_X, ...more })
const knobOpened = (): Actor => knob({ ...KNOB_OPEN })

/** 他站在門的右邊（W1、W2 的位置）：左手伸出去剛好碰到門 */
const SX = r1(HX + DW / 2 + 0.38 * S)
const HOME: Vec = { x: SX, y: G }
/** 雙手抓門把（pull 的拳頭在圖的 u 0.12、v 0.5） */
const PULL_X = r1(KNOB.x + 0.38 * S)
/** 咬門把（bite 的牙在 u 0.14、v 0.42）：他比門把高，站低一點（往鏡頭前一步） */
const BITE: Vec = { x: r1(KNOB.x + 0.36 * S), y: r1(KNOB.y - (0.42 - 0.5) * S) }
const BITE_MOUTH = (p: Vec) => on(p, 0.14, 0.42)
/** 踢：靴尖在 u 0.10、v 0.586；插進門板 4 */
const KICK_X = r1(HX + DW / 2 - 4 + 0.4 * S)
/** 撞：額頭在 u 0.2、v 0.47 */
const BUTT_X = r1(HX + DW / 2 + 0.3 * S)
/** 一根手指推：指尖在 u 0.045、v 0.476；點在門板中間偏右 */
const POKE_X = r1(HX + 2 + 0.455 * S)

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
/** 房子整間＋他（他佔畫面高度一半） */
const NEAR: Frame = { z: 1.45, c: { x: 72, y: 54 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START = frame(-0.3, 0, NEAR)

/** 一大聲：畫面震＋💥＋揚塵 */
const bang = (at: number, p: Vec, amount = 1.4) => ({
  fx: [
    { at, kind: 'burst', ...p, emoji: '💥', n: 1, scale: 1.3, dur: 0.35 } as Fx,
    { at, kind: 'burst', ...p, emoji: '⭐', n: 4, scale: 0.7, dur: 0.5 } as Fx,
  ],
  camera: [{ at, dur: 0.35, do: 'shake', amount } as Cam],
})
/** 門把閃一下（門在笑他） */
const glint = (at: number): Fx => ({ at, kind: 'burst', x: KNOB.x, y: KNOB.y, emoji: '✨', n: 3, scale: 0.5, dur: 0.45 })
/** 一屁股坐在地上（dizzy）：揚塵、頭上轉星星 */
const sitDown = (at: number, x: number) => ({
  moves: [ss(at, 'dizzy')] as Move[],
  fx: [
    { at, kind: 'puff', x, y: 77, dur: 0.45 } as Fx,
    { at: at + 0.05, kind: 'dizzy', actor: 'sm', dur: 1.2 } as Fx,
  ],
  cues: [{ at, sfx: 'bonk' } as Cue],
})

// —— 回家的大象（主角館名字動畫的那一頭）：托在 press 的手掌上（u 0.28、v 0.2）
const ES = 30
const EE = ES * castScale(ES)
const onPalm = (x: number): Vec => {
  const palm = on({ x, y: G }, 0.28, 0.2)
  return { x: palm.x, y: r1(palm.y - 0.461 * EE + 3.2) }
}
const EGROUND = r1(77 + 0.04 * S - 0.461 * EE)

// —— 小貓、牛、豹
const CE = 20
const CS = sizeFor(CE)
const CG = r1(77 + 0.04 * S - 0.46 * CE)
const CAT: Vec = { x: 54, y: CG }
const cs = (at: number, emoji: string): Move => ({ at, actor: 'cat', do: 'swap', emoji: `prop:${emoji}` })

const scenes: Scenes = {
  // 大力士回家了。——他單手托著一頭大象、吹著口哨走回來；把大象往上一拋、接住，放到地上，大象揮揮鼻子走掉；
  // 他拍拍手、秀二頭肌，伸手要開門
  home: (() => {
    const X0 = 100
    return scene({
      duration: 6.4,
      bg: BG,
      actors: [
        house(), door(), knob(),
        { id: 'sm', emoji: SM('press'), x: 150, y: G, size: S },
        { id: 'ele', emoji: 'prop:elephant', ...onPalm(150), size: ES, float: true },
      ],
      moves: [
        { at: 0.1, actor: 'sm', do: 'moveTo', to: { x: X0, y: G }, dur: 1.6, ease: 'out' },
        { at: 0.1, actor: 'ele', do: 'moveTo', to: onPalm(X0), dur: 1.6, ease: 'out' },
        { at: 0.5, actor: 'ele', do: 'tilt', amount: 5, dur: 0.5 },
        { at: 1.1, actor: 'ele', do: 'tilt', amount: -5, dur: 0.5 },
        // 拋一下、接住，一點都不吃力
        { at: 1.9, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
        { at: 2.0, actor: 'ele', do: 'hop', amount: 6, dur: 0.55 },
        { at: 2.0, actor: 'ele', do: 'spin', times: 1, dur: 0.55, pivot: 'center' },
        { at: 2.55, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.22 },
        // 放到地上（右邊），大象揮鼻子、走掉
        ss(3.0, 'easy'),
        { at: 3.05, actor: 'ele', do: 'moveTo', to: { x: 126, y: EGROUND }, arc: 6, dur: 0.45, ease: 'out' },
        ss(3.5, 'idle'),
        { at: 3.5, actor: 'ele', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 3.8, actor: 'ele', do: 'tilt', amount: -8, dur: 0.4 },
        { at: 3.8, actor: 'ele', do: 'flip' },
        { at: 4.2, actor: 'ele', do: 'moveTo', to: { x: 200, y: EGROUND }, dur: 1.3, ease: 'in' },
        ss(3.9, 'happy'),
        { at: 3.9, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 轉向門，秀一下二頭肌
        ss(4.4, 'walk'),
        { at: 4.4, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.5 },
        ss(4.95, 'flex'),
        { at: 4.95, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
        { at: 5.3, actor: 'sm', do: 'tilt', amount: -5, dur: 0.3 },
        // 伸手要開門
        ss(5.75, 'reach'),
        { at: 5.75, actor: 'sm', do: 'moveTo', to: { x: SX - 1, y: G }, dur: 0.3 },
        { at: 6.1, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.25 },
      ],
      fx: [
        { at: 0.3, kind: 'zzz', actor: 'sm', emoji: '🎵', dx: 6, dur: 1.4 },
        { at: 2.05, kind: 'burst', ...onPalm(100), emoji: '✨', n: 5, scale: 0.8, dur: 0.5 },
        { at: 3.5, kind: 'puff', x: 126, y: 77, dur: 0.45 },
        { at: 3.8, kind: 'pop', actor: 'ele', emoji: '👋', dx: -6, dur: 0.6 },
        { at: 4.0, kind: 'burst', actor: 'sm', emoji: '💗', n: 3, dur: 0.6 },
        { at: 5.0, kind: 'burst', ...on(HOME, 0.22, 0.2), emoji: '✨', n: 5, scale: 0.8, dur: 0.6 },
      ],
      camera: [
        // 大象在他手上：退一點，大象整隻都在畫面裡；大象走了再推回來
        frame(-0.3, 0, { z: 1.25, c: { x: 80, y: 46 } }),
        { at: 3.5, dur: 0.3, do: 'shake', amount: 0.8 },
        frame(4.3, 0.6, NEAR),
      ],
      cues: [
        { at: 0.6, say: '大力士回家了。' },
        { at: 2.0, sfx: 'whoosh' },
        { at: 2.55, sfx: 'tap' },
        { at: 3.05, sfx: 'whoosh' },
        { at: 3.5, sfx: 'bonk' },
        { at: 3.9, sfx: 'boing' },
        { at: 4.95, sfx: 'blip' },
        { at: 5.8, sfx: 'tap' },
      ],
    })
  })(),

  // 門打不開！——雙手抓住門把往後拉，拉、拉、拉，門一動也不動；他臉漲紅、腿發抖，手一滑飛出去一屁股坐在地上；
  // 爬起來氣得跺腳，門把還閃一下（W1）
  stuck: (() => {
    const tugs = [0.55, 1.05, 1.55]
    const fall = sitDown(3.25, 100)
    return scene({
      duration: 6.0,
      bg: BG,
      actors: [house(), door(), knob(), { id: 'sm', emoji: SM('reach'), ...HOME, size: S }],
      moves: [
        ss(0.15, 'pull'),
        { at: 0.15, actor: 'sm', do: 'moveTo', to: { x: PULL_X, y: G }, dur: 0.2 },
        // 拉、拉、拉：他往後倒又被拉回來，門一動也不動
        ...tugs.flatMap((at): Move[] => [
          { at, actor: 'sm', do: 'moveTo', to: { x: PULL_X + 2.5, y: G }, dur: 0.2, ease: 'out' },
          { at: at + 0.22, actor: 'sm', do: 'moveTo', to: { x: PULL_X, y: G }, dur: 0.2, ease: 'in' },
          { at: at + 0.22, actor: 'knob', do: 'shake', amount: 0.2, dur: 0.15 },
        ]),
        // 最用力的一次：全身發抖
        { at: 2.1, actor: 'sm', do: 'moveTo', to: { x: PULL_X + 1.5, y: G }, dur: 0.2 },
        { at: 2.1, actor: 'sm', do: 'shake', amount: 0.9, dur: 0.75 },
        // 手一滑，飛出去
        ss(2.9, 'surprised'),
        { at: 2.9, actor: 'sm', do: 'moveTo', to: { x: 100, y: G }, arc: 5, dur: 0.35, ease: 'out' },
        ...fall.moves,
        // 爬起來，氣得跺腳
        ss(4.0, 'angry'),
        { at: 4.0, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.45 },
        { at: 4.7, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.05, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        { at: 5.55, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
      ],
      fx: [
        { at: 0.7, kind: 'sweat', actor: 'sm', dur: 0.7 },
        { at: 1.6, kind: 'burst', actor: 'sm', emoji: '💦', n: 4, dur: 0.6 },
        { at: 2.2, kind: 'pop', actor: 'sm', emoji: '💢', dx: 6, dur: 0.6 },
        { at: 2.9, kind: 'burst', x: KNOB.x + 6, y: KNOB.y, emoji: '💨', n: 3, scale: 0.7, dur: 0.4 },
        ...fall.fx,
        { at: 4.1, kind: 'pop', actor: 'sm', emoji: '💢', dur: 0.7 },
        { at: 4.7, kind: 'puff', x: SX, y: 77, dur: 0.4 },
        { at: 5.05, kind: 'puff', x: SX, y: 77, dur: 0.4 },
        glint(5.3),
      ],
      camera: [
        START,
        // 推近：他的紅臉和一動也不動的門
        frame(0.4, 0.4, { z: 1.85, c: { x: 74, y: 58 } }),
        frame(2.85, 0.35, NEAR),
        { at: 3.25, dur: 0.3, do: 'shake', amount: 1 },
        { at: 4.7, dur: 0.2, do: 'shake', amount: 0.5 },
        { at: 5.05, dur: 0.2, do: 'shake', amount: 0.5 },
      ],
      cues: [
        { at: 0.2, sfx: 'tap' },
        { at: 0.5, say: '門打不開！' },
        ...tugs.map((at): Cue => ({ at: at + 0.2, sfx: 'clink' })),
        { at: 2.1, sfx: 'rumble' },
        { at: 2.9, sfx: 'whoosh' },
        ...fall.cues,
        { at: 4.7, sfx: 'bonk' },
        { at: 5.05, sfx: 'bonk' },
        { at: 5.3, sfx: 'blip' },
      ],
    })
  })(),

  // 是腳！他的腳在門裡了！——抬起腳（叮！），一腳踢下去，腳插進門板拔不出來；單腳跳著拔、拔、拔……
  // 啵！飛出去一屁股坐在地上，門一點事也沒有，門把還閃一下（回到 W1）
  'try:腳': (() => {
    const TOE = on({ x: KICK_X, y: G }, 0.1, 0.586)
    const tugs = [1.3, 1.8, 2.3]
    const fall = sitDown(3.85, 102)
    return scene({
      duration: 6.6,
      bg: BG,
      // 門排在他後面：腳尖插進門板就被門蓋住
      actors: [house(), { id: 'sm', emoji: SM('angry'), ...HOME, size: S }, door(), knob()],
      moves: [
        // 抬起腳：亮給你看
        ss(0.1, 'kick'),
        { at: 0.1, actor: 'sm', do: 'moveTo', to: { x: KICK_X + 10, y: G }, dur: 0.35, ease: 'out' },
        { at: 0.1, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 一腳踢下去：腳插進門裡
        { at: 0.55, actor: 'sm', do: 'moveTo', to: { x: KICK_X, y: G }, dur: 0.15, ease: 'in' },
        { at: 0.7, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.2 },
        { at: 0.95, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.3 },
        // 拔不出來：單腳跳著往後拔，腳又被拉回去
        ...tugs.flatMap((at, i): Move[] => [
          { at, actor: 'sm', do: 'moveTo', to: { x: KICK_X + 1.6 + i * 0.5, y: G }, dur: 0.18, ease: 'out' },
          { at, actor: 'sm', do: 'hop', amount: 2 + i, dur: 0.3 },
          { at: at + 0.2, actor: 'sm', do: 'moveTo', to: { x: KICK_X, y: G }, dur: 0.15, ease: 'in' },
        ]),
        { at: 2.85, actor: 'sm', do: 'shake', amount: 0.9, dur: 0.55 },
        // 啵！拔出來，飛出去坐在地上
        ss(3.45, 'surprised'),
        { at: 3.45, actor: 'sm', do: 'moveTo', to: { x: 102, y: G }, arc: 6, dur: 0.4, ease: 'out' },
        ...fall.moves,
        // 爬起來，回到門前
        ss(4.8, 'angry'),
        { at: 4.8, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.45 },
        { at: 5.4, actor: 'sm', do: 'tilt', amount: -6, dur: 0.35 },
        { at: 5.95, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
      ],
      fx: [
        { at: 0.12, kind: 'burst', x: TOE.x + 10, y: TOE.y, emoji: '✨', n: 5, scale: 0.8, dur: 0.5 },
        { at: 0.7, kind: 'burst', x: TOE.x, y: TOE.y - 2, emoji: '💥', n: 1, scale: 1.3, dur: 0.35 },
        { at: 1.0, kind: 'pop', actor: 'sm', emoji: '❗', dx: 6, dur: 0.6 },
        { at: 1.8, kind: 'sweat', actor: 'sm', dx: 6, dur: 0.7 },
        { at: 2.4, kind: 'burst', actor: 'sm', emoji: '💦', n: 4, dur: 0.6 },
        { at: 3.45, kind: 'burst', x: TOE.x, y: TOE.y, emoji: '💨', n: 3, scale: 0.8, dur: 0.4 },
        ...fall.fx,
        glint(4.3),
        { at: 5.0, kind: 'pop', actor: 'sm', emoji: '💢', dur: 0.7 },
      ],
      camera: [
        START,
        { at: 0.1, dur: 0.35, do: 'punch', amount: 0.06, to: { x: TOE.x + 10, y: TOE.y } },
        frame(0.6, 0.3, { z: 1.85, c: { x: 74, y: 58 } }),
        { at: 0.7, dur: 0.35, do: 'shake', amount: 1.3 },
        frame(3.4, 0.35, NEAR),
        { at: 3.85, dur: 0.3, do: 'shake', amount: 0.9 },
      ],
      cues: [
        { at: 0.12, sfx: 'blip' },
        { at: 0.7, sfx: 'bonk' },
        { at: 0.8, say: '是腳！他的腳在門裡了！' },
        ...tugs.map((at): Cue => ({ at, sfx: 'boing' })),
        { at: 2.85, sfx: 'rumble' },
        { at: 3.45, sfx: 'poof' },
        ...fall.cues,
        { at: 4.3, sfx: 'blip' },
      ],
    })
  })(),

  // 是頭！頭上有一個大包！——抬下巴、亮亮的光頭閃一下（叮！）；退後、低頭衝過去一撞，咚！門沒事，他彈回來坐在地上，
  // 頭上腫一個包，越腫越大；他哭著拍頭，把包壓回去（回到 W1）
  'try:頭': (() => {
    const BX = 92
    const CROWN = on(HOME, 0.525, 0.15)
    /** 頭頂的包（prop:bump，底部平的）：底邊貼在頭頂 */
    const BE = 7
    const BS = sizeFor(BE)
    const bumpOn = (crown: Vec): Vec => ({ x: crown.x, y: r1(crown.y + 1 - 0.459 * BE) })
    const SIT = bumpOn(on({ x: BX, y: G }, 0.515, 0.301))
    const CRY = bumpOn(on({ x: BX, y: G }, 0.525, 0.152))
    const PAT = bumpOn(on({ x: BX, y: G }, 0.506, 0.182))
    const HIT: Vec = { x: r1(HX + DW / 2), y: r1(G + (0.47 - 0.5) * S) }
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        house(), door(), knob(),
        { id: 'sm', emoji: SM('angry'), ...HOME, size: S },
        { id: 'bump', emoji: 'prop:bump', ...SIT, size: BS, float: true, hidden: true },
      ],
      moves: [
        // 抬下巴：我的頭最硬
        ss(0.1, 'smug'),
        { at: 0.1, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 退後助跑
        ss(0.65, 'walk'),
        { at: 0.65, actor: 'sm', do: 'moveTo', to: { x: 106, y: G }, dur: 0.4 },
        ss(1.1, 'headbutt'),
        { at: 1.1, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.3 },
        // 衝！咚！
        { at: 1.35, actor: 'sm', do: 'moveTo', to: { x: BUTT_X, y: G }, dur: 0.28, ease: 'in', anticipate: 3 },
        { at: 1.63, actor: 'sm', do: 'squash', amount: 0.2, dur: 0.2 },
        ss(1.7, 'surprised'),
        { at: 1.7, actor: 'sm', do: 'moveTo', to: { x: BX, y: G }, arc: 4, dur: 0.3, ease: 'out' },
        ss(2.0, 'dizzy'),
        // 腫一個包，越腫越大
        { at: 2.1, actor: 'bump', do: 'pop', dur: 0.2 },
        { at: 2.6, actor: 'bump', do: 'scaleTo', amount: 1.45, dur: 0.25, ease: 'back' },
        { at: 3.1, actor: 'bump', do: 'scaleTo', amount: 1.4, dur: 0.25, ease: 'back' },
        // 哭：站起來（包跟著頭往上）
        ss(3.65, 'cry'),
        { at: 3.65, actor: 'bump', do: 'moveTo', to: CRY, dur: 0.05 },
        { at: 3.7, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 拍頭：把包壓回去
        ss(4.35, 'facepalm'),
        { at: 4.35, actor: 'bump', do: 'moveTo', to: PAT, dur: 0.05 },
        { at: 4.4, actor: 'bump', do: 'scaleTo', amount: 0.3, dur: 0.3, ease: 'in' },
        { at: 4.7, actor: 'bump', do: 'vanish', dur: 0.1 },
        { at: 4.4, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
        // 回到門前，又生氣
        ss(5.0, 'angry'),
        { at: 5.0, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.4 },
        { at: 5.6, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.15, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
      ],
      fx: [
        { at: 0.12, kind: 'burst', ...CROWN, emoji: '✨', n: 6, scale: 0.9, dur: 0.55 },
        { at: 0.35, kind: 'burst', x: CROWN.x - 2, y: CROWN.y + 1, emoji: '🌟', n: 1, scale: 1.2, dur: 0.35 },
        { at: 1.1, kind: 'puff', x: 112, y: 77, dur: 0.4 },
        ...bang(1.63, HIT, 1.8).fx,
        { at: 2.0, kind: 'puff', x: BX, y: 77, dur: 0.45 },
        { at: 2.05, kind: 'dizzy', actor: 'sm', dur: 1.5 },
        { at: 3.75, kind: 'rain', actor: 'sm', emoji: '💧', n: 5, dur: 0.6 },
        { at: 4.45, kind: 'burst', ...PAT, emoji: '💨', n: 3, scale: 0.6, dur: 0.4 },
        glint(5.2),
        { at: 5.6, kind: 'pop', actor: 'sm', emoji: '💢', dur: 0.6 },
      ],
      camera: [
        START,
        { at: 0.1, dur: 0.35, do: 'punch', amount: 0.06, to: CROWN },
        ...bang(1.63, HIT, 1.8).camera,
        { at: 1.63, dur: 0.3, do: 'punch', amount: 0.06, to: HIT },
        { at: 2.6, dur: 0.25, do: 'punch', amount: 0.04, to: SIT },
        { at: 3.1, dur: 0.25, do: 'punch', amount: 0.05, to: SIT },
      ],
      cues: [
        { at: 0.12, sfx: 'blip' },
        { at: 1.1, sfx: 'whoosh' },
        { at: 1.63, sfx: 'bonk' },
        { at: 1.66, sfx: 'crack' },
        { at: 2.0, sfx: 'plop' },
        { at: 2.1, say: '是頭！頭上有一個大包！' },
        { at: 2.6, sfx: 'boing' },
        { at: 3.1, sfx: 'boing' },
        { at: 3.7, sfx: 'hic' },
        { at: 4.4, sfx: 'deflate' },
        { at: 5.2, sfx: 'blip' },
      ],
    })
  })(),

  // 是牙！門把在他的嘴裡！——咧嘴亮出兩排大白牙（叮！），咬住門把往後拉、拉……啵！門把被拔下來，他飛出去坐在地上，
  // 門把還咬在嘴裡；他眨眨眼，噗一聲吐出去，門把自己跳回門上（回到 W1）
  'try:牙': (() => {
    const BACK = 104
    const TEETH = on(HOME, 0.5, 0.3)
    const B1: Vec = { x: BITE.x + 2, y: BITE.y }
    /** dizzy 坐著時嘴巴在圖的 u 0.46、v 0.55 */
    const SIT_MOUTH = on({ x: BACK, y: G }, 0.46, 0.55)
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [house(), door(), { id: 'sm', emoji: SM('angry'), ...HOME, size: S }, knob()],
      moves: [
        // 亮牙齒
        ss(0.1, 'grin'),
        { at: 0.1, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 咬住門把
        ss(0.9, 'bite'),
        { at: 0.9, actor: 'sm', do: 'moveTo', to: BITE, dur: 0.25, ease: 'out' },
        // 往後拉：門把被拉出來一點點
        { at: 1.4, actor: 'sm', do: 'moveTo', to: B1, dur: 0.35, ease: 'out' },
        { at: 1.4, actor: 'knob', do: 'moveTo', to: BITE_MOUTH(B1), dur: 0.35, ease: 'out' },
        { at: 1.4, actor: 'sm', do: 'shake', amount: 0.6, dur: 0.9 },
        { at: 1.4, actor: 'knob', do: 'shake', amount: 0.6, dur: 0.9 },
        // 啵！門把下來了，他飛出去
        { at: 2.35, actor: 'sm', do: 'moveTo', to: { x: BACK, y: G }, arc: 8, dur: 0.45, ease: 'out' },
        { at: 2.35, actor: 'knob', do: 'moveTo', to: BITE_MOUTH({ x: BACK, y: G }), arc: 8, dur: 0.45, ease: 'out' },
        ss(2.8, 'dizzy'),
        { at: 2.8, actor: 'knob', do: 'moveTo', to: SIT_MOUTH, dur: 0.05 },
        // 眨眨眼……噗！吐出去，門把自己跳回門上
        { at: 3.6, actor: 'sm', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 3.6, actor: 'knob', do: 'hop', amount: 1.5, dur: 0.2 },
        { at: 4.2, actor: 'sm', do: 'squash', amount: -0.12, dur: 0.25 },
        { at: 4.25, actor: 'knob', do: 'moveTo', to: KNOB, arc: 12, dur: 0.55, ease: 'inOut' },
        { at: 4.25, actor: 'knob', do: 'spin', times: 2, dur: 0.55, pivot: 'center' },
        ss(4.3, 'surprised'),
        { at: 4.8, actor: 'knob', do: 'squash', amount: 0.3, dur: 0.2 },
        // 摸摸牙齒：還在
        ss(5.2, 'grin'),
        ss(5.75, 'angry'),
        { at: 5.75, actor: 'sm', do: 'moveTo', to: HOME, dur: 0.45 },
        { at: 6.35, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
      ],
      fx: [
        { at: 0.15, kind: 'burst', ...TEETH, emoji: '✨', n: 5, scale: 0.7, dur: 0.5 },
        { at: 0.55, kind: 'burst', x: TEETH.x - 3, y: TEETH.y, emoji: '✨', n: 1, scale: 1, dur: 0.3 },
        { at: 1.15, kind: 'burst', ...KNOB, emoji: '✨', n: 3, scale: 0.5, dur: 0.35 },
        { at: 1.6, kind: 'sweat', actor: 'sm', dx: 6, dur: 0.7 },
        { at: 2.35, kind: 'burst', ...KNOB, emoji: '💥', n: 1, scale: 1, dur: 0.35 },
        { at: 2.8, kind: 'puff', x: BACK, y: 77, dur: 0.45 },
        { at: 2.85, kind: 'dizzy', actor: 'sm', dur: 1.2 },
        { at: 3.65, kind: 'pop', actor: 'sm', emoji: '❓', dx: 6, dur: 0.6 },
        { at: 4.2, kind: 'burst', ...SIT_MOUTH, emoji: '💨', n: 2, scale: 0.7, dur: 0.35 },
        { at: 4.8, kind: 'burst', ...KNOB, emoji: '✨', n: 5, scale: 0.6, dur: 0.5 },
        { at: 5.25, kind: 'burst', x: r1(BACK), y: r1(G - 8), emoji: '✨', n: 3, scale: 0.6, dur: 0.4 },
      ],
      camera: [
        START,
        // 一開始推近他的牙
        frame(0.05, 0.3, { z: 2.1, c: { x: SX - 2, y: 54 } }),
        frame(0.85, 0.35, { z: 1.75, c: { x: 76, y: 58 } }),
        frame(2.3, 0.3, NEAR),
        { at: 2.35, dur: 0.3, do: 'shake', amount: 1.1 },
        // 門把咬在嘴裡：推近他的臉
        frame(2.85, 0.35, { z: 2.1, c: { x: SIT_MOUTH.x - 2, y: SIT_MOUTH.y - 2 } }),
        frame(4.1, 0.4, NEAR),
      ],
      cues: [
        { at: 0.15, sfx: 'blip' },
        { at: 0.55, sfx: 'blip' },
        { at: 1.15, sfx: 'clink' },
        { at: 1.45, sfx: 'rumble' },
        { at: 2.35, sfx: 'poof' },
        { at: 2.8, sfx: 'bonk' },
        { at: 2.9, say: '是牙！門把在他的嘴裡！' },
        { at: 4.25, sfx: 'whoosh' },
        { at: 4.8, sfx: 'clink' },
        { at: 5.25, sfx: 'blip' },
      ],
    })
  })(),

  // 他把家抱起來了！——氣得跺腳、深蹲抓住房子，嘿！整間房子舉過頭（還打哈欠）；三拍，門都還是關著的：
  // ① 抓著房子左右用力搖，門把叮叮響；② 把房子倒過來、單手頂著屋頂尖搖，煙囪掉出襪子（蓋在他頭上）、平底鍋、一隻嚇一跳的燕子；
  // ③ 翻回來，門把還閃一下笑他。他把家砰一聲放回去，哭了；頭上的襪子甩掉（W2）
  lift: (() => {
    // —— 房子、門板、門把一起動：整組繞房子的腳底轉 θ、縮 k 倍，房子的腳底落在 F（以地上的樣子為準算每一個的位置）
    const HF: Vec = { x: HX, y: HY + 0.42 * HS }
    const EFF: Record<string, number> = { house: HS, door: DE, knob: KE }
    const BASE: Record<string, Vec> = { house: { x: HX, y: HY }, door: DOOR, knob: KNOB }
    type Pose = { th: number; k: number; F: Vec }
    const placed = (id: string, p: Pose): Vec => {
      const e = EFF[id]
      const f = { x: BASE[id].x - HF.x, y: BASE[id].y + 0.42 * e - HF.y }
      const r = (p.th * Math.PI) / 180
      const fx = p.F.x + p.k * (f.x * Math.cos(r) - f.y * Math.sin(r))
      const fy = p.F.y + p.k * (f.x * Math.sin(r) + f.y * Math.cos(r))
      return { x: r1(fx), y: r1(fy - 0.42 * e) }
    }
    /** 換到下一個樣子（位置、轉的角度、大小都從上一個樣子算差） */
    const IDS = ['house', 'door', 'knob']
    const to = (at: number, from: Pose, p: Pose, dur: number, ease: Move['ease'] = 'inOut'): Move[] => IDS.flatMap((actor): Move[] => [
      { at, actor, do: 'moveTo', to: placed(actor, p), dur, ease },
      ...(p.th !== from.th ? [{ at, actor, do: 'rotateTo', amount: p.th - from.th, dur, ease } as Move] : []),
      ...(p.k !== from.k ? [{ at, actor, do: 'scaleTo', amount: +(p.k / from.k).toFixed(4), dur, ease } as Move] : []),
    ])
    const all = (m: Omit<Move, 'actor'>): Move[] => IDS.map((actor) => ({ ...m, actor }) as Move)
    const K = 0.75
    const GROUND: Pose = { th: 0, k: 1, F: HF }
    /** 舉在頭上：房子的底（腳底下 0.041 × 大小）放在 easy 兩手中間 */
    const UP: Pose = { th: 0, k: K, F: { x: SX, y: r1(on(HOME, 0.5, 0.205).y - 0.041 * HS * K) } }
    const rock = (th: number): Pose => ({ ...UP, th })
    /** 倒過來：屋頂尖（圖的 u 0.5、v 0.043）頂在 press 的手掌上 */
    const PALM = on(HOME, 0.28, 0.2)
    const FLIP: Pose = { th: 180, k: K, F: { x: PALM.x, y: r1(PALM.y - 0.5 - (0.92 - 0.043) * HS * K) } }
    /** 翻過去、翻回來：分四小步（每步 45°），門板門把才跟得上房子 */
    const turn = (at: number, a: Pose, b: Pose, step = 0.08): Move[] => {
      const out: Move[] = []
      let prev = a
      for (let i = 1; i <= 4; i++) {
        const q = i / 4
        const p: Pose = { th: a.th + (b.th - a.th) * q, k: K, F: { x: a.F.x + (b.F.x - a.F.x) * q, y: a.F.y + (b.F.y - a.F.y) * q } }
        out.push(...to(+(at + (i - 1) * step).toFixed(2), prev, p, step, 'linear'))
        prev = p
      }
      return out
    }
    /** 倒過來時煙囪口（圖的 u 0.755、v 0.05）：東西從這裡掉出來 */
    const CHIM = (() => {
      const f = { x: (0.755 - 0.5) * HS, y: (0.05 - 0.92) * HS }
      return { x: r1(FLIP.F.x - K * f.x), y: r1(FLIP.F.y - K * f.y) }
    })()
    /** 他的頭頂（press、easy、cry 都在圖的 u 0.55、v 0.2 上下）：襪子蓋在這裡 */
    const HEAD: Vec = on(HOME, 0.56, 0.2)
    const SOCK_ON: Vec = { x: HEAD.x, y: r1(HEAD.y - 2) }
    const ROCK = [1.85, 2.1, 2.35, 2.6]
    const KNOB_UP = placed('knob', UP)
    const FRAME_UP: Frame = { z: 1.32, c: { x: SX - 4, y: 45.5 } }
    return scene({
      duration: 8.0,
      bg: BG,
      actors: [
        house({ float: true }), door(), knob(),
        { id: 'sm', emoji: SM('angry'), ...HOME, size: S },
        { id: 'pan', emoji: 'prop:pan', ...CHIM, size: 12, float: true, hidden: true, pivot: 'center' },
        { id: 'bird', emoji: 'prop:swallow', ...CHIM, size: 11, float: true, hidden: true, flip: true },
        { id: 'sock', emoji: '🧦', ...CHIM, size: 10, float: true, hidden: true, pivot: 'center' },
      ],
      moves: [
        { at: 0.1, actor: 'sm', do: 'hop', amount: 3, dur: 0.25 },
        // 深蹲抓住房子：房子抖
        ss(0.5, 'squat'),
        { at: 0.6, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.6 },
        ...all({ at: 0.6, do: 'shake', amount: 0.4, dur: 0.6 }),
        // 嘿！舉過頭，還打哈欠
        ss(1.25, 'easy'),
        ...to(1.25, GROUND, UP, 0.3, 'back'),
        { at: 1.25, actor: 'sm', do: 'squash', amount: 0.1, dur: 0.25 },
        // ① 左右用力搖
        ss(1.8, 'strain'),
        ...ROCK.flatMap((at, i): Move[] => [
          ...to(at, rock(i === 0 ? 0 : i % 2 ? 12 : -12), rock(i % 2 ? -12 : 12), 0.25),
          { at, actor: 'sm', do: 'tilt', amount: i % 2 ? -5 : 5, dur: 0.25 },
        ]),
        ...to(2.85, rock(-12), UP, 0.2),
        // ② 倒過來：單手頂著屋頂尖
        ss(3.1, 'press'),
        ...turn(3.1, UP, FLIP),
        ...all({ at: 3.5, do: 'shake', amount: 1.1, dur: 0.9 }),
        { at: 3.5, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.9 },
        // 煙囪掉出東西：襪子（蓋在他頭上）、平底鍋、嚇一跳的燕子
        { at: 3.55, actor: 'sock', do: 'pop', dur: 0.1 },
        { at: 3.6, actor: 'sock', do: 'moveTo', to: SOCK_ON, arc: 3, dur: 0.3, ease: 'in' },
        { at: 3.6, actor: 'sock', do: 'spin', times: 1, dur: 0.3 },
        { at: 3.8, actor: 'pan', do: 'pop', dur: 0.1 },
        { at: 3.85, actor: 'pan', do: 'moveTo', to: { x: CHIM.x - 18, y: 74 }, arc: 4, dur: 0.4, ease: 'in' },
        { at: 3.85, actor: 'pan', do: 'spin', times: 1, dur: 0.4 },
        { at: 4.25, actor: 'pan', do: 'bounce', amount: 2, times: 1, dur: 0.3 },
        { at: 4.05, actor: 'bird', do: 'pop', dur: 0.15 },
        { at: 4.2, actor: 'bird', do: 'moveTo', to: { x: SX + 60, y: -16 }, dur: 0.8, ease: 'in' },
        // ③ 翻回來：門還是關著的
        ss(4.5, 'easy'),
        ...turn(4.5, FLIP, UP),
        { at: 4.95, actor: 'sm', do: 'tilt', amount: 4, dur: 0.3 },
        // 砰！放回去
        ss(5.3, 'strain'),
        ...to(5.4, UP, GROUND, 0.22, 'in'),
        { at: 5.4, actor: 'sock', do: 'moveTo', to: { x: SOCK_ON.x, y: SOCK_ON.y + 1 }, dur: 0.22 },
        { at: 5.62, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.25 },
        { at: 5.62, actor: 'sock', do: 'hop', amount: 2, dur: 0.25 },
        // 平底鍋被震飛出畫面
        { at: 5.64, actor: 'pan', do: 'moveTo', to: { x: -24, y: 70 }, arc: 10, dur: 0.6, ease: 'out' },
        { at: 5.64, actor: 'pan', do: 'spin', times: 2, dur: 0.6 },
        ...all({ at: 5.62, do: 'squash', amount: 0.06, dur: 0.25 }),
        // 哭了；頭上的襪子甩掉
        ss(6.0, 'cry'),
        { at: 6.0, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.0, actor: 'sock', do: 'moveTo', to: { x: SOCK_ON.x, y: r1(SOCK_ON.y - 2) }, dur: 0.1 },
        { at: 6.75, actor: 'sm', do: 'hop', amount: 4, dur: 0.3 },
        { at: 6.75, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.3 },
        { at: 6.78, actor: 'sock', do: 'moveTo', to: { x: 170, y: 40 }, arc: 12, dur: 0.75, ease: 'linear' },
        { at: 6.78, actor: 'sock', do: 'spin', times: 3, dur: 0.6 },
        { at: 7.4, actor: 'sock', do: 'vanish', dur: 0.05 },
        { at: 7.45, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 7.75, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.25 },
      ],
      fx: [
        { at: 0.15, kind: 'pop', actor: 'sm', emoji: '💢', dur: 0.6 },
        { at: 0.6, kind: 'sweat', actor: 'sm', dx: 6, dur: 0.6 },
        { at: 1.25, kind: 'puff', x: HX - 18, y: 77, dur: 0.5 },
        { at: 1.25, kind: 'puff', x: HX + 18, y: 77, dur: 0.5 },
        { at: 1.55, kind: 'zzz', x: SX - 2, y: 44, emoji: '💨', dur: 0.5 },
        ...ROCK.map((at): Fx => ({ at: at + 0.22, kind: 'burst', ...KNOB_UP, emoji: '✨', n: 2, scale: 0.5, dur: 0.3 })),
        { at: 3.55, kind: 'pop', actor: 'sm', emoji: '❗', dx: 8, dur: 0.5 },
        { at: 4.25, kind: 'puff', x: CHIM.x - 18, y: 77, dur: 0.35 },
        { at: 4.1, kind: 'burst', x: CHIM.x + 4, y: CHIM.y - 2, emoji: '❗', n: 1, scale: 0.8, dur: 0.4 },
        { at: 4.85, kind: 'burst', ...KNOB_UP, emoji: '✨', n: 4, scale: 0.7, dur: 0.5 },
        { at: 5.62, kind: 'puff', x: HX - 20, y: 77, dur: 0.6 },
        { at: 5.62, kind: 'puff', x: HX + 20, y: 77, dur: 0.6 },
        { at: 6.1, kind: 'rain', actor: 'sm', emoji: '💧', n: 5, dur: 0.7 },
        glint(7.0),
        { at: 7.1, kind: 'rain', actor: 'sm', emoji: '💧', n: 6, dur: 0.7 },
      ],
      camera: [
        START,
        // 舉起來：鏡頭剛好框住他＋頭上的房子
        frame(1.1, 0.35, FRAME_UP),
        { at: 1.3, dur: 0.3, do: 'shake', amount: 0.8 },
        { at: 3.5, dur: 0.9, do: 'shake', amount: 0.5 },
        frame(5.3, 0.3, NEAR),
        { at: 5.62, dur: 0.45, do: 'shake', amount: 2 },
      ],
      cues: [
        { at: 0.1, sfx: 'bonk' },
        { at: 0.6, sfx: 'rumble' },
        { at: 1.25, sfx: 'whoosh' },
        { at: 1.4, say: '他把家抱起來了！' },
        ...ROCK.map((at): Cue => ({ at: at + 0.22, sfx: 'clink' })),
        { at: 3.1, sfx: 'whoosh' },
        { at: 3.5, sfx: 'rumble' },
        { at: 3.9, sfx: 'plop' },
        { at: 4.25, sfx: 'clink' },
        { at: 4.1, sfx: 'boing' },
        { at: 4.5, sfx: 'whoosh' },
        { at: 4.85, sfx: 'blip' },
        { at: 5.62, sfx: 'bonk' },
        { at: 5.65, sfx: 'rumble' },
        { at: 6.05, sfx: 'hic' },
        { at: 6.78, sfx: 'whoosh' },
        { at: 7.0, sfx: 'blip' },
      ],
    })
  })(),

  // 是貓！小貓一推，門開了！——一隻很跩的小貓走過來，看他一眼，伸一隻小爪子輕輕一推，門「咿呀」慢慢開了；
  // 停一拍，他的下巴掉下來；再停一下，下巴又掉一截（喀）；小貓坐下來舔爪子、看都不看他，一隻蒼蠅飛進他張開的嘴裡
  'call:貓': (() => {
    /** gape 張大的嘴（圖的 u 0.43、v 0.45） */
    const MOUTH = on(HOME, 0.43, 0.45)
    return scene({
      duration: 6.8,
      bg: BG,
      actors: [
        house(), door(), knob(),
        { id: 'cat', emoji: 'prop:cat', ...CAT, size: CS, flip: true, hidden: true },
        { id: 'sm', emoji: SM('cry'), ...HOME, size: S },
        { id: 'fly', emoji: 'prop:fly', x: 140, y: 28, size: 7, float: true, hidden: true },
      ],
      moves: [
        { at: 0.05, actor: 'cat', do: 'enter', from: { x: -14, y: CG }, dur: 0.9, ease: 'out' },
        ss(0.4, 'surprised'),
        { at: 0.4, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 看他一眼，伸爪子輕輕一推
        { at: 1.0, actor: 'cat', do: 'tilt', amount: 8, dur: 0.3 },
        cs(1.35, 'cat-push'),
        ...doorOpen(1.55, 1.3),
        // 停一拍……下巴掉下來
        ss(3.25, 'gape'),
        { at: 3.25, actor: 'sm', do: 'squash', amount: -0.12, dur: 0.35 },
        // 安靜一下，下巴又掉一截：喀
        { at: 4.0, actor: 'sm', do: 'squash', amount: -0.16, dur: 0.4 },
        { at: 4.0, actor: 'sm', do: 'hop', amount: -1.5, dur: 0.35 },
        // 小貓坐下來舔爪子，看都不看他
        cs(4.2, 'cat-sit'),
        { at: 4.55, actor: 'cat', do: 'tilt', amount: -7, dur: 0.3 },
        { at: 5.0, actor: 'cat', do: 'tilt', amount: -7, dur: 0.3 },
        // 一隻蒼蠅飛進他的嘴裡
        { at: 4.5, actor: 'fly', do: 'pop', dur: 0.15 },
        { at: 4.55, actor: 'fly', do: 'moveTo', to: { x: 118, y: 44 }, dur: 0.35 },
        { at: 4.9, actor: 'fly', do: 'moveTo', to: { x: 106, y: 34 }, dur: 0.3 },
        { at: 5.2, actor: 'fly', do: 'moveTo', to: MOUTH, dur: 0.3, ease: 'in' },
        { at: 5.5, actor: 'fly', do: 'vanish', dur: 0.05 },
        { at: 5.55, actor: 'sm', do: 'squash', amount: 0.12, dur: 0.25 },
        { at: 5.55, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.0, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.35 },
        // 門自己晃一下
        { at: 6.1, actor: 'door', do: 'shake', amount: 0.3, dur: 0.3 },
        { at: 6.45, actor: 'cat', do: 'hop', amount: 1.5, dur: 0.2 },
      ],
      fx: [
        { at: 0.45, kind: 'pop', actor: 'sm', emoji: '❓', dx: 6, dur: 0.7 },
        { at: 1.1, kind: 'pop', actor: 'cat', emoji: '😼', dur: 0.6 },
        { at: 1.4, kind: 'burst', x: CAT.x + 7, y: CAT.y - 3, emoji: '✨', n: 3, scale: 0.5, dur: 0.35 },
        { at: 3.3, kind: 'burst', actor: 'sm', emoji: '❗', n: 1, scale: 1.2, dx: 8, dur: 0.5 },
        { at: 4.0, kind: 'sweat', actor: 'sm', dx: 7, dur: 0.8 },
        { at: 4.6, kind: 'burst', actor: 'cat', emoji: '✨', n: 3, scale: 0.5, dur: 0.4 },
        { at: 5.55, kind: 'pop', actor: 'sm', emoji: '❗', dx: 8, dur: 0.6 },
        { at: 5.0, kind: 'bubble', actor: 'cat', emoji: '😑', dur: 0.9 },
      ],
      camera: [
        START,
        // 小貓和門：推近
        frame(0.5, 0.45, { z: 1.8, c: { x: 68, y: 60 } }),
        // 停一拍以後退回來，看他的下巴
        frame(3.0, 0.3, NEAR),
        { at: 3.25, dur: 0.4, do: 'punch', amount: 0.08, to: on(HOME, 0.5, 0.35) },
        { at: 4.0, dur: 0.35, do: 'punch', amount: 0.06, to: MOUTH },
      ],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 0.6, sfx: 'tap' },
        { at: 1.3, say: '是貓！小貓一推，門開了！' },
        { at: 1.4, sfx: 'tap' },
        { at: 1.6, sfx: 'slide' },
        { at: 2.3, sfx: 'slide' },
        { at: 3.25, sfx: 'boing' },
        { at: 4.0, sfx: 'crack' },
        { at: 4.55, sfx: 'blip' },
        { at: 5.5, sfx: 'gulp' },
        { at: 6.1, sfx: 'slide' },
      ],
    })
  })(),

  // 是牛！牛飛到天上了！——一頭大牛從左邊跑進來，刨地、鼻孔噴氣，低頭衝過去撞門，咚！門一動也不動，牛被彈飛上天，
  // 在天上縮成一顆星，叮！牛的鈴鐺掉下來，噹！敲到他的光頭，他坐在地上又哭了（回到 W2）
  'call:牛': (() => {
    const WE = 34
    const WY = r1(77 + 0.04 * S - 0.459 * WE)
    const STAND = 30
    const HIT_X = r1(HX - 0.42 * WE)
    const SKY: Vec = { x: 52, y: 25 }
    const CROWN = on(HOME, 0.517, 0.211)
    const HIT = 1.3
    const fall = sitDown(4.3, SX)
    /** 牛的鼻子（朝右）：鼻孔噴氣 */
    const NOSE: Vec = { x: r1(STAND + 0.4 * WE), y: r1(WY + 0.12 * WE) }
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [
        house(), door(), knob(),
        { id: 'cow', emoji: 'prop:cow', x: STAND, y: WY, size: WE, flip: true, pivot: 'center', hidden: true },
        { id: 'sm', emoji: SM('cry'), ...HOME, size: S },
        { id: 'bell', emoji: '🔔', x: CROWN.x, y: 10, size: 8, float: true, pivot: 'center', hidden: true },
      ],
      moves: [
        { at: 0.05, actor: 'cow', do: 'enter', from: { x: -24, y: WY }, dur: 0.4, ease: 'out' },
        // 刨地兩下
        { at: 0.5, actor: 'cow', do: 'hop', amount: 1.5, dur: 0.18 },
        { at: 0.75, actor: 'cow', do: 'hop', amount: 1.5, dur: 0.18 },
        ss(0.3, 'surprised'),
        { at: 0.3, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 衝！咚！
        { at: 1.0, actor: 'cow', do: 'moveTo', to: { x: HIT_X, y: WY }, dur: 0.3, ease: 'in', anticipate: 3 },
        { at: HIT, actor: 'cow', do: 'squash', amount: 0.3, dur: 0.15 },
        // 彈飛上天，縮成一顆星
        { at: HIT + 0.12, actor: 'cow', do: 'swap', emoji: 'prop:cow-fly' },
        { at: HIT + 0.12, actor: 'cow', do: 'moveTo', to: SKY, dur: 0.85, ease: 'out' },
        { at: HIT + 0.12, actor: 'cow', do: 'spin', times: 2, dur: 0.85 },
        { at: HIT + 0.12, actor: 'cow', do: 'scaleTo', amount: 0.55, dur: 0.85, ease: 'in' },
        { at: HIT + 0.97, actor: 'cow', do: 'scaleTo', amount: 0.1, dur: 0.2, ease: 'in' },
        { at: HIT + 1.15, actor: 'cow', do: 'vanish', dur: 0.05 },
        ss(HIT + 0.05, 'eek'),
        { at: HIT + 0.05, actor: 'sm', do: 'hop', amount: 4, dur: 0.35 },
        // 看天上：一顆星
        ss(HIT + 0.6, 'surprised'),
        { at: HIT + 0.7, actor: 'sm', do: 'tilt', amount: 8, dur: 0.5 },
        ss(2.9, 'laugh'),
        { at: 2.9, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 3.3, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 鈴鐺掉下來，噹！
        ss(3.7, 'surprised'),
        { at: 3.7, actor: 'bell', do: 'pop', dur: 0.05 },
        { at: 3.75, actor: 'bell', do: 'moveTo', to: { x: CROWN.x, y: CROWN.y - 2 }, dur: 0.45, ease: 'in' },
        { at: 4.2, actor: 'bell', do: 'moveTo', to: { x: 150, y: 100 }, arc: 14, dur: 0.8, ease: 'linear' },
        { at: 4.2, actor: 'bell', do: 'spin', times: 2, dur: 0.8 },
        { at: 4.2, actor: 'sm', do: 'squash', amount: 0.15, dur: 0.2 },
        ...fall.moves,
        ss(5.5, 'cry'),
        { at: 5.5, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.3, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.4 },
        { at: 6.85, actor: 'sm', do: 'hop', amount: 2, dur: 0.2 },
      ],
      fx: [
        { at: 0.5, kind: 'puff', x: STAND - 8, y: 77, dur: 0.4 },
        { at: 0.75, kind: 'puff', x: STAND - 4, y: 77, dur: 0.4 },
        { at: 0.6, kind: 'burst', ...NOSE, emoji: '💨', n: 2, scale: 0.8, dur: 0.4 },
        { at: 0.4, kind: 'pop', actor: 'sm', emoji: '❗', dx: 6, dur: 0.5 },
        ...bang(HIT, { x: HX, y: 64 }, 2).fx,
        { at: HIT + 1.05, kind: 'burst', ...SKY, emoji: '⭐', n: 1, scale: 2.4, dur: 0.6 },
        { at: HIT + 1.05, kind: 'burst', ...SKY, emoji: '✨', n: 6, scale: 0.9, dur: 0.6 },
        { at: HIT + 1.75, kind: 'burst', ...SKY, emoji: '⭐', n: 1, scale: 2, dur: 0.5 },
        { at: 2.95, kind: 'burst', actor: 'sm', emoji: '😆', n: 2, dur: 0.6 },
        { at: 4.2, kind: 'burst', x: CROWN.x, y: CROWN.y - 2, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        ...fall.fx,
        { at: 5.6, kind: 'rain', actor: 'sm', emoji: '💧', n: 5, dur: 0.7 },
      ],
      camera: [
        START,
        // 拉遠一點：牛、門、天上的星都在畫面裡（牛飛出去也不追）
        frame(0.0, 0.4, { z: 1.25, c: { x: 74, y: 47 } }),
        ...bang(HIT, { x: HX, y: 64 }, 2).camera,
        frame(4.6, 0.5, NEAR),
      ],
      cues: [
        { at: 0.1, sfx: 'rumble' },
        { at: 0.5, sfx: 'tap' },
        { at: 0.75, sfx: 'tap' },
        { at: 1.0, sfx: 'whoosh' },
        { at: HIT, sfx: 'bonk' },
        { at: HIT + 0.05, sfx: 'crack' },
        { at: HIT + 0.12, sfx: 'boing' },
        { at: 1.6, say: '是牛！牛飛到天上了！' },
        { at: HIT + 1.05, sfx: 'blip' },
        { at: HIT + 1.75, sfx: 'blip' },
        { at: 3.75, sfx: 'whoosh' },
        { at: 4.2, sfx: 'clink' },
        ...fall.cues,
        { at: 5.55, sfx: 'hic' },
      ],
    })
  })(),

  // 是豹！太快了！豹在門上！——小豹跑太快煞不住，啪！整隻像海報一樣貼在門上，慢慢滑下來、掉在地上頭暈；
  // 他笑出來，小豹搖搖頭又衝出畫面，砰！撞到別的東西（回到 W2）
  'call:豹': (() => {
    const LE = 20
    const LG = r1(77 + 0.04 * S - 0.46 * LE)
    const ON_DOOR: Vec = { x: HX, y: r1(DOOR_TOP + 0.42 * LE) }
    const LOW: Vec = { x: HX, y: r1(DOOR_BOT - 0.55 * LE) }
    const ls = (at: number, emoji: string): Move => ({ at, actor: 'leo', do: 'swap', emoji: `prop:${emoji}` })
    return scene({
      duration: 6.9,
      bg: BG,
      actors: [
        house(), door(), knob(),
        { id: 'leo', emoji: 'prop:leopard-run', x: 34, y: LG, size: LE, flip: true, float: true, hidden: true },
        { id: 'sm', emoji: SM('cry'), ...HOME, size: S },
      ],
      moves: [
        { at: 0.05, actor: 'leo', do: 'enter', from: { x: -20, y: LG }, dur: 0.4, ease: 'in' },
        // 煞車煞不住
        ls(0.45, 'leopard-brake'),
        { at: 0.45, actor: 'leo', do: 'moveTo', to: { x: 50, y: LG }, dur: 0.25, ease: 'linear' },
        // 啪！貼在門上
        ls(0.7, 'leopard-splat'),
        { at: 0.7, actor: 'leo', do: 'flip' },
        { at: 0.7, actor: 'leo', do: 'moveTo', to: ON_DOOR, dur: 0.06 },
        { at: 0.76, actor: 'leo', do: 'squash', amount: 0.25, dur: 0.2 },
        ss(0.6, 'eek'),
        { at: 0.6, actor: 'sm', do: 'hop', amount: 4, dur: 0.35 },
        // 慢慢滑下來
        { at: 1.4, actor: 'leo', do: 'moveTo', to: LOW, dur: 1.5, ease: 'in' },
        ss(1.2, 'surprised'),
        ss(2.0, 'laugh'),
        { at: 2.0, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        { at: 2.5, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        // 掉在地上，頭暈
        ls(3.0, 'leopard-dizzy'),
        { at: 3.0, actor: 'leo', do: 'flip' },
        { at: 3.0, actor: 'leo', do: 'moveTo', to: { x: HX - 4, y: LG }, dur: 0.18, ease: 'in' },
        { at: 3.8, actor: 'leo', do: 'shake', amount: 0.6, dur: 0.35 },
        // 又衝出去，砰！
        ls(4.3, 'leopard-run'),
        { at: 4.3, actor: 'leo', do: 'flip' },
        { at: 4.35, actor: 'leo', do: 'moveTo', to: { x: -30, y: LG }, dur: 0.35, ease: 'in' },
        ss(4.85, 'surprised'),
        { at: 4.85, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
        ss(5.6, 'cry'),
        { at: 5.6, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.3, actor: 'sm', do: 'shake', amount: 0.4, dur: 0.4 },
      ],
      fx: [
        { at: 0.45, kind: 'puff', x: 40, y: 77, dur: 0.4 },
        { at: 0.6, kind: 'puff', x: 50, y: 77, dur: 0.4 },
        { at: 0.72, kind: 'burst', ...ON_DOOR, emoji: '💥', n: 1, scale: 1.4, dur: 0.35 },
        { at: 0.75, kind: 'pop', actor: 'sm', emoji: '❗', dx: 6, dur: 0.5 },
        { at: 2.05, kind: 'burst', actor: 'sm', emoji: '😆', n: 3, dur: 0.7 },
        { at: 3.05, kind: 'dizzy', actor: 'leo', dur: 1.2 },
        { at: 3.0, kind: 'puff', x: HX - 4, y: 77, dur: 0.4 },
        { at: 4.75, kind: 'burst', x: 20, y: 62, emoji: '💥', n: 1, scale: 1.6, dur: 0.4 },
        { at: 4.8, kind: 'burst', x: 22, y: 58, emoji: '⭐', n: 5, scale: 0.9, dur: 0.6 },
        { at: 4.9, kind: 'sweat', actor: 'sm', dx: 7, dur: 0.7 },
        { at: 5.7, kind: 'rain', actor: 'sm', emoji: '💧', n: 5, dur: 0.7 },
      ],
      camera: [
        START,
        // 貼在門上：推近門（他在右邊笑也看得到）
        frame(0.55, 0.3, { z: 1.7, c: { x: 70, y: 60 } }),
        { at: 0.72, dur: 0.35, do: 'shake', amount: 1.4 },
        frame(3.6, 0.5, NEAR),
        { at: 0.75, dur: 0.35, do: 'punch', amount: 0.07, to: ON_DOOR },
        { at: 4.75, dur: 0.35, do: 'shake', amount: 1.2 },
      ],
      cues: [
        { at: 0.05, sfx: 'whoosh' },
        { at: 0.45, sfx: 'slide' },
        { at: 0.72, sfx: 'plop' },
        { at: 0.74, sfx: 'bonk' },
        { at: 1.0, say: '是豹！太快了！豹在門上！' },
        { at: 1.5, sfx: 'slide' },
        { at: 3.0, sfx: 'plop' },
        { at: 4.35, sfx: 'whoosh' },
        { at: 4.75, sfx: 'bonk' },
        { at: 5.65, sfx: 'hic' },
      ],
    })
  })(),

  // 門要推，不是拉！——小貓把門關上；他伸一根手指、小指翹起來，輕輕一推，門開了；他傻眼、拍額頭，再秀二頭肌，小貓翻白眼
  push: (() => scene({
    duration: 6.4,
    bg: BG,
    actors: [
      house(), doorOpened(), knobOpened(),
      { id: 'cat', emoji: 'prop:cat-sit', ...CAT, size: CS, flip: true },
      { id: 'sm', emoji: SM('gape'), ...HOME, size: S },
    ],
    moves: [
      ...doorOpenNow,
      // 小貓把門關上
      cs(0.2, 'cat-push'),
      ...doorClose(0.3, 0.3),
      cs(0.75, 'cat-sit'),
      // 一根手指，輕輕一推
      ss(0.85, 'poke'),
      { at: 0.85, actor: 'sm', do: 'moveTo', to: { x: POKE_X, y: G }, dur: 0.35, ease: 'out' },
      ...doorOpen(1.3, 1.0),
      // 傻眼、拍額頭
      ss(2.45, 'gape'),
      { at: 2.45, actor: 'sm', do: 'squash', amount: -0.1, dur: 0.3 },
      ss(3.05, 'facepalm'),
      { at: 3.05, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
      // 秀二頭肌
      ss(3.8, 'show'),
      { at: 3.8, actor: 'sm', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.4, actor: 'cat', do: 'tilt', amount: -8, dur: 0.4 },
      ss(4.9, 'flex'),
      { at: 4.9, actor: 'sm', do: 'hop', amount: 2, dur: 0.25 },
      { at: 5.5, actor: 'sm', do: 'tilt', amount: -5, dur: 0.35 },
      { at: 6.0, actor: 'cat', do: 'hop', amount: 1.5, dur: 0.2 },
    ],
    fx: [
      { at: 0.6, kind: 'burst', x: HX, y: 66, emoji: '💨', n: 3, scale: 0.7, dur: 0.35 },
      { at: 1.3, kind: 'burst', ...on({ x: POKE_X, y: G }, 0.045, 0.476), emoji: '✨', n: 4, scale: 0.6, dur: 0.45 },
      { at: 3.1, kind: 'sweat', actor: 'sm', dx: 7, dur: 0.7 },
      { at: 3.85, kind: 'burst', actor: 'sm', emoji: '🎉', n: 6, dy: -4, scale: 1.1, dur: 0.8 },
      { at: 4.45, kind: 'bubble', actor: 'cat', emoji: '😑', dur: 1.0 },
      { at: 4.95, kind: 'burst', actor: 'sm', emoji: '✨', n: 5, dx: -10, dy: -4, scale: 0.9, dur: 0.6 },
    ],
    camera: [
      START,
      { at: 1.3, dur: 0.35, do: 'punch', amount: 0.06, to: on({ x: POKE_X, y: G }, 0.045, 0.476) },
    ],
    cues: [
      { at: 0.2, sfx: 'tap' },
      { at: 0.6, sfx: 'bonk' },
      { at: 0.9, say: '門要推，不是拉！' },
      { at: 1.3, sfx: 'tap' },
      { at: 1.35, sfx: 'slide' },
      { at: 2.45, sfx: 'boing' },
      { at: 3.05, sfx: 'tap' },
      { at: 3.8, sfx: 'cheer' },
      { at: 4.9, sfx: 'blip' },
    ],
  }))(),

  // 門太小了！他過不去！——他大搖大擺走進門，咚！卡住了——胸膛比門寬，擠扁了也過不去，啵一聲彈出來坐在地上；
  // 小貓從他腳邊走進去，門在他面前關上；小貓在窗戶裡舔爪子，他拍額頭哭了
  end: (() => {
    const IN: Vec = { x: HX + 1, y: G }
    const OUT = 96
    /** 左邊的窗戶（房子圖的 u 0.17～0.31、v 0.457～0.609）：小貓只露上半身，切口貼在窗台 */
    const WE = 13
    const WIN: Vec = { x: r1(HX + (0.242 - 0.5) * HS), y: r1(HY + (0.6 - 0.5) * HS - (0.6 - 0.5) * WE) }
    return scene({
      duration: 7.6,
      bg: BG,
      actors: [
        house(),
        { id: 'peek', emoji: 'prop:cat-sit', ...WIN, size: sizeFor(WE), float: true, flip: true, half: 'top', cut: 0.6, hidden: true },
        doorOpened(), knobOpened(),
        // 小貓排在他前面一格以前：走進門時從他腳後面過去
        { id: 'cat', emoji: 'prop:cat-sit', ...CAT, size: CS, flip: true },
        { id: 'sm', emoji: SM('flex'), x: POKE_X, y: G, size: S },
      ],
      moves: [
        ...doorOpenNow,
        // 大搖大擺走進門
        ss(0.2, 'walk'),
        { at: 0.2, actor: 'sm', do: 'moveTo', to: IN, dur: 0.6, ease: 'in' },
        // 咚！卡住：擠扁
        ss(0.85, 'squeeze'),
        { at: 0.85, actor: 'sm', do: 'stretchTo', amount: 0.88, dur: 0.15, ease: 'out' },
        { at: 0.85, actor: 'sm', do: 'scaleTo', amount: 0.88, dur: 0.15, ease: 'out' },
        { at: 1.1, actor: 'sm', do: 'shake', amount: 0.7, dur: 1.1 },
        { at: 1.4, actor: 'sm', do: 'scaleTo', amount: 0.97, dur: 0.3 },
        { at: 1.8, actor: 'sm', do: 'scaleTo', amount: +(1 / 0.97).toFixed(4), dur: 0.3 },
        // 啵！彈出來
        ss(2.35, 'surprised'),
        { at: 2.35, actor: 'sm', do: 'stretchTo', amount: +(1 / 0.88).toFixed(5), dur: 0.1 },
        { at: 2.35, actor: 'sm', do: 'scaleTo', amount: +(1 / 0.88).toFixed(5), dur: 0.1 },
        { at: 2.35, actor: 'sm', do: 'moveTo', to: { x: OUT, y: G }, arc: 6, dur: 0.4, ease: 'out' },
        ss(2.75, 'dizzy'),
        // 小貓從他後面走進去
        cs(3.0, 'cat'),
        { at: 3.05, actor: 'cat', do: 'moveTo', to: { x: HX + 2, y: CG }, dur: 0.5 },
        { at: 3.4, actor: 'cat', do: 'scaleTo', amount: 0.8, dur: 0.3 },
        { at: 3.6, actor: 'cat', do: 'vanish', dur: 0.25 },
        ss(3.3, 'surprised'),
        // 門在他面前關上
        ...doorClose(4.0, 0.25),
        ss(4.4, 'gape'),
        { at: 4.4, actor: 'sm', do: 'squash', amount: -0.1, dur: 0.3 },
        { at: 4.75, actor: 'sm', do: 'shake', amount: 0.5, dur: 0.3 },
        // 小貓在窗戶裡舔爪子
        { at: 5.0, actor: 'peek', do: 'pop', dur: 0.25 },
        { at: 5.45, actor: 'peek', do: 'tilt', amount: -8, dur: 0.3 },
        { at: 5.9, actor: 'peek', do: 'tilt', amount: -8, dur: 0.3 },
        { at: 6.9, actor: 'peek', do: 'hop', amount: 1, dur: 0.2 },
        ss(6.2, 'facepalm'),
        { at: 6.2, actor: 'sm', do: 'squash', amount: 0.08, dur: 0.2 },
        ss(6.85, 'cry'),
        { at: 6.85, actor: 'sm', do: 'hop', amount: 2.5, dur: 0.25 },
      ],
      fx: [
        { at: 0.85, kind: 'burst', x: HX - 12, y: 54, emoji: '💥', n: 1, scale: 1, dur: 0.3 },
        { at: 0.85, kind: 'burst', x: HX + 12, y: 54, emoji: '💥', n: 1, scale: 1, dur: 0.3 },
        { at: 1.3, kind: 'sweat', actor: 'sm', dx: 7, dur: 0.8 },
        { at: 2.35, kind: 'burst', x: HX, y: 58, emoji: '💨', n: 4, scale: 0.8, dur: 0.4 },
        { at: 2.75, kind: 'puff', x: OUT, y: 77, dur: 0.45 },
        { at: 2.8, kind: 'dizzy', actor: 'sm', dur: 0.6 },
        { at: 4.25, kind: 'burst', x: HX, y: 66, emoji: '💨', n: 3, scale: 0.7, dur: 0.35 },
        { at: 5.05, kind: 'burst', ...WIN, emoji: '✨', n: 3, scale: 0.5, dur: 0.4 },
        { at: 6.25, kind: 'sweat', actor: 'sm', dx: 7, dur: 0.6 },
        { at: 6.9, kind: 'rain', actor: 'sm', emoji: '💧', n: 5, dur: 0.7 },
      ],
      camera: [
        START,
        { at: 0.85, dur: 0.35, do: 'shake', amount: 1.2 },
        frame(0.8, 0.3, { z: 1.8, c: { x: HX + 2, y: 58 } }),
        frame(2.3, 0.35, NEAR),
        { at: 4.25, dur: 0.3, do: 'shake', amount: 0.8 },
        // 窗戶裡的小貓＋關上的門：推近（中心偏左，他不在框裡，不會被切一半）
        frame(4.95, 0.35, { z: 2.2, c: { x: 36, y: 60 } }),
        frame(5.95, 0.35, NEAR),
      ],
      cues: [
        { at: 0.3, sfx: 'tap' },
        { at: 0.85, sfx: 'bonk' },
        { at: 1.1, say: '門太小了！他過不去！' },
        { at: 1.2, sfx: 'rumble' },
        { at: 2.35, sfx: 'poof' },
        { at: 2.75, sfx: 'plop' },
        { at: 3.1, sfx: 'tap' },
        { at: 4.25, sfx: 'bonk' },
        { at: 4.4, sfx: 'boing' },
        { at: 5.05, sfx: 'blip' },
        { at: 6.2, sfx: 'tap' },
        { at: 6.9, sfx: 'hic' },
      ],
    })
  })(),
}

export default scenes
