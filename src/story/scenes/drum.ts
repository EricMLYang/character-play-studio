import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import { flameJet } from '../../anim/shape'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 雷公打雷：好久沒下雨，田乾了，田裡的兩隻蛙渴得吐舌頭。雷公（hero:thunder）飛來要打雷下雨，搬出一面大鼓——噗！鼓面破了一個大洞。
// 這本的笑點是「打」：雷公 G 表的 smash（雙手往前下方用力一敲，手上沒拿鼓，鼓槌的圓球頭停在左前方、腰那麼高）敲在各種東西上，
// 每一種敲下去的聲音和下場都不一樣（音效：大鼓 deflate「噗」、羊 poof「噗噗」軟軟的、米 crack 脆的＋tap 啵啵啵、熊 bonk＋rumble 很響、
// 雲 plop＋boing 軟軟彈彈、日 clink「鏘」、山 bonk 之後過一會兒 rumble 回音）。
// 田裡沒有水：大太陽、乾裂的田，兩隻蛙吐著舌頭喘；一隻蛙跳進田裡想泡水，噗一聲揚起一團灰、整隻摔扁。遠遠的天邊閃一下、轟隆一聲。
// 雷公來了：他從右邊拍著翅膀飛進來降落、得意亮相，蛙歡呼；他指著天，一面大鼓從天上咚一聲掉下來，他走到鼓前舉槌蓄力。
// 有一個大洞：一敲——噗！鼓面破一個大洞、冒一縷煙；他愣住、再敲一下還是噗，哭出來；氣得把破鼓舉起來往後一丟，走回原地托著下巴想（W1）。
// 他打羊（全部都要）：一隻毛茸茸的綿羊從天上掉下來；他敲羊屁股，軟綿綿的被彈回來；氣到亂敲，噗噗噗羊毛滿天飛，
//   羊毛全黏在他身上（G 表 wool）變成一隻羊，光溜溜的羊害羞跑掉；他一抖，羊毛飛走（回到 W1）。
// 他打米：一大袋米咚一聲掉下來；他一敲帶電，袋子發抖、啵啵啵爆出爆米花，砰！一場爆米花雨；蛙張嘴接著吃好開心——吃完更渴了（回到 W1）。
// 他打熊：一隻睡著的大熊從天上掉下來還在睡；他飛到熊肚子上一敲，咚！好響，像打雷！再敲一下，熊醒了站起來吼，換熊打他的頭兩下（G 表 bump）；
//   熊走掉，他暈完了回原地（回到 W1）。
// 雷公好累：他累癱坐地（G 表 slump），一隻蛙渴得哭、一隻倒下去；天上飄來一朵胖胖的白雲，蛙看到了跳起來叫他（W2：他手放耳邊聽蛙說）。
// 蛙說打雲（對的）：他飛上去一敲，雲憋著嘴……哇一聲哭出來——下雨了！他飛下來亮相，蛙跳起來接雨，田變綠。
// 蛙說打日：他飛上去敲太陽，鏘！太陽氣得變好大、好熱，他的屁屁著火（G 表 hotbutt），一屁股坐進田裡——田是乾的，只揚起一團灰；
//   火自己噗一聲熄了，太陽縮回去偷笑（回到 W2）。
// 蛙說打山：一座大山從地上冒出來；他飛過去一敲，咚……沒聲音，他得意；過一會兒回音「轟」一聲傳回來，把他吹飛出畫面（G 表 blown），
//   再從天上掉回來摔扁；山沉回地下（回到 W2）。
// 下雨了：田裡積了一攤水，一隻蛙跳進去游泳、一隻接雨喝，他仰頭喝雨水（G 表 drink）、開心跳舞。
// 回馬槍：雲哭完了，飄到他頭上只對著他下雨（他濕透，G 表 soaked）；雲變成烏雲壞壞一笑——啪！一道小閃電打在他的屁屁上（主角館名字動畫那一招，這本只用一次），
//   他彈上天、落地全身焦黑；雲和蛙笑翻，他氣得舉槌追著雲飛出畫面。
//
// 站位（接戲靠這幾個數字）：雷公 size 40（S）站在 TX（朝左）；乾掉的田在 FX、兩隻蛙在 F1X、F2X 坐在田的前排；日公公一直掛在左上 SUN。
// W1（等「他打＿」）：ponder 站在 TX，兩隻蛙 frog-thirsty。W2（等「蛙說，打＿」）：listen 站在 TX，雲 cloud-happy 在 CLOUD，
// 左邊的蛙（f1）換成開心的 frog（叫他打雲），右邊的蛙（f2）frog-thirsty。
// 鏡頭每一段都自己寫：地上的戲是 FRAME（他佔畫面高度六成、田和蛙都在），雲出現以後是 FRAME2（往上一點，雲也在）；飛上天的段落定在 SKY／SUNF，不讓自動取景追上去。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
/** 很熱的大晴天：淺藍的天、偏黃的地 */
const BG = { top: '#8FD0F2', bottom: '#FFF0C6', floor: '#C2C36C', scenery: 'hills' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 要畫出來 eff 那麼大的小東西，劇本要寫多大（引擎會把 34 以下的放大，castScale；float 的以中心放大） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** float 的道具（內容的底在圖的 v 0.961）：底部落在 p 時，顯示大小 d 的中心 */
const seat = (p: Vec, d: number, sink = 0): Vec => ({ x: r1(p.x), y: r1(p.y + sink - 0.461 * d) })

// —— 雷公
const S = 40
const G = gy(S)
const TX = 108
const TH = (pose: string) => `hero:thunder/${pose}`
const ts = (at: number, pose: string): Move => ({ at, actor: 'th', do: 'swap', emoji: TH(pose) })
const th = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'th', emoji: TH(pose), x: TX, y: G, size: S, ...more })
/** smash 的鼓槌圓球頭在圖的 u 0.15、v 0.79（量過成品）：要敲到 p，他要站在（飛在）這裡 */
const airFor = (p: Vec): Vec => ({ x: r1(p.x + 0.35 * S), y: r1(p.y - 0.29 * S) })
/** windup 的鼓槌圓球頭（u 0.33、v 0.15）：蓄力時冒電光的地方 */
const malletUp = (p: Vec): Vec => ({ x: r1(p.x - 0.17 * S), y: r1(p.y - 0.35 * S) })
/** 頭頂（被打、腫包的地方） */
const headTop = (x: number, y = G): Vec => ({ x: r1(x - 0.03 * S), y: r1(y - 0.16 * S) })
/**
 * 舉槌蓄力 → 用力敲：t 是敲到的那一刻、p 是敲到的那一點。蓄力時他跳（飛）到敲得到 p 的地方（airFor），
 * 敲完停在那裡（要落地由呼叫的人寫 land）。
 */
const swing = (t: number, p: Vec, charge = 0.4): { moves: Move[]; fx: Fx[] } => {
  const a = airFor(p)
  return {
    moves: [
      ts(r1(t - charge), 'windup'),
      { at: r1(t - charge), actor: 'th', do: 'moveTo', to: a, dur: r1(charge * 0.7), ease: 'out' },
      { at: r1(t - charge + 0.02), actor: 'th', do: 'squash', amount: -0.12, dur: r1(charge - 0.05) },
      ts(t, 'smash'),
      { at: t, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 },
    ],
    fx: [
      { at: r1(t - charge + 0.05), kind: 'burst', ...malletUp(a), emoji: '⚡', n: 3, scale: 0.5, dur: 0.35 },
      { at: r1(t - 0.08), kind: 'swoosh', actor: 'th', to: p, dur: 0.2 },
      { at: t, kind: 'burst', ...p, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
    ],
  }
}
/** 從半空中落回地上的 x */
const land = (at: number, x: number, dur = 0.2): Move => ({ at, actor: 'th', do: 'moveTo', to: { x, y: G }, dur, ease: 'in' })

// —— 田、蛙、日公公
const FX = 48
const FS = 50
const FIELD_W = 1.25
const field = (emoji = 'prop:field-dry'): Actor => ({ id: 'field', emoji, x: FX, y: gy(FS), size: FS })
/** 田壓寬一點（每一段一開始就是這個樣子） */
const FIELD0: Move = { at: 0, actor: 'field', do: 'stretchTo', amount: FIELD_W, dur: 0 }
/** 蛙：好渴的那張（frog-thirsty）撐滿畫布，開心的 frog／frog-jump 只佔 0.79：換過去要放大 K 倍 */
const FD = 17
const FSZ = sizeFor(FD)
const K = 1.27
const FROG_Y = 74
const F1X = 30
const F2X = 50
const FSZ_K = sizeFor(FD * K)
const frogAt = (x: number, y = FROG_Y) => seat({ x, y }, FD)
const frog = (id: 'f1' | 'f2', more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:frog-thirsty', ...frogAt(id === 'f1' ? F1X : F2X), size: FSZ, float: true, flip: true, ...more })
/** 一開場就是開心的蛙（上一段換成開心、放大 K 倍的那個大小） */
const frogHappy = (id: 'f1' | 'f2', more: Partial<Actor> = {}): Actor => frog(id, { emoji: 'prop:frog', size: FSZ_K, ...more })
/** 好渴 → 開心（放大 K）；開心 → 好渴（縮回來） */
const frogUp = (at: number, id: string, emoji = 'prop:frog'): Move[] => [
  { at, actor: id, do: 'swap', emoji },
  { at, actor: id, do: 'scaleTo', amount: K, dur: 0.01 },
]
const frogDown = (at: number, id: string): Move[] => [
  { at, actor: id, do: 'swap', emoji: 'prop:frog-thirsty' },
  { at, actor: id, do: 'scaleTo', amount: +(1 / K).toFixed(4), dur: 0.01 },
]
/** 喘氣：一下一下拉長 */
const pant = (id: string, t0: number, t1: number, step = 0.5): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1; at = r1(at + step)) out.push({ at, actor: id, do: 'squash', amount: -0.07, dur: r1(step * 0.8) })
  return out
}
const hopFrog = (id: string, times: number[], amount = 3): Move[] => times.map((at): Move => ({ at, actor: id, do: 'hop', amount, dur: 0.25 }))
const SUN: Vec = { x: 30, y: 29 }
const sun = (more: Partial<Actor> = {}): Actor => ({ id: 'sun', emoji: 'prop:sun-hot', ...SUN, size: 18, float: true, pivot: 'center', ...more })
/** 太陽一鼓一鼓地曬 */
const sunPulse = (t0: number, t1: number): Move[] => {
  const out: Move[] = []
  for (let at = t0; at < t1; at = r1(at + 1.0)) out.push({ at, actor: 'sun', do: 'squash', amount: -0.1, dur: 0.5 })
  return out
}

// —— 雲（第二個選的頁）
const CLOUD: Vec = { x: 66, y: 27 }
const CS = 30
/** cloud-cry 的雲身比 cloud-happy 高 0.225 × size（下面多了雨滴）：換過去往下移這麼多，雲身才在原地 */
const CRY_DY = r1(0.225 * CS)
const CLOUD_CRY: Vec = { x: CLOUD.x, y: r1(CLOUD.y + CRY_DY) }
const cloud = (more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: 'prop:cloud-happy', ...CLOUD, size: CS, float: true, ...more })
/** 雲哭的時候下的雨：一陣一陣 */
const rainFx = (times: number[], x: number, y: number, n = 7): Fx[] => times.map((at, i): Fx => ({ at, kind: 'rain', x: x + (i % 2 ? 6 : -6), y, emoji: '💧', n, dur: 1.0 }))

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
/** 地上的戲：他、田、兩隻蛙都在，他佔畫面高度六成 */
const FRAME: Frame = { z: 1.4, c: { x: 76, y: 52 } }
/** 雷公還沒來：田和蛙放中間 */
const DRY: Frame = { z: 2.3, c: { x: 47, y: 59.5 } }
/** 雲出現以後：往上一點 */
const FRAME2: Frame = { z: 1.3, c: { x: 74, y: 46 } }
/** 飛到雲旁邊 */
const SKY: Frame = { z: 1.3, c: { x: 76, y: 37 } }
/** 飛到太陽旁邊 */
const SUNF: Frame = { z: 1.3, c: { x: 64, y: 38 } }
/** 舉槌蓄力敲大鼓：推近 */
const PUSH: Frame = { z: 1.45, c: { x: 80, y: 54 } }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
const START = frame(-0.3, 0, FRAME)
const START2 = frame(-0.3, 0, FRAME2)

// —— 大鼓：鼓面正中間是他站在 DRUM_TX 時鼓槌敲到的地方
const DS = 40
const DX = 82
/** 鼓面正中間（破洞的地方） */
const HOLE: Vec = { x: DX, y: r1(gy(DS) + 0.077 * DS) }
/** 他走到鼓前站在這裡，跳起來敲 HOLE */
const DRUM_TX = airFor(HOLE).x

/** W1 的底：日公公、乾掉的田、兩隻好渴的蛙 */
const W1_ACTORS = (): Actor[] => [sun(), field(), frog('f1'), frog('f2')]
/** 選項演完走回 TX、托下巴（W1） */
const backToW1 = (t: number, from: number): Move[] => [
  ...(Math.abs(from - TX) > 1 ? [ts(t, 'walk'), { at: r1(t + 0.05), actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.5 } as Move] : []),
  ts(r1(t + 0.6), 'ponder'),
  { at: r1(t + 0.95), actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
]

const scenes: Scenes = {
  // 田裡沒有水。蛙好想喝水。——大太陽一鼓一鼓地曬，乾裂的田、枯掉的小苗，兩隻蛙吐著舌頭喘；田裂一下冒一團灰；
  // 右邊的蛙跳進田裡想泡水——噗！揚起一團灰、整隻摔扁，再慢慢爬起來；左邊的蛙想著一滴水。遠遠的天邊閃一下、轟隆一聲，兩隻蛙抬頭看
  dry: scene({
    duration: 6.0,
    bg: BG,
    actors: W1_ACTORS(),
    moves: [
      FIELD0,
      ...sunPulse(0.1, 5.9),
      ...pant('f1', 0.1, 3.5),
      ...pant('f2', 0.35, 1.7),
      // 田裂一下
      { at: 1.0, actor: 'field', do: 'shake', amount: 0.6, dur: 0.3 },
      // 右邊的蛙跳進田裡：噗，一團灰，摔扁
      ...frogUp(1.75, 'f2', 'prop:frog-jump'),
      { at: 1.8, actor: 'f2', do: 'moveTo', to: frogAt(42, 68), arc: 9, dur: 0.45 },
      { at: 2.25, actor: 'f2', do: 'swap', emoji: 'prop:frog-flat' },
      { at: 2.25, actor: 'f2', do: 'scaleTo', amount: +(1 / K).toFixed(4), dur: 0.01 },
      { at: 2.25, actor: 'f2', do: 'squash', amount: 0.3, dur: 0.3 },
      { at: 2.9, actor: 'f2', do: 'shake', amount: 0.5, dur: 0.3 },
      // 慢慢爬起來，走回原位
      { at: 3.4, actor: 'f2', do: 'swap', emoji: 'prop:frog-thirsty' },
      { at: 3.45, actor: 'f2', do: 'moveTo', to: frogAt(F2X), arc: 3, dur: 0.4 },
      ...pant('f2', 3.9, 4.5),
      // 左邊的蛙想著一滴水
      { at: 3.6, actor: 'f1', do: 'tilt', amount: -8, dur: 0.5 },
      // 遠遠的天邊閃一下：兩隻蛙抬頭看
      ...hopFrog('f1', [4.55]),
      ...hopFrog('f2', [4.65]),
      { at: 5.0, actor: 'f1', do: 'tilt', amount: -10, dur: 0.6 },
      { at: 5.05, actor: 'f2', do: 'tilt', amount: -10, dur: 0.6 },
      ...pant('f1', 5.3, 5.95, 0.3),
      ...pant('f2', 5.4, 5.95, 0.3),
    ],
    fx: [
      ...[0.3, 1.3, 2.3, 3.3, 4.3, 5.3].map((at, i): Fx => ({ at, kind: 'pop', ...(i % 2 ? { x: F2X + 5, y: 58 } : { x: F1X + 5, y: 58 }), emoji: '🥵', scale: 0.6, dur: 0.6 })),
      { at: 0.8, kind: 'sweat', actor: 'f1', dur: 0.8 },
      { at: 1.0, kind: 'puff', x: 40, y: 70, dur: 0.5 },
      { at: 1.05, kind: 'puff', x: 58, y: 66, dur: 0.5 },
      { at: 2.25, kind: 'burst', x: 42, y: 68, emoji: 'prop:smoke', n: 1, scale: 1.1, dur: 0.5 },
      { at: 2.3, kind: 'puff', x: 42, y: 70, dur: 0.6 },
      { at: 2.4, kind: 'dizzy', x: 42, y: 62, dur: 0.8 },
      { at: 3.6, kind: 'bubble', actor: 'f1', emoji: '💧', dur: 1.2 },
      { at: 4.4, kind: 'burst', x: 76, y: 45, emoji: '⚡', n: 3, scale: 0.6, dur: 0.4 },
      { at: 4.55, kind: 'pop', actor: 'f1', emoji: '❗', dur: 0.5 },
      { at: 4.65, kind: 'pop', actor: 'f2', emoji: '❗', dur: 0.5 },
      { at: 5.2, kind: 'burst', x: 74, y: 47, emoji: '⚡', n: 2, scale: 0.5, dur: 0.35 },
    ],
    camera: [frame(-0.3, 0, DRY), { at: 1.0, dur: 0.3, do: 'punch', amount: 0.04, to: { x: FX, y: 68 } }, { at: 2.25, dur: 0.3, do: 'shake', amount: 0.8 }],
    cues: [
      { at: 0.4, say: '田裡沒有水。蛙好想喝水。' },
      { at: 1.0, sfx: 'crack' },
      { at: 1.8, sfx: 'boing' },
      { at: 2.25, sfx: 'poof' },
      { at: 3.6, sfx: 'bubble' },
      { at: 4.4, sfx: 'rumble' },
      { at: 4.6, sfx: 'blip' },
      { at: 5.2, sfx: 'rumble' },
    ],
  }),

  // 雷公來了！他要打雷下雨！——他從右上拍著翅膀飛進來、降落、得意亮相（那圈鼓發金光），兩隻蛙開心地跳；
  // 他指著天，一面大鼓從天上咚一聲掉在他前面；他走到鼓前，舉起鼓槌蓄力、發抖、冒電光
  come: scene({
    duration: 6.6,
    bg: BG,
    actors: [...W1_ACTORS(), { id: 'drum', emoji: 'prop:big-drum', x: DX, y: gy(DS), size: DS, hidden: true }, th('fly', { x: 186, y: 22, hidden: true })],
    moves: [
      FIELD0,
      ...sunPulse(0.1, 2.0),
      { at: 0.02, actor: 'th', do: 'pop', dur: 0.01 },
      { at: 0.02, actor: 'th', do: 'moveTo', to: { x: TX + 4, y: G - 16 }, dur: 0.9, ease: 'out' },
      { at: 0.95, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.3, ease: 'in' },
      ts(1.25, 'idle'),
      // 蛙：看到了！好開心
      ...hopFrog('f1', [0.5]),
      ...hopFrog('f2', [0.6]),
      ...frogUp(0.9, 'f1'),
      ...frogUp(1.0, 'f2'),
      ...hopFrog('f1', [1.5, 1.95, 3.5]),
      ...hopFrog('f2', [1.65, 2.1, 3.6]),
      // 得意亮相
      ts(1.5, 'show'),
      { at: 1.5, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
      // 指著天：大鼓掉下來
      ts(2.5, 'point'),
      { at: 2.5, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
      { at: 2.8, actor: 'drum', do: 'drop', dur: 0.45 },
      { at: 3.25, actor: 'drum', do: 'squash', amount: 0.15, dur: 0.25 },
      { at: 3.3, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
      ts(3.6, 'smug'),
      { at: 3.65, actor: 'th', do: 'tilt', amount: 5, dur: 0.35 },
      // 走到鼓前，舉槌蓄力
      ts(4.1, 'walk'),
      { at: 4.1, actor: 'th', do: 'moveTo', to: { x: DRUM_TX, y: G }, dur: 0.5 },
      ts(4.7, 'windup'),
      { at: 4.72, actor: 'th', do: 'squash', amount: -0.12, dur: 0.8 },
      { at: 5.4, actor: 'th', do: 'shake', amount: 0.5, dur: 1.2 },
      { at: 5.6, actor: 'drum', do: 'shake', amount: 0.2, dur: 0.3 },
      { at: 5.0, actor: 'f1', do: 'tilt', amount: -6, dur: 0.5 },
      { at: 5.1, actor: 'f2', do: 'tilt', amount: -6, dur: 0.5 },
    ],
    fx: [
      { at: 0.1, kind: 'burst', x: 150, y: 26, emoji: '⚡', n: 3, scale: 0.8, dur: 0.4 },
      { at: 0.55, kind: 'pop', actor: 'f1', emoji: '❗', dur: 0.5 },
      { at: 1.25, kind: 'puff', x: TX, y: 77, dur: 0.5 },
      { at: 1.55, kind: 'burst', actor: 'th', emoji: '✨', n: 8, dy: -10, dur: 0.8 },
      { at: 1.6, kind: 'burst', x: 40, y: 58, emoji: '🎵', n: 3, dur: 0.7 },
      { at: 3.25, kind: 'puff', x: DX, y: 77, dur: 0.5 },
      { at: 3.3, kind: 'burst', x: DX, y: 44, emoji: '✨', n: 5, dur: 0.5 },
      { at: 3.6, kind: 'burst', x: 40, y: 58, emoji: '🎵', n: 3, dur: 0.6 },
      ...[4.8, 5.3, 5.8, 6.3].map((at): Fx => ({ at, kind: 'burst', ...malletUp({ x: DRUM_TX, y: G }), emoji: '⚡', n: 3, scale: 0.55, dur: 0.35 })),
      { at: 5.5, kind: 'sweat', actor: 'th', dur: 0.8 },
    ],
    camera: [
      frame(-0.3, 0, DRY),
      // 他飛進來：鏡頭從田上拉開、往右讓出位置
      frame(0.05, 1.0, FRAME),
      { at: 1.25, dur: 0.25, do: 'shake', amount: 0.6 },
      { at: 3.25, dur: 0.3, do: 'shake', amount: 1.0 },
      // 蓄力：慢慢推近
      frame(4.7, 1.4, PUSH),
    ],
    cues: [
      { at: 0.05, sfx: 'whoosh' },
      { at: 0.1, sfx: 'rumble' },
      { at: 1.25, sfx: 'plop' },
      { at: 1.4, say: '雷公來了！他要打雷下雨！' },
      { at: 1.6, sfx: 'cheer' },
      { at: 2.8, sfx: 'whoosh' },
      { at: 3.25, sfx: 'bonk' },
      { at: 4.7, sfx: 'whoosh' },
      { at: 5.4, sfx: 'rumble' },
      { at: 6.2, sfx: 'blip' },
    ],
  }),

  // 有一個大洞！沒有雷了！——一敲——噗！鼓面破了一個大洞、冒一縷煙；他愣住，蛙也愣住；再敲一下還是噗（槌子穿過洞），他哭出來、蛙垂頭；
  // 他氣得把破鼓舉起來往後一丟（天邊叮一聲），走回原地托著下巴想（W1）
  hole: (() => {
    const UP = airFor(HOLE)
    const ABOVE: Vec = { x: r1(DRUM_TX + 6), y: r1(G - 0.62 * S) }
    return scene({
      duration: 7.2,
      bg: BG,
      actors: [sun(), field(), frogHappy('f1'), frogHappy('f2'), { id: 'drum', emoji: 'prop:big-drum', x: DX, y: gy(DS), size: DS, pivot: 'center' }, th('windup', { x: DRUM_TX })],
      moves: [
        FIELD0,
        // 跳起來
        { at: 0, actor: 'th', do: 'moveTo', to: UP, dur: 0.25, ease: 'out' },
        { at: 0, actor: 'th', do: 'squash', amount: -0.15, dur: 0.25 },
        // 噗！
        ts(0.3, 'smash'),
        // 落地往後退一步：破洞整個露出來
        land(0.6, r1(DRUM_TX + 8), 0.3),
        { at: 0.3, actor: 'th', do: 'squash', amount: 0.18, dur: 0.2 },
        { at: 0.32, actor: 'drum', do: 'swap', emoji: 'prop:big-drum-broken' },
        { at: 0.32, actor: 'drum', do: 'moveTo', to: { x: r1(DX + 0.02 * DS), y: gy(DS) }, dur: 0.01 },
        { at: 0.32, actor: 'drum', do: 'squash', amount: -0.1, dur: 0.3 },
        // 愣住
        ts(0.9, 'huh'),
        { at: 1.3, actor: 'th', do: 'tilt', amount: -7, dur: 0.4 },
        { at: 0.95, actor: 'f1', do: 'hop', amount: 2, dur: 0.2 },
        { at: 1.0, actor: 'f2', do: 'hop', amount: 2, dur: 0.2 },
        // 再敲一下：還是噗
        ts(1.8, 'windup'),
        { at: 1.8, actor: 'th', do: 'moveTo', to: UP, dur: 0.25, ease: 'out' },
        { at: 1.82, actor: 'th', do: 'squash', amount: -0.1, dur: 0.25 },
        ts(2.1, 'smash'),
        land(2.35, r1(DRUM_TX + 8), 0.3),
        { at: 2.1, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 },
        { at: 2.12, actor: 'drum', do: 'shake', amount: 0.4, dur: 0.25 },
        ts(2.5, 'huh'),
        // 哭出來；蛙垂頭
        ts(2.95, 'cry'),
        { at: 3.0, actor: 'th', do: 'shake', amount: 0.6, dur: 0.6 },
        ...frogDown(3.1, 'f1'),
        ...frogDown(3.2, 'f2'),
        ...pant('f1', 3.3, 6.0),
        ...pant('f2', 3.55, 6.0),
        // 氣得舉起破鼓往後一丟
        ts(3.85, 'angry'),
        { at: 3.85, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
        ts(4.2, 'windup'),
        { at: 4.25, actor: 'drum', do: 'moveTo', to: ABOVE, dur: 0.3, ease: 'out' },
        { at: 4.25, actor: 'drum', do: 'scaleTo', amount: 0.6, dur: 0.3 },
        { at: 4.6, actor: 'th', do: 'squash', amount: -0.12, dur: 0.2 },
        { at: 4.8, actor: 'drum', do: 'moveTo', to: { x: 196, y: -10 }, arc: 8, dur: 0.6, ease: 'in' },
        { at: 4.8, actor: 'drum', do: 'spin', times: 2, dur: 0.6 },
        { at: 5.45, actor: 'drum', do: 'vanish', dur: 0.05 },
        ts(4.8, 'smash'),
        { at: 4.8, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 },
        // 走回原地，托著下巴想
        ...backToW1(5.4, r1(DRUM_TX + 8)),
        { at: 6.6, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
      ],
      fx: [
        { at: 0.32, kind: 'burst', ...HOLE, emoji: 'prop:smoke', n: 1, scale: 1.1, dur: 0.45 },
        { at: 0.35, kind: 'puff', ...HOLE, dur: 0.5 },
        { at: 0.95, kind: 'pop', actor: 'th', emoji: '❓', dy: 4, dur: 0.7 },
        { at: 1.0, kind: 'pop', actor: 'f1', emoji: '❓', dur: 0.6 },
        { at: 2.12, kind: 'burst', ...HOLE, emoji: 'prop:smoke', n: 1, scale: 0.7, dur: 0.4 },
        { at: 2.55, kind: 'sweat', actor: 'th', dur: 0.6 },
        { at: 3.0, kind: 'burst', actor: 'th', emoji: '💦', n: 4, dy: 6, dur: 0.6 },
        { at: 3.2, kind: 'pop', x: F1X + 4, y: 58, emoji: '😢', scale: 0.7, dur: 0.7 },
        { at: 3.3, kind: 'pop', x: F2X + 4, y: 58, emoji: '😢', scale: 0.7, dur: 0.7 },
        { at: 3.9, kind: 'pop', actor: 'th', emoji: '💢', dy: 4, dur: 0.5 },
        { at: 4.8, kind: 'swoosh', actor: 'th', to: { x: 140, y: 10 }, dur: 0.3 },
        { at: 5.45, kind: 'pop', x: 128, y: 22, emoji: '🌟', scale: 1.2, dur: 0.5 },
        { at: 6.1, kind: 'bubble', actor: 'th', emoji: '❓', dur: 1.0 },
      ],
      camera: [
        frame(-0.3, 0, PUSH),
        { at: 0.3, dur: 0.3, do: 'shake', amount: 0.8 },
        { at: 0.9, dur: 0.35, do: 'punch', amount: 0.06, to: HOLE },
        frame(3.7, 0.7, FRAME),
      ],
      cues: [
        { at: 0.3, sfx: 'deflate' },
        { at: 0.35, sfx: 'poof' },
        { at: 1.3, say: '有一個大洞！沒有雷了！' },
        { at: 2.1, sfx: 'deflate' },
        { at: 3.0, sfx: 'hic' },
        { at: 4.8, sfx: 'whoosh' },
        { at: 5.45, sfx: 'blip' },
        { at: 6.1, sfx: 'bubble' },
      ],
    })
  })(),

  // 是羊！雷公也是羊了！——一隻毛茸茸的綿羊從天上掉下來；他走過去一敲羊屁股，噗——軟綿綿的，被彈回來；氣到亂敲，噗噗噗羊毛滿天飛，
  // 砰一團羊毛炸開：羊變成光溜溜的、羊毛全黏在他身上，他變成一隻羊；蛙笑翻，光溜溜的羊害羞跑掉；他一抖，羊毛飛走（回到 W1）
  'hit:羊': (() => {
    const SH = 30
    const SX = 80
    const SY = gy(SH)
    const HX = 100
    /** 敲羊屁股（羊頭朝左，屁股在右邊） */
    const P: Vec = { x: 86, y: 62 }
    const A = airFor(P)
    const BEATS = [2.35, 2.55, 2.75, 2.95]
    const wool = (at: number, p: Vec, n = 4, scale = 0.45): Fx => ({ at, kind: 'burst', ...p, emoji: 'prop:cloud-snack', n, scale, dur: 0.6 })
    const s1 = swing(1.65, P)
    return scene({
      duration: 7.4,
      bg: BG,
      actors: [...W1_ACTORS(), { id: 'sheep', emoji: 'prop:sheep', x: SX, y: SY, size: SH, hidden: true }, th('ponder')],
      moves: [
        FIELD0,
        ...pant('f1', 0.1, 3.0),
        ...pant('f2', 0.3, 3.0),
        { at: 0.1, actor: 'sheep', do: 'drop', dur: 0.4 },
        { at: 0.75, actor: 'sheep', do: 'hop', amount: 2, dur: 0.25 },
        ts(0.5, 'point'),
        { at: 0.5, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
        { at: 0.85, actor: 'th', do: 'moveTo', to: { x: HX, y: G }, dur: 0.45 },
        // 第一下：軟綿綿，被彈回來
        ...s1.moves,
        { at: 1.67, actor: 'sheep', do: 'squash', amount: 0.3, dur: 0.35 },
        ts(1.85, 'recoil'),
        { at: 1.85, actor: 'th', do: 'moveTo', to: { x: HX + 5, y: G }, dur: 0.2, ease: 'out' },
        { at: 2.05, actor: 'th', do: 'moveTo', to: { x: HX, y: G }, dur: 0.15 },
        // 氣到亂敲：噗噗噗，羊毛滿天飛
        ts(2.25, 'smash'),
        ...BEATS.flatMap((at): Move[] => [
          { at, actor: 'th', do: 'hop', amount: 1.5, dur: 0.15 },
          { at: r1(at + 0.02), actor: 'sheep', do: 'squash', amount: 0.2, dur: 0.17 },
        ]),
        { at: 2.3, actor: 'th', do: 'shake', amount: 0.8, dur: 0.75 },
        // 砰：羊毛炸開，羊光溜溜，他變成一隻羊
        { at: 3.15, actor: 'sheep', do: 'swap', emoji: 'prop:sheep-bald' },
        { at: 3.15, actor: 'sheep', do: 'hop', amount: 4, dur: 0.3 },
        ts(3.2, 'wool'),
        { at: 3.2, actor: 'th', do: 'squash', amount: 0.2, dur: 0.3 },
        ...frogUp(3.45, 'f1'),
        ...frogUp(3.55, 'f2'),
        ...hopFrog('f1', [3.6, 4.0, 4.4]),
        ...hopFrog('f2', [3.75, 4.15, 4.55]),
        // 光溜溜的羊害羞，轉身跑掉
        { at: 3.6, actor: 'sheep', do: 'shake', amount: 0.5, dur: 0.4 },
        { at: 4.1, actor: 'sheep', do: 'moveTo', to: { x: -24, y: SY }, dur: 1.1, ease: 'in' },
        ...[4.1, 4.35, 4.6, 4.85].map((at): Move => ({ at, actor: 'sheep', do: 'hop', amount: 2.5, dur: 0.22 })),
        { at: 5.25, actor: 'sheep', do: 'vanish', dur: 0.05 },
        // 他變成一隻羊：跳兩下
        { at: 3.8, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        { at: 4.25, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        // 一抖，羊毛飛走
        { at: 4.8, actor: 'th', do: 'shake', amount: 1.4, dur: 0.45 },
        ts(5.3, 'surprised'),
        { at: 5.3, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        ...frogDown(5.5, 'f1'),
        ...frogDown(5.6, 'f2'),
        ...pant('f1', 5.8, 7.3),
        ...pant('f2', 6.0, 7.3),
        ...backToW1(5.8, HX),
      ],
      fx: [
        { at: 0.5, kind: 'puff', x: SX, y: 77, dur: 0.4 },
        { at: 0.8, kind: 'pop', x: SX - 6, y: 54, emoji: '🎵', scale: 0.8, dur: 0.6 },
        ...s1.fx,
        wool(1.67, P, 3, 0.35),
        { at: 1.9, kind: 'pop', actor: 'th', emoji: '❓', dy: 4, dur: 0.5 },
        ...BEATS.map((at, i) => wool(r1(at + 0.02), { x: P.x - 2 * i, y: P.y - 4 }, 4, 0.45)),
        { at: 2.3, kind: 'pop', actor: 'th', emoji: '💢', dy: 4, dur: 0.6 },
        { at: 3.15, kind: 'burst', x: SX, y: 62, emoji: 'prop:smoke', n: 1, scale: 1.8, dur: 0.45 },
        wool(3.15, { x: SX, y: 58 }, 8, 0.7),
        wool(3.2, { x: TX - 6, y: 58 }, 6, 0.5),
        { at: 3.4, kind: 'pop', x: SX - 8, y: 52, emoji: '😳', scale: 0.9, dur: 0.8 },
        { at: 3.6, kind: 'burst', x: 40, y: 58, emoji: '😆', n: 3, dur: 0.7 },
        { at: 3.85, kind: 'pop', actor: 'th', emoji: 'prop:sheep', dy: 6, scale: 1.1, dur: 0.8 },
        { at: 4.85, kind: 'sweat', actor: 'th', dur: 0.5 },
        { at: 5.25, kind: 'burst', x: HX, y: 62, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.4 },
        wool(5.25, { x: HX, y: 58 }, 7, 0.6),
      ],
      camera: [START, { at: 1.65, dur: 0.3, do: 'punch', amount: 0.05, to: P }, { at: 3.15, dur: 0.3, do: 'shake', amount: 1.2 }, { at: 3.3, dur: 0.4, do: 'punch', amount: 0.07, to: { x: HX, y: 56 } }],
      cues: [
        { at: 0.5, sfx: 'plop' },
        { at: 1.0, say: '是羊！雷公也是羊了！' },
        { at: 1.65, sfx: 'poof' },
        { at: 1.85, sfx: 'boing' },
        ...BEATS.map((at): Cue => ({ at, sfx: 'poof' })),
        { at: 3.15, sfx: 'poof' },
        { at: 3.6, sfx: 'cheer' },
        { at: 4.1, sfx: 'slide' },
        { at: 5.25, sfx: 'poof' },
      ],
    })
  })(),

  // 是米！米都開花了！——一大袋米咚一聲掉下來；他一敲（槌子帶電），袋子發抖，啵、啵、啵爆出爆米花，砰！整袋炸開，下起一場爆米花雨；
  // 他抱頭躲；蛙張嘴接著吃，好開心——吃完舌頭一吐，更渴了；他看著蛙愣住，走回原地托著下巴想（回到 W1）
  'hit:米': (() => {
    const RS = 30
    const RX = 80
    const RY = gy(RS)
    const P: Vec = { x: 84, y: 62 }
    const HX = airFor(P).x
    const TOP: Vec = { x: RX, y: r1(RY - 0.38 * RS) }
    const POPS = [2.3, 2.5, 2.7, 2.85]
    const s1 = swing(1.8, P, 0.45)
    /** 炸出來的六顆大爆米花：落在蛙旁邊，蛙一跳一口吃掉（f1 吃 0、2、4，f2 吃 1、3、5） */
    const PD = 8
    const PC = sizeFor(PD)
    const LANDS: Vec[] = [{ x: 22, y: 70 }, { x: 60, y: 69 }, { x: 38, y: 64 }, { x: 44, y: 70 }, { x: 18, y: 62 }, { x: 66, y: 63 }]
    const EAT = [3.5, 3.7, 3.95, 4.15, 4.4, 4.6]
    const MOUTH = (i: number): Vec => (i % 2 ? { x: F2X + 5, y: 64 } : { x: F1X + 5, y: 64 })
    return scene({
      duration: 7.4,
      bg: BG,
      actors: [
        ...W1_ACTORS(), { id: 'rice', emoji: 'prop:rice-sack', x: RX, y: RY, size: RS, hidden: true }, th('ponder'),
        ...LANDS.map((_, i): Actor => ({ id: `pc${i}`, emoji: 'prop:popcorn', ...TOP, size: PC, float: true, hidden: true, pivot: 'center' })),
      ],
      moves: [
        FIELD0,
        ...pant('f1', 0.1, 3.2),
        ...pant('f2', 0.3, 3.2),
        { at: 0.1, actor: 'rice', do: 'drop', dur: 0.4 },
        ts(0.6, 'point'),
        { at: 0.6, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
        { at: 0.95, actor: 'th', do: 'moveTo', to: { x: HX, y: G }, dur: 0.4 },
        ...s1.moves,
        { at: 1.82, actor: 'rice', do: 'squash', amount: 0.12, dur: 0.2 },
        land(2.05, HX),
        ts(2.1, 'huh'),
        // 袋子發抖、啵啵啵
        { at: 2.1, actor: 'rice', do: 'shake', amount: 0.6, dur: 1.0 },
        ...POPS.map((at): Move => ({ at, actor: 'rice', do: 'squash', amount: -0.12, dur: 0.15 })),
        { at: 2.6, actor: 'rice', do: 'scaleTo', amount: 1.2, dur: 0.5, ease: 'in' },
        // 砰！
        { at: 3.1, actor: 'rice', do: 'vanish', dur: 0.1 },
        ...LANDS.flatMap((p, i): Move[] => [
          { at: 3.1, actor: `pc${i}`, do: 'pop', dur: 0.05 },
          { at: 3.1, actor: `pc${i}`, do: 'moveTo', to: p, arc: 14 + 3 * (i % 3), dur: 0.45 + 0.05 * (i % 3), ease: 'out' },
          { at: 3.1, actor: `pc${i}`, do: 'spin', times: i % 2 ? 1 : -1, dur: 0.5 },
          { at: EAT[i], actor: `pc${i}`, do: 'moveTo', to: MOUTH(i), dur: 0.12, ease: 'in' },
          { at: r1(EAT[i] + 0.12), actor: `pc${i}`, do: 'vanish', dur: 0.05 },
        ]),
        ts(3.1, 'cover'),
        { at: 3.1, actor: 'th', do: 'squash', amount: 0.15, dur: 0.25 },
        // 蛙張嘴接著吃
        ...frogUp(3.3, 'f1'),
        ...frogUp(3.35, 'f2'),
        ...hopFrog('f1', [3.45, 3.9, 4.35], 5),
        ...hopFrog('f2', [3.65, 4.1, 4.55], 5),
        ts(3.9, 'happy'),
        { at: 3.9, actor: 'th', do: 'hop', amount: 4, dur: 0.3 },
        ts(4.5, 'laugh'),
        // 吃完更渴了
        ...frogDown(5.0, 'f1'),
        ...frogDown(5.1, 'f2'),
        { at: 5.05, actor: 'f1', do: 'shake', amount: 0.5, dur: 0.4 },
        { at: 5.15, actor: 'f2', do: 'shake', amount: 0.5, dur: 0.4 },
        ...pant('f1', 5.5, 7.3, 0.35),
        ...pant('f2', 5.6, 7.3, 0.35),
        ts(5.2, 'huh'),
        ...backToW1(5.9, HX),
      ],
      fx: [
        { at: 0.5, kind: 'puff', x: RX, y: 77, dur: 0.4 },
        { at: 0.5, kind: 'burst', x: RX - 8, y: 74, emoji: '⚪', n: 4, scale: 0.3, dur: 0.4 },
        ...s1.fx,
        { at: 1.85, kind: 'burst', ...TOP, emoji: '⚡', n: 6, scale: 0.8, dur: 0.5 },
        ...POPS.map((at, i): Fx => ({ at, kind: 'burst', x: r1(TOP.x + (i % 2 ? 4 : -4)), y: TOP.y, emoji: 'prop:popcorn', n: 3, scale: 1.0, dur: 0.5 })),
        { at: 3.1, kind: 'burst', x: RX, y: 62, emoji: 'prop:popcorn', n: 12, scale: 1.6, dur: 0.8 },
        { at: 3.1, kind: 'burst', x: RX, y: 64, emoji: 'prop:smoke', n: 1, scale: 1.6, dur: 0.45 },
        ...[3.3, 3.75, 4.2, 4.65].map((at, i): Fx => ({ at, kind: 'rain', x: 44 + (i % 2) * 36, y: 22, emoji: 'prop:popcorn', n: 6, scale: 1.8, dur: 1.0 })),
        ...[3.6, 4.05, 4.5].map((at, i): Fx => ({ at, kind: 'pop', ...(i % 2 ? { x: F2X + 4, y: 56 } : { x: F1X + 4, y: 56 }), emoji: '😋', scale: 0.7, dur: 0.5 })),
        { at: 5.1, kind: 'pop', x: F1X + 4, y: 57, emoji: '🥵', scale: 0.7, dur: 0.8 },
        { at: 5.2, kind: 'pop', x: F2X + 4, y: 57, emoji: '🥵', scale: 0.7, dur: 0.8 },
        { at: 5.3, kind: 'sweat', actor: 'th', dur: 0.6 },
      ],
      camera: [START, { at: 1.8, dur: 0.3, do: 'punch', amount: 0.05, to: P }, { at: 3.1, dur: 0.4, do: 'shake', amount: 1.6 }],
      cues: [
        { at: 0.5, sfx: 'plop' },
        { at: 0.9, say: '是米！米都開花了！' },
        { at: 1.8, sfx: 'crack' },
        ...POPS.map((at): Cue => ({ at, sfx: 'tap' })),
        { at: 3.1, sfx: 'crack' },
        { at: 3.15, sfx: 'poof' },
        { at: 3.6, sfx: 'gulp' },
        { at: 4.1, sfx: 'gulp' },
        { at: 4.5, sfx: 'cheer' },
        { at: 5.05, sfx: 'deflate' },
      ],
    })
  })(),

  // 是熊！熊打他的頭！——一隻睡著的大熊從天上掉下來，咚！還在睡；他飛到熊肚子上一敲，咚！好響，像打雷！他好開心、蛙抬頭等雨——沒有雨；
  // 再敲一下，熊醒了站起來吼，他嚇得抱頭掉下來；熊用手掌打他的頭，一下、兩下，他頭上腫一個包；熊走掉，他暈完了回原地（回到 W1）
  'hit:熊': (() => {
    const BS = 54
    const BX = 72
    const BY = gy(BS)
    /** 熊肚子（趴著的熊，背在上面） */
    const P: Vec = { x: 84, y: 57 }
    const AIR = airFor(P)
    const HIT1 = 2.0
    const HIT2 = 2.85
    const s1 = swing(HIT1, P)
    const s2 = swing(HIT2, P, 0.35)
    const HEAD = headTop(TX)
    return scene({
      duration: 7.8,
      bg: BG,
      actors: [...W1_ACTORS(), { id: 'bear', emoji: 'prop:bear-sleep', x: BX, y: BY, size: BS, hidden: true }, th('ponder')],
      moves: [
        FIELD0,
        ...pant('f1', 0.1, 2.3),
        ...pant('f2', 0.3, 2.3),
        { at: 0.1, actor: 'bear', do: 'drop', dur: 0.45 },
        { at: 0.55, actor: 'bear', do: 'squash', amount: 0.15, dur: 0.3 },
        ts(0.6, 'surprised'),
        { at: 0.6, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        // 飛到熊肚子上
        ts(1.05, 'fly'),
        { at: 1.05, actor: 'th', do: 'moveTo', to: AIR, dur: 0.5, ease: 'out' },
        ...s1.moves,
        { at: r1(HIT1 + 0.02), actor: 'bear', do: 'squash', amount: 0.15, dur: 0.3 },
        // 好響！好開心；蛙抬頭等雨
        ts(2.3, 'happy'),
        ...frogUp(2.4, 'f1'),
        ...frogUp(2.45, 'f2'),
        { at: 2.5, actor: 'f1', do: 'tilt', amount: -10, dur: 0.6 },
        { at: 2.55, actor: 'f2', do: 'tilt', amount: -10, dur: 0.6 },
        ...s2.moves,
        { at: r1(HIT2 + 0.02), actor: 'bear', do: 'squash', amount: 0.15, dur: 0.3 },
        // 熊醒了：站起來吼
        { at: 3.3, actor: 'bear', do: 'shake', amount: 0.8, dur: 0.3 },
        { at: 3.65, actor: 'bear', do: 'swap', emoji: 'prop:bear-roar' },
        ts(3.7, 'cover'),
        { at: 3.75, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.35, ease: 'in' },
        { at: 4.1, actor: 'th', do: 'shake', amount: 0.6, dur: 0.4 },
        ...frogDown(3.7, 'f1'),
        ...frogDown(3.75, 'f2'),
        { at: 3.75, actor: 'f1', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 3.8, actor: 'f2', do: 'shake', amount: 0.6, dur: 0.4 },
        // 熊打他的頭：一下、兩下
        { at: 4.5, actor: 'bear', do: 'moveTo', to: { x: BX + 10, y: BY }, dur: 0.25 },
        { at: 4.75, actor: 'bear', do: 'squash', amount: 0.15, dur: 0.2 },
        ts(4.78, 'bump'),
        { at: 4.78, actor: 'th', do: 'squash', amount: 0.25, dur: 0.25 },
        { at: 5.1, actor: 'bear', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 5.13, actor: 'th', do: 'squash', amount: 0.3, dur: 0.25 },
        // 熊拍拍手、走掉
        { at: 5.5, actor: 'bear', do: 'swap', emoji: 'prop:bear' },
        { at: 5.55, actor: 'bear', do: 'hop', amount: 2, dur: 0.25 },
        { at: 5.9, actor: 'bear', do: 'moveTo', to: { x: -40, y: BY }, dur: 1.3, ease: 'in' },
        { at: 7.25, actor: 'bear', do: 'vanish', dur: 0.05 },
        // 他暈，晃一晃
        { at: 5.6, actor: 'th', do: 'tilt', amount: -8, dur: 0.4 },
        { at: 6.0, actor: 'th', do: 'tilt', amount: 8, dur: 0.4 },
        ...pant('f1', 4.6, 7.7),
        ...pant('f2', 4.8, 7.7),
        ts(6.6, 'ponder'),
        { at: 6.6, actor: 'th', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 7.1, actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
      ],
      fx: [
        { at: 0.1, kind: 'zzz', actor: 'bear', dx: -10, dur: 3.2 },
        { at: 0.55, kind: 'puff', x: BX, y: 77, dur: 0.5 },
        ...s1.fx,
        ...s2.fx,
        { at: r1(HIT1 + 0.05), kind: 'burst', ...P, emoji: '🎵', n: 3, dur: 0.6 },
        { at: 2.4, kind: 'burst', actor: 'th', emoji: '✨', n: 5, dur: 0.6 },
        { at: 2.5, kind: 'pop', x: F1X + 4, y: 54, emoji: '❓', scale: 0.7, dur: 0.6 },
        { at: 3.3, kind: 'pop', actor: 'bear', emoji: '💢', dur: 0.5 },
        { at: 3.7, kind: 'pop', actor: 'th', emoji: '❗', dy: 4, dur: 0.5 },
        { at: 4.62, kind: 'swoosh', actor: 'bear', to: HEAD, dur: 0.2 },
        { at: 4.97, kind: 'swoosh', actor: 'bear', to: HEAD, dur: 0.2 },
        { at: 4.75, kind: 'burst', ...HEAD, emoji: '💥', n: 1, scale: 0.9, dur: 0.3 },
        { at: 5.1, kind: 'burst', ...HEAD, emoji: '💥', n: 1, scale: 1.1, dur: 0.3 },
        { at: 5.2, kind: 'burst', ...HEAD, emoji: '⭐', n: 4, scale: 0.6, dur: 0.6 },
        { at: 5.6, kind: 'burst', actor: 'bear', emoji: '😤', n: 1, dur: 0.6 },
        { at: 6.1, kind: 'burst', x: 40, y: 58, emoji: '😆', n: 3, dur: 0.6 },
      ],
      camera: [
        START,
        { at: 0.55, dur: 0.3, do: 'shake', amount: 1.0 },
        { at: HIT1, dur: 0.35, do: 'shake', amount: 1.2 },
        { at: HIT2, dur: 0.35, do: 'shake', amount: 1.4 },
        { at: 3.65, dur: 0.4, do: 'punch', amount: 0.06, to: { x: BX, y: 44 } },
        { at: 4.75, dur: 0.25, do: 'shake', amount: 0.8 },
        { at: 5.1, dur: 0.25, do: 'shake', amount: 1.0 },
      ],
      cues: [
        { at: 0.55, sfx: 'bonk' },
        { at: 0.9, say: '是熊！熊打他的頭！' },
        { at: 1.05, sfx: 'whoosh' },
        { at: HIT1, sfx: 'bonk' },
        { at: r1(HIT1 + 0.05), sfx: 'rumble' },
        { at: HIT2, sfx: 'bonk' },
        { at: r1(HIT2 + 0.05), sfx: 'rumble' },
        { at: 3.65, sfx: 'rumble' },
        { at: 4.75, sfx: 'bonk' },
        { at: 5.1, sfx: 'bonk' },
        { at: 5.9, sfx: 'slide' },
      ],
    })
  })(),

  // 雷公好累。蛙要哭了。——他嘆一口氣、累癱坐在地上；左邊的蛙渴得哭、右邊的蛙倒下去；天上飄來一朵胖胖的白雲，
  // 左邊的蛙看到了，開心地跳起來叫他；他爬起來，手放在耳邊聽蛙說（W2）
  tired: scene({
    duration: 7.2,
    bg: BG,
    actors: [...W1_ACTORS(), cloud({ x: -24, hidden: true }), th('ponder')],
    moves: [
      FIELD0,
      ...sunPulse(0.1, 3.5),
      { at: 0.15, actor: 'th', do: 'squash', amount: -0.1, dur: 0.35 },
      ts(0.55, 'slump'),
      { at: 0.55, actor: 'th', do: 'squash', amount: 0.15, dur: 0.3 },
      { at: 1.6, actor: 'th', do: 'squash', amount: -0.05, dur: 0.5 },
      { at: 2.3, actor: 'th', do: 'squash', amount: -0.05, dur: 0.5 },
      ...pant('f1', 0.1, 1.6),
      ...pant('f2', 0.3, 2.4),
      { at: 1.7, actor: 'f1', do: 'shake', amount: 0.5, dur: 0.6 },
      { at: 2.5, actor: 'f2', do: 'swap', emoji: 'prop:frog-flat' },
      { at: 2.5, actor: 'f2', do: 'squash', amount: 0.25, dur: 0.3 },
      // 雲飄進來
      { at: 3.0, actor: 'cloud', do: 'pop', dur: 0.01 },
      { at: 3.0, actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 1.3, ease: 'out' },
      { at: 4.4, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.4 },
      // 左邊的蛙看到了：跳起來叫他
      { at: 3.6, actor: 'f1', do: 'tilt', amount: -10, dur: 0.5 },
      ...frogUp(4.2, 'f1'),
      ...hopFrog('f1', [4.25, 4.65, 5.05], 4),
      { at: 4.8, actor: 'f2', do: 'swap', emoji: 'prop:frog-thirsty' },
      { at: 4.8, actor: 'f2', do: 'hop', amount: 2, dur: 0.25 },
      ...pant('f2', 5.2, 7.1),
      // 他爬起來聽
      ts(5.0, 'surprised'),
      { at: 5.0, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
      ts(5.6, 'listen'),
      { at: 5.6, actor: 'th', do: 'tilt', amount: -6, dur: 0.4 },
      ...hopFrog('f1', [5.9, 6.3], 3),
      { at: 6.6, actor: 'th', do: 'squash', amount: -0.06, dur: 0.3 },
      { at: 6.8, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.35 },
    ],
    fx: [
      { at: 0.6, kind: 'puff', x: TX, y: 77, dur: 0.4 },
      { at: 0.7, kind: 'sweat', actor: 'th', dur: 1.2 },
      { at: 1.2, kind: 'pop', actor: 'th', emoji: '😮‍💨', dy: 4, dur: 0.8 },
      { at: 1.7, kind: 'burst', x: F1X, y: 62, emoji: '💧', n: 3, scale: 0.5, dur: 0.5 },
      { at: 1.8, kind: 'pop', x: F1X + 4, y: 56, emoji: '😭', scale: 0.8, dur: 0.8 },
      { at: 2.6, kind: 'dizzy', x: F2X, y: 64, dur: 0.8 },
      { at: 3.0, kind: 'zzz', actor: 'cloud', emoji: '🎵', dx: 4, dur: 1.5 },
      { at: 4.2, kind: 'pop', actor: 'f1', emoji: '❗', dur: 0.5 },
      { at: 4.7, kind: 'bubble', actor: 'f1', emoji: '☁️', dur: 1.2 },
      { at: 5.0, kind: 'pop', actor: 'th', emoji: '❓', dy: 4, dur: 0.5 },
    ],
    camera: [START, frame(3.0, 1.0, FRAME2)],
    cues: [
      { at: 0.55, sfx: 'deflate' },
      { at: 1.0, say: '雷公好累。蛙要哭了。' },
      { at: 2.5, sfx: 'plop' },
      { at: 3.0, sfx: 'slide' },
      { at: 4.2, sfx: 'blip' },
      { at: 4.7, sfx: 'bubble' },
      { at: 5.0, sfx: 'boing' },
      { at: 5.9, sfx: 'tap' },
    ],
  }),

  // 是雲！雲哭了，下雨了！——他飛上去、在雲旁邊一敲，雲軟軟地一彈、鼓起臉憋住……哇一聲哭出來：下雨了！
  // 他嚇一跳、開心地飛下來亮相；蛙跳起來接雨，田變綠（接下一頁）
  'frog:雲': (() => {
    /** 敲雲的右邊（他在雲的右邊，雲的臉整個露出來） */
    const P: Vec = { x: 79, y: 32 }
    const AIR = airFor(P)
    const HIT = 1.4
    const s1 = swing(HIT, P)
    return scene({
      duration: 7.4,
      bg: BG,
      actors: [sun(), field(), frogHappy('f1'), frog('f2'), cloud(), th('listen')],
      moves: [
        FIELD0,
        { at: 0.1, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
        ts(0.25, 'fly'),
        { at: 0.25, actor: 'th', do: 'moveTo', to: AIR, dur: 0.6, ease: 'out' },
        ...s1.moves,
        { at: r1(HIT + 0.02), actor: 'cloud', do: 'squash', amount: 0.3, dur: 0.35 },
        { at: 1.5, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-puff' },
        ts(1.7, 'huh'),
        // 憋住……
        { at: 1.9, actor: 'cloud', do: 'squash', amount: -0.15, dur: 0.5 },
        { at: 2.0, actor: 'cloud', do: 'shake', amount: 0.6, dur: 0.45 },
        // 哇！
        { at: 2.5, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-cry' },
        { at: 2.5, actor: 'cloud', do: 'moveTo', to: CLOUD_CRY, dur: 0.01 },
        { at: 2.5, actor: 'cloud', do: 'squash', amount: -0.12, dur: 0.3 },
        ...[3.1, 3.7, 4.3, 4.9, 5.5, 6.1, 6.7].map((at): Move => ({ at, actor: 'cloud', do: 'hop', amount: 1.2, dur: 0.3 })),
        ts(2.55, 'surprised'),
        { at: 2.55, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        // 下雨了！飛下來亮相
        ts(3.1, 'happy'),
        { at: 3.2, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.6, ease: 'in' },
        ts(4.1, 'show'),
        { at: 4.1, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        { at: 4.8, actor: 'th', do: 'tilt', amount: 6, dur: 0.4 },
        ts(5.6, 'happy'),
        { at: 5.6, actor: 'th', do: 'hop', amount: 4, dur: 0.3 },
        ts(6.3, 'show'),
        // 蛙跳起來接雨
        ...frogUp(2.9, 'f2'),
        ...hopFrog('f1', [3.0, 3.5, 4.6, 5.4, 6.2], 5),
        ...hopFrog('f2', [3.2, 3.7, 4.8, 5.6, 6.4], 5),
        // 太陽也不兇了
        { at: 3.6, actor: 'sun', do: 'swap', emoji: 'prop:sun-happy' },
        { at: 3.6, actor: 'sun', do: 'hop', amount: 1.5, dur: 0.3 },
        // 田變綠
        { at: 4.0, actor: 'field', do: 'swap', emoji: 'prop:field' },
        { at: 4.0, actor: 'field', do: 'squash', amount: -0.1, dur: 0.3 },
      ],
      fx: [
        { at: 0.15, kind: 'pop', actor: 'f1', emoji: '❗', dur: 0.5 },
        ...s1.fx,
        { at: 1.55, kind: 'pop', x: CLOUD.x + 10, y: 14, emoji: '🥺', scale: 0.7, dur: 0.8 },
        { at: 2.5, kind: 'burst', ...CLOUD, emoji: '💦', n: 6, dur: 0.6 },
        ...rainFx([2.6, 3.1, 3.6, 4.1, 4.6, 5.1, 5.6, 6.1, 6.6], CLOUD.x - 14, 40, 8),
        ...rainFx([2.8, 3.4, 4.0, 4.6, 5.2, 5.8, 6.4], CLOUD.x + 12, 40, 6),
        { at: 3.1, kind: 'burst', actor: 'th', emoji: '✨', n: 6, dur: 0.6 },
        { at: 4.0, kind: 'burst', x: FX, y: 64, emoji: '🌱', n: 7, dur: 0.7 },
        { at: 4.15, kind: 'burst', actor: 'th', emoji: '✨', n: 8, dy: -10, dur: 0.8 },
        { at: 4.6, kind: 'burst', x: 40, y: 56, emoji: '💗', n: 3, dur: 0.7 },
      ],
      camera: [START2, frame(0.2, 0.6, SKY), { at: 2.5, dur: 0.35, do: 'shake', amount: 1.0 }, frame(3.1, 0.8, FRAME2)],
      cues: [
        { at: 0.25, sfx: 'whoosh' },
        { at: HIT, sfx: 'plop' },
        { at: 1.5, sfx: 'boing' },
        { at: 1.6, say: '是雲！雲哭了，下雨了！' },
        { at: 2.5, sfx: 'splash' },
        { at: 3.3, sfx: 'splash' },
        { at: 4.0, sfx: 'cheer' },
        { at: 5.6, sfx: 'splash' },
      ],
    })
  })(),

  // 是日！他的屁屁有火！——他飛到太陽旁邊一敲，鏘！太陽氣得漲成好大一顆，熱氣衝過來——他的屁屁著火了！他摀著屁股滿天亂飛，
  // 一屁股坐進田裡想滅火——田是乾的，只揚起一團灰；火噗一聲自己熄了，他冒著煙哭；太陽縮回去偷笑，他走回原地聽蛙說（回到 W2）
  'frog:日': (() => {
    /** 敲太陽的右下緣：他停在太陽的右下方，太陽整顆看得到 */
    const P: Vec = { x: 38, y: 37 }
    const AIR = airFor(P)
    const HIT = 1.3
    const s1 = swing(HIT, P)
    /** 太陽氣得變大時往畫面裡長（中心往右下移），不被畫面邊切掉 */
    const SUN_BIG: Vec = { x: 42, y: 37 }
    /** 雲先咻一聲往右讓出畫面，結尾再飄回 W2 的位置 */
    const AWAY: Vec = { x: 186, y: 20 }
    const SIT: Vec = { x: 70, y: r1(G - 4) }
    return scene({
      duration: 7.6,
      bg: BG,
      actors: [sun(), field(), frogHappy('f1'), frog('f2'), cloud(), th('listen')],
      moves: [
        FIELD0,
        { at: 0.1, actor: 'sun', do: 'squash', amount: -0.15, dur: 0.4 },
        { at: 0.1, actor: 'cloud', do: 'moveTo', to: AWAY, dur: 0.4, ease: 'in' },
        { at: 0.1, actor: 'cloud', do: 'tilt', amount: 10, dur: 0.4 },
        { at: 6.0, actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 0.9 },
        ts(0.35, 'fly'),
        { at: 0.35, actor: 'th', do: 'moveTo', to: AIR, dur: 0.5, ease: 'out' },
        ...s1.moves,
        // 鏘！太陽氣得變好大
        { at: r1(HIT + 0.02), actor: 'sun', do: 'squash', amount: 0.2, dur: 0.2 },
        ts(1.55, 'recoil'),
        { at: 1.45, actor: 'th', do: 'moveTo', to: { x: AIR.x + 18, y: AIR.y + 4 }, dur: 0.3, ease: 'out' },
        { at: 1.6, actor: 'sun', do: 'scaleTo', amount: 1.9, dur: 0.5, ease: 'back' },
        { at: 1.6, actor: 'sun', do: 'moveTo', to: SUN_BIG, dur: 0.5 },
        { at: 2.1, actor: 'sun', do: 'shake', amount: 0.8, dur: 0.5 },
        // 屁屁著火：滿天亂飛
        ts(2.3, 'hotbutt'),
        { at: 2.3, actor: 'th', do: 'moveTo', to: { x: 104, y: 34 }, dur: 0.5, ease: 'out' },
        { at: 2.85, actor: 'th', do: 'moveTo', to: { x: 86, y: 44 }, dur: 0.4 },
        // 一屁股坐進田裡：乾的，揚起一團灰
        { at: 3.3, actor: 'th', do: 'moveTo', to: SIT, dur: 0.3, ease: 'in' },
        { at: 3.6, actor: 'th', do: 'squash', amount: 0.25, dur: 0.3 },
        ts(3.9, 'surprised'),
        ts(4.3, 'hotbutt'),
        { at: 4.3, actor: 'th', do: 'hop', amount: 6, dur: 0.4 },
        { at: 4.35, actor: 'th', do: 'moveTo', to: { x: 96, y: G }, dur: 0.4 },
        // 火噗一聲熄了：冒著煙哭
        ts(5.0, 'cry'),
        { at: 5.0, actor: 'th', do: 'squash', amount: 0.15, dur: 0.25 },
        // 太陽縮回去偷笑
        { at: 4.6, actor: 'sun', do: 'scaleTo', amount: +(1 / 1.9).toFixed(4), dur: 0.6 },
        { at: 4.6, actor: 'sun', do: 'moveTo', to: SUN, dur: 0.6 },
        { at: 4.6, actor: 'sun', do: 'swap', emoji: 'prop:sun-happy' },
        ...[5.3, 5.65, 6.0].map((at): Move => ({ at, actor: 'sun', do: 'hop', amount: 1.5, dur: 0.25 })),
        { at: 6.6, actor: 'sun', do: 'swap', emoji: 'prop:sun-hot' },
        // 蛙：更熱了
        ...frogDown(2.0, 'f1'),
        ...pant('f1', 2.2, 5.6, 0.35),
        ...pant('f2', 0.3, 7.5, 0.4),
        ...frogUp(5.9, 'f1'),
        ...hopFrog('f1', [6.3, 6.8], 3),
        // 走回原地聽蛙說
        ts(5.8, 'walk'),
        { at: 5.85, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.5 },
        ts(6.45, 'listen'),
        { at: 6.8, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
      ],
      fx: [
        { at: 0.1, kind: 'burst', ...SUN, emoji: '✨', n: 4, dur: 0.5 },
        ...s1.fx,
        { at: 0.15, kind: 'swoosh', actor: 'cloud', to: AWAY, dur: 0.35 },
        { at: 1.7, kind: 'pop', ...SUN_BIG, emoji: '💢', scale: 1.0, dur: 0.6 },
        { at: 1.75, kind: 'burst', ...SUN_BIG, emoji: '🔥', n: 8, scale: 0.9, dur: 0.6 },
        flameJet(2.2, 0.5, (w) => ({ x: w('sun').x + 8, y: w('sun').y + 5 }), { x: 104, y: 36 }, 6),
        ...[2.5, 2.9, 3.3].map((at): Fx => ({ at, kind: 'burst', actor: 'th', emoji: '🔥', n: 2, dy: 10, scale: 0.6, dur: 0.4 })),
        { at: 3.6, kind: 'burst', x: SIT.x, y: 70, emoji: 'prop:smoke', n: 1, scale: 1.3, dur: 0.5 },
        { at: 3.65, kind: 'puff', x: SIT.x, y: 72, dur: 0.6 },
        { at: 3.95, kind: 'pop', actor: 'th', emoji: '❗', dy: 4, dur: 0.4 },
        { at: 5.0, kind: 'burst', actor: 'th', emoji: 'prop:smoke', n: 1, dx: 6, dy: 10, scale: 1.0, dur: 0.5 },
        { at: 5.05, kind: 'burst', actor: 'th', emoji: '💦', n: 4, dy: 6, dur: 0.6 },
        { at: 2.3, kind: 'pop', x: F1X + 4, y: 56, emoji: '🥵', scale: 0.7, dur: 0.8 },
        { at: 2.5, kind: 'pop', x: F2X + 4, y: 56, emoji: '🥵', scale: 0.7, dur: 0.8 },
        { at: 5.3, kind: 'burst', ...SUN, emoji: '😆', n: 3, scale: 0.7, dur: 0.6 },
      ],
      camera: [START2, frame(0.2, 0.6, SUNF), { at: HIT, dur: 0.3, do: 'shake', amount: 1.0 }, frame(2.6, 0.8, FRAME2), { at: 3.6, dur: 0.3, do: 'shake', amount: 1.0 }],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 0.35, sfx: 'whoosh' },
        { at: HIT, sfx: 'clink' },
        { at: 1.6, sfx: 'rumble' },
        { at: 1.7, say: '是日！他的屁屁有火！' },
        { at: 2.3, sfx: 'laser' },
        { at: 2.85, sfx: 'whoosh' },
        { at: 3.6, sfx: 'poof' },
        { at: 4.3, sfx: 'boing' },
        { at: 5.0, sfx: 'deflate' },
        { at: 5.3, sfx: 'hic' },
      ],
    })
  })(),

  // 是山！山把他打飛了！——轟隆隆，一座大山從地上冒出來；他飛過去在山腰一敲，咚……沒聲音，他手放耳邊聽、再得意地抬下巴；
  // 過一會兒回音「轟」一聲傳回來，把他吹飛出畫面；再從天上掉回原地摔扁；山沉回地下，他爬起來聽蛙說（回到 W2）
  'frog:山': (() => {
    const MS = 70
    const MX = 40
    const MY = gy(MS)
    /** 敲山腰（右邊的山坡） */
    const P: Vec = { x: 60, y: 48 }
    const AIR = airFor(P)
    const HIT = 1.85
    const s1 = swing(HIT, P)
    const ECHO = 3.55
    return scene({
      duration: 7.3,
      bg: BG,
      actors: [sun(), { id: 'mtn', emoji: 'prop:mountain', x: MX, y: MY, size: MS, hidden: true }, field(), frogHappy('f1'), frog('f2'), cloud(), th('listen')],
      moves: [
        FIELD0,
        { at: 0.1, actor: 'mtn', do: 'pop', dur: 0.45 },
        { at: 0.15, actor: 'mtn', do: 'shake', amount: 0.8, dur: 0.5 },
        { at: 0.2, actor: 'f1', do: 'hop', amount: 3, dur: 0.25 },
        { at: 0.25, actor: 'f2', do: 'hop', amount: 3, dur: 0.25 },
        ts(0.6, 'point'),
        { at: 0.6, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
        ts(1.0, 'fly'),
        { at: 1.0, actor: 'th', do: 'moveTo', to: AIR, dur: 0.45, ease: 'out' },
        ...s1.moves,
        { at: r1(HIT + 0.02), actor: 'mtn', do: 'shake', amount: 0.3, dur: 0.2 },
        // 沒聲音……聽
        ts(2.25, 'listen'),
        { at: 2.3, actor: 'th', do: 'tilt', amount: -6, dur: 0.4 },
        ts(2.95, 'smug'),
        { at: 3.0, actor: 'th', do: 'tilt', amount: 5, dur: 0.35 },
        // 回音：轟！吹飛
        { at: 3.3, actor: 'mtn', do: 'shake', amount: 1.0, dur: 0.3 },
        ts(ECHO, 'blown'),
        { at: ECHO, actor: 'th', do: 'moveTo', to: { x: 196, y: 6 }, dur: 1.0, ease: 'in' },
        { at: ECHO, actor: 'th', do: 'spin', times: -2, dur: 1.0, pivot: 'center' },
        { at: ECHO, actor: 'f1', do: 'shake', amount: 0.8, dur: 0.5 },
        { at: ECHO, actor: 'f2', do: 'shake', amount: 0.8, dur: 0.5 },
        { at: ECHO, actor: 'cloud', do: 'moveTo', to: { x: CLOUD.x + 4, y: CLOUD.y }, dur: 0.3 },
        { at: 3.9, actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 0.4 },
        // 蛙笑翻
        ...hopFrog('f1', [4.1, 4.45], 3),
        { at: 4.2, actor: 'f2', do: 'hop', amount: 2, dur: 0.25 },
        // 從天上掉回來，摔扁
        { at: 4.6, actor: 'th', do: 'moveTo', to: { x: TX, y: -24 }, dur: 0.01 },
        { at: 4.65, actor: 'th', do: 'moveTo', to: { x: TX, y: G }, dur: 0.4, ease: 'in' },
        ts(5.05, 'flat'),
        { at: 5.05, actor: 'th', do: 'squash', amount: 0.25, dur: 0.3 },
        // 山沉回地下
        { at: 5.4, actor: 'mtn', do: 'scaleTo', amount: 0.05, dur: 0.5, ease: 'in' },
        { at: 5.9, actor: 'mtn', do: 'vanish', dur: 0.05 },
        // 爬起來聽
        ts(5.9, 'idle'),
        { at: 5.9, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        ts(6.35, 'listen'),
        { at: 6.7, actor: 'th', do: 'tilt', amount: -5, dur: 0.35 },
        ...pant('f2', 4.7, 7.2),
      ],
      fx: [
        { at: 0.1, kind: 'puff', x: MX, y: 76, dur: 0.6 },
        { at: 0.15, kind: 'burst', x: MX + 10, y: 70, emoji: '🪨', n: 4, scale: 0.5, dur: 0.5 },
        ...s1.fx,
        { at: 2.3, kind: 'pop', actor: 'th', emoji: '❓', dy: 4, dur: 0.6 },
        { at: 3.3, kind: 'pop', x: MX, y: 24, emoji: '💢', scale: 1.1, dur: 0.4 },
        { at: ECHO - 0.1, kind: 'blow', x: MX + 12, y: 40, to: { x: AIR.x + 10, y: AIR.y }, dur: 0.8, scale: 2.4 },
        { at: ECHO, kind: 'burst', x: AIR.x, y: AIR.y, emoji: '💥', n: 1, scale: 1.4, dur: 0.35 },
        { at: ECHO, kind: 'burst', x: AIR.x, y: AIR.y, emoji: '💨', n: 6, scale: 1.2, dur: 0.6 },
        { at: 4.5, kind: 'pop', x: 130, y: 18, emoji: '🌟', scale: 1.2, dur: 0.5 },
        { at: 4.1, kind: 'burst', x: 40, y: 56, emoji: '😆', n: 3, dur: 0.6 },
        { at: 5.05, kind: 'puff', x: TX, y: 77, dur: 0.6 },
        { at: 5.15, kind: 'dizzy', x: TX, y: 64, dur: 0.8 },
        { at: 5.4, kind: 'puff', x: MX, y: 76, dur: 0.6 },
      ],
      camera: [START2, { at: 0.1, dur: 0.4, do: 'shake', amount: 1.0 }, { at: ECHO, dur: 0.5, do: 'shake', amount: 2.0 }, { at: 5.05, dur: 0.3, do: 'shake', amount: 1.2 }],
      cues: [
        { at: 0.1, sfx: 'rumble' },
        { at: 0.9, say: '是山！山把他打飛了！' },
        { at: 1.0, sfx: 'whoosh' },
        { at: HIT, sfx: 'bonk' },
        { at: 2.3, sfx: 'blip' },
        { at: 3.3, sfx: 'rumble' },
        { at: ECHO, sfx: 'rumble' },
        { at: r1(ECHO + 0.05), sfx: 'whoosh' },
        { at: 4.5, sfx: 'blip' },
        { at: 4.65, sfx: 'whoosh' },
        { at: 5.05, sfx: 'bonk' },
        { at: 5.4, sfx: 'rumble' },
      ],
    })
  })(),

  // 下雨了！蛙好開心！——雲一直哭，田裡積了一攤水；右邊的蛙跳進水裡游泳、左邊的蛙跳起來接雨；他仰頭張嘴喝雨水、開心地跳、亮相，最後得意地抬下巴
  rain: (() => {
    /** 水窪的內容在圖的 v 0.59～0.96：中心放在 y 71 */
    const PUD: Vec = { x: 46, y: r1(71 - 0.275 * 34) }
    const SWIM = frogAt(46, 72)
    return scene({
      duration: 7.0,
      bg: BG,
      actors: [sun({ emoji: 'prop:sun-happy' }), field('prop:field'), { id: 'pud', emoji: 'prop:puddle', ...PUD, size: 34, float: true, hidden: true }, frogHappy('f1'), frogHappy('f2'), cloud({ ...CLOUD_CRY, emoji: 'prop:cloud-cry' }), th('show')],
      moves: [
        FIELD0,
        ...[0.4, 1.0, 1.6, 2.2, 2.8, 3.4, 4.0, 4.6, 5.2, 5.8, 6.4].map((at): Move => ({ at, actor: 'cloud', do: 'hop', amount: 1.2, dur: 0.3 })),
        { at: 0.2, actor: 'pud', do: 'pop', dur: 0.35 },
        // 右邊的蛙跳進水裡游泳
        { at: 0.9, actor: 'f2', do: 'swap', emoji: 'prop:frog-jump' },
        { at: 0.9, actor: 'f2', do: 'moveTo', to: SWIM, arc: 8, dur: 0.45 },
        { at: 1.35, actor: 'f2', do: 'swap', emoji: 'prop:frog' },
        { at: 1.35, actor: 'f2', do: 'squash', amount: 0.25, dur: 0.25 },
        ...[1.9, 2.5, 3.1, 3.7, 4.3, 4.9, 5.5, 6.1].map((at, i): Move => ({ at, actor: 'f2', do: 'moveTo', to: { x: SWIM.x + (i % 2 ? -4 : 4), y: SWIM.y }, dur: 0.55 })),
        ...[1.9, 2.5, 3.1, 3.7, 4.3, 4.9, 5.5, 6.1].map((at): Move => ({ at, actor: 'f2', do: 'hop', amount: -1, dur: 0.5 })),
        { at: 6.7, actor: 'f2', do: 'moveTo', to: SWIM, dur: 0.25 },
        // 左邊的蛙跳起來接雨
        ...hopFrog('f1', [1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.0], 6),
        // 他喝雨水、跳舞
        ts(0.5, 'drink'),
        { at: 0.6, actor: 'th', do: 'squash', amount: -0.06, dur: 0.5 },
        { at: 1.3, actor: 'th', do: 'squash', amount: -0.06, dur: 0.5 },
        ts(2.2, 'happy'),
        { at: 2.2, actor: 'th', do: 'hop', amount: 5, dur: 0.35 },
        { at: 2.7, actor: 'th', do: 'hop', amount: 5, dur: 0.35 },
        ts(3.3, 'laugh'),
        { at: 3.35, actor: 'th', do: 'shake', amount: 0.6, dur: 0.5 },
        ts(4.1, 'show'),
        { at: 4.1, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        ts(5.0, 'drink'),
        { at: 5.1, actor: 'th', do: 'squash', amount: -0.06, dur: 0.5 },
        ts(6.0, 'smug'),
        { at: 6.05, actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
        // 小苗長高
        { at: 2.0, actor: 'field', do: 'squash', amount: -0.08, dur: 0.3 },
      ],
      fx: [
        ...rainFx([0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5], CLOUD.x - 14, 40, 8),
        ...rainFx([0.2, 0.8, 1.4, 2.0, 2.6, 3.2, 3.8, 4.4, 5.0, 5.6, 6.2], CLOUD.x + 12, 40, 6),
        { at: 0.2, kind: 'burst', x: PUD.x, y: 70, emoji: '💦', n: 5, dur: 0.5 },
        { at: 1.35, kind: 'burst', x: SWIM.x, y: 70, emoji: '💦', n: 6, dur: 0.5 },
        ...[1.3, 2.9, 4.5].map((at): Fx => ({ at, kind: 'pop', x: F1X + 4, y: 54, emoji: '😋', scale: 0.7, dur: 0.5 })),
        { at: 2.0, kind: 'burst', x: FX, y: 64, emoji: '🌱', n: 6, dur: 0.7 },
        { at: 2.3, kind: 'burst', actor: 'th', emoji: '🎵', n: 3, dur: 0.7 },
        { at: 3.0, kind: 'burst', x: SWIM.x, y: 64, emoji: '💗', n: 3, dur: 0.6 },
        { at: 4.15, kind: 'burst', actor: 'th', emoji: '✨', n: 8, dy: -10, dur: 0.8 },
      ],
      camera: [START2],
      cues: [
        { at: 0.2, sfx: 'splash' },
        { at: 0.6, say: '下雨了！蛙好開心！' },
        { at: 1.35, sfx: 'splash' },
        { at: 2.2, sfx: 'cheer' },
        { at: 3.1, sfx: 'splash' },
        { at: 4.1, sfx: 'boing' },
        { at: 5.0, sfx: 'gulp' },
        { at: 5.5, sfx: 'splash' },
      ],
    })
  })(),

  // 雲打雷了！打到他的屁屁！——雲哭完了，眨眨眼，飄到他頭上只對著他下雨，他濕透了；雲變成烏雲壞壞一笑、鼓起來——
  // 啪！一道小閃電打在他的屁屁上，他彈上天、落地全身焦黑吐一圈煙；雲和蛙笑翻；他甩掉黑灰、氣得舉槌，雲咻一聲逃走，他追著雲飛出畫面
  end: (() => {
    const SWIM = frogAt(46, 72)
    const OVER: Vec = { x: 104, y: 22 }
    const ZAP = 3.6
    const LAND = 4.15
    /** 焦黑的羽毛：從右上飄下來，落在左邊那隻蛙的頭上 */
    const FD2 = 9
    const FEATHER_FROM: Vec = { x: 120, y: 6 }
    const FEATHER_MID: Vec = { x: 70, y: 34 }
    const FEATHER_LAND: Vec = { x: F1X + 4, y: 58 }
    return scene({
      duration: 8.0,
      bg: BG,
      actors: [
        sun({ emoji: 'prop:sun-happy' }), field('prop:field'), { id: 'pud', emoji: 'prop:puddle', x: 46, y: r1(71 - 0.275 * 34), size: 34, float: true },
        frogHappy('f1'), frogHappy('f2', { ...SWIM }), cloud({ ...CLOUD_CRY, emoji: 'prop:cloud-cry' }), th('smug'),
        // 雷劈下去的地方（看不見）：屁屁
        { id: 'butt', emoji: '⚪', x: r1(TX + 0.12 * S), y: r1(G + 0.3 * S), size: 1, hidden: true, float: true },
        { id: 'feather', emoji: 'prop:feather', ...FEATHER_FROM, size: sizeFor(FD2), float: true, hidden: true, tint: 'brightness(.3)' },
      ],
      moves: [
        FIELD0,
        // 雲哭完了：換回開心的臉，飄到他頭上
        { at: 0.4, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-happy' },
        { at: 0.4, actor: 'cloud', do: 'moveTo', to: CLOUD, dur: 0.01 },
        { at: 0.45, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
        { at: 0.9, actor: 'cloud', do: 'moveTo', to: OVER, dur: 0.8 },
        { at: 0.5, actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
        // 只對著他下雨
        { at: 1.7, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-cry' },
        { at: 1.7, actor: 'cloud', do: 'moveTo', to: { x: OVER.x, y: r1(OVER.y + CRY_DY) }, dur: 0.01 },
        ts(1.85, 'soaked'),
        { at: 1.85, actor: 'th', do: 'squash', amount: 0.12, dur: 0.25 },
        ...hopFrog('f1', [2.1, 2.5], 3),
        // 雲變成烏雲，壞壞一笑、鼓起來
        { at: 2.75, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-dark' },
        { at: 2.75, actor: 'cloud', do: 'moveTo', to: OVER, dur: 0.01 },
        { at: 2.8, actor: 'cloud', do: 'squash', amount: -0.15, dur: 0.75 },
        ts(2.9, 'huh'),
        // 啪！
        ts(ZAP, 'ouch'),
        { at: ZAP, actor: 'th', do: 'hop', amount: 13, dur: LAND - ZAP },
        { at: ZAP, actor: 'cloud', do: 'squash', amount: 0.2, dur: 0.25 },
        ts(LAND, 'zapped'),
        { at: r1(LAND + 0.05), actor: 'th', do: 'squash', amount: 0.15, dur: 0.25 },
        // 雲和蛙笑翻
        { at: 4.4, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-happy' },
        ...[4.4, 4.75, 5.1].map((at): Move => ({ at, actor: 'cloud', do: 'hop', amount: 2, dur: 0.25 })),
        { at: 5.3, actor: 'cloud', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 4.4, actor: 'f1', do: 'swap', emoji: 'prop:frog-wink' },
        { at: 4.4, actor: 'f1', do: 'scaleTo', amount: +(1 / K).toFixed(4), dur: 0.01 },
        ...hopFrog('f1', [4.45, 4.85, 5.25], 4),
        ...hopFrog('f2', [4.55, 4.95], 2),
        // 甩掉黑灰、氣得舉槌；雲逃走，他追出去
        { at: 5.4, actor: 'th', do: 'shake', amount: 1.5, dur: 0.3 },
        ts(5.65, 'angry'),
        { at: 5.65, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
        ts(5.95, 'windup'),
        { at: 5.95, actor: 'cloud', do: 'swap', emoji: 'prop:cloud-scared' },
        { at: 5.95, actor: 'cloud', do: 'shake', amount: 0.6, dur: 0.3 },
        { at: 6.25, actor: 'cloud', do: 'moveTo', to: { x: 196, y: 10 }, dur: 0.5, ease: 'in' },
        { at: 6.35, actor: 'th', do: 'moveTo', to: { x: 200, y: 26 }, dur: 0.6, ease: 'in' },
        { at: 6.8, actor: 'cloud', do: 'vanish', dur: 0.05 },
        { at: 6.95, actor: 'th', do: 'vanish', dur: 0.05 },
        // 畫面外轟一聲、閃一下；蛙抬頭看，一根焦黑的羽毛飄下來落在左邊那隻蛙的頭上，兩隻蛙笑翻
        { at: 7.05, actor: 'f1', do: 'tilt', amount: -10, dur: 0.4 },
        { at: 7.05, actor: 'f2', do: 'tilt', amount: -10, dur: 0.4 },
        { at: 7.05, actor: 'feather', do: 'pop', dur: 0.05 },
        { at: 7.05, actor: 'feather', do: 'moveTo', to: FEATHER_MID, dur: 0.3, ease: 'out' },
        { at: 7.05, actor: 'feather', do: 'tilt', amount: 25, dur: 0.3 },
        { at: 7.35, actor: 'feather', do: 'moveTo', to: FEATHER_LAND, dur: 0.3, ease: 'in' },
        { at: 7.35, actor: 'feather', do: 'tilt', amount: -25, dur: 0.3 },
        { at: 7.65, actor: 'f1', do: 'squash', amount: 0.15, dur: 0.15 },
        { at: 7.65, actor: 'feather', do: 'squash', amount: 0.15, dur: 0.15 },
        { at: 7.75, actor: 'f2', do: 'hop', amount: 3, dur: 0.22 },
        { at: 7.78, actor: 'f1', do: 'shake', amount: 0.5, dur: 0.22 },
        { at: 7.78, actor: 'feather', do: 'shake', amount: 0.5, dur: 0.22 },
      ],
      fx: [
        ...rainFx([0, 0.4], CLOUD.x - 10, 40, 6),
        { at: 0.45, kind: 'pop', x: CLOUD.x + 12, y: 16, emoji: '😊', scale: 0.7, dur: 0.6 },
        ...rainFx([1.7, 2.1, 2.5, 2.9, 3.3], OVER.x, 34, 6),
        { at: 2.0, kind: 'pop', actor: 'th', emoji: '💢', dy: 4, dur: 0.6 },
        { at: 2.2, kind: 'burst', x: 40, y: 56, emoji: '😆', n: 2, dur: 0.5 },
        { at: 3.0, kind: 'pop', actor: 'th', emoji: '❓', dy: 4, dur: 0.5 },
        { at: r1(ZAP - 0.03), kind: 'zap', actor: 'cloud', target: 'butt', dur: 0.4, scale: 1.3 },
        { at: ZAP, kind: 'burst', actor: 'butt', emoji: '💥', n: 1, scale: 1.4, dur: 0.35 },
        { at: r1(ZAP + 0.05), kind: 'burst', actor: 'butt', emoji: '⚡', n: 6, scale: 1.1, dur: 0.5 },
        { at: LAND, kind: 'burst', actor: 'th', emoji: 'prop:smoke', n: 1, dy: -16, scale: 0.9, dur: 0.5 },
        { at: r1(LAND + 0.1), kind: 'puff', actor: 'th', n: 6, dur: 0.6 },
        { at: 4.4, kind: 'burst', x: OVER.x, y: 14, emoji: '😆', n: 3, scale: 0.8, dur: 0.7 },
        { at: 4.5, kind: 'burst', x: 40, y: 56, emoji: '😆', n: 3, dur: 0.7 },
        { at: 5.45, kind: 'burst', actor: 'th', emoji: 'prop:smoke', n: 1, dy: 6, scale: 2.2, dur: 0.45 },
        { at: 5.85, kind: 'pop', actor: 'th', emoji: '💢', dy: 4, dur: 0.6 },
        { at: 6.0, kind: 'sweat', x: OVER.x, y: 20, dur: 0.5 },
        { at: 6.4, kind: 'swoosh', actor: 'th', to: { x: 150, y: 20 }, dur: 0.4 },
        { at: 7.0, kind: 'burst', x: 126, y: 24, emoji: '⚡', n: 5, scale: 1.2, dur: 0.45 },
        { at: 7.0, kind: 'burst', x: 130, y: 26, emoji: '💥', n: 1, scale: 1.3, dur: 0.35 },
        { at: 7.1, kind: 'pop', actor: 'f2', emoji: '❗', dur: 0.4 },
        { at: 7.7, kind: 'burst', x: 40, y: 52, emoji: '😆', n: 3, scale: 1.3, dur: 0.3 },
      ],
      camera: [
        START2,
        { at: ZAP, dur: 0.45, do: 'shake', amount: 2.0 },
        { at: ZAP, dur: 0.4, do: 'punch', amount: 0.1, to: { x: TX, y: G } },
        { at: LAND, dur: 0.3, do: 'shake', amount: 0.8 },
        // 他飛出去以後：畫面外轟一聲，鏡頭推近兩隻蛙看羽毛掉下來
        { at: 7.0, dur: 0.3, do: 'shake', amount: 0.8 },
        frame(7.15, 0.45, { z: 1.8, c: { x: 46, y: 56 } }),
      ],
      lights: [
        { at: ZAP, dur: 0.04, level: -0.5 },
        { at: r1(ZAP + 0.04), dur: 0.25, level: 0 },
        // 畫面外他被劈了一下（閃得比較小）
        { at: 7.0, dur: 0.03, level: -0.3 },
        { at: 7.03, dur: 0.2, level: 0 },
      ],
      cues: [
        { at: 0.45, sfx: 'blip' },
        { at: 0.9, sfx: 'slide' },
        { at: 1.7, sfx: 'splash' },
        { at: 2.75, sfx: 'hic' },
        { at: 2.9, say: '雲打雷了！打到他的屁屁！' },
        { at: ZAP, sfx: 'crack' },
        { at: r1(ZAP + 0.05), sfx: 'rumble' },
        { at: LAND, sfx: 'deflate' },
        { at: 4.45, sfx: 'cheer' },
        { at: 5.45, sfx: 'poof' },
        { at: 6.25, sfx: 'whoosh' },
        { at: 7.0, sfx: 'crack' },
        { at: 7.02, sfx: 'rumble' },
        { at: 7.65, sfx: 'plop' },
        { at: 7.7, sfx: 'cheer' },
      ],
    })
  })(),
}

export default scenes
